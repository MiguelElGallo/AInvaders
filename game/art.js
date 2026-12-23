const brands = [
  ['openai', '#39efbc'],
  ['anthropic', '#ff9d67'],
  ['gemini', '#70adff'],
  ['mistral', '#ffbf40'],
  ['grok', '#daf3ff'],
  ['claude', '#ff855b'],
  ['deepseek', '#568cff'],
  ['perplexity', '#31dfed'],
  ['qwen', '#b486ff'],
  ['meta', '#55aaff'],
  ['copilot', '#ff74c5'],
  ['xai', '#9babff'],
  ['nvidia', '#a1ea32'],
  ['cohere', '#ff7394'],
];

export function loadMarks() {
  return Promise.all(
    brands.map(async ([name]) => {
      const img = new Image();
      img.src = new URL('./assets/logos/' + name + '.svg', import.meta.url);
      await img.decode();
      return img;
    }),
  );
}

export const tint = (id) => brands[id][1];

// prettier-ignore
const letters = {
  A: ['00111100','01111110','11100111','11100111','11111111','11111111','11100111','11100111','11100111'],
  I: ['11111','11111','01110','01110','01110','01110','01110','11111','11111'],
  N: ['1110000111','1111000111','1111100111','1111110111','1110111111','1110011111','1110001111','1110000111','1110000111'],
  V: ['11100111','11100111','11100111','11100111','11100111','11100111','01111110','01111110','00111100'],
  D: ['11111100','11111110','11100111','11100111','11100111','11100111','11100111','11111110','11111100'],
  E: ['1111111','1111111','1110000','1111110','1111110','1110000','1110000','1111111','1111111'],
  R: ['11111110','11111111','11100111','11100111','11111110','11111100','11101110','11100111','11100111'],
  S: ['01111111','11111111','11100000','11111110','01111111','00000111','00000111','11111111','11111110'],
};

// Extrude the lettering on a fine sub-grid to leave chunky highlights on its bevel.
export function makeTitle() {
  const title = document.createElement('canvas');
  const word = [...'AINVADERS'].map((ch) => letters[ch]);
  const unit = 8;
  title.width = (word.reduce((n, glyph) => n + glyph[0].length + 1, 0) + 1) * unit;
  title.height = 14 * unit;
  const c = title.getContext('2d');
  const boxes = [];
  let x = unit;
  word.forEach((glyph, index) => {
    glyph.forEach((row, y) =>
      [...row].forEach((value, i) => {
        if (value === '1')
          boxes.push({
            x: x + i * unit,
            y: (y + 1) * unit,
            green: index < 2,
            top: glyph[y - 1]?.[i] !== '1',
          });
      }),
    );
    x += (glyph[0].length + 1) * unit;
  });
  const layer = (offset, pad, color) => {
    for (const box of boxes) {
      c.fillStyle = typeof color === 'string' ? color : color(box);
      c.fillRect(box.x - pad, box.y + offset - pad, unit + pad * 2, unit + pad * 2);
    }
  };
  layer(19, 6, '#080620');
  layer(0, 6, '#080620');
  for (let d = 17; d >= 0; d -= 3) {
    layer(d, 3, ({ green }) => (green ? '#075975' : '#5823aa'));
    layer(d, 0, ({ green }) => (green ? '#0da591' : '#8141db'));
  }
  layer(3, 2, '#130e3c');
  layer(0, 2, '#130e3c');
  layer(
    0,
    0,
    ({ green, y }) =>
      (green
        ? ['#a7ffe9', '#79ffd7', '#50ffc8', '#49ffc0', '#39f9b9', '#22efb1', '#19e1ac', '#16d6ac', '#16c4a4']
        : [
            '#ffffff',
            '#ffffff',
            '#ffffff',
            '#fbfaff',
            '#eeeaff',
            '#e9e3ff',
            '#e1d7ff',
            '#d7cdff',
            '#c6bdff',
          ])[y / unit - 1],
  );
  for (const box of boxes) {
    if (box.top) {
      c.fillStyle = box.green ? '#dcfff6' : '#fff';
      c.fillRect(box.x, box.y, unit, 2);
    }
  }
  return title;
}

