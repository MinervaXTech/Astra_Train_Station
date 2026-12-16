import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { makeTrain } from './train.js';
import { createCoast } from './coast.js';
import { createSeaside } from './scenery.js';
import { bulb, canvasTexture, concrete, edge, flare, paving, ridge, steel, wood } from './materials.js';

// Sizes are [width, height, depth]. Positions are [x, y, z] at the box center.
function box(parent, size, position, color, rounding = 0) {
  const geometry = rounding
    ? new RoundedBoxGeometry(...size, 2, rounding)
    : new THREE.BoxGeometry(...size);
  const material = color.isMaterial ? color : new THREE.MeshPhongMaterial({ color, shininess: 28 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = mesh.castShadow = !material.isMeshBasicMaterial;
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

// Draw a whole row of identical boxes in a single call.
function row(scene, size, [x, y, z], count, spacing, color) {
  const geometry = new THREE.BoxGeometry(...size);
  const material = color.isMaterial ? color : new THREE.MeshPhongMaterial({ color, shininess: 28 });
  const boxes = new THREE.InstancedMesh(geometry, material, count);
  const placement = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    boxes.setMatrixAt(i, placement.makeTranslation(x, y, z + i * spacing));
  }
  boxes.receiveShadow = boxes.castShadow = !material.isMeshBasicMaterial;
  scene.add(boxes);
  return boxes;
}

// Pack repeated fittings together without changing their parent's local bounds.
function batchFittings(parent) {
  for (const material of [steel, edge, wood, bulb]) {
    const parts = parent.children.filter(m => m.material === material && !m.isInstancedMesh
      && m.geometry.type === 'BoxGeometry' && !m.children.length);
    if (parts.length < 2) continue;
    const batch = new THREE.InstancedMesh(new THREE.BoxGeometry(), material, parts.length);
    batch.castShadow = batch.receiveShadow = material !== bulb;
    parts.forEach((part, i) => {
      const { width, height, depth } = part.geometry.parameters;
      part.scale.set(width, height, depth);
      part.updateMatrix();
      batch.setMatrixAt(i, part.matrix);
      parent.remove(part);
      part.geometry.dispose();
    });
    parent.add(batch);
  }
}

function stationSign(parent) {
  const map = canvasTexture(1024, 256, paint => {
    paint.fillStyle = '#ffedc7';
    paint.fillRect(0, 0, 1024, 256);
    paint.fillStyle = '#29263c';
    paint.textAlign = 'center';
    paint.font = 'bold 108px "Noto Sans CJK JP", "Yu Gothic", sans-serif';
    paint.fillText('アストラ駅', 512, 114);
    paint.font = 'bold 54px sans-serif';
    paint.fillText('Astra Station', 512, 184);
    paint.fillStyle = '#c9512e';
    paint.fillRect(0, 205, 1024, 30);
    paint.beginPath();
    paint.arc(512, 220, 21, 0, Math.PI * 2);
    paint.fillStyle = '#29263c';
    paint.fill();
  });
  map.anisotropy = 4;
  const panel = box(parent, [.12, .7, 2.64], [-2.28, 2.62, 0], steel);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(2.56, .64), new THREE.MeshBasicMaterial({ map }));
  for (const side of [-1, 1]) {
    const plate = label.clone();
    plate.rotation.y = side * Math.PI / 2;
    plate.position.x = side * .061;
    panel.add(plate);
    // The hangers meet the two rafters flanking the centre bay.
    box(parent, [.052, .45, .052], [-2.28, 3.19, side * .975], steel);
    box(parent, [.15, .045, .14], [-2.28, 2.985, side * .975], edge);
  }
}

function tactilePath(scene) {
  // Flush modules and low raised ribs, with a field of dots at each junction.
  const tiles = [], ribs = [], dots = [];
  function tile(x, z, across, stop) {
    tiles.push([x, .008, z]);
    if (!stop) {
      ribs.push([x,.022,z,across]);
      return;
    }
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) dots.push([x + i*.071, .022, z + j*.071]);
    }
  }
  for (let i = -75; i < 75; i++) {
    const z = i * .4 + .2;
    tile(-2.8, z, false, false);
    tile(2.8, z, false, i === 40);
  }
  for (let i = 1; i <= 7; i++) tile(2.8 + i*.4, 16.2, true, i === 7);
  function instances(list, geometry, material) {
    const mesh = new THREE.InstancedMesh(geometry, material, list.length);
    const matrix = new THREE.Matrix4();
    list.forEach(([x, y, z, across], i) => {
      matrix.makeRotationY(across ? Math.PI / 2 : 0).setPosition(x, y, z);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  instances(tiles, new THREE.BoxGeometry(.395, .016, .395), paving);
  const bars = [-2,-1,0,1,2].map(i => new THREE.BoxGeometry(.034,.013,.354).translate(i*.073,0,0));
  instances(ribs, mergeGeometries(bars), ridge);
  instances(dots, new THREE.CylinderGeometry(.021, .027, .013, 8), ridge);
}

function makeShelter(scene) {
  const shelter = new THREE.Group();
  shelter.position.set(5.7, 0, 16);
  scene.add(shelter);
  const deck = box(shelter, [4.2, 1.2, 7], [0, -.6, 0], concrete(4.2, 7));
  const solids = [];
  // Soft contact under the post bases and seat supplements the long sun shadows.
  const contact = new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false,
    map: canvasTexture(64, 64, paint => {
      const shade = paint.createRadialGradient(32,32,0,32,32,32);
      shade.addColorStop(0, '#28142aca');
      shade.addColorStop(.4, '#28142a66');
      shade.addColorStop(1, '#28142a00');
      paint.fillStyle = shade;
      paint.fillRect(0,0,64,64);
    }),
  });
  function shade(x, z, w, d) {
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(w,d), contact);
    patch.rotation.x = -Math.PI/2;
    patch.position.set(x,.003,z);
    shelter.add(patch);
  }
  shade(1.49,-1.52,1.2,2.5);
  const slope = -.105;
  const roof = new THREE.Group();
  roof.position.y = 3.32;
  roof.rotation.z = Math.atan(slope);
  shelter.add(roof);
  // Thin folded skin, timber lining, fascia caps and transverse steel rafters.
  box(roof, [5.2, .042, 7.08], [-.21, 0, 0], edge);
  row(roof, [5.2, .032, .024], [-.21, .034, -3.5], 21, .35, steel);
  row(roof, [5.12, .032, .19], [-.21, -.037, -3.4], 35, .2, wood);
  for (const side of [-1, 1]) {
    const x = -.21 + side*2.6;
    box(roof, [.062, .145, 7.14], [x, -.035, 0], steel);
    box(roof, [.077, .023, 7.16], [x, .04, 0], edge);
    box(roof, [5.2, .136, .046], [-.21, -.04, side*3.54], steel);
    box(roof, [5.2, .017, .06], [-.21, .035, side*3.54], edge);
  }
  row(roof, [5.13, .125, .084], [-.21, -.114, -2.925], 7, .975, steel);
  row(roof, [5.13, .016, .138], [-.21, -.18, -2.925], 7, .975, edge);
  batchFittings(roof);

  for (const x of [-1.55, 1.55]) {
    const height = roof.position.y + slope * x - .37;
    box(shelter, [.14, .19, 6.96], [x, height + .095, 0], steel);
    box(shelter, [.188, .017, 6.97], [x, height + .006, 0], edge);
    for (const z of [-2.6, 2.6]) {
      const side = Math.sign(z);
      const foot = box(shelter, [.36, .34, .36], [x, .17, z], concrete(.36, .34), .016);
      solids.push(foot);
      shade(x,z,1,1);
      box(shelter, [.265, .032, .265], [x, .354, z], steel);
      box(shelter, [.147, height-.36, .147], [x, (height+.36)/2, z], steel);
      box(shelter, [.17, .36, .17], [x, height-.15, z], steel);
      const brace = box(shelter, [.086, .91, .086], [x, height-.3, z-side*.3], steel);
      brace.rotation.x = -side*Math.PI/4;
      for (const dy of [.09, .26]) {
        box(shelter, [.193, .035, .035], [x, height-dy, z], edge);
      }
      for (const dx of [-.103, .103]) {
        box(shelter, [.023, .025, .023], [x+dx, .378, z+.103], edge);
        box(shelter, [.023, .025, .023], [x+dx, .378, z-.103], edge);
      }
    }
  }
  // Downhill rain gutter and a return into the back post.
  box(shelter, [.13, .103, 7.12], [2.26, 2.932, 0], steel);
  box(shelter, [.66, .068, .068], [1.95, 2.86, 2.6], steel);
  box(shelter, [.073, 2.91, .073], [1.664, 1.45, 2.6], steel);
  stationSign(shelter);

  const bench = new THREE.Group();
  bench.position.set(1.5, 0, -1.52);
  shelter.add(bench);
  for (const z of [-.66, .66]) {
    box(bench, [.48, .043, .085], [0, .025, z], steel);
    box(bench, [.08, .38, .076], [0, .21, z], steel);
    box(bench, [.56, .06, .076], [0, .39, z], steel);
    box(bench, [.055, .52, .076], [.266, .638, z], steel);
  }
  for (let i = 0; i < 5; i++) {
    box(bench, [.102, .046, 1.72], [-.249+i*.11, .441, 0], wood);
    box(bench, [.046, .079, 1.72], [.21, .52+i*.089, 0], wood);
  }
  batchFittings(bench);
  solids.push(bench);

  // Each light spans two rafters. Its brackets follow the local roof height.
  for (const x of [-.96, .95]) {
    const y = roof.position.y + slope*x - .31;
    for (const side of [-1, 1]) {
      for (const z of [.975, 1.95]) {
        box(shelter, [.075, .145, .046], [x, y+.091, z*side], steel);
      }
      box(shelter, [.245, .065, 1.33], [x, y, 1.4625*side], edge);
      for (const dx of [-.053, .053]) {
        box(shelter, [.056, .048, 1.22], [x+dx, y-.05, 1.4625*side], bulb);
      }
      for (let i = -1; i <= 1; i++) flare(shelter, [x,y-.095,1.4625*side+.37*i], .95);
    }
  }
  const warm = new THREE.PointLight(0xffac55, 6.2, 5.3, 1.6);
  warm.position.set(0, 2.48, 0);
  shelter.add(warm);
  batchFittings(shelter);
  return { deck, solids };
}

