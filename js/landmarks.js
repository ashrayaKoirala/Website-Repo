// Landmarks: the giants of the strip. Seen from 300 m down to 15 m at speed, so: a silhouette first, then rows of light.
// Every one stands on y = 0, faces +z, and has both flanks dressed (either side may be the road).
import * as THREE from 'three';
const PI = Math.PI, H = PI / 2, TAU = PI * 2, V = THREE.Vector3;
const hsh = (x, y, z = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

// ---------- paints ----------
const WARM = [1, .66, .26], GOLDL = [1, .48, .06], RED = [1, .03, .015], PINK = [1, .10, .012], CYAN = [.62, .80, 1], BLUE = [.005, .075, .9], GREEN = [.02, .60, .15], VIOLET = [1, .27, .012], WHITE = [.9, .86, .8];
const mat = (b, c, r = .8, m = 0, e = 0) => b.mat(c[0], c[1], c[2], r, m, e);
const lit = (b, c, e = .7) => mat(b, c, .3, 0, e);
const concrete = b => b.mat(.13, .12, .11, .9), dark = b => b.mat(.028, .027, .03, .55), steel = b => b.mat(.09, .095, .11, .4, .7), gilt = b => b.mat(.60, .36, .07, .28, 1), glass = b => b.mat(.012, .018, .028, .08, .5),
  cream = b => b.mat(.34, .27, .18, .85), wine = b => b.mat(.10, .008, .016, .8), white = b => b.mat(.55, .52, .46, .7), black = b => b.mat(.01, .01, .012, .4);

// ---------- light and structure ----------
const put = (b, g, x, y, z, o) => b.add(g, x, y, z, o);
const quad = (b, x, y, z, w, h, o) => put(b, new THREE.PlaneGeometry(w, h), x, y, z, o);
const bulb = (b, x, y, z, r) => put(b, new THREE.OctahedronGeometry(r), x, y, z);
// a straight strip of light or steel from p to q
function bar(b, p, q, t = .25) { const d = new V(q[0] - p[0], q[1] - p[1], q[2] - p[2]), L = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize())); b.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, t, L, t, { rx: e.x, ry: e.y, rz: e.z }); }
const line = (b, pts, t, closed) => { for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) bar(b, pts[i], pts[(i + 1) % pts.length], t); };
// chaser bulbs along a run of points
function chase(b, pts, gap, r, col = WARM, closed) { let n = 0; for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) { const p = pts[i], q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), k = Math.max(1, Math.round(L / gap)); for (let j = 0; j < k; j++, n++) { const t = j / k; lit(b, col, n % 2 ? .95 : .55); bulb(b, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, r); } } }
const circle = (cx, y, cz, rx, n, rz = rx, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * TAU; return [cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz]; });
// one hotel window: warm, cold or dark, decided by where it is
function pane(b, x, y, z, w, h, o, seed, warm = WARM) { const r = hsh(seed, y, x + z); if (r < .36) glass(b); else if (r < .84) lit(b, warm, .36 + r * .2); else lit(b, [.45, .7, 1], .5); quad(b, x, y, z, w, h, o); }
// windows on a flat face: centre (cx, cz), turned ry, w wide, from y0 to y1
function face(b, cx, cz, ry, w, y0, y1, cols, rows, o = {}) { const dx = Math.cos(ry), dz = -Math.sin(ry), cw = w / cols, rh = (y1 - y0) / rows; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const u = (i + .5) * cw - w / 2; pane(b, cx + dx * u, y0 + (j + .5) * rh, cz + dz * u, cw * (o.fw || .62), rh * (o.fh || .55), { ry }, i * 7 + ry * 13, o.col); } }
// windows round a round tower
function ring(b, cx, cz, R, y0, y1, n, rows, o = {}) { const rh = (y1 - y0) / rows; for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU; for (let j = 0; j < rows; j++) pane(b, cx + Math.sin(a) * R, y0 + (j + .5) * rh, cz + Math.cos(a) * R, TAU * R / n * (o.fw || .6), rh * (o.fh || .55), { ry: a }, i + j * 3, o.col); } }
// a lit word readable from +z (ry turns it to a flank)
function sign(b, t, x, y, z, q, col, ry = 0, e = .85) { b.push(x, y, z, 0, ry, 0); black(b).box(0, 0, -q * .7, (t.length * 6 + 2) * q, q * 10, q * .6); lit(b, col, e).glyph(t, 0, 0, 0, q, { d: q * .5 }); b.pop(); }
// the ground-floor front: a canopy, its bulbs, the lit doors
function entrance(b, x, z, w, col = WARM, ry = 0) { b.push(x, 0, z, 0, ry, 0); gilt(b).box(0, 4.6, 1.8, w, .7, 3.6); lit(b, col, .55); quad(b, 0, 2.1, .12, w * .8, 4.1); black(b); for (let i = -3; i <= 3; i++) b.box(i * w * .115, 2.1, .2, .16, 4.2, .12); chase(b, [[-w / 2, 4.6, .2], [-w / 2, 4.6, 3.65], [w / 2, 4.6, 3.65], [w / 2, 4.6, .2]], .9, .17, col); b.pop(); }
const star = (r, k = .45, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = H + i * PI / n, q = i % 2 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });

const L = (name, build, k = 1) => ({ name, size: [34, 40, 34], tags: ['heavy'], part: 1, cap: 3, build(b) { b.push(0, 0, 0, 0, 0, 0, k); build(b); b.pop(); } });

