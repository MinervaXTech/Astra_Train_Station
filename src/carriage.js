import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { randomSource } from './coast.js';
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
  // Only the first room is visible through the cab during approach.
  const rear = new THREE.Group();
  interiors.add(rear);
  const parts = [];
  const { halfWidth: wall, halfLength: end, floor, bayCenter, bayHalf, aisleHalf } = cabin;
  const cream = 0xe7e5d9, steel = 0xb6c3c8, bronze = 0x74787a, rubber = 0x292e32;
  const plum = 0x873550, teal = 0x226878;
  function add(shape, color, x, y, z) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    g.translate(x, y, z);
    const { normal, position } = g.attributes;
    const colors = new Float32Array(position.count * 3);
    const tint = new THREE.Color(color);
    const finishId = color === steel ? 1 : color === plum || color === teal ? 2 : color === 0xffffff ? 3 : 0;
    g.setAttribute('finishId', new THREE.BufferAttribute(new Float32Array(position.count).fill(finishId), 1));
    for (let i = 0; i < position.count; i++) {
      const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
      const height = Math.min(1, position.getY(i) / 2.5);
      const shade = .45 + .58*height + .23*ny - .094*nz + .072*nx;
      colors[3*i] = tint.r*shade;
      colors[3*i+1] = tint.g*shade;
      colors[3*i+2] = tint.b*shade;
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

  const vinyl = panel(768, 3072, ctx => {
    const random = randomSource(74);
    rect(ctx, gradient(ctx,768,0,'#48494c','#7a7875','#999791','#7a7875','#48494c'),0,0,768,3072);
    for (let i=0; i<92000; i++) {
      ctx.fillStyle = random()<.5 ? '#e7e4d635' : '#1414142c';
      ctx.fillRect(random()*768,random()*3072,random()*2.6,random()*2.9);
    }
    for(const side of [-1,1]){
      rect(ctx,'#423e3a55',384+side*162,0,2,3072);
      for(const sign of [-1,1]){
        const x=384+side*227, y=1536+sign*bayCenter*1536/end;
        function darken(h,k,rx,ry){
          ctx.save();
          ctx.translate(h,k);
          ctx.scale(rx,ry);
          const ao=ctx.createRadialGradient(0,0,0,0,0,1);
          ao.addColorStop(0,'#0f0e12df');
          ao.addColorStop(1,'#10101500');
          rect(ctx,ao,-1,-1,2,2);
          ctx.restore();
        }
        for(let j=-2;j<=2;j++) darken(x+side*56,y+j*153,164,232);
        for(const edge of [-1,1]) darken(x,y+edge*(bayHalf-.035)*1536/end,52,46);
      }
    }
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
  const label=panel(512,104,ctx=>{
    rect(ctx,'#193345',0,0,512,104);
    ctx.textAlign='center';
    ctx.fillStyle='#fff';
    ctx.font='bold 48px sans-serif';
    ctx.fillText('乗 務 員 室',256,54);
    ctx.font='bold 26px sans-serif';
    ctx.fillText('CREW  ONLY',256,90);
  });
  const notice=panel(400,600,ctx=>{
    rect(ctx,'#faf9ee',0,0,400,600);
    rect(ctx,'#cf422d',0,0,400,96);
    ctx.textAlign='center';
    ctx.fillStyle='#fff';
    ctx.font='bold 39px sans-serif';
    ctx.fillText('非常通報装置',200,49);
    ctx.font='bold 22px sans-serif';
    ctx.fillText('EMERGENCY INTERCOM',200,80);
    rect(ctx,'#40545c',100,128,200,256,17);
    rect(ctx,'#c2c7c1',110,138,180,236,12);
    for(let j=0;j<8;j++) rect(ctx,'#344349',137,160+j*9,126,4,2);
    rect(ctx,'#fff',141,245,118,118,59);
    rect(ctx,'#d74732',151,255,98,98,49);
    ctx.fillText('SOS',200,311);
    ctx.fillStyle='#203b46';
    ctx.font='bold 26px sans-serif';
    ctx.fillText('非常時に押してください',200,439);
    ctx.font='20px sans-serif';
    ctx.fillText('Press the red button to speak',200,485);
    ctx.fillText('with the train crew.',200,514);
    rect(ctx,'#206a72',0,567,400,33);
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
      const fabric = priority ? teal : plum;
      box(rubber,s*1.18,.35,z,.53,.42,3.35);
      box(steel,s*1.11,.51,z,.61,.075,3.45,.025);
      for (let i=0; i<cabin.seatsPerBay; i++) {
        const seat = z+(i-(cabin.seatsPerBay-1)/2)*cabin.seatPitch;
        const cushion=new RoundedBoxGeometry(.592,.171,.468,2,.061);
        const points=cushion.attributes.position;
        for(let j=0;j<points.count;j++){
          const u=points.getX(j), v=points.getZ(j);
          points.setY(j,points.getY(j)-s*u*.041-.016*Math.cos(v*6.71));
        }
        cushion.computeVertexNormals();
        add(cushion,fabric,s*1.118,.616,seat);
        const back = new RoundedBoxGeometry(.158,.525,.467,2,.062);
        back.rotateZ(-s*.125);
        add(back,fabric,s*1.285,.904,seat);
        // Woven accent bands on each seat back and piping along the front.
        const trim = priority ? 0x5b9197 : 0x9c5060;
        for (const y of [1.014,1.046]) {
          box(trim,s*(1.204+(y-.904)*.125),y,seat,.009,.013,.37);
        }
        box(trim,s*.821,.614,seat,.006,.008,.36);
      }
      for (const edge of [-1,1]) {
        const tip = z+edge*(bayHalf-.035);
        box(cream,s*1.123,.766,tip,.55,.56,.062,.03);
        rod(s*(aisleHalf+.035),1.4,tip,.031,2.512);
        rod(s*.845,.165,tip,.071,.04);
        rod(s*.845,.198,tip,.042,.053);
        for(const y of [.51,1.07,2.256,2.627]) rod(s*.845,y,tip,.038,.057);
        box(steel,s*1.115,.523,tip,.55,.023,.066);
        box(steel,s*1.09,1.07,tip,.51,.041,.058,.02);
        box(steel,s*1.035,2.255,tip,.668,.042,.055);
      }
      // Luggage racks and straps suspended from a continuous rail.
      for (let i=0;i<6;i++) rod(s*(.884+i*.08),2.26,z,.013,3.4,true);
      rod(s*.714,2.255,z,.024,3.48,true);
      for (let i=-3;i<=3;i++) {
        const at = z+i*.473;
        box(rubber,s*.714,2.24,at,.068,.081,.058,.02);
        box(0xe8e5d9,s*.714,2.126,at,.016,.22,.047);
        box(steel,s*.714,2.054,at,.023,.049,.05,.008);
        const ring=new THREE.TorusGeometry(.082,.014,8,26);
        ring.rotateY(.235*Math.sin(at*16.3+s));
        add(ring,priority ? 0xff8428 : 0xfffce1,s*.714,1.953,at);
      }
    }
    // Recessed diffusers, lit independently of the outdoor shadows.
    for (let i=-2;i<=2;i++) {
      box(bronze,s*.563,2.642,i*2.54,.314,.052,2.43);
      box(steel,s*.563,2.61,i*2.54,.292,.035,2.4);
      box(0xffffff,s*.563,2.582,i*2.54,.24,.042,2.355,.02);
    }
  }
  for(let i=-4;i<=4;i++){
    box(bronze,0,2.658,i*1.47,2.89,.009,.008);
    for(const side of [-1,1]) box(steel,side*.916,2.653,i*1.47,.015,.021,1.47);
  }
  for (let i=-3;i<=3;i++) {
    box(steel,0,2.65,i*1.86,.51,.035,1.034);
    for (let j=-7;j<=7;j++) box(0x686c6b,0,2.628,i*1.86+j*.058,.444,.013,.019);
  }
  // Reuse the furnished room and its textures across the whole train.
  const finish = new THREE.MeshBasicMaterial({ vertexColors: true });
  finish.userData.coachFinish = true;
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
    (i===0 ? interiors : rear).add(coach);
  });

  for (const s of [-1,1]) {
    const cap = new THREE.Group();
    cap.position.z = s > 0 ? centers[0] : centers.at(-1);
    // A real opening in the partition, with a glazed, gasketed crew door.
    const at = depth => s*(end+depth);
    const yaw = s>0 ? Math.PI : 0;
    const enamel=0xaab7b6;
    for(const edge of [-1,1]){
      box(cream,edge*.967,1.4,at(.035),.975,2.54,.07);
      box(steel,edge*.495,1.26,at(-.01),.06,2.25,.052,.009);
      box(rubber,edge*.462,1.26,at(-.018),.015,2.25,.041);
      box(enamel,edge*.389,1.64,at(0),.132,1,.047);
      box(rubber,edge*.331,1.64,at(-.022),.046,1.012,.052,.011);
      box(steel,edge*.311,1.64,at(-.036),.009,.958,.022);
      box(steel,edge*.982,.222,at(-.012),.91,.156,.024);
    }
    box(cream,0,2.51,at(.035),.99,.32,.07);
    box(enamel,0,.64,at(0),.91,1,.047);
    box(enamel,0,2.25,at(0),.91,.22,.047);
    for(const edge of [-1,1]){
      box(rubber,0,1.64+edge*.496,at(-.022),.698,.05,.052,.013);
      box(steel,0,1.64+edge*.471,at(-.036),.627,.009,.022);
    }
    face(glass,0,1.64,at(.002),.65,.974,yaw,cap);
    box(steel,0,.269,at(-.03),.87,.201,.016,.006);
    box(steel,0,1.006,at(-.03),.344,.089,.016,.006);
    face(label,0,1.006,at(-.04),.327,.069,yaw,cap);
    for(const y of [.43,1.29,2.09]) rod(-.46,y,at(-.039),.02,.139);
    for(const y of [.746,1.032]){
      box(bronze,.356,y,at(-.036),.079,.058,.032,.012);
      rod(.356,y,at(-.071),.016,.084,true);
    }
    rod(.356,.889,at(-.111),.018,.318);
    rod(.356,.623,at(-.032),.03,.027,true);
    box(rubber,.356,.623,at(-.047),.007,.029,.005);
    box(rubber,0,2.5,at(-.02),1.4,.275,.05);
    face(display,0,2.5,at(-.05),1.29,.24,yaw,cap);
    for (const x of [-.94,.94]) {
      box(bronze,x,1.65,at(-.02),.59,.87,.045,.01);
      face(x*s>0 ? notice : ad,x,1.65,at(-.05),.54,.82,yaw,cap);
      for(const y of [.186,.352]) rod(x*.424,y,at(-.039),.007,.006,true);
    }

    // Equipment lives beyond the walkable aisle. The console and the
    // driver's chair can be seen from both sides of the front screen.
    box(0x373f40,0,2.313,at(.093),.628,.398,.038);
    box(0x373f40,0,.644,at(.093),.628,1.057,.038);
    box(0x404d54,0,.61,at(1.095),2.87,1.19,.552);
    box(0x28353c,0,1.21,at(1.074),2.9,.115,.682,.036);
    box(0x293438,0,2.555,at(.72),2.94,.165,1.39);
    for(const side of [-1,1]) box(0x313d43,side*.398,1.834,at(1.345),.145,1.29,.148);
    box(0x242e32,0,2.436,at(1.25),2.95,.083,.078);
    if(s<0) box(0x192b36,0,1.76,at(1.365),2.91,1.5,.06);
    for(const side of [-1,1]){
      box(0x343d40,side*.883,1.378,at(.093),1.141,2.484,.038);
      box(0x404846,side*.883,1.912,at(.127),.771,.801,.044,.016);
      box(0x1f2b31,side*.731,2.325,at(1.316),1.274,side>0 ? .263 : .139,.033);
      box(0x607179,side*1.421,1.47,at(.75),.11,2.65,1.341);
      box(0x242c30,side*.73,2.354,at(1.24),1.28,.036,.063);
      box(0x232e34,side*.69,1.37,at(1.157),1.14,.265,.247,.042);
      for(let i=0;i<3;i++){
        const x=side*(.256+i*.231);
        rod(x,1.378,at(1.03),.09,.026,true);
        add(new THREE.CylinderGeometry(.079,.079,.01,20).rotateX(Math.PI/2),0x101b22,x,1.378,at(1.014));
        for(let j=-4;j<=4;j++){
          const g=new THREE.BoxGeometry(.005,.014,.007).rotateZ(j*.52);
          add(g,0xe6ebc6,x-.065*Math.sin(j*.52),1.378+.065*Math.cos(j*.52),at(1.007));
        }
        add(new THREE.BoxGeometry(.006,.084,.006).rotateZ(side*.92),0xff8243,x-side*.021,1.395,at(1.004));
      }
      for(let i=0;i<11;i++){
        box([0xb83e25,0x485254,0xffce5b,0x5ac3a7][i%4],side*(.125+i*.064),1.289,at(.89),.043,.042,.046,.008);
      }
    }
    rod(-.158,1.398,at(.813),.019,.28);
    box(0x23262b,-.158,1.536,at(.813),.161,.071,.075,.026);
    box(0x243742,-.676,1.245,at(.36),.534,.742,.201,.083);
    box(0x293b45,-.676,1.705,at(.36),.365,.236,.176,.063);

    flush(cap);
    (s>0 ? interiors : rear).add(cap);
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
      face(side>0 ? ad : notice,side*1.225,1.58,z+s*.09,.338,.515,s<0 ? Math.PI : 0,bridge);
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
    rear.add(link);
  }
  return { interiors, rear };
}
