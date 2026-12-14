import * as THREE from 'three';
import { setupSound } from './sound.js';
import { createStation } from './station.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(64, 1, 0.1, 600);
camera.position.set(-1.22, 1.54, 28.45); // The original player's eye height.
camera.rotation.order = 'YXZ'; // Turn around world up before looking up or down.

const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector('#game'),
  powerPreference: 'high-performance',
  antialias: true,
});

// The station and sunset are stationary. Render their shadows only once.
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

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
    // Reduce the 3D pixel count on slow devices. The HTML controls stay sharp.
    renderScale = Math.max(0.5, Math.sqrt(fps / 45));
    resize();
  }
}

const { platform, train, shelter, doors } = createStation(scene);

// Leave room for the player's body on both sides of each boundary.
const radius = 0.4;
scene.updateMatrixWorld();
const floor = new THREE.Box3().setFromObject(platform).expandByScalar(-radius);
const deck = new THREE.Box3().setFromObject(shelter.deck).expandByScalar(-radius);
const obstacles = [train, ...shelter.solids].map(mesh =>
  new THREE.Box3().setFromObject(mesh).expandByScalar(radius),
);

const canvas = renderer.domElement;
const input = document.querySelector('#input');
setupSound(canvas, document.querySelector('#sound'));
const doorHint = document.querySelector('#door-hint');
const doorAction = doorHint.querySelector('span');
let nearbyDoor;
const held = new Set();
const tapped = new Set();
const controls = { KeyW: 'W', KeyA: 'A', KeyS: 'S', KeyD: 'D' };

function movementKey(event) {
  // Some browser previews send the letter without a physical key code.
  const key = controls[event.code] ?? event.key.toUpperCase();
  return ['W', 'A', 'S', 'D'].includes(key) ? key : null;
}

const pitchLimit = THREE.MathUtils.degToRad(80);
const sensitivity = 0.002;
let dragOnly = !canvas.requestPointerLock;

function showInput() {
  const hint = document.pointerLockElement === canvas
    ? 'WASD to walk · Esc to release'
    : dragOnly ? 'Drag to look · WASD to walk' : 'Click to look · WASD to walk';
  input.textContent = held.size ? [...held].join(' + ') : hint;
}

function clearInput() {
  held.clear();
  tapped.clear();
  showInput();
}

canvas.addEventListener('click', async () => {
  canvas.focus();
  if (dragOnly || document.pointerLockElement === canvas) return;
  try {
    await canvas.requestPointerLock();
  } catch {
    // Embedded browsers may block pointer lock. Keep drag-to-look available.
    dragOnly = true;
    showInput();
  }
});
document.addEventListener('pointerlockchange', clearInput);
window.addEventListener('blur', clearInput);
document.addEventListener('mousemove', event => {
  const locked = document.pointerLockElement === canvas;
  const dragging = event.target === canvas && (event.buttons & 1);
  if (!locked && !dragging) return;

  camera.rotation.y -= event.movementX * sensitivity;
  camera.rotation.x = THREE.MathUtils.clamp(
    camera.rotation.x - event.movementY * sensitivity, -pitchLimit, pitchLimit,
  );
});
showInput();

window.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  if (event.code === 'KeyE' || event.key.toLowerCase() === 'e') {
    if (nearbyDoor) nearbyDoor.open = !nearbyDoor.open;
    return;
  }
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

// The shared edge is open only across the width of the shelter entrance.
// Resolve one axis at a time to slide along the train, posts and bench.
function moveAlong(axis, distance) {
  const position = camera.position;
  if (axis === 'x') {
    const atDeck = position.z >= deck.min.z && position.z <= deck.max.z;
    position.x = THREE.MathUtils.clamp(position.x + distance, floor.min.x,
      atDeck ? deck.max.x : floor.max.x);
  } else {
    const bounds = position.x > floor.max.x ? deck : floor;
    position.z = THREE.MathUtils.clamp(position.z + distance, bounds.min.z, bounds.max.z);
  }
  for (const { min, max } of obstacles) {
    if (position.x > min.x && position.x < max.x &&
        position.z > min.z && position.z < max.z) {
      position[axis] = distance > 0 ? min[axis] : max[axis];
    }
  }
}

const direction = new THREE.Vector3();
const speed = 10; // World units per second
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
    // Rotate the movement vector by yaw only so looking up never lifts us.
    direction.applyAxisAngle(camera.up, camera.rotation.y);
    // Check collisions at least once per player radius, even at high speed.
    const steps = Math.max(1, Math.ceil(speed * seconds / radius));
    const distance = speed * seconds / steps;
    for (let i = 0; i < steps; i++) {
      moveAlong('x', direction.x * distance);
      moveAlong('z', direction.z * distance);
    }
  }

  const nextDoor = doors.update(camera.position, seconds);
  if (nextDoor !== nearbyDoor) {
    nearbyDoor = nextDoor;
    doorHint.hidden = !nearbyDoor;
  }
  if (nearbyDoor) {
    const action = nearbyDoor.open ? 'close' : 'open';
    if (doorAction.textContent !== action) doorAction.textContent = action;
  }
  renderer.render(scene, camera);
}

renderer.setAnimationLoop(frame);
