// People who come back. They remember what you did last time, even tomorrow.
import * as TH from './things.js';
import { STORIES } from './words.js';
import { spawn } from './acts.js';
const R = Math.random, rr = (a, b) => a + R() * (b - a), pick = a => a[R() * a.length | 0];
// how each beat is staged: [move, thing, twist, how many] · 'cops' n · 'cab' = a car that keeps level with you
const ST = {
  groom: [['escort', 'arch'], ['hopscotch', 'champagne'], ['tow', 'arch', 'burning'], ['swing', 'weddingcake'], ['roll', 'weddingcake', 'giant'], ['parade', 'weddingcake', 'swarm']],
  sofa: [['cross', 'sofa'], ['tow', 'sofa'], ['escort', 'sofa'], ['swing', 'sofa'], ['tower', 'sofa'], ['escort', 'bed']],
  cop: [['cops', 1], ['cops', 1], ['cops', 2], ['cops', 2], ['cops', 3], ['escort', 'golfcart']],
  taxi: [['cab', 'crown'], ['cab', 'crown'], ['cross', 'phonebox'], ['cab', 'crown'], ['cab', 'crown'], ['overtake', 'suitcase']],
  piano: [['escort', 'piano'], ['roll', 'piano'], ['lob', 'piano'], ['ring', 'piano'], ['honour', 'piano', 'giant']],
  goat: [['escort', 'goat'], ['tow', 'goat'], ['queue', 'goat'], ['cross', 'goat', 'fast'], ['parade', 'goat', 'swarm'], ['escort', 'goat', 'gold']],
  bride: [['escort', 'scooter'], ['overtake', 'scooter'], ['balloons', 'headdress'], ['cross', 'scooter', 'fast'], ['overtake', 'scooter', 'light']],
  courier: [['escort', 'parcels'], ['spill', 'parcels'], ['drop', 'parcels', 'trio'], ['tower', 'parcels'], ['pour', 'parcels']],
  dj: [['escort', 'speakers'], ['honour', 'speakers', 'giant'], ['conga', 'speakers'], ['fight', 'speakers', 'giant'], ['dig', 'speakers', 'giant']],
  aunt: [['escort', 'mobility'], ['overtake', 'mobility'], ['overtake', 'mobility', 'burning'], ['fight', 'mobility', 'giant'], ['platoon', 'mobility']],
  bouncer: [['ring', 'velvetrope'], ['honour', 'velvetrope', 'giant'], ['hopscotch', 'velvetrope'], ['conga', 'velvetrope'], ['escort', 'velvetrope', 'gold']],
  astronaut: [['escort', 'spacesuit'], ['balloons', 'spacesuit'], ['drop', 'spacesuit'], ['orbit', 'spacesuit'], ['float', 'spacesuit', 'giant']],
  fridge: [['roll', 'fridge'], ['escort', 'fridge'], ['tow', 'fridge'], ['lob', 'fridge', 'trio'], ['honour', 'fridge', 'giant']],
  you: [['cab', 'me'], ['cab', 'me'], ['cab', 'me'], ['cab', 'me'], ['cab', 'me']] };
let A = null, mem = {}, next = 40, live = null; export const LIVE = () => live ? Math.max(.01, live.t) : 0;
export function init(api) { A = api; try { mem = JSON.parse(localStorage.getItem('ah.people') || '{}'); } catch {} }
export function reset() { next = rr(28, 45); live = null; }
export const mem_ = () => mem;
const save = () => { try { localStorage.setItem('ah.people', JSON.stringify(mem)); } catch {} };
function beatOf(s) { const m = mem[s.id] ||= { used: [], last: null }; if (!m.used.length) return 0; if (m.used.length >= s.beats.length) { m.used = []; m.last = null; return 0; } const left = s.beats.map((b, i) => i).filter(i => !m.used.includes(i)), f = left.find(i => s.beats[i].when === m.last); if (f !== undefined) return f; const o = left.filter(i => s.beats[i].when !== 'any'); return o.length ? o[0] : left[0]; }
function stage(s, i) { const st = ST[s.id]?.[i]; if (!st) return 0; const [m, k, t] = st, { G, car, flow } = A; if (m === 'cops') { A.cops(k); return { cops: 1 }; } if (m === 'cab') { const sd = R() < .5 ? -1 : 1, c = car(k === 'me' ? A.myCar() : k, sd * 7.45, G.S - 30, 1, G.v, { col: k === 'me' ? A.myCol() : [.42, .010, .010], cab: 1, taxi: k === 'me' ? 0 : 1 }); c.tx = c.x; return { car: c }; } if (!TH.REG[k]) return 0; const e = spawn(null, { m, k, t: t || 'none' }); return e ? { e } : 0; }
export function start(id) { const d = A.track.segAt(A.G.S + 200).d; if (d === 'tunnel' || d === 'sky') return; const on = STORIES.filter(s => mem[s.id]?.used.length && mem[s.id].used.length < s.beats.length), S = id ? STORIES.find(s => s.id === id) : on.length && R() < .62 ? pick(on) : pick(STORIES); if (!S || (S.id === lastId && !id)) return; const i = beatOf(S), r = stage(S, i); if (!r) return; lastId = S.id; const m = mem[S.id]; m.used.push(i); live = { s: S, m, r, t: 0 }; A.say('', (S.name[0].toUpperCase() + S.name.slice(1)) + ': ' + S.beats[i].line); A.SFX.buzz(); save(); return S.beats[i].line; } let lastId = '';
export function update(dt, calm) { if (!A || A.G.mode !== 'play') return; const { G, flow, ev } = A; if (live) { live.t += dt; const { r } = live; if (r.car) { const c = r.car; if (c.st === 1) { const w = G.S + (live.t < 2 ? -7 : live.t > 9 ? -60 : 2.6 + Math.sin(live.t * .9) * 2.2); c.v = G.v + (w - c.s) * 1.6; c.x = c.tx = Math.sign(c.x) * (7.4 + Math.sin(live.t * 2.1) * .12); } else live.hit = 1; } if (r.e && r.e.b.some(b => b.hit)) live.hit = 1; if (live.t > 13) { live.m.last = live.hit ? 'hit' : R() < .6 ? 'missed' : 'ignored'; if (r.car && r.car.st === 1) r.car.s = -1; live = null; save(); } return; }
  if (calm || (next -= dt) > 0) return; if (ev.H || ev.V || A.N.scene || flow.kind?.[0] === 'd' || flow.kind === 'bu') { next = 4; return; } next = start() ? rr(48, 80) : 6; }
