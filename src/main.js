import { createOptics } from './optics.js';
import { reflectPlatform } from './glass.js';
import * as THREE from 'three';
import { setupSound } from './sound.js';
import { cabin } from './carriage.js';
import { createStation } from './station.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 600);
camera.position.set(-1.22, 1.54, 28.45); // The original player's eye height.
camera.rotation.order = 'YXZ'; // Turn around world up before looking up or down.

const economical = new URLSearchParams(location.search).get('quality') === 'low';
const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector('#game'),
  powerPreference: 'high-performance',
  antialias: !economical,
});

// Tone-map the whole view once, after the lighting passes.
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.06;

// Refresh static shadows only for movement on the platform tracks.
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

let renderScale = economical ? .75 : 1;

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
    renderScale = Math.max(0.5, renderScale*Math.sqrt(fps / 45));
    resize();
  }
}

const { platform, train, shelter, doors, route, glass, daylight } = createStation(scene);
// The cabin and tunnel use hand-authored display-space illumination.
// Keep the shader variant constant across both hidden origin changes.
scene.traverse(object => {
  if (object.material?.isMeshBasicMaterial) object.material.toneMapped = false;
});

if (economical) {
  const sun = scene.children.find(light => light.isDirectionalLight);
  sun.shadow.mapSize.set(2048,512);
}
reflectPlatform(renderer,scene,glass,train);
const renderScene = economical ? () => renderer.render(scene,camera) : createOptics(renderer,scene,camera,daylight);

// Leave room for the player's body on both sides of each boundary.
const radius = 0.4;
scene.updateMatrixWorld();
const floor = new THREE.Box3().setFromObject(platform).expandByScalar(-radius);
const deck = new THREE.Box3().setFromObject(shelter.deck).expandByScalar(-radius);
const obstacles = [train, ...shelter.solids].map(mesh =>
  new THREE.Box3().setFromObject(mesh).expandByScalar(radius),
);
const trainBounds = obstacles[0];
const parkedBounds = trainBounds.clone();

// Passenger coordinates stay in the train's frame from boarding to exit.
// The platform, camera and shelter always use world coordinates.
let passenger = null;
const platformEdge = parkedBounds.max.x - train.position.x;
const wallLimit = cabin.halfWidth - radius;
const aisleLimit = cabin.aisleHalf - radius;
const endLimit = cabin.halfLength - radius;
const gap = cabin.doorHalf - radius;
const centers = doors.carCenters;
const rearStop = centers.at(-1) - endLimit;
const frontStop = centers[0] + endLimit;

// Bench edges and gangway rails have the same clearance. A player walking
// straight beside either can pass the next opening without catching.
const restrictions = [];
centers.forEach((center, i) => {
  for (const side of [-1,1]) {
    const z = center + side*cabin.bayCenter;
    const extent = cabin.bayHalf + radius;
    restrictions.push({ min: z-extent, max: z+extent });
  }
  if (i > 0) restrictions.push({
    min: center + endLimit, max: centers[i-1] - endLimit,
  });
});

function carNumber() {
  return passenger ? 1 + Math.round((centers[0]-passenger.z)/cabin.spacing) : 0;
}

function crossingDoor() {
  return passenger !== null && passenger.x > wallLimit;
}

function passage(z) {
  if (trainState !== 'parked' || !doors.open) return;
  return doors.entrances.find(door => z >= door.z-gap && z <= door.z+gap);
}

// Leave the standing position in the aisle as the safe destination for F.
let seat = null;
let seatProgress = 0;
function adjacentSeat() {
  if (!passenger || Math.abs(passenger.x) > aisleLimit) return;
  const relative = passenger.z - centers[carNumber()-1];
  const bay = Math.sign(relative)*cabin.bayCenter;
  if (!bay) return;
  const index = Math.round((relative-bay)/cabin.seatPitch);
  if (Math.abs(index) > (cabin.seatsPerBay-1)/2) return;
  // Approach a bench to pick that side, or look towards it from mid-aisle.
  const side = Math.abs(passenger.x) > .1 ? passenger.x : -Math.sin(camera.rotation.y);
  return {
    x: side > 0 ? 1.02 : -1.02, y: cabin.floor + 1.23,
    z: centers[carNumber()-1] + bay + index*cabin.seatPitch,
    seated: true,
  };
}

