// Things, set B: the casino, the show, the animals and the statues.
import * as THREE from 'three';

// ---------- small tools ----------
const PI = Math.PI, H = PI / 2, TAU = PI * 2, V = THREE.Vector3;
const hsh = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
// A lofted body: sec = [[x,y,z, halfWidth, halfDepth], ...] swept along a smooth spine. halfWidth is across (x), halfDepth is the other way (up for a back, fore-aft for a leg).
function loft(b, sec, o = {}) {
  const n = o.sides || 12, sub = o.sub || 3, S = [];
  for (let i = 0; i < sec.length - 1; i++) for (let j = 0; j < sub; j++) { const a = sec[Math.max(0, i - 1)], c = sec[i], d = sec[i + 1], e = sec[Math.min(sec.length - 1, i + 2)], t = j / sub; S.push([0, 1, 2, 3, 4].map(k => { const v = cr(a[k] ?? a[3], c[k] ?? c[3], d[k] ?? d[3], e[k] ?? e[3], t); return k > 2 ? Math.max(.001, v) : v; })); }
  const L = sec[sec.length - 1]; S.push([L[0], L[1], L[2], L[3], L[4] ?? L[3]]);
  const P = [], I = [], T = new V(), N = new V(1, 0, 0), B = new V(), C = new V(), m = S.length, sq = o.sq || 1, pw = v => Math.sign(v) * Math.pow(Math.abs(v), sq);
  for (let i = 0; i < m; i++) {
    const p = S[Math.max(0, i - 1)], q = S[Math.min(m - 1, i + 1)]; T.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
    N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-4) N.set(0, 0, 1).addScaledVector(T, -T.z); N.normalize(); B.crossVectors(T, N);
    const s = S[i]; for (let k = 0; k < n; k++) { const a = k / n * TAU, rib = o.rib ? 1 + o.rib(k, i) : 1; C.set(s[0], s[1], s[2]).addScaledVector(N, pw(Math.cos(a)) * s[3] * rib).addScaledVector(B, pw(Math.sin(a)) * s[4] * rib); P.push(C.x, C.y, C.z); }
  }
  for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k, c = i * n + (k + 1) % n; I.push(a, c, a + n, c, c + n, a + n); }
  const c0 = P.length / 3; P.push(S[0][0], S[0][1], S[0][2], S[m - 1][0], S[m - 1][1], S[m - 1][2]);
  for (let k = 0; k < n; k++) I.push(c0, (k + 1) % n, k, c0 + 1, (m - 1) * n + k, (m - 1) * n + (k + 1) % n);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); b.add(g, 0, 0, 0); return b;
}
// repaint what has been built since `from` (a vertex count): fn(x,y,z,nx,ny,nz) -> [r,g,b] or nothing
function paint(b, from, fn) { for (let i = from; i < b.P.length / 3; i++) { const c = fn(b.P[i * 3], b.P[i * 3 + 1], b.P[i * 3 + 2], b.N[i * 3], b.N[i * 3 + 1], b.N[i * 3 + 2]); if (c) { b.C[i * 6] = c[0]; b.C[i * 6 + 1] = c[1]; b.C[i * 6 + 2] = c[2]; } } }
const mark = b => b.P.length / 3;
// a thin two-sided leaf shape in xy (feathers, fins, cards)
const blade = (len, w) => [[0, 0], [w * .5, len * .45], [0, len], [-w * .5, len * .45]];
const leaf = (len, w) => [[0, 0], [w * .45, len * .25], [w * .5, len * .6], [w * .3, len * .88], [0, len], [-w * .3, len * .88], [-w * .5, len * .6], [-w * .45, len * .25]];
// a flat shape given in (z, y) seen from the side, thick in x
const side = (b, x, pts, th, o = {}) => b.ext(x, 0, 0, pts.map(p => [-p[0], p[1]]), th, { ...o, ry: H });
// a flat shape given in (x, z) seen from above, thick in y
const flat = (b, y, pts, th, o = {}) => b.ext(0, y, 0, pts.map(p => [p[0], -p[1]]), th, { ...o, rx: -H });
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const disc = (b, x, y, z, r, n = 10) => b.add(new THREE.CircleGeometry(r, n), x, y, z);
const wedge = (r0, r1, a0, a1, n = 2) => [...arc(0, 0, r1, a0, a1, n), ...arc(0, 0, r0, a1, a0, n)];
const star = (r, k = .45) => Array.from({ length: 10 }, (_, i) => { const a = H + i * PI / 5, q = i % 2 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
const spade = s => [[0, .5], [.14, .34], [.36, .16], [.46, -.02], [.43, -.18], [.3, -.27], [.16, -.24], [.06, -.16], [.09, -.34], [.19, -.46], [-.19, -.46], [-.09, -.34], [-.06, -.16], [-.16, -.24], [-.3, -.27], [-.43, -.18], [-.46, -.02], [-.36, .16], [-.14, .34]].map(p => [p[0] * s, p[1] * s]);

// ---------- animal parts ----------
// a spine seen from the side: [z, y, halfWidth, halfDepth]
const body = (b, pts, o = {}) => loft(b, pts.map(p => [0, p[1], p[0], p[2], p[3]]), { sides: 18, sub: 4, ...o });
// a leg, given for the right side as [y, z, halfWidth, halfDepth], mirrored with sx
const limb = (b, sx, x, pts, o = {}) => loft(b, pts.map(p => [(x + (p[4] || 0)) * sx, p[0], p[1], p[2], p[3]]), { sides: 9, sub: 3, ...o });
const eyes = (b, x, y, z, r, col, e = 0) => { for (const s of [1, -1]) { b.mat(...col, .12, 0, e).sph(s * x, y, z, r, r, r, { seg: 8, rows: 6 }); if (e) b.mat(.004, .004, .004, .2).sph(s * (x + r * .55), y, z + r * .72, r * .42, r * .55, r * .42, { seg: 6, rows: 4 }); } };
const HOOF = [.02, .016, .014];

// one horse, standing or prancing; the carousel borrows it
function horse(b, coat, hair, o = {}) {
  const C = (r = .55) => b.mat(...coat, r);
  let k = mark(b); C();
  body(b, [[-.88, 1.30, .05, .08], [-.78, 1.31, .20, .25], [-.54, 1.30, .28, .31], [-.20, 1.19, .25, .29], [.14, 1.18, .27, .32], [.42, 1.24, .26, .35], [.62, 1.24, .21, .30], [.76, 1.22, .08, .13]]);
  body(b, [[.36, 1.30, .17, .27], [.58, 1.50, .13, .27], [.80, 1.76, .085, .19], [.96, 2.00, .072, .13]], { sides: 12 });
  body(b, [[.88, 2.03, .05, .07], [1.00, 2.01, .11, .14], [1.14, 1.87, .085, .125], [1.29, 1.71, .056, .08], [1.40, 1.61, .062, .070], [1.45, 1.56, .03, .035]], { sides: 12 });
  const muzzle = mark(b); paint(b, k, (x, y, z) => z > 1.30 && y < 1.72 ? [.03, .018, .012] : null);
  for (const s of [1, -1]) { C().cone(s * .072, 2.16, .95, .042, .17, { seg: 7, rz: -s * .25, rx: -.1 }); b.mat(.03, .012, .008, .7).cone(s * .072, 2.15, .968, .024, .11, { seg: 6, rz: -s * .25, rx: -.1 }); b.mat(.01, .006, .004, .6).sph(s * .037, 1.585, 1.43, .017, .022, .014, { seg: 6, rows: 4 }); }
  eyes(b, .098, 1.98, 1.06, .023, [.006, .004, .003]);
  // legs: front pair, hind pair
  const F = o.front || [[[1.22, .50, .10, .17], [.92, .54, .075, .10], [.62, .56, .052, .062], [.52, .56, .036, .042], [.24, .56, .034, .038], [.14, .575, .048, .050], [.085, .595, .044, .048]]];
  const Hd = o.hind || [[[1.34, -.55, .10, .22], [1.02, -.48, .09, .16], [.76, -.62, .062, .095], [.58, -.75, .045, .075], [.34, -.72, .034, .042], [.14, -.685, .048, .050], [.085, -.66, .044, .048]]];
  for (const [set, x] of [[F, .15], [Hd, .17]]) for (const s of [1, -1]) { const L = set[set.length > 1 && s < 0 ? 1 : 0]; k = mark(b); C(); limb(b, s, x, L);
    if (!o.paleLegs) paint(b, k, (px, py) => py < .56 ? hair : null);
    const f = L[L.length - 1]; b.mat(...(o.hoof || HOOF), .3); loft(b, [[s * x, f[0] + .012, f[1], .050, .054], [s * x, f[0] - .085, f[1] + .035, .070, .080]], { sides: 10, sub: 1 }); }
  // mane, forelock, tail
  b.mat(...hair, .65);
  for (let i = 0; i < 11; i++) { const t = i / 10, z = .40 + t * .52, y = 1.56 + t * .55 - Math.sin(t * PI) * .02; b.push((hsh(i, 1, 1) - .3) * .05, y, z - .06, .72 + (hsh(i, 2, 2) - .5) * .3, 0, .12); loft(b, [[0, .02, .02, .016, .05], [.035, -.08, -.02, .022, .06], [.07, -.24 - hsh(i, 3, 3) * .08, -.03, .004, .008]], { sides: 6, sub: 2 }); b.pop(); }
  loft(b, [[0, 2.14, .97, .02, .02], [.01, 2.08, 1.07, .035, .02], [.02, 1.97, 1.13, .006, .006]], { sides: 6, sub: 2 });
  loft(b, [[0, 1.44, -.82, .045, .05], [0, 1.45, -1.00, .07, .08], [0, 1.15, -1.14, .10, .10], [0, .80, -1.13, .11, .09], [0, .45, -1.08, .06, .045], [0, .32, -1.06, .008, .008]], { sides: 12, sub: 3, rib: (k) => (k % 2) * .22 });
}

// a road wheel, axle along x: tyre, rim, spokes, hub
function wheel(b, x, y, z, r, w, lite) {
  if (lite) { b.mat(.012, .012, .013, .85).cyl(x, y, z, r, r, w, { rz: H, seg: 12 }); chrome(b).cyl(x, y, z, r * .45, r * .45, w * 1.1, { rz: H, seg: 8 }); return; }
  b.mat(.012, .012, .013, .85); b.tor(x, y, z, r - w * .45, w * .45, { ry: H, seg: 16, tube: 6 });
  chrome(b); b.tor(x, y, z, r - w * .95, w * .14, { ry: H, seg: 14, tube: 4 }); b.cyl(x, y, z, r * .18, r * .18, w * 1.1, { rz: H, seg: 8 });
  for (let i = 0; i < 6; i++) b.box(x, y, z, w * .22, r * .09, (r - w) * 1.9, { rx: i * PI / 6 });
}
// a capped bar from p to q
function rod(b, p, q, r = .02, sides = 6) { const d = new V(q[0] - p[0], q[1] - p[1], q[2] - p[2]), L = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize())); b.cyl((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, r, r, L, { seg: sides, rx: e.x, ry: e.y, rz: e.z }); }
const ball = (b, x, y, z, r, seg = 8) => b.sph(x, y, z, r, r, r, { seg, rows: Math.max(4, seg * .7 | 0) });

// weathered stone or bronze: streaks, grime underneath, green in the hollows
function weather(b, from, base, grime, amt = .5) { paint(b, from, (x, y, z, nx, ny) => { const n = hsh(Math.floor(x * 9), Math.floor(y * 5), Math.floor(z * 9)), w = Math.max(0, -ny) * .8 + (y < .25 ? .4 : 0) + Math.max(0, Math.sin(x * 23 + Math.sin(y * 3) * 2 + z * 17) - .55) + n * .35; const t = Math.min(1, w * amt); return base.map((c, i) => c + (grime[i] - c) * t); }); }
const ROCK = [.27, .26, .23], MOSS = [.045, .075, .028];
// a feathered wing from the shoulder, in the xy plane, spreading to side s
function wing(b, s, x, y, z, span) {
  const P = [[0, 0], [.22, .34], [.46, .66], [.62, 1.0]];
  loft(b, P.map((p, i) => [x + s * p[0] * span, y + p[1] * span, z, .055 - i * .013, .06 - i * .01]), { sides: 7, sub: 3 });
  for (let i = 0; i < 11; i++) { const t = i / 10, k = Math.min(2, Math.floor(t * 3)), u = t * 3 - k, px = P[k][0] + (P[k + 1][0] - P[k][0]) * u, py = P[k][1] + (P[k + 1][1] - P[k][1]) * u, len = span * (.52 + Math.sin(t * PI * .8) * .22);
    b.ext(x + s * px * span, y + py * span, z - .02 - i * .002, leaf(len, len * .2), .018, { rz: -s * (PI - .18 - t * 1.9) });
    b.ext(x + s * px * span, y + py * span, z + .025 - i * .001, leaf(len * .48, len * .17), .016, { rz: -s * (PI - .35 - t * 1.9) }); }
}

// common paints
const black = b => b.mat(.018, .018, .022, .35), brass = b => b.mat(.62, .40, .12, .28, 1), gold = b => b.mat(.95, .62, .18, .2, 1), chrome = b => b.mat(.6, .62, .66, .15, 1), steel = b => b.mat(.09, .10, .11, .45, .6),
  white = b => b.mat(.66, .63, .56, .45), red = b => b.mat(.30, .012, .018, .4), felt = b => b.mat(.010, .11, .045, .95), wood = b => b.mat(.13, .045, .018, .35), velvet = b => b.mat(.20, .004, .018, .88),
  lamp = (b, r, g, bl, e = .7) => b.mat(r, g, bl, .3, 0, e), stone = b => b.mat(.30, .29, .26, .88), bronze = b => b.mat(.14, .095, .045, .38, .85);

// one gambling chip lying flat, centre at (x,y,z)
function chip(b, x, y, z, col, r = .1, t = .018, turn = 0, seg = 14) {
  b.mat(...col, .4).cyl(x, y, z, r, r, t, { seg });
  white(b); for (let i = 0; i < 4; i++) { const a = turn + i * H; b.box(x + Math.cos(a) * r * .965, y, z + Math.sin(a) * r * .965, r * .10, t * .9, r * .28, { ry: -a }); }
}
// a brick of notes, w across, d deep, h thick, with its paper band
function bundle(b, x, y, z, w = .156, h = .022, d = .066, ry = 0) {
  b.push(x, y, z, 0, ry, 0);
  b.mat(.20, .29, .17, .85).box(0, 0, 0, w, h, d);
  b.mat(.09, .16, .08, .85); for (let i = -1; i <= 1; i += 1) b.box(0, i * h * .28, 0, w + .001, h * .08, d + .001);
  b.box(-w * .33, h / 2, 0, w * .2, .0016, d * .8); b.box(w * .33, h / 2, 0, w * .2, .0016, d * .8);
  b.mat(.55, .42, .18, .7).box(0, 0, 0, w * .2, h * 1.08, d * 1.04);
  b.pop();
}

export const THINGS = {
  // ---------- casino ----------
  slotmachine: { name: 'slot machine', size: [1.0, 2.05, .75], tags: ['casino', 'heavy'], boost: 1.3, build(b) {
    black(b); b.box(0, .06, 0, .84, .12, .66, { bev: .02 });
    red(b); b.box(0, .50, -.02, .80, .78, .60, { bev: .05 }); b.box(0, 1.34, -.08, .80, .92, .48, { bev: .05 });
    chrome(b); for (const x of [-.405, .405]) { b.box(x, .92, .20, .045, 1.70, .08, { bev: .015 }); b.box(x, .50, .29, .035, .74, .035, { bev: .012 }); }
    // belly glass, lit
    lamp(b, .9, .25, .03, .45).box(0, .50, .285, .62, .34, .02, { bev: .008 }); lamp(b, 1, .85, .4, .9).glyph('JACKPOT', 0, .55, .30, .014); gold(b).ext(0, .41, .30, star(.07), .012);
    // coin tray
    black(b).box(0, .19, .30, .50, .12, .04); chrome(b); b.box(0, .135, .37, .56, .025, .17, { bev: .008 }); b.box(0, .17, .45, .56, .07, .025, { bev: .008 }); for (const x of [-.27, .27]) b.box(x, .17, .38, .025, .07, .15);
    gold(b); for (let i = 0; i < 9; i++) b.cyl(-.19 + i * .048, .155 + (i % 3) * .008, .37 + hsh(i, 1, 2) * .05, .032, .032, .008, { seg: 8, rz: hsh(i, 2, 3) * .5 - .25 });
    // button deck
    black(b).box(0, .92, .25, .80, .08, .34, { bev: .02, rx: .18 }); for (let i = 0; i < 4; i++) lamp(b, ...[[1, .1, .05], [1, .65, .05], [.1, .5, 1], [.1, 1, .25]][i], .85).box(-.24 + i * .16, .975, .29, .10, .035, .08, { bev: .012, rx: .18 });
    // three reels behind a chrome frame
    chrome(b).ext(0, 1.33, .18, [[-.37, -.24], [.37, -.24], [.37, .24], [-.37, .24]], .06, { holes: [[[-.31, -.18], [-.31, .18], [.31, .18], [.31, -.18]]], bev: .012 });
    for (let i = 0; i < 3; i++) { const x = (i - 1) * .208; lamp(b, .85, .82, .7, .55).cyl(x, 1.33, -.02, .185, .185, .19, { seg: 20, rz: H });
      // a big seven on each reel
      lamp(b, 1, .02, .02, .75).ext(x, 1.33, .167, [[-.065, .10], [.07, .10], [.07, .062], [.005, -.10], [-.045, -.10], [.015, .052], [-.065, .052]], .008);
      lamp(b, .08, .3, 1, .5).box(x, 1.475, .10, .10, .022, .02, { rx: -.9 }); lamp(b, 1, .7, .05, .5).box(x, 1.185, .10, .10, .022, .02, { rx: .9 }); }
    lamp(b, 1, .1, .05, 1).box(0, 1.33, .215, .64, .007, .006); for (const x of [-.34, .34]) b.cone(x, 1.33, .225, .03, .06, { seg: 6, rz: x < 0 ? -H : H });
    black(b); for (const x of [-.104, .104]) b.box(x, 1.33, .165, .018, .36, .02);
    // crown: arched topper with its word and a ring of bulbs
    black(b).ext(0, 1.80, -.02, [[-.42, 0], [.42, 0], ...arc(0, 0, .42, 0, PI, 14).slice(1, -1).map(p => [p[0], .02 + p[1] * .62])], .30, { bev: .02 });
    lamp(b, 1, .75, .12, 1).glyph('LUCKY 7', 0, 1.91, .155, .016);
    for (let i = 0; i <= 12; i++) { const a = PI * i / 12; lamp(b, 1, .85, .45, i % 2 ? 1 : .55).sph(Math.cos(a) * .385, 1.82 + Math.sin(a) * .235, .15, .026, .026, .026, { seg: 7, rows: 5 }); }
    lamp(b, 1, .05, .02, 1).sph(0, 2.11, -.02, .06, .06, .06, { seg: 10, rows: 7 });
    // the arm
    chrome(b); b.cyl(.44, 1.05, 0, .09, .09, .07, { rz: H }); b.tube([[.46, 1.05, 0], [.54, 1.10, .02], [.56, 1.55, .06]], .022, { sides: 7, seg: 14 }); b.mat(.45, .006, .01, .12).sph(.56, 1.62, .068, .085);
  } },
  roulette: { name: 'roulette wheel', size: [1.04, .95, .95], tags: ['casino', 'round'], boost: 2.4, build(b) {
    black(b).cyl(0, .03, -.05, .30, .34, .06, { seg: 24 }); wood(b).cyl(0, .22, -.08, .10, .16, .36);
    b.push(0, .50, 0, .62, 0, 0);
    wood(b).lathe(0, 0, 0, [[0, -.10], [.40, -.09], [.50, -.02], [.52, .06], [.49, .085], [.455, .07], [.40, .035], [.38, .012], [0, .012]], { seg: 40 });
    brass(b).tor(0, .086, 0, .49, .012, { rx: H, seg: 40, tube: 5 }); brass(b).tor(0, .04, 0, .395, .008, { rx: H, seg: 40, tube: 4 });
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.sph(Math.cos(a) * .435, .058, Math.sin(a) * .435, .022, .012, .012, { seg: 6, rows: 4 }); }
    for (let i = 0; i < 37; i++) { const a0 = i / 37 * TAU, a1 = (i + 1) / 37 * TAU; if (i === 0) lamp(b, .0, .35, .1, .25); else if (i % 2) b.mat(.45, .008, .012, .3); else b.mat(.008, .008, .01, .25);
      flat(b, .022, wedge(.25, .375, a0, a1, 1), .024); brass(b); b.box(Math.cos(a0) * .29, .042, Math.sin(a0) * .29, .08, .016, .006, { ry: -a0 });
      white(b).box(Math.cos((a0 + a1) / 2) * .345, .036, Math.sin((a0 + a1) / 2) * .345, .03, .004, .012, { ry: -(a0 + a1) / 2 }); }
    wood(b).lathe(0, 0, 0, [[0, .03], [.25, .03], [.24, .05], [.13, .08], [.05, .095], [0, .095]], { seg: 32 });
    brass(b); b.tor(0, .045, 0, .25, .009, { rx: H, seg: 40, tube: 4 }); b.lathe(0, .09, 0, [[0, 0], [.065, 0], [.035, .03], [.022, .09], [.038, .12], [.018, .15], [0, .17]], { seg: 14 });
    for (let i = 0; i < 4; i++) { const a = i * H + .4; b.cyl(Math.cos(a) * .10, .165, Math.sin(a) * .10, .009, .009, .17, { ry: -a, rz: H, seg: 7 }); b.sph(Math.cos(a) * .19, .165, Math.sin(a) * .19, .026, .026, .026, { seg: 8, rows: 6 }); }
    lamp(b, .9, .9, .85, .5).sph(Math.cos(2.1) * .31, .058, Math.sin(2.1) * .31, .024, .024, .024, { seg: 10, rows: 7 });
    b.pop();
  } },
  dice: { name: 'pair of dice', size: [.62, .30, .45], tags: ['casino', 'round', 'glass'], boost: 5, build(b) {
    const one = (x, y, z, ry, faces) => { b.push(x, y, z, 0, ry, 0); b.mat(.36, .004, .012, .06, 0, .22).box(0, 0, 0, .28, .28, .28, { bev: .045, seg: 3 });
      const rot = [[0, 0, 0], [PI, 0, 0], [H, 0, 0], [-H, 0, 0], [0, 0, -H], [0, 0, H]], PIP = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
      for (let f = 0; f < 6; f++) { b.push(0, 0, 0, ...rot[f]); lamp(b, .9, .86, .8, .25); for (const [u, w] of PIP[faces[f]]) b.cyl(u * .065, .1385, w * .065, .027, .027, .005, { seg: 10 }); b.pop(); }
      b.pop(); };
    one(-.17, .14, .03, .35, [6, 1, 5, 2, 4, 3]); one(.18, .14, -.07, -.55, [5, 2, 6, 1, 3, 4]);
  } },
  chipstack: { name: 'poker chips', size: [.55, .40, .45], tags: ['casino', 'round'], boost: 5, build(b) {
    const cols = [[.35, .01, .015], [.012, .012, .016], [.015, .07, .30], [.012, .16, .06]];
    const stacks = [[-.11, -.06, 15, 0], [.10, -.08, 11, 2], [.01, .10, 8, 1], [-.19, .11, 4, 3]];
    for (const [x, z, n, c] of stacks) for (let i = 0; i < n; i++) chip(b, x + (hsh(x, i, 1) - .5) * .012, .0115 + i * .0235, z + (hsh(z, i, 2) - .5) * .012, cols[c], .095, .022, i * .41 + x * 9, 12);
    chip(b, .21, .012, .12, cols[0], .095, .022, .2, 12);
    b.push(.15, .095, .15, H - .25, .3, 0); chip(b, 0, 0, 0, cols[1], .095, .022, 0, 14); white(b).cyl(0, .012, 0, .058, .058, .003, { seg: 14 }); red(b).cyl(0, .014, 0, .03, .03, .003, { seg: 10 }); b.pop();
  } },
  bigchip: { name: 'casino chip', size: [2.0, 2.05, .3], tags: ['casino', 'round'], build(b) {
    b.push(0, 1.0, 0, H, 0, 0);
    b.mat(.34, .008, .014, .38).cyl(0, 0, 0, 1, 1, .20, { seg: 48 });
    white(b); for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.push(0, 0, 0, 0, -a, 0); b.box(.978, 0, 0, .06, .204, .30); for (const s of [1, -1]) flat(b, s * .102, wedge(.74, .985, -.15, .15, 4), .006); b.pop(); }
    for (const s of [1, -1]) { b.push(0, 0, 0, s < 0 ? PI : 0, 0, 0);
      brass(b); b.tor(0, .104, 0, .70, .022, { rx: H, seg: 48, tube: 5 }); b.tor(0, .104, 0, .52, .012, { rx: H, seg: 40, tube: 4 });
      white(b).cyl(0, .10, 0, .52, .52, .012, { seg: 40 });
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; gold(b).box(Math.cos(a) * .61, .104, Math.sin(a) * .61, .05, .01, .05, { ry: -a + PI / 4 }); }
      b.push(0, .112, 0, -H, 0, 0); b.mat(.02, .02, .025, .4).glyph('$500', 0, .02, 0, .033, { d: .012 }); b.mat(.34, .008, .014, .4).glyph('HOME', 0, -.25, 0, .019, { d: .012 }); b.ext(0, .28, 0, spade(.2), .012); b.pop();
      b.pop(); }
    b.pop();
  } },
  playingcard: { name: 'ace of spades', size: [1.0, 1.42, .1], tags: ['casino', 'light', 'flies'], build(b) {
    const W = 1.0, Ht = 1.4, rr = .08, card = (w, h, r) => [...arc(w / 2 - r, -h / 2 + r, r, -H, 0, 4), ...arc(w / 2 - r, h / 2 - r, r, 0, H, 4), ...arc(-w / 2 + r, h / 2 - r, r, H, PI, 4), ...arc(-w / 2 + r, -h / 2 + r, r, PI, PI * 1.5, 4)];
    b.push(0, .71, 0);
    b.mat(.72, .70, .63, .4, 0, .12).ext(0, 0, 0, card(W, Ht, rr), .022);
    b.mat(.012, .012, .016, .35).ext(0, -.01, .015, spade(.58), .008);
    lamp(b, .7, .68, .6, .12).ext(0, .03, .021, star(.075, .3), .004);
    for (const s of [1, -1]) { b.push(0, 0, 0, 0, 0, s < 0 ? PI : 0); b.mat(.012, .012, .016, .35).glyph('A', -.38, .55, .014, .024, { d: .008 }); b.ext(-.38, .39, .015, spade(.13), .008); b.pop(); }
    // the back: a red lattice inside a white margin
    b.mat(.27, .008, .02, .45).ext(0, 0, -.013, card(W - .12, Ht - .12, .05), .006);
    b.mat(.6, .48, .25, .4, .4); for (let i = -4; i <= 4; i++) for (let j = -6; j <= 6; j++) if ((i + j) % 2 === 0) b.box(i * .095, j * .095, -.018, .06, .06, .004, { rz: PI / 4 });
    b.mat(.27, .008, .02, .45).cyl(0, 0, -.021, .23, .23, .004, { rx: H, seg: 24 }); b.mat(.6, .48, .25, .4, .4).tor(0, 0, -.024, .21, .018, { tube: 4, seg: 24 }); b.ext(0, 0, -.026, star(.14), .004);
    b.pop();
  } },
  blackjack: { name: 'blackjack table', size: [2.3, 1.02, 1.45], tags: ['casino', 'heavy'], boost: 1.25, build(b) {
    const D = (r, zk, n = 20) => arc(0, 0, r, 0, PI, n).map(p => [p[0], p[1] * zk - .45]);
    wood(b); flat(b, .80, D(1.12, .98), .11, { bev: .015 });
    felt(b); flat(b, .874, D(1.00, .95), .012);
    b.mat(.022, .012, .008, .35); b.tube(D(1.08, .97, 16).map(p => [p[0], .90, p[1]]), .085, { sides: 10, seg: 40 }); for (const x of [-1.08, 1.08]) b.sph(x, .90, -.45, .085);
    brass(b); b.tube(D(1.175, .985, 16).map(p => [p[0], .805, p[1]]), .014, { sides: 5, seg: 40 });
    // the arcs printed on the felt, the betting spots, the lettering
    lamp(b, .75, .6, .25, .15); for (let i = 0; i <= 26; i++) { const a = PI * (.12 + .76 * i / 26); b.box(Math.cos(a) * .53, .882, Math.sin(a) * .47 - .40, .055, .004, .022, { ry: -a - H }); }
    b.push(0, .883, -.14, -H, 0, 0).glyph('BLACKJACK', 0, 0, 0, .0125, { d: .004 }).pop(); lamp(b, .75, .6, .25, .15); for (const x of [-.14, 0, .14]) b.box(x, .882, -.01, .09, .004, .014);
    for (let i = 0; i < 5; i++) { const a = PI * (.14 + .72 * i / 4), x = Math.cos(a) * .80, z = Math.sin(a) * .74 - .43; lamp(b, .75, .6, .25, .15).tor(x, .882, z, .085, .007, { rx: H, seg: 18, tube: 3 });
      if (i !== 2) for (let k = 0; k < 2 + (i % 3) * 2; k++) chip(b, x, .893 + k * .02, z, [[.35, .01, .015], [.012, .012, .016], [.015, .07, .30]][i % 3], .055, .019, k, 10); }
    for (const [x, z, r] of [[.02, .06, .05], [.11, .08, -.15], [-.55, -.05, .5], [-.48, -.02, .3], [.52, -.02, -.4]]) { white(b).box(x, .885 + Math.abs(r) * .01, z, .11, .004, .16, { ry: r }); red(b).box(x, .888 + Math.abs(r) * .01, z, .03, .003, .03, { ry: r + PI / 4 }); }
    // dealer's chip rack and shoe
    black(b).box(0, .90, -.34, .70, .05, .18, { bev: .01 }); for (let i = 0; i < 8; i++) { const c = [[.35, .01, .015], [.012, .16, .06], [.012, .012, .016], [.015, .07, .30]][i % 4]; b.mat(...c, .4).cyl(-.29 + i * .083, .93, -.34, .035, .035, .15, { rx: H, seg: 10 }); white(b).cyl(-.29 + i * .083, .93, -.34, .0355, .0355, .02, { rx: H, seg: 10 }); }
    b.mat(.25, .01, .02, .15).box(.62, .93, -.30, .14, .11, .24, { bev: .015, ry: .25 }); white(b).box(.58, .93, -.17, .08, .05, .02, { ry: .25 });
    wood(b); for (const x of [-.55, .55]) { b.lathe(x, 0, -.02, [[0, 0], [.20, 0], [.19, .05], [.09, .10], [.075, .55], [.13, .74], [0, .74]], { seg: 16 }); } brass(b); for (const x of [-.55, .55]) b.tor(x, .10, -.02, .11, .016, { rx: H, seg: 16, tube: 5 });
  } },
  fortunewheel: { name: 'wheel of fortune', size: [2.2, 2.75, .8], tags: ['casino', 'heavy', 'round'], build(b) {
    wood(b); b.box(0, .08, -.1, 1.5, .16, .75, { bev: .03 }); for (const x of [-.42, .42]) b.box(x * .7, .75, -.22, .14, 1.40, .14, { rz: x > 0 ? .22 : -.22, bev: .02 }); b.box(0, .95, -.22, .18, 1.45, .12);
    const cy = 1.56, R = 1.0;
    wood(b).cyl(0, cy, -.09, R + .06, R + .06, .10, { rx: H, seg: 40 });
    const cols = [[.45, .008, .012], [.75, .50, .05], [.012, .06, .32], [.66, .63, .56], [.012, .17, .06], [.20, .01, .24]], txt = ['50', '5', '20', '1', '10', '2', '100', '1', '5', '40', '2', '10'];
    b.push(0, cy, 0);
    for (let i = 0; i < 24; i++) { const a0 = i / 24 * TAU, a1 = (i + 1) / 24 * TAU, am = (a0 + a1) / 2; b.mat(...cols[i % 6], .4, 0, .10).ext(0, 0, -.025, wedge(.16, .91, a0, a1, 3), .03);
      b.push(Math.cos(am) * .70, Math.sin(am) * .70, -.002, 0, 0, am - H); if (i % 6 === 3) b.mat(.02, .02, .025, .4); else white(b); if (i % 2 === 0) b.glyph(txt[i % 12], 0, 0, 0, .016, { d: .01 }); else b.ext(0, 0, 0, star(.055), .01); b.pop();
      brass(b).box(Math.cos(a0) * .52, Math.sin(a0) * .52, -.007, .76, .010, .012, { rz: a0 }); chrome(b).cyl(Math.cos(a0) * .95, Math.sin(a0) * .95, .02, .018, .018, .12, { rx: H, seg: 5 });
      lamp(b, 1, .8, .35, i % 2 ? 1 : .5).sph(Math.cos(am) * 1.015, Math.sin(am) * 1.015, -.02, .034, .034, .034, { seg: 5, rows: 3 }); }
    gold(b); b.tor(0, 0, -.015, .925, .018, { seg: 48, tube: 5 }); b.tor(0, 0, -.01, .17, .025, { seg: 24, tube: 5 }); b.cyl(0, 0, .01, .15, .15, .06, { rx: H, seg: 24 }); b.ext(0, 0, .055, star(.13), .025, { bev: .008 }); b.sph(0, 0, .075, .04);
    b.pop();
    // flapper and crown sign
    chrome(b).box(0, 2.66, -.02, .20, .10, .14, { bev: .02 }); lamp(b, 1, .05, .02, .8).ext(0, 2.55, .09, [[-.065, .08], [.065, .08], [0, -.14]], .03, { bev: .006 });
    black(b).box(0, 2.84, -.08, 1.0, .24, .10, { bev: .03 }); lamp(b, 1, .7, .1, 1).glyph('FORTUNE', 0, 2.84, -.02, .019); brass(b).box(0, 2.69, -.10, .06, .10, .04);
  } },
  briefcase: { name: 'case of cash', size: [.62, .52, .6], tags: ['casino'], boost: 3.2, build(b) {
    const W = .56, D = .40;
    b.mat(.035, .018, .010, .45); b.box(0, .008, 0, W, .016, D, { bev: .006 }); for (const z of [-D / 2 + .01, D / 2 - .01]) b.box(0, .052, z, W, .09, .02, { bev: .008 }); for (const x of [-W / 2 + .01, W / 2 - .01]) b.box(x, .052, 0, .02, .09, D - .02, { bev: .008 });
    b.mat(.10, .012, .016, .9).box(0, .019, 0, W - .04, .006, D - .04);
    for (let y = 0; y < 3; y++) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) if (y < 2 || hsh(i, j, 7) > .25) bundle(b, -.17 + i * .17 + (hsh(i, j, y) - .5) * .006, .034 + y * .025, -.14 + j * .093, .158, .023, .082);
    bundle(b, .05, .112, .06, .158, .023, .075, .5);
    // lid standing open
    b.push(0, .095, -D / 2 + .005, -.28, 0, 0);
    b.mat(.035, .018, .010, .45).box(0, D / 2, -.012, W, D, .022, { bev: .008 }); for (const y of [.012, D - .012]) b.box(0, y, .016, W, .022, .04, { bev: .006 }); for (const x of [-W / 2 + .011, W / 2 - .011]) b.box(x, D / 2, .016, .022, D - .02, .04, { bev: .006 });
    b.mat(.10, .012, .016, .9).box(0, D / 2, .002, W - .05, D - .05, .006); b.mat(.06, .008, .01, .9).box(0, D * .34, .012, W - .08, D * .42, .012, { bev: .005 });
    brass(b); for (const x of [-.16, .16]) b.box(x, D - .004, .022, .05, .022, .02, { bev: .005 });
    b.pop();
    brass(b); for (const x of [-.16, .16]) { b.box(x, .085, D / 2 + .004, .055, .035, .012, { bev: .004 }); b.box(x, .10, D / 2 + .006, .02, .03, .012); } for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) b.sph(x * .985, .012, z * .985, .018);
    b.mat(.025, .012, .008, .5).tube([[-.08, .05, D / 2], [-.07, .048, D / 2 + .05], [.07, .048, D / 2 + .05], [.08, .05, D / 2]], .012, { sides: 7, seg: 16 });
  } },
  banknotes: { name: 'stacked notes', size: [.55, .3, .45], tags: ['casino', 'light'], boost: 4.5, build(b) {
    const n = [5, 4, 3], row = [[0, -.09], [1, 0], [2, .09]];
    for (let y = 0; y < 8; y++) for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { if (y >= [8, 6, 5, 7, 4, 3][i * 3 + j]) continue; bundle(b, -.085 + i * .17 + (hsh(i, j, y) - .5) * .012, .0125 + y * .0255, -.09 + j * .082, .16, .024, .072, (hsh(y, i, j) - .5) * .12); }
    bundle(b, .03, .222, -.085, .16, .024, .072, .6); bundle(b, .23, .012, .11, .16, .024, .072, -.7); bundle(b, -.22, .012, .15, .16, .024, .072, 1.25);
    for (let i = 0; i < 9; i++) { b.mat(.24, .34, .2, .85); const x = (hsh(i, 3, 1) - .5) * .55, z = .08 + hsh(i, 5, 2) * .14, a = hsh(i, 8, 3) * TAU; b.box(x, .002 + i * .0007, z, .15, .001, .065, { ry: a }); b.mat(.07, .14, .07, .85).cyl(x, .003 + i * .0007, z, .02, .02, .001, { seg: 8 }); }
  } },
  goldbar: { name: 'gold bars', size: [.62, .3, .42], tags: ['casino', 'heavy'], boost: 4, build(b) {
    const bar = (x, y, z, ry, stamp) => { b.push(x, y, z, 0, ry, 0); gold(b);
      const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const top = p.getY(i) > 0; p.setXYZ(i, p.getX(i) * (top ? .24 : .30), p.getY(i) * .085, p.getZ(i) * (top ? .085 : .125)); } g.computeVertexNormals(); b.add(g, 0, .0425, 0);
      b.tube([[-.12, .0852, -.0425], [.12, .0852, -.0425], [.12, .0852, .0425], [-.12, .0852, .0425]], .006, { closed: true, sides: 4, seg: 24, tens: .05 });
      b.mat(.5, .3, .06, .35, 1); if (stamp === 1) b.glyph('9999', 0, .045, .108, .0062, { d: .004 }); if (stamp === 2) b.push(0, .086, 0, -H, 0, 0).glyph('GOLD', 0, .012, 0, .0062, { d: .003 }).glyph('1000G', 0, -.028, 0, .0036, { d: .003 }).pop(); b.pop(); };
    bar(0, 0, -.13, 0); bar(0, 0, .02, 0); bar(.0, 0, .17, .04, 1); bar(-.0, .087, -.055, -.03); bar(0, .087, .095, .02, 1); bar(0, .174, .02, .22, 2);
  } },
  safe: { name: 'safe', size: [1.0, 1.4, 1.15], tags: ['casino', 'heavy'], build(b) {
    const W = .96, Hh = 1.28, D = .78;
    const body = x => b.mat(.045, .075, .065, .38, .55);
    for (const x of [-.36, .36]) for (const z of [-.28, .28]) black(b).cyl(x, .05, z, .06, .08, .10);
    body(); b.box(0, .10 + .06, 0, W, .12, D, { bev: .025 }); b.box(0, .10 + Hh - .06, 0, W, .12, D, { bev: .025 }); for (const x of [-W / 2 + .06, W / 2 - .06]) b.box(x, .10 + Hh / 2, 0, .12, Hh - .1, D, { bev: .025 }); b.box(0, .10 + Hh / 2, -D / 2 + .05, W - .1, Hh - .1, .10);
    b.mat(.012, .012, .012, .8).box(0, .74, -D / 2 + .11, W - .24, Hh - .24, .01);
    steel(b).box(0, .72, -.02, W - .23, .035, D - .2);
    // loot inside
    for (let i = 0; i < 3; i++) for (let y = 0; y < 4 - i; y++) bundle(b, -.24 + i * .22, .76 + y * .05, .12, .19, .046, .12);
    gold(b); for (const [x, y] of [[-.20, .25], [0, .25], [.20, .25], [-.10, .33], [.10, .33]]) b.box(x, y, .12, .17, .075, .28, { bev: .02 });
    lamp(b, 1, .72, .25, .5).box(0, 1.245, .22, .5, .015, .03);
    // door swung open on its left hinge
    b.push(-W / 2 + .05, .74, D / 2, 0, -1.9, 0);
    body(); b.box(.43, 0, .06, .86, Hh - .08, .13, { bev: .03 }); steel(b).box(.43, 0, -.015, .70, Hh - .26, .04, { bev: .012 });
    chrome(b); for (const y of [-.34, 0, .34]) b.cyl(.88, y, .06, .03, .03, .10, { rz: H });
    b.ext(.43, 0, .128, [[-.34, -.52], [.34, -.52], [.34, .52], [-.34, .52]], .012, { holes: [[[-.31, -.49], [-.31, .49], [.31, .49], [.31, -.49]]] });
    b.cyl(.43, .24, .15, .12, .12, .05, { rx: H, seg: 28 }); black(b).cyl(.43, .24, .18, .085, .085, .03, { rx: H, seg: 28 }); chrome(b).cyl(.43, .24, .205, .035, .035, .03, { rx: H });
    white(b); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; b.box(.43 + Math.cos(a) * .10, .24 + Math.sin(a) * .10, .177, .006, .022, .004, { rz: a - H }); }
    brass(b).cyl(.43, -.12, .16, .05, .05, .08, { rx: H }); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5; b.cyl(.43 + Math.cos(a) * .10, -.12 + Math.sin(a) * .10, .19, .016, .016, .21, { rz: a - H, seg: 8 }); b.sph(.43 + Math.cos(a) * .21, -.12 + Math.sin(a) * .21, .19, .032); }
    brass(b).box(.43, .47, .135, .30, .07, .012); black(b).glyph('VAULT', .43, .47, .145, .007, { d: .003 });
    b.pop();
    chrome(b); for (const y of [.34, 1.14]) b.cyl(-W / 2 + .03, y, D / 2 + .02, .035, .035, .16);
  } },
  // ---------- show business ----------
  cowboysign: { name: 'neon cowboy sign', size: [2.6, 3.5, .5], tags: ['casino', 'light', 'heavy'], build(b) {
    steel(b).cyl(0, .8, -.08, .07, .09, 1.6); b.box(0, .06, -.08, .7, .12, .5, { bev: .03 });
    black(b).ext(0, 2.4, -.05, [[-1.30, -.18], [-1.05, -.62], [-.4, -.78], [.4, -.78], [1.05, -.62], [1.30, -.18], [1.22, .10], [.95, -.02], [.66, .02], [.58, .62], [.36, .96], [.14, .84], [0, .80], [-.14, .84], [-.36, .96], [-.58, .62], [-.66, .02], [-.95, -.02], [-1.22, .10]], .10, { bev: .02 });
    const tube = (col, pts, o = {}) => { lamp(b, ...col, 1).tube(pts.map(p => [p[0], p[1] + 2.4, o.z || .045]), o.r || .030, { sides: 6, seg: o.seg || pts.length * 4, closed: o.closed, tens: o.t ?? .5 }); };
    // crown, brim, band: three colours of glass
    tube([1, .45, .05], [[-.60, .03], [-.53, .54], [-.34, .87], [-.16, .77], [0, .71], [.16, .77], [.34, .87], [.53, .54], [.60, .03]]);
    tube([1, .08, .04], [[-.64, -.06], [-.93, -.11], [-1.17, .0], [-1.19, -.18], [-.98, -.53], [-.4, -.69], [.4, -.69], [.98, -.53], [1.19, -.18], [1.17, .0], [.93, -.11], [.64, -.06]], { seg: 70 });
    tube([1, .08, .04], [[-.64, -.06], [-.3, -.30], [0, -.34], [.3, -.30], [.64, -.06]]);
    tube([.1, .65, 1], [[-.57, .17], [-.2, .10], [.2, .10], [.57, .17]]);
    tube([.1, .65, 1], [[-.59, .06], [-.2, -.02], [.2, -.02], [.59, .06]]);
    lamp(b, 1, .9, .6, 1).ext(0, 2.56, .06, star(.13), .02);
    black(b).box(0, 1.34, -.02, 1.3, .34, .10, { bev: .03 }); lamp(b, .15, 1, .45, 1).glyph('SALOON', 0, 1.34, .045, .029, { d: .012 });
    for (let i = 0; i < 9; i++) lamp(b, 1, .8, .35, i % 2 ? 1 : .5).sph(-.56 + i * .14, 1.15, .02, .028, .028, .028, { seg: 6, rows: 4 });
  } },
  marquee: { name: 'theatre marquee', size: [3.8, 3.4, 1.7], tags: ['casino', 'heavy', 'light'], build(b) {
    for (const x of [-1.6, 1.6]) { black(b).cyl(x, 1.0, .35, .06, .06, 2.0, { seg: 10 }); brass(b).cyl(x, .05, .35, .14, .17, .10, { seg: 14 }); b.tor(x, 1.92, .35, .07, .02, { rx: H, seg: 14, tube: 5 }); }
    const plan = [[-1.85, -.55], [1.85, -.55], [1.85, .35], [1.0, .80], [-1.0, .80], [-1.85, .35]];
    red(b); flat(b, 2.42, plan, .74, { bev: .025 });
    brass(b); for (const y of [2.04, 2.80]) flat(b, y, plan.map(p => [p[0] * 1.03, p[1] * 1.04]), .05);
    // the letter boards: front and both canted sides
    const board = (x, z, ry, w, t1, t2, q) => { b.push(x, 2.42, z, 0, ry, 0); lamp(b, .85, .80, .64, .6).box(0, 0, 0, w, .60, .02); b.mat(.015, .015, .018, .6); for (const y of [-.14, .12]) b.box(0, y - .12, .012, w, .008, .004); b.glyph(t1, 0, .12, .016, q, { d: .008 }); b.mat(.30, .008, .012, .5).glyph(t2, 0, -.14, .016, Math.min(q * .72, (w - .12) / (t2.length * 6)), { d: .008 }); b.pop(); };
    board(0, .84, 0, 1.84, 'ALMOST', 'ONE NIGHT ONLY', .040);
    for (const s of [1, -1]) board(s * 1.447, .618, s * .489, .80, s > 0 ? 'HOME' : 'LIVE', s > 0 ? 'LATE' : '2:41', .030);
    // chaser bulbs round every edge
    const bulbs = (y) => { for (let i = 0; i < plan.length; i++) { const a = plan[(i + 1) % plan.length], c = plan[i], L = Math.hypot(a[0] - c[0], a[1] - c[1]), n = Math.round(L / .23); if (i === 0) continue; for (let k = 0; k < n; k++) { const t = (k + .5) / n; lamp(b, 1, .78, .32, k % 2 ? 1 : .45).sph((c[0] + (a[0] - c[0]) * t) * 1.035, y, (c[1] + (a[1] - c[1]) * t) * 1.05, .042, .042, .042, { seg: 5, rows: 3 }); } } };
    bulbs(2.04); bulbs(2.80);
    lamp(b, 1, .7, .35, .7); for (let i = -3; i <= 3; i++) for (const z of [-.2, .3]) b.cyl(i * .45, 2.015, z, .08, .08, .02, { seg: 10 });
    // the name on the roof
    black(b).ext(0, 3.10, .3, [[-1.1, -.27], [1.1, -.27], [1.1, .10], ...arc(0, -.55, .86, H - .9, H + .9, 8).slice(1, -1), [-1.1, .10]], .12, { bev: .02 });
    lamp(b, 1, .12, .06, 1).glyph('PALACE', 0, 3.05, .39, .052, { d: .02 }); lamp(b, 1, .75, .1, 1).ext(0, 3.33, .39, star(.11), .02);
  } },
  spotlight: { name: 'stage spotlight', size: [1.3, 2.3, 1.3], tags: ['light', 'heavy'], build(b) {
    black(b); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + PI / 3; rod(b, [0, .62, 0], [Math.sin(a) * .62, .06, Math.cos(a) * .62], .028, 7); rod(b, [0, .28, 0], [Math.sin(a) * .31, .345, Math.cos(a) * .31], .014, 5); b.sph(Math.sin(a) * .63, .045, Math.cos(a) * .63, .045); }
    chrome(b).cyl(0, .76, 0, .032, .032, .98); black(b).cyl(0, .58, 0, .055, .055, .12); b.cyl(0, 1.22, 0, .06, .06, .09);
    // yoke
    black(b).box(0, 1.29, 0, .80, .07, .09, { bev: .015 }); for (const x of [-.39, .39]) { b.box(x, 1.56, 0, .055, .56, .09, { bev: .015 }); chrome(b).cyl(x * 1.09, 1.75, 0, .055, .055, .05, { rz: H, seg: 10 }); black(b); }
    b.push(0, 1.75, 0, -.20, 0, 0);
    steel(b).cyl(0, 0, -.02, .34, .34, .62, { rx: H, seg: 24 }); b.sph(0, 0, -.33, .34, .34, .18, { seg: 24, rows: 8 });
    black(b); for (let i = 0; i < 4; i++) b.tor(0, 0, -.27 + i * .075, .345, .014, { seg: 28, tube: 4 }); b.tor(0, 0, .29, .34, .038, { seg: 28, tube: 6 }); b.box(0, .36, -.14, .22, .06, .26, { bev: .02 });
    lamp(b, 1, .9, .68, 1).cyl(0, 0, .295, .31, .31, .02, { rx: H, seg: 28 }); chrome(b); for (const r of [.11, .21]) b.tor(0, 0, .308, r, .008, { seg: 24, tube: 3 });
    // barn doors
    black(b); for (let i = 0; i < 4; i++) { b.push(0, 0, .31, 0, 0, i * H); b.push(0, .345, 0, .65, 0, 0).ext(0, 0, 0, [[-.20, 0], [.20, 0], [.29, .27], [-.29, .27]], .016).pop(); b.pop(); }
    b.pop();
    brass(b).box(0, 1.29, .055, .14, .045, .012);
  } },
  velvetrope: { name: 'velvet rope', size: [2.45, 1.05, .4], tags: ['casino', 'long'], boost: 1.3, build(b) {
    for (const x of [-1.05, 1.05]) { brass(b); b.lathe(x, 0, 0, [[0, 0], [.19, 0], [.19, .025], [.16, .045], [.07, .07], [.035, .10], [.032, .88], [.052, .90], [.052, .94], [.030, .955], [.030, .965], [.062, .99], [.062, 1.02], [.035, 1.05], [0, 1.055]], { seg: 18 }); b.tor(x, .50, 0, .036, .01, { rx: H, seg: 12, tube: 4 }); }
    for (const [z, sag] of [[0, .28]]) { velvet(b).tube([[-.99, .93, z], [-.66, .93 - sag * .72, z], [0, .93 - sag, z], [.66, .93 - sag * .72, z], [.99, .93, z]], .043, { sides: 9, seg: 36 }); }
    brass(b); for (const x of [-.985, .985]) { b.cyl(x, .935, 0, .05, .05, .07, { rz: x < 0 ? -.8 : .8, seg: 10 }); b.tor(x * 1.035, .945, 0, .03, .008, { seg: 10, tube: 4 }); }
  } },
  redcarpet: { name: 'red carpet roll', size: [1.6, .62, 2.6], tags: ['casino', 'long', 'soft', 'round'], build(b) {
    velvet(b).box(0, .011, .42, 1.5, .022, 1.75, { bev: .006 });
    brass(b); for (const x of [-.66, .66]) b.box(x, .024, .42, .03, .006, 1.75);
    // the rest still rolled up
    velvet(b).cyl(0, .29, -.66, .29, .29, 1.5, { rz: H, seg: 28 });
    b.mat(.11, .003, .012, .92); b.tor(0, .29, -.66, .291, .008, { ry: H, seg: 28, tube: 4 }); for (const x of [-.42, .42]) b.tor(x, .29, -.66, .292, .012, { ry: H, seg: 28, tube: 4 });
    for (const s of [1, -1]) { const sp = []; for (let i = 0; i <= 90; i++) { const a = -H + i / 90 * TAU * 3.4, r = .282 - .25 * i / 90; sp.push([s * .756, .29 + Math.sin(a) * r, -.66 + Math.cos(a) * r]); } b.mat(.42, .30, .17, .95).tube(sp, .012, { sides: 4, seg: 100 }); b.mat(.10, .07, .04, .9).cyl(s * .753, .29, -.66, .03, .03, .012, { rz: H, seg: 10 }); }
    brass(b).cyl(0, .025, 1.30, .025, .025, 1.6, { rz: H, seg: 10 }); for (const x of [-.81, .81]) b.sph(x, .03, 1.30, .04);
  } },
  trophy: { name: 'trophy cup', size: [.64, .86, .4], tags: ['casino'], boost: 2.6, build(b) {
    b.mat(.02, .012, .008, .25).box(0, .06, 0, .34, .12, .34, { bev: .015 }); b.box(0, .15, 0, .26, .07, .26, { bev: .012 });
    gold(b).box(0, .062, .172, .22, .065, .008, { bev: .003 }); b.mat(.04, .025, .008, .5).glyph('WINNER', 0, .062, .178, .0058, { d: .003 });
    gold(b); b.lathe(0, .18, 0, [[0, 0], [.11, 0], [.105, .02], [.05, .045], [.028, .08], [.025, .13], [.052, .16], [.025, .19], [.035, .22], [.09, .245], [.165, .31], [.20, .42], [.215, .56], [.235, .625], [.228, .638], [.205, .625], [.19, .53], [.16, .40], [.08, .30], [0, .28]], { seg: 28 });
    b.tor(0, .625, 0, .206, .009, { rx: H, seg: 32, tube: 4 });
    for (const s of [1, -1]) b.tube([[s * .20, .76, 0], [s * .30, .775, 0], [s * .325, .68, 0], [s * .27, .57, 0], [s * .17, .52, 0]], .017, { sides: 7, seg: 24 });
    b.ext(0, .65, .212, star(.055), .012, { rx: -.1, bev: .004 });
  } },
  headdress: { name: 'showgirl feathers', size: [2.1, 2.45, .6], tags: ['casino', 'soft', 'light'], build(b) {
    brass(b).lathe(0, 0, 0, [[0, 0], [.30, 0], [.29, .03], [.08, .08], [.035, .14], [.03, .95], [.055, .98], [0, 1.0]], { seg: 18 });
    // the head form and jewelled cap
    b.mat(.02, .016, .016, .3).lathe(0, .98, 0, [[0, 0], [.07, .01], [.06, .08], [.075, .12], [.125, .20], [.15, .31], [.13, .42], [.07, .47], [0, .48]], { seg: 18 });
    gold(b).lathe(0, 1.28, 0, [[.158, 0], [.162, .04], [.14, .12], [.09, .18], [0, .205]], { seg: 20 }); b.tor(0, 1.285, 0, .162, .016, { rx: H, seg: 24, tube: 5 }); b.ext(0, 1.45, .14, star(.11, .4), .025, { rx: -.3, bev: .006 });
    for (let i = -3; i <= 3; i++) { lamp(b, ...(i % 2 ? [1, .1, .25] : [.75, .9, 1]), .9).sph(Math.sin(i * .28) * .166, 1.31, Math.cos(i * .28) * .166, .022, .022, .016, { seg: 7, rows: 5 }); if (Math.abs(i) < 3) { rod(chrome(b), [i * .055, 1.27, .155], [i * .075, 1.10, .19], .004, 4); lamp(b, .8, .92, 1, .8).sph(i * .076, 1.085, .192, .018, .026, .018, { seg: 6, rows: 4 }); } }
    // two fans of ostrich plumes
    const plume = (a, len, z, col, w) => { b.push(Math.sin(a) * .10, 1.38 + Math.cos(a) * .08, z, 0, 0, -a); b.mat(...col, .8, 0, .10);
      b.tube([[0, 0, 0], [0, len * .55, -.02], [0, len * .9, .03], [w * .55 * Math.sign(a), len, .10]], .009, { sides: 4, seg: 8 });
      for (let i = 0; i < 9; i++) { const t = .22 + i / 11, y = len * t, zz = t < .55 ? -.02 * t / .55 : -.02 + (t - .55) * .28, l = w * (.55 + Math.sin(t * PI) * .7); for (const s of [1, -1]) b.ext(0, y, zz + i * .0006, blade(l * 1.05, l * .48), .006, { rz: -s * (.95 - t * .55) }); }
      b.ext(w * .25 * Math.sign(a), len * .94, .08, leaf(w * .9, w * .5), .006, { rz: -Math.sign(a) * 1.3 }); b.pop(); };
    for (let i = -4; i <= 4; i++) plume(i * .25, 1.05 - Math.abs(i) * .06, -.10 - Math.abs(i) * .006, i % 2 ? [.62, .50, .46] : [.42, .006, .10], .17);
    for (let i = -3; i <= 3; i += 1) plume(i * .25 + .002, .58 - Math.abs(i) * .03, .0, i % 2 ? [.42, .006, .10] : [.20, .004, .16], .115);
    gold(b); for (let i = -4; i <= 4; i++) { const a = i * .25; rod(b, [0, 1.40, -.04], [Math.sin(a) * .36, 1.38 + Math.cos(a) * .36, -.06], .012, 4); lamp(b, 1, .75, .3, .8).sph(Math.sin(a) * .36, 1.38 + Math.cos(a) * .36, -.05, .028, .028, .028, { seg: 6, rows: 4 }); gold(b); }
  } },
  tophat: { name: 'top hat', size: [.56, .46, .56], tags: ['casino', 'light', 'round'], boost: 3.5, build(b) {
    b.mat(.012, .012, .016, .42);
    b.lathe(0, 0, 0, [[.14, .03], [.22, .022], [.265, .04], [.285, .062], [.274, .072], [.245, .056], [.20, .044], [.163, .05]], { seg: 36 });
    b.lathe(0, 0, 0, [[0, .012], [.16, .012], [.17, .03], [.163, .05], [.155, .16], [.162, .28], [.182, .385], [.178, .40], [.16, .41], [0, .418]], { seg: 36 });
    b.mat(.34, .006, .018, .55).lathe(0, 0, 0, [[.1665, .058], [.161, .13]], { seg: 36 });
    brass(b).box(0, .095, .166, .055, .055, .012, { bev: .004 }); black(b).box(0, .095, .173, .026, .026, .006);
    // an ace tucked in the band
    b.push(.11, .17, .135, -.05, .65, -.3); white(b).box(0, 0, 0, .082, .12, .004); red(b).box(0, 0, .003, .028, .028, .002, { rz: PI / 4 }); b.glyph('A', -.022, .038, .004, .0042, { d: .002 }); b.pop();
  } },
  crystalball: { name: 'crystal ball', size: [.62, .72, .62], tags: ['casino', 'glass', 'round', 'light'], boost: 2.6, build(b) {
    b.mat(.035, .012, .006, .3).lathe(0, 0, 0, [[0, 0], [.26, 0], [.27, .03], [.22, .06], [.17, .09], [.13, .16], [.15, .19], [0, .20]], { seg: 28 });
    brass(b); b.tor(0, .045, 0, .25, .012, { rx: H, seg: 32, tube: 5 }); b.tor(0, .205, 0, .135, .022, { rx: H, seg: 24, tube: 6 });
    for (let i = 0; i < 4; i++) { const a = i * H + PI / 4, c = Math.cos(a), d = Math.sin(a); b.tube([[c * .20, .06, d * .20], [c * .22, .14, d * .22], [c * .17, .22, d * .17], [c * .215, .31, d * .215]], .019, { sides: 6, seg: 14 }); b.sph(c * .218, .325, d * .218, .027); b.sph(c * .23, .03, d * .23, .042); }
    b.mat(.07, .11, .22, .04, .35, .22).sph(0, .45, 0, .245, .245, .245, { seg: 32, rows: 24 });
    // what it shows
    const q = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 2.2, r = .02 + .0034 * i; q.push([Math.cos(a) * r * 1.0, .45 + Math.sin(a) * r * .65, Math.sqrt(Math.max(0, .252 * .252 - r * r * (Math.cos(a) ** 2 + (Math.sin(a) * .65) ** 2)))]); }
    lamp(b, .2, .6, 1, .75).tube(q, .0045, { sides: 4, seg: 60 });
    for (let i = 0; i < 12; i++) { const a = hsh(i, 1, 1) * TAU, r = hsh(i, 2, 2) * .17; lamp(b, .9, .8, 1, 1).sph(Math.cos(a) * r, .45 + Math.sin(a) * r, Math.sqrt(.247 * .247 - r * r), .008, .008, .006, { seg: 5, rows: 3 }); }
  } },
  // ---------- animals ----------
  tiger: { name: 'tiger', size: [.7, 1.3, 3.1], tags: ['animal', 'heavy', 'long'], boost: 1.25, build(b) {
    const orange = [.50, .16, .010], cream = [.62, .56, .44], ink = [.008, .005, .004];
    const coat = () => b.mat(...orange, .72);
    let k = mark(b); coat();
    body(b, [[-.82, .80, .05, .07], [-.68, .82, .18, .23], [-.40, .80, .20, .25], [-.05, .74, .19, .235], [.28, .76, .235, .29], [.54, .81, .235, .29], [.72, .87, .15, .20]], { sides: 24, sub: 6 });
    body(b, [[.56, .86, .19, .22], [.74, .96, .16, .175], [.90, 1.03, .13, .13]], { sides: 16, sub: 4 });
    paint(b, k, (x, y, z, nx, ny) => ny < -.55 || (y < .66 && Math.abs(x) < .14) ? cream : Math.sin(z * 31 + Math.sin(y * 14 + Math.abs(x) * 5) * 1.7) > .62 - Math.max(0, ny) * .25 && hsh(Math.floor(z * 4), Math.floor(y * 9), x > 0) > .12 ? ink : null);
    // head
    k = mark(b); coat();
    body(b, [[.82, 1.04, .09, .09], [.94, 1.055, .185, .17], [1.06, 1.035, .175, .15], [1.15, .99, .11, .105], [1.25, .97, .095, .078], [1.31, .965, .045, .045]], { sides: 22, sub: 4 });
    paint(b, k, (x, y, z) => { const ax = Math.abs(x); if (z > 1.14 && y < .99) return cream; if (y < .96 && ax > .05) return cream; if (y > 1.11 && z < 1.12 && (Math.sin(y * 95 + ax * 12) > .55 && ax < .09 || Math.sin(z * 60 + ax * 30) > .6 && ax >= .09)) return ink; if (ax > .12 && Math.sin(y * 70 - z * 25) > .55) return ink; if (ax > .055 && ax < .12 && y > 1.075 && y < 1.11 && z > 1.02) return cream; return null; });
    b.mat(...cream, .8); for (const s of [1, -1]) { b.sph(s * .045, .945, 1.265, .058, .048, .05, { seg: 8, rows: 5 }); loft(b, [[s * .13, 1.02, 1.00, .03, .08], [s * .20, .95, .97, .025, .06], [s * .235, .90, .93, .004, .008]], { sides: 8, sub: 2 }); }
    b.mat(.56, .50, .40, .8); body(b, [[.96, .90, .08, .05], [1.12, .875, .065, .038], [1.24, .875, .03, .022]], { sides: 10, sub: 2 });
    b.mat(.16, .045, .045, .45).ext(0, .992, 1.312, [[-.035, .018], [.035, .018], [0, -.022]], .03, { bev: .006 });
    b.mat(...ink, .8); b.box(0, .945, 1.318, .008, .045, .01); b.box(0, .912, 1.29, .085, .012, .04);
    for (const s of [1, -1]) { for (let i = 0; i < 3; i++) b.mat(.7, .66, .58, .5).tube([[s * .075, .95 - i * .016, 1.28], [s * .17, .945 - i * .024, 1.28], [s * .24, .92 - i * .035, 1.25]], .0022, { sides: 3, seg: 5 });
      b.mat(...ink, .75).sph(s * .128, 1.215, .925, .066, .075, .028, { seg: 8, rows: 5 }); b.mat(...cream, .85).sph(s * .128, 1.207, .945, .036, .045, .016, { seg: 8, rows: 5 }); b.mat(...ink, .6).box(s * .077, 1.083, 1.128, .06, .013, .016, { rz: s * .28 }); }
    eyes(b, .074, 1.058, 1.128, .024, [.95, .55, .03], .55);
    // legs and paws
    for (const s of [1, -1]) {
      k = mark(b); coat(); limb(b, s, .165, [[.84, .52, .095, .16], [.56, .55, .082, .11], [.33, .57, .062, .075], [.14, .61, .058, .066], [.08, .65, .07, .08]], { sides: 10, sub: 4 });
      limb(b, s, .17, [[.90, -.56, .09, .20], [.64, -.45, .088, .16], [.42, -.64, .055, .082], [.20, -.70, .046, .055], [.08, -.63, .055, .065]], { sides: 10, sub: 4 });
      paint(b, k, (x, y, z) => x * s < .11 && y < .7 && y > .15 ? cream : Math.sin(y * 42 + Math.sin(z * 17) * 1.8) > .66 && y > .17 ? ink : null);
      for (const [x, z] of [[s * .165, .70], [s * .17, -.57]]) { coat().sph(x, .052, z, .088, .058, .115, { seg: 9, rows: 6 }); b.mat(...cream, .8); for (let i = -1; i <= 1; i++) b.sph(x + i * .048, .035, z + .09 - Math.abs(i) * .015, .03, .032, .042, { seg: 7, rows: 5 }); }
    }
    k = mark(b); coat(); loft(b, [[0, .88, -.76, .065, .065], [0, .74, -1.06, .052, .052], [0, .55, -1.34, .045, .045], [.03, .52, -1.58, .043, .043], [.08, .66, -1.72, .042, .042], [.10, .78, -1.73, .025, .025]], { sides: 9, sub: 5 });
    paint(b, k, (x, y, z) => y > .62 && z < -1.6 || Math.sin(z * 38 + y * 22) > .5 ? ink : null);
  } },
  horse: { name: 'horse', size: [.6, 2.25, 2.7], tags: ['animal', 'heavy', 'long'], build(b) { horse(b, [.13, .046, .013], [.008, .006, .005]); b.mat(.6, .56, .48, .6).box(0, 1.92, 1.152, .035, .17, .02, { rx: -.78, bev: .008 }); } },
  camel: { name: 'camel', size: [.8, 2.5, 2.9], tags: ['animal', 'heavy'], build(b) {
    const hide = [.34, .19, .072], dark = [.17, .085, .032], C = (c = hide) => b.mat(...c, .9);
    C(); body(b, [[-.90, 1.42, .05, .08], [-.76, 1.44, .21, .27], [-.42, 1.44, .30, .34], [-.05, 1.43, .30, .36], [.34, 1.40, .30, .41], [.62, 1.40, .24, .40], [.82, 1.38, .09, .18]]);
    C(); body(b, [[-.62, 1.58, .20, .12], [-.34, 1.74, .22, .28], [-.06, 1.84, .14, .37], [.10, 1.83, .12, .36], [.32, 1.70, .19, .26], [.56, 1.56, .18, .12]], { sides: 14 });
    C(); body(b, [[.62, 1.34, .17, .26], [.94, 1.18, .12, .20], [1.20, 1.36, .095, .15], [1.28, 1.76, .075, .12], [1.26, 2.12, .068, .10], [1.32, 2.32, .075, .095]], { sides: 12 });
    C(); body(b, [[1.22, 2.35, .06, .08], [1.36, 2.39, .115, .115], [1.54, 2.33, .075, .09], [1.70, 2.27, .070, .078], [1.79, 2.22, .045, .05]], { sides: 12 });
    C(dark); body(b, [[1.38, 2.27, .06, .03], [1.56, 2.20, .045, .028], [1.72, 2.16, .04, .025]], { sides: 8, sub: 2 });
    for (const s of [1, -1]) { C(); loft(b, [[s * .085, 2.45, 1.30, .025, .016], [s * .12, 2.54, 1.28, .034, .016], [s * .13, 2.60, 1.27, .006, .006]], { sides: 7, sub: 2 }); b.mat(.02, .01, .006, .7).sph(s * .04, 2.255, 1.775, .012, .024, .016, { seg: 6, rows: 4 }); C(dark).sph(s * .10, 2.44, 1.445, .035, .014, .045, { seg: 8, rows: 4 }); }
    eyes(b, .103, 2.40, 1.45, .023, [.008, .005, .003]);
    for (const s of [1, -1]) {
      C(); limb(b, s, .18, [[1.34, .55, .10, .17], [1.02, .57, .060, .085], [.72, .59, .062, .080], [.58, .59, .042, .048], [.20, .59, .037, .042], [.08, .61, .055, .062]]);
      limb(b, s, .20, [[1.46, -.56, .11, .23], [1.12, -.50, .072, .13], [.82, -.70, .055, .085], [.62, -.74, .042, .062], [.22, -.68, .035, .040], [.08, -.65, .053, .060]]);
      for (const z of [.64, -.62]) { const x = s * (z > 0 ? .18 : .20); C(dark); loft(b, [[x, .10, z, .062, .068], [x, .045, z + .02, .10, .125], [x, .005, z + .02, .098, .12]], { sides: 12, sub: 2 }); b.mat(.03, .018, .01, .5); for (const t of [-1, 1]) b.sph(x + t * .035, .04, z + .135, .028, .024, .028, { seg: 6, rows: 4 }); }
    }
    C(); loft(b, [[0, 1.55, -.86, .045, .045], [0, 1.25, -1.00, .025, .025], [0, .95, -1.00, .02, .02]], { sides: 7 }); C(dark); loft(b, [[0, .98, -1.0, .022, .022], [0, .82, -1.01, .065, .045], [0, .66, -1.0, .006, .006]], { sides: 8, sub: 3, rib: k => (k % 2) * .3 });
    for (let i = 0; i < 12; i++) { C(dark); const t = i / 11; loft(b, [[(hsh(i, 1, 1) - .5) * .14, 2.06 - Math.abs(t - .5) * .14, -.20 + t * .40, .025, .025], [(hsh(i, 2, 1) - .5) * .2, 2.15 - Math.abs(t - .5) * .14, -.20 + t * .40, .004, .004]], { sides: 5, sub: 1 }); }
    // a saddle blanket, so it reads as somebody's camel
    b.mat(.22, .012, .018, .95); body(b, [[-.34, 1.47, .318, .355], [-.05, 1.47, .318, .375], [.26, 1.45, .318, .40]], { sides: 20, sub: 2 });
    b.mat(.55, .34, .07, .5, .5); for (const z of [-.34, .26]) body(b, [[z - .025, 1.47, .326, .366], [z + .025, 1.47, .326, .372]], { sides: 20, sub: 1 });
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) b.mat(.55, .34, .07, .5, .5).cone(s * .33, 1.20, -.28 + i * .10, .022, .12, { seg: 5, rx: PI });
  } },
  giraffe: { name: 'giraffe', size: [.9, 5.0, 3.0], tags: ['animal', 'heavy'], boost: .85, build(b) {
    const cream = [.55, .38, .17], patch = [.16, .055, .012], C = () => b.mat(...cream, .85);
    const cell = .27, skin = (x, y, z) => { const p = [x / cell, y / cell, z / cell], f = p.map(Math.floor); let d1 = 9, d2 = 9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const c = [f[0] + i, f[1] + j, f[2] + k], d = Math.hypot(c[0] + .15 + .7 * hsh(c[0], c[1], c[2]) - p[0], c[1] + .15 + .7 * hsh(c[1], c[2], c[0]) - p[1], c[2] + .15 + .7 * hsh(c[2], c[0], c[1]) - p[2]); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return d2 - d1 > .17 ? patch : null; };
    let k = mark(b); C();
    body(b, [[-.80, 1.90, .06, .09], [-.66, 1.90, .24, .30], [-.30, 1.94, .28, .36], [.12, 2.06, .29, .44], [.42, 2.20, .27, .52], [.66, 2.24, .12, .28]], { sides: 22, sub: 6 });
    body(b, [[.32, 2.40, .21, .32], [.62, 2.90, .135, .24], [.86, 3.45, .11, .18], [1.06, 4.05, .092, .14], [1.22, 4.55, .082, .11]], { sides: 14, sub: 8 });
    for (const s of [1, -1]) { limb(b, s, .17, [[2.15, .42, .12, .22], [1.62, .48, .085, .12], [1.12, .50, .060, .078], [.96, .50, .046, .055], [.45, .50, .040, .046], [.20, .50, .048, .052]], { sides: 10, sub: 5 });
      limb(b, s, .18, [[2.05, -.52, .12, .25], [1.58, -.46, .085, .15], [1.16, -.66, .055, .09], [.96, -.68, .042, .065], [.45, -.62, .038, .045], [.20, -.60, .046, .052]], { sides: 10, sub: 5 }); }
    paint(b, k, (x, y, z, nx, ny) => y < .85 || ny < -.75 ? null : skin(x, y, z));
    k = mark(b); C(); body(b, [[1.16, 4.62, .075, .085], [1.30, 4.66, .115, .125], [1.50, 4.53, .082, .095], [1.68, 4.40, .062, .068], [1.76, 4.35, .036, .038]], { sides: 14, sub: 5 });
    paint(b, k, (x, y, z) => z > 1.62 ? [.08, .04, .025] : z < 1.45 && y > 4.62 && Math.abs(x) < .09 ? patch : null);
    for (const s of [1, -1]) { rod(C(), [s * .055, 4.72, 1.24], [s * .075, 4.96, 1.20], .025, 7); b.mat(.03, .016, .008, .7).sph(s * .075, 4.975, 1.20, .045, .04, .045, { seg: 8, rows: 6 });
      C(); loft(b, [[s * .09, 4.66, 1.22, .022, .035], [s * .22, 4.72, 1.18, .02, .062], [s * .34, 4.76, 1.16, .004, .006]], { sides: 8, sub: 3 }); b.mat(.012, .006, .004, .7).sph(s * .032, 4.37, 1.755, .012, .016, .012, { seg: 5, rows: 4 });
      for (const z of [.50, -.60]) { b.mat(...HOOF, .3); loft(b, [[s * (z > 0 ? .17 : .18), .22, z, .056, .062], [s * (z > 0 ? .17 : .18), 0, z + .035, .085, .10]], { sides: 10, sub: 1 }); } }
    eyes(b, .10, 4.62, 1.40, .028, [.006, .004, .002]);
    b.mat(...patch, .9); for (let i = 0; i < 24; i++) { const t = i / 23, z = t < .5 ? .14 + t * 1.34 : .81 + (t - .5) * .68, y = 2.66 + t * 1.98; b.cone(0, y + .03, z - .045 - (1 - t) * .05, .032, .15, { seg: 5, rx: -.9 }); }
    C().tube([[0, 2.05, -.80], [0, 1.6, -.93], [0, 1.15, -.92]], .026, { sides: 6, seg: 8 }); b.mat(.01, .006, .004, .9); loft(b, [[0, 1.18, -.92, .03, .03], [0, .98, -.93, .07, .05], [0, .76, -.92, .006, .006]], { sides: 8, rib: k => (k % 2) * .3 });
  } },
  elephant: { name: 'elephant', size: [2.6, 3.3, 3.9], tags: ['animal', 'heavy'], boost: .9, build(b) {
    const hide = [.105, .092, .086], deep = [.060, .050, .047], C = () => b.mat(...hide, .9);
    const wrinkle = (k) => paint(b, k, (x, y, z) => Math.sin(y * 34 + Math.sin(z * 9 + x * 7) * 2.4) > .8 ? [.075, .064, .06] : null);
    let k = mark(b); C();
    body(b, [[-1.30, 1.90, .10, .18], [-1.12, 1.92, .56, .66], [-.60, 1.98, .76, .82], [.05, 1.96, .74, .84], [.58, 2.10, .66, .82], [.95, 2.18, .44, .64], [1.10, 2.20, .15, .30]], { sides: 20, sub: 4 });
    body(b, [[.80, 2.46, .26, .34], [1.10, 2.60, .46, .53], [1.38, 2.56, .45, .52], [1.60, 2.34, .30, .38], [1.72, 2.12, .15, .20]], { sides: 16, sub: 3 });
    for (const s of [1, -1]) C().sph(s * .22, 2.24, 1.38, .21, .22, .24, { seg: 10, rows: 7 }); // cheeks
    // two domes on the forehead
    for (const s of [1, -1]) C().sph(s * .17, 2.94, 1.28, .24, .20, .24, { seg: 10, rows: 7 });
    // trunk, ringed, curled at the tip
    C(); body(b, [[1.56, 2.30, .26, .28], [1.82, 1.86, .185, .19], [1.93, 1.35, .14, .14], [1.95, .90, .11, .11], [2.02, .55, .09, .09], [2.20, .42, .075, .075], [2.34, .54, .062, .062]], { sides: 11, sub: 7, rib: (j, i) => (i % 3 === 0 ? -.075 : 0) });
    wrinkle(k);
    b.mat(.02, .012, .012, .8).sph(0, .55, 2.345, .045, .02, .045, { seg: 8, rows: 4 });
    for (const s of [1, -1]) {
      // ear: a great ragged sheet standing out from the neck
      b.push(s * .42, 2.45, .98, 0, s * -.22, 0); C().ext(0, 0, 0, [[0, .50], [.34, .70], [.72, .66], [1.00, .40], [1.04, -.02], [.90, -.34], [.72, -.66], [.44, -.92], [.24, -.74], [.10, -.42], [0, -.30]].map(p => [p[0] * s, p[1]]), .06);
      b.mat(...deep, .9).ext(s * .06, -.02, .045, [[0, .38], [.30, .54], [.64, .50], [.84, .28], [.87, -.05], [.70, -.40], [.42, -.72], [.24, -.52], [.06, -.24]].map(p => [p[0] * s * .92, p[1] * .92]), .012); b.pop();
      // tusks
      b.mat(.62, .52, .32, .3); loft(b, [[s * .24, 2.02, 1.50, .085, .085], [s * .32, 1.55, 1.82, .070, .070], [s * .36, 1.28, 2.18, .052, .052], [s * .33, 1.34, 2.52, .030, .030], [s * .28, 1.52, 2.68, .004, .004]], { sides: 10, sub: 4 });
      C(); loft(b, [[s * .24, 2.12, 1.46, .13, .15], [s * .26, 1.90, 1.58, .10, .10]], { sides: 10, sub: 1 });
      b.mat(...deep, .9).sph(s * .41, 2.52, 1.48, .07, .075, .05, { seg: 8, rows: 6 }); b.mat(.012, .006, .004, .15).sph(s * .442, 2.52, 1.515, .035, .035, .03, { seg: 8, rows: 6 }); C().sph(s * .425, 2.585, 1.51, .08, .028, .05, { seg: 8, rows: 5 });
      // pillar legs with nails
      for (const [z, x, top] of [[.66, .45, 1.95], [-.82, .47, 1.95]]) { k = mark(b); C(); loft(b, [[s * x * .92, top, z, .30, z < 0 ? .42 : .32], [s * x, 1.35, z + (z < 0 ? .08 : 0), .24, .27], [s * x, .80, z - (z < 0 ? .04 : 0), .20, .21], [s * x, .30, z, .19, .20], [s * x, .12, z + .01, .235, .25], [s * x, 0, z + .01, .235, .25]], { sides: 12, sub: 3 }); wrinkle(k);
        b.mat(.34, .28, .19, .5); for (let i = -1; i <= 1; i++) b.sph(s * x + Math.sin(i * .62) * .22, .085, z + .01 + Math.cos(i * .62) * .235, .062, .075, .032, { ry: i * .62, seg: 8, rows: 5 }); }
    }
    C().tube([[0, 2.45, -1.24], [0, 1.9, -1.45], [0, 1.15, -1.40]], .045, { sides: 7, seg: 10 }); b.mat(.012, .008, .006, .9); loft(b, [[0, 1.2, -1.40, .05, .04], [0, .98, -1.40, .09, .04], [0, .78, -1.40, .006, .006]], { sides: 8, rib: j => (j % 2) * .3 });
  } },
  bull: { name: 'bull', size: [1.2, 1.75, 2.7], tags: ['animal', 'heavy'], build(b) {
    const hide = [.022, .014, .011], C = (c = hide) => b.mat(...c, .48);
    C(); body(b, [[-1.02, 1.14, .06, .09], [-.88, 1.15, .27, .30], [-.52, 1.10, .28, .33], [-.08, 1.06, .31, .39], [.34, 1.20, .42, .52], [.64, 1.18, .38, .47], [.86, 1.04, .20, .28]], { sides: 22 });
    C(); body(b, [[-.05, 1.40, .10, .06], [.28, 1.66, .22, .13], [.56, 1.60, .24, .14], [.80, 1.36, .14, .10]], { sides: 14 });
    C(); body(b, [[.62, 1.12, .28, .36], [.90, 1.10, .22, .27], [1.04, 1.10, .17, .20]], { sides: 16 });
    C(); body(b, [[.92, 1.14, .14, .16], [1.08, 1.10, .215, .21], [1.24, .94, .145, .175], [1.38, .76, .12, .13], [1.47, .68, .13, .11], [1.52, .645, .07, .06]], { sides: 16 });
    C([.09, .055, .045]); body(b, [[1.38, .755, .11, .10], [1.47, .685, .138, .112], [1.535, .64, .085, .065]], { sides: 16, sub: 3 });
    for (const s of [1, -1]) {
      b.mat(.004, .002, .002, .7).sph(s * .07, .675, 1.56, .033, .024, .02, { seg: 7, rows: 5 });
      b.mat(.55, .44, .26, .3); let k = mark(b); loft(b, [[s * .12, 1.24, 1.08, .075, .075], [s * .34, 1.24, 1.09, .058, .058], [s * .49, 1.33, 1.17, .042, .042], [s * .52, 1.47, 1.30, .024, .024], [s * .49, 1.55, 1.40, .003, .003]], { sides: 10, sub: 4 }); paint(b, k, (x, y) => y > 1.40 ? [.05, .03, .018] : null);
      C(); loft(b, [[s * .17, 1.14, 1.02, .028, .05], [s * .30, 1.10, 1.00, .022, .075], [s * .42, 1.07, .98, .004, .006]], { sides: 8, sub: 3 }); C().sph(s * .17, 1.075, 1.20, .055, .032, .06, { seg: 8, rows: 6 });
      C(); limb(b, s, .27, [[1.15, .58, .14, .21], [.78, .62, .10, .12], [.52, .63, .062, .072], [.40, .63, .048, .055], [.20, .63, .045, .050], [.085, .66, .060, .065]], { sides: 12 });
      limb(b, s, .24, [[1.22, -.70, .12, .27], [.85, -.64, .11, .19], [.58, -.86, .060, .095], [.34, -.82, .045, .055], [.14, -.77, .045, .050], [.085, -.75, .058, .062]], { sides: 12 });
      for (const [z, x] of [[.67, .27], [-.74, .24]]) { b.mat(...HOOF, .25); loft(b, [[s * x, .10, z, .066, .070], [s * x, 0, z + .03, .086, .094]], { sides: 10, sub: 1 }); }
    }
    eyes(b, .185, 1.04, 1.215, .032, [.9, .12, .02], .55);
    brass(b).tor(0, .60, 1.555, .062, .012, { seg: 18, tube: 6 });
    C().tube([[0, 1.32, -.98], [0, 1.0, -1.14], [0, .60, -1.10]], .03, { sides: 6, seg: 10 }); b.mat(.006, .004, .003, .8); loft(b, [[0, .66, -1.10, .03, .03], [0, .48, -1.10, .075, .055], [0, .28, -1.09, .006, .006]], { sides: 8, rib: j => (j % 2) * .3 });
  } },
  gorilla: { name: 'gorilla', size: [1.4, 1.7, 1.6], tags: ['animal', 'heavy'], boost: 1.3, build(b) {
    const fur = [.016, .014, .014], skin = [.040, .032, .030], C = () => b.mat(...fur, .8), S = () => b.mat(...skin, .5);
    let k = mark(b); C();
    body(b, [[-.66, .68, .08, .10], [-.52, .74, .24, .26], [-.22, .86, .28, .29], [.08, 1.05, .43, .37], [.28, 1.14, .42, .36], [.42, 1.18, .24, .24]], { sides: 20, sub: 4 });
    paint(b, k, (x, y, z, nx, ny) => ny > .35 && z < .06 && z > -.55 && Math.abs(x) < .28 + hsh(z * 30 | 0, x * 30 | 0, 1) * .05 ? [.20, .20, .21] : null);
    // head: crest, brow, muzzle
    C(); body(b, [[.30, 1.30, .11, .13], [.46, 1.40, .17, .19], [.62, 1.40, .165, .18], [.74, 1.34, .12, .13]], { sides: 16 });
    C(); body(b, [[.32, 1.48, .05, .06], [.46, 1.62, .06, .10], [.60, 1.55, .05, .07], [.68, 1.46, .03, .04]], { sides: 10 });
    S(); b.sph(0, 1.35, .70, .145, .14, .085, { seg: 11, rows: 7 }); b.box(0, 1.445, .765, .28, .065, .09, { bev: .03, seg: 2 });
    S(); b.sph(0, 1.255, .775, .125, .10, .095, { seg: 11, rows: 7 }); b.sph(0, 1.195, .765, .10, .048, .085, { seg: 12, rows: 6 }); b.sph(0, 1.335, .815, .072, .052, .048, { seg: 10, rows: 7 });
    for (const s of [1, -1]) { b.mat(.002, .001, .001, .9).sph(s * .033, 1.318, .856, .024, .018, .012, { ry: s * .4, seg: 7, rows: 5 }); S().sph(s * .178, 1.38, .52, .025, .052, .04, { seg: 8, rows: 6 }); }
    b.mat(.008, .004, .004, .5).tube([[-.085, 1.222, .842], [0, 1.233, .873], [.085, 1.222, .842]], .008, { sides: 5, seg: 10 });
    eyes(b, .056, 1.392, .778, .019, [.55, .22, .03], .35);
    // chest and belly plates of bare skin
    S(); b.sph(.115, 1.02, .43, .15, .13, .07, { ry: .25, seg: 12, rows: 8 }); b.sph(-.115, 1.02, .43, .15, .13, .07, { ry: -.25, seg: 12, rows: 8 }); b.sph(0, .83, .26, .15, .17, .10, { rx: .4, seg: 12, rows: 8 });
    for (const s of [1, -1]) {
      C(); loft(b, [[s * .32, 1.24, .16, .19, .21], [s * .52, 1.04, .27, .15, .165], [s * .57, .74, .34, .095, .105], [s * .55, .55, .42, .135, .13], [s * .51, .30, .52, .095, .09], [s * .50, .17, .55, .068, .065]], { sides: 10, sub: 3 });
      S(); b.box(s * .50, .082, .575, .17, .12, .13, { bev: .05, seg: 2 }); for (let i = 0; i < 4; i++) b.box(s * .50 + (i - 1.5) * .043, .05, .652, .038, .09, .08, { bev: .018 }); b.sph(s * .41, .09, .60, .032, .045, .045, { seg: 7, rows: 5 });
      C(); limb(b, s, .23, [[.80, -.48, .16, .20], [.54, -.24, .14, .15], [.34, -.30, .09, .10], [.14, -.42, .065, .075], [.07, -.40, .07, .08]], { sides: 10, sub: 3 });
      S(); b.box(s * .25, .045, -.32, .15, .085, .25, { bev: .04, seg: 2 }); for (let i = 0; i < 4; i++) b.sph(s * .25 + (i - 1.5) * .037, .032, -.18, .022, .028, .04, { seg: 6, rows: 4 });
    }
  } },
  flamingobird: { name: 'flamingo', size: [.9, 1.7, 1.2], tags: ['animal', 'light'], boost: 1.6, build(b) {
    const pink = [.62, .085, .13], deep = [.42, .016, .05], C = (c = pink) => b.mat(...c, .7);
    C(); body(b, [[-.36, .98, .015, .02], [-.24, 1.00, .09, .10], [-.02, 1.00, .15, .16], [.18, 1.02, .12, .14], [.28, 1.04, .05, .07]], { sides: 16 });
    for (const s of [1, -1]) { C(deep); loft(b, [[s * .11, 1.07, .14, .03, .07], [s * .15, 1.05, -.06, .035, .095], [s * .11, 1.00, -.30, .02, .05], [s * .03, .94, -.50, .004, .008]], { sides: 10 }); b.mat(.012, .008, .008, .7); loft(b, [[s * .09, .99, -.30, .012, .03], [s * .03, .88, -.52, .003, .005]], { sides: 6, sub: 2 }); }
    C(); for (let i = 0; i < 9; i++) { const x = (i - 4) * .025; loft(b, [[x, 1.00, -.24, .02, .012], [x * 1.3, .93 - hsh(i, 1, 1) * .05, -.42 - hsh(i, 2, 1) * .08, .014, .006], [x * 1.4, .86 - hsh(i, 1, 1) * .08, -.50, .002, .002]], { sides: 5, sub: 2 }); }
    C(); body(b, [[.22, 1.04, .055, .065], [.40, 1.10, .034, .038], [.44, 1.27, .030, .032], [.32, 1.42, .028, .030], [.27, 1.55, .028, .030], [.33, 1.65, .030, .032], [.42, 1.66, .040, .043]], { sides: 10, sub: 5 });
    C(); body(b, [[.36, 1.665, .030, .032], [.43, 1.675, .058, .056], [.50, 1.655, .038, .040], [.54, 1.64, .022, .030]], { sides: 12 });
    b.mat(.66, .56, .46, .4); body(b, [[.52, 1.645, .024, .032], [.58, 1.625, .022, .030], [.62, 1.595, .019, .024]], { sides: 8, sub: 2 }); b.mat(.008, .006, .006, .25); body(b, [[.61, 1.60, .0195, .025], [.645, 1.55, .014, .019], [.645, 1.49, .003, .004]], { sides: 8, sub: 3 });
    eyes(b, .052, 1.69, .465, .011, [.9, .65, .05], .4);
    b.mat(.46, .07, .09, .5);
    b.tube([[.05, .93, .0], [.06, .72, .08], [.06, .52, -.02], [.06, .26, .01], [.06, .02, .05]], .016, { sides: 7, seg: 20, tens: .1 }); b.sph(.06, .52, -.02, .027); for (const a of [-.5, 0, .5]) rod(b, [.06, .016, .05], [.06 + Math.sin(a) * .12, .008, .05 + Math.cos(a) * .13], .010, 5);
    b.tube([[-.05, .93, -.02], [-.08, .70, .22], [-.06, .66, -.10], [-.05, .60, -.24]], .016, { sides: 7, seg: 20, tens: .1 }); b.sph(-.08, .70, .22, .027); for (const x of [-.03, 0, .03]) rod(b, [-.05, .60, -.24], [-.05 + x, .50, -.27], .008, 5);
  } },
  swan: { name: 'swan', size: [1.3, 1.25, 1.5], tags: ['animal', 'light'], boost: 1.6, build(b) {
    const C = () => b.mat(.70, .68, .63, .65, 0, .04);
    C(); body(b, [[-.72, .50, .01, .015], [-.56, .38, .12, .10], [-.30, .29, .27, .24], [.06, .27, .29, .26], [.32, .30, .22, .23], [.46, .34, .08, .12]], { sides: 20 });
    for (const s of [1, -1]) { C(); loft(b, [[s * .20, .40, .26, .04, .08], [s * .29, .50, .02, .05, .17], [s * .28, .60, -.28, .035, .16], [s * .21, .66, -.52, .02, .08], [s * .15, .70, -.70, .003, .005]], { sides: 12, rib: k => (k % 2) * .09 });
      for (let i = 0; i < 6; i++) { b.push(s * (.31 - i * .012), .56 + i * .028, -.20 - i * .055, 0, H + s * .09, 0); C().ext(0, 0, s * .004, leaf(.34 + i * .025, .075), .008, { rz: s * (H - .14 - i * .045) }); b.pop(); } }
    C(); body(b, [[.34, .36, .10, .12], [.54, .52, .065, .075], [.57, .72, .050, .055], [.45, .90, .044, .046], [.38, 1.05, .042, .044], [.42, 1.16, .044, .046], [.51, 1.19, .050, .052]], { sides: 12, sub: 5 });
    C(); body(b, [[.45, 1.195, .045, .046], [.54, 1.19, .066, .062], [.62, 1.15, .044, .044]], { sides: 12 });
    b.mat(.75, .16, .008, .4); body(b, [[.615, 1.148, .036, .034], [.71, 1.085, .024, .020], [.765, 1.045, .010, .008]], { sides: 8 });
    b.mat(.006, .006, .006, .3); b.sph(0, 1.17, .628, .040, .030, .030, { seg: 10, rows: 7 }); b.sph(0, 1.04, .77, .012, .010, .012, { seg: 6, rows: 4 }); for (const s of [1, -1]) b.sph(s * .037, 1.165, .60, .018, .016, .032, { seg: 7, rows: 5 });
    eyes(b, .058, 1.192, .575, .010, [.006, .004, .003]);
    b.mat(.006, .006, .007, .08, .4); b.cyl(0, .012, 0, .62, .66, .024, { seg: 36 }); chrome(b); for (const r of [.44, .56]) b.tor(0, .026, -.02, r, .004, { rx: H, seg: 36, tube: 3 });
  } },
  peacock: { name: 'peacock', size: [2.6, 2.0, 1.3], tags: ['animal', 'light'], boost: 1.25, build(b) {
    const blue = [.006, .045, .25], green = [.008, .12, .075], bronzeg = [.085, .10, .018];
    for (const [n, R0, dz, off] of [[23, 1.28, -.30, 0], [19, 1.00, -.27, .5], [15, .72, -.24, 0], [11, .46, -.21, .5]]) for (let i = 0; i < n; i++) { const a = -1.72 + 3.44 * (i + .5) / n + off * .02, L = R0 * (1 - .06 * Math.abs(a)); b.push(Math.sin(a) * .06, .62 + Math.cos(a) * .05, dz + hsh(i, n, 1) * .006, 0, 0, -a);
      b.mat(...green, .5, .35).ext(0, 0, 0, [[-.012, 0], [.012, 0], [.04, L * .6], [.095, L * .86], [.085, L * .98], [0, L * 1.05], [-.085, L * .98], [-.095, L * .86], [-.04, L * .6]], .006);
      b.mat(...bronzeg, .35, .6); disc(b, 0, L * .90, .006, .074, 8); b.mat(.01, .24, .30, .25, .6, .2); disc(b, 0, L * .89, .009, .048, 8); b.mat(.004, .006, .07, .2, .4); disc(b, 0, L * .875, .012, .028, 6); b.pop(); }
    b.mat(...blue, .28, .55); body(b, [[-.32, .66, .03, .04], [-.18, .60, .11, .12], [.02, .60, .15, .16], [.18, .66, .11, .14], [.26, .72, .05, .08]], { sides: 16 });
    b.mat(...blue, .25, .6, .06); body(b, [[.17, .68, .07, .10], [.27, .86, .044, .048], [.24, 1.04, .031, .033], [.25, 1.20, .030, .032], [.29, 1.28, .034, .036]], { sides: 12, sub: 5 });
    body(b, [[.25, 1.29, .030, .033], [.31, 1.30, .048, .047], [.37, 1.28, .030, .030]], { sides: 12 });
    b.mat(.55, .42, .22, .4).cone(0, 1.265, .41, .022, .085, { seg: 7, rx: H + .25 });
    for (const s of [1, -1]) white(b).sph(s * .040, 1.305, .325, .006, .018, .028, { seg: 7, rows: 5 }); eyes(b, .046, 1.303, .333, .008, [.006, .004, .003]);
    for (let i = -2; i <= 2; i++) { rod(black(b), [0, 1.33, .30], [i * .032, 1.43 - Math.abs(i) * .008, .29], .003, 4); b.mat(.008, .10, .22, .3, .5, .2).sph(i * .034, 1.44 - Math.abs(i) * .008, .29, .014, .02, .008, { seg: 7, rows: 5 }); }
    for (const s of [1, -1]) { b.mat(.20, .11, .045, .65); loft(b, [[s * .11, .72, .12, .025, .06], [s * .165, .66, -.04, .03, .09], [s * .12, .60, -.22, .015, .05], [s * .05, .56, -.36, .003, .006]], { sides: 10, rib: k => (k % 2) * .12 });
      b.mat(.22, .14, .07, .6).tube([[s * .06, .50, .0], [s * .065, .30, -.035], [s * .065, .03, .04]], .015, { sides: 6, seg: 8, tens: .05 }); b.cyl(s * .06, .43, .0, .035, .018, .12, { seg: 8 }); for (const a of [-.55, 0, .55, PI]) rod(b, [s * .065, .02, .04], [s * .065 + Math.sin(a) * .085, .008, .04 + Math.cos(a) * .10], .010, 5); }
  } },
  cobra: { name: 'cobra', size: [1.2, 1.75, 1.3], tags: ['animal'], boost: 1.5, build(b) {
    const scale = [.085, .048, .012], bellyc = [.46, .33, .11], band = [.015, .009, .004];
    let k = mark(b); b.mat(...scale, .38);
    const coil = []; for (let i = 0; i <= 34; i++) { const t = i / 34, a = -PI * .5 + t * TAU * 2.35, r = .58 - .24 * t, w = .030 + .075 * Math.min(1, t * 1.8); coil.push([Math.cos(a) * r, .085 + Math.max(0, t - .45) * .30, Math.sin(a) * r - .08, w, w * .9]); }
    const end = coil[coil.length - 1];
    loft(b, coil, { sides: 10, sub: 3 });
    paint(b, k, (x, y, z, nx, ny) => Math.sin(Math.atan2(z + .08, x) * 17 + Math.hypot(x, z) * 30) > .75 && ny > -.2 ? band : null);
    k = mark(b); b.mat(...scale, .38);
    loft(b, [[end[0], end[1], end[2], .10, .09], [end[0] * .55, .36, -.04, .11, .10], [0, .60, -.13, .105, .095], [0, .88, -.07, .10, .085], [0, 1.08, .03, .15, .07], [0, 1.26, .08, .31, .050], [0, 1.43, .09, .27, .046], [0, 1.57, .11, .12, .055], [0, 1.66, .16, .082, .065]], { sides: 20, sub: 5 });
    paint(b, k, (x, y, z, nx, ny, nz) => nz > .35 && y > .45 && Math.abs(x) < .09 + Math.max(0, y - 1.05) * .14 ? (Math.sin(y * 66) > .72 ? band : bellyc) : nz < -.4 && y > 1.1 ? (Math.abs(Math.hypot(Math.abs(x) - .11, y - 1.36) - .055) < .022 ? bellyc : null) : Math.sin(y * 34 + Math.abs(x) * 22) > .8 ? band : null);
    b.mat(...scale, .36); body(b, [[.12, 1.66, .065, .055], [.21, 1.69, .105, .062], [.31, 1.675, .082, .048], [.39, 1.655, .045, .028], [.415, 1.65, .016, .010]], { sides: 14 });
    b.mat(.22, .012, .016, .45); body(b, [[.18, 1.63, .055, .025], [.30, 1.60, .05, .012], [.36, 1.595, .02, .008]], { sides: 10, sub: 2 });
    b.mat(...bellyc, .4); body(b, [[.13, 1.60, .06, .04], [.25, 1.555, .058, .026], [.35, 1.55, .026, .014]], { sides: 10, sub: 2 });
    white(b); for (const s of [1, -1]) { b.cone(s * .028, 1.615, .37, .009, .06, { seg: 6, rx: PI }); b.cone(s * .024, 1.585, .345, .006, .03, { seg: 5 }); }
    b.mat(.30, .006, .02, .35); b.tube([[0, 1.595, .32], [0, 1.57, .44], [0, 1.555, .50]], .007, { sides: 5, seg: 8 }); for (const s of [1, -1]) rod(b, [0, 1.555, .50], [s * .035, 1.55, .565], .0045, 4);
    eyes(b, .078, 1.71, .285, .019, [.95, .55, .02], .6);
    for (const s of [1, -1]) b.mat(...band, .5).box(s * .072, 1.733, .275, .045, .012, .055, { rz: -s * .35, ry: s * .3, bev: .004 });
  } },
  parrot: { name: 'parrot', size: [.6, 1.45, .8], tags: ['animal', 'light'], boost: 2.2, build(b) {
    const scar = [.50, .012, .008], blue = [.006, .05, .36], yel = [.72, .40, .006], C = (c = scar) => b.mat(...c, .62);
    brass(b).lathe(0, 0, 0, [[0, 0], [.24, 0], [.23, .03], [.05, .07], [.025, .12], [.022, .80], [0, .80]], { seg: 16 }); wood(b).cyl(0, .80, 0, .026, .026, .52, { rz: H, seg: 10 }); brass(b); for (const x of [-.27, .27]) b.sph(x, .80, 0, .036);
    C(); body(b, [[-.10, .84, .05, .05], [-.05, .95, .11, .11], [.03, 1.07, .125, .12], [.07, 1.18, .085, .085]], { sides: 18, sub: 5 });
    C(); body(b, [[.05, 1.15, .085, .08], [.085, 1.26, .097, .097], [.095, 1.34, .078, .075], [.095, 1.385, .030, .030]], { sides: 18, sub: 4 });
    for (const s of [1, -1]) { b.mat(.75, .72, .66, .55).sph(s * .073, 1.275, .135, .030, .048, .048, { ry: s * .5, seg: 10, rows: 7 }); eyes(b, .094, 1.292, .148, .016, [.85, .65, .1], .3); }
    black(b); for (const s of [1, -1]) b.sph(s * .097, 1.292, .162, .007, .007, .006, { seg: 6, rows: 4 });
    b.mat(.62, .52, .34, .3); body(b, [[.14, 1.295, .042, .045], [.215, 1.285, .036, .048], [.265, 1.245, .025, .036], [.268, 1.19, .013, .018], [.245, 1.165, .002, .002]], { sides: 12, sub: 4 });
    black(b); body(b, [[.13, 1.228, .036, .025], [.20, 1.215, .028, .022], [.225, 1.232, .008, .008]], { sides: 10 });
    for (const s of [1, -1]) { const k = mark(b); C(); loft(b, [[s * .092, 1.17, .06, .02, .045], [s * .137, 1.08, .02, .030, .085], [s * .125, .94, -.07, .024, .075], [s * .075, .76, -.16, .012, .038], [s * .035, .62, -.21, .002, .004]], { sides: 12, sub: 5, rib: j => (j % 2) * .08 }); paint(b, k, (x, y) => y < .92 ? blue : y < 1.04 ? yel : null); }
    for (const [x, len, c] of [[0, .72, scar], [-.035, .56, blue], [.035, .56, blue], [-.022, .64, scar], [.022, .64, scar]]) { C(c); loft(b, [[x, .90, -.09, .028, .012], [x * 1.5, .90 - len * .5, -.20 - len * .06, .026, .007], [x * 2, .90 - len, -.25 - len * .14, .002, .002]], { sides: 6, sub: 3 }); }
    b.mat(.11, .10, .095, .7); for (const s of [1, -1]) { rod(b, [s * .055, .90, .02], [s * .06, .83, .045], .020, 6); for (const d of [-.018, .018]) b.tor(s * .06 + d, .80, 0, .034, .009, { ry: H, seg: 12, tube: 5, arc: PI * 1.5 }); }
  } },
  shark: { name: 'shark', size: [2.1, 2.0, 4.2], tags: ['animal', 'heavy', 'long'], build(b) {
    const top = [.055, .072, .095], under = [.56, .56, .54], C = () => b.mat(...top, .28, .1);
    b.push(0, -.37, 0); const k = mark(b); C();
    body(b, [[-1.75, 1.06, .045, .07], [-1.35, 1.03, .12, .17], [-.70, 1.00, .28, .36], [.05, 1.00, .42, .48], [.70, 1.01, .39, .43], [1.20, 1.04, .30, .31], [1.60, 1.08, .18, .17], [1.86, 1.11, .06, .05], [1.93, 1.12, .012, .012]], { sides: 22, sub: 4 });
    paint(b, k, (x, y, z) => y < .56 + Math.sin(z * 5 + Math.abs(x) * 7) * .045 + Math.max(0, z - 1.2) * .08 ? under : null);
    C(); side(b, 0, [[.45, 1.42], [.10, 1.80], [-.30, 2.02], [-.42, 1.99], [-.36, 1.72], [-.44, 1.46], [-.62, 1.34], [-.3, 1.30]], .045, { bev: .014 }); side(b, 0, [[-1.05, 1.18], [-1.28, 1.34], [-1.42, 1.12]], .025, { bev: .008 }); side(b, 0, [[-1.08, .90], [-1.34, .74], [-1.42, .95]], .025, { bev: .008 });
    side(b, 0, [[-1.62, 1.12], [-2.00, 1.55], [-2.30, 1.98], [-2.36, 1.95], [-2.18, 1.42], [-2.02, 1.08], [-2.14, .66], [-2.20, .40], [-2.12, .39], [-1.86, .72], [-1.60, .98]], .05, { bev: .016 });
    for (const s of [1, -1]) { C(); b.push(s * .34, .78, .50, 0, 0, s * -.42); flat(b, 0, [[0, .22], [s * .42, -.02], [s * .78, -.44], [s * .72, -.50], [s * .34, -.30], [0, -.22]], .035, { bev: .012 }); b.pop(); }
    b.mat(.055, .004, .006, .5); body(b, [[1.04, .85, .24, .14], [1.34, .855, .215, .145], [1.58, .925, .125, .085], [1.70, .985, .04, .03]], { sides: 18, sub: 3 });
    b.mat(...under, .35); body(b, [[.80, .72, .24, .09], [1.15, .655, .20, .075], [1.42, .645, .12, .05], [1.56, .66, .04, .025]], { sides: 14 });
    white(b); for (let i = 0; i <= 16; i++) { const t = -1 + i / 8, c = Math.cos(t * 1.35), x = Math.sin(t * 1.35) * .205; b.cone(x, .945 - .028 * c * c, 1.36 + c * .29, .024, .085, { seg: 4, rx: PI }); b.cone(x * .9, .735 - .03 * c * c, 1.24 + c * .28, .020, .07, { seg: 4 }); if (i % 2) b.cone(x * .84, .915, 1.34 + c * .25, .018, .055, { seg: 4, rx: PI }); }
    for (const s of [1, -1]) { b.mat(.003, .003, .004, .08).sph(s * .222, 1.155, 1.45, .040, .040, .045, { seg: 9, rows: 6 }); white(b).sph(s * .258, 1.17, 1.47, .008, .008, .008, { seg: 5, rows: 3 });
      for (let i = 0; i < 5; i++) { const z = .86 - i * .10, w = .375 + i * .009; b.mat(.012, .015, .022, .8).tube([[s * (w - .012), 1.16, z + .012], [s * (w + .012), 1.00, z - .022], [s * (w - .03), .84, z]], .011, { sides: 4, seg: 8 }); }
      black(b).sph(s * .075, 1.165, 1.80, .016, .012, .022, { seg: 6, rows: 4 }); }
    b.pop();
  } },
  octopus: { name: 'octopus', size: [2.6, 1.8, 2.6], tags: ['animal', 'soft'], build(b) {
    const skin = [.27, .028, .020], pale = [.56, .22, .14], C = () => b.mat(...skin, .32);
    C(); loft(b, [[0, .44, .08, .30, .30], [0, .72, .05, .36, .34], [0, .95, -.02, .33, .30], [0, 1.25, -.14, .46, .43], [0, 1.53, -.28, .45, .42], [0, 1.73, -.40, .28, .27], [0, 1.82, -.46, .04, .04]], { sides: 18, sub: 3 });
    const lift = [1.15, .75, .30, .10, .22, .12, .55, .95];
    for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8, s = hsh(i, 1, 3) > .5 ? 1 : -1, P = (r, da, y, w) => [Math.sin(a + da) * r, y, Math.cos(a + da) * r, w, w]; const h = lift[i];
      const arm = [P(.16, 0, .60, .17), P(.46, .03 * s, .30, .14), P(.80, .13 * s, .11, .105), P(1.10, .02 * s, .09 + h * .08, .075), P(1.34, -.14 * s, .10 + h * .45, .050), P(1.38, -.16 * s, .12 + h * .85, .032), P(1.22, -.13 * s, .14 + h * .95, .018), P(1.20, -.12 * s, .10 + h * .75, .008)];
      const k = mark(b); C(); loft(b, arm, { sides: 8, sub: 3 }); paint(b, k, (x, y, z, nx, ny) => ny < -.45 ? pale : null);
      b.mat(...pale, .35); for (let j = 1; j < 7; j++) for (const t of j < 4 ? [0, .5] : [0]) { const p = arm[j], q = arm[j + 1], x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, z = p[2] + (q[2] - p[2]) * t, w = p[3] + (q[3] - p[3]) * t, up = j > 3, ox = Math.cos(a) * s, oz = -Math.sin(a) * s;
        b.sph(x + (up ? Math.sin(a) * w * .92 : ox * w * .86), y + (up ? 0 : -w * .45), z + (up ? Math.cos(a) * w * .92 : oz * w * .86), w * .34, w * .34, w * .34, { seg: 5, rows: 3 }); }
    }
    for (const s of [1, -1]) { C().sph(s * .29, 1.00, .22, .145, .135, .13, { seg: 12, rows: 8 }); b.mat(.95, .55, .05, .15, 0, .5).sph(s * .325, 1.01, .32, .075, .068, .05, { ry: s * .45, seg: 10, rows: 7 }); black(b).box(s * .348, 1.01, .366, .082, .022, .016, { ry: s * .45, bev: .007 }); C().sph(s * .31, 1.11, .28, .12, .035, .08, { rz: -s * .28, ry: s * .4, seg: 9, rows: 5 }); }
    for (let i = 0; i < 26; i++) { const u = hsh(i, 4, 4) * TAU, v = .15 + hsh(i, 5, 5) * .7; b.mat(...pale, .4).sph(Math.cos(u) * .44 * Math.sin(v * 2.4), 1.40 + Math.cos(v * 2.4) * .34, -.22 + Math.sin(u) * .42 * Math.sin(v * 2.4), .028, .028, .028, { seg: 5, rows: 3 }); }
  } },
  crocodile: { name: 'crocodile', size: [1.7, .75, 4.3], tags: ['animal', 'heavy', 'long'], boost: 1.25, build(b) {
    const hide = [.050, .072, .022], under = [.34, .29, .12], dk = [.016, .024, .008], C = () => b.mat(...hide, .55);
    const skin = k => paint(b, k, (x, y, z, nx, ny) => ny < -.55 ? under : Math.sin(z * 21 + Math.sin(x * 15)) > .55 && ny < .8 ? dk : null);
    let k = mark(b); C();
    body(b, [[-1.05, .30, .17, .15], [-.65, .33, .32, .19], [-.15, .34, .39, .22], [.35, .33, .34, .19], [.72, .33, .21, .15], [.90, .34, .17, .13]], { sides: 18, sub: 5 }); skin(k);
    k = mark(b); C(); loft(b, [[0, .30, -1.00, .18, .15], [.10, .24, -1.45, .11, .13], [.34, .17, -1.85, .065, .11], [.66, .12, -2.08, .040, .075], [.95, .09, -2.10, .006, .012]], { sides: 10, sub: 5 }); skin(k);
    k = mark(b); C(); body(b, [[.82, .36, .19, .12], [1.02, .40, .235, .11], [1.20, .41, .17, .085], [1.45, .45, .115, .055], [1.75, .52, .085, .045], [1.96, .575, .10, .05], [2.04, .59, .06, .03]], { sides: 14, sub: 4, sq: .75 }); skin(k);
    b.mat(...under, .5); body(b, [[.86, .26, .17, .075], [1.15, .20, .17, .06], [1.50, .15, .105, .04], [1.82, .115, .085, .033], [1.98, .11, .045, .022]], { sides: 12, sub: 3, sq: .75 });
    b.mat(.20, .03, .03, .45); body(b, [[1.05, .255, .12, .018], [1.45, .19, .075, .012], [1.85, .15, .055, .01]], { sides: 10, sub: 2 });
    white(b); for (const s of [1, -1]) for (let i = 0; i < 12; i++) { const t = i / 11, z = 1.10 + t * .88, up = .355 + Math.max(0, z - 1.3) * .30, lo = .245 - Math.min(z - 1.1, .65) * .20, w = z < 1.45 ? .17 - (z - 1.1) * .19 : z < 1.75 ? .09 : .075; b.cone(s * w, up - .03, z, .016, .085 - (i % 3) * .018, { seg: 4, rx: PI }); if (i < 11) b.cone(s * w * .93, lo + .03, z + .04, .014, .065 - (i % 2) * .016, { seg: 4 }); }
    for (const s of [1, -1]) { C().sph(s * .125, .50, 1.06, .075, .072, .09, { seg: 10, rows: 7 }); b.mat(.90, .62, .02, .12, 0, .55).sph(s * .148, .522, 1.105, .042, .042, .038, { seg: 9, rows: 6 }); black(b).sph(s * .159, .525, 1.138, .007, .032, .008, { seg: 6, rows: 5 }); C().sph(s * .05, .635, 1.99, .030, .024, .030, { seg: 7, rows: 5 }); }
    b.mat(...dk, .6); for (let i = 0; i < 16; i++) { const z = .70 - i * .11, t = (z + 1.05) / 1.95, y = .34 + .19 * Math.sin(Math.max(0, Math.min(1, t)) * 2.6 + .25); for (const x of [-.085, .085]) b.cone(x, y + .012, z, .048, .085, { seg: 4, rx: -.35, sx: .5 }); if (i % 2 === 0) for (const x of [-.21, .21]) b.cone(x, y - .045, z, .035, .05, { seg: 4, rx: -.35, sx: .5 }); }
    for (let i = 0; i < 12; i++) { const t = i / 11, z = -1.10 - t * .96, x = z > -1.45 ? (-1.0 - z) * .22 : z > -1.85 ? .10 + (-1.45 - z) * .6 : .34 + (-1.85 - z) * 1.3; b.cone(x, .46 - t * .27, z, .04, .13 - t * .05, { seg: 4, rx: -.6, sx: .4 }); }
    for (const s of [1, -1]) for (const [z, f] of [[.52, 1], [-.72, -1]]) { k = mark(b); C(); loft(b, [[s * .24, .31, z, .11, .12], [s * .52, .22, z - f * .06, .085, .085], [s * .63, .08, z + .06, .055, .055], [s * .65, .045, z + .13, .06, .04]], { sides: 10, sub: 3 }); skin(k); for (let i = -1.5; i <= 1.5; i++) { C(); loft(b, [[s * (.65 + i * .03), .035, z + .14, .028, .03], [s * (.65 + i * .075), .018, z + .27, .014, .016]], { sides: 6, sub: 1 }); white(b).cone(s * (.65 + i * .082), .018, z + .295, .011, .05, { seg: 4, rx: H, rz: -s * i * .3 }); } }
  } },
  // ---------- the regulars ----------
  arch: { name: 'wedding arch', size: [2.4, 2.9, 1.3], tags: ['party', 'heavy'], build(b) {
    // the little flatbed it rides on
    steel(b).box(0, .30, 0, 2.3, .07, 1.0, { bev: .02 }); wood(b); for (let i = 0; i < 6; i++) b.box(0, .352, -.40 + i * .16, 2.26, .035, .148, { bev: .006 });
    for (const x of [-1.0, 1.0]) for (const z of [-.30, .30]) wheel(b, x, .14, z, .14, .08, 1);
    steel(b); rod(b, [-.25, .30, .50], [0, .26, .92], .025); rod(b, [.25, .30, .50], [0, .26, .92], .025); b.tor(0, .26, .98, .05, .014, { rx: H, seg: 10, tube: 4 });
    // twin white hoops, rungs between
    const R0 = .93, hoop = z => [[-R0, .37, z], [-R0, 1.2, z], [-R0, 1.90, z], [-.72, 2.45, z], [0, 2.78, z], [.72, 2.45, z], [R0, 1.90, z], [R0, 1.2, z], [R0, .37, z]];
    white(b); for (const z of [-.20, .20]) b.tube(hoop(z), .026, { sides: 6, seg: 40, tens: .5 });
    for (const x of [-R0, R0]) { for (let i = 0; i < 6; i++) rod(b, [x, .55 + i * .27, -.20], [x, .55 + i * .27, .20], .012, 4); white(b).box(x, .39, 0, .16, .06, .52, { bev: .015 }); }
    // drapes, tied back at the waist
    b.mat(.70, .66, .60, .8, 0, .06); for (const s of [1, -1]) { loft(b, [[s * .12, 2.68, .14, .14, .045], [s * .55, 2.45, .17, .15, .05], [s * .82, 1.95, .17, .10, .05], [s * .90, 1.38, .17, .045, .04], [s * .84, .95, .19, .13, .05], [s * .80, .40, .24, .19, .06]], { sides: 14, sub: 3, rib: k => (k % 2) * .34 }); velvet(b).tor(s * .90, 1.38, .17, .055, .018, { rx: H, seg: 10, tube: 4 }); b.mat(.70, .66, .60, .8, 0, .06); }
    loft(b, [[-.55, 2.55, .24, .02, .02], [-.28, 2.42, .26, .03, .08], [0, 2.38, .26, .03, .09], [.28, 2.42, .26, .03, .08], [.55, 2.55, .24, .02, .02]], { sides: 10, sub: 4, rib: k => (k % 2) * .3 });
    // flowers and leaves, thick at the crown and one shoulder
    const bloom = (x, y, z, r, i) => { b.mat(...[[.70, .66, .60], [.62, .25, .24], [.30, .006, .022], [.70, .50, .40]][i % 4], .75); b.sph(x, y, z, r, r, r * .6, { seg: 6, rows: 4 }); b.tor(x, y, z + r * .45, r * .5, r * .24, { seg: 7, tube: 3 }); };
    for (let i = 0; i < 36; i++) { const u = hsh(i, 1, 9), a = i < 22 ? H + (u - .5) * 2.1 : i < 30 ? .45 + u * .55 : PI - .2 - u * .25, x = Math.cos(a) * R0 * 1.0, y = 1.86 + Math.sin(a) * .92, j = hsh(i, 2, 9) - .5, q = hsh(i, 3, 9);
      bloom(x + j * .17, y + (q - .5) * .19, .20 + hsh(i, 4, 9) * .09, .062 + q * .040, i);
      if (i % 2 === 0) { b.mat(.02, .10, .03, .7); b.ext(x - j * .1, y, .17 + q * .05, leaf(.19, .085), .008, { rz: a + (hsh(i, 5, 9) - .5) * 2.4 }); } }
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) bloom(s * (.93 + (hsh(i, s, 1) - .5) * .12), .47 + hsh(i, 2, s) * .2, .24, .06, i);
  } },
  goat: { name: 'billy goat', size: [.55, 1.3, 1.4], tags: ['animal'], boost: 1.35, build(b) {
    const hide = [.30, .26, .20], dark = [.055, .040, .028], C = (c = hide) => b.mat(...c, .92);
    let k = mark(b); C();
    body(b, [[-.52, .70, .03, .05], [-.45, .70, .11, .13], [-.28, .68, .165, .175], [-.02, .63, .185, .20], [.20, .66, .17, .20], [.36, .69, .14, .17], [.45, .70, .05, .08]], { sides: 18, sub: 4 });
    body(b, [[.24, .72, .10, .13], [.40, .86, .075, .11], [.50, 1.00, .060, .075]], { sides: 12 });
    paint(b, k, (x, y, z, nx, ny) => ny > .72 && Math.abs(x) < .07 ? dark : null);
    C(); body(b, [[.45, 1.04, .055, .065], [.55, 1.05, .088, .082], [.66, .98, .060, .060], [.76, .91, .045, .045], [.80, .885, .022, .025]], { sides: 12 });
    C(dark); body(b, [[.72, .925, .048, .048], [.785, .895, .040, .042], [.815, .875, .012, .015]], { sides: 10, sub: 2 });
    for (const s of [1, -1]) {
      b.mat(.20, .15, .085, .55); loft(b, [[s * .045, 1.11, .55, .030, .034], [s * .085, 1.23, .50, .026, .028], [s * .14, 1.28, .38, .020, .020], [s * .185, 1.22, .28, .012, .012], [s * .20, 1.13, .29, .002, .002]], { sides: 8, sub: 4, rib: (j, i) => (i % 2 ? .12 : -.06) });
      C(); loft(b, [[s * .08, 1.06, .52, .016, .03], [s * .17, 1.04, .50, .013, .045], [s * .25, .99, .50, .003, .006]], { sides: 8, sub: 3 });
      b.mat(.55, .36, .03, .15, 0, .35).sph(s * .075, 1.045, .615, .019, .017, .017, { seg: 8, rows: 6 }); b.mat(.004, .003, .002, .2).box(s * .093, 1.045, .618, .006, .007, .022);
      b.mat(.008, .005, .004, .6); ball(b, s * .020, .895, .805, .008, 5);
      for (const [z, x, back] of [[.28, .11, 0], [-.34, .12, 1]]) { C(); limb(b, s, x, back ? [[.72, -.33, .068, .125], [.50, -.30, .045, .080], [.34, -.43, .028, .045], [.16, -.39, .022, .028], [.06, -.36, .028, .032]] : [[.66, .28, .058, .09], [.44, .30, .033, .045], [.30, .31, .031, .034], [.15, .31, .022, .026], [.06, .325, .028, .032]], { sides: 9 }); b.mat(...HOOF, .35); const hz = back ? -.355 : .33; loft(b, [[s * x, .065, hz, .030, .034], [s * x, 0, hz + .02, .040, .048]], { sides: 9, sub: 1 }); }
    }
    // beard, tail, shaggy chest
    C([.45, .42, .36]); loft(b, [[0, .93, .70, .030, .030], [0, .83, .70, .038, .024], [0, .72, .69, .022, .014], [0, .65, .69, .002, .002]], { sides: 10, sub: 3, rib: j => (j % 2) * .3 });
    C(); loft(b, [[0, .76, -.48, .035, .03], [0, .88, -.57, .040, .022], [0, .93, -.58, .004, .004]], { sides: 8 });
    for (let i = 0; i < 14; i++) { C(i % 3 ? hide : [.45, .42, .36]); const t = i / 13, x = (hsh(i, 1, 4) - .5) * .24, z = -.35 + t * .70; loft(b, [[x, .52 + Math.abs(t - .5) * .08, z, .028, .028], [x * 1.1, .42 + hsh(i, 2, 4) * .06, z - .02, .003, .003]], { sides: 5, sub: 1 }); }
    // the rope
    b.mat(.42, .28, .11, .95); b.tor(0, .83, .375, .105, .018, { rx: H - .62, seg: 18, tube: 5, sx: .92 }); b.tor(0, .845, .385, .102, .016, { rx: H - .55, seg: 18, tube: 5 });
    ball(b, .02, .77, .47, .028); b.tube([[.02, .77, .47], [.10, .58, .55], [.17, .26, .56], [.22, .03, .50], [.36, .018, .30], [.30, .018, .06]], .014, { sides: 5, seg: 30 });
  } },
  parcels: { name: 'overloaded moped', size: [.85, 2.75, 2.0], tags: ['vehicle', 'heavy'], boost: 1.15, build(b) {
    const paint = () => b.mat(.13, .02, .012, .25, .4);
    wheel(b, 0, .25, .66, .25, .11); wheel(b, 0, .25, -.62, .25, .13);
    paint(); loft(b, [[0, .42, -.88, .06, .05], [0, .48, -.60, .15, .14], [0, .50, -.25, .16, .15], [0, .36, .02, .13, .05], [0, .36, .30, .14, .05]], { sides: 14 });
    paint().tube([[0, .36, .30], [0, .60, .44], [0, .86, .50]], .05, { sides: 8, seg: 8 });
    paint().ext(0, 0, 0, [[-.17, 0], [.17, 0], [.22, .28], [.16, .56], [-.16, .56], [-.22, .28]], .035, { bev: .012, rx: -.22 }); b.push(0, .36, .37, -.22).ext(0, 0, 0, [[-.19, 0], [.19, 0], [.24, .30], [.17, .56], [-.17, .56], [-.24, .30]], .04, { bev: .012 }).pop();
    paint(); loft(b, [[0, .46, .48, .07, .02], [0, .55, .66, .09, .03], [0, .46, .86, .06, .02], [0, .36, .92, .02, .006]], { sides: 10 });
    loft(b, [[0, .86, .47, .10, .10], [0, .97, .46, .14, .13], [0, 1.06, .45, .08, .07]], { sides: 14 });
    chrome(b); for (const x of [-.07, .07]) rod(b, [x, .25, .66], [x * .5, .62, .50], .024);
    for (const s of [1, -1]) { chrome(b); rod(b, [s * .10, 1.02, .45], [s * .33, 1.06, .42], .015); black(b); rod(b, [s * .27, 1.05, .43], [s * .39, 1.065, .415], .027); chrome(b); rod(b, [s * .22, 1.06, .43], [s * .32, 1.22, .42], .007, 4); b.cyl(s * .32, 1.23, .42, .045, .045, .014, { rx: H, seg: 10 }); }
    black(b).box(0, .68, -.20, .26, .09, .48, { bev: .04 }); steel(b); rod(b, [.14, .24, -.30], [.17, .30, -.92], .045, 8);
    lamp(b, 1, .76, .42, 1).cyl(0, .97, .585, .072, .072, .02, { rx: H, seg: 14 }); chrome(b).tor(0, .97, .59, .078, .012, { seg: 14, tube: 4 }); lamp(b, 1, .02, .01, .9).box(0, .55, -.90, .10, .06, .03, { bev: .01 });
    // rack and the tower, leaning further with every box
    steel(b).box(0, .73, -.68, .50, .03, .60); for (const x of [-.22, .22]) rod(b, [x, .73, -.68], [x * .7, .46, -.55], .016);
    const card = [[.30, .17, .068], [.24, .13, .05], [.36, .22, .095], [.19, .11, .048]];
    let y = .745; const boxes = [[.66, .34, .60], [.56, .30, .50], [.62, .22, .46], [.42, .34, .42], [.54, .20, .38], [.34, .26, .34], [.40, .17, .30], [.22, .20, .24]];
    boxes.forEach(([w, h, d], i) => { const t = i / 7, x = t * t * .20 + (hsh(i, 1, 6) - .5) * .07, z = -.70 - t * .10 + (hsh(i, 2, 6) - .5) * .06; b.push(x, y + h / 2, z, 0, (hsh(i, 3, 6) - .5) * .5, -t * .15);
      b.mat(...card[(i * 3) % 4], .9).box(0, 0, 0, w, h, d, { bev: .012 }); b.mat(.45, .30, .12, .35).box(0, h / 2 + .001, 0, w * .16, .004, d * 1.005); b.box(0, 0, d / 2 + .001, w * .16, h * .99, .003); b.box(0, 0, -d / 2 - .001, w * .16, h * .99, .003);
      white(b).box(-w * .22, -h * .08, d / 2 + .003, w * .30, h * .38, .003); black(b); for (let j = 0; j < 6; j++) b.box(-w * .32 + j * w * .04, -h * .10, d / 2 + .005, w * (j % 3 ? .012 : .022), h * .16, .002);
      if (i % 3 === 0) { red(b).box(w * .24, h * .12, d / 2 + .003, w * .34, h * .22, .003); }
      b.pop(); y += h - .004; });
    // bungee straps over the stack
    b.mat(.012, .09, .28, .6); b.tube([[-.27, .74, -.52], [-.34, 1.10, -.38], [-.22, 1.72, -.46], [.10, 2.20, -.52], [.30, 2.45, -.68], [.33, 1.90, -.98], [.27, .74, -.88]], .012, { sides: 5, seg: 36, tens: .2 });
    b.mat(.42, .06, .01, .6); b.tube([[.27, .74, -.52], [.33, 1.12, -.39], [.20, 1.55, -.43], [-.22, 2.05, -.55], [-.24, 1.60, -.98], [-.27, .74, -.88]], .012, { sides: 5, seg: 30, tens: .2 });
  } },
  mobility: { name: 'mobility scooter', size: [.66, 2.3, 1.35], tags: ['vehicle'], boost: 1.5, build(b) {
    const paint = () => b.mat(.20, .008, .014, .22, .45);
    for (const x of [-.27, .27]) { wheel(b, x, .15, -.42, .15, .11); wheel(b, x * .9, .13, .46, .13, .09); }
    paint(); b.box(0, .24, .06, .46, .09, .70, { bev: .035 }); loft(b, [[0, .30, -.66, .18, .08], [0, .34, -.52, .26, .14], [0, .34, -.30, .25, .14], [0, .28, -.14, .20, .08]], { sides: 16, sq: .6 });
    loft(b, [[0, .24, .28, .22, .05], [0, .30, .46, .25, .11], [0, .27, .62, .19, .08], [0, .22, .68, .06, .03]], { sides: 16, sq: .7 });
    black(b).box(0, .292, .08, .38, .02, .44, { bev: .006 }); b.box(0, .25, .70, .46, .09, .05, { bev: .02 }); b.box(0, .28, -.70, .50, .10, .05, { bev: .02 });
    // tiller and handles
    paint(); loft(b, [[0, .34, .46, .07, .07], [0, .66, .40, .045, .045], [0, .88, .32, .05, .05]], { sides: 12 }); paint().box(0, .92, .30, .24, .12, .14, { bev: .05 });
    black(b); b.tube([[-.27, .90, .22], [-.22, .96, .29], [0, .95, .31], [.22, .96, .29], [.27, .90, .22]], .018, { sides: 7, seg: 20 }); for (const s of [1, -1]) rod(b, [s * .245, .935, .25], [s * .28, .885, .205], .028, 8);
    lamp(b, .1, 1, .3, .8).box(0, .985, .29, .07, .008, .04);
    lamp(b, 1, .82, .5, 1).cyl(0, .71, .465, .06, .06, .03, { rx: H, seg: 14 }); chrome(b).tor(0, .71, .48, .065, .012, { seg: 14, tube: 4 }); black(b).box(0, .71, .43, .09, .09, .05, { bev: .02 });
    // basket, wire by wire
    chrome(b); const Z = .66; for (const [y, w, d] of [[.62, .15, .09], [.74, .17, .11], [.86, .19, .13]]) b.tube([[-w, y, Z - d], [w, y, Z - d], [w, y, Z + d], [-w, y, Z + d]], y > .8 ? .012 : .006, { closed: true, tens: .05, sides: 4, seg: 24 });
    for (let i = 0; i <= 6; i++) { const t = i / 6 * 2 - 1; for (const s of [1, -1]) rod(b, [t * .15, .62, Z + s * .09], [t * .19, .86, Z + s * .13], .005, 3); } for (const s of [1, -1]) for (const t of [-.4, .4]) rod(b, [s * .15, .62, Z + t * .09], [s * .19, .86, Z + t * .13], .005, 3); for (let i = -2; i <= 2; i++) rod(b, [i * .06, .62, Z - .09], [i * .06, .62, Z + .09], .004, 3); rod(b, [0, .66, .42], [0, .76, .55], .014);
    b.mat(.42, .25, .09, .9).box(-.04, .76, Z, .17, .22, .11, { bev: .02, rz: .1 }); b.mat(.02, .14, .04, .6).cyl(.09, .80, Z, .035, .035, .26, { seg: 10 }); b.cyl(.09, .97, Z, .012, .02, .09, { seg: 8 });
    // the seat
    steel(b).cyl(0, .50, -.30, .04, .05, .30, { seg: 10 }); black(b).box(0, .67, -.28, .44, .10, .40, { bev: .045 }); b.box(0, .93, -.50, .42, .42, .09, { bev: .045, rx: -.10 });
    for (const s of [1, -1]) { steel(b); rod(b, [s * .21, .70, -.46], [s * .25, .86, -.42], .016); black(b).box(s * .25, .875, -.26, .07, .045, .32, { bev: .02 }); }
    lamp(b, 1, .02, .01, .8).box(-.17, .38, -.68, .08, .05, .025, { bev: .01 }); b.box(.17, .38, -.68, .08, .05, .025, { bev: .01 });
    // the whip and its flag
    chrome(b).tube([[-.22, .40, -.64], [-.23, 1.3, -.67], [-.24, 2.25, -.73]], .008, { sides: 4, seg: 10 });
    lamp(b, 1, .11, .002, .5).ext(-.245, 0, 0, [[.73, 2.25], [1.15, 2.14], [.95, 2.09], [.73, 2.02]], .006, { ry: H }); ball(b, -.24, 2.27, -.73, .018, 6);
  } },
  spacesuit: { name: 'man in a space suit', size: [1.1, 1.95, .65], tags: ['party'], boost: 1.25, build(b) {
    const suit = () => b.mat(.62, .60, .55, .7), trim = () => b.mat(.55, .14, .008, .5), ring = () => b.mat(.30, .32, .36, .3, .9), rubber = () => b.mat(.09, .09, .10, .7);
    for (const s of [1, -1]) {
      suit(); loft(b, [[s * .11, .94, 0, .11, .12], [s * .135, .72, .005, .100, .105], [s * .145, .55, .01, .088, .092], [s * .155, .50, .01, .098, .10], [s * .16, .30, 0, .085, .088], [s * .165, .16, 0, .092, .095]], { sides: 12, rib: (k, i) => (i % 3 === 0 ? -.07 : .02) });
      rubber().box(s * .17, .085, .045, .19, .14, .29, { bev: .065, seg: 2 }); b.box(s * .17, .02, .05, .20, .04, .31, { bev: .015 }); ring().tor(s * .165, .165, 0, .092, .018, { rx: H, seg: 16, tube: 5 });
      trim().tor(s * .147, .52, .01, .097, .012, { rx: H, seg: 16, tube: 4 });
      // arms held a little out
      suit(); loft(b, [[s * .22, 1.42, 0, .09, .10], [s * .34, 1.30, 0, .082, .085], [s * .42, 1.13, 0, .068, .07], [s * .46, 1.08, .01, .080, .082], [s * .52, .92, .03, .062, .064], [s * .555, .83, .04, .066, .068]], { sides: 12, rib: (k, i) => (i % 3 === 0 ? -.08 : .02) });
      ring().tor(s * .558, .825, .042, .064, .016, { rx: H, ry: 0, seg: 14, tube: 5 }); rubber(); b.sph(s * .582, .75, .055, .058, .078, .045, { rz: s * .35, seg: 8, rows: 6 }); for (let i = 0; i < 4; i++) rod(b, [s * (.585 + i * .004), .71, .02 + i * .027], [s * (.62 + i * .004), .635 + Math.abs(i - 1.5) * .012, .02 + i * .03], .014, 6); rod(b, [s * .56, .76, .085], [s * .545, .69, .12], .017, 6);
      trim().tor(s * .335, 1.31, 0, .088, .014, { rx: H, ry: s * .7, seg: 16, tube: 4 }); ring(); b.cyl(s * .385, 1.30, 0, .04, .04, .02, { rz: H + s * .7, seg: 10 });
    }
    suit(); loft(b, [[0, .86, 0, .17, .13], [0, .98, 0, .20, .14], [0, 1.12, 0, .19, .13], [0, 1.30, .005, .25, .16], [0, 1.45, 0, .23, .14], [0, 1.52, 0, .12, .10]], { sides: 20 });
    ring().tor(0, .99, 0, .20, .022, { rx: H, seg: 24, tube: 5, sy: .7 });
    // chest box
    rubber().box(0, 1.24, .165, .24, .17, .07, { bev: .02 }); white(b).box(0, 1.285, .203, .18, .03, .006); for (const [x, c] of [[-.07, [1, .05, .02]], [-.02, [.1, 1, .25]], [.03, [.15, .5, 1]]]) lamp(b, ...c, .9).sph(x, 1.225, .202, .016, .016, .012, { seg: 6, rows: 4 }); ring().cyl(.08, 1.21, .205, .024, .024, .02, { rx: H, seg: 10 });
    for (const s of [1, -1]) { b.mat(s > 0 ? .45 : .02, .03, s > 0 ? .02 : .30, .5); b.tube([[s * .09, 1.17, .19], [s * .19, 1.05, .20], [s * .23, 1.10, .05], [s * .18, 1.22, -.18]], .020, { sides: 7, seg: 20 }); }
    trim().box(-.13, 1.40, .128, .09, .05, .012, { rz: .1 }); b.mat(.02, .04, .22, .6).cyl(.13, 1.40, .132, .034, .034, .01, { rx: H, seg: 10 });
    // helmet and gold visor
    ring().tor(0, 1.53, 0, .135, .032, { rx: H, seg: 24, tube: 6 }); suit().sph(0, 1.72, -.01, .205, .21, .205, { seg: 16, rows: 11 });
    b.mat(.85, .50, .09, .06, 1, .08).sph(0, 1.72, .05, .168, .148, .170, { seg: 16, rows: 10 }); white(b).tor(0, 1.72, .115, .155, .020, { seg: 26, tube: 5, sy: .9 });
    for (const s of [1, -1]) { ring().cyl(s * .20, 1.72, 0, .055, .055, .05, { rz: H, seg: 12 }); lamp(b, 1, .85, .55, .9).cyl(s * .185, 1.82, .09, .024, .024, .03, { rx: H, seg: 8 }); }
    // backpack
    suit().box(0, 1.27, -.235, .40, .56, .19, { bev: .05 }); ring().box(0, 1.56, -.235, .28, .04, .13, { bev: .012 }); trim().box(0, 1.12, -.335, .30, .05, .012); for (const x of [-.09, .09]) { ring().cyl(x, 1.33, -.34, .05, .05, .26, { seg: 10 }); }
    rod(chrome(b), [.15, 1.55, -.24], [.17, 1.95, -.25], .006, 4); lamp(b, 1, .05, .02, 1).sph(.17, 1.96, -.25, .016, .016, .016, { seg: 6, rows: 4 });
  } },
  kebabman: { name: 'kebab man', size: [1.0, 1.9, .65], tags: ['party', 'food'], boost: 1.25, build(b) {
    const skin = () => b.mat(.36, .17, .085, .65), shirt = () => b.mat(.55, .54, .50, .85), apron = () => b.mat(.20, .010, .014, .8), trouser = () => b.mat(.018, .019, .025, .85), hair = () => b.mat(.012, .008, .006, .7);
    for (const s of [1, -1]) { trouser(); loft(b, [[s * .10, .95, 0, .10, .11], [s * .12, .55, .005, .07, .075], [s * .13, .09, 0, .058, .064]], { sides: 12 }); black(b).box(s * .135, .05, .05, .13, .10, .26, { bev: .045 }); }
    shirt(); loft(b, [[0, .90, 0, .18, .13], [0, 1.08, .02, .19, .15], [0, 1.32, .005, .23, .14], [0, 1.47, -.01, .21, .11], [0, 1.53, 0, .08, .07]], { sides: 18 });
    apron().ext(0, 0, .168, [[-.19, .52], [.19, .52], [.17, 1.08], [.11, 1.14], [.11, 1.36], [-.11, 1.36], [-.11, 1.14], [-.17, 1.08]], .014); for (const s of [1, -1]) rod(b, [s * .10, 1.35, .17], [s * .06, 1.55, .06], .008, 4); white(b).box(0, .88, .178, .24, .012, .004);
    skin(); loft(b, [[0, 1.50, 0, .06, .06], [0, 1.58, .01, .055, .056]], { sides: 10 }); b.sph(0, 1.69, .015, .105, .128, .112, { seg: 16, rows: 12 }); b.sph(0, 1.672, .122, .022, .032, .028, { seg: 7, rows: 5 }); for (const s of [1, -1]) b.sph(s * .107, 1.69, 0, .018, .030, .022, { seg: 7, rows: 5 });
    hair(); b.box(0, 1.643, .115, .085, .022, .018, { bev: .008 }); for (const s of [1, -1]) { ball(b, s * .038, 1.712, .116, .010, 6); b.box(s * .040, 1.737, .115, .050, .011, .012, { rz: -s * .12 }); } b.sph(0, 1.72, -.012, .112, .118, .112, { rx: -.5, seg: 16, rows: 8, cut: H });
    white(b).cyl(0, 1.835, 0, .095, .108, .07, { seg: 16 }); b.sph(0, 1.87, 0, .095, .035, .095, { seg: 16, rows: 5, cut: H });
    for (const s of [1, -1]) { shirt(); loft(b, [[s * .21, 1.44, 0, .068, .072], [s * .31, 1.28, 0, .058, .06], [s * .33, 1.17, .01, .050, .052]], { sides: 10 }); skin(); loft(b, [[s * .33, 1.18, .01, .042, .044], [s * .29, 1.10, .17, .036, .038], [s * .19, 1.14, .30, .027, .028]], { sides: 10 }); ball(b, s * .175, 1.14, .325, .042, 10); }
    // a kebab the size of his forearm, wrapped, and the long knife
    white(b).cyl(-.17, 1.19, .34, .062, .030, .20, { rz: .25, seg: 12 }); b.mat(.50, .30, .11, .85).sph(-.195, 1.30, .34, .064, .045, .055, { seg: 10, rows: 6 }); for (let i = 0; i < 9; i++) { b.mat(...[[.16, .05, .015], [.06, .20, .03], [.45, .012, .01], [.60, .55, .45]][i % 4], .6); ball(b, -.195 + (hsh(i, 1, 8) - .5) * .09, 1.325 + hsh(i, 2, 8) * .035, .34 + (hsh(i, 3, 8) - .5) * .07, .022, 6); }
    wood(b); rod(b, [.175, 1.11, .32], [.175, 1.19, .33], .022, 8); chrome(b).ext(.178, 0, .335, [[-.020, 1.19], [.024, 1.19], [.026, 1.52], [.004, 1.62], [-.020, 1.55]], .006, { ry: .35 });
  } },
  carouselhorse: { name: 'carousel horse', size: [1.2, 3.0, 2.2], tags: ['party', 'casino', 'light'], boost: 1.15, build(b) {
    red(b).cyl(0, .06, 0, .55, .60, .12, { seg: 24 }); brass(b).tor(0, .12, 0, .55, .02, { rx: H, seg: 32, tube: 5 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; lamp(b, 1, .75, .3, i % 2 ? 1 : .5).sph(Math.cos(a) * .58, .075, Math.sin(a) * .58, .026, .026, .026, { seg: 6, rows: 4 }); }
    b.push(0, .48, .02, -.08, 0, 0, .78);
    horse(b, [.66, .62, .53], [.60, .36, .07], { paleLegs: 1, hoof: [.5, .32, .08],
      front: [[[1.22, .50, .10, .17], [1.00, .72, .07, .095], [.95, .96, .05, .060], [.86, .98, .036, .042], [.66, .86, .033, .037], [.56, .81, .047, .049], [.51, .80, .043, .047]], [[1.22, .50, .10, .17], [.92, .66, .07, .095], [.70, .84, .05, .060], [.62, .82, .036, .042], [.44, .66, .033, .037], [.35, .62, .047, .049], [.30, .61, .043, .047]]],
      hind: [[[1.34, -.55, .10, .22], [1.02, -.48, .09, .16], [.76, -.66, .062, .095], [.58, -.84, .045, .075], [.34, -.90, .034, .042], [.15, -.94, .048, .050], [.10, -.93, .044, .048]], [[1.34, -.55, .10, .22], [1.02, -.42, .09, .16], [.74, -.52, .062, .095], [.56, -.66, .045, .075], [.32, -.56, .034, .042], [.14, -.48, .048, .050], [.085, -.46, .044, .048]]] });
    // painted saddle, cloth and tack
    b.mat(.02, .07, .30, .35); body(b, [[-.30, 1.18, .275, .315], [-.05, 1.18, .275, .310], [.24, 1.19, .292, .345]], { sides: 18, sub: 3 });
    gold(b); for (const z of [-.30, .24]) body(b, [[z - .02, 1.19, .292, z > 0 ? .352 : .325], [z + .02, 1.19, .292, z > 0 ? .352 : .325]], { sides: 18, sub: 1 });
    red(b); body(b, [[-.24, 1.50, .03, .025], [-.18, 1.50, .15, .06], [-.02, 1.45, .14, .045], [.14, 1.50, .13, .065], [.20, 1.56, .03, .03]], { sides: 12 });
    gold(b); b.tube([[.0, 1.66, 1.30], [.13, 1.72, 1.22], [.11, 1.97, 1.05], [0, 2.12, .99], [-.11, 1.97, 1.05], [-.13, 1.72, 1.22]], .016, { closed: true, sides: 5, seg: 30 });
    for (const s of [1, -1]) { gold(b).tube([[s * .12, 1.70, 1.23], [s * .25, 1.50, .72], [s * .12, 1.56, .25]], .012, { sides: 4, seg: 14 }); for (let i = 0; i < 5; i++) lamp(b, ...[[1, .05, .1], [.1, .4, 1]][i % 2], .7).sph(s * (.27 + (i === 2 ? .02 : 0)), 1.30 - Math.sin(i / 4 * PI) * .10, .46 + i * .07, .024, .03, .024, { seg: 6, rows: 4 }); }
    lamp(b, 1, .1, .35, .5); for (let i = 0; i < 3; i++) loft(b, [[0, 2.14, .94, .022, .022], [(i - 1) * .06, 2.34, .90, .045, .03], [(i - 1) * .12, 2.45, .78, .004, .004]], { sides: 7, sub: 3 });
    b.pop();
    // the twisted pole
    brass(b).cyl(0, 1.55, -.02, .030, .030, 2.9, { seg: 10 }); for (const ph of [0, PI]) { const q = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 7 + ph; q.push([Math.cos(a) * .032, .12 + i / 60 * 2.85, -.02 + Math.sin(a) * .032]); } gold(b).tube(q, .009, { sides: 3, seg: 70 }); }
    gold(b).sph(0, 3.04, -.02, .07, .07, .07, { seg: 10, rows: 7 });
  } },
  // ---------- statues ----------
  torso: { name: 'marble torso', size: [.9, 2.3, .7], tags: ['statue', 'heavy'], build(b) {
    const marble = [.55, .52, .45], C = () => b.mat(...marble, .42);
    let k = mark(b); C(); b.box(0, .06, 0, .86, .12, .70, { bev: .015 }); b.box(0, .50, 0, .66, .78, .52, { bev: .012 }); b.box(0, .93, 0, .80, .09, .64, { bev: .02 }); b.box(0, .15, 0, .74, .07, .58, { bev: .015 }); weather(b, k, [.34, .33, .29], MOSS, .45);
    k = mark(b); C();
    // thighs broken off, pelvis, waist, ribcage
    loft(b, [[-.11, .97, .02, .115, .12], [-.12, 1.18, .02, .125, .13], [-.08, 1.34, 0, .11, .12]], { sides: 14 }); loft(b, [[.13, .97, -.02, .11, .115], [.12, 1.20, -.01, .125, .13], [.08, 1.34, 0, .11, .12]], { sides: 14 });
    loft(b, [[0, 1.22, 0, .20, .13], [.01, 1.36, 0, .215, .14], [.02, 1.50, .01, .17, .115], [.01, 1.66, .02, .22, .145], [0, 1.82, .01, .265, .155], [-.01, 1.94, -.01, .25, .12], [-.01, 2.02, -.01, .10, .09]], { sides: 24, sub: 4 });
    for (const s of [1, -1]) { b.sph(s * .11, 1.80, .11, .125, .10, .062, { ry: s * .22, rz: s * .15, seg: 14, rows: 9 }); b.sph(s * .24, 1.90, -.01, .105, .10, .105, { seg: 12, rows: 8 });
      for (let i = 0; i < 3; i++) b.sph(s * .052 + .012, 1.66 - i * .085, .128 - i * .012, .050, .040, .034, { seg: 8, rows: 6 }); loft(b, [[s * .17, 1.46, .06, .02, .02], [s * .10, 1.32, .12, .035, .025], [0, 1.22, .12, .012, .012]], { sides: 7 }); }
    loft(b, [[-.27, 1.89, -.01, .085, .085], [-.34, 1.72, .0, .068, .070], [-.36, 1.64, .0, .060, .060]], { sides: 12 }); loft(b, [[.27, 1.92, -.01, .085, .085], [.36, 1.88, -.01, .065, .065]], { sides: 12 });
    loft(b, [[0, 1.99, -.01, .075, .075], [.015, 2.12, .0, .062, .064], [.02, 2.17, .0, .066, .066]], { sides: 12 });
    // a fall of cloth over one hip
    loft(b, [[-.24, 1.42, .05, .03, .10], [-.10, 1.30, .14, .08, .05], [.08, 1.24, .15, .09, .05], [.21, 1.32, .08, .05, .09], [.24, 1.12, .05, .06, .09], [.25, .98, .08, .08, .10]], { sides: 16, sub: 4, rib: j => (j % 2) * .22 });
    weather(b, k, marble, [.16, .15, .11], .4);
  } },
  angel: { name: 'winged angel', size: [2.4, 3.4, 1.0], tags: ['statue', 'heavy'], boost: .95, build(b) {
    const k0 = mark(b); b.mat(...ROCK, .8); b.box(0, .10, 0, 1.05, .20, .85, { bev: .025 }); b.box(0, .48, 0, .76, .58, .62, { bev: .015 }); b.box(0, .81, 0, .90, .10, .74, { bev: .025 }); b.box(0, .48, .315, .50, .36, .02, { bev: .008 }); weather(b, k0, ROCK, MOSS, .55);
    const k = mark(b); b.mat(.48, .46, .40, .6);
    // long robe, blown back, deep folds
    loft(b, [[0, .86, -.05, .40, .34], [0, 1.00, -.02, .30, .25], [0, 1.40, .03, .22, .19], [0, 1.80, .03, .19, .15], [0, 2.02, .02, .13, .11]], { sides: 30, sub: 4, rib: (j, i) => Math.sin(j * PI * 2 / 3 + i * .12) * .15 * Math.max(0, 1 - i / 14) });
    loft(b, [[-.10, 1.75, -.10, .09, .04], [-.18, 1.35, -.34, .16, .05], [-.24, 1.05, -.52, .20, .03], [-.28, .92, -.64, .06, .012]], { sides: 14, sub: 4, rib: j => (j % 2) * .25 });
    loft(b, [[0, 1.98, .02, .13, .11], [0, 2.14, .02, .19, .125], [0, 2.30, .0, .21, .11], [0, 2.38, 0, .07, .07]], { sides: 18 });
    for (const s of [1, -1]) b.sph(s * .075, 2.15, .10, .072, .068, .055, { seg: 10, rows: 7 });
    b.tor(0, 1.98, .025, .14, .022, { rx: H, seg: 20, tube: 5, sy: .85 }); b.tube([[-.13, 2.28, .08], [0, 2.02, .15], [.13, 2.28, .08]], .016, { sides: 5, seg: 14 });
    loft(b, [[0, 2.34, 0, .05, .05], [0, 2.46, .02, .048, .048]], { sides: 10 }); b.sph(0, 2.56, .04, .095, .12, .10, { seg: 16, rows: 12 }); b.sph(0, 2.55, .138, .016, .034, .022, { seg: 6, rows: 5 }); b.sph(0, 2.59, .0, .12, .115, .125, { seg: 14, rows: 9, rx: -.55, cut: H * 1.15 }); b.sph(0, 2.55, -.10, .07, .075, .065, { seg: 10, rows: 7 });
    b.tor(0, 2.63, .02, .108, .012, { rx: H - .2, seg: 20, tube: 4 });
    // arms: one raised with a wreath, one reaching down
    loft(b, [[.20, 2.29, 0, .060, .062], [.36, 2.44, .08, .045, .047], [.44, 2.60, .14, .036, .036], [.48, 2.80, .16, .028, .028]], { sides: 10 }); b.sph(.485, 2.845, .165, .036, .048, .032, { seg: 8, rows: 6 });
    loft(b, [[-.20, 2.29, 0, .060, .062], [-.33, 2.04, .03, .046, .048], [-.36, 1.90, .12, .036, .036], [-.34, 1.78, .26, .027, .027]], { sides: 10 }); b.sph(-.337, 1.755, .28, .032, .042, .034, { seg: 8, rows: 6 });
    b.tor(.50, 2.98, .17, .135, .026, { seg: 22, tube: 5 }); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; b.ext(.50 + Math.cos(a) * .135, 2.98 + Math.sin(a) * .135, .175, leaf(.09, .05), .01, { rz: a + (i % 2 ? .45 : -.45) }); }
    for (const s of [1, -1]) wing(b, s, s * .09, 2.20, -.13, 1.15);
    weather(b, k, [.48, .46, .40], [.14, .15, .10], .45);
  } },
  lionplinth: { name: 'stone lion', size: [1.2, 2.2, 2.3], tags: ['statue', 'heavy', 'animal'], build(b) {
    let k = mark(b); b.mat(...ROCK, .85); b.box(0, .09, 0, 1.16, .18, 2.3, { bev: .025 }); b.box(0, .48, 0, .94, .62, 2.05, { bev: .015 }); b.box(0, .85, 0, 1.10, .13, 2.22, { bev: .035 }); for (const x of [-.475, .475]) b.box(x, .48, 0, .02, .40, 1.6, { bev: .008 }); b.box(0, .48, 1.03, .60, .38, .02, { bev: .008 }); weather(b, k, [.22, .21, .19], MOSS, .55);
    k = mark(b); b.mat(.40, .37, .30, .82);
    // lying body, haunches, paws stretched forward
    body(b, [[-.94, 1.10, .08, .10], [-.82, 1.20, .24, .26], [-.50, 1.22, .27, .29], [-.10, 1.18, .24, .26], [.25, 1.28, .28, .35], [.48, 1.38, .25, .36], [.60, 1.45, .12, .20]], { sides: 20 });
    body(b, [[.32, 1.45, .22, .28], [.50, 1.64, .19, .23], [.60, 1.82, .14, .16]], { sides: 14 });
    for (const s of [1, -1]) {
      b.sph(s * .24, 1.16, -.56, .17, .27, .33, { seg: 14, rows: 10 }); loft(b, [[s * .34, 1.04, -.42, .10, .12], [s * .39, .98, -.18, .08, .075], [s * .38, .965, .12, .085, .055]], { sides: 10 });
      loft(b, [[s * .24, 1.34, .38, .11, .15], [s * .25, 1.10, .55, .09, .11], [s * .24, .985, .72, .08, .072], [s * .23, .975, .98, .085, .062], [s * .23, .965, 1.06, .07, .05]], { sides: 12, sub: 4 });
      for (let i = -1; i <= 1; i++) b.sph(s * .23 + i * .042, .955, 1.085, .028, .040, .040, { seg: 7, rows: 5 });
    }
    loft(b, [[0, 1.02, -.92, .045, .045], [.24, .97, -.98, .04, .04], [.44, .96, -.72, .038, .038], [.46, .965, -.36, .036, .036], [.46, .97, -.22, .065, .055], [.44, .97, -.10, .006, .006]], { sides: 9, sub: 4 });
    // head: broad face, brow, muzzle
    b.sph(0, 1.91, .66, .19, .20, .18, { seg: 18, rows: 12 }); body(b, [[.72, 1.87, .13, .10], [.86, 1.855, .11, .085], [.93, 1.85, .06, .05]], { sides: 14 });
    for (const s of [1, -1]) { b.sph(s * .052, 1.825, .89, .066, .055, .055, { seg: 10, rows: 7 }); b.box(s * .082, 1.975, .815, .115, .042, .07, { rz: s * .28, bev: .018 }); b.sph(s * .075, 1.937, .822, .024, .02, .016, { seg: 7, rows: 5 }); b.cone(s * .16, 2.12, .66, .055, .10, { seg: 8, rz: -s * .4 }); }
    loft(b, [[0, 1.78, .76, .085, .05], [0, 1.73, .84, .075, .032], [0, 1.72, .90, .035, .018]], { sides: 10 }); b.cone(0, 1.905, .935, .045, .045, { seg: 4, rx: PI });
    // mane in locks
    for (let ring = 0; ring < 4; ring++) { const n = 15 - ring, z = .70 - ring * .13, R0 = .21 + Math.min(ring, 2) * .035; for (let i = 0; i < n; i++) { const a = (i + ring * .5) / n * TAU, x = Math.cos(a) * R0, y = 1.86 - ring * .085 + Math.sin(a) * R0 * 1.1; if (ring === 0 && Math.sin(a) < -.75) continue; loft(b, [[x * .72, 1.86 - ring * .085 + (y - 1.86 + ring * .085) * .72, z + .03, .05, .05], [x, y, z - .03, .062, .062], [x * 1.14, y - .11, z - .14, .006, .006]], { sides: 5, sub: 1 }); } }
    loft(b, [[0, 1.68, .72, .14, .06], [0, 1.45, .72, .15, .07], [0, 1.24, .66, .03, .03]], { sides: 12, rib: j => (j % 2) * .25 });
    weather(b, k, [.40, .37, .30], [.11, .12, .07], .45);
  } },
  sphinx: { name: 'sphinx', size: [1.5, 2.4, 2.9], tags: ['statue', 'heavy'], build(b) {
    const sand = [.46, .30, .13], C = () => b.mat(...sand, .9);
    let k = mark(b); C(); b.box(0, .12, 0, 1.45, .24, 2.9, { bev: .02 }); b.box(0, .30, 0, 1.28, .14, 2.72, { bev: .02 }); weather(b, k, [.33, .22, .10], [.09, .055, .025], .5);
    k = mark(b); C();
    body(b, [[-1.20, .55, .10, .12], [-1.06, .66, .30, .29], [-.72, .70, .34, .33], [-.25, .66, .29, .29], [.18, .76, .34, .40], [.45, .88, .30, .48], [.62, .95, .14, .26]], { sides: 20 });
    for (const s of [1, -1]) { b.sph(s * .30, .66, -.74, .22, .33, .42, { seg: 14, rows: 10 }); loft(b, [[s * .46, .54, -.56, .11, .14], [s * .49, .46, -.25, .09, .08], [s * .48, .44, .12, .095, .065]], { sides: 10 });
      loft(b, [[s * .30, .90, .38, .13, .18], [s * .33, .56, .58, .10, .12], [s * .31, .465, .85, .095, .085], [s * .30, .45, 1.22, .10, .072], [s * .30, .44, 1.33, .08, .055]], { sides: 10, sub: 3 }); for (let i = -1.5; i <= 1.5; i++) b.sph(s * .30 + i * .048, .425, 1.36, .026, .048, .05, { seg: 7, rows: 5 }); }
    loft(b, [[.05, .50, -1.16, .05, .05], [.42, .42, -1.18, .045, .045], [.55, .42, -.80, .042, .042], [.56, .42, -.45, .06, .05], [.55, .42, -.30, .006, .006]], { sides: 9 });
    // a human head in the striped headcloth
    loft(b, [[0, 1.30, .46, .17, .15], [0, 1.52, .53, .13, .13], [0, 1.66, .57, .11, .12]], { sides: 14 });
    b.sph(0, 1.84, .62, .185, .23, .19, { seg: 18, rows: 14 }); loft(b, [[0, 1.90, .80, .022, .02], [0, 1.80, .835, .042, .036], [0, 1.785, .815, .03, .02]], { sides: 8 });
    for (const s of [1, -1]) { b.box(s * .075, 1.905, .792, .085, .024, .034, { rz: -s * .08, ry: s * .25, bev: .01 }); b.sph(s * .072, 1.868, .786, .034, .016, .018, { ry: s * .25, seg: 8, rows: 5 }); b.sph(s * .19, 1.83, .62, .028, .065, .042, { seg: 8, rows: 6 }); }
    b.box(0, 1.728, .795, .092, .026, .03, { bev: .012 }); b.box(0, 1.70, .787, .072, .022, .03, { bev: .01 }); loft(b, [[0, 1.66, .76, .03, .03], [0, 1.50, .775, .038, .034], [0, 1.42, .79, .03, .028]], { sides: 8, rib: (j, i) => (i % 2) * .18 });
    weather(b, k, sand, [.14, .085, .035], .3);
    const n0 = mark(b); C();
    loft(b, [[0, 2.14, .60, .03, .03], [0, 2.11, .60, .17, .17], [0, 2.01, .58, .235, .215]], { sides: 20 }); loft(b, [[0, 2.02, .50, .23, .17], [0, 1.80, .42, .30, .12], [0, 1.55, .40, .37, .10], [0, 1.38, .42, .36, .09]], { sides: 16, sub: 4 });
    for (const s of [1, -1]) loft(b, [[s * .19, 1.99, .66, .045, .07], [s * .27, 1.80, .60, .07, .06], [s * .29, 1.55, .63, .09, .042], [s * .24, 1.30, .70, .085, .035], [s * .21, 1.10, .73, .07, .03]], { sides: 9, sub: 5 });
    paint(b, n0, (x, y) => Math.sin(y * 66) > .2 ? [.05, .09, .20] : null);
    gold(b).tor(0, 2.015, .60, .222, .020, { rx: H - .12, seg: 28, tube: 5 }); b.tube([[0, 2.00, .83], [0, 2.09, .86], [0, 2.14, .81]], .022, { sides: 6, seg: 10 }); ball(b, 0, 2.15, .80, .034);
  } },
  thinker: { name: 'bronze thinker', size: [1.1, 2.3, 1.3], tags: ['statue', 'heavy'], boost: 1.15, build(b) {
    let k = mark(b); b.mat(...ROCK, .9); b.box(0, .10, 0, 1.15, .20, 1.25, { bev: .025 }); b.box(0, .42, 0, .92, .46, 1.02, { bev: .02 }); weather(b, k, ROCK, MOSS, .5);
    k = mark(b); b.mat(.13, .085, .042, .34, .85);
    // the rock he sits on
    loft(b, [[0, .64, -.18, .40, .34], [-.03, .82, -.22, .36, .30], [.02, 1.02, -.24, .28, .24], [0, 1.10, -.24, .20, .17]], { sides: 9, sub: 2, rib: (j, i) => (hsh(j, i, 3) - .5) * .28 });
    // hips, long bent back, shoulders
    loft(b, [[0, 1.13, -.30, .10, .09], [0, 1.20, -.20, .19, .14], [0, 1.40, -.19, .15, .11], [0, 1.62, -.10, .22, .14], [0, 1.78, .02, .25, .13], [0, 1.85, .07, .09, .08]], { sides: 18, sub: 4 });
    for (const s of [1, -1]) {
      b.sph(s * .23, 1.76, .02, .10, .095, .095, { seg: 12, rows: 8 }); b.sph(s * .10, 1.70, .06, .11, .085, .065, { rx: .5, seg: 10, rows: 7 });
      loft(b, [[s * .11, 1.18, -.24, .12, .12], [s * .15, 1.24, .03, .10, .10], [s * .17, 1.30, .30, .066, .068]], { sides: 12 });
      loft(b, [[s * .17, 1.30, .30, .062, .065], [s * .17, 1.06, .27, .070, .080], [s * .17, .78, .30, .040, .042]], { sides: 12, sub: 4 });
      loft(b, [[s * .17, .73, .26, .045, .045], [s * .175, .70, .38, .058, .042], [s * .18, .68, .50, .048, .024]], { sides: 10 });
    }
    // right elbow on the left knee, chin on the fist
    loft(b, [[-.25, 1.76, .02, .075, .075], [-.10, 1.52, .17, .060, .062], [.10, 1.385, .29, .047, .047]], { sides: 11 }); loft(b, [[.10, 1.385, .29, .052, .052], [.045, 1.62, .34, .042, .044], [.015, 1.79, .29, .028, .028]], { sides: 11 }); b.sph(.008, 1.815, .285, .054, .052, .058, { seg: 10, rows: 7 });
    loft(b, [[.25, 1.76, .02, .075, .075], [.31, 1.52, .02, .056, .058], [.27, 1.37, .15, .045, .045], [.18, 1.355, .34, .030, .030]], { sides: 11 }); loft(b, [[.18, 1.355, .34, .032, .018], [.10, 1.30, .39, .046, .018], [.05, 1.24, .41, .028, .010]], { sides: 8 });
    loft(b, [[0, 1.82, .08, .065, .065], [0, 1.90, .18, .052, .055]], { sides: 10 }); b.sph(0, 1.985, .24, .105, .125, .115, { rx: .42, seg: 16, rows: 12 }); b.sph(0, 2.015, .22, .114, .108, .122, { rx: -.15, seg: 14, rows: 8, cut: H * 1.1 }); b.box(0, 1.995, .340, .15, .030, .045, { rx: .42, bev: .014 }); b.sph(0, 1.955, .355, .017, .034, .024, { rx: .4, seg: 6, rows: 5 }); for (const s of [1, -1]) b.sph(s * .105, 1.975, .235, .018, .032, .022, { seg: 6, rows: 4 }); b.box(0, 1.905, .332, .058, .014, .02, { rx: .42, bev: .006 });
    weather(b, k, [.13, .085, .042], [.035, .17, .13], .55);
  } },
  gnome: { name: 'garden gnome', size: [.36, .72, .36], tags: ['statue', 'round'], boost: 3, build(b) {
    const conc = [.27, .26, .22], C = () => b.mat(...conc, .95);
    const k = mark(b); C(); b.cyl(0, .022, 0, .17, .185, .044, { seg: 16 });
    for (const s of [1, -1]) { b.sph(s * .062, .07, .05, .055, .042, .085, { seg: 10, rows: 7 }); loft(b, [[s * .062, .07, 0, .048, .048], [s * .058, .16, 0, .052, .052]], { sides: 10 }); }
    loft(b, [[0, .13, 0, .09, .08], [0, .17, .005, .135, .115], [0, .26, .012, .13, .115], [0, .34, .0, .11, .09], [0, .39, .0, .06, .055]], { sides: 18, sub: 4 });
    b.tor(0, .215, .008, .128, .016, { rx: H, seg: 24, tube: 5, sy: .88 }); b.box(0, .215, .128, .045, .04, .016, { bev: .006 });
    for (const s of [1, -1]) { loft(b, [[s * .09, .36, 0, .042, .045], [s * .15, .29, .02, .038, .038], [s * .13, .235, .09, .030, .030]], { sides: 10 }); b.sph(s * .11, .23, .11, .033, .030, .033, { seg: 8, rows: 6 }); }
    b.sph(0, .44, .02, .088, .085, .082, { seg: 16, rows: 12 }); b.sph(0, .44, .105, .030, .028, .030, { seg: 10, rows: 7 });
    for (const s of [1, -1]) { b.sph(s * .034, .467, .090, .012, .010, .008, { seg: 6, rows: 4 }); b.box(s * .036, .486, .092, .045, .014, .018, { rz: -s * .22, bev: .006 }); b.sph(s * .088, .445, .015, .014, .028, .018, { seg: 6, rows: 4 }); loft(b, [[s * .006, .418, .102, .016, .016], [s * .045, .41, .095, .019, .016], [s * .082, .385, .075, .004, .004]], { sides: 7 }); }
    loft(b, [[0, .42, .055, .082, .038], [0, .37, .095, .090, .040], [0, .30, .112, .066, .032], [0, .23, .130, .006, .006]], { sides: 18, sub: 4, rib: j => (j % 2) * .22 });
    weather(b, k, conc, [.07, .09, .04], .6);
    const h = mark(b); C(); loft(b, [[0, .485, .012, .105, .100], [0, .505, .010, .098, .094], [0, .58, -.002, .064, .062], [0, .65, -.018, .036, .036], [.012, .695, -.048, .020, .020], [.024, .70, -.085, .003, .003]], { sides: 18, sub: 4 });
    paint(b, h, (x, y, z) => hsh(Math.floor(x * 38), Math.floor(y * 30), Math.floor(z * 38)) > .24 ? [.15, .028, .018] : [.22, .21, .18]); b.mat(...conc, .9).tor(0, .488, .012, .101, .012, { rx: H - .06, seg: 24, tube: 4 });
  } },
  moai: { name: 'stone head', size: [1.5, 2.9, 1.4], tags: ['statue', 'heavy'], build(b) {
    const tuff = [.17, .15, .12], C = () => b.mat(...tuff, .97);
    const k = mark(b); C();
    // neck and jaw, then the long face with a flat crown
    loft(b, [[0, 0, -.02, .62, .48], [0, .25, -.02, .56, .45], [0, .55, -.04, .46, .40], [0, .78, .03, .54, .47], [0, 1.02, .06, .55, .46], [0, 1.45, .02, .53, .44], [0, 1.95, .0, .55, .45], [0, 2.20, -.01, .57, .47], [0, 2.55, -.08, .54, .43], [0, 2.82, -.11, .52, .42], [0, 2.86, -.11, .40, .32]], { sides: 28, sub: 3, sq: .62, rib: (j, i) => (hsh(j, i, 5) - .5) * .045 });
    // brow ledge
    loft(b, [[-.60, 2.12, .26, .06, .08], [-.36, 2.19, .46, .11, .12], [0, 2.17, .50, .11, .12], [.36, 2.19, .46, .11, .12], [.60, 2.12, .26, .06, .08]], { sides: 10, sub: 4, sq: .7 });
    // long nose with flared nostrils
    loft(b, [[0, 2.14, .48, .085, .07], [0, 1.80, .53, .10, .10], [0, 1.45, .58, .14, .14], [0, 1.36, .56, .11, .09]], { sides: 12, sq: .65 }); for (const s of [1, -1]) b.sph(s * .135, 1.43, .53, .085, .075, .085, { seg: 10, rows: 7 });
    // pursed lips, heavy chin, long ears
    for (const [y, w, z] of [[1.17, .25, .54], [1.04, .22, .53]]) loft(b, [[-w, y - .015, .42, .025, .025], [-w * .5, y, z, .045, .06], [0, y, z + .02, .048, .065], [w * .5, y, z, .045, .06], [w, y - .015, .42, .025, .025]], { sides: 8, sub: 4 });
    loft(b, [[-.40, .86, .24, .09, .10], [0, .82, .46, .12, .13], [.40, .86, .24, .09, .10]], { sides: 10, sub: 5 });
    for (const s of [1, -1]) { b.box(s * .565, 1.66, -.06, .095, 1.08, .22, { bev: .045, seg: 2 }); b.box(s * .61, 1.68, -.04, .02, .72, .07, { bev: .009 }); b.sph(s * .585, 1.17, -.05, .07, .10, .09, { seg: 9, rows: 6 }); }
    b.mat(.022, .018, .014, 1); for (const s of [1, -1]) b.sph(s * .26, 1.99, .425, .17, .085, .045, { ry: s * .26, seg: 12, rows: 7 });
    weather(b, k, tuff, [.055, .065, .035], .65);
  } },
  fountain: { name: 'fountain', size: [2.9, 2.7, 2.9], tags: ['statue', 'heavy', 'round'], build(b) {
    let k = mark(b); b.mat(...ROCK, .8);
    b.lathe(0, 0, 0, [[1.28, 0], [1.42, 0], [1.42, .09], [1.33, .14], [1.31, .40], [1.43, .48], [1.43, .56], [1.22, .57], [1.19, .48], [1.18, .14], [0, .14]], { seg: 8, ry: PI / 8 });
    for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.box(Math.sin(a) * 1.232, .27, Math.cos(a) * 1.232, .66, .20, .02, { ry: a, bev: .008 }); }
    b.lathe(0, .14, 0, [[0, 0], [.34, 0], [.33, .10], [.17, .22], [.13, .50], [.20, .72], [.12, .84], [0, .84]], { seg: 16 });
    b.lathe(0, .98, 0, [[0, 0], [.14, 0], [.40, .06], [.74, .19], [.80, .26], [.76, .28], [.70, .23], [.20, .17], [0, .17]], { seg: 24 });
    b.lathe(0, 1.15, 0, [[0, 0], [.13, 0], [.08, .14], [.07, .42], [.14, .56], [.06, .66], [0, .66]], { seg: 14 });
    b.lathe(0, 1.79, 0, [[0, 0], [.08, 0], [.22, .04], [.42, .13], [.46, .19], [.43, .21], [.38, .16], [.10, .12], [0, .12]], { seg: 20 });
    b.lathe(0, 1.91, 0, [[0, 0], [.09, 0], [.05, .10], [.04, .24], [.11, .34], [.10, .42], [.05, .48], [.06, .52], [0, .60]], { seg: 12 });
    weather(b, k, ROCK, MOSS, .5);
    // water, lit from under
    b.mat(.008, .06, .085, .04, .2, .3).cyl(0, .46, 0, 1.20, 1.20, .02, { seg: 8, ry: PI / 8 }); b.cyl(0, 1.215, 0, .71, .71, .012, { seg: 24 }); b.cyl(0, 1.945, 0, .39, .39, .012, { seg: 20 });
    b.mat(.20, .45, .55, .05, 0, .55);
    for (const [n, r0, y0, r1, y1, w] of [[10, .77, 1.235, .98, .47, .016], [8, .44, 1.965, .60, 1.23, .012]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + .2, P = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r]; b.tube([P(r0, y0), P((r0 + r1) / 2 + .03, y0 - (y0 - y1) * .22), P(r1 - .02, y0 - (y0 - y1) * .62), P(r1, y1)], w, { sides: 4, seg: 10 }); b.tor(Math.cos(a) * r1, y1 + .008, Math.sin(a) * r1, .055, .006, { rx: H, seg: 10, tube: 3 }); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.tube([[0, 2.50, 0], [Math.cos(a) * .12, 2.70, Math.sin(a) * .12], [Math.cos(a) * .25, 2.55, Math.sin(a) * .25], [Math.cos(a) * .32, 1.97, Math.sin(a) * .32]], .009, { sides: 4, seg: 14 }); }
    lamp(b, .4, .85, 1, 1); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.sph(Math.cos(a) * .72, .475, Math.sin(a) * .72, .045, .02, .045, { seg: 7, rows: 4 }); }
  } },
};
