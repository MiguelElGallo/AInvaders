import { drawBot, drawShot, makeTitle, paintTitle, tint } from './art.js';
import { drawConsultant } from './consultant.js';
import { paintSky, skyMotion } from './skyline.js';
import { fleetSize } from './simulation.js';

const sky = document.querySelector('#sky');
const canvas = document.querySelector('#action');
const ctx = canvas.getContext('2d');
const title = makeTitle();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let stars,
  viewWidth,
  frameTime = 0,
  recoil = 0;
let effects = [];
const H = 800;

export function layout() {
  const { width, height } = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  // Collapsed embeds and transient rotation states can have zero height.
  viewWidth = Math.max(1, Math.min(3600, (H * width) / Math.max(height, 1)));
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  ctx.setTransform(canvas.width / viewWidth, 0, 0, canvas.height / H, 0, 0);
  stars = paintSky(sky, viewWidth);
  resetEffects();
  return { width: Math.max(380, Math.min(viewWidth, 1520)), height: H };
}

export function resetEffects() {
  effects = [];
  recoil = 0;
}

export function animate(event) {
  const { type, x, y, id, points } = event;
  if (type === 'fire') recoil = 1;
  if (type !== 'kill' && type !== 'hit') return;
  if (points) effects.push({ x, y, points, life: 0.68 });
  if (reduced.matches) return;
  for (let i = 0; i < 16; i++) {
    const angle = (Math.PI * i) / 8;
    const velocity = 60 + Math.random() * 160;
    const color = i % 3 === 0 ? '#fffdd5' : type === 'hit' ? '#ff4168' : tint(id);
    effects.push({
      x,
      y,
      color,
      vx: velocity * Math.sin(angle),
      vy: velocity * Math.cos(angle),
      life: 0.22 + Math.random() * 0.22,
    });
  }
}

function paintEffects(dt, width) {
  for (const p of effects) {
    p.life -= dt;
    ctx.globalAlpha = Math.min(1, Math.max(0, p.life * 5));
    if (p.points) {
      p.y -= 55 * dt;
      ctx.fillStyle = '#fff57d';
      ctx.font = '15px Arcade, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('+' + p.points, Math.max(34, Math.min(width - 34, p.x)), p.y);
    } else {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 210 * dt;
      ctx.fillStyle = p.color;
      const size = Math.ceil(p.life * 19);
      ctx.fillRect(Math.round(p.x), Math.round(p.y), size, size);
    }
  }
  effects = effects.filter((p) => p.life > 0);
  ctx.globalAlpha = 1;
}

function opening(marks, t) {
  const narrow = viewWidth < 830;
  const logoWidth = Math.min(narrow ? 546 : 674, viewWidth * 0.765);
  paintTitle(
    ctx,
    title,
    viewWidth / 2,
    Math.max(viewWidth < 1040 ? 99 : 80, (narrow ? 134 : 145) - logoWidth * 0.088),
    logoWidth,
    t,
  );
  const gap = narrow ? Math.min(viewWidth * 0.175, 100) : Math.min(viewWidth * 0.092, 114);
  const width = Math.min(narrow ? 78 : 95, gap * 0.87);
  for (let i = 0; i < 14; i++) {
    const row = narrow ? Number(i >= 5) + Number(i >= 9) : Math.floor(i / 7);
    const col = narrow ? i - [2, 6.5, 11][row] : (i % 7) - 3;
    const bob = Math.sin(t * 2.35 + i * 0.64) * 4;
    const y = narrow ? 332 + (row - 1) * Math.min(86, gap * 1.03) : 289 + row * 108;
    drawBot(ctx, marks, i, viewWidth / 2 + col * gap, y + bob, width, t);
  }
  drawConsultant(ctx, viewWidth / 2, 745, 96, t, 0, 0);
}

export function paint(game, mode, marks, delta) {
  const dt = mode === 'paused' || mode === 'over' ? 0 : delta;
  frameTime += dt;
  const t = reduced.matches ? 0 : frameTime;
  ctx.clearRect(0, 0, viewWidth, H);
  skyMotion(ctx, stars, t, viewWidth);
  if (mode === 'title') return opening(marks, t);

  ctx.save();
  ctx.translate(Math.max(0, (viewWidth - game.width) / 2), 0);
  ctx.scale(Math.min(1, viewWidth / game.width), 1);
  if (viewWidth > game.width + 12) {
    ctx.fillStyle = '#50ffd9';
    for (const edge of [0, game.width - 5]) {
      for (let i = 0; i < 4; i++) ctx.fillRect(edge, 732 - i * 11, 5, 6);
    }
  }
  const { size } = game.formation;
  for (const e of game.enemies) drawBot(ctx, marks, e.id, e.x, e.y, size, t, e.warning, true);
  for (const shot of game.shots) {
    if (shot.y > 95) drawShot(ctx, shot);
  }
  paintEffects(dt, game.width);
  const { x, y, vx } = game.player;
  if (game.invulnerable && !game.over) {
    ctx.strokeStyle = '#7dfefa';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y - 44, 48, 55, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (!reduced.matches) ctx.globalAlpha = 0.72 + 0.28 * Math.cos(t * 18);
  }
  recoil = Math.max(0, recoil - dt * 7);
  drawConsultant(ctx, x, y, 88, t, vx, recoil);
  ctx.globalAlpha = 1;
  if (game.between) {
    ctx.textAlign = 'center';
    ctx.font = Math.min(40, game.width / 13) + 'px Arcade, monospace';
    ctx.fillStyle = '#48ffc1';
    ctx.fillText('WAVE CLEAR', game.width / 2, 365);
    ctx.font = Math.min(18, game.width / 24) + 'px Arcade, monospace';
    ctx.fillStyle = '#f5f4ff';
    const next = game.wave + 1;
    ctx.fillText(`WAVE ${next}  ·  ${fleetSize(next)} BOTS`, game.width / 2, 418);
  }
  ctx.restore();
  if (mode === 'paused' || mode === 'over') {
    ctx.fillStyle = '#06051ac7';
    ctx.fillRect(0, 0, viewWidth, H);
  }
}
