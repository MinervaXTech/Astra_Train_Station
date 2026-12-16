import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture } from './materials.js';

// Coach-local dimensions, shared by the lining and the walkable space.
export const cabin = {
  spacing: 16, aisleHalf: .81,
  halfWidth: 1.43, halfLength: 6.46, floor: .144, doorHalf: .73,
  bayCenter: 2.68, bayHalf: 1.73, seatPitch: .47, seatsPerBay: 7,
};

function panel(width, height, draw) {
  const map = canvasTexture(width, height, draw);
  map.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map, alphaTest: .5 });
}

function rect(ctx, color, x, y, w, h, r = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function gradient(ctx, w, h, ...colors) {
  const fill = ctx.createLinearGradient(0, 0, w, h);
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
  return fill;
}

function cut(ctx, x, y, w, h, r) {
  ctx.globalCompositeOperation = 'destination-out';
  rect(ctx, '#000', x, y, w, h, r);
  ctx.globalCompositeOperation = 'source-over';
}

// The inside face travels with each sliding leaf. The little pane looks
// through the outward-facing metalwork to the actual station.
export function doorLining() {
  return panel(256, 800, ctx => {
    rect(ctx, '#513943', 0, 0, 256, 800);
    rect(ctx, gradient(ctx, 256, 0, '#a58776', '#efd9b3', '#d9b69a', '#f6e0c7', '#af9385'), 5, 4, 246, 790, 9);
    rect(ctx, '#fff0d0', 34, 69, 188, 398, 34);
    rect(ctx, '#43333a', 37, 66, 182, 397, 33);
    cut(ctx, 48, 78, 160, 372, 25);
    rect(ctx, '#a18777', 68, 522, 120, 34, 12);
    rect(ctx, '#48343a', 72, 526, 112, 23, 9);
    rect(ctx, '#fbe5c2', 72, 545, 112, 5);
    rect(ctx, '#8c6558', 10, 754, 236, 35);
    rect(ctx, '#e3c3a8', 11, 756, 234, 4);
    rect(ctx, '#be482e', 38, 13, 180, 33, 4);
    ctx.fillStyle = '#fffce5';
    ctx.textAlign = 'center';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('ドアにご注意', 128, 37);
  });
}

function lineMap(number) {
  return panel(1024, 120, ctx => {
    rect(ctx, '#fff3d7', 0, 0, 1024, 120);
    rect(ctx, '#243444', 0, 0, 135, 120);
    rect(ctx, '#ee6533', 135, 0, 9, 120);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d7';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(String(number), 65, 68);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('号車  CAR', 66, 100);
    rect(ctx, '#c24931', 220, 75, 718, 9);
    ['港町','夕凪','アストラ','青浜','白波'].forEach((name, i) => {
      const x = 220 + i * 179;
      ctx.fillStyle = i === 2 ? '#ba3524' : '#263645';
      ctx.font = 'bold 31px sans-serif';
      ctx.fillText(name, x, 44);
      rect(ctx, ctx.fillStyle, x-15, 64, 30, 30, 15);
      rect(ctx, '#fff4dc', x-8, 71, 16, 16, 8);
    });
  });
}

function poster() {
  return panel(256, 384, ctx => {
    rect(ctx, gradient(ctx, 0, 270, '#302956', '#d66868', '#ffce7c'), 0, 0, 256, 384);
    rect(ctx, '#fff3ba', 104, 115, 103, 103, 52);
    rect(ctx, '#2d687c', 0, 208, 256, 176);
    for (let i = 0; i < 21; i++) {
      const w = 76 - 2*i;
      rect(ctx, '#ffc585', 156-w/2+Math.sin(i*2)*11, 211+i*5, w, 2);
    }
    ctx.fillStyle = '#302b47';
    ctx.beginPath();
    ctx.moveTo(0, 136);
    ctx.lineTo(142, 250);
    ctx.lineTo(0, 260);
    ctx.fill();
    ctx.fillStyle = '#fff8dd';
    ctx.textAlign = 'center';
    ctx.font = 'bold 41px sans-serif';
    ctx.fillText('海へ。', 128, 73);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('ASTRA   COAST', 128, 355);
  });
}

// A faint reflection of the light strips leaves the real animated sea visible.
function glazing() {
  const map = canvasTexture(768, 256, ctx => {
    rect(ctx, gradient(ctx,0,256,'#edb99d69','#f6d8bf14','#693a6529','#ef8c7359'),0,0,768,256);
    for (const x of [20,395]) {
      rect(ctx, '#fff9df55',x,23,340,8,4);
      rect(ctx, '#ffebbf26',x,44,340,3);
    }
    ctx.transform(1,0,-.45,1,0,0);
    for (const x of [228,620]) {
      rect(ctx, '#ffedcd13',x,0,75,260);
      rect(ctx, '#ffedcd18',x+84,0,14,260);
    }
  });
  return new THREE.MeshBasicMaterial({ map, transparent:true, opacity:.55, depthWrite:false });
}

// Baked diffuse shading under the moving sunlight and tunnel lamps.
// All the untextured fittings share one draw, including the handles.
export function makeInteriors(centers, offsets, leaf) {
  const room = new THREE.Group();
  const interiors = new THREE.Group();
  const parts = [];
  const { halfWidth: wall, halfLength: end, floor, bayCenter, bayHalf, aisleHalf } = cabin;
  const cream = 0xffdfa8, steel = 0xcebbad, bronze = 0xa27860, rubber = 0x47343b;
  function add(shape, color, x, y, z) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    g.translate(x, y, z);
    const { normal, position } = g.attributes;
    const colors = new Float32Array(position.count * 3);
    const tint = new THREE.Color(color);
    for (let i = 0; i < position.count; i++) {
      const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
      const height = Math.min(1, position.getY(i) / 2.5);
      const metal = color === steel;
      const light = .48 + .54*height + .28*ny - .15*nz + .11*nx;
      const glint = metal ? .83*Math.pow(Math.abs(nx*.84+nz*.54), 12) : 0;
      const shade = metal ? light*(.46+.65*Math.abs(nx)) : light;
      colors[3*i] = tint.r*shade + glint;
      colors[3*i+1] = tint.g*shade + glint;
      colors[3*i+2] = tint.b*shade + glint;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(g);
  }
  function box(color, x, y, z, w, h, d, r=0) {
    add(r ? new RoundedBoxGeometry(w,h,d,1,r) : new THREE.BoxGeometry(w,h,d), color, x,y,z);
  }
  function rod(x, y, z, radius, length, along=false) {
    const g = new THREE.CylinderGeometry(radius, radius, length, 12);
    if (along) g.rotateX(Math.PI/2);
    add(g, steel, x,y,z);
  }
  function face(mat, x, y, z, w, h, yaw, parent = room) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w,h), mat);
    mesh.position.set(x,y,z);
    mesh.rotation.y = yaw;
    parent.add(mesh);
    return mesh;
  }

  const vinyl = panel(384, 1536, ctx => {
    rect(ctx, gradient(ctx, 384, 0, '#412d31','#997668','#d3a482','#997668','#412d31'), 0,0,384,1536);
    for (let i=0; i<1536; i++) {
      const z = (i/1536-.5)*end*2;
      const shade = THREE.MathUtils.smoothstep(bayHalf-Math.abs(Math.abs(z)-bayCenter), -.5, .2);
      ctx.fillStyle = 'rgba(49,21,37,' + shade*.34 + ')';
      ctx.fillRect(0,i,384,1);
      ctx.fillStyle = '#ffedbe22';
      for (let n=0; n<19; n++) ctx.fillRect((i*157+n*31+i*n*7)%384,i,1,1);
    }
    for (const x of [79,305]) {
      for (const z of [-bayCenter,bayCenter]) {
        const y = (z/(end*2)+.5)*1536;
        const ao = ctx.createRadialGradient(x,y,0,x,y,85);
        ao.addColorStop(0,'#33151dc9');
        ao.addColorStop(1,'#33151d00');
        ctx.save();
        ctx.translate(x,y);
        ctx.scale(1,3.4);
        ctx.translate(-x,-y);
        rect(ctx,ao,x-86,y-86,172,172);
        ctx.restore();
      }
    }
    for (const x of [110,274]) rect(ctx, '#e5c2a174', x,0,2,1536);
  });
  face(vinyl,0,floor,0,wall*2,end*2,0).rotation.x = -Math.PI/2;
  box(cream,0,2.705,0,2.94,.09,13);
  const ad = poster(), glass = glazing();
  const priorityLabel = panel(512,112,ctx => {
    rect(ctx, '#fff8d8',0,0,512,112,12);
    rect(ctx, '#19617b',5,5,502,102,8);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 50px sans-serif';
    ctx.fillText('優先席',256,56);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('PRIORITY SEATS',256,93);
  });
  const shade = panel(384,480,ctx => {
    rect(ctx,gradient(ctx,0,480,'#292637','#785772','#de8678','#936876','#31273c'),0,0,384,480);
    for (const x of [16,206]) rect(ctx,'#ffe2ac88',x,53,162,14,6);
    rect(ctx,'#3e2d44',0,305,384,14);
    rect(ctx,'#3e2d44',182,0,20,308);
  });
  const display = panel(512,104,ctx => {
    rect(ctx, '#251e26', 0,0,512,104);
    ctx.fillStyle = '#ffb55c';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText('アストラ', 20,72);
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('ASTRA', 316,70);
  });
  for (const s of [-1,1]) {
    const yaw = -s*Math.PI/2;
    const side = s*wall;
    box(cream,side,2.52,0,.06,.34,end*2);
    for (const z of offsets) {
      box(rubber,side,2.545,z,.085,.23,1.77);
      for (const edge of [-1,1]) {
        box(bronze,side,1.26,z+edge*.77,.16,2.27,.08);
        box(steel,side-s*.09,1.26,z+edge*.77,.024,2.28,.05);
        if (s < 0) face(leaf,-1.49,1.33,z+edge*.38,.76,2.4,yaw);
      }
      box(steel,s*1.45,.14,z,.42,.014,1.46);
      box(0xffb327,s*1.27,.15,z,.105,.012,1.46);
      for (let k=0;k<3;k++) box(bronze,s*(1.44+k*.06),.149,z,.014,.01,1.46);
    }
    for (const sign of [-1,1]) {
      box(cream,side,1.26,sign*6.31,.11,2.3,.31);
      const z = sign*bayCenter;
      // Open window bays, bounded by rubber seals and a sliding upper sash.
      box(cream,side, .66,z,.08,1.04,3.8);
      box(cream,side,2.36,z,.08,.13,3.8);
      for (const edge of [-1,1]) {
        box(cream,side,1.735,z+edge*1.8,.08,1.2,.19);
        box(rubber,side,1.735,z+edge*1.695,.09,1.2,.045);
        box(rubber,side,1.735+edge*.564,z,.09,.055,3.43);
      }
      box(steel,side,1.74,z,.11,1.16,.065);
      box(steel,side,2.04,z,.11,.042,3.41);
      box(steel,side-s*.04,1.17,z,.16,.055,3.45);
      const priority = sign < 0 && s < 0;
      face(glass,side,1.735,z,3.4,1.13,yaw);
      if (priority) face(priorityLabel,side+.056,1.88,z+.86,.84,.18,yaw);
      const fabric = priority ? 0x38869b : 0xb23551;
      box(rubber,s*1.18,.35,z,.53,.42,3.35);
      box(steel,s*1.11,.51,z,.61,.075,3.45,.025);
      for (let i=0; i<cabin.seatsPerBay; i++) {
        const seat = z+(i-(cabin.seatsPerBay-1)/2)*cabin.seatPitch;
        box(fabric,s*1.118,.616,seat,.592,.171,.468,.064);
        const back = new RoundedBoxGeometry(.158,.525,.467,2,.062);
        back.rotateZ(-s*.125);
        add(back,fabric,s*1.285,.904,seat);
        // Woven accent bands on each seat back and piping along the front.
        const trim = priority ? 0x72bfc6 : 0xd15c6e;
        for (const y of [1.014,1.046]) {
          box(trim,s*(1.204+(y-.904)*.125),y,seat,.009,.013,.37);
        }
        box(trim,s*.821,.614,seat,.006,.008,.36);
      }
      for (const edge of [-1,1]) {
        const tip = z+edge*(bayHalf-.035);
        box(cream,s*1.123,.766,tip,.55,.56,.062,.03);
        rod(s*(aisleHalf+.035),1.4,tip,.031,2.512);
        rod(s*.845,.168,tip,.072,.045);
        box(steel,s*1.09,1.07,tip,.51,.041,.058,.02);
        box(steel,s*1.035,2.255,tip,.668,.042,.055);
      }
      // Luggage racks and straps suspended from a continuous rail.
      for (let i=0;i<6;i++) rod(s*(.884+i*.08),2.26,z,.013,3.4,true);
      rod(s*.714,2.255,z,.024,3.48,true);
      for (let i=-3;i<=3;i++) {
        const at = z+i*.473;
        box(rubber,s*.714,2.24,at,.068,.081,.058,.02);
        box(0xffe7c3,s*.714,2.126,at,.016,.22,.047);
        add(new THREE.TorusGeometry(.082,.015,7,24),priority ? 0xff8428 : 0xfffce1,s*.714,1.953,at);
      }
    }
    // Recessed diffusers, lit independently of the outdoor shadows.
    for (let i=-2;i<=2;i++) {
      box(bronze,s*.563,2.642,i*2.54,.314,.052,2.43);
      box(0xffc165,s*.563,2.61,i*2.54,.292,.035,2.4);
      box(0xffffff,s*.563,2.582,i*2.54,.24,.042,2.355,.02);
    }
  }
  for (let i=-3;i<=3;i++) {
    box(steel,0,2.65,i*1.86,.51,.035,1.034);
    for (let j=-7;j<=7;j++) box(bronze,0,2.628,i*1.86+j*.058,.444,.013,.019);
  }
  // Reuse the furnished room and its textures across the whole train.
  const finish = new THREE.MeshBasicMaterial({ vertexColors: true });
  function flush(parent) {
    parent.add(new THREE.Mesh(mergeGeometries(parts), finish));
    parts.length = 0;
  }
  flush(room);
  centers.forEach((center, i) => {
    const coach = room.clone();
    coach.position.z = center;
    const map = lineMap(i+1);
    for (const side of [-1,1]) {
      for (const z of offsets) {
        face(map,side*(wall-.045),2.545,z,1.72,.2,-side*Math.PI/2,coach);
      }
    }
    interiors.add(coach);
  });

  for (const s of [-1,1]) {
    const cap = new THREE.Group();
    cap.position.z = s > 0 ? centers[0] : centers.at(-1);
    // Only the two outer ends have closed partitions.
    box(cream,0,1.4,s*(end+.035),2.91,2.54,.07);
    box(bronze,0,1.27,s*(end-.01),1.02,2.29,.035,.015);
    box(steel,0,1.26,s*(end-.04),.94,2.24,.04);
    box(rubber,0,1.64,s*(end-.067),.73,1,.035,.016);
    face(shade,0,1.64,s*(end-.09),.66,.93,s>0 ? Math.PI : 0, cap);
    box(bronze,.33,.95,s*(end-.1),.07,.26,.035);
    box(rubber,0,2.5,s*(end-.02),1.4,.275,.05);
    face(display,0,2.5,s*(end-.05),1.29,.24,s>0 ? Math.PI : 0, cap);
    for (const x of [-.94,.94]) {
      box(bronze,x,1.65,s*(end-.02),.59,.87,.045);
      face(ad,x,1.65,s*(end-.05),.54,.82,s>0 ? Math.PI : 0, cap);
    }

    flush(cap);
    interiors.add(cap);
  }

  // Each gangway spans both end partitions and the flexible coupling.
  // The upper surface of the bridge is flush with the vinyl in both cars.
  const bridge = new THREE.Group();
  const length = cabin.spacing - 2*end;
  const half = length/2;
  box(0x786259,0,floor-.016,0,2.06,.032,length);
  box(0x514650,0,2.342,0,2.04,.08,length);
  box(0xffefd0,0,2.294,0,.38,.022,length-.12);
  for (const s of [-1,1]) {
    const z = s*half;
    // Lintel, enamelled jambs, threshold and yellow edge.
    box(cream,0,2.49,z,2.91,.37,.11);
    box(rubber,0,2.502,z+s*.064,1.35,.26,.038);
    box(0xffbe48,0,floor+.003,z-s*.065,1.85,.006,.06);
    box(steel,0,floor+.004,z-s*.018,1.86,.008,.032);
    for (const side of [-1,1]) {
      box(cream,side*1.195,1.22,z,.53,2.18,.11);
      box(steel,side*.935,1.23,z,.06,2.2,.16);
      box(0xd04e29,side*1.006,1.23,z+s*.06,.05,2.16,.016);
      box(bronze,side*1.225,1.58,z+s*.07,.37,.55,.028);
      face(ad,side*1.225,1.58,z+s*.09,.338,.515,s<0 ? Math.PI : 0,bridge);
    }
    box(0x574958,s*.981,1.22,0,.09,2.22,length);
    rod(s*(aisleHalf+.023),1.08,0,.023,length-.09,true);
    for (const at of [-1.38,0,1.38]) box(steel,s*.89,1.08,at,.13,.043,.04);
    for (const y of [.17,2.237]) box(steel,s*.905,y,0,.066,.07,length);
    for (let i=-8;i<=8;i++) {
      const at = i*.158;
      box(0x84747a,s*.934,1.22,at,.055,2.1,.062,.017);
      box(0xb5a091,s*.694,2.292,at,.47,.031,.053);
    }
  }
  for (let i=-12;i<=12;i++) {
    box(i%3 ? 0x9a8980 : 0xc1aea0,0,floor+.002,i*.11,1.82,.004,.019);
  }
  flush(bridge);
  for (let i=1;i<centers.length;i++) {
    const link = bridge.clone();
    link.position.z = (centers[i-1]+centers[i])/2;
    // Looking down -Z leads to the next car. The reverse face leads back.
    for (const s of [-1,1]) {
      const number = s > 0 ? i+1 : i;
      const sign = panel(512,96,ctx => {
        rect(ctx,'#202835',0,0,512,96);
        rect(ctx,'#e16937',0,0,102,96);
        ctx.fillStyle = '#fffae6';
        ctx.textAlign = 'center';
        ctx.font = 'bold 74px sans-serif';
        ctx.fillText(String(number),51,75);
        ctx.font = 'bold 44px sans-serif';
        ctx.fillText('号車   CAR  '+number,303,64);
      });
      face(sign,0,2.5,s*(half+.086),1.3,.236,s<0 ? Math.PI : 0,link);
    }
    interiors.add(link);
  }
  return interiors;
}
