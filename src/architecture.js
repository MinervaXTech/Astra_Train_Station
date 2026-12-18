import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gateGlass } from './glass.js';
import { createBay } from './bay.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cedar, enamel, castStone } from './surfaces.js';
import { aggregate, canvasTexture } from './materials.js';
import { stationSigns, posters } from './signs.js';
import { randomSource } from './coast.js';

const ivory=0xeee7d7, frame=0x858984, dark=0x303941, teal=0x157e80;
const red=0xc3392f, iron=0x555955, black=0x171d22, silver=0xc5c6be;

function finishes() {
  // A small, prefiltered reflection source for coated metal, rails and glass.
  const envMap=canvasTexture(256,128,ctx=>{
    const sky=ctx.createLinearGradient(0,0,0,128);
    for(const [h,c] of [[0,'#7698c5'],[.36,'#fff6da'],[.5,'#d7e2ec'],[.51,'#605953'],[1,'#948371']])
      sky.addColorStop(h,c);
    ctx.fillStyle=sky;
    ctx.fillRect(0,0,256,128);
    for(let i=0;i<24;i++){
      ctx.fillStyle=i%3 ? '#56544f' : '#383b3e';
      ctx.fillRect(i*10,37,2,29);
    }
    ctx.fillRect(0,36,256,6);
  });
  envMap.mapping=THREE.EquirectangularReflectionMapping;
  const finish=(roughness,metalness,extra={})=>new THREE.MeshStandardMaterial({
    roughness,metalness,envMap,envMapIntensity:.55,...extra,
  });
  const post=enamel(), timber=cedar();
  post.envMap=timber.envMap=envMap;
  post.envMapIntensity=.76;
  timber.envMapIntensity=.39;
  return {
    stone:castStone(),
    paint:finish(.54,.09,{map:aggregate}),
    enamel:post, cedar:timber,
    alloy:finish(.26,.74,{envMapIntensity:1.24}),
    rubber:finish(.9,.01),
    glass:gateGlass(),
    skylight:finish(.12,.45,{transparent:true,depthWrite:false,opacity:.39,envMapIntensity:1.15}),
    lamp:new THREE.MeshBasicMaterial({toneMapped:false,color:new THREE.Color().setScalar(1.68)}),
  };
}

