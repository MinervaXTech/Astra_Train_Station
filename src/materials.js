import * as THREE from 'three';
import { randomSource } from './coast.js';

export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// Tileable mineral flecks, mottling and brushed grain. Generated once, on load.
function grain(stretch) {
  const random = randomSource(44);
  const size = 512;
  const map = canvasTexture(size, size, paint => {
    const pixels = paint.createImageData(size, size);
    const values = new Float32Array(size * size);
    for (const step of [1, 3, 11, 39, 117]) {
      const w = Math.ceil(size / step), h = Math.ceil(w / stretch);
      const samples = Float32Array.from({ length: w*h }, () => random() - .5);
      for (let i = 0; i < values.length; i++) {
        const x = i % size / size * w, y = Math.floor(i / size) / size * h;
        const a = Math.floor(x), b = Math.floor(y);
        const s = x - a, t = y - b, next = (a+1) % w, below = (b+1) % h * w;
        const top = samples[b*w+a] * (1-s) + samples[b*w+next] * s;
        const bottom = samples[below+a] * (1-s) + samples[below+next] * s;
        values[i] += (top*(1-t) + bottom*t) * (step === 1 ? 47 : 21);
      }
    }
    for (let i = 0; i < values.length; i++) {
      const value = 213 + values[i] - (random() < .007 ? 75 : 0);
      pixels.data.set([value, value, value, 255], i * 4);
    }
    paint.putImageData(pixels, 0, 0);
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

const aggregate = grain(1);
const grainMap = grain(17);

export function concrete(width, length) {
  const map = aggregate.clone();
  map.repeat.set(width / 2, length / 2);
  return new THREE.MeshPhongMaterial({
    color: 0xb4a7a4, map, bumpMap: map, bumpScale: .026, specular: 0x86686a, shininess: 31,
  });
}

export const steel = new THREE.MeshPhongMaterial({
  color: 0x524e58, specular: 0x9691a3, shininess: 55, map: aggregate,
});
export const edge = new THREE.MeshPhongMaterial({
  color: 0x958987, specular: 0xd3bcb5, shininess: 70, map: aggregate,
});
export const wood = new THREE.MeshPhongMaterial({
  color: 0xe79a59, map: grainMap, specular: 0x624132, shininess: 30,
});
export const bulb = new THREE.MeshBasicMaterial({ color: 0xfff3bc });
export const paving = new THREE.MeshPhongMaterial({ color: 0xffb526, map: aggregate });
export const ridge = new THREE.MeshPhongMaterial({ color: 0xffcb47, map: aggregate });

const halo = canvasTexture(128, 128, paint => {
  const light = paint.createRadialGradient(64, 64, 0, 64, 64, 64);
  light.addColorStop(0, '#fffbd5');
  light.addColorStop(.18, '#ffbe595e');
  light.addColorStop(.5, '#ff892922');
  light.addColorStop(1, '#ff702200');
  paint.fillStyle = light;
  paint.fillRect(0, 0, 128, 128);
});
const glow = new THREE.SpriteMaterial({
  map: halo, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .62,
});

export function flare(parent, position, size) {
  const light = new THREE.Sprite(glow);
  light.scale.set(size, size, 1);
  light.position.set(...position);
  parent.add(light);
}
