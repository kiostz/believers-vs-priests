/* Believers vs Priests: pixel art engine, people, scenes and icons.
 * Everything is drawn in code, so there are no image files to load.
 * Works as a plain <script> (window.Art) and in Node for test renders.            */
(function (root) {
'use strict';

/* ------------------------------------------------------------------ colour */
const cache = {};
const rgb = c => cache[c] || (cache[c] = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
const toHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };

/* ramps run dark to light */
const R = {
  cream:   ['#4d3a3c', '#87705f', '#bfa37c', '#e6d1a2', '#fbefca'],
  linen:   ['#3f3440', '#6f6266', '#a39584', '#cfc3a4', '#efe6c8'],
  maroon:  ['#2a0d1c', '#521826', '#80292e', '#ab4a3b', '#d07a55'],
  brown:   ['#24131b', '#442820', '#6b432d', '#956640', '#c0905c'],
  umber:   ['#1b1018', '#33201f', '#50352a', '#74513a', '#9c7750'],
  olive:   ['#1f2420', '#3a422c', '#5d663c', '#868b52', '#b3b379'],
  blue:    ['#101a3e', '#1c3467', '#2c5794', '#4a83bb', '#84b6dc'],
  teal:    ['#0e2832', '#184850', '#2a6e70', '#4e9890', '#8cc6b2'],
  crimson: ['#2c0818', '#5b1022', '#8e1c2c', '#c03a3a', '#e56c55'],
  black:   ['#0b0913', '#171420', '#272231', '#3b3445', '#574e60'],
  violet:  ['#1e1530', '#382650', '#583f77', '#7f609e', '#ae90c4'],
  ochre:   ['#38200f', '#6a3f1a', '#9f6926', '#cf9a40', '#efcb76'],
  rose:    ['#381826', '#692f3e', '#9c5258', '#ca8078', '#ecb4a0'],
  grey:    ['#262534', '#474556', '#716e7b', '#a19da3', '#d2cdc7'],
  gold:    ['#4a2510', '#8a5016', '#c98a24', '#f2c044', '#ffe994'],
  sand:    ['#3c2c2e', '#6f5445', '#a4835f', '#d1b17f', '#f0dcac'],
  stone:   ['#2b2331', '#4d4048', '#7a6862', '#a8937c', '#d3bf9b'],
  wood:    ['#1c1016', '#38211c', '#583626', '#7c5034', '#a57449'],
  leaf:    ['#0f1d1c', '#1d3626', '#32552f', '#56793a', '#8ea553'],
  clay:    ['#331713', '#63301f', '#98512e', '#c67c48', '#eab27a'],
  smoke:   ['#241e30', '#3f3850', '#665e76', '#9890a2', '#cfc9cd'],
};
const SKIN = {
  olive: ['#4a221f', '#834a35', '#b67650', '#dba172', '#f3c898'],
  tan:   ['#3f1b1a', '#73392a', '#a3613f', '#c98a5a', '#e6b181'],
  deep:  ['#2a1216', '#522722', '#7b4231', '#a36144', '#c5855c'],
  fair:  ['#5a2b28', '#9a5c47', '#cb8e69', '#ecb98d', '#fcdcb4'],
};
const HAIR = {
  black:  ['#0d0912', '#1c141e', '#2f2329', '#463437', '#665049'],
  brown:  ['#170c10', '#301a18', '#4e2d22', '#70452f', '#996642'],
  chestnut: ['#1e0d0e', '#421f17', '#693521', '#91522f', '#bd7c49'],
  grey:   ['#33313d', '#595663', '#85828c', '#b3b0b3', '#dedad5'],
  white:  ['#5d5a68', '#8f8c96', '#bfbcbf', '#e4e0d9', '#fbf8ee'],
};
const INK = '#140d1a', PUPIL = '#1a0f18', EYEWHITE = '#f3e8d6', MOUTH = '#6e2a2c';

/* ------------------------------------------------------------------ helpers */
const rng = seed => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const dith = (x, y) => BAYER[((y & 3) << 2) | (x & 3)];
const pick = (ramp, t) => ramp[clamp(Math.floor(t * ramp.length), 0, ramp.length - 1)];

/* ------------------------------------------------------------------ pixel buffer */
class Buf {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
  p(x, y, c) { x |= 0; y |= 0; if (c == null || x < 0 || y < 0 || x >= this.w || y >= this.h) return; const v = rgb(c), i = (y * this.w + x) * 4; this.d[i] = v[0]; this.d[i + 1] = v[1]; this.d[i + 2] = v[2]; this.d[i + 3] = 255; }
  has(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[(y * this.w + x) * 4 + 3] > 0; }
  get(x, y) { const i = (y * this.w + x) * 4; return toHex(this.d[i], this.d[i + 1], this.d[i + 2]); }
  clr(x, y) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[(y * this.w + x) * 4 + 3] = 0; }
  /* blend toward a colour */
  b(x, y, c, a) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const v = rgb(c), i = (y * this.w + x) * 4; if (!this.d[i + 3]) return; this.d[i] += (v[0] - this.d[i]) * a; this.d[i + 1] += (v[1] - this.d[i + 1]) * a; this.d[i + 2] += (v[2] - this.d[i + 2]) * a; }
  add(x, y, c, a) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const v = rgb(c), i = (y * this.w + x) * 4; this.d[i] += v[0] * a; this.d[i + 1] += v[1] * a; this.d[i + 2] += v[2] * a; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, typeof c === 'function' ? c(x + i, y + j) : c); return this; }
  line(x0, y0, x1, y1, c) { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (;;) { this.p(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } return this; }
  /* filled ellipse; c may be a colour or (nx, ny, x, y) => colour */
  ell(cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const nx = (x + .5 - cx) / rx, ny = (y + .5 - cy) / ry; if (nx * nx + ny * ny <= 1) this.p(x, y, typeof c === 'function' ? c(nx, ny, x, y) : c); } return this; }
  poly(pts, c) { const ys = pts.map(p => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys)); for (let y = y0; y <= y1; y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], yc = y + .5; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) { const l = xs[k], r = xs[k + 1]; for (let x = Math.round(l); x < Math.round(r); x++) this.p(x, y, typeof c === 'function' ? c(x, y, (x + .5 - l) / (r - l)) : c); } } return this; }
  /* tapered limb with round shading; lit from upper left */
  limb(x0, y0, x1, y1, r0, r1, ramp, bias = 0) { const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, L = Math.sqrt(L2), rm = Math.max(r0, r1) + 1; for (let y = Math.floor(Math.min(y0, y1) - rm); y <= Math.max(y0, y1) + rm; y++) for (let x = Math.floor(Math.min(x0, x1) - rm); x <= Math.max(x0, x1) + rm; x++) { const px = x + .5 - x0, py = y + .5 - y0, t = clamp((px * dx + py * dy) / L2, 0, 1), qx = px - dx * t, qy = py - dy * t, d = Math.sqrt(qx * qx + qy * qy), r = lerp(r0, r1, t); if (d <= r) { const n = (-qx * .6 - qy * .8) / r; this.p(x, y, pick(ramp, .5 + n * .42 + bias)); } } return this; }
  /* draw a map of characters through a palette */
  map(x, y, rows, pal, flip) { for (let j = 0; j < rows.length; j++) { const row = rows[j], n = row.length; for (let i = 0; i < n; i++) { const c = pal[row[i]]; if (c) this.p(x + (flip ? n - 1 - i : i), y + j, c); } } return this; }
  blit(s, x, y, o = {}) { x |= 0; y |= 0; const sx = o.sx || 0, sy = o.sy || 0, sw = o.sw || s.w, sh = o.sh || s.h; for (let j = 0; j < sh; j++) { const ty = y + j; if (ty < 0 || ty >= this.h) continue; for (let i = 0; i < sw; i++) { const tx = x + (o.flip ? sw - 1 - i : i); if (tx < 0 || tx >= this.w) continue; const k = ((sy + j) * s.w + sx + i) * 4; if (s.d[k + 3]) { const q = (ty * this.w + tx) * 4; this.d[q] = s.d[k]; this.d[q + 1] = s.d[k + 1]; this.d[q + 2] = s.d[k + 2]; this.d[q + 3] = 255; } } } return this; }
  copy() { const b = new Buf(this.w, this.h); b.d.set(this.d); return b; }
  /* outline outside the shape. col: colour or null to use a darkened neighbour */
  outline(col, diag) { const add = []; const N = diag ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]]; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.has(x, y)) for (const [a, b] of N) if (this.has(x + a, y + b)) { add.push([x, y, col || mix(this.get(x + a, y + b), INK, .72)]); break; } for (const [x, y, c] of add) this.p(x, y, c); return this; }
  /* brighten the edge that faces a light */
  rim(dx, dy, c, a, depth = 1) { const src = this.copy(); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (src.has(x, y)) for (let k = 1; k <= depth; k++) { const e = !src.has(x + dx * k, y) && dx, f = !src.has(x, y + dy * k) && dy; if (e || f) { this.b(x, y, c, a * (k === 1 ? 1 : .5)); break; } } return this; }
  tint(c, a) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) this.b(x, y, c, a); return this; }
  /* multiply by ambient light plus coloured point lights, stepped and dithered */
  light(amb, lights = [], steps = 7) {
    const A = rgb(amb).map(v => v / 255), Ls = lights.map(l => ({ ...l, v: rgb(l.c).map(q => q / 255) })), d = this.d, w = this.w;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (!d[i + 3]) continue; let r = A[0], g = A[1], b = A[2]; for (const l of Ls) { const dx = (x - l.x) / l.r, dy = (y - l.y) / (l.ry || l.r), q = 1 - Math.sqrt(dx * dx + dy * dy); if (q <= 0) continue; const s = (l.i || 1) * Math.floor(q * steps + dith(x, y)) / steps; r += l.v[0] * s; g += l.v[1] * s; b += l.v[2] * s; } d[i] *= r; d[i + 1] *= g; d[i + 2] *= b; }
    return this;
  }
  canvas(c) { c = c || document.createElement('canvas'); if (c.width !== this.w) c.width = this.w; if (c.height !== this.h) c.height = this.h; const x = c.getContext('2d'); x.putImageData(new ImageData(this.d, this.w, this.h), 0, 0); return c; }
}

/* draw something on its own layer, outline it, and stamp it */
function part(buf, draw, ink) { const t = new Buf(buf.w, buf.h); draw(t); t.outline(ink || null); buf.blit(t, 0, 0); }

/* ------------------------------------------------------------------ heads
 * 16 wide. 0-4 skin, a-e hair, A-E head cloth, F-J second cloth, u-y gold,
 * o pupil, i eye white, m mouth, r gem, . clear. Row 16 is where the chin meets the neck. */
const HEAD = {
  short: [
    '.....bbbbbb.....',
    '...bbccccccbb...',
    '..bccddcccccbb..',
    '.bccdeddccccccb.',
    '.bcddddcccccccb.',
    '.bcccccbccbccbb.',
    '.bcbb4bb3bb3bcb.',
    '.bb344444333322b',
    '.b342214412232b.',
    '.233io4433oi321.',
    '.1234o4443o3221.',
    '..233444233321..',
    '..b3bbbbbbbb2b..',
    '..bbbc2mm2cbbb..',
    '...bbccccbbba...',
    '....bbccbbba....',
    '......bbba......',
  ],
  curly: [
    '....bb.bbb.b....',
    '..bbccbcccbcbb..',
    '.bccdcccdccccbb.',
    '.bcdcbccdcbccccb',
    'bccccccbccccbccb',
    'bcdcbcccbccbcccb',
    '.bcbb3bbb3bb3cb.',
    '.bbb444443333bb.',
    '.b342214412232b.',
    '.233io4433oi321.',
    '.1234o4443o3221.',
    '..23344423332...',
    '..a3333443322a..',
    '...a33mmm332a...',
    '....aab3bbaa....',
    '......aaaa......',
    '................',
  ],
  wavy: [
    '......bbbbb.....',
    '....bbcccccbb...',
    '...bccddccbccb..',
    '..bccdeedcbcccb.',
    '..bcdeddccbbccb.',
    '.bccddccb3bbcccb',
    '.bcdccb4433bbccb',
    '.bcdcb444433bbcb',
    '.bccb22144122bcb',
    'bccb3io4433oi2cb',
    'bcdc34o4443o32cb',
    'bccc3344423322cb',
    'bcdcbb3bbbbb2bcb',
    '.bccbbb2mm2bbccb',
    'bccdbbbccbbbabcb',
    'bcdccbbbcbbaccb.',
    '.bccb.bbbba.bcb.',
    '..bb........bb..',
  ],
  elder: [
    '.....23444......',
    '...3344444433...',
    '..344444444332..',
    '.c3444444433332.',
    '.d3444443333332c',
    'cdd4333333332dc.',
    'cde3443334332edc',
    'cdd34444443332dc',
    'bde4ddd44ddd3dcb',
    'cd33io4433oi32db',
    'bdd34o4443o32ddb',
    '.cd3344423332dc.',
    '.cddeeeeeeedddb.',
    '.bdeede2m2deedb.',
    '..deeeeddeeeddb.',
    '..cdeeedeeeddcb.',
    '..bdeedeeedddb..',
    '...cdeeedeedcb..',
    '...bdededeedb...',
    '....cdedeedb....',
    '.....cdedcb.....',
    '......cdcb......',
    '.......cb.......',
  ],
  mane: [
    '.....bbcccbb....',
    '...bbccdccccbb..',
    '..bccdedccdcccb.',
    '.bccdedccddccccb',
    '.bcdedccdedcccbb',
    'bccddccbbddccccb',
    'bcdecb3443bbccdb',
    'bcddcb444433bdcb',
    'bcdcbbb433bbbccb',
    'bcdb3io4433oi2cb',
    'bcdb34o4443o32cb',
    'bccdb344423322cb',
    'bcdcbb3bbbb2bccb',
    'bcdcbbc2mm2bbdcb',
    'bccdcbbccbbbccdb',
    'bcdccbbbbbbaccdb',
    '.bcdccbbbbacccb.',
    '.bccdcb..abccdb.',
    '..bccb....bccb..',
    '...bb......bb...',
  ],
  scarf: [
    '.....CCCCCC.....',
    '...CCDDDDDCCB...',
    '..CDDEEDDDDCCB..',
    '.CDDEEDDDDCCCCB.',
    '.CDEEDDCCCCCCCB.',
    '.CDDCbbbbbbbCCB.',
    '.CDCbb4433bbaCB.',
    '.CDb4444433332B.',
    '.CD4221441222CB.',
    '.CD3io4433oi2BB.',
    '.CD34o4443o32BB.',
    '.CDD344423322BB.',
    '.CDDD34mm332CBB.',
    '..CDDD3333CCBB..',
    '..CDDDDCCCCCBB..',
    '.CDDEDDDCCCCCBB.',
    'CDDEDDDCCCCCCCBB',
    'CDDDDDCCCCCCCBBB',
    '.CDDDCCCCCCCBBB.',
  ],
  hood: [
    '......BBBB......',
    '....BBCCCCBB....',
    '...BCCDDCCCBB...',
    '..BCDDDCCCCCBB..',
    '.BCDDCCCCCCCCBB.',
    '.BCDCBAAAAABCBB.',
    '.BCCBA23332ABBBA',
    'BCDCA3443332ABBA',
    'BCDBA1113111ABBA',
    'BCDBA3o433o2ABBA',
    'BCCBA3443332ABBA',
    'BCDBAc344332ABBA',
    'BCDBAcdddddcABBA',
    'BCCCBcdbbbdcBBBA',
    '.BCCBAcdddcABBA.',
    '.BCDCBAcccABBBA.',
    'BCDDCCBAABBBBBBA',
    'BCDCCCCBBBBBBBAA',
    '.BCCCCBBBBBBBAA.',
  ],
  turban: [
    '.....CCDDCC.....',
    '...CDDEEDDCCB...',
    '..CDEEDDCDDCCB..',
    '.CDEDDCDDDCCCBB.',
    '.CDDCDDDCCDDCBB.',
    '.BCDDDCCDDCCBBA.',
    '.ABCCDDDCCBBBAA.',
    '..b3444443332b..',
    '..342214412232..',
    '.233io4433oi321.',
    '.1234o4443o3221.',
    '..23344423332...',
    '..b3cbbbbbbc2b..',
    '..bcbc2mm2cbcb..',
    '...bccccccbbb...',
    '....bcccbbba....',
    '.....bbbba......',
  ],
  braid: [
    '.....bbbbbb.....',
    '...bbccdccbbb...',
    '..bccdedcbccbb..',
    '.bccdedccbcccbb.',
    '.bcdedccbbbcccb.',
    '.bcddccb33bbccb.',
    '.bccb344433bbcb.',
    '.bcb444443333cb.',
    '.bc4221441222cb.',
    '.bc3io4433oi2cb.',
    '.bc34o4443o32cb.',
    '.bcb344423322cb.',
    '..cb334mm332bcb.',
    '..bcb333332bccb.',
    '...cb..22..bdcb.',
    '...b.......bcb..',
    '...........bdcb.',
    '...........bccb.',
    '............bb..',
  ],
};

