// Real car models (CC BY 4.0, see CREDITS in main.js), repacked for phones: one draw call per model, instanced.
import * as THREE from 'three';
import * as S from './shaders.js';
import { Inst, mat, root, DS2 } from './world.js';
export const GARAGE = [
  { id: 'rev', name: 'Vesper V12', km: 0, col: [.86, .20, .006] },
  { id: 'gt', name: 'Concept GT', km: 4, col: [.02, .30, .62] },
  { id: 'r34', name: 'Kaido GT-4', km: 0, col: [.40, .42, .42] }, { id: 'ae86', name: 'Hachi 86', km: 0, col: [.72, .72, .70] }, { id: 'rx7', name: 'Rotor RS', km: 8, col: [.80, .42, .01] },
  { id: 's14', name: 'Silhouette S', km: 20, col: [.10, .42, .40] }, { id: 'p930', name: 'Widowmaker Turbo', km: 40, col: [.03, .26, .10] }, { id: 'nsx', name: 'Midship NX', km: 70, col: [.62, .015, .012] }, { id: 'challenger', name: 'Brawler 392', km: 110, col: [.20, .02, .52] } ];
export const TRAFFIC = ['crown', 'crownvic', 'prius', 'civic', 'gclass', 'hiace', 'model3', 'erga', 'elf'];
export const FAR = { crown: 'sedan', crownvic: 'sedan', prius: 'sedan', civic: 'sedan', model3: 'sedan', gclass: 'suv', hiace: 'suv', erga: 'bus', elf: 'truck' };
export const real = {}, wheels = {}, ghost = { value: 0 };
const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
function geo(m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(dec(m.p, Int16Array), 3)); g.setAttribute('aN', new THREE.BufferAttribute(dec(m.n, m.ns > 200 ? Int16Array : Int8Array), 4)); g.setAttribute('aUv', new THREE.BufferAttribute(dec(m.u, Uint16Array), 2, true)); g.setAttribute('aCol', new THREE.BufferAttribute(dec(m.c, Uint8Array), 4)); g.setIndex(new THREE.BufferAttribute(dec(m.i, Uint16Array), 1)); return g; }
const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
export async function loadCar(id, cap) {
  if (real[id]) return real[id]; const j = await (await fetch(`assets/${id}.json`)).json(); let tex = white;
  if (j.tex) { tex = await new THREE.TextureLoader().loadAsync('assets/' + j.tex); tex.flipY = false; tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.needsUpdate = true; }
  const g = geo(j.body), p = g.attributes.position.array, s = j.body.s; let mx = 0, mz = [0, 0], my = 0; for (let i = 0; i < p.length; i += 3) { if (p[i + 1] / s < .75) mx = Math.max(mx, Math.abs(p[i] / s)); my = Math.max(my, p[i + 1] / s); mz[0] = Math.min(mz[0], p[i + 2] / s); mz[1] = Math.max(mz[1], p[i + 2] / s); }
  const un = { uTex: { value: tex }, uSc: { value: 1 / s }, uLen: { value: new THREE.Vector2(mz[0], mz[1]) }, uTail: { value: 1 }, uBx: { value: new THREE.Vector3(Math.min(mx, 1.25), my, 0) }, uGhost: ghost, uR: { value: j.wheels.reduce((a, w) => w[2] > a[2] ? w : a)[1] } };
  const c = new Inst(g, mat(S.RCAR_V, S.RCAR_F, un, DS2), cap, root, -3), w = new Inst(geo(j.wheel), mat(S.RWHEEL_V, S.RCAR_F, { ...un, uSc: { value: 1 / j.wheel.s } }, DS2), cap * 4, root, -3); const lo = { defines: { LO: 1 }, ...DS2 }; if (j.lod) c.lo = new Inst(geo(j.lod), mat(S.RCAR_V, S.RCAR_F, { ...un, uSc: { value: 1 / j.lod.s } }, lo), 14, root, -2); if (j.lodw) w.lo = new Inst(geo(j.lodw), mat(S.RWHEEL_V, S.RCAR_F, { ...un, uSc: { value: 1 / j.lodw.s } }, lo), 56, root, -2); for (const q of [c.lo, w.lo]) if (q) { q.begin(); q.end(); }
  Object.assign(c, { w: Math.min(mx, 1.02), len: mz[1] - mz[0], h: my, wh: j.wheels, r: j.wheels[0][1] }); wheels[id] = w; real[id] = c; c.begin(); c.end(); w.begin(); w.end(); return c;
}
