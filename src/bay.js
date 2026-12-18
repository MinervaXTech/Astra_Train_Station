import { hydrangeas } from './hydrangea.js';
import * as THREE from 'three';
import { aggregate } from './materials.js';
import { randomSource } from './coast.js';
import { grove } from './grove.js';
import { hillside } from './hillside.js';
import { lighthouse } from './scenery.js';

// The hillside, planting and small craft are local to the station. They
// leave the scene together when the player passes into the next stretch.
export function createBay(scene,b,solid) {
  const {box,alloy}=b;
  const plants=grove(scene,b);
  const random=randomSource(3292300834);
  const rocks=[];
  const planter=(x,z)=>{
    solid(x,z,.66,.68);
    box(x,.057,z,.602,.114,.61,0x68625b);
    box(x,.27,z,.66,.402,.68,0xfff9ef,b.stone);
    box(x,.463,z,.69,.04,.704,0xd2cbbe);
    box(x,.482,z,.60,.015,.616,0x33261a);
  };
  const planters=[-24.27,-12.24,5.72,20.27,23.70,26.82];
  for(const z of planters) planter(2.21,z);
  hydrangeas(scene,b,planters);

  hillside(scene,b,plants);

  // Poured wall panels with rusted anchor plates, cable trays and weep holes.
  const point=(x,y,z)=>new THREE.Vector3(x,y,z);
  for(let z=-51;z<51;z+=2) {
    box(-8.63,.22,z,.065,2.91,1.969,random()>.5?0xfdf0df:0xe6e0dc,b.stone);
    for(const y of [.26,1.27]) for(const side of [-1,1])
      box(-8.592,y,z+side*.71,.019,.043,.043,0x5a544e);
    box(-8.57,-.42,z,.073,.108,.108,0x383430);
    box(-8.51,-.06,z-.92,.097,.54,.061,0x704635);
    box(-8.55,.23,z-.92,.06,.12,.095,0x815743);
    box(-8.64,2.29,z,.055,1.09,.055,0x464d50);
    if(random()>.48) plants.shrub(-8.26,-1.18,z,.24+random()*.32);
  }
  for(const y of [-.22,-.15]) b.line(point(-8.43,y,-52),point(-8.43,y,52),.058,.058,0x898887,alloy,true);
  box(-8.64,1.74,0,.26,.15,105,0xbdc0b6);
  for(let z=-50;z<=50;z+=.15) box(-8.64,2.35,z,.012,.87,.012,0x5b6264);
  for(const h of [1.92,2.28,2.82]) box(-8.64,h,0,.044,.04,106,0x595f61);
  // Bracketed utility poles along the lower street, with sag between spans.
  for(let z=-44;z<48;z+=16) {
    b.line(point(-10.16,1.42,z),point(-10.16,10.9,z),.223,.223,0x918d81,undefined,true);
    for(const h of [7.82,9.68,10.49]){
      box(-10.16,h,z,1.66,.081,.085,0x4b4c48,alloy);
      for(const x of [-10.83,-9.49]){
        box(x,h+.117,z,.09,.193,.09,0xa9a69e);
        if(z>32) continue;
        const at=t=>point(x,h+.21-1.69*t*(1-t),z+16*t);
        for(let j=0;j<8;j++) b.line(at(j/8),at((j+1)/8),.018,.018,0x353435);
      }
    }
  }
  // The tunnel entrances disappear into wooded headlands.
  for(const s of [-1,1]) for(let j=0;j<94;j++) {
    const x=-24+random()*34, z=s*(50+random()*14);
    const r=3+random()*7;
    // Keep the entire bore clear, including the hidden stretch where
    // the train switches between station and seaside coordinates.
    const overBore=Math.abs(x+5.05)<r+2.5;
    const crown=overBore ? 6.12+r : 0;
    rocks.push([x,crown,z,r,0x72695d]);
    plants.shrub(x,crown+r*.85,z,r*.92,undefined,3);
    if(overBore && j%3===0) {
      const flank=x<-5.05 ? -1 : 1;
      rocks.push([-5.05+flank*(r+2.9),3,z,r,0x5c584b]);
      plants.shrub(-5.05+flank*(r+3.4),5,z,r*.86,undefined,3);
    }
  }
  for(const side of [-1,1]) {
    for(let j=0;j<13;j++) {
      const x=-10+j*1.82;
      const y=x< -1 ? 7.8 : 3.2;
      plants.shrub(x,y,side*42.9,2.4,undefined,6);
    }
  }
  for(let i=0;i<183;i++){
    const a=i*2.4,r=Math.sqrt(random());
    const x=47+Math.cos(a)*9*r, z=-35+Math.sin(a)*6*r;
    rocks.push([x,-2.4,z,(1.78+3.6*(1-r))*(.76+random()*.44),0x676464]);
    if(r<.77) plants.shrub(x,2.63-3.41*r,z,1.33+random(),undefined,3);
  }
  lighthouse(scene,47,-35,.53,2.64);
  // Small moored fishing boats, with wheelhouses and aerials above the swell.
  for(const [x,z] of [[38,-18],[54,16],[78,6],[42,42]]) {
    box(x,-2.46,z,1.43,.57,4.76,0xf9f5df,undefined,0,null,true);
    box(x,-2.42,z,1.44,.15,4.68,0x255367);
    for(const side of [-1,1]){
      const rail=x+side*.64;
      for(const dz of [-1.98,-1.2,1.15,1.98]) box(rail,-2.03,z+dz,.036,.36,.036,0xdad6c9);
      box(rail,-1.86,z,.034,.038,4.06,0xdad6c9);
      b.line(point(rail,-1.89,z+1.85),point(x,1.35,z-.52),.019,.019,0x474338);
    }
    box(x,-1.75,z+.37,1.16,.86,1.36,0xfaf6ee);
    box(x,-1.57,z+.37,1.19,.3,1.38,0x364d56);
    box(x,-1.31,z+.37,1.26,.086,1.5,0xd4dcd7);
    box(x,.04,z-.52,.046,3.98,.046,0x544b42);
    box(x,1.53,z-.52,1.49,.052,.05,0x544b42);
    box(x,-2.03,z-1.63,1.14,.05,.05,0xeae4d5);
    for(const side of [-1,1]) {
      box(x+.56*side,-2.13,z-1.63,.055,.44,.055,0x494444);
      box(x+.48*side,-1.67,z+1.33,.094,.98,.087,0xe0dacf);
    }
    box(x,-1.15,z+.81,.42,.22,.23,0xb14a22);
  }
  function instances(items,geometry,material,shadows) {
    const mesh=new THREE.InstancedMesh(geometry,material,items.length);
    const item=new THREE.Object3D(),rgb=new THREE.Color();
    items.forEach(([x,y,z,r,color],i)=>{
      item.position.set(x,y,z);
      item.rotation.y=random()*Math.PI;
      item.scale.setScalar(r);
      item.updateMatrix();
      mesh.setMatrixAt(i,item.matrix);
      mesh.setColorAt(i,rgb.set(color).multiplyScalar(.75+.43*random()));
    });
    mesh.castShadow=mesh.receiveShadow=shadows;
    scene.add(mesh);
  }
  instances(rocks,new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial({flatShading:true,map:aggregate}),false);
  plants.finish();
}
