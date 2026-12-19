import * as THREE from 'three';
import { canvasTexture } from './materials.js';

export function createDoorways(scene, train, carCenters, offsets, template, rearInterior) {
  const centers = carCenters.flatMap((center, i) =>
    offsets.map(offset => ({ z: center+offset, car: i+1 })));
  // Share the same metalwork and glass for all nine platform door pairs.
  const batches = template.children.map(({ geometry, material, renderOrder }) => {
    const mesh = new THREE.InstancedMesh(geometry, material, centers.length*2);
    mesh.renderOrder = renderOrder;
    train.add(mesh);
    return mesh;
  });
  const matrix = new THREE.Matrix4();
  const spill = canvasTexture(128, 128, ctx => {
    const gradient = ctx.createRadialGradient(64, 0, 0, 64, 0, 64);
    gradient.addColorStop(0, '#ffb83aac');
    gradient.addColorStop(1, '#ff892000');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  });

  const lightPlane = new THREE.PlaneGeometry(2.8, 3.4);
  const slide = { value: 0 };
  const doors = centers.map(({ z, car }, index) => {
    // The spill sits on the platform, outside the train's collision bounds.
    const glow = new THREE.Mesh(lightPlane, new THREE.MeshBasicMaterial({
      map: spill, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    glow.rotation.set(-Math.PI/2, 0, Math.PI/2);
    glow.position.set(train.position.x+1.6+1.7, .024, train.position.z+z);
    scene.add(glow);
    const door = { z, car, place };
    function place(progress) {
      const amount = slide.value;
      for (let i = 0; i < 2; i++) {
        const offset = (i ? 1 : -1) * (.38 + amount*.76);
        matrix.makeTranslation(-.074, 0, z+offset);
        for (const batch of batches) {
          batch.setMatrixAt(index*2+i, matrix);
          batch.instanceMatrix.needsUpdate = true;
        }
      }
      door.placeGate?.(amount);
      glow.visible = progress > 0;
      glow.material.opacity = amount;
    }
    place(0);
    return door;
  });

  rearInterior.visible = false;
  // One drive for every train door and its corresponding platform gate.
  // Only a fully open, stationary set provides a walkable passage.
  let progress = 0;
  let opening = false;
  return {
    carCenters, slide,
    gatesMoved: false,
    entrances: doors,
    openAll() { opening = true; },
    closeAll() { opening = false; },
    get open() { return opening && progress === 1; },
    get closed() { return !opening && progress === 0; },
    get opening() { return opening; },
    update(position, seconds) {
      const step = (opening ? 1 : -1) * seconds / 1.15;
      const next = THREE.MathUtils.clamp(progress + step, 0, 1);
      if (progress !== next) {
        progress = next;
        // Door leaves, gates and incoming daylight share the same travel.
        slide.value = THREE.MathUtils.smoothstep(progress, 0, 1);
        for (const door of doors) door.place(progress);
        this.gatesMoved = true;
      }
      const dx = position.x - (train.position.x+1.6);
      rearInterior.visible = dx < 0 || progress > 0;
      return doors.find(door => {
        const dz = position.z - (train.position.z + door.z);
        return Math.abs(dz) < 1.25 && dx*dx + dz*dz < 2.65**2;
      });
    },
  };
}