// Group fittings by geometry and finish. One draw per batch, including
// the edges, slats and fasteners that travel with the gate leaves.
function builder(scene,finish) {
  const groups=new Map();
  const solid=new THREE.BoxGeometry();
  const sheet=new THREE.PlaneGeometry();
  const round=new RoundedBoxGeometry(1,1,1,1,.09);
  // A 4 mm eased edge, independent of the slat length.
  const slat=new RoundedBoxGeometry(.09,.05,2.45,1,.004).scale(1/.09,20,1/2.45);
  // Unit washer and hex head share a batch. Omit the hidden end caps.
  function fitting(radius,height,y,sides,shade) {
    const geo=new THREE.CylinderGeometry(radius,radius,height,sides).translate(0,y,0);
    geo.setIndex(Array.from(geo.index.array.slice(0,sides*9)));
    const rgb=new Float32Array(geo.attributes.position.count*3).fill(shade);
    geo.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    return geo;
  }
  const hardware=mergeGeometries([fitting(.74,.13,.055,8,.39),fitting(.5,.48,.36,6,1)]);
  const zinc=finish.alloy.clone();
  zinc.vertexColors=true;
  const pipe=new THREE.CylinderGeometry(.5,.5,1,10);
  // Taper from the branch union to the tip. Forks and foliage hide the ends.
  const limb=new THREE.CylinderGeometry(.29,.56,1,5,1,true);
  const part=new THREE.Object3D();
  const up=new THREE.Vector3(0,1,0);
  function add(geometry,material,color,motion) {
    if (!groups.has(material)) groups.set(material,new Map());
    const batch=groups.get(material);
    if (!batch.has(geometry)) batch.set(geometry,[]);
    part.updateMatrix();
    batch.get(geometry).push({matrix:part.matrix.clone(),color,motion});
  }
  function box(x,y,z,w,h,d,color,mat=finish.paint,angle=0,motion=null,rounded=false,yaw=0) {
    part.position.set(x,y,z);
    part.scale.set(w,h,d);
    part.rotation.set(0,yaw,angle,"YXZ");
    add(mat===finish.cedar && y<1 ? slat : rounded ? round : solid,mat,color,motion);
  }
  function line(a,b,w,d,color,mat=finish.paint,cylinder=false) {
    const delta=new THREE.Vector3().subVectors(b,a);
    part.position.lerpVectors(a,b,.5);
    part.scale.set(w,delta.length(),d);
    part.quaternion.setFromUnitVectors(up,delta.normalize());
    add(cylinder===true ? pipe : cylinder || solid,mat,color);
  }
  function bolt(x,y,z,axis,size=.04) {
    part.quaternion.setFromUnitVectors(up,axis);
    part.position.set(x,y,z);
    part.scale.setScalar(size);
    add(hardware,zinc,0xb5ac9c);
  }
  function face(x,y,z,w,h,material,angle=0,pitch=0) {
    part.position.set(x,y,z);
    part.scale.set(w,h,1);
    part.rotation.set(pitch,angle,0,'YXZ');
    add(sheet,material,0xffffff);
  }
  function flush() {
    for(const [mat,batches] of groups) for(const [geometry,items] of batches) {
      const mesh=new THREE.InstancedMesh(geometry,mat,items.length);
      mesh.receiveShadow=!mat.transparent && !mat.isMeshBasicMaterial;
      mesh.castShadow=mesh.receiveShadow && mat!==zinc;
      const rgb=new THREE.Color();
      items.forEach(({matrix,color,motion},i)=>{
        mesh.setColorAt(i,rgb.set(color));
        mesh.setMatrixAt(i,matrix);
        if(motion) motion.parts.push({mesh,i,matrix,z:matrix.elements[14]});
      });
      scene.add(mesh);
    }
  }
  const branch=(a,c,w,color)=>line(a,c,w,w,color,finish.paint,limb);
  return {box,face,line,branch,bolt,flush,...finish};
}

const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
const halfTurn=Math.PI/2;
const columnX=1.28;
const seaGreen=0x98b59b, trim=0x608373;

