// Adrenaline. Everything that makes the drive feel like you should not be doing it:
//   heat   how close to dying you have been lately. It is real: it raises your top speed, opens the lens, drops the camera, tightens your sight and starts your heart
//   ghosts wrong-way drivers. One kind comes down YOUR line and swerves at the last half second if you hold it. The other kind takes a lane next to you and meets whatever is in it
//   wrecks cars that lose it in front of you, some of them over your roof
//   lens   a camera on springs: near misses shove it, boost leaves it behind, bumps rattle it, crashes swing it round
const R = Math.random, rr = (a, b) => a + R() * (b - a), cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), pick = a => a[R() * a.length | 0], mix = (a, b, t) => a + (b - a) * t;
import { mate } from './words.js';
import { clash } from './wreck.js';
let c_ = null; export const init = c => { c_ = c; };
export const S = { heat: 0, h: 0, imp: 0, side: 0, next: 6, wreck: 9, hb: 0, bump: 0, told: 0, kills: 0, cc: 0, ccd: 1, lamp: null, n: 0, wind: 0, rat: 0, wk: 0, wks: 0, tire: 0, k: '' };
export const K = { x: 0, y: 0, z: 0, r: 0, f: 0, p: 0, vx: 0, vy: 0, vz: 0, vr: 0, vf: 0, vp: 0 };
// the car's body on its springs: roll, pitch, heave. The wheels stay on the road
export const B = { r: 0, p: 0, h: 0, vr: 0, vp: 0, vh: 0 };
export function reset() { Object.assign(S, { heat: 0, h: 0, imp: 0, next: 8, wreck: 7, hb: 0, bump: 0, kills: 0, cc: 0, lamp: null, n: 0, wind: 0, rat: 0, wk: 0, tire: 0, k: '' }); for (const k in K) K[k] = 0; for (const k in B) B[k] = 0; }
export const add = h => { S.heat = cl(S.heat + h); };
// a car went by: g metres of air between you, w metres per second between you
export function miss(c, g, w) { c.ng = g; const { G } = c_, q = cl((1.3 - g) / 1.3), v = cl((w - 12) / 85), sd = Math.sign(c.x - G.px) || 1, on = c.dir < 0 ? 1 : 0; add(.012 + .17 * q * q * (.45 + v) + on * .11); let p = (.35 + q) * (.45 + v) * (c.big ? 1.5 : 1);
  // four words, never confused: close = a nudge. Paper thin = a snap, view pinched, head thrown over. Head-on = a wall of air, view blown open, knocked back, rattling. A bus = it drags you in, then lets go
  const p0 = p, fa = 1 / (1 + S.tire * .4); S.tire = Math.min(3, S.tire + (on || q > .62 || c.big ? 1 : .35)); /* ten in a row must not become a washing machine */ p *= fa;
  if (on) { K.vf += 185 * p; K.vz += 4.6 * p; K.vx -= sd * 3.6 * p; K.vr += sd * .85 * p; K.vy -= 1.3 * p; S.rat = Math.max(S.rat, .95); B.vr += sd * .9; }
  else if (c.big) { K.vx += sd * 2.6 * fa; K.vr -= sd * .20 * fa; S.wk = .15; S.wks = sd; S.rat = Math.max(S.rat, .55); B.vr -= sd * .7; }
  else if (q > .62) { K.vx -= sd * 7.2 * p; K.vr += sd * 1.15 * p; K.vf -= 110 * p; K.vy += .9; B.vr += sd * .8; }
  else { K.vx -= sd * 5.4 * p; K.vr += sd * .85 * p; K.vf -= 34 * p; }
  p = p0; S.imp = Math.max(S.imp, .25 + .75 * p); S.side = sd; if ((q > .62 || on) && G.slowT < .02 && !G.dead) { G.slowTo = on ? .30 : .46; G.slowT = on ? .11 : .065; }
  if (c.st === 1 && c.dir > 0 && !c.ai) { c.brake = 1; if (c.flow && q > .35) { c.tx += sd * .5; c.st4 = 0; } if (R() < .28 + q * .3) c_.SFX.horn(c.x - G.px, .8, c.big, 7); } }