/* heads that belong to one role */
Object.assign(HEAD, {
  highpriest: [
    '.....CDDDCB.....',
    '...CCDEEDDCCB...',
    '..CDDEEDDDDCCB..',
    '..CDEEDDCCDDCB..',
    '..BDDDCCDDDCBB..',
    '.vwxyxxxxxxwwvu.',
    '.vwxrxxrrxxrwvu.',
    'Buvwwxwwwwwwvuu.',
    'BCw4bbb44bbb3wCB',
    'BCw3io4433oi2wCB',
    'BCw34o4443o32wCB',
    'BCw3344423322wCB',
    'BCwceeeeeeeddwCB',
    'BCwdee2mm2eedwCB',
    'BCwdeemmmmeddwCB',
    'BCCwdeedeeddwCCB',
    'BCCwceeedeedcwCB',
    'BCCCwceedeecwCCB',
    'BCCCCwceedcwCCCB',
    '.BCCCCwcecwCCCB.',
    '..BCCCCwcwCCCB..',
  ],
  judas: [
    '.....bb.bbb.....',
    '...bbccbcccbb...',
    '..bccdcccbcccb..',
    '.bcddcbccdcbccb.',
    '.bcdcbccdccbbcb.',
    'bccdcbcccbccbccb',
    'bcdcbbcb3bccbbcb',
    'bccbb3b443bcb3cb',
    '.bcbbbb44bbbb2b.',
    '.bcb3io443io32b.',
    '.bb233o4433o21b.',
    '..b23344233221..',
    '..bbbbbbbbbbbb..',
    '..bbbb2mm2bbbb..',
    '...bbccbbcbbb...',
    '....bbccbbbb....',
    '.....bbbbb......',
  ],
  crone: [
    '......BBBB......',
    '....BBCCCCBB....',
    '...BCCDDCCCBB...',
    '..BCDDCCCCCCBB..',
    '.BCDDCCBBBCCCBA.',
    '.BCDCBddccbBCBA.',
    '.BCCBdcd3cccbBA.',
    'BCDCdd344332cBBA',
    'BCDBd22144122BBA',
    'BCDBdio4433oi2BA',
    'BCDBd3o4443o32BA',
    'BCDBc134422331BA',
    'BCCBd334mm332cBA',
    '.BCCBd23mm32cBBA',
    '.BCDCBc2332cBBA.',
    'BCDDCCBc22cBBBBA',
    'BCDCCCCBBBBBBBAA',
    '.BCCCCBBBBBBBAA.',
  ],
  nico: [
    '....HIIIIHHG....',
    '..HIIJJIIIHHHG..',
    '.HIJJIIIIHHHHGG.',
    '.HIJCCCCCCCCHGG.',
    'HIJCCDDDDCCCBHGG',
    'HIICDDDDDCCCBHGG',
    'HIIBCCCCCCCBBHGG',
    'HIb3444443333HGG',
    'HI44ddd44ddd3HGG',
    'HI33io4433oi2HGG',
    'HI343o4443o32HGG',
    'HII3444233322HGG',
    'HIIcddddddddcHGG',
    'HIIddd2mm2ddcHGG',
    'HIIHdeedddddHHGG',
    'HIIHcdeedddcHHGG',
    'GIIIHcddddcHHHGG',
    'HIIIHHcddcHHHGGG',
  ],
  lookup: [
    '....bb.bbb.b....',
    '..bbccbcccbcbb..',
    '.bccdcccdccccbb.',
    '.bcdcbccdcbccccb',
    '.bcbb3bbb3bb3cb.',
    '.b344444444433b.',
    '.b324224422423b.',
    '.234io444oi3321.',
    '.2344i444i33221.',
    '.13444444333321.',
    '..2344423333221.',
    '..a2344433322a..',
    '..aa334mm332aa..',
    '..aaa3mmmm3aaa..',
    '...aaaaaaaaaa...',
    '....2aaaaaa1....',
    '.....233221.....',
  ],
  hide: [
    '......bbbb......',
    '...bbccccbbb....',
    '..bccddccccbbb..',
    '.bccdddccccccbb.',
    '.bcdddcccccccbb.',
    '.bcdddccbccccbb.',
    '.33cddccbbcccbb.',
    '2343cddccbccbbb.',
    '2332ccdccbbccbb.',
    '.222bccdccbccbb.',
    '..1bbccdccbccbb.',
    '...bbcccdccbcbb.',
    '....bbccdccbbbb.',
    '....bbcccdcbcbb.',
    '.....bbcccdcbbb.',
    '......bbcccbbb..',
    '.......bbbbb....',
  ],
});
const CROWN = ['.y...y...y...x.', '.xy.xyx.xyx.xw.', '.xyxywxrxyxwxv.', '.vwxxwwwwwwwvu.', '..uvvvvvvvvvu..'];

/* ------------------------------------------------------------------ people */
const FLAME = [
  ['..O..', '..Y..', '.OYO.', '.YWY.', '.YWY.', '.OWO.', '..O..'],
  ['.....', '.O...', '.OY..', '.YYO.', '.YWYO', '.OWY.', '..O..'],
  ['...O.', '..O..', '.OYO.', '.YWY.', 'OYWY.', '.OWO.', '..O..'],
  ['.....', '...O.', '..YO.', '.OYY.', 'OYWY.', '.YWO.', '..O..'],
];
const FIRE = { W: '#fffbe0', Y: '#ffdc62', O: '#f7972a', D: '#cf4a1c' };
function flame(b, x, y, f = 0) { b.map(x - 2, y - 6, FLAME[f & 3], FIRE); }
const LAMP = ['ECCCCCD.', 'BDCCCBAD', '.ABBBA..'];
function lamp(b, x, y, f, lit = true) { b.map(x - 4, y, LAMP, { A: R.clay[0], B: R.clay[1], C: R.clay[2], D: R.clay[3], E: R.clay[4] }); if (lit) flame(b, x, y - 1, f); }

function headPal(o) {
  const p = { o: PUPIL, i: EYEWHITE, m: MOUTH, r: '#b3202e' };
  SKIN[o.skin || 'olive'].forEach((c, i) => p[i] = c);
  HAIR[o.hair || 'black'].forEach((c, i) => p['abcde'[i]] = c);
  R[o.wrap || 'cream'].forEach((c, i) => p['ABCDE'[i]] = c);
  R[o.wrap2 || o.wrap || 'cream'].forEach((c, i) => p['FGHIJ'[i]] = c);
  R.gold.forEach((c, i) => p['uvwxy'[i]] = c);
  if (o.asleep) p.o = '#24101a';
  return p;
}
function headRows(o) {
  let rows = HEAD[o.head];
  if (o.asleep) { // closed eyes: skin where the eye was open, then a lash line three pixels wide
    let seen = 0;
    rows = rows.map(r => { if (!/o/.test(r)) return r; seen++; const c = [...r]; if (seen === 1) return c.map((q, i) => q === 'o' || q === 'i' ? (i < 8 ? '3' : '2') : q).join(''); const at = c.flatMap((q, i) => q === 'o' ? [i] : []); for (const i of at) for (const k of [i - 1, i, i + 1]) c[k] = 'o'; return c.join(''); });
  }
  return rows;
}

/* cloth that hangs from the shoulders. prof: list of [v, halfWidth] */
function cloth(b, cx, y0, y1, ramp, prof, o = {}) {
  const seed = o.seed || 0, bias = o.bias || 0;
  for (let y = y0; y <= y1; y++) {
    const v = (y - y0) / (y1 - y0);
    let k = 0; while (k < prof.length - 2 && v > prof[k + 1][0]) k++;
    const hw = lerp(prof[k][1], prof[k + 1][1], clamp((v - prof[k][0]) / (prof[k + 1][0] - prof[k][0]), 0, 1));
    const c = cx + (o.lean || 0) * (1 - v);
    for (let x = Math.round(c - hw); x < Math.round(c + hw); x++) {
      const n = (x + .5 - c) / hw;
      if (o.keep && !o.keep(n, v)) continue;
      const fold = Math.sin(n * 5.4 + seed + Math.sin(v * 3 + seed) * .6) * (.05 + .2 * v);
      const t = .64 + bias - .28 * n - .22 * n * n * n * n + fold - (v < .08 ? .16 : 0) - (v > .96 ? .14 : 0);
      b.p(x, y, pick(ramp, t));
    }
  }
}
function hand(b, x, y, skin, flip) { const s = SKIN[skin]; b.map(x - 1, y - 1, flip ? ['.34', '233', '12.'] : ['43.', '332', '.21'], s); }

/* One person on a 56 x 62 sheet: feet at y 58, centre x 28.
 * head, skin, hair, wrap (head cloth), robe, mantle, sash, strap, pose, bare (arms), kneel, asleep, lit, f (flame frame) */