function railings(scene) {
  // Trace the actual outside of the platform and leave its shared edge open.
  function span(x1, z1, x2, z2) {
    const dx = x2-x1, dz = z2-z1;
    const count = Math.ceil(Math.hypot(dx,dz)/1.85);
    for (let i = 0; i <= count; i++) {
      const x = x1+dx*i/count, z = z1+dz*i/count;
      box(scene, [.052, .94, .052], [x, .47, z], steel);
      box(scene, [.118, .038, .118], [x, .019, z], edge);
    }
    for (const y of [.2, .55, .94]) {
      const w = y === .94 ? .052 : .024;
      box(scene, [Math.abs(dx)+w,w,Math.abs(dz)+w], [(x1+x2)/2,y,(z1+z2)/2], steel);
    }
  }
  span(3.54, -29.94, 3.54, 12.56);
  span(3.54, 19.44, 3.54, 29.94);
  span(7.74, 12.56, 7.74, 19.44);
  for (const z of [12.56,19.44]) span(3.54,z,7.74,z);
  for (const z of [-29.94,29.94]) span(-3.54,z,3.54,z);
}

const railLength = 108;

// The wall pattern repeats a whole number of times between each pair of
// portals, so both halves of each tunnel line up at the hidden join.
function makeTunnels(world, scene, trackX, sky) {
  const mouth = 40;
  const pitch = 16;
  const coastEnd = 160;
  const tunnel = 5*pitch;
  const halfLap = mouth + tunnel + coastEnd;
  const depth = 8*pitch;
  const coast = createSeaside(world, trackX, coastEnd, sky.uniforms.noiseMap);
  // Keep the bridge straight beneath the rigid cars. Looking down through
  // either window reveals the passing posts and the edge of the deck.
  const bridge = new THREE.Group();
  world.add(bridge);
  box(bridge,[5.4,.72,2*coastEnd],[trackX,-1.56,0],concrete(5.4,2*coastEnd));
  for (const side of [-1,1]) {
    const x = trackX+side*2.62;
    row(bridge,[.068,1,.068],[x,-.7,-coastEnd+2],coastEnd/2,4,steel);
    box(bridge,[.07,.07,2*coastEnd],[x,-.2,0],edge);
  }
  overheadLine(bridge, trackX, coastEnd);
  const trackEnd = railLength/2;
  const lining = new THREE.Group();
  const stops = new THREE.Group();
  world.add(lining);
  scene.add(stops);
  const dark = new THREE.MeshBasicMaterial({ color: 0x151422 });
  const map = canvasTexture(1024, 512, ctx => {
    ctx.fillStyle = '#242231';
    ctx.fillRect(0,0,1024,512);
    for (let x = 0; x < 1024; x += 128) {
      ctx.fillStyle = '#171623';
      ctx.fillRect(x,0,9,512);
      ctx.fillStyle = '#393443';
      ctx.fillRect(x+9,0,3,512);
    }
    for (const y of [162, 343, 350, 357]) {
      ctx.fillStyle = '#10101b';
      ctx.fillRect(0,y,1024,6);
      ctx.fillStyle = '#534655';
      ctx.fillRect(0,y,1024,2);
    }
    const light = ctx.createRadialGradient(512,246,10,512,246,195);
    light.addColorStop(0,'#ffbf7fb0');
    light.addColorStop(1,'#ec895500');
    ctx.fillStyle = light;
    ctx.fillRect(0,0,1024,512);
    ctx.fillStyle = '#181523';
    ctx.fillRect(455,223,114,19);
    ctx.fillStyle = '#ffdfa3';
    ctx.fillRect(461,227,102,10);
  });
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = depth/pitch;
  const wall = new THREE.MeshBasicMaterial({ map, fog: false });
  // Sunlight reaches down the lining before the passenger clears the portal.
  wall.onBeforeCompile = shader => {
    shader.uniforms.daylight = sky.uniforms.daylight;
    shader.vertexShader = 'varying float wallZ;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nwallZ = (modelMatrix * vec4(position,1.)).z;');
    shader.fragmentShader = 'varying float wallZ; uniform vec3 daylight;\n' +
      shader.fragmentShader.replace('#include <fog_fragment>', `
        float spill = 1.-smoothstep(0., 13., abs(wallZ)-daylight.x);
        gl_FragColor.rgb += vec3(.97,.62,.27)*spill*spill;
        #include <fog_fragment>`);
  };
  const length = trackEnd-mouth;
  const shell = concrete(6, length);
  for (const sign of [-1, 1]) {
    const z = sign*(trackEnd+mouth)/2;
    const face = sign*mouth;
    const mid = sign*(mouth+depth/2);
    const bore = new THREE.Group();
    lining.add(bore);
    for (const side of [-1, 1]) {
      const x = trackX+side*2.56;
      box(scene,[.7,7.4,length],[x,2.49,z],shell);
      box(scene,[.86,7.4,.56],[x,2.49,face],shell,.06);
      box(scene,[.38,1.32,.42],[trackX+side*1.81,4.93,face],shell,.04).rotation.z = side*Math.PI/4;
      box(scene,[.12,6.1,.18],[trackX+side*2.16,1.87,face-sign*.31],steel);
      box(scene,[.09,.87,.08],[trackX+side*2.16,1.42,face-sign*.42],bulb);
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(depth,7.4), wall);
      panel.position.set(trackX+side*2.19,2.49,mid);
      panel.rotation.y = -side*Math.PI/2;
      bore.add(panel);
    }
    box(scene,[5.84,.64,length],[trackX,6.34,z],shell);
    box(scene,[6.1,1.36,.62],[trackX,5.94,face],shell,.07);
    box(scene,[6.18,.12,.75],[trackX,6.59,face],edge);
    box(scene,[4.3,.12,.37],[trackX,5.21,face],steel);
    box(stops,[4.48,7.4,.1],[trackX,2.49,sign*(trackEnd-.5)],dark);
    for (const y of [-1.22,6]) box(bore,[4.4,.08,depth],[trackX,y,mid],dark);
    box(bore,[4.4,7.4,.1],[trackX,2.49,sign*(mouth+depth)],dark);
  }
  // The short back walls block oblique views from the platform. A rider
  // needs the longer lining and the whole train, including the gangways.
  const limit = { value: trackEnd-.25 };
  lining.visible = bridge.visible = false;
  return {
    limit, length: 2*halfLap, atSea: false,
    // Two stretches of straight track share the same repeating tunnel walls.
    // Shift the origin halfway through each bore, always moving forward.
    advance(center, aboard) {
      const away = center >= mouth + tunnel/2 && center < halfLap + coastEnd + tunnel/2;
      const offset = away ? halfLap : center > halfLap ? 2*halfLap : 0;
      this.atSea = away;
      scene.visible = !(away && aboard);
      coast.visible = away && aboard;
      if (coast.visible) coast.place(center - offset);
      return offset;
    },
    section(z, returning) {
      if (Math.abs(z) > (this.atSea ? coastEnd : mouth)) return 'Tunnel';
      if (this.atSea) return 'Seaside';
      return returning ? 'Arriving' : 'Departing';
    },
    setView(aboard, cameraZ) {
      // A platform observer stays at Astra while the train is away.
      const scenic = coast.visible;
      bridge.visible = scenic;
      const extension = scenic ? coastEnd-mouth : 0;
      lining.children[0].position.z = -extension;
      lining.children[1].position.z = extension;
      sky.headlands.visible = !aboard || Math.abs(cameraZ) < mouth+4;
      sky.setSeaView(scenic ? coast : null);
      // Eye adaptation follows the rider, including walks between cars.
      // x = portal distance, y = coast, z = afterglow.
      const face = mouth+extension;
      const beyond = cameraZ+face;
      const bloom = THREE.MathUtils.smoothstep(beyond,-10,1) *
        (1-THREE.MathUtils.smoothstep(beyond,1,scenic ? 26 : 11));
      sky.uniforms.daylight.value.set(face, Number(scenic), aboard ? bloom * (scenic ? .78 : .4) : 0);
      stops.visible = !aboard;
      lining.visible = aboard;
      limit.value = aboard ? mouth+extension+depth : trackEnd-.25;
    },
  };
}

