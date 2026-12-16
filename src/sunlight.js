// Project the actual window bays onto the furnishings in train coordinates.
// This adds no shadow pass, and the same shader serves all three cars.
export function cabinLighting(shader, train, sky, centers) {
  shader.uniforms.carOrigin = { value: train.position };
  shader.uniforms.firstCar = { value: centers[0] };
  shader.uniforms.daylight = sky.uniforms.daylight;
  shader.uniforms.sunDir = sky.uniforms.sun;
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', `
    uniform vec3 carOrigin, sunDir;
    uniform float firstCar;
    uniform vec3 daylight;
    float pane(float v, float halfWidth, float penumbra) {
      return 1. - smoothstep(halfWidth-penumbra, halfWidth+penumbra, abs(v));
    }
    vec3 cabinLight(vec3 color) {
      float tunnel = abs(railPoint.z) - daylight.x;
      float inside = smoothstep(-2., 10., tunnel);
      float coast = daylight.y * (1. - inside);
      float bloom = daylight.z;
      vec3 p = railPoint - carOrigin;
      float dz = mod(p.z - firstCar + 8., 16.) - 8.;
      float lamp = pane(mod(railPoint.z+daylight.x,16.)-8., 1., 2.7);
      float ceiling = smoothstep(2.34,2.61,p.y);
      // Cool skylight gives way to the warm fluorescent strips and the
      // repeating tunnel lamps. The phase repeats across both route joins.
      vec3 ambient = mix(vec3(1.), vec3(.29,.31,.49), inside);
      ambient += inside * vec3(.29,.16,.05)*(lamp + ceiling);
      ambient = mix(ambient, vec3(.64,.53,.68), coast);
      color *= mix(ambient, vec3(1.), ceiling*.75);
      if (coast > 0.) {
        float span = max(0.,1.43-p.x);
        float slope = sunDir.z / sunDir.x;
        float hit = dz + span*slope;
        // Include diffuse bounce from the bright water on lower surfaces.
        float h = p.y + span * (.49 + .10*abs(slope));
        float blur = .012+.018*span;
        float bay = abs(hit)-2.68;
        float sash = pane(bay,1.665,blur)*pane(h-1.735,.54,blur);
        sash *= (1.-.87*pane(bay,.036,blur))*(1.-.72*pane(h-2.04,.025,blur));
        float door = abs(mod(hit+2.68,5.36)-2.68)-.38;
        float leaf = pane(door,.237,blur)*pane(h-1.74,.555,blur);
        float opening = max(sash,leaf)*pane(hit,6.1,.05);
        // Shadows match the coastal masts at z = -136 + n * 32.
        float postZ = railPoint.z + (4.15-p.x)*slope;
        float pole = pane(mod(postZ+136.+16.,32.)-16.,.145,.16);
        float sunlit = opening * (1.-.93*pole) * smoothstep(-4.,1.,-tunnel);
        color += coast * (sunlit * (color*vec3(.91,.69,.28)+vec3(.28,.17,.052))
                        + vec3(.09,.044,.012)*smoothstep(-1.4,1.4,p.x));
      }
      return color + vec3(.33,.20,.085)*bloom;
    }
    void main() {`).replace('#include <fog_fragment>', `
    gl_FragColor.rgb = cabinLight(gl_FragColor.rgb);
    #include <fog_fragment>`);
}
