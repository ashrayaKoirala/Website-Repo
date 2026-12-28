// Thumbs. A finger steers by how far it moves, never by where it is, so you can hold the phone any way you like.
//   steering side   drag. No dead zone: the car goes exactly as far as the thumb went
//   boost side      hold. If it is your only finger it steers as well, after a small slip, so one thumb can do everything
//   any second finger is the pedal, wherever it lands
// And the only lesson there is: a ring where the thumb goes, one at a time, gone the moment you have done it.
const cl = (v, a, b) => Math.min(b, Math.max(a, v)), F = new Map(), SLIP = 14; let c = null, el = null;
export const H = { drag: 0, held: 0, t: 0, on: 0, step: 0, off: 0, all: 0 };
const steerer = () => { for (const f of F.values()) if (!f.pedal) return f; return null; }, pedal = () => { let n = 0; for (const f of F.values()) if (f.pedal) n = 1; c.G.btn = n; };
export function clear() { F.clear(); if (c) c.G.btn = 0; }
export function init(ctx) { c = ctx; const { zone, opt, G } = c; el = [document.getElementById('h1'), document.getElementById('h2')];
  const px = e => c.along(e), side = x => (x > c.width() * (opt.left ? .44 : .56)) !== !!opt.left;
  zone.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; try { zone.setPointerCapture(e.pointerId); } catch {} if (c.tap()) return; const x = px(e); F.set(e.pointerId, { x, x0: x, pedal: side(x) || !!steerer(), slip: 0 }); pedal(); });
  zone.addEventListener('pointermove', e => { const f = F.get(e.pointerId); if (!f) return; const x = px(e), d = x - f.x; f.x = x; if (G.mode !== 'play' || G.dead || Math.abs(d) > 150) return; if (f.pedal) { if (steerer()) { f.x0 = x; f.slip = 0; return; } if (!f.slip) { if (Math.abs(x - f.x0) < SLIP) return; f.slip = 1; return; } } const m = d * 15.5 / Math.min(c.width() * .5, 330) * opt.sens; H.drag += Math.abs(m); G.tx = cl(G.tx + m, -7.75, 7.75); });
  const up = e => { const f = F.get(e.pointerId); if (!f) return; F.delete(e.pointerId); if (!f.pedal) for (const q of F.values()) { q.x0 = q.x; q.slip = 0; } pedal(); }; for (const n of ['pointerup', 'pointercancel']) addEventListener(n, up);
  // the page itself must never move, zoom, or swipe back to the last site under a thumb
  const page = document.documentElement, free = e => page.classList.contains('swipe') || e.target.closest?.('#menu,#full,#hk,#swipe,input,label'), stop = e => { if (!free(e) && e.cancelable) e.preventDefault(); };
  zone.addEventListener('touchstart', stop, { passive: false }); document.addEventListener('touchmove', stop, { passive: false }); for (const n of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(n, stop, { passive: false }); }
export function teach(on) { Object.assign(H, { on: on ? 1 : 0, step: 0, t: 0, off: .85, drag: 0, held: 0, all: 0, px: undefined }); show(-1); }
let up_ = -1; const show = i => { if (i === up_) return; up_ = i; el?.forEach((e, k) => e && e.classList.toggle('in', k === i)); };
export function tick(rdt) { if (!H.on) return; const { G, CO, done } = c; if (G.mode !== 'play' || G.dead) { show(-1); return; } { const d = Math.abs(G.tx - (H.px ?? G.tx)); H.px = G.tx; if (d > .05 && d < 2 && !F.size) H.drag += d; } if (G.on) H.held += rdt; /* keys count too */ if ((H.all += rdt) > 40) { show(-1); H.on = 0; return; } H.t += rdt; const ok = H.step ? H.held > .5 : H.drag > 3; if (ok) { show(-1); if (H.step++) { H.on = 0; done(); return; } H.off = 1.6; H.t = 0; return; } if ((H.off -= rdt) > 0) { show(-1); return; } show(H.step); if (CO.L.k !== 'hint' || CO.S.t > CO.L.until - .3) CO.line('hint', 3.3, '', .9); if (H.t > 11) { H.t = 0; H.off = 7; } }