function canopy(b,signs,solid) {
  const {box,face,line,alloy,lamp,cedar}=b;
  // Both wings shed rain into a gutter directly over the posts.
  const height=x=>3.63+Math.abs(x-columnX)*.106;
  const anchor=(x,z,offset=0)=>vec(x,height(x)+offset,z);
  const random=randomSource(516);
  for(const [a,c] of [[-3.61,-2.12],[-1.43,columnX],[columnX,3.67]]) {
    const span=c-a, mid=(a+c)/2, angle=Math.atan((height(c)-height(a))/span);
    box(mid,height(mid)+.06,0,span*1.006,.12,60,iron,alloy,angle);
    const n=Math.ceil(span/.17);
    for(let i=0;i<n;i++){
      const x=a+(i+.5)*span/n;
      // Stagger the end joints of adjacent ceiling planks.
      const shift=random()*4;
      for(let start=-30-shift;start<30;start+=4) {
        const low=Math.max(-30,start), high=Math.min(30,start+4);
        const tint=[0xd4a581,0xc99470,0xbb8867,0xe2b48b,0xd8a477][Math.floor(random()*5)];
        box(x,height(x)-.027,(low+high)/2,span/n-.006,.05,high-low-.006,tint,cedar,angle);
      }
    }
  }
  box(-1.775,height(-1.775),0,.698,.024,60,0xb7d5df,b.skylight,-.106);
  for(const x of [-3.61,-2.12,-1.43,columnX,3.67]){
    box(x,height(x)-.025,0,.092,.258,60,trim);
    box(x,height(x)-.151,0,.14,.022,60,seaGreen);
  }
  for(let z=-29.75;z<30;z+=1.5) line(anchor(-2.12,z),anchor(-1.43,z),.041,.052,silver,alloy);
  for(let bay=0;bay<10;bay++) {
    const z=bay===0 ? -28.45 : bay===9 ? 26.23 : -29+bay*6;
    const x=columnX;
    solid(x,z,.53,.53);
    box(x,.16,z,.53,.32,.53,0xfff9f4,b.stone);
    box(x,.018,z,.537,.036,.537,0x716959,b.stone);
    box(x,.337,z,.461,.04,.461,iron,alloy);
    box(x,1.84,z,.324,3,.324,0xffffff,b.enamel);
    // Welded corner angles and a bolted splice just above the baseplate.
    for(const h of [.38,.59,2.36,2.405]) box(x,h,z,.35,.019,.35,trim);
    box(x,.485,z,.336,.183,.336,0x779383);
    for(const s of [-1,1]) for(const d of [-1,1]){
      box(x+s*.158,1.48,z+d*.158,.021,1.75,.021,0xc0caab);
      box(x+s*.144,1.48,z+d*.163,.007,1.75,.004,trim);
      b.bolt(x+s*.194,.357,z+d*.194,vec(0,1,0),.042);
      for(const y of [.432,.538]) {
        b.bolt(x+s*.112,y,z+d*.168,vec(0,0,d),.026);
        b.bolt(x+s*.168,y,z+d*.112,vec(s,0,0),.026);
      }
    }
    // Service cover on the landward face, recessed gasket and screws.
    box(x,1.035,z+.163,.148,.251,.008,0x3e534b);
    box(x,1.035,z+.17,.14,.242,.009,0x92ad95);
    for(let j=0;j<4;j++){
      box(x,1.061-.014*j,z+.176,.076,.006,.003,0x40564b);
      box(x,1.065-.014*j,z+.178,.079,.006,.005,0x9bb5a2);
    }
    for(const h of [.936,1.134]) for(const dx of [-.052,.052])
      b.bolt(x+dx,h,z+.175,vec(0,0,1),.014);
    for(const side of [-1,1]) {
      const edge=side<0 ? -3.61 : 3.67;
      line(anchor(x,z,-.19),anchor(edge,z,-.19),.26,.166,trim);
      for(const dy of [-.315,-.064])
        line(anchor(x,z,dy),anchor(edge,z,dy),.036,.255,seaGreen);
      // Tapered knee made from shallow segments with bolted flange plates.
      const knee=[vec(x,2.36,z),vec(x+.26*side,2.87,z),vec(x+.65*side,3.19,z),
        vec(x+1.68*side,3.55,z)];
      for(let i=0;i<3;i++) {
        line(knee[i],knee[i+1],.268-i*.045,.238,seaGreen);
      }
      for(const d of [-1,1]){
        box(x+.149*side,2.764,z+d*.155,.232,.616,.038,0x8da58e,undefined,-side*.38);
        for(let i=0;i<4;i++) for(const offset of [-.059,.059])
          b.bolt(x+side*(.076+i*.055+offset*.77),2.555+i*.136-offset*.31,
            z+d*.174,vec(0,0,d),.037);
      }
    }
    line(vec(x+.191,.17,z),vec(x+.191,3.65,z),.067,.067,trim,alloy,true);
    for(const y of [.72,2.33,3.23]) box(x+.188,y,z,.102,.056,.105,iron);
    if(z<24) face(x-.164,1.75,z,.22,1.12,signs.column,-halfTurn);
    if(bay%3===1) {
      face(x,2.04,z+.165,.31,.31,signs.emergency);
      box(x,1.68,z+.19,.19,.27,.09,0xe4a534);
      box(x,1.68,z+.25,.106,.105,.065,red,undefined,0,null,true);
    }
  }
  // Exposed conduits under the glue-laminated timber lining.
  for(let i=0;i<4;i++) {
    const x=.47+.065*i;
    line(anchor(x,-30,-.38),anchor(x,30,-.38),.042,.042,iron,alloy,true);
  }
  for(let z=-29;z<30;z+=3) {
    const y=height(.57)-.42;
    box(.57,y,z,.34,.03,.05,trim);
    for(const x of [.416,.725]){
      box(x,y+.18,z,.023,.36,.044,iron,alloy);
      b.bolt(x,y-.017,z,vec(0,-1,0),.023);
    }
  }
  for(const px of [-.78,2.96]) for(let z=-27.5;z<30;z+=3) {
    const y=height(px);
    for(const dz of [-.69,.69]) box(px,y-.184,z+dz,.028,.29,.038,iron);
    box(px,y-.34,z,.245,.091,1.83,frame,alloy);
    box(px,y-.389,z,.22,.015,1.77,ivory);
    for(const side of [-1,1]){
      box(px+side*.116,y-.383,z,.024,.061,1.81,silver,alloy);
      box(px,y-.407,z+side*.863,.21,.071,.057,frame);
      b.bolt(px,y-.445,z+side*.863,vec(0,-1,0),.025);
    }
    for(const dx of [-.05,.05])
      line(vec(px+dx,y-.42,z-.851),vec(px+dx,y-.42,z+.851),.042,.042,0xfffae8,lamp,true);
  }
}

