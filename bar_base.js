/* ---------- BUSY Bar 72x16 ---------- */
const W = 72,
  H = 16,
  S = 10,
  bar = $('bar'),
  bc = bar.getContext('2d');
bar.width = W * S;
bar.height = H * S;
const buf = new Float32Array(W * H * 3);
let CL = 0,
  CR = W;
function px(x, y, c, a = 1) {
  x = Math.floor(x);
  y = Math.floor(y);
  if (x < CL || x >= CR || y < 0 || y >= H || x < 0 || x >= W || a <= 0) return;
  a = Math.min(1, a);
  const i = (y * W + x) * 3;
  buf[i] += (c[0] - buf[i]) * a;
  buf[i + 1] += (c[1] - buf[i + 1]) * a;
  buf[i + 2] += (c[2] - buf[i + 2]) * a;
}
/* aléa propre à la barre : il ne touche jamais G.rng, la simulation reste donc la même quel que soit l'affichage */
let barRng = 0x9e3779b9;
const barRnd = () => {
  barRng = (barRng + 0x6d2b79f5) | 0;
  let t = barRng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const barPick = a => a[Math.floor(barRnd() * a.length)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const dim = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const F3 = {
  A: [2, 5, 7, 5, 5],
  B: [6, 5, 6, 5, 6],
  C: [3, 4, 4, 4, 3],
  D: [6, 5, 5, 5, 6],
  E: [7, 4, 6, 4, 7],
  F: [7, 4, 6, 4, 4],
  G: [3, 4, 5, 5, 3],
  H: [5, 5, 7, 5, 5],
  I: [7, 2, 2, 2, 7],
  J: [1, 1, 1, 5, 2],
  K: [5, 5, 6, 5, 5],
  L: [4, 4, 4, 4, 7],
  M: [5, 7, 7, 5, 5],
  N: [6, 5, 5, 5, 5],
  O: [2, 5, 5, 5, 2],
  P: [6, 5, 6, 4, 4],
  Q: [2, 5, 5, 6, 3],
  R: [6, 5, 6, 5, 5],
  S: [3, 4, 2, 1, 6],
  T: [7, 2, 2, 2, 2],
  U: [5, 5, 5, 5, 7],
  V: [5, 5, 5, 5, 2],
  W: [5, 5, 7, 7, 5],
  Y: [5, 5, 2, 2, 2],
  Z: [7, 1, 2, 4, 7],
  0: [7, 5, 5, 5, 7],
  1: [2, 6, 2, 2, 7],
  2: [6, 1, 2, 4, 7],
  3: [6, 1, 2, 1, 6],
  4: [5, 5, 7, 1, 1],
  5: [7, 4, 6, 1, 6],
  6: [3, 4, 7, 5, 7],
  7: [7, 1, 1, 2, 2],
  8: [7, 5, 7, 5, 7],
  9: [7, 5, 7, 1, 6],
  ' ': [0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 2],
  ',': [0, 0, 0, 2, 4],
  ':': [0, 2, 0, 2, 0],
  '!': [2, 2, 2, 0, 2],
  '?': [6, 1, 2, 0, 2],
  '-': [0, 0, 7, 0, 0],
  '+': [0, 2, 7, 2, 0],
  '/': [1, 1, 2, 4, 4],
  '>': [4, 2, 1, 2, 4],
  '(': [1, 2, 2, 2, 1],
  ')': [4, 2, 2, 2, 4],
  "'": [2, 2, 0, 0, 0],
  '%': [5, 1, 2, 4, 5],
  '#': [5, 7, 5, 7, 5],
  '<': [1, 2, 4, 2, 1],
  X: [5, 5, 2, 5, 5],
};
const F5 = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 17, 25, 21, 19, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14],
  1: [4, 12, 4, 4, 4, 4, 14],
  2: [14, 17, 1, 2, 4, 8, 31],
  3: [31, 2, 4, 2, 1, 17, 14],
  4: [2, 6, 10, 18, 31, 2, 2],
  5: [31, 16, 30, 1, 1, 17, 14],
  6: [6, 8, 16, 30, 17, 17, 14],
  7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 2, 12],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 12, 12],
  ',': [0, 0, 0, 0, 12, 4, 8],
  ':': [0, 12, 12, 0, 12, 12, 0],
  '!': [4, 4, 4, 4, 4, 0, 4],
  '?': [14, 17, 1, 2, 4, 0, 4],
  '-': [0, 0, 0, 31, 0, 0, 0],
  '+': [0, 4, 4, 31, 4, 4, 0],
  '%': [24, 25, 2, 4, 8, 19, 3],
  '/': [0, 1, 2, 4, 8, 16, 0],
  "'": [4, 4, 8, 0, 0, 0, 0],
  '#': [10, 10, 31, 10, 31, 10, 10],
  '>': [8, 4, 2, 1, 2, 4, 8],
  '<': [2, 4, 8, 16, 8, 4, 2],
};
const norm = s =>
  String(s)
    .replace(/œ/g, 'oe')
    .replace(/Œ/g, 'OE')
    .replace(/’/g, "'")
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase();
function txt(x, y, s, col, a = 1) {
  for (const ch of norm(s)) {
    const g = F3[ch] || F3['?'];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r] & (4 >> c)) px(x + c, y + r, col, a);
    x += 4;
  }
  return x;
}
function big(x, y, s, col, a = 1) {
  for (const ch of norm(s)) {
    const g = F5[ch] || F5['?'];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r] & (16 >> c)) px(x + c, y + r, col, a);
    x += 6;
  }
  return x;
}
const bigW = s => norm(s).length * 6 - 1,
  smW = s => norm(s).length * 4 - 1;
