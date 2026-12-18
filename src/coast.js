import * as THREE from 'three';

// A repeatable noise field shared by the cloud layers and the wave normals.
export function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function weatherMap() {
  const random = randomSource(417);
  const size = 512;
  const field = new Float32Array(size * size);
  for (let scale = 64; scale >= 1; scale /= 2) {
    const n = size / scale;
    const grid = Float32Array.from({ length: n * n }, () => random() - 0.5);
    const ease = a => a * a * (3 - 2 * a);
    for (let y = 0; y < size; y++) {
      const row = Math.floor(y / scale);
      const v = ease(y / scale - row);
      for (let x = 0; x < size; x++) {
        const col = Math.floor(x / scale);
        const u = ease(x / scale - col);
        const a = row * n, b = (row + 1) % n * n, next = (col + 1) % n;
        const top = grid[a + col] * (1 - u) + grid[a + next] * u;
        const bottom = grid[b + col] * (1 - u) + grid[b + next] * u;
        field[y * size + x] += (top * (1 - v) + bottom * v) * Math.pow(scale / 64, 0.65);
      }
    }
  }
  const bytes = Uint8Array.from(field, a => THREE.MathUtils.clamp(128 + a * 165, 0, 255));
  const map = new THREE.DataTexture(bytes, size, size, THREE.RedFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

const skyColor = `
  uniform mat3 landscape;
  uniform vec3 daylight;
  vec3 sky(vec3 ray) {
    float h = max(0., ray.y);
    float d = distance(ray, sun);
    float light = exp(-3.3*d);
    float bay = daylight.y;
    vec3 color = mix(vec3(1.,.64,.54),vec3(.98,.48,.53),smoothstep(.0,.18,h));
    color = mix(color,vec3(.184,.286,.644),smoothstep(.15,.54,h));
    color = mix(color,vec3(.095,.18,.44),smoothstep(.55,1.,h));
    color += light * vec3(.36,.28,.035);
    vec3 dusk = mix(vec3(1.,.67,.39),vec3(1.,.415,.39),smoothstep(.0,.17,h));
    dusk = mix(dusk,vec3(.22,.34,.68),smoothstep(.13,.42,h));
    dusk = mix(dusk,vec3(.045,.12,.37),smoothstep(.4,.84,h));
    color = mix(color,dusk+light*vec3(.42,.39,.15),bay);

    // Project the view direction onto horizontal cloud layers, with a bright lower rim.
    vec2 uv = (landscape * vec3(ray.xz,0.)).xy / (h+.105);
    vec2 q = uv*.147 + vec2(.36,.67);
    q += .055*(texture2D(noiseMap,q*1.85).r-.5);
    float bank = texture2D(noiseMap,q).r + .19*texture2D(noiseMap,q*3.7).r;
    float rim = texture2D(noiseMap,q + normalize(uv + .001)*.012).r;
    float cover = smoothstep(.52,.63,bank) * smoothstep(.005,.1,h);
    vec3 clouds = mix(vec3(1.,.58,.52),vec3(.34,.30,.56),smoothstep(.04,.62,h));
    clouds += light*vec3(.55,.29,.04);
    clouds = mix(clouds,vec3(1.,.73,.48), clamp((bank-rim-.06)*3.3,0.,1.));
    // Scalloped cloud undersides catch light well past the shadow line.
    vec3 shadow = mix(vec3(.92,.38,.40),vec3(.22,.16,.43),smoothstep(.05,.52,h));
    float edge = 1.-smoothstep(.51,.71,bank-.4*(rim-.5));
    vec3 silver = mix(vec3(1.,.47,.32),vec3(1.,.94,.58),light);
    vec3 bankColor = mix(shadow,silver,edge) + vec3(.72,.33,.12)*light;
    color = mix(color,mix(clouds,bankColor,bay),cover*.89);
    float haze = texture2D(noiseMap,uv*vec2(.16,.49)).r;
    color += vec3(.24,.13,.07)*smoothstep(.6,.93,haze)*smoothstep(.01,.1,h);
    color = mix(color,vec3(1.,.81,.39),.76*exp(-7.*d));
    color += vec3(.23,.22,.12)*exp(-10.*d);
    float halo = exp(-11.*d);
    float streak = exp(-abs(ray.y-sun.y)*172.-d*3.9);
    color += bay * vec3(1.,.63,.24) * (.33*halo+.27*streak);
    // Soft forward scattering fans out through the gaps between clouds.
    float shafts = texture2D(noiseMap,normalize(ray-sun+.00001).zy*.34).r;
    color += bay * vec3(.23,.156,.043)*shafts*exp(-3.8*d);
    color += daylight.z * vec3(.48,.32,.18);
    if (bay < .5) {
      vec3 air = mix(vec3(.99,.895,.816), vec3(.49,.67,.84), smoothstep(.0,.46,h));
      vec3 vapor = mix(vec3(.82,.82,.82), vec3(1.,.98,.92), edge);
      color = mix(air,vapor,cover*.61) + vec3(.5,.31,.18)*light*.39;
      color += vec3(1.,.84,.60)*exp(-18.*d);
    }
    float radius = mix(.021,.049,bay);
    return mix(color,vec3(1.,1.,.95),1.-smoothstep(radius-.002,radius+.002,d));
  }`;

// Sample waves and foam in the same coordinates as the rocks on each section.
const seaColor = `
  uniform mat3 landscape;
  uniform vec3 daylight;
  uniform sampler2D skyline;
  uniform float seconds;
  uniform sampler2D rockMap;
  uniform vec4 shoalBounds;
  vec3 sea(vec3 ray) {
    vec2 p = (landscape * vec3(world.xz,1.)).xy;
    float dist = distance(cameraPosition,world);
    vec2 bearing = ray.xz / max(.001,length(ray.xz));
    float facing = max(0.,dot(bearing,normalize(sun.xz)));

    // Long swells travel towards the shore. Two crossing sets of small
    // ripples break up the highlights without moving the horizon.
    // Slow oblique swell deforms both shorter wave trains. Keep the
    // phases in the same frame as the lighthouse even on the curve.
    vec2 ocean = mat2(.86,.51,-.51,.86)*p;
    vec2 longWave = sin(ocean*vec2(.37,.61)+seconds*vec2(.78,-.96));
    vec2 drift = vec2(.11,.026)*seconds+.23*longWave;
    float swell = texture2D(noiseMap,(p+drift)*vec2(.19,.038)).r;
    float crossWave = texture2D(noiseMap,(p-drift.yx)*vec2(.06,.24)).r;
    vec2 bend = vec2(crossWave,swell)-.5;
    float crest = texture2D(noiseMap,(p+drift)*vec2(.84,.096)+bend*.42).r;
    float detail = texture2D(noiseMap,(p-drift.yx)*vec2(.12,.88)+bend*.41).r;
    // Foreshortening favours the crests running across the line of sight.
    vec2 localBearing = (landscape * vec3(bearing,0.)).xy;
    float across = .13+.74*localBearing.x*localBearing.x;
    float ripple = mix(.43*crossWave+.57*detail,.43*swell+.57*crest,across);
    float slope = smoothstep(.29,.74,ripple);
    float light = smoothstep(.54,.76,ripple);
    float glint = smoothstep(.65,.76,ripple);

    // Resolve the reflected solar disc on tilted facets. Transform both
    // the view and sun into shore space before comparing the half-vector.
    vec3 halfway = normalize(sun-ray);
    vec2 target = (landscape*vec3(halfway.xz,0.)).xy;
    vec2 tilt = .054*longWave+.38*bend+.45*(vec2(crest,detail)-.5);
    vec2 error = target-tilt;
    float width = .078+.072*smoothstep(25.,135.,dist);
    float facet = exp(-dot(error,error)/(width*width));
    float fresnel = .04+.96*pow(1.-clamp(-ray.y,0.,1.),5.);
    float specular = facet*(.65+.8*fresnel)*smoothstep(.55,.99,facing);

    // Sample the island profiles in the reflected direction. Ripple slope
    // breaks the silhouettes into bands without a second render pass.
    vec2 horizon = normalize((landscape * vec3(cameraPosition.xz + bearing*155.,1.)).xy);
    float u = .5+.5*horizon.y+.035*(crest-detail);
    float ridge = texture2D(skyline,vec2(u,.5)).r;
    float elevation = -ray.y + .13*(ripple-.5);
    float shade = smoothstep(.0,.04,ridge*.15+.024-elevation);
    float glow = pow(facing,6.);
    vec3 water;
    float roll = 0.;
    if (daylight.y < .5) {
      // Cool, translucent shallows, then sky colour at grazing angles.
      water = mix(vec3(.19,.32,.45),vec3(.37,.51,.62),slope);
      water += vec3(.025,.066,.07)*smoothstep(4.,22.,dist);
      water = mix(water,vec3(.40,.58,.73),smoothstep(13.,133.,dist));
      water = mix(water,vec3(.88,.82,.70),.54*smoothstep(110.,365.,dist));
      water = mix(water,vec3(.29,.43,.51),.55*shade*step(.0,horizon.x)*smoothstep(.0,.08,ridge));
      // Reflect the lighthouse and rocky point by projecting the ray onto
      // a vertical plane through the island. Wave normals break its outline.
      vec2 island = vec2(47.,-35.)-cameraPosition.xz;
      float depth = dot(bearing,island);
      float offset = length(island-bearing*depth);
      float rise = (depth-length(world.xz-cameraPosition.xz))*(-ray.y)
                   + (ripple-.5)*3.5;
      float along = offset+1.72*(crest-detail);
      float bank = 5.4-.064*along*along + (swell-.5)*1.9;
      float inFront = step(0.,depth)*smoothstep(-.4,.5,rise);
      float reflection = (1.-smoothstep(bank-.55,bank+.55,rise))*inFront;
      water = mix(water,vec3(.18,.26,.31),reflection*(.78-.39*slope));
      float tower = (1.-smoothstep(.28,1.05,abs(along)))*smoothstep(4.6,5.7,rise)
                  * (1.-smoothstep(10.8,12.1,rise))*inFront;
      water = mix(water,vec3(.89,.79,.70),.39*tower);
      // Break up the reflection of the moored hulls below the waterline.
      for(int i=0;i<4;i++){
        vec2 anchor = i==0 ? vec2(38.,-18.) : i==1 ? vec2(54.,16.)
                     : i==2 ? vec2(78.,6.) : vec2(42.,42.);
        vec2 delta=anchor-p;
        float beyond=dot(delta,bearing);
        float side=length(delta-bearing*beyond)+.82*(detail-crest);
        float band=smoothstep(-.4,.8,beyond)*(1.-smoothstep(.23,.71,beyond*(-ray.y)));
        float hull=(1.-smoothstep(1.4,2.55,side))*band;
        water=mix(water,mix(vec3(.11,.22,.26),vec3(.88,.85,.77),light),hull*.75);
      }
      // Fade unresolved crests before they form stripes at the horizon.
      float resolved = 1.-smoothstep(39.,100.,dist);
      water = mix(vec3(.48,.59,.69)+.063*(swell-.5),water,.36+.64*resolved);
      water += vec3(.21,.19,.17)*(light+.82*glint)*resolved;

      // A broad apricot reflection with a narrower broken path of gold below the sun.
      float path = exp((facing-1.)*118.);
      water += vec3(.125,.085,.056)*glow*(.24+slope*resolved);
      float sparkle = .4*light+.96*specular;
      water += vec3(1.,.78,.54)*path*mix(.16,.05+1.19*sparkle,resolved)*(1.-reflection);
    } else {
      // Violet troughs and broken metallic highlights. Filter the distant
      // glitter into a steady glow as wavelengths become subpixel.
      roll = sin(dot(p,vec2(1.12,.31)) + seconds*1.23 + swell*3.);
      float wave = clamp(.12+.77*slope+.11*roll,0.,1.);
      water = mix(vec3(.05,.14,.31),vec3(.16,.59,.71),wave);
      water = mix(water,vec3(.25,.21,.48)+vec3(.42,.25,.24)*wave,smoothstep(6.,37.,dist));
      water = mix(water,vec3(.98,.48,.42),smoothstep(34.,190.,dist)*.83);
      water += vec3(.55,.30,.19)*glint;
      water = mix(water,vec3(.32,.19,.39),.56*shade*step(0.,horizon.x)*smoothstep(.0,.08,ridge));
      float gold = exp((facing-1.)*45.);
      float flare = exp((facing-1.)*230.);
      float sparkle = .22*light+1.32*specular;
      float shine = mix(sparkle, .28, smoothstep(65.,180.,dist));
      water += vec3(.87,.31,.06)*glow*(.17+.65*wave);
      water += vec3(.92,.53,.13)*gold*(.13+.8*shine);
      water += vec3(1.,.86,.62)*flare*(.14+1.65*shine);
      float fleck = specular*(.52+.48*glint);
      water += vec3(1.,.92,.67)*fleck*(.2+1.4*gold);
    }
    water += vec3(1.,.82,.58)*specular*(1.-shade)*.52;
    water += daylight.z*vec3(.49,.34,.2);

    // A baked distance field follows the existing shoals.
    vec2 uv = (p-shoalBounds.xy)/shoalBounds.zw;
    float shoal = texture2D(rockMap,uv).r;
    float rim = shoal + .36*(crest-.5) + .25*(detail-.5) + .38*(world.y+2.65);
    water *= 1.-.47*smoothstep(.44,.83,shoal);
    water += vec3(.66,.61,.55)*(1.-smoothstep(.008,.101,abs(rim-.57)))*(.37+.63*slope);
    float surf = rim + .087*roll + .07*sin(seconds*2.+shoal*14.);
    float wash = smoothstep(.16,.6,surf)*(1.-smoothstep(.69,.94,surf));
    vec3 foam = mix(vec3(.53,.84,.95),vec3(1.,.96,.8),glow);
    water += smoothstep(.01,.19,shoal)*daylight.y*foam*(.46*wash + .48*(1.-smoothstep(.0,.066,abs(surf-.34))));
    if(daylight.y < .5) {
      float reach = smoothstep(.04,.48,shoal);
      float broken = smoothstep(.33,.71,detail*.57+crest*.43);
      float lace = 1.-smoothstep(.006,.064,abs(surf-.31));
      water = mix(water,vec3(.11,.24,.27),reach*(.57-.31*broken));
      water += vec3(.92,.96,1.)*(.36*wash+.45*lace)*(.22+.78*broken)*reach;
    }
    return water;
  }`;

function seaSurface() {
  // Pack most vertices around the walkable shore. The outer cells reach
  // the horizon, where displacement fades out.
  const grid = new THREE.PlaneGeometry(2, 2, 72, 72);
  const positions = grid.getAttribute('position');
  const spread = t => t * (40 + 390 * t*t*t*t*t*t);
  for (let i = 0; i < positions.count; i++) {
    positions.setXYZ(i, spread(positions.getX(i)), spread(positions.getY(i)), 0);
  }
  return grid;
}

const displaceSea = `
  // The grid follows the eye, but wave phases stay anchored to the rocks.
  world.xz += cameraPosition.xz;
  vec2 p = (landscape * vec3(world.xz,1.)).xy;
  float wave = .077*sin(p.x*.92 + p.y*.33 + seconds*1.08)
             + .042*sin(p.x*.51 - p.y*1.13 + seconds*1.35);
  world.y += wave * (1. - smoothstep(29.,72.,length(position.xy)));
`;

// These shaders specify the sunset palette directly in display space.
export const seaSun = new THREE.Vector3(1, .183, -.085).normalize();

function atmosphere(scene, sun, rockMap, skyline, noiseMap) {
  const seconds = { value: 0 };
  const landscape = { value: new THREE.Matrix3() };
  const uniforms = {
    landscape, daylight: { value: new THREE.Vector3() },
    sun: { value: sun.clone() }, noiseMap: { value: noiseMap },
  };
  const water = {
    ...uniforms, seconds, rockMap: { value: rockMap },
    shoalBounds: { value: bayBounds }, skyline: { value: skyline },
  };
  for (const sky of [true, false]) {
    const geometry = sky ? new THREE.SphereGeometry(480, 48, 32) : seaSurface();
    const surface = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: sky ? uniforms : water,
      side: sky ? THREE.BackSide : THREE.FrontSide,
      depthWrite: !sky,
      vertexShader: `
        varying vec3 world;
        uniform float seconds;
        uniform mat3 landscape;
        void main(){
          world = (modelMatrix * vec4(position,1.)).xyz;
          ${sky ? 'world += cameraPosition;' : displaceSea}
          gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
        }`,
      fragmentShader: `
        varying vec3 world;
        uniform vec3 sun;
        uniform sampler2D noiseMap;
        ${sky ? skyColor : seaColor}
        void main(){
          vec3 ray = normalize(world-cameraPosition);
          gl_FragColor = vec4(${sky ? 'sky' : 'sea'}(ray),1.);
        gl_FragColor = sRGBTransferEOTF(gl_FragColor);
        #include <colorspace_fragment>
        }`,
    }));
    if (!sky) {
      surface.rotation.x = -Math.PI / 2;
      surface.position.y = -2.65;
      const start = performance.now();
      surface.onBeforeRender = () => {
        seconds.value = (performance.now() - start) * .001;
      };
    }
    surface.renderOrder = sky ? 3 : 2;
    scene.add(surface);
  }

  return {
    skyColor, uniforms,
    setSeaView(coast) {
      water.rockMap.value = coast ? coast.rockMap : rockMap;
      water.skyline.value = coast ? coast.skyline : skyline;
      water.shoalBounds.value = coast ? coast.bounds : bayBounds;
      if (coast) {
        // Invert the shoreline's translation and yaw for the ocean shader.
        const { x, z } = coast.position;
        const a = coast.rotation.y, c = Math.cos(a), s = Math.sin(a);
        landscape.value.set(c,-s,s*z-c*x, s,c,-s*x-c*z, 0,0,1);
        uniforms.sun.value.copy(seaSun).applyAxisAngle(coast.up, a);
      } else {
        landscape.value.identity();
        uniforms.sun.value.copy(sun);
      }
    },
  };
}

