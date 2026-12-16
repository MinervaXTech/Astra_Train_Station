import * as THREE from 'three';
import { canvasTexture } from './materials.js';

export function createDoorways(scene, train, carCenters, offsets, template, interior) {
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
  const doors = centers.map(({ z, car }, index) => {
    // The spill sits on the platform, outside the train's collision bounds.
    const glow = new THREE.Mesh(lightPlane, new THREE.MeshBasicMaterial({
      map: spill, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    glow.rotation.set(-Math.PI/2, 0, Math.PI/2);
    glow.position.set(train.position.x+1.6+1.7, .024, train.position.z+z);
    scene.add(glow);
    const door = { z, car, open:false, progress:0, place };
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
      door.placeGate?.(amount);
      glow.visible = progress > 0;
      glow.material.opacity = amount;
    }
    place(0);
    return door;
  });

  interior.visible = false;
  return {
    carCenters,
    gatesMoved: false,
    entrances: doors,
    closeAll() {
      for (const door of doors) door.open = false;
    },
    get closed() {
      return doors.every(door => !door.open && door.progress === 0);
    },
    update(position, seconds) {
      const dx = position.x - (train.position.x+1.6);
      let nearby;
      for (const door of doors) {
        const dz = position.z - (train.position.z + door.z);
        if (Math.abs(dz) < 1.25 && dx*dx + dz*dz < 2.65**2) nearby = door;
        const target = door.open ? 1 : 0;
        if (door.progress === target) continue;
        // Reversing during travel uses the same easing curve from the current pose.
        const step = (door.open ? 1 : -1) * seconds / 1.15;
        door.progress = THREE.MathUtils.clamp(door.progress+step, 0, 1);
        door.place(door.progress);
        this.gatesMoved = true;
      }
      // Draw the shared cabin through any open entrance, or from inside
      // even when a passenger has closed all the doors.
      interior.visible = dx < 0 || doors.some(door => door.progress > 0);
      return nearby;
    },
  };
}