function spr(x, y, rows, pal, a = 1, sc = 1) {
  rows.forEach((r, j) => {
    for (let i = 0; i < r.length; i++) {
      const c = pal[r[i]];
      if (!c) continue;
      for (let u = 0; u < sc; u++) for (let v = 0; v < sc; v++) px(x + i * sc + u, y + j * sc + v, c, a);
    }
  });
}
const flip = rows => rows.map(r => [...r].reverse().join(''));
function disc(cx, cy, r, col, lit = 1, a = 1) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const dx = x - cx,
        dy = y - cy,
        d2 = dx * dx + dy * dy;
      if (d2 <= r * r + 0.3) {
        const sh = clamp(0.62 - 0.38 * (dx / r) - 0.28 * (dy / r), 0.12, 1) * lit,
          edge = d2 > (r - 1) * (r - 1) ? 0.8 : 1;
        px(x, y, dim(col, sh * edge), a);
      }
    }
}
function ring(cx, cy, r, col, a = 1) {
  const n = Math.max(12, Math.round(r * 7));
  for (let i = 0; i < n; i++) {
    const q = (i / n) * Math.PI * 2;
    px(cx + Math.cos(q) * r, cy + Math.sin(q) * r * 0.9, col, a);
  }
}
const SHIP = ['...aa....', 'eaabbaa..', 'eabbbbwaa', 'eaabbaa..', '...aa....'];
const COLON = ['.aa..', 'eaaaw', '.aa..'];
const EMB = {
  joueur: ['..a..', '.aaa.', 'aaaaa', '.a.a.', 'a...a'],
  xeno: ['a...a', 'aa.aa', 'aaaaa', '.aaa.', '..a..'],
  marchand: ['..a..', '.aaa.', 'aa.aa', '.aaa.', '..a..'],
  mystique: ['.aaa.', 'a...a', 'a.a.a', 'a...a', '.aaa.'],
  pirate: ['.aaa.', 'a.a.a', 'aaaaa', '.a.a.', '.....'],
  essaim: ['a.a.a', '.aaa.', 'aaaaa', '.aaa.', 'a.a.a'],
};
const ICO = {
  metal: ['..aaa..', '.aaaaa.', 'aab.baa', 'aa...aa', 'aab.baa', '.aaaaa.', '..aaa..'],
  energie: ['...aaa.', '..aaa..', '.aaa...', 'aaaaaa.', '...aaa.', '..aaa..', '.aa....'],
  vivres: ['.....aa', '...aaaa', '..aaaaa', '.aaaab.', '.aaab..', '.ab....', 'a......'],
  science: ['..aaa..', '...a...', '...a...', '..aba..', '.abbba.', 'abbbbba', '.aaaaa.'],
  flotte: ['...a...', '..aaa..', '..awa..', '.aaaaa.', 'aaaaaaa', 'a.aaa.a', '...b...'],
  alerte: ['...a...', '..aaa..', '..aba..', '.aabaa.', '.aaaaa.', 'aaabaaa', 'aaaaaaa'],
  epee: ['a.....a', '.a...a.', '..a.a..', '...a...', '..a.a..', '.b...b.', 'b.....b'],
  oeil: ['.......', '..aaa..', '.a.w.a.', 'a.www.a', '.a.w.a.', '..aaa..', '.......'],
  couronne: ['.......', 'a..a..a', 'aa.a.aa', 'aaaaaaa', 'abababa', 'aaaaaaa', '.......'],
  planete: ['..aaa..', '.aaaaa.', 'bbbbbbb', '.aaaaa.', '..aaa..', '.......', '.......'],
};
const icon = (k, x, y, col, a = 1) => spr(x, y, ICO[k], { a: col, b: dim(col, 0.45), w: [255, 255, 255] }, a);
const emb = (e, x, y, sc = 1, a = 1) => spr(x, y, EMB[e.p] || EMB.joueur, { a: e.col }, a, sc);
const fmtS = n => (Math.abs(n) >= 10000 ? Math.round(n / 1000) + 'K' : '' + Math.round(n));
/* fond étoilé partagé */
const STARF = [];
for (let i = 0; i < 46; i++)
  STARF.push({
    x: Math.random() * W,
    y: Math.floor(Math.random() * H),
    z: [0.25, 0.5, 1][i % 3],
    b: Math.random(),
  });
function stars(sp, a = 1, dt = 0) {
  for (const s of STARF) {
    s.x -= sp * s.z * dt;
    if (s.x < 0) {
      s.x += W;
      s.y = Math.floor(Math.random() * H);
    }
    const tw = 0.55 + 0.45 * Math.sin(tt * 2 + s.b * 20);
    px(s.x, s.y, [200, 215, 255], (0.12 + 0.5 * s.z) * tw * a);
  }
}
function titleCard(t, title, tc, sub, sc) {
  const k = clamp(t / 0.3, 0, 1),
    e = 1 - Math.pow(1 - k, 3),
    bw = bigW(title);
  big(Math.round((W - bw) / 2 + (1 - e) * 30), 1, title, tc, e);
  const s = norm(sub),
    sw = smW(s);
  if (sw <= W - 2) txt(Math.round((W - sw) / 2), 10, s, sc, clamp((t - 0.25) / 0.3, 0, 1));
  else txt(Math.round(2 - Math.max(0, (t - 0.5) * 20)), 10, s, sc);
}