const PW = 56, PH = 62;
function person(o) {
  const b = new Buf(PW, PH), cx = 28, skin = o.skin || 'olive';
  const robeR = R[o.robe || 'cream'], outer = o.mantle ? R[o.mantle] : robeR, armR = o.bare ? SKIN[skin] : (o.sleeve ? R[o.sleeve] : outer);
  const top = 23, hem = o.kneel ? 50 : 57, dy = o.kneel ? 6 : 0, seed = o.seed || 0;
  const Y = v => v + dy;
  const prof = o.kneel ? [[0, 4], [.12, 7.5], [.45, 7], [.8, 11], [1, 13]] : [[0, 4], [.09, 7.5], [.3, 7.6], [.42, 7], [1, o.hem || 9.5]];
  // feet
  if (!o.kneel) part(b, t => { t.rect(cx - 6, 57, 4, 2, SKIN[skin][2]); t.rect(cx + 2, 57, 4, 2, SKIN[skin][1]); t.p(cx - 6, 57, SKIN[skin][3]); });
  // hair or veil that falls behind the shoulders
  if (o.veil) part(b, t => cloth(t, cx, Y(12), Y(o.veilTo || 40), R[o.veil], [[0, 7], [.25, 8.5], [.6, 10], [1, 11]], { seed: 2, bias: -.18 }));
  // arms that go behind the body
  const A = poses[o.pose || 'lamp'];
  if (A.back) part(b, t => A.back(t, cx, Y, armR, skin, o));
  // robe
  part(b, t => {
    cloth(t, cx, Y(top), hem + (o.kneel ? 8 : 0), robeR, prof, { seed });
    if (o.trim) { const g = R[o.trim]; for (let x = cx - 14; x < cx + 14; x++) for (const y of [hem - 2 + (o.kneel ? 8 : 0), hem - 3 + (o.kneel ? 8 : 0)]) if (t.has(x, y)) t.p(x, y, (x + y) % 3 ? g[2] : g[3]); }
    // neckline
    t.map(cx - 3, Y(top), ['122221', '.1221.', '..11..'], SKIN[skin]);
  });
  if (o.mantle) part(b, t => {
    const gap = o.gap == null ? .34 : o.gap;
    const mp = prof.map(([v, w]) => [v, w + (v > .05 ? 1 : .5)]);
    cloth(t, cx, Y(top), hem - (o.mantleUp || 2) + (o.kneel ? 8 : 0), outer, mp, { seed: seed + 1.7, keep: (n, v) => o.drape ? (n < -gap || n < 1.5 - v * 3.2 && n > -1) : Math.abs(n) > gap + v * .12 });
    if (o.mantle2) cloth(t, cx, Y(top), hem - 2 + (o.kneel ? 8 : 0), R[o.mantle2], mp, { seed: seed + 1.7, bias: .16, keep: (n, v) => n > gap + v * .12 });
    if (o.edge) { const g = R[o.edge], c = t.copy(); for (let y = Y(top); y < 61; y++) for (let x = cx - 12; x < cx + 12; x++) if (c.has(x, y) && (!c.has(x + 1, y) && x < cx || !c.has(x - 1, y) && x >= cx)) t.p(x, y, y % 3 ? g[2] : g[3]); }
  });
  if (o.bare) part(b, t => { t.limb(cx - 7, Y(26.5), cx - 9, Y(29), 2.9, 3, robeR); t.limb(cx + 7, Y(26.5), cx + 9, Y(29), 2.9, 3, robeR, -.2); });
  if (o.strap) part(b, t => { t.line(cx - 6, Y(26), cx + 6, Y(39), R[o.strap][2]); t.line(cx - 6, Y(27), cx + 6, Y(40), R[o.strap][1]); });
  if (o.sash) { const g = R[o.sash], y = Y(38); for (let x = cx - 9; x < cx + 9; x++) if (b.has(x, y)) { b.p(x, y - 1, g[3]); b.p(x, y, g[2]); b.p(x, y + 1, g[1]); } b.rect(cx + 2, y + 2, 2, 7, g[2]); b.rect(cx + 3, y + 2, 1, 7, g[1]); }
  if (o.chest) o.chest(b, cx, Y);
  // head
  const hx = cx - 8 + (o.hx || 0), hy = Y(6) + (o.hy || 0);
  if (!o.noHead) part(b, t => { t.map(hx, hy, headRows(o), headPal(o)); if (o.hat) o.hat(t, hx, hy); });
  // arms in front, then whatever they hold
  if (A.front) A.front(b, cx, Y, armR, skin, o);
  if (o.prop) o.prop(b, cx, Y, o);
  return b;
}
const poses = {
  down: { back(t, c, Y, r) { t.limb(c - 7, Y(27), c - 9.5, Y(37), 2.6, 2.8, r); t.limb(c + 7, Y(27), c + 9.5, Y(37), 2.6, 2.8, r, -.2); },
    front(b, c, Y, r, s) { part(b, t => { hand(t, c - 10, Y(40), s); hand(t, c + 9, Y(40), s, 1); }); } },
  lamp: { front(b, c, Y, r, s, o) {
    part(b, t => { t.limb(c - 7, Y(27), c - 8.5, Y(34), 2.7, 2.8, r); t.limb(c - 8.5, Y(34), c - 3, Y(38), 2.8, 2.4, r); });
    const q = o.mantle2 ? R[o.mantle2] : r; part(b, t => { t.limb(c + 7, Y(27), c + 8.5, Y(34), 2.7, 2.8, q, -.2); t.limb(c + 8.5, Y(34), c + 3, Y(38), 2.8, 2.4, q, -.2); });
    part(b, t => { t.map(c - 4, Y(36), ['33433322', '23332221', '.111111.'], SKIN[s]); });
    part(b, t => lamp(t, c, Y(33), 0, false));
    if (o.lit !== false) flame(b, c, Y(32), o.f || 0);
  } },
  open: { back(t, c, Y, r, s, o) {
    for (const d of [-1, 1]) { const k = d < 0 ? 0 : -.16, w = o.bare ? .75 : 1;
      t.limb(c + d * 7, Y(27), c + d * 12, Y(33), 2.8 * w, 3 * w, r, k); t.limb(c + d * 12, Y(33), c + d * 18, Y(31), 3 * w, 2.6 * w, r, k);
      if (!o.bare) t.poly([[c + d * 11, Y(34)], [c + d * 20, Y(32)], [c + d * 18, Y(39)], [c + d * 13, Y(41)]], (x, y) => pick(r, .34 + k + ((x + y) % 5 ? 0 : .16))); }
  }, front(b, c, Y, r, s) { part(b, t => { t.map(c - 25, Y(27), ['.4..', '443.', '3433', '.332'], SKIN[s]); t.map(c + 21, Y(27), ['..3.', '.334', '3333', '223.'], SKIN[s]); }); } },
};
/* arm poses for the named roles */
const bothSleeves = (b, c, Y, r) => {
  part(b, t => { t.limb(c - 7, Y(27), c - 8.5, Y(34), 2.7, 2.8, r); t.limb(c - 8.5, Y(34), c - 2.5, Y(37), 2.8, 2.6, r); });
  part(b, t => { t.limb(c + 7, Y(27), c + 8.5, Y(34), 2.7, 2.8, r, -.2); t.limb(c + 8.5, Y(34), c + 2.5, Y(37), 2.8, 2.6, r, -.2); });
};
Object.assign(poses, {
  /* hands folded inside the sleeves */
  tuck: { front(b, c, Y, r) { bothSleeves(b, c, Y, r); part(b, t => { t.rect(c - 4, Y(35), 8, 5, (x, y) => pick(r, .5 - (x - c) * .05 - (y - Y(35)) * .05)); }); } },
  /* right hand on the heart */
  heart: { back(t, c, Y, r) { t.limb(c - 7, Y(27), c - 9.5, Y(37), 2.6, 2.8, r); },
    front(b, c, Y, r, s) { part(b, t => hand(t, c - 10, Y(40), s)); part(b, t => { t.limb(c + 7, Y(27), c + 8.5, Y(35), 2.7, 2.8, r, -.2); t.limb(c + 8.5, Y(35), c + 1, Y(31), 2.7, 2.2, r, -.12); }); part(b, t => t.map(c - 4, Y(28), ['.443.', '44332', '33321', '.221.'], SKIN[s])); } },
  /* an oil horn held to the chest */
  horn: { front(b, c, Y, r, s) {
    part(b, t => { t.limb(c - 7, Y(27), c - 8.5, Y(35), 2.7, 2.8, r); t.limb(c - 8.5, Y(35), c - 3, Y(39), 2.7, 2.4, r); });
    part(b, t => { t.limb(c + 7, Y(27), c + 9, Y(34), 2.7, 2.8, r, -.2); t.limb(c + 9, Y(34), c + 4, Y(36), 2.7, 2.4, r, -.2); });
    part(b, t => { const h = ['#3a2216', '#6b4426', '#9c6a3a', '#c99a5c', '#ecc98c'], g = R.gold; t.limb(c - 6, Y(46.5), c - 13, Y(43), 1.5, .7, h); t.limb(c + 1, Y(43), c - 6, Y(46.5), 2.4, 1.5, h); t.limb(c + 5, Y(35), c + 1, Y(43), 3, 2.4, h); t.limb(c + 6, Y(26), c + 5, Y(35), 3.3, 3, h); t.rect(c + 2, Y(23), 8, 2, (x) => g[x < c + 6 ? 4 : 3]); t.rect(c + 3, Y(25), 7, 1, g[1]); t.rect(c + 4, Y(21), 4, 2, g[3]); t.p(c + 5, Y(20), g[4]); });
    part(b, t => { t.map(c + 2, Y(33), ['4443', '3332', '4433', '.221'], SKIN[s]); t.map(c - 4, Y(39), ['443', '332', '221'], SKIN[s]); });
  } },
  /* a sword raised in one fist, the other arm round someone behind */
  guard: { back(t, c, Y, r, s) { t.limb(c + 7, Y(27), c + 12, Y(34), 2.6, 2.3, r, -.18); t.limb(c + 12, Y(34), c + 17, Y(38), 2.2, 1.9, r, -.18); t.limb(c - 7, Y(27), c - 13, Y(30), 2.7, 2.4, r); t.limb(c - 13, Y(30), c - 19, Y(27), 2.3, 1.9, r); },
    front(b, c, Y, r, s) { const x = c - 21, y = Y(24); part(b, t => { for (let k = 0; k < 24; k++) { const X = x - Math.round(k * .16), Yk = y - 3 - k; t.p(X, Yk, '#f4f5fa'); if (k < 23) t.p(X + 1, Yk, '#c9cbd6'); if (k < 21) t.p(X + 2, Yk, '#8d90a2'); } t.line(x - 4, y - 2, x + 6, y - 1, R.gold[3]); t.line(x - 4, y - 1, x + 6, y, R.gold[1]); t.rect(x + 1, y + 4, 2, 2, R.gold[2]); }); part(b, t => { t.map(x - 1, y, ['4433', '3332', '4433', '.22.'], SKIN[s]); t.map(c + 16, Y(37), ['433.', '3333', '.222'], SKIN[s]); }); } },
  /* both arms straight out, pushing */
  push: { back(t, c, Y, r, s) { for (const d of [-1, 1]) { const k = d < 0 ? 0 : -.16; t.limb(c + d * 7, Y(27), c + d * 13, Y(27), 3.6, 3, r, k); t.limb(c + d * 13, Y(27), c + d * 20, Y(25), 2.9, 2.2, r, k); } },
    front(b, c, Y, r, s) { part(b, t => { t.map(c - 25, Y(21), ['.44', '443', '443', '333', '332', '.21'], SKIN[s]); t.map(c + 22, Y(21), ['33.', '332', '333', '322', '221', '11.'], SKIN[s]); }); } },
  /* a money bag clutched close */
  bag: { front(b, c, Y, r, s) { bothSleeves(b, c, Y, r);
    part(b, t => { const h = R.ochre; t.map(c - 6, Y(23), ['....SS.S....', '...SWWSWS...', '..ESSWSSSD..', '...EDDDDC...', '....rrrr....', '...EDDDDC...', '.EEEDDDDDCC.', 'EEEDDDDDDDCC', 'EEDDDDDDDCCC', 'EDDDDDDDDCCB', '.CDDDDDCCCB.', '..CCCCCBBB..'], { B: R.sand[1], C: R.sand[2], D: R.sand[3], E: R.sand[4], r: '#a02a34', S: '#c4c8d6', W: '#ffffff' }); }, INK);
    part(b, t => { t.map(c - 7, Y(33), ['.44..', '44333', '.3332'], SKIN[s]); t.map(c + 2, Y(33), ['..33.', '33332', '3222.'], SKIN[s]); }); } },
  /* head in one hand, the other on the ground */
  grief: { back(t, c, Y, r) { t.limb(c + 7, Y(28), c + 13, Y(38), 2.7, 2.7, r, -.18); }, front(b, c, Y, r, s) { part(b, t => { t.limb(c - 7, Y(28), c - 12, Y(34), 2.7, 2.7, r); t.limb(c - 12, Y(34), c - 9, Y(27), 2.6, 2.2, r); }); part(b, t => { t.map(c - 11, Y(21), ['.44.', '4433', '4433', '.332'], SKIN[s]); t.map(c + 12, Y(40), ['332.', '3322', '.211'], SKIN[s]); }); } },
  /* an accusing finger */
  point: { back(t, c, Y, r, s) { t.limb(c - 7, Y(27), c - 13, Y(29), 2.9, 3.2, r); t.limb(c - 13, Y(29), c - 18, Y(28), 3.2, 2.8, r); t.poly([[c - 12, Y(30)], [c - 19, Y(29)], [c - 18, Y(38)], [c - 13, Y(37)]], (x, y) => pick(r, .3 + ((x + y) % 4 ? 0 : .14))); if (r === R.black) for (let y = 30; y < 38; y++) t.p(c - 19, Y(y), R.gold[2 + y % 2]); },
    front(b, c, Y, r, s) { part(b, t => { t.map(c - 26, Y(26), ['....44.', '4444443', '..34333', '...3322'], SKIN[s]); }); part(b, t => { t.limb(c + 7, Y(27), c + 8.5, Y(34), 2.7, 2.8, r, -.2); t.limb(c + 8.5, Y(34), c + 4, Y(39), 2.8, 2.4, r, -.2); }); part(b, t => t.map(c + 1, Y(38), ['433', '332', '221'], SKIN[s])); } },
  /* a hand laid on the shoulder of someone on the left */
  touch: { back(t, c, Y, r) { t.limb(c - 7, Y(27), c - 13, Y(29), 2.8, 2.7, r); t.limb(c - 13, Y(29), c - 19, Y(27), 2.7, 2.2, r); t.limb(c + 7, Y(27), c + 9.5, Y(37), 2.6, 2.8, r, -.2); }, front(b, c, Y, r, s) { part(b, t => { t.map(c - 26, Y(25), ['.44443', '443333', '3.3.32'], SKIN[s]); hand(t, c + 9, Y(40), s, 1); }); } },
  /* hands lifted high */
  raised: { back(t, c, Y, r, s) { for (const d of [-1, 1]) { const k = d < 0 ? 0 : -.14; t.limb(c + d * 7, Y(28), c + d * 13, Y(24), 2.8, 3, r, k); t.limb(c + d * 13, Y(24), c + d * 16, Y(15), 2.9, 2.4, r, k); t.poly([[c + d * 9, Y(28)], [c + d * 16, Y(20)], [c + d * 18, Y(30)], [c + d * 12, Y(36)]], (x, y) => pick(r, .3 + k + ((x * 2 + y) % 5 ? 0 : .16))); } },
    front(b, c, Y, r, s) { part(b, t => { t.map(c - 20, Y(7), ['4.4.4.', '43434.', '443334', '.44333', '.3332.'], SKIN[s]); t.map(c + 14, Y(7), ['.3.3.3', '.33323', '433322', '33322.', '.2221.'], SKIN[s]); }); } },
  /* a lantern carried on one side */
  lantern: { back(t, c, Y, r, s, o) { t.limb(c - 7, Y(27), c - 9.5, Y(37), 2.6, 2.8, r); const q = o.mantle2 ? R[o.mantle2] : r; t.limb(c + 7, Y(27), c + 12, Y(32), 2.6, 2.7, q, -.1); t.limb(c + 12, Y(32), c + 16, Y(30), 2.6, 2.3, q, -.1); },
    front(b, c, Y, r, s, o) { part(b, t => hand(t, c - 10, Y(40), s)); part(b, t => { const g = R.gold; t.rect(c + 17, Y(32), 1, 2, g[1]); t.rect(c + 15, Y(34), 5, 1, g[2]); t.rect(c + 14, Y(35), 7, 7, (x, y) => (x === c + 14 || x === c + 20) ? g[1] : FIRE.O); t.rect(c + 16, Y(36), 3, 5, FIRE.Y); t.rect(c + 17, Y(37), 1, 3, FIRE.W); t.rect(c + 14, Y(42), 7, 1, g[2]); t.rect(c + 15, Y(43), 5, 1, g[1]); }); part(b, t => t.map(c + 15, Y(29), ['433.', '3332', '.22.'], SKIN[s])); } },
  /* leaning on a spear */
  spear: { back(t, c, Y, r) { t.limb(c - 7, Y(27), c - 9.5, Y(37), 2.6, 2.8, r); t.limb(c + 7, Y(27), c + 12, Y(33), 2.6, 2.7, r, -.18); t.limb(c + 12, Y(33), c + 15, Y(31), 2.6, 2.3, r, -.18); },
    front(b, c, Y, r, s) { part(b, t => hand(t, c - 10, Y(40), s)); part(b, t => { for (let y = 8; y < 60; y++) { t.p(c + 16, y, R.wood[4]); t.p(c + 17, y, R.wood[2]); } t.map(c + 14, 0, ['..E...', '..ED..', '.EDD..', '.EDDC.', 'EDDDC.', 'EDDDC.', '.EDC..', '.wwv..', '.wwv..'], { E: '#f2f0ea', D: '#b9bac4', C: '#767a8c', w: R.gold[3], v: R.gold[1] }); }); part(b, t => t.map(c + 14, Y(30), ['443.', '4333', '3332', '.21.'], SKIN[s])); } },
});

/* a small breastplate with twelve stones */
const breastplate = (b, c, Y) => part(b, t => { const g = R.gold, s = ['#c8323a', '#3f9e6a', '#e8d9a0', '#3f6fc0', '#8a4bb0', '#e58a2e', '#58b8c8', '#d9d3e6', '#a83a5e', '#6aa84a', '#d6b23c', '#4a4fae']; t.rect(c - 5, Y(28), 10, 9, (x, y) => g[(x + y) % 2 ? 2 : 3]); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) t.rect(c - 4 + i * 3, Y(29) + j * 2, 2, 1, s[j * 3 + i]); });
const beads = (b, c, Y) => { for (const [x, y] of [[-4, 25], [-4, 27], [-3, 29], [-1, 31], [1, 31], [3, 29], [4, 27], [4, 25]]) { b.p(c + x, Y(y), R.gold[3]); b.p(c + x, Y(y) + 1, R.gold[1]); } };
const crown = (t, x, y) => t.map(x, y - 2, CROWN, { u: R.gold[0], v: R.gold[1], w: R.gold[2], x: R.gold[3], y: R.gold[4], r: '#c2263a' });

/* the thirteen roles as people */
const LOOK = {
  jesus:     { head: 'wavy', skin: 'olive', hair: 'brown', robe: 'cream', mantle: 'maroon', strap: 'umber', sash: 'umber', pose: 'open' },
  samuel:    { head: 'elder', skin: 'olive', hair: 'white', robe: 'cream', mantle: 'olive', edge: 'ochre', sash: 'brown', pose: 'horn' },
  peter:     { head: 'short', skin: 'tan', hair: 'black', robe: 'linen', sash: 'umber', pose: 'guard', bare: true },
  samson:    { head: 'mane', skin: 'tan', hair: 'black', robe: 'umber', sash: 'brown', pose: 'push', bare: true, hem: 8.5 },
  stephen:   { head: 'lookup', skin: 'olive', hair: 'black', robe: 'cream', sash: 'brown', pose: 'open', bare: true },
  nathanael: { head: 'curly', skin: 'tan', hair: 'black', robe: 'brown', mantle: 'ochre', drape: true, sash: 'umber', sleeve: 'brown', pose: 'heart' },
  believer:  { head: 'scarf', skin: 'olive', hair: 'black', wrap: 'sand', robe: 'rose', mantle: 'sand', gap: .5, pose: 'lamp' },
  priest:    { head: 'hood', skin: 'olive', hair: 'grey', wrap: 'black', robe: 'crimson', mantle: 'black', edge: 'gold', pose: 'tuck', gap: .22 },
  judas:     { head: 'judas', skin: 'tan', hair: 'black', robe: 'umber', mantle: 'black', gap: .3, sash: 'brown', pose: 'bag' },
  caiaphas:  { head: 'highpriest', skin: 'olive', hair: 'white', wrap: 'black', robe: 'violet', mantle: 'black', edge: 'gold', trim: 'gold', gap: .42, pose: 'point', chest: breastplate },
  medium:    { head: 'crone', skin: 'fair', hair: 'grey', wrap: 'violet', robe: 'umber', mantle: 'violet', gap: .4, pose: 'raised', chest: beads },
  nicodemus: { head: 'nico', skin: 'olive', hair: 'grey', wrap: 'black', wrap2: 'cream', robe: 'black', mantle: 'crimson', mantle2: 'blue', gap: .36, sash: 'gold', pose: 'lantern' },
  saul:      { head: 'wavy', skin: 'olive', hair: 'black', robe: 'black', mantle: 'crimson', edge: 'gold', trim: 'gold', sash: 'gold', pose: 'spear', hat: crown },
};

/* ------------------------------------------------------------------ scene pieces */
const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647 - 1979); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = t => t * t * (3 - 2 * t);
/* value noise; py makes it repeat vertically so that smoke can loop */
function noise(x, y, s, py) { const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi), m = q => py ? ((q % py) + py) % py : q; return lerp(lerp(hash(xi, m(yi), s), hash(xi + 1, m(yi), s), u), lerp(hash(xi, m(yi + 1), s), hash(xi + 1, m(yi + 1), s), u), v); }
const fbm = (x, y, s) => noise(x, y, s) * .55 + noise(x * 2.1, y * 2.1, s + 7) * .3 + noise(x * 4.3, y * 4.3, s + 13) * .15;
const field = (b, x0, y0, w, h, ramp, fn) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const t = clamp(fn(x, y), 0, .999) * (ramp.length - 1), i = Math.floor(t); b.p(x, y, ramp[i + (t - i > dith(x, y) ? 1 : 0)]); } };