// Briefly bring the controls back on interaction during a seated ride.
let controlsUntil = 0;
function revealControls() {
  controlsUntil = performance.now() + 1200;
}
window.addEventListener('keydown', revealControls);
window.addEventListener('pointerdown', revealControls);
document.addEventListener('pointerlockchange', revealControls);

const canvas = renderer.domElement;
const input = document.querySelector('#input');
setupSound(canvas, document.querySelector('#sound'));
const trip = document.querySelector('#trip');
const seatHint = document.querySelector('#seat-hint');
const seatAction = seatHint.querySelector('span');
const doorHint = document.querySelector('#door-hint');
const doorAction = doorHint.querySelector('span');
const boardingHint = doorHint.querySelector('small');
let nearbyDoor;
let trainState = 'parked';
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
let freeLook = false;
let press = null;
let dragged = false;
let lastX = 0, lastY = 0;

function showInput() {
  const hint = document.pointerLockElement === canvas
    ? 'WASD to walk · Esc to release'
    : freeLook ? 'Move to look · Esc to release · WASD to walk'
    : 'Click or drag to look · WASD to walk';
  const walk = seat ? hint.replace('WASD to walk', 'Seated') : held.size ? [...held].join(' + ') : hint;
  let action = passenger ? ' · Car ' + carNumber() : '';
  if (trainState === 'parked') {
    if (!passenger) action += ' · T to depart';
    else if (!crossingDoor()) {
      action += doors.opening ? ' · E to close doors, then T to ride' : ' · E to reopen · T to ride';
    }
  }
  input.textContent = walk + action;
}

function clearInput() {
  held.clear();
  tapped.clear();
  showInput();
}

function releaseLook() {
  freeLook = false;
  press = null;
  dragged = false;
  clearInput();
}

canvas.addEventListener('mousedown', event => {
  if (event.button !== 0 || document.pointerLockElement === canvas) return;
  press = { x: event.clientX, y: event.clientY };
  lastX = press.x;
  lastY = press.y;
  dragged = false;
});
document.addEventListener('mouseup', event => {
  if (event.button === 0) press = null;
});

canvas.addEventListener('click', async event => {
  canvas.focus();
  // A drag must end on release, without unexpectedly capturing the cursor.
  if (dragged || document.pointerLockElement === canvas) return;
  if (freeLook) {
    releaseLook();
    return;
  }
  // Start tracking immediately. A blocked or missing pointer lock still
  // leaves click-to-look working inside the preview, even on the first click.
  lastX = event.clientX;
  lastY = event.clientY;
  freeLook = true;
  showInput();
  try {
    await canvas.requestPointerLock?.();
  } catch {
    // Keep tracking the visible pointer until another click or Escape.
  }
});
document.addEventListener('pointerlockchange', releaseLook);
window.addEventListener('blur', releaseLook);
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && freeLook) releaseLook();
});
document.addEventListener('mousemove', event => {
  const locked = document.pointerLockElement === canvas;
  const dragging = (event.buttons & 1) && (press || event.target === canvas);
  if (!locked && !dragging && !freeLook) return;

  let dx = event.movementX, dy = event.movementY;
  if (!locked && (press || freeLook)) {
    // Embedded browsers can report zero relative movement while the
    // cursor is visible. Use its position instead, including during drags.
    dx = event.clientX - lastX;
    dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    if (press && Math.hypot(lastX-press.x, lastY-press.y) > 3) dragged = true;
    if (!dragging && event.target !== canvas) return;
  }
  camera.rotation.y -= dx * sensitivity;
  camera.rotation.x = THREE.MathUtils.clamp(
    camera.rotation.x - dy * sensitivity, -pitchLimit, pitchLimit,
  );
});
showInput();

