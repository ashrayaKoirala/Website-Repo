// Places: the landmarks that tell you which district you are in at 250 km/h. All part:1 (never dealt by the incident engine). Metres, y = 0 ground (or water), +z = the front.
import * as THREE from 'three';
const PI = Math.PI, H = PI / 2, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
const rnd = i => { const s = sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const V = p => new THREE.Vector3(...p), curve = P => new THREE.CatmullRomCurve3(P.map(V), false, 'catmullrom', .5);
function surf(b, nu, nv, f, o = {}) {
  const p = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f(i / nu, j / nv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; o.flip ? ix.push(a, a + 1, c, a + 1, c + 1, c) : ix.push(a, c, a + 1, a + 1, c, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return b.add(g, 0, 0, 0);
}
function rod(b, a, c, r, r2 = r, sides = 4) {
  const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), L = d.length(); if (L < 1e-5) return b;
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return b.cyl((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2, r2, r, L, { seg: sides, rx: e.x, ry: e.y, rz: e.z });
}
const chain = (b, P, r, sides = 4) => { for (let i = 1; i < P.length; i++) rod(b, P[i - 1], P[i], r, r, sides); };
// a tapered limb along a curve
function limb(b, P, r0, r1, n = 24, m = 8) {
  const c = curve(P), up = new THREE.Vector3(.13, .21, .97).normalize();
  return surf(b, m, n, (u, v) => { const p = c.getPoint(v), t = c.getTangent(v), e = new THREE.Vector3().crossVectors(up, t).normalize(), f = new THREE.Vector3().crossVectors(t, e), a = u * TAU, r = r0 + (r1 - r0) * v;
    return [p.x + (e.x * cos(a) + f.x * sin(a)) * r, p.y + (e.y * cos(a) + f.y * sin(a)) * r, p.z + (e.z * cos(a) + f.z * sin(a)) * r]; }, { flip: true });
}
// colours
const steel = b => b.mat(.12, .13, .14, .45, .8), alu = b => b.mat(.32, .33, .35, .3, 1), blk = b => b.mat(.015, .015, .018, .6), wood = b => b.mat(.11, .048, .02, .6),
  white = (b, e = .12) => b.mat(.55, .53, .48, .9, 0, e), conc = b => b.mat(.13, .12, .11, .9), rock = b => b.mat(.09, .065, .045, .95, 0, .06);
const GEL = [[1, .03, .42], [.03, .75, 1], [1, .42, .02], [.55, .06, 1]];
const gel = (b, i, e = .75) => b.mat(...GEL[((i % 4) + 4) % 4], .4, 0, e);
const warm = (b, e = .7) => b.mat(1, .55, .18, .5, 0, e);
const dot = (b, x, y, z, r) => b.sph(x, y, z, r, r, r, { seg: 4, rows: 2 });
// square lattice mast
function truss(b, a, c, w, n, r = .08) {
  const A = V(a), C = V(c), d = C.clone().sub(A).normalize(), e = new THREE.Vector3(0, 0, 1).cross(d); if (e.lengthSq() < .01) e.set(1, 0, 0); e.normalize(); const f = d.clone().cross(e);
  const K = [[1, 1], [-1, 1], [-1, -1], [1, -1]], P = (t, k) => A.clone().lerp(C, t).addScaledVector(e, K[k][0] * w / 2).addScaledVector(f, K[k][1] * w / 2).toArray();
  for (let k = 0; k < 4; k++) { rod(b, P(0, k), P(1, k), r, r, 3); for (let i = 0; i < n; i++) rod(b, P(i / n, (k + i) % 4), P((i + 1) / n, (k + i + 1) % 4), r * .55, r * .55, 3); }
}
// sagging string of bulbs
function bulbs(b, a, c, n, sag = .8, r = .11) {
  const P = i => { const t = i / n; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag * sin(t * PI), a[2] + (c[2] - a[2]) * t]; };
  blk(b); for (let i = 0; i < n; i += 2) rod(b, P(i), P(Math.min(n, i + 2)), .025, .025, 3); warm(b, .85); for (let i = 1; i < n; i++) { const p = P(i); dot(b, p[0], p[1] - .14, p[2], r); }
}
// a dancer, arms up if the drop just hit
function person(b, x, y, z, i) {
  const k = rnd(i), h = 1.55 + k * .35; b.mat(...[[.02, .02, .025], [.09, .012, .03], [.015, .04, .08], [.14, .13, .12]][i % 4], .8, 0, .05);
  b.cyl(x, y + h * .24, z, .15, .11, h * .48, { seg: 3, open: true }); b.cyl(x, y + h * .65, z, .26, .15, h * .34, { seg: 4 }); b.mat(.3, .14, .08, .7, 0, .08); b.sph(x, y + h * .93, z, .14, .16, .14, { seg: 4, rows: 3 });
  for (const s of [-1, 1]) { const up = rnd(i + s * 7) > .4; rod(b, [x + s * .23, y + h * .78, z], up ? [x + s * .45, y + h * 1.14, z + .08] : [x + s * .34, y + h * .5, z], .06, .05, 3); }
}
const crowd = (b, n, x0, x1, z0, z1, y, seed) => { for (let i = 0; i < n; i++) person(b, x0 + rnd(seed + i) * (x1 - x0), y, z0 + rnd(seed + i + 500) * (z1 - z0), seed + i); };
function palm(b, x, y, z, h, s) {
  const lean = (rnd(s) - .5) * 1.8; b.mat(.1, .065, .035, .95, 0, .08); limb(b, [[x, y, z], [x + lean * .3, y + h * .5, z], [x + lean, y + h, z]], .28, .17, 8, 6);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + s, L = 2.8 + rnd(s + i); const P = (u, v) => { const t = v, w = (u - .5) * 1.1 * sin(Math.min(1, t * .95 + .05) * PI), r = t * L; return [x + lean + sin(a) * r + cos(a) * w, y + h + sin(t * 2.6) * 1.1 - t * t * 1.2 - Math.abs(u - .5) * .5, z + cos(a) * r - sin(a) * w]; };
    b.mat(.02, .09, .03, .8, 0, .12); surf(b, 2, 4, P); surf(b, 2, 4, (u, v) => { const p = P(u, v); return [p[0], p[1] - .03, p[2]]; }, { flip: true }); }
}
// parked car silhouette, nose to -z
function car(b, x, z, i) {
  b.mat(...[[.02, .025, .04], [.12, .01, .01], [.1, .1, .11], [.03, .06, .04]][i % 4], .18, .6);
  b.ext(x, 0, z, [[-2.2, .35], [2.2, .35], [2.25, .85], [1.4, 1.0], [.8, 1.45], [-.6, 1.45], [-1.2, .98], [-2.2, .82]], 1.8, { ry: H, bev: .08 });
  blk(b); for (const sx of [-.95, .95]) for (const sz of [-1.45, 1.45]) b.cyl(x + sx, .36, z + sz, .36, .36, .22, { rz: H, seg: 8 });
  b.mat(1, .03, .01, .4, 0, .8); for (const sx of [-.6, .6]) b.box(x + sx, .75, z + 2.34, .34, .12, .04);
}
// pointed arch outline
const arch = (w, h, n = 6) => { const s = h - w * .8, P = [[-w / 2, 0], [w / 2, 0]]; for (let i = 0; i <= n; i++) { const t = i / n; P.push([w / 2 * (1 - t * t), s + w * .8 * sin(t * H)]); } for (let i = n - 1; i >= 0; i--) { const t = i / n; P.push([-w / 2 * (1 - t * t), s + w * .8 * sin(t * H)]); } return P; };
// floodlit stone: bright at the foot, fading up
const lit = (b, y, top, k = .42, col = [.34, .21, .09]) => b.mat(...col, .9, 0, .07 + k * Math.pow(Math.max(0, 1 - y / top), 1.4));
// a wall built in courses so the floodlight can fade up it
function courses(b, x, y0, y1, z, w, d, top, n, k, col) { const h = (y1 - y0) / n; for (let i = 0; i < n; i++) { lit(b, y0 + i * h, top, k, col); b.box(x, y0 + h * (i + .5), z, w, h, d); } }

// lettering and pixels that are only ever read from the front: keep just the faces that look +z
function sign(b, t, x, y, z, q, o = {}) { const i0 = b.I.length; b.glyph(t, x, y, z, q, o); const keep = []; for (let i = i0; i < b.I.length; i += 3) if (b.N[b.I[i] * 3 + 2] > .9) keep.push(b.I[i], b.I[i + 1], b.I[i + 2]); b.I.length = i0; b.I.push(...keep); return b; }
const flat = (b, x, y, z, w, h, o = {}) => b.add(new THREE.PlaneGeometry(w, h), x, y, z, o);

export const THINGS = {
  //<superclub>
  pl_superclub: { name: 'open air superclub', part: 1, cap: 3, where: ['coast'], size: [30, 22, 22], build(b) {
    conc(b); b.box(0, .8, -5, 26, 1.6, 12); blk(b); b.box(0, .8, 1.02, 25.6, 1.3, .1); for (let i = 0; i < 16; i++) { gel(b, i >> 1); flat(b, -12 + i * 1.6, 1.5, 1.1, 1.2, .18); }
    // the arch
    const A = (t, r, z) => [cos(t) * r, 1.6 + sin(t) * r * 1.05, z];
    alu(b); for (const [z, r] of [[-7, 12.8], [-5.4, 11.2], [-5.4, 12.8]]) chain(b, Array.from({ length: 13 }, (_, i) => A(i / 12 * PI, r, z)), .14, 3);
    for (let i = 0; i <= 12; i++) { const t = i / 12 * PI; rod(b, A(t, 11.2, -5.4), A(t, 12.8, -5.4), .07, .07, 3); if (i < 12) rod(b, A(t, 12.8, -5.4), A((i + 1) / 12 * PI, 11.2, -5.4), .07, .07, 3); rod(b, A(t, 12.8, -7), A(t, 12.8, -5.4), .07, .07, 3); }
    for (let i = 0; i < 30; i++) { const t = (i + .5) / 30 * PI, p = A(t, 12, -5.2); gel(b, i % 3, .8); b.box(...p, .9, .8, .12, { rz: t - H }); warm(b, .9); dot(b, ...A(t, 13.15, -5.3), .16); }
    // back wall: a sun going down, made of light
    blk(b); b.box(0, 6.2, -9, 18, 9.2, .4);
    for (let i = 0; i < 22; i++) { const x = -8.4 + i * .8, h = 1 + rnd(i) * 3.4; for (let y = 0; y < h; y += .9) { gel(b, y > 2.6 ? 0 : y > 1.4 ? 3 : 1, .55); flat(b, x, 2.2 + y, -8.76, .6, .7); } }
    for (let i = 0; i < 4; i++) { gel(b, i + 2, .8); b.tor(0, 8, -8.7 + i * .02, 1.1 + i * .62, .1, { seg: 18, tube: 3 }); } warm(b, .85); b.cyl(0, 8, -8.7, .7, .7, .1, { rx: H, seg: 20 });
    // booth and the one who will not stop
    blk(b); b.box(0, 2.6, -1.2, 5, 2, 1.6, { bev: .12 }); gel(b, 0, .85); b.box(0, 2.6, -.36, 4.4, .14, .04); gel(b, 1, .85); b.box(0, 2.1, -.36, 4.4, .14, .04); steel(b); b.box(0, 3.7, -1.2, 5.2, .14, 1.9); for (const x of [-1.4, 1.4]) { blk(b); b.cyl(x, 3.84, -1.2, .55, .55, .12, { seg: 16 }); }
    person(b, .2, 1.6, -2.4, 3);
    // hung speakers
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { blk(b); b.box(s * (9.4 + i * .02), 10.4 - i * .72 - i * i * .02, -3.4 + i * i * .04, 2.1, .66, 1.1, { rx: i * .045 }); steel(b); b.box(s * (9.4 + i * .02), 10.4 - i * .72 - i * i * .02, -2.8 + i * i * .04, 1.7, .1, .05, { rx: i * .045 }); }
    // light towers
    for (const s of [-1, 1]) { alu(b); truss(b, [s * 13.6, 0, -3], [s * 13.6, 20, -3], 1.4, 9, .12); steel(b); b.box(s * 13.6, 20.1, -3, 2.6, .25, 2.2);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { const x = s * 13.6 - .8 + i * .8; blk(b); b.cyl(x, 20.6 + r * .75, -2.6, .34, .26, .5, { rx: H - .4, seg: 5 }); gel(b, i + r + (s > 0), .95); b.cyl(x, 20.52 + r * .75, -2.34, .27, .27, .05, { rx: H - .4, seg: 5 }); }
      for (const y of [7, 13]) { blk(b); b.sph(s * 13.6, y, -2.1, .42, .42, .5, { seg: 6, rows: 4 }); gel(b, y + (s > 0), 1); dot(b, s * 13.6, y, -1.62, .24); } }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { gel(b, i + (s > 0) * 2, .9); rod(b, [s * 13.6, 19.5 - i, -2.5], [s * (2 + i * 3.6), 30 - i * 1.5 - 8, 9 + i], .045, .045, 3); }
    for (const x of [-7, -3.5, 3.5, 7]) { steel(b); b.cyl(x, 1.9, .3, .25, .3, .6, { seg: 8 }); b.mat(.7, .75, .8, .9, 0, .3); for (let i = 0; i < 3; i++) b.sph(x + (rnd(x + i) - .5) * .4, 2.6 + i * .8, .3, .22 + i * .16, .55, .22 + i * .16, { seg: 5, rows: 3 }); }
    crowd(b, 26, -12, 12, 2.2, 9.5, 0, 11);
    blk(b); b.box(0, 15.7, -5.2, 11, 1.9, .3, { bev: .1 }); gel(b, 0, .9); sign(b, 'NO MANANA', 0, 15.7, -4.98, .19, { d: .1 }); for (const x of [-4, 4]) { steel(b); rod(b, [x, 13.6, -5.4], [x, 14.8, -5.3], .09); }
  } },
  //</superclub>
  //<beachclub>
  pl_beachclub: { name: 'whitewash beach club', part: 1, cap: 3, where: ['coast'], size: [29, 15, 22], build(b) {
    const block = (x, y, z, w, h, d, e) => { white(b, e); b.box(x, y + h / 2, z, w, h, d, { bev: .28 }); white(b, e + .05); b.box(x, y + h + .18, z + d / 2 - .25, w, .5, .5, { bev: .18 }); };
    block(0, 0, 1, 28, 4.2, 12, .2); block(-3, 4.2, -3.5, 19, 4, 9, .16); block(-6.5, 8.2, -5, 10, 3.6, 6, .13);
    white(b, .14); b.sph(-7.5, 11.9, -5, 2.3, 2.2, 2.3, { cut: H, seg: 16, rows: 8 }); warm(b, .9); dot(b, -7.5, 14.3, -5, .2);
    const door = (x, y, z, w, h, e = .6) => { warm(b, e); b.ext(x, y, z, arch(w, h, 4), .08); white(b, .28); b.tube(arch(w, h, 4).slice(1).concat([[-w / 2, 0]]).map(p => [x + p[0] * 1.08, y + p[1] * 1.03, z + .06]), .13, { sides: 3, seg: 11, tens: .1 }); blk(b); b.box(x, y + h * .4, z + .06, .08, h * .8, .04); };
    for (let i = 0; i < 7; i++) door(-11.4 + i * 3.8, .2, 7.05, 2.3, 3.4, i % 3 === 1 ? .32 : .45);
    for (let i = 0; i < 4; i++) door(-10 + i * 4.4, 4.5, 1.05, 1.9, 2.9, .42);
    for (let i = 0; i < 2; i++) door(-8.6 + i * 4, 8.5, -1.95, 1.6, 2.5, .4);
    for (const [x, y, z] of [[13, 1, 7.06], [-13.4, 2.2, 7.06], [6.5, 6.6, 1.08], [-1.5, 10.4, -1.95]]) { warm(b, .65); b.box(x, y + .6, z, .7, .9, .05); blk(b); b.box(x, y + .6, z + .04, .07, .9, .03); b.box(x, y + .6, z + .04, .7, .07, .03); }
    // pool on the middle roof, people in and around
    b.mat(.02, .45, .6, .05, .2, .6); b.box(9.2, 4.34, -.5, 7.4, .14, 5); white(b, .3); for (const s of [-1, 1]) { b.box(9.2, 4.45, -.5 + s * 2.65, 8, .35, .3, { bev: .08 }); b.box(9.2 + s * 3.85, 4.45, -.5, .3, .35, 5, { bev: .08 }); }
    const parasol = (x, y, z, i) => { wood(b); rod(b, [x, y, z], [x, y + 2.7, z], .07, .07, 5); b.mat(.4, .26, .1, 1, 0, .16); b.lathe(x, y + 2.25, z, [[1.65, 0], [1.05, .32], [.4, .62], [0, .82]], { seg: 10 }); b.mat(.25, .16, .06, 1, 0, .3); b.lathe(x, y + 2.25, z, [[0, .66], [1.6, .02]], { seg: 10 }); warm(b, .85); dot(b, x, y + 2.3, z, .16); for (const s of [-1, 1]) { white(b, .15); b.box(x + s * .75, y + .35, z + .4, .65, .18, 1.6); b.box(x + s * .75, y + .62, z - .42, .65, .55, .16, { rx: -.5 }); } };
    [[-11.6, 4.45, 4.6], [8.4, 4.45, 4.6], [12.2, 4.45, 3.2], [-10.5, 8.45, -.6], [3, 8.45, -2]].forEach((p, i) => parasol(...p, i));
    for (let i = 0; i < 5; i++) { wood(b); const x = -13.6 + i * 6.8; rod(b, [x, 4.4, 6.7], [x, 7.4, 6.7], .08, .08, 5); if (i) bulbs(b, [x - 6.8, 7.3, 6.7], [x, 7.3, 6.7], 11, .7); }
    for (let i = 0; i < 4; i++) { wood(b); const x = -12 + i * 6; rod(b, [x, 8.3, .7], [x, 10.8, .7], .07, .07, 5); if (i) bulbs(b, [x - 6, 10.7, .7], [x, 10.7, .7], 9, .5); }
    crowd(b, 7, -8, 4, 3.2, 6, 4.2, 71); crowd(b, 4, 4.6, 13.2, -4.2, -3.6, 4.2, 91); crowd(b, 3, -11, -2, -.6, .5, 8.2, 101);
    // bougainvillea
    for (const [cx, cy, cz] of [[13.6, 4.2, 6.8], [-13.6, 4, 6.6], [6.2, 8, .9]]) for (let i = 0; i < 9; i++) { b.mat(...(i % 4 ? [.28, .008, .09] : [.02, .08, .02]), .9, 0, .14); b.sph(cx + (rnd(i) - .5) * 1.6, cy - rnd(i + 3) * rnd(i + 8) * 3, cz + rnd(i + 5) * .5, .42, .36, .3, { seg: 4, rows: 3 }); }
    for (const [x, z, h, s] of [[-11.2, 9.8, 7, 1], [11.4, 9.6, 8, 5], [-4, 10.6, 6, 9]]) palm(b, x, 0, z, h, s);
    blk(b); b.box(3, 14, -4.4, 11.4, 1.9, .2); for (const x of [-1, 7]) { steel(b); rod(b, [x, 8.2, -4.4], [x, 13.2, -4.4], .1); } gel(b, 0, .9); sign(b, 'SAL Y LUNA', 3, 14, -4.24, .18, { d: .1 }); gel(b, 1, .8); b.tor(10.2, 14.2, -4.2, .9, .13, { arc: 4.4, rz: .9, seg: 18, tube: 4 });
    for (let i = 0; i < 9; i++) { warm(b, .85); const x = -13 + i * 3.25; b.box(x, .25, 7.3, .2, .5, .2); dot(b, x, .65, 7.3, .14); }
  } },
  //</beachclub>
  //<tower>
  pl_tower: { name: 'clifftop beacon tower', part: 1, cap: 3, where: ['coast'], size: [29, 35, 25], build(b) {
    const lump = (cx, cz, r, h, s, top) => { rock(b); surf(b, 26, 9, (u, v) => { const a = u * TAU, k = (u === 1 ? 0 : u), n = sin(a * 3 + s + v * 7) * .09 + sin(a * 7 - v * 13 + s) * .06 + (rnd((Math.round(k * 26) % 26) * 31 + Math.round(v * 9) + s) - .5) * .17, rr = r * (1.08 - (1 - top) * v * v) * (1 + (v > .97 ? 0 : n)); return [cx + sin(a) * rr, h * v * (1 + (v > .05 && v < .95 ? n * .4 : 0)), cz + cos(a) * rr]; }, { flip: true }); rock(b); surf(b, 26, 2, (u, v) => { const a = u * TAU, rr = r * (1.08 - (1 - top)) * (1 - v); return [cx + sin(a) * rr, h + v * .4, cz + cos(a) * rr]; }, { flip: true }); };
    lump(-1, -1, 10, 11, 3, .66); lump(6, 3, 5.4, 6, 17, .6); lump(-7.6, 3.6, 3.8, 4.2, 29, .55);
    // the tower
    const R = y => 4.5 - (y - 11) * .062;
    for (let i = 0; i < 8; i++) { const y = 11 + i * 2.1; lit(b, y - 11, 22, .46, [.36, .25, .13]); b.lathe(-1, 0, -1, [[R(y), y], [R(y + 2.1), y + 2.1]], { seg: 20 }); }
    lit(b, 6, 22); b.lathe(-1, 0, -1, [[R(27.8), 27.6], [R(27.8) + .55, 28.1], [R(27.8) + .55, 29], [R(27.8) + .25, 29], [R(27.8) + .25, 28.4], [0, 28.4]], { seg: 20 });
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; b.box(-1 + sin(a) * 3.8, 29.35, -1 + cos(a) * 3.8, .9, .8, .5, { ry: a }); warm(b, .7); b.box(-1 + sin(a) * 3.99, 28.55, -1 + cos(a) * 3.99, .25, .25, .05, { ry: a }); lit(b, 6, 22); }
    for (const [y, a] of [[14, .15], [18.4, -.5], [18.4, .9], [23, .25], [15.5, 1.5], [21, -1.4]]) { warm(b, .8); b.push(-1, y, -1, 0, a, 0); b.ext(0, 0, R(y) + .02, arch(.9, 1.8), .1); lit(b, 0, 22); b.box(0, -.15, R(y) + .1, 1.3, .25, .4); b.pop(); }
    wood(b); b.push(-1, 11, -1, 0, .2, 0); b.ext(0, 0, R(11) + .02, arch(1.8, 3), .2); warm(b, .9); dot(b, 1.4, 2.6, R(11) + .1, .22); b.pop();
    // beacon
    b.mat(1, .93, .7, .2, 0, .9); b.cyl(-1, 30.6, -1, 2, 2, 2.6, { seg: 16 }); blk(b); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; rod(b, [-1 + sin(a) * 2.08, 28.6, -1 + cos(a) * 2.08], [-1 + sin(a) * 2.08, 32, -1 + cos(a) * 2.08], .09); } b.tor(-1, 30.6, -1, 2.08, .08, { rx: H, seg: 20, tube: 4 });
    b.mat(.12, .03, .02, .5, .4); b.lathe(-1, 31.9, -1, [[2.5, 0], [1.9, .6], [.5, 1.6], [.18, 2.4], [0, 2.5]], { seg: 16 }); gel(b, 2, 1); dot(b, -1, 34.6, -1, .28);
    // stairs cut in the rock, a rail, little lamps
    const S = [[9, 0, 8], [6.5, 3, 7.9], [2, 5.4, 9.2], [-3, 7.6, 9.6], [-6.4, 9, 6.4], [-4, 10.6, 4], [-1, 11.2, 3.8]], C = curve(S);
    for (let i = 0; i < 40; i++) { const p = C.getPoint(i / 39), t = C.getTangent(i / 39); conc(b); b.box(p.x, p.y + .2, p.z, 1.3, .4, .7, { ry: Math.atan2(t.x, t.z) }); if (i % 4 === 0) { steel(b); rod(b, [p.x, p.y, p.z + .8], [p.x, p.y + 1.3, p.z + .8], .07); warm(b, .9); dot(b, p.x, p.y + 1.45, p.z + .8, .18); } }
    for (let i = 0; i < 12; i++) { steel(b); const a = i / 12 * TAU, c = (i + 1) / 12 * TAU, P = t => [-1 + sin(t) * 6, 12.4, -1 + cos(t) * 6]; rod(b, [P(a)[0], 11, P(a)[2]], P(a), .07); rod(b, P(a), P(c), .06); }
    bulbs(b, [-1 + 4, 19, -1 + 1.5], [8.5, 8, 6], 14, 1.6, .16); bulbs(b, [-4.8, 19, 1], [-9.5, 6.5, 5], 12, 1.4, .16);
    crowd(b, 7, -5, 3, 3.6, 4.8, 11.2, 33); palm(b, 10.6, 0, 8.5, 6.5, 3); palm(b, -10.4, 0, 8, 5.5, 8);
  } },
  //</tower>
  //<octogate>
  pl_octogate: { name: 'octopus gate', part: 1, cap: 3, where: ['coast'], size: [29, 21, 12], build(b) {
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { white(b, .34 - i * .045); b.box(s * 9.5, .75 + i * 1.5, 0, 4.2 - i * .12, 1.44, 4.2 - i * .12); } warm(b, .8); for (const y of [2.5, 6]) b.ext(s * 9.5, y, 2.06, arch(1, 2), .1); }
    white(b, .14); b.box(0, 9.6, 0, 23.6, 1.6, 4.4, { bev: .25 }); blk(b); b.box(0, 7.4, 4.7, 11, 1.9, .25, { bev: .08 }); steel(b); for (const x of [-5, 5]) rod(b, [x, 8.3, 4.7], [x, 9.6, 2.2], .09); gel(b, 1, .9); sign(b, 'EL PULPO', 0, 7.4, 4.9, .2, { d: .1 }); for (let i = 0; i < 24; i++) { warm(b, .9); dot(b, -11.5 + i, 10.5, 2.2, .14); }
    const skin = () => b.mat(.13, .02, .08, .22, .55, .1), pale = () => b.mat(.55, .2, .25, .3, .2, .35);
    // head
    skin(); surf(b, 22, 14, (u, v) => { const a = u * TAU, p = v * PI, r = sin(p), y = -cos(p); const bulge = y > 0 ? 1 + y * .12 : 1; return [sin(a) * r * 4.6 * bulge, 14.6 + y * 4.9 + (y > .3 ? (y - .3) * 1.4 : 0), cos(a) * r * 4.2 * bulge - (y > 0 ? y * y * 2.6 : 0)]; }, { flip: true });
    for (const s of [-1, 1]) { b.mat(1, .6, .05, .3, 0, .85); b.sph(s * 2.1, 13.9, 3.55, 1.15, .95, .75, { seg: 14, rows: 9 }); blk(b); b.sph(s * 2.05, 13.85, 4.22, .72, .2, .14, { seg: 8, rows: 5 }); skin(); b.tor(s * 2.1, 14.05, 3.75, 1.2, .34, { rz: -s * .15, arc: PI, seg: 14, tube: 5 }); }
    // eight arms
    const arms = [[[-3, 11.8, 2], [-6, 10.6, 3.4], [-9, 9, 3.2], [-11.4, 5, 2.9], [-9.2, 2.4, 3.1], [-7.8, 3.8, 3.2]], [[3, 11.8, 2], [6, 10.6, 3.4], [9, 9, 3], [11.6, 6, 2.8], [13, 8, 3], [12.4, 11.5, 3]],
      [[-1.4, 11, 3.2], [-2.6, 9.4, 3.4], [-4.4, 7.2, 2.6], [-6.4, 6, 3], [-5.6, 4.6, 3.6]], [[1.4, 11, 3.2], [3, 9.6, 3], [5, 7, 2.4], [6.8, 5, 3], [8, 6.4, 3.6]],
      [[-3.8, 12, 0], [-8, 12, .5], [-11.6, 11, 1.2], [-13, 13.6, 2], [-11.6, 16, 2.6]], [[3.8, 12, 0], [8, 11.4, 1], [10.6, 10.8, 2.6], [12, 4, 2.6], [10, .8, 3.6], [7.4, 1.6, 4]],
      [[-3, 12, -2.4], [-7, 11.2, -2.6], [-10, 7, -2.6], [-12.4, 3, -.6], [-12, .7, 2.6]], [[3, 12, -2.4], [7.4, 11.4, -2.4], [10.4, 12.4, -1], [12.4, 15.4, 0], [11, 17.4, .6]]];
    arms.forEach((P, n) => { skin(); limb(b, P, 1.15, .13, 18, 7); const C = curve(P); for (let i = 3; i < 12; i++) { const v = i / 13, p = C.getPoint(v), r = 1.15 + (.13 - 1.15) * v; pale(); b.sph(p.x, p.y - r * .25, p.z + r * .92, r * .26, r * .26, r * .12, { seg: 5, rows: 2 }); } });
    // what it is holding
    b.mat(.4, .6, .7, .05, .8, .2); b.lathe(12.4, 11.3, 3, [[.6, 0], [.1, .15], [.1, 1.4], [1.5, 2.8]], { seg: 14 }); gel(b, 0, .75); b.lathe(12.4, 11.3, 3, [[1.42, 2.75], [0, 2.75]], { seg: 14 }); b.mat(.12, .2, .02, .4, 0, .3); b.sph(13, 14.4, 3, .42, .36, .36, { seg: 8, rows: 6 });
    for (let j = 0; j < 5; j++) for (let i = 0; i < 10; i++) { const p = (j + .5) / 5 * PI, a = i / 10 * TAU, k = rnd(j * 13 + i); b.mat(...(k > .7 ? GEL[(i + j) % 4] : [.7, .74, .8]), .05, 1, k > .7 ? .8 : .18); b.box(-11.6 + sin(p) * sin(a) * 1.5, 17.2 + cos(p) * 1.5, 2.6 + sin(p) * cos(a) * 1.5, .74 * sin(p) + .2, .78, .12, { ry: a, rx: p - H }); }
    steel(b); rod(b, [11, 17.4, .6], [11, 16, 1.6], .08); warm(b, .95); b.sph(11, 15.2, 1.7, .7, .9, .7, { seg: 10, rows: 7 });
    for (const s of [-1, 1]) { palm(b, s * 11.4, 0, 4.6, 7, s + 2); b.mat(.35, .01, .02, .5, 0, .2); rod(b, [s * 3.4, 1, 4.6], [s * 7, 1, 4.6], .09); for (const x of [3.4, 7]) { alu(b); rod(b, [s * x, 0, 4.6], [s * x, 1.15, 4.6], .11); } }
    crowd(b, 8, -12, -4, 2.8, 4.2, 0, 141); for (const s of [-1, 1]) { blk(b); b.box(s * 6.8, 1.15, 2.6, .9, 2.3, .7, { bev: .2 }); b.mat(.3, .14, .08, .7, 0, .1); b.sph(s * 6.8, 2.62, 2.6, .3, .34, .3, { seg: 8, rows: 6 }); }
  } },
  //</octogate>
  //<catamaran>
  pl_catamaran: { name: 'party catamaran', part: 1, cap: 3, where: ['coast'], size: [14, 24, 31], build(b) {
    const hull = x => { white(b, .1); const P = (u, v) => { const z = -15 + v * 30.5, w = 1.9 * (v > .62 ? Math.max(.03, Math.cos((v - .62) / .38 * H)) : 1 - (1 - v / .62) * .18), a = -H + u * PI; return [x + sin(a) * w * (1 - .25 * (1 - cos(a))), 2.4 - cos(a) * 2.3 + (v > .8 ? (v - .8) * 2 * cos(a) : 0), z]; };
      surf(b, 8, 18, P, { flip: true }); white(b, .05); surf(b, 1, 18, (u, v) => { const l = P(0, v), r = P(1, v); return [l[0] + (r[0] - l[0]) * u, 2.4, l[2]]; }); surf(b, 8, 2, (u, v) => { const p = P(u, 0); return [x + (p[0] - x) * v, 2.4 + (p[1] - 2.4) * v, -15]; });
      gel(b, 1, .9); chain(b, Array.from({ length: 13 }, (_, i) => { const p = P(x < 0 ? .12 : .88, i / 12); return [p[0] + Math.sign(x) * .06, .5, p[2]]; }), .11);
      for (let i = 0; i < 9; i++) { const p = P(x < 0 ? .06 : .94, .12 + i * .08); warm(b, .7); b.box(p[0] + Math.sign(x) * .12, 1.6, p[2], .06, .34, .9); } };
    hull(-5.4); hull(5.4);
    white(b, .1); b.box(0, 2.6, -3.5, 12.4, .5, 22, { bev: .18 }); wood(b); b.box(0, 2.9, -3.5, 12, .1, 21.6);
    for (let i = 0; i <= 8; i++) { steel(b); rod(b, [-5.4 + i * 1.35, 2.5, 7.4 + 5.6], [-5.4 + i * 1.35, 2.5, 7.4], .06); } for (let j = 0; j < 5; j++) rod(b, [-5.4, 2.45, 8 + j * 1.2], [5.4, 2.45, 8 + j * 1.2], .05);
    // saloon and upper deck
    white(b, .2); b.box(0, 4.3, -5, 9, 2.8, 11, { bev: .5 }); warm(b, .65); b.box(0, 4.45, .52, 7.6, 1.5, .05); for (const s of [-1, 1]) b.box(s * 4.52, 4.45, -5, .05, 1.4, 9); blk(b); for (let i = -3; i <= 3; i++) { b.box(i * 1.2, 4.45, .56, .12, 1.55, .04); b.box(4.56, 4.45, -5 + i * 1.3, .04, 1.45, .12); b.box(-4.56, 4.45, -5 + i * 1.3, .04, 1.45, .12); }
    white(b, .15); b.box(0, 5.85, -4.4, 10, .28, 13, { bev: .12 }); gel(b, 0, .85); for (const s of [-1, 1]) b.box(s * 5.02, 5.85, -4.4, .06, .14, 12.6); b.box(0, 5.85, 2.12, 9.6, .14, .06);
    const rail = (y, x, z0, z1) => { alu(b); for (const s of [-1, 1]) { rod(b, [s * x, y + 1.05, z0], [s * x, y + 1.05, z1], .06); for (let z = z0; z <= z1; z += 1.8) rod(b, [s * x, y, z], [s * x, y + 1.05, z], .045); } rod(b, [-x, y + 1.05, z0], [x, y + 1.05, z0], .06); rod(b, [-x, y + 1.05, z1], [x, y + 1.05, z1], .06); };
    rail(2.9, 6, -14.2, 7.2); rail(6, 4.8, -10.6, 1.8);
    crowd(b, 9, -5.4, 5.4, 1.4, 6.8, 2.95, 201); crowd(b, 8, -4.2, 4.2, -7.4, 1.2, 6, 231); crowd(b, 4, -5, 5, -13.6, -11.2, 2.95, 261);
    blk(b); b.box(0, 6.6, -8.8, 3.2, 1.2, 1, { bev: .1 }); gel(b, 3, .9); b.box(0, 6.6, -8.28, 2.8, .2, .04); for (const s of [-1, 1]) { blk(b); b.box(s * 3.4, 7, -9.2, 1.3, 2, 1.1, { bev: .12 }); steel(b); for (const y of [6.6, 7.5]) b.tor(s * 3.4, y, -8.62, .38, .08, { seg: 12, tube: 4 }); }
    // mast, furled sail, lights to both ends
    alu(b); rod(b, [0, 6, -2], [0, 23.5, -2], .22, .12, 8); rod(b, [0, 8.6, -2], [0, 8.6, -12.5], .12, .1, 6); b.mat(.4, .38, .33, .9, 0, .1); limb(b, [[0, 8.9, -2.2], [0, 9.1, -7], [0, 8.9, -12.3]], .45, .28, 10, 7);
    bulbs(b, [0, 23.2, -2], [0, 3.4, 15], 26, .5, .17); bulbs(b, [0, 23.2, -2], [0, 4, -14.4], 24, .5, .17); bulbs(b, [0, 16, -2], [-6, 4, 6.8], 16, .6, .15); bulbs(b, [0, 16, -2], [6, 4, 6.8], 16, .6, .15);
    alu(b); for (const s of [-1, 1]) rod(b, [s * .1, 22.5, -2], [s * 6, 3, -2], .03, .03, 3); gel(b, 0, 1); dot(b, 0, 23.8, -2, .3);
    gel(b, 2, .9); sign(b, 'LA RESACA', 0, 5.25, .62, .13, { d: .06 });
  } },
  //</catamaran>
  //<snail>
  pl_snail: { name: 'snail art car', part: 1, cap: 3, where: ['desert'], size: [14, 15, 23], build(b) {
    const skin = () => b.mat(.16, .11, .035, .35, .5, .12);
    // the chassis it rides on
    steel(b); b.box(0, 1.5, -.5, 6.4, .8, 17); for (const s of [-1, 1]) for (const z of [-7, -2, 6]) { blk(b); b.cyl(s * 3.7, 1.25, z, 1.25, 1.25, 1, { rz: H, seg: 14 }); alu(b); b.cyl(s * 4.25, 1.25, z, .55, .55, .12, { rz: H, seg: 8 }); gel(b, z > 0 ? 1 : 0, .85); b.tor(s * 4.24, 1.25, z, .9, .07, { ry: H, seg: 12, tube: 3 }); }
    for (const s of [-1, 1]) { gel(b, 3, .9); rod(b, [s * 3.25, 1.05, -9], [s * 3.25, 1.05, 8], .12); }
    // body, neck and face
    skin(); limb(b, [[0, 2.5, -10.5], [0, 2.9, -6], [0, 3.2, 1], [0, 3.9, 6], [0, 7, 8.2], [0, 9.2, 8.6]], .5, 2.1, 26, 12); b.sph(0, 9.4, 8.7, 2.2, 2, 2.1, { seg: 16, rows: 10 }); b.sph(0, 2.5, -10.5, .52, .52, .52, { seg: 8, rows: 5 }); limb(b, [[0, 2.3, -6], [0, 2.4, 2], [0, 2.3, 8.8], [0, 1.9, 11]], 2.3, .5, 12, 12);
    for (const s of [-1, 1]) { skin(); limb(b, [[s * 1, 10.6, 8.9], [s * 1.9, 12.6, 9.4], [s * 3, 13.8, 10]], .42, .22, 8, 6); b.mat(.8, .85, .7, .15, 0, .75); b.sph(s * 3.05, 14, 10.05, .9, .9, .9, { seg: 14, rows: 9 }); b.mat(1, .05, .35, .3, 0, .9); b.sph(s * 3.05, 14, 10.82, .4, .4, .2, { seg: 8, rows: 5 }); blk(b); b.sph(s * 3.05, 14, 11, .18, .18, .08, { seg: 6, rows: 4 }); skin(); limb(b, [[s * 1, 8.4, 10.4], [s * 1.6, 8, 11.4], [s * 1.9, 7.2, 11.8]], .22, .1, 5, 5); }
    gel(b, 1, .9); b.tube([[-1.3, 8.4, 10.45], [-.6, 7.9, 10.85], [.6, 7.9, 10.85], [1.3, 8.4, 10.45]], .14, { sides: 4, seg: 12 });
    // the shell: a coil you can see from the roadside, both sides
    const sp = t => { const a = -.9 + t * TAU * 2.35, r = 5.4 * Math.pow(1 - t * .84, 1.15); return { a, r, z: -3.2 + cos(a) * r * .78, y: 7.9 + sin(a) * r * .78 + t * .4 }; };
    for (let k = 0; k < 2; k++) { b.mat(...(k ? [.2, .05, .02] : [.09, .025, .05]), .25, .55, .1); surf(b, 9, 36, (u, v) => { const t = (v + k) / 2, q = sp(t), w = u * TAU, R = 2.75 * (1 - t * .8), c = cos(q.a), s = sin(q.a); return [sin(w) * R * 1.05, q.y + cos(w) * R * s, q.z + cos(w) * R * c]; }, { flip: true }); }
    for (const s of [-1, 1]) for (let i = 0; i < 36; i++) { const t = i / 36, q = sp(t), R = 2.75 * (1 - t * .8); gel(b, Math.floor(i / 5), .85); dot(b, s * (R * 1.08 + .05), q.y, q.z, .2 - t * .1); }
    for (let i = 6; i < 40; i += 7) { const t = i / 80, q = sp(t), R = 2.75 * (1 - t * .8) * 1.03; alu(b); chain(b, Array.from({ length: 9 }, (_, j) => { const w = j / 8 * TAU; return [sin(w) * R * 1.05, q.y + cos(w) * R * sin(q.a), q.z + cos(w) * R * cos(q.a)]; }), .09, 3); }
    // sound system and deck
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { blk(b); b.box(s * 2.75, 2.8, 1.2 + i * 1.7, 1.1, 1.8, 1.5); steel(b); b.tor(s * 3.32, 2.8, 1.2 + i * 1.7, .5, .09, { ry: H, seg: 12, tube: 3 }); b.mat(.06, .06, .07, .4, .4); b.sph(s * 3.3, 2.8, 1.2 + i * 1.7, .1, .22, .22, { seg: 8, rows: 5 }); }
    for (const s of [-1, 1]) { alu(b); rod(b, [s * 3.1, 3, -10], [s * 3.1, 3, -7], .07); for (const z of [-10, -8.5, -7]) rod(b, [s * 3.1, 1.9, z], [s * 3.1, 3, z], .06); }
    crowd(b, 5, -2.8, 2.8, -10, -8.6, 2, 401); person(b, 0, 13.3, -3.2, 2); person(b, 1.1, 13, -4.2, 5);
    bulbs(b, [-3, 14, 10], [0, 13.6, -2.8], 14, 1.2, .18); bulbs(b, [3, 14, 10], [0, 13.6, -2.8], 14, 1.2, .18);
    crowd(b, 4, -7, -4.6, -6, 10, 0, 431); crowd(b, 4, 4.6, 7, -6, 10, 0, 451);
  } },
  //</snail>
  //<plane>
  pl_plane: { name: 'burnt plane bar', part: 1, cap: 3, where: ['desert'], size: [30, 13, 13], build(b) {
    const skin = () => b.mat(.34, .34, .33, .4, .65, .05), soot = () => b.mat(.018, .014, .012, .95);
    const Y = 3.1, R = 3.1, rx = x => x < -9 ? R * Math.max(.12, 1 - Math.pow((-9 - x) / 6.2, 1.7)) : x > 9 ? R * (1 - (x - 9) * .06) : R;
    const tube = (x0, x1, a0, a1, n, m) => surf(b, n, m, (u, v) => { const x = x0 + (x1 - x0) * u, a = a0 + (a1 - a0) * v, r = rx(x), lift = x < -9 ? (-9 - x) * .05 : 0; return [x, Y + lift - cos(a) * r, sin(a) * r]; }, { flip: true });
    b.push(0, 0, 0, 0, 0, 0, .965); skin(); tube(-15, -7, 0, TAU, 10, 20); tube(7, 13, 0, TAU, 4, 20); tube(-7, 7, 0, .42 * PI, 8, 6); tube(-7, 7, .74 * PI, TAU, 8, 17); soot(); surf(b, 4, 14, (u, v) => { const x = -7 + 14 * u, a = .74 * PI + 1.68 * PI * v; return [x, Y - cos(a) * R * .97, sin(a) * R * .97]; });
    // inside, seen through the torn side
    b.mat(.35, .16, .05, .8, 0, .42); b.box(0, 2.9, -.6, 14, 4.6, .1); b.mat(.1, .05, .025, .7); b.box(0, 1.2, .6, 14, .3, 4.2);
    wood(b); b.box(0, 2.1, 2.3, 13, 1.5, .5); b.mat(.4, .26, .08, .25, .8, .1); b.box(0, 2.92, 2.4, 13.4, .14, .9); gel(b, 0, .9); b.box(0, 1.55, 2.58, 12.6, .1, .03);
    for (const y of [3.5, 4.4]) { wood(b); b.box(0, y, -.35, 11, .1, .5); for (let i = 0; i < 26; i++) { b.mat(...[[.05, .3, .08], [.6, .3, .02], [.5, .55, .6], [.35, .02, .02]][(i + (y > 4)) % 4], .1, .3, .55); b.box(-5.2 + i * .41, y + .38, -.35, .17, .62, .17); } }
    person(b, -2.6, 1.3, .9, 6); person(b, 3, 1.3, .9, 9);
    for (let i = 0; i < 8; i++) { const x = -6 + i * 1.7; alu(b); rod(b, [x, 0, 3.7], [x, 1.1, 3.7], .1); b.mat(.2, .02, .02, .5); b.cyl(x, 1.2, 3.7, .42, .42, .2, { seg: 10 }); }
    crowd(b, 11, -7, 7, 4.1, 5.6, 0, 501);
    // torn edges and soot
    soot(); for (const [x0, a0] of [[-7, .42], [7, .42]]) for (let i = 0; i < 7; i++) { const a = (a0 + i * .05) * PI; b.ext(x0, Y - cos(a) * R, sin(a) * R, [[-.7 - rnd(i) * .7, -.1], [0, -.45], [.7 + rnd(i + 9) * .7, .1], [0, .4]], .08, { rx: a - H }); }
    for (let i = 0; i < 60; i++) { const x = -13 + rnd(i) * 25, a = (.75 + rnd(i + 70) * .75) * PI, r = rx(x) + .02; b.sph(x, Y - cos(a) * r, sin(a) * r, .5 + rnd(i + 2) * 1.4, .25 + rnd(i + 3) * .5, .06, { rx: a - H, seg: 7, rows: 3 }); }
    for (let i = 0; i < 15; i++) { const x = -10.4 + i * 1.45; if (Math.abs(x) < 7.4) continue; for (const s of [-1, 1]) { if (rnd(i + s * 3) > .62) soot(); else warm(b, .7); b.box(x, 4, s * (rx(x) * .955 + .02), .55, .8, .16, { rx: -s * .29, bev: .07 }); } }
    for (let i = -6; i <= 6; i += 1.5) { warm(b, .6); b.box(i, 4.9, -2.58, .55, .75, .1, { rx: .62 }); }
    blk(b); for (const s of [-1, 1]) b.box(-12.9, 4.3, s * 1.72, 1.5, .8, .16, { rx: -s * .45, ry: -s * .3 });
    // tail, stump of a wing as the awning, the other in the sand
    skin(); b.ext(12.2, 0, 0, [[-3.6, 5], [1.2, 5.2], [3.4, 12.6], [1.2, 12.8]], .45, { bev: .1 }); for (const s of [-1, 1]) b.ext(0, 5.1, 0, [[10, -s * .6], [13.6, -s * .6], [14.6, -s * 6], [13.2, -s * 6]], .2, { rx: -H });
    b.mat(.3, .02, .015, .4, .4, .15); b.ext(12.2, 0, .3, [[-.9, 8.2], [2, 8.4], [2.7, 10.6], [.3, 10.4]], .06);
    b.mat(.1, .1, .1, .6, .7); b.ext(0, 5.6, 0, [[-3, 1.4], [3.4, 1.4], [1.8, 6.6], [-.6, 7], [-.2, 5.6], [-1.6, 5.9]].map(p => [p[0], -p[1]]), .26, { rx: -H + .14 }); for (const x of [-1, 2.4]) { steel(b); rod(b, [x, 0, 6], [x, 4.7, 6], .13); }
    skin(); b.ext(-11.5, .5, -5, [[-1.2, 0], [1.6, 0], [.4, 8], [-.6, 9.2], [-1, 7.5]], .35, { rz: .35, ry: .5 });
    steel(b); b.cyl(10.5, 1.85, 5.2, 1.6, 1.45, 3.6, { rz: H - .25, seg: 16, open: true }); blk(b); b.cyl(10.5, 1.85, 5.2, 1.42, 1.3, 3.5, { rz: H - .25, seg: 16 }); alu(b); b.tor(8.77, 1.4, 5.2, 1.5, .13, { ry: H, seg: 16, tube: 4 }); warm(b, .85); b.sph(8.8, 1.4, 5.2, .2, .9, .9, { seg: 10, rows: 6 });
    bulbs(b, [-14, 5.6, 3], [-.8, 6.6, 6.4], 16, 1.1, .17); bulbs(b, [-.8, 6.6, 6.4], [13, 11, .5], 16, 1.6, .17);
    blk(b); b.box(-1, 7.6, 1.6, 10, 1.7, .25); steel(b); for (const x of [-5, 3]) rod(b, [x, 6, 1], [x, 6.8, 1.6], .1); gel(b, 2, .9); sign(b, 'LAST CALL', -1, 7.6, 1.78, .18, { d: .1 });
    for (const x of [-13.5, 13.8]) { b.mat(.1, .05, .03, .8, .5); b.cyl(x, .7, 6.5, .55, .55, 1.4, { seg: 10, open: true }); b.mat(1, .3, .02, .5, 0, .95); for (let i = 0; i < 4; i++) b.cone(x + (rnd(i) - .5) * .5, 1.7 + rnd(i + 2) * .3, 6.5 + (rnd(i + 4) - .5) * .5, .26, 1.1 + rnd(i) * .8, { seg: 5 }); }
    b.pop();
  } },
  //</plane>
  //<mirrorsun>
  pl_mirrorsun: { name: 'sun of car mirrors', part: 1, cap: 3, where: ['desert'], size: [26, 28, 9], build(b) {
    const cy = 15;
    // every mirror off every car that did not make it home
    for (const [R, n] of [[2.2, 12], [3.7, 20], [5.2, 28], [6.7, 36], [8.2, 42]]) { for (let i = 0; i < n; i++) { const a = i / n * TAU + R, k = rnd(R * 31 + i), x = sin(a) * R, y = cy + cos(a) * R, z = (rnd(i + R) - .5) * .5;
        if (k > .55) b.mat(1, .5 - R * .03, .04, .1, .8, .45 + rnd(i * 3) * .35); else b.mat(.75, .72, .66, .04, 1, .14);
        b.box(x, y, z, 1.0, .62, .1, { rz: (k - .5) * 1.2, ry: (rnd(i * 7) - .5) * .7, rx: (rnd(i * 5) - .5) * .6 }); if (i % 4 === 1) { blk(b); b.box(x, y, z - .14, .5, .3, .2); } }
      steel(b); b.tor(0, cy, -.4, R, .09, { seg: 22, tube: 3 }); }
    // long rays, each tipped with a headlight
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, L = i % 2 ? 11 : 12.6, P = r => [sin(a) * r, cy + cos(a) * r, -.3]; steel(b); rod(b, [0, cy, -.6], P(L), .14, .06); for (let j = 0; j < 3; j++) { const r = 9.2 + j * (L - 9) / 3; b.mat(1, .55 - j * .1, .05, .1, .8, .6); b.box(...P(r), .8 - j * .14, .55, .12, { rz: -a + H }); } b.mat(1, .9, .65, .2, 0, .95); b.sph(...P(L + .2), .3, .3, .3, { seg: 5, rows: 3 }); }
    b.mat(1, .7, .25, .15, .4, .7); b.sph(0, cy, 0, 1.6, 1.6, .7, { seg: 16, rows: 8 }); alu(b); b.tor(0, cy, .25, 1.55, .2, { seg: 20, tube: 4 }); for (const [r, z] of [[1.1, .52], [.62, .66]]) { b.mat(.5, .3, .1, .1, 1); b.tor(0, cy, z, r, .07, { seg: 16, tube: 3 }); } b.mat(1, .95, .8, .1, 0, 1); b.sph(0, cy, .66, .3, .3, .2, { seg: 8, rows: 5 });
    steel(b); truss(b, [-4.5, .45, -3.5], [-.6, cy, -1], 1.1, 8, .14); truss(b, [4.5, .45, -3.5], [.6, cy, -1], 1.1, 8, .14); truss(b, [0, .4, 1.2], [0, 6, -1], .9, 4, .1);
    for (const s of [-1, 1]) { for (const x of [5, 10.5]) { b.mat(.12, .07, .04, .7, .5); b.cyl(s * x, .7, 3.5, .7, .55, 1.4, { seg: 10, open: true }); b.mat(1, .3, .02, .5, 0, .95); for (let i = 0; i < 4; i++) b.cone(s * x + (rnd(i + x) - .5) * .7, 1.8 + rnd(i + 2) * .4, 3.5 + (rnd(i + 4) - .5) * .7, .34, 1.4 + rnd(i + x) * 1.2, { seg: 5 }); }
      // wing mirrors piled at the foot
      for (let i = 0; i < 24; i++) { b.mat(.1 + rnd(i) * .2, .05, .05 + rnd(i + 4) * .15, .2, .7); b.box(s * (1 + rnd(i + s) * 5), .5 + rnd(i + 3) * .9 * (1 - rnd(i + s)), -2 + rnd(i + 8) * 3, .9, .5, .5, { ry: i, rz: rnd(i + 2) - .5 }); } }
    crowd(b, 16, -11, 11, 2, 5.5, 0, 601);
  } },
  //</mirrorsun>
  //<motel>
  pl_motel: { name: 'dead motel', part: 1, cap: 3, where: ['desert'], size: [30, 21, 22], build(b) {
    const wall = () => b.mat(.22, .14, .1, .95, 0, .1), trim = () => b.mat(.04, .1, .1, .7, 0, .06);
    wall(); b.box(2.5, 3.6, -6, 24, 7.2, 5); b.box(11.2, 3.6, 1, 6.6, 7.2, 9); trim(); b.box(2.5, 7.4, -5.9, 24.6, .45, 5.6); b.box(11.2, 7.4, 1.1, 7.2, .45, 9.6);
    conc(b); b.box(1, 3.7, -2.7, 14.4, .25, 1.7); alu(b); rod(b, [-6, 4.8, -1.9], [7.8, 4.8, -1.9], .06); for (let x = -6; x <= 8; x += 1.15) rod(b, [x, 3.8, -1.9], [x, 4.8, -1.9], .04, .04, 3); for (const x of [-6, -1.2, 3.6]) { steel(b); rod(b, [x, 0, -1.9], [x, 3.7, -1.9], .1); }
    // doors and windows: most dark, a few awake
    for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) { const x = -8 + i * 3.4, y = j * 3.75; if (x > 7) continue;
      b.mat(...(i === 2 && j ? [.01, .008, .006] : [.14, .02, .02]), .5, 0, .06); b.box(x, y + 1.25, -3.47, 1.15, 2.5, .08); warm(b, .5); b.box(x, y + 2.75, -3.45, .5, .2, .05); b.mat(.4, .26, .08, .3, .8, .2); sign(b, String(j + 1) + String(i), x, y + 2.05, -3.4, .055, { d: .03 });
      const st = (i * 3 + j * 5) % 7; if (st === 1) warm(b, .52); else if (st === 4) b.mat(.15, .4, .9, .3, 0, .55); else if (st === 6) b.mat(1, .03, .2, .3, 0, .45); else b.mat(.012, .018, .028, .08, .4); b.box(x + 1.55, y + 1.6, -3.47, 1.4, 1.4, .06); trim(); b.box(x + 1.55, y + 1.6, -3.42, .08, 1.4, .03); b.box(x + 1.55, y + .85, -3.4, 1.55, .1, .12); b.mat(.1, .1, .1, .7); b.box(x + 1.55, y + .42, -3.4, .9, .5, .3); }
    for (const z of [-1.4, 1.4, 4]) for (const y of [1.7, 5.3]) { if ((z + y) % 3 > 1) warm(b, .5); else b.mat(.012, .018, .028, .08, .4); b.box(7.87, y, z, .06, 1.3, 1.3); trim(); b.box(7.83, y, z, .04, 1.3, .08); }
    b.mat(.012, .018, .028, .08, .4); for (const z of [2.4]) for (const x of [9.6, 12.8]) b.box(x, 2, 5.53, 2, 2.2, .06); warm(b, .45); b.box(12.8, 5.3, 5.53, 2, 1.6, .06); b.mat(1, .05, .1, .3, 0, .9); sign(b, 'OFFICE', 11.2, 3.75, 5.6, .14, { d: .06 });
    conc(b); for (let i = 0; i < 11; i++) b.box(7.4 - i * .001, .17 + i * .34, 1.6 - i * .42, 1.3, .16, .5); for (const x of [6.8, 8]) { alu(b); rod(b, [x - .02, 1.1, 1.7], [x - .02, 4.9, -2.6], .06); }
    // the sign: half of it gave up
    steel(b); for (const x of [-12.6, -9.4]) rod(b, [x, 0, 5], [x, 19.5, 5], .26, .2, 8);
    blk(b); b.box(-11, 16.6, 5, 7.6, 4.2, .7, { bev: .2 }); b.box(-11, 11.2, 5, 6.6, 2.2, .6, { bev: .15 });
    const word = (s, x, y, q, c, on) => { const W = s.length * 6 - 1; for (let i = 0; i < s.length; i++) { if (on[i] === '1') b.mat(...c, .4, 0, .92); else b.mat(.09, .06, .06, .5); sign(b, s[i], x + (i * 6 + 2.5 - W / 2) * q, y, 5.42, q, { d: .1 }); } };
    word('PARADISE', -11, 17.5, .148, [1, .05, .4], '11110000'); word('MOTEL', -11, 15.6, .2, [.05, .8, 1], '11101'); word('NO VACANCY', -11, 11.2, .1, [1, .25, .02], '0011111111');
    for (let i = 0; i < 30; i++) { const p = i < 9 ? [-14.6 + i * .9, 18.9] : i < 15 ? [-7.3, 18.2 - (i - 9) * .7] : i < 24 ? [-14.6 + (i - 15) * .9, 14.3] : [-14.7, 14.9 + (i - 24) * .66]; if (rnd(i) > .28) warm(b, .9); else b.mat(.05, .04, .03, .5); dot(b, p[0], p[1], 5.44, .17); }
    gel(b, 2, .85); b.ext(-11, 20.4, 5, [[-2.4, 0], [.6, 0], [.6, .7], [2.6, -.35], [.6, -1.4], [.6, -.7], [-2.4, -.7]].map(p => [-p[0], p[1]]), .2);
    // drained pool, loungers, what is left of the party
    conc(b); for (const z of [2.4, 8.2]) b.box(-.5, .2, z, 10.4, .4, .5); for (const x of [-5.5, 4.5]) b.box(x, .2, 5.3, .5, .4, 5.4); b.mat(.02, .14, .18, .3, 0, .28); b.box(-.5, .06, 5.3, 9.6, .1, 5.4); alu(b); for (const x of [3.2, 3.9]) b.tube([[x, .2, 7.4], [x, 1.3, 8], [x, .5, 8.7]], .07, { sides: 4, seg: 8 });
    for (let i = 0; i < 4; i++) { b.mat(.3, .27, .2, .9); const x = -4 + i * 2.8; b.box(x, .45, 9.6, .8, .2, 1.8, { ry: rnd(i) - .5 }); b.box(x, .8, 8.8, .8, .7, .18, { rx: -.5, ry: rnd(i) - .5 }); }
    car(b, -9, 0, 1); car(b, 13.2, 8, 0); crowd(b, 6, -4, 4, 3.4, 6, .1, 701); palm(b, -11, 0, -2, 9, 4); palm(b, -5.6, 0, 9.4, 7, 11);
  } },
  //</motel>
  //<drivein>
  pl_drivein: { name: 'drive-in screen', part: 1, cap: 3, where: ['desert'], size: [30, 21, 33], build(b) {
    const Z = -12, px = (x, y, w, h, c, e, d = 0) => { b.mat(...c, .9, 0, e); b.box(x, y, Z + .3 + d, w, h, .06); };
    blk(b); b.box(0, 13, Z, 29, 15.6, .5);
    // tonight: the road home, forever
    [[.06, .03, .2], [.14, .04, .28], [.3, .05, .3], [.55, .07, .26], [.85, .16, .14], [1, .36, .06]].forEach((c, i) => px(0, 19.4 - i * 1.55, 27.6, 1.56, c, .46));
    b.mat(1, .75, .35, .9, 0, .6); b.cyl(0, 12.6, Z + .36, 3.2, 3.2, .05, { rx: H, seg: 28 }); for (let i = 0; i < 4; i++) px(0, 12.2 - i * .62, 6.6, .1 + i * .07, [.85, .16, .14], .46, .1);
    b.mat(.02, .008, .04, .9, 0, .25); b.ext(0, 0, Z + .48, [[-13.8, 5.9], [13.8, 5.9], [13.8, 10.4], [10, 9.2], [7, 11.6], [3.4, 10], [0, 10.4], [-4, 10], [-8, 12.4], [-11, 9.6], [-13.8, 11]], .05);
    b.mat(.008, .006, .012, .9, 0, .2); b.ext(0, 0, Z + .54, [[-6, 5.9], [6, 5.9], [.35, 10.4], [-.35, 10.4]], .04); for (let i = 0; i < 4; i++) px(0, 6.5 + i * 1.05, .42 - i * .08, .62 - i * .1, [1, .8, .25], .7, .34);
    b.mat(.008, .005, .01, .9); b.ext(1.3, 6, Z + .72, [[-1.4, .2], [1.4, .2], [1.5, 1], [.8, 1.7], [-.8, 1.7], [-1.5, 1]], .05); for (const s of [-1, 1]) px(1.3 + s * .95, 6.85, .5, .2, [1, .04, .02], .9, .52);
    for (let i = 0; i < 34; i++) px(-13.4 + rnd(i) * 26.8, 15.6 + rnd(i + 40) * 4.6, .14, .14, [.9, .9, 1], .75, .1);
    px(0, 21.1 - .9, 0, 0, [0, 0, 0], 0); b.mat(.75, .72, .65, .9, 0, .6); sign(b, 'ALMOST THERE', 0, 18.6, Z + .45, .23, { d: .05 });
    // frame and scaffold
    steel(b); for (const y of [5.1, 20.9]) b.box(0, y, Z + .1, 29.6, .45, .7); for (const x of [-14.6, 14.6]) b.box(x, 13, Z + .1, .45, 16.2, .7);
    for (const x of [-12.5, -4.2, 4.2, 12.5]) { steel(b); truss(b, [x, 0, Z - 1], [x, 20, Z - 1], .9, 8, .11); rod(b, [x, 0, Z - 5], [x, 14, Z - 1], .14); }
    // the lot
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = -12.4 + i * 4.8 + (j % 2) * 1.3, z = -4 + j * 6.4; if (rnd(i + j * 7) > .28) car(b, x + (rnd(i * j + 3) - .5), z, i + j); steel(b); rod(b, [x + 1.8, 0, z - 1], [x + 1.8, 1.4, z - 1], .07, .07, 3); warm(b, .7); b.box(x + 1.8, 1.5, z - 1, .28, .22, .18); }
    for (const s of [-1, 1]) { gel(b, s > 0 ? 1 : 0, .9); b.box(s * 14.68, 13, Z + .5, .2, 16, .1); }
    blk(b); b.box(-10, 3.9, Z + 1.6, 8, 1.6, .25); for (const x of [-13, -7]) { steel(b); rod(b, [x, 0, Z + 1.6], [x, 3.2, Z + 1.6], .12); } warm(b, .95); sign(b, 'DRIVE IN', -10, 3.9, Z + 1.8, .15, { d: .08 }); for (let i = 0; i < 11; i++) { warm(b, .9); dot(b, -13.8 + i * .76, 4.85, Z + 1.7, .15); }
    conc(b); b.box(7.5, 1.7, 14, 4.2, 3.4, 3); warm(b, .9); b.box(7.5, 2.4, 12.45, .8, .5, .1); b.box(9.63, 1.9, 14, .06, 1, 1.4); crowd(b, 8, -12, 12, -8, -6.6, 0, 801);
  } },
  //</drivein>
  //<crane>
  pl_crane: { name: 'dock gantry crane', part: 1, cap: 3, where: ['docks'], size: [25, 43, 39], build(b) {
    const paint = (k = .14) => b.mat(.34, .17, .012, .5, .4, k), girder = (a, c, w, k) => { paint(k); rod(b, a, c, w * .71, w * .71, 4); };
    for (const x of [-11, 11]) { for (const z of [-8, 8]) { girder([x, 1.6, z], [x * .9, 30, z * .8], 1.6, .18); steel(b); b.box(x, 1.1, z, 2.2, 1, 4.4, { bev: .2 }); blk(b); for (const d of [-1.3, 0, 1.3]) b.cyl(x, .55, z + d, .55, .55, 1.4, { rz: H, seg: 10 }); }
      girder([x * .97, 9, -7.6], [x * .97, 9, 7.6], 1, .1); girder([x * .96, 10, -7.4], [x * .92, 27, 6.6], .55, .08); girder([x * .92, 27, -6.6], [x * .96, 10, 7.4], .55, .08); }
    for (const z of [-6.4, 6.4]) girder([-10, 30, z], [10, 30, z], 1.5, .12); for (const z of [-7.8, 7.8]) girder([-10.8, 9, z], [10.8, 9, z], .8, .1);
    // the boom, reaching out over the road
    paint(.14); for (const x of [-3, 3]) { truss(b, [x, 32.2, -18], [x, 32.2, 19.5], 1.7, 16, .16); }
    for (const z of [-18, -9, 0, 9, 19]) { paint(.1); rod(b, [-3, 31.5, z], [3, 31.5, z], .2); }
    paint(.16); for (const x of [-3, 3]) { rod(b, [x, 31, -6], [x * .5, 42, -2], .4); rod(b, [x, 31, 4], [x * .5, 42, -2], .4); }
    alu(b); for (const x of [-1.5, 1.5]) { rod(b, [x, 42, -2], [x * 2, 33, 19], .09); rod(b, [x, 42, -2], [x * 2, 33, -17], .09); }
    b.mat(.05, .05, .06, .6); b.box(0, 34.2, -14.5, 8.4, 3, 6, { bev: .3 }); warm(b, .65); for (let i = -3; i <= 3; i++) b.box(i * 1.05, 34.4, -11.45, .65, .9, .08);
    // cab, lit, someone still in it
    paint(.2); b.box(3.4, 28.3, 8, 2.8, 2.6, 2.8, { bev: .3 }); warm(b, .7); b.box(3.4, 28.4, 9.42, 2.3, 1.5, .05); b.box(4.82, 28.4, 8, .05, 1.5, 2.2); person(b, 3.4, 27.4, 9.5, 3);
    // trolley and a container that has been up there since friday
    steel(b); b.box(0, 30.6, 13, 4.6, 1.1, 3.4, { bev: .2 }); for (const x of [-1.8, 1.8]) for (const z of [12.2, 13.8]) rod(b, [x, 30.2, z], [x * 1.55, 20.2, z], .07);
    paint(.14); b.box(0, 19.9, 13, 7.4, .5, 2.9, { bev: .1 });
    b.mat(.28, .025, .02, .6, .3, .14); b.box(0, 18.2, 13, 7.2, 2.9, 2.8, { bev: .08 }); b.mat(.2, .018, .015, .6, .3, .1); for (let i = 0; i < 17; i++) flat(b, -3.4 + i * .42, 18.2, 14.43, .18, 2.6);
    b.mat(.75, .72, .65, .6, 0, .5); sign(b, 'HOLD ME', 0, 18.3, 14.5, .16, { d: .06 }); crowd(b, 6, -3, 3, 12.2, 13.8, 19.65, 901); gel(b, 0, .95); for (const x of [-3.7, 3.7]) dot(b, x, 16.6, 14.4, .3);
    // floodlights, warning lamps, stairs
    for (const [x, z] of [[-10, 7], [10, 7], [-10, -7], [10, -7]]) { steel(b); b.box(x, 29, z, 1.6, .7, .6, { rx: .5 }); b.mat(1, .9, .65, .3, 0, .95); b.box(x, 28.75, z + .28, 1.3, .45, .1, { rx: .5 }); }
    b.mat(1, .02, .005, .3, 0, 1); for (const p of [[0, 42.4, -2], [-3, 33.5, 19.6], [3, 33.5, 19.6], [-3, 33.5, -18.2], [3, 33.5, -18.2], [-11.4, 2.2, 10.4], [11.4, 2.2, 10.4]]) dot(b, ...p, .34);
    for (let f = 0; f < 6; f++) { const y = 2 + f * 4.6, d = f % 2 ? -1 : 1; steel(b); rod(b, [12.4, y, -4 * d], [12.4, y + 4.6, 4 * d], .14); b.box(12.2, y, -4 * d, 1.6, .14, 1.6); alu(b); rod(b, [13, y + 1.1, -4 * d], [13, y + 5.7, 4 * d], .06); warm(b, .85); dot(b, 13, y + 1.6, -4 * d, .18); }
    for (let i = -9; i <= 9; i += 1.5) { b.mat(...(Math.round(i / 1.5) % 2 ? [.02, .02, .02] : [.5, .3, .01]), .6, 0, .2); flat(b, i, 30, 7.55, 1.5, 1); }
    blk(b); b.box(0, 27.8, 7.4, 10, 2, .2); gel(b, 1, .9); sign(b, 'PIER 9', 0, 27.8, 7.55, .24, { d: .06 });
  } },
  //</crane>
  //<containerclub>
  pl_containerclub: { name: 'container club', part: 1, cap: 3, where: ['docks'], size: [28, 17, 13], build(b) {
    const C = [[.2, .02, .015], [.015, .07, .12], [.04, .09, .045], [.28, .12, .01], [.11, .11, .11]];
    const box = (x, y, z, ci, ry = 0, label) => { b.push(x, y, z, 0, ry, 0); const c = C[ci % 5]; b.mat(...c, .6, .35, .1); b.box(0, 1.45, 0, 8, 2.86, 3); b.mat(c[0] * .65, c[1] * .65, c[2] * .65, .6, .35, .07); for (let i = 0; i < 12; i++) flat(b, -3.66 + i * .665, 1.45, 1.53, .3, 2.6); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) flat(b, s * 4.03, 1.45, -1.05 + i * .7, .3, 2.6, { ry: s * H }); if (label) { b.mat(.7, .68, .6, .6, 0, .25); sign(b, label, 0, 1.6, 1.57, .13, { d: .04 }); } b.pop(); };
    box(-9, 0, -1, 0, 0, 'NO REFUNDS'); box(9, 0, -1, 1, 0, 'COLD ONES'); box(-6.5, 2.9, -1.6, 2, .04); box(1.8, 2.9, -1.8, 3, 0, 'NO SLEEP'); box(9.8, 2.9, -1.2, 4, -.06); box(-3.6, 5.8, -2, 1, -.03); box(5, 5.8, -2.4, 0, .05); box(.4, 8.7, -2.2, 4, .1);
    // the way in: doors flung open, the inside is white hot
    b.mat(.05, .05, .055, .7); b.box(0, 1.45, -3, 10, 2.9, .2); for (const s of [-1, 1]) b.box(s * 4.9, 1.45, -.9, .2, 2.9, 4.2);
    b.mat(1, .12, .45, .5, 0, .8); flat(b, 0, 1.45, -2.85, 9.4, 2.7); b.mat(1, .75, .9, .5, 0, .95); flat(b, 0, 1.3, -2.83, 3.2, 2.3);
    for (const s of [-1, 1]) { b.push(s * 4.9, 0, 1.2, 0, s * 1.05, 0); b.mat(.2, .02, .015, .6, .35, .12); b.box(s * 1.2, 1.45, 0, 2.4, 2.86, .16); alu(b); for (const x of [.7, 1.7]) rod(b, [s * x, .2, .14], [s * x, 2.7, .14], .05); b.pop(); }
    b.mat(.6, .06, .22, .8, 0, .5); b.ext(0, .03, 0, [[-4.6, -1.1], [4.6, -1.1], [7.4, -8.4], [-7.4, -8.4]], .04, { rx: -H });
    for (let i = 0; i < 7; i++) person(b, -3.6 + i * 1.2, 0, -1.4 + rnd(i) * 1.2, 1000 + i);
    // queue, rope, the doorman who has seen your face before
    for (let i = 0; i < 6; i++) { alu(b); rod(b, [3.4 + i * 1.8, 0, 4.2], [3.4 + i * 1.8, 1.1, 4.2], .09); if (i) { b.mat(.4, .01, .02, .5, 0, .25); chain(b, [[1.6 + i * 1.8, 1.05, 4.2], [2.5 + i * 1.8, .82, 4.2], [3.4 + i * 1.8, 1.05, 4.2]], .07); } }
    crowd(b, 12, 4, 12.4, 2.4, 3.6, 0, 1101); b.mat(.008, .008, .01, .6); b.box(2.7, 1.05, 3, 1.1, 2.1, .7, { bev: .2 }); b.mat(.3, .14, .08, .7, 0, .1); b.sph(2.7, 2.4, 3, .3, .34, .3, { seg: 8, rows: 6 });
    // roof: dancers, speakers, lasers, the sign
    crowd(b, 9, -7, 0, -3, -.8, 8.7, 1201); crowd(b, 4, 6, 9, -2.6, -.8, 8.7, 1231);
    for (const x of [-12, 12]) { for (let i = 0; i < 3; i++) { blk(b); b.box(x, 3.6 + i * 1.3, .2, 1.7, 1.24, 1.2); steel(b); b.tor(x, 3.6 + i * 1.3, .84, .42, .08, { seg: 10, tube: 3 }); } }
    for (let i = 0; i < 9; i++) { gel(b, i % 2 ? 1 : 0, .95); rod(b, [-8 + i * .25, 8.9, .1], [-14 + i * 3.4, 17 - Math.abs(i - 4) * .7, 5 - (i % 3)], .035, .035, 3); }
    blk(b); b.box(1.6, 7.3, .2, 10.6, 2.3, .3); gel(b, 2, .9); sign(b, 'CARGO 6AM', 1.6, 7.3, .4, .175, { d: .06 }); gel(b, 0, .9); chain(b, [[-3.6, 6.2, .42], [6.8, 6.2, .42], [6.8, 8.4, .42], [-3.6, 8.4, .42], [-3.6, 6.2, .42]], .08);
    bulbs(b, [-13, 3.3, 3], [-4.8, 3.2, 1.4], 11, .5, .14); bulbs(b, [4.8, 3.2, 1.4], [13, 3.3, 3], 11, .5, .14);
    for (const x of [-12.6, -10]) { b.mat(.1, .05, .03, .8, .5); b.cyl(x, .65, 3.4, .5, .5, 1.3, { seg: 10, open: true }); b.mat(1, .3, .02, .5, 0, .95); for (let i = 0; i < 3; i++) b.cone(x + (rnd(i) - .5) * .4, 1.6, 3.4 + (rnd(i + 4) - .5) * .4, .24, 1 + rnd(i + x) * .7, { seg: 5 }); }
  } },
  //</containerclub>
  //<cathedral>
  pl_cathedral: { name: 'floodlit cathedral', part: 1, cap: 3, where: ['oldtown'], size: [28, 45, 11], build(b) {
    const T = 34, st = (y, k = .44) => lit(b, y, T, k), dark = () => b.mat(.01, .007, .006, .9), door = (w, h) => arch(w, h, 4); b.push(0, 0, 0, 0, 0, 0, .985);
    // nave front and gable
    courses(b, 0, 0, 24, -2, 14, 5, T, 8, .42); for (let i = 0; i < 8; i++) { const y = 24 + i; st(y); b.box(0, y + .5, -2, 14 - i * 1.7, 1, 4.6); } st(32); for (const s of [-1, 1]) rod(b, [s * 7.3, 23.8, .5], [0, 32.6, .5], .34);
    st(33); b.box(0, 34, .4, .35, 2.6, .35); b.box(0, 34.3, .4, 1.6, .35, .35);
    // towers
    for (const s of [-1, 1]) { const x = s * 10.4; courses(b, x, 0, 30, -1.6, 6.6, 6.6, T, 10, .44);
      for (const y of [9, 18, 30]) { st(y - .5, .5); b.box(x, y, -1.6, 7.4, .6, 7.4); }
      for (const d of [-1.45, 1.45]) { warm(b, .42); b.ext(x + d, 22, 1.74, door(1.7, 6), .08); dark(); b.box(x + d, 24.3, 1.8, .16, 4.6, .06); for (let i = 0; i < 4; i++) b.box(x + d, 23 + i * .8, 1.84, 1.6, .16, .14, { rx: .5 }); st(22); b.tube(door(1.7, 6).slice(1).concat([[-.85, 0]]).map(p => [x + d + p[0] * 1.14, 22 + p[1] * 1.03, 1.8]), .17, { sides: 3, seg: 14, tens: .1 }); }
      for (const d of [-1.45, 1.45]) { warm(b, .34); b.ext(x + d, 11.4, 1.74, door(1.3, 4.6), .08); st(11); b.box(x + d, 11.2, 1.9, 1.8, .3, .5); b.box(x + d, 13, 1.82, .12, 3.4, .06); }
      for (const d of [-3.4, 3.4]) { courses(b, x + d, 0, 24, 2, .9, 1.4, T, 6, .5); st(24); b.cone(x + d, 25.4, 2, .72, 2.8, { seg: 4, ry: PI / 4 }); }
      st(30, .5); b.lathe(x, 30.3, -1.6, [[3.4, 0], [3.1, 1.6], [1.6, 7], [.25, 13]], { seg: 8, ry: PI / 8 }); for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { st(31); b.cone(x + dx, 32, -1.6 + dz, .65, 3.4, { seg: 4 }); }
      alu(b); rod(b, [x, 43, -1.6], [x, 45, -1.6], .09); rod(b, [x - .55, 44.3, -1.6], [x + .55, 44.3, -1.6], .08); b.mat(1, .02, .005, .3, 0, 1); dot(b, x, 45.2, -1.6, .2); }
    // the rose
    const ry = 17.6, G = [[.8, .08, .03], [.06, .12, .7], [.85, .42, .02], [.35, .03, .45]];
    dark(); b.cyl(0, ry, .56, 4.3, 4.3, .08, { rx: H, seg: 32 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.mat(...G[i % 4], .3, 0, .72); b.sph(sin(a) * 2.6, ry + cos(a) * 2.6, .6, .5, 1.25, .08, { rz: -a, seg: 8, rows: 5 }); b.mat(...G[(i + 2) % 4], .3, 0, .72); b.sph(sin(a + .26) * 3.5, ry + cos(a + .26) * 3.5, .6, .42, .42, .08, { seg: 8, rows: 4 }); st(ry - 3, .5); rod(b, [sin(a + .26) * 1.1, ry + cos(a + .26) * 1.1, .72], [sin(a + .26) * 3, ry + cos(a + .26) * 3, .72], .1); }
    b.mat(1, .75, .3, .3, 0, .85); b.sph(0, ry, .62, .8, .8, .1, { seg: 12, rows: 6 }); st(ry - 3, .52); for (const [r, t] of [[4.4, .38], [1.05, .14]]) b.tor(0, ry, .7, r, t, { seg: 24, tube: 4 });
    // gallery of saints
    st(11, .52); b.box(0, 11, .7, 14.4, .5, .9); b.box(0, 13.5, .7, 14.4, .35, .8); for (let i = 0; i < 9; i++) { const x = -6 + i * 1.5; warm(b, .26); flat(b, x, 12.2, .54, .9, 2); lit(b, 0, T, .5); b.cyl(x, 11.9, .75, .16, .36, 1.4, { seg: 6 }); b.sph(x, 12.8, .75, .2, .22, .2, { seg: 6, rows: 4 }); st(11); b.box(x + .72, 12.3, .75, .2, 2.2, .4); }
    // three portals, the middle one open
    for (const [x, w, h] of [[0, 4.6, 8.8], [-10.4, 2.8, 6.4], [10.4, 2.8, 6.4]]) { const z = x ? 1.75 : .56; warm(b, x ? .24 : .72); b.ext(x, 0, z, door(w, h), .08); dark(); if (x) b.box(x, h * .3, z + .08, w * .8, h * .6, .06); else for (const s of [-1, 1]) b.box(s * w * .34, h * .3, z + .12, w * .28, h * .6, .08);
      for (let i = 0; i < 4; i++) { st(2 + i, .56 - i * .06); const k = 1.12 + i * .14, q = 1.04 + i * .055; b.tube(door(w, h).slice(1).concat([[-w / 2, 0]]).map(p => [x + p[0] * k, p[1] * q, z + .14 + i * .24]), .2, { sides: 3, seg: 13, tens: .1 }); }
      st(h); b.ext(x, h * 1.16, z + .55, [[-w * .62, 0], [w * .62, 0], [0, w * .75]], .3); warm(b, .5); b.tor(x, h * 1.16 + w * .26, z + .74, w * .14, .1, { seg: 12, tube: 4 }); }
    // steps, lamps, a few lost souls
    for (let i = 0; i < 4; i++) { st(0, .3); b.box(0, .15 + i * .3, 4.6 - i * .55, 27 - i * .8, .3, 1.2); }
    for (const x of [-7, -3.4, 3.4, 7]) { steel(b); rod(b, [x, 0, 5.6], [x, 3.2, 5.6], .1); warm(b, .95); b.sph(x, 3.45, 5.6, .26, .32, .26, { seg: 6, rows: 4 }); b.mat(1, .8, .45, .3, 0, .95); flat(b, x * 1.06, 1.24, 3.9, .8, .12, { rx: -H }); }
    crowd(b, 9, -7, 7, 3, 4.6, 1.2, 1301);
    for (const s of [-1, 1]) for (const y of [9.2, 24.2]) { st(y); b.sph(s * 7.2, y, 1.4, .4, .45, .9, { seg: 7, rows: 5 }); b.cone(s * 7.2, y + .5, 2, .16, .7, { seg: 4, rx: 1 }); }
    b.pop();
  } },
  //</cathedral>
  //<clocktower>
  pl_clocktower: { name: 'clock tower', part: 1, cap: 3, where: ['oldtown'], size: [12, 45, 11], build(b) {
    const T = 36, st = (y, k = .46) => lit(b, y, T, k), brick = [.28, .1, .045]; b.push(0, 0, 0, 0, 0, 0, .95);
    // arcade foot you could drive a scooter through, and someone has
    for (const x of [-4, 4]) for (const z of [-4, 4]) courses(b, x, 0, 7, z, 2.4, 2.4, T, 3, .5);
    for (let f = 0; f < 4; f++) { b.push(0, 0, 0, 0, f * H, 0); st(4); b.ext(0, 0, 4.3, [[-2.8, 7], [-2.8, 4], [-2.3, 5.3], [-1.2, 6.3], [0, 6.6], [1.2, 6.3], [2.3, 5.3], [2.8, 4], [2.8, 7]], 1.6); warm(b, .75); dot(b, 0, 5.8, 4.4, .42); blk(b); rod(b, [0, 6.6, 4.4], [0, 6.1, 4.4], .06); b.pop(); }
    st(7, .55); b.box(0, 7.4, 0, 11.6, .8, 11.6);
    // shaft
    courses(b, 0, 7.8, 27, 0, 8.6, 8.6, T, 9, .44, brick);
    for (const x of [-4.3, 4.3]) for (const z of [-4.3, 4.3]) courses(b, x, 7.8, 27, z, 1.1, 1.1, T, 6, .5);
    for (const y of [14, 20.4]) { st(y, .55); b.box(0, y, 0, 10, .45, 10); }
    for (let f = 0; f < 4; f++) { b.push(0, 0, 0, 0, f * H, 0);
      for (const [y, lit_] of [[9.2, f % 2], [15.4, (f + 1) % 2], [21.8, f === 0]]) for (const x of [-1.6, 1.6]) { if (lit_ || (f === 0 && x > 0)) warm(b, .5); else b.mat(.012, .012, .018, .15, .3); b.ext(x, y, 4.34, arch(1.3, 3.4), .1); st(y); b.box(x, y - .15, 4.45, 1.8, .28, .4); b.box(x, y + 1.6, 4.42, .1, 3, .08); b.ext(x, y + 3.5, 4.4, [[-.95, 0], [0, .9], [.95, 0], [.72, 0], [0, .62], [-.72, 0]], .2); }
      // the face. it is always nearly three
      st(27, .5); b.box(0, 30.3, 4.3, 7.4, 6.6, .7); b.mat(.8, .7, .45, .4, 0, .66); b.cyl(0, 30.3, 4.7, 2.75, 2.75, .12, { rx: H, seg: 32 });
      blk(b); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; flat(b, sin(a) * 2.34, 30.3 + cos(a) * 2.34, 4.775, i % 3 ? .14 : .26, i % 3 ? .42 : .62, { rz: -a }); }
      for (const [a, L, w] of [[(2 + 41 / 60) / 12 * TAU, 1.45, .28], [41 / 60 * TAU, 2.2, .16]]) b.box(sin(a) * L * .42, 30.3 + cos(a) * L * .42, 4.84, w, L, .05, { rz: -a }); b.cyl(0, 30.3, 4.87, .2, .2, .08, { rx: H, seg: 8 });
      b.mat(.45, .26, .05, .3, .9, .2); b.tor(0, 30.3, 4.78, 2.85, .2, { seg: 32, tube: 5 });
      // belfry
      for (const x of [-2.9, 0, 2.9]) { st(34, .6); b.box(x, 36.2, 3.5, .7, 4.4, .8); } for (const x of [-1.45, 1.45]) { st(37); b.ext(x, 38.4, 3.5, [[-1.15, 0], [-.8, -.5], [0, -.75], [.8, -.5], [1.15, 0]], .7); }
      b.pop(); }
    for (const y of [27, 33.8, 38.8]) { st(y - 6, .6); b.box(0, y, 0, 9.8, .7, 9.8); }
    warm(b, .55); b.box(0, 36.2, 0, 3.6, 4.4, 3.6); b.mat(.35, .22, .05, .3, .9, .3); b.lathe(0, 34.6, 0, [[2.3, 0], [2, .3], [1.45, 1], [1.3, 2.4], [.3, 3], [0, 3.05]], { seg: 16 });
    b.mat(.04, .11, .085, .45, .6, .2); b.lathe(0, 39.1, 0, [[6.2, 0], [4.2, 1.2], [2.6, 3.4], [.8, 5], [.2, 6.4], [0, 6.5]], { seg: 8, ry: PI / 8 }); b.lathe(0, 39.1, 0, [[0, 0], [6.2, 0]], { seg: 8, ry: PI / 8 });
    for (const [x, z] of [[-4.4, -4.4], [4.4, -4.4], [-4.4, 4.4], [4.4, 4.4]]) { st(33, .6); b.cone(x, 40.4, z, .6, 2.6, { seg: 4 }); warm(b, .9); dot(b, x, 41.8, z, .2); }
    alu(b); rod(b, [0, 45.4, 0], [0, 47, 0], .09); b.mat(.5, .3, .05, .3, .9, .3); b.ext(.3, 46.7, 0, [[-.9, 0], [.3, .15], [.9, .6], [.7, 0], [.9, -.3], [.2, -.25]], .08);
    for (const s of [-1, 1]) { steel(b); rod(b, [s * 5.9, 0, 5.9], [s * 5.9, 3.6, 5.9], .11); warm(b, .95); b.sph(s * 5.9, 3.9, 5.9, .3, .38, .3, { seg: 6, rows: 4 }); }
    crowd(b, 6, -2.4, 2.4, -1, 4.6, 0, 1401); car(b, -1, -.5, 2); b.pop();
  } },
  //</clocktower>
};