function wall(b, x0, y0, w, h, ramp, seed, bh = 8, bw = 15) {
  let row = 0;
  for (let y = y0; y < y0 + h; y += bh, row++) {
    let x = x0 - Math.floor(hash(row, 1, seed) * bw);
    while (x < x0 + w) {
      const ww = Math.round(bw * (.7 + hash(x, row, seed) * .7)), v = hash(x + 3, row, seed + 1);
      for (let j = 0; j < bh; j++) for (let i = 0; i < ww; i++) {
        const X = x + i, Y = y + j; if (X < x0 || X >= x0 + w || Y >= y0 + h) continue;
        const edge = j === bh - 1 || i === ww - 1, lip = j === 0 || i === 0;
        let k = edge ? 0 : lip ? 3 : 2; if (!edge && !lip) { if (hash(X, Y, seed + 5) > .9) k = 1; else if (v > .72) k = 3; else if (v < .2) k = 1; if (k === 3 && hash(X, Y, seed + 9) > .8) k = 2; }
        b.p(X, Y, ramp[k]);
      }
      x += ww;
    }
  }
}
function floor(b, y0, ramp, seed) { for (let y = y0; y < b.h; y++) { const d = y - y0, r = Math.floor(Math.sqrt(d * 2.2)); for (let x = 0; x < b.w; x++) { const lineY = d > 0 && Math.floor(Math.sqrt((d - 1) * 2.2)) !== r, cell = Math.floor((x - b.w / 2) / (10 + r * 3) + r * .5 + 40); const edge = Math.floor((x - 1 - b.w / 2) / (10 + r * 3) + r * .5 + 40) !== cell; b.p(x, y, lineY || edge ? ramp[1] : hash(cell, r, seed) > .6 ? ramp[3] : hash(x, y, seed) > .93 ? ramp[1] : ramp[2]); } } }
function earth(b, y0, ramp, seed, amp = 3) { for (let x = 0; x < b.w; x++) { const top = Math.round(y0 + (fbm(x / 18, 0, seed) - .5) * amp * 2); for (let y = top; y < b.h; y++) { const n = fbm(x / 7, y / 3, seed + 3); b.p(x, y, y === top ? ramp[3] : ramp[clamp(Math.floor(1 + n * 2.6), 0, 3)]); } } }
function fire(b, cx, y, w, h, f) { const ph = f * Math.PI / 2; for (let j = 0; j < h; j++) { const v = j / h, hw = w / 2 * Math.pow(1 - v, .75) * (v < .15 ? .7 + v * 2 : 1) * (.82 + .24 * Math.sin(j * 1.1 - ph)), sh = Math.sin(j * .75 - ph) * v * 2.2; for (let x = Math.round(cx + sh - hw); x <= Math.round(cx + sh + hw); x++) { const r = Math.abs(x - cx - sh) / (hw + .6); b.p(x, y - j, r < .34 && v < .5 ? FIRE.W : r < .62 && v < .72 ? FIRE.Y : r < .88 ? FIRE.O : FIRE.D); } } }
function sparks(b, cx, y, w, h, f, n, seed) { for (let i = 0; i < n; i++) { const p = (hash(i, 1, seed) + f / 8) % 1, x = cx + (hash(i, 2, seed) - .5) * w * (.4 + p) + Math.sin(p * 6 + i) * 2; b.p(x, y - p * h, p < .4 ? FIRE.Y : p < .75 ? FIRE.O : FIRE.D); } }
function torch(b, x, y, f) { b.rect(x - 1, y, 2, 11, (X) => X < x ? R.wood[3] : R.wood[1]); b.rect(x - 2, y - 1, 4, 3, (X) => X < x ? R.gold[2] : R.gold[1]); fire(b, x, y - 2, 7, 12, f); }
function brazier(b, x, y, f, fw = 13, fh = 15) { b.map(x - 7, y, ['wwwwwwwwwwwwww', 'vxxwwwwwwwwwvu', '.vwwwwvvvvvvu.', '..uvvvvvvvuu..', '....uvvuu.....', '.....vvu......', '.....vvu......', '.....vvu......', '....vvvvu.....', '...uuuuuuu....'], { u: R.gold[0], v: R.gold[1], w: R.gold[2], x: R.gold[4] }); fire(b, x, y - 1, fw, fh, f); }
function smoke(b, x, y, h, f, o = {}) { const ph = f / 8, ramp = o.ramp || R.smoke, den = o.density || .62; for (let j = 0; j < h; j++) { const v = j / h, c = x + Math.sin(j * .085 + 1 + (o.seed || 0)) * (o.sway || 9) * v + Math.sin(j * .2 - ph * Math.PI * 2) * 1.6 * v, hw = lerp(o.w0 || 2, o.w1 || 11, Math.pow(v, .8)); for (let X = Math.floor(c - hw); X <= c + hw; X++) { const n = (X - c) / hw, q = noise(X / 6 + 9, (j / 7 + (1 - ph) * 8), (o.seed || 0) + 3, 8) * .65 + noise(X / 3, j / 3.5 + (1 - ph) * 16, 5 + (o.seed || 0), 16) * .35, dns = (1 - n * n) * (q * .9 + .35) * (1 - Math.pow(v, 3)) * (v < .06 ? v / .06 : 1); if (dns > den * .55 + dith(X, y - j) * .42) b.p(X, y - j, ramp[clamp(Math.floor(1 + dns * 4.4), 1, 4)]); } } }
function pillar(b, x, y0, y1, w, ramp, o = {}) { for (let y = y0; y < y1; y++) for (let i = 0; i < w; i++) { const n = (i + .5) / w, fl = (i % 5 === 4) ? -.2 : (i % 5 === 0 ? .1 : 0); b.p(x + i, y, pick(ramp, .78 - Math.abs(n - .34) * 1.0 + fl + (hash(x + i, y, 4) > .92 ? -.18 : 0))); } for (const [yy, e, hh] of [[y0, 3, 3], [y0 + 3, 2, 2], [y1 - 3, 2, 3]]) for (let y = yy; y < yy + hh; y++) for (let i = -e; i < w + e; i++) b.p(x + i, y, pick(ramp, .92 - (i + e) / (w + 2 * e) * .75 - (y === yy + hh - 1 ? .25 : 0))); if (o.crack) { let cx = x + w * .4, y = o.crack; const r = rng(x + 5); while (y < y1 - 6) { b.p(cx, y, INK); b.p(cx + 1, y, ramp[0]); if (r() > .6) for (let k = 1; k < 4; k++) b.p(cx + (r() > .5 ? k : -k), y - (k >> 1), ramp[0]); cx += r() > .5 ? 1 : r() > .5 ? -1 : 0; y++; } } }
function stars(b, h, n, seed, f) { for (let i = 0; i < n; i++) { const x = Math.floor(hash(i, 1, seed) * b.w), y = Math.floor(hash(i, 2, seed) * h), k = (i * 3 + f) % 8; b.p(x, y, k === 0 ? '#f7f3e2' : i % 3 ? '#7f86b8' : '#b9bfe0'); if (i % 9 === 0 && k < 2) { b.p(x - 1, y, '#6b72a8'); b.p(x + 1, y, '#6b72a8'); b.p(x, y - 1, '#6b72a8'); b.p(x, y + 1, '#6b72a8'); } } }
function moon(b, x, y, r) { b.ell(x, y, r, r, (nx, ny) => { const t = .8 - (nx + ny) * .2; return t > .82 ? '#fdf6dc' : t > .6 ? '#ecdfb6' : '#c9b78f'; }); b.p(x - r * .3, y - r * .1, '#cbbb95'); b.p(x + r * .25, y + r * .35, '#b8a680'); b.p(x + r * .3, y - r * .4, '#d8c9a0'); }
const NIGHTSKY = ['#0b0c22', '#12153a', '#1b2152', '#2a3270', '#43508f'];
const nightSky = (b, h, seed, f, n = 34) => { field(b, 0, 0, b.w, h, NIGHTSKY, (x, y) => y / h * .95 + (fbm(x / 30, y / 8, seed) - .5) * .25); stars(b, h * .7, n, seed, f); };
/* a flat-roofed stone house */
function house(b, x, y, w, h, o = {}) {
  const r = o.ramp || R.sand, seed = o.seed || x * 7 + w, night = o.lit;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const side = i > w * .72; let k = side ? 1 : 2; if (i === 0) k = 3; if (hash(x + i >> 1, y + j, seed) > .88) k = Math.max(0, k - 1); if (j < 2) k = side ? 2 : 4; b.p(x + i, y + j, r[k]); }
  b.rect(x - 1, y, w + 2, 1, r[3]); b.rect(x - 1, y + 1, w + 2, 1, r[1]);
  const wins = o.windows == null ? Math.max(1, Math.floor(w / 9)) : o.windows;
  for (let i = 0; i < wins; i++) { const wx = x + 3 + Math.floor((i + .2) * (w - 6) / wins), wy = y + 5, on = hash(i, 9, seed) > .35 && night; b.rect(wx, wy, 3, 4, on ? FIRE.Y : R.stone[0]); b.p(wx + 1, wy - 1, on ? FIRE.O : R.stone[0]); if (on) { b.rect(wx, wy + 3, 3, 1, FIRE.O); } }
  if (o.door) { const dx = x + Math.floor(w * .3); b.rect(dx, y + h - 8, 5, 8, night ? '#8a3f1c' : R.wood[1]); b.rect(dx + 1, y + h - 9, 3, 1, night ? '#8a3f1c' : R.wood[1]); }
  if (o.dome) b.ell(x + w / 2, y + 1, w * .32, w * .28, (nx, ny) => ny > .1 ? null : pick(r, .7 - nx * .4 - ny * .2));
}
function cypress(b, x, y, h, ramp = R.leaf) { for (let j = 0; j < h; j++) { const v = j / h, hw = Math.sin(Math.pow(v, .7) * Math.PI * .92) * h * .15 + .6; for (let i = Math.round(x - hw); i <= Math.round(x + hw); i++) b.p(i, y - h + j, pick(ramp, .5 - (i - x) / hw * .22 + (hash(i, j, x) - .5) * .4)); } b.rect(x, y - 1, 1, 2, R.wood[1]); }
function city(b, base, seed, lit) { const r = rng(seed); let x = -6; const far = []; while (x < b.w + 4) { const w = 9 + Math.floor(r() * 12), h = 10 + Math.floor(r() * 14); far.push([x, w, h]); x += w - 2; } for (const [X, w, h] of far) house(b, X, base - h, w, h + 6, { ramp: R.stone, seed: X + seed, lit, dome: r() > .8, windows: r() > .3 ? 1 : 0 }); }
function dust(b, f, n, seed, col, y0, y1, speed = 1) { for (let i = 0; i < n; i++) { const p = (hash(i, 3, seed) + speed * f / 8) % 1; b.p(hash(i, 4, seed) * b.w + Math.sin(p * 6.28 + i) * 2, lerp(y1, y0, p), col[i % col.length]); } }
function rock(b, x, y, r, seed) { part(b, t => t.ell(x, y, r, r * .8, (nx, ny, X, Y) => pick(R.stone, .55 - nx * .3 - ny * .35 + (hash(X, Y, seed) - .5) * .25))); }
/* put a person in a scene with the scene's light on them */
function place(b, o, px, py, L = {}) { const s = person(o); if (L.rim) s.rim(L.rim[0], L.rim[1], L.rim[2], L.rim[3], L.rim[4] || 1); s.light(L.amb || '#ffffff', (L.lights || []).map(l => ({ ...l, x: l.x - px, y: l.y - py }))); if (L.fade) for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (L.fade(x, y)) s.clr(x, y); b.blit(s, px, py, { flip: L.flip }); return s; }
const vignette = (b, a = .55) => { for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const nx = (x / b.w - .5) * 2, ny = (y / b.h - .5) * 2, q = Math.max(0, Math.sqrt(nx * nx * .8 + ny * ny * .7) - .72) * 1.8; const s = Math.floor(q * 5 + dith(x, y)) / 5; if (s > 0) b.b(x, y, '#0a0814', clamp(s * a, 0, .8)); } };

