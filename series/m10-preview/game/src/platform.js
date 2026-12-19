import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paving } from './surfaces.js';
import { randomSource } from './coast.js';
import { canvasTexture, aggregate } from './materials.js';

// One repeating slab field, plus a low resolution, nonrepeating map of
// ambient visibility. BoxGeometry maps the top face from near to far in V.
export function platformFinish() {
  const random = randomSource(349);
  const aoMap = canvasTexture(256,2048,ctx => {
    ctx.scale(256/7.2,2048/60);
    ctx.translate(3.6,30);
    const sky = ctx.createLinearGradient(-3.6,0,3.6,0);
    for (const [stop,color] of [[0,'#787878'],[.12,'#bababa'],[.5,'#aaa'],[.88,'#eee'],[1,'#aaa']]) {
      sky.addColorStop(stop,color);
    }
    ctx.fillStyle=sky;
    ctx.fillRect(-3.6,-30,7.2,60);
    // Break up the repeating detail tile with per-slab ambient variation.
    for(let row=0;row<100;row++) for(let col=0;col<16;col++){
      ctx.fillStyle='rgba(42,35,29,'+random()*.21+')';
      ctx.fillRect(-3.6+col*.45,-30+.6*row,.45,.6);
    }
  });
  aoMap.colorSpace = THREE.NoColorSpace;
  const ctx = aoMap.image.getContext('2d');
  function contact(x,z,w,d) {
    for (const [blur,opacity] of [[1.06,.72],[.46,.94],[.19,.98],[.072,.98]]) {
      ctx.shadowBlur = blur*34;
      ctx.shadowColor = 'rgba(0,0,0,'+opacity+')';
      ctx.fillStyle = 'rgba(0,0,0,.42)';
      ctx.fillRect(x-w/2,z-d/2,w,d);
    }
    // Dirt spreads out beyond the footprint of the metal baseplate.
    ctx.shadowBlur=0;
    ctx.fillStyle='rgba(26,21,18,.24)';
    ctx.fillRect(x-w/2-.036,z-d/2-.036,w+.072,d+.072);
    aoMap.needsUpdate = true;
  }
  const material = paving();
  material.aoMap = aoMap;
  // Carry accumulated dirt into direct light at the foot of each fixture.
  const surfaceShader=material.onBeforeCompile;
  material.onBeforeCompile=shader=>{
    surfaceShader(shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float occlusion=texture2D(aoMap,vAoMapUv).r;
      diffuseColor.rgb *= mix(.28,1.,smoothstep(.085,.63,occlusion));
      // A second, much larger scale of staining is independent of the seams.
      float wash=texture2D(map,vAoMapUv*vec2(.72,4.73)).g;
      float dust=texture2D(map,vAoMapUv*vec2(1.84,15.6)).b;
      diffuseColor.rgb *= .72+.38*wash+.19*dust;
      diffuseColor.rgb *= mix(vec3(.79,.74,.69),vec3(1.),smoothstep(.21,.53,wash+.14*(dust-.5)));
    `);
  };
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
