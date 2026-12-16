import * as THREE from 'three';
import { randomSource } from './coast.js';
import { canvasTexture } from './materials.js';

// Fold the lamina about the midrib and bow the tip down. One linked mesh
// per leaf, so the planter has depth and casts broken shadows on the paving.
function leafBlade() {
  const pos=[],uv=[],indices=[];
  for(let i=0;i<=9;i++){
    const v=i/9;
    const radius=Math.sin(Math.PI*v**.78)**.77*(i%2 ? .33 : .277);
    for(let j=-1;j<=1;j++){
      pos.push(j*radius,.22*Math.sin(Math.PI*v)-.19*v+Math.abs(j)*radius*.33,v);
      uv.push(.5+.5*j,v);
    }
    if(i) for(const a of [i*3-3,i*3-2]) indices.push(a,a+3,a+1,a+1,a+3,a+4);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function veins(){
  return canvasTexture(96,192,ctx=>{
    const tint=ctx.createLinearGradient(0,0,0,192);
    tint.addColorStop(0,'#ffffdc');
    tint.addColorStop(.68,'#daddc3');
    tint.addColorStop(1,'#77785b');
    ctx.fillStyle=tint;
    ctx.fillRect(0,0,96,192);
    ctx.fillStyle='#39472a22';
    const random=randomSource(74);
    for(let i=0;i<850;i++)ctx.fillRect(random()*96,random()*192,1+random()*4,2);
    ctx.lineWidth=1.9;
    ctx.strokeStyle='#f9ffaea9';
    for(const side of [-1,1]) for(let j=0;j<8;j++){
      const y=179-j*22;
      ctx.beginPath();
      ctx.moveTo(48,y);
      ctx.quadraticCurveTo(48+side*32,y-9,48+side*48,y-43);
      ctx.stroke();
    }
    ctx.fillStyle='#fffec6aa';
    ctx.fillRect(46,0,4,192);
  });
}

// Four overlapping sepals cup around each small, pale flower centre.
function floret(){
  const pos=[],rgb=[];
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2, c=Math.cos(a), s=Math.sin(a);
    const l=[c*.46-s*.39,.23,s*.46+c*.39],r=[c*.46+s*.39,.23,s*.46-c*.39];
    pos.push(0,0,0,...l,...r,...l,c,.41,s,...r);
    rgb.push(.64,.58,.43,1,1,1,.91,.9,1,1,1,1,1.3,1.2,1,.91,.9,1);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  geo.computeVertexNormals();
  return geo;
}

export function hydrangeas(scene,b,planters) {
  const random=randomSource(451);
  const leaves=[],flowers=[],up=new THREE.Vector3(0,1,0);
  const t=new THREE.Object3D();
  const point=(x,y,z)=>new THREE.Vector3(x,y,z);
  const add=(batch,size,color,light)=>{
    t.scale.setScalar(size);
    t.updateMatrix();
    batch.push([t.matrix.clone(),new THREE.Color(color).multiplyScalar(light)]);
  };
  for(const z of planters) for(let j=0;j<8;j++){
    const a=j*2.4+random()*.21, radius=.29*Math.sqrt(j/8);
    const x=2.21+radius*Math.sin(a), depth=z+radius*Math.cos(a);
    const y=1.09-radius*.95+random()*.18;
    const base=point(2.21+(x-2.21)*.72,.48,z+(depth-z)*.72);
    const top=point(x,y,depth);
    b.line(base,top,.012,.012,0x506432);
    for(let n=0;n<14;n++){
      t.position.lerpVectors(base,top,.085+n*.061);
      t.rotation.set(.18-random()*.74,a+n*2.41,random()*.7-.35,'YXZ');
      add(leaves,.177+.121*random(),[0x708839,0x507139,0x849a48,0x607a35][n%4],.47+n*.082);
    }
    const color=[0x9596ff,0xd8baf4,0x939bee,0xc797ed,0xb2bdfd][Math.floor(random()*5)];
    const r=.087+random()*.047;
    for(let n=0;n<61;n++){
      const h=1-n*.023, d=Math.sqrt(1-h*h), angle=n*2.4+a;
      const axis=point(d*Math.cos(angle),h,d*Math.sin(angle));
      t.position.copy(top).addScaledVector(axis,r*(.88+.18*random()));
      t.quaternion.setFromUnitVectors(up,axis);
      t.rotateY(random()*Math.PI);
      add(flowers,r*(.29+.12*random()),color,.8+h*.35+random()*.36);
    }
  }
  function plant(parts,geo,props){
    const mat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,...props});
    const mesh=new THREE.InstancedMesh(geo,mat,parts.length);
    parts.forEach(([matrix,color],i)=>{
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,color);
    });
    mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);
  }
  plant(leaves,leafBlade(),{map:veins(),emissive:0x0d1602});
  plant(flowers,floret(),{vertexColors:true,emissive:0x21183a});
}