/* ------------------------------------------------------------------ card scenes, one per role: 104 x 80, 8 frames */
const CW = 104, CH = 80;
const GLORY = ['#140e18', '#25161c', '#432620', '#6f4224', '#a76c2c', '#dca742', '#fbdc80', '#fffbe2'];
const SCENE = {
  jesus(b, f) {
    const ox = 58, oy = -6;
    field(b, 0, 0, CW, CH, GLORY, (x, y) => { const dx = x - ox, dy = y - oy, d = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dx, dy), ray = .5 + .5 * Math.sin(a * 13 + Math.sin(a * 5) * 2 + Math.sin(f / 8 * 6.283) * .25); return clamp(1.12 - d / 62, 0, 1) * (.62 + ray * .42) + (fbm(x / 13, y / 8, 11) - .5) * .42 * clamp(d / 40, .3, 1) + .06; });
    const hill = x => Math.round(63 + Math.sin(x * .05 + 2) * 2 - 9 * Math.exp(-Math.pow((x - 88) / 13, 2)));
    for (let y = 34; y < 66; y++) for (let x = 60; x < CW; x++) { const q = 1 - Math.hypot((x - 88) / 26, (y - 50) / 17); if (q > 0 && q * .9 > dith(x, y)) b.p(x, y, q > .55 ? '#a76c2c' : '#6f4224'); }
    b.rect(88, 41, 2, 14, '#1a1016'); b.rect(84, 45, 10, 2, '#1a1016');
    for (let x = 0; x < CW; x++) { const t = hill(x); for (let y = t; y < CH; y++) b.p(x, y, y === t ? '#6f4224' : y === t + 1 ? '#3c2420' : fbm(x / 5, y / 3, 3) > .6 ? '#2c1b1f' : '#1c1219'); }
    dust(b, f, 22, 5, ['#ffe9a0', '#fbdc80', '#dca742'], 4, 62, -1);
    place(b, { ...LOOK.jesus }, 24, 17, { amb: '#8a6f78', lights: [{ x: 54, y: 8, r: 62, c: '#ffd890', i: 1.05 }], rim: [0, -1, '#fff0b0', .7] });
  },
  samuel(b, f) {
    wall(b, 0, 0, CW, 64, R.stone, 21); floor(b, 64, R.stone, 3);
    b.rect(0, 14, 30, 2, R.wood[2]); b.rect(0, 16, 30, 1, R.wood[0]);
    b.map(4, 7, ['.CC..DD..C.', 'CDDC.DDC.DC', 'CDDCCDDCCDC', 'CDDCCDDCCDC', 'BCCBBCCBBCB', '.BB..BB..B.'], { B: R.clay[0], C: R.clay[1], D: R.clay[2] });
    pillar(b, 90, 0, 66, 12, R.stone);
    const fl = [0, .05, -.04, .03][f & 3], L = [{ x: 22, y: 44, r: 58, c: '#ffb765', i: 1.35 + fl }];
    b.light('#3a3658', L);
    place(b, LOOK.samuel, 28, 18, { amb: '#5a5478', lights: [{ x: 22, y: 40, r: 70, c: '#ffc27a', i: 1.15 + fl }], rim: [-1, 0, '#ffcf8a', .6] });
    const t = new Buf(CW, CH); t.rect(0, 56, 38, 4, (x, y) => R.wood[y === 56 ? 4 : 2]); t.rect(0, 60, 38, 20, (x, y) => R.wood[x % 9 === 8 ? 0 : 1 + (hash(x >> 1, y, 2) > .7 ? 1 : 0)]);
    t.map(4, 50, ['.EEEEEEEE.', 'EDDDDDDDDE', 'CBDDDDDDBC', '.CCCCCCCC.'], { B: R.cream[1], C: R.cream[2], D: R.cream[3], E: R.cream[4] }); t.map(1, 53, ['EEEEEEEEEEE.', 'DDDDDDDDDDCB', 'CCCCCCCCCCB.'], { B: R.cream[1], C: R.cream[2], D: R.cream[3], E: R.cream[4] });
    t.light('#4a4464', L); b.blit(t, 0, 0); lamp(b, 24, 53, f); vignette(b);
  },
  peter(b, f) {
    nightSky(b, 60, 31, f, 18); wall(b, 58, 0, 46, 66, R.stone, 33);
    b.rect(66, 10, 34, 56, (x, y) => R.wood[(x - 66) % 9 === 8 ? 0 : hash(x, y >> 2, 6) > .75 ? 1 : 2]); for (const y of [20, 46]) { b.rect(66, y, 34, 3, R.stone[1]); for (let x = 69; x < 100; x += 7) b.p(x, y + 1, R.stone[3]); }
    city(b, 58, 5, true); wall(b, 58, 0, 8, 66, R.stone, 33); floor(b, 66, R.stone, 6);
    const L = [{ x: 14, y: 26, r: 74, c: '#ff9a48', i: 1.4 + [0, .06, -.04, .04][f & 3] }];
    b.light('#343660', L);
    // the ones who come with torches and swords
    for (const [x, y, o] of [[-22, 20, 0], [-8, 24, 1]]) { const s = person({ head: 'hood', skin: 'tan', hair: 'black', wrap: 'black', robe: 'umber', mantle: 'black', pose: 'down' }); s.light('#4a3a50', [{ x: 34 - o * 14, y: 6, r: 40, c: '#ff8a3a', i: .9 }]); b.blit(s, x, y); }
    torch(b, 12, 22, f);
    place(b, { head: 'hide', skin: 'fair', hair: 'brown', robe: 'rose', mantle: 'ochre', gap: .5, pose: 'tuck', hx: -5, hy: 2 }, 50, 20, { amb: '#8a84a8', lights: L });
    place(b, LOOK.peter, 32, 18, { amb: '#6a6488', lights: L, rim: [-1, 0, '#ffb060', .7] }); sparks(b, 12, 12, 14, 14, f, 5, 3); vignette(b);
  },
  samson(b, f) {
    field(b, 0, 0, CW, CH, GLORY.slice(0, 7), (x, y) => clamp(.95 - Math.hypot((x - 52) / 46, (y - 14) / 58), 0, 1) * .95 + (fbm(x / 9, y / 9, 7) - .5) * .3);
    floor(b, 70, R.stone, 8);
    const sh = [0, 1, 0, -1][f & 3];
    pillar(b, 5 + (sh > 0 ? 1 : 0), 0, 74, 22, R.sand, { crack: 10 }); pillar(b, 77 - (sh < 0 ? 1 : 0), 0, 74, 22, R.sand, { crack: 14 });
    b.rect(0, 0, CW, 7, (x, y) => R.sand[y === 6 ? 0 : hash(x >> 3, y >> 2, 4) > .5 ? 2 : 1]); for (const x of [30, 47, 61, 72]) b.line(x, 0, x + 4 - (x % 3), 7, INK);
    b.light('#6b5a66', [{ x: 52, y: 20, r: 66, c: '#ffc070', i: .95 }]);
    for (let i = 0; i < 12; i++) { const p = (hash(i, 1, 9) + f / 8) % 1, x = 30 + hash(i, 2, 9) * 46, r = 1 + hash(i, 3, 9) * 2.4; rock(b, x, 6 + p * 66, r, i); }
    place(b, { ...LOOK.samson }, 24, 18, { amb: '#7a6470', lights: [{ x: 52, y: 14, r: 60, c: '#ffc888', i: .9 }], rim: [0, -1, '#ffd694', .75] });
    for (const x of [4, 74]) for (let i = 0; i < 5; i++) rock(b, x + i * 6 + hash(i, 5, x) * 3, 74 + hash(i, 6, x) * 3, 2 + hash(i, 7, x) * 2, i + x);
    dust(b, f, 26, 8, ['#d8b070', '#a07848', '#f0d090'], 6, 78, -1); vignette(b, .5);
  },
  stephen(b, f) {
    const ox = 58, oy = -8;
    field(b, 0, 0, CW, CH, GLORY, (x, y) => { const dx = x - ox + (y * .1), dy = y - oy, a = Math.abs(dx) / (10 + dy * .42); return clamp(1 - a, 0, 1) * (1.15 - dy / 120) * (.86 + .14 * Math.sin(x * .9 + Math.sin(f / 8 * 6.283))) + (fbm(x / 11, y / 9, 17) - .5) * .28 + .1; });
    earth(b, 68, ['#1a1118', '#2c1c1e', '#4a3024', '#7a5230'], 5, 2);
    for (let i = 0; i < 9; i++) { const p = (hash(i, 1, 23) + f / 8) % 1, left = i % 2, x = left ? lerp(-6, 34, p) : lerp(110, 72, p), y = 10 + hash(i, 2, 23) * 44 + p * p * 12; rock(b, x, y, 1.8 + hash(i, 3, 23) * 3, i); }
    place(b, { ...LOOK.stephen, kneel: true }, 27, 11, { amb: '#86707a', lights: [{ x: 56, y: 2, r: 74, c: '#ffe0a0', i: 1.05 }], rim: [0, -1, '#fff4c4', .8] });
    for (const [x, r] of [[14, 4], [22, 2.5], [84, 4], [92, 3], [76, 2]]) rock(b, x, 74, r, x);
    dust(b, f, 16, 6, ['#fff0b8', '#fbdc80'], 4, 60, -1);
  },
  nathanael(b, f) {
    field(b, 0, 0, CW, CH, ['#2a1a26', '#58303a', '#96503c', '#d08a48', '#f3c56c', '#fdeaa8'], (x, y) => clamp(1 - Math.hypot((x - 20) / 70, (y - 46) / 46), 0, 1) * .95 + .04 + (fbm(x / 20, y / 6, 3) - .5) * .2);
    for (let x = 0; x < CW; x++) { const t = Math.round(56 - Math.sin(x * .045 + .6) * 5); for (let y = t; y < CH; y++) b.p(x, y, hash(x, y, 1) > .9 ? '#4b2b32' : '#3c2230'); }
    cypress(b, 10, 58, 15, ['#1d1524', '#2a1c2c', '#3c2834', '#55383a', '#7a5040']); cypress(b, 18, 57, 10, ['#1d1524', '#2a1c2c', '#3c2834', '#55383a', '#7a5040']);
    earth(b, 69, ['#24161c', '#3c2624', '#5f3f2c', '#94683c'], 9, 2);
    const t = new Buf(CW, CH); // the fig tree he sat under
    t.limb(96, 78, 92, 46, 6.5, 5, R.wood); t.limb(92, 46, 74, 22, 4.6, 2.4, R.wood); t.limb(93, 46, 104, 20, 4.4, 2.4, R.wood, -.1); t.limb(92, 44, 90, 14, 3.4, 2, R.wood);
    for (let y = 40; y < 78; y += 3) t.p(94 + (y % 5), y, R.wood[0]);
    t.outline(null);
    for (let i = 0; i < 118; i++) { const a = hash(i, 1, 41), c = hash(i, 2, 41), x = 40 + a * 70, y = -2 + c * 26 + Math.pow(Math.abs(a - .5) * 2, 2) * 9, k = Math.round(Math.sin(f / 8 * 6.283 + i) * .6), sh = clamp(.75 - c * .45 - (a * .25) + (hash(i, 3, 41) - .5) * .4, .1, .98); t.map(x + k, y, i % 2 ? ['.L.L.', 'LMLML', '.LML.', 'LMMLD', '.DLD.', '..D..'] : ['L.L.L', 'LLMLL', '.LMLD', 'LLMDD', '..D..'], { L: pick(R.leaf, sh), M: pick(R.leaf, sh + .2), D: pick(R.leaf, sh - .3) }); }
    for (const [x, y] of [[52, 27], [62, 30], [90, 31], [98, 26], [72, 25]]) { t.ell(x, y, 2.2, 2.6, (nx, ny) => pick(R.violet, .55 - nx * .3 - ny * .2)); t.p(x, y - 3, R.leaf[1]); }
    t.light('#8d7a86', [{ x: 18, y: 40, r: 92, c: '#ffc070', i: .85 }]); b.blit(t, 0, 0);
    place(b, LOOK.nathanael, 12, 17, { amb: '#8a7480', lights: [{ x: 6, y: 40, r: 74, c: '#ffce88', i: .85 }], rim: [-1, 0, '#ffe2a0', .7] });
    place(b, { head: 'keffi', skin: 'olive', hair: 'brown', wrap: 'linen', wrap2: 'teal', robe: 'umber', mantle: 'teal', gap: .4, sash: 'umber', pose: 'touch' }, 44, 14, { amb: '#7c6c80', lights: [{ x: 10, y: 40, r: 84, c: '#ffce88', i: .75 }], rim: [-1, 0, '#ffe2a0', .45] });
    dust(b, f, 9, 12, ['#ffe9a8', '#f3c56c'], 26, 68, 1);
  },
  believer(b, f) {
    nightSky(b, 60, 51, f, 26); city(b, 56, 9, true); floor(b, 61, R.stone, 5);
    const g = [0, .06, -.05, .04][f & 3], L = [{ x: 17, y: 48, r: 34, c: '#ffb060', i: 1 + g }, { x: 45, y: 52, r: 40, c: '#ffb868', i: 1.1 - g }, { x: 78, y: 48, r: 34, c: '#ffb060', i: 1 + g }];
    b.light('#4a5088', L);
    const at = (o, x, y, k) => place(b, { ...o, f: f + k }, x, y, { amb: '#5a5a90', lights: [{ x: x + 28, y: y + 31, r: 34, c: '#ffc47c', i: 1.15 }] });
    at({ head: 'turban', skin: 'tan', hair: 'grey', wrap: 'linen', robe: 'brown', sash: 'umber', pose: 'lamp' }, -11, 14, 1);
    at({ head: 'short', skin: 'olive', hair: 'black', robe: 'teal', sash: 'umber', pose: 'lamp' }, 45, 14, 2);
    at({ head: 'braid', skin: 'fair', hair: 'chestnut', robe: 'olive', sash: 'cream', pose: 'lamp', hem: 8.5 }, 65, 23, 3);
    at(LOOK.believer, 17, 21, 0);
    // redraw flames on top so that every lamp stays bright
    flame(b, 17, 14 + 32, f + 1); flame(b, 73, 14 + 32, f + 2); flame(b, 93, 23 + 32, f + 3); flame(b, 45, 21 + 32, f); vignette(b, .45);
  },
  priest(b, f) {
    wall(b, 0, 0, CW, 66, R.stone, 61); for (const x of [6, 40, 74]) { b.rect(x, 18, 24, 48, '#0d0a14'); b.ell(x + 12, 18, 12, 11, '#0d0a14'); for (let a = 0; a <= 12; a++) { const t = Math.PI * a / 12; b.p(x + 12 - Math.cos(t) * 13, 18 - Math.sin(t) * 12, R.stone[3]); } }
    floor(b, 66, R.stone, 7);
    const g = [0, .07, -.05, .05][f & 3], L = [{ x: 52, y: 66, r: 60, c: '#ff6a38', i: 1.35 + g }, { x: 12, y: 14, r: 34, c: '#ff9a48', i: .9 }, { x: 92, y: 14, r: 34, c: '#ff9a48', i: .9 }];
    b.light('#3a2c4c', L); torch(b, 12, 18, f); torch(b, 92, 18, f + 2);
    const P = (x, y, o, flip) => place(b, { ...LOOK.priest, ...o }, x, y, { amb: '#5c4a6c', lights: flip ? [{ x: x + 56 - (52 - x), y: 66, r: 58, c: '#ff7a44', i: 1.2 + g }] : [{ x: 52, y: 66, r: 58, c: '#ff7a44', i: 1.2 + g }], flip, rim: [0, 1, '#ff8a50', .5] });
    smoke(b, 40, 60, 60, f, { w0: 6, w1: 13, sway: -22, density: .74, seed: 4, ramp: ['#1c1424', '#251a2a', '#2f2232', '#3d2c38', '#4f3a40'] }); smoke(b, 66, 60, 60, f + 3, { w0: 6, w1: 13, sway: 20, density: .78, seed: 8, ramp: ['#1c1424', '#251a2a', '#2f2232', '#3d2c38', '#4f3a40'] });
    P(24, 7, { hy: 0 }); P(1, 15, { hx: 3, hy: 2 }); P(47, 15, { hx: 3, hy: 2 }, true);
    brazier(b, 52, 66, f, 14, 13); sparks(b, 52, 62, 24, 40, f, 9, 5); vignette(b, .5);
  },
  judas(b, f) {
    nightSky(b, 60, 71, f, 16);
    field(b, 0, 34, CW, 30, ['#12132f', '#2a1c34', '#5a2c30', '#a0502c', '#e08a38'], (x, y) => clamp(1 - Math.hypot((x - 24) / 52, (y - 54) / 22), 0, 1) * .9);
    for (let x = 0; x < CW; x++) { const t = Math.round(56 + Math.sin(x * .07) * 2); for (let y = t; y < CH; y++) b.p(x, y, '#150f1c'); }
    for (let i = 0; i < 7; i++) { const x = 3 + i * 8 + (i % 2) * 2, y = 44 + (i % 3) * 2; b.ell(x, y, 2.4, 2.8, '#1c121c'); b.rect(x - 3, y + 2, 7, 16, '#1c121c'); if (i % 2) { b.rect(x + 3, y - 14, 1, 22, '#2a1a20'); b.p(x + 3, y - 15, '#c9cbd6'); b.p(x + 3, y - 16, '#8d90a2'); } else { b.rect(x + 3, y - 8, 1, 12, '#3a2018'); fire(b, x + 3, y - 9, 4, 7, f + i); } }
    const t = new Buf(CW, CH); t.limb(94, 80, 90, 48, 5, 4, R.wood); t.limb(90, 48, 76, 30, 3.4, 1.8, R.wood); t.limb(90, 48, 104, 28, 3.4, 2, R.wood); for (let i = 0; i < 120; i++) { const a = hash(i, 1, 77), c = hash(i, 2, 77); t.map(64 + a * 42, 2 + c * 27 + Math.pow(Math.abs(a - .55) * 2, 2) * 8, ['.L', 'LM', 'ML', 'L.'], { L: pick(R.leaf, .3 + hash(i, 3, 77) * .35), M: pick(R.leaf, .55 + hash(i, 4, 77) * .35) }); } t.outline(null); t.light('#5a5c88', [{ x: 20, y: 50, r: 90, c: '#ff8a40', i: .7 }]); b.blit(t, 0, 0);
    earth(b, 71, ['#0e0b14', '#191220', '#2a1c24', '#4a2e28'], 4, 1);
    place(b, { ...LOOK.judas }, 24, 17, { amb: '#6a6288', lights: [{ x: 18, y: 44, r: 62, c: '#ff9a50', i: .95 }, { x: 53, y: 46, r: 20, c: '#ffe0b0', i: .3 }], rim: [-1, 0, '#ff9c50', .85] });
    for (const [x, y] of [[38, 74], [44, 76], [66, 75], [72, 73], [60, 77]]) { b.rect(x, y, 2, 1, (x + f) % 8 === 0 ? '#ffffff' : '#d5d7e2'); b.p(x + 1, y + 1, '#7a7d92'); } vignette(b, .5);
  },
  caiaphas(b, f) {
    wall(b, 0, 0, CW, 66, R.stone, 81); pillar(b, 30, 0, 68, 12, R.sand); pillar(b, 90, 0, 68, 12, R.sand);
    for (const [x, w] of [[0, 14], [58, 16]]) for (let y = 0; y < 46 - (x ? 4 : 0); y++) for (let i = 0; i < w; i++) b.p(x + i, y, pick(R.crimson, .5 + Math.sin(i * 1.1 + y * .03) * .28 - (y > 40 ? .1 : 0)));
    b.rect(0, 0, CW, 4, (x, y) => R.gold[y === 3 ? 0 : (x >> 1) % 4 === 0 ? 3 : 1]); floor(b, 66, R.sand, 7);
    const g = [0, .06, -.05, .05][f & 3], L = [{ x: 20, y: 40, r: 78, c: '#ffa858', i: 1.3 + g }]; b.light('#463a5c', L);
    for (const [x, fl] of [[4, 0], [58, 1]]) place(b, { ...LOOK.priest, robe: 'umber', edge: null }, x, 12, { amb: '#4a3c58', lights: [{ x: 20, y: 40, r: 60, c: '#ff9a50', i: .7 }], flip: fl });
    brazier(b, 14, 56, f, 12, 16);
    place(b, { ...LOOK.caiaphas }, 30, 17, { amb: '#7a6a84', lights: [{ x: 14, y: 36, r: 84, c: '#ffcc88', i: 1 + g }], rim: [-1, 0, '#ffd48c', .6] }); sparks(b, 14, 48, 14, 34, f, 6, 2); vignette(b, .5);
  },
  medium(b, f) {
    field(b, 0, 0, CW, CH, ['#0d0a13', '#1a1420', '#2a2028', '#43322f', '#6b4b38'], (x, y) => .25 + fbm(x / 10, y / 12, 91) * .6 - Math.abs(y - 40) / 160); for (let i = 0; i < 9; i++) { const x = hash(i, 1, 93) * CW, h = 6 + hash(i, 2, 93) * 16; b.poly([[x - 4, -1], [x + 4, -1], [x, h]], (X, Y, n) => n < .4 ? '#3a2c30' : '#1a1420'); }
    earth(b, 68, ['#120c14', '#22171c', '#3a2824', '#5c4030'], 8, 1);
    const g = [0, .08, -.06, .05][f & 3], L = [{ x: 76, y: 60, r: 68, c: '#ffb468', i: 1.35 + g }]; b.light('#5a4c70', L);
    smoke(b, 76, 58, 60, f, { w0: 5, w1: 22, sway: 3, density: .42, seed: 7, ramp: ['#1c1a2a', '#2e2c44', '#474864', '#656a86', '#8a92a8'] });
    // what she sees: an old man wrapped in a robe
    const gh = person({ head: 'elder', skin: 'olive', hair: 'white', robe: 'cream', mantle: 'linen', gap: .3, pose: 'down', veil: 'linen' });
    for (let y = 0; y < gh.h; y++) for (let x = 0; x < gh.w; x++) if (gh.has(x, y)) { const c = rgb(gh.get(x, y)), l = (c[0] * .3 + c[1] * .6 + c[2] * .1) / 255, k = y > 38 ? (y - 38) / 16 : 0, wob = Math.round(Math.sin(y * .35 + f / 8 * 6.283) * (y > 30 ? 1.2 : .5)); if (dith(x, y) > k * 1.15 - .05 && (y < 26 || l > .1)) b.p(48 + x + wob, y - 1, l > .88 ? '#eef0ea' : l > .7 ? '#c3cdd6' : l > .5 ? '#93a0b8' : l > .3 ? '#67708f' : l > .16 ? '#444a6a' : '#262a44'); }
    brazier(b, 76, 66, f, 15, 12); sparks(b, 76, 56, 22, 44, f, 8, 6);
    place(b, { ...LOOK.medium }, 4, 17, { amb: '#6c5e84', lights: [{ x: 74, y: 56, r: 72, c: '#ffc47c', i: 1.1 + g }], rim: [1, 0, '#ffd79a', .8] }); vignette(b, .5);
  },
  nicodemus(b, f) {
    nightSky(b, 60, 101, f, 22); moon(b, 82, 13, 6);
    for (let i = 0; i < 5; i++) house(b, 62 + i * 9, 36 - i * 3 + (i % 2) * 4, 12, 40, { ramp: R.stone, seed: i + 5, lit: true, windows: i % 2 ? 1 : 0 });
    for (let i = 0; i < 8; i++) b.rect(54 + i * 2, 66 - i * 3, 50, 3, (x, y) => R.stone[(y - (66 - i * 3)) === 0 ? 4 : 2]);
    wall(b, 0, 0, 40, 70, R.stone, 103); b.rect(38, 0, 3, 70, (x) => R.stone[x === 38 ? 4 : x === 39 ? 3 : 1]); b.rect(8, 34, 16, 36, '#1a0e14'); b.ell(16, 34, 8, 8, '#1a0e14'); floor(b, 68, R.stone, 9);
    const g = [0, .06, -.05, .04][f & 3]; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const i = (y * CW + x) * 4, k = clamp((x - 34) / 26, 0, 1), s = Math.floor(k * 4 + dith(x, y)) / 4, w = [1.02, .42, .34], c = [.42, .58, 1.05]; for (let q = 0; q < 3; q++) b.d[i + q] *= lerp(w[q], c[q], s); }
    torch(b, 31, 22, f);
    place(b, { ...LOOK.nicodemus }, 24, 17, { amb: '#6e6a90', lights: [{ x: 20, y: 34, r: 40, c: '#ff8a58', i: .7 }, { x: 70, y: 52, r: 34, c: '#ffd890', i: .85 + g }, { x: 92, y: 20, r: 56, c: '#7ab0ff', i: .55 }], rim: [1, 0, '#9cc8ff', .6] });
    vignette(b, .45);
  },
  saul(b, f) {
    field(b, 0, 0, CW, CH, ['#0b0a12', '#16131d', '#25202b', '#3d3540', '#665a5c', '#a39480'], (x, y) => { const a = Math.abs(x - 44 + y * .12) / (8 + y * .3); return clamp(1 - a, 0, 1) * (.9 - y / 170) + (fbm(x / 9, y / 13, 111) - .5) * .42 + .14; });
    for (let i = 0; i < 8; i++) { const x = hash(i, 1, 113) * CW, h = 5 + hash(i, 2, 113) * 14; b.poly([[x - 5, -1], [x + 5, -1], [x + 1, h]], (X, Y, n) => n < .35 ? '#4a4048' : '#1a1620'); }
    earth(b, 69, ['#110e16', '#201a24', '#37303a', '#5e535a'], 12, 2);
    // the silence that stands behind him
    const s = new Buf(CW, CH); for (let y = 3; y < 80; y++) { const hw = y < 21 ? 8.5 * Math.sin(Math.PI * clamp((y - 1) / 26, 0, .62)) : y < 30 ? lerp(8, 14, (y - 21) / 9) : 14 + (y - 30) * .12, c = 84 + Math.sin(y * .1 + f / 8 * 6.283) * .6, rag = y > 60 ? noise(y / 3, 1, 5) * 3 : noise(y / 4, 2, 5) * 1.6; for (let x = Math.round(c - hw - rag); x < c + hw + rag; x++) { const n = (x - c) / hw, st = noise(x / 2.2 + 40, y / 17, 6); s.p(x, y, n < -.84 ? '#3c3646' : st > .66 && y > 22 ? '#1f1a29' : st > .5 && y > 22 ? '#15111d' : '#0a0810'); } } b.blit(s, 0, 0);
    place(b, { ...LOOK.saul, kneel: true, pose: 'grief', hx: -3, hy: 5, hat: (t, x, y) => { for (const k of [5, 6, 11, 12]) t.p(x + k, y + 10, EYEWHITE); t.p(x + 6, y + 14, MOUTH); t.p(x + 9, y + 14, MOUTH); for (let j = 0; j < 5; j++) for (let i = 0; i < 15; i++) { const c = { u: R.gold[0], v: R.gold[1], w: R.gold[2], x: R.gold[3], y: R.gold[4], r: '#c2263a' }[CROWN[j][i]]; if (c) t.p(x - 1 + i, y - 1 + j - Math.round((i - 7) * .3), c); } } }, 18, 11, { amb: '#7c7284', lights: [{ x: 40, y: 0, r: 80, c: '#e8dcc0', i: .75 }], rim: [0, -1, '#fff0d0', .7] });
    part(b, t => { for (let i = 0; i < 46; i++) { t.p(10 + i, 76 - Math.round(i * .06), R.wood[4]); t.p(10 + i, 77 - Math.round(i * .06), R.wood[2]); } t.map(56, 71, ['.EDC....', 'wEEEDDC.', 'wEDDDDDC', 'wDDCCC..'], { E: '#f2f0ea', D: '#b9bac4', C: '#767a8c', w: R.gold[3] }); });
    dust(b, f, 12, 13, ['#a39480', '#665a5c'], 4, 66, -1); vignette(b, .5);
  },
};
const scene = (id, f = 0) => { const b = new Buf(CW, CH); SCENE[id](b, f & 7); return b; };

