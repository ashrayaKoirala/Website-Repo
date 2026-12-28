// The group chat. They are all still awake and they do not think you can drive.
//   One bet at a time, about fifteen seconds, always something you can do right now. Win and they pay in points and owe you a drink. Lose and nothing happens to you, they just say so.
//   hit(what, a) is called from the game when something happens; a bet listens for the ones it cares about.
const R = Math.random, rr = (a, b) => a + R() * (b - a), pick = a => a[R() * a.length | 0];
export const B = { cur: null, next: 16, n: 0, won: 0, row: 0, bag: [] };
let c = null; export const init = x => { c = x; };
export function reset() { Object.assign(B, { cur: null, next: rr(13, 17), n: 0, won: 0, row: 0 }); }
const reds = () => { let n = 0; const P = c.FL.P; for (const r of c.flow.reds) if (r.u > P + 40) n++; return n; };
// w who, t what they say, d seconds, ok can it be done now, then one function per thing that can happen: return true = won, false = lost
const L = {
  reds: { w: 'Sam', t: ['bet you miss one of the next three reds', 'three reds in a row. you wont'], d: 18, ok: () => reds() >= 2, red: b => ++b.k >= 3, missed: () => false },
  cm: { w: 'Dani', t: ['under 20 cm. go on', 'get closer than 20 cm. i dare you'], d: 16, near: (b, g) => g < .20 || undefined },
  foot: { w: 'Sam', t: ['bet you lift first', 'ten seconds. do not lift'], d: 13, ok: () => c.G.on, up: (b, dt) => { if (c.G.on) b.k += dt; else if ((b.o = (b.o || 0) + dt) > .5) return false; return b.k > 10 || undefined; } },
  thread: { w: 'Maya', t: ['between two of them or you are buying', 'go between two cars. i will wait'], d: 20, thread: () => true },
  blink: { w: 'Group chat', t: ['one is coming the wrong way. do not move', 'wrong way guy ahead. first to move pays'], d: 15, ok: () => c.flow.kind[0] === 'g' && c.G.S > 1500, on: () => c.RU.ghost(1), blink: () => true },
  chain: { w: 'Dani', t: ['eight in a row without banking', 'eight close ones, no banking'], d: 26, ok: () => c.G.on, link: b => ++b.k >= 8 || undefined, bank: () => false },
  fast: { w: 'Sam', t: ['my scooter is faster than this', 'is that all it does'], d: 14, ok: () => c.G.v * 3.6 < 415, on: b => { b.v = Math.min(118, c.flow.speed() + 22) }, up: b => c.G.v > b.v || undefined },
  calm: { w: 'Mum', t: ['are you driving carefully', 'just stay in your lane love'], d: 14, up: (b, dt) => { b.k += dt; return b.k > 9 || undefined; }, near: (b, g) => g < .8 ? false : undefined, red: () => false, scrape: () => false },
  side: { w: 'Group chat', t: ['sideways or it did not happen'], d: 18, drift: (b, t) => t > 1.1 || undefined },
  big: { w: 'Dani', t: ['there is always a bus. go and touch it', 'hug the next bus'], d: 20, ok: () => c.T.some(o => o.big && o.st === 1 && o.s > c.G.S + 90 && o.s < c.G.S + 500), near: (b, g, o) => o && o.big && g < .8 || undefined },
  bank: { w: 'Him', t: ['you never know when to stop', 'you could just bank it. you wont'], d: 22, ok: () => c.G.on && c.G.pot > 500, on: b => { b.v = c.G.pot * 2; }, bank: (b, p) => p >= b.v } };
const BIG = { scene: 1, dragon: 1, event: 1, incident: 1, dice: 1, story: 1 };
const NO = ['Sam: knew it', 'Dani: lol', 'Sam: that is one you owe me', 'Group chat: he bottled it', 'Maya: thought so'], YES = ['pays up', 'is good for it', 'cannot believe it'];
function end(won) { const b = B.cur, d = b.def; B.cur = null; B.next = rr(11, 19); const { G, best } = c; if (won) { B.won++; B.row++; const p = Math.round(350 * G.lvl * (1 + .5 * Math.min(6, B.row - 1)) * c.roundK()); G.score += p; best.owed = (best.owed || 0) + 1; c.save(); c.pop(`${d.w} ${pick(YES)}`, '+' + p.toLocaleString(), 'big'); c.SFX.found && c.SFX.found(); c.hype(.12); c.flash && c.flash(); } else { B.row = 0; if (b.id !== 'calm') c.say('', pick(NO)); } }
export function hit(k, ...a) { const b = B.cur; if (!b || !b.def[k]) return; const r = b.def[k](b, ...a); if (r === true) end(1); else if (r === false) end(0); else if (b.k && b.k !== b.p && k !== 'up') { b.p = b.k; c.SFX.tick(); } }
export function update(dt, calm) { const b = B.cur; if (b) { b.t += dt; if (b.def.up) hit('up', dt); if (B.cur === b && b.t > b.def.d) end(0); if (c.flow.kind[0] === 'd') B.cur = null; return; }
  if ((B.next -= dt) > 0 || calm || BIG[c.CO.S.now] || c.CO.S.hush || !c.CO.quiet(0) || c.flow.kind[0] === 'd' || c.flow.kind === 'br' || c.flow.untilDrop() < 10) return; // a bet is one line of text about the driving you are already doing: it can share the road with a ghost or a ramp, never with something big
  if (!B.bag.length) B.bag = Object.keys(L).sort(() => R() - .5); const i = B.bag.findIndex(k => !L[k].ok || L[k].ok()); if (i < 0) { B.next = 2; return; } const id = B.bag.splice(i, 1)[0], def = L[id]; const txt = `${def.w}: ${pick(def.t)}`; c.say('', txt); if (c.CO.L.txt !== txt) { B.bag.unshift(id); B.next = 1.5; return; } /* a bet nobody heard is not a bet */ const b2 = { id, def, t: 0, k: 0 }; if (def.on && def.on(b2) === 0) { B.next = 3; return; } B.cur = b2; B.n++; c.SFX.buzz && c.SFX.buzz(); }