export const THINGS = {
  // a fruit machine the height of a tower block
  slots: L('slot tower', b => {
    concrete(b).box(0, 1, 0, 26, 2, 20); wine(b).box(0, 13, -.5, 22, 22, 16, { bev: 1 }); wine(b).box(0, 35, -1.5, 22, 22, 14, { bev: 1 });
    gilt(b); for (const x of [-11.2, 11.2]) { b.box(x, 24, 6.2, 1.1, 44, 1.1, { bev: .3 }); b.box(x, 24, -8.3, .8, 44, .8); }
    // flanks and back: hotel windows
    for (const s of [1, -1]) { face(b, s * 11.06, -.5, s * H, 13, 4, 22, 6, 7); face(b, s * 11.06, -1.5, s * H, 11, 27, 44, 5, 6); }
    face(b, 0, -8.6, PI, 19, 4, 44, 9, 15);
    // three reels, each a window band with a symbol
    black(b).box(0, 33.5, 5.4, 21, 15, .6); gilt(b); for (const y of [26, 41]) b.box(0, y, 6, 21.6, .9, 1.4, { bev: .2 }); for (const x of [-10.5, -3.5, 3.5, 10.5]) b.box(x, 33.5, 6, .8, 15, 1.4);
    for (let i = 0; i < 3; i++) { const x = (i - 1) * 7; lit(b, [.85, .8, .66], .42); put(b, new THREE.CylinderGeometry(7.6, 7.6, 6.0, 20, 1, true, -1.15, 2.3), x, 33.5, -.9, { rz: H, ry: 0 });
      lit(b, RED, .9).ext(x, 33.6, 6.85, [[-2.0, 3.2], [2.2, 3.2], [2.2, 2.0], [.3, -3.3], [-1.4, -3.3], [.4, 1.6], [-2.0, 1.6]], .2);
      dark(b); for (const y of [27.9, 39.1]) b.box(x, y, 5.95, 5.6, .18, .3); lit(b, GOLDL, .8); b.box(x, 39.9, 6.2, 4.4, .45, .2); b.box(x, 27.1, 6.2, 4.4, .45, .2); }
    lit(b, RED, 1); bar(b, [-10.4, 33.5, 7.3], [10.4, 33.5, 7.3], .22); for (const s of [1, -1]) b.cone(s * 11.2, 33.5, 7.1, .9, 1.8, { seg: 6, rz: s * H });
    chase(b, [[-10.6, 25.4, 6.8], [10.6, 25.4, 6.8], [10.6, 41.6, 6.8], [-10.6, 41.6, 6.8]], 1.15, .3, WARM, true);
    // belly sign, buttons, coin tray
    lit(b, [1, .22, .02], .45); quad(b, 0, 14.5, 7.62, 17, 9); sign(b, 'JACKPOT', 0, 16, 8.2, .36, WHITE); lit(b, GOLDL, .9).ext(0, 11.8, 7.9, star(1.7), .3);
    chase(b, [[-8.8, 9.8, 7.9], [8.8, 9.8, 7.9], [8.8, 19.2, 7.9], [-8.8, 19.2, 7.9]], 1.1, .24, PINK, true);
    black(b).box(0, 23, 8, 20, 1.6, 5, { rx: .16, bev: .3 }); [RED, GOLDL, CYAN, GREEN, PINK].forEach((c, i) => lit(b, c, .8).box(-7 + i * 3.5, 24, 8.6, 2.2, .7, 1.5, { rx: .16, bev: .2 }));
    steel(b).box(0, 7.2, 8.6, 15, .7, 3); b.box(0, 8.1, 10, 15, 1.4, .4); entrance(b, 0, 7.6, 13);
    // the crown
    dark(b).ext(0, 46, -1.5, [[-11, 0], [11, 0], ...arc(0, 0, 11, 0, PI, 16).slice(1, -1).map(p => [p[0], p[1] * .72])], 6);
    for (const [r, col] of [[10.3, WARM], [8.6, RED]]) chase(b, arc(0, 0, r, .06, PI - .06, 18).map(p => [p[0], 46.3 + p[1] * .72, 1.8]), 1.25, .3, col);
    sign(b, '777', 0, 48.8, 2.1, .46, GOLDL); lit(b, RED, .9).sph(0, 55.4, -1.5, 1.5, 1.5, 1.5, { seg: 10, rows: 8 }); steel(b).cyl(0, 54, -1.5, .3, .5, 1.6, { seg: 8 });
    // the arm, on the flank
    steel(b).cyl(12.2, 22, 0, 2.2, 2.2, 2, { rz: H, seg: 14 }); bar(b, [13, 22, 0], [15, 24, .5], .9); bar(b, [15, 24, .5], [15.4, 38, 1], .8); lit(b, RED, .55).sph(15.4, 39.6, 1, 2, 2, 2, { seg: 14, rows: 10 });
    chase(b, [[11.3, 2.5, 7.4], [11.3, 45.5, 7.4]], 1.6, .26); chase(b, [[-11.3, 2.5, 7.4], [-11.3, 45.5, 7.4]], 1.6, .26);
  }),

  // two dice, caught mid-throw, with people living in them
  dicehotel: L('dice hotel', b => {
    const die = (x, y, z, s, rx, ry, rz, body, edge) => { b.push(x, y, z, rx, ry, rz); mat(b, body, .28, 0, .08).box(0, 0, 0, s, s, s, { bev: s * .09, seg: 3 });
      const rot = [[0, 0, 0], [0, PI, 0], [0, H, 0], [0, -H, 0], [-H, 0, 0], [H, 0, 0]], N = [5, 2, 3, 4, 6, 1], PIP = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
      for (let f = 0; f < 6; f++) { b.push(0, 0, 0, ...rot[f]);
        for (const [u, v] of PIP[N[f]]) { const px = u * s * .27, py = v * s * .27; lit(b, WHITE, .55); put(b, new THREE.CircleGeometry(s * .095, 12), px, py, s * .5 + .08); lit(b, edge, .95).tor(px, py, s * .5 + .1, s * .105, .2, { seg: 12, tube: 3 }); }
        // small windows between the pips
        for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const px = (i - 2.5) * s * .13, py = (j - 2.5) * s * .13; if (PIP[N[f]].some(([u, v]) => Math.hypot(px - u * s * .27, py - v * s * .27) < s * .14)) continue; pane(b, px, py, s * .5 + .05, s * .05, s * .045, {}, i + f * 11 + j * 7); }
        b.pop(); }
      const a = s * .485; lit(b, edge, .75); for (const u of [-a, a]) for (const v of [-a, a]) { const k = s * .39; bar(b, [-k, u, v], [k, u, v], .3); bar(b, [u, -k, v], [u, k, v], .3); bar(b, [u, v, -k], [u, v, k], .3); }
      b.pop(); };
    die(-4.5, 17, 2, 19, 0, .5, .14, [.20, .004, .012], GOLDL); die(6.5, 36.5, -5, 15, .42, -.55, -.5, [.012, .012, .02], CYAN);
    concrete(b).box(0, 1.6, 0, 30, 3.2, 30, { bev: .6 }); chase(b, [[-15, 3.4, -15], [15, 3.4, -15], [15, 3.4, 15], [-15, 3.4, 15]], 1.6, .28, WARM, true); face(b, 0, 15.02, 0, 28, .4, 2.8, 14, 1); for (const s of [1, -1]) face(b, s * 15.02, 0, s * H, 28, .4, 2.8, 14, 1);
    entrance(b, 0, 15, 12, RED);
    steel(b); for (const [p, q] of [[[-4, 3, 1], [-4.5, 9, 2]], [[10, 3, -8], [6.5, 29, -5]], [[13, 3, -2], [8, 30, -4]]]) bar(b, p, q, 1.4);
    // the streaks they leave
    for (let i = 0; i < 4; i++) { lit(b, i % 2 ? PINK : VIOLET, .7); b.tube([[-13 + i, 6 + i * 3, -11], [-15 + i * 1.5, 26 + i * 3, -9], [-6 + i * 2, 39 + i * 2.6, -10], [4 + i * 2, 42 + i * 1.6, -8]], .22, { sides: 4, seg: 18 }); }
  }, 0.93),

  // a drum of rooms with the wheel on top and the ball still going round
  wheel: L('roulette hotel', b => {
    concrete(b).cyl(0, 2, 0, 15, 15.6, 4, { seg: 32 }); cream(b).cyl(0, 14, 0, 11.6, 12.4, 20, { seg: 32 }); ring(b, 0, 0, 12.2, 5, 23, 28, 6);
    gilt(b); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; bar(b, [Math.sin(a) * 12.7, 4, Math.cos(a) * 12.7], [Math.sin(a) * 12, 24, Math.cos(a) * 12], .7); }
    for (const y of [4.3, 24]) chase(b, circle(0, y, 0, y < 10 ? 15.2 : 12.4, 48), 2, .3, WARM, true);
    b.mat(.11, .035, .012, .35).lathe(0, 24, 0, [[11.5, 0], [16.6, 3.2], [16.8, 5.4], [15.6, 5.9], [14.4, 5.0], [13.6, 4.2], [0, 4.2]], { seg: 32 });
    lit(b, GOLDL, .85); b.tor(0, 29.5, 0, 16.4, .28, { rx: H, seg: 36, tube: 3 }); lit(b, RED, .9).tor(0, 27.2, 0, 16.75, .2, { rx: H, seg: 36, tube: 3 }); chase(b, circle(0, 26.4, 0, 16.3, 40), 2.6, .34, WHITE, true);
    // the wheel itself, tipped toward the road ahead
    steel(b); bar(b, [0, 27, -2], [0, 40, -.6], 3.4);
    b.push(0, 40.5, 0, .9, 0, 0);
    b.mat(.11, .035, .012, .35).cyl(0, -1.2, 0, 14, 12.5, 2, { seg: 32 }); gilt(b).tor(0, .1, 0, 13.9, .45, { rx: H, seg: 36, tube: 5 });
    for (let i = 0; i < 37; i++) { const a0 = i / 37 * TAU, a1 = (i + 1) / 37 * TAU, am = (a0 + a1) / 2; if (!i) lit(b, GREEN, .7); else if (i % 2) lit(b, RED, .6); else black(b);
      b.ext(0, 0, 0, [...arc(0, 0, 12.7, a0, a1, 2), ...arc(0, 0, 8.8, a1, a0, 2)], .5, { rx: -H }); gilt(b); bar(b, [Math.cos(a0) * 8.8, .55, -Math.sin(a0) * 8.8], [Math.cos(a0) * 12.7, .55, -Math.sin(a0) * 12.7], .16); lit(b, WHITE, .7).box(Math.cos(am) * 11.7, .34, -Math.sin(am) * 11.7, .8, .1, .4, { ry: am }); }
    b.mat(.16, .05, .016, .3).lathe(0, .2, 0, [[8.8, 0], [8.4, .7], [3, 2.0], [1.6, 2.2], [0, 2.2]], { seg: 32 }); lit(b, GOLDL, .7).tor(0, .6, 0, 8.7, .2, { rx: H, seg: 32, tube: 3 });
    gilt(b).lathe(0, 2.2, 0, [[2, 0], [1.1, 1], [.7, 3], [1.4, 4], [.5, 5], [0, 5.6]], { seg: 16 });
    for (let i = 0; i < 4; i++) { const a = i * H + .5; gilt(b); bar(b, [0, 5.4, 0], [Math.cos(a) * 6, 5.4, Math.sin(a) * 6], .55); lit(b, WARM, .9).sph(Math.cos(a) * 6.4, 5.4, Math.sin(a) * 6.4, .85, .85, .85, { seg: 10, rows: 7 }); }
    lit(b, WHITE, .95).sph(Math.cos(2.3) * 10.6, 1.5, Math.sin(2.3) * 10.6, 1.45, 1.45, 1.45, { seg: 14, rows: 10 });
    lit(b, CYAN, .7); b.tube(arc(0, 0, 10.6, -2.3 - 1.9, -2.3, 14).map(p => [p[0], 1.2, -p[1]]), .22, { sides: 4, seg: 30 });
    b.pop();
    entrance(b, 0, 14.6, 11); for (const s of [1, -1]) entrance(b, s * 14.6, 0, 9, RED, s * H);
    sign(b, 'RIEN NE VA PLUS', 0, 7.2, 15.6, .17, PINK);
  }, 0.92),

  // one drink, fifty metres tall, with a lift up the stem
  martinitower: L('martini tower', b => {
    concrete(b).cyl(0, 1.5, 0, 13.5, 15, 3, { seg: 32 }); glass(b).cyl(0, 5.5, 0, 9, 9, 5, { seg: 32 }); ring(b, 0, 0, 9.08, 3.3, 7.8, 28, 2, { fw: .8, fh: .8 }); dark(b).cyl(0, 8.5, 0, 10.4, 10.4, 1, { seg: 32 });
    for (const [y, r] of [[3.1, 13.6], [9.1, 10.5]]) chase(b, circle(0, y, 0, r, 36), 2, .3, WARM, true);
    steel(b).cyl(0, 22, 0, 1.9, 3.4, 27, { seg: 20 }); for (let i = 0; i < 4; i++) { const a = i * H + H / 2; lit(b, CYAN, .8); bar(b, [Math.sin(a) * 3.35, 9, Math.cos(a) * 3.35], [Math.sin(a) * 1.95, 35.4, Math.cos(a) * 1.95], .26); }
    for (let y = 11; y < 35; y += 3.4) { const r = 3.45 - (y - 8.5) / 27 * 1.5; lit(b, WARM, .55).tor(0, y, 0, r, .12, { rx: H, seg: 24, tube: 3 }); }
    // lift cars on the outside of the stem
    for (const [a, y] of [[0, 23], [-H, 14], [H, 29.5]]) { const r = 3.45 - (y - 8.5) / 27 * 1.5 + .9, x = Math.sin(a) * r, z = Math.cos(a) * r; gilt(b).box(x, y - 1.9, z, 2.3, .4, 2.3, { ry: a }); b.box(x, y + 1.9, z, 2.3, .4, 2.3, { ry: a }); lit(b, WARM, .75).cyl(x, y, z, 1.0, 1.0, 3.4, { seg: 10 }); }
    // the glass: a lit cone of gin with an edge you can see a mile off
    b.mat(.02, .10, .12, .08, .4, .28).lathe(0, 35.5, 0, [[0, -.6], [2.4, 0], [13.6, 12.4], [13.6, 12.6], [0, 12.6]], { seg: 40 });
    lit(b, [.25, .95, .55], .42).cyl(0, 48.2, 0, 13.3, 13.3, .25, { seg: 40 });
    steel(b); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; bar(b, [Math.sin(a) * 2.6, 35.6, Math.cos(a) * 2.6], [Math.sin(a) * 15.3, 50, Math.cos(a) * 15.3], .34); }
    lit(b, CYAN, 1).tor(0, 50.1, 0, 15.4, .42, { rx: H, seg: 56, tube: 5 }); lit(b, CYAN, .7).tor(0, 43, 0, 9.3, .2, { rx: H, seg: 40, tube: 4 }); chase(b, circle(0, 49.1, 0, 14.6, 44), 2.1, .3, WHITE, true);
    // olive on a stick
    gilt(b); bar(b, [-3, 46, 2], [9, 60, -3], .5); b.mat(.09, .14, .008, .3, 0, .42).sph(2.4, 52.2, -.25, 3.6, 3.0, 3.0, { seg: 18, rows: 12, rz: .85 }); lit(b, RED, .85).sph(4.2, 54.3, .5, 1.3, 1.3, 1.3, { seg: 10, rows: 8 });
    for (let i = 0; i < 22; i++) { lit(b, WHITE, .5 + hsh(i, 1) * .45); bulb(b, Math.sin(i * 2.4) * (3 + hsh(i, 2) * 8), 48.8 + hsh(i, 3) * 5, Math.cos(i * 2.4) * (3 + hsh(i, 4) * 8), .25 + hsh(i, 5) * .25); }
    entrance(b, 0, 9.2, 8, CYAN); for (const s of [1, -1]) sign(b, 'DRY', s * 10.6, 5.6, 0, .45, PINK, s * H);
  }),

  // it erupts on the hour, every hour, mostly
  volcano: L('volcano', b => {
    const rock = [.045, .03, .024];
    const cone = (i, j) => { const n = 30, a = j / n * TAU, P = [[16.2, 0], [13.6, 4], [10.6, 9], [8.2, 15], [6.4, 21], [5.4, 26.5]], [r, y] = P[i], w = 1 + (hsh(i, j % n) - .5) * .26 * (i ? 1 : .2); return [Math.sin(a) * r * w, y + (i && i < 5 ? (hsh(j % n, i) - .5) * 2.2 : i === 5 ? (hsh(j % n, 9) - .4) * 3 : 0), Math.cos(a) * r * w - 4]; };
    const tri = (v, c) => { c(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); put(b, g, 0, 0, 0); };
    for (let i = 0; i < 5; i++) for (let j = 0; j < 30; j++) { const s = .7 + hsh(i, j) * .7, c = () => b.mat(rock[0] * s, rock[1] * s, rock[2] * s, .95); tri([cone(i, j), cone(i, j + 1), cone(i + 1, j + 1)], c); tri([cone(i, j), cone(i + 1, j + 1), cone(i + 1, j)], c); }
    // the throat
    for (let j = 0; j < 30; j++) { const a = cone(5, j), c = cone(5, j + 1), m = p => [p[0] * .55, 22, (p[2] + 4) * .55 - 4]; const hot = () => lit(b, [1, .16, .01], .65); tri([a, c, m(c)], hot); tri([a, m(c), m(a)], hot); }
    lit(b, [1, .42, .02], .95).cyl(0, 22.4, -4, 3.3, 3.3, .5, { seg: 20 }); for (let j = 0; j < 30; j++) { lit(b, [1, .25, .01], .9); bar(b, cone(5, j), cone(5, j + 1), .5); }
    // lava runs: down the front and both flanks
    for (const [j0, w] of [[0, 1.0], [3, .6], [27, .55], [7, .85], [23, .9], [13, .6], [18, .6]]) { const pts = []; for (let i = 5; i >= 0; i--) { const p = cone(i, j0 + (i % 2 ? (hsh(j0, i) > .5 ? 1 : 0) : 0)); pts.push([p[0] * 1.02, Math.max(w * 1.05, p[1] + .1), (p[2] + 4) * 1.02 - 4]); }
      lit(b, [1, .12, .005], .8); b.tube(pts, w, { sides: 5, seg: 22, tens: .2 }); lit(b, [1, .5, .03], 1); b.tube(pts.map(p => [p[0] * 1.015, p[1] + w * .55, (p[2] + 4) * 1.015 - 4]), w * .4, { sides: 3, seg: 22, tens: .2 }); }
    // what it is throwing
    for (let i = 0; i < 46; i++) { const a = hsh(i, 1) * TAU, t = hsh(i, 2); lit(b, t > .5 ? [1, .5, .04] : [1, .15, .005], .95); bulb(b, Math.sin(a) * (1 + t * 7), 27 + Math.sin(t * PI) * 9 + hsh(i, 3) * 3, Math.cos(a) * (1 + t * 7) - 4, .25 + hsh(i, 4) * .55); }
    // the pool, lit from below, with a gold rim and palms
    b.mat(.005, .06, .09, .05, .3, .42).cyl(0, .45, 13, 1, 1, .2, { seg: 40, sx: 16.4, sz: 8.6 }); gilt(b).tor(0, .6, 13, 1, .045, { rx: H, seg: 48, tube: 5, sx: 16.6, sy: 8.8, sz: 6 });
    chase(b, circle(0, .9, 13, 16.6, 46, 8.8), 2, .3, CYAN, true);
    for (let i = 0; i < 9; i++) { lit(b, CYAN, .8); const x = -12 + i * 3, h = 3 + Math.sin(i * 1.3) * 1.2 + (4 - Math.abs(4 - i)) * .5; b.tube([[x, .5, 13], [x, h, 13.3], [x, h * .7, 15], [x, .6, 16.2]], .14, { sides: 4, seg: 12 }); }
    for (const [x, z, h] of [[-15, 6, 9], [-14, 18, 7], [15, 7, 10], [14, 17, 7.5], [-16, -8, 8], [16, -10, 9]]) { b.mat(.10, .055, .025, .95).tube([[x, 0, z], [x + .5, h * .55, z], [x + 1.4, h, z]], .34, { sides: 5, seg: 8 }); b.mat(.012, .085, .022, .8, 0, .08); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; b.ext(x + 1.4 + Math.sin(a) * 1.9, h - .35, z + Math.cos(a) * 1.9, [[0, -2.2], [.55, 0], [0, 2.2], [-.55, 0]], .12, { rx: H + .32, rz: -a }); } lit(b, GREEN, .7); bulb(b, x, .5, z + .7, .3); }
  }, 0.8),

  // she ran aground in a car park in 1962 and they left her there
  galleon: L('galleon', b => {
    b.mat(.004, .035, .075, .04, .3, .36).box(0, .2, 0, 33, .4, 44); gilt(b); line(b, [[-16.6, .6, -22], [16.6, .6, -22], [16.6, .6, 22], [-16.6, .6, 22]], .7, true); chase(b, [[-16.6, 1, -22], [16.6, 1, -22], [16.6, 1, 22], [-16.6, 1, 22]], 2.6, .34, CYAN, true);
    for (let i = 0; i < 26; i++) { lit(b, i % 3 ? CYAN : BLUE, .55); const x = (hsh(i, 1) - .5) * 30, z = (hsh(i, 2) - .5) * 40; if (Math.abs(x) > 7 || Math.abs(z) > 17) b.box(x, .45, z, 1.6 + hsh(i, 3) * 2, .06, .2); }
    // hull: lofted ribs from stern (-z) to bow (+z)
    const S = [[-17, 4.6, 3.2, 12.5], [-13, 6.0, 1.4, 11.5], [-6, 6.8, .5, 8.6], [3, 6.8, .5, 8.2], [10, 5.6, 1.0, 9.2], [15, 3.2, 2.6, 10.6], [19, .3, 6, 12.4]];
    const rib = ([z, w, y0, y1]) => [[-w, y1, z], [-w * 1.06, y0 + (y1 - y0) * .55, z], [-w * .72, y0 + (y1 - y0) * .16, z], [0, y0, z], [w * .72, y0 + (y1 - y0) * .16, z], [w * 1.06, y0 + (y1 - y0) * .55, z], [w, y1, z]];
    const tris = (v) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); put(b, g, 0, 0, 0); };
    for (let i = 0; i < S.length - 1; i++) { const A = rib(S[i]), B = rib(S[i + 1]); for (let k = 0; k < 6; k++) { b.mat(.10 - (k % 2) * .025, .038 - (k % 2) * .01, .012, .7); tris([A[k], B[k + 1], B[k], A[k], A[k + 1], B[k + 1]]); }
      b.mat(.14, .07, .028, .8); tris([A[0], B[0], B[6], A[0], B[6], A[6]]); }
    b.mat(.08, .03, .01, .7); { const A = rib(S[0]); tris([A[0], A[2], A[1], A[0], A[3], A[2], A[0], A[4], A[3], A[0], A[5], A[4], A[0], A[6], A[5]]); }
    for (const [k, col, t] of [[0, GOLDL, .34], [1, WARM, .18], [6, GOLDL, .34], [5, WARM, .18]]) { lit(b, col, .7); line(b, S.map(s => { const p = rib(s)[k]; return [p[0] * 1.02, p[1], p[2]]; }), t); }
    for (const side of [1, -1]) { for (let i = 0; i < 11; i++) { const z = -12 + i * 2.3, w = 6.75 - Math.max(0, z - 3) * .16 - Math.max(0, -6 - z) * .11; lit(b, hsh(i, side) > .3 ? WARM : [1, .2, .03], .65); quad(b, side * (w * 1.075 + .1), 5.4 + Math.abs(z) * .05, z, .9, .9, { ry: side * H }); black(b); b.cyl(side * (w * 1.08 + .5), 3.6 + Math.abs(z) * .06, z, .28, .34, 1.3, { rz: H, seg: 7 }); } chase(b, S.map(s => [side * s[1] * 1.04, s[3] + .7, s[0]]), 1.6, .2); }
    // stern castle, lit like a cheap suite
    b.mat(.11, .04, .014, .7).box(0, 14.2, -14.2, 8.8, 4.4, 5.6); b.box(0, 17.4, -15, 7.2, 2, 4); face(b, 0, -17.05, PI, 8, 12.6, 16.2, 5, 2); for (const s of [1, -1]) face(b, s * 4.45, -14.2, s * H, 5, 12.6, 16, 3, 2); face(b, 0, -11.35, 0, 8, 12.6, 16, 5, 2);
    gilt(b); for (const y of [12, 16.6, 18.6]) line(b, [[-4.5, y, -17.1], [4.5, y, -17.1], [4.5, y, -11.3], [-4.5, y, -11.3]], .3, true); for (const s of [1, -1]) { lit(b, WARM, .95).sph(s * 4, 19.6, -16.8, .7, .9, .7, { seg: 8, rows: 6 }); }
    // masts, yards, torn sails with light behind them
    for (const [z, h, w] of [[9, 29, 6.5], [-1, 37, 8.5], [-10, 27, 6]]) { b.mat(.07, .03, .012, .8).cyl(0, 8 + (h - 8) / 2, z, .22, .55, h - 8, { seg: 8 });
      for (const [y, k] of [[h - 3.5, .62], [h * .62 + 2, .85], [h * .36 + 4, 1]]) { b.mat(.07, .03, .012, .8); bar(b, [-w * k, y, z], [w * k, y, z], .36); const sh = h * .2, n = 8;
        for (let i = 0; i < n; i++) { const u0 = i / n * 2 - 1, u1 = (i + 1) / n * 2 - 1, P = (u, v) => [u * w * k * (.94 - v * .04), y - v * sh * (v > .9 ? 1 - hsh(i + u, z) * .3 : 1), z + .35 + Math.sin(v * PI * .8) * 1.5 * (1 - u * u * .5)]; b.mat(.40, .33, .22, .9, 0, .18);
          for (let j = 0; j < 3; j++) { const q = [P(u0, j / 3), P(u0, (j + 1) / 3), P(u1, (j + 1) / 3), P(u1, j / 3)]; if (hsh(i, j, y) > .06) { tris([q[0], q[1], q[2], q[0], q[2], q[3]]); const r = q.map(p => [p[0], p[1], p[2] - .08]); tris([r[0], r[2], r[1], r[0], r[3], r[2]]); } } }
        lit(b, CYAN, .8); bulb(b, -w * k, y, z, .36); bulb(b, w * k, y, z, .36); }
      black(b); for (const s of [1, -1]) bar(b, [s * 5.6, 9, z - 1], [0, h - 1, z], .12); chase(b, [[0, h, z], [0, h * .5 + 6, z + 5]], 1.5, .17);
      lit(b, RED, .75).ext(0, h + .6, z - 1.7, [[-1.7, 0], [1.7, .7], [1.7, -.7]], .12, { ry: H }); }
    b.mat(.07, .03, .012, .8); bar(b, [0, 11, 17], [0, 17, 22], .5); chase(b, [[0, 17, 22], [0, 29, 9]], 1.4, .2);
    gilt(b).ext(0, 11.4, 19.2, star(1.4, .5, 8), .4); lit(b, GOLDL, .7).sph(0, 11.4, 19.5, .6, .6, .6, { seg: 8, rows: 6 });
    for (const s of [1, -1]) sign(b, 'PLUNDER', s * 8.4, 3, 4, .34, PINK, s * H);
  }, 0.98),

  // five turrets, none of them straight
  castle: L('neon castle', b => {
    const stone = () => b.mat(.085, .07, .12, .9);
    stone().box(0, 7, -2, 26, 14, 18); for (const s of [1, -1]) face(b, s * 13.05, -2, s * H, 17, 2, 12, 7, 3, { fw: .4, col: VIOLET }); face(b, 0, -11.05, PI, 24, 2, 12, 9, 3, { fw: .4 });
    for (const [x, z, w, d] of [[0, 7, 26, 1], [0, -11, 26, 1], [13, -2, 1, 18], [-13, -2, 1, 18]]) { const n = Math.round(Math.max(w, d) / 2.6); for (let i = 0; i < n; i++) stone().box(x + (w > d ? (i + .5) / n * w - w / 2 : 0), 14.8, z + (d > w ? (i + .5) / n * d - d / 2 : 0), 1.3, 1.6, 1.3); }
    lit(b, PINK, .85); line(b, [[-13.1, 13.9, -11.1], [13.1, 13.9, -11.1], [13.1, 13.9, 7.1], [-13.1, 13.9, 7.1]], .28, true); for (const x of [-13.1, 13.1]) for (const z of [-11.1, 7.1]) bar(b, [x, 0, z], [x, 14, z], .28);
    // gate
    black(b).ext(0, 0, 7.15, [[-3.4, 0], [3.4, 0], ...arc(0, 5.4, 3.4, 0, PI, 12)], .4); lit(b, [1, .3, .04], .5).ext(0, 0, 7.42, [[-2.6, .2], [2.6, .2], ...arc(0, 5.2, 2.6, 0, PI, 12)], .1); black(b); for (let i = -2; i <= 2; i++) b.box(i * 1.0, 3.8, 7.55, .22, 7.4, .1); for (let i = 1; i < 6; i++) b.box(0, i * 1.25, 7.55, 5.1, .2, .1);
    chase(b, [[-3.7, .5, 7.6], ...arc(0, 5.4, 3.7, PI, 0, 12).map(p => [p[0], p[1], 7.6]), [3.7, .5, 7.6]], .9, .26);
    const turret = (x, z, r, h, lean, fwd, col, hat) => { let y = 0, px = x, pz = z; const n = 4; for (let i = 0; i < n; i++) { const t1 = (i + 1) / n, nx = x + lean * t1 * t1 * h * .2 + Math.sin(i * 2.6 + x) * .7, nz = z + fwd * t1 * t1 * h * .2, ny = h * t1, rr = r * (1 - i * .07), rz = -Math.atan2(nx - px, ny - y), rx = Math.atan2(nz - pz, ny - y);
          b.push((px + nx) / 2, (y + ny) / 2, (pz + nz) / 2, rx, 0, rz); const len = Math.hypot(nx - px, ny - y, nz - pz) + .4; stone().cyl(0, 0, 0, rr * .94, rr, len, { seg: 14 }); ring(b, 0, 0, rr * 1.01, -len / 2 + .8, len / 2 - .8, 8, 2, { fw: .34, fh: .5, col }); lit(b, col, .85).tor(0, len / 2 - .1, 0, rr * 1.04, .24, { rx: H, seg: 20, tube: 4 }); b.pop(); px = nx; pz = nz; y = ny; }
        const R = r * .8; stone().cyl(px, y + .5, pz, R * 1.35, R, 1.2, { seg: 14 }); chase(b, circle(px, y + 1.2, pz, R * 1.4, 14), 1.4, .26, WARM, true);
        const tipx = px + lean * hat * .45, tipy = y + 1 + hat, mid = [px + lean * hat * .08, y + 1 + hat * .55, pz]; mat(b, col, .5, .3, .2); b.tube([[px, y + 1, pz], mid, [tipx, tipy, pz]], .2, { sides: 4, seg: 8 });
        b.push(px, y + 1, pz, 0, 0, -lean * .18); dark(b).cone(0, hat * .34, 0, R * 1.3, hat * .68, { seg: 12 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; lit(b, col, .9); bar(b, [Math.sin(a) * R * 1.32, 0, Math.cos(a) * R * 1.32], [0, hat * .68, 0], .2); } b.pop();
        lit(b, WHITE, .95); bulb(b, tipx, tipy, pz, .65); lit(b, col, .8).ext(tipx + 1.3, tipy - .5, pz, [[-1.3, .7], [1.6, 0], [-1.3, -.7]], .1); };
    turret(0, -5, 4.2, 34, .25, 0, CYAN, 12); turret(-11.5, 6.5, 3, 24, -.55, .2, PINK, 9); turret(11.5, 6.5, 2.8, 20, .6, .25, GOLDL, 10); turret(-11, -11, 2.6, 28, -.3, -.2, VIOLET, 9); turret(11, -10, 3, 30, .45, -.15, GREEN, 8);
    sign(b, 'CASTLE', 0, 11.6, 7.6, .28, GOLDL);
  }, 0.91),

  // a tower with a rollercoaster tied through it
  loop: L('coaster tower', b => {
    glass(b).box(0, 24, -4, 10, 48, 10, { bev: .5 }); for (const [x, z, ry] of [[0, 1.08, 0], [0, -9.08, PI], [5.08, -4, H], [-5.08, -4, -H]]) face(b, x, z, ry, 9, 3, 46, 4, 18, { fw: .75 });
    lit(b, CYAN, .8); for (const x of [-5.1, 5.1]) for (const z of [-9.1, 1.1]) bar(b, [x, 0, z], [x, 49, z], .36); for (const y of [12, 24, 36, 48]) line(b, [[-5.1, y, -9.1], [5.1, y, -9.1], [5.1, y, 1.1], [-5.1, y, 1.1]], .26, true);
    steel(b).cyl(0, 50, -4, 7, 5.5, 3, { seg: 24 }); ring(b, 0, -4, 6.6, 49, 51.2, 24, 1, { fw: .8, fh: .8 }); b.cyl(0, 55, -4, .25, .7, 8, { seg: 8 }); lit(b, RED, 1).sph(0, 59.4, -4, .9, .9, .9, { seg: 8, rows: 6 }); chase(b, circle(0, 51.8, -4, 7.1, 24), 1.8, .3, WARM, true);
    // the track: a climbing loop seen from the flank, through the tower
    const P = []; const push = (x, y, z) => P.push([x, y, z]);
    push(13, 3, 20); push(13, 6, 10); push(8, 12, -1); push(2, 20, -5);
    for (let i = 0; i <= 12; i++) { const a = -H + i / 12 * TAU; push(-10 + i * 1.6, 30 + Math.sin(a) * 13, -4 + Math.cos(a) * 14); }
    push(13, 14, -16); push(2, 9, -21); push(-12, 7, -15); push(-14, 4, 2); push(-8, 8, 15); push(3, 5, 21);
    const c = new THREE.CatmullRomCurve3(P.map(p => new V(...p)), true, 'centripetal'), N = 82, A = [], B = [], C = [];
    for (let i = 0; i < N; i++) { const t = i / N, p = c.getPointAt(t), d = c.getTangentAt(t), s = new V().crossVectors(d, new V(0, 1, 0)); if (s.lengthSq() < .02) s.set(1, 0, 0); s.normalize(); A.push([p.x + s.x * .9, p.y, p.z + s.z * .9]); B.push([p.x - s.x * .9, p.y, p.z - s.z * .9]); C.push([p.x, p.y - .8, p.z]); }
    gilt(b); line(b, A, .3, true); line(b, B, .3, true); lit(b, PINK, .8); line(b, C, .34, true);
    for (let i = 0; i < N; i += 3) { steel(b); bar(b, A[i], C[i], .14); bar(b, B[i], C[i], .14); bar(b, A[i], B[i], .14); if (i % 9 === 0) { if (Math.abs(C[i][0]) > 6 || C[i][2] > 3 || C[i][2] < -11) { bar(b, [C[i][0], 0, C[i][2]], C[i], .34); } } if (i % 6 === 0) { lit(b, WHITE, .9); bulb(b, A[i][0], A[i][1] + .3, A[i][2], .25); } }
    for (let k = 0; k < 5; k++) { const i = 15 + k * 2, p = c.getPointAt(i / N), d = c.getTangentAt(i / N), q = new THREE.Quaternion().setFromUnitVectors(new V(0, 0, 1), d), e = new THREE.Euler().setFromQuaternion(q); b.push(p.x, p.y + .9, p.z, e.x, e.y, e.z); lit(b, RED, .55).box(0, 0, 0, 2, 1.4, 2.2, { bev: .5 }); lit(b, WHITE, .9); quad(b, 0, .1, 1.13, 1.2, .5); black(b); for (const x of [-.45, .45]) { b.sph(x, 1.1, -.2, .38, .42, .38, { seg: 6, rows: 4 }); bar(b, [x, 1.3, -.2], [x * 2.4, 2.4, 0], .18); } b.pop(); }
    concrete(b).box(0, 1, 0, 30, 2, 40, { bev: .4 }); chase(b, [[-15, 2.2, -20], [15, 2.2, -20], [15, 2.2, 20], [-15, 2.2, 20]], 2.2, .3, GOLDL, true); entrance(b, 0, 1.2, 8, PINK);
    for (const s of [1, -1]) sign(b, 'SCREAM', s * 15.3, 4.4, 4, .34, s > 0 ? PINK : CYAN, s * H);
  }, 0.98),

  // the hotel that is rearing up at you
  cobrahotel: L('cobra hotel', b => {
    concrete(b).cyl(0, 1.5, -2, 14.5, 15.5, 3, { seg: 32 }); chase(b, circle(0, 3.2, -2, 14.8, 48), 2, .3, GOLDL, true);
    const scale = [.030, .13, .055], belly = [.50, .32, .07];
    // coils
    for (const [y, R, r, z] of [[5.6, 10.4, 3.2, -2], [10.4, 8.0, 2.8, -3]]) { mat(b, scale, .4, .35); b.tor(0, y, z, R, r, { rx: H, seg: 32, tube: 9 }); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; pane(b, Math.sin(a) * (R + r + .02), y, z + Math.cos(a) * (R + r + .02), 1.1, 1.2, { ry: a }, i + y); } lit(b, GOLDL, .6).tor(0, y + r * .95, z, R, .2, { rx: H, seg: 48, tube: 3 }); }
    // the body and the hood, as stacked floors: [y, z, half width, half depth]
    const S = [[10, -8.5, 4.2, 4], [16, -8, 4.4, 4.2], [22, -4, 4.6, 4], [28, -2.4, 6.2, 3.4], [33, -2, 10.6, 2.8], [38, -1.6, 12.4, 2.6], [43, -1, 9.6, 2.8], [47, .4, 5.4, 3.4], [50, 2.4, 3.8, 3.6]];
    const n = 24, ringAt = ([y, z, w, d]) => Array.from({ length: n }, (_, k) => { const a = k / n * TAU; return [Math.sin(a) * w, y, z + Math.cos(a) * d]; });
    const tris = v => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); put(b, g, 0, 0, 0); };
    for (let i = 0; i < S.length - 1; i++) { const A = ringAt(S[i]), B = ringAt(S[i + 1]); for (let k = 0; k < n; k++) { const j = (k + 1) % n, front = k < 3 || k >= n - 3; if (front) mat(b, belly, .35, .5, i % 2 ? .12 : .2); else mat(b, scale, .4, .35, (i + k) % 2 ? .03 : .08); tris([A[k], A[j], B[j], A[k], B[j], B[k]]); } }
    // lit floors across the belly, scale windows elsewhere
    for (let i = 0; i < S.length - 1; i++) for (let f = 0; f < 3; f++) { const t = (f + .5) / 3, s = S[i].map((v, c) => v + (S[i + 1][c] - v) * t), R = ringAt([s[0], s[1], s[2] * 1.015, s[3] * 1.03]);
      lit(b, WARM, .6); line(b, [R[n - 3], R[n - 2], R[n - 1], R[0], R[1], R[2], R[3]], .28);
      for (let k = 4; k < n - 3; k++) { if ((k + f) % 2) continue; const p = R[k], q = R[k + 1]; pane(b, (p[0] + q[0]) / 2, p[1], (p[2] + q[2]) / 2, Math.hypot(q[0] - p[0], q[2] - p[2]) * .7, .9, { ry: Math.atan2(-(q[2] - p[2]), q[0] - p[0]) }, k + f * 31 + i); } }
    for (const k of [6, 18]) { lit(b, GREEN, .85); line(b, S.map(s => { const p = ringAt(s)[k]; return [p[0] * 1.03, p[1], p[2]]; }), .45); }
    // spectacle marks on the back of the hood
    for (const s of [1, -1]) { lit(b, GOLDL, .7).tor(s * 4.4, 38, -4.6, 2.4, .5, { seg: 24, tube: 4 }); }
    // head
    mat(b, scale, .4, .35, .06).sph(0, 51.5, 3.6, 5.4, 3.4, 6.2, { seg: 24, rows: 14 }); mat(b, belly, .35, .5, .15).sph(0, 49.2, 4.6, 4.2, 1.6, 5.4, { seg: 20, rows: 10 });
    lit(b, RED, .7).sph(0, 49.6, 8.6, 2.6, .7, 1.6, { seg: 12, rows: 6 });
    for (const s of [1, -1]) { lit(b, [1, .62, .02], .95).sph(s * 3.1, 52.8, 7.7, 1.25, .95, .7, { seg: 12, rows: 8, ry: s * .5 }); black(b).box(s * 3.35, 52.8, 8.4, .34, 1.5, .2, { ry: s * .5 }); mat(b, scale, .4, .35, .1).box(s * 3.1, 54.1, 7.3, 3.4, .7, 1.6, { rz: -s * .3, ry: s * .4, bev: .3 });
      white(b).cone(s * 1.8, 48.6, 8.8, .45, 2.6, { seg: 8, rx: PI }); }
    lit(b, PINK, .9); b.tube([[0, 49.2, 9], [0, 47.6, 11.4], [0, 46.6, 12.4]], .32, { sides: 5, seg: 8 }); for (const s of [1, -1]) bar(b, [0, 46.6, 12.4], [s * 1.3, 46.2, 14], .34);
    mat(b, scale, .4, .35, .1); b.tube([[10, 4, 4], [13.5, 3.5, 9], [9, 3.5, 13], [3, 4, 14.5]], 1.1, { sides: 8, seg: 16 }); b.tube([[3, 4, 14.5], [0, 6, 14.5], [-2, 7.6, 13]], .6, { sides: 7, seg: 8 });
    entrance(b, 0, 12.4, 9, GREEN); sign(b, 'VENOM', 0, 6.8, 13.4, .3, GREEN);
  }),

  // the whole front is one feather fan
  plume: L('feather palace', b => {
    concrete(b).box(0, 2, -3, 32, 4, 20); wine(b).box(0, 10, -5, 28, 12, 14, { bev: .5 }); for (const s of [1, -1]) face(b, s * 14.05, -5, s * H, 13, 5, 15, 7, 3); face(b, 0, -12.05, PI, 26, 5, 15, 13, 3); face(b, 0, 2.05, 0, 27, 5, 9, 14, 1);
    const cy = 14, cols = [[.55, .02, .16], [.62, .48, .40], [.24, .008, .30]];
    // feathers: fins with a lit quill and barbs
    const feather = (a, len, z, col, w) => { b.push(0, cy, z, 0, 0, -a); mat(b, col, .6, .2, .2).ext(0, 0, 0, [[-.4, 3], [.4, 3], [w * .55, len * .5], [w, len * .74], [w * .92, len * .9], [w * .45, len * .98], [0, len * 1.02], [-w * .45, len * .98], [-w * .92, len * .9], [-w, len * .74], [-w * .55, len * .5]], .9);
      for (const f of [.52, -.52]) { lit(b, WARM, .7); bar(b, [0, 3, f], [0, len * .98, f], .26); lit(b, col, .65); for (let i = 0; i < 4; i++) { const y = len * (.44 + i * .13), x = w * (.45 + Math.min(.45, i * .22)); for (const s of [1, -1]) bar(b, [0, y - 1.3, f], [s * x * (i > 2 ? .7 : 1), y + .7, f], .2); }
        lit(b, i2c(a), .85); put(b, new THREE.CircleGeometry(1, 12), 0, len * .82, f * 1.3, { sx: w * .42, sy: w * .55, ry: f < 0 ? PI : 0 }); lit(b, WHITE, .9); put(b, new THREE.CircleGeometry(1, 8), 0, len * .82, f * 1.45, { sx: w * .18, sy: w * .24, ry: f < 0 ? PI : 0 }); }
      lit(b, WHITE, .95); bulb(b, 0, len * 1.04, 0, .5); b.pop(); };
    for (let i = 0; i < 11; i++) { const a = -1.32 + i * .264; feather(a, 30 - Math.abs(i - 5) * 2.1, -4.4 - Math.abs(i - 5) * .12, cols[i % 2 ? 1 : 0], 3.3); }
    for (let i = 0; i < 8; i++) { const a = -1.1 + i * .314; feather(a, 18 - Math.abs(i - 3.5) * .8, -1.6, cols[2], 2.5); }
    // a smaller fan on each flank, so the side that faces the road is not a blank wall
    for (const s of [1, -1]) { b.push(s * 14.3, 15, -5, 0, s * H, 0); for (let i = 0; i < 5; i++) { b.push(0, 0, i * .03, 0, 0, (i - 2) * .5); const len = 13 - Math.abs(i - 2) * 1.5; mat(b, cols[i % 2], .6, .2, .22).ext(0, 0, 0, [[-.3, 0], [.3, 0], [1.6, len * .68], [1.2, len * .9], [0, len], [-1.2, len * .9], [-1.6, len * .68]], .4); lit(b, WARM, .75); bar(b, [0, .5, .35], [0, len * .96, .35], .2); lit(b, i % 2 ? CYAN : GOLDL, .85); put(b, new THREE.CircleGeometry(.6, 10), 0, len * .78, .45); b.pop(); } chase(b, arc(0, 0, 2.8, 0, PI, 8).map(p => [p[0], p[1], .7]), 1.1, .26, PINK); b.pop(); }
    // the jewelled hub
    gilt(b).ext(0, cy, .4, [[-9, 0], [9, 0], ...arc(0, 0, 9, 0, PI, 18).slice(1, -1)], 2.4);
    for (const [r, col] of [[8.6, WARM], [6.4, PINK], [4.2, CYAN]]) chase(b, arc(0, cy, r, .05, PI - .05, 16).map(p => [p[0], p[1], 1.8]), 1.15, .32, col);
    lit(b, RED, .7).ext(0, cy + 2.8, 1.9, star(2.6, .5, 8), .6); lit(b, WHITE, .9).sph(0, cy + 2.8, 2.3, .9, .9, .5, { seg: 10, rows: 7 });
    sign(b, 'THE PLUME', 0, 11.6, 2.8, .36, PINK); chase(b, [[-16, 4.2, 7.1], [16, 4.2, 7.1]], 1.3, .28); for (const s of [1, -1]) chase(b, [[s * 16, 4.2, 7], [s * 16, 4.2, -13]], 1.6, .26);
    entrance(b, 0, 7, 14, PINK); for (const s of [1, -1]) for (let i = 0; i < 4; i++) { gilt(b).cyl(s * (8.5 + i * 2.1), 7, 2.6, .3, .4, 6, { seg: 6 }); lit(b, i % 2 ? CYAN : PINK, .85); bulb(b, s * (8.5 + i * 2.1), 10.4, 2.6, .6); }
  }, 0.84),

  // a house of cards, four storeys, leaning
  cards: L('card house', b => {
    const card = (x0, y0, x1, y1, z, i) => { const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), a = -Math.atan2(dx, dy); b.push((x0 + x1) / 2, (y0 + y1) / 2, z, 0, 0, a);
        const red = i % 2 === 0, T = .7, D = 7.6;
        mat(b, [.55, .52, .46], .6, 0, .14).box(0, 0, 0, T, len, D);
        for (const s of [1, -1]) { b.push(s * (T / 2 + .03), 0, 0, 0, s * H, 0); // the two broad faces
            if (s * dx < 0) { if (red) lit(b, [1, .02, .04], .55); else mat(b, [.01, .01, .016], .35); const u = len * .13, pts = i % 4 < 2 ? [[0, u * 1.3], [u, 0], [0, -u * 1.3], [-u, 0]] : [[0, u * 1.25], [u * .5, u * .65], [u * .95, 0], [u * .85, -u * .6], [u * .25, -u * .55], [u * .5, -u * 1.15], [-u * .5, -u * 1.15], [-u * .25, -u * .55], [-u * .85, -u * .6], [-u * .95, 0], [-u * .5, u * .65]];
              b.ext(0, 0, 0, pts, .08); b.glyph('AKQJ'[i % 4], -D * .33, len * .36, .06, len * .016, { d: .08 }); lit(b, red ? RED : BLUE, .5); quad(b, D * .33, -len * .36, .06, 1.1, 1.1, { rz: PI / 4 }); }
            else { mat(b, [.22, .006, .025], .5, 0, .2); quad(b, 0, 0, 0, D * .86, len * .9); for (let r = -4; r <= 4; r++) for (let c = -2; c <= 2; c++) if ((r + c) % 2 === 0) { lit(b, GOLDL, .55); quad(b, c * D * .17, r * len * .095, .04, .5, .5, { rz: PI / 4 }); } }
            b.pop(); }
        for (const z2 of [D / 2 + .05, -D / 2 - .05]) { lit(b, red ? PINK : CYAN, .85); bar(b, [0, -len / 2, z2], [0, len / 2, z2], .3); }
        lit(b, red ? PINK : CYAN, .85); for (const y of [-len / 2, len / 2]) bar(b, [0, y, -D / 2], [0, y, D / 2], .24);
        b.pop(); };
    const sh = y => Math.pow(y / 40, 2) * 4.5; let k = 0; const w = 8.2, h = 9.6;
    concrete(b).box(1, .8, 0, 34, 1.6, 20, { bev: .4 });
    for (let level = 0; level < 4; level++) { const n = 4 - level, y = 1.6 + level * (h + .6), x0 = -n * w / 2;
      for (let i = 0; i < n; i++) { const x = x0 + i * w, z = (hsh(level, i) - .5) * .9; card(x + .5 + sh(y), y, x + w / 2 - .1 + sh(y + h), y + h, z, k++); card(x + w - .5 + sh(y), y, x + w / 2 + .1 + sh(y + h), y + h, z, k++); }
      if (level < 3) for (let i = 0; i < n - 1; i++) { const x = x0 + w / 2 + i * w + sh(y + h); b.push(x + w / 2, y + h + .3, 0); mat(b, [.55, .52, .46], .6, 0, .14).box(0, 0, 0, w * .97, .55, 7.6, { bev: .2 }); for (const z of [3.85, -3.85]) { lit(b, WARM, .8); bar(b, [-w * .48, 0, z], [w * .48, 0, z], .24); } chase(b, [[-w * .44, -.5, 3.9], [w * .44, -.5, 3.9]], 1.1, .2); chase(b, [[-w * .44, -.5, -3.9], [w * .44, -.5, -3.9]], 1.4, .2); b.pop(); } }
    // one card already going
    card(13.5, 30, 17, 39, 3.5, 3); for (let i = 0; i < 3; i++) { lit(b, WHITE, .6); bar(b, [12 + i, 27 - i, 3.5], [14 + i, 31 - i * 1.6, 3.5], .2); }
    lit(b, GOLDL, .9).ext(sh(41), 44, 0, star(2.6), .8); chase(b, [[-16, 1.8, 10], [18, 1.8, 10], [18, 1.8, -10], [-16, 1.8, -10]], 1.8, .28, WARM, true);
    sign(b, 'FOLD', 0, 3.6, 10.4, .34, PINK);
  }, 0.98),

  // one boot, seventy rooms
  boot: L('boot hotel', b => {
    const hide = [.14, .052, .018];
    // side profile in (z, y): toe towards +z
    const prof = [[-9, 2], [-9, 8], [-7.5, 15], [-8.5, 27], [-10, 39], [-6, 36.5], [-1, 40.5], [4, 36.5], [8, 39], [6.4, 27], [5.6, 17], [8, 12.5], [14, 10], [19.5, 7.6], [21.5, 5], [21, 2.6], [8, 2.2], [3, 4.2], [-1, 2]];
    const side = (x, pts, th, o) => b.ext(x, 0, 0, pts.map(p => [-p[0], p[1]]), th, { ...o, ry: H });
    mat(b, hide, .42); side(0, prof, 11, { bev: .9, bseg: 2 });
    mat(b, [.035, .018, .01], .7); side(0, [[-9.8, 0], [-3.8, 0], [-4.2, 2.2], [-9.8, 2.2]], 12.4, { bev: .3 }); side(0, [[2.6, 4.2], [8, 1.2], [20.5, 1.2], [22.3, 2.4], [22, 3], [8, 2.6], [3, 4.6]], 12.4, { bev: .3 });
    for (const s of [1, -1]) { const X = s * 6.55, P = pts => pts.map(p => [X, p[1], p[0]]);
      lit(b, GOLDL, .85); line(b, P(prof), .34, true);
      // tooled stitching as neon
      for (const [dy, col] of [[0, PINK], [3.4, CYAN]]) { lit(b, col, .85); line(b, P([[-8, 27 + dy], [-4, 30 + dy], [-1, 26.5 + dy], [2, 30 + dy], [5.5, 27 + dy]]), .34); }
      lit(b, CYAN, .8); line(b, P([[5.8, 13], [8.5, 8.6], [14, 7.4], [18, 5.6]]), .3); line(b, P([[-7.5, 14], [-3, 9], [-2.4, 5], [-7.6, 4]]), .3);
      lit(b, PINK, .9).ext(X, 33.6, -1, star(2.2), .25, { ry: H });
      // windows up the shaft and into the foot
      for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) pane(b, X, 8.4 + j * 2.9, -5.6 + i * 2.5, 1.3, 1.7, { ry: s * H }, i + j * 5 + s);
      for (let i = 0; i < 5; i++) pane(b, X, 5, 7.5 + i * 2.4, 1.3, 1.6, { ry: s * H }, i * 3 + s); }
    for (let j = 0; j < 7; j++) face(b, 0, -9.0 - 0.9 - Math.max(0, j - 4) * .7, PI, 8, 6 + j * 4.4, 8.6 + j * 4.4, 4, 1);
    for (let j = 0; j < 5; j++) face(b, 0, 7.0 + Math.abs(j - 1) * .25 + Math.max(0, j - 2) * .65, 0, 8, 17 + j * 4, 19.6 + j * 4, 4, 1);
    // the dark mouth of the boot, pull straps, the spur
    black(b); side(0, [[-7, 38], [-1, 39.6], [5, 37.8], [-1, 36]], 9.4); mat(b, hide, .42); for (const s of [1, -1]) b.tor(s * 3.6, 39.4, -1, 2.0, .45, { ry: H, arc: PI, seg: 14, tube: 5 });
    steel(b); for (const s of [1, -1]) bar(b, [s * 6.3, 7, -9], [s * 5, 4.6, -15.5], .9); bar(b, [-5, 4.6, -15.5], [5, 4.6, -15.5], .9);
    b.push(0, 4.6, -17.4, 0, H, 0); lit(b, GOLDL, .6).ext(0, 0, 0, star(4, .42, 9), .9); steel(b).cyl(0, 0, 0, 1, 1, 1.3, { rx: H, seg: 12 }); chase(b, circle(0, 0, 0, 3.7, 18).map(p => [p[0], p[2], .7]), 1.3, .28, WHITE, true); b.pop();
    concrete(b).box(0, .2, 3, 20, .4, 40); chase(b, [[-10, .6, -17], [10, .6, -17], [10, .6, 23], [-10, .6, 23]], 2.2, .3, WARM, true);
    for (const s of [1, -1]) sign(b, 'GIDDY UP', s * 9.4, 2.6, 4, .3, s > 0 ? GOLDL : PINK, s * H);
    entrance(b, 6.6, 14, 6, RED, H); entrance(b, -6.6, 14, 6, RED, -H);
  }, 0.98),

  // open all night. no refunds
  chapel: L('wedding chapel', b => {
    const stucco = () => b.mat(.34, .30, .29, .9);
    stucco().box(0, 5, -4, 20, 10, 22); b.ext(0, 10, -4, [[-10, 0], [10, 0], [0, 8]], 22); wine(b); for (const s of [1, -1]) b.box(s * 5.4, 14.2, -4, 13.6, .7, 23.4, { rz: -s * .675 });
    for (const s of [1, -1]) { for (let i = 0; i < 5; i++) { const z = -12.5 + i * 4.3; lit(b, i % 2 ? PINK : VIOLET, .6).ext(s * 10.06, 2.4, z, [[-1.2, 0], [1.2, 0], ...arc(0, 3.6, 1.2, 0, PI, 8)], .12, { ry: H }); gilt(b); bar(b, [s * 10.2, 2.4, z], [s * 10.2, 7.2, z], .18); bar(b, [s * 10.2, 4.6, z - 1.2], [s * 10.2, 4.6, z + 1.2], .18); }
      lit(b, PINK, .85); line(b, [[s * 11.6, 10, -15.8], [0, 19, -15.8], [0, 19, 7.8], [s * 11.6, 10, 7.8]], .3, true); chase(b, [[s * 11.6, 9.6, 7.9], [s * 11.6, 9.6, -15.6]], 1.5, .24); }
    // steeple
    stucco().box(0, 19.5, 3, 5.6, 9, 5.6); face(b, 0, 5.85, 0, 4.4, 17, 23, 2, 2); for (const s of [1, -1]) face(b, s * 2.85, 3, s * H, 4.4, 17, 23, 2, 2); wine(b).cone(0, 29, 3, 4.3, 10, { seg: 4, ry: PI / 4 }); for (const x of [-3, 3]) for (const z of [0, 6]) { lit(b, WHITE, .75); bar(b, [x, 24, z], [0, 34, 3], .26); }
    gilt(b); bar(b, [0, 34, 3], [0, 37, 3], .4); lit(b, PINK, 1).sph(0, 37.6, 3, .9, .9, .9, { seg: 8, rows: 6 });
    // the heart, taller than the building
    const heart = k => Array.from({ length: 40 }, (_, i) => { const t = i / 40 * TAU; return [16 * Math.pow(Math.sin(t), 3) * k, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k]; });
    steel(b); for (const s of [1, -1]) bar(b, [s * 5.5, 0, 12], [s * 3, 15, 10.6], .9);
    const hy = 20.5; wine(b).ext(0, hy, 10.4, heart(.86), 1.6, { bev: .4 }); lit(b, [1, .02, .12], .42).ext(0, hy, 11.45, heart(.74), .12); lit(b, [1, .02, .12], .42).ext(0, hy, 9.35, heart(.74), .12);
    for (const z of [11.7, 9.1]) for (const [k, col, t] of [[.88, PINK, .42], [.66, WHITE, .24]]) { lit(b, col, .95); line(b, heart(k).map(p => [p[0], p[1] + hy, z]), t, true); }
    chase(b, heart(.8).map(p => [p[0], p[1] + hy, 11.8]), 1.2, .28, WARM, true); chase(b, heart(.8).map(p => [p[0], p[1] + hy, 9]), 1.6, .28, WARM, true);
    sign(b, 'I DO', 0, 22.4, 11.9, .42, WHITE); sign(b, '24 HRS', 0, 17.6, 11.9, .26, CYAN); gilt(b); bar(b, [-13.5, hy - 6, 12], [13.5, hy + 8, 12], .45); lit(b, GOLDL, .8).cone(14.4, hy + 8.5, 12, 1.1, 2.4, { seg: 4, rz: -H - 0 + .48 });
    entrance(b, 0, 7.1, 9, PINK); for (const s of [1, -1]) { sign(b, 'CHAPEL', s * 12.2, 3.2, -4, .34, PINK, s * H); stucco(); for (let i = 0; i < 4; i++) { white(b).box(s * (6 + i * 1.6), .8, 9.5, .2, 1.6, .2); } white(b); bar(b, [s * 6, 1.3, 9.5], [s * 10.8, 1.3, 9.5], .16); }
  }),

  // somebody shook it first
  bubbly: L('champagne tower', b => {
    concrete(b).cyl(0, 1.2, 0, 15.5, 16.5, 2.4, { seg: 36 }); chase(b, circle(0, 2.6, 0, 15.8, 36), 2.8, .3, GOLDL, true);
    b.mat(.008, .060, .026, .12, .45, .07).lathe(0, 2.4, 0, [[0, 0], [7.4, 0], [7.9, 1], [7.9, 24], [7.2, 28], [4.6, 33], [3, 36], [2.7, 44], [2.7, 45]], { seg: 36 });
    gilt(b).lathe(0, 2.4, 0, [[2.8, 37.5], [2.85, 44.6], [3.4, 45], [3.4, 46.2], [2.9, 46.6], [0, 46.6]], { seg: 28 });
    ring(b, 0, 0, 8.0, 4, 11, 24, 3, { fw: .5, col: GOLDL }); ring(b, 0, 0, 8.0, 22, 25.8, 24, 2, { fw: .5, col: GOLDL });
    mat(b, [.60, .50, .30], .6, 0, .22).cyl(0, 18.6, 0, 8.05, 8.05, 10, { seg: 36, open: true }); lit(b, GOLDL, .85); for (const y of [13.6, 23.6]) b.tor(0, y, 0, 8.15, .26, { rx: H, seg: 48, tube: 4 });
    for (const [ry, t, q, col] of [[0, 'BRUT', .48, [1, .02, .06]], [H, '2 AM', .42, [1, .02, .06]], [-H, '2 AM', .42, [1, .02, .06]], [PI, 'BRUT', .4, [1, .02, .06]]]) { b.push(0, 0, 0, 0, ry, 0); mat(b, [.08, .006, .012], .5).box(0, 19, 8.05, 11.4, 6, .5); lit(b, col, .85).glyph(t, 0, 19.4, 8.45, q, { d: .2 }); lit(b, GOLDL, .7).ext(0, 16.6, 8.4, star(.8), .2); b.pop(); }
    lit(b, [.15, 1, .45], .65); for (let i = 0; i < 4; i++) { const a = i * H + H / 2; line(b, [[7.95, 3], [7.95, 26], [7.3, 30], [4.7, 35.2], [3.1, 38.3], [2.85, 39.5]].map(([r, y]) => [Math.sin(a) * r, y, Math.cos(a) * r]), .24); }
    // the cork, gone, and what came after it
    mat(b, [.34, .18, .06], .9).lathe(5.5, 57.4, -1, [[0, 0], [1.5, 0], [1.4, 2], [2.1, 2.4], [2.1, 3.4], [0, 3.8]], { seg: 14, rz: -.6 });
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + .15, R = 9.5 + (i % 3) * 2.2, top = 54 + (i % 2) * 3.2, col = i % 3 ? GOLDL : WHITE, P = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
      const path = [P(1.6, 48.8), P(R * .34, top), P(R * .72, top - 3.5), P(R, top - 13), P(R * 1.1, top - 27), P(R * 1.14, 3)]; lit(b, col, .7); b.tube(path.slice(0, 5), .3, { sides: 4, seg: 22 });
      lit(b, col, .95); for (let k = 0; k < 6; k++) { const t = k / 6, y = (top - 27) * (1 - t) + 3 * t; bulb(b, ...P(R * (1.1 + .04 * t), y), .45 - k * .02); } for (let k = 0; k < 4; k++) bulb(b, ...P(R * (.5 + hsh(i, k) * .7), top - 4 - hsh(k, i) * 16), .3 + hsh(i, k, 2) * .25); }
    lit(b, WHITE, .9); for (let i = 0; i < 12; i++) { const a = hsh(i, 8) * TAU, r = hsh(i, 9) * 3.4; bulb(b, Math.sin(a) * r, 49.5 + hsh(i, 10) * 6, Math.cos(a) * r, .35 + hsh(i, 11) * .45); }
    // a pool of it, and two glasses waiting
    lit(b, [1, .55, .08], .4).tor(0, 2.55, 0, 12.6, 1.7, { rx: H, seg: 56, tube: 4, sz: .1 });
    for (const s of [1, -1]) { b.mat(.20, .22, .24, .1, .7); b.cyl(s * 12.5, 4.4, 9, .2, .2, 4, { seg: 8 }); b.cyl(s * 12.5, 2.5, 9, 1.4, 1.5, .25, { seg: 16 }); lit(b, GOLDL, .55).cyl(s * 12.5, 8.6, 9, 1.7, .5, 4.6, { seg: 16 }); lit(b, WHITE, .9).tor(s * 12.5, 11, 9, 1.75, .14, { rx: H, seg: 20, tube: 3 }); }
    entrance(b, 0, 8.6, 8, GOLDL);
  }),
};

function i2c(a) { return Math.abs(a) > .7 ? CYAN : GOLDL; }

// measured footprints [x, y, z]: the world uses them to set each one back from the road
const SIZE = { slots: [31, 57, 22], dicehotel: [34, 45, 33], wheel: [34, 48, 33], martinitower: [32, 61, 32], volcano: [32, 32, 35], galleon: [34, 38, 44], castle: [34, 44, 24], loop: [31, 60, 44], cobrahotel: [31, 55, 34], plume: [34, 39, 21], cards: [34, 46, 21], boot: [21, 42, 44], chapel: [30, 39, 30], bubbly: [33, 62, 33] };
for (const k in SIZE) THINGS[k].size = SIZE[k];
