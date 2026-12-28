// Geometry, textures, instancing and the district dresser.
import * as THREE from 'three';
import * as S from './shaders.js';
import { track, N, ROWS, table, DIST } from './track.js';
const rr = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const attr = (a, n) => new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), n);

export const U = {};
const u = (k, v) => U[k] = { value: v };
const pathTex = new THREE.DataTexture(table, N, ROWS, THREE.RGBAFormat, THREE.FloatType);
pathTex.minFilter = pathTex.magFilter = THREE.NearestFilter; pathTex.needsUpdate = true;
u('uPath', pathTex);
for (const [k, v] of Object.entries({ uS: 0, uBk: 1, uMir: 1, uT: 0, uBeat: 0, uDance: 0, uAwake: 0, uLean: 0, uGust: 0, uHaze: 0, uFlood: 0, uPX: 0, uFlash: 0, uDisco: 0, uLampK: 1, uBeam: 1, uFog: .003, uDark: 0, uWet: .7, uRain: 0, uSnow: 0, uDrunk: 0, uFold: 0, uSkid: 0, uWarp: 0, uMarkN: 0, uMB: 0 })) u(k, v);
u('uGr', new THREE.Vector4(1.32, 1.14, 0, 1)); u('uGs', new THREE.Vector4(1, 1, .9, 0)); u('uGt', new THREE.Vector3(1, 1, 1)); u('uEye', new THREE.Vector3()); export const dbl = { value: new THREE.Vector3() }, dbl0 = { value: new THREE.Vector3() };
u('uPt', new THREE.Vector4(0, -99, 0, 1)); u('uPtC', new THREE.Vector3()); u('uBoltP', new THREE.Vector4(0, 80, 0, 0));
u('uSkyC', new THREE.Color(.01, .01, .03)); for (const k of ['uShop', 'uStr', 'uGnd', 'uFac', 'uFae', 'uCld', 'uPan', 'uWatN']) u(k, null); u('uPanK', new THREE.Vector4(0, .4, 1, 0)); u('uWorld', new THREE.Matrix3()); u('uMoonK', 0); u('uThroat', 0); u('uCore', 400); u('uHigh', 0); u('uSkT', null); u('uFk', Array.from({ length: 12 }, () => new THREE.Vector4(2, 1, .2, .2))); u('uFcol', Array.from({ length: 12 }, () => new THREE.Vector4(.3, .28, .26, 1))); u('uLf', null); u('uLfB', 0); u('uShw', new THREE.Vector4(0, 0, 0, -1)); u('uCity4', new THREE.Vector4(.37, 0, .22, 1)); u('uFd', Array.from({ length: 12 }, () => new THREE.Vector4(12, 12, 4, 4)));
u('uAmb', new THREE.Color(.05, .05, .08)); u('uFogC', new THREE.Color(.03, .025, .05)); u('uSpec', new Float32Array(8));
u('uMark', Array.from({ length: 6 }, () => new THREE.Vector4())); 

{ // tileable fractal noise, one independent field per channel
  const n = 256, o = new Uint8Array(n * n * 4); let a = 1234567; const rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  for (let c = 0; c < 4; c++) { const f = new Float32Array(n * n); let amp = 1; for (let g = 8; g <= 256; g *= 2, amp *= .78) { const l = Float32Array.from({ length: g * g }, rnd), k = g / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x * k, v = y * k, x0 = u | 0, y0 = v | 0; let p = u - x0, q = v - y0; p = p * p * (3 - 2 * p); q = q * q * (3 - 2 * q); const x1 = (x0 + 1) % g, y1 = (y0 + 1) % g; f[y * n + x] += amp * ((l[y0 * g + x0] * (1 - p) + l[y0 * g + x1] * p) * (1 - q) + (l[y1 * g + x0] * (1 - p) + l[y1 * g + x1] * p) * q); } }
    let m = 0, s = 0; for (const v of f) m += v; m /= f.length; for (const v of f) s += (v - m) ** 2; s = Math.sqrt(s / f.length); for (let i = 0; i < f.length; i++) o[i * 4 + c] = Math.max(0, Math.min(255, 127.5 + (f[i] - m) / s * 44)); }
  const t = new THREE.DataTexture(o, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; u('uNoise', t); }

export function mat(v, f, extra = {}, opt = {}) { return new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: { ...U, ...extra }, ...opt }); }
const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };

export const root = new THREE.Group(), overlay = new THREE.Group();   // root is mirrored for reflections
export function mesh(g, m, parent = root, order = 0) { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; parent.add(o); return o; }

const quad = new THREE.PlaneGeometry(1, 1);
export const INSTS = [];
export class Inst {
  constructor(geo, material, cap, parent = root, order = 0) {
    const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); if (geo.index) g.setIndex(geo.index);
    this.cap = cap; this.p = 0; const D = this.D = new Float32Array(cap * 12), ib = this.ib = new THREE.InstancedInterleavedBuffer(D, 12, 1); ib.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(ib, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(ib, 4, 4)); g.setAttribute('iC', new THREE.InterleavedBufferAttribute(ib, 4, 8));
    g.instanceCount = cap; this.g = g; this.mesh = mesh(g, material, parent, order); INSTS.push(this); this.clear();
  }
  clear() { const D = this.D; D.fill(0); for (let i = 0; i < this.cap; i++) { D[i * 12 + 2] = -1e6; D[i * 12 + 8] = D[i * 12 + 9] = D[i * 12 + 10] = D[i * 12 + 11] = -1; } this.p = 0; this.dirty(); }
  set(i, a, b, c, d, e, f, g, h, j, k, l, m) { i *= 12; const D = this.D; D[i] = a; D[i + 1] = b; D[i + 2] = c; D[i + 3] = d; D[i + 4] = e; D[i + 5] = f; D[i + 6] = g; D[i + 7] = h; D[i + 8] = j; D[i + 9] = k; D[i + 10] = l; D[i + 11] = m; }
  add(a, b, c, d, e, f, g, h, j, k, l, m) { this.set(this.p, a, b, c, d, e, f, g, h, j, k, l, m); if (!this.full) { if (this.ib.updateRanges.length < 24) this.ib.addUpdateRange(this.p * 12, 12); else { this.ib.clearUpdateRanges(); this.full = true; } } this.p = (this.p + 1) % this.cap; this.ib.needsUpdate = true; }
  dirty() { this.ib.clearUpdateRanges(); this.full = true; this.ib.needsUpdate = true; }
  begin() { this.n = 0; }
  push(a, b, c, d, e, f, g, h, j, k, l, m) { if (this.n < this.cap) this.set(this.n++, a, b, c, d, e, f, g, h, j, k, l, m); }
  end() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.twins) for (const t of this.twins) { t.geometry.instanceCount = this.n; if (!this.n) t.visible = false; } if (this.n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, this.n * 12); this.ib.needsUpdate = true; } }
  shift(by) { for (let i = 0; i < this.cap; i++) this.D[i * 12 + 2] -= by; this.dirty(); }
}

// ---------- geometry ----------
function box(w = 1, h = 1, d = 1, x = 0, y = .5, z = 0, e = 0) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); g.setAttribute('aE', attr(new Float32Array(g.attributes.position.count).fill(e), 1)); g.deleteAttribute('uv'); return g; }
function merge(list) { const out = {}, idx = []; let off = 0; for (const g of list) { for (const k in g.attributes) (out[k] ||= []).push(...g.attributes[k].array); for (const i of g.index.array) idx.push(i + off); off += g.attributes.position.count; } const g = new THREE.BufferGeometry(); for (const k in out) g.setAttribute(k, attr(out[k], list[0].attributes[k].itemSize)); g.setIndex(idx); return g; }
function grid(cols, rows, fn) { // fn(col,rowD) -> {p,n,uv}
  const P = [], Nn = [], UV = [], I = []; const C = cols.length; for (const d of rows) for (const c of cols) { const o = fn(c, d); P.push(...o.p); Nn.push(...o.n); UV.push(...o.uv); }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < C - 1; i++) { const a = j * C + i; I.push(a, a + 1, a + C, a + 1, a + C + 1, a + C); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(P, 3)); g.setAttribute('normal', attr(Nn, 3)); g.setAttribute('aN', attr(Nn, 3)); g.setAttribute('aUV', attr(UV, 2)); g.setIndex(I); return g;
}
const rowsD = []; for (let d = -40; d <= 630; d += 5) rowsD.push(d);
const DS2 = { side: THREE.DoubleSide }; export const PRE = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

const gx = []; for (const x of [13.4, 15.5, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 52, 56, 60, 64, 68, 73, 78, 84, 90, 97, 104, 112, 121, 131, 142, 155, 170, 190]) gx.push(x); export const road = mesh(grid([...gx.slice().reverse().map(x => -x), -8.7, -7.2, -3.6, 0, 3.6, 7.2, 8.7, ...gx], rowsD, (x, d) => ({ p: [x, 0, -d], n: [0, 1, 0], uv: [x, d] })), mat(S.ROAD_V, S.ROAD_F, {}, DS2), overlay, 2);
export const water = mesh(grid([-900, -500, -320, -220, -160, -120, -92, -72, -58, -46, -36, -28, -20, 0, 24, 48, 80, 130, 220, 420, 900], rowsD, (x, d) => ({ p: [x, -14, -d], n: [0, 1, 0], uv: [x, d] })), mat(S.WATER_V, S.WATER_F, {}, DS2), overlay, 1);
const arch = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI, c = Math.cos(a), q = .62; arch.push([Math.sign(c) * Math.abs(c) ** q * 11, Math.sin(a) ** q * 8.2, i / 26, -c, -Math.sin(a)]); }
export const tube = mesh(grid(arch, rowsD, (a, d) => ({ p: [a[0], a[1], -d], n: [a[3], a[4], 0], uv: [a[2], d] })), mat(S.TUBE_V, S.TUBE_F, {}, DS2), root, 2);
const two = (x, y0, y1) => merge2([-1, 1].map(k => grid([y0, y1], rowsD, (y, d) => ({ p: [x * k, y, -d], n: [-k, 0, 0], uv: [y, d] }))));
function merge2(l) { return merge(l); }
export const rails = mesh(two(9.45, 0, 1.12), mat(S.RIB_V, S.RAIL_F, {}, { ...DS2, alphaToCoverage: true }), root, 3);
export const cables = mesh(two(10.6, 0, 66), mat(S.RIB_V, S.CABLE_F, {}, DS2), root, 3);

