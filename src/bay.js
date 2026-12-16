import * as THREE from 'three';
import { randomSource } from './coast.js';
import { lighthouse, leafClusters } from './scenery.js';

// The hillside, planting and small craft are local to the station. They
// leave the scene together when the player passes into the next stretch.
export function createBay(scene,b,solid) {
  const {box,alloy}=b;
  const random=randomSource(906);
  const foliage=[],flowers=[],rocks=[];
  const planter=(x,z)=>{
    solid(x,z,.66,.68);
    box(x,.057,z,.602,.114,.61,0x68625b);
    box(x,.27,z,.66,.402,.68,0xbeb5a2);
    box(x,.463,z,.69,.04,.704,0xd2cbbe);
    box(x,.476,z,.60,.015,.616,0x524430);
    for(let i=0;i<10;i++){
      const a=i*2.4, r=.32*Math.sqrt(i/10);
      const px=x+Math.sin(a)*r, pz=z+Math.cos(a)*r;
      const h=.94-.38*r+random()*.21;
      foliage.push([px,h-.22,pz,.40,0x677e45]);
      flowers.push([px,h,pz,.13+random()*.05,i%2?0xa499e3:0x7da2ef]);
    }
  };
  for(const z of [-24.27,-12.24,5.72,20.27,23.70,26.82]) planter(2.21,z);

  // Terraced houses, deep eaves, wooden window grids and slate ridge caps.
  box(-18.65,-.62,0,20,4.62,105,0x908d81);
  for(let z=-51;z<51;z+=2) {
    box(-8.63,.22,z,.036,2.91,1.983,random()>.5?0xaba99d:0xa1a094);
    for(const y of [.26,1.27]) for(const side of [-1,1])
      box(-8.601,y,z+side*.71,.019,.043,.043,0x5a544e);
  }
  box(-8.64,1.74,0,.26,.15,105,0xbdc0b6);
  for(let z=-50;z<=50;z+=2) {
    box(-8.64,2.29,z,.044,1.09,.044,0x464d50);

    foliage.push([-9.54,1.82,z,.5+random()*.46,0x687443]);
  }
  for(let z=-50;z<=50;z+=.15) box(-8.64,2.35,z,.012,.87,.012,0x5b6264);
  for(const h of [1.92,2.28,2.82]) box(-8.64,h,0,.044,.04,106,0x595f61);
  for(let row=0;row<3;row++) {
    const x=-15-row*9, floor=1.64+row*4.3;
    box(x-2,floor-6,0,11,12,108,0x76746b);
    for(let i=-5;i<=5;i++) {
      const z=i*9.1+random()*1.4;
      const levels=random()>.45?2:1;
      const color=[0xe4d3b9,0x988474,0xeae3d3,0xafa99d][Math.floor(random()*4)];
      const tile=random()>.7 ? 0x785344 : 0x414c52;
      box(x,floor+levels*1.42,z,6,levels*2.84,6.32,color);
      for(const side of [-1,1]) {
        box(x+side*1.76,floor+levels*2.84+.36,z,3.77,.17,7.46,tile,undefined,-side*.35);
        for(let j=0;j<levels;j++) {
          const y=floor+1.49+j*2.84, p=z+side*1.44;
          box(x+3.04,y,p,.078,1.67,2.12,0x554738);
          box(x+3.088,y,p,.027,1.55,2.05,0x456071,alloy);
          for(const d of [-.52,0,.52]) box(x+3.11,y,p+d,.044,1.56,.048,0x756352);
          box(x+3.23,y+.942,p,.6,.084,2.45,tile,undefined,-.16);
          box(x+3.2,y-.873,p,.59,.085,2.44,0x675950);
        }
      }
      box(x,floor+levels*2.84+1.04,z,.284,.221,7.51,tile);
      for(let j=0;j<4;j++) {
        const h=random()*2.4+1.3;
        foliage.push([x+random()*3.5,floor+h*.56,z+3.7+random(),h,0x587047]);
      }
    }
  }
  // The tunnel entrances disappear into wooded headlands.
  for(const s of [-1,1]) for(let j=0;j<94;j++) {
    const x=-24+random()*34, z=s*(50+random()*14);
    const r=3+random()*7;
    // Keep the entire bore clear, including the hidden stretch where
    // the train switches between station and seaside coordinates.
    const crown=Math.abs(x+5.05)<r+2.5 ? 6.12+r : 0;
    rocks.push([x,crown,z,r,0x72695d]);
    foliage.push([x,crown+r*.88,z,r*.96,0x516a40]);
  }
  for(let i=0;i<183;i++){
    const a=i*2.4,r=Math.sqrt(random());
    const x=47+Math.cos(a)*9*r, z=-35+Math.sin(a)*6*r;
    rocks.push([x,-2.4,z,(1.78+3.6*(1-r))*(.76+random()*.44),0x676464]);
    if(r<.77) foliage.push([x,2.63-3.41*r,z,1.33+random(),0x688044]);
  }
  lighthouse(scene,47,-35,.72,2.64);
  // Small moored fishing boats, with wheelhouses and aerials above the swell.
  for(const [x,z] of [[38,-18],[54,16],[78,6],[42,42]]) {
    box(x,-2.46,z,1.43,.57,4.76,0xf9f5df,undefined,0,null,true);
    box(x,-2.42,z,1.44,.15,4.68,0x255367);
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
  instances(rocks,new THREE.IcosahedronGeometry(1,1),new THREE.MeshLambertMaterial({flatShading:true}),false);
  const leaves=leafClusters();
  leaves.color.set(0xe6ecd6);
  for(let k=0;k<240;k++){
    const z=random()*104-52;
    const x=-20-random()*12;
    foliage.push([x,9+random()*7,z,2+random()*4.4,0x627a43]);
  }
  for(const rot of [0,Math.PI/2,Math.PI/4])
    instances(foliage,new THREE.PlaneGeometry(1.94,1.46).rotateX(.23).rotateY(rot),leaves,false);
  const petals=[];
  for(const [x,y,z,r,color] of flowers) for(let i=0;i<24;i++){
    const a=i*2.4, h=i/24, d=Math.sqrt(1-h*h)*r;
    petals.push([x+d*Math.cos(a),y+r*h,z+d*Math.sin(a),.043,color]);
  }
  instances(petals,new THREE.IcosahedronGeometry(1,0),new THREE.MeshLambertMaterial({emissive:0x231c33}),true);
}
