// The renderer drives this module at 60 ticks per second. All timers use seconds.
const DT = 1 / 60;
const FLEET_SIZE = 14;
const FLOOR = 56;
const PLAYER_MARGIN = 44;
const MUZZLE_X = 20;
const MUZZLE_Y = 77;
const countdown = (t) => (t <= DT + 1e-9 ? 0 : t - DT);
const difficulty = (game) => Math.min(game.wave - 1, 12);
const shotSpeed = (game) => 245 + difficulty(game) * 12;
const clampPlayer = (x, width) => Math.max(PLAYER_MARGIN, Math.min(x, width - PLAYER_MARGIN));

export function enemySize(width) {
  return Math.min(80, width * 0.145);
}

export function createGame(width, height) {
  const game = {
    width,
    height,
    score: 0,
    lives: 3,
    wave: 1,
    combo: 1,
    chainTime: 0,
    invulnerable: 0,
    between: 0,
    over: false,
    player: { x: width / 2, y: height - FLOOR, vx: 0 },
    shots: [],
    events: [],
    cooldown: 0,
  };
  spawnFleet(game);
  return game;
}

function spawnFleet(game) {
  game.phase = -0.4;
  game.descent = 0;
  game.nextAttack = Math.max(0.35, 1.2 - difficulty(game) * 0.13);
  game.attack = 0;
  game.enemies = Array.from({ length: FLEET_SIZE }, (_, slot) => ({
    id: (slot + 5 * (game.wave - 1)) % FLEET_SIZE,
    slot,
    warning: 0,
  }));
  placeFleet(game);
}

// Keep each survivor's slot even after a kill. A turn of the phone changes
// the two wide rows into three staggered rows without respawning any enemies.
function placeFleet(game) {
  const { width, phase, wave } = game;
  const compact = width < 800;
  const size = enemySize(width);
  const spacing = width * (compact ? 0.169 : 0.122);
  const sweep = (width - spacing * (compact ? 4 : 6) - size) / 2 - 14;
  const gap = size * 1.42;
  const travel = breachLine(game) - 152 - gap * (compact ? 2 : 1);
  const delay = [0.47, Math.PI, 1.55][(wave - 1) % 3];
  for (const enemy of game.enemies) {
    const i = enemy.slot;
    const row = compact ? Number(i >= 5) + Number(i >= 9) : Math.floor(i / 7);
    const column = compact ? i - [2, 6.5, 11][row] : (i % 7) - 3;
    enemy.x = width / 2 + column * spacing + sweep * Math.sin(phase + row * delay);
    enemy.y = 152 + row * gap + game.descent * travel + 7 * Math.sin(phase * 2 + i * 0.8);
  }
}

function breachLine(game) {
  return game.player.y - 96 - enemySize(game.width) * 0.43;
}

function breached(game) {
  const limit = breachLine(game);
  return game.enemies.some((e) => e.y >= limit);
}

export function resizeGame(game, width, height) {
  const sx = width / game.width;
  const sy = height / game.height;
  game.width = width;
  game.height = height;
  game.player.x = clampPlayer(game.player.x * sx, width);
  game.player.y = height - FLOOR;
  for (const shot of game.shots) {
    shot.x *= sx;
    shot.y *= sy;
    if (shot.vx) shot.vx *= sx / sy;
  }
  for (const e of game.enemies) {
    if (e.targetX != null) e.targetX *= sx;
  }
  // With the front row gone, a surviving enemy may move to a lower row
  // on rotation. Give it some space instead of charging a life for resizing.
  placeFleet(game);
  if (breached(game)) {
    game.descent = 0.9;
    placeFleet(game);
  }
}

function movePlayer(game, input) {
  const p = game.player;
  const speed = Math.max(280, Math.min(560, game.width * 0.48));
  const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const next = clampPlayer(p.x + direction * speed * DT, game.width);
  p.vx = (next - p.x) / DT;
  p.x = next;
  game.cooldown = countdown(game.cooldown);
  if (input.fire && !game.cooldown && !game.between) {
    const x = p.x + MUZZLE_X;
    const y = p.y - MUZZLE_Y;
    game.shots.push({ x, y, enemy: false });
    game.events.push({ type: 'fire', x, y });
    game.cooldown = 12 * DT;
  }
}

