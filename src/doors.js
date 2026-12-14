import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture } from './materials.js';

// A shallow, enclosed vestibule gives parallax when looking in from the side.
// Bake the warm light into the surfaces so open doors need no live lights.
function vestibule() {
  const room = new THREE.Group();
  const wall = canvasTexture(1024, 640, ctx => {
    function rect(x, y, w, h, color, radius=0) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fill();
    }
    function gradient(y, height, ...colors) {
      const fill = ctx.createLinearGradient(0, y, 0, y+height);
      colors.forEach((color, i) => fill.addColorStop(i/(colors.length-1), color));
      return fill;
    }
    rect(0, 0, 1024, 640, gradient(0, 640, '#fff2ab', '#f7bf75', '#b56c48'));
    for (const x of [38, 761]) {
      rect(x, 109, 225, 275, '#945333', 18);
      rect(x+6, 115, 213, 263, '#412d38', 14);
      rect(x+14, 123, 197, 247, gradient(123, 247, '#51426b', '#e47e67', '#ffba73', '#874665'), 9);
      rect(x+14, 193, 197, 8, '#673940');
    }
    rect(0, 606, 1024, 34, '#613d37');
    rect(309, 57, 406, 583, '#603b34', 16);
    const panel = gradient(62, 578, '#ffdda2', '#f3b879', '#c88255');
    const dusk = gradient(130, 250, '#524265', '#ee8470', '#ffbe75', '#925879');
    for (const x of [318, 516]) {
      rect(x, 65, 190, 566, panel, 10);
      rect(x+19, 119, 152, 277, '#804b36', 25);
      rect(x+24, 124, 142, 267, '#3b3041', 22);
      rect(x+33, 134, 124, 247, dusk, 16);
      rect(x+33, 145, 124, 6, '#ffdfa384');
      rect(x+33, 318, 124, 3, '#592f4155');
      rect(x+18, 411, 154, 5, '#f9d398');
    }
    rect(0, 0, 1024, 28, '#fffacc');
    rect(0, 40, 1024, 4, '#bf7140');
  });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.48), new THREE.MeshBasicMaterial({ map: wall }));
  back.rotation.y = Math.PI / 2;
  back.position.set(-1.37, 1.38, 0);
  room.add(back);

  const parts = [];
  function add(geometry, x, y, z, bottom, top=bottom) {
    geometry.translate(x, y, z);
    const position = geometry.attributes.position;
    const colors = [];
    const low = new THREE.Color(bottom), high = new THREE.Color(top);
    for (let i = 0; i < position.count; i++) {
      const color = position.getY(i) > y ? high : low;
      colors.push(color.r, color.g, color.b);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    parts.push(geometry);
  }
  const box = (x, y, z, w, h, d, ...colors) => add(new THREE.BoxGeometry(w,h,d), x,y,z, ...colors);
  // Falloff along the floor keeps the light inside the doorway.
  const floor = new THREE.PlaneGeometry(2.92, 4, 16, 24).rotateX(-Math.PI/2);
  const colors = [];
  const point = floor.attributes.position;
  const near = new THREE.Color(0xffbc66), shade = new THREE.Color(0x76413a);
  for (let i = 0; i < point.count; i++) {
    const x = point.getX(i), z = point.getZ(i);
    const light = Math.exp(-.9*z*z) * (.65 + .25*x) * Math.min(1, (x+1.46)*3);
    colors.push(...shade.clone().lerp(near, light).toArray());
  }
  floor.translate(0, .144, 0);
  floor.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  parts.push(floor);
  box(0, 2.64, 0, 2.94, .06, 4, 0xffd08b);
  box(1.37, .148, 0, .13, .01, 1.52, 0xffce61);
  box(1.49, .146, 0, .09, .006, 1.52, 0xffebac);
  for (const sign of [-1, 1]) {
    box(0, 1.37, sign*2, 2.94, 2.5, .04, 0x754137, 0xf2ac62);
    box(0, .216, sign*1.97, 2.9, .15, .04, 0x643934);
    box(0, 2.49, sign*1.95, 2.9, .1, .08, 0xdb8343);
    box(1.4, 1.34, sign*1.36, .08, 2.44, 1.24, 0x814132, 0xffca74);
    box(0, 2.585, sign*.62, 2.54, .044, .185, 0xfffddb);
    add(new THREE.CylinderGeometry(.025, .025, 2.48, 10), .67, 1.38, sign*.84, 0xa46545, 0xfff2bc);
    for (const y of [.17, 2.57]) {
      add(new THREE.CylinderGeometry(.058, .058, .06, 12), .67, y, sign*.84, 0x764037, 0xe09a60);
    }
    for (const x of [-.95, -.36, .23]) {
      box(x, 2.395, sign*.66, .026, .34, .035, 0xcd813f);
      add(new THREE.TorusGeometry(.076,.014,6,20).rotateY(Math.PI/2), x,2.16,sign*.66, 0xfff5bf);
    }
  }
  room.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ vertexColors: true })));
  return room;
}

