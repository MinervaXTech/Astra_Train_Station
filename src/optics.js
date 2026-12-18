import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const vertexShader = `
  varying vec2 vUv;
  void main(){
    vUv = uv;
    gl_Position = vec4(position.xy,0.,1.);
  }`;

const viewSpace = `
  varying vec2 vUv;
  uniform sampler2D depthMap;
  uniform vec2 pixel, tanHalfFov, clipPlanes;
  float distanceAt(vec2 uv){
    float d = texture2D(depthMap,uv).r;
    return clipPlanes.x / (1.-d*(1.-clipPlanes.x/clipPlanes.y));
  }
  vec3 positionAt(vec2 uv){
    return vec3((2.*uv-1.)*tanHalfFov,-1.) * distanceAt(uv);
  }`;

// Reconstruct the visible surface from the actual clipped and animated
// geometry. Choose the shorter difference at a silhouette to avoid streaks.
const visibility = viewSpace + `
  uniform highp sampler2DShadow sunlight;
  uniform mat4 viewToShadow;
  uniform vec3 sunDirection;
  uniform float station;
  vec3 tangentAt(vec2 uv,vec2 delta,vec3 p){
    vec3 a = positionAt(uv+delta)-p;
    vec3 b = p-positionAt(uv-delta);
    return abs(a.z)<abs(b.z) ? a : b;
  }
  float ambient(vec2 uv,vec3 p,float jitter){
    if(-p.z>52.) return 0.;
    vec3 dx = tangentAt(uv,vec2(pixel.x,0.),p);
    vec3 dy = tangentAt(uv,vec2(0.,pixel.y),p);
    vec3 n = normalize(cross(dx,dy));
    float radius = clamp(-p.z*.045,.36,1.32);
    float diameter = radius/(-p.z*tanHalfFov.y*pixel.y);
    float angle = jitter*6.283185;
    vec2 spoke = vec2(cos(angle),sin(angle));
    mat2 turn = mat2(-.73737,.67549,-.67549,-.73737);
    float total=0.;
    for(int i=0;i<20;i++) {
      float t=(float(i)+.5)/20.;
      vec2 delta=round(spoke*(1.5+t*t*min(74.,.5*diameter)))*pixel;
      vec3 diff=positionAt(uv+delta)-p;
      float d2=max(dot(diff,diff),.000001);
      float facing=max(0.,(dot(n,diff)-.0025)*inversesqrt(d2)-.085);
      total+=facing*max(0.,1.-d2/(radius*radius));
      spoke=turn*spoke;
    }
    return min(.72,total*.14)*(1.-smoothstep(26.,52.,-p.z));
  }
  // March the segment to the first visible surface in the same space as
  // the sun's orthographic shadow camera. PCF compares depth in hardware.
  float scatter(vec3 p,float jitter){
    if(station<=0.)return 0.;
    vec3 dir=normalize(p);
    float span=min(length(p),16.);
    vec3 start=viewToShadow[3].xyz;
    vec3 stepRay=mat3(viewToShadow)*dir*(span/20.);
    float lit=0.;
    for(int i=0;i<20;i++){
      vec3 q=start+stepRay*(float(i)+jitter);
      if(all(lessThan(abs(q-.5),vec3(.499))))lit+=texture(sunlight,q);
    }
    float forward=pow(max(0.,dot(dir,sunDirection)),6.);
    return station*span*lit*(.000047+.000105*forward);
  }
  void main(){
    vec2 uv=(floor(vUv/pixel)+.5)*pixel;
    vec3 p=positionAt(uv);
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    gl_FragColor=vec4(ambient(uv,p,jitter),scatter(p,jitter),-p.z,1.);
  }`;

// Isolate bright highlights before blurring. A smaller second level gives
// the lamps a broad, faint halo without blurring the station signs.
const blur = `
  varying vec2 vUv;
  uniform sampler2D source;
  uniform vec2 stride;
  uniform bool extract;
  vec3 tap(vec2 offset){
    vec3 c=texture2D(source,vUv+offset*stride).rgb;
    float peak=max(c.r,max(c.g,c.b));
    return extract ? min(c,vec3(4.))*smoothstep(.8,1.75,peak) : c;
  }
  void main(){
    vec3 sum=tap(vec2(0.))*4.;
    for(int k=0;k<4;k++){
      vec2 s=vec2(k<2?-1.:1.,k%2==0?-1.:1.);
      sum+=tap(s)*2.+tap(s*2.);
    }
    gl_FragColor=vec4(sum/16.,1.);
  }`;