// The bridge and catenary share the train's straight coordinate system.
// Span wires follow a shallow parabola between each pair of supports.
function overheadLine(bridge, trackX, end) {
  const pieces = [];
  const iron = 0x322e40, bronze = 0x66444a, ceramic = 0xeab383;
  const up = new THREE.Vector3(0,1,0);
  function member(color, width, x,y,z, xx,yy,zz) {
    const axis = new THREE.Vector3(xx-x, yy-y, zz-z);
    const part = new THREE.BoxGeometry(width,axis.length(),width);
    part.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,axis.normalize()));
    part.translate(trackX+(x+xx)/2,(y+yy)/2,(z+zz)/2);
    const rgb = new THREE.Color(color);
    const colors = new THREE.BufferAttribute(new Float32Array(part.attributes.position.count*3),3);
    for (let i=0; i<colors.count; i++) colors.setXYZ(i,rgb.r,rgb.g,rgb.b);
    part.setAttribute('color',colors);
    pieces.push(part);
  }
  const x = 4.15;
  for (let z=-136; z<end; z+=32) {
    member(iron,.54,2.3,-.92,z,x+.25,-.92,z);
    member(iron,.225,x,-1,z,x,6.3,z);
    member(bronze,.31,x,-1,z,x,.37,z);
    member(iron,.105,x,5.47,z,-.56,5.47,z);
    member(iron,.073,x,3.87,z,1.91,5.47,z);
    member(iron,.079,x-.74,3.89,z,x+.79,3.89,z);
    member(iron,.045,0,4.32,z,0,5.47,z);
    for (const dx of [-.59,.59]) {
      for (let i=0; i<4; i++) {
        const y = 3.97+i*.08;
        member(ceramic,.134,x+dx,y,z,x+dx,y+.047,z);
      }
    }
  }
  member(iron,.026,0,4.32,-end,0,4.32,end);
  for (let z=-168; z<end; z+=32) {
    for (const [offset,h,sag] of [[0,5.4,.62],[x-.59,4.31,.67],[x+.59,4.31,1.1]]) {
      const y = t => h-4*sag*t*(1-t);
      for (let i=0;i<8;i++) {
        const a=z+i*4;
        if (a < -end || a >= end) continue;
        member(iron,.031,offset,y(i/8),a,offset,y((i+1)/8),a+4);
        if (offset===0 && i%2) member(iron,.018,0,4.32,a,0,y(i/8),a);
      }
    }
  }
  bridge.add(new THREE.Mesh(mergeGeometries(pieces),
    new THREE.MeshBasicMaterial({vertexColors:true})));
}