window.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  if (event.code === 'KeyF' || event.key.toLowerCase() === 'f') {
    if (seat) seat.seated = !seat.seated;
    else if (!nearbyDoor) seat = adjacentSeat();
    if (seat) showInput();
    return;
  }
  if (event.code === 'KeyT' || event.key.toLowerCase() === 't') {
    if (trainState !== 'parked') return;
    if (crossingDoor()) {
      warn('Step fully inside or onto the platform');
      return;
    }
    if (passenger && doors.opening) {
      warn('Press E to close all doors before departure');
      return;
    }
    if (!passenger && !pathClear()) return;
    warning.hidden = true;
    doors.closeAll();
    trainState = 'closing';
    trip.textContent = 'Closing doors';
    trip.hidden = false;
    doorHint.hidden = true;
    showInput();
    return;
  }
  if (event.code === 'KeyE' || event.key.toLowerCase() === 'e') {
    if (trainState !== 'parked' || !passenger) return;
    if (crossingDoor()) {
      warn('Step clear of the doorway to close it');
      return;
    }
    warning.hidden = true;
    if (doors.opening) doors.closeAll();
    else doors.openAll();
    showInput();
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

function moveInTrain(axis, distance) {
  const p = passenger;
  if (axis === 'x') {
    const narrow = restrictions.some(r => p.z > r.min && p.z < r.max);
    const limit = narrow ? aisleLimit : wallLimit;
    const exit = passage(p.z);
    p.x = THREE.MathUtils.clamp(p.x + distance, -limit, exit ? Infinity : limit);
    if (p.x >= platformEdge) {
      camera.position.copy(train.position).add(p);
      camera.position.y = 1.54;
      passenger = null;
    }
  } else if (crossingDoor()) {
    // Neither E nor T can close an occupied doorway.
    const door = passage(p.z);
    p.z = THREE.MathUtils.clamp(p.z + distance, door.z-gap, door.z+gap);
  } else {
    let z = THREE.MathUtils.clamp(p.z + distance, rearStop, frontStop);
    for (const section of restrictions) {
      if (Math.abs(p.x) > aisleLimit && z > section.min && z < section.max) {
        z = distance > 0 ? section.min : section.max;
      }
    }
    p.z = z;
  }
}

function updateSeat(seconds) {
  if (!seat) return;
  const step = seconds / .55;
  seatProgress = THREE.MathUtils.clamp(seatProgress + (seat.seated ? step : -step), 0, 1);
  if (seatProgress === 0 && !seat.seated) {
    seat = null;
    showInput();
  }
}

function placePassengerCamera() {
  const rise = THREE.MathUtils.smoothstep(platformEdge-passenger.x, 0, platformEdge-wallLimit);
  camera.position.copy(passenger);
  camera.position.y = 1.54 + cabin.floor*rise;
  if (seat) {
    const blend = THREE.MathUtils.smoothstep(seatProgress, 0, 1);
    camera.position.lerp(seat, blend);
  }
  camera.position.add(train.position);
}

// Resolve one axis at a time to slide along the train, posts and bench.
function moveAlong(axis, distance) {
  if (!distance) return;
  const position = camera.position;
  if (!passenger && axis === 'x' && position.x + distance < parkedBounds.max.x &&
      passage(position.z - train.position.z)) {
    passenger = position.clone().sub(train.position);
  }
  if (passenger) {
    moveInTrain(axis, distance);
    return;
  }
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

let warningTimer;
const warning = document.querySelector('#clear-track');
function warn(message) {
  clearTimeout(warningTimer);
  warning.textContent = message;
  warning.hidden = false;
  doorHint.hidden = true;
  warningTimer = setTimeout(() => {
    warning.hidden = true;
  }, 2200);
}

function pathClear() {
  const { x, z } = camera.position;
  const { min, max } = parkedBounds;
  const blocked = x > min.x && x < max.x && z > min.z;
  if (blocked) warn('Move clear, then press T again');
  else warning.hidden = true;
  return !blocked;
}

const startZ = train.position.z;
const cruiseSpeed = 16;
const rampTime = 4;
const travelDuration = route.length / cruiseSpeed + rampTime;
// Use the middle of the consist to cross each join with all cars inside.
const trainCenter = (parkedBounds.min.z + parkedBounds.max.z) / 2;
let travelTime = 0;

function stopTrain() {
  trainState = 'parked';
  doors.openAll();
  trainBounds.copy(parkedBounds);
  trip.hidden = true;
  showInput();
}

function updateTrain(seconds) {
  if (trainState === 'parked') return doors.update(camera.position, seconds);
  if (trainState === 'closing') {
    doors.update(camera.position, seconds);
    if (!doors.closed) return;
    if (!passenger && !pathClear()) {
      stopTrain();
      return;
    }
    // Guard the full strip for the automatic return, including the time
    // when the platform is empty. The parked rear already covers its far end.
    trainBounds.max.z = floor.max.z + radius;
    trainState = 'riding';
    travelTime = 0;
    trip.textContent = 'Departing · Doors locked';
    return;
  }

  travelTime += seconds;
  const remaining = Math.max(0, travelDuration - travelTime);
  // Integral of smoothstep velocity. Both acceleration and speed meet the
  // cruise section continuously, retaining the same distance and arrival time.
  const ramp = t => {
    const u = t / rampTime;
    return cruiseSpeed * rampTime * u*u*u * (1 - .5*u);
  };
  const distance = travelTime < rampTime ? ramp(travelTime)
    : remaining < rampTime ? route.length - ramp(remaining)
    : cruiseSpeed * (travelTime - rampTime/2);
  const offset = route.advance(trainCenter + distance, !!passenger);
  train.position.z = startZ + (distance - offset);
  train.visible = !!passenger || !route.atSea;
  // The station is out of sight between tunnels. Its shadows can stay cached.
  if (passenger) placePassengerCamera();
  const viewZ = passenger ? camera.position.z : trainCenter + distance - offset;
  // Beyond the lit lining a passenger cannot see the station shadow.
  // Refresh it again on the first frame back within sight of the portal.
  if (!route.atSea && (!passenger || Math.abs(viewZ)<54)) renderer.shadowMap.needsUpdate = true;
  const label = route.section(viewZ, distance >= route.length/2);
  const status = label + ' · Doors locked';
  if (trip.textContent !== status) trip.textContent = status;
  if (remaining < 1e-9) {
    stopTrain();
    return doors.update(camera.position, 0);
  }
}

// The suspension only offsets the rendered view. Mouse input, doorway
// checks and the standing position saved by F always use the stable pose.
const eye = new THREE.Vector3();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let motion = reducedMotion.matches ? 0 : 1;
const motionButton = document.querySelector('#motion');
function showMotion() {
  motionButton.querySelector('span').textContent = 'Motion ' +
    (motion === 1 ? 'on' : motion ? 'low' : 'off');
}
function toggleMotion() {
  motion = motion === 1 ? .35 : motion ? 0 : 1;
  showMotion();
  revealControls();
}
motionButton.addEventListener('click', toggleMotion);
window.addEventListener('keydown', event => {
  if (!event.ctrlKey && !event.altKey && !event.metaKey && !event.repeat &&
      (event.code === 'KeyV' || event.key.toLowerCase() === 'v')) toggleMotion();
});
reducedMotion.addEventListener('change', () => {
  motion = reducedMotion.matches ? 0 : 1;
  showMotion();
});
showMotion();

function drawRide() {
  const t = travelTime;
  const remaining = travelDuration-t;
  const u = THREE.MathUtils.clamp(Math.min(t,remaining)/rampTime,0,1);
  const speed = u*u*(3-2*u);
  // Normalized derivative of the actual train velocity. Passengers lean
  // backwards at departure, forwards while braking, settling at the stop.
  const load = 4*u*(1-u)*(t < remaining ? 1 : -1);
  const strength = motion*(1-.23*THREE.MathUtils.smoothstep(seatProgress,0,1));
  const amount = strength*speed;
  const pitch = camera.rotation.x;
  eye.copy(camera.position);
  camera.position.z -= strength*load*.023;
  camera.rotation.x -= strength*load*.003*Math.cos(camera.rotation.y);
  camera.rotation.z = strength*load*.003*Math.sin(camera.rotation.y);
  // The two suspension frequencies beat slowly. The finer rail vibration
  // dies away with speed, and phase never resets at a car or route join.
  camera.position.x += amount*(.008*Math.sin(2.3*t) + .0014*Math.sin(14*t));
  camera.position.y += amount*(.004*Math.sin(4.4*t) +
    speed*(.0012*Math.sin(21.7*t)+.0008*Math.sin(25.1*t+.4)));
  camera.rotation.z += amount*(.0024*Math.sin(2.3*t+.7) + .00036*Math.sin(11*t));
  renderScene();
  camera.rotation.x = pitch;
  camera.rotation.z = 0;
  camera.position.copy(eye);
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

  if (!seat && direction.lengthSq() > 0) {
    // Rotate the movement vector by yaw only so looking up never lifts us.
    direction.applyAxisAngle(camera.up, camera.rotation.y);
    // Check collisions at least once per player radius, even at high speed.
    const steps = Math.max(1, Math.ceil(speed * seconds / radius));
    const previousCar = carNumber();
    const wasCrossing = crossingDoor();
    // Use a walking pace in the narrow aisle and when lining up with an open door.
    for (let i = 0; i < steps; i++) {
      const liningUp = nearbyDoor && doors.open && Math.abs(direction.x) > .5 && camera.position.x < -1;
      const distance = (passenger || liningUp ? 3 : speed) * seconds / steps;
      moveAlong('x', direction.x * distance);
      moveAlong('z', direction.z * distance);
    }
    if (previousCar !== carNumber() || wasCrossing !== crossingDoor()) showInput();
  }

  const targetFov = passenger ? 64 : 62;
  if (camera.fov !== targetFov) {
    camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, seconds);
    if (Math.abs(camera.fov - targetFov) < .01) camera.fov = targetFov;
    camera.updateProjectionMatrix();
  }
  updateSeat(seconds);
  if (passenger && trainState !== 'riding') placePassengerCamera();
  const nextDoor = updateTrain(seconds);
  if (doors.gatesMoved) {
    renderer.shadowMap.needsUpdate = true;
    doors.gatesMoved = false;
  }
  const canSit = !nextDoor && adjacentSeat();
  seatHint.hidden = !seat && !canSit;
  const action = seat?.seated ? 'Stand' : 'Sit by window';
  if (seatAction.textContent !== action) seatAction.textContent = action;
  nearbyDoor = nextDoor;
  if (trainState === 'parked') {
    const status = doors.open ? 'All doors open' : doors.closed ? 'All doors closed'
      : doors.opening ? 'Opening doors' : 'Closing doors';
    if (trip.textContent !== status) trip.textContent = status;
    trip.hidden = false;
  }
  doorHint.hidden = !nearbyDoor || !warning.hidden || !doors.open || !!seat;
  if (!doorHint.hidden) {
    const z = passenger ? passenger.z : camera.position.z - train.position.z;
    const action = crossingDoor() ? 'Walk through' : !passage(z) ? 'Line up with door'
      : passenger ? 'Walk out' : 'Walk in';
    if (doorAction.textContent !== action) doorAction.textContent = action;
    const hint = ' · Car ' + nearbyDoor.car;
    if (boardingHint.textContent !== hint) boardingHint.textContent = hint;
  }
  route.setView(!!passenger && trainState === 'riding', camera.position.z);
  document.body.classList.toggle('riding', !!seat?.seated && trainState === 'riding' && time > controlsUntil);
  if (passenger && trainState === 'riding' && motion) drawRide();
  else renderScene();
}

// Optional local preview link. Use the normal seat and aisle so F, T and
// walking work exactly as they do after boarding through the platform doors.
if (location.hash === '#window') {
  camera.fov = 64;
  camera.updateProjectionMatrix();
  passenger = new THREE.Vector3(0, 1.54, centers[0] + cabin.bayCenter - cabin.seatPitch);
  camera.rotation.y = -Math.PI/2 - .082;
  camera.rotation.x = .036;
  seat = adjacentSeat();
  seatProgress = 1;
  placePassengerCamera();
  showInput();
}

// View down the platform during the same automated round trip as T.
if (location.hash === '#platform') {
  camera.position.set(-1.14,1.54,17.35);
  camera.rotation.x = -.165;
  trainState='closing';
  trip.hidden=false;
  updateTrain(0);
  updateTrain(12);
  showInput();
}

if (location.hash === '#bay') {
  camera.rotation.y = -.235;
  camera.rotation.x = -.038;
}

// Material inspection views use the normal walking camera and train clock.
if (location.hash === '#pillar') {
  camera.position.set(.07,1.54,27.33);
  camera.rotation.set(-.395,-.67,0,'YXZ');
}
if (location.hash === '#arrival' || location.hash === '#bay-arrival') {
  if (location.hash === '#bay-arrival') {
    camera.rotation.set(-.026,-.145,0,'YXZ');
  } else {
    camera.position.set(-1.7,1.54,20.4);
    camera.rotation.set(-.066,.286,0,'YXZ');
  }
  trainState='closing';
  trip.hidden=false;
  updateTrain(0);
  updateTrain(travelDuration-4);
  showInput();
}

// The ordinary start is already at the platform. Moving preview links
// keep the doors locked until the same stop as a full round trip.
if (location.hash === '#open-aisle') {
  passenger = new THREE.Vector3(-.154, 1.54, frontStop);
  camera.rotation.set(-.17,.043,0,'YXZ');
  placePassengerCamera();
  doors.openAll();
  showInput();
} else if (location.hash === '#aisle') {
  passenger = new THREE.Vector3(0, 1.54, centers[0]+5.36);
  camera.rotation.x = -.127;
  placePassengerCamera();
  showInput();
} else if (trainState === 'parked') {
  doors.openAll();
  showInput();
}
renderer.setAnimationLoop(frame);