export function createDoorways(scene, train, centers, template) {
  // Share the same metalwork and glass for all nine platform door pairs.
  const batches = template.children.map(({ geometry, material, renderOrder }) => {
    const mesh = new THREE.InstancedMesh(geometry, material, centers.length*2);
    mesh.renderOrder = renderOrder;
    train.add(mesh);
    return mesh;
  });
  const matrix = new THREE.Matrix4();
  const room = vestibule();
  const spill = canvasTexture(128, 128, ctx => {
    const gradient = ctx.createRadialGradient(64, 0, 0, 64, 0, 64);
    gradient.addColorStop(0, '#ffb83aac');
    gradient.addColorStop(1, '#ff892000');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  });

  const lightPlane = new THREE.PlaneGeometry(2.8, 3.4);
  const doors = centers.map((z, index) => {
    const inside = room.clone();
    inside.position.z = z;
    train.add(inside);
    // The spill sits on the platform, outside the train's collision bounds.
    const glow = new THREE.Mesh(lightPlane, new THREE.MeshBasicMaterial({
      map: spill, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    glow.rotation.set(-Math.PI/2, 0, Math.PI/2);
    glow.position.set(train.position.x+1.6+1.7, .024, train.position.z+z);
    scene.add(glow);
    function place(progress) {
      const amount = THREE.MathUtils.smoothstep(progress, 0, 1);
      for (let i = 0; i < 2; i++) {
        const offset = (i ? 1 : -1) * (.38 + amount*.76);
        matrix.makeTranslation(-.074, 0, z+offset);
        for (const batch of batches) {
          batch.setMatrixAt(index*2+i, matrix);
          batch.instanceMatrix.needsUpdate = true;
        }
      }
      glow.visible = inside.visible = progress > 0;
      glow.material.opacity = amount;
    }
    place(0);
    // Draw one hidden interior and its zero-opacity spill at startup so the
    // first E press doesn't have to upload textures or compile the materials.
    if (index === 0) {
      glow.visible = inside.visible = true;
      glow.onAfterRender = () => {
        glow.visible = inside.visible = glow.material.opacity > 0;
        delete glow.onAfterRender;
      };
    }
    return { z: train.position.z+z, open: false, progress: 0, place };
  });

  return {
    update(position, seconds) {
      const dx = position.x - (train.position.x+1.6);
      let nearby;
      for (const door of doors) {
        const dz = position.z - door.z;
        if (dx > 0 && Math.abs(dz) < 1.25 && dx*dx + dz*dz < 2.65**2) nearby = door;
        const target = door.open ? 1 : 0;
        if (door.progress === target) continue;
        // Reversing during travel uses the same easing curve from the current pose.
        const step = (door.open ? 1 : -1) * seconds / 1.15;
        door.progress = THREE.MathUtils.clamp(door.progress+step, 0, 1);
        door.place(door.progress);
      }
      return nearby;
    },
  };
}