function railBed(world, scene, sky) {
  const trackX = -5.05;
  box(scene, [7, 1.55, railLength], [-7.1, -1.985, 0], concrete(7, railLength));
  const wall = concrete(106, 3.4);
  box(scene,[.21,.09,106],[-8.43,1,0],edge);
  box(scene, [2, 3.4, 106], [-9.45,-.7,0], wall);
  row(scene,[.022,2.4,.02],[-8.45,-.1,-42],43,2,0x594e53);
  box(scene,[.023,.022,106],[-8.45,-.05,0],0x594e53);
  row(scene, [2.6, .14, .3], [trackX, -1.14, -45], 91, 1, 0x38293c);
  for (const x of [trackX-.76,trackX+.76]) {
    box(scene, [.11, .18, railLength], [x, -.98, 0], steel);
    box(scene, [.136, .026, railLength], [x, -.884, 0], edge);
  }
  for (let z = -48; z <= 48; z+=12) {
    box(scene, [.16, 7.3,.16], [-7.52, 2.39,z], steel);
    for (const h of [5.23,5.8]) box(scene,[4.1,.048,.048],[-5.54,h,z],steel);
    for (let i=0; i<6; i++) {
      const x = -7.48+i*.65;
      box(scene,[.034,.57,.034],[x,5.515,z],steel);
      box(scene,[.034,.85,.034],[x+.32,5.515,z],steel).rotation.z = -.84;
    }
    box(scene,[.045,.95,.045],[trackX,4.79,z],steel);
    for (let i=0; i<5; i++) box(scene,[.115,.036,.115],[trackX,4.92+.064*i,z],edge);
  }
  for (const y of [4.32, 5.31, 5.73]) box(scene,[.023,.023,104],[trackX,y,0],steel);
  const route = makeTunnels(world, scene, trackX, sky);
  const { train, doors } = makeTrain(world, trackX, sky, route.limit);
  return { train, doors, route };
}

