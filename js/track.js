// The road. Everything in the game lives in straight "road space" (x across, y up, s along).
// Each frame we write a small table of path frames ahead of the player; every vertex shader
// bends its geometry through that table. Turns, hills, loops and folding cities are all free.
export const DS = 5, RN = 2048, N = 136, D0 = 40, ROWS = 4;
const M = RN - 1;
const yaw = new Float64Array(RN), pitch = new Float64Array(RN), roll = new Float64Array(RN), side = new Float32Array(RN);
const lamp = new Float32Array(RN * 3), typ = new Float32Array(RN * 4), ext = new Float32Array(RN * 4);
export const table = new Float32Array(N * ROWS * 4);

export const DIST = {
  strip:    { len: [1080, 1800], turn: 0.85, hill: 0.05, two: 0, lamps: 1, area: 0, road: 0 },
  downtown: { len: [1080, 1800], turn: 0.9,  hill: 0.105, two: 0, lamps: 1, area: 0, road: 0 },
  vegas:    { len: [1440, 2160], turn: 0.55, hill: 0.03, two: 0, lamps: 1, area: 6, road: 0 },
  coast:    { len: [1440, 2160], turn: 0.75, hill: 0.03, two: 0, lamps: 1, area: -1, road: 0 },
  oldtown:  { len: [720, 1440], turn: 1.3,  hill: 0.11, two: 0, lamps: 1, area: 5, road: 2 },
  docks:    { len: [1080, 1440], turn: 0.7,  hill: 0.02, two: 0, lamps: 1, area: 4, road: 0 },
  shuto:    { len: [1440, 2160], turn: 1.35, hill: 0.12, two: 0, lamps: 1, area: 2, road: 0 },
  desert:   { len: [1440, 2160], turn: 0.55, hill: 0.10, two: 0, lamps: 0, area: 3, road: 0 },
  tunnel:   { len: [720, 1080], turn: 1.15, hill: 0.06, two: 0, lamps: 0, area: 0, road: 0 },
  bridge:   { len: [1440, 1800], turn: 0.4, hill: 0.09, two: 0, lamps: 1, area: 0, road: 0 },
  forest:   { len: [1440, 2160], turn: 1.25, hill: 0.13, two: 0, lamps: 1, area: 0, road: 0 },
  sky:      { len: [2160, 2880], turn: 0.8, hill: 0.2, two: 0, lamps: 0, area: 0, road: 0 },
};
const R = Math.random, rr = (a, b) => a + R() * (b - a);
const bump = t => t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t) ** 2 * 2;      // integrates to 1
const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };

// the colours that hang over each district
const GEL = { x: [[1, .27, .01], [1, .60, .27], [1, .012, .006], [1, .25, .01]], coast: [[1, .60, .27], [0, .36, .33], [1, .25, .01]], vegas: [[1, .60, .27], [1, .012, .006], [1, .25, .01], [1, .60, .27]], oldtown: [[1, .52, .15], [1, .40, .10], [1, .60, .24]], docks: [[1, .27, .01], [1, .36, .05], [.70, .85, 1], [1, .27, .01]], shuto: [[.70, .85, 1], [0, .055, .80], [1, .25, .01], [.70, .85, 1]], desert: [[.055, .052, .060]] };
// the hues a real gel book has: red, amber, green, sea green, deep blue. anything between them is pulled to the nearest
const gelHue = h => { h = ((h % 1) + 1) % 1; return h < .13 ? h : h < .25 ? .11 : h < .43 ? .38 : h < .52 ? .48 : h < .69 ? .625 : h > .97 ? h : .005; };
// ---------- a city's DNA. Every stretch of road gets one: a colour story, a mix of architecture, how tall, how loud, what grows there, a skyline and a name. No two nights build the same place.
const hsv = (h, s, v) => { h = gelHue(h) * 6; const f = h % 1, q = [[1, f, 0], [1 - f, 1, 0], [0, 1, f], [0, 1 - f, 1], [f, 0, 1], [1, 0, 1 - f]][h | 0]; return q.map(c => v * (1 - s + s * c)); };
// key = the horizon, air = the sky overhead, neon = what hangs over the street
const STORY = [
  { key: .90, air: .70, neon: [.92, .52, .85, .02] }, { key: .04, air: .66, neon: [.05, .90, .10, .55] }, { key: .55, air: .62, neon: [.52, .60, .88, .48] }, { key: .97, air: .75, neon: [.98, .02, .94, .08] },
  { key: .46, air: .58, neon: [.44, .50, .13, .92] }, { key: .11, air: .62, neon: [.10, .07, .13, .58] }, { key: .78, air: .68, neon: [.78, .72, .92, .13] }, { key: .33, air: .55, neon: [.30, .36, .90, .16] },
  { key: .02, air: .60, neon: [.01, .55, .99, .60] }, { key: .86, air: .60, neon: [.88, .14, .82, .50] }, { key: .60, air: .66, neon: [.62, .02, .58, .10] }, { key: .08, air: .80, neon: [.94, .08, .80, .04] } ];
