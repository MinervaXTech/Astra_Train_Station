import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { randomSource } from './coast.js';
import { canvasTexture, aggregate } from './materials.js';

// One repeating slab field, plus a low resolution, nonrepeating map of
// ambient visibility. BoxGeometry maps the top face from near to far in V.
export function platformFinish() {
  const random = randomSource(349);
  const map = canvasTexture(1024,1024,ctx => {
    ctx.drawImage(aggregate.image,0,0,1024,1024);
    for (let i=0; i<8; i++) {
      for (let j=0; j<6; j++) {
        const x=i*128, y=j*1024/6, h=1024/6;
        ctx.fillStyle = 'rgba(63,54,44,' + (.06+random()*.10) + ')';
        ctx.fillRect(x,y,128,h);
        for (let k=0; k<6; k++) {
          ctx.strokeStyle='rgba(43,40,36,' + (k ? .035 : .54) + ')';
          ctx.lineWidth=k===0 ? 1.45 : 1;
          ctx.strokeRect(x+k,y+k,128-2*k,h-2*k);
        }
        ctx.fillStyle='#fff8eb65';
        ctx.fillRect(x+1,y+1,126,1);
        ctx.fillRect(x+1,y+1,1,h-2);
        for (let k=0; k<100; k++) {
          ctx.fillStyle=k%5 ? '#493e3230':'#e5e0ce5e';
          ctx.fillRect(x+random()*128,y+random()*h,(random()+.4)*1.6,1.3);
        }
      }
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2,60/3.6);
  map.anisotropy = 8;
  const aoMap = canvasTexture(256,2048,ctx => {
    ctx.scale(256/7.2,2048/60);
    ctx.translate(3.6,30);
    const sky = ctx.createLinearGradient(-3.6,0,3.6,0);
    for (const [stop,color] of [[0,'#787878'],[.12,'#bababa'],[.5,'#aaa'],[.88,'#eee'],[1,'#aaa']]) {
      sky.addColorStop(stop,color);
    }
    ctx.fillStyle=sky;
    ctx.fillRect(-3.6,-30,7.2,60);
  });
  aoMap.colorSpace = THREE.NoColorSpace;
  const ctx = aoMap.image.getContext('2d');
  function contact(x,z,w,d) {
    for (const [blur,opacity] of [[.8,.9],[.32,.94],[.12,.94]]) {
      ctx.shadowBlur = blur*34;
      ctx.shadowColor = 'rgba(0,0,0,'+opacity+')';
      ctx.fillStyle = 'rgba(0,0,0,.42)';
      ctx.fillRect(x-w/2,z-d/2,w,d);
    }
    aoMap.needsUpdate = true;
  }
  const material = new THREE.MeshStandardMaterial({
    color:0xd1c8b9, map, aoMap, bumpMap:map, bumpScale:.004,
    roughness:.94, roughnessMap:map,
  });
  return { material, contact };
}

// 300 mm modules. Keep the small warning studs in short independently
// culled sections, and use the ribbed path away from the platform edge.
export function tactilePath(scene) {
  const dots = [], ribs = [];
  for (let i=-2;i<=2;i++) {
    ribs.push(new THREE.BoxGeometry(.023,.006,.268).translate(i*.055,.013,0));
    for (let j=-2;j<=2;j++) {
      const stud = new THREE.CylinderGeometry(.011,.016,.007,7);
      stud.setIndex(Array.from(stud.index.array.slice(0,63)));
      dots.push(stud.translate(i*.055,.013,j*.055));
    }
  }
  const tile = new THREE.BoxGeometry(.297,.01,.297).translate(0,.005,0);
  const buttons = mergeGeometries(dots), bars = mergeGeometries(ribs);
  const paint = new THREE.MeshStandardMaterial({color:0xffbd20,roughness:.6,map:aggregate});
  const top = new THREE.MeshStandardMaterial({color:0xffcf40,roughness:.48,map:aggregate});
  const matrix = new THREE.Matrix4();
  function strip(geo,finish,x,z,n,across=false) {
    const mesh = new THREE.InstancedMesh(geo,finish,n);
    for (let i=0;i<n;i++) {
      matrix.makeRotationY(across ? Math.PI/2 : 0);
      mesh.setMatrixAt(i,matrix.setPosition(x+(across ? .3*i : 0),0,z+(across ? 0 : .3*i)));
    }
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  strip(tile,paint,-2.63,-29.85,200);
  for (let z=-30;z<30;z+=12) strip(buttons,top,-2.63,z+.15,40);
  strip(tile,paint,-2.33,16.05,28,true);
  strip(bars,top,-2.33,16.05,27,true);
  strip(buttons,top,5.77,16.05,1);
}

// Coarse crushed stone with irregular angular grains and dark interstices.
export function ballast() {
  const random = randomSource(1034);
  const map = canvasTexture(512,512,ctx=>{
    ctx.fillStyle='#393532';
    ctx.fillRect(0,0,512,512);
    for(let i=0;i<11000;i++) {
      const x=random()*512, y=random()*512, r=2+random()*4;
      const b=52+Math.floor(88*random());
      ctx.fillStyle='rgb('+b+','+(b-4)+','+(b-9)+')';
      ctx.strokeStyle='#242324a0';
      ctx.beginPath();
      ctx.moveTo(x-r,y);
      ctx.lineTo(x-r*.4,y-r);
      ctx.lineTo(x+r,y-r*.5);
      ctx.lineTo(x+r*.54,y+r*.73);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  });
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(3.5,54);
  map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.013,roughness:.942});
}