export function createStation(world) {
  const scene = new THREE.Group();
  world.add(scene);
  const sky = createCoast(world, scene);
  const platform = box(scene, [7.2,1.2,60], [0,-.6,0], concrete(7.2,60));
  // Continue the sea wall beneath the planted edges, outside the walkable surface.
  box(scene,[7.85,2.52,60], [.325,-1.55,0],concrete(7.85,60));
  box(scene,[4.2,2.52,7.94], [6.35,-1.55,16],concrete(4.2,7.94));
  const joints = new THREE.MeshPhongMaterial({ color: 0x51434b });
  row(scene, [7.2,.003,.014], [0,0,-28], 29,2,joints);
  for (const x of [-3.27,-1.8,0,1.8,3.58]) box(scene,[.013,.003,60],[x,0,0],joints);
  for (const x of [5,6.4]) box(scene,[.013,.003,7],[x,0,16],joints);
  row(scene, [4.2,.003,.014], [5.7,0,14], 3,2,joints);
  row(scene, [.32,.014,.975], [-3.43,.005,-29.5],60,1,concrete(.32,1));
  tactilePath(scene);
  railings(scene);
  const { train, doors, route } = railBed(world, scene, sky);
  for (let z=-28; z<=12; z+=8) {
    box(scene, [.095,4.13,.095],[3.56,.865,z],steel);
    box(scene, [1.03,.082,.12],[3.1,2.9,z],steel);
    box(scene, [.86,.036,.095],[3.04,2.844,z],bulb);
    flare(scene,[3,2.8,z],.83);
  }
  batchFittings(scene);
  return { platform, train, doors, route, shelter: makeShelter(scene) };
}