/* ------------------------------------------------------------------ townsfolk: what players look like, so that nobody's role shows */
Object.assign(HEAD, {
  youth: [
    '......bbbb......',
    '...bbbccccbbb...',
    '..bccccddcccbb..',
    '.bccdddcccccccb.',
    '.bcdddccccccccb.',
    '.bccccccbbccccb.',
    '.bbcbb4b33bb3cb.',
    '.bb44444433332b.',
    '.b342214412232b.',
    '.233io4433oi321.',
    '.1234o4443o3221.',
    '..233444233321..',
    '..233344333221..',
    '...2334mm3221...',
    '....23333221....',
    '......2221......',
  ],
  bun: [
    '......bccb......',
    '.....bcddcb.....',
    '....bbbccbbb....',
    '...bccddcccbb...',
    '..bcdddccccccb..',
    '.bcddccbbcccccb.',
    '.bcccb4433bbccb.',
    '.bcb444443333cb.',
    '.bc4221441222cb.',
    '.bb3io4433oi2bb.',
    '.2b34o4443o32b1.',
    '.x233444233321x.',
    '..233344333221..',
    '...2334mm3221...',
    '....23333221....',
    '......2221......',
  ],
  keffi: [
    '.....CDDDCC.....',
    '...CDEEDDDCCB...',
    '..CDEEDDDDCCCB..',
    '.CDEDDDDDDCCCCB.',
    '.GGHHHHHHHHGGGF.',
    '.FGGGGGGGGGGFFF.',
    '.CDCCCCCCCCCCBB.',
    'CDDb44444333bCBB',
    'CDC4221441222CBB',
    'CDC3io4433oi2CBB',
    'CDC34o4443o32CBB',
    'CDCb34442332bCBB',
    'CDDbbccccccbbCBB',
    'CDDbcc2mm2ccbCBB',
    'CDDCbccddccbCCBB',
    'CDDDCbccccbCCCBB',
    'CDDDCCbccbCCCCBB',
    '.CDDCC.bb.CCCBB.',
  ],
});
const F = (head, skin, hair, robe, o = {}) => ({ head, skin, hair, robe, pose: 'lamp', ...o });
const FOLK = [
  F('scarf', 'olive', 'black', 'rose', { wrap: 'sand', mantle: 'sand', gap: .5 }),
  F('short', 'olive', 'black', 'teal', { sash: 'umber' }),
  F('braid', 'fair', 'chestnut', 'olive', { sash: 'cream' }),
  F('turban', 'tan', 'black', 'linen', { wrap: 'ochre', mantle: 'blue', gap: .4 }),
  F('bun', 'tan', 'black', 'violet', { sash: 'gold' }),
  F('keffi', 'olive', 'brown', 'brown', { wrap: 'cream', wrap2: 'crimson' }),
  F('curly', 'deep', 'black', 'ochre', { sash: 'brown' }),
  F('scarf', 'fair', 'chestnut', 'linen', { wrap: 'blue', mantle: 'blue', gap: .5 }),
  F('youth', 'olive', 'chestnut', 'maroon', { sash: 'sand' }),
  F('elder', 'fair', 'grey', 'blue', { sash: 'linen' }),
  F('braid', 'deep', 'black', 'rose', { sash: 'gold' }),
  F('turban', 'fair', 'chestnut', 'grey', { wrap: 'teal', sash: 'teal' }),
  F('scarf', 'tan', 'black', 'violet', { wrap: 'rose', mantle: 'rose', gap: .5 }),
  F('keffi', 'deep', 'black', 'cream', { wrap: 'olive', wrap2: 'gold', mantle: 'olive', gap: .45 }),
  F('youth', 'deep', 'black', 'blue', { sash: 'cream' }),
  F('bun', 'fair', 'brown', 'teal', { sash: 'sand' }),
  F('short', 'tan', 'chestnut', 'umber', { mantle: 'ochre', drape: true, sleeve: 'umber' }),
  F('scarf', 'deep', 'black', 'cream', { wrap: 'teal', mantle: 'teal', gap: .5 }),
  F('elder', 'tan', 'brown', 'maroon', { sash: 'gold' }),
  F('braid', 'olive', 'black', 'cream', { mantle: 'crimson', gap: .5 }),
  F('curly', 'olive', 'chestnut', 'grey', { mantle: 'violet', drape: true, sleeve: 'grey' }),
  F('turban', 'deep', 'grey', 'crimson', { wrap: 'cream', sash: 'cream' }),
  F('youth', 'fair', 'brown', 'leaf', { sash: 'sand' }),
  F('scarf', 'olive', 'grey', 'umber', { wrap: 'grey', mantle: 'grey', gap: .5 }),
  F('bun', 'olive', 'chestnut', 'ochre', { sash: 'maroon' }),
  F('keffi', 'tan', 'grey', 'teal', { wrap: 'linen', wrap2: 'blue' }),
  F('short', 'deep', 'grey', 'violet', { sash: 'sand' }),
  F('curly', 'fair', 'brown', 'blue', { mantle: 'cream', gap: .5 }),
];

/* ------------------------------------------------------------------ a player's window: the lamp is lit while they are awake
 * 40 x 44. o: {look, state: awake | asleep | empty, time: day | night | dusk, camp: blue | red | grey, f} */