const A1 = 'Santa San Port Nova Neo Little Upper Saint Villa Monte Puerto East New Old Bay Lower'.split(' '), A2 = 'Luma Azura Veldra Miraz Kasumi Tavira Nerissa Solenne Havara Ondra Caligo Lisette Zafira Kyora Belmar Ember Ravenna Osaru Mirela Calypso Vermeil Noctis Amara Delphi Izumi Corvo Halcyon Marisol Oriel Sabine Tessaro Umbra Violetta Yumeno Zenith Arcadia Fenice Galatea Hoshi Indigo'.split(' ');
let artB = []; const artBag = () => { if (!artB.length) artB = [0, 1, 2, 3, 5, 7, 2, 7].sort(() => R() - .5); return artB.pop(); };
let lastStory = -1; const usedN = [];
export function makeDNA(d) { let i = R() * STORY.length | 0; if (i === lastStory) i = (i + 1 + (R() * 5 | 0)) % STORY.length; lastStory = i; const q = STORY[i], j = rr(-.03, .03), n = q.neon.slice().sort(() => R() - .5), b = rr(.8, 1.25);
  let name; do name = (R() < .62 ? A1[R() * A1.length | 0] + ' ' : '') + A2[R() * A2.length | 0]; while (usedN.includes(name)); usedN.push(name); if (usedN.length > 40) usedN.shift();
  const mix = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11].sort(() => R() - .5).slice(0, 3 + (R() * 3 | 0));
  return { i, name, seed: R(), key: q.key + j, gel: [...n, n[0]].map(h => hsv(h + rr(-.02, .02), rr(.86, .98), 1).map(c => Math.max(c, .03))), sod: R(), A: hsv(q.air + j, .66, .0050 * b), B: hsv(q.key + j, .62, .017 * b), F: hsv(q.air + j * 2, .34, .0058 * b), G: hsv(q.key + j, .62, .030 * b), fs: mix, tall: R() < .25 ? rr(1.35, 1.9) : rr(.75, 1.3), loud: rr(.6, 1.6), crown: rr(.1, .6), glass: R() < .3, sky: rr(.55, 1.5), neonSky: rr(.06, .45), tree: R() * 4 | 0, water: 0, art: d === 'vegas' ? [2, 5, 3, 1][R() * 4 | 0] : d === 'desert' ? [2, 3, 7, 7, 1][R() * 5 | 0] : artBag() }; }
