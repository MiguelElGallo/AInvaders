import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, enemySize, resizeGame, step } from '../game/simulation.js';

function run(game, ticks, input) {
  const events = [];
  for (let i = 0; i < ticks; i++) events.push(...step(game, input));
  return events;
}

function incoming(game) {
  return { enemy: true, x: game.player.x, y: game.player.y - 81 };
}

function checkLayout(game) {
  const size = enemySize(game.width);
  for (const [i, a] of game.enemies.entries()) {
    assert.ok(a.x >= size / 2 && a.x <= game.width - size / 2);
    assert.ok(a.y >= 80 + size / 2);
    for (const b of game.enemies.slice(i + 1)) {
      assert.ok(Math.abs(a.x - b.x) >= size || Math.abs(a.y - b.y) >= size / 1.15);
    }
  }
}

test('all 14 logos have room through a full sweep in each layout', () => {
  for (const width of [380, 550, 799, 800, 1520]) {
    const game = createGame(width, 800);
    assert.deepEqual(
      game.enemies.map((e) => e.id),
      Array.from({ length: 14 }, (_, i) => i),
    );
    for (let i = 0; i < 420; i++) {
      checkLayout(game);
      step(game);
    }
  }
});

test('movement is clamped, simultaneous directions cancel, and fire is rate limited', () => {
  const game = createGame(1000, 800);
  const events = run(game, 60, { left: true, right: true, fire: true });
  assert.equal(game.player.x, 500);
  assert.equal(events.filter((e) => e.type === 'fire').length, 5);
  assert.ok(events.some((e) => e.type === 'kill'));
  run(game, 90, { left: true });
  assert.equal(game.player.x, 44);
  run(game, 150, { right: true });
  assert.ok(game.player.x < game.width && game.player.x > game.width - 50);
  assert.equal(game.player.vx, 0);
});

test('warning precedes a dodgeable shot and aim does not follow the player', () => {
  const game = createGame(1100, 800);
  assert.deepEqual(run(game, 72), []);
  const shooter = game.enemies.find((e) => e.warning);
  assert.ok(shooter);
  const target = game.player.x;
  assert.deepEqual(run(game, 50, { right: true }), []);
  const [event] = step(game);
  assert.equal(event.type, 'enemyFire');
  assert.equal(event.id, shooter.id);
  assert.equal(event.x, shooter.x);
  const [shot] = game.shots;
  run(game, 80);
  assert.ok(Math.abs(shot.x - target) < 20);
  assert.equal(game.lives, 3);
});

test('a fast hit scores once, quick kills cap at ×5, and waiting breaks the chain', () => {
  const game = createGame(1200, 800);
  for (const points of [100, 200, 300, 400, 500, 500]) {
    const enemy = game.enemies.at(-1);
    // Begin at the top edge of the hit box and cross it in this tick.
    game.shots.push({ x: enemy.x, y: enemy.y - enemySize(game.width) * 0.38 + 2, enemy: false });
    const [event] = step(game);
    assert.equal(event.id, enemy.id);
    assert.equal(event.points, points);
    assert.equal(game.shots.length, 0);
  }
  assert.equal(game.score, 2000);
  assert.equal(game.combo, 5);
  run(game, 90);
  assert.equal(game.combo, 1);
});

test('simultaneous hits cost one life, clear hostile fire and grant a grace period', () => {
  const game = createGame(800, 800);
  game.enemies[0].warning = 0.5;
  game.shots.push(incoming(game), incoming(game), { enemy: true, x: 10, y: 120 });
  assert.deepEqual(
    step(game).map((e) => e.type),
    ['hit'],
  );
  assert.equal(game.lives, 2);
  assert.equal(game.invulnerable, 1.8);
  assert.equal(game.shots.length, 0);
  assert.equal(game.enemies[0].warning, 0);
  game.shots.push(incoming(game));
  step(game);
  assert.equal(game.lives, 2);
});

test('a breach and shot together cost one life and send the fleet back', () => {
  const game = createGame(400, 800);
  game.descent = 1.1;
  game.shots.push(incoming(game));
  step(game);
  assert.equal(game.lives, 2);
  assert.equal(game.descent, 0);
  assert.ok(game.enemies.every((e) => e.y < 400));
});

test('rotation preserves the score, survivors, active shots and warnings without a breach', () => {
  const game = createGame(1200, 800);
  const e = game.enemies[0];
  game.shots.push({ x: e.x, y: e.y, enemy: false });
  run(game, 90);
  const ids = game.enemies.map((e) => e.id);
  const shooter = game.enemies.find((e) => e.warning);
  const remaining = shooter.warning;
  game.shots.push({ x: 300, y: 500, enemy: false });
  resizeGame(game, 400, 800);
  assert.equal(game.score, 100);
  assert.equal(game.player.x, 200);
  assert.equal(game.shots[0].x, 100);
  assert.deepEqual(
    game.enemies.map((e) => e.id),
    ids,
  );
  assert.equal(shooter.warning, remaining);
  checkLayout(game);
  // A rear-row survivor would enter the front row after rotation.
  game.enemies = game.enemies.filter((e) => e.slot === 7);
  game.descent = 1.2;
  resizeGame(game, 1200, 800);
  step(game);
  assert.equal(game.lives, 3);
  checkLayout(game);
});

test('clearing the final enemy cancels simultaneous fire and starts the next wave', () => {
  const game = createGame(1000, 800);
  const [enemy] = game.enemies;
  game.enemies = [enemy];
  game.shots.push(incoming(game), { x: enemy.x, y: enemy.y, enemy: false });
  assert.deepEqual(
    step(game).map((e) => e.type),
    ['kill'],
  );
  assert.equal(game.lives, 3);
  assert.equal(game.between, 1.6);
  assert.equal(game.shots.length, 0);
  assert.deepEqual(
    run(game, 96, { fire: true }).map((e) => e.type),
    ['wave'],
  );
  assert.equal(game.wave, 2);
  assert.equal(game.enemies.length, 14);
  assert.equal(game.score, 100);
});

test('ordinary movement and firing clear wave one on narrow and wide screens', () => {
  for (const width of [380, 800, 1200, 1520]) {
    const game = createGame(width, 800);
    let right = true;
    for (let i = 0; i < 60 * 25 && game.wave === 1; i++) {
      if (game.player.x >= width - 45) right = false;
      if (game.player.x <= 45) right = true;
      step(game, { left: !right, right, fire: true });
    }
    assert.equal(game.wave, 2);
    assert.ok(game.score >= 1400);
    assert.ok(game.lives > 0);
  }
});

test('game over freezes play and a new run resets score, lives and timers', () => {
  const game = createGame(1200, 800);
  const events = run(game, 60 * 40, { fire: true });
  assert.ok(game.over);
  assert.equal(game.lives, 0);
  assert.ok(game.score > 0);
  assert.equal(events.filter((e) => e.type === 'over').length, 1);
  const final = structuredClone(game);
  assert.deepEqual(step(game, { fire: true, left: true }), []);
  assert.deepEqual(game, final);
  const fresh = createGame(1200, 800);
  assert.equal(fresh.lives, 3);
  assert.equal(fresh.score, 0);
  assert.equal(fresh.wave, 1);
  assert.equal(fresh.invulnerable, 0);
  assert.equal(fresh.over, false);
});
