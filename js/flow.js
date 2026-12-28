// The director. Decides what the next minute of the night feels like, in time with the music, and lays traffic so that there is ALWAYS a way through.
//
//   groove ->  build ->  DROP ->  break ->  groove ...        (8-bar phrases, on the DJ's clock)
//
// Fairness is arithmetic, not luck. All flowing traffic shares one speed, so in the traffic's own frame (coordinate u) every pattern is rigid,
// no matter how fast you drive. Rows are spaced in SECONDS at your fastest possible closing speed: time to see it, time to move, time to spare.
// While it lays cars it also lays the safe line between them, and that line is lit: follow the lights and you are always fine.
//
// Next to the safe line there is nearly always a red one. Red is never safe and always possible: past a car with a hand's width to spare, or between two of them.
//   lean   one light tight against a car          split  one light between two cars, about 40 cm of air on each side
//   run    a whole idea of them joined by a painted red line. Take every one and it pays again
// How hard: sk follows you (up with every clean row, faster on a streak, down hard on a crash), esc is how far into the night you are and how often you asked for one more.
import { DJ } from './audio.js';
const R = Math.random, rr = (a, b) => a + R() * (b - a), pick = a => a[R() * a.length | 0], cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const LANES = [-5.4, -1.8, 1.8, 5.4];
const NEXT = { g1: 'g2', g2: 'bu', bu: 'd1', d1: 'd2', d2: 'br', br: 'g1' };
export const BOOST = 24;
const RED = { g1: .62, g2: .74, bu: .84, br: .4 }, RUN = { g1: .34, g2: .46, bu: .60, br: 0 }, HARD = { gate: 1, slalom: 1, corridor: 1, pinch: 1 }, WD = { erga: 1.22, elf: .98 };
export const flow = {
  reds: [], gold: [], run: null, runN: 0, rx: 1.8, rounds: 0, bh: 0,
  get esc() { return cl((Math.max(0, this.cyc) + this.rounds * .6) / 6); },
  F: 0, VT: 26, genU: 0, nodes: [], lights: [], hype: 0, sk: .2, full: false, kind: 'g1', u: 0, cyc: 0, lane: 2, sparse: 0, hold: 0, pace: 1, li: 0, streak: 0, rows: [], last: '', fails: 0,
  reset(S, sk, pace) { this.pin = null; Object.assign(this, { F: 0, VT: 26, genU: S + 150, nodes: [{ u: S, x: 1.8 }, { u: S + 150, x: 1.8 }], lights: [], reds: [], gold: [], run: null, lr: null, tl: 2, rx: 1.8, rounds: 0, bh: 0, hype: 0, sk: sk ?? .2, full: false, kind: 'g1', u: 0, cyc: 0, lane: 2, sparse: 0, hold: 0, pace: pace || 1, li: 0, lu: S + 60, streak: 0, rows: [], last: '', fails: 0, dropQ: 0 }); },
  // ---- the arc of the night
  next(prev) { // called by the DJ a moment before a phrase ends
    if (prev === 'bu') { this.full = this.hype >= .999; if (this.full) { this.fails = 0; return 'd1'; } this.fails++; return 'g2'; }
    if (prev === 'g2' || prev === 'g1' || prev === 'd1' || prev === 'd2' || prev === 'br') return NEXT[prev]; return 'g1'; },
  at(t) { const p = DJ.cur(); if (!p) return 'g1'; let left = p.t1 - DJ.now(), k = p.kind; while (t > left) { t -= left; k = NEXT[k]; left = DJ.set.len; if (left < 1) break; } return k; },
  untilDrop() { const p = DJ.cur(); if (!p) return 99; const L = DJ.set.len, l = p.t1 - DJ.now(); return p.kind === 'bu' ? l : p.kind === 'g2' ? l + L : p.kind === 'g1' ? l + 2 * L : p.kind === 'br' ? l + 3 * L : 99; },
  heat: 0, speed(k = this.kind, u = this.u) { const s = this.sk, c = Math.min(6, this.cyc) * 1.5; return this.pace * (1 + (k[0] === 'd' ? 0 : .20) * this.heat) * (k === 'g1' ? mix(60, 71, s) + c : k === 'g2' ? mix(65, 77, s) + c : k === 'bu' ? mix(mix(68, 78, s), mix(82, 96, s), u ** 1.4) + c : k[0] === 'd' ? 126 + c : 52); },
  gap(k) { const s = this.sk; return k === 'g1' ? mix(1.62, 1.08, s) : k === 'g2' ? mix(1.48, .98, s) : k === 'bu' ? mix(1.34, .86, s) : 2.1; }, // seconds between decisions
  breath(k, t) { const p = DJ.cur(); if (!p) return 1; const L = DJ.set.len, u = (((DJ.now() - p.t0 + t) % L) + L) % L / L; return k === 'g1' ? 1.14 - .22 * u : k === 'g2' ? 1.10 - .10 * Math.sin(u * Math.PI * 1.5) - .10 * u : k === 'bu' ? 1.10 - .26 * u : 1.1; }, // a phrase breathes in: the rows close up toward its end
  // a road block stands still while the traffic (and the line with it) moves on. So the line is pinned to its gap: straight through it, eased in and out, and no car is left standing in the way
  pin: null,
  pinAt(u, x, T) { if (!this.pin) this.pin = { u, x }; this.pin.u = u; this.pin.x = x; for (const o of this.lights) if (o.u > u - 116 && o.u < u + 82) o.x = this.xAt(o.u); for (let i = this.reds.length - 1; i >= 0; i--) if (this.reds[i].u > u - 116 && this.reds[i].u < u + 82) this.reds.splice(i, 1);
    if (T) for (let i = T.length - 1; i >= 0; i--) { const c = T[i]; if (!c.flow || c.u < u - 120 || c.u > u + 86) continue; const h = c.l / 2 + 2.6; for (const q of [-h, 0, h]) if (Math.abs(this.xAt(c.u + q) - c.x) < c.w + 1.5) { T.splice(i, 1); break; } } },
  xAt(u) { const x = this.base(u), p = this.pin; if (!p) return x; const e = u < p.u - 52 ? p.u - 52 - u : u > p.u + 18 ? u - p.u - 18 : 0; if (e >= 62) return x; const k = 1 - e / 62; return x + (p.x - x) * k * k * (3 - 2 * k); },
  base(u) { const N = this.nodes; for (let i = N.length - 1; i > 0; i--) if (u >= N[i - 1].u) { const a = N[i - 1], b = N[i], t = cl((u - a.u) / Math.max(.01, b.u - a.u)); return a.x + (b.x - a.x) * t * t * (3 - 2 * t); } return N[0] ? N[0].x : 1.8; },
  // ---- laying a row: B blocked lanes, n the open lane the line goes through
  row(ctx, u, n, B, o = {}) { const L0 = this.lane, prev = this.rows.length ? this.rows[this.rows.length - 1] : { u: u - 60, half: 3 };
    // the vehicles first: the line may only move once the longest of them is really behind you. A bus is twice a car
    const C = []; for (const l of B) { if (l === n || l < 0 || l > 3) continue; const big = !!(o.big && R() < o.big); let k = big ? pick(['erga', 'elf']) : ctx.kind(); for (let q = 0; q < 4 && !big && k === 'erga' && o.sp < 1; q++) k = ctx.kind(); const tight = o.tight && Math.abs(l - n) === 1 ? Math.sign(n - l) * o.tight : 0; C.push({ l, k, big, w: WD[k] || .92, x: LANES[l] + rr(-.12, .12) + tight, st: o.stag ? rr(-o.stag, o.stag) : 0 }); }
    const half = C.reduce((m, c) => Math.max(m, (c.k === 'erga' ? 5.2 : c.k === 'elf' ? 3 : 2.65) + Math.abs(c.st)), 2.4) + 3; if (n !== L0) { const a = Math.min(prev.u + prev.half, u - half - 6), b = u - half - (o.late ? 0 : 1); this.nodes.push({ u: Math.max(a, b - this.Cm * .62 * Math.abs(n - L0)), x: LANES[L0] }, { u: b, x: LANES[n] }); } this.nodes.push({ u: u + half, x: LANES[n] }); this.lane = n;
    const lr = this.lr; if (lr && u - lr.u < this.Cm * 1.5 && Math.abs(lr.x - LANES[n]) > 4.7) { let bl = -1, bd = 9; for (let l = 0; l < 4; l++) { const d = Math.abs(LANES[l] - lr.x); if (d < bd) { bd = d; bl = l; } } const i = C.findIndex(c => c.l === bl); if (i >= 0 && bl !== n) C.splice(i, 1); } /* whoever took a red light far from the line always finds a lane open there */
    if (C.length && u > 330 && !this.sparse && (this.run || R() < (RED[this.gk] || .5))) this.dare(ctx, u, n, L0, C, (u - prev.u) / this.Cm);
    for (const c of C) ctx.car(c.k, c.x, u + c.st, c.big, c.nw ? { nw: 1 } : {}); this.rows.push({ u, n, half, B: B.length }); if (this.rows.length > 40) this.rows.shift(); },
  // ---- the red light of this row. Everything here is on top of a row that already has its safe way through
  dare(ctx, u, n, L0, C, t) { const at = l => C.find(c => c.l === l), from = this.run && this.run.n ? this.rx : LANES[L0], far = cl((t - .22) * 8.5, 1.4, 4.4), m = mix(.44, .34, Math.max(this.sk * .6, this.esc)); let best = null, bs = -1e9; const see = (x, sp, a, b, w) => { const d = Math.abs(x - from); if (d > far || Math.abs(x) > 7.1) return; const v = w + R() * .8 + (d > 1.1 ? .35 : 0); if (v > bs) { bs = v; best = { x, sp, a, b }; } };
    const wantSplit = R() < .22 + .30 * this.sk + .22 * this.esc; // the line has just been pushed out of lane L0 by a car: with a second one on the far side of that car there is a gap between the two, right where you already are
    if (wantSplit && n !== L0 && at(L0) && !WD[at(L0).k]) { const q = L0 + Math.sign(L0 - n); if (q >= 0 && q < 4 && !at(q)) { let k = ctx.kind(); if (!WD[k]) C.push({ l: q, k, big: false, w: .92, x: LANES[q], st: 0 }); } }
    for (let l = 0; l < 3; l++) { const a = at(l), b = at(l + 1); if (a && b && !WD[a.k] && !WD[b.k]) see(LANES[l] + 1.8, 1, a, b, wantSplit ? 1.6 : -.6); }
    for (const c of C) for (const d of [-1, 1]) { const o = c.l + d; if (o < 0 || o > 3 || at(o)) continue; see(c.x + d * (c.w + .98 + m), 0, c, null, o === n ? .5 : .15 + .3 * this.esc); }
    if (!best) return; if (best.sp) { const q = .92 + .98 + m; best.a.x = best.x - q; best.b.x = best.x + q; best.a.nw = best.b.nw = 1; best.a.st = rr(-.8, .8); best.b.st = best.a.st + rr(-1.1, 1.1); } else best.a.nw = 1;
    const r = { u: u + (best.sp ? best.a.st : best.a.st), x: best.x, red: 1, sp: best.sp, run: this.run }; if (this.run) { r.i = this.run.n++; } const L = this.reds; let i = L.length; while (i > 0 && L[i - 1].u > r.u) i--; L.splice(i, 0, r); this.rx = r.x; this.lr = r; },
  gen(ctx) { // ctx: P (you, in the traffic frame), S, v, C (closing now), kind(), car(kind,x,u)
    const C = Math.max(18, ctx.C), hor = 620; let guard = 0; this.genU = Math.max(this.genU, ctx.P + 60);
    while (this.genU < ctx.P + hor && guard++ < 24) { const eta = (this.genU - ctx.P) / C, k = this.at(eta), toDrop = this.untilDrop();
      if (this.hold) { this.genU = ctx.P + hor; break; } if (toDrop < 60 && eta > toDrop - .9 && this.kind[0] !== 'd') break; // leave the road beyond the drop empty: it is filled when the drop lands
      if (this.kind[0] === 'd') { const p = DJ.cur(), left = (p.kind === 'd1' ? DJ.set.len : 0) + p.t1 - DJ.now(); if (eta > left - 1.2) { if (eta < left + 2.4) { this.genU += C * .5; this.lane = 2; this.nodes.push({ u: this.genU, x: 1.8 }); continue; } } else if (this.full) { this.wall(ctx); continue; } }
      const kk = k[0] === 'd' ? 'g2' : k, v = this.speed(kk, .7), c = v - this.VTof(kk); this.gk = kk; this.Cm = c + BOOST * this.pace * mix(.42, 1, this.bh); const T = this.gap(kk) * (this.sparse ? 1.6 : this.breath(kk, eta)), D = Math.max(this.Cm * mix(.82, .72, this.sk) + 9, c * T); this.phrase(ctx, kk, D, c); } },
  VTof(k) { const v = this.speed(k, .6); return k[0] === 'd' ? v * .40 : k === 'br' ? v * .50 : v * .41; },
  phrase(ctx, k, D, c) { // one musical idea, 3 to 7 rows long
    const L = this.lane, up = L < 3, dn = L > 0, step = () => { const l = this.lane; return l === 0 ? 1 : l === 3 ? 2 : l + (R() < .5 ? -1 : 1); }, others = n => [0, 1, 2, 3].filter(l => l !== n), some = (n, m) => others(n).sort(() => R() - .5).slice(0, m);
    let bag = this.sparse ? ['hop'] : k === 'br' ? ['wander', 'wander', 'hop'] : k === 'bu' ? ['gate', 'slalom', 'corridor', 'gate', 'stairs', 'pinch'] : this.sk < .25 && this.cyc === 0 ? ['hop', 'hop', 'slalom', 'split'] : ['hop', 'slalom', 'stairs', 'gate', 'corridor', 'split', 'merge', 'pinch']; bag = bag.filter(b => b !== this.last || bag.length < 3); const id = this.last = pick(bag); let u = this.genU; if (!this.sparse && u > 900 && id !== 'merge' && id !== 'split' && R() < (RUN[k] || 0) + .2 * this.esc) this.run = { id: ++this.runN, n: 0, got: 0, miss: 0, done: 0 };
    const go = (n, B, o) => { this.row(ctx, u, n, B, o); u += D * (o?.sp || 1); };
    if (id === 'hop') for (let i = 0; i < 3; i++) { const n = step(); go(n, [this.lane, ...(R() < .35 + this.sk * .4 ? some(n, 1) : [])], { stag: 3 }); }
    else if (id === 'gate') for (let i = 0; i < 3; i++) { const n = step(); go(n, others(n), { stag: 2, tight: .35, big: .12, len: 6, sp: 1.12 }); }
    else if (id === 'slalom') { const a = this.lane, b = step(); for (let i = 0; i < 6; i++) { const n = i % 2 ? a : b; go(n, [this.lane, ...(R() < .4 ? others(n).filter(l => l !== this.lane && Math.abs(l - n) > 1).slice(0, 1) : [])], { sp: .92, stag: 1.5 }); } }
    else if (id === 'stairs') { const d = L < 2 ? 1 : -1; let n = L; for (let i = 0; i < 3 && n + d >= 0 && n + d <= 3; i++) { n += d; go(n, [n - d, ...(n - 2 * d >= 0 && n - 2 * d <= 3 ? [n - 2 * d] : [])], { stag: 2, sp: .95 }); } }
    else if (id === 'corridor') { const n = step(), B = [n - 1, n + 1].filter(l => l >= 0 && l < 4); go(n, others(n), { stag: 2, tight: .5, sp: .55 }); for (let i = 0; i < 4 + this.sk * 3; i++) go(n, B, { stag: 2.5, tight: .62, big: .25, len: 9, sp: .52 }); u += D * .4; }
    else if (id === 'split') { const n = L < 2 ? 0 : 3; if (Math.abs(n - L) > 1) go(step(), [this.lane], {}); go(n, [1, 2], { big: .5, len: 11, stag: 1, sp: 1.15 }); go(n, [n ? 2 : 1], { sp: .8 }); }
    else if (id === 'pinch') { const n = step(); go(n, others(n), { stag: 1, tight: .55, sp: .8 }); go(n, [n - 1, n + 1].filter(l => l >= 0 && l < 4), { tight: .6, sp: 1.05 }); const m = step(); go(m, [this.lane], {}); }
    else if (id === 'merge') { const n = step(), a = this.lane; this.row(ctx, u, n, [], {}); const from = [a - 1, a + 1].find(l => l >= 0 && l < 4 && l !== n) ?? a; ctx.car(ctx.kind(), LANES[from], u, false, from !== a ? { mg: LANES[a], bl: Math.sign(LANES[a] - LANES[from]) } : {}); u += D * 1.25; go(step(), [this.lane], {}); }
    else { this.nodes.push({ u: u + D, x: LANES[this.lane] }); const n = step(); this.nodes.push({ u: u + D * 2, x: LANES[n] }); this.lane = n; if (R() < .5) ctx.car(ctx.kind(), LANES[(n + 2) % 4], u + D * 1.5, false); u += D * 2; }
    if (this.run) { this.run.done = 1; this.run = null; } /* after something hard, a second of open road: that is where you hear the engine and decide */ this.genU = u + D * (k === 'bu' ? .12 : HARD[id] ? rr(.6, 1.05) : rr(.2, .5)); this.nodes.push({ u: this.genU - D * .2, x: LANES[this.lane] }); if (this.nodes.length > 160) this.nodes.splice(0, 60); },
  wall(ctx) { // the drop: nothing can stop you, so the road is full of things to hit, two beats apart
    const beat = 60 / DJ.set.bpm, c = this.speed('d1', .5) - this.VT; let u = this.genU; const n = R(); const B = n < .3 ? [0, 1, 2, 3] : n < .7 ? [0, 1, 2, 3].sort(() => R() - .5).slice(0, 3) : [1, 2]; const tl = B.filter(l => Math.abs(l - (this.tl ?? 2)) <= 2), tg = tl.length ? pick(tl) : B[0]; this.tl = tg; for (const l of B) ctx.car(R() < .14 ? pick(['erga', 'elf']) : ctx.kind(), LANES[l] + rr(-.4, .4), u + (l === tg ? -5 : rr(-4, 6)), false, l === tg ? { tg: 1 } : {}); /* one of them is lit red: that is the one to hit */ this.genU = u + c * beat * 2; this.lane = 2; },
  // ---- the lights on the safe line, two to a beat
  lamps(P, C) { const st = Math.max(7, C * 30 / DJ.set.bpm), lim = Math.min(P + 420, this.nodes.length ? this.nodes[this.nodes.length - 1].u : 0); if (this.lu < P + 12) this.lu = P + 12; while (this.lu < lim) { this.lu += st; if (this.kind[0] === 'd' && this.full) continue; const td = this.untilDrop(); if ((this.lu - P) / Math.max(20, C) > td - .3) { this.lu -= st; break; } this.lights.push({ u: this.lu, x: this.xAt(this.lu), i: this.li++ }); } while (this.reds.length && this.reds[0].u < P - 14) this.reds.shift(); while (this.gold.length && this.gold[0].u < P - 14) this.gold.shift(); while (this.lights.length && this.lights[0].u < P - 14) this.lights.shift(); if (this.lights.length > 90) this.lights.splice(0, this.lights.length - 90); },
  add(h) { if (this.kind[0] === 'd') return; const b = this.hype; this.hype = cl(this.hype + h * (1.22 + .3 * Math.min(3, this.fails || 0)) / (1.05 + .12 * Math.min(6, this.cyc))); /* every drop asks a little more than the last */ return b < .999 && this.hype >= .999; },
};
DJ.pick = k => flow.next(k);
