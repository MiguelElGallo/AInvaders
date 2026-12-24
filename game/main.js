import { createGame, resizeGame, step } from './simulation.js';
import { loadMarks } from './art.js';
import { animate, layout, paint, resetEffects } from './view.js';
import { enableSound, playSound, toggleMute } from './audio.js';

const $ = (selector) => document.querySelector(selector);
const play = $('#play'),
  pause = $('#pause'),
  sound = $('#sound'),
  full = $('#full');
const controls = [...document.querySelectorAll('[data-control]')];
const keys = new Set(),
  pointers = new Map();
// An entire tap can fit between two frames. Carry its first tick across that gap.
const taps = new Set();
let game,
  marks,
  mode = 'title',
  last = 0,
  accumulated = 0;
let bounds = layout();
const pad = (n, digits) => String(n).padStart(digits, '0');

function refreshHUD() {
  $('#score').textContent = pad(game.score, 6);
  $('#wave').textContent = pad(game.wave, 2);
  $('#lives').setAttribute('aria-label', game.lives + ' lives');
  [...$('#lives').children].forEach((heart, i) => heart.classList.toggle('lost', i >= game.lives));
  $('#combo').hidden = game.combo < 2;
  $('#combo').textContent = '×' + game.combo;
}

function release() {
  keys.clear();
  taps.clear();
  pointers.clear();
  for (const button of controls) button.classList.remove('pressed');
}

function resize() {
  bounds = layout();
  if (game) resizeGame(game, bounds.width, bounds.height);
  if (marks) paint(game, mode, marks, 0);
}

function setMode(next) {
  mode = document.body.dataset.mode = next;
  const running = mode === 'playing';
  release();
  last = accumulated = 0;
  pause.hidden = !running;
  $('#menu').hidden = running;
  $('#message').hidden = $('#result').hidden = running;
  if (!running) {
    $('#message').textContent = mode === 'over' ? 'Game over' : 'Paused';
    $('#result').textContent = 'Score ' + pad(game.score, 6) + '  ·  Wave ' + pad(game.wave, 2);
    $('#play span').textContent = mode === 'over' ? 'Play again' : 'Resume';
  }
  $('#status').textContent = running
    ? 'Wave ' + game.wave
    : $('#message').textContent + ', ' + $('#result').textContent;
  resize();
  refreshHUD();
}

function start() {
  if (!marks || mode === 'playing') return;
  enableSound();
  if (mode === 'paused') {
    playSound('resume');
  } else {
    game = createGame(bounds.width, bounds.height);
    resetEffects();
    playSound('start');
  }
  play.blur();
  setMode('playing');
}

function stop() {
  if (mode !== 'playing') return;
  playSound('pause');
  setMode('paused');
}

function label(button, text, shortcut) {
  button.setAttribute('aria-label', text);
  button.title = text + ' (' + shortcut + ')';
}

play.onclick = start;
pause.onclick = stop;
sound.onclick = () => {
  const muted = toggleMute();
  sound.classList.toggle('muted', muted);
  label(sound, muted ? 'Unmute' : 'Mute', 'M');
};
full.hidden = !document.fullscreenEnabled;
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    full.hidden = true;
  }
};
document.addEventListener('fullscreenchange', () => {
  label(full, document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen', 'F');
});

const bindings = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'fire' };
window.addEventListener('keydown', (event) => {
  const code = event.code;
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.target instanceof HTMLButtonElement && (code === 'Enter' || code === 'Space')) return;
  if (code in bindings) {
    event.preventDefault();
    if (mode === 'playing' && !event.repeat) {
      enableSound();
      keys.add(code);
      taps.add(bindings[code]);
    }
  }
  if (event.repeat) return;
  if (code === 'Enter') start();
  if (code === 'KeyP' || code === 'Escape') {
    if (mode === 'playing') stop();
    else if (mode === 'paused') start();
  }
  if (code === 'KeyM') sound.click();
  if (code === 'KeyF' && !full.hidden) full.click();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

for (const button of document.querySelectorAll('button')) {
  button.addEventListener('click', (event) => {
    if (event.detail > 0) button.blur();
  });
}
for (const button of controls) {
  button.oncontextmenu = (event) => event.preventDefault();
  button.onpointerdown = (event) => {
    if (mode !== 'playing') return;
    event.preventDefault();
    enableSound();
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, button.dataset.control);
    taps.add(button.dataset.control);
    button.classList.add('pressed');
  };
  button.onpointerup =
    button.onpointercancel =
    button.onlostpointercapture =
      (event) => {
        pointers.delete(event.pointerId);
        if (![...pointers.values()].includes(button.dataset.control)) button.classList.remove('pressed');
      };
}
window.addEventListener('blur', stop);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
});
new ResizeObserver(resize).observe($('#field'));

function tick() {
  const input = { left: false, right: false, fire: false };
  for (const control of taps) input[control] = true;
  taps.clear();
  for (const code of keys) input[bindings[code]] = true;
  for (const control of pointers.values()) input[control] = true;
  const prev = game.combo;
  const events = step(game, input);
  for (const event of events) {
    animate(event);
    // Simultaneous shots share one cue so a volley stays at the same volume.
    if (events.find((other) => other.type === event.type) === event) playSound(event.type);
    if (event.type === 'wave') $('#status').textContent = `Wave ${game.wave}, ${game.enemies.length} enemies`;
    if (event.type === 'hit') $('#status').textContent = game.lives + ' lives left';
    if (event.type === 'over') setMode('over');
  }
  if (prev !== game.combo || game.events.some((e) => ['kill', 'wave', 'hit'].includes(e.type))) refreshHUD();
}

function run(now) {
  const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
  last = now;
  if (mode === 'playing') {
    accumulated += dt;
    while (accumulated >= 1 / 60 && mode === 'playing') {
      accumulated -= 1 / 60;
      tick();
    }
  }
  if (mode === 'title' || mode === 'playing') paint(game, mode, marks, dt);
  requestAnimationFrame(run);
}

loadMarks()
  .then((images) => {
    marks = images;
    paint(game, mode, marks, 0);
    play.disabled = false;
    requestAnimationFrame(run);
  })
  .catch(() => {
    $('#result').hidden = false;
    $('#result').textContent = 'Artwork unavailable. Reload to retry.';
  });
