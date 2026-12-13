import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Sizes are [width, height, depth]. Positions are [x, y, z] at the box center.
function box(parent, size, position, color, rounding = 0) {
  const geometry = rounding
    ? new RoundedBoxGeometry(...size, 2, rounding)
    : new THREE.BoxGeometry(...size);
  const material = new THREE.MeshPhongMaterial({ color, shininess: 28 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

// Draw a whole row of identical boxes in a single call.
function row(scene, size, [x, y, z], count, spacing, color) {
  const geometry = new THREE.BoxGeometry(...size);
  const material = new THREE.MeshPhongMaterial({ color, shininess: 28 });
  const boxes = new THREE.InstancedMesh(geometry, material, count);
  const placement = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    boxes.setMatrixAt(i, placement.makeTranslation(x, y, z + i * spacing));
  }
  scene.add(boxes);
}

function makeTrain(scene, trackX) {
  const train = new THREE.Group();
  train.position.set(trackX, 0, 18); // Front of the train
  scene.add(train);
  const blue = 0x19365c;
  const stripe = 0xe65738;

  for (let car = 0; car < 3; car++) {
    const z = -8 - car * 16;
    box(train, [2.8, 1, 15], [0, -0.39, z], blue);
    box(train, [3.3, 3.06, 15.9], [0, 1.57, z], 0xffedcf, 0.28);
    box(train, [3.32, 0.32, 15.92], [0, 0.6, z], stripe, 0.1);
    box(train, [2.9, 0.2, 15.5], [0, 3.1, z], 0x657089, 0.1);

    for (let i = 0; i < 8; i++) {
      const windowZ = z - 7 + 2 * i;
      box(train, [0.09, 1.35, 1.64], [1.65, 1.8, windowZ], blue, 0.04);
      const glass = box(train, [0.05, 1.16, 1.45], [1.7, 1.8, windowZ], 0xffaf63);
      glass.material.emissive.setHex(0xff9c47);
    }
  }

  box(train, [3, 1.65, 0.22], [0, 1.91, -0.08], blue, 0.11);
  for (const x of [-0.72, 0.72]) {
    box(train, [1.32, 1.2, 0.08], [x, 1.89, 0.04], 0x497397, 0.04);
    const lamp = box(train, [0.48, 0.23, 0.12], [x * 1.46, 0.59, 0], 0xffda95, 0.06);
    lamp.material.emissive.setHex(0xffefab);
  }
  return train;
}

export function createStation(scene) {
  scene.fog = new THREE.Fog(0xffcca3, 10, 73);
  scene.add(new THREE.HemisphereLight(0xffe5fa, 0x9993c6, 1.65));
  const sunset = new THREE.DirectionalLight(0xffbb78, 2.1);
  sunset.position.set(4, 3, -12);
  scene.add(sunset);

  // The platform surface is y = 0. The tracks run parallel to the Z axis.
  const platform = box(scene, [7.2, 1.2, 60], [0, -0.6, 0], 0x736f88);
  platform.material.specular.setHex(0x82708c);
  for (const x of [-3, 3]) {
    box(scene, [0.22, 0.016, 60], [x, 0, 0], 0xffb329);
  }
  row(scene, [7.2, 0.006, 0.023], [0, 0, -28], 29, 2, 0x48455f);

  const trackX = -5.05;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 260),
    new THREE.MeshBasicMaterial({ color: 0x44354d }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.21;
  scene.add(ground);
  row(scene, [2.6, 0.14, 0.3], [trackX, -1.14, -45], 91, 1, 0x38293c);
  for (const x of [trackX - 0.76, trackX + 0.76]) {
    box(scene, [0.13, 0.18, 110], [x, -0.98, 0], 0xa2a0af);
  }

  // Paint the stationary lamps' warm pools once, at 10 pixels per world unit.
  const glow = document.createElement('canvas');
  glow.width = 72;
  glow.height = 600;
  const paint = glow.getContext('2d');
  paint.fillStyle = 'black';
  paint.fillRect(0, 0, glow.width, glow.height);
  for (let z = -28; z <= 28; z += 8) {
    box(scene, [0.14, 5.2, 0.14], [3.67, 1.4, z], 0x2c2b45);
    box(scene, [1.8, 0.16, 0.32], [2.84, 4, z], 0x2c2b45);
    const bulb = box(scene, [1.4, 0.1, 0.28], [2.74, 3.88, z], 0xffdd81);
    bulb.material.emissive.setHex(0xffedb5);
    const x = (2.74 + 3.6) * 10;
    const y = (z + 30) * 10;
    const pool = paint.createRadialGradient(x, y, 0, x, y, 58);
    pool.addColorStop(0, '#904723');
    pool.addColorStop(1, 'rgba(144, 71, 35, 0)');
    paint.fillStyle = pool;
    paint.fillRect(0, 0, glow.width, glow.height);
  }
  platform.material.emissive.setHex(0xffffff);
  platform.material.emissiveMap = new THREE.CanvasTexture(glow);
  platform.material.emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { platform, train: makeTrain(scene, trackX) };
}

export function createPlayer() {
  const player = new THREE.Group();
  const navy = 0x20203b;
  for (const x of [-0.13, 0.13]) {
    box(player, [0.21, 0.65, 0.25], [x, 0.34, 0], navy, 0.06);
    box(player, [0.23, 0.15, 0.35], [x, 0.08, -0.04], 0x382539, 0.06);
    box(player, [0.16, 0.58, 0.27], [x * 2.4, 0.93, 0], 0xff9829, 0.08);
  }
  box(player, [0.56, 0.78, 0.42], [0, 0.91, 0], 0xffad29, 0.12);
  box(player, [0.45, 0.47, 0.44], [0, 1.54, 0], 0xffbd91, 0.13);
  box(player, [0.53, 0.43, 0.51], [0, 1.65, 0.06], navy, 0.16);
  for (const x of [-0.09, 0.09]) {
    box(player, [0.04, 0.07, 0.02], [x, 1.54, -0.22], navy);
  }
  box(player, [0.61, 0.2, 0.55], [0, 1.29, 0.04], 0xd6372d, 0.1);
  box(player, [0.43, 0.52, 0.22], [0, 0.94, 0.27], 0x28496a, 0.08);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.41, 24),
    new THREE.MeshBasicMaterial({ color: navy, transparent: true, opacity: 0.42 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  player.add(shadow);
  return player;
}