const WW = 40, WH = 44;
const inArch = (x, y) => { const dx = x + .5 - 20; return x >= 6 && x < 34 && y < 39 && (y >= 17 || dx * dx + Math.pow((y + .5 - 17), 2) < 14 * 14); };
const STONE_TIME = { day: '#ffffff', dusk: '#e6a58c', dawn: '#e9b9b0', night: '#5a62a0', late: '#8a72a8' };
const GOLDARCH = ['#3a2008', '#8a5016', '#c98a24', '#f2c044', '#ffe994'];
function playerWindow(o) {
  const glory = o.camp === 'glory', ring = o.speaking || glory ? GOLDARCH : R.sand, b = new Buf(WW, WH), f = o.f || 0, asleep = o.state === 'asleep', empty = o.state === 'empty', time = o.time || 'day', amb = STONE_TIME[time];
  // stone surround
  for (let y = 0; y < 40; y++) for (let x = 3; x < 37; x++) if (!inArch(x, y)) { const dx = x + .5 - 20, dy = y + .5 - 17, d = Math.sqrt(dx * dx + dy * dy); if (y < 17 ? d < 17 : true) { const seam = y < 17 ? Math.floor((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 9)) !== Math.floor((Math.atan2(dy, dx + 1) + Math.PI) / (Math.PI / 9)) && d > 14.6 : (y - 17) % 7 === 6; b.p(x, y, seam ? ring[1] : dx < 0 ? ring[4] : ring[dy < -8 ? 4 : 2]); } }
  if (ring === R.sand) b.light(amb);
  // the room behind
  const glow = o.camp ? { blue: '#5aa2ff', red: '#ff4a3c', grey: '#b9a8d8', glory: '#ffd260' }[o.camp] || '#ffb45c' : '#ffb45c', g = [0, .07, -.05, .04][f & 3];
  const room = new Buf(WW, WH);
  for (let y = 0; y < 40; y++) for (let x = 0; x < WW; x++) if (inArch(x, y)) { const n = Math.floor(y / 6), s = (y % 6 === 5) || ((x + (n % 2) * 6) % 12 === 11); room.p(x, y, s ? '#5a4650' : '#7d6468'); }
  const lit = !asleep && !empty, base = glory ? '#b48a50' : o.camp ? '#6a6278' : time === 'day' ? '#77708c' : '#3f4272';
  room.light(empty ? '#1c1c38' : asleep ? '#26284e' : base, lit ? [{ x: 20, y: 30, r: 27, c: glow, i: (o.camp ? 1.5 : 1.15) + g }] : []);
  if (glory) for (let y = 0; y < 39; y++) for (let x = 0; x < WW; x++) if (inArch(x, y)) { const d = Math.hypot(x - 19.5, y - 14), ray = Math.sin(Math.atan2(y - 14, x - 19.5) * 9 + (f & 3) * .35) > 0, q = 1.5 - d / 17; room.p(x, y, ray ? (q > dith(x, y) ? '#fff0b8' : '#ffd879') : (q > dith(x, y) + .35 ? '#ffd879' : '#e8a84c')); }
  b.blit(room, 0, 0);
  if (!empty) {
    const s = person({ ...o.look, asleep, lit: false, f });
    if (!asleep) s.rim(0, 1, glow, .25);
    s.light(asleep ? '#6a73b4' : glory ? '#e6d2b0' : o.camp ? '#a59cb0' : time === 'day' ? '#cfc4cf' : '#8a86b4', lit ? [{ x: 28, y: 33, r: 25, c: glow, i: (o.camp ? .7 : .62) + g }] : []);
    for (let y = 0; y < 39; y++) for (let x = 0; x < WW; x++) if (inArch(x, y)) { const X = x + 8, Y = y; if (s.has(X, Y)) b.p(x, y, s.get(X, Y)); }
    if (lit && (o.look.pose === 'lamp')) flame(b, 20, 32, f);
    if (asleep) for (let i = 0; i < 6; i++) { const y = 31 - i, x = 20 + Math.round(Math.sin(i * .9 + f * .785) * (1 + i * .1)); if (dith(x, y + f) > i / 8) b.p(x, y, i < 5 ? '#8f97c4' : '#666fa4'); }
  }
  // inner shadow under the arch, then the sill
  for (let y = 0; y < 39; y++) for (let x = 6; x < 34; x++) if (inArch(x, y) && (!inArch(x, y - 1) || !inArch(x - 1, y))) b.p(x, y, mix(b.has(x, y) ? b.get(x, y) : '#000000', '#0c0914', .6));
  const sill = new Buf(WW, WH); sill.rect(1, 38, 38, 1, R.sand[4]); sill.rect(1, 39, 38, 3, (x, y) => x > 26 ? R.sand[2] : R.sand[3]); sill.rect(2, 42, 36, 1, R.sand[0]); sill.light(glory ? '#ffe9b0' : amb, lit && time !== 'day' ? [{ x: 20, y: 36, r: 20, c: glow, i: .55 + g }] : []); b.blit(sill, 0, 0);
  return b;
}

/* seamless stone for walls */
function wallTile(time) {
  const W = 96, H = 48, b = new Buf(W, H), ramp = R.sand, bh = 8;
  for (let row = 0; row < H / bh; row++) { const cuts = []; let x = Math.floor(hash(row, 1, 5) * 12); const x0 = x; while (x < W + x0 - 8) { cuts.push(x); x += 13 + Math.floor(hash(x, row, 6) * 10); } if (W + x0 - cuts[cuts.length - 1] < 8) cuts.pop();
    for (let k = 0; k < cuts.length; k++) { const a = cuts[k], e = k + 1 < cuts.length ? cuts[k + 1] : W + x0, v = hash(k, row, 7); for (let X = a; X < e; X++) for (let j = 0; j < bh; j++) { const x = X % W, y = row * bh + j; let c = j === bh - 1 || X === e - 1 ? 1 : j === 0 || X === a ? 3 : 2; if (c === 2) { if (hash(x, y, 8) > .93) c = 1; else if (v > .7) c = 3; else if (hash(x, y, 9) > .9) c = 3; } b.p(x, y, mix(ramp[c], ramp[2], c === 1 ? .25 : .45)); } } }
  b.light({ day: '#e9dccb', dusk: '#c98a78', dawn: '#cf9f98', night: '#3b4180', late: '#5c4a84' }[time] || '#ffffff');
  return b;
}

/* ------------------------------------------------------------------ the town, any width. time: night | late (the hour before dawn) | dawn | day | dusk */
const SKY = {
  night: ['#0a0b22', '#10133a', '#181d50', '#263069', '#3d4a8c', '#6a6aa0'],
  late: ['#0c0d2a', '#15164a', '#2b2464', '#593a78', '#a3587a', '#eda676'],
  dawn: ['#2b2c62', '#514080', '#8c5488', '#cf7a78', '#f3ad78', '#fbdc9c'],
  day: ['#4d86bd', '#6ba2cc', '#8fbcd6', '#b5d3da', '#d9e4d6', '#f3ecd0'],
  dusk: ['#241c4c', '#4a2a5e', '#8a3c5c', '#c95f4c', '#ee9850', '#fbce7c'],
};
const TOWNLIGHT = { night: '#4a5296', late: '#74639c', dawn: '#c48e98', day: '#fff6e6', dusk: '#c07a72' };
function temple(b, x, y, w) { // a columned hall on its platform
  const h = Math.round(w * .52), r = R.sand, g = R.gold; b.rect(x - 8, y - 5, w + 16, 5, (X, Y) => r[Y === y - 5 ? 4 : 2]); b.rect(x - 4, y - 8, w + 8, 3, (X, Y) => r[Y === y - 8 ? 4 : 2]);
  b.rect(x, y - 8 - h, w, h, r[2]); const n = 6; for (let i = 0; i < n; i++) { const cx = x + 2 + Math.round(i * (w - 8) / (n - 1)); b.rect(cx, y - 8 - h + 7, 4, h - 7, (X) => r[X === cx ? 4 : X === cx + 3 ? 1 : 3]); }
  b.rect(x + (w >> 1) - 3, y - 8 - Math.round(h * .62), 7, Math.round(h * .62), '#2a1620'); b.rect(x - 2, y - 8 - h, w + 4, 6, (X, Y) => Y < y - 8 - h + 2 ? g[3] : Y === y - 8 - h + 5 ? r[1] : r[4]); for (let X = x - 2; X < x + w + 2; X += 4) b.rect(X, y - 11 - h, 2, 3, g[3]);
}
function town(w, h, o = {}) {
  const time = o.time || 'night', f = o.f || 0, b = new Buf(w, h), night = time === 'night', late = time === 'late', lit = time !== 'day', hz = Math.round(h * (o.horizon || .6)), cx = w / 2;
  field(b, 0, 0, w, h, SKY[time], (x, y) => clamp(y / hz * .92 + (fbm(x / 34, y / 7, 5) - .5) * .22, 0, 1));
  if (night) { stars(b, hz * .85, Math.round(w * hz / 210), 17, f); const mx = Math.round(w * (o.moonX || .22)), my = Math.round(hz * (o.moonY || .3)); for (let y = my - 26; y < my + 26; y++) for (let x = mx - 26; x < mx + 26; x++) { const q = 1 - Math.hypot(x - mx, y - my) / 26; if (q > 0 && q * .62 > dith(x, y)) b.b(x, y, '#5c6cb8', .5); } moon(b, mx, my, 9); }
  else if (late) { stars(b, hz * .6, Math.round(w * hz / 420), 23, f); const x = Math.round(w * .26), y = Math.round(hz * .56), r = 2 + (f & 1); for (let i = -r; i <= r; i++) { b.p(x + i, y, i ? '#d9c4e8' : '#ffffff'); b.p(x, y + i, i ? '#d9c4e8' : '#ffffff'); } } // the morning star
  else { const sx = Math.round(w * (time === 'dusk' ? .72 : .28)), sy = time === 'day' ? Math.round(hz * .3) : hz - 7; b.ell(sx, sy, 9, 9, time === 'day' ? '#fffbe0' : '#ffe9a0'); b.ell(sx, sy, 6, 6, '#fffdf0'); }
  const L = new Buf(w, h);
  for (let x = 0; x < w; x++) { const t = Math.round(hz - 9 - Math.sin(x * .016 + 1) * 7 - Math.sin(x * .043) * 3); for (let y = t; y < h; y++) L.p(x, y, y === t ? R.olive[3] : fbm(x / 6, y / 4, 2) > .55 ? R.olive[2] : R.olive[1]); }
  for (let i = 0; i < w / 26; i++) cypress(L, Math.round(hash(i, 1, 3) * w), Math.round(hz - 5 - hash(i, 2, 3) * 5), 8 + Math.round(hash(i, 3, 3) * 5));
  const tw = Math.round(clamp(w * .17, 40, 78)), tx = Math.round(w * (o.templeX || .74) - tw / 2); temple(L, tx, hz + 4, tw);
  const r = rng(o.seed || 4), rows = [[hz + 6, 13, .8], [hz + 17, 17, 1]];
  for (const [base, sz, k] of rows) { let x = -8; while (x < w + 6) { const ww = Math.round(sz * (.8 + r() * .7)), hh = Math.round(sz * (.75 + r() * .7)); const skip = k < 1 && x > tx - 16 && x < tx + tw + 6; if (!skip) house(L, x, base - hh, ww, hh + 14, { ramp: k < 1 ? R.stone : R.sand, seed: Math.floor(r() * 999), lit, dome: r() > .78, door: k === 1 && r() > .4 }); x += ww + (r() > .8 ? 4 : -1); } }
  // light the town: at night the temple stands in moonlight, and a fire (o.fire) colours the houses near it
  const glow = night ? [{ x: tx + tw / 2, y: hz - 14, r: tw * 1.1, c: '#93a4ea', i: .8 }] : [];
  if (o.fire != null) glow.push({ x: o.fire, y: hz + 34, r: 62, c: '#ff5a3a', i: 1.1 + [0, .05, -.04, .03][f & 3] });
  const src = L.copy(); L.light(TOWNLIGHT[time], glow);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (src.has(x, y)) { const c = src.get(x, y); if (lit && (c === FIRE.Y || c === FIRE.O)) L.p(x, y, c); }
  b.blit(L, 0, 0);
  // street
  const st = Math.min(h - 6, hz + 26), S = new Buf(w, h); floor(S, st, R.sand, 5);
  if (o.lights || night) S.light(night ? '#3c437e' : TOWNLIGHT[time], (o.lights || [])); else S.light(TOWNLIGHT[time]); b.blit(S, 0, 0); b.rect(0, st, w, 1, night ? '#1a1c40' : R.sand[1]);
  return { buf: b, street: st, horizon: hz, temple: [tx, tw] };
}
/* the title picture: believers with lamps on the left, priests with fire on the right */
function titleScene(w, h, f = 0) {
  const wide = w > 300, y0 = h - 62, left = wide ? [w * .04, w * .115, w * .19] : [-6, 24], right = wide ? [w * .72, w * .80, w * .885] : [w - 50, w - 82];
  const g = [0, .06, -.05, .04][f & 3], lamps = left.map((x, i) => ({ x: x + 28, y: y0 + 40, r: 46, c: '#ffb868', i: .95 + (i % 2 ? g : -g) })), fireX = right[1] + (wide ? 28 : 54), fires = [{ x: fireX, y: y0 + 52, r: 74, c: '#ff5a34', i: 1.15 + g }];
  const T = town(w, h, { time: 'night', f, horizon: (h - 44) / h * (wide ? .9 : .9), moonX: wide ? .2 : .2, moonY: wide ? .5 : 1 - 50 / ((h - 44) * .9), templeX: wide ? .8 : .72, lights: [...lamps, ...fires], fire: fireX }), b = T.buf;
  const looks = [FOLK[5], LOOK.believer, FOLK[1]], who = wide ? looks : [looks[1], looks[2]];
  left.forEach((x, i) => { const X = Math.round(x), Y = y0 + (i % 2 ? 3 : 0); place(b, { ...who[i], f: f + i }, X, Y, { amb: '#7078b4', lights: [{ x: X + 28, y: Y + 32, r: 34, c: '#ffc47c', i: 1.05 }], rim: [-1, 0, '#a9c0ff', .45] }); flame(b, X + 28, Y + 32, f + i); });
  right.forEach((x, i) => { const X = Math.round(x), Y = y0 + (i % 2 ? -1 : 3); place(b, LOOK.priest, X, Y, { amb: '#6a4a70', lights: [{ x: fireX, y: y0 + 56, r: 62, c: '#ff7a44', i: 1.05 + g }], rim: [0, 1, '#ff8a50', .5] }); });
  brazier(b, Math.round(fireX), h - 13, f, 13, 13); sparks(b, fireX, h - 16, 22, 40, f, 8, 5);
  return b;
}

