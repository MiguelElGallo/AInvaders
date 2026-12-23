// Short oscillators only. Create the audio context from a user gesture.
let context;
let output;
let muted = false;

export function enableSound() {
  if (!window.AudioContext) return;
  if (!context) {
    context = new AudioContext();
    output = context.createGain();
    output.gain.value = muted ? 0 : 0.075;
    output.connect(context.destination);
  }
  if (context.state === 'suspended') context.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  if (output) output.gain.value = muted ? 0 : 0.075;
  if (!muted) playSound('resume');
  return muted;
}

function beep(from, to, seconds, volume, delay = 0, shape = 'square') {
  const osc = context.createOscillator();
  const env = context.createGain();
  const start = context.currentTime + delay;
  osc.type = shape;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + seconds);
  env.gain.setValueAtTime(volume, start);
  env.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(env).connect(output);
  osc.start(start);
  osc.stop(start + seconds);
}

export function playSound(type) {
  if (!context || muted) return;
  switch (type) {
    case 'fire':
      beep(1050, 250, 0.12, 0.5, 0, 'triangle');
      break;
    case 'enemyFire':
      beep(330, 145, 0.18, 0.21);
      break;
    case 'kill':
      beep(530, 82, 0.14, 0.65);
      beep(120, 50, 0.24, 0.65, 0, 'sawtooth');
      break;
    case 'hit':
      beep(192, 35, 0.41, 1, 0, 'sawtooth');
      break;
    case 'over':
      [392, 330, 294, 247, 165].forEach((f, i) => beep(f, f * 0.92, 0.39, 0.55, i * 0.16));
      break;
    case 'wave':
    case 'start':
      [392, 523, 659, 784, 1047].forEach((f, i) => beep(f, f, 0.2, 0.4, i * 0.074));
      break;
    case 'pause':
      beep(660, 330, 0.22, 0.4);
      break;
    case 'resume':
      beep(330, 660, 0.22, 0.4);
      break;
  }
}