export const boost = () => { K.vz += 2.5; K.vf += 165; K.vp += 1.1; B.vp += .35; };
export const lift = () => { K.vf -= 60; K.vz -= 1.5; K.vp -= .7; };
export const drop = () => { K.vf += 300; K.vz += 8; K.vy -= 2.5; K.vp += 1.7; S.rat = 1; B.vp += .6; };
export const land = v => { const q = cl(v / 14, .2, 1.4); K.vy -= 11 * q; K.vp -= 6.4 * q; K.vf += 60 * q; K.vr += rr(-.4, .4) * q; S.rat = Math.max(S.rat, .8 * q); B.vh -= 3.4 * q; B.vp -= .9 * q; };
export const scrape = d => { S.scn = (S.scn || 0) + 1; K.vx -= d * 3.4; K.vr -= d * .75; K.vf -= 30; S.rat = 1.15; B.vr += d * 1.4; };
export const crash = d => { S.cc = 1; S.ccd = d || 1; S.heat *= .35; K.vr += d * 1.4; K.vy += 2; K.vz -= 5; K.vf -= 90; S.rat = 1; S.imp = 1.4; B.vr -= d * 2; B.vh += 1.6; };
export const thump = (a = 1) => { K.vy -= 2.4 * a; K.vf -= 26 * a; B.vh -= 1.1 * a; };

const clearLane = (x, s, a, b, not) => !c_.T.some(o => o !== not && o.st === 1 && Math.abs(o.x - x) < 2.3 && o.s > s - a && o.s < s + b);
export function ghost(line, d = 430) { const { G, T, flow, LANES, car, kind } = c_, v = 30 + 9 * flow.sk + 5 * R(), k = R() < .09 ? 'erga' : R() < .1 ? 'elf' : kind(), t = d / (G.v + v), um = G.S + G.v * t - flow.F - flow.VT * t; let x;
  if (line) x = flow.xAt(G.S + d - flow.F); else { const l = flow.xAt(um), a = flow.xAt(um - 14), b = flow.xAt(um + 14), L = LANES.filter(q => Math.min(Math.abs(q - l), Math.abs(q - a), Math.abs(q - b)) > 2.9); if (!L.length) return 0; x = pick(L); }
  const c = car(k, x, G.S + d, -1, v, { wd: line ? 1 : 2, born: G.t, col: R() < .3 ? [.7, .7, .68] : undefined }); if (c.col === undefined) c.col = [.05, .05, .06]; S.n++; return c; }