export function paintTitle(c, title, center, top, width, time) {
  const h = (width * title.height) / title.width;
  c.imageSmoothingEnabled = false;
  c.drawImage(title, center - width / 2, top, width, h);
  c.imageSmoothingEnabled = true;
  const u = width / 144;
  for (const sign of [-1, 1]) {
    const x = center + sign * (width / 2 + 5 * u);
    const y = top + h * 0.43;
    for (let i = 0; i < 3; i++) {
      c.fillStyle = ['#d3baff', '#a584fc', '#744adc'][i];
      c.fillRect(x, y + (i - 1) * 3 * u, sign * (10 - 3 * i) * u, 1.35 * u);
    }
    const a = u * (0.95 + 0.22 * Math.sin(time * 3 + sign));
    const sx = center + (sign < 0 ? -0.346 : 0.44) * width;
    const sy = top + (sign < 0 ? 1 : 0.6) * u;
    c.fillStyle = '#ffffff';
    c.fillRect(sx - a * 0.5, sy - a * 2.5, a, a * 5);
    c.fillRect(sx - a * 2.5, sy - a * 0.5, a * 5, a);
    c.fillRect(sx - a * 1.25, sy - a * 1.25, a * 2.5, a * 2.5);
  }
}

// Independent, mirrored pixel manipulators flank a high-resolution vector mark.
export function drawBot(c, marks, id, x, y, width, time, warning = 0, active = false) {
  const u = width / 20;
  const flip = Math.sin(time * 5 + id * 2.31) > 0;
  const color = warning > 0 ? '#ff4265' : tint(id);
  const piece = (x, y, w, h, tone = color) => {
    c.fillStyle = tone;
    c.fillRect(Math.round(x * u), Math.round(y * u), Math.ceil(w * u), Math.ceil(h * u));
  };
  c.save();
  c.translate(Math.round(x), Math.round(y));
  const shine = c.createRadialGradient(0, 0, 0, 0, 0, 13 * u);
  if (active) {
    shine.addColorStop(0, '#0b0b29f5');
    shine.addColorStop(0.52, warning ? '#aa1a47d0' : '#0b0b29ce');
  } else {
    shine.addColorStop(0, color + '23');
  }
  shine.addColorStop(1, active && !warning ? '#0b0b2900' : color + '00');
  c.fillStyle = shine;
  c.fillRect(-13 * u, -13 * u, 26 * u, 26 * u);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    // Upper claws lift on alternate frames, legs tuck independently.
    const lift = flip ? -2 : 0;
    piece(6, 0, 2, 1.5);
    piece(7, -1 + lift, 1.5, 3 - lift);
    piece(8, -2 + lift, 1.5, 2);
    piece(8, -2 + lift, 1.5, 0.5, '#ffffffaa');
    piece(7, 2, 1.5, 1, color + '99');
    piece(3, 5, 2.4, 1.5);
    piece(4.5, 6, 1.5, flip ? 2 : 1);
    piece(5.5, flip ? 7 : 6, 2, 1.25);
    piece(1.75, 6, 1, 1.5, color + 'aa');
    c.restore();
  }
  const size = Math.round(u * 11.4);
  c.drawImage(marks[id], -size / 2, -size / 2 - u * 0.5, size, size);
  if (warning > 0) {
    const power = 1 - Math.min(1, warning / 0.85);
    piece(-1, 8, 2, 2, '#fff2ad');
    piece(-2, 10, 4, 1, '#ff4968');
    piece(-1, 11, 2, 1 + 2 * power, '#ff4968');
  }
  c.restore();
}

export function drawShot(c, shot) {
  const { x, y, enemy } = shot;
  const color = enemy ? '#ff3859' : '#24ffb8';
  const d = enemy ? -1 : 1;
  c.save();
  c.translate(x, y);
  c.scale(1, d);
  c.fillStyle = color + '44';
  c.fillRect(-4, 0, 8, 23);
  c.fillStyle = color;
  c.fillRect(-4, -9, 8, 20);
  if (enemy) c.fillRect(-7, -5, 14, 9);
  c.fillStyle = enemy ? '#fff69c' : '#ecfffc';
  c.fillRect(-2, -10, 4, 15);
  c.restore();
}