export const bld = new Inst(box(), mat(S.BLD_V, S.BLD_F), 620, root, 0);
bld.mesh.renderOrder = -1;
// a second drawing of the same instances with another shape: one buffer, two uses
export const share = (I, m, order, parent = overlay) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', quad.attributes.position); g.setIndex(quad.index); for (const k of ['iA', 'iB', 'iC']) g.setAttribute(k, I.g.attributes[k]); g.instanceCount = I.cap; const o = mesh(g, m, parent, order); (I.twins ||= []).push(o); return o; };
export const boxes = new Inst(box(), mat(S.BOX_V, S.BOX_F), 900, root, 0);
export const dyn = new Inst(box(), boxes.mesh.material, 220, root, 0);
export const lamps = new Inst(merge([box(.17, 8.5, .17, 0, 4.25, 0), box(2.1, .1, .12, -1, 8.45, 0), box(.95, .09, .34, -1.75, 8.36, 0, 1)]), mat(S.LAMP_V, S.LAMP_F, {}, DS2), 64, root, 0);
{ const t = new THREE.TorusGeometry(1, .02, 6, 56); t.setAttribute('aE', attr(new Float32Array(t.attributes.position.count), 1)); t.deleteAttribute('uv'); U.ring = t; }
export const rings = new Inst(U.ring, mat(S.BOX_V, S.BOX_F), 24, root, 0); delete U.ring;

// ---------- painted textures ----------
const CV = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = c => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false; return t; };
// signs.webp: 0-13 tall blade signs, 14-23 wide, 24-31 road signs
export const CELL = { tall: 14, wide: 24, hwy: 32 }; const BOXED = new Set([3, 6, 8, 11, 18, 19, 20, 21, 22, 23]); const glowOf = k => BOXED.has(k) ? .95 : 2.3;
let signTex; export const loadSigns = async () => { const t = await new THREE.TextureLoader().loadAsync('assets/signs.webp'); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; signTex = t; };
// what the city says to you, in dots
export const TALK = ['KEEP GOING', "DON'T GO HOME", 'ONE MORE', 'STAY', 'YOU AGAIN', 'FASTER', 'IT IS 2 AM', 'NOT YET', 'LAST DRINK 200 M', 'YOU LOOK GOOD', 'THE NIGHT LOVES YOU', 'NO SLEEP', 'FOLLOW ME', 'TURN IT UP', 'MISSED YOU', 'WE NEVER CLOSE', 'LEFT. NO, RIGHT', 'GREEN, FOR YOU', 'ALL ROADS: BAR', 'HE IS WAITING', 'DO NOT WAKE UP', 'SLOW IS BORING', 'NICE CAR', 'WHERE TO?', 'HOME', 'ONE MORE ROUND', '?', 'HOME 2 KM', 'HOME 3 KM', 'HOME 5 KM', 'HOME 9 KM', 'HOME: CLOSED'];
export const TK = { home: 24, more: 25, luck: 26, far: 27 };
function talkAtlas() { const [c, x] = CV(1024, 2048), [d, y] = CV(128, 32), col = ['#ffb01c', '#ff2f6e', '#ffffff', '#35d8ff', '#ff4b2a', '#7dff6a']; TALK.forEach((s, i) => { y.fillStyle = '#000'; y.fillRect(0, 0, 128, 32); y.fillStyle = i === 24 ? '#7dff6a' : i === 25 ? '#ff2f6e' : i === 26 ? '#ffb01c' : i > 26 ? '#ffb01c' : col[i * 5 % 6]; y.textAlign = 'center'; y.textBaseline = 'middle'; let f = 30; do { y.font = `700 ${f}px "Barlow Condensed"`; f--; } while (y.measureText(s).width > 122 && f > 9); y.fillText(s, 64, 17.5); const p = y.getImageData(0, 0, 128, 32).data, X = (i % 2) * 512, Y = (i >> 1) * 128; x.fillStyle = '#050506'; x.fillRect(X, Y, 512, 128); for (let v = 0; v < 32; v++) for (let u = 0; u < 128; u++) { const k = (v * 128 + u) * 4, m = Math.max(p[k], p[k + 1], p[k + 2]); if (m < 60) continue; const q = m / 255; x.fillStyle = `rgb(${p[k]},${p[k + 1]},${p[k + 2]})`; x.globalAlpha = q; x.fillRect(X + u * 4 + .4, Y + v * 4 + .4, 3.2, 3.2); } x.globalAlpha = 1; }); return tex(c); }
function iconAtlas() { // pickups
  const [c, x] = CV(1024, 256); const at = (i, col, f) => { x.save(); x.translate(i * 256, 0); x.lineWidth = 11; x.lineCap = x.lineJoin = 'round'; for (const [b, s, w] of [[30, col, 11], [14, col, 11], [3, '#ffffff', 4]]) { x.shadowBlur = b; x.shadowColor = col; x.strokeStyle = s; x.lineWidth = w; f(); } x.restore(); };
  const P = d => x.stroke(new Path2D(d));
  at(0, '#ff2a8a', () => P('M58 66 L198 66 L128 142 Z M128 142 L128 208 M90 208 L166 208 M76 86 L180 86 M150 66 L184 30'));
  at(1, '#2ad8ff', () => P('M108 40 L148 40 L148 68 Q176 84 176 112 L176 204 Q176 216 164 216 L92 216 Q80 216 80 204 L80 112 Q80 84 108 68 Z M80 128 L176 128 M80 176 L176 176'));
  at(2, '#3dff7a', () => P('M144 32 L76 142 L122 142 L108 224 L182 108 L134 108 Z'));
  at(3, '#ffc21f', () => P('M70 118 L186 118 L170 220 L86 220 Z M88 116 L80 50 L98 46 L108 114 M118 112 L116 30 L136 30 L138 112 M150 114 L162 44 L180 50 L170 116'));
  return tex(c);
}
export let signs, talk, trees, ppl, pplD, cones, pick3, carPlate = { value: null }; const flatTex = (n, l) => l;
export function buildTextures() {
  const sm = mat(S.SIGN_V, S.SIGN_F, { uAtlas: { value: signTex }, uGrid: { value: new THREE.Vector3(4, 8, 0) } }, { ...DS2, alphaToCoverage: true });
  const A2C = { ...DS2, alphaToCoverage: true }; talk = new Inst(quad, mat(S.SIGN_V, S.SIGN_F, { uAtlas: { value: talkAtlas() }, uGrid: { value: new THREE.Vector3(2, 16, 0) } }, A2C), 40, root, 1);
  trees = new Inst(quad, mat(S.TREE_V, S.TREE_F, { uAtlas: { value: T2.tree } }, A2C), 620, root, 1); ppl = new Inst(quad, mat(S.PPL_V, S.PPL_F, { uAtlas: { value: T2.ppl } }, A2C), 620, root, 1); pplD = new Inst(quad, ppl.mesh.material, 12, root, 1); cones = new Inst(quad, mat(S.CONE_V, S.CONE_F, {}, { ...DS2, ...ADD }), 64, root, 7);
  const im = mat(S.SIGN_V, S.SIGN_F, { uAtlas: { value: iconAtlas() }, uGrid: { value: new THREE.Vector3(4, 1, 0) } }, { ...DS2, ...ADD });
  signs = new Inst(quad, sm, 460, root, 1); signHook(); const au = { uAtlas: { value: signTex }, uGrid: { value: new THREE.Vector3(4, 8, 0) } };
  glows.push(share(lamps, mat(S.HALOL_V, S.HALO_F, { uDbl: dbl0 }, ADD), 7), share(signs, mat(S.HALOS_V, S.HALO_F, { ...au, uDbl: dbl0 }, ADD), 7)); smears.push(share(lamps, mat(S.STREAKL_V, S.STREAK_F, {}, ADD), 5), share(signs, mat(S.STREAKS_V, S.STREAK_F, au, ADD), 5), streaks.mesh);
  doubles.push(share(lamps, mat(S.HALOL_V, S.HALO_F, { uDbl: dbl }, ADD), 7), share(signs, mat(S.HALOS_V, S.HALO_F, { ...au, uDbl: dbl }, ADD), 7), share(fx, mat(S.FX_V, S.FX_F, { uDbl: dbl }, PRE), 8)); pick3 = new Inst(quad, im, 12, root, 6);
  const [c, x] = CV(256, 64); x.fillStyle = '#e9e4d2'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#16244f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 50px Overpass, sans-serif'; x.fillText('4 MIN', 128, 36); carPlate.value = tex(c);
}

