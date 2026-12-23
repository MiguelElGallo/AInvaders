// One pixel per cell, with the soles at (16, 32) and muzzle at (23.5, 4).
// Keep the moving parts separate so a shot never interrupts a stride.
const palette = {
  '#': '#0a0821',
  d: '#24132c',
  b: '#532438',
  h: '#98402c',
  g: '#e1733e',
  s: '#ba5441',
  t: '#ee8d57',
  f: '#ffc47a',
  l: '#ffe9a7',
  n: '#111532',
  a: '#293463',
  u: '#505fa7',
  v: '#9174ec',
  p: '#d785ee',
  B: '#488fcf',
  C: '#66e9ff',
  W: '#f6ffff',
  L: '#b3cafa',
  r: '#ae1745',
  R: '#ff3445',
  M: '#3effbd',
};

const head = [
  '...########',
  '..#hggggghh##',
  '.#pghhhhbbbhb#',
  '#hhbbbbbbbdbB#',
  '.#bbdddtffffb#',
  '.#ddtfffffllB#',
  '.#bdtfffffffl#',
  '.#dd###########',
  '#st#aC###f#aC##',
  '#ttt####ftt###',
  '.#sttfffffft#',
  '..#sttffddft#',
  '...#sttffft#',
  '....#sssst#',
];

const jacket = [
  '.....##tttt##',
  '...##uWttttWu##',
  '..#vauLWrrWLauB#',
  '.#vuanuWRRWunaBC#',
  '.#uaaunLRRLnuauB#',
  '.#ua#uauRRuau#au#',
  '#vaa#nuaRRaun#na#',
  '#uaa#nnaRRann#nn#',
  '#uan#nnaRRann###',
  '#uan#aanrrnaa#',
  '#stt#nnnLLnnn#',
  '#tff#naa##aan#',
  '.###naaa##aaan#',
];

const stance = [
  '...#aaaan#naaau#',
  '...#uaan###nnaa#',
  '..#vaaan#.#naaaB#',
  '..#uaan#...#naau#',
  '..#vaan#...#naauB#',
  '..#uaan#....#naau#',
  '..#aann#....#nnaa#',
  '..#####......#####',
  '.#vuunn#....#nnauB#',
  '.#######....#######',
];

const stride = [
  '...#aaaan#naaau#',
  '...#uaann#nnaaaB#',
  '...#vaann##nnaaau#',
  '...#uanan#.#nnauB#',
  '....#uaan#..#naaB#',
  '....#uaan#...#nn#',
  '....#aaan#...#aB#',
  '....#####.....##',
  '...#vuaan#',
  '...#######',
];

const caseArt = [
  '....#L##u#',
  '....#L##u#',
  '.########',
  '#vLLuuuuB#',
  '#uaaaaaau#',
  '#nnnllnnn#',
  '#uanhhnna#',
  '#uannnnna#',
  '#naaaaaau#',
  '.########',
];

const pistol = [
  '..###',
  '..#M#',
  '.#uBB#',
  '#uLWWB#',
  '#uaCMC#',
  '#uaBMB#',
  '#uaBMB#',
  '#uaauB#',
  '.#LLBu#',
  '..#stt#',
  '##sttfl#',
  '#Bsttft#',
  '#uLWWL#',
  '#aaauB#',
  '#nauB#',
  '.####',
];

const muzzleFlash = ['...M', '...W', '.M.W.M', '..MWM', 'MCWWWCM', '..MWM', '...W'];

function stamp(ctx, art, x, y, flip = false) {
  art.forEach((row, i) => {
    for (let j = 0; j < row.length; j++) {
      const color = palette[row[j]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x + (flip ? -j : j), y + i, 1, 1);
    }
  });
}

const frames = new Map();

function frame(step, kick, flash, breeze) {
  const key = [step, kick, flash, breeze].join('/');
  if (frames.has(key)) return frames.get(key);
  const image = document.createElement('canvas');
  image.width = 32;
  image.height = 36;
  const ctx = image.getContext('2d');
  ctx.translate(0, 4);
  const bob = step ? 1 : 0;
  stamp(ctx, step ? stride : stance, step < 0 ? 24 : 6, 22, step < 0);
  stamp(ctx, caseArt, step > 0 ? 1 : 0, 22 - bob);
  stamp(ctx, jacket, 6, 12 + bob);
  stamp(ctx, head, 6, bob);
  stamp(ctx, pistol, 20, 4 + kick + bob);
  if (flash) stamp(ctx, muzzleFlash, 20, -3 + kick + bob);
  if (breeze) stamp(ctx, ['aRR', 'nrr'], 14, 20 + bob);
  frames.set(key, image);
  return image;
}

export function drawConsultant(ctx, x, y, height, time, vx, recoil) {
  const phase = Math.floor(time * 13) % 4;
  const step = vx && phase % 2 ? Math.sign(vx) * (2 - phase) : 0;
  const kick = Math.round(recoil * 2);
  const sprite = frame(step, kick, recoil > 0.6, Math.sin(time * 4) > 0);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, x - height / 2, y - (height * 36) / 32, height, (height * 36) / 32);
  ctx.restore();
}