const finish = viewSpace + `
  uniform sampler2D colorMap, lightMap, smallGlow, wideGlow;
  uniform vec2 halfPixel;
  uniform vec3 up;
  uniform float eyeHeight, tunnel;
  // Only the level stone apron has a strong grazing reflection. Trace
  // from the measured floor point, then fade at silhouettes and screen edges.
  vec3 reflectFloor(vec3 origin, vec3 base){
    vec3 dir=reflect(normalize(origin),up);
    float glancing=pow(1.-abs(dot(dir,up)),3.);
    if(glancing<.035) return base;
    float stepSize=.08;
    float last=0., previous=0.;
    for(int i=0;i<20;i++){
      vec3 q=origin+dir*stepSize;
      vec2 uv=.5-.5*q.xy/(q.z*tanHalfFov);
      vec2 border=min(uv,1.-uv);
      float edge=min(border.x,border.y);
      if(edge<.002 || q.z>-.1) break;
      float gap=-q.z-distanceAt(uv);
      if(gap>0. && last<0.){
        // Refine the intersection to avoid quantized bands on long tiles.
        float lo=previous, hi=stepSize;
        for(int j=0;j<4;j++){
          float mid=(lo+hi)*.5;
          vec3 hit=origin+dir*mid;
          vec2 projected=.5-.5*hit.xy/(hit.z*tanHalfFov);
          if(-hit.z>distanceAt(projected)) {
            hi=mid;
            uv=projected;
          } else lo=mid;
        }
        float miss=abs(origin.z+dir.z*hi+distanceAt(uv));
        float fade=smoothstep(0.,.1,edge)*(1.-smoothstep(.04,.35,miss));
        vec2 r=pixel*(1.4+stepSize*1.55);
        vec3 reflection=texture2D(colorMap,uv).rgb*2.;
        reflection+=texture2D(colorMap,uv+r).rgb+texture2D(colorMap,uv-r).rgb;
        reflection+=texture2D(colorMap,uv+vec2(r.x,-r.y)).rgb+texture2D(colorMap,uv+vec2(-r.x,r.y)).rgb;
        return mix(base,min(reflection/6.,vec3(1.5)),.29*glancing*fade);
      }
      last=gap;
      previous=stepSize;
      stepSize=stepSize*1.19+.04;
    }
    return base;
  }
  uniform float station;
  void main(){
    vec3 c=texture2D(colorMap,vUv).rgb;
    float z=distanceAt(vUv);
    vec2 light=vec2(0.);
    float weight=.0001;
    // Depth-weighted reconstruction keeps the sky off the canopy edges.
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
      vec2 offset=vec2(float(x),float(y));
      vec3 sampleLight=texture2D(lightMap,vUv+offset*halfPixel).rgb;
      float w=exp(-abs(z-sampleLight.b)/(.025+.018*z)-.53*dot(offset,offset));
      light+=sampleLight.rg*w;
      weight+=w;
    }
    light/=weight;
    vec3 pos=vec3((2.*vUv-1.)*tanHalfFov,-1.)*z;
    float height=eyeHeight+dot(pos,up);
    if(station>.9 && z<16. && abs(height)<.006) c=reflectFloor(pos,c);
    c*=1.-light.r*vec3(.94,.92,.88);
    c+=light.g*vec3(1.,.67,.36);
    c+=texture2D(smallGlow,vUv).rgb*.075+texture2D(wideGlow,vUv).rgb*.092;
    // Preserve the warm shoulder of the sun and cool skylight in the shade.
    float peak=max(c.r,max(c.g,c.b));
    c*=mix(vec3(1.),vec3(1.065,1.033,1.015),station);
    c+=station*vec3(.0025,.004,.007)*(1.-smoothstep(.03,.32,peak));
    c*=1.-.14*dot(vUv-.5,vUv-.5);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    // The tunnel palette was authored for display. Ease off highlight
    // compression and the dark toe as the last daylight disappears.
    gl_FragColor.rgb=mix(gl_FragColor.rgb,min(c,vec3(1.)),tunnel);
    #include <colorspace_fragment>
    // Gentle contrast in the midtones without clipping the warm highlights.
    vec3 display=gl_FragColor.rgb;
    gl_FragColor.rgb+=station*.16*display*(1.-display)*(2.*display-1.);
  }`;

