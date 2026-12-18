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
