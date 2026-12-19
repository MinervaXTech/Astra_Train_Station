import { passengerGlass } from './glass.js';
import { cabinLighting, coachFinish } from './sunlight.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { cabin, makeInteriors, doorLining } from './carriage.js';
import { createDoorways } from './doors.js';
import { canvasTexture, flare } from './materials.js';

const cream = 0xffedcf, orange = 0xd54b2d, navy = 0x24283c;
const rubber = 0x343435, steel = 0x535264, rim = 0xb6afaa, silver = 0xe0d7c9;
const quarterTurn = Math.PI / 2;
const doorOffsets = [-5.36, 0, 5.36];

// Use the coast's sky function and cloud map in the reflected direction. No
// second scene render. The dim shapes behind the glass move with parallax.
function glazing({ skyColor, uniforms }, train) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms, station: {value:null}, trainPosition: { value: train.position }, startZ: { value: train.position.z } },
    vertexShader: `
      varying vec3 world, outward;
      void main() {
        vec4 point = vec4(position, 1.);
        #ifdef USE_INSTANCING
          point = instanceMatrix * point;
        #endif
        world = (modelMatrix * point).xyz;
        outward = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
      }`,
    fragmentShader: `
      varying vec3 world, outward;
      uniform vec3 sun;
      uniform samplerCube station;
      uniform vec3 trainPosition;
      uniform float startZ;
      uniform sampler2D noiseMap;
      ${skyColor}
      void main() {
        vec3 view = normalize(world - cameraPosition);
        vec3 ray = reflect(view, normalize(outward));
        float incidence = min(1., abs(dot(view, outward)));
        float grazing = pow(1. - incidence, 3.);
        float h = ray.y;
        vec3 reflected = sky(ray);
        // Tint the upper glass blue, keeping a thin, warm horizon above the sea.
        float tint = smoothstep(1.58, 2.47, world.y);
        reflected *= mix(vec3(.85,.9,.92), vec3(.39,.61,.78), tint);
        float shore = -.022 + .003*sin(ray.x*23.) + .004*cos(ray.z*51.);
        vec3 water = mix(vec3(.21, .2, .36), vec3(.38, .46, .52), exp(-abs(h)*17.));
        reflected = mix(water, reflected, smoothstep(shore-.006, shore+.003, h));
        reflected += vec3(.14, .13, .11)*exp(-abs(h)*34.);
        vec3 inside = vec3(.093, .102, .129);
        if (abs(outward.x) > .9) {
          // Intersect the reflected ray with the station canopy and stanchions.
          vec3 post = world + ray * ((1.28-world.x) / max(.06, ray.x));
          if (abs(post.z) < 29. && ray.x > .1) {
            float dz = abs(mod(post.z+2.,6.)-3.);
            reflected *= mix(.36,1.,smoothstep(.09,.15,dz));
            vec3 roof = world + ray*((3.82-world.y)/max(.01,ray.y));
            if (ray.y > .01 && roof.x < 3.45 && abs(roof.z)<30.) {
              reflected *= .28 + .1*cos(roof.z*6.28);
              reflected += vec3(.7,.7,.64)*(1.-smoothstep(.05,.12,abs(roof.x+.78)));
            }
          }
          vec3 p = world + view * (.36 / max(.12, incidence));
          // Interior lights and straps ride with the car, reflections stay in world space.
          p.z -= trainPosition.z - startZ;
          float u = abs(fract(p.z*.746)-.5);
          float lamp = (1.-smoothstep(.015, .025, abs(p.y-2.34))) * (1.-smoothstep(.39, .41, u));
          inside += vec3(.94, .59, .26) * (lamp + .16*exp(-abs(p.y-2.34)*9.));
          float strap = abs(fract(p.z*2.238)-.5)/2.238;
          float ring = abs(length(vec2(strap, p.y-2.105))-.055);
          float stem = max(strap-.009, abs(p.y-2.24)-.08);
          inside += vec3(.57, .42, .29)*(1.-smoothstep(.004, .012, min(ring, stem)));
          inside *= .65+.35*smoothstep(.009, .021, u);
        }
        // The near windscreen catches the sky above the overhead gantry.
        if (outward.z > .9) {
          float cable = abs(ray.y-.19+ray.x*.35);
          reflected *= 1.-.53*(1.-smoothstep(.0007,.004,cable));
          reflected += vec3(.13,.09,.04)*smoothstep(1.62,2.2,world.y);
        }
        // The station probe already excludes the train. Fade it out before
        // entering either portal, leaving the sunset and tunnel glass alone.
        float platform = (1.-daylight.y)*(1.-smoothstep(25.,40.,abs(world.z)));
        vec3 platformLight = textureCube(station,ray).rgb;
        platformLight = pow(max(platformLight,vec3(0.)),vec3(.455));
        reflected = mix(reflected,platformLight,platform*.57);
        float mottling=texture2D(noiseMap,world.xy*vec2(.61,.17)).r;
        vec3 color = mix(inside, reflected, .4+.5*grazing);
        float alpha=1.;
        if(outward.z>.9){
          color=mix(vec3(.045,.111,.137),reflected,.56+.32*grazing);
          alpha=gl_FrontFacing ? .39+.43*grazing : .095;
          float u=abs(world.x-trainPosition.x);
          float inset=min(max(.276-u,.3965-abs(u-.947)),.56-abs(world.y-1.8));
          float drops=texture2D(noiseMap,world.xy*vec2(6.31,3.73)).r;
          float film=smoothstep(.53,.83,drops)*(1.-smoothstep(.035,.36,inset));
          color*=.57+.43*smoothstep(.0,.128,inset);
          color+=vec3(.057,.051,.042)*film;
          color+=platform*vec3(.19,.12,.053)*exp(-13.*abs(world.y-2.397));
        }
        color *= 1.+platform*(mottling-.5)*.085;
        color += vec3(.5, .32, .12)*exp(-9.*distance(ray, sun));
        gl_FragColor = vec4(color, alpha);
        gl_FragColor = sRGBTransferEOTF(gl_FragColor);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

// Bake the narrow pinstripe and main band around the same rounded corners
// as the body. Map by height so neither line bulges at the ends.
function enamel() {
  const map = canvasTexture(1024, 512, ctx => {
    for (const [bottom, top, color] of [
      [0, 3.1, cream], [.44, .76, orange], [.81, .85, orange], [0, .125, steel],
    ]) {
      ctx.fillStyle = '#' + color.toString(16);
      ctx.fillRect(0, 512*(1-top/3.1), 1024, 512*(top-bottom)/3.1);
    }
    // The central opening also masks the connecting ends of the shell.
    for (const z of doorOffsets) {
      ctx.clearRect(512 + (z-.77)*64, 512*(1-2.54/3.1), 1.54*64, 2.42*512/3.1);
    }
  });
  map.anisotropy = 4;
  return new THREE.MeshPhysicalMaterial({
    map, alphaTest:.5, metalness:.18, roughness:.42, clearcoat:.48, clearcoatRoughness:.27,
  });
}

// Static parts share one draw per finish per car. Separate cars can still be culled.
function fittings(parent, metal, paint) {
  const batches = new Map();
  function add(geometry, finish, x, y, z) {
    if (!geometry.index) geometry = mergeVertices(geometry);
    geometry.translate(x, y, z);
    if (typeof finish === 'number') {
      const color = new THREE.Color(finish);
      const colors = new Float32Array(geometry.attributes.position.count*3);
      for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      finish = metal;
    }
    if (!batches.has(finish)) batches.set(finish, []);
    batches.get(finish).push(geometry);
  }
  function box(color, x, y, z, w, h, d, radius=0) {
    add(radius ? new RoundedBoxGeometry(w, h, d, 1, radius) : new THREE.BoxGeometry(w, h, d), color, x, y, z);
  }
  function disc(color, x, y, z, radius, depth, side=false) {
    const segments = side && radius < .2 ? 10 : 20;
    const g = new THREE.CylinderGeometry(radius, radius, depth, segments);
    if (side) g.rotateZ(quarterTurn);
    else g.rotateX(quarterTurn);
    add(g, color, x, y, z);
  }
  function bar(color, start, end, width, depth=width) {
    const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
    const delta = b.clone().sub(a);
    const g = new THREE.BoxGeometry(width, delta.length(), depth);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()));
    add(g, color, ...a.lerp(b, .5).toArray());
  }
  // Rounded plates facing the cab (+Z) or a side (+X/-X).
  function plate(finish, x, y, z, w, h, r, side=0) {
    const shape = new THREE.Shape();
    const a = w/2, b = h/2;
    shape.moveTo(-a+r, -b);
    shape.lineTo(a-r, -b).quadraticCurveTo(a, -b, a, -b+r);
    shape.lineTo(a, b-r).quadraticCurveTo(a, b, a-r, b);
    shape.lineTo(-a+r, b).quadraticCurveTo(-a, b, -a, b-r);
    shape.lineTo(-a, -b+r).quadraticCurveTo(-a, -b, -a+r, -b);
    const g = new THREE.ShapeGeometry(shape, r < .05 ? 2 : 4);
    g.rotateY(side*quarterTurn);
    add(g, finish, x, y, z);
  }
  function flush() {
    for (const [material, parts] of batches) {
      // Plates are built from the shell out. Draw the outermost surfaces
      // first so the depth test discards the layers concealed behind them.
      const mesh = new THREE.Mesh(mergeGeometries(parts.reverse()), material);
      if (material.isShaderMaterial) mesh.renderOrder = -1;
      mesh.castShadow = mesh.receiveShadow = material === metal || material === paint;
      parent.add(mesh);
    }
  }
  return { add, box, disc, bar, plate, flush };
}

function sign(text, color, background) {
  const map = canvasTexture(512, 96, ctx => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 512, 96);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.font = 'bold 68px "Noto Sans CJK JP", "Yu Gothic", sans-serif';
    ctx.fillText(text, 256, 73, 484);
  });
  map.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map });
}

function sidePanels({ box, plate }, side, glass) {
  const panel = (finish, offset, y, z, w, h, r) => plate(finish, side*offset, y, z, w, h, r, side);
  function framedWindow(z, w, y=1.76, h=1.24, base=1.605) {
    // Single-sided exterior plates let a passenger see out. Omit the backing
    // boxes in this coach so they don't obscure the view from inside.
    panel(steel, base+.001, y, z, w, h, .135);
    panel(silver, base+.005, y, z, w-.032, h-.032, .12);
    panel(rubber, base+.01, y, z, w-.068, h-.068, .105);
    panel(glass, base+.016, y, z, w-.134, h-.134, .078);
  }
  function leaf(center) {
    panel(rubber, 1.613, 1.33, center, .76, 2.40, .02);
    panel(silver, 1.616, 1.329, center, .726, 2.369, .037);
    panel(0xcac3bc, 1.619, 1.326, center, .678, 2.313, .02);
    for (const [y, h] of [[.60, .32], [.83, .04]]) {
      box(orange, side*1.623, y, center, .009, h, .721);
    }
    framedWindow(center, .56, 1.728, 1.162, 1.624);
    for (const edge of [-.347, .347]) box(steel, side*1.632, 1.31, center+edge, .018, 2.33, .023);
  }
  return { panel, framedWindow, leaf };
}

function sides(parts, car, {glass, route, number}) {
  const { add, box } = parts;
  for (const side of [-1, 1]) {
    const { panel, framedWindow, leaf } = sidePanels(parts, side, glass);
    // Rain gutter, roof joint, and the lower rolled sill.
    box(steel, side*1.597, 2.815, 0, .062, .048, 15.32);
    box(silver, side*1.61, 2.844, 0, .064, .022, 15.31);
    box(rim, side*1.575, .178, 0, .055, .046, 15.32);
    for (const z of [-2.68, 2.68]) {
      for (const offset of [-.878, .878]) {
        framedWindow(z+offset, 1.71);
        box(rim, side*1.626, 2.05, z+offset, .021, .042, 1.625);
        box(steel, side*1.625, 2.019, z+offset, .016, .018, 1.62);
      }
      box(rim, side*1.602, 1.325, z, .01, 2.23, .013);
      for (const y of [.308, .368]) box(silver, side*1.602, y, z, .012, .019, 3.64);
    }
    for (const z of doorOffsets) {
      if (side > 0) {
        // Keep the sliding panels behind the shell so they disappear into pockets.
        for (const edge of [-1, 1]) {
          box(steel, 1.59, 1.335, z+edge*.785, .048, 2.51, .07);
          box(rubber, 1.576, 1.33, z+edge*.747, .052, 2.4, .03);
        }
        box(steel, 1.59, 2.55, z, .048, .08, 1.58);
        box(rubber, 1.576, 2.51, z, .052, .04, 1.5);
      } else {
        panel(steel, 1.606, 1.335, z, 1.64, 2.51, .098);
        panel(rubber, 1.61, 1.335, z, 1.565, 2.445, .075);
        leaf(z-.38);
        leaf(z+.38);
      }
      box(rim, side*1.614, 2.614, z, .092, .05, 1.76);
      box(rubber, side*1.601, .087, z, .116, .08, 1.62);
      const step = side > 0 ? .146 : .12;
      box(silver, side*(side > 0 ? 1.652 : 1.6), .122, z, step, .028, 1.6);
      panel(steel, 1.612, 2.698, z, .22, .073, .025);
      panel(orange, 1.62, 2.698, z, .166, .038, .016);
    }
    for (const end of [-1, 1]) {
      const z = end*6.91;
      if ((car === 0 && end === 1) || (car === 2 && end === -1)) {
        panel(steel, 1.604, 1.35, z, 1.025, 2.47, .068);
        panel(cream, 1.609, 1.35, z, .991, 2.431, .056);
        for (const [y, h] of [[.6, .32], [.83, .04]]) box(orange, side*1.614, y, z, .012, h, .99);
        framedWindow(z, .78, 1.915, 1.09, 1.618);
        box(steel, side*1.635, 1.18, z-end*.3, .05, .076, .105);
        box(silver, side*1.65, 1.19, z-end*.253, .02, .033, .195);
      } else framedWindow(z, 1.15);
    }
    for (const [material, z, y, w, h] of [[route, 2.68, 2.611, 1.19, .223], [number, -2.68, 1.009, .55, .103]]) {
      panel(navy, 1.608, y, z, w+.052, h+.043, .035);
      add(new THREE.PlaneGeometry(w, h).rotateY(side*quarterTurn), material, side*1.615, y, z);
    }
  }
}

function cab({add, box, disc, bar, plate}, parent, {windshield, route, number, light, marker}) {
  // Pressed cream front with two driving windows and a narrower gangway
  // light. Keep the sill, headlight cups and coupler inside the stop line.
  box(cream,0,1.94,7.874,3.028,1.91,.247,.113);
  plate(steel,0,1.348,8.002,.862,2.318,.087);
  plate(rim,0,1.348,8.006,.831,2.286,.078);
  plate(rubber,0,1.348,8.009,.793,2.247,.067);
  plate(cream,0,1.348,8.013,.763,2.217,.061);
  for(const [y,h] of [[.6,.32],[.83,.04]]) box(orange,0,y,8.02,.76,h,.013);
  plate(rubber,0,2.676,8.016,1.12,.285,.042);
  add(new THREE.PlaneGeometry(1.056,.21),route,0,2.676,8.02);
  for(const s of [-1,0,1]){
    const x=s*.947, w=s ? .793 : .552;
    plate(rim,x,1.8,8.017,w+.097,1.215,.103);
    plate(rubber,x,1.8,8.022,w+.068,1.184,.097);
    plate(windshield,x,1.8,8.028,w,1.12,.076);
    box(silver,x,2.437,8.046,w+.09,.017,.04);
    for(const side of [-1,1]) for(const y of [1.259,2.343])
      disc(rim,x+side*(w*.5+.006),y,8.037,.01,.021);
  }
  for (const s of [-1,1]) {
    const x=s*.947;
    disc(steel,s*1.22,1.152,8.046,.037,.054);
    bar(rubber,[s*1.22,1.152,8.058],[s*.926,1.635,8.058],.025,.021);
    bar(steel,[s*1.114,1.328,8.075],[s*.689,1.978,8.075],.028,.016);
    bar(rubber,[s*1.112,1.312,8.09],[s*.68,1.998,8.09],.014);
    disc(steel,x,2.648,8.01,.178,.103);
    disc(rim,x,2.648,8.061,.153,.042);
    disc(rubber,x,2.648,8.078,.131,.02);
    disc(light,x,2.648,8.097,.113,.02);
    add(new THREE.TorusGeometry(.119,.009,6,32),silver,x,2.648,8.105);
    for(let j=-5;j<=5;j++){
      const dx=j*.02;
      box(rim,x+dx,2.648,8.109,.003,2*Math.sqrt(.0126-dx*dx),.002);
    }
    flare(parent,[x,2.648,8.15],.96);
    disc(steel,s*1.296,.331,7.925,.095,.104);
    disc(rim,s*1.296,.331,7.986,.079,.024);
    disc(marker,s*1.296,.331,8.009,.057,.025);
    for (const y of [.377,.912,1.48,2.23]) box(rim,s*.397,y,8.034,.044,.091,.046,.009);
    for (const y of [.398,.889]) bar(steel,[s*.519,y,7.892],[s*.519,y,7.994],.021);
    bar(silver,[s*.519,.386,7.988],[s*.519,.902,7.988],.021);
    box(rim, s*1.09, .182, 7.896, .759, .048, .115);
    // Split pilot, tread and inset ventilation slots.
    box(steel, s*.93, -.132, 7.725, 1.02, .654, .37, .088);
    box(rim, s*.93, -.113, 7.9, .915, .526, .06, .03);
    box(navy, s*.93, -.36, 7.936, .923, .056, .038);
    for (const y of [-.056, -.113, -.17]) plate(steel, s*.99, y, 7.935, .5, .029, .014);
    for (const y of [-.276, .043]) disc(steel, s*.56, y, 7.942, .027, .021);
    bar(rubber, [s*.292, -.043, 7.974], [s*.385, -.405, 7.974], .062);
  }
  add(new THREE.PlaneGeometry(.49,.092),number,.896,.319,7.91);
  box(steel,.297,1.04,8.052,.058,.141,.073,.012);
  box(silver,.234,1.071,8.094,.183,.029,.038,.011);
  for(const side of [-1,1]){
    for(const dx of [.155,.216]) disc(silver,side*dx,-.158,8.14,.022,.015);
    for(const y of [-.238,-.075]) disc(steel,side*.205,y,8.14,.016,.012);
  }
  box(navy, 0, .103, 7.91, 2.88, .108, .108);
  box(rim, 0, .155, 7.963, 2.91, .037, .082);
  box(rubber, 0, -.174, 7.657, .842, .458, .488);
  box(steel, 0, -.157, 7.942, .534, .311, .354, .045);
  box(rim, 0, -.157, 8.109, .498, .257, .052);
  box(rubber, 0, -.157, 8.137, .344, .164, .021);
  box(steel, -.118, -.157, 8.139, .098, .135, .02);
}

function underframe({box, disc}) {
  box(navy, 0, .01, 0, 2.82, .218, 15.49);
  box(steel, 0, -.271, 0, 1.96, .436, 2.72, .065);
  for (const s of [-1, 1]) {
    box(navy, 0, -.304, s*2.425, 2.25, .485, 1.825);
    for (const z of [-5.38, 5.38]) {
      box(steel, s*1.021, -.429, z, .183, .194, 2.381);
      box(navy, s*1.05, -.231, z, .34, .28, .803, .075);
      for (const y of [-.26, -.208, -.156]) box(rim, s*1.05, y, z, .352, .022, .688);
      for (const axle of [z-.886, z+.886]) {
        // Rail centres at ±.76. Tread radius .395 reaches the rail head at -.871.
        if (s === 1) disc(steel, 0, -.476, axle, .087, 2.035, true);
        disc(steel, s*.76, -.476, axle, .395, .164, true);
        disc(navy, s*.67, -.476, axle, .419, .031, true);
        disc(navy, s*.851, -.476, axle, .316, .03, true);
        disc(rim, s*.902, -.476, axle, .157, .112, true);
        disc(steel, s*1.116, -.476, axle, .155, .165, true);
        disc(rim, s*1.209, -.476, axle, .089, .037, true);
        box(steel, s*1.032, -.24, axle, .176, .237, .271);
      }
    }
  }
}

function roof({box, bar}, car) {
  box(steel, 0, 3.047, 0, 2.881, .281, 15.445, .14);
  for (const z of [-3.65, 3.65]) {
    box(navy, 0, 3.19, z, 1.975, .106, 3.54);
    box(rim, 0, 3.32, z, 1.9, .24, 3.48, .112);
    for (const s of [-1, 1]) {
      for (let i = -5; i <= 5; i++) box(steel, s*.949, 3.322, z+i*.231, .014, .109, .153);
    }
  }
  if (car !== 0) return;
  // A single articulated collector under the existing contact wire.
  for (const s of [-1, 1]) {
    box(steel, s*.485, 3.267, 0, .131, .164, 2.05);
    bar(navy, [s*.48, 3.349, -.94], [s*.275, 3.82, .95], .073);
    bar(steel, [s*.275, 3.82, .95], [s*.35, 4.266, -.525], .055);
    bar(navy, [s*.926, 4.282, -.525], [s*1.119, 4.141, -.525], .038);
  }
  box(navy, 0, 4.283, -.525, 1.866, .051, .128);
}

// Shade the train inside each portal. The shared limit moves beyond the
// entire route for a rider so the cabin stays visible through the join.
function clipAtTunnelEnds(train, limit, sky, centers, interior, slide) {
  function clip(shader) {
    shader.uniforms.trackEnd = limit;
    shader.vertexShader = shader.vertexShader.replace('void main() {', `
      varying vec3 railPoint;
      void main() {
        vec4 localPoint = vec4(position, 1.);
        #ifdef USE_INSTANCING
          localPoint = instanceMatrix * localPoint;
        #endif
        railPoint = (modelMatrix * localPoint).xyz;`);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `
      uniform float trackEnd;
      varying vec3 railPoint;
      void main() {
        float darkness = smoothstep(trackEnd - 13., trackEnd - 2., abs(railPoint.z));
        if (darkness >= 1.) discard;`);
    // Apply before atmospheric fog, including on glass and lamp halos.
    shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.082, .078, .133), darkness);
      #include <fog_fragment>`);
  }
  // Salt spray and vertical runoff follow the car, including the pocket
  // doors. Sample in metres across the end plates and along both sides.
  function exterior(shader) {
    clip(shader);
    shader.uniforms.grime=sky.uniforms.noiseMap;
    shader.uniforms.portal=sky.uniforms.daylight;
    shader.uniforms.bodyOrigin={value:train.position};
    shader.fragmentShader='uniform sampler2D grime; uniform vec3 bodyOrigin, portal;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 coach=railPoint-bodyOrigin;
        // Clear the three openings through the rounded shell and seal plates.
        if(coach.z>-.34 && coach.z<-.045){
          float x=abs(coach.x);
          vec2 edge=vec2(min(x-.276,abs(x-.947)-.3965),abs(coach.y-1.8)-.56)+.076;
          if(length(max(edge,0.))<.075) discard;
        }
        vec2 panel=vec2(coach.z+coach.x,coach.y);
        float streak=texture2D(grime,panel*vec2(.83,.077)).r;
        float fleck=texture2D(grime,panel*2.85).r;
        float patina=texture2D(grime,panel*.23).r;
        float dirt=(.17+.83*(1.-smoothstep(.1,1.35,coach.y)))*smoothstep(.35,.72,.53*streak+.47*fleck);
        float joint=exp(-abs(coach.y-1.11)*17.)+exp(-abs(coach.y-2.8)*15.);
        diffuseColor.rgb*=.89+.21*patina+.19*(fleck-.5);
        diffuseColor.rgb*=1.-vec3(.25,.32,.38)*(dirt+joint*streak);
        diffuseColor.rgb+=vec3(.014,.011,.008)*smoothstep(.65,.88,fleck)*(.18+joint);
      `).replace('#include <opaque_fragment>',`
        // The window frames remain visible from the seats. Inside the
        // tunnel they catch cabin light, independent of the exterior sun.
        float enclosed=smoothstep(.0,9.,abs(railPoint.z)-portal.x);
        outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(.33,.28,.29),enclosed);
        #include <opaque_fragment>
      `);
  }
  function lightInterior(shader) {
    clip(shader);
    cabinLighting(shader, train, sky, centers, slide);
  }
  function lightFittings(shader) {
    lightInterior(shader);
    coachFinish(shader);
  }
  train.traverse(part => {
    // The original headlight material also lights the platform.
    if (part.isSprite) part.material = part.material.clone();
    const mat=part.material;
    if (mat) mat.onBeforeCompile = mat.isMeshPhysicalMaterial || mat.isMeshPhongMaterial ? exterior : clip;
  });
  // Includes the material shared by the moving and fixed door linings.
  interior.traverse(part => {
    if (part.material?.isMeshBasicMaterial) {
      part.material.onBeforeCompile = part.material.userData.coachFinish ? lightFittings : lightInterior;
    }
  });
}

export function makeTrain(scene, trackX, sky, limit) {
  const train = new THREE.Group();
  train.position.set(trackX, 0, 18);
  scene.add(train);
  const metal = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 42, specular: 0x594c50 });
  const paint = enamel();
  const windshield = glazing(sky,train);
  Object.assign(windshield,{transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
  const finishes = {
    windshield,
    glass: glazing(sky, train),
    route: sign('普通　アストラ', '#ffdda0', '#141421'),
    light: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff6c7).multiplyScalar(3.7) }),
    marker: new THREE.MeshBasicMaterial({ color: 0xa72e2d }),
  };
  const centers = [];
  const lining = doorLining();
  for (let car = 0; car < 3; car++) {
    // The coupler and lamp halos end at +.08, the rear shell at -47.96.
    // The platform step preserves the old +1.725 side stop in main.js.
    const coach = new THREE.Group();
    coach.position.z = -8.07 - cabin.spacing*car;
    centers.push(coach.position.z);
    train.add(coach);
    const parts = fittings(coach, metal, paint);
    const body = new RoundedBoxGeometry(3.2, 3.1, 15.78, 3, .26);
    const { uv, position } = body.attributes;
    // Map the central doorway mask across each connected end, including
    // the rounded lower lip. Keep the leading and trailing cab ends solid.
    for (let i = 0; i < uv.count; i += 3) {
      const platform = Math.min(position.getX(i), position.getX(i+1), position.getX(i+2)) > 1.32;
      const joint = (car > 0 && Math.min(position.getZ(i), position.getZ(i+1), position.getZ(i+2)) > 7.6)
        || (car < 2 && Math.max(position.getZ(i), position.getZ(i+1), position.getZ(i+2)) < -7.6);
      for (let j = i; j < i+3; j++) {
        const u = joint ? .5 + position.getX(j)/20 : platform ? .5 + position.getZ(j)/16 : 0;
        uv.setXY(j, u, .5 + position.getY(j)/3.1);
      }
    }
    parts.add(body, paint, 0, 1.55, 0);
    if (car > 0) {
      // Hollow rubber surround with steel ribs around the passage.
      for (const x of [-1.17,1.17]) {
        parts.box(rubber, x, 1.445, 8, .36, 2.86, .24);
        for (const z of [7.94,8,8.06]) parts.box(steel,x,1.445,z,.39,2.86,.021);
      }
      parts.box(rubber,0,2.65,8,2,.45,.24);
      parts.box(rubber,0,.066,8,2,.10,.24);
    }
    const identity = ['クモハ 2103', 'サハ 2203', 'クハ 2104'][car];
    const labels = { ...finishes, number: sign(identity, '#fff1d8', '#242334') };
    sides(parts, car, labels);
    if (car === 0) cab(parts, coach, labels);
    underframe(parts);
    roof(parts, car);
    parts.flush();
  }
  const template = new THREE.Group();
  const parts = fittings(template, metal, paint);
  sidePanels(parts, 1, finishes.glass).leaf(0);
  parts.add(new THREE.PlaneGeometry(.76, 2.4).rotateY(-quarterTurn), lining, 1.563, 1.33, 0);
  parts.flush();
  const panes = passengerGlass(sky,train,centers[0],{value:0});
  const { interiors, rear } = makeInteriors(centers, doorOffsets, lining, panes);
  train.add(interiors);
  const doors = createDoorways(scene, train, centers, doorOffsets, template, rear);
  panes.uniforms.slide = doors.slide;
  clipAtTunnelEnds(train, limit, sky, centers, interiors, doors.slide);
  return { train, doors };
}
