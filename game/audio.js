// Download alongside the art. Wait for a user gesture to open the audio device.
const levels = {
  start: 0.62,
  fire: 0.24,
  enemyFire: 0.42,
  kill: 0.55,
  hit: 0.68,
  wave: 0.56,
  over: 0.65,
  pause: 0.54,
};
const tracks = new Map();
const effects = new Set();
let context, master, music, soundtrack;
let muted = false;
let playing = false;
let offset = 0;
let startedAt = 0;
let revision = 0;

function download(name) {
  const file = name === 'music' ? 'rooftop.mp3' : name + '.wav';
  return fetch(new URL('./assets/audio/' + file, import.meta.url))
    .then((response) => {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.arrayBuffer();
    })
    .catch((error) => {
      console.warn('Could not load ' + file, error);
      return null;
    });
}

const downloads = new Map([...Object.keys(levels), 'music'].map((name) => [name, download(name)]));

export function enableSound() {
  if (muted || !window.AudioContext) return;
  if (!context) {
    try {
      context = new AudioContext();
    } catch (error) {
      console.warn('Audio device unavailable', error);
      return;
    }
    master = context.createGain();
    master.connect(context.destination);
    for (const [name, ready] of downloads) {
      const decoded = ready
        .then((data) => data && context.decodeAudioData(data))
        .catch((error) => {
          console.warn('Could not decode ' + name, error);
          return null;
        });
      tracks.set(name, decoded);
    }
    downloads.clear();
    tracks.get('music').then((buffer) => {
      soundtrack = buffer;
      syncMusic();
    });
  }
  // Also recover from a mobile browser interruption on the next gesture.
  if (context.state !== 'running') context.resume().catch(() => {});
}

function sourceFor(buffer, volume) {
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  gain.gain.value = volume;
  source.connect(gain).connect(master);
  return source;
}

function stopMusic() {
  if (!music) return;
  offset = (context.currentTime - startedAt) % music.buffer.duration;
  music.stop();
  music = null;
}

function syncMusic() {
  if (!playing || muted || music || !soundtrack) return;
  music = sourceFor(soundtrack, 0.34);
  music.loop = true;
  startedAt = context.currentTime - offset;
  music.start(0, offset);
}

function stopEffects() {
  // A slow download must never replay cues from the previous game state.
  revision++;
  for (const source of effects) source.stop();
  effects.clear();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 1;
  if (muted) {
    stopEffects();
    stopMusic();
  } else {
    enableSound();
    syncMusic();
    cue('resume');
  }
  return muted;
}

async function cue(type) {
  if (!context || muted) return;
  const name = type === 'resume' ? 'pause' : type;
  const token = revision;
  const time = context.currentTime;
  const buffer = await tracks.get(name);
  if (!buffer || token !== revision || muted) return;
  // Drop stale action sounds on a slow connection instead of playing a burst.
  if (context.currentTime - time > 0.2 && ['fire', 'enemyFire', 'kill'].includes(type)) return;
  const source = sourceFor(buffer, levels[name]);
  if (type === 'resume') source.playbackRate.value = 1.28;
  effects.add(source);
  source.onended = () => effects.delete(source);
  source.start();
}

export function playSound(type) {
  if (type === 'start' || type === 'resume') {
    stopEffects();
    playing = true;
    if (type === 'start') offset = 0;
    syncMusic();
  } else if (type === 'pause' || type === 'over') {
    playing = false;
    stopMusic();
    stopEffects();
  }
  cue(type);
}