export const track = {
  i: 0, segs: [], cur: null, onSeg: null,
  reset() {
    this.i = -48; this.segs = []; this.cur = null; this.bag = [];
    this.turn = null; this.hill = null; this.trick = null; this.y = 0; this.rollBase = this.pitchBase = 0; this.nextTrick = 1e9; this.force = [];
    this.freeUntil = 60; this.portal = null;
  },
  pick() {
    if (this.force.length) return this.force.shift();
    if (!this.segs.length) return 'strip';
    if (!this.bag.length) {
      const b = Object.keys(DIST);
      for (let k = b.length - 1; k > 0; k--) { const j = R() * (k + 1) | 0; [b[k], b[j]] = [b[j], b[k]]; }
      this.bag = b;
    }
    const last = this.segs[this.segs.length - 1].d;
    const bad = { sky: 'bridge shuto', forest: 'desert', desert: 'forest', bridge: 'coast shuto', coast: 'bridge', shuto: 'bridge' }; let k = this.bag.findIndex(x => x !== last && !(bad[last] || '').includes(x)); if (k < 0) k = 0;
    if (this.bag[k] === last) { this.bag = []; return last === 'forest' ? 'downtown' : 'forest'; }
    return this.bag.splice(k, 1)[0];
  },
  jump(S, d) { const k = Math.floor((S - 80) / DS); this.i = k; this.y = yaw[k & M]; this.turn = this.hill = this.trick = null; this.segs = []; this.cur = null; this.portal = null; this.force = Array.isArray(d) ? [...d] : [d]; this.freeUntil = S + 220; this.nextTrick = 1e9; this.gen(S + 1100); },
  segAt(s) { for (let k = this.segs.length - 1; k >= 0; k--) if (s >= this.segs[k].s0) return this.segs[k]; return this.segs[0]; },
  gen(untilS) {
    while (this.i * DS < untilS) {
      const s = this.i * DS, k = this.i & M; if (this.portal && s >= this.portal.s) { if (this.cur) this.cur.s1 = s; this.force.unshift(this.portal.d); this.portal = null; }
      if (!this.cur || s >= this.cur.s1) {
        const d = this.pick(), L = DIST[d];
        this.cur = { d, dna: makeDNA(d), s0: s, s1: s + Math.round(rr(L.len[0], L.len[1]) / 240) * 240, ...L, hue: R() };
        { const c = this.cur, M = { strip: ['wheel', 'globe', 'globe'], downtown: ['pyramid', 'globe', 'globe'], vegas: ['globe', 'globe', 'pyramid', 'wheel'], coast: ['wheel'], bridge: ['wheel'], desert: ['pyramid', 'globe'], docks: ['wheel'] }[d]; c.mark = M && R() < .8 ? M[R() * M.length | 0] : ''; c.mside = R() < .5 ? -1 : 1; if (d === 'coast' || d === 'bridge') c.mside = -1; c.ms = Math.min(c.s1 - 90, c.s0 + 460); }
        this.segs.push(this.cur); if (this.segs.length > 8) this.segs.shift();
        this.nextTrick = d === 'sky' ? s + 140 : 1e9;
        if (d === 'sky') { this.turn = this.hill = null; this.freeUntil = s + 100; }
        this.onSeg && this.onSeg(this.cur);
      }
      const c = this.cur, left = c.s1 - s;
      // curves
      if (!this.turn && s > this.freeUntil && !this.trick && R() < 0.12) {
        const len = rr(130, 380); if (left > len + 40) this.turn = { s, len, a: (R() < .5 ? -1 : 1) * rr(.25, 1) * c.turn * (len / 300 + .3) };
      }
      if (this.turn) {
        const T = this.turn, t = (s - T.s) / T.len; this.y += bump(t) * T.a * DS / T.len;
        if (t >= 1) { this.turn = null; if (!T.twin && R() < .45 && left > T.len + 60) this.turn = { s, len: T.len * rr(.8, 1.1), a: -T.a * rr(.8, 1.2), twin: 1 }; else this.freeUntil = s + rr(15, 110); }
      }
      let p = 0, ro = 0, sd = 0;
      if (!this.hill && !this.trick && s > 200 && R() < 0.1) { const len = rr(160, 340); if (left > len) this.hill = { s, len, a: (R() < .5 ? -1 : 1) * rr(.4, 1) * c.hill }; }
      if (this.hill) { const H = this.hill, t = (s - H.s) / H.len; p += Math.sin(t * Math.PI * 2) * H.a * Math.sin(Math.min(1, t) * Math.PI); if (t >= 1) this.hill = null; }
      // Skyway tricks: corkscrews, loops, drops
      if (s >= this.nextTrick && !this.trick && !this.turn && !this.hill && left > 560) {
        const kind = ['cork', 'loop', 'drop'][(c.tk = (c.tk ?? (R() * 3 | 0)) + 1) % 3];
        this.trick = { kind, s, len: kind === 'loop' ? 470 : kind === 'cork' ? 420 : 420, dir: R() < .5 ? -1 : 1 };
      }
      if (this.trick) {
        const T = this.trick, t = (s - T.s) / T.len;
        if (T.kind === 'cork') ro = ease(t) * Math.PI * 2 * T.dir;
        else if (T.kind === 'loop') { const e = ease(t * 5) * (1 - ease((t - .8) * 5)); p = ease(t) * Math.PI * 2; sd = T.dir * .11 * e; }
        else p = -Math.sin(t * Math.PI * 2) * .62 * Math.sin(Math.min(1, t) * Math.PI);
        if (t >= 1) { this.trick = null; if (T.kind === 'cork') this.rollBase += Math.PI * 2 * T.dir; if (T.kind === 'loop') this.pitchBase += Math.PI * 2; p = ro = sd = 0; this.nextTrick = s + rr(110, 200); this.freeUntil = s + 20; }
      }
      yaw[k] = this.y; pitch[k] = p + this.pitchBase; roll[k] = ro + this.rollBase; side[k] = sd;
      this.light(k, s, c);
      this.i++;
    }
  },
  light(k, s, c) {
    let r = 1, g = .56, b = .2, tu = 0, br = 0, fo = 0, sk = 0;
    // gels: the left kerb carries this colour, the right kerb its mirror
    const G = c.d === 'desert' || c.d === 'forest' ? GEL[c.d] || GEL.x : c.dna ? c.dna.gel : GEL[c.d] || GEL.x, n = G.length, u = s / 230 + c.hue * 6 + 12, a = G[Math.floor(u) % n], b_ = G[(Math.floor(u) + 1) % n], f = Math.max(0, Math.min(1, (u % 1 - .6) / .4)), e = f * f * (3 - 2 * f); r = a[0] + (b_[0] - a[0]) * e; g = a[1] + (b_[1] - a[1]) * e; b = a[2] + (b_[2] - a[2]) * e;
    if (c.dna && c.d !== 'desert' && c.d !== 'forest' && c.d !== 'tunnel' && c.d !== 'sky') { const q = c.dna.sod < .62 ? [1, .52, .19] : c.dna.sod < .84 ? [.98, .90, .74] : [.70, 1, .82], w = c.d === 'vegas' ? .22 : .12; r = q[0] * .92 + (r - q[0]) * w; g = q[1] * .92 + (g - q[1]) * w; b = q[2] * .92 + (b - q[2]) * w; }
    if (c.d === 'tunnel') tu = 1; else if (c.d === 'bridge' || c.d === 'shuto') { br = 1; } else if (c.d === 'desert') fo = 1; else if (c.d === 'forest') { r = r * .5 + .5; g = g * .4 + .30; b = b * .5 + .1; fo = 1; } else if (c.d === 'sky') sk = 1; if (this.gel) { const q = this.gel, l = Math.max(r, g, b); r = q[0] * l; g = q[1] * l; b = q[2] * l; }
    lamp[k * 3] = r; lamp[k * 3 + 1] = g; lamp[k * 3 + 2] = b;
    typ[k * 4] = tu; typ[k * 4 + 1] = br; typ[k * 4 + 2] = fo; typ[k * 4 + 3] = sk;
    ext[k * 4] = c.two; ext[k * 4 + 1] = c.d === 'strip' ? 1 : 0; ext[k * 4 + 2] = c.road; ext[k * 4 + 3] = c.area;
  },
  crest(s) { const a = Math.floor(s / DS); return (pitch[(a + 4) & M] - pitch[a & M]) / (4 * DS); },
  lampAt(s) { const a = (Math.floor(s / DS) & M) * 3; return [lamp[a], lamp[a + 1], lamp[a + 2]]; },
  curve(s) { const a = Math.floor(s / DS); return (yaw[(a + 3) & M] - yaw[a & M]) / (3 * DS); },
};