function returnFire(game) {
  const size = enemySize(game.width);
  for (const e of game.enemies) {
    if (!e.warning) continue;
    e.warning = countdown(e.warning);
    if (!e.warning) {
      const y = e.y + size * 0.4;
      // Lock aim at the start of the warning. No tracking after that.
      const slope = e.targetX == null ? 0 : (e.targetX - e.x) / Math.max(1, game.player.y - 60 - y);
      const vx = shotSpeed(game) * Math.max(-0.5, Math.min(0.5, slope));
      game.shots.push({ x: e.x, y, enemy: true, vx });
      game.events.push({ type: 'enemyFire', x: e.x, y, id: e.id });
    }
  }

  game.nextAttack = countdown(game.nextAttack);
  if (game.nextAttack) return;
  // Alternate a threat near the player with one from elsewhere on the front.
  const front = game.enemies.filter(
    (e) => !game.enemies.some((other) => other.y > e.y && Math.abs(other.x - e.x) < size * 0.6),
  );
  const distance = (e) => Math.abs(e.x - game.player.x);
  const shooter =
    game.attack % 2
      ? front[(game.attack * 3 + game.wave) % front.length]
      : front.reduce((a, b) => (distance(a) < distance(b) ? a : b));
  shooter.targetX = game.attack % 2 ? null : game.player.x;
  shooter.warning = 0.85 - difficulty(game) * 0.025;
  game.nextAttack = 1.65 - difficulty(game) * 0.08;
  game.attack++;
}

function kill(game, enemy) {
  game.enemies.splice(game.enemies.indexOf(enemy), 1);
  game.combo = game.chainTime ? Math.min(game.combo + 1, 5) : 1;
  game.chainTime = 1.5;
  const points = 100 * game.combo;
  game.score += points;
  game.events.push({ type: 'kill', x: enemy.x, y: enemy.y, id: enemy.id, points });
}

function moveShots(game) {
  const p = game.player;
  const size = enemySize(game.width);
  let hit = false;
  game.shots = game.shots.filter((shot) => {
    const previous = shot.y;
    if (shot.enemy) {
      shot.x += (shot.vx ?? 0) * DT;
      shot.y += shotSpeed(game) * DT;
      if (Math.abs(shot.x - p.x) < 16 && previous <= p.y && shot.y >= p.y - 80) {
        hit = true;
        return false;
      }
      return shot.y < game.height;
    }
    // Sweep the full shot segment. The first target on its upward path wins.
    shot.y -= 900 * DT;
    let target;
    for (const e of game.enemies) {
      if (
        Math.abs(shot.x - e.x) <= size * 0.45 &&
        previous >= e.y - size * 0.38 &&
        shot.y <= e.y + size * 0.38 &&
        (!target || e.y > target.y)
      )
        target = e;
    }
    if (target) kill(game, target);
    return !target && shot.y > 0;
  });
  return hit;
}

function takeDamage(game, breach) {
  if (breach) {
    game.descent = 0;
    placeFleet(game);
  }
  if (game.invulnerable) return;
  game.shots = game.shots.filter((shot) => !shot.enemy);
  for (const enemy of game.enemies) enemy.warning = 0;
  game.nextAttack = 1.2;
  game.invulnerable = 1.8;
  game.combo = 1;
  game.chainTime = 0;
  game.lives--;
  const { x, y } = game.player;
  game.events.push({ type: 'hit', x, y: y - 45 });
  if (!game.lives) {
    game.over = true;
    game.player.vx = 0;
    game.events.push({ type: 'over', x, y });
  }
}

export function step(game, input = {}) {
  game.events = [];
  if (game.over) return game.events;
  game.invulnerable = countdown(game.invulnerable);
  game.chainTime = countdown(game.chainTime);
  if (!game.chainTime) game.combo = 1;
  movePlayer(game, input);
  if (game.between) {
    game.between = countdown(game.between);
    if (!game.between) {
      game.wave++;
      spawnFleet(game);
      game.events.push({ type: 'wave', x: game.width / 2, y: game.height / 2 });
    }
    return game.events;
  }

  const level = difficulty(game);
  const cleared = FLEET_SIZE - game.enemies.length;
  game.phase += (0.95 + level * 0.065 + cleared * 0.045) * DT;
  game.descent += ((1 + cleared * 0.025) * DT) / (42 - level * 1.8);
  placeFleet(game);
  const hit = moveShots(game);
  if (!game.enemies.length) {
    game.shots = [];
    game.between = 1.6;
  } else {
    // A kill on the crossing tick can still stop the breach.
    const breach = breached(game);
    if (hit || breach) takeDamage(game, breach);
    if (!game.over) returnFire(game);
  }
  return game.events;
}
