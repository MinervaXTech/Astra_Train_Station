import * as THREE from 'three';
import { createStation, createPlayer } from './station.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 180);
const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector('#game'),
  powerPreference: 'high-performance',
  alpha: true, // Show the sky behind the scene.
  antialias: true,
});

let renderScale = 1;

function resize() {
  renderer.setPixelRatio(renderScale);
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// Skip the first few frames while shaders load, then measure 18 frames.
let sampleTime = 0;
let sampleFrames = -4;
function tuneResolution(seconds) {
  if (sampleFrames >= 18 || seconds <= 0 || document.hidden) return;
  sampleFrames++;
  if (sampleFrames <= 0) return;
  sampleTime += seconds;
  if (sampleFrames === 18) {
    const fps = sampleFrames / sampleTime;
    if (fps >= 40) return;
    // Reduce the 3D pixel count on slow devices. The sky and text stay sharp.
    renderScale = Math.max(0.5, Math.sqrt(fps / 45));
    resize();
  }
}

const { platform, train } = createStation(scene);
const player = createPlayer();
player.position.set(-1.1, 0, 23);
scene.add(player);

// Leave room for the player's body on both sides of each boundary.
const radius = 0.4;
const floor = new THREE.Box3().setFromObject(platform);
const obstacle = new THREE.Box3().setFromObject(train).expandByScalar(radius);

const canvas = renderer.domElement;
const input = document.querySelector('#input');
const held = new Set();
const tapped = new Set();
const controls = { KeyW: 'W', KeyA: 'A', KeyS: 'S', KeyD: 'D' };

function movementKey(event) {
  // Some browser previews send the letter without a physical key code.
  const key = controls[event.code] ?? event.key.toUpperCase();
  return ['W', 'A', 'S', 'D'].includes(key) ? key : null;
}

function showInput() {
  const focused = document.hasFocus() && document.activeElement === canvas;
  input.textContent = held.size ? [...held].join(' + ') : (focused ? 'WASD to walk' : 'Click to focus');
}

canvas.addEventListener('pointerdown', () => canvas.focus());
canvas.addEventListener('focus', showInput);
canvas.addEventListener('blur', showInput);
window.addEventListener('focus', showInput);
window.addEventListener('blur', () => {
  held.clear();
  tapped.clear();
  showInput();
});

window.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  const key = movementKey(event);
  if (!key) return;
  held.add(key);
  tapped.add(key);
  showInput();
});
window.addEventListener('keyup', event => {
  held.delete(movementKey(event));
  showInput();
});

function pressed(key) {
  return Number(held.has(key) || tapped.has(key));
}

// Resolve one axis at a time so diagonal movement slides along the train.
function moveAlong(axis, distance) {
  const position = player.position;
  position[axis] = THREE.MathUtils.clamp(
    position[axis] + distance,
    floor.min[axis] + radius,
    floor.max[axis] - radius,
  );
  const { min, max } = obstacle;
  if (position.x > min.x && position.x < max.x &&
      position.z > min.z && position.z < max.z) {
    position[axis] = distance > 0 ? obstacle.min[axis] : obstacle.max[axis];
  }
}

const direction = new THREE.Vector3();
const speed = 20; // World units per second
let previousTime;

function frame(time) {
  // Allow slow frames, but cap the jump after a long pause.
  const seconds = Math.min((time - (previousTime ?? time)) / 1000, 0.25);
  previousTime = time;
  tuneResolution(seconds);
  direction.set(
    pressed('D') - pressed('A'),
    0,
    pressed('S') - pressed('W'),
  ).normalize();
  // Keep short taps until the next frame, even if keyup already fired.
  tapped.clear();

  if (direction.lengthSq() > 0) {
    player.rotation.y = Math.atan2(-direction.x, -direction.z);
    // Check collisions at least once per player radius, even at high speed.
    const steps = Math.max(1, Math.ceil(speed * seconds / radius));
    const distance = speed * seconds / steps;
    for (let i = 0; i < steps; i++) {
      moveAlong('x', direction.x * distance);
      moveAlong('z', direction.z * distance);
    }
  }

  const { x, z } = player.position;
  camera.position.set(x, 3.1, z + 5.6);
  camera.lookAt(x, 1.45, z - 4.8);
  renderer.render(scene, camera);
}

renderer.setAnimationLoop(frame);