export function createPlayer() {
  const player = new THREE.Group();
  const navy = 0x20203b;
  for (const x of [-0.13, 0.13]) {
    box(player, [0.21, 0.65, 0.25], [x, 0.34, 0], navy, 0.06);
    box(player, [0.23, 0.15, 0.35], [x, 0.08, -0.04], 0x382539, 0.06);
    box(player, [0.16, 0.58, 0.27], [x * 2.4, 0.93, 0], 0xff9829, 0.08);
  }
  box(player, [0.56, 0.78, 0.42], [0, 0.91, 0], 0xffad29, 0.12);
  box(player, [0.45, 0.47, 0.44], [0, 1.54, 0], 0xffbd91, 0.13);
  box(player, [0.53, 0.43, 0.51], [0, 1.65, 0.06], navy, 0.16);
  for (const x of [-0.09, 0.09]) {
    box(player, [0.04, 0.07, 0.02], [x, 1.54, -0.22], navy);
  }
  box(player, [0.61, 0.2, 0.55], [0, 1.29, 0.04], 0xd6372d, 0.1);
  box(player, [0.43, 0.52, 0.22], [0, 0.94, 0.27], 0x28496a, 0.08);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.41, 24),
    new THREE.MeshBasicMaterial({ color: navy, transparent: true, opacity: 0.42 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  player.add(shadow);
  return player;
}
