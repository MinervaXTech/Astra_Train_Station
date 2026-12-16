import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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
    float radius = mix(.066,.049,bay);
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
    vec2 drift = vec2(.11,.026)*seconds;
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
      water = mix(vec3(.13,.26,.39),vec3(.29,.47,.60),slope);
      water += vec3(.12,.025,.11)*smoothstep(4.,22.,dist);
      water = mix(water,vec3(.69,.46,.59),smoothstep(13.,133.,dist));
      water = mix(water,vec3(.94,.56,.54),.54*smoothstep(110.,365.,dist));
      water = mix(water,vec3(.36,.28,.48),.55*shade*step(.0,horizon.x)*smoothstep(.0,.08,ridge));
      water += vec3(.32,.13,.075)*light + vec3(.20,.16,.105)*glint;

      // A broad apricot reflection with a narrower broken path of gold below the sun.
      float path = exp((facing-1.)*118.);
      water += vec3(.46,.21,.022)*glow*(.24+slope);
      water += vec3(.89,.62,.23)*path*(.08+1.2*smoothstep(.48,.75,ripple));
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
      float sparkle = smoothstep(.52,.67,ripple+.045*roll);
      float shine = mix(sparkle, .45, smoothstep(47.,150.,dist));
      water += vec3(.87,.31,.06)*glow*(.17+.65*wave);
      water += vec3(.92,.53,.13)*gold*(.13+.8*shine);
      water += vec3(1.,.86,.62)*flare*(.14+1.65*shine);
      float fleck = smoothstep(.66,.8,ripple+.08*roll);
      water += vec3(1.,.92,.67)*fleck*(.2+1.4*gold);
    }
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
function atmosphere(scene, sun, rockMap, skyline) {
  const seconds = { value: 0 };
  const landscape = { value: new THREE.Matrix3() };
  const uniforms = {
    landscape, daylight: { value: new THREE.Vector3() },
    sun: { value: sun.clone() }, noiseMap: { value: weatherMap() },
  };
  const stationBounds = new THREE.Vector4(0,-32,48,64);
  const water = {
    ...uniforms, seconds, rockMap: { value: rockMap },
    shoalBounds: { value: stationBounds }, skyline: { value: skyline },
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
  const seaSun = new THREE.Vector3(1, .183, -.085).normalize();
  return {
    skyColor, uniforms,
    setSeaView(coast) {
      water.rockMap.value = coast ? coast.rockMap : rockMap;
      water.skyline.value = coast ? coast.skyline : skyline;
      water.shoalBounds.value = coast ? coast.bounds : stationBounds;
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

export function headland(scene, start, end, radius, height, color, random, profile, skyline) {
  const points = [], faces = [], colors = [];
  const ridgeColor = new THREE.Color(color);
  const haze = ridgeColor.clone().lerp(new THREE.Color(0xffaea0), radius>200 ? .46 : .33);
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
  const sun = new THREE.Vector3(.106, .204, -1).normalize();
  const rockMap = shoals(station, randomSource(402));
  const skyline = new Uint8Array(384);
  coastalPlants(station, randomSource(248));
  const random = randomSource(107);
  const headlands = new THREE.Group();
  station.add(headlands);
  headland(headlands, -.94, .017, 131, 14, 0xad7990, random);
  headland(headlands, .37, .84, 193, 15, 0xb77991, random,
    [0,.07,.16,.39,.35,.5,.66,.85,.97,.96,.72,.51,.39,.21,.13,.05,0], skyline);
  headland(headlands, 1.16, 1.79, 193, 22, 0x966d90, random,
    [0,.19,.24,.36,.63,.71,.63,.8,.98,.91,.78,.52,.46,.52,.58,.32,.16,.14,.05,0], skyline);
  headland(headlands, 2.3, 6.19, 92, 17, 0x806888, random);

  // Overlapping ridges at different distances leave stretches of open horizon.
  headland(headlands, .58, .96, 128, 6, 0x785c81, random,
    [0,.1,.19,.24,.57,.91,1,.91,.54,.49,.28,.37,.2,.06,0], skyline);
  headland(headlands, 1.36, 1.86, 128, 9, 0x5b507a, random,
    [0,.13,.24,.44,.47,.64,.87,.93,.74,.83,.7,.4,.28,.31,.22,.12,.05,0], skyline);
  headland(headlands, 2.03, 2.23, 128, 5, 0x796087, random,
    [0,.11,.22,.35,.74,1,.78,.47,.43,.23,.14,0], skyline);

  const sky = atmosphere(scene, sun, rockMap, linearMap(skyline,skyline.length,1));
  scene.fog = new THREE.FogExp2(0xffb093, .017);
  scene.add(new THREE.HemisphereLight(0xffe2ff, 0xbfb5f0, 1.25));
  const sunset = new THREE.DirectionalLight(0xffb566, 6.3);
  sunset.target.position.set(0, 1, 10);
  // Light from the seaward limb of the low sun.
  sunset.position.copy(sunset.target.position).addScaledVector(sun, 80);
  sunset.position.x += 4.8;
  sunset.castShadow = true;
  const shadow = sunset.shadow;
  Object.assign(shadow.camera, { left: -18, right: 18, bottom: -10, top: 10, near: 10, far: 140 });
  shadow.camera.updateProjectionMatrix();
  shadow.mapSize.set(2048, 1024);
  shadow.bias = -.00009;
  shadow.normalBias = .015;
  shadow.radius = 2;
  scene.add(sunset, sunset.target);
  return { ...sky, headlands };
}

// Low planting outside the railing, plus the shrubs along the track retaining wall.
function coastalPlants(scene, random) {
  const flowers = [], shrubs = [];
  const petals = [0xeb8ab2, 0xb98ada, 0x9583dc, 0xf8b7ce];
  function bank(x, y, z, radius, flowering) {
    shrubs.push([x, y, z, radius, 0x3c5237]);
    if (!flowering) return;
    for (let i = 0; i < 6; i++) {
      const angle = random()*6.28, r = random()*.78;
      const cx = x+Math.sin(angle)*r*radius, cz = z+Math.cos(angle)*r*radius;
      const cy = y+(.83-r*r*.32)*radius;
      flowers.push([cx, cy, cz, 1, petals[Math.floor(random()*4)]]);
    }
  }
  for (let z=-24; z<34; z+=1.32) {
    bank(-9.17,1,z,.54+random()*.49,false);
    if (z > 2 && z < 34) bank(-10.55,1.55,z,1.5+random()*1.36,false);
    if (z<12 || (z>19.5 && z<30)) bank(4.02,-.18,z,.35+random()*.33,z>18);
  }
  for (let z=13; z<33; z+=.83) {
    bank(-8.42,1.09,z,.39+random()*.16,true);
    bank(-8.29,-1.15,z,.34+random()*.26,false);
  }
  for (let z=12.6; z<19.6; z+=.54) bank(8.03,-.14,z,.33+random()*.18,z>18);
  for (const z of [12.26,19.75]) {
    for (let x=4; x<7.9; x+=.74) bank(x,-.14,z,.36+random()*.19,z>19);
  }
  // Reuse complete sprays and flower heads across the planted edges.
  const leaves = [], florets = [];
  for (let i = 0; i < 22; i++) {
    const angle = random()*6.28, height = random();
    const r = Math.sqrt(1-height*height);
    const leaf = new THREE.BufferGeometry();
    leaf.setAttribute('position', new THREE.Float32BufferAttribute([
      0,0,-.23, -.135,.04,0, 0,-.014,0, .135,.04,0, 0,.11,.23,
    ], 3));
    leaf.setIndex([0,1,2, 2,1,4, 0,2,3, 2,4,3]);
    leaf.computeVertexNormals();
    leaf.rotateX(-random()*.89).rotateY(angle);
    leaf.translate(Math.sin(angle)*r, height*.74, Math.cos(angle)*r);
    leaves.push(leaf);
  }
  for (let i = 0; i < 6; i++) {
    const t = i*2.4, h = i*.25-.35, d = Math.sqrt(1-h*h)*.104;
    const bud = new THREE.OctahedronGeometry(.099);
    bud.rotateY(t).translate(d*Math.sin(t), h*.1, d*Math.cos(t));
    florets.push(bud);
  }
  function plant(list, geometry, foliage = false) {
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshLambertMaterial({
      side: foliage ? THREE.DoubleSide : THREE.FrontSide,
      emissive: list === flowers ? 0x391428 : 0x0f0c08,
    }), list.length);
    const item = new THREE.Object3D();
    list.forEach(([x,y,z,size,color], i) => {
      item.position.set(x,y,z);
      item.scale.setScalar(size);
      item.rotation.y = random()*6.28;
      item.updateMatrix();
      mesh.setMatrixAt(i,item.matrix);
      mesh.setColorAt(i,new THREE.Color(foliage ? (i%2 ? 0x788932 : 0x617736) : color));
    });
    mesh.receiveShadow = true;
    mesh.castShadow = list !== flowers;
    scene.add(mesh);
  }
  const small = shrubs.filter(([, , , radius]) => radius < 1.5);
  const tall = shrubs.filter(([, , , radius]) => radius >= 1.5);
  plant(tall, new THREE.IcosahedronGeometry(1,1).scale(1,.8,1));
  plant(small, new THREE.IcosahedronGeometry(1,0).scale(1,.73,1));
  plant(small, mergeGeometries(leaves), true);
  plant(flowers, mergeGeometries(florets));
}

function shoals(scene, random) {
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(),
    new THREE.MeshPhongMaterial({ color: 0x524757, flatShading: true }), 72);
  // Store the distance to the closest rock edge over the 48 × 64 shoal area.
  const scale = 8;
  const foam = foamMap(new THREE.Vector4(0,-32,48,64), scale);
  const item = new THREE.Object3D();
  for (let i = 0; i < rocks.count; i++) {
    const [x,z] = [[19,5],[15,24],[34,-21],[10,-5]][i%4];
    const a = random()*6.28, r = random()*5;
    const size = (1-r*.14)*(.6+random()*1.48);
    item.position.set(x+Math.sin(a)*r,-2.75,z+Math.cos(a)*r);
    item.scale.set(size, size*.64, size*1.23);
    item.rotation.set(random()*.3,a,random()*.4);
    item.updateMatrix();
    rocks.setMatrixAt(i,item.matrix);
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
