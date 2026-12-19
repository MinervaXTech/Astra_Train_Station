import * as THREE from 'three';

// The sea-facing view across the concourse is static. Capture it once from
// the gate line. Train movement and sliding doors need no reflection passes.
export function gateGlass() {
  return new THREE.ShaderMaterial({
    uniforms:{station:{value:null}},
    transparent:true, depthWrite:false,
    vertexShader:`
      varying vec3 world, outward;
      varying vec2 panel;
      void main(){
        world = (modelMatrix * instanceMatrix * vec4(position,1.)).xyz;
        outward = normal;
        panel = uv;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
    fragmentShader:`
      uniform samplerCube station;
      varying vec3 world, outward;
      varying vec2 panel;
      void main(){
        vec3 eye = normalize(world-cameraPosition);
        vec3 ray = reflect(eye,outward);
        float incidence = abs(dot(eye,outward));
        float fresnel = .11+.66*pow(1.-incidence,3.);
        float rim = 1.-smoothstep(0.,.024,min(min(panel.x,1.-panel.x),min(panel.y,1.-panel.y)));
        // Correct the reflected floor and ceiling for the height of the pane.
        float level = ray.y>0. ? 3.78 : 0.;
        ray.y *= (level-.65)/(level-world.y);
        vec3 reflection = textureCube(station,normalize(ray)).rgb;
        float tint = .089+.24*rim+.055*(1.-incidence);
        float alpha = fresnel+tint*(1.-fresnel);
        gl_FragColor = vec4(mix(vec3(.036,.12,.126),reflection,fresnel/alpha),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export function reflectPlatform(renderer,scene,glass,train) {
  const target = new THREE.WebGLCubeRenderTarget(512,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const camera = new THREE.CubeCamera(.09,220,target);
  camera.position.set(-3.19,.65,15.3);
  const parked=train.visible;
  glass.visible = train.visible = false;
  camera.update(renderer,scene);
  glass.visible = true;
  train.visible = parked;
  glass.uniforms.station.value = target.texture;
  train.traverse(part=>{
    if(part.material?.isMeshPhysicalMaterial){
      part.material.envMap=target.texture;
      part.material.envMapIntensity=.42;
    }
    const probe=part.material?.uniforms?.station;
    if(probe) probe.value=target.texture;
  });
  renderer.shadowMap.needsUpdate = true;
}

// A local ray intersection keeps the reflection attached to the opposite
// bench, lights and handrails while the rider turns or changes seats.
// The exterior comes through the pane itself, including the moving scenery.
export function passengerGlass(sky,train,center,slide) {
  return new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{
      daylight:sky.uniforms.daylight, grain:sky.uniforms.noiseMap,
      origin:{value:train.position}, first:{value:center}, slide,
    },
    vertexShader:`
      varying vec3 point, inward;
      void main() {
        point=(modelMatrix*vec4(position,1.)).xyz;
        inward=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      varying vec3 point, inward;
      uniform vec3 origin, daylight;
      uniform sampler2D grain;
      uniform float first, slide;
      float band(float x, float width, float blur) {
        return 1.-smoothstep(width-blur,width+blur,abs(x));
      }
      vec3 coach(vec3 p,vec3 r,float rough,float night){
        float travel=2.86/max(.01,abs(r.x));
        vec3 hit=p+travel*r;
        float z=abs(hit.z);
        float bay=z-2.68;
        float blur=rough*(1.+travel*.29);
        float seat=mod(bay+.235,.47)-.235;
        float bench=band(bay,1.64,blur);
        vec3 wall=vec3(.46,.43,.38);
        float window=band(bay,1.67,blur)*band(hit.y-1.73,.55,blur);
        window*=1.-band(bay,.045,blur);
        window*=1.-band(hit.y-2.04,.035,blur);
        float door=abs(mod(hit.z+2.68,5.36)-2.68);
        float gap=slide*step(0.,hit.x)*.76;
        window+=band(door-.38-gap,.23,blur)*band(hit.y-1.74,.55,blur);
        window=max(window,band(door,gap,blur)*step(.01,gap));
        wall=mix(wall,vec3(.045,.06,.075),clamp(window,0.,1.));
        vec3 cloth=hit.x<0. && hit.z<0.?vec3(.018,.14,.16):vec3(.24,.025,.069);
        wall=mix(wall,cloth*(.5+.5*band(seat,.196,blur)),bench*band(hit.y-.82,.34,blur));
        wall=mix(wall,vec3(.11,.105,.098),1.-smoothstep(.11,.41,hit.y));
        wall*=1.-.66*smoothstep(5.85,6.37,z);
        vec3 lid=p+r*((2.58-p.y)/max(.01,r.y));
        float lamp=band(abs(lid.x)-.563,.122,blur)*band(mod(lid.z+1.27,2.54)-1.27,1.15,blur);
        vec3 ceiling=vec3(.41,.4,.37)+lamp*vec3(1.08,1.,.86);
        wall=mix(wall,ceiling,smoothstep(2.53,2.67,hit.y)*(1.-smoothstep(6.,6.5,abs(lid.z))));
        // Intersect the handrail planes on both sides before the wall.
        for(int i=0;i<2;i++){
          float d=(i==0?.715:2.145)/max(.01,abs(r.x));
          vec3 q=p+d*r;
          float u=abs(q.z)-2.68;
          float b=rough*(1.+.28*d);
          float post=band(abs(u)-1.695,.032,b);
          float handle=mod(u+.2365,.473)-.2365;
          float loop=band(length(vec2(handle,q.y-1.953))-.082,.016,b);
          float strap=max(loop,band(handle,.022,b)*band(q.y-2.13,.106,b));
          strap=max(strap,band(q.y-2.255,.027,b))*band(u,1.65,b);
          wall=mix(wall,vec3(.61,.63,.61),post*band(q.y-1.39,1.22,b));
          wall=mix(wall,vec3(.81,.77,.68),strap);
        }
        return wall*mix(vec3(.85,.81,.78),vec3(.46,.48,.58),night);
      }
      void main(){
        vec3 p=point-origin;
        p.z=mod(p.z-first+8.,16.)-8.;
        vec3 view=normalize(point-cameraPosition);
        vec3 ray=reflect(view,inward);
        float cosine=clamp(-dot(view,inward),0.,1.);
        float night=smoothstep(-4.,13.,abs(point.z)-daylight.x);
        float grainValue=texture2D(grain,vec2(p.z+p.x,p.y)*vec2(.56,.21)).r;
        float rough=.011+.019*grainValue;
        vec3 reflection=abs(inward.x)>.9 ? coach(p,ray,rough,night) : vec3(.18,.18,.17);
        float fresnel=.042+.958*pow(1.-cosine,5.);
        float alpha=min(.28,fresnel*(1.+.48*night))+.009*grainValue;
        gl_FragColor=vec4(reflection,alpha);
        #include <colorspace_fragment>
      }`,
  });
}
