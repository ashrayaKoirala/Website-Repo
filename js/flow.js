// The director. Decides what the next minute of the night feels like, in time with the music, and lays traffic so that there is ALWAYS a way through.
//
//   groove ->  build ->  DROP ->  break ->  groove ...        (8-bar phrases, on the DJ's clock)
//
// Fairness is arithmetic, not luck. All flowing traffic shares one speed, so in the traffic's own frame (coordinate u) every pattern is rigid,
// no matter how fast you drive. Rows are spaced in SECONDS at your fastest possible closing speed: time to see it, time to move, time to spare.
// While it lays cars it also lays the safe line between them, and that line is lit: follow the lights and you are always fine.
import { DJ } from './audio.js';
const R = Math.random, rr = (a, b) => a + R() * (b - a), pick = a => a[R() * a.length | 0], cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const LANES = [-5.4, -1.8, 1.8, 5.4];
const NEXT = { g1: 'g2', g2: 'bu', bu: 'd1', d1: 'd2', d2: 'br', br: 'g1' };
export const BOOST = 24;
const k_ = { g1: .30, g2: .42, bu: .62, br: .2 };
export const flow = {
  reds: [],
  F: 0, VT: 26, genU: 0, nodes: [], lights: [], hype: 0, sk: .2, full: false, kind: 'g1', u: 0, cyc: 0, lane: 2, sparse: 0, hold: 0, pace: 1, li: 0, streak: 0, rows: [], last: '', fails: 0,
  reset(S, sk, pace) { Object.assign(this, { F: 0, VT: 26, genU: S + 150, nodes: [{ u: S, x: 1.8 }, { u: S + 150, x: 1.8 }], lights: [], reds: [], hype: 0, sk: sk ?? .2, full: false, kind: 'g1', u: 0, cyc: 0, lane: 2, sparse: 0, hold: 0, pace: pace || 1, li: 0, lu: S + 60, streak: 0, rows: [], last: '', fails: 0, dropQ: 0 }); },
  // ---- the arc of the night
  next(prev) { // called by the DJ a moment before a phrase ends
    if (prev === 'bu') { this.full = this.hype >= .999; if (this.full) { this.fails = 0; return 'd1'; } this.fails++; return 'g2'; }
    if (prev === 'g2' || prev === 'g1' || prev === 'd1' || prev === 'd2' || prev === 'br') return NEXT[prev]; return 'g1'; },
  at(t) { const p = DJ.cur(); if (!p) return 'g1'; let left = p.t1 - DJ.now(), k = p.kind; while (t > left) { t -= left; k = NEXT[k]; left = DJ.set.len; if (left < 1) break; } return k; },
  untilDrop() { const p = DJ.cur(); if (!p) return 99; const L = DJ.set.len, l = p.t1 - DJ.now(); return p.kind === 'bu' ? l : p.kind === 'g2' ? l + L : p.kind === 'g1' ? l + 2 * L : p.kind === 'br' ? l + 3 * L : 99; },
  speed(k = this.kind, u = this.u) { const s = this.sk, c = Math.min(6, this.cyc) * 1.3; return this.pace * (k === 'g1' ? mix(55, 64, s) + c : k === 'g2' ? mix(59, 69, s) + c : k === 'bu' ? mix(mix(61, 70, s), mix(72, 84, s), u ** 1.4) + c : k[0] === 'd' ? 118 + c : 48); },
  gap(k) { const s = this.sk; return k === 'g1' ? mix(1.62, 1.08, s) : k === 'g2' ? mix(1.48, .98, s) : k === 'bu' ? mix(1.34, .86, s) : 2.1; }, // seconds between decisions
  xAt(u) { const N = this.nodes; for (let i = N.length - 1; i > 0; i--) if (u >= N[i - 1].u) { const a = N[i - 1], b = N[i], t = cl((u - a.u) / Math.max(.01, b.u - a.u)); return a.x + (b.x - a.x) * t * t * (3 - 2 * t); } return N[0] ? N[0].x : 1.8; },
  // ---- laying a row: B blocked lanes, n the open lane the line goes through
  row(ctx, u, n, B, o = {}) { const L0 = this.lane, half = (o.len || 4.7) / 2 + 3.2, prev = this.rows.length ? this.rows[this.rows.length - 1] : { u: u - 60, half: 3 }; if (n !== L0) { const a = Math.min(prev.u + prev.half, u - half - 6), b = u - half - (o.late ? 0 : 1); this.nodes.push({ u: Math.max(a, b - this.Cm * .62 * Math.abs(n - L0)), x: LANES[L0] }, { u: b, x: LANES[n] }); } this.nodes.push({ u: u + half, x: LANES[n] }); this.lane = n;
    for (const l of B) { if (l === n) continue; const big = o.big && R() < o.big, k = big ? pick(['erga', 'elf']) : ctx.kind(), tight = o.tight && Math.abs(l - n) === 1 ? Math.sign(n - l) * o.tight : 0, st = o.stag ? rr(-o.stag, o.stag) : 0; ctx.car(k, LANES[l] + rr(-.12, .12) + tight, u + st, big); } const q = B.filter(l => l !== n && Math.abs(l - n) === 1); if (q.length && !o.big && R() < (ctx.S < 900 ? 0 : k_[this.kind] || .3)) { const l = pick(q); this.reds.push({ u, x: LANES[n] + Math.sign(l - n) * 1.22 + (o.tight ? -Math.sign(l - n) * .1 : 0), red: 1 }); } this.rows.push({ u, n, half, B: B.length }); if (this.rows.length > 40) this.rows.shift(); },
  gen(ctx) { // ctx: P (you, in the traffic frame), S, v, C (closing now), kind(), car(kind,x,u)
    const C = Math.max(18, ctx.C), hor = 620; let guard = 0; this.genU = Math.max(this.genU, ctx.P + 60);
    while (this.genU < ctx.P + hor && guard++ < 24) { const eta = (this.genU - ctx.P) / C, k = this.at(eta), toDrop = this.untilDrop();
      if (this.hold) { this.genU = ctx.P + hor; break; } if (toDrop < 60 && eta > toDrop - .9 && this.kind[0] !== 'd') break; // leave the road beyond the drop empty: it is filled when the drop lands
      if (this.kind[0] === 'd') { const p = DJ.cur(), left = (p.kind === 'd1' ? DJ.set.len : 0) + p.t1 - DJ.now(); if (eta > left - 1.2) { if (eta < left + 2.4) { this.genU += C * .5; this.lane = 2; this.nodes.push({ u: this.genU, x: 1.8 }); continue; } } else if (this.full) { this.wall(ctx); continue; } }
      const kk = k[0] === 'd' ? 'g2' : k, v = this.speed(kk, .7), c = v - this.VTof(kk); this.Cm = c + BOOST * this.pace; const T = this.gap(kk) * (this.sparse ? 1.7 : 1), D = Math.max(this.Cm * (.36 + .42) + 9, c * T); this.phrase(ctx, kk, D, c); } },
  VTof(k) { const v = this.speed(k, .6); return k[0] === 'd' ? v * .40 : k === 'br' ? v * .52 : v * .46; },
  phrase(ctx, k, D, c) { // one musical idea, 3 to 7 rows long
    const L = this.lane, up = L < 3, dn = L > 0, step = () => { const l = this.lane; return l === 0 ? 1 : l === 3 ? 2 : l + (R() < .5 ? -1 : 1); }, others = n => [0, 1, 2, 3].filter(l => l !== n), some = (n, m) => others(n).sort(() => R() - .5).slice(0, m);
    let bag = this.sparse ? ['hop'] : k === 'br' ? ['wander', 'wander', 'hop'] : k === 'bu' ? ['gate', 'slalom', 'corridor', 'gate', 'stairs', 'pinch'] : this.sk < .25 && this.cyc === 0 ? ['hop', 'hop', 'slalom', 'split'] : ['hop', 'slalom', 'stairs', 'gate', 'corridor', 'split', 'merge', 'pinch']; bag = bag.filter(b => b !== this.last || bag.length < 3); const id = this.last = pick(bag); let u = this.genU;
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
    this.genU = u + D * (k === 'bu' ? .15 : .55); this.nodes.push({ u: this.genU - D * .2, x: LANES[this.lane] }); if (this.nodes.length > 160) this.nodes.splice(0, 60); },
  wall(ctx) { // the drop: nothing can stop you, so the road is full of things to hit, two beats apart
    const beat = 60 / DJ.set.bpm, c = this.speed('d1', .5) - this.VT; let u = this.genU; const n = R(); const B = n < .3 ? [0, 1, 2, 3] : n < .7 ? [0, 1, 2, 3].sort(() => R() - .5).slice(0, 3) : [1, 2]; for (const l of B) ctx.car(R() < .14 ? pick(['erga', 'elf']) : ctx.kind(), LANES[l] + rr(-.4, .4), u + rr(-5, 5), false); this.genU = u + c * beat * 2; this.lane = 2; },
  // ---- the lights on the safe line, two to a beat
  lamps(P, C) { const st = Math.max(7, C * 30 / DJ.set.bpm), lim = Math.min(P + 420, this.nodes.length ? this.nodes[this.nodes.length - 1].u : 0); if (this.lu < P + 12) this.lu = P + 12; while (this.lu < lim) { this.lu += st; if (this.kind[0] === 'd' && this.full) continue; const td = this.untilDrop(); if ((this.lu - P) / Math.max(20, C) > td - .3) { this.lu -= st; break; } this.lights.push({ u: this.lu, x: this.xAt(this.lu), i: this.li++ }); } while (this.reds.length && this.reds[0].u < P - 14) this.reds.shift(); while (this.lights.length && this.lights[0].u < P - 14) this.lights.shift(); if (this.lights.length > 90) this.lights.splice(0, this.lights.length - 90); },
  add(h) { if (this.kind[0] === 'd') return; const b = this.hype; this.hype = cl(this.hype + h / (1.1 + .24 * Math.min(6, this.cyc))); /* every drop asks a little more than the last */ return b < .999 && this.hype >= .999; },
};
DJ.pick = k => flow.next(k);