export function createOptics(renderer,scene,camera,daylight) {
  const drawDirect=()=>renderer.render(scene,camera);
  if(!renderer.extensions.has('EXT_color_buffer_float')) return drawDirect;
  const sun=scene.children.find(m=>m.isDirectionalLight && m.castShadow);
  const size=new THREE.Vector2();
  const gl=renderer.getContext();
  const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES);
  const frame=new THREE.WebGLRenderTarget(1,1,{
    type:THREE.HalfFloatType,depthTexture:new THREE.DepthTexture(1,1),
    samples:Array.from(samples).find(n=>n<=4) || 0,
  });
  function buffer(filter=THREE.LinearFilter) {
    return new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:false,
      minFilter:filter,magFilter:filter});
  }
  const light=buffer(THREE.NearestFilter), narrow=buffer(), wide=buffer();
  const uniforms={
    colorMap:{value:frame.texture},depthMap:{value:frame.depthTexture},
    pixel:{value:new THREE.Vector2()},halfPixel:{value:new THREE.Vector2()},
    tanHalfFov:{value:new THREE.Vector2()},clipPlanes:{value:new THREE.Vector2(camera.near,camera.far)},
    sunlight:{value:null},viewToShadow:{value:new THREE.Matrix4()},sunDirection:{value:new THREE.Vector3()},
    up:{value:new THREE.Vector3()},eyeHeight:{value:0},
    station:{value:1},tunnel:{value:0},lightMap:{value:light.texture},
    smallGlow:{value:narrow.texture},wideGlow:{value:wide.texture},
    source:{value:null},stride:{value:new THREE.Vector2()},extract:{value:true},
  };
  function pass(fragmentShader) {
    return new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false,
      blending:THREE.NoBlending,
    }));
  }
  const shade=pass(visibility), glow=pass(blur), output=pass(finish);
  return function render(){
    renderer.getDrawingBufferSize(size);
    const {x:w,y:h}=size;
    if(frame.width!==w || frame.height!==h){
      frame.setSize(w,h);
      for(const [target,scale] of [[light,2],[narrow,4],[wide,12]])
        target.setSize(Math.ceil(w/scale),Math.ceil(h/scale));
      uniforms.pixel.value.set(1/w,1/h);
      uniforms.halfPixel.value.set(1/light.width,1/light.height);
    }
    renderer.setRenderTarget(frame);
    drawDirect();
    const beyond=Math.abs(camera.position.z)-daylight.value.x;
    uniforms.station.value=(1-daylight.value.y)*(1-THREE.MathUtils.smoothstep(beyond,-10,1));
    uniforms.tunnel.value=THREE.MathUtils.smoothstep(beyond,0,10);
    uniforms.up.value.set(0,1,0).transformDirection(camera.matrixWorldInverse);
    uniforms.eyeHeight.value=camera.position.y;
    uniforms.sunlight.value=sun.shadow.map.depthTexture;
    uniforms.viewToShadow.value.multiplyMatrices(sun.shadow.matrix,camera.matrixWorld);
    uniforms.sunDirection.value.subVectors(sun.position,sun.target.position).transformDirection(camera.matrixWorldInverse);
    const projection=camera.projectionMatrix.elements;
    uniforms.tanHalfFov.value.set(1/projection[0],1/projection[5]);
    renderer.setRenderTarget(light);
    shade.render(renderer);
    for(const target of [narrow,wide]){
      uniforms.source.value=target===narrow ? frame.texture : narrow.texture;
      uniforms.extract.value=target===narrow;
      uniforms.stride.value.set(.82/target.width,.82/target.height);
      renderer.setRenderTarget(target);
      glow.render(renderer);
    }
    renderer.setRenderTarget(null);
    output.render(renderer);
  };
}