// ---------- cars: lofted bodies, detail drawn analytically in the shader ----------
const K = (keys, z) => { if (z <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (z <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; let t = (z - a) / (b - a); t = t * t * (3 - 2 * t) * .6 + t * .4; return va + (vb - va) * t; } return keys[keys.length - 1][1]; };
export const CARS = {
  player: { belt: [[-2.26, .56], [-2.05, .66], [-1.4, .79], [-.8, .87], [0, .90], [1, .95], [1.75, .985], [2.26, .97]], roof: [[-.86, .875], [-.1, 1.15], [.22, 1.215], [.6, 1.205], [1.1, 1.13], [1.8, .99]], w: [[-2.26, .70], [-2.1, .86], [-1.75, .95], [-1.3, .985], [-.5, .93], [.2, .93], [1.0, 1.0], [1.5, 1.015], [2.0, .97], [2.26, .86]], y0: .17, A: [-.84, .02, .86, 1.74], B: [.22, .60, .80, 0], wr: .70, wh: [-1.38, 1.37], r: .355, trim: .27, br: 1.135, tum: .86 },
  sedan: { belt: [[-2.35, .60], [-2.15, .76], [-1.3, .90], [-.75, .96], [1.3, 1.02], [2.2, 1.04], [2.35, .98]], roof: [[-.85, .965], [-.05, 1.40], [.45, 1.46], [.95, 1.42], [1.72, 1.04]], w: [[-2.35, .70], [-2.15, .84], [-1.5, .915], [1.5, .92], [2.15, .86], [2.35, .76]], y0: .22, A: [-.83, .0, .98, 1.68], B: [.36, .70, .86, 1], wr: .72, wh: [-1.42, 1.40], r: .33, trim: .33, br: 1.36, tum: .88 },
  suv: { belt: [[-2.3, .74], [-2.15, .98], [-1.2, 1.10], [-.85, 1.14], [2.1, 1.18], [2.3, 1.12]], roof: [[-.95, 1.145], [-.3, 1.68], [.2, 1.76], [1.6, 1.72], [2.05, 1.60], [2.22, 1.19]], w: [[-2.3, .78], [-2.1, .92], [-1.5, .97], [1.6, .97], [2.1, .93], [2.3, .86]], y0: .28, A: [-.93, -.22, 1.95, 2.24], B: [.35, .88, 1.02, 1], wr: .80, wh: [-1.42, 1.42], r: .39, trim: .46, br: 1.62, tum: .92 },
  bus: { belt: [[-5.5, 1.2], [-5.35, 1.38], [5.4, 1.38], [5.5, 1.3]], roof: [[-5.5, 2.95], [-5.2, 3.2], [5.3, 3.2], [5.5, 3.0]], w: [[-5.5, 1.12], [-5.2, 1.24], [5.3, 1.24], [5.5, 1.16]], y0: .32, A: [-5.6, -5.22, 9, 9.5], B: [-3, .72, 1.05, 2], wr: .95, wh: [-3.4, 3.1], r: .48, trim: .5, br: 9, tum: .995 },
  truck: { belt: [[-6.2, 1.1], [-6.0, 1.45], [6.1, 1.45], [6.2, 1.45]], roof: [[-6.2, 1.6], [-5.5, 2.75], [-4.3, 2.95], [-4.15, 2.95], [-4.0, 3.7], [6.2, 3.7]], w: [[-6.2, 1.08], [-5.9, 1.2], [-4.2, 1.2], [-4.0, 1.26], [6.2, 1.26]], y0: .45, A: [-6.15, -5.5, 9, 9.5], B: [-5.1, .85, .75, 3], wr: .97, wh: [-4.7, 4.4], r: .52, trim: .7, br: 9, tum: .995 },
};
function loft(c) {
  const F = c.belt[0][0], R = c.belt[c.belt.length - 1][0], nz = 44, P = [], G = [], I = []; let M = 0; const ring = (z, k) => {
    const w = K(c.w, z), yb = K(c.belt, z), inR = z > c.roof[0][0] && z < c.roof[c.roof.length - 1][0], yr = Math.max(yb + .015, inR || c.B[3] > 1 ? K(c.roof, z) : 0), g = Math.min(1, (yr - yb) / .22), y0 = c.y0 + (z < F + .3 || z > R - .3 ? .05 : 0);
    const wt = w * (c.tum * g + .93 * (1 - g)), wr = w * (c.wr * g + .72 * (1 - g)), L = (a, b, t) => a + (b - a) * t;
    const h = [[0, y0, 0], [w * .86, y0, 0], [w * .965, y0 + .07, 0], [w * .995, L(y0, yb, .42), 0], [w, L(y0, yb, .68), 0], [w * .985, L(y0, yb, .88), 0], [w * .95, yb, .0], [wt, yb + .012 * (1 - g), .06], [L(wt, wr, .5) + .012, L(yb, yr, .52), .5], [wr, L(yb, yr, .93), .93], [wr * .86, yr + .012, 1.0], [wr * .5, yr + .035, 1.0], [0, yr + .045, 1.0]];
    const full = [...h.slice().reverse().map(([x, y, a]) => [-x, y, a]).slice(0, -1), ...h]; M = full.length; for (const [x, y, a] of full) { P.push(x * k, y, z); G.push(g > .5 ? a : 0); } };
  const zs = []; for (let i = 0; i <= nz; i++) zs.push(F + (R - F) * i / nz); for (const z of [c.A[0], c.A[1], c.A[2], c.A[3], -4.16, -4.0]) if (z > F && z < R) zs.push(z); zs.push(F + .04, F + .1, R - .04, R - .1); zs.sort((a, b) => a - b);
  ring(F - .015, .0); ring(F, .93); for (const z of zs) ring(z, 1); ring(R, .94); ring(R + .015, .0); const Z = zs.length + 4;
  for (let j = 0; j < Z - 1; j++) for (let i = 0; i < M - 1; i++) { const a = j * M + i; I.push(a, a + 1, a + M, a + 1, a + M + 1, a + M); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(P, 3)); g.setAttribute('aG', attr(G, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export const cars = {};
export const ghost = { value: 0 };
export function buildCars() {
  for (const k in CARS) { const c = CARS[k], F = c.belt[0][0], R = c.belt[c.belt.length - 1][0]; const wm = Math.max(...c.w.map(a => a[1]));
    const m = mat(S.CAR_V, S.CAR_F, { kA: { value: new THREE.Vector4(...c.A) }, kB: { value: new THREE.Vector4(...c.B) }, kC: { value: new THREE.Vector4(F, R, wm, c.r) }, kD: { value: new THREE.Vector4(c.wh[0], c.wh[1], c.br, c.trim) }, uPlate: carPlate, uTail: { value: k === 'player' ? 1.5 : 1 }, uMetal: { value: k === 'player' ? 1 : .45 }, uGhost: k === 'player' ? ghost : { value: 0 } }, DS2);
    cars[k] = new Inst(loft(c), m, k === 'player' ? 1 : k === 'sedan' ? 34 : 18, root, 0); cars[k].len = R - F; cars[k].w = wm; cars[k].def = c; }
}
const wg = new THREE.CylinderGeometry(1, 1, 1, 22, 1); wg.rotateZ(Math.PI / 2);
export const wheels = new Inst(wg, mat(S.WHEEL_V, S.WHEEL_F), 160, root, 0);
const flat = new THREE.PlaneGeometry(1, 1); flat.rotateX(-Math.PI / 2);
export const shadows = new Inst(flat, mat(S.DEC_V, S.SHAD_F, {}, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor }), 170, overlay, 3);
export const pools = new Inst(flat, mat(S.DEC_V, S.POOL_F, {}, ADD), 130, overlay, 4);
export const fx = new Inst(quad, mat(S.FX_V, S.FX_F, { uDbl: dbl0 }, PRE), 900, root, 8);
export const streaks = new Inst(quad, mat(S.STREAK_V, S.STREAK_F, {}, ADD), 64, overlay, 5);
export const glows = [], smears = [], doubles = [];
export const lidU = { uLid: { value: new THREE.Vector4() }, uCopA: { value: new THREE.Vector4() }, uT: U.uT }; { const t = new THREE.BufferGeometry(); t.setAttribute('position', attr([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); lidU.g = t; }
export const lid = mesh(lidU.g, new THREE.ShaderMaterial({ vertexShader: S.LID_V, fragmentShader: S.LID_F, uniforms: lidU, transparent: true, depthTest: false, depthWrite: false }), overlay, 30); lid.visible = false;
const bg = new THREE.SphereGeometry(1, 40, 28); bg.setAttribute('aE', attr(new Float32Array(bg.attributes.position.count), 1)); bg.deleteAttribute('uv');
export const balls = new Inst(bg, mat(S.BOX_V, S.BALL_F), 10, root, 0);

{ const g = new THREE.BufferGeometry(), a = 1.5, L = 11, h = 2.1, v = [[-a, 0, L], [a, 0, L], [a, h, 0], [-a, h, 0], [-a, 0, 0], [a, 0, 0]], f = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [1, 5, 2], [4, 3, 2], [4, 2, 5]], P = []; for (const t of f) for (const i of t) P.push(...v[i]); g.setAttribute('position', attr(P, 3)); g.setIndex([...Array(18).keys()]); g.computeVertexNormals(); g.setAttribute('aE', attr(new Float32Array(18), 1)); U.wg = g; }
export const ramps = new Inst(U.wg, mat(S.BOX_V, S.RAMP_F, {}, DS2), 6, root, 0); delete U.wg;
const pic = async u => { const b = await (await fetch('assets/' + u)).blob(); try { return await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch { return await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(b); }); } };
const T2 = {}; const t2 = async (f, o = {}) => { const i = await new THREE.TextureLoader().loadAsync('assets/' + f); i.colorSpace = THREE.NoColorSpace; i.generateMipmaps = true; i.minFilter = THREE.LinearMipmapLinearFilter; i.anisotropy = 4; Object.assign(i, o); i.needsUpdate = true; return i; };
// texture arrays are filled one slice at a time from plain pictures; rgb from one, alpha from a channel of another
let rc, rx; const read = (im, x, y, w, h) => { if (!rc) { rc = document.createElement('canvas'); rx = rc.getContext('2d', { willReadFrequently: true }); } if (rc.width !== w || rc.height !== h) { rc.width = w; rc.height = h; } rx.drawImage(im, x, y, w, h, 0, 0, w, h); return rx.getImageData(0, 0, w, h).data; };
function stack(w, h, n, fill, o = {}) { const D = new Uint8Array(w * h * n * 4), row = w * 4; for (let i = 0; i < n; i++) { const [a, m, ch] = fill(i); for (let y = 0; y < h; y++) { let p = (i * h + h - 1 - y) * row, q = y * row; for (let x = 0; x < w; x++, p += 4, q += 4) { D[p] = a[q]; D[p + 1] = a[q + 1]; D[p + 2] = a[q + 2]; D[p + 3] = m[q + ch]; } } } const t = new THREE.DataArrayTexture(D, w, h, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; Object.assign(t, o); t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; t.needsUpdate = true; return t; }
export async function loadRooms() { U.uShop.value = await t2('shop.webp', { flipY: true, anisotropy: 8 }); }
export async function loadCity() { const [c, e, m, h, d] = await Promise.all([pic('fac-c.webp'), pic('fac-e.webp'), pic('fac-m.webp'), pic('fac-h.webp'), (await fetch('assets/fac.json')).json()]); d.forEach((v, i) => U.uFd.value[i].set(...v)); const at = (im, i, n) => read(im, (i % 4) * n, (i >> 2) * n, n, n).slice(); U.uFac.value = stack(768, 768, 12, i => { const C = at(c, i, 768), M = at(m, i, 768), s = [0, 0, 0]; let k = 0; for (let q = 0; q < C.length; q += 4 * 97) if (M[q] < 60) { s[0] += (C[q] / 255) ** 2; s[1] += (C[q + 1] / 255) ** 2; s[2] += (C[q + 2] / 255) ** 2; k++; } if (k) U.uFcol.value[i].set(s[0] / k, s[1] / k, s[2] / k, 1); return [C, M, 0]; }, { anisotropy: 8 }); U.uFae.value = stack(512, 512, 12, i => [at(e, i, 512), at(h, i, 512), 1], { anisotropy: 4 }); for (const x of [c, e, m, h]) x.close && x.close(); }
export async function loadGround() { const [n, l, s, wn] = await Promise.all([pic('gnd-n.webp'), pic('gnd-l.webp'), t2('street.webp', { wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping }), t2('water.webp', { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping })]); U.uGnd.value = stack(512, 512, 5, i => [read(n, 0, i * 512, 512, 512).slice(), read(l, 0, i * 512, 512, 512), 0], { anisotropy: 8 }); U.uStr.value = s; U.uWatN.value = wn; }
export async function loadSky() { const [c, a, p, q] = await Promise.all([pic('cloud.webp'), pic('cloud-a.webp'), pic('pano.webp'), pic('pano-a.webp')]); const al = read(a, 0, 0, 512, 512).slice(); U.uCld.value = stack(512, 512, 2, i => [read(c, i * 512, 0, 512, 512), al, i]); const pa = read(q, 0, 0, 4096, 384).slice(); U.uPan.value = stack(4096, 384, 2, i => [read(p, 0, i * 384, 4096, 384), pa, i], { wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.ClampToEdgeWrapping }); }
export async function loadLife() { [T2.tree, T2.ppl] = await Promise.all([t2('tree.webp', { premultiplyAlpha: false }), t2('ppl.webp', { premultiplyAlpha: false })]); }

// ---------- set pieces ----------
function whaleGeo() {
  const P = [], I = [], F = [], nz = 60, nr = 28, prof = [[-29, .4], [-28, 2.6], [-24, 5.0], [-16, 6.6], [-6, 6.9], [6, 5.4], [18, 3.0], [27, 1.35], [32, .8]];
  for (let j = 0; j <= nz; j++) { const z = -29 + 61 * j / nz, r = K(prof, z); for (let i = 0; i <= nr; i++) { const a = i / nr * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); P.push(s * r * 1.02, c * r * (c > 0 ? .78 : .98) - (z < -14 && c < 0 ? .6 : 0), z); F.push(0); } }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nr; i++) { const a = j * (nr + 1) + i; I.push(a, a + nr + 1, a + 1, a + 1, a + nr + 1, a + nr + 2); }
  const fin = (pts, th, tag) => { const b = P.length / 3; for (const [x, y, z] of pts) { P.push(x, y + th, z, x, y - th, z); F.push(tag, tag); } const n = pts.length; for (let i = 1; i < n - 1; i++) { I.push(b, b + i * 2, b + i * 2 + 2, b + 1, b + i * 2 + 3, b + i * 2 + 1); } for (let i = 0; i < n; i++) { const a = b + i * 2, c = b + (i + 1) % n * 2; I.push(a, c, a + 1, c, c + 1, a + 1); } };
  for (const k of [-1, 1]) { fin([[k * 5.5, -2.6, -15], [k * 11, -4.2, -11], [k * 16, -5.6, -4], [k * 17.5, -6, 1], [k * 12, -4.6, -3.5], [k * 5.6, -3, -8]], .28, 1); fin([[0, 0, 29], [k * 4, .2, 30.5], [k * 9, .3, 35], [k * 11.5, .2, 40], [k * 6, .1, 37.5], [0, 0, 35.5]], .22, 2); }
  fin([[0, 5, 8], [0, 7.4, 13], [0, 5, 14]], .2, 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(P, 3)); g.setAttribute('aF', attr(F, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export const wh = { uWh: { value: new THREE.Vector4(0, -500, 0, 0) }, uWhA: { value: new THREE.Vector2() } };
export const whale = mesh(whaleGeo(), mat(S.WHALE_V, S.WHALE_F, wh, DS2), root, 1); whale.visible = false;
export const to = { uTo: { value: new THREE.Vector4() } };
{ const P = [], UV = [], I = [], n = 40, m = 44; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; P.push(Math.cos(a), j / m, Math.sin(a)); UV.push(i / n, j / m); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(P, 3)); g.setAttribute('aUV', attr(UV, 2)); g.setIndex(I); U.tg = g; }
export const tornado = new THREE.Group(); root.add(tornado); for (const [sh, o] of [[1, 6], [1.5, 7]]) mesh(U.tg, mat(S.TORN_V, S.TORN_F, { ...to, uSh: { value: sh } }, { ...DS2, transparent: true, depthWrite: false }), tornado, o); delete U.tg; tornado.visible = false;

// ---------- lightning. Three channels can be alive at once; each is regrown by midpoint displacement every time it fires
const BN = 620; export const bolts = Array.from({ length: 3 }, () => { const g = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['aO', 3], ['aW', 4]]) { const a = attr(new Float32Array(BN * 4 * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); } const I = []; for (let i = 0; i < BN; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); g.setIndex(I);
  const un = { uBo: { value: new THREE.Vector4() }, uBt: { value: new THREE.Vector4(0, 0, 0, .002) } }, m = mesh(g, mat(S.BOLT_V, S.BOLT_F, un, { ...DS2, ...ADD }), root, 9); m.visible = false; return { g, m, o: un.uBo.value, t: un.uBt.value, age: 9, I: 0, st: [] }; });
export function newBolt(x, s, o = {}) { // o: h cloud height, lean, near weight, lead seconds, cc = cloud to cloud
  const b = bolts.reduce((a, c) => c.age > a.age ? c : a), P = b.g.attributes.position.array, O = b.g.attributes.aO.array, A = b.g.attributes.aW.array, H = o.h || 130; let n = 0;
  const seg = (a, c, k, l0, l1) => { if (n >= BN) return; for (const [p, r, sd, l, e, i] of [[a, c, -1, l0, 1, 0], [a, c, 1, l0, 1, 1], [c, a, -1, l1, -1, 2], [c, a, 1, l1, -1, 3]]) { const v = n * 4 + i; P.set(p, v * 3); O.set(r, v * 3); A.set([sd, k, l, e], v * 4); } n++; };
  const G_ = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15, grow = (a, c, k, l0, l1, d, dev) => { if (d === 0) return seg(a, c, k, l0, l1); const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), r = [(a[0] + c[0]) / 2 + G_() * L * dev, (a[1] + c[1]) / 2 + G_() * L * dev * .35, (a[2] + c[2]) / 2 + G_() * L * dev * .6], lm = (l0 + l1) / 2; grow(a, r, k, l0, lm, d - 1, dev); if (d > 1 && k > .3 && Math.random() < (k > .9 ? .62 : .34)) { const f = rr(.25, .75) * (k > .9 ? 1 : .7), y = r[1] - H * (o.cc ? rr(-.05, .10) : rr(.10, .34)) * f, bx = r[0] + (Math.random() < .5 ? -1 : 1) * H * rr(.10, .36) * f; grow(r, [bx, Math.max(4, y), r[2] + G_() * H * .2], k * .52, lm, lm + .30 * f, Math.max(2, d - 1), dev * 1.15); } grow(r, c, k, lm, l1, d - 1, dev); };
  const top = [rr(-.28, .28) * H + (o.lean || 0), H, rr(-.1, .1) * H], end = o.cc ? [top[0] + rr(1.2, 2.2) * H * pick([-1, 1]), H * rr(.8, 1.05), rr(-.3, .3) * H] : [0, 0, 0]; grow(top, end, 1, 0, 1, 6, .17); for (let i = n * 12; i < P.length; i++) P[i] = O[i] = -9;
  for (const k in b.g.attributes) b.g.attributes[k].needsUpdate = true; b.g.setDrawRange(0, n * 6); b.o.set(x, s, 0, 0); b.age = 0; b.lead = o.lead ?? .10; b.near = o.near ?? 1; b.h = H; b.fall = o.fall ?? .0006; const N = 2 + (Math.random() * 3 | 0); b.st = Array.from({ length: N }, (_, i) => [i ? i * rr(.055, .11) : 0, i ? rr(.45, .95) : 1]); b.m.visible = true; return b; }
export function tickBolts(dt, px) { let f = 0, top = null; for (const b of bolts) { if (!b.m.visible) continue; b.age += dt; const u = b.age - b.lead; b.t.x = u < 0 ? (Math.floor(b.age / b.lead * 9) + Math.min(1, (b.age / b.lead * 9 % 1) * 2.5)) / 9 * 1.04 : 2; b.t.z = u < 0 ? 1 : Math.exp(-u / .05); let I = 0; if (u >= 0) { for (const [t, a] of b.st) if (u >= t) I += a * Math.exp(-(u - t) / .042); I += .22 * Math.exp(-u / .22); } b.t.y = Math.min(1.25, I); b.t.w = px; b.I = I * b.near; if (b.I > f) { f = b.I; top = b; } if (u > .9) b.m.visible = false; } return [Math.min(1.5, f), top]; }

export const marks = {}; { const mk = (g, f, o = {}) => { const u = { uM: { value: new THREE.Vector4(0, -900, 0, 1) } }, m = mesh(g, mat(S.MARK_V, f, u, { ...DS2, ...o }), root, 1); m.visible = false; return { m, u: u.uM.value }; };
  marks.globe = mk(new THREE.SphereGeometry(1, 48, 32), S.GLOBE_F); marks.wheel = mk(new THREE.PlaneGeometry(2, 2, 24, 24), S.WHEELB_F);
  const p = new THREE.ConeGeometry(1, 1, 4, 12); p.translate(0, .5, 0); p.rotateY(Math.PI / 4); marks.pyramid = mk(p, S.PYR_F); const bm = new THREE.CylinderGeometry(.03, .03, 9, 8, 24, true); bm.translate(0, 5.4, 0); const uv = bm.attributes.uv.array; for (let i = 0; i < uv.length; i += 2) uv[i] = -1; marks.pyramid.b = mesh(bm, mat(S.MARK_V, S.PYR_F, { uM: { value: marks.pyramid.u } }, { ...DS2, ...ADD }), root, 7); marks.pyramid.b.visible = false; }
// each district owns one landmark, set where its longest straight ends
export function placeMarks(S0, base_, seg, next) { for (const k in marks) { const q = marks[k]; let on = false; for (const g of [seg, next]) { if (!g || g.mark === undefined) { if (g) g.mark = ({ strip: ['wheel', 'globe'], downtown: ['pyramid', 'globe'], vegas: ['pyramid', 'globe', 'wheel'], coast: ['wheel'], bridge: ['wheel'], desert: ['pyramid', 'globe'], docks: ['wheel'], shuto: ['globe'] })[g.d]; if (g) g.mark = g.mark ? pick(g.mark) : ''; if (g) g.mside = pick([-1, 1]); } if (g && g.mark === k && !on) { const s = g.ms ?? g.s0 + 420, d = s - S0; if (d > -45 && d < 620) { on = true; const x = g.mside; if (k === 'globe') q.u.set(x * 64, 48, s - base_, 45); else if (k === 'wheel') q.u.set(x * 74, 60, s - base_, 54); else q.u.set(x * 105, 0, s - base_, 92); } } } q.m.visible = on; if (q.b) q.b.visible = on; } }

export const rainU = { uW: { value: new THREE.Vector4(0, 0, 1, 0) }, uOff: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3() }, uSnowy: { value: 0 }, uS: U.uS, uPX: U.uPX, uLampK: U.uLampK, uFlash: U.uFlash, uLA: { value: new THREE.Color() }, uLB: { value: new THREE.Color() } };
{ const n = 260, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', quad.attributes.position); g.setIndex(quad.index); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; U.rg = g; }
export const airU = { uW: { value: new THREE.Vector4(0, .12, 0, 0) }, uOff: { value: new THREE.Vector3() }, uC1: { value: new THREE.Color(.5, .5, .5) }, uC2: { value: new THREE.Color(.3, .3, .3) }, uLA: rainU.uLA, uLB: rainU.uLB, uS: U.uS, uPX: U.uPX, uLampK: U.uLampK, uFlash: U.uFlash, uT: U.uT };
export const air = mesh(U.rg, new THREE.ShaderMaterial({ vertexShader: S.AIR_V, fragmentShader: S.AIR_F, uniforms: airU, ...DS2 }), overlay, 3);
export const rain = mesh(U.rg, new THREE.ShaderMaterial({ vertexShader: S.RAIN_V, fragmentShader: S.RAIN_F, uniforms: rainU, ...DS2, ...ADD }), overlay, 9); rain.visible = false;
export const splU = { uAmt: { value: 0 } }; { const g = U.rg.clone(); g.instanceCount = 90; U.sg = g; } export const spl = mesh(U.sg, mat(S.SPL_V, S.SPL_F, { ...splU, uLA: rainU.uLA, uLB: rainU.uLB }, { ...DS2, ...ADD }), overlay, 9); spl.visible = false; delete U.rg; delete U.sg;

// ---------- the light field: every sign pours its own colour into a small grid along the street
const LW = 16, LH = 160, LC = 4.5, lA = new Float32Array(LW * 2 * LH * 3), lP = new Uint8Array(LW * 2 * LH * 4), lR = new Int32Array(LH).fill(-1); let lDirty = true, SC = null;
{ const t = new THREE.DataTexture(lP, LW * 2, LH); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; U.uLf.value = t; }
export function glowAt(x, y, S, r, g, b, pw) { const c0 = Math.floor(S / LC); for (let k = -4; k <= 4; k++) { const c = c0 + k; if (c < 0) continue; const row = c % LH; if (lR[row] !== c) { if (lR[row] > c) continue; lR[row] = c; lA.fill(0, row * LW * 6, (row + 1) * LW * 6); } const dz = (c + .5) * LC - S; for (let h = 0; h < 2; h++) { const dy = (h ? 9 : 1) - y; for (let i = 0; i < LW; i++) { const dx = i * 2 - 15 - x, d2 = dx * dx + dy * dy + dz * dz, e = pw / (d2 + 6) * Math.max(0, 1 - d2 / 420), o = (row * LW * 2 + h * LW + i) * 3; lA[o] += r * e; lA[o + 1] += g * e; lA[o + 2] += b * e; } } } lDirty = true; }
export function lfTick(S, b) { U.uLfB.value = b; if (!lDirty) return; lDirty = false; for (let i = 0, j = 0; j < lA.length; i += 4, j += 3) { lP[i] = Math.min(255, Math.sqrt(lA[j] / 5) * 255); lP[i + 1] = Math.min(255, Math.sqrt(lA[j + 1] / 5) * 255); lP[i + 2] = Math.min(255, Math.sqrt(lA[j + 2] / 5) * 255); lP[i + 3] = 255; } U.uLf.value.needsUpdate = true; }
export function lfClear() { lR.fill(-1); lA.fill(0); lDirty = true; }
function signHook() { const im = signTex.image, c = document.createElement('canvas'), n = 32; c.width = 4; c.height = 8; const x = c.getContext('2d', { willReadFrequently: true }); const k = document.createElement('canvas'); k.width = 128; k.height = 256; const kx = k.getContext('2d', { willReadFrequently: true }); kx.drawImage(im, 0, 0, 128, 256); const D = kx.getImageData(0, 0, 128, 256).data; SC = Array.from({ length: n }, (_, q) => { const s = [0, 0, 0]; for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const o = (((q >> 2) * 32 + j) * 128 + (q % 4) * 32 + i) * 4, a = D[o + 3] / 255; for (let e = 0; e < 3; e++) s[e] += (D[o + e] / 255) ** 2.2 * a; } return s.map(v => v / 1024); });
  const add = signs.add.bind(signs); signs.add = (X, Y, Z, r, w, h, f, sd, kd, a, b, gl) => { add(X, Y, Z, r, w, h, f, sd, kd, a, b, gl); const c = SC[kd]; if (c) glowAt(X, Y, Z + base, c[0], c[1], c[2], Math.min(60, w * h) * gl * 1.5); }; }
// ---------- dressing the districts ----------
const cur = {}; let base = 0;
let CL = null; export const useClutter = c => { CL = c; c.init({ glow: (x, y, z, r, g, b, p) => glowAt(x, y, z + base, r, g, b, p), man: (x, z) => addMan(x, z), tree: (x, z) => tree(pick([2, 3, 5]), x, z, rr(5, 8), { lit: chance(.5) ? 1 : 0 }), jet: (x, z) => jets.push([x, z + base]), laser: (x, y, z, h, sd) => lasers.push([x, y, z + base, h, sd]), tree2: (x, z) => tree(pick([6, 7]), x, z, rr(9, 13), { lit: 1 }) }); }; export const jets = [], lasers = [];
let KIT = null; export const useKit = k => { KIT = k; };
const all = () => [bld, boxes, lamps, rings, signs, talk, trees, ppl, cones, ...(KIT ? KIT.all : [])];
// split grammar: lot -> podium, tower, setback, crown -> roof furniture
function massing(sd, x0, z, dep, H, w, lit, style, hue, crown, low) {
  const X = (x, d) => sd * (x + d / 2), B = (x, y, d, h, wd, c = crown, l = lit, st = style, dz = 0) => { const q = Math.random(); bld.add(X(x, d), y, z + dz, 0, d, h, wd, q, l, st, hue, c); if (KIT && x < 34 && h > 4 && c < 3) { KIT.facade(sd, x, y, z + dz, h, wd, st, q, U.uFd.value[st] ? U.uFd.value[st].toArray() : [12, 12, 4, 4], y < .5); if (y + h < 60) KIT.rooftop(sd, x, y + h, z + dz, d, wd, q); } }, K = [.09, .09, .10];
  const mast = (x, y, h, dz = 0) => { boxes.add(sd * x, y, z + dz, 0, .22, h, .22, 0, ...K, 0); boxes.add(sd * x, y + h, z + dz, 0, .5, .5, .5, 0, 1.2, .02, .06, 1); };
  if (low) { // walk-up block: roofline of huts, tanks, aerials and sign frames
    B(x0, 0, dep, H, w); const n = 1 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) { const hw = rr(2.4, 5), hd = rr(3, 7), hh = rr(2.2, 4.4), dz = rr(-w / 2 + hw / 2 + .4, w / 2 - hw / 2 - .4); if (Math.random() < .55) B(x0 + rr(1, 6), H, hd, hh, hw, 0, .6, 0, dz); else { const tx = x0 + rr(2, 7); for (const q of [-.8, .8]) boxes.add(sd * tx, H, z + dz + q, 0, 1.7, 1.5, .12, 0, ...K, 0); boxes.add(sd * tx, H + 1.5, z + dz, 0, 2.2, 2.1, 2.2, 0, .16, .13, .12, 0); } } if (Math.random() < .5) mast(x0 + 2, H, rr(4, 9), rr(-w / 3, w / 3)); return; }
  const ph = rr(8, 15), t = Math.random(), ins = rr(1.5, 4.5);
  B(x0, 0, dep, ph, w, crown === 3 ? 1 : crown);                                                   // podium
  if (t < .4) { const h2 = H * rr(.6, .78); B(x0 + ins, ph, dep - ins, h2 - ph, w * .88); B(x0 + ins + 3, h2, dep - ins - 5, H - h2, w * .62, Math.max(1, crown)); mast(x0 + ins + 8, H, rr(9, 24)); } // stepped
  else if (t < .7) { const g = w * .46; B(x0 + ins, ph, dep - ins, H - ph, g, crown, lit, style, -w * .25); B(x0 + ins + 2, ph, dep - ins - 2, (H - ph) * rr(.72, .95), g, crown === 3 ? 1 : crown, lit, style, w * .25); boxes.add(sd * (x0 + ins + 6), ph + (H - ph) * .5, z, 0, 5, 2.4, w * .2, 0, .12, .12, .14, 0); } // twins with a bridge
  else { B(x0 + ins * .6, ph, dep - ins, H - ph, w * .94); if (Math.random() < .6) B(x0 + ins + 3, H, dep * .4, rr(4, 9), w * .5, 1); if (Math.random() < .5) mast(x0 + 7, H, rr(6, 18)); }
}
export const F = { hka: 0, hkb: 1, brick: 2, deco: 3, office: 4, conc: 5, condo: 6, casino: 7, euro: 8, ware: 9, hotel: 10, blue: 11 };
const FS = { strip: [0, 0, 1, 1, 2], downtown: [4, 4, 11, 11, 5, 6, 10], vegas: [7, 7, 10, 6], coast: [3, 3, 3, 10], oldtown: [8, 8, 8, 2], docks: [9, 9, 2], shuto: [4, 11, 5, 6, 1] };
export const parked = []; const KEYS = ['cl', 'cr', 'L', 'R', 'L2', 'R2', 'nL', 'nR', 'wire', 'lamp', 'tree', 'g', 't', 'r', 'p', 'pk', 'tk', 'dk'];
export function resetWorld() { lfClear(); for (const i of all()) i.clear(); for (const k of KEYS) cur[k] = -36; Object.assign(cur, { nR: -30, g: 220, t: -240, r: -30, tk: 150, home: 0 }); jets.length = 0; lasers.length = 0; parked.length = 0; base = 0; }
export function dressFrom(S) { for (const k of KEYS) cur[k] = S - 24; cur.lamp = Math.ceil((S - 40) / 36) * 36; cur.t = Math.ceil((S + 1) / 240) * 240; cur.r = Math.ceil((S - 40) / 60) * 60; cur.g = S + 260; cur.tk = S + 150; cur.nR = S - 18; }
export function rebase(by) { base += by; for (const i of all()) i.shift(by); }
const city = d => d === 'strip' || d === 'downtown' || d === 'vegas' || d === 'coast' || d === 'oldtown', chance = p => Math.random() < p;
const box3 = (x, y, z, w, h, d, c, e = 0, rot = 0) => boxes.add(x, y, z, rot, w, h, d, 0, c[0], c[1], c[2], e);
const tree = (k, x, z, H, o = {}) => trees.add(x, -.15, z, 0, H * .5, H, 1, Math.random(), k, chance(.5) ? 1 : 0, o.autumn || 0, o.lit || 0);
const say = (k, x, y, z, w, rot = 0, g = 3.2) => talk.add(x, y, z, rot, w, w / 4, 1, Math.random(), k, 0, 0, g);
const HUES = [.02, .11, .33, .47, .62, .78];
function container(x, z, y, rot) { const c = [[.32, .05, .04], [.05, .14, .28], [.30, .19, .04], [.06, .20, .14], [.24, .24, .24], [.26, .09, .03]][Math.random() * 6 | 0]; box3(x, y, z, 2.45, 2.6, 12.2, c, 0, rot); }
const addMan = (x, z) => { const who = chance(.62) ? 0 : 1, h = who ? rr(1.98, 2.12) : rr(1.88, 2.05), r = Math.random(); if (r < .6) ppl.add(x, 0, z, 0, h * .5, h, 0, Math.random(), chance(.7) ? 0 : 1, 0, 16, Math.random()); else ppl.add(x, 0, z, 0, h * .5, h, 0, Math.random(), 4 + who, chance(.5) ? 0 : 8, 8, Math.random()); };
function plaza(sd, g) { if (g.plz) return; g.plz = 1; const z = g.ms - base, d = [.05, .05, .06]; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; box3(sd * 64 + Math.cos(a) * 30, -.1, z + Math.sin(a) * 30, 5, 7.5, 5, d, 0, -a); box3(sd * 64 + Math.cos(a) * 33, 5.2, z + Math.sin(a) * 33, 9, .3, .3, [1, .55, .22], .9, -a); } box3(sd * 16.5, -.1, z, 1.2, .9, 112, [.10, .10, .11]); box3(sd * 21.5, -.1, z, 1.2, .9, 112, [.10, .10, .11]); box3(sd * 19, -.1, z, 4.4, .5, 111, [.02, .10, .14], .25); for (let i = -14; i <= 4; i++) if (Math.abs(i) > 2) tree(pick([6, 7]), sd * (i < -4 ? pick([18, 26, 34]) : 26), z + i * 13, rr(10, 14), { lit: 1 }); box3(sd * 24, -.1, z - 122, 19, .5, 128, [.07, .09, .06]); }
export function dress(until, b) {
  base = b; const seg = s => track.segAt(s);
  for (let q = 0; q < 2; q++) { const key = q ? 'R' : 'L', sd = q ? 1 : -1; while (cur[key] < until) {
    const s = cur[key], g = seg(s), d = g.d; if (d === 'coast' && sd < 0) { cur[key] += 12; continue; }
    if (g.mark === 'globe' && sd === g.mside && s > g.ms - 190 && s < g.ms + 60) { plaza(sd, g); cur[key] = Math.min(g.s1, g.ms + 60); continue; }
    if (city(d)) {
      const st = d === 'strip', old = d === 'oldtown', veg = d === 'vegas', co = d === 'coast', N_ = g.dna, towers = co && N_.tall > 1.05; let w = towers ? rr(20, 36) : st ? rr(12, 26) : old ? rr(11, 20) : co ? rr(16, 30) : veg ? rr(30, 52) : rr(20, 38); if (g.s1 - s < 12) { cur[key] = g.s1; continue; } w = Math.min(w, g.s1 - s);
      const H = st ? rr(11, 30) : old ? 4.6 + 3.7 * (2 + Math.random() * 3 | 0) : co ? towers ? rr(34, 95) * N_.tall : 4.6 + 3.3 * (2 + Math.random() * 3 | 0) : veg ? rr(60, 130) * N_.tall : rr(36, 120) * N_.tall * (chance(.2) ? 1.35 : 1), dep = rr(18, 26), hue = (N_.key + pick([0, .5, .08, -.08, .33])) % 1, x0 = old ? 11.6 : 14;
      const crown = old ? 0 : co ? (chance(.75) ? pick([1, 2]) : 0) : chance((veg ? .40 : st ? .09 : .16) * N_.loud) ? 3 : chance((veg ? .7 : .22) + N_.crown * .5) ? pick([1, 1, 2]) : 0, sty = pick(old ? FS[d] : N_.glass && !st ? [4, 11, 10, 6] : N_.fs);
      if (veg) { const ph = rr(8, 13); bld.add(sd * (x0 + dep / 2), 0, s + w / 2 - base, 0, dep, ph, w - 1, Math.random(), .8, 7, hue, chance(.22) ? 3 : 2); massing(sd, x0 + rr(8, 16), s + w / 2 - base, 24, H, w * .8, rr(.45, .7), sty, hue, crown, false); }
      else massing(sd, x0, s + w / 2 - base, dep, H, w - .3, st ? rr(.35, .62) : old ? rr(.3, .5) : co ? rr(.4, .65) : rr(.26, .5), sty, hue, crown, st || old || co && !towers);
      if ((d === 'downtown' && chance(.35)) || (veg && chance(.8))) { const k = 18 + (Math.random() * 6 | 0), z2 = veg ? rr(9, 13) : 8; signs.add(sd * (x0 - .08), veg ? rr(8, 11) : rr(6.6, 8.6), s + w / 2 - base, -sd * Math.PI / 2, z2, z2 / 2, 1, Math.random(), k, 0, 0, glowOf(k)); }
      cur[key] += w + (chance(old ? .05 : .14) ? 5 : 0);
    } else if (d === 'docks') { // warehouses, container stacks, gantry cranes
      const w = rr(18, 40); if (g.s1 - s < 16) { cur[key] = g.s1; continue; } const z = s + w / 2 - base, r = Math.random(); if (r < .42) massing(sd, rr(16, 24), z, 26, rr(11, 18), w - 2, .3, F.ware, .1, 0, true); else { for (let i = 0; i < w / 12.8; i++) for (let j = 0; j < 3; j++) { const n = Math.random() * 4.4 | 0; for (let k = 0; k < n; k++) container(sd * (16 + j * 2.9), s + 6.4 + i * 12.8 - base, k * 2.62, 0); } }
      if (chance(.22)) { const c = [.34, .10, .03], x = sd * 40; for (const a of [-9, 9]) for (const e of [-7, 7]) box3(x + a, 0, z + e, 1.1, 34, 1.1, c); box3(x, 33, z - 7, 19, 1.6, 1.2, c); box3(x, 33, z + 7, 19, 1.6, 1.2, c); box3(x - sd * 14, 35, z, 62, 1.8, 2.6, c); box3(x - sd * 3, 36, z, 5, 3, 4, [.5, .5, .5]); for (const e of [-1, 1]) box3(x + e * 28 - sd * 14, 37, z, .7, .7, .7, [1.4, .06, .04], 1); } cur[key] += w + 3;
    } else if (d === 'shuto') { const w = rr(20, 36); if (g.s1 - s < 14) { cur[key] = g.s1; continue; } const H = rr(46, 150), x = rr(14, 30), z = s + w / 2 - base, cr = chance(.2) ? 3 : chance(.4) ? pick([1, 2]) : 0; bld.add(sd * (x + 12), -34, z, 0, 24, H, w - 2, Math.random(), rr(.35, .6), pick(FS.shuto), Math.random(), cr); if (chance(.45)) { const k = 14 + (Math.random() * 10 | 0); signs.add(sd * (x - 1), rr(5, 13), z, -sd * 1.1, 9, 4.5, 1, Math.random(), k, 0, 0, glowOf(k)); } if (H > 60) boxes.add(sd * (x + 6), H - 34, z, 0, .3, rr(5, 14), .3, 0, .09, .09, .1, 0); cur[key] += w + rr(0, 10);
    } else if (d === 'desert') { // motels, billboards, nothing
      const z = s - base; if (chance(.16)) { const L = rr(26, 40), x = sd * rr(26, 36); bld.add(x, -4.4, z, 0, 9, 8.4, L, Math.random(), .5, 10, .02, 1); box3(x - sd * 5.6, 3.4, z, 2.6, .16, L, [.10, .09, .08]); for (let i = -L / 2 + 2; i < L / 2; i += 5) box3(x - sd * 5.0, 3.2, z + i, .5, .12, .3, [1, .72, .35], .8); const k = 14 + (Math.random() * 10 | 0), px = sd * 17; box3(px, 0, z - L / 2 - 6, .35, 9, .35, [.1, .1, .1]); signs.add(px, 11, z - L / 2 - 6, 0, 7.5, 3.75, 1, Math.random(), k, 0, 0, glowOf(k)); cur[key] += L + 90; }
      else if (chance(.12)) { const x = sd * rr(15, 20), k = 14 + (Math.random() * 10 | 0); for (const e of [-3, 3]) box3(x + e, 0, z, .3, 7, .3, [.12, .1, .08]); signs.add(x, 9.2, z, 0, 10, 5, 1, Math.random(), k, 0, 0, glowOf(k) * .8); cur[key] += 70; } else cur[key] += 26;
    } else { if (d === 'forest' && !g.gas && s - g.s0 > 420 && sd > 0) { g.gas = 1; const x = 26, z = s - base; box3(x, 5, z, 17, 1.0, 26, [.8, .05, .03], .55); box3(x, 4.86, z, 15.6, .14, 24.6, [.7, 1, .82], .8); for (const q of [-8, 8]) { box3(x, 0, z + q, .5, 5, .5, [.5, .5, .5]); box3(x, 0, z + q + 2, 1, 1.7, .7, [.7, .15, .1], .25); } box3(x + 17, 0, z, 9, 4.3, 24, [.5, .48, .44]); box3(x + 12.4, .6, z, .2, 2.6, 20, [1, .82, .55], .5); signs.add(x - 9.4, 8.5, z - 14, 0, 7, 3.5, 1, .1, 14, 0, 0, 3.4); } cur[key] += 12; }
  } }
  // neon hangs out over the road on both sides, two and three deep
  for (let q = 0; q < 2; q++) { const key = q ? 'nR' : 'nL', sd = q ? 1 : -1; while (cur[key] < until) { const s = cur[key], g = seg(s), d = g.d, st = d === 'strip'; if (d !== 'strip' && d !== 'downtown' && d !== 'vegas' && !(d === 'coast' && sd > 0) && d !== 'oldtown') { cur[key] += 12; continue; } const old = d === 'oldtown', X = old ? 11.2 : 13.4;
    const put = (k, tall, x, y, a, b) => signs.add(sd * x, y, s - base, rr(-.05, .05), a, b, tall ? -1 : 1, Math.random(), k, 0, 0, glowOf(k) * (old ? .6 : 1)); const arm = (x, y) => boxes.add(sd * (x + X + .4) / 2, y, s + .12 - base, 0, Math.max(.2, X + .4 - x), .13, .13, 0, .05, .05, .05, 0);
    if (Math.random() < (old ? 1 : .68)) { const wd = old ? rr(1.1, 1.7) : d === 'vegas' ? rr(3, 5) : rr(2.1, 3.7), x = X - wd / 2 - rr(0, old ? .3 : 1.8), y = rr(old ? 5.2 : 6.2, old ? 6 : 8.5) + wd; put(Math.random() * 14 | 0, 1, x, y, wd * 2, wd); arm(x - wd * .3, y + wd * .8); if (!old && Math.random() < .5) { const y2 = y + wd + rr(2.6, 4); put(Math.random() * 14 | 0, 1, 12.2, y2, wd * 1.7, wd * .85); arm(11, y2 + wd * .6); } }
    else { const wd = rr(5.4, 9), x = 13 - wd / 2, y = rr(7.6, 11.5) + wd * .2; put(14 + (Math.random() * 10 | 0), 0, x, y, wd, wd / 2); arm(x - wd * .42, y + wd * .27); arm(x - wd * .42, y - wd * .2); }
    cur[key] += (st ? rr(6.5, 11) : d === 'vegas' ? rr(9, 16) : old ? rr(26, 44) : rr(20, 38)) / g.dna.loud; } }
  while (cur.wire < until) { const s = cur.wire, d = seg(s).d, old = d === 'oldtown'; if (d === 'strip' || d === 'downtown' || old) { const h = Math.random(), c = old || h < .55 ? [1, .72, .36] : h < .8 ? [1, .05, .30] : [.05, .7, 1]; const lit = Math.random() < (old ? .95 : .66); boxes.add(0, rr(old ? 5.8 : 7.0, old ? 6.6 : 7.7), s - base, old ? rr(-.35, .35) : 0, old ? 23 : 26, lit ? .22 : .035, .03, 0, c[0], c[1], c[2], lit ? 2 : -1); } else if (d === 'desert') { const z = s - base; for (const sd of [-1, 1]) if (sd > 0 || chance(.0)) { box3(sd * 12.5, 0, z, .26, 9.5, .26, [.10, .075, .05]); } boxes.add(0, 7.6, z, 0, 25, .22, .03, 0, 1, .66, .30, 2); for (const sd of [-1, 1]) { box3(sd * 12.5, 0, z, .2, 7.9, .2, [.10, .075, .05]); glowAt(sd * 5, 7, z + base, 1, .55, .2, 26); } } cur.wire += d === 'strip' ? 13 : old ? 7.5 : d === 'desert' ? 19 : 21; }
  for (let q = 0; q < 2; q++) { const key = q ? 'R2' : 'L2', sd = q ? 1 : -1; while (cur[key] < until) { // skyline behind
    const s = cur[key], g = seg(s), d = g.d; if (g.mark === 'globe' && sd === g.mside && s > g.ms - 215 && s < g.ms + 60) { cur[key] = Math.min(g.s1, g.ms + 60); continue; } if (d === 'strip' || d === 'downtown' || d === 'vegas' || (d === 'coast' && sd > 0) || (d === 'oldtown' && chance(.45))) { let w = rr(26, 44); if (g.s1 - s < 20) { cur[key] = g.s1; continue; } w = Math.min(w, g.s1 - s); const H = d === 'strip' ? rr(42, 105) : d === 'coast' ? rr(38, 90) : d === 'oldtown' ? rr(22, 34) : rr(95, 200); massing(sd, rr(d === 'vegas' ? 56 : 38, 60), s + w / 2 - base, 26, H, w - rr(3, 9), rr(.2, .42), pick(d === 'strip' ? [0, 1, 5, 4] : d === 'oldtown' ? [8, 2] : FS.downtown), Math.random(), d === 'oldtown' ? 0 : chance(.14) ? 3 : chance(.3) ? pick([1, 2]) : 0, false); cur[key] += w + rr(0, 12); } else cur[key] += 14; } }
  if (CL) for (const sd of [-1, 1]) { const key = sd < 0 ? 'cl' : 'cr'; while (cur[key] < until) { const s = cur[key], g = seg(s), d = g.d, z = s - base; if (['strip', 'downtown', 'vegas', 'oldtown'].includes(d) || d === 'coast') cur[key] += CL.walk(sd, z, d === 'coast' && sd < 0 ? 11 : undefined); else if (d === 'desert') cur[key] += CL.sand(sd, z); else cur[key] += 12; } }
  while (cur.lamp < until) { const s = cur.lamp, d = seg(s).d; if (DIST[d].lamps) { const x = d === 'bridge' || d === 'shuto' ? 9.45 : 9.35, z = s - base; lamps.add(x, 0, z, 0, 1, 1, 1, 0, 0, 0, 0, 0); cones.add(x - 1.75, 0, z, 0, 1, 1, 1, 0, 1, 0, 0, 0); if (d !== 'forest') { lamps.add(-x, 0, z, 0, -1, 1, 1, 0, 0, 0, 0, 0); cones.add(-x + 1.75, 0, z, 0, 1, 1, 1, 0, -1, 0, 0, 0); } } cur.lamp += 36; }
  while (cur.tree < until) { const s = cur.tree, g = seg(s), d = g.d, z = s - base; if (d === 'forest') { const aut = g.aut ??= chance(.4) ? 1 : 0; for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) { const far = k ? rr(24, 62) : rr(12.5, 22), H = rr(12, 21) + far * .12; if (sd > 0 && g.gas && far < 48 && Math.abs(s - g.s0 - 430) < 60) continue; tree(aut ? pick([0, 4, 4, 5, 3]) : pick([0, 1, 0, 1, 3]), sd * far, s + rr(-3, 3) - base, H, { autumn: aut && chance(.4) ? .8 : 0 }); } cur.tree += 5.6; }
    else if (d === 'coast') { tree(pick([6, 7]), -12.2, z, rr(11, 15), { lit: chance(.7) ? 1 : 0 }); if (chance(.7)) tree(pick([6, 7]), -rr(17, 24), z + rr(-4, 4), rr(9, 14)); if (chance(.6)) tree(6, 12.9, z + 6, rr(10, 13), { lit: 1 }); cur.tree += 15; }
    else if (d === 'vegas') { for (const sd of [-1, 1]) tree(pick([6, 6, 7]), sd * 11.6, z, rr(12, 16), { lit: 1 }); cur.tree += 17; }
    else if (d === 'oldtown') { if (chance(.4)) tree(pick([2, 5]), pick([-1, 1]) * 9.8, z, rr(9, 12)); cur.tree += 22; }
    else if (d === 'downtown' || d === 'strip' && g.dna.tree > 1) { const T = [[2, 3, 5], [6, 7], [4, 5], [2, 5]][g.dna.tree]; for (const sd of [-1, 1]) if (chance(d === 'strip' ? .35 : .75)) tree(pick(T), sd * 10.6, z, T[0] === 6 ? rr(11, 15) : rr(8, 11), { lit: chance(.5) ? 1 : 0, autumn: g.dna.tree === 2 ? .8 : 0 }); cur.tree += d === 'strip' ? 30 : 20; }
    else if (d === 'desert') { if (chance(.35)) tree(6, pick([-1, 1]) * rr(15, 40), z, rr(8, 13)); cur.tree += 30; } else cur.tree += 12; }
  // people. the later it gets the more of them are dancing
  while (cur.p < until) { const s = cur.p, d = seg(s).d, n = { strip: 5, vegas: 5, coast: 5, oldtown: 3, downtown: 2, docks: .3 }[d] || 0; for (let i = 0; i < n; i++) { if (n < 1 && !chance(n)) break; const sd = d === 'coast' && chance(.6) ? 1 : pick([-1, 1]), who = Math.random() < .62 ? 0 : 1, x = sd * rr(9.3, d === 'oldtown' ? 10.8 : 12.7), z = s + rr(0, 30) - base, hue = chance(.25) ? 0 : Math.random(), h = who ? rr(1.98, 2.12) : rr(1.88, 2.05), r = Math.random(); if (r < .42) { const m = 1 + (Math.random() * 3 | 0); for (let k = 0; k < m; k++) ppl.add(x + rr(-.7, .7), 0, z + k * rr(.7, 1.3), 0, h * .5, h, 0, Math.random(), chance(.7) ? 0 : 1, 0, 16, Math.random()); } else if (r < .8) { const v = rr(1.0, 1.6), f = chance(.5); ppl.add(x, 0, z, 0, h * .5, h, f ? -v : v, Math.random(), 2 + who, f ? 0 : 8, 8, hue); } else ppl.add(x, 0, z, 0, h * .5, h, 0, Math.random(), 4 + who, chance(.5) ? 8 : 12, 4, hue); } cur.p += 30; }
  while (cur.pk < until) { const s = cur.pk, d = seg(s).d; if (d === 'strip' || d === 'oldtown' || d === 'coast' || d === 'downtown') { if (chance(d === 'downtown' ? .15 : .4)) { const sd = pick([-1, 1]); parked.push({ id: pick(['crown', 'prius', 'civic', 'civic', 'hiace', 'model3', 'gclass']), x: sd * 9.9, s, yaw: sd > 0 ? 0 : Math.PI, c: Math.random() * 11 | 0 }); if (parked.length > 60) parked.shift(); } } cur.pk += 7.5; }
  // the city talks
  while (cur.tk < until) { const s = cur.tk, d = seg(s).d, z = s - base, c = [.09, .09, .10]; if (d !== 'tunnel' && d !== 'sky') { const k = chance(.3) ? TK.far + Math.min(4, cur.home++) : Math.random() * 24 | 0; if (d === 'shuto' || d === 'docks' || d === 'vegas' || chance(.35)) { for (const q of [-9.1, 9.1]) box3(q, 0, z, .4, 8.6, .4, c); box3(0, 8.4, z, 18.4, .3, .3, c); box3(0, 6.2, z + .1, 13, 2.2, .3, [.02, .02, .02]); say(k, 0, 7.3, z - .12, 8.8); } else { const sd = pick([-1, 1]), x = d === 'oldtown' ? 10.2 : 11.8; box3(sd * x, 0, z, .3, 4.2, .3, c); box3(sd * x, 4.2, z + .08, 5.4, 1.5, .16, [.02, .02, .02]); say(k, sd * x, 4.95, z - .02, 5.2, -sd * .12); } } cur.tk += rr(240, 420); }
  while (cur.g < until) { const s = cur.g, d = seg(s).d; if (d === 'downtown' || d === 'forest' || d === 'shuto' || d === 'desert' || (d === 'strip' && Math.random() < .25)) { const z = s - base, c = [.16, .17, .18]; box3(9.1, 0, z, .4, 8.3, .4, c); box3(-9.1, 0, z, .4, 8.3, .4, c); box3(0, 7.7, z, 18.4, .3, .3, c); box3(0, 6.3, z, 18.4, .16, .16, c); if (d !== 'desert') for (const q of [-5.4, -1.8, 1.8, 5.4]) boxes.add(q, 5.55, z - .2, 0, .34, .34, .2, 0, 1, .42, .02, 3); const h = CELL.wide; signs.add(4.3, 7.1, z - .3, 0, 7.4, 3.7, 1, 0, h + (Math.random() * 8 | 0), 2, 0, 0); if (Math.random() < .6) signs.add(-4.3, 7.1, z - .3, 0, 7.4, 3.7, 1, 0, h + (Math.random() * 8 | 0), 2, 0, 0); } cur.g += rr(280, 460); }
  while (cur.t < until) { const s = cur.t, g = seg(s), z = s - base, a = seg(s - 1);
    if (g.d === 'bridge' || (a.d === 'bridge' && s > 0)) { const c = [.26, .06, .035]; for (const k of [-1, 1]) box3(k * 11, -14, z, 2, 80, 3.4, c); for (const y of [13, 38, 63]) box3(0, y, z, 24, 2.6, 2.4, c); for (const k of [-1, 1]) box3(k * 11, 66.2, z, .7, .7, .7, [1.4, .06, .04], 1); }
    if ((g.d === 'tunnel') !== (a.d === 'tunnel') && s > 0) { const c = [.2, .19, .18]; for (const k of [-1, 1]) box3(k * 41, 0, z, 60, 24, 4, c); box3(0, 8.1, z, 24, 15.9, 4, c); box3(0, 8.6, z - 2.2, 17, .35, .3, [1, .55, .15], .9); if (g.d === 'tunnel') say(Math.random() * 24 | 0, 0, 11, z - 2.4, 11); }
    cur.t += 240; }
  while (cur.r < until) { const s = cur.r, g = seg(s); if (g.d === 'sky') { const c = [[1, .03, .45], [.35, .06, 1], [0, .8, 1]][(s / 60 | 0) % 9 / 3 | 0]; rings.add(0, 3, s - base, 0, 14.5, 14.5, 14.5, 0, c[0], c[1], c[2], 1); } cur.r += 60; }
}
export { THREE, ADD, DS2 };