function bench(b,x,z) {
  const {box,alloy,cedar}=b;
  for(const dz of [-.88,.88]) {
    box(x,.044,z+dz,.58,.078,.073,dark);
    for(const dx of [-.238,.238]) b.bolt(x+dx,.083,z+dz,vec(0,1,0),.023);
    box(x,.22,z+dz,.1,.36,.073,iron);
    box(x,.398,z+dz,.61,.073,.073,trim);
    for(const d of [-1,1]) {
      b.line(vec(x,.203,z+dz),vec(x+d*.208,.386,z+dz),.048,.059,iron);
    }
    box(x+.269,.625,z+dz,.064,.56,.069,trim,alloy,-.155);
    box(x-.124,.52,z+dz,.038,.196,.04,iron);
    box(x+.012,.625,z+dz,.41,.043,.057,dark,alloy,0,null,true);
  }
  const slats=[0xc78b5d,0xd39b68,0xba8059,0xcd9060,0xc78751];
  for(let i=0;i<5;i++) {
    const sx=x-.244+i*.102, bx=x+.166+i*.014, by=.549+i*.09;
    box(sx,.463,z,.094,.05,2.45,slats[i],cedar);
    box(bx,by,z,.05,.08,2.45,slats[4-i],cedar,-.155);
    for(const dz of [-.88,.88]){
      b.bolt(sx,.488,z+dz,vec(0,1,0),.012);
      b.bolt(bx-.025,by+.004,z+dz,vec(-1,0,0),.012);
    }
  }
}

function hanging(b,x,y,z,w,h,material) {
  for(const s of [-1,1]) {
    b.box(x+s*w*.37,(y+3.72+h/2)/2,z,.036,3.72-y-h/2,.036,dark);
    b.face(x,y,z+s*.091,w,h,material,s===1?0:Math.PI);
    b.box(x+s*w*.37,y+h/2+.09,z,.088,.072,.08,iron,b.alloy);
    b.box(x+s*(w/2+.017),y,z,.037,h+.06,.191,frame,b.alloy);
    for(const d of [-1,1]) b.bolt(x+s*(w/2+.017),y+d*(h/2-.04),z+.097,vec(0,0,1),.017);
    b.box(x,y+s*(h/2+.013),z+.093,w,.021,.025,iron,b.alloy);
  }
  b.box(x,y,z,w+.074,h+.075,.18,dark,undefined,0,null,true);
  b.box(x,y+h/2+.046,z,w+.08,.029,.192,silver,b.alloy);
}

function stationClock(scene,b,x,z,material) {
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.352,.352,.16,48).rotateX(halfTurn),b.alloy);
  body.position.set(x,2.84,z);
  body.receiveShadow=body.castShadow=true;
  scene.add(body);
  b.box(x,3.43,z,.048,.6,.048,dark);
  for(const side of [-1,1]) b.face(x,2.84,z+side*.081,.68,.68,material,side>0?0:Math.PI);
}

function cabinet(b,x,z,color,sign) {
  const {box,face,alloy}=b;
  box(x,.07,z,.7,.14,1.24,dark);
  box(x,.97,z,.65,1.74,1.17,color);
  box(x,1.855,z,.69,.052,1.224,iron,alloy);
  box(x-.33,.972,z,.03,1.665,1.122,iron);
  box(x-.352,.978,z,.023,1.64,1.10,color);
  box(x-.375,1,z-.41,.044,.22,.048,silver,alloy);
  for(let i=0;i<10;i++) box(x-.367,.225+i*.016,z,.015,.009,.66,dark);
  for(const dy of [.34,1.56]) box(x-.365,dy,z+.54,.044,.086,.037,iron,alloy);
  face(x-.365,1.42,z,.21,.12,sign,-halfTurn);
}

