import * as THREE from 'three';
import { seaSun, foamMap, headland, linearMap, randomSource } from './coast.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture, flare } from './materials.js';

// A long arc through the bay. The tangent at the middle car stays parallel
// to the train's +Z axis, so the existing straight gangways remain continuous.
// Keep the existing island and foam coordinate system. A broader curve
// keeps the sunset in view at the portal, then carries it past the window.
const radius = 360;
const shift = radius - 145;
function point(distance, offset) {
  const angle = distance/radius;
  return [(radius+offset)*Math.cos(angle)-shift, (radius+offset)*Math.sin(angle)];
}

export function createSeaside(world, trackX, end, noiseMap) {
  const coast = new THREE.Group();
  world.add(coast);
  coast.visible = false;
  coast.place = z => {
    const a = z/radius;
    coast.position.set(trackX-radius+shift*Math.cos(a), 0, z-shift*Math.sin(a));
    coast.rotation.y = a;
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

  // Rose-lit high country beyond the nearer purple islands. Break up the
  // slopes with overlapping spurs and leave a saddle below the setting sun.
  const peaks = randomSource(114);
  const high = [0,.3,.36,.48,.4,.53,.66,.73,.58,.72,1,.82,.77,.54,.62,.38,.31,.15,0];
  for (const [angle, width, r, height, color] of [
    [.74,1.46,418,54,0xe69a99], [1.98,1.36,426,52,0xe59a9d],
    [.84,.89,375,38,0xc77e92], [2.35,1.14,365,43,0xc67f94],
    [.97,.42,287,18,0x835581], [2.05,.58,281,24,0x985e81],
    [1.65,.22,211,6,0x544369], [1.34,.18,195,4,0x574771],
  ]) {
    headland(coast, angle-width/2, angle+width/2, r, height, color, peaks, high, skyline);
  }

  coast.skyline = linearMap(skyline,skyline.length,1);

  // One foam texture and instanced batches for all the near shore detail.
  coast.bounds = new THREE.Vector4(-64,-256,320,512);
  const foam = foamMap(coast.bounds, 3);
  coast.rockMap = foam.texture;
  const rocks = [], foliage = [];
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
          foliage.push([x,height-2.1,z,1.04,1.2+random(),0x566643]);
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
  // Windswept evergreen stands. Branch tiers overhang the trunks and
  // taper upward, leaving long sightlines through the seaward bank.
  const trees = randomSource(123);
  const trunks = [], boughs = [], sunward = [];
  for (const [side, start, count] of [[1,-118,3],[1,-54,2],[1,7,3],[1,92,4],[1,143,3],
      [-1,-145,14],[-1,-83,16],[-1,-9,13],[-1,55,17],[-1,129,11]]) {
    for (let i=0; i<count; i++) {
      const d = start + i*2.1 + trees()*1.5;
      const [x,z] = point(d,side*(7+trees()*4));
      const h = 3.3 + trees()*4;
      if (side > 0) sunward.push(trunks.length);
      stone(x,z,2.7,3.2);
      foliage.push([x,.18,z,2,.85,0x49552e]);
      trunks.push([x,h*.39,z,.12,h*.84,0x3a2931]);
      for (let j=0;j<10;j++) {
        const angle = j*2.4 + trees()*.6;
        const w = h*(.22-.011*j);
        const reach = j===9 ? 0 : w*.8;
        const tier = h*(.41+j*.052+trees()*.04);
        boughs.push([x+Math.sin(angle)*reach,tier,z+Math.cos(angle)*reach,
          w,h*(.17+trees()*.11),j>6 ? 0x82904a : 0x37564a]);
      }
    }
  }
  const material = new THREE.MeshLambertMaterial({ flatShading: true, emissive: 0x1e1523 });
  // Reuse the sky noise in coast-local space, so the grain and wet band
  // stay on the stone when the track turns.
  material.onBeforeCompile = shader => {
    shader.uniforms.grain = noiseMap;
    shader.vertexShader = 'varying vec3 shore;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nshore = (instanceMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader = 'varying vec3 shore; uniform sampler2D grain;\n' +
      shader.fragmentShader.replace('#include <fog_fragment>', `
        vec2 uvRock = shore.xz*.24 + shore.y*vec2(.13,.095);
        float pattern = texture2D(grain,uvRock).r + .46*texture2D(grain,uvRock*3.7).r;
        float wet = 1.-smoothstep(-2.57,-2.15,shore.y+.35*(pattern-.7));
        gl_FragColor.rgb *= .67 + .37*pattern - .34*wet;
        gl_FragColor.rgb += vec3(.09,.043,.025)*smoothstep(.82,1.11,pattern);
        #include <fog_fragment>`);
  };
  function batch(list, geometry, finish = material) {
    const mesh = new THREE.InstancedMesh(geometry, finish, list.length);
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
  batch(trunks, new THREE.CylinderGeometry(.55,1,1,6));
  // Intersecting sprays hold their volume when passing close to the glass.
  const spray = mergeGeometries([0,1,2].map(i =>
    new THREE.PlaneGeometry(2.45,1.84).rotateX(.35).rotateY(i*Math.PI/3)));
  const leaves = leafClusters();
  batch([...foliage,...boughs], spray, leaves);

  // Project each sunward tree onto the plane X=145 in landscape space.
  // Reuse the same branch centres, sizes and leaf alpha as the visible trees.
  // Only the mask's alpha is sampled. Filter the penumbra once at startup.
  coast.canopy = canvasTexture(4096,192,ctx => {
    ctx.scale(4096/352,192/16);
    ctx.translate(176,14);
    ctx.filter='blur(1px)';
    function project([x,y,z,w,h],trunk) {
      const dx = (x-145)/seaSun.x;
      const u = z-dx*seaSun.z, v = dx*seaSun.y-y;
      if (trunk) ctx.fillRect(u-w*.82,v-h*.5,w*1.64,h);
      else ctx.drawImage(leaves.map.image,u-w*1.18,v-h*.94,w*2.36,h*1.88);
    }
    for (const i of sunward) {
      project(trunks[i],true);
      for (let j=0;j<10;j++) project(boughs[i*10+j],false);
    }
  });
  return coast;
}

// Paint one cutout at startup. Deeper leaves sit below sunlit tips.
export function leafClusters() {
  const rand = randomSource(406);
  const map = canvasTexture(256,192,ctx => {
    for (let i=0;i<78;i++) {
      const a = i*2.4, r = Math.sqrt(rand());
      const x = 128 + Math.cos(a)*r*98;
      const y = 98 + Math.sin(a)*r*56 + .14*Math.abs(x-128);
      ctx.fillStyle = '#625975';
      ctx.beginPath();
      ctx.ellipse(x,y,23,16,a*.14,0,2*Math.PI);
      ctx.fill();
      for (let j=0;j<60;j++) {
        const u = rand()*6.28, v = Math.sqrt(rand());
        const px = x + Math.cos(u)*v*27;
        const py = y + Math.sin(u)*v*24;
        ctx.fillStyle = py<y-11 && rand()>.42 ? '#ffd981' :
          py<y ? '#b2a68b' : '#7c7886';
        ctx.beginPath();
        ctx.ellipse(px,py,3+rand()*4,1.5+rand()*2,u,0,Math.PI*2);
        ctx.fill();
      }
    }
  });
  return new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,alphaTest:.41});
}

export function lighthouse(parent,x,z,scale=1,y=0) {
  const tower = new THREE.Group();
  tower.position.set(x,y,z);
  tower.scale.setScalar(scale);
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
  // Lantern mullions, balcony rail, and slit windows share one draw call.
  const details = new THREE.InstancedMesh(new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial({color:iron}), 42);
  const item = new THREE.Object3D();
  let index = 0;
  function fitting(angle, radius, y, w,h,d) {
    item.position.set(Math.sin(angle)*radius,y,Math.cos(angle)*radius);
    item.rotation.y = angle;
    item.scale.set(w,h,d);
    item.updateMatrix();
    details.setMatrixAt(index++,item.matrix);
  }
  for (let i=0;i<16;i++) {
    const a = Math.PI*i/8;
    fitting(a,1.51,10.36,.048,.66,.048);
    fitting(a+Math.PI/16,1.48,10.69,.61,.065,.065);
    if (i%2===0) fitting(a,.92,10.78,.061,1.56,.065);
  }
  fitting(-Math.PI/2,1.6,3.21,.48,.83,.14);
  fitting(-Math.PI/2,1.2,7.74,.38,.76,.14);
  tower.add(details);
  flare(tower,[-.99,10.8,0],5);
}
