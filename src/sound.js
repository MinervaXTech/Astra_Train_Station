// One continuous soundscape. All modulation runs on the Web Audio clock,
// independently of frame rate, pointer lock and keyboard repeat.
function buildMix(context) {
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);

  // A shared stereo noise buffer feeds independent, differently paced layers.
  const noise = context.createBuffer(2, Math.round(6.7 * context.sampleRate), context.sampleRate);
  const left = noise.getChannelData(0);
  const right = noise.getChannelData(1);
  for (let i = 0; i < left.length; i++) {
    const middle = Math.random() - .5;
    left[i] = middle + Math.random() - .5;
    right[i] = middle + Math.random() - .5;
  }

  function gain(level, destination = master) {
    const node = context.createGain();
    node.gain.value = level;
    node.connect(destination);
    return node;
  }

  function tone(hz, level, destination) {
    const oscillator = context.createOscillator();
    oscillator.frequency.value = hz;
    oscillator.connect(gain(level, destination));
    oscillator.start();
  }

  function filter(input, type, hz, q) {
    const node = context.createBiquadFilter();
    node.type = type;
    node.frequency.value = hz;
    node.Q.value = q;
    input.connect(node);
    return node;
  }

  function bed(rate, lowCut) {
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    source.playbackRate.value = rate;
    source.start();
    return filter(source, 'highpass', lowCut, -3);
  }

  // A low rolling wash and a brighter, slightly later rush of foam.
  const sea = bed(.92, 48);
  const swell = gain(.42);
  filter(sea, 'lowpass', 380, -3).connect(swell);
  tone(.136, .18, swell.gain);
  tone(.053, .065, swell.gain);
  const foam = gain(.082);
  const spray = filter(sea, 'bandpass', 1120, .78);
  filter(spray, 'lowpass', 3200, -3).connect(foam);
  tone(.128, .053, foam.gain);
  tone(.071, .018, foam.gain);
  tone(.128, 360, spray.frequency);

  // Slower gusts sit between the wash and the high, airy spray.
  const wind = gain(.087);
  const breeze = filter(bed(.72, 120), 'bandpass', 530, 1.2);
  filter(breeze, 'lowpass', 1700, -3).connect(wind);
  tone(.041, 150, breeze.frequency);
  tone(.083, .032, wind.gain);

  // Distant rolling steel with a faint motor harmonic, slowly approaching
  // and receding. Keep the wheel rhythm below the breaking waves.
  const rail = gain(.66);
  const wheels = gain(.26, rail);
  const rumble = bed(.83, 70);
  filter(rumble, 'bandpass', 168, 7).connect(wheels);
  filter(rumble, 'bandpass', 485, 21).connect(gain(.35, wheels));
  tone(2.42, .065, wheels.gain);
  tone(106, .0045, rail);
  tone(212.4, .0017, rail);
  tone(.029, .32, rail.gain);
  return master;
}

export function setupSound(canvas, button) {
  const preference = 'astra-v2-muted';
  let muted = false;
  let context, master;
  try {
    muted = sessionStorage.getItem(preference) === 'true';
  } catch { /* Storage may be disabled in embedded previews. */ }

  function label() {
    button.querySelector('span').textContent = muted ? 'Unmute' : 'Mute';
  }
  label();

  function resume() {
    if (context && !muted && !document.hidden && context.state !== 'running') {
      context.resume().catch(() => { /* Retry on the next user gesture. */ });
    }
  }

  function activate() {
    if (muted || document.hidden || button.disabled) return;
    if (!context) {
      try {
        context = new AudioContext();
        master = buildMix(context);
        master.gain.setTargetAtTime(1, context.currentTime, .45);
      } catch {
        context?.close();
        context = undefined;
        button.disabled = true;
        button.textContent = 'Sound unavailable';
        return;
      }
    }
    resume();
  }

  function toggle() {
    muted = !muted;
    label();
    try {
      sessionStorage.setItem(preference, String(muted));
    } catch { /* The in-memory toggle still works. */ }
    // Fade the existing mix so rapid toggles never click or replay the intro.
    if (master) master.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, .02);
    if (!muted) activate();
  }

  button.addEventListener('click', toggle);
  canvas.addEventListener('click', activate);
  window.addEventListener('keydown', event => {
    if (button.disabled || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === 'KeyM' || event.key.toLowerCase() === 'm') {
      toggle();
    } else if (!(event.target === button && (event.key === ' ' || event.key === 'Enter'))) {
      activate();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) context?.suspend();
    else resume();
  });
  window.addEventListener('pagehide', event => {
    if (!event.persisted) {
      context?.close();
      context = undefined;
      master = undefined;
    }
  });
}