function caseDisplay(b,x,z,map) {
  for(const side of [-1,1]){
    b.box(x,.94,z+side*.84,.093,1.88,.093,iron);
    b.box(x,.04,z+side*.84,.41,.08,.176,dark);
    b.face(x+side*.072,1.37,z,1.59,1.19,map,halfTurn*side);
  }
  b.box(x,1.37,z,.14,1.31,1.74,dark);
  b.box(x,2.04,z,.18,.055,1.85,frame,b.alloy);
}

function platformGates(b,signs,doors,train,contact) {
  const {box,face,glass,alloy,lamp,rubber}=b;
  // The existing train-side collision plane is at -3.325 m before
  // player clearance. Gate hardware stays behind that plane.
  const x=-3.382;
  const entrances=doors.entrances.map(door=>({car:door.car,z:train.position.z+door.z,door}))
    .sort((a,b)=>a.z-b.z);
  for(const [index,{z,car,door}] of entrances.entries()) {
    const leaves=[];
    for(const side of [-1,1]) {
      const p=z+side*1.172;
      box(x,.575,p,.106,1.124,.52,ivory);
      box(x,.069,p,.112,.092,.56,dark,rubber);
      box(x,1.146,p,.116,.065,.57,silver,alloy);
      box(x,.957,p,.112,.117,.52,teal);
      box(x,.58,p-side*.23,.115,1.11,.058,black,rubber);
      box(x+.048,1.138,p,.022,.042,.175,black);
      box(x+.06,1.14,p,.009,.017,.138,0x97ffd3,lamp);
      box(x+.055,.6,p,.009,.041,.042,dark,alloy);
      for(let j=0;j<8;j++) box(x+.056,.156+.014*j,p,.009,.007,.21,iron);
      if(side===1) face(x+.06,.956,p,.32,.12,signs.cars[car-1],halfTurn);
      contact(x,p,.12,.5);
      const motion={side,parts:[]};
      leaves.push(motion);
      const leafZ=z+side*.456;
      box(x,.579,leafZ,.022,.75,.86,0x749aa6,glass,0,motion);
      for(const h of [.15,1.015]) {
        box(x,h,leafZ,.074,.14,.912,ivory,undefined,0,motion);
        box(x,h,leafZ,.076,.057,.912,teal,undefined,0,motion);
      }
      box(x,.57,z+side*.021,.055,.9,.041,black,rubber,0,motion);
      box(x,.57,z+side*.052,.048,.87,.024,0xffbb47,undefined,0,motion);
      box(x,.57,z+side*.879,.05,.87,.044,silver,alloy,0,motion);
    }
    door.placeGate=amount=>{
      for (const {side,parts} of leaves) for (const {mesh,i,matrix,z} of parts) {
        matrix.elements[14]=z+side*amount*.86;
        mesh.setMatrixAt(i,matrix);
        mesh.instanceMatrix.needsUpdate=true;
      }
    };
    const start=z+1.43, end=entrances[index+1] ? entrances[index+1].z-1.43 : 18;
    const len=end-start, mid=(start+end)/2;
    for(const s of [-1,1]) for(const y of [.244,.833,1.063])
      b.bolt(x+.055,y,z+s*1.327,vec(1,0,0),.021);
    box(x,.112,mid,.086,.113,len,ivory);
    box(x,1,mid,.092,.22,len,ivory);
    box(x,1.116,mid,.098,.03,len,0x89908c,alloy);
    box(x+.048,1.129,mid,.009,.008,len,0xffeed4,alloy);
    box(x,.892,mid,.082,.024,len,black,rubber);
    box(x,.169,mid,.082,.017,len,iron,alloy);
    box(x,.983,mid,.098,.076,len,teal);
    box(x,.918,mid,.099,.012,len,teal);
    box(x,.53,mid,.025,.74,len,0x7eabba,glass);
    for(const side of [-1,1]) box(x,.53,mid+side*(len/2-.04),.072,.74,.049,silver,alloy);
    // Queue lines and painted boarding direction on the platform.
    for(const s of [-1,1]) {
      box(-1.92,.003,z+s*.79,.92,.004,.03,ivory);
      box(-1.38,.003,z+s*.79,.067,.004,.03,ivory);
    }
    box(-2.29,.003,z,.215,.004,.65,red);
    face(-2.29,.006,z,.59,.205,signs.cars[car-1],halfTurn,-halfTurn);
  }
  // The fixed section ahead of the cab sits outboard of the walking limit.
  for(let z=18;z<30;z+=2) {
    box(-3.55,.45,z+.13,.096,.9,.26,ivory,undefined,0,null,true);
    contact(-3.55,z+.13,.1,.27);
    box(-3.55,.91,z+.13,.101,.037,.263,silver,alloy);
    for(const dz of [-.094,.094]){
      b.bolt(-3.5,.852,z+.13+dz,vec(1,0,0),.015);
      b.bolt(-3.5,.172,z+.13+dz,vec(1,0,0),.015);
    }
    box(-3.496,.297,z+.13,.015,.09,.174,iron,alloy);
    for(let j=0;j<4;j++) box(-3.487,.267+j*.02,z+.13,.014,.01,.16,ivory);
    box(-3.55,.064,z+.13,.102,.128,.27,iron,alloy);
    box(-3.5,.73,z+.13,.015,.156,.051,black);
    box(-3.50,.48,z+.13,.012,.16,.256,teal);
    box(-3.491,.73,z+.13,.009,.14,.036,0x8cffce,lamp);
    box(-3.55,.48,z+1.13,.03,.702,1.74,0x92b7c7,glass);
    for(const h of [.12,.84]) {
      box(-3.55,h,z+1.13,.09,.084,1.74,silver,alloy);
      box(-3.506,h+.038,z+1.13,.008,.009,1.74,ivory,alloy);
      box(-3.55,h-.044,z+1.13,.08,.009,1.74,iron);
    }
  }
  box(-3.025,.002,0,.044,.004,60,iron,rubber);
  for(let z=-29.96;z<30;z+=.1) box(-3.025,.005,z,.04,.004,.014,black,rubber);
}