const q0 = [0, 0, 0, 1], q = [0, 0, 0, 1];
function eul(o, y, p, r) {            // Ry * Rx * Rz
  const a = Math.sin(y / 2), b = Math.cos(y / 2), c = Math.sin(p / 2), d = Math.cos(p / 2), e = Math.sin(r / 2), f = Math.cos(r / 2);
  const x = b * c, yy = a * d, z = -a * c, w = b * d;
  o[0] = x * f + yy * e; o[1] = yy * f - x * e; o[2] = z * f + w * e; o[3] = w * f - z * e;
}
export const world = new Float32Array(9);       // player's absolute orientation (row major), for the sky
const lerpA = (A, s) => { const u = s / DS, a = Math.floor(u), f = u - a; return A[a & M] * (1 - f) + A[(a + 1) & M] * f; };

// fx: fold (city curls overhead), wave (road breathes), twist (world corkscrews with distance)
export function writeTable(S, t, fx) {
  eul(q0, lerpA(yaw, S), lerpA(pitch, S), lerpA(roll, S));
  const ix = -q0[0], iy = -q0[1], iz = -q0[2], iw = q0[3];
  { const [x, y, z, w] = q0; world.set([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]); }
  const zero = D0 / DS;
  const put = (i, px, py, pz, d) => {
    const s = S + d, a = Math.floor(s / DS) & M, o = i * 4, near = Math.max(0, d - 14);
    let pi = lerpA(pitch, s), ro = lerpA(roll, s), ya = lerpA(yaw, s);
    if (d > 14) {
      pi += fx.fold * 2.75 * Math.min(1, near / 430) ** 1.35;
      pi += fx.wave * .13 * Math.min(1, near / 60) * Math.sin(s * .045 - t * 2.2);
      ro += fx.twist * near / 210;
      ya += fx.wave * .1 * Math.min(1, near / 120) * Math.sin(s * .02 + t * 1.3);
    }
    eul(q, ya, pi, ro);
    const X = iw * q[0] + ix * q[3] + iy * q[2] - iz * q[1], Y = iw * q[1] - ix * q[2] + iy * q[3] + iz * q[0],
      Z = iw * q[2] + ix * q[1] - iy * q[0] + iz * q[3], W = iw * q[3] - ix * q[0] - iy * q[1] - iz * q[2];
    const rx = 1 - 2 * (Y * Y + Z * Z), ry = 2 * (X * Y + Z * W), rz = 2 * (X * Z - Y * W);
    const ux = 2 * (X * Y - Z * W), uy = 1 - 2 * (X * X + Z * Z), uz = 2 * (Y * Z + X * W);
    const fx_ = -2 * (X * Z + Y * W), fy = -2 * (Y * Z - X * W), fz = -(1 - 2 * (X * X + Y * Y));
    // four rows: centre, right, up (each carrying one channel of the lamp colour), and what kind of road this is
    const o1 = N * 4 + o, o2 = N * 8 + o, o3 = N * 12 + o, l = a * 3, q4 = a * 4; table[o] = px; table[o + 1] = py; table[o + 2] = pz; table[o + 3] = lamp[l];
    table[o1] = rx; table[o1 + 1] = ry; table[o1 + 2] = rz; table[o1 + 3] = lamp[l + 1]; table[o2] = ux; table[o2 + 1] = uy; table[o2 + 2] = uz; table[o2 + 3] = lamp[l + 2];
    table[o3] = typ[q4] ? 1 : typ[q4 + 1] ? 2 : typ[q4 + 2] ? 4 : typ[q4 + 3] ? 8 : 0; table[o3 + 1] = ext[q4 + 1]; table[o3 + 2] = ext[q4 + 2]; table[o3 + 3] = ext[q4 + 3];
    const sd = side[a];
    return [fx_ + rx * sd, fy + ry * sd, fz + rz * sd];
  };
  let x = 0, y = 0, z = 0;
  for (let i = zero; i < N; i++) { const f = put(i, x, y, z, (i - zero) * DS); x += f[0] * DS; y += f[1] * DS; z += f[2] * DS; }
  x = y = z = 0;
  for (let i = zero - 1; i >= 0; i--) { const f = put(i, x, y, z, (i - zero) * DS); x -= f[0] * DS; y -= f[1] * DS; z -= f[2] * DS; const o = i * 4; table[o] = x; table[o + 1] = y; table[o + 2] = z; }
}
export function pathAt(d, out) {                // bent centre-line position at distance d
  const t = Math.min(N - 1.001, Math.max(0, (d + D0) / DS)), i = Math.floor(t), f = t - i, a = i * 4;
  for (let k = 0; k < 3; k++) out[k] = table[a + k] * (1 - f) + table[a + 4 + k] * f; return out;
}