function wreckAt(c, o) { const { G, blast, SFX, lamp } = c_, d = c.s - G.S, sd = Math.sign(c.x - o.x) || (R() < .5 ? -1 : 1); clash(c, o, 1); c.npc = o.npc = 1; c.done = o.done = 1; blast((c.x + o.x) / 2, (c.s + o.s) / 2, d < 60 ? .9 : 1.25); SFX.wreck(c.x - G.px, d); if (d < 120) { G.shake = Math.max(G.shake, .85 * (1 - d / 150)); K.vf += 40 * (1 - d / 130); S.imp = Math.max(S.imp, .7 * (1 - d / 140)); } add(.06); if (d > 38 && d < 190 && R() < .62) over(R() < .5 ? c : o); }
// send a wreck over your roof: solve the throw so that it is four and a half metres up when you get there
export function over(c) { const { G } = c_, d = c.s - G.S; c.sv = G.v * rr(.22, .4); const t = d / Math.max(12, G.v - c.sv), g = 15; if (t < .45 || t > 3.4) return; c.vy = (rr(4.4, 5.6) - c.y + .5 * g * t * t) / t; c.vx = (G.px + rr(-1.2, 1.2) - c.x) / t; c.wz = rr(4, 8) * (R() < .5 ? -1 : 1); c.wx = rr(-4, 1.5); c.wy = rr(-2, 2); c.slp = 0; c.ovr = 1; }
export function flown(c, d) { const { G, SFX, burst, part, chain } = c_; if (!c.ovr || d > 3 || c.y < 2) return; c.ovr = 0; SFX.over(c.x - G.px); G.shake = Math.max(G.shake, .8); thump(1); add(.14); S.imp = 1; for (let i = 0; i < 26; i++) part(c.x + rr(-1.5, 1.5), c.y - .3, c.s + rr(-1, 3), rr(-2, 2), rr(-5, 0), G.v * rr(.55, .95), rr(.4, .9), rr(.02, .05), 2.2, 2.6, 3.2, 1, 4, rr(1.5, 4), 14); burst(c.x, c.y - .5, c.s, 12, [5, 2.4, .8], 9); if (G.mode === 'play') { chain(mate('overhead'), 420, .16, 'big'); c_.heard?.('over'); } }
// one wrong-way driver, one frame
export function drive(c, d, dt) { const { G, T, flow, SFX, smoke, chain, say } = c_, w = G.v + c.v, tt = d / w, W2 = c.w + 1.0;
  if (c.wd === 1) { // your line
    if (!c.jk) { let x = flow.xAt(c.s - flow.F); if (tt < 1.5 && Math.abs(G.px - x) > .4 && clearLane(G.px, G.S, -2, d - 3, c)) { c.aim = (c.aim ?? 0) + dt; x = G.px; } c.x += cl((x - c.x) * 7, -11, 11) * dt; c.yaw = Math.PI - cl((x - c.x) * -.10, -.2, .2);
      if (tt < 1.15 && c.hx === undefined) c.hx = G.px; if (tt < 2.2 && !c.hk) { c.hk = c.hn = 1; add(.05); if (!S.told) { S.told = 1; say('', 'Wrong-way driver. Hold your line'); } }
      const p0 = G.S - flow.F, nx = G.px + flow.xAt(p0 + (G.v - flow.VT) * Math.max(0, tt)) - flow.xAt(p0), hi = Math.max(G.px, nx) + W2 + .34, lo = Math.min(G.px, nx) - W2 - .34, nr = hi > 8.3 ? 99 : hi - c.x, nl = lo < -8.3 ? 99 : c.x - lo, need = Math.max(0, Math.min(nr, nl)); if (tt < need / 9.5 + .13 && d > 0) { c.jk = Math.abs(nr - nl) < .5 && nr < 99 && nl < 99 ? (R() < .5 ? -1 : 1) : nr < nl ? 1 : -1; SFX.squeal(c.x - G.px, -d); } }
    else { const far = Math.abs(c.x - G.px) > W2 + .5 && Math.sign(c.x - G.px) === c.jk; c.x += c.jk * (far ? 3 : 10.5) * dt; c.yaw = Math.PI + c.jk * .26; c.roll = -c.jk * .07; if (R() < dt * 60) smoke(c.x, .2, c.s + 1.5, 1, 1.3, .7, .5, .7, -c.v * .4, .8); } }
  else { c.yaw = Math.PI + Math.sin(G.t * 2.3 + c.seed * 9) * .02; if (tt < 2 && !c.hk && d > 0) { c.hk = 1; if (R() < .7) c.hn = 1; } if (d > 12 && d < 130) { const p0 = G.S - flow.F, nx = G.px + flow.xAt(p0 + (G.v - flow.VT) * Math.max(0, tt)) - flow.xAt(p0), hi = Math.max(G.px, nx), lo = Math.min(G.px, nx); if (c.x > lo - W2 - .2 && c.x < hi + W2 + .2) c.x += (c.x - lo > hi - c.x && hi < 5.9 || lo < -5.9 ? 1 : -1) * 7 * dt; } }
  c.tx = c.x; for (const o of T) if (o !== c && o.st === 1 && !o.wd && o.y < 1 && Math.abs(o.s - c.s) < (o.l + c.l) * .5 + 1.5 && Math.abs(o.x - c.x) < o.w + c.w - .15) { if (d < 0 && d > -50 && c.wd === 1) S.kills++; wreckAt(c, o); break; }
  if (Math.abs(c.x) > 8.6 && c.st === 1) { c_.launch(c, .9, -Math.sign(c.x) * .2); c.npc = 1; SFX.wreck(c.x - G.px, d); }
  if (c.hn && !G.dead && c.st === 1) SFX.ghost(c, c.x - G.px, d, G.v, c.v, c.big); // the horn, with its doppler
  if (c.st === 1 && !c.done && d < -1) { c.done = 1; const g = Math.abs(c.x - G.px) - (c.w + .98); if (g < 2.3 && !G.dead) { SFX.pass(c.x - G.px, 1, c.big, w); miss(c, Math.min(g, .9), w); G.shake = Math.max(G.shake, .75); if (G.mode === 'play') { if (c.wd === 1 && c.hx !== undefined && Math.abs(G.px - c.hx) < 1.1) { c_.bet?.('blink'); chain(mate('blink'), 900, .34, 'big'); c_.heard?.('chicken'); } else { chain(mate('headon'), 320, .18, 'hot'); c_.heard?.('headon'); } } } } }
