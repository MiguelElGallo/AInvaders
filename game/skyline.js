// Paint the skyline once per viewport. World coordinates here are chunky art pixels.
function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function glow(c, x, y, r, color) {
  const gradient = c.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = gradient;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function dot(c, color, x, y, w = 1, h = 1) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function planet(c, x, y, radius, rings) {
  const r = Math.round(radius);
  const tilt = rings ? -0.39 : 0.41;
  const cos = Math.cos(tilt),
    sin = Math.sin(tilt);
  const palette = rings
    ? ['#ffcc9d', '#ff9caf', '#f170a7', '#d5559e', '#b44091', '#853581', '#612774', '#421d63', '#291750']
    : ['#9de2ff', '#70c6fe', '#639df4', '#5579e4', '#4c57c2', '#38389d', '#2d2278', '#211962', '#191447'];
  c.save();
  c.translate(Math.round(x), Math.round(y));
  glow(c, 0, 0, 1.65 * r, rings ? '#fa409746' : '#475bfe60');
  for (let j = -r; j <= r; j++) {
    for (let i = -r; i <= r; i++) {
      const d = (i * i + j * j) / (r * r);
      if (d > 1) continue;
      const z = Math.sqrt(1 - d);
      const u = (i * cos + j * sin) / r;
      const v = (j * cos - i * sin) / r;
      const light = ((rings ? -0.69 : 0.6) * i) / r - (0.64 * j) / r + 0.23 * z;
      const stripe = v * 13 + 1.24 * z + 0.22 * Math.sin(6 * u + v);
      let band = rings ? Math.sin(stripe * 2.7) + 0.54 * Math.sin(stripe * 6.4) : 0;
      if (!rings) {
        for (const [cx, cy, size] of [
          [0.38, -0.45, 0.18],
          [-0.2, 0.42, 0.24],
          [-0.37, -0.18, 0.14],
          [0.65, 0.2, 0.13],
          [0.12, 0.11, 0.07],
        ]) {
          const dist = (u - cx) ** 2 + (v - cy) ** 2;
          if (dist < size * size) band = v > cy + size * 0.49 ? -1 : 1.6;
        }
      }
      let shade = Math.floor(4.3 - light * 3.9 + band * 0.82);
      if (d > 0.88) shade -= light > 0.58 ? 3 : 1;
      if (v > 0.08 && v < 0.25 && rings) shade += 2;
      dot(c, palette[Math.max(0, Math.min(8, shade))], i, j);
    }
  }
  if (rings) {
    // Orthographic ring plane. Hide the far side where it passes behind the sphere.
    for (let i = -2 * r; i <= 2 * r; i++) {
      for (let j = -r; j <= r; j++) {
        const a = i * cos + j * sin,
          b = j * cos - i * sin;
        if (b < 0 && i * i + j * j < r * r) continue;
        const t = Math.sqrt(a * a + (b * 5.7) ** 2) / r;
        if (t < 1.22 || t > 1.95 || (t > 1.38 && t < 1.48)) continue;
        const ring = ['#763696', '#cb559e', '#ff9eae', '#ffccae', '#fa90a8', '#8e419a', '#f571af'];
        dot(c, ring[Math.floor((t - 1.22) * 9.5)], i, j);
      }
    }
  }
  c.restore();
}

function buildings(c, w, ground, rand) {
  const layers = [
    ['#5f3599', '#8441a6', '#bf5bac', '#ff8dbd'],
    ['#382573', '#56338c', '#8c52bd', '#d857a3'],
    ['#201853', '#30206e', '#7642af', '#b355c1'],
    ['#100f37', '#231a55', '#463388', '#6961c4'],
    ['#090925', '#191340', '#312362', '#4346a3'],
  ];
  for (const [layer, colors] of layers.entries()) {
    let x = -4;
    const [front, side, roof, pastel] = colors;
    while (x < w) {
      const bw = Math.round(3 + 2.4 * layer + rand() * (7 + layer * 3.5));
      const edge = (Math.abs(x + bw / 2 - w / 2) / (w / 2)) ** 2.5;
      const tall = edge * (0.39 + rand() * 0.72) * (w > 330 ? 98 : 55);
      const center = Math.max(0, 1 - Math.abs(x + bw / 2 - w / 2) / Math.min(w / 2, 115));
      const bh = Math.max(4, Math.round(44 - layer * 9 + rand() * (18 + layer * 3) + tall - center * 16));
      const y = ground - bh;
      const sideW = Math.round(bw * (0.17 + rand() * 0.23));
      const left = x < w / 2;
      const accent = rand() > 0.5 ? '#ff4b9d' : '#46dfff';
      const lit = rand() > 0.35;
      if (rand() > 0.36) {
        const mastX = x + Math.floor(bw / 2);
        const mast = Math.floor(5 + rand() * (7 + 5 * layer));
        dot(c, front, mastX, y - mast, 1, mast);
        dot(c, front, mastX - 1, y - mast / 2, 3, mast / 2 + 1);
        dot(c, side, x + bw / 4, y - 3, bw / 2, 3);
        if (layer >= 2) {
          glow(c, mastX, y - mast, 4, '#ff278d72');
          dot(c, '#ff669b', mastX, y - mast);
        }
      }
      dot(c, front, x, y, bw, bh);
      dot(c, side, left ? x + bw - sideW : x, y, sideW, bh);
      dot(c, roof, x, y, bw, 1);
      if (layer === 0) {
        x += bw + Math.floor(rand() * 3);
        continue;
      }
      const floor = layer > 2 ? 4 : 3;
      const start = x + (left ? 2 : 1 + sideW);
      const stripe = rand() > 0.72;
      for (let j = y + 3; j < ground - 1; j += floor) {
        if (rand() > 0.8) continue;
        const bright = layer >= 3 && lit && rand() > 0.63;
        for (let i = start; i < start + bw - sideW - 3; i += 3) {
          const v = rand();
          if (v < 0.39 && !stripe) continue;
          dot(
            c,
            bright && v > 0.48 ? accent : v > 0.72 ? pastel : roof,
            i,
            j,
            stripe ? bw - sideW - 3 : floor === 4 ? 2 : 1,
            floor === 4 && !stripe ? 2 : 1,
          );
          if (stripe) break;
        }
      }
      if (lit && layer > 2) {
        const lx = left ? x + bw - 2 : x + 1;
        const len = Math.floor(bh * 0.4);
        dot(c, accent, lx, y + 1, 1, len);
        dot(c, accent, lx, y + len + 3, 1, 2);
        if (layer === 4) {
          glow(c, lx, y + len * 0.5, 14, accent + '35');
          dot(c, accent, x + 1, y, bw - 2);
        }
      }
      x += bw + Math.floor(rand() * 4);
    }
  }
}

function rooftop(c, w, y) {
  dot(c, '#080820', 0, y, w, 26);
  dot(c, '#a67ffe', 0, y, w);
  dot(c, '#644ac1', 0, y + 1, w, 2);
  dot(c, '#242050', 0, y + 3, w, 2);
  dot(c, '#39277a', 0, y + 6, w, 2);
  dot(c, '#1a1544', 0, y + 9, w, 11);
  for (let x = Math.round(w / 2) - Math.ceil(w / 100) * 54; x < w; x += 54) {
    dot(c, '#1b1646', x, y + 1, 1, 2);
    dot(c, '#53409a', x + 2, y + 6, 25);
    for (const offset of [2, 48]) {
      dot(c, '#0b0b27', x + offset, y + 9, 4, 11);
      dot(c, '#2b2260', x + offset, y + 9, 3, 11);
      dot(c, '#6d59ab', x + offset + 1, y + 11);
    }
    for (let i = 0; i < 6; i++) dot(c, '#080926', x + 10 + i * 3, y + 11, 2, 6);
    dot(c, '#0a0a24', x + 32, y + 11, 12, 5);
    dot(c, '#7c3acf', x + 33, y + 12, 10, 2);
    dot(c, '#e76aff', x + 33, y + 12, 10);
    glow(c, x + 38, y + 12, 8, '#a131ff60');
  }
}

export function paintSky(canvas, viewWidth) {
  const w = (canvas.width = Math.round(viewWidth / 2.5));
  const h = (canvas.height = 320);
  const c = canvas.getContext('2d', { alpha: false });
  const rand = randomSource(326);
  const gradient = c.createLinearGradient(0, 0, 0, h);
  for (const [stop, color] of [
    [0, '#06071c'],
    [0.29, '#0c0a2b'],
    [0.54, '#141043'],
    [0.7, '#332077'],
    [0.8, '#7d39b8'],
    [0.88, '#ed5aa9'],
    [0.93, '#ffa36e'],
    [1, '#fc6074'],
  ])
    gradient.addColorStop(stop, color);
  c.fillStyle = gradient;
  c.fillRect(0, 0, w, h);
  glow(c, w * 0.52, 69, 106, '#4e2eb72e');
  glow(c, 0, 160, 132, '#1844bf27');
  glow(c, w, 160, 153, '#88279629');

  // Sparse bands of glowing, stepped clouds over the horizon.
  for (let i = 0; i < 120; i++) {
    const x = rand() * w,
      y = 206 + rand() * 79;
    const size = 5 + rand() * 36;
    const color = rand() > 0.55 ? '#fa81e024' : '#8255d824';
    for (let j = 0; j < 3; j++) dot(c, color, x + rand() * size, y - 2 * j, size * (1.2 - 0.34 * j), 2);
  }
  const stars = [];
  for (let i = 0; i < w * 1.17; i++) {
    const x = rand() * w,
      y = rand() * 263;
    const alpha = rand();
    if (alpha > 0.96) {
      stars.push({ x: x * 2.5, y: y * 2.5, phase: rand() * 6, color: rand() > 0.6 ? '#eb9aff' : '#8acaff' });
    } else {
      dot(c, alpha > 0.9 ? '#bcbdf8' : alpha > 0.52 ? '#7069b1' : '#433c86', x, y);
    }
  }
  if (w >= 365) {
    planet(c, w * 0.099, 140, Math.min(16, w * 0.027), false);
    planet(c, w * 0.909, 91, Math.min(27, w * 0.045), true);
  } else {
    planet(c, w * 0.028, 196, 10, false);
    planet(c, w * 0.968, 75, w < 332 ? 11 : 14, true);
  }
  const ground = 298;
  buildings(c, w, ground, rand);
  // A distant glow separates the silhouette from the offices behind it.
  glow(c, w * 0.5, ground - 14, 32, '#bf5be77a');
  rooftop(c, w, ground);
  return stars;
}

export function skyMotion(c, stars, t, viewWidth) {
  for (const star of stars) {
    const b = (Math.cos(t * 2.4 + star.phase) + 1) * 0.5;
    c.globalAlpha = 0.26 + 0.74 * b;
    const x = Math.round(star.x),
      y = Math.round(star.y);
    const r = Math.round(1 + b * 4);
    dot(c, star.color, x - r, y, 2 * r + 2, 2);
    dot(c, star.color, x, y - r, 2, 2 * r + 2);
    dot(c, '#ffffff', x, y, 2, 2);
  }
  for (const [offset, start] of [
    [0, 0.25],
    [3.5, 0.92],
  ]) {
    const p = (t + offset + 0.65) % 7;
    if (p > 1.35) continue;
    const x = Math.round(viewWidth * start - p * 166);
    const y = Math.round(50 + p * 87);
    for (let i = 0; i < 18; i++) {
      c.globalAlpha = (1 - i / 18) * Math.sin((p / 1.35) * Math.PI);
      dot(c, i < 2 ? '#eeffff' : '#8a8aff', x + i * 4, y - i * 2, 4, i < 2 ? 4 : 2);
    }
  }
  c.globalAlpha = 1;
}