const dayHaze=0xd6d5ce;

export function headland(scene, start, end, radius, height, color, random, profile, skyline, hazeColor=0xffaea0) {
  const points = [], faces = [], colors = [];
  const ridgeColor = new THREE.Color(color);
  const station = hazeColor===dayHaze;
  if(station) ridgeColor.lerp(new THREE.Color(0xadbcd1),radius>200 ? .39 : .09);
  const haze = ridgeColor.clone().lerp(new THREE.Color(hazeColor), station ? .25 : radius>200 ? .46 : .33);
  let variation = 0;
  for (let i = 0; i <= 160; i++) {
    const t = i / 160, angle = start + t * (end - start);
    const x = Math.sin(angle) * radius, z = -Math.cos(angle) * radius;
    variation = variation * .84 + (random() - .5) * .08;
    let ridge;
    if (profile) {
      // Hand-shaped summits with a seeded, irregular tree line.
      const u = (profile.length-1)*t, k = Math.min(Math.floor(u),profile.length-2);
      ridge = THREE.MathUtils.lerp(profile[k],profile[k+1],u-k);
      ridge *= 1 + variation + .033*Math.sin(t*49);
      // Encode angular height along the seaward half of the horizon.
      if (skyline) {
        const bin = Math.round((.5 + .5*z/radius) * (skyline.length-1));
        const level = Math.min(255, Math.round(255*height*ridge/(radius*.15)));
        skyline[bin] = Math.max(skyline[bin], level);
      }
      const top = ridgeColor.clone().lerp(haze,1-Math.min(1,ridge*1.8));
      // Pale sunward flanks separate the overlapping folds at a distance.
      if (radius > 200) top.lerp(haze, .18*(1+Math.sin(t*23+variation*9)));
      if(station){
        const folds=Math.sin(53*t+variation*12)*.057+Math.cos(98*t)*.026+variation*.52;
        top.multiplyScalar(.88+folds);
      }
      colors.push(...haze.toArray(),...top.toArray());
    } else {
      ridge = Math.sin(Math.PI*t) * (.65 + .18*Math.sin(17*t) + .1*Math.cos(35*t) + variation);
    }
    points.push(x, -3, z, x, -2.65 + height*ridge, z);
    const j = 2 * i;
    if (i) faces.push(j-2, j-1, j, j, j-1, j+1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  if (profile) geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(faces);
  scene.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color: profile ? 0xffffff : color, vertexColors: !!profile, side: THREE.DoubleSide, fog: false,
  })));
}