export function update(dt, rdt) { const { G, T, flow, SFX, DR, ev, track } = c_, play = G.mode === 'play', k = flow.kind || 'g1'; const calm = k === 'br' ? .13 : .030 + .080 * S.heat; S.heat = cl(S.heat - dt * calm); if (G.on) add(dt * .052); if (k[0] === 'd') add(dt * .2); if (G.dr > .4) add(dt * .03); S.h += (S.heat - S.h) * (1 - Math.exp(-rdt * 2.2)); flow.heat = play ? S.h : 0; S.imp *= Math.exp(-rdt * 5.5); S.cc = Math.max(0, S.cc - rdt * 1.05); S.rat *= Math.exp(-rdt * 5); S.tire = Math.max(0, S.tire - rdt * .7);
  if (play && k === 'd1' && S.k !== 'd1') drop(); S.k = k; const wd = play && k === 'bu' ? cl((flow.u - .3) / .65) ** 1.4 * (.45 + .55 * cl(flow.hype * 1.1)) : 0; S.wind += (wd - S.wind) * (1 - Math.exp(-rdt * (wd > S.wind ? 3 : 16)));
  if (S.wk > 0 && (S.wk -= rdt) <= 0) { K.vx -= S.wks * 7.5 / (1 + S.tire * .3); K.vr += S.wks * .95 / (1 + S.tire * .3); B.vr += S.wks * 1.2; }
  // the heart
  if (play && S.h > .5 && !G.dead && k[0] !== 'd') { S.hb -= rdt; if (S.hb <= 0) { S.hb = mix(.80, .46, (S.h - .5) * 2); SFX.heart(.35 + .5 * (S.h - .5) * 2); K.vf -= 7 * S.h; } } else S.hb = .2;
  // the road is not flat at this speed
  const sp = cl((G.v - 34) / 70); if (G.y < .1 && (S.bump -= dt * G.v) < 0) { S.bump = rr(14, 62); const a = rr(.25, 1) * sp * sp * (.5 + S.h * .7); K.vy += a * 1.5; K.vr += rr(-1, 1) * a * .10; B.vh -= a * 2.0; B.vr += rr(-1, 1) * a * .7; B.vp += a * .3; }
  if (!play || G.dead || G.S < 800 || DR.busy() || G.fall || G.wrong) return; const seg = track.segAt(G.S + 200).d; if (seg === 'sky') return; const busy = ev.H ? 1.9 : 1;
  if (k[0] !== 'd' && flow.untilDrop() > 5) { if ((S.next -= dt) <= 0) { const q = S.n < 1 ? 1 : R() < .56 && !T.some(c => c.wd === 1 && c.s > G.S - 20) ? 1 : 0; ghost(q); const h = 1 - .3 * S.h; S.next = (k === 'bu' ? rr(3.0, 5.2) : k === 'g2' ? rr(4.2, 7) : k === 'br' ? rr(8, 12) : rr(5.5, 9)) * busy * h; }
    if ((S.wreck -= dt) <= 0) { const L = T.filter(c => c.flow && c.st === 1 && c.s - G.S > 105 && c.s - G.S < 230); S.wreck = rr(8, 15) * busy; if (L.length) { const c = pick(L); c_.launch(c, .9, c.x > 0 ? 1 : -1); c.npc = 1; c.done = 1; SFX.wreck(c.x - G.px, c.s - G.S); if (R() < .5) c_.blast(c.x, c.s, .8); if (R() < .6) over(c); } } } }