/* ------------------------------------------------------------------ icons, 11 x 11 */
const IC = { K: '#1a1020', W: '#fbf0cc', G: '#f2c044', g: '#c98a24', d: '#8a5016', R: '#c03a3a', r: '#8e1c2c', B: '#4a83bb', b: '#2c5794', S: '#a19da3', s: '#716e7b', L: '#d2cdc7', Y: '#ffdc62', O: '#f7972a', c: '#c67c48', C: '#98512e', P: '#dba172', p: '#b67650', E: '#8ea553', e: '#56793a', V: '#ae90c4', v: '#7f609e' };
const ICON = {
  lamp: ['.....O.....', '.....Y.....', '....OYO....', '....YWY....', '....OWO....', '.....O.....', '.cccccccc..', 'cCCCCCCCcc.', '.CCCCCCC.c.', '..CCCCC....', '...CCC.....'],
  lampout: ['.....s.....', '....s......', '.....s.....', '......s....', '.....s.....', '...........', '.ssssssss..', 'sSSSSSSSss.', '.SSSSSSS.s.', '..SSSSS....', '...SSS.....'],
  mic: ['....WWW....', '...WLLLW...', '...WLLLW...', '...WLLLW...', '.W.WLLLW.W.', '.W.WLLLW.W.', '.W..WWW..W.', '..W.....W..', '...WWWWW...', '.....W.....', '...WWWWW...'],
  micoff: ['R...WWW....', '.R.WLLLW...', '..RWLLLW...', '...RLLLW...', '.W.WRLLW.W.', '.W.WLRLW.W.', '.W..WWR..W.', '..W....RW..', '...WWWWWR..', '.....W...R.', '...WWWWW..R'],
  hand: ['....W.W....', '..W.W.W....', '..W.W.W.W..', '..W.W.W.W..', '..WWWWW.W..', '..WWWWWWW..', 'W.WWWWWWW..', 'WWWWWWWWW..', '.WWWWWWWW..', '..WWWWWW...', '...WWWWW...'],
  send: ['W..........', 'WWW........', '.WWWW......', '.WWWWWW....', '..WWWWWWW..', '..WWWWWWWWW', '..WWWWWWW..', '.WWWWWW....', '.WWWW......', 'WWW........', 'W..........'],
  eye: ['...........', '...........', '...WWWWW...', '..WLLLLLW..', '.WLLbBbLLW.', 'WLLbBKBbLLW', '.WLLbBbLLW.', '..WLLLLLW..', '...WWWWW...', '...........', '...........'],
  shield: ['.WWWWWWWWW.', '.WBBBBBbbW.', '.WBBBBBbbW.', '.WBBWWBbbW.', '.WBWWWWbbW.', '.WBBWWBbbW.', '.WBBWWBbbW.', '..WBBBbbW..', '..WBBbbbW..', '...WBbbW...', '....WWW....'],
  hood: ['....sss....', '...sKKKs...', '..sKKKKKs..', '.sKKpppKKs.', '.sKpPPPpKs.', '.sKpKPKpKs.', '.sKpPPPpKs.', '.sKSLLLSKs.', 'sKKKSLSKKKs', 'sKKKKSKKKKs', 'sKKKRRRKKKs'],
  purse: ['...L.LL....', '..LWLWWL...', '..cLcLcCc..', '...cccC....', '...RRRR....', '..cccCCC...', '.ccccCCCC..', 'ccccccCCCC.', 'cccccCCCCC.', '.ccCCCCCd..', '..CCCCdd...'],
  up: ['.....WW....', '....WPW....', '....WPW....', '...WPPW....', '.WWWPPWWWW.', 'WBWPPPPPPPW', 'WBWPPPPPPW.', 'WBWPPPPPPPW', 'WBWPPPPPPW.', 'WBWPPPPPW..', '.WWWWWWW...'],
  down: ['.WWWWWWW...', 'WRWPPPPPW..', 'WRWPPPPPPW.', 'WRWPPPPPPPW', 'WRWPPPPPPW.', 'WRWPPPPPPPW', '.WWWPPWWWW.', '...WPPW....', '....WPW....', '....WPW....', '.....WW....'],
  moon: ['...WWW.....', '..WWW......', '.WWW.......', '.WWW.......', 'WWWW.......', 'WWWW.......', 'WWWWW......', '.WWWWW...W.', '.WWWWWWWWW.', '..WWWWWWW..', '....WWW....'],
  sun: ['.....G.....', '.G...G...G.', '..G.....G..', '....YYY....', '...YYYYY...', 'GG.YYYYY.GG', '...YYYYY...', '....YYY....', '..G.....G..', '.G...G...G.', '.....G.....'],
  dice: ['.WWWWWWWWW.', 'WLLLLLLLLLW', 'WLKKLLLKKLW', 'WLKKLLLKKLW', 'WLLLLLLLLLW', 'WLLLKKKLLLW', 'WLLLKKKLLLW', 'WLKKLLLKKLW', 'WLKKLLLKKLW', 'WLLLLLLLLLW', '.WWWWWWWWW.'],
  link: ['...........', '......WWWW.', '.....W....W', '....W..W..W', '.WWW..W...W', 'W....W...W.', 'W...W..WWW.', 'W..W..W....', 'W....W.....', '.WWWW......', '...........'],
  scroll: ['.gGGGGGGGg.', 'gGWWWWWWWGg', '.gWWWWWWWg.', '..WddddWW..', '..WWWWWWW..', '..WdddddW..', '..WWWWWWW..', '..WdddWWW..', '.gWWWWWWWg.', 'gGWWWWWWWGg', '.gGGGGGGGg.'],
  stone: ['...........', '...........', '...........', '...SSSS....', '..SLLSSS...', '.SLLSSSSS..', '.SLSSSSSs..', '.SSSSSSss..', '..SSSSss...', '...ssss....', '...........'],
  check: ['...........', '.........E.', '........EE.', '.......EEe.', '......EEe..', '.E...EEe...', '.EE.EEe....', '..EEEe.....', '...Ee......', '...........', '...........'],
  cross: ['...........', '.RR.....RR.', '.RRR...RRr.', '..RRR.RRr..', '...RRRRr...', '....RRr....', '...RRRRr...', '..RRr.RRr..', '.RRr...RRr.', '.Rr.....Rr.', '...........'],
  people: ['...........', '..WWW......', '.WWWWW.LLL.', '.WWWWWLLLLL', '..WWW.LLLLL', '...W...LLL.', '.WWWWW..L..', 'WWWWWWWLLLL', 'WWWWWWWLLLL', 'WWWWWWWLLLL', '...........'],
  key: ['...GGG.....', '..GgggG....', '..Gg.gG....', '..GgggG....', '...GGG.....', '....G......', '....G......', '....GGG....', '....G......', '....GGG....', '....G......'],
  sleep: ['WWWW.......', '...W.......', '..W........', '.W...WWW...', 'WWWW...W...', '......W....', '.....WWW.WW', '..........W', '.........W.', '.........WW', '...........'],
  sound: ['...........', '....W...W..', '...WW.W..W.', '.WWWW..W..W', 'WWWWW..W..W', 'WWWWW..W..W', 'WWWWW..W..W', '.WWWW..W..W', '...WW.W..W.', '....W...W..', '...........'],
  gear: ['....WWW....', '.WW.WWW.WW.', '.WWWWWWWWW.', '..WWWWWWW..', 'WWWW...WWWW', 'WWWW...WWWW', 'WWWW...WWWW', '..WWWWWWW..', '.WWWWWWWWW.', '.WW.WWW.WW.', '....WWW....'],
  plus: ['...........', '....GGG....', '....GGG....', '....GGG....', '.GGGGGGGGG.', '.GGGGGGGGG.', '.ggggggggg.', '....GGG....', '....GGG....', '....ggg....', '...........'],
  minus: ['...........', '...........', '...........', '...........', '.GGGGGGGGG.', '.GGGGGGGGG.', '.ggggggggg.', '...........', '...........', '...........', '...........'],
  crown: ['...........', '...........', 'G....G....G', 'GG..GGG..GG', 'GGG.GGG.GGG', 'GGGGGGGGGGG', 'GgGgGRGgGgG', 'GGGGGGGGGGG', '.ddddddddd.', '...........', '...........'],
};
const icon = name => { const b = new Buf(11, 11); b.map(0, 0, ICON[name], IC); return b; };

/* ------------------------------------------------------------------ frames for CSS border-image, 8px corners */
function frame(kind) {
  const n = 32, b = new Buf(n, n), box = (i, c) => { for (let k = i; k < n - i; k++) { b.p(k, i, c); b.p(k, n - 1 - i, c); b.p(i, k, c); b.p(n - 1 - i, k, c); } }, cut = (x, y) => { for (const [X, Y] of [[x, y], [n - 1 - x, y], [x, n - 1 - y], [n - 1 - x, n - 1 - y]]) b.clr(X, Y); }, dot = (x, y, c) => { for (const [X, Y] of [[x, y], [n - 1 - x, y], [x, n - 1 - y], [n - 1 - x, n - 1 - y]]) b.p(X, Y, c); };
  const corner = () => { cut(0, 0); cut(1, 0); cut(0, 1); };
  if (kind === 'panel') { b.rect(0, 0, n, n, '#171632'); box(0, '#07060f'); box(1, '#3a3a6e'); box(2, '#23234c'); box(3, '#171632'); corner(); dot(1, 1, '#07060f'); dot(2, 1, '#3a3a6e'); dot(1, 2, '#3a3a6e'); dot(2, 2, '#8a5016'); dot(3, 3, '#f2c044'); dot(4, 3, '#c98a24'); dot(3, 4, '#c98a24'); dot(5, 3, '#8a5016'); dot(3, 5, '#8a5016'); }
  else if (kind === 'field') { b.rect(0, 0, n, n, '#0c0b1d'); box(0, '#04040c'); box(1, '#2b2b58'); for (let k = 2; k < n - 2; k++) { b.p(k, n - 2, '#5a5a96'); b.p(n - 2, k, '#46467c'); } corner(); }
  else if (kind.startsWith('card-')) { const T = { blue: ['#0f2244', '#2c5794', '#1c3467'], red: ['#33081a', '#8e1c2c', '#5b1022'], grey: ['#15141d', '#4c4a5a', '#2f2d3b'] }, side = (x) => kind === 'card-split' ? (x < n / 2 ? T.red : T.blue) : T[kind.slice(5)]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const e = Math.min(x, y, n - 1 - x, n - 1 - y), t = side(x); b.p(x, y, e === 0 ? '#07060f' : e === 1 ? t[1] : e === 2 ? t[2] : e === 3 ? t[0] : e === 4 ? '#07060f' : '#0f0d1c'); } if (kind === 'card-split') for (const y of [1, 2, 3, n - 4, n - 3, n - 2]) { b.p(n / 2 - 1, y, '#f2c044'); b.p(n / 2, y, '#c98a24'); } corner(); dot(1, 1, '#07060f'); dot(2, 2, '#f2c044'); dot(3, 2, '#c98a24'); dot(2, 3, '#c98a24'); }
  else if (kind === 'scroll') { b.rect(0, 0, n, n, '#ead6a6'); box(0, '#2c1812'); box(1, '#8a5a34'); box(2, '#d2b27c'); box(3, '#e2cb98'); corner(); dot(1, 1, '#2c1812'); dot(2, 2, '#8a5a34'); }
  else { const T = { gold: ['#2a1210', '#ffe994', '#f2c044', '#c98a24', '#8a5016'], stone: ['#0c0a1a', '#7d7fb4', '#4a4b80', '#36376a', '#23234c'], red: ['#1c0610', '#f08a6c', '#b02f38', '#8e1c2c', '#5b1022'], blue: ['#0a1026', '#84b6dc', '#3a6fae', '#2c5794', '#1c3467'], off: ['#14131f', '#5a586c', '#44425a', '#383649', '#2b293b'] }[kind];
    b.rect(0, 0, n, n, T[2]); box(0, T[0]); for (let k = 1; k < n - 1; k++) { b.p(k, 1, T[1]); b.p(1, k, k < n - 4 ? T[1] : T[3]); b.p(n - 2, k, T[3]); b.p(k, n - 2, T[4]); b.p(k, n - 3, T[4]); b.p(k, n - 4, T[3]); } b.p(1, 1, T[1]); corner(); dot(1, 1, T[0]); }
  return b;
}

/* just the face, for chat and tight spaces: 28 x 28 */
function face(o) { const w = playerWindow(o), b = new Buf(28, 28); b.blit(w, 0, 0, { sx: 6, sy: 4, sw: 28, sh: 28 }); for (let y = 0; y < 28; y++) for (let x = 0; x < 28; x++) if (!inArch(x + 6, y + 4)) b.clr(x, y); else if (o.speaking && (!inArch(x + 5, y + 4) || !inArch(x + 7, y + 4) || !inArch(x + 6, y + 3) || y === 27 || y === 0)) b.p(x, y, x < 14 ? GOLDARCH[4] : GOLDARCH[3]); return b; }
/* the turn timer is a lamp: the flame sinks as time runs out. p runs 1 to 0 */
function timerLamp(p, f = 0) { const b = new Buf(18, 26), low = p < .2; b.map(4, 17, ['.ECCCCCCD.', 'EBDDCCCCBA', 'BCDCCCCCBA', '.ABCCCBBA.', '...ABBA...', '..ABBBBA..'], { A: R.clay[0], B: R.clay[1], C: R.clay[2], D: R.clay[3], E: R.clay[4] }); if (p > 0) fire(b, 9, 16, 3 + p * 5, 3 + Math.round(p * 12) - (low && f % 2 ? 1 : 0), f); else for (let i = 0; i < 7; i++) b.p(9 + Math.round(Math.sin(i * .9 + f * .785)), 15 - i, i < 3 ? '#8f97c4' : '#666fa4'); return b; }

/* gold corners around a chosen window */
function brackets(w = 40, h = 47, len = 9) { const b = new Buf(w, h), g = R.gold; for (const [x, y, dx, dy] of [[0, 0, 1, 1], [w - 1, 0, -1, 1], [0, h - 1, 1, -1], [w - 1, h - 1, -1, -1]]) for (let k = 0; k < len; k++) for (let j = 0; j < 2; j++) { b.p(x + dx * k, y + dy * j, j ? g[2] : g[3]); b.p(x + dx * j, y + dy * k, j ? g[2] : g[3]); } return b; }
/* roles whose card pose is too wide for a window */
const WINDOW_POSE = { jesus: { pose: 'heart' }, peter: { pose: 'tuck' }, samson: { pose: 'tuck' }, stephen: { pose: 'heart' }, medium: { pose: 'tuck' }, caiaphas: { pose: 'tuck' }, nicodemus: { pose: 'lamp', robe: 'black' }, saul: { pose: 'down' }, believer: { pose: 'lamp' } };

/* the back of every role card: a lamp in a dark window. 104 x 190 */
function cardBack(f = 0) {
  const w = 104, h = 190, b = new Buf(w, h), t = wallTile('night'), cx = 52, cy = 74, r = 31, bot = 142, g = [0, .07, -.05, .04][f & 3];
  for (let y = 0; y < h; y += 48) for (let x = 0; x < w; x += 96) b.blit(t, x, y);
  const dist = (x, y) => y < cy ? Math.hypot(x + .5 - cx, y + .5 - cy) : Math.abs(x + .5 - cx), sky = new Buf(w, h);
  nightSky(sky, 128, 23, f, 26); moon(sky, 38, 66, 6);
  for (let i = 0, x = 14; x < 92; i++) { const ww = 9 + Math.floor(hash(i, 1, 41) * 8), hh = 12 + Math.floor(hash(i, 2, 41) * 12); house(sky, x, 128 - hh, ww, hh + 14, { ramp: R.stone, seed: 60 + i, lit: true, dome: hash(i, 3, 41) > .7 }); x += ww; }
  const src = sky.copy(); sky.light('#7f86c4', [{ x: 70, y: 112, r: 46, c: '#ffb45c', i: .9 + g }]); for (let y = 0; y < bot; y++) for (let x = 0; x < w; x++) if (src.has(x, y)) { const c = src.get(x, y); if (c === FIRE.Y || c === FIRE.O) sky.p(x, y, c); }
  b.light('#ffffff', [{ x: 70, y: 112, r: 74, c: '#ff9a48', i: .55 + g }]);
  const ringB = new Buf(w, h); for (let y = 0; y < bot; y++) for (let x = 0; x < w; x++) { const d = dist(x, y); if (d < r) { if (sky.has(x, y)) b.p(x, y, d > r - 2 ? mix(sky.get(x, y), '#07060f', .7) : sky.get(x, y)); else b.p(x, y, '#0c0f2c'); } else if (d < r + 6) { const dx = x + .5 - cx, dy = y + .5 - cy, k = Math.PI / 13, seam = y < cy ? Math.floor((Math.atan2(dy, dx) + Math.PI) / k) !== Math.floor((Math.atan2(dy, dx + 1) + Math.PI) / k) : (y - cy) % 11 === 10; ringB.p(x, y, seam || d > r + 5 ? R.sand[1] : dx < 0 ? R.sand[3] : R.sand[dy < -20 ? 3 : 2]); } }
  ringB.rect(cx - r - 10, bot, r * 2 + 20, 2, R.sand[4]); ringB.rect(cx - r - 10, bot + 2, r * 2 + 20, 5, (x) => R.sand[x > 74 ? 2 : 3]); ringB.rect(cx - r - 8, bot + 7, r * 2 + 16, 2, R.sand[0]);
  ringB.light('#747cb8', [{ x: 70, y: 116, r: 60, c: '#ffb45c', i: 1 + g }]); b.blit(ringB, 0, 0);
  const L = new Buf(w, h), c = R.clay; 
  L.ell(52, 128, 21, 13, (nx, ny) => ny < 0 ? null : pick(c, .66 - nx * .22 - ny * .42)); L.poly([[66, 124], [77, 123], [74, 130], [64, 135]], (x, y) => pick(c, .6 - (y - 123) * .035)); L.ell(52, 128, 21, 3.6, (nx, ny) => ny > .25 ? c[4] : nx * nx + ny * ny > .72 ? c[3] : c[0]); L.rect(44, 140, 16, 2, c[1]); L.outline(); L.light('#b8a8b8', [{ x: 71, y: 116, r: 40, c: '#ffc06a', i: .8 + g }]); b.blit(L, 0, 0);
  fire(b, 73, 122, 9, 21, f); return b;
}

/* only the head, for lists: 20 x 20 */
function headIcon(o) { const s = person({ ...o.look, f: 0 }), b = new Buf(20, 20); s.light('#d8ccd2', [{ x: 28, y: 33, r: 25, c: '#ffb45c', i: .4 }]); for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) if (!((x < 2 || x > 17) && y < 2 && !(x === 1 && y === 1) && !(x === 18 && y === 1))) b.p(x, y, (x + y) % 2 && y > 11 ? '#4a4a86' : '#3c3c74'); b.blit(s, 0, 0, { sx: 18, sy: 4, sw: 20, sh: 20 }); return b; }

const Art = { R, SKIN, HAIR, INK, Buf, part, mix, rng, clamp, lerp, dith, pick, toHex, rgb, HEAD, person, LOOK, poses, flame, lamp, PW, PH, CW, CH, scene, SCENE, wall, floor, city, house, nightSky, moon, stars, field, fbm, hash, fire, torch, brazier, smoke, pillar, cypress, vignette, place, FIRE, GLORY, FOLK, playerWindow, wallTile, town, titleScene, icon, ICON, frame, face, timerLamp, brackets, headIcon, cardBack, WINDOW_POSE, WW, WH };
root.Art = Art;
if (typeof module !== 'undefined' && module.exports) module.exports = Art;
})(typeof window !== 'undefined' ? window : globalThis);