export function createCoast(scene, station) {
  const sun = new THREE.Vector3(1, .435, -.596).normalize();
  const noiseMap = weatherMap();
  const rockMap = shoals(station, randomSource(402), noiseMap);
  const skyline = new Uint8Array(384);

  const random = randomSource(107);
  const headlands = new THREE.Group();
  station.add(headlands);
  headland(headlands, -.94, .017, 131, 14, 0xa4b3b5, random);
  headland(headlands, .11, 1.69, 219, 29, 0x8094a3, random,
    [0,.07,.16,.39,.35,.5,.66,.85,.97,.96,.72,.51,.39,.21,.13,.05,0], skyline, dayHaze);
  headland(headlands, 1.04, 2.69, 193, 22, 0x7e939d, random,
    [0,.19,.24,.36,.63,.71,.63,.8,.98,.91,.78,.52,.46,.52,.58,.32,.16,.14,.05,0], skyline, dayHaze);
  headland(headlands, 2.3, 6.19, 92, 17, 0x87999a, random);

  // Overlapping ridges at different distances leave stretches of open horizon.
  headland(headlands, .32, .92, 128, 10, 0x57787b, random,
    [0,.1,.19,.24,.57,.91,1,.91,.54,.49,.28,.37,.2,.06,0], skyline, dayHaze);
  headland(headlands, 1.36, 1.86, 128, 9, 0x546f78, random,
    [0,.13,.24,.44,.47,.64,.87,.93,.74,.83,.7,.4,.28,.31,.22,.12,.05,0], skyline, dayHaze);
  headland(headlands, 2.03, 2.23, 128, 5, 0x648488, random,
    [0,.11,.22,.35,.74,1,.78,.47,.43,.23,.14,0], skyline, dayHaze);

  const spurs=randomSource(716);
  headland(headlands,.48,1.56,166,15,0x627a8b,spurs,
    [0,.21,.44,.52,.51,.72,.83,.78,.62,.65,.42,.47,.52,.33,.29,.08,0],skyline,dayHaze);
  headland(headlands,1.05,1.95,276,39,0x91a1b8,spurs,
    [0,.23,.55,.54,.63,.84,1,.93,.71,.79,.77,.56,.44,.46,.32,.22,0],skyline,dayHaze);

  // Interpolate empty bins between angular samples so the reflection is
  // continuous where the far mountains cover a wide part of the bay.
  for (let i=1;i<skyline.length-1;i++) {
    if (skyline[i]) continue;
    let end=i;
    while (end<skyline.length && !skyline[end]) end++;
    if (end-i<=4 && end<skyline.length) {
      for(let k=i;k<end;k++) skyline[k]=THREE.MathUtils.lerp(
        skyline[i-1],skyline[end],(k-i+1)/(end-i+1));
    }
    i=end;
  }
  // Reuse the weather field for lit spurs and tree cover, with a longer
  // wavelength and less contrast on the far side of the strait.
  for(const hill of headlands.children) {
    hill.material.onBeforeCompile=shader=>{
      shader.uniforms.terrain={value:noiseMap};
      const coord='varying vec3 ridgePoint;\n';
      shader.vertexShader=coord+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nridgePoint=position;');
      shader.fragmentShader=coord+'uniform sampler2D terrain;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float radius=length(ridgePoint.xz);
        // Unwrap the arc before sampling so no view stretches the texture edge-on.
        vec2 slope=vec2(radius*atan(ridgePoint.z,ridgePoint.x),ridgePoint.y);
        slope.x+=slope.y*.28+radius;
        slope.y+=texture2D(terrain,slope*.014).r*2.;
        float folds=texture2D(terrain,slope*.012).r;
        float trees=texture2D(terrain,slope*.18).r;
        float air=smoothstep(110.,270.,radius);
        float shade=(folds-.5)*.33+(trees-.5)*.29;
        diffuseColor.rgb *= 1.+shade*(1.-.7*air);
        float mist=exp(-.127*max(0.,ridgePoint.y+2.65));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.59,.64,.72),mist*air*.34);
      `);
    };
  }
  const sky = atmosphere(scene, sun, rockMap, linearMap(skyline,skyline.length,1),noiseMap);
  scene.fog = new THREE.FogExp2(0xc9d1df, .0095);
  const bounce = new THREE.HemisphereLight(0xcbd9ef, 0xf0d7b9, 1.55);
  scene.add(bounce);
  const sunset = new THREE.DirectionalLight(0xffd2a2, 6.55);
  sunset.target.position.set(0, 1, 0);
  // Light from the seaward limb of the low sun.
  sunset.position.copy(sunset.target.position).addScaledVector(sun, 80);

  sunset.castShadow = true;
  const shadow = sunset.shadow;
  // Align the long shadow-map axis with the platform projected onto the light plane.
  shadow.camera.up.set(-sun.y,sun.x,0).normalize();
  Object.assign(shadow.camera, { left: -35, right: 35, bottom: -9, top: 9, near: 43, far: 117 });
  shadow.camera.updateProjectionMatrix();
  shadow.mapSize.set(4096, 1024);
  shadow.bias = -.000035;
  shadow.normalBias = .009;
  shadow.radius = 2.15;
  scene.add(sunset, sunset.target);
  const dayFog=scene.fog.color.clone(), eveningFog=new THREE.Color(0xffb093);
  let atSea = false;
  return { ...sky, headlands, setSeaView(coast, tunnelDepth) {
    sky.setSeaView(coast);
    const evening=coast ? 1 : THREE.MathUtils.smoothstep(tunnelDepth,0,12);
    scene.fog.color.lerpColors(dayFog,eveningFog,evening);
    scene.fog.density=.0095+.0075*evening;
    // The track curves in landscape space. Keep the sun fixed relative
    // to the islands while the train's tangent frame turns beneath it.
    sunset.position.copy(sunset.target.position).addScaledVector(sky.uniforms.sun.value, 80);
    if (atSea === !!coast) return;
    atSea = !!coast;
    bounce.color.set(atSea ? 0xffe2ff : 0xcbd9ef);
    bounce.groundColor.set(atSea ? 0xbfb5f0 : 0xf0d7b9);
    bounce.intensity = atSea ? 1.25 : 1.55;
    sunset.color.set(atSea ? 0xffb566 : 0xffd2a2);
    sunset.intensity = atSea ? 6.3 : 6.55;
  }};

}

const bayBounds=new THREE.Vector4(0,-50,64,90);
function shoals(scene, random, grain) {
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,1),
    new THREE.MeshPhongMaterial({ color: 0x797571, flatShading: true, shininess:7 }), 72);
  // Store the distance to the closest rock edge including the lighthouse shore.
  const scale = 8;
  const foam = foamMap(bayBounds, scale);
  for(let j=0;j<32;j++) {
    const a=2*Math.PI*j/32;
    foam.add(47+8.6*Math.sin(a),-35+5.65*Math.cos(a),2.25);
  }
  const item = new THREE.Object3D();
  const tint = new THREE.Color();
  rocks.material.onBeforeCompile=shader=>{
    shader.uniforms.stone={value:grain};
    const varying='varying vec3 stonePoint;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nstonePoint=(instanceMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader=varying+'uniform sampler2D stone;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 seam=stonePoint.xz+stonePoint.y*vec2(.62,1.63);
      float veins=texture2D(stone,seam*.48).r;
      float wet=smoothstep(-2.59,-2.31,stonePoint.y+veins*.21);
      diffuseColor.rgb *= (.44+.69*wet)*(.46+veins);
    `);
  };
  for (let i = 0; i < rocks.count; i++) {
    const [x,z] = [[19,5],[15,24],[34,-21],[10,-5]][i%4];
    const a = random()*6.28, r = random()*5;
    const size = (1-r*.14)*(.6+random()*1.48);
    item.position.set(x+Math.sin(a)*r,-2.75,z+Math.cos(a)*r);
    item.scale.set(size, size*.64, size*1.23);
    item.rotation.set(random()*.3,a,random()*.4);
    item.updateMatrix();
    rocks.setMatrixAt(i,item.matrix);
    rocks.setColorAt(i,tint.setScalar(.53+.46*Math.sin(i*1.63)**2));
    foam.add(item.position.x, item.position.z, size);
  }
  scene.add(rocks);
  return foam.texture;
}

export function foamMap(bounds, scale) {
  const width = bounds.z*scale, height = bounds.w*scale;
  const coast = new Uint8Array(width*height);
  function add(x, z, size) {
    const u = (x-bounds.x)*scale, v = (z-bounds.y)*scale;
    const extent = (size+1.7)*scale;
    for (let j = Math.max(0,Math.floor(v-extent)); j < Math.min(v+extent,height); j++) {
      for (let k = Math.max(0,Math.floor(u-extent)); k < Math.min(u+extent,width); k++) {
        const d = Math.hypot(k+.5-u,j+.5-v)/scale - size*.91;
        const edge = THREE.MathUtils.clamp(.69-d*.44,0,1);
        coast[j*width+k] = Math.max(coast[j*width+k],Math.round(255*edge));
      }
    }
  }
  return { add, texture: linearMap(coast,width,height) };
}

export function linearMap(data, width, height) {
  const map = new THREE.DataTexture(data, width, height, THREE.RedFormat);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}