// headlights that find you
export function draw(glow, W) { const { G, T } = c_; S.lamp = null; let bd = 1e9; for (const c of T) if (c.tg && c.st === 1) { const d = c.s - G.S, s = c.s - G.base; if (d > 0 && d < 420) { glow(c.x, 1.7, s - c.l / 2, 4.2 + d * .016, 4.2, .10, .5, 1); glow(c.x, 1.0, s - c.l / 2 - .3, 1.3 + d * .010, 9, 1.8, 3, 1); } } else if (c.wd && c.st === 1) { const d = c.s - G.S, s = c.s - G.base; if (d < -6 || d > 460) continue; const on = cl((G.t - c.born) * 2.2), fl = c.hk && c.wd === 1 ? .55 + .75 * (Math.floor(G.t * 9) % 2) : 1, a = on * fl, hy = c.big ? 1.05 : .70; for (const e of [-.68, .68]) { const x = c.x + e * c.w; glow(x, hy, s - c.l / 2 - .3, (1.5 + d * .013) * (.7 + .3 * a), 7, 7.2, 8.2, a); glow(x, hy, s - c.l / 2 - .3, 3.4 + d * .020, .75, .82, 1.15, .55 * a); } W.pools.push(c.x, 0, s - c.l / 2 - 21, Math.PI, 8.5, 1, 42, 0, 1.1, 1.15, 1.3, .55 * a); if (d > 0 && d < bd && d < 120) { bd = d; S.lamp = [c.x, hy, c.s - c.l / 2, a * cl(1.15 - d / 120)]; } } }
// springs, once a frame
// az = how hard the car pulls, m/s2: it leaves the camera behind under power and the camera runs up on it under the brakes
export function lens(rdt, az = 0) { const n = Math.max(1, Math.ceil(rdt / .009)), h = Math.min(rdt, .05) / n; for (let i = 0; i < n; i++) {
  K.vx += (-K.x * 150 - K.vx * 14) * h; K.x += K.vx * h; K.vy += (-K.y * 260 - K.vy * 17) * h; K.y += K.vy * h; K.vz += (az * .36 - K.z * 52 - K.vz * 10) * h; K.z += K.vz * h;
  K.vr += (-K.r * 130 - K.vr * 12) * h; K.r += K.vr * h; K.vf += (-K.f * 120 - K.vf * 13.5) * h; K.f += K.vf * h; K.vp += (-K.p * 110 - K.vp * 14) * h; K.p += K.vp * h; } return K; }
// the body: leans out of the turn and swings back, squats under power, dives on the brakes, floats over a crest, slams on landing
export function body(dt, G) { const air = G.y > .1, tr = air ? 0 : cl((G.ax || 0) * .00080 + (G.latG || 0) * .036, -.13, .13), tp = air ? 0 : cl((G.az || 0) * .00070, -.05, .06) + (G.kick || 0) * .016, th = air ? .05 : cl((G.load || 0) * .035, -.05, .05), n = Math.max(1, Math.ceil(dt / .009)), h = Math.min(dt, .05) / n;
  for (let i = 0; i < n; i++) { B.vr += ((tr - B.r) * 230 - B.vr * 12.5) * h; B.r += B.vr * h; B.vp += ((tp - B.p) * 190 - B.vp * 12) * h; B.p += B.vp * h; B.vh += ((th - B.h) * 420 - B.vh * 13) * h; B.h += B.vh * h; if (B.h < -.085) { B.h = -.085; B.vh *= -.3; } else if (B.h > .10) B.h = .10; } return B; }
