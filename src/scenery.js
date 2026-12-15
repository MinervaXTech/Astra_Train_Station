import * as THREE from 'three';
import { foamMap, headland, linearMap, randomSource } from './coast.js';
import { flare } from './materials.js';

// A long arc through the bay. The tangent at the middle car stays parallel
// to the train's +Z axis, so the existing straight gangways remain continuous.
const radius = 145;
function point(distance, offset) {
  const angle = distance/radius;
  return [(radius+offset)*Math.cos(angle), (radius+offset)*Math.sin(angle)];
}

export function createSeaside(world, trackX, end) {
  const coast = new THREE.Group();
  world.add(coast);
  coast.visible = false;
  coast.place = z => {
    coast.position.set(trackX-radius, 0, z);
    coast.rotation.y = z/radius;
  };

  const random = randomSource(510);
  // Broken ridgelines on the far shore, with smaller, darker islands in front.
  const skyline = new Uint8Array(256);
  const profile = [0,.09,.15,.36,.44,.41,.62,.9,1,.83,.58,.46,.5,.32,.13,.07,0];
  for (const [angle, width, r, height, color] of [
    [.31,.85,330,26,0xb57991], [1.16,.53,345,15,0xad7798],
    [1.86,1.12,315,27,0xb47994], [2.91,.7,360,22,0xa4748c],
    [.72,.39,246,10,0x715881], [1.15,.28,263,8,0x856287],
    [1.84,.31,231,9,0x735778], [2.24,.55,276,14,0x846286],
    [3.54,1.86,265,32,0xae7996], [5.42,1.23,232,26,0x926985],
    [4.82,1.28,158,26,0x795c80],
  ]) {
    headland(coast, angle-width/2, angle+width/2, r, height, color, random, profile, angle < Math.PI ? skyline : null);
  }

  coast.skyline = linearMap(skyline,skyline.length,1);

  // One foam texture and three batches for all the near shore detail.
  coast.bounds = new THREE.Vector4(-64,-256,320,512);
  const foam = foamMap(coast.bounds, 3);
  coast.rockMap = foam.texture;
  const rocks = [], foliage = [], pines = [];
  function stone(x, z, size, height) {
    rocks.push([x,-2.87,z,size,height,random()>.5 ? 0x594956 : 0x423f55]);
    foam.add(x,z,size);
  }
  for (const side of [-1,1]) {
    for (let d=-end; d<end; d+=1.45) {
      // Gaps in the bank reveal the water directly under the windows.
      const bluff = Math.sin(d*.071+side) + .58*Math.cos(d*.16+2*side);
      if (bluff < -.66) continue;
      const width = 1.45+random()*1.8;
      const [x,z] = point(d, side*(8+random()*3+bluff));
      const height = 1.4+random()+Math.max(0,bluff)*(side<0 ? 2.3 : .72);
      stone(x,z,width,height);
      if (height > 2.6) {
        foliage.push([x,-3.18+height*.91,z,width*.86,.85,random()>.5 ? 0x52603b : 0x364839]);
        if (height>3.8 && random()<.48) {
          pines.push([x,height-1.45,z,1.04,2.8+random()*2,0x304036]);
        }
      }
    }
    for (let i=0; i<24; i++) {
      const [cx,cz] = point((random()*2-1)*end,side*(17+random()*38));
      for (let n=0; n<9; n++) {
        const a = random()*Math.PI*2, r = random()*7;
        const size = (.7+random()*2.9)*(1-r*.1);
        stone(cx+r*Math.cos(a),cz+r*Math.sin(a),size,size*(.66+random()*.7));
      }
    }
  }

  // A single identifiable point to watch drift from window to window.
  const [x,z] = point(51,39);
  stone(x,z,7,5.1);
  for (let i=0; i<22; i++) {
    const a = i*2.4, r = 4+random()*6;
    stone(x+r*Math.cos(a),z+r*Math.sin(a),2+random()*2,1.6+random()*2);
  }
  lighthouse(coast,x,z);
  const material = new THREE.MeshLambertMaterial({ flatShading: true, emissive: 0x1e1523 });
  function batch(list, geometry) {
    const mesh = new THREE.InstancedMesh(geometry, material, list.length);
    const item = new THREE.Object3D();
    list.forEach(([x,y,z,w,h,color],i) => {
      item.position.set(x,y,z);
      item.rotation.set(random()*.16,random()*Math.PI*2,random()*.15);
      item.scale.set(w,h,w*1.1);
      item.updateMatrix();
      mesh.setMatrixAt(i,item.matrix);
      mesh.setColorAt(i,new THREE.Color(color));
    });
    coast.add(mesh);
  }
  batch(rocks, new THREE.DodecahedronGeometry());
  batch(foliage, new THREE.IcosahedronGeometry(1,1));
  batch(pines, new THREE.ConeGeometry(1,1,7));
  return coast;
}

function lighthouse(parent,x,z) {
  const tower = new THREE.Group();
  tower.position.set(x,0,z);
  parent.add(tower);
  const cream = 0xffe1ba, red = 0xbb4433, iron = 0x382e42;
  function tier(bottom, top, y, h, color) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top,bottom,h,16),
      new THREE.MeshLambertMaterial({ color, emissive: color===cream ? 0x594034 : 0x241625 }));
    mesh.position.y = y+h/2;
    tower.add(mesh);
  }
  tier(1.95,1.56,0,4,cream);
  tier(1.56,1.32,4,2.5,red);
  tier(1.32,1,6.5,3.2,cream);
  tier(1.62,1.62,9.7,.34,iron);
  tier(.92,.92,10,1.55,0xffbd56);
  tier(1.26,.16,11.55,.96,red);
  tier(.08,.08,12.51,1,iron);
  flare(tower,[-.99,10.8,0],5);
}