export function architecture(scene,doors,train,shelter,contact) {
  const b=builder(scene,finishes());
  const {box,face,alloy}=b;
  const signs=stationSigns();
  const poster=posters();
  function solid(x,z,w,d,grounded=true) {
    const bounds=new THREE.Mesh(new THREE.BoxGeometry(w,1,d));
    bounds.position.set(x,.5,z);
    bounds.updateMatrixWorld();
    shelter.solids.push(bounds);
    if(grounded) contact(x,z,w,d);
  }
  canopy(b,signs,solid);
  for(const z of [-18.5,5.5]) hanging(b,-1.02,2.82,z,2.73,.68,signs.departures);
  for(const z of [-24.5,-6.5,22.5]) {
    hanging(b,1.46,2.83,z,2.34,.658,signs.name);
    stationClock(scene,b,-.206,z,signs.clock);
  }
  for(const z of [-25.96,-13.95,4.02,21.98]) {
    bench(b,2.21,z);
    solid(2.21,z,.61,2.47,false);
    for(const dz of [-.88,.88]) contact(2.21,z+dz,.58,.108);
  }
  caseDisplay(b,1.34,-7.86,poster);
  solid(1.34,-7.86,.29,1.89);
  for(const [z,color] of [[-20,ivory],[-18.71,0x28747c],[9.6,teal]]) {
    cabinet(b,1.34,z,color,signs.danger);
    solid(1.34,z,.75,1.25);
  }
  platformGates(b,signs,doors,train,contact);
  for(const x of [-5.81,-4.29]) {
    box(x,-1.04,0,.154,.046,106,iron,alloy);
    box(x,-.965,0,.066,.135,106,0x896049,alloy);
    box(x,-.899,0,.105,.056,106,silver,alloy);
    for(let z=-39;z<40;z+=.65) box(x,-1.046,z,.35,.064,.114,iron,alloy);
  }
  createBay(scene,b,solid);
  b.flush();
  return b.glass;
}
