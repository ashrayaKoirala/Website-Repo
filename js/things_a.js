// Things A: what the party, the house and the kitchen threw into the road. Real size, dark real materials, all facing +z.
import * as THREE from 'three';
const PI = Math.PI, H = PI / 2, sin = Math.sin, cos = Math.cos;

// ---- paint shop (linear colour, rough, metal, emit)
const chrome = b => b.mat(.55, .56, .58, .16, 1), steel = b => b.mat(.22, .23, .25, .38, 1), brass = b => b.mat(.45, .28, .07, .26, 1),
  blk = b => b.mat(.018, .018, .02, .42), gloss = b => b.mat(.006, .006, .008, .07), rubber = b => b.mat(.012, .012, .012, .85),
  wood = b => b.mat(.13, .055, .022, .42), dwood = b => b.mat(.045, .02, .01, .35), enamel = b => b.mat(.52, .52, .49, .18);

// ---- shaping
// a skin over a grid: f(u,v) -> [x,y,z], u,v in 0..1. u along +x with v along +z faces up.
function surf(b, nu, nv, f, o = {}) {
  const p = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f(i / nu, j / nv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; o.flip ? ix.push(a, a + 1, c, a + 1, c + 1, c) : ix.push(a, c, a + 1, a + 1, c, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
  return b.add(g, 0, 0, 0);
}
// a round bar from a to b (r at a, r2 at b)
function rod(b, a, c, r, r2 = r, sides = 7) {
  const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), L = d.length(); if (L < 1e-5) return b;
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return b.cyl((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2, r2, r, L, { seg: sides, rx: e.x, ry: e.y, rz: e.z });
}
// bent bar through points, cheap
const wire = (b, pts, r, o = {}) => { for (let i = 1; i < pts.length; i++) rod(b, pts[i - 1], pts[i], r, r, o.sides || 5); if (o.closed) rod(b, pts[pts.length - 1], pts[0], r, r, o.sides || 5); return b; };
// flat round face looking up
const disc = (b, x, y, z, r, o = {}) => b.cyl(x, y, z, r, r, o.h || .004, { seg: 18, ...o });
// bend whatever fn draws (flat, facing +z, at z = 0) round an upright cylinder of radius R
function wrap(b, R, fn) { const i0 = b.P.length; fn(); for (let i = i0; i < b.P.length; i += 3) { const a = b.P[i] / R, r = R + b.P[i + 2], nx = b.N[i], nz = b.N[i + 2]; b.P[i] = sin(a) * r; b.P[i + 2] = cos(a) * r; b.N[i] = nx * cos(a) + nz * sin(a); b.N[i + 2] = nz * cos(a) - nx * sin(a); } return b; }
const rnd = i => { const s = sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };

export const THINGS = {
  //<sofa>
  sofa: { name: 'leather sofa', size: [2.3, .95, .98], tags: ['heavy', 'soft'], build(b) {
    const leather = () => b.mat(.085, .026, .014, .34), worn = () => b.mat(.17, .075, .038, .5);
    leather(); b.box(0, .25, 0, 2.02, .24, .9, { bev: .035 });
    for (const x of [-.63, 0, .63]) { leather(); b.box(x, .44, .08, .615, .17, .76, { bev: .065 }); b.push(x, .71, -.26, -.2).box(0, 0, 0, .61, .42, .19, { bev: .085 }).pop();
      blk(b); wire(b, [[x - .27, .522, .44], [x + .27, .522, .44]], .007); }
    worn(); b.box(-.63, .522, .14, .34, .012, .36, { bev: .006 }); b.box(.02, .522, .2, .22, .01, .24, { bev: .005 });
    b.mat(.22, .17, .09, .9); b.box(.66, .524, .22, .09, .012, .13, { ry: .7 }); // split seam, stuffing out
    leather(); b.box(0, .62, -.39, 2.02, .56, .14, { bev: .05 });
    rod(b, [-1.02, .9, -.39], [1.02, .9, -.39], .085, .085, 14);
    for (const s of [-1, 1]) { const x = s * 1.05; leather(); b.box(x, .37, .0, .19, .5, .92, { bev: .03 }); rod(b, [x + s * .025, .65, -.46], [x + s * .025, .65, .44], .125, .125, 16); b.cyl(x + s * .025, .65, .45, .105, .105, .03, { rx: H });
      brass(b); for (let i = 0; i < 14; i++) { const a = -2.4 + i * .37; b.sph(x + s * .025 + sin(a) * .09, .65 + cos(a) * .09, .467, .011, .011, .008, { seg: 6, rows: 4 }); } for (let i = 0; i < 6; i++) b.sph(x, .16 + i * .075, .465, .011, .011, .008, { seg: 6, rows: 4 }); }
    brass(b); for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) b.sph(-.82 + i * .205 + (r ? .1 : 0), .66 + r * .14, -.138 - r * .03, .016, .016, .01, { seg: 6, rows: 4 });
    dwood(b); for (const x of [-.98, .98]) for (const z of [-.36, .36]) b.lathe(x, 0, z, [[0, 0], [.035, 0], [.055, .03], [.045, .07], [.03, .09], [.05, .13], [0, .13]], { seg: 10 });
  } },
  //</sofa>
  //<piano>
  piano: { name: 'grand piano', size: [1.5, 1.8, 2.3], tags: ['heavy'], build(b) {
    const rim = [[-.75, -.85], [.75, -.85], [.75, -.2], [.72, .1], [.55, .4], [.3, .68], [.2, .95], [.12, 1.2], [-.1, 1.36], [-.4, 1.4], [-.66, 1.3], [-.75, 1.1]];
    const inner = rim.map(([x, y]) => [x * .9, (y - .2) * .93 + .2]);
    gloss(b); b.ext(0, .8, 0, rim, .3, { rx: -H, bev: .012, holes: [inner] }); b.ext(0, .68, 0, inner, .04, { rx: -H });
    brass(b); b.ext(0, .84, 0, inner.map(([x, y]) => [x * .93, y * .9]), .03, { rx: -H, holes: [[[-.45, .2], [-.05, .2], [-.3, .75], [-.55, .75]], [[.1, .1], [.45, .1], [.1, .5]]] });
    chrome(b); for (let i = 0; i < 22; i++) { const x = -.6 + i * .056; rod(b, [x, .872, .55], [x + .06, .872, -(x < 0 ? 1.15 : x < .3 ? .8 : .25)], .0035, .0035, 3); }
    blk(b); b.box(-.05, .89, .42, 1.2, .05, .09);
    gloss(b); b.box(0, .72, .98, 1.5, .09, .28, { bev: .02 }); for (const x of [-.71, .71]) b.box(x, .82, .96, .085, .15, .3, { bev: .035 }); b.box(0, .84, .82, 1.36, .11, .06, { bev: .012 });
    b.mat(.68, .66, .58, .25); for (let i = 0; i < 36; i++) b.box(-.63 + i * .036, .775, 1.01, .033, .028, .19);
    blk(b); for (let i = 0; i < 35; i++) if ([0, 1, 3, 4, 5].includes(i % 7)) b.box(-.612 + i * .036, .8, .965, .018, .028, .11);
    b.mat(.25, .02, .02, .9); b.box(0, .79, .905, 1.33, .015, .02);
    gloss(b); b.box(0, 1.05, .74, .86, .24, .025, { rx: -.28, bev: .008 }); b.mat(.62, .6, .5, .9); for (const x of [-.17, .19]) b.box(x, 1.07, .762, .3, .2, .006, { rx: -.28 }); blk(b); for (let i = 0; i < 4; i++) for (const x of [-.17, .19]) b.box(x, 1.01 + i * .04, .785 - i * .0115, .25, .006, .004, { rx: -.28 });
    // lid propped open, hinged on the bass side
    gloss(b); b.push(-.75, .96, 0, 0, 0, .66); b.ext(.75, .018, 0, rim.map(([x, y]) => [x, Math.max(y, -.45)]), .028, { rx: -H, bev: .008 }); b.pop();
    rod(b, [.62, .94, .05], [.29, 1.82, -.05], .012, .012, 6);
    for (const [x, z] of [[-.64, .76], [.64, .76], [-.45, -1.08]]) { gloss(b); b.lathe(x, .08, z, [[0, 0], [.035, 0], [.042, .06], [.06, .42], [.085, .48], [.07, .54], [.095, .58], [0, .6]], { seg: 10 }); brass(b); b.cyl(x, .09, z, .042, .042, .03); b.sph(x, .045, z, .045, .045, .045, { seg: 8, rows: 6 }); }
    gloss(b); for (const x of [-.1, .1]) rod(b, [x, .66, .62], [x * .8, .12, .62], .02); b.box(0, .11, .62, .3, .07, .09, { bev: .02 }); brass(b); for (const x of [-.08, 0, .08]) b.box(x, .09, .72, .035, .018, .13, { bev: .008 });
  } },
  //</piano>
  //<fridge>
  fridge: { name: 'fridge', size: [.76, 1.84, .72], tags: ['heavy', 'light'], build(b) {
    const skin = () => b.mat(.4, .41, .39, .2, .25), liner = () => b.mat(.55, .66, .72, .5, 0, .34);
    skin(); for (const x of [-.355, .355]) b.box(x, .95, -.03, .05, 1.78, .62, { bev: .02 }); b.box(0, 1.815, -.03, .76, .05, .62, { bev: .02 }); b.box(0, .95, -.32, .72, 1.76, .04); b.box(0, .09, -.03, .72, .06, .62);
    b.box(0, 1.29, -.02, .67, .07, .6); b.box(0, 1.55, .27, .75, .51, .06, { bev: .022 }); b.box(0, 1.55, -.04, .66, .48, .5);
    liner(); b.box(0, .7, -.295, .66, 1.12, .012); for (const x of [-.327, .327]) b.box(x, .7, -.03, .012, 1.12, .54); b.box(0, .127, -.03, .66, .012, .54); b.box(0, 1.249, -.03, .66, .012, .54);
    b.mat(1, .95, .8, .5, 0, .85); b.box(0, 1.235, -.12, .2, .03, .12, { bev: .012 });
    for (const y of [.4, .66, .93]) { b.mat(.3, .48, .5, .05, .3, .12); b.box(0, y, -.04, .65, .014, .5); chrome(b); b.box(0, y, .215, .65, .024, .012); }
    // what is left in there
    for (let i = 0; i < 4; i++) { const x = -.24 + i * .085 + (i > 2 ? .02 : 0); b.mat(.02, .1, .035, .12, .1, .12); b.lathe(x, .935, -.08 - rnd(i) * .1, [[0, 0], [.034, 0], [.034, .14], [.013, .19], [.013, .24], [0, .24]], { seg: 9 }); brass(b); b.cyl(x, 1.178, -.08 - rnd(i) * .1, .016, .016, .016, { seg: 8 }); }
    b.mat(.6, .57, .45, .6, 0, .06); b.box(.2, 1.04, -.05, .09, .2, .09, { bev: .012 }); b.box(.2, 1.155, -.05, .09, .05, .02); b.mat(.2, .02, .015, .5); b.box(.2, 1.03, -.003, .092, .07, .004);
    b.mat(.35, .2, .06, .7); b.box(-.08, .7, -.05, .34, .05, .3, { bev: .012 }); b.mat(.5, .34, .1, .6, 0, .05); b.ext(-.08, .752, -.05, [[-.12, -.1], [.13, 0], [-.1, .11]], .045, { rx: -H, bev: .006 });
    b.mat(.55, .5, .42, .7); b.cyl(.2, .745, -.02, .085, .065, .14, { seg: 8 }); b.mat(.02, .05, .01, .8); b.sph(.17, .47, -.06, .08, .06, .07, { seg: 8, rows: 6 }); b.mat(.3, .03, .02, .4); for (let i = 0; i < 3; i++) b.cyl(-.24 + i * .1, .47, .02, .038, .038, .12, { seg: 10 });
    // the door, ajar
    b.push(-.38, 0, .285, 0, -.78, 0);
    skin(); b.box(.38, .69, .045, .755, 1.17, .075, { bev: .028 });
    liner(); b.box(.38, .69, .0, .66, 1.07, .02); rubber(b); for (const x of [.035, .725]) b.box(x, .69, .0, .024, 1.13, .02); for (const y of [.128, 1.252]) b.box(.38, y, .0, .71, .024, .02);
    for (const y of [.3, .66]) { liner(); b.box(.38, y - .07, -.065, .62, .02, .12); b.box(.38, y - .025, -.12, .62, .075, .014); for (let i = 0; i < 3; i++) { b.mat(...[[.25, .12, .02], [.03, .12, .05], [.35, .35, .33]][i], .2, 0, .08); b.cyl(.17 + i * .15 + y * .08, y + .04, -.062, .016, .042, .2, { seg: 8 }); } }
    chrome(b); b.box(.69, .83, .14, .032, .52, .03, { bev: .013 }); for (const y of [.62, 1.04]) b.box(.69, y, .1, .03, .035, .07);
    b.mat(.6, .55, .4, .8); b.box(.24, 1.0, .086, .17, .22, .004, { rz: .12 }); b.mat(.3, .02, .02, .4); b.cyl(.24, 1.11, .092, .022, .022, .012, { rx: H, seg: 8 }); b.mat(.02, .05, .2, .4); b.box(.46, .9, .088, .07, .05, .01); b.mat(.4, .28, .02, .4); b.cyl(.4, 1.14, .088, .028, .028, .012, { rx: H, seg: 8 });
    b.pop();
    skin(); chrome(b); b.box(.3, 1.47, .325, .032, .26, .026, { bev: .012 });
    blk(b); b.box(0, .045, -.01, .68, .06, .56); for (const x of [-.3, .3]) b.cyl(x, .015, .22, .025, .025, .03, { seg: 8 });
  } },
  //</fridge>
  //<bathtub>
  bathtub: { name: 'claw-foot bath', size: [1.75, .85, .82], tags: ['heavy'], build(b) {
    const s = { sx: 1.7, sz: .78, seg: 24 };
    b.mat(.025, .06, .065, .28); b.lathe(0, 0, 0, [[0, .17], [.29, .17], [.39, .22], [.445, .34], [.468, .52], [.482, .66], [.5, .685]], s);
    enamel(b); b.lathe(0, 0, 0, [[.5, .685], [.525, .7], [.52, .725], [.49, .735], [.45, .715], [.425, .65], [.4, .45], [.34, .29], [.24, .25], [0, .245]], s);
    b.mat(.06, .09, .07, .03, .55, .06); b.lathe(0, 0, 0, [[.409, .515], [0, .515]], s);
    b.mat(.5, .5, .46, .7); for (let i = 0; i < 26; i++) { const a = rnd(i) * 6.28, r = rnd(i + 40) * .35; b.sph(.25 + cos(a) * r * .9, .518, sin(a) * r * .5, .02 + rnd(i + 9) * .045, .012 + rnd(i) * .025, .02 + rnd(i + 3) * .04, { seg: 7, rows: 5 }); }
    b.mat(.14, .045, .015, .9); for (let i = 0; i < 7; i++) { const a = .5 + i * .83, R = .466; b.sph(sin(a) * R * 1.7, .3 + rnd(i) * .28, cos(a) * R * .78 * .98, .05 + rnd(i + 2) * .04, .03 + rnd(i + 5) * .05, .012, { ry: a, seg: 7, rows: 5 }); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * .57, z = sz * .25; brass(b);
      b.tube([[x * .95, .27, z * .95], [x * 1.06, .2, z * 1.12], [x * 1.04, .1, z * 1.1], [x * 1.09, .045, z * 1.16]], .036, { sides: 6, seg: 7 }); b.sph(x * .97, .265, z * .98, .065, .06, .055, { seg: 8, rows: 6 });
      b.sph(x * 1.09, .045, z * 1.16, .045, .045, .045, { seg: 9, rows: 7 }); for (const d of [-.55, 0, .55]) { const a = Math.atan2(sx, sz) + d; b.tube([[x * 1.07, .11, z * 1.12], [x * 1.09 + sin(a) * .05, .082, z * 1.16 + cos(a) * .05], [x * 1.09 + sin(a) * .058, .014, z * 1.16 + cos(a) * .058]], .014, { sides: 4, seg: 3 }); } }
    brass(b); rod(b, [-.93, .25, 0], [-.93, .9, 0], .024); b.tube([[-.93, .9, 0], [-.89, .98, 0], [-.77, .97, 0], [-.73, .89, 0]], .028, { seg: 12 }); b.cyl(-.73, .87, 0, .034, .034, .04); b.box(-.88, .75, 0, .07, .06, .2, { bev: .02 });
    for (const z of [-.13, .13]) { rod(b, [-.89, .76, z], [-.89, .86, z], .016); rod(b, [-.89, .86, z - .045], [-.89, .86, z + .045], .01); rod(b, [-.935, .86, z], [-.845, .86, z], .01); enamel(b); b.sph(-.89, .875, z, .018, .014, .018, { seg: 8, rows: 5 }); brass(b); }
  } },
  //</bathtub>
  //<mattress>
  mattress: { name: 'mattress', size: [1.5, .45, 2.0], tags: ['soft', 'heavy'], build(b) {
    const W = 1.45, L = 2.0, T = .24;
    const lift = z => .24 * Math.pow(Math.max(0, z / 1.0), 2.4) + .03 * sin(z * 3.3) + .035;
    const q = (x, z) => .022 * Math.pow(Math.abs(sin((x + z) * 9) * sin((x - z) * 9)), .4) - .035 * Math.exp(-((x + .1) ** 2 * 7 + (z + .1) ** 2 * 3));
    const edge = (u, v) => Math.pow(Math.min(1, Math.min(u, 1 - u) * 12, Math.min(v, 1 - v) * 16), .5);
    b.mat(.36, .33, .25, .92); surf(b, 28, 34, (u, v) => { const x = (u - .5) * W, z = (v - .5) * L, e = edge(u, v); return [x, lift(z) + T - .04 + e * .04 + q(x, z) * e, z]; });
    b.mat(.2, .18, .14, .95); surf(b, 4, 30, (u, v) => { const z = (v - .5) * L; return [(u - .5) * W, lift(z), z]; }, { flip: true });
    // ticking: striped sides
    for (let i = 0; i < 4; i++) { const y0 = (T - .04) * i / 4, y1 = (T - .04) * (i + 1) / 4; b.mat(...(i % 2 ? [.33, .3, .23] : [.05, .07, .14]), .9);
      for (const s of [-1, 1]) surf(b, 2, 18, (u, v) => { const z = (v - .5) * L; return [s * (W / 2 + .012 * sin(u * PI)), lift(z) + y0 + u * (y1 - y0), z]; }, { flip: s > 0 }); }
    for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { b.mat(...(i % 2 ? [.33, .3, .23] : [.05, .07, .14]), .9); const x0 = -W / 2 + i * W / 22; surf(b, 1, 1, (u, v) => [x0 + u * W / 22, lift(s * L / 2) + v * (T - .04), s * L / 2], { flip: s > 0 }); }
    b.mat(.42, .38, .28, .8); for (const y of [0, T - .04]) { for (const s of [-1, 1]) b.tube(Array.from({ length: 11 }, (_, i) => { const z = (i / 10 - .5) * L; return [s * W / 2, lift(z) + y, z]; }), .018, { sides: 4, seg: 16 }); for (const s of [-1, 1]) rod(b, [-W / 2, lift(s) + y, s], [W / 2, lift(s) + y, s], .018); }
    b.mat(.1, .08, .05, .9); for (let x = -2; x <= 2; x++) for (let z = -3; z <= 3; z++) { const px = x * .29, pz = z * .28; b.cyl(px, lift(pz) + T - .004, pz, .012, .022, .012, { seg: 6 }); }
    // the stains nobody asks about
    const stain = (cx, cz, r, c, k) => { b.mat(...c, .95); surf(b, 14, 2, (u, v) => { const a = u * 6.283, rr = r * v * (1 + .3 * sin(a * 3 + k) + .2 * sin(a * 5 + k * 2)); const x = cx + cos(a) * rr, z = cz - sin(a) * rr; return [x, lift(z) + T + q(x, z) + .012, z]; }); };
    stain(-.22, .1, .24, [.2, .13, .04], 1); stain(-.27, .04, .13, [.12, .07, .02], 4); stain(.38, -.55, .16, [.13, .015, .012], 2); stain(.3, .55, .09, [.19, .14, .06], 5);
    steel(b); b.tube([[.45, lift(.3) + T, .3], [.5, lift(.3) + T + .07, .34], [.42, lift(.3) + T + .1, .3], [.48, lift(.3) + T + .14, .28]], .008, { sides: 4 });
  } },
  //</mattress>
  //<bed>
  bed: { name: 'king bed', size: [2.1, 1.3, 2.3], tags: ['heavy', 'soft'], build(b) {
    dwood(b); b.box(0, .29, .04, 2.04, .2, 2.16, { bev: .02 }); b.box(0, .72, -1.1, 2.1, .95, .09, { bev: .025 }); b.box(0, 1.22, -1.1, 2.18, .09, .14, { bev: .035 }); b.box(0, .46, 1.14, 2.1, .36, .08, { bev: .025 });
    for (const x of [-1.04, 1.04]) for (const [z, h] of [[-1.1, 1.3], [1.14, .72]]) { dwood(b); b.box(x, h / 2, z, .12, h, .12, { bev: .02 }); b.lathe(x, h, z, [[0, 0], [.065, 0], [.03, .03], [.06, .08], [.04, .12], [0, .13]], { seg: 10 }); }
    wood(b); for (const x of [-.66, 0, .66]) b.box(x, .83, -1.048, .54, .55, .02, { bev: .01 });
    b.mat(.38, .36, .33, .9); b.box(0, .5, .02, 1.94, .24, 2.1, { bev: .07 });
    for (const [x, r] of [[-.48, .1], [.44, -.22]]) { b.mat(.62, .6, .56, .88); b.push(x, .7, -.74, .18, r, 0); surf(b, 10, 8, (u, v) => { const a = (u - .5) * 2, c = (v - .5) * 2, e = Math.pow(Math.max(0, (1 - a ** 4) * (1 - c ** 4)), .5); return [a * .36 * (1 - .06 * c * c), e * .13 * (1 - .4 * Math.exp(-(a * a + c * c) * 7)) + .006 * sin(a * 11 + c * 4), c * .24 * (1 - .08 * a * a)]; }); surf(b, 8, 6, (u, v) => { const a = (u - .5) * 2, c = (v - .5) * 2; return [a * .36 * (1 - .06 * c * c), -.02 * (1 - a ** 4) * (1 - c ** 4), c * .24 * (1 - .08 * a * a)]; }, { flip: true }); b.pop(); }
    // duvet: thrown back, hanging off one side
    const fold = (x, z) => .045 * sin(x * 7 + z * 3) * sin(z * 5 - x * 2) + .06 * Math.pow(Math.max(0, sin(x * 2.3 - z * 4.1 + 1)), 3);
    const duvet = (u, v) => { const x = (u - .5) * 2.4, top = -.38 + .22 * sin(u * 3.6 + .4), z = top + v * (1.18 - top); const over = Math.max(0, Math.abs(x) - .93), oz = Math.max(0, z - 1.05);
      const drop = Math.min(Math.min(over * 2.6, x > 0 ? .56 : .3) + oz * 1.8, .6); return [Math.sign(x) * Math.min(Math.abs(x), .93 + Math.min(over, .09) + .03 * sin(z * 11) * (over > 0)), .685 + fold(x, z) * (over > 0 ? .3 : 1) - drop, Math.min(z, 1.09 + oz * .3)]; };
    b.mat(.16, .022, .03, .82); surf(b, 32, 24, duvet);
    b.mat(.55, .52, .46, .9); surf(b, 26, 3, (u, v) => { const x = (u - .5) * 2.0, z = -.38 + .22 * sin(u * 3.6 + .4) + v * .2 - .06; const over = Math.max(0, Math.abs(x) - .93); return [Math.sign(x) * Math.min(Math.abs(x), 1.0), .7 + fold(x, z) + sin(v * PI) * .045 - over * 2, z]; });
    b.mat(.02, .02, .025, .7); b.tube([[.5, .71, .25], [.62, .73, .4], [.55, .72, .55], [.68, .7, .58]], .012, { sides: 4 }); b.mat(.18, .02, .06, .5); b.sph(.45, .725, .24, .07, .025, .05); // someone's strap, someone's heel
  } },
  //</bed>
  //<washer>
  washer: { name: 'washing machine', size: [.62, .9, .66], tags: ['heavy'], boost: 1.6, build(b) {
    enamel(b); b.box(0, .455, -.02, .62, .83, .6, { bev: .028 }); b.box(0, .885, -.02, .63, .035, .62, { bev: .012 });
    b.mat(.04, .042, .048, .35); b.box(0, .775, .285, .6, .14, .012);
    blk(b); b.box(-.18, .775, .298, .17, .085, .012, { bev: .005 }); b.mat(.12, .14, .15, .4); b.box(-.18, .775, .306, .1, .016, .004);
    chrome(b); b.cyl(.02, .775, .31, .042, .048, .04, { rx: H }); b.mat(.02, .02, .02, .4); b.box(.02, .8, .332, .009, .034, .006);
    b.mat(.02, .09, .12, .3, 0, .7); b.box(.19, .79, .296, .14, .05, .008); b.mat(.8, .3, .02, .3, 0, .9); b.glyph('1-17', .19, .79, .303, .0052, { d: .002 });
    chrome(b); for (let i = 0; i < 4; i++) b.cyl(.135 + i * .037, .735, .298, .011, .011, .012, { rx: H, seg: 8 });
    b.mat(.008, .008, .01, .5); b.cyl(0, .43, .283, .2, .2, .006, { rx: H, seg: 28 });
    b.mat(.16, .016, .014, .9); b.sph(-.04, .37, .29, .12, .08, .025, { rz: .3 }); b.mat(.04, .07, .16, .9); b.sph(.07, .34, .292, .09, .055, .025, { rz: -.5 }); b.mat(.4, .39, .36, .9); b.sph(.04, .43, .292, .075, .04, .02, { rz: .9 });
    chrome(b); b.tor(0, .43, .31, .218, .034, { seg: 30, tube: 9 }); b.tor(0, .43, .33, .168, .013, { seg: 28 }); b.mat(.12, .2, .24, .04, .7); b.tor(0, .43, .325, .14, .016, { seg: 26, tube: 5 }); b.mat(.7, .8, .85, .1, 0, .3); b.tor(0, .43, .342, .12, .005, { arc: 1.2, rz: 1.5, tube: 4, seg: 8 }); steel(b); b.box(.222, .43, .335, .04, .11, .03, { bev: .012 });
    enamel(b); b.box(0, .16, .284, .6, .006, .004); blk(b); b.box(0, .16, .283, .6, .004, .006); b.box(.19, .09, .288, .13, .07, .006); b.box(0, .02, -.02, .56, .03, .52);
    for (const x of [-.26, .26]) for (const z of [-.25, .22]) { rubber(b); b.cyl(x, .018, z, .028, .032, .036, { seg: 10 }); }
    b.mat(.13, .05, .015, .85); b.box(.26, .1, .283, .06, .11, .004, { bev: .002 }); b.box(.29, .25, .281, .02, .16, .004); b.box(-.25, .07, .282, .09, .04, .004);
    rubber(b); b.tube([[.2, .7, -.33], [.36, .6, -.36], [.38, .25, -.3], [.34, .03, -.1], [.38, .025, .25]], .024, { seg: 20 }); b.sph(.38, .025, .25, .027);
  } },
  //</washer>
  //<tv>
  tv: { name: 'old television', size: [.82, 1.05, .6], tags: ['heavy', 'light'], boost: 2, build(b) {
    wood(b); b.box(0, .48, .0, .82, .58, .42, { bev: .045 }); blk(b); b.box(0, .47, -.27, .58, .42, .18, { bev: .06 }); b.box(0, .47, -.38, .32, .26, .08, { bev: .03 });
    b.mat(.03, .028, .026, .4); b.box(-.1, .48, .208, .56, .48, .012, { bev: .005 });
    const scr = (u, v) => { const a = (u - .5) * 2, c = (v - .5) * 2; return [-.1 + a * .245 * (1 - .05 * c * c), .48 + c * .2 * (1 - .05 * a * a), .218 + .03 * (1 - a * a * .8) * (1 - c * c * .8)]; };
    for (let i = 0; i < 26; i++) { const k = i % 2 ? .46 : .24, g = i > 9 && i < 13 ? 1.6 : 1; b.mat(.35 * g, .52 * g, .62 * g, .1, 0, Math.min(.8, k * g)); surf(b, 12, 1, (u, v) => scr(u, (i + v) / 26), { flip: true }); }
    chrome(b); b.tube([[-.35, .28, .222], [-.1, .272, .224], [.15, .28, .222], [.158, .48, .222], [.15, .68, .222], [-.1, .69, .224], [-.35, .68, .222], [-.36, .48, .222]], .016, { closed: true, tens: .1, seg: 48 });
    brass(b); b.box(.295, .48, .208, .16, .5, .012, { bev: .005 }); for (const y of [.66, .56]) { blk(b); b.cyl(.295, y, .235, .032, .038, .04, { rx: H, seg: 14 }); chrome(b); b.box(.295, y + .012, .258, .008, .035, .006); }
    blk(b); for (let i = 0; i < 9; i++) b.box(.295, .29 + i * .022, .218, .12, .009, .008); b.mat(.9, .05, .02, .3, 0, .85); b.sph(.33, .5, .218, .009);
    brass(b); b.glyph('NOX', .295, .25, .218, .005);
    dwood(b); for (const x of [-.34, .34]) for (const z of [-.15, .15]) rod(b, [x * 1.1, 0, z * 1.25], [x * .95, .2, z], .016, .028);
    blk(b); b.sph(-.05, .77, -.03, .07, .035, .05, { seg: 10, rows: 6 }); chrome(b); for (const s of [-1, 1]) { const tip = [-.05 + s * .33, 1.12 - s * .05, -.07]; rod(b, [-.05 + s * .02, .78, -.03], tip, .006, .004, 5); b.sph(...tip, .014); }
  } },
  //</tv>
  //<trolley>
  trolley: { name: 'shopping trolley', size: [.62, 1.05, 1.0], tags: ['vehicle'], boost: 1.7, build(b) {
    const P = (u, v) => { const w = .2 + .09 * u, z = -.4 + u * .84; return { w, z, y: .46 + .1 * u + v * (.46 - .1 * u + .02) }; }; // nose narrow, rear tall; u 0 rear(back, +z is the nose)
    chrome(b); const x0 = z => .29 - (z + .4) * .09, yb = z => .46 + (z + .4) * .12, yt = .94; const zs = Array.from({ length: 13 }, (_, i) => -.4 + i * .07);
    for (const s of [-1, 1]) { for (const z of zs) rod(b, [s * x0(z) * .86, yb(z), z], [s * x0(z), yt, z], .0065, .0065, 4); for (const k of [.36, .68]) wire(b, [[s * x0(-.4) * (.86 + .14 * k), yb(-.4) + (yt - yb(-.4)) * k, -.4], [s * x0(.44) * (.86 + .14 * k), yb(.44) + (yt - yb(.44)) * k, .44]], .0065, { sides: 4 }); wire(b, [[s * x0(-.4) * .86, yb(-.4), -.4], [s * x0(.44) * .86, yb(.44), .44]], .012); }
    for (const z of zs) rod(b, [-x0(z) * .86, yb(z), z], [x0(z) * .86, yb(z), z], .0065, .0065, 4);
    for (const z of [-.4, .44]) { for (let i = 0; i <= 7; i++) { const t = i / 7 * 2 - 1; rod(b, [t * x0(z) * .86, yb(z), z], [t * x0(z), yt, z], .0065, .0065, 4); } for (const k of [.36, .68]) rod(b, [-x0(z) * (.86 + .14 * k), yb(z) + (yt - yb(z)) * k, z], [x0(z) * (.86 + .14 * k), yb(z) + (yt - yb(z)) * k, z], .0065, .0065, 4); }
    wire(b, [[-x0(-.4), yt, -.4], [x0(-.4), yt, -.4], [x0(.44), yt, .44], [-x0(.44), yt, .44]], .017, { closed: true, sides: 7 });
    steel(b); for (const s of [-1, 1]) { wire(b, [[s * .3, 1.06, -.52], [s * .29, .94, -.4], [s * .26, .46, -.38], [s * .25, .17, -.34], [s * .21, .17, .36], [s * .2, .46, .18], [s * .22, .5, -.3]], .017); }
    wire(b, [[-.25, .17, -.34], [.25, .17, -.34]], .014); wire(b, [[-.21, .17, .36], [.21, .17, .36]], .014);
    for (let i = -2; i <= 2; i++) wire(b, [[i * .09, .2, -.33], [i * .075, .2, .34]], .006, { sides: 4 });
    b.mat(.22, .02, .015, .4); rod(b, [-.31, 1.06, -.52], [.31, 1.06, -.52], .024, .024, 10); b.box(0, 1.06, -.52, .14, .06, .06, { bev: .015 });
    b.mat(.18, .02, .015, .45); b.box(0, .76, -.415, .42, .22, .015, { bev: .005 }); b.mat(.6, .58, .5, .5); b.glyph('FULL', 0, .76, -.424, .012, { d: .004 });
    for (const [x, z, a] of [[-.25, -.34, .2], [.25, -.34, -.1], [-.21, .36, .9], [.21, .36, -.5]]) { steel(b); b.push(x, .1, z, 0, a, 0); b.box(0, .045, 0, .05, .05, .06, { bev: .01 }); for (const s of [-1, 1]) b.box(s * .024, .0, .012, .008, .08, .045, { rx: -.25 }); rubber(b); b.cyl(0, -.04, .025, .06, .06, .036, { rz: H, seg: 14 }); chrome(b); b.cyl(0, -.04, .025, .022, .022, .042, { rz: H, seg: 8 }); b.pop(); }
    b.mat(.02, .09, .04, .1, .2); b.lathe(.05, .52, .12, [[0, 0], [.045, 0], [.045, .17], [.017, .24], [.017, .32], [0, .32]], { rz: 1.2, seg: 10 }); b.mat(.35, .2, .02, .6); b.box(-.1, .55, -.14, .2, .11, .15, { bev: .03, ry: .6, rz: .15 });
  } },
  //</trolley>
  //<officechair>
  officechair: { name: 'office chair', size: [.7, 1.2, .7], tags: ['round'], boost: 1.7, build(b) {
    const leather = () => b.mat(.022, .022, .026, .34);
    for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + .3, x = sin(a) * .33, z = cos(a) * .33; chrome(b); rod(b, [0, .14, 0], [x, .09, z], .034, .022, 8); blk(b); rod(b, [x, .09, z], [x, .055, z], .018); for (const s of [-1, 1]) { rubber(b); b.cyl(x + cos(a) * s * .022, .033, z - sin(a) * s * .022, .033, .033, .02, { rz: H, ry: a, seg: 10 }); } blk(b); b.sph(x, .057, z, .038, .026, .038, { seg: 8, rows: 5, cut: H }); }
    blk(b); b.cyl(0, .17, 0, .055, .07, .08); chrome(b); b.cyl(0, .3, 0, .026, .026, .24); blk(b); b.cyl(0, .26, 0, .038, .042, .15); b.box(0, .43, 0, .24, .05, .24, { bev: .01 }); chrome(b); rod(b, [.1, .42, 0], [.32, .39, .04], .01); blk(b); b.sph(.33, .39, .04, .024);
    leather(); b.box(0, .5, .02, .52, .11, .5, { bev: .05 }); b.box(0, .535, .22, .48, .07, .12, { bev: .035 });
    for (const [y, h, w, z] of [[.74, .22, .46, -.245], [.96, .24, .48, -.285], [1.17, .2, .4, -.33]]) { leather(); b.box(0, y, z, w, h, .11, { bev: .05, rx: -.16 }); }
    chrome(b); for (const s of [-1, 1]) { b.tube([[s * .19, .43, -.1], [s * .2, .45, -.3], [s * .2, .7, -.32], [s * .19, 1.14, -.4]], .018, { seg: 14, sides: 6 }); b.tube([[s * .22, .45, .06], [s * .34, .47, .1], [s * .345, .66, .12], [s * .34, .69, -.04], [s * .3, .68, -.2], [s * .22, .7, -.3]], .02, { seg: 18, sides: 6 }); leather(); b.box(s * .345, .712, -.02, .075, .045, .28, { bev: .02 }); chrome(b); }
    b.mat(.2, .14, .06, .8); b.box(.12, .558, .1, .09, .004, .05, { ry: .6 });
  } },
  //</officechair>
  //<wardrobe>
  wardrobe: { name: 'wardrobe', size: [1.3, 2.15, .65], tags: ['heavy'], build(b) {
    dwood(b); b.box(0, 1.1, -.04, 1.24, 1.86, .52, { bev: .01 }); b.box(0, 2.07, -.02, 1.36, .07, .64, { bev: .022 }); b.box(0, 2.125, -.02, 1.3, .05, .6, { bev: .015 }); b.box(0, .15, -.02, 1.3, .08, .6, { bev: .02 });
    b.ext(0, 2.15, .26, [[-.5, 0], [.5, 0], [.3, .07], [.12, .08], [0, .17], [-.12, .08], [-.3, .07]], .03, { bev: .008 });
    for (const x of [-.56, .56]) for (const z of [-.26, .2]) b.lathe(x, 0, z, [[0, 0], [.035, 0], [.062, .035], [.055, .08], [.035, .12], [0, .12]], { seg: 10 });
    const door = w => { wood(b); b.box(w * .3, 1.32, 0, .58, 1.36, .045, { bev: .01 }); for (const [y, h] of [[1.62, .6], [.96, .52]]) { dwood(b); b.box(w * .3, y, .024, .44, h, .012, { bev: .005 }); wood(b); b.box(w * .3, y, .032, .36, h - .08, .016, { bev: .008 }); } brass(b); b.sph(w * .54, 1.25, .048, .024, .024, .024, { seg: 8, rows: 5 }); b.cyl(w * .54, 1.17, .025, .012, .012, .008, { rx: H, seg: 8 }); for (const y of [.8, 1.84]) b.cyl(w * .005, y, .02, .014, .014, .1, { seg: 8 }); };
    b.push(.6, 0, .25); door(-1); b.pop();
    // right door hanging open, someone's things inside
    b.mat(.02, .012, .008, .9); b.box(-.3, 1.32, .222, .55, 1.34, .008);
    steel(b); rod(b, [-.57, 1.9, .24], [-.04, 1.9, .24], .012);
    [[.12, [.02, .02, .025]], [.22, [.2, .015, .02]], [.31, [.35, .27, .04]], [.42, [.015, .05, .1]], [.5, [.3, .29, .27]]].forEach(([x, c], i) => { chrome(b); x -= .6; rod(b, [x, 1.9, .25], [x, 1.82, .25], .004); b.mat(...c, .75); b.ext(x, 1.5 - rnd(i) * .05, .235 + i % 2 * .012, [[-.02, .33], [.02, .33], [.075, .25], [.05, .18], [.065, -.3 - rnd(i + 4) * .1], [-.065, -.33], [-.05, .18], [-.075, .25]], .022, { bev: .006, ry: (rnd(i + 8) - .5) * .5 }); });
    b.push(-.6, 0, .25, 0, -1.35, 0); door(1); b.mat(.45, .6, .68, .03, .9); b.box(.3, 1.32, -.027, .4, 1.1, .006); b.pop();
    for (const y of [.5, .29]) { wood(b); b.box(0, y, .225, 1.16, .19, .03, { bev: .01 }); brass(b); for (const x of [-.3, .3]) { b.tor(x, y, .25, .034, .007, { tube: 5, seg: 12, arc: PI, rz: PI }); for (const d of [-.034, .034]) b.sph(x + d, y, .246, .012, .012, .012, { seg: 6, rows: 4 }); } }
    b.mat(.25, .02, .025, .8); b.tube([[.18, .62, .2], [.2, .6, .27], [.17, .42, .3], [.21, .33, .31]], .022, { sides: 5 }); // a tie shut in the drawer
  } },
  //</wardrobe>
  //<chandelier>
  chandelier: { name: 'chandelier', size: [1.3, 1.5, 1.3], tags: ['glass', 'light'], boost: 1.6, build(b) {
    const crystal = () => b.mat(.55, .68, .78, .02, .85, .16);
    brass(b); b.lathe(0, .2, 0, [[0, .05], [.03, .06], [.025, .12], [.08, .18], [.11, .24], [.05, .3], [.035, .42], [.09, .5], [.12, .55], [.04, .62], [.03, .8], [.07, .86], [.02, .94], [.02, 1.06], [0, 1.06]], { seg: 10 });
    for (let i = 0; i < 4; i++) b.tor(0, 1.3 + i * .06, 0, .033, .008, { ry: i % 2 ? H : 0, sides: 4, tube: 4, seg: 10 }); b.lathe(0, 1.52, 0, [[0, 0], [.13, 0], [.11, .035], [.03, .06], [0, .06]]);
    const drop = (x, y, z, s) => { crystal(); b.lathe(x, y - .075 * s, z, [[0, 0], [.02 * s, .025 * s], [.006 * s, .06 * s], [0, .075 * s]], { seg: 4 }); };
    const tier = (n, R, y, off) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + off, s = sin(a), c = cos(a); brass(b);
        b.tube([[s * .06, y - .02, c * .06], [s * R * .45, y - .14, c * R * .45], [s * R * .82, y - .11, c * R * .82], [s * R, y + .02, c * R]], .016, { sides: 4, seg: 7 });
        b.lathe(s * R, y + .02, c * R, [[0, 0], [.03, 0], [.062, .022], [.058, .03], [.015, .022], [0, .022]], { seg: 7 });
        b.mat(.6, .55, .42, .5); b.cyl(s * R, y + .09, c * R, .014, .016, .11, { seg: 7 }); b.mat(1, .62, .24, .3, 0, .95); b.sph(s * R, y + .178, c * R, .022, .042, .022, { seg: 6, rows: 4 });
        drop(s * R, y - .0, c * R, 1.5); const a2 = a + PI / n;
        for (let k = 1; k < 3; k++) { const t = k / 3, A = a + (PI * 2 / n) * t, rr = R * (1 - .08 * sin(t * PI)); drop(sin(A) * rr, y - .02 - .11 * sin(t * PI), cos(A) * rr, .9); }
        crystal(); wire(b, [[s * R, y + .02, c * R], [sin(a) * R * .5, y + .12, cos(a) * R * .5], [s * .04, y + .33, c * .04]], .006, { sides: 3 }); } };
    tier(8, .62, .5, 0); tier(6, .34, .9, .5);
    crystal(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; drop(sin(a) * .14, .34, cos(a) * .14, 1.6); } b.sph(0, .14, 0, .09, .09, .09, { seg: 8, rows: 6 }); drop(0, .075, 0, 1.0);
  } },
  //</chandelier>
  //<discoball>
  discoball: { name: 'disco ball', size: [1.0, 1.55, 1.0], tags: ['round', 'light', 'glass', 'party'], boost: 1.7, build(b) {
    const R = .48, cy = .48, rows = 16;
    blk(b); b.sph(0, cy, 0, R * .99, R * .99, R * .99, { seg: 24, rows: 16 });
    // every mirror its own tile
    for (let j = 0; j < rows; j++) { const a0 = j / rows * PI, a1 = (j + 1) / rows * PI, am = (a0 + a1) / 2, n = Math.max(4, Math.round(30 * sin(am)));
      for (let i = 0; i < n; i++) { const t = (i + (j % 2) * .5) / n * PI * 2, k = rnd(j * 41 + i); if (k < .025) continue; const s = sin(am), c = cos(am), nn = [s * sin(t), c, s * cos(t)];
        const tint = k > .93 ? [1, .25, .5] : k > .86 ? [.2, .7, 1] : [.75, .78, .82]; b.mat(...tint, .03 + k * .08, 1, k > .86 ? .55 : .06 + .16 * rnd(i + j * 7));
        const j1 = (rnd(i * 3 + j) - .5) * .03, j2 = (rnd(i + j * 13) - .5) * .03;
        surf(b, 1, 1, (u, v) => { const th = t + (u - .5) * PI * 2 / n * .9, ph = a1 + (a0 - a1) * (.05 + .9 * (1 - v)), r = R * (1.012 + j1 * (u - .5) + j2 * (v - .5)); return [sin(ph) * sin(th) * r, cy + cos(ph) * r, sin(ph) * cos(th) * r]; }); } }
    chrome(b); b.cyl(0, cy + R + .015, 0, .05, .08, .04); for (let i = 0; i < 5; i++) b.tor(0, cy + R + .06 + i * .05, 0, .03, .007, { ry: i % 2 ? H : 0, tube: 4, seg: 10 });
    blk(b); b.box(0, 1.37, 0, .2, .16, .2, { bev: .025 }); b.cyl(0, 1.27, 0, .045, .045, .05); steel(b); b.box(0, 1.47, 0, .34, .025, .14, { bev: .006 }); for (const x of [-.14, .14]) b.cyl(x, 1.49, 0, .02, .02, .02, { seg: 6 });
    b.mat(.9, .08, .02, .3, 0, .9); b.sph(.06, 1.37, .103, .012); blk(b); b.tube([[-.09, 1.4, 0], [-.2, 1.46, 0], [-.24, 1.38, .02], [-.21, 1.26, .0]], .012, { sides: 4 });
  } },
  //</discoball>
  //<djbooth>
  djbooth: { name: 'dj booth', size: [2.2, 1.45, .85], tags: ['heavy', 'light', 'party'], build(b) {
    blk(b); b.box(0, .5, .02, 2.1, .9, .68, { bev: .02 }); b.mat(.035, .035, .04, .3, .3); b.box(0, .975, 0, 2.22, .05, .82, { bev: .014 });
    chrome(b); for (const x of [-1.06, 1.06]) for (const z of [-.3, .37]) b.box(x, .5, z, .05, .92, .05, { bev: .008 }); for (const y of [.075, .925]) b.box(0, y, .372, 2.14, .04, .035, { bev: .006 });
    b.mat(.012, .012, .015, .5); b.box(0, .5, .365, 2.02, .78, .012);
    for (let i = 0; i < 11; i++) { const h = .1 + rnd(i) * .48; for (let k = 0; k < 7 && k * .095 <= h; k++) { const y = .17 + k * .095; b.mat(...(k > 3 ? [1, .12, .03] : [.05, .7, 1]), .4, 0, .72); b.box(-.85 + i * .17, y, .376, .12, .065, .008); } }
    b.mat(1, .05, .35, .4, 0, .85); for (const y of [.11, .9]) b.box(0, y, .392, 2.0, .014, .012);
    // two decks
    for (const x of [-.66, .66]) { steel(b); b.box(x, 1.035, 0, .5, .07, .5, { bev: .016 }); blk(b); b.cyl(x - .03, 1.08, -.01, .19, .19, .022, { seg: 20 }); b.mat(.008, .008, .008, .14); b.cyl(x - .03, 1.096, -.01, .172, .172, .01, { seg: 20 }); steel(b); b.tor(x - .03, 1.102, -.01, .125, .0025, { rx: H, tube: 3, seg: 20 }); b.mat(...(x < 0 ? [.8, .05, .2] : [.05, .4, .8]), .5, 0, .6); disc(b, x - .03, 1.104, -.01, .058); b.mat(.7, .7, .65, .5); b.box(x - .03, 1.108, -.045, .012, .003, .03); chrome(b); b.cyl(x - .03, 1.116, -.01, .007, .007, .026, { seg: 8 });
      b.tor(x - .03, 1.09, -.01, .19, .006, { rx: H, tube: 3, seg: 24 }); b.cyl(x + .19, 1.09, -.17, .035, .04, .04); wire(b, [[x + .19, 1.125, -.17], [x + .18, 1.125, -.02], [x + .1, 1.112, .08]], .009); blk(b); b.box(x + .095, 1.11, .09, .035, .022, .05, { ry: -.6 }); b.cyl(x + .2, 1.13, -.22, .022, .022, .03, { rx: H, seg: 8 });
      chrome(b); b.box(x + .2, 1.074, .11, .012, .006, .2); blk(b); b.box(x + .2, 1.085, .14, .035, .018, .025); b.mat(.05, .9, .2, .3, 0, .9); b.box(x - .2, 1.074, .2, .05, .01, .05, { bev: .004 }); b.mat(1, .5, .02, .3, 0, .8); b.box(x - .12, 1.074, .2, .05, .01, .05, { bev: .004 }); }
    // the mixer
    steel(b); b.box(0, 1.055, .02, .44, .11, .5, { bev: .016 }); blk(b); b.box(0, 1.113, .02, .4, .008, .46);
    for (let i = 0; i < 4; i++) { const x = -.15 + i * .1; for (let k = 0; k < 3; k++) { chrome(b); b.cyl(x - .018, 1.133, -.18 + k * .068, .017, .02, .032, { seg: 6 }); blk(b); b.box(x - .018, 1.152, -.188 + k * .068, .004, .004, .018); } b.mat(.003, .003, .003, .5); b.box(x, 1.119, .1, .007, .003, .14); chrome(b); b.box(x, 1.133, .07 + rnd(i) * .07, .032, .026, .018, { bev: .005 }); for (let k = 0; k < 4; k++) { b.mat(...(k > 2 ? [1, .05, .02] : k > 1 ? [1, .6, .02] : [.05, .9, .2]), .3, 0, k <= 2 + rnd(i + 3) * 3 ? .85 : .05); b.box(x + .03, 1.12, .02 - k * .022, .012, .004, .015); } }
    chrome(b); b.box(0, 1.13, .21, .05, .024, .025, { bev: .005 }); b.mat(.003, .003, .003, .5); b.box(0, 1.119, .21, .17, .003, .008);
    // open laptop, headphones, a drink
    steel(b); b.box(-.22, 1.012, -.3, .3, .016, .2, { ry: .15 }); b.push(-.235, 1.02, -.4, -.15, .15, 0); blk(b); b.box(0, .12, 0, .32, .23, .014, { bev: .004 }); b.mat(.1, .35, .6, .2, 0, .5); b.box(0, .12, .01, .29, .2, .004); b.mat(.9, .9, .9, .3, 0, .9); b.cyl(0, .12, -.011, .03, .03, .004, { rx: H, seg: 10 }); b.pop();
    blk(b); b.tor(.34, 1.02, .29, .1, .016, { rx: H, arc: PI, tube: 6, seg: 14 }); for (const s of [-1, 1]) { b.cyl(.34 + s * .1, 1.035, .29, .055, .055, .05, { seg: 14 }); b.mat(.3, .02, .02, .4); b.cyl(.34 + s * .1, 1.066, .29, .032, .032, .008, { seg: 12 }); blk(b); }
    b.mat(.7, .03, .03, .35); b.lathe(.96, 1.0, .26, [[0, 0], [.03, 0], [.045, .12], [.041, .12], [.028, .012], [0, .012]], { seg: 10 });
  } },
  //</djbooth>
  //<speakers>
  speakers: { name: 'speaker stack', size: [1.15, 2.3, .8], tags: ['heavy', 'party'], build(b) {
    const cab = (y, w, h, d, ry = 0) => { b.push(0, y, 0, 0, ry, 0); b.mat(.016, .016, .018, .75); b.box(0, h / 2, 0, w, h, d, { bev: .025 }); steel(b); for (const sx of [-1, 1]) for (const sy of [.035, h - .035]) { b.box(sx * (w / 2 - .04), sy, d / 2 - .02, .1, .09, .07); } return d / 2 + .002; };
    const cone = (x, y, z, r) => { blk(b); b.tor(x, y, z + .012, r, r * .1, { tube: 4, seg: 15 }); rubber(b); b.tor(x, y, z + .008, r * .82, r * .09, { tube: 3, seg: 14 }); b.mat(.05, .05, .055, .55); b.lathe(x, y, z + .012, [[r * .78, .012], [r * .5, .001], [r * .24, -.002]], { rx: H, seg: 16 }); b.mat(.09, .09, .1, .25, .5); b.sph(x, y, z + .008, r * .27, r * .27, r * .17, { seg: 10, rows: 8 }); chrome(b); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; b.sph(x + cos(a) * r * 1.14, y + sin(a) * r * 1.14, z + .006, .011, .011, .008, { seg: 5, rows: 3 }); } };
    let z = cab(0, 1.15, .86, .78); cone(-.28, .43, z, .235); cone(.28, .43, z, .235); b.mat(.002, .002, .002, .9); b.box(0, .1, z, .8, .07, .006); b.pop();
    z = cab(.87, 1.0, .72, .7, .05); cone(-.22, .36, z, .2); cone(.3, .25, z, .11); b.mat(.002, .002, .002, .9); b.box(.3, .53, z, .26, .16, .006); steel(b); b.lathe(.3, .53, z + .004, [[.03, 0], [.075, .05]], { rx: H, sx: 1.5, sz: .9, seg: 14 }); b.lathe(.3, .53, z + .004, [[.075, .05], [.024, 0]], { rx: H, sx: 1.5, sz: .9, seg: 14 }); b.mat(.6, .6, .55, .5); b.glyph('BOOM', -.2, .65, z + .004, .013, { d: .006 }); b.pop();
    z = cab(1.6, .84, .4, .55, -.09); for (const x of [-.22, .22]) { b.mat(.002, .002, .002, .9); b.box(x, .2, z, .34, .24, .006); chrome(b); for (let i = -2; i <= 2; i++) b.box(x, .2 + i * .045, z + .012, .34, .012, .016, { rx: .5 }); } b.mat(.05, 1, .3, .3, 0, .9); b.sph(0, .34, z + .006, .016); b.pop();
    z = cab(2.01, .55, .28, .4, .12); b.mat(.002, .002, .002, .9); b.box(0, .14, z, .42, .16, .006); b.mat(1, .06, .3, .4, 0, .7); b.box(0, .14, z + .006, .3, .014, .006); b.pop();
    b.mat(.012, .012, .012, .6); b.tube([[.5, 1.3, -.3], [.66, .9, -.3], [.55, .4, -.45], [.7, .02, -.2], [.6, .02, .5], [.2, .02, .58]], .018, { seg: 30, sides: 5 });
    b.mat(.45, .42, .06, .7); b.box(-.45, .8, .4, .1, .12, .004, { rz: .5 });
  } },
  //</speakers>
  //<champagne>
  champagne: { name: 'champagne', size: [.1, .34, .1], tags: ['glass', 'round', 'party', 'food'], boost: 8, build(b) {
    b.mat(.012, .055, .02, .05, .25); b.lathe(0, 0, 0, [[0, .012], [.03, 0], [.047, .006], [.049, .03], [.049, .15], [.046, .18], [.03, .215], [.018, .245], [.0155, .29], [0, .29]], { seg: 22 });
    brass(b); b.lathe(0, 0, 0, [[.0305, .214], [.019, .246], [.0167, .292], [.0195, .3], [.0195, .308], [.013, .31], [0, .31]], { seg: 14 });
    for (let i = 0; i < 9; i++) { const a = i * .7; rod(b, [sin(a) * .0305, .213, cos(a) * .0305], [sin(a + .1) * .019, .247, cos(a + .1) * .019], .0016, .001, 4); }
    // the cork has gone and it is foaming over
    b.mat(.75, .72, .6, .7, 0, .12); for (let i = 0; i < 26; i++) { const a = rnd(i) * 6.28, y = .312 + rnd(i + 30) * .05, r = .004 + rnd(i + 3) * .022 * (1 - (y - .31) * 10); b.sph(sin(a) * r, y, cos(a) * r, .006 + rnd(i + 8) * .008, .006 + rnd(i + 8) * .008, .006 + rnd(i + 8) * .008, { seg: 6, rows: 4 }); }
    for (let i = 0; i < 3; i++) { const a = -.6 + i * 1.1; b.tube([[sin(a) * .014, .31, cos(a) * .014], [sin(a) * .022, .29, cos(a) * .022], [sin(a) * .022, .25, cos(a) * .022], [sin(a) * .037 , .2 - i * .02, cos(a) * .037]], .0038, { sides: 4, seg: 9 }); }
    b.mat(.6, .55, .38, .7); b.lathe(0, 0, 0, [[.0498, .048], [.0498, .132]], { seg: 22 }); brass(b); for (const y of [.052, .128]) b.lathe(0, 0, 0, [[.0503, y - .003], [.0503, y + .003]], { seg: 22 });
    b.mat(.02, .03, .02, .6); wrap(b, .0503, () => { b.glyph('NUIT', 0, .105, 0, .0027, { d: .0014 }); b.glyph('41', 0, .074, 0, .0035, { d: .0014 }); }); brass(b); b.ext(0, .165, .047, [[0, -.011], [.011, 0], [0, .014], [-.011, 0]], .002);
  } },
  //</champagne>
  //<martini>
  martini: { name: 'martini', size: [.14, .2, .14], tags: ['glass', 'party', 'food'], boost: 13, build(b) {
    const glass = () => b.mat(.5, .66, .72, .03, .8, .05);
    glass(); b.lathe(0, 0, 0, [[0, 0], [.045, 0], [.045, .003], [.012, .008], [.0045, .016], [.0038, .09], [.006, .098], [0, .098]], { seg: 20 });
    // the drink: pale, lit from inside
    b.mat(.3, .5, .3, .05, .2, .3); b.lathe(0, 0, 0, [[.004, .098], [.064, .162], [0, .162]], { seg: 28 });
    glass(); b.lathe(0, 0, 0, [[.004, .096], [.066, .162], [.076, .172], [.0745, .173], [.0645, .163]], { seg: 28 });
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .3; rod(b, [sin(a) * .006, .099, cos(a) * .006], [sin(a) * .075, .171, cos(a) * .075], .0007, .0007, 3); }
    b.tor(0, .1725, 0, .0752, .0016, { rx: H, tube: 4, seg: 32 });
    b.mat(.7, .5, .25, .4); rod(b, [-.03, .138, .01], [.075, .215, -.02], .0018, .0018, 5); b.sph(.077, .217, -.021, .005, .005, .005, { seg: 8, rows: 5 });
    b.mat(.11, .16, .012, .3); b.sph(.008, .168, -.001, .019, .016, .016, { seg: 14, rows: 10 }); b.sph(.038, .19, -.01, .017, .014, .014, { seg: 12, rows: 8 }); b.mat(.4, .015, .008, .3); b.sph(.022, .171, .012, .006, .006, .005, { seg: 7, rows: 5 });
  } },
  //</martini>
  //<cocktail>
  cocktail: { name: 'cocktail', size: [.16, .3, .16], tags: ['glass', 'party', 'food'], boost: 9, build(b) {
    const glass = () => b.mat(.45, .6, .68, .03, .8, .04);
    glass(); b.lathe(0, 0, 0, [[0, 0], [.042, 0], [.042, .004], [.01, .01], [.006, .025], [.008, .045], [0, .045]], { seg: 18 });
    // sunset in a hurricane glass
    const prof = [[.008, .045], [.034, .065], [.044, .09], [.038, .12], [.033, .14], [.04, .17], [.05, .19]];
    const cols = [[.45, .005, .02], [.55, .02, .015], [.7, .09, .008], [.8, .2, .008], [.85, .36, .01], [.85, .45, .02]];
    for (let i = 0; i < 6; i++) { b.mat(...cols[i], .08, .15, .28); b.lathe(0, 0, 0, [prof[i], prof[i + 1]], { seg: 22 }); }
    b.mat(.85, .5, .05, .1, .1, .25); b.lathe(0, 0, 0, [[.05, .19], [0, .19]], { seg: 22 });
    glass(); b.lathe(0, 0, 0, [[.05, .19], [.058, .215], [.056, .216], [.048, .192]], { seg: 22 }); b.tor(0, .2155, 0, .057, .0016, { rx: H, tube: 4, seg: 26 }); for (let i = 0; i < 6; i++) { const a = i * 1.047 + .5; b.tube(prof.concat([[.057, .214]]).map(([r, y]) => [sin(a) * r * 1.01, y, cos(a) * r * 1.01]), .0009, { sides: 3, seg: 10 }); }
    b.mat(.6, .75, .85, .05, .5, .1); for (let i = 0; i < 3; i++) b.box(sin(i * 2.3) * .024, .194, cos(i * 2.3) * .024, .022, .018, .022, { bev: .004, ry: i, rz: .3 });
    // straw, umbrella, orange, cherry
    for (let i = 0; i < 6; i++) { b.mat(...(i % 2 ? [.6, .6, .55] : [.02, .02, .025]), .4); const p = k => [-.012 - k * .0085, .1 + k * .03, .006]; rod(b, p(i), p(i + 1), .0038, .0038, 7); }
    const top = [.055, .29, -.008]; wood(b); rod(b, [.01, .17, 0], top, .0016, .0016, 4);
    for (let i = 0; i < 10; i++) { b.mat(...(i % 2 ? [.3, .012, .09] : [.03, .2, .2]), .7); const P = (a, r, y) => { const x = sin(a) * r, z = cos(a) * r; return [top[0] + x * .94 + y * .34, top[1] - x * .34 + y * .94, top[2] + z]; }; const a0 = i * PI / 5, a1 = a0 + PI / 5;
      for (const up of [1, 0]) surf(b, 1, 2, (u, v) => P(a0 + (a1 - a0) * u, v * .058 * (1 - .07 * sin(u * PI)), .006 - v * v * .026 - (up ? 0 : .0015)), { flip: !up }); wood(b); rod(b, P(a0, 0, .006), P(a0, .06, -.022), .0009, .0009, 3); }
    brass(b); b.sph(top[0] + .002, top[1] + .008, top[2], .004, .004, .004, { seg: 6, rows: 4 });
    b.push(.015, .205, .052, 0, .25, .35); b.mat(.8, .24, .008, .5); b.tor(0, 0, 0, .031, .005, { arc: PI * 2, seg: 20, tube: 5 }); b.mat(.8, .42, .03, .4, 0, .12); b.cyl(0, 0, 0, .029, .029, .006, { rx: H, seg: 20 }); b.mat(.85, .6, .2, .5); for (let i = 0; i < 8; i++) b.box(0, 0, 0, .0015, .056, .0075, { rz: i * PI / 8 }); b.pop();
    b.mat(.28, .004, .012, .12); b.sph(-.042, .222, .025, .014, .014, .014, { seg: 10, rows: 8 }); b.mat(.04, .08, .01, .6); b.tube([[-.042, .234, .025], [-.05, .25, .028], [-.065, .258, .03]], .0014, { sides: 3, seg: 7 });
  } },
  //</cocktail>
  //<keg>
  keg: { name: 'beer keg', size: [.42, .6, .42], tags: ['heavy', 'round', 'party'], boost: 2.2, build(b) {
    steel(b); b.lathe(0, 0, 0, [[0, .06], [.17, .06], [.19, .075], [.2, .1], [.205, .18], [.217, .19], [.217, .21], [.206, .22], [.208, .3], [.206, .38], [.217, .39], [.217, .41], [.205, .42], [.2, .5], [.19, .525], [.17, .54], [0, .545]], { seg: 24 });
    // chimes with hand holes
    for (const [y0, dir] of [[.525, 1], [.075, -1]]) { chrome(b); const rim = y0 + dir * .075; for (const [r, a, c] of [[.19, y0, rim], [.182, rim, y0]]) b.lathe(0, 0, 0, dir > 0 ? [[r, a], [r, c]] : [[r, c], [r, a]].map(p => p), { seg: 24 }); b.tor(0, rim, 0, .1885, .011, { rx: H, seg: 28 }); for (const a of [0, PI]) { rubber(b); b.tube([-.36, -.12, .12, .36].map(t => [sin(a + t) * .196, y0 + dir * .042, cos(a + t) * .196]), .019, { sides: 6, seg: 9 }); b.sph(sin(a - .36) * .196, y0 + dir * .042, cos(a - .36) * .196, .019, .019, .019, { seg: 6, rows: 4 }); b.sph(sin(a + .36) * .196, y0 + dir * .042, cos(a + .36) * .196, .019, .019, .019, { seg: 6, rows: 4 }); } }
    chrome(b); b.cyl(0, .56, 0, .045, .05, .035); b.cyl(0, .585, 0, .028, .028, .02); blk(b); b.cyl(0, .598, 0, .016, .016, .008);
    b.mat(.55, .5, .34, .7); b.lathe(0, 0, 0, [[.2095, .245], [.2095, .355]], { seg: 24 }); b.mat(.22, .03, .015, .5); for (const y of [.25, .35]) b.lathe(0, 0, 0, [[.2105, y - .006], [.2105, y + .006]], { seg: 24 });
    b.mat(.02, .02, .02, .6); wrap(b, .2098, () => b.glyph('LAGER', 0, .3, 0, .0095, { d: .004 }));
    b.mat(.15, .055, .015, .85); for (let i = 0; i < 6; i++) { const a = 1 + i * 1.1; b.sph(sin(a) * .2, .1 + rnd(i) * .05 + (i % 2) * .34, cos(a) * .2, .03, .012 + rnd(i + 2) * .02, .008, { ry: a, seg: 6, rows: 4 }); }
  } },
  //</keg>
  //<shots>
  shots: { name: 'tray of shots', size: [.46, .12, .32], tags: ['glass', 'party', 'food'], boost: 5, build(b) {
    blk(b); b.box(0, .012, 0, .46, .016, .32, { bev: .006 }); chrome(b); for (const s of [-1, 1]) { wire(b, [[-.228, .032, s * .158], [.228, .032, s * .158]], .007, { sides: 6 }); wire(b, [[s * .228, .032, -.158], [s * .228, .032, .158]], .007, { sides: 6 }); b.tor(s * .232, .032, 0, .055, .007, { rx: -H, rz: s > 0 ? -H : H, arc: PI, tube: 5, seg: 12 }); }
    const juice = [[.7, .25, .01], [.05, .45, .08], [.5, .01, .03], [.04, .2, .7], [.7, .5, .03]];
    let n = 0; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++, n++) { const x = -.15 + i * .1 + (rnd(n) - .5) * .018, z = -.095 + j * .095 + (rnd(n + 20) - .5) * .018;
      if (n === 6) { b.mat(.4, .55, .65, .03, .8, .06); b.lathe(x - .02, .05, z, [[0, 0], [.022, 0], [.031, .075], [.028, .075], [.02, .008], [0, .008]], { rz: -H, ry: .5, seg: 12 }); b.mat(.5, .2, .02, .08, .3, .2); disc(b, x + .04, .019, z, .042, { sx: 1.4, h: .003 }); continue; }
      const c = juice[(i + j * 2) % 5]; b.mat(...c, .06, .2, .42); const lvl = .045 + rnd(n + 5) * .022; const rl = .024 + .0085 * (lvl + .002) / .08; b.lathe(x, .02, z, [[0, 0], [.024, 0], [rl, lvl], [0, lvl]], { seg: 12 });
      b.mat(.45, .6, .7, .03, .8, .05); b.lathe(x, .02, z, [[rl, lvl], [.0325, .08], [.03, .08], [rl - .002, lvl]], { seg: 12 }); b.tor(x, .1, z, .0312, .0016, { rx: H, tube: 3, seg: 14 }); }
    b.mat(.25, .4, .02, .5); for (const [x, z, a] of [[.2, .1, .4], [.19, -.11, 2]]) { b.push(x, .022, z, 0, a, 0); b.ext(0, .016, 0, [[-.035, 0], [-.025, .024], [0, .033], [.025, .024], [.035, 0]], .014, { bev: .003 }); b.pop(); }
    b.mat(.7, .7, .68, .8); for (let i = 0; i < 30; i++) b.box(-.202 + rnd(i) * .03, .024 + rnd(i + 9) * .008, -.05 + rnd(i + 5) * .1, .005, .005, .005, { ry: i });
  } },
  //</shots>
  //<icebucket>
  icebucket: { name: 'ice bucket', size: [.3, .45, .3], tags: ['glass', 'party'], boost: 4, build(b) {
    chrome(b); b.lathe(0, 0, 0, [[0, 0], [.085, 0], [.095, .012], [.09, .022], [.1, .04], [.13, .23], [.14, .236], [.138, .248], [.124, .246], [.096, .05], [0, .05]], { seg: 24 });
    for (const y of [.07, .2]) b.tor(0, y, 0, .1 + (y - .04) * .158 + .002, .005, { rx: H, tube: 4, seg: 28 });
    for (const s of [-1, 1]) { b.sph(s * .132, .196, 0, .016, .02, .016, { seg: 8, rows: 5 }); b.tor(s * .15, .16, 0, .034, .0065, { ry: H + s * .2, tube: 5, seg: 16 }); }
    // a bottle head first in it
    b.push(-.015, .13, 0, -.1, 0, -.42); b.mat(.012, .055, .02, .05, .25); b.lathe(0, 0, 0, [[0, -.04], [.047, -.035], [.048, .09], [.042, .13], [.018, .19], [.0155, .235], [0, .235]], { seg: 14 }); brass(b); b.lathe(0, 0, 0, [[.0305, .16], [.019, .191], [.017, .236], [.019, .246], [0, .25]], { seg: 12 }); b.mat(.6, .55, .38, .7); b.lathe(0, 0, 0, [[.0488, .02], [.0488, .08]], { seg: 14 }); b.pop();
    b.mat(.62, .76, .86, .04, .45, .1); for (let i = 0; i < 24; i++) { const a = i * 2.4, r = .1 * Math.sqrt((i + .5) / 24); b.box(sin(a) * r, .225 + rnd(i) * .03, cos(a) * r, .04, .036, .038, { bev: .008, rx: rnd(i + 1), ry: rnd(i + 2) * 3, rz: rnd(i + 3) }); }
    b.mat(.55, .5, .42, .9); b.box(.075, .2, .11, .08, .12, .008, { rx: .12, ry: .55, bev: .003 }); b.mat(.3, .02, .02, .9); b.box(.076, .175, .115, .082, .012, .01, { rx: .12, ry: .55 });
  } },
  //</icebucket>
  //<pizzaslice>
  pizzaslice: { name: 'pizza slice', size: [.3, .08, .34], tags: ['food', 'soft'], boost: 7, build(b) {
    const A = .34, Z0 = .17, Z1 = -.14; // tip at +z
    const droop = v => .03 - .022 * Math.pow(v, 2); // v 0 crust .. 1 tip
    const P = (u, v, t) => { const half = .13 * (1 - v) + .002, a = (u - .5) * 2; return [a * half, droop(v) + t + .004 * sin(u * 9 + v * 13), Z1 + v * (Z0 - Z1) - .016 * a * a * (1 - v)]; };
    b.mat(.5, .25, .06, .8); surf(b, 8, 10, (u, v) => P(u, v, 0), { flip: true });
    b.mat(.65, .36, .03, .45); surf(b, 10, 14, (u, v) => P(u, v, .016 + .003 * sin(u * 17) * sin(v * 21) * sin(u * PI)));
    b.mat(.36, .05, .008, .5); for (const s of [0, 1]) surf(b, 1, 14, (u, v) => P(s, v, u * .016), { flip: s === 1 }); surf(b, 10, 1, (u, v) => P(u, 0, v * .016), { flip: true });
    const C = []; for (let i = 0; i <= 8; i++) { const p = P(i / 8, 0, .02); C.push([p[0] * 1.04, p[1], p[2] - .01]); } b.mat(.42, .17, .03, .75); b.tube(C, .026, { seg: 20, sides: 9 }); for (const p of [C[0], C[8]]) b.sph(...p, .026, .026, .026, { seg: 8, rows: 6 });
    b.mat(.12, .04, .008, .8); for (let i = 0; i < 8; i++) { const p = C[i]; b.sph(p[0] + .008, p[1] + .022, p[2] - .004, .012 + rnd(i) * .008, .006, .012, { seg: 6, rows: 4 }); }
    [[.45, .14, .03], [.68, .4, .027], [.34, .45, .029], [.52, .72, .022]].forEach(([u, v, r], i) => { const p = P(u, v, .022); b.mat(.28, .018, .008, .35); b.cyl(p[0], p[1], p[2], r, r * 1.05, .007, { seg: 14, rx: .07 }); b.mat(.12, .006, .004, .4); b.tor(p[0], p[1] + .004, p[2], r, .0032, { rx: H + .07, tube: 4, seg: 14 }); b.mat(.55, .2, .1, .4); for (let k = 0; k < 4; k++) b.sph(p[0] + sin(k * 1.7 + i) * r * .55, p[1] + .004, p[2] + cos(k * 1.7 + i) * r * .55, .004, .002, .004, { seg: 5, rows: 3 }); });
    b.mat(.02, .09, .008, .6); for (const [u, v] of [[.25, .22], [.7, .18], [.55, .55]]) { const p = P(u, v, .022); b.sph(p[0], p[1], p[2], .02, .003, .011, { ry: u * 7, seg: 8, rows: 4 }); }
    b.mat(.75, .5, .08, .35, 0, .08); for (const [u, v, l] of [[0, .5, .035], [1, .3, .028], [.5, 1, .02]]) { const p = P(u, v, .012); b.tube([p, [p[0] * 1.08, p[1] - l * .5, p[2] + (u === .5 ? .012 : 0)], [p[0] * 1.1, p[1] - l, p[2] + (u === .5 ? .014 : 0)]], .0045, { sides: 4, seg: 6 }); b.sph(p[0] * 1.1, p[1] - l, p[2] + (u === .5 ? .014 : 0), .007, .009, .007, { seg: 6, rows: 4 }); }
  } },
  //</pizzaslice>
  //<pizzabox>
  pizzabox: { name: 'pizza in a box', size: [.46, .4, .6], tags: ['food'], boost: 4.5, build(b) {
    const card = () => b.mat(.3, .18, .075, .9), in_ = () => b.mat(.42, .29, .15, .9);
    in_(); b.box(0, .006, 0, .44, .012, .44); card(); for (const s of [-1, 1]) b.box(s * .22, .026, 0, .012, .052, .452, { bev: .003 }); for (const s of [-1, 1]) b.box(0, .026, s * .22, .452, .052, .012, { bev: .003 });
    // lid, standing open at the back
    b.push(0, .052, -.224, -1.85, 0, 0); card(); b.box(0, 0, .226, .456, .012, .452, { bev: .003 }); for (const s of [-1, 1]) b.box(s * .226, -.022, .24, .01, .045, .4, { bev: .003 }); b.box(0, -.022, .448, .45, .045, .01, { bev: .003 });
    in_(); b.box(0, -.007, .226, .43, .002, .43); b.mat(.35, .2, .07, .5); b.cyl(.02, -.01, .22, .11, .095, .002, { seg: 14 }); // grease
    b.mat(.3, .02, .012, .8); b.push(0, -.01, .1, H, 0, 0); b.glyph('NONNA', 0, 0, 0, .0125, { d: .002 }); b.pop(); b.tor(0, -.009, .25, .085, .006, { rx: H, tube: 3, seg: 22 });
    b.pop();
    // the pie, one gone
    const gap = [.35, 1.13], R = .19;
    const ang = u => gap[1] + u * (PI * 2 - (gap[1] - gap[0]));
    const ring = (r0, r1, y0, y1, n, o) => surf(b, 26, n, (u, v) => { const a = ang(u), r = r0 + (r1 - r0) * v; return [sin(a) * r, y0 + (y1 - y0) * v + .0025 * sin(a * 13 + r * 90), cos(a) * r]; }, o);
    b.mat(.65, .36, .03, .45); ring(0, R - .012, .034, .032, 4);
    b.mat(.42, .17, .03, .75); b.tube(Array.from({ length: 19 }, (_, i) => [sin(ang(i / 18)) * R, .035, cos(ang(i / 18)) * R]), .017, { seg: 36, sides: 7 }); for (const u of [0, 1]) b.sph(sin(ang(u)) * R, .035, cos(ang(u)) * R, .017, .017, .017, { seg: 7, rows: 5 });
    b.mat(.36, .05, .008, .5); for (const u of [0, 1]) surf(b, 3, 1, (p, v) => { const a = ang(u), r = p * R; return [sin(a) * r, .012 + v * .022, cos(a) * r]; }, { flip: u === 0 });
    for (let i = 0; i < 17; i++) { const a = ang(.04 + rnd(i) * .92), r = .035 + Math.sqrt(rnd(i + 50)) * .11; b.mat(.28, .018, .008, .35); b.cyl(sin(a) * r, .038, cos(a) * r, .021, .022, .006, { seg: 10 }); }
    b.mat(.015, .012, .01, .4); for (let i = 0; i < 14; i++) { const a = ang(.03 + rnd(i + 70) * .94), r = .02 + rnd(i + 80) * .14; b.tor(sin(a) * r, .04, cos(a) * r, .007, .0035, { rx: H, tube: 4, seg: 8 }); }
    b.mat(.02, .09, .008, .6); for (let i = 0; i < 7; i++) { const a = ang(.07 + i * .14), r = .06 + (i % 3) * .035; b.sph(sin(a) * r, .042, cos(a) * r, .018, .003, .009, { ry: i * 2, seg: 8, rows: 4 }); }
  } },
  //</pizzabox>
  //<hotdog>
  hotdog: { name: 'hot dog', size: [.24, .09, .09], tags: ['food', 'long', 'round'], boost: 11, build(b) {
    const bend = x => .012 * Math.pow(Math.abs(x) / .11, 2.4);
    // the bun: two soft halves, split along the top
    for (const s of [-1, 1]) { b.mat(.45, .2, .045, .72); surf(b, 18, 14, (u, v) => { const x = (u - .5) * .21, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 6)), .5), a = v * PI * 2; const cz = s * (.026 + .004 * sin(u * PI)), ry = .03 * e, rz = .022 * e; return [x, .03 + bend(x) + cos(a) * ry + Math.max(0, cos(a)) * .004, cz + sin(a) * rz]; });
      b.mat(.62, .42, .18, .85); surf(b, 12, 1, (u, v) => { const x = (u - .5) * .19, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 6)), .5); return [x, .048 + bend(x) + v * .006 * e, s * (.008 + v * .02 * e)]; }, { flip: s < 0 }); }
    b.mat(.24, .042, .015, .3); const C = Array.from({ length: 9 }, (_, i) => { const x = (i / 8 - .5) * .24; return [x, .047 + bend(x) * 1.3, 0]; }); b.tube(C, .0165, { seg: 24, sides: 10 }); for (const p of [C[0], C[8]]) b.sph(...p, .0168, .0168, .0168, { seg: 10, rows: 7 });
    b.mat(.06, .012, .004, .5); for (let i = 0; i < 5; i++) { const x = -.07 + i * .035; b.box(x, .0635 + bend(x) * 1.3, 0, .005, .002, .022, { ry: .6 }); }
    const squiggle = (ph, z0, y) => b.tube(Array.from({ length: 21 }, (_, i) => { const x = (i / 20 - .5) * .2; return [x, y + bend(x) * 1.3, z0 + sin(i * 1.25 + ph) * .01]; }), .0036, { seg: 50, sides: 5 });
    b.mat(.75, .46, .008, .3, 0, .06); squiggle(0, 0, .0645); b.mat(.42, .012, .005, .25); squiggle(2.6, .004, .0635);
    b.mat(.65, .5, .28, .6); for (let i = 0; i < 16; i++) { const x = (rnd(i) - .5) * .18; b.box(x, .056 + bend(x) * 1.2, (i % 2 ? .012 : -.012) + (rnd(i + 6) - .5) * .006, .011, .0025, .0035, { ry: i * 1.3, rz: rnd(i + 2) - .5 }); }
    // paper boat
    b.mat(.55, .53, .46, .9); b.box(0, .003, 0, .17, .004, .09); for (const s of [-1, 1]) { b.box(0, .018, s * .053, .185, .034, .002, { rx: s * .5 }); b.box(s * .093, .018, 0, .002, .034, .1, { rz: -s * .5 }); b.mat(.35, .02, .02, .8); b.box(0, .024, s * .0575, .18, .008, .002, { rx: s * .5 }); b.mat(.55, .53, .46, .9); }
  } },
  //</hotdog>
  //<burger>
  burger: { name: 'burger', size: [.15, .12, .15], tags: ['food', 'round'], boost: 11, build(b) {
    const wob = (r, y, amp, n, ph, th, col, rough = .7, emit = 0) => { b.mat(...col, rough, 0, emit); const P = (a, k, t) => { const rr = r * k * (1 + .05 * sin(a * 5 + ph) * k), yy = y + t + amp * sin(a * n + ph) * k * k; return [sin(a) * rr, yy, cos(a) * rr]; };
      surf(b, 28, 3, (u, v) => P(u * PI * 2, v, th)); surf(b, 28, 3, (u, v) => P(u * PI * 2, v, 0), { flip: true }); surf(b, 28, 1, (u, v) => P(u * PI * 2, 1, th * (1 - v))); };
    b.mat(.42, .17, .032, .72); b.lathe(0, 0, 0, [[0, 0], [.062, 0], [.072, .006], [.074, .018], [.07, .027], [0, .029]], { seg: 22 });
    wob(.082, .029, .006, 9, 1, .004, [.06, .22, .012]);
    b.mat(.09, .03, .012, .75); b.lathe(0, 0, 0, [[0, .034], [.066, .034], [.076, .041], [.077, .05], [.07, .056], [0, .057]], { seg: 22 });
    b.mat(.05, .015, .006, .6); for (let i = 0; i < 22; i++) { const a = i * .29 * PI; b.sph(sin(a) * .0755, .043 + rnd(i) * .01, cos(a) * .0755, .006, .004, .006, { seg: 5, rows: 3 }); }
    b.mat(.75, .38, .012, .42, 0, .06); { const Q = (x, z) => [x, .0585 - Math.max(0, Math.hypot(x, z) - .07) * 1.15, z]; surf(b, 10, 10, (u, v) => Q((u - .5) * .14, (v - .5) * .14)); surf(b, 10, 10, (u, v) => { const p = Q((u - .5) * .14, (v - .5) * .14); return [p[0], p[1] - .002, p[2]]; }, { flip: true }); }
    b.mat(.4, .02, .012, .35); for (const [x, z] of [[-.028, .02], [.032, -.018]]) b.cyl(x, .064, z, .046, .046, .007, { seg: 18 });
    wob(.072, .068, .002, 7, 3, .0028, [.28, .1, .2], .5);
    b.mat(.42, .17, .032, .66); b.lathe(0, 0, 0, [[0, .071], [.071, .072], [.078, .08], [.072, .096], [.055, .11], [.03, .118], [0, .121]], { seg: 24 });
    b.mat(.7, .56, .3, .6); for (let i = 0; i < 40; i++) { const a = i * 2.39996, k = Math.sqrt((i + .5) / 40), r = k * .062, y = .1215 - .024 * k * k; b.sph(sin(a) * r, y, cos(a) * r, .0035, .0018, .0022, { ry: i, seg: 5, rows: 3 }); }
    wood(b); rod(b, [0, .11, 0], [.006, .168, 0], .0016, .0016, 5); b.mat(.35, .015, .02, .7, 0, .1); b.ext(.022, .16, 0, [[-.016, -.009], [.018, 0], [-.016, .009]], .0015);
  } },
  //</burger>
  //<kebab>
  kebab: { name: 'kebab spit', size: [.7, 1.5, .55], tags: ['food', 'heavy', 'light'], boost: 1.5, build(b) {
    steel(b); b.box(0, .11, -.02, .62, .22, .52, { bev: .025 }); blk(b); for (const x of [-.18, 0, .18]) { b.cyl(x, .11, .245, .033, .033, .03, { rx: H, seg: 12 }); chrome(b); b.box(x, .11, .263, .008, .045, .008); blk(b); }
    chrome(b); b.lathe(0, 0, .04, [[0, .22], [.27, .22], [.3, .265], [.285, .27], [.26, .24], [0, .235]], { seg: 24 });
    // back burner, glowing
    steel(b); b.box(0, .8, -.23, .56, 1.16, .07, { bev: .015 }); for (const x of [-.29, .29]) b.box(x, .8, -.17, .025, 1.18, .16, { bev: .008 });
    for (let j = 0; j < 4; j++) { const y = .42 + j * .25; b.mat(1, .2, .015, .5, 0, .95); b.box(0, y, -.19, .46, .15, .01); b.mat(1, .55, .1, .5, 0, 1); for (let i = 0; i < 7; i++) b.box(-.195 + i * .065, y, -.182, .012, .12, .006); chrome(b); for (const d of [-.05, .05]) rod(b, [-.25, y + d, -.17], [.25, y + d, -.17], .005, .005, 4); }
    steel(b); b.box(0, 1.41, -.1, .62, .07, .34, { bev: .02 }); chrome(b); rod(b, [0, .22, .04], [0, 1.46, .04], .016); blk(b); b.cyl(0, 1.46, .04, .045, .045, .05); 
    // the meat: a fat stacked cone, crusted and carved
    const rad = (y, a) => { const t = (y - .34) / .86; let r = .11 + .115 * Math.pow(t, .8); r *= 1 + .08 * sin(y * 52 + sin(a * 3) * 2) + .06 * sin(a * 9 + y * 17) + .04 * sin(a * 17 - y * 31); if (a > -.7 && a < .5 && y > .55 && y < 1.08) r *= .82; return r; };
    b.mat(.2, .065, .018, .42, 0, .1); surf(b, 30, 22, (u, v) => { const a = (u - .5) * PI * 2, y = .34 + v * .86, r = rad(y, a); return [sin(a) * r, y, .04 + cos(a) * r]; }, { flip: true });
    b.mat(.11, .032, .01, .5); for (let i = 0; i < 28; i++) { const a = (rnd(i) - .5) * 6.28, y = .37 + rnd(i + 77) * .8, r = rad(y, a); b.sph(sin(a) * r, y, .04 + cos(a) * r, .028, .012 + rnd(i + 3) * .014, .012, { ry: a, seg: 6, rows: 4 }); }
    for (const [y, r] of [[1.2, .24], [.34, .12]]) { b.mat(.16, .05, .016, .5); b.sph(0, y, .04, r * .96, .05, r * .96, { seg: 18, rows: 6 }); }
    b.mat(.4, .02, .01, .4); b.sph(0, 1.27, .04, .075, .065, .075, { seg: 10, rows: 8 }); b.mat(.04, .09, .01, .6); b.cyl(0, 1.335, .04, .006, .012, .04, { seg: 5 });
    b.mat(.17, .055, .016, .45, 0, .08); for (let i = 0; i < 16; i++) b.box(-.2 + rnd(i) * .4, .245 + rnd(i + 8) * .02, .14 + rnd(i + 4) * .14, .07, .008, .026, { ry: i * 1.7, rz: (rnd(i + 2) - .5) * .5 });
    chrome(b); b.box(.2, .26, .25, .22, .006, .03, { ry: -.5 }); blk(b); b.box(.31, .262, .305, .1, .018, .028, { ry: -.5, bev: .006 });
  } },
  //</kebab>
  //<doughnut>
  doughnut: { name: 'doughnut', size: [.11, .11, .04], tags: ['food', 'round'], boost: 15, build(b) {
    const R = .037, r = .019, cy = .056;
    const P = (a, t, k) => { const rr = r * k; return [sin(a) * (R + cos(t) * rr), cy + cos(a) * (R + cos(t) * rr), sin(t) * rr * .92]; };
    b.mat(.45, .19, .035, .7); surf(b, 36, 14, (u, v) => P(u * PI * 2, v * PI * 2, 1));
    // pink glaze on the face, dripping at the edge
    const edge = a => 1.55 + .28 * sin(a * 7) + .18 * sin(a * 13 + 2);
    b.mat(.4, .035, .09, .14); surf(b, 48, 8, (u, v) => { const a = u * PI * 2, t = H + (v * 2 - 1) * edge(a); return P(a, t, 1.09); });
    const cols = [[.8, .75, .65], [.02, .25, .45], [.7, .4, .01], [.03, .02, .015], [.05, .3, .08]];
    for (let i = 0; i < 40; i++) { const a = i * 2.39996, t = H + (rnd(i) - .5) * 1.9, p = P(a, t, 1.14); b.mat(...cols[i % 5], .4, 0, .06); b.box(p[0], p[1], p[2], .0085, .0026, .0026, { rz: rnd(i + 5) * 3.14 }); }
  } },
  //</doughnut>
  //<weddingcake>
  weddingcake: { name: 'wedding cake', size: [1.0, 1.85, 1.0], tags: ['food', 'heavy', 'party'], boost: 1.3, build(b) {
    chrome(b); b.lathe(0, 0, 0, [[0, 0], [.34, 0], [.33, .03], [.1, .07], [.07, .2], [.13, .26], [.52, .29], [.53, .31], [0, .31]], { seg: 32 });
    let y = .31; const R = [.47, .38, .3, .23, .165], Hh = [.25, .23, .21, .2, .18];
    for (let i = 0; i < 5; i++) { const r = R[i], h = Hh[i];
      b.mat(.66, .62, .54, .6, 0, .05); b.lathe(0, y, 0, [[0, 0], [r, 0], [r, h - .015], [r - .006, h - .004], [r - .02, h], [0, h]], { seg: 20 });
      b.mat(.74, .71, .64, .5, 0, .05); b.tor(0, y + .012, 0, r + .004, .015, { rx: H, seg: 20, tube: 3 }); const n = Math.round(r * 24);
      for (let k = 0; k < n; k++) { const a = k / n * PI * 2 + i, a1 = a + PI * 2 / n, am = (a + a1) / 2; const q = (A, yy) => [sin(A) * (r + .008), yy, cos(A) * (r + .008)]; b.tube([q(a, y + h - .025), q(am, y + h - .075), q(a1, y + h - .025)], .009, { seg: 4, sides: 3 }); b.sph(...q(a, y + h - .024), .019, .019, .014, { ry: a, seg: 5, rows: 3 }); }
      b.mat(.3, .012, .02, .35); b.lathe(0, y, 0, [[r + .002, .035], [r + .002, .065]], { seg: 20 });
      y += h; }
    // sugar roses cascading down one side
    let j = 0; let yy = .31; for (let i = 0; i < 5; i++) { yy += Hh[i]; for (let k = 0; k < (i < 4 ? 2 : 0); k++) { const a = -.5 + i * .55 + k * .24, rr = (R[i] + R[i + 1]) / 2 + .02, x = sin(a) * rr, z = cos(a) * rr, s = .042 - k * .007 - i * .003; j++; b.mat(...(j % 2 ? [.45, .015, .03] : [.55, .2, .22]), .55); b.sph(x, yy + s * .45, z, s, s * .65, s, { seg: 8, rows: 5 }); b.tor(x, yy + s * .95, z, s * .55, s * .22, { rx: H, tube: 3, seg: 8 }); b.sph(x, yy + s * 1.05, z, s * .26, s * .3, s * .26, { seg: 6, rows: 4 }); b.mat(.03, .1, .015, .6); b.sph(x + cos(a) * s * 1.2, yy + .008, z - sin(a) * s * 1.2, s * .8, .006, s * .4, { ry: a + .4, seg: 7, rows: 3 }); } }
    // the couple on top, one of them no longer upright
    blk(b); b.lathe(-.045, y, 0, [[0, 0], [.022, 0], [.019, .08], [.03, .15], [.008, .17], [0, .17]], { seg: 9 }); b.mat(.45, .23, .14, .6); b.sph(-.045, y + .19, 0, .024, .026, .024, { seg: 10, rows: 7 }); b.mat(.02, .01, .006, .6); b.sph(-.045, y + .2, -.004, .026, .022, .026, { seg: 9, rows: 6 });
    b.push(.05, y, 0, 0, 0, -.35); b.mat(.75, .73, .68, .5, 0, .1); b.lathe(0, 0, 0, [[0, 0], [.058, 0], [.04, .05], [.018, .1], [.022, .14], [.008, .155], [0, .155]], { seg: 14 }); b.mat(.45, .23, .14, .6); b.sph(0, .175, 0, .022, .024, .022, { seg: 10, rows: 7 }); b.mat(.08, .03, .01, .6); b.sph(0, .188, -.005, .025, .021, .025, { seg: 9, rows: 6 }); b.pop();
  } },
  //</weddingcake>
  //<birthdaycake>
  birthdaycake: { name: 'birthday cake', size: [.34, .26, .34], tags: ['food', 'party', 'light', 'round'], boost: 6, build(b) {
    chrome(b); b.lathe(0, 0, 0, [[0, 0], [.19, 0], [.2, .012], [.185, .016], [0, .014]], { seg: 26 });
    b.mat(.55, .25, .26, .55); b.lathe(0, .014, 0, [[0, 0], [.15, 0], [.152, .09], [.145, .1], [0, .1]], { seg: 28 });
    b.mat(.06, .022, .01, .22); b.lathe(0, .014, 0, [[.154, .085], [.151, .101], [.138, .107], [0, .108]], { seg: 28 });
    for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2, l = .018 + rnd(i) * .045, x = sin(a) * .153, z = cos(a) * .153; rod(b, [x, .102, z], [x, .102 - l, z], .009, .0075, 6); b.sph(x, .102 - l, z, .0095, .011, .0095, { seg: 6, rows: 4 }); }
    b.mat(.75, .72, .65, .45); for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; b.sph(sin(a) * .128, .125, cos(a) * .128, .015, .012, .015, { seg: 7, rows: 4 }); b.sph(sin(a) * .154, .022, cos(a) * .154, .013, .011, .013, { seg: 6, rows: 4 }); }
    const cc = [[.05, .2, .5], [.6, .03, .1], [.65, .4, .02], [.05, .35, .15]];
    for (let i = 0; i < 9; i++) { const a = i * 2.39996, k = Math.sqrt((i + .4) / 9) * .095, x = sin(a) * k, z = cos(a) * k, h = .058 + rnd(i) * .022, tx = x + (rnd(i + 3) - .5) * .012, top = .12 + h; b.mat(...cc[i % 4], .4); rod(b, [x, .12, z], [tx, top, z], .0055, .0055, 8); b.mat(.75, .72, .65, .5); b.tor((x + tx) / 2, (.12 + top) / 2, z, .0058, .0016, { rx: H, ry: .4, tube: 3, seg: 9 }); blk(b); rod(b, [tx, top, z], [tx, top + .009, z], .0012, .0012, 3);
      if (i === 4) { b.mat(.12, .12, .13, .8, 0, .1); for (let s = 0; s < 3; s++) b.sph(tx + sin(s * 2) * .006, top + .022 + s * .017, z, .005 + s * .002, .007, .005 + s * .002, { seg: 5, rows: 4 }); continue; }
      b.mat(1, .42, .03, .3, 0, .9); b.lathe(tx, top + .007, z, [[0, 0], [.0085, .008], [.0065, .017], [0, .034]], { seg: 7 }); b.mat(1, .85, .45, .3, 0, 1); b.sph(tx, top + .017, z, .0048, .008, .0048, { seg: 5, rows: 4 }); }
  } },
  //</birthdaycake>
  //<noodles>
  noodles: { name: 'noodle box', size: [.16, .26, .16], tags: ['food'], boost: 9, build(b) {
    const sq = (r, y) => [[-r, y, r], [r, y, r], [r, y, -r], [-r, y, -r]];
    const panel = (p0, p1, p2, p3) => surf(b, 1, 1, (u, v) => [0, 1, 2].map(k => (p0[k] * (1 - u) + p1[k] * u) * (1 - v) + (p3[k] * (1 - u) + p2[k] * u) * v), { flip: true });
    const lo = sq(.048, 0), hi = sq(.072, .14);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.mat(.66, .63, .55, .75); panel(lo[i], lo[j], hi[j], hi[i]); b.mat(.4, .37, .3, .85); panel(...[lo[j], lo[i], hi[i], hi[j]].map(p => [p[0] * .96, p[1] + .001, p[2] * .96])); b.mat(.55, .52, .45, .8); rod(b, lo[i], hi[i], .0022, .0022, 4); rod(b, hi[i], hi[j], .0028, .0028, 4); }
    b.mat(.55, .52, .45, .8); panel(lo[3], lo[2], lo[1], lo[0]);
    // flaps flopped open
    for (let i = 0; i < 4; i++) { b.push(0, .14, 0, 0, i * H, 0); b.push(0, 0, .072, i % 2 ? 1.25 : .75, 0, 0); b.mat(.62, .59, .5, .8); b.ext(0, .025, 0, [[-.07, -.025], [.07, -.025], [.052, .025], [-.052, .025]], .003); b.pop(); b.pop(); }
    b.mat(.38, .02, .012, .5); b.push(0, .07, .0603, -.17, 0, 0); b.ext(0, 0, 0, [[-.036, -.02], [-.028, -.036], [.028, -.036], [.036, -.02], [.036, .024], [-.036, .024]], .002); b.mat(.75, .72, .65, .6); b.glyph('WOK', 0, .004, .002, .0032, { d: .0016 }); b.glyph('24', 0, -.024, .002, .0024, { d: .0016 }); b.pop();
    chrome(b); b.tube([[-.066, .11, 0], [-.084, .16, 0], [-.05, .215, -.02], [0, .232, -.03], [.05, .215, -.02], [.084, .16, 0], [.066, .11, 0]], .0022, { sides: 4, seg: 24 });
    b.mat(.55, .34, .08, .35, 0, .05); b.sph(0, .128, 0, .06, .028, .06, { seg: 14, rows: 8 }); for (let i = 0; i < 16; i++) { const a = i * 2.39996, k = .012 + rnd(i) * .042, x = sin(a) * k, z = cos(a) * k; b.tube([[x, .132, z], [x + sin(a + 1.6) * .024, .152 + rnd(i + 2) * .024, z + cos(a + 1.6) * .024], [x + sin(a + 2.8) * .03, .143 + rnd(i + 4) * .01, z + cos(a + 2.8) * .03], [x * 1.3, .13, z * 1.3]], .0042, { sides: 4, seg: 10 }); }
    b.mat(.55, .34, .08, .35, 0, .05); b.tube([[.03, .15, .05], [.05, .158, .072], [.056, .12, .085], [.06, .085, .08]], .0042, { sides: 4, seg: 14 }); b.tube([[-.02, .15, .055], [-.022, .155, .078], [-.028, .11, .082]], .004, { sides: 4, seg: 10 });
    b.mat(.6, .14, .05, .4); for (const [x, z] of [[-.025, .025], [.028, -.012], [.005, .035]]) b.tor(x, .158, z, .013, .006, { arc: 4, rx: -1.2, rz: x * 90, tube: 5, seg: 10 }); b.mat(.03, .14, .01, .6); for (let i = 0; i < 10; i++) b.box((rnd(i) - .5) * .08, .16 + rnd(i + 3) * .012, (rnd(i + 6) - .5) * .08, .009, .005, .006, { ry: i });
    wood(b); rod(b, [-.008, .11, .006], [.09, .285, -.028], .0032, .0045, 5); rod(b, [.012, .11, -.014], [.118, .272, -.046], .0032, .0045, 5);
  } },
  //</noodles>
  //<friedegg>
  friedegg: { name: 'frying pan', size: [.3, .08, .5], tags: ['food', 'long'], boost: 6, build(b) {
    blk(b); b.lathe(0, 0, -.06, [[0, 0], [.11, 0], [.126, .008], [.148, .045], [.152, .047], [.15, .051], [.142, .049], [.12, .014], [0, .012]], { seg: 32 });
    steel(b); b.tor(0, .0485, -.06, .147, .0032, { rx: H, tube: 4, seg: 36 }); b.box(0, .036, .098, .05, .012, .05, { rx: .25, bev: .003 }); for (const x of [-.012, .012]) b.sph(x, .046, .092, .006, .004, .006, { seg: 6, rows: 4 });
    blk(b); b.push(0, .036, .11, -.14, 0, 0); b.box(0, 0, .11, .038, .024, .2, { bev: .011 }); chrome(b); b.tor(0, 0, .235, .02, .006, { rx: H, tube: 5, seg: 14 }); b.pop();
    const egg = (cx, cz, R, ph, yk) => { b.mat(.72, .7, .64, .25, 0, .05); surf(b, 26, 4, (u, v) => { const a = u * PI * 2, rr = R * v * (1 + .22 * sin(a * 3 + ph) + .12 * sin(a * 5 + ph * 2)); return [cx + sin(a) * rr, .0145 + .006 * (1 - v * v) + yk, cz + cos(a) * rr]; });
      b.mat(.38, .18, .03, .5); b.tube(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * PI * 2, rr = R * (1 + .22 * sin(a * 3 + ph) + .12 * sin(a * 5 + ph * 2)); return [cx + sin(a) * rr, .015 + yk, cz + cos(a) * rr]; }), .0022, { closed: true, seg: 40, sides: 3 });
      b.mat(.85, .36, .005, .08, 0, .22); b.sph(cx + .006, .019 + yk, cz - .004, .029, .019, .029, { seg: 16, rows: 8, cut: H }); };
    egg(-.038, -.085, .062, 1.2, 0); egg(.048, -.025, .056, 3.9, .0022);
    for (const [x, z, a] of [[.05, -.13, .3], [-.07, .0, -.5]]) { b.mat(.3, .03, .016, .35); const rash = (w, col, lift) => { b.mat(...col, .35); surf(b, 12, 1, (u, v) => { const l = (u - .5) * .1, s = (v - .5) * w; return [x + cos(a) * l - sin(a) * s, .019 + .005 * sin(u * 16) + lift, z + sin(a) * l + cos(a) * s]; }); }; rash(.03, [.28, .035, .018], 0); rash(.008, [.6, .35, .22], .0012); }
    b.mat(.02, .012, .008, .7); for (let i = 0; i < 18; i++) b.box((rnd(i) - .5) * .18, .0235, -.06 + (rnd(i + 5) - .5) * .18, .004, .001, .004, { ry: i });
  } },
  //</friedegg>
  //<coffee>
  coffee: { name: 'takeaway coffee', size: [.1, .17, .1], tags: ['food', 'round'], boost: 13, build(b) {
    b.mat(.62, .58, .5, .75); b.lathe(0, 0, 0, [[0, .004], [.028, .004], [.029, 0], [.031, 0], [.043, .128], [.046, .13], [.046, .134]], { seg: 24 });
    b.mat(.2, .1, .035, .95); b.lathe(0, 0, 0, [[.0352, .036], [.0412, .096]], { seg: 24 }); for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; rod(b, [sin(a) * .0355, .037, cos(a) * .0355], [sin(a) * .0415, .095, cos(a) * .0415], .0011, .0011, 3); }
    wrap(b, .0398, () => { b.mat(.35, .02, .015, .6); b.box(0, .067, .0008, .036, .03, .0016); b.mat(.75, .7, .6, .6); b.glyph('KOFI', 0, .067, .0022, .0014, { d: .001 }); });
    blk(b); b.lathe(0, 0, 0, [[.046, .128], [.049, .132], [.048, .14], [.042, .143], [.04, .154], [.036, .157], [.028, .156], [.027, .152], [0, .152]], { seg: 24 }); b.box(0, .156, .022, .016, .006, .008, { bev: .002 });
    b.mat(.16, .07, .025, .5); b.tube([[.012, .1575, .028], [.026, .152, .036], [.043, .142, .022], [.044, .112, .018]], .0022, { sides: 4, seg: 10 }); b.sph(.044, .11, .018, .0032, .005, .003, { seg: 6, rows: 4 });
    b.mat(.35, .012, .04, .25); b.tor(-.008, .1575, .03, .006, .0018, { rx: H, arc: 4, rz: 3.6, tube: 3, seg: 8 }); // lipstick on the lid
  } },
  //</coffee>
  //<waterbottle>
  waterbottle: { name: 'water bottle', size: [.08, .27, .08], tags: ['round'], boost: 8, build(b) {
    const pet = () => b.mat(.3, .5, .62, .04, .65, .09);
    pet(); b.lathe(0, 0, 0, [[0, .012], [.014, .004], [.03, 0], [.038, .01], [.035, .022], [.038, .034], [.038, .06], [.035, .067], [.038, .074], [.035, .081], [.038, .088]], { seg: 18 });
    b.mat(.02, .12, .28, .45, 0, .08); b.lathe(0, 0, 0, [[.0385, .088], [.0385, .15]], { seg: 18 });
    pet(); b.lathe(0, 0, 0, [[.038, .15], [.035, .157], [.038, .165], [.037, .19], [.027, .212], [.0145, .232], [.013, .245], [0, .245]], { seg: 18 });
    b.lathe(0, 0, 0, [[.0125, .243], [.018, .246], [.0125, .249]], { seg: 14 }); b.mat(.55, .55, .52, .5); b.lathe(0, 0, 0, [[.0145, .249], [.0145, .266], [.012, .268], [0, .268]], { seg: 14 }); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; b.box(sin(a) * .0146, .2575, cos(a) * .0146, .0016, .015, .0016, { ry: a }); }
    wrap(b, .0388, () => { b.mat(.75, .78, .8, .5, 0, .1); b.glyph('AGUA', 0, .127, .001, .0024, { d: .001 }); b.ext(0, .103, .001, [[-.022, -.008], [-.006, .009], [.002, .0], [.01, .007], [.022, -.008]], .001); });
    b.mat(.7, .85, .95, .03, .6, .2); for (let i = 0; i < 16; i++) { const a = rnd(i) * 6.28; b.sph(sin(a) * .037, .03 + rnd(i + 4) * .05 + (i % 3) * .06, cos(a) * .037, .0022, .003, .0022, { seg: 5, rows: 3 }); }
  } },
  //</waterbottle>
  //<hottub>
  hottub: { name: 'hot tub', size: [2.2, 1.05, 2.2], tags: ['heavy', 'light', 'party'], build(b) {
    const oct = (r, y) => Array.from({ length: 8 }, (_, i) => { const a = i / 8 * PI * 2 + PI / 8; return [sin(a) * r, y, cos(a) * r]; });
    dwood(b); b.lathe(0, 0, 0, [[1.06, .03], [1.06, .8]], { seg: 8, ry: PI / 8 });
    for (let f = 0; f < 8; f++) { const a = f / 8 * PI * 2; b.push(0, 0, 0, 0, a, 0); const d = 1.06 * cos(PI / 8), w = 2 * 1.06 * sin(PI / 8); for (let i = 0; i < 7; i++) { b.mat(.1 + .06 * rnd(f * 7 + i), .042 + .022 * rnd(f * 7 + i), .016, .5); b.box((i - 3) * w / 7, .43, d + .012, w / 7 - .012, .74, .024); } b.pop(); }
    steel(b); for (const r of oct(1.075, .42)) b.box(r[0], r[1], r[2], .05, .8, .05, { ry: Math.atan2(r[0], r[2]), bev: .01 });
    // white acrylic lip
    b.mat(.55, .56, .55, .15); b.lathe(0, 0, 0, [[1.09, .8], [1.14, .82], [1.14, .86], [1.1, .885], [.92, .885], [.89, .87]], { seg: 8, ry: PI / 8 });
    b.mat(.3, .42, .5, .2, 0, .2); b.lathe(0, 0, 0, [[.89, .87], [.84, .7], [.8, .55], [0, .55]], { seg: 8, ry: PI / 8 });
    // lit water, boiling
    const wy = (x, z) => .79 + .014 * sin(x * 13 + z * 7) * sin(z * 11 - x * 5) + .045 * [[.4, .3], [-.45, .25], [.05, -.45]].reduce((m, [px, pz]) => Math.max(m, Math.exp(-((x - px) ** 2 + (z - pz) ** 2) * 16)), 0);
    b.mat(.02, .5, .65, .04, .2, .62); surf(b, 40, 10, (u, v) => { const a = u * PI * 2, k = v * .866 / Math.cos((((a % (PI / 4)) + PI / 4) % (PI / 4)) - PI / 8), x = sin(a) * k, z = cos(a) * k; return [x, wy(x, z), z]; });
    b.mat(.65, .9, .95, .2, .2, .55); for (let i = 0; i < 46; i++) { const c = [[.4, .3], [-.45, .25], [.05, -.45]][i % 3], a = rnd(i) * 6.28, k = rnd(i + 60) * .2, x = c[0] + sin(a) * k, z = c[1] + cos(a) * k; b.sph(x, wy(x, z) + .004, z, .012 + rnd(i + 9) * .028, .01 + rnd(i + 9) * .022, .012 + rnd(i + 9) * .028, { seg: 6, rows: 4, cut: H }); }
    blk(b); for (const x of [-.3, .3]) b.box(x, .9, -.91, .34, .09, .15, { bev: .04, ry: 0 }); b.box(.72, .9, .72, .24, .03, .13, { ry: PI / 4, bev: .01 }); b.mat(.05, .5, 1, .3, 0, .85); b.box(.72, .917, .72, .1, .006, .05, { ry: PI / 4 });
    b.mat(1, .06, .5, .4, 0, .8); for (const p of oct(1.098, .805).map((p, i, A) => [p, A[(i + 1) % 8]])) rod(b, p[0], p[1], .016, .016, 5);
    // steps and a forgotten glass
    wood(b); b.box(0, .17, 1.2, .8, .34, .24, { bev: .02 }); b.box(0, .085, 1.42, .8, .17, .22, { bev: .02 }); b.mat(.4, .55, .65, .03, .8, .1); b.lathe(-.72, .885, .72, [[0, 0], [.04, 0], [.006, .008], [.005, .07], [.038, .12], [.035, .17], [.033, .17]], { seg: 10 });
  } },
  //</hottub>
  //<flamingo>
  flamingo: { name: 'flamingo float', size: [1.35, 1.2, 1.5], tags: ['soft', 'round', 'party'], boost: 1.3, build(b) {
    const skin = () => b.mat(.38, .085, .1, .42), faded = () => b.mat(.46, .2, .18, .5);
    // the ring: one side gone soft and folded
    const soft = a => Math.exp(-Math.pow(Math.atan2(sin(a - 4.4), cos(a - 4.4)) / .7, 2));
    const ring = (a0, a1, n) => surf(b, n, 14, (u, v) => { const a = a0 + u * (a1 - a0), t = v * PI * 2, s = soft(a), r = .19 * (1 - .58 * s) * (1 + s * .2 * sin(a * 17) * sin(t * 2)), R = .47 - .04 * s * sin(a * 9); const k = R + cos(t) * r * (1 + .7 * s); return [sin(a) * k, .19 * (1 - .55 * s) + sin(t) * r * (1 - .3 * s), cos(a) * k]; }, { flip: true });
    skin(); ring(-.6, 3.0, 26); faded(); ring(3.0, 5.68, 22);
    b.mat(.25, .05, .06, .6); for (const t of [0, PI]) b.tube(Array.from({ length: 31 }, (_, i) => { const a = i / 30 * PI * 2, s = soft(a), r = .19 * (1 - .58 * s), k = .47 + cos(t) * r * (1 + .7 * s) * 1.01; return [sin(a) * k, .19 * (1 - .55 * s), cos(a) * k]; }), .006, { closed: true, sides: 4, seg: 60 });
    // neck in an S, head drooping
    const pts = [[0, .24, .44], [0, .5, .6], [0, .76, .52], [0, .9, .32], [0, 1.08, .3], [0, 1.17, .45], [0, 1.1, .6]], C = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    const neck = (u0, u1) => surf(b, 12, 14, (u, v) => { const k = u0 + v * (u1 - u0), p = C.getPoint(k), d = C.getTangent(k), a = u * PI * 2, r = .115 - .055 * Math.min(1, k * 1.5) + .012 * Math.exp(-Math.pow((k - .42) * 22, 2)) * sin(a * 3), ny = d.z, nz = -d.y; return [p.x + sin(a) * r, p.y + cos(a) * r * ny, p.z + cos(a) * r * nz]; }, { flip: false });
    skin(); neck(0, .42); faded(); neck(.42, .58); skin(); neck(.58, 1); b.sph(0, .24, .44, .15, .13, .12, { seg: 12, rows: 8 });
    skin(); b.sph(0, 1.085, .61, .09, .088, .11, { seg: 14, rows: 10 });
    b.mat(.6, .5, .36, .5); b.tube([[0, 1.075, .69], [0, 1.045, .76], [0, .995, .785]], .037, { seg: 8, sides: 9 }); blk(b); b.lathe(0, .995, .785, [[0, -.075], [.014, -.055], [.032, -.02], [.037, 0]], { seg: 9, rx: -.55 });
    for (const s of [-1, 1]) { b.mat(.7, .68, .6, .4); b.sph(s * .077, 1.115, .645, .018, .02, .02, { seg: 8, rows: 6 }); blk(b); b.sph(s * .092, 1.115, .65, .009, .011, .011, { seg: 6, rows: 4 }); }
    // wings and a sorry tail
    for (const s of [-1, 1]) { skin(); b.push(s * .56, .33, -.02, 0, s * .12, -s * .35); b.ext(0, 0, 0, [[-.34, -.06], [-.2, .09], [.05, .14], [.24, .06], [.18, -.05], [-.08, -.09]], .035, { ry: H, bev: .018 }); b.mat(.28, .04, .065, .5); for (let i = 0; i < 3; i++) wire(b, [[s * .04, .07 - i * .055, .14 - i * .03], [s * .043, .02 - i * .045, -.18 - i * .05]], .006, { sides: 4 }); b.pop(); }
    faded(); b.push(0, .24, -.62, -.6, 0, 0); b.ext(0, 0, -.06, [[-.14, -.02], [0, -.05], [.14, -.02], [.05, .03], [-.05, .03]], .03, { rx: H, bev: .012 }); b.pop();
    b.mat(.3, .31, .32, .35, .5); b.box(.34, .375, .29, .12, .006, .06, { ry: .8, rz: -.2 }); b.box(-.44, .362, -.12, .07, .006, .08, { ry: .2, rz: .25 }); // gaffer-tape repairs
    b.mat(.55, .55, .5, .5); b.cyl(.2, .37, -.42, .022, .022, .035, { seg: 8, rx: -.3 });
  } },
  //</flamingo>
  //<umbrella>
  umbrella: { name: 'beach umbrella', size: [1.9, 2.25, 1.9], tags: ['long', 'light'], build(b) {
    b.push(0, 0, 0, 0, 0, -.09); steel(b); b.cyl(0, .9, 0, .022, .022, 1.5); wood(b); b.cone(0, .09, 0, .025, -.18); b.cyl(0, .06, 0, .02, .02, .12); chrome(b); b.cyl(0, 1.62, 0, .028, .028, .1); b.cyl(0, 1.93, 0, .018, .018, .55); b.pop();
    b.push(.175, 2.14, 0, .14, 0, -.2);
    const n = 8, cloth = [[.3, .03, .025], [.45, .4, .3]];
    for (let i = 0; i < n; i++) { const a0 = i / n * PI * 2, a1 = (i + 1) / n * PI * 2;
      const P = (u, v, off) => { const a = a0 + (a1 - a0) * u, r = .98 * v * (1 - .075 * sin(u * PI) * v), y = -.42 * v * v - .012 * sin(u * PI) * v + off; return [sin(a) * r, y, cos(a) * r]; };
      if (i !== 3) { b.mat(...cloth[i % 2], .88); surf(b, 4, 6, (u, v) => P(u, v, 0)); b.mat(...cloth[i % 2].map(c => c * .5), .9); surf(b, 4, 6, (u, v) => P(u, v, -.006), { flip: true });
        b.mat(...cloth[i % 2], .88); const V = (u, v) => { const p = P(u, 1, 0); return [p[0], p[1] - v * (.07 + .025 * sin(u * PI * 3)), p[2]]; }; surf(b, 6, 1, V); surf(b, 6, 1, (u, v) => { const p = V(u, v); return [p[0] * .992, p[1], p[2] * .992]; }, { flip: true }); }
      else { b.mat(...cloth[i % 2], .88); const Q = (u, v) => { const p = P(u * .45, v, 0); return [p[0] * (1 - .1 * u * v), p[1] - u * v * v * .35, p[2] * (1 - .1 * u * v)]; }; surf(b, 3, 6, Q); surf(b, 3, 6, Q, { flip: true }); } // one panel torn and hanging
      steel(b); wire(b, [P(0, 0, -.012), P(0, .5, -.014), P(0, 1, -.012)], .007, { sides: 4 }); wire(b, [[0, -.52, 0], P(0, .55, -.02)], .006, { sides: 4 }); b.sph(...P(0, 1.01, -.012), .013, .013, .013, { seg: 6, rows: 4 }); }
    steel(b); b.cyl(0, -.52, 0, .03, .03, .06); wood(b); b.sph(0, .03, 0, .035, .045, .035, { seg: 10, rows: 8 });
    b.mat(1, .6, .2, .4, 0, .9); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.sph(sin(a) * .7, -.3, cos(a) * .7, .022, .03, .022, { seg: 6, rows: 4 }); } blk(b); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, c = (i + 1) / 8 * PI * 2, m = (a + c) / 2; wire(b, [[sin(a) * .7, -.27, cos(a) * .7], [sin(m) * .66, -.33, cos(m) * .66], [sin(c) * .7, -.27, cos(c) * .7]], .003, { sides: 3 }); }
    b.pop();
  } },
  //</umbrella>
  //<lawnchair>
  lawnchair: { name: 'lawn chair', size: [.66, .95, .9], tags: [], boost: 1.7, build(b) {
    const alu = () => b.mat(.42, .43, .44, .3, 1);
    for (const s of [-1, 1]) { const x = s * .29; alu(); wire(b, [[x, .02, .34], [x, .4, -.12], [x, .9, -.38]], .016, { sides: 7 }); wire(b, [[x, .02, -.33], [x, .42, .22], [x, .44, .3]], .016, { sides: 7 }); wire(b, [[x * 1.1, .57, .28], [x * 1.1, .6, -.22]], .014, { sides: 6 }); wire(b, [[x * 1.1, .57, .28], [x, .42, .26]], .012); b.mat(.12, .055, .022, .5); b.box(x * 1.1, .61, .03, .065, .03, .48, { bev: .012 }); blk(b); for (const z of [.34, -.33]) b.sph(x, .022, z, .025, .022, .03, { seg: 8, rows: 5 }); b.cyl(x * 1.07, .2, .1, .014, .014, .02, { rz: H, seg: 8 }); }
    alu(); for (const [y, z] of [[.02, .34], [.02, -.33], [.44, .3], [.4, -.12], [.9, -.38]]) wire(b, [[-.29, y, z], [.29, y, z]], .014);
    const cols = [[.03, .2, .17], [.55, .5, .38], [.35, .09, .015]];
    // webbing: straps woven, one snapped and hanging
    for (let i = 0; i < 6; i++) { if (i === 3) continue; const z = .27 - i * .075; b.mat(...cols[i % 3], .85); surf(b, 8, 1, (u, v) => [(u - .5) * .58, .44 - .008 * i - .04 * sin(u * PI) + .004 * (i % 2), z - v * .058], { flip: true }); surf(b, 8, 1, (u, v) => [(u - .5) * .58, .434 - .008 * i - .04 * sin(u * PI), z - v * .058]); }
    b.mat(...cols[0], .85); { const S = (u, v) => [-.29 + u * .14, .41 - u * u * .36, .045 - v * .058 + sin(u * 4) * .012]; surf(b, 8, 1, S, { flip: true }); surf(b, 8, 1, (u, v) => { const p = S(u, v); return [p[0], p[1] - .004, p[2]]; }); }
    for (let i = 0; i < 6; i++) { const t = .08 + i * .165, y = .43 + .47 * t, z = -.135 - .245 * t; b.mat(...cols[(i + 1) % 3], .85); const B = (u, v) => [(u - .5) * .58, y + v * .06, z - v * .031 - .028 * sin(u * PI)]; surf(b, 8, 1, B, { flip: true }); surf(b, 8, 1, (u, v) => { const p = B(u, v); return [p[0], p[1], p[2] - .004]; }); }
    for (const x of [-.14, 0, .14]) { b.mat(...cols[x ? 2 : 0], .85); const W = (u, v) => [x + (v - .5) * .05, .47 + .42 * u, -.155 - .22 * u - .031]; surf(b, 6, 1, W); surf(b, 6, 1, (u, v) => { const p = W(u, v); return [p[0], p[1], p[2] - .004]; }, { flip: true }); }
    b.mat(.35, .02, .02, .35); b.cyl(.319, .665, .08, .033, .033, .1, { seg: 12 }); chrome(b); b.cyl(.319, .718, .08, .027, .03, .008, { seg: 12 });
  } },
  //</lawnchair>
  //<barbecue>
  barbecue: { name: 'barbecue', size: [1.25, 1.35, .75], tags: ['heavy', 'light'], boost: 1.3, build(b) {
    const s = { sx: 1.35, sz: .85, seg: 20 };
    b.mat(.02, .02, .022, .3, .4); b.lathe(0, 0, 0, [[0, .6], [.16, .61], [.29, .67], [.36, .76], [.38, .86]], s); chrome(b); b.lathe(0, 0, 0, [[.38, .86], [.395, .87], [.37, .875]], s);
    b.mat(.05, .02, .012, .85); b.lathe(0, 0, 0, [[.37, .875], [.34, .77], [.25, .7], [0, .68]], s);
    // coals and grill
    for (let i = 0; i < 32; i++) { const a = i * 2.39996, k = Math.sqrt((i + .5) / 32), x = sin(a) * k * .43, z = cos(a) * k * .27, hot = rnd(i) > .38; if (hot) b.mat(1, .16 + rnd(i + 2) * .2, .01, .8, 0, .9); else b.mat(.03, .022, .018, .95); b.sph(x, .775 + rnd(i + 5) * .02, z, .046, .03, .042, { ry: i, seg: 5, rows: 3 }); }
    steel(b); for (let i = -7; i <= 7; i++) { const x = i * .062, hz = .31 * Math.sqrt(1 - (x / .505) ** 2); rod(b, [x, .865, -hz], [x, .865, hz], .0055, .0055, 4); } for (const z of [-.16, .16]) rod(b, [-.45, .858, z], [.45, .858, z], .008);
    // sausages, a burger, a flare-up
    for (let i = 0; i < 5; i++) { const x = -.3 + i * .085; b.mat(.2, .045, .012, .35); rod(b, [x, .892, -.08], [x + .025, .892, .11], .025, .025, 8); b.sph(x, .892, -.08, .025); b.sph(x + .025, .892, .11, .025); b.mat(.03, .01, .004, .6); for (const k of [.3, .6]) b.box(x + .025 * k, .916, -.08 + .19 * k, .042, .004, .012, { ry: .4 }); }
    for (const [x, z] of [[.19, -.07], [.3, .09]]) { b.mat(.09, .028, .01, .6); b.cyl(x, .885, z, .065, .06, .03, { seg: 14 }); }
    b.mat(1, .4, .02, .5, 0, .95); for (const [x, z, h] of [[.2, .12, .2], [.3, -.05, .13], [.13, .02, .1]]) { b.lathe(x, .86, z, [[0, 0], [.035, .035], [.022, h * .5], [.008, h * .75], [0, h]], { seg: 6, rz: (x - .2) }); b.mat(1, .75, .2, .5, 0, 1); b.lathe(x, .865, z + .03, [[0, 0], [.016, .02], [0, h * .5]], { seg: 5 }); b.mat(1, .4, .02, .5, 0, .95); }
    // lid thrown back
    b.push(0, .9, -.3, -1.9, 0, 0); b.mat(.02, .02, .022, .3, .4); b.lathe(0, 0, .31, [[.385, 0], [.37, .08], [.3, .16], [.17, .21], [0, .23]], s); b.mat(.04, .018, .01, .8); b.lathe(0, 0, .31, [[0, .22], [.165, .2], [.29, .15], [.36, .075], [.375, 0]], s); chrome(b); b.tor(0, 0, .31, .378, .008, { rx: H, seg: 28, tube: 4, sx: 1.35, sy: .85 });
    blk(b); for (const x of [-.09, .09]) b.box(x, .245, .31, .02, .05, .02); wood(b); rod(b, [-.12, .275, .31], [.12, .275, .31], .02, .02, 9); b.pop();
    steel(b); for (const [x, z] of [[-.34, .2], [.34, .2], [-.34, -.2], [.34, -.2]]) rod(b, [x * 1.35, .06, z * 1.3], [x * .8, .7, z * .8], .019);
    for (const x of [-.42, .42]) rod(b, [x, .25, -.23], [x, .25, .23], .012); for (let i = -2; i <= 2; i++) rod(b, [-.42, .25, i * .09], [.42, .25, i * .09], .007, .007, 4);
    for (const x of [-.46, .46]) { rubber(b); b.cyl(x, .085, -.27, .085, .085, .045, { rz: H, seg: 16 }); chrome(b); b.cyl(x, .085, -.27, .03, .03, .052, { rz: H, seg: 8 }); }
    wood(b); for (let i = 0; i < 3; i++) b.box(.66, .84, -.12 + i * .12, .24, .025, .1, { bev: .008 }); steel(b); for (const z of [-.14, .14]) rod(b, [.46, .78, z], [.76, .828, z], .01); chrome(b); rod(b, [.62, .865, -.12], [.7, .86, .17], .008); blk(b); rod(b, [.615, .868, -.14], [.64, .866, -.05], .016);
    b.mat(.02, .07, .03, .1, .2, .05); b.lathe(.7, .853, -.09, [[0, 0], [.032, 0], [.032, .11], [.012, .16], [.012, .2], [0, .2]], { seg: 10 });
  } },
  //</barbecue>
  //<photobooth>
  photobooth: { name: 'photo booth', size: [1.6, 2.35, 1.05], tags: ['heavy', 'light', 'party'], build(b) {
    const paint = () => b.mat(.05, .008, .03, .3);
    paint(); b.box(-.77, 1.05, 0, .07, 2.1, 1.0, { bev: .018 }); b.box(0, 1.05, -.48, 1.55, 2.1, .06); b.box(.45, 1.05, 0, .7, 2.1, 1.0, { bev: .025 }); b.box(0, 2.12, 0, 1.64, .08, 1.06, { bev: .025 });
    blk(b); b.box(-.34, .03, 0, .84, .06, .98);
    // inside: lit, a stool, the curtain half across
    b.mat(.6, .5, .42, .8, 0, .3); b.box(-.34, 1.15, -.44, .78, 1.6, .012); b.mat(1, .93, .85, .5, 0, .9); b.box(-.34, 1.98, -.1, .5, .03, .2, { bev: .012 });
    chrome(b); b.cyl(-.36, .27, -.15, .025, .025, .42); b.cyl(-.36, .075, -.15, .14, .16, .03); b.mat(.2, .015, .015, .45); b.cyl(-.36, .5, -.15, .16, .15, .07);
    chrome(b); rod(b, [-.74, 1.86, .5], [.1, 1.86, .5], .014); for (let i = 0; i < 6; i++) b.tor(-.71 + i * .066, 1.86, .5, .022, .005, { ry: H, tube: 3, seg: 8 });
    for (const [s, d] of [[1, 0], [.5, -.005]]) { b.mat(.3 * s, .012 * s, .025 * s, .8); surf(b, 30, 10, (u, v) => [-.74 + u * .46 * (1 - .12 * sin(v * PI)), .42 + v * 1.42 + (v < .01 ? sin(u * 19) * .025 : 0), .5 + d + .035 * sin(u * 31) * (1 - .35 * v)], { flip: true }); }
    // picture strip slot and samples on the front
    blk(b); b.box(.45, 1.02, .507, .2, .3, .015, { bev: .005 }); b.box(.45, .8, .515, .22, .03, .04, { bev: .008 }); b.mat(.75, .72, .65, .6, 0, .1); b.box(.45, .72, .53, .08, .17, .004, { rx: .15, rz: .08 }); b.mat(.15, .1, .08, .6); for (let i = 0; i < 3; i++) b.box(.452, .765 - i * .048, .535 - i * .007, .062, .04, .003, { rx: .15, rz: .08 });
    b.mat(.02, .02, .025, .3); b.box(.45, 1.48, .505, .48, .48, .012); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = .34 + i * .22, y = 1.37 + j * .22; b.mat(...[[.5, .35, .25], [.2, .3, .45], [.45, .2, .28], [.35, .33, .3]][i * 2 + j], .5, 0, .35); b.box(x, y, .514, .19, .19, .004); b.mat(.04, .025, .02, .7, 0, .1); b.sph(x + (i - j) * .02, y + .012, .516, .042, .05, .006, { seg: 8, rows: 6 }); b.box(x + (i - j) * .02, y - .068, .516, .11, .052, .004, { bev: .02 }); }
    // neon
    paint(); b.box(0, 2.33, .42, 1.5, .34, .09, { bev: .03 }); b.mat(.05, .85, 1, .3, 0, .95); b.glyph('PHOTO', 0, 2.33, .476, .035, { d: .02 });
    b.mat(1, .04, .4, .3, 0, .95); b.tube([[-.71, 2.19, .49], [.71, 2.19, .49], [.72, 2.47, .49], [-.72, 2.47, .49]], .016, { closed: true, tens: .02, seg: 60, sides: 6 });
    b.tube([[-.77, .06, .52], [-.77, 2.08, .52]], .016, { seg: 2 }); b.tube([[.79, .06, .52], [.79, 2.08, .52]], .016, { seg: 2 }); b.tube([[.13, .06, .52], [.13, 2.08, .52]], .011, { seg: 2 });
    b.mat(1, .7, .2, .4, 0, .9); for (let i = 0; i < 9; i++) b.sph(.18 + i * .068, 2.04, .51, .016, .016, .016, { seg: 6, rows: 4 }); b.mat(.75, .72, .65, .5, 0, .3); b.glyph('4 FOR $5', .45, .48, .51, .012, { d: .006 });
  } },
  //</photobooth>
  //<toilet>
  toilet: { name: 'toilet', size: [.42, .84, .74], tags: ['heavy'], boost: 1.9, build(b) {
    const cer = () => b.mat(.62, .63, .6, .09), s = { sz: 1.28, seg: 24 };
    cer(); b.lathe(0, 0, .08, [[0, 0], [.14, 0], [.145, .03], [.11, .08], [.095, .18], [.13, .28], [.185, .36], [.195, .4], [.185, .41]], s); b.lathe(0, 0, .08, [[.185, .41], [.145, .41], [.13, .36], [.085, .28], [.04, .25], [0, .25]], s);
    b.mat(.1, .14, .03, .04, .4, .08); b.lathe(0, 0, .08, [[.1, .295], [0, .295]], s);
    b.mat(.55, .54, .5, .25); b.tor(0, .425, .08, .165, .026, { rx: H, seg: 30, sx: 1, sy: 1.28 });
    // lid up
    b.push(0, .43, -.14, -.16, 0, 0); b.mat(.55, .54, .5, .25); b.cyl(0, .22, 0, .185, .185, .025, { rx: H, sz: 1.2, seg: 28 }); b.pop(); chrome(b); for (const x of [-.09, .09]) b.cyl(x, .425, -.145, .018, .018, .05, { rz: H, seg: 8 });
    cer(); b.box(0, .39, -.2, .24, .1, .14, { bev: .035 }); b.box(0, .62, -.28, .42, .36, .17, { bev: .035 }); b.box(0, .815, -.28, .45, .045, .19, { bev: .016 });
    chrome(b); b.cyl(-.13, .73, -.186, .022, .022, .02, { rx: H, seg: 10 }); b.box(-.1, .725, -.17, .08, .018, .016, { bev: .006 });
    cer(); for (const x of [-.1, .1]) b.sph(x, .02, .1, .022, .018, .022, { seg: 8, rows: 5 });
    chrome(b); b.tube([[-.17, .46, -.3], [-.24, .3, -.3], [-.2, .12, -.32], [-.2, .03, -.34]], .012, { seg: 12, sides: 5 });
    // paper, and the trail of it
    b.mat(.75, .73, .68, .95); b.cyl(.09, .9, -.28, .055, .055, .1, { rz: H, seg: 16 }); b.mat(.15, .09, .04, .9); b.cyl(.09, .9, -.28, .02, .02, .102, { rz: H, seg: 8 }); b.mat(.75, .73, .68, .95); const T = [[.09, .955, -.27], [.09, .89, -.19], [.14, .7, -.165], [.21, .5, -.08], [.24, .2, .06], [.22, .02, .2], [.14, .012, .38], [.26, .012, .46]];
    const C = new THREE.CatmullRomCurve3(T.map(p => new THREE.Vector3(...p))); for (const f of [false, true]) surf(b, 1, 30, (u, v) => { const p = C.getPoint(v); return [p.x + (u - .5) * .085, p.y - (f ? .003 : 0), p.z]; }, { flip: f });
    b.mat(.25, .18, .02, .7); b.cyl(-.11, .4125, .26, .035, .028, .002, { seg: 9 });
  } },
  //</toilet>
  //<lavalamp>
  lavalamp: { name: 'lava lamp', size: [.16, .45, .16], tags: ['glass', 'light', 'round'], boost: 6, build(b) {
    const base = () => b.mat(.4, .42, .45, .22, 1);
    base(); b.lathe(0, 0, 0, [[0, 0], [.08, 0], [.078, .012], [.048, .085], [.046, .1], [.064, .13], [.062, .14], [0, .14]], { seg: 28 });
    b.lathe(0, 0, 0, [[0, .39], [.038, .39], [.04, .396], [.022, .45], [0, .452]], { seg: 24 });
    // the glass: only a back half and ribs, so the wax is seen
    const R = y => .058 - .021 * (y - .14) / .25;
    b.mat(.25, .02, .2, .1, .3, .28); surf(b, 16, 4, (u, v) => { const a = H + u * PI, y = .14 + v * .25; return [sin(a) * R(y), y, cos(a) * R(y)]; }, { flip: false });
    b.mat(.6, .75, .85, .03, .8, .12); for (const a of [-H, -.75, .0, .75, H]) rod(b, [sin(a) * R(.14), .14, cos(a) * R(.14)], [sin(a) * R(.39), .39, cos(a) * R(.39)], a ? .0012 : .0006, .001, 4); for (const y of [.141, .389]) b.tor(0, y, 0, R(y), .0022, { rx: H, tube: 4, seg: 28 });
    b.mat(1, .22, .015, .35, 0, .8);
    for (const [y, rx, ry, x, z] of [[.152, .048, .014, 0, 0], [.205, .028, .037, -.01, .012], [.243, .012, .02, .006, .008], [.29, .024, .027, .012, .002], [.345, .016, .02, -.008, .006], [.378, .03, .009, 0, 0]]) b.sph(x, y, z, rx, ry, rx * .9, { seg: 14, rows: 10 });
    b.lathe(.006, 0, .008, [[.006, .215], [.004, .232], [.008, .245]], { seg: 8 });
    blk(b); b.tube([[-.06, .012, -.04], [-.1, .006, -.07], [-.14, .006, -.02], [-.17, .006, -.07]], .004, { sides: 4 }); b.box(-.18, .009, -.075, .025, .018, .018, { bev: .004 });
  } },
  //</lavalamp>
  //<mic>
  mic: { name: 'karaoke mic', size: [.55, 1.6, .55], tags: ['long', 'light', 'party'], boost: 1.6, build(b) {
    for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + .5, p = [sin(a) * .28, .02, cos(a) * .28]; blk(b); rod(b, [0, .22, 0], p, .016, .014, 8); rubber(b); b.sph(...p, .024, .02, .024, { seg: 8, rows: 5 }); chrome(b); rod(b, [0, .11, 0], [p[0] * .48, .13, p[2] * .48], .007, .007, 5); }
    chrome(b); b.cyl(0, .53, 0, .017, .017, .84); blk(b); b.cyl(0, .22, 0, .03, .03, .06); b.cyl(0, .11, 0, .024, .024, .04); b.cyl(0, .96, 0, .026, .026, .07); b.cyl(.035, .96, 0, .014, .014, .03, { rz: H, seg: 8 }); chrome(b); b.cyl(0, 1.19, 0, .011, .011, .45); blk(b); b.box(0, 1.42, 0, .042, .05, .042, { bev: .01 });
    // the mic, tipped toward the singer
    b.push(0, 1.45, 0, .75, 0, 0); blk(b); b.tor(0, .02, 0, .034, .009, { rx: H, tube: 5, seg: 12 }); b.mat(.08, .085, .095, .28, .8); b.lathe(0, 0, 0, [[0, -.09], [.02, -.09], [.024, -.06], [.033, .07], [.036, .085], [0, .085]], { seg: 16 });
    chrome(b); b.cyl(0, .093, 0, .045, .038, .018, { seg: 20 }); b.mat(.32, .33, .36, .35, 1); b.sph(0, .145, 0, .056, .058, .056, { seg: 18, rows: 14 }); chrome(b); for (const a of [0, H / 2, H, H * 1.5]) b.tor(0, .145, 0, .0565, .0018, { ry: a, tube: 3, seg: 24, sy: 1.035 }); b.tor(0, .145, 0, .0575, .005, { rx: H, tube: 4, seg: 24 });
    b.mat(1, .04, .4, .3, 0, .95); b.tor(0, .06, 0, .033, .006, { rx: H, tube: 5, seg: 18 }); b.mat(.05, .85, 1, .3, 0, .9); b.box(0, .01, .03, .012, .032, .006, { bev: .002 }); b.pop();
    blk(b); b.tube([[0, 1.385, -.065], [-.03, 1.28, -.06], [.03, 1.1, -.02], [-.028, .9, .02], [.028, .7, -.02], [-.03, .5, .02], [.04, .2, -.04], [.02, .012, -.14], [-.18, .012, -.2], [-.3, .012, .02], [-.14, .012, .16], [.1, .012, .2], [.26, .012, .06]], .0085, { seg: 100, sides: 5 });
    b.mat(.55, .5, .08, .8); b.cyl(0, .66, 0, .019, .019, .05); b.mat(.75, .72, .65, .8); b.box(.0, .9, .03, .09, .12, .003, { rz: .12 }); b.mat(.02, .02, .03, .8); for (let i = 0; i < 4; i++) b.box(0, .935 - i * .022, .0325, .06 - i % 2 * .015, .005, .001, { rz: .12 });
  } },
  //</mic>
  //<sax>
  sax: { name: 'saxophone', size: [.3, .72, .16], tags: ['long'], boost: 3.5, build(b) {
    const lac = () => b.mat(.62, .38, .09, .18, 1), C = P => new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .5);
    // one conical bore: neck, body, bow, bell
    const horn = (pts, r0, r1, n) => { const c = C(pts), up = new THREE.Vector3(0, 0, 1); surf(b, 14, n, (u, v) => { const p = c.getPoint(v), t = c.getTangent(v), e = new THREE.Vector3().crossVectors(up, t).normalize(), f = new THREE.Vector3().crossVectors(t, e), a = u * PI * 2, r = r0 + (r1 - r0) * v; return [p.x + (e.x * cos(a) + f.x * sin(a)) * r, p.y + (e.y * cos(a) + f.y * sin(a)) * r, p.z + (e.z * cos(a) + f.z * sin(a)) * r]; }, { flip: true }); };
    lac(); horn([[-.1, .66, 0], [-.08, .7, 0], [-.035, .7, 0], [-.012, .65, 0], [-.01, .57, 0]], .011, .017, 14);
    horn([[-.01, .575, 0], [-.012, .35, 0], [-.012, .17, 0], [-.006, .085, 0], [.045, .03, 0], [.11, .045, 0], [.13, .12, 0], [.134, .25, 0]], .018, .052, 36);
    horn([[.134, .248, 0], [.14, .31, .004], [.155, .36, .012], [.175, .395, .02]], .051, .098, 9);
    const d = new THREE.Vector3(.03, .045, .011).normalize(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
    b.push(.175, .395, .02, e.x, e.y, e.z); b.tor(0, 0, 0, .099, .006, { rx: H, seg: 28, tube: 5 }); b.mat(.09, .05, .01, .35, 1); b.lathe(0, 0, 0, [[.097, 0], [.066, -.025], [.052, -.06], [0, -.06]], { seg: 24 }); b.pop();
    blk(b); rod(b, [-.1, .66, 0], [-.145, .622, 0], .015, .011, 9); b.mat(.02, .01, .005, .4); rod(b, [-.145, .622, 0], [-.156, .613, 0], .009, .004, 6); chrome(b); rod(b, [-.112, .65, 0], [-.126, .638, 0], .0165, .0165, 9);
    // keys, cups, long rods
    const cup = (x, y, z, r) => { lac(); b.cyl(x, y, z, r, r, .009, { rx: H, seg: 14 }); b.mat(.75, .72, .68, .15, .2); b.cyl(x, y, z + .005, r * .48, r * .48, .003, { rx: H, seg: 10 }); };
    for (let i = 0; i < 6; i++) { const y = .51 - i * .062, r = .012 + i * .0024; cup(-.012 + (i % 2) * .004, y, .019 + i * .0038, r); }
    cup(.052, .065, .05, .034); cup(.135, .14, .046, .032); cup(.14, .22, .048, .036); cup(-.045, .2, .016, .019); cup(-.046, .13, .014, .022);
    lac(); for (const [x, z] of [[.016, .024], [-.036, .02]]) { wire(b, [[x, .55, z], [x + .004, .17, z + .012]], .0032); for (let y = .2; y < .55; y += .075) rod(b, [x * .7, y, z * .5], [x, y, z + .006], .004, .004, 4); }
    wire(b, [[.03, .1, .04], [.075, .09, .05], [.105, .1, .048]], .004); wire(b, [[.05, .27, .02], [.085, .24, .04], [.1, .16, .04]], .0045); wire(b, [[.09, .29, .03], [.084, .1, .035]], .0048); b.tor(.02, .34, -.025, .022, .0035, { ry: H, tube: 4, seg: 10 });
    for (let i = 0; i < 3; i++) { b.mat(.75, .72, .68, .15, .2); b.sph(-.02, .475 - i * .062, .037 + i * .004, .007, .007, .004, { seg: 7, rows: 4 }); }
  } },
  //</sax>
  //<guitar>
  guitar: { name: 'electric guitar', size: [.36, 1.05, .08], tags: ['long', 'party'], boost: 2.8, build(b) {
    const body = [[0, 0], [.1, .008], [.165, .06], [.17, .13], [.132, .2], [.11, .245], [.12, .3], [.15, .37], [.135, .43], [.1, .415], [.07, .345], [.035, .325], [-.035, .325], [-.06, .35], [-.075, .42], [-.108, .46], [-.135, .425], [-.13, .34], [-.108, .26], [-.132, .2], [-.172, .125], [-.165, .055], [-.1, .008]];
    b.mat(.16, .008, .006, .1); b.ext(0, 0, 0, body, .032, { bev: .011, bseg: 2 });
    b.mat(.035, .012, .006, .15); b.ext(0, 0, .029, body.map(([x, y]) => [x * .9, .215 + (y - .215) * .9]), .002);
    b.mat(.68, .66, .58, .25); b.ext(0, 0, .033, [[-.075, .07], [.02, .085], [.11, .14], [.085, .23], [.095, .35], [.055, .33], [.025, .31], [-.035, .31], [-.085, .38], [-.085, .27], [-.075, .18]], .003);
    wood(b); b.box(0, .57, .022, .05, .56, .024, { bev: .006 }); b.mat(.018, .008, .004, .45); b.box(0, .575, .0365, .052, .55, .007);
    chrome(b); for (let i = 1; i <= 19; i++) { const y = .85 - .62 * (1 - Math.pow(2, -i / 12)); b.box(0, y, .0412, .052, .0026, .002); } b.mat(.7, .68, .6, .3); for (const i of [3, 5, 7, 9, 12, 15]) { const y = .85 - .62 * (1 - Math.pow(2, -(i - .5) / 12)); b.cyl(0, y, .0406, .0055, .0055, .001, { rx: H, seg: 8 }); }
    wood(b); b.ext(0, 0, .02, [[-.025, .845], [.025, .845], [.033, .9], [.062, .99], [.055, 1.035], [.018, 1.045], [-.008, .99], [-.028, .9]], .02, { bev: .004 });
    for (let i = 0; i < 6; i++) { const y = .885 + i * .024, x = -.028 + Math.min(0, i - 2) * .001 + Math.max(0, i - 2) * .006; chrome(b); rod(b, [x, y, .02], [x - .028, y, .02], .0035); b.box(x - .033, y, .02, .012, .016, .007, { bev: .003 }); b.cyl(x + .014, y, .038, .005, .005, .016, { rx: H, seg: 7 }); }
    for (const y of [.135, .2, .265]) { b.mat(.7, .68, .6, .3); b.box(0, y, .04, .092, .026, .012, { bev: .005, rz: y < .15 ? -.16 : 0 }); chrome(b); for (let i = 0; i < 6; i++) b.cyl((i - 2.5) * .0105, y - (y < .15 ? (i - 2.5) * .0017 : 0), .047, .0027, .0027, .003, { rx: H, seg: 6 }); }
    chrome(b); b.box(0, .09, .042, .09, .034, .012, { bev: .004 }); wire(b, [[.03, .085, .05], [.085, .12, .058], [.11, .2, .052]], .0035); b.mat(.7, .68, .6, .3); b.sph(.11, .2, .052, .006, .011, .006, { seg: 7, rows: 5 });
    for (const [x, y] of [[.08, .105], [.11, .075], [.132, .125]]) { b.mat(.7, .68, .6, .3); b.cyl(x, y, .042, .013, .016, .018, { rx: H, seg: 12 }); blk(b); b.box(x, y + .006, .052, .002, .01, .002); }
    b.mat(.8, .82, .85, .2, 1); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * .0085; rod(b, [x * 1.2, .09, .05], [x * .8, .85, .047], .0009, .0009, 3); }
    b.mat(.75, .72, .66, .3); b.glyph('RAT', -.005, .95, .032, .0058, { d: .002 });
    blk(b); b.tube([[.15, .075, .0], [.2, .04, .01], [.17, .012, .03], [.06, .006, .05]], .006, { sides: 5 }); chrome(b); rod(b, [.135, .09, .0], [.165, .07, .0], .008);
  } },
  //</guitar>
  //<drumkit>
  drumkit: { name: 'drum kit', size: [1.9, 1.35, 1.4], tags: ['heavy', 'party'], build(b) {
    const drum = (x, y, z, r, d, rx = 0, rz = 0, front) => { b.push(x, y, z, rx, 0, rz); b.mat(.12, .006, .012, .14, .35); b.cyl(0, 0, 0, r, r, d, { open: true, seg: 18 });
      for (const s of [-1, 1]) { chrome(b); b.tor(0, s * d / 2, 0, r + .004, .012, { rx: H, seg: 18, tube: 3 }); } b.mat(.55, .54, .5, .55); disc(b, 0, d / 2 - .006, 0, r); if (front) b.mat(.012, .012, .014, .4); disc(b, 0, -d / 2 + .006, 0, r);
      chrome(b); const n = r > .2 ? 7 : 5; for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + .2, s = sin(a) * (r + .012), c = cos(a) * (r + .012); rod(b, [s, -d / 2, c], [s, d / 2, c], .0055, .0055, 4); b.box(s, 0, c, .022, Math.min(.07, d * .4), .022, { ry: a }); } b.pop(); };
    // kick, facing you
    drum(0, .34, .1, .33, .4, H, 0); b.mat(.012, .012, .014, .4); b.cyl(0, .34, .298, .33, .33, .006, { rx: H, seg: 28 }); b.mat(.65, .6, .45, .6, 0, .1); b.tor(0, .34, .302, .27, .006, { seg: 30, tube: 3 }); b.mat(1, .05, .35, .4, 0, .75); b.glyph('WRECKS', 0, .34, .303, .0135, { d: .004 }); b.mat(.65, .6, .45, .6, 0, .1); b.glyph('2.41', 0, .22, .303, .01, { d: .004 });
    chrome(b); for (const s of [-1, 1]) rod(b, [s * .3, .27, .22], [s * .5, .02, .34], .012);
    drum(-.21, .83, .02, .15, .18, .35, .18); drum(.21, .84, .02, .17, .2, .35, -.18); drum(.6, .42, -.14, .22, .36, .08, 0); drum(-.52, .6, -.2, .18, .15, .12, .06);
    const stand = (x, z, h) => { chrome(b); rod(b, [x, .2, z], [x, h, z], .012); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; rod(b, [x, .24, z], [x + sin(a) * .2, .012, z + cos(a) * .2], .009, .009, 5); } };
    stand(-.52, -.2, .53); for (const s of [-1, 1]) rod(b, [.6 + s * .2, .5, -.08], [.6 + s * .27, 0, -.04], .01); rod(b, [.6, .5, -.36], [.6, 0, -.42], .01); rod(b, [0, .6, .0], [0, .74, .0], .016); rod(b, [0, .74, 0], [-.18, .78, .02], .01); rod(b, [0, .74, 0], [.18, .78, .02], .01);
    const cym = (x, y, z, r, rz, rx) => { b.push(x, y, z, rx, 0, rz); b.mat(.62, .42, .11, .26, 1); b.lathe(0, 0, 0, [[r, -.012], [r * .25, .012], [r * .14, .034], [0, .036]], { seg: 18 }); b.mat(.4, .26, .07, .35, 1); b.lathe(0, -.003, 0, [[0, .034], [r * .14, .031], [r * .25, .009], [r, -.012]], { seg: 18 }); for (const k of [.62]) { b.mat(.4, .27, .08, .35, 1); b.tor(0, .012 - .024 * (k - .25) / .75 + .001, 0, r * k, .0022, { rx: H, seg: 18, tube: 3 }); } blk(b); b.cyl(0, .046, 0, .016, .016, .016, { seg: 8 }); b.pop(); };
    stand(-.82, .08, 1.12); cym(-.82, 1.13, .08, .23, -.2, .18); stand(.8, .1, 1.02); cym(.8, 1.03, .1, .28, .16, .16);
    stand(-.76, -.32, .9); cym(-.76, .86, -.32, .175, 0, 0); b.push(0, -.03, 0); cym(-.76, .86, -.32, .175, PI, 0); b.pop(); chrome(b); rod(b, [-.76, .9, -.32], [-.76, .98, -.32], .005);
    chrome(b); b.box(0, .02, -.22, .1, .016, .28, { bev: .005, rx: -.16 }); rod(b, [0, .05, -.1], [0, .34, -.1], .006); b.mat(.6, .55, .45, .9); b.sph(0, .34, -.11, .035, .035, .035, { seg: 8, rows: 6 });
    blk(b); b.cyl(0, .5, -.55, .17, .17, .08); chrome(b); b.cyl(0, .25, -.55, .02, .02, .45); for (let i = 0; i < 3; i++) { const a = i * 2.094; rod(b, [0, .2, -.55], [sin(a) * .2, .012, -.55 + cos(a) * .2], .009, .009, 5); }
    wood(b); rod(b, [-.62, .69, -.14], [-.38, .7, -.3], .007, .011, 6); rod(b, [-.45, .688, -.1], [-.55, .71, -.34], .007, .011, 6);
  } },
  //</drumkit>
  //<cupstack>
  cupstack: { name: 'red cups', size: [.3, .34, .14], tags: ['party', 'round'], boost: 6, build(b) {
    const cup = (x, y, z, o = {}, inner = true) => { b.push(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0); b.mat(.36, .012, .008, .32); b.lathe(0, 0, 0, [[0, .004], [.029, .004], [.031, 0], [.0335, .012], [.035, .012], [.0375, .045], [.039, .045], [.0412, .07], [.0425, .07], [.047, .108], [.05, .112], [.048, .114]], { seg: 12 });
      if (inner) { b.mat(.6, .58, .55, .35); b.lathe(0, 0, 0, [[.048, .114], [.0455, .11], [.031, .012], [0, .012]], { seg: 12 }); } b.pop(); };
    for (const [x, y] of [[-.101, 0], [0, 0], [.101, 0], [-.05, .115], [.05, .115]]) { cup(x, y + .114, 0, { rx: PI, ry: x * 9 }, false); b.mat(.36, .012, .008, .32); disc(b, x, y + .112, 0, .03); }
    cup(.0, .23, 0); b.mat(.55, .25, .01, .08, .2, .2); disc(b, 0, .305, 0, .041); b.mat(.8, .75, .65, .7, 0, .05); b.sph(.004, .385, .0, .019, .019, .019, { seg: 10, rows: 8 });
    cup(.2, .047, .05, { rz: H + .1, ry: -.5 }); b.mat(.5, .25, .02, .05, .3, .2); b.cyl(.25, .002, .08, .065, .065, .002, { seg: 14, sz: .7 });
    for (let i = 0; i < 3; i++) cup(-.21, i * .022, .03);
    b.mat(.02, .02, .03, .6); b.glyph('SAM', 0, .055, .044, .0032, { d: .001, });
  } },
  //</cupstack>
  //<suitcase>
  suitcase: { name: 'burst suitcase', size: [1.3, .6, 1.0], tags: ['soft'], boost: 1.6, build(b) {
    const hide = () => b.mat(.13, .06, .022, .42), lining = () => b.mat(.3, .22, .12, .9);
    const half = () => { hide(); b.box(0, .012, 0, .72, .024, .48, { bev: .01 }); for (const s of [-1, 1]) { b.box(s * .35, .07, 0, .025, .12, .48); b.box(0, .07, s * .23, .72, .12, .025); } lining(); b.box(0, .028, 0, .66, .006, .42);
      brass(b); for (const x of [-.35, .35]) for (const z of [-.23, .23]) b.box(x, .065, z, .05, .13, .05, { bev: .016 }); dwood(b); for (const x of [-.2, .2]) b.box(x, .065, 0, .05, .136, .495, { bev: .004 }); };
    half(); b.push(0, .13, -.25, -1.85, 0, 0); b.push(0, .13, .24, PI, 0, 0); half(); b.pop(); b.mat(.02, .03, .06, .9); b.box(0, .092, .24, .5, .012, .3); b.pop();
    brass(b); for (const x of [-.22, .22]) b.box(x, .11, .252, .06, .045, .018, { bev: .005 }); dwood(b); b.tube([[-.1, .07, .245], [-.08, .05, .3], [.08, .05, .3], [.1, .07, .245]], .016, { seg: 14 });
    // everything you owned
    const garment = (x, y, z, w, l, ry, col, k) => { b.mat(...col, .92); b.push(x, y, z, 0, ry, 0); const P = (u, v, d) => { const a = (u - .5), c = (v - .5); return [a * w * (1 + .25 * sin(c * 9 + k)), .02 * sin(u * 9 + k) * sin(v * 7 + k * 2) + .018 + d - Math.max(0, Math.abs(a) - .4) * .12, c * l * (1 + .2 * sin(a * 11 + k * 3))]; }; surf(b, 9, 9, (u, v) => P(u, v, 0)); b.pop(); };
    garment(-.12, .08, .02, .4, .34, .3, [.45, .43, .4], 1); garment(.13, .1, -.03, .36, .32, -.5, [.04, .08, .18], 2); garment(.02, .12, .06, .28, .24, 1.1, [.25, .015, .02], 4);
    // over the side and across the road
    b.mat(.35, .26, .03, .9); surf(b, 8, 14, (u, v) => { const z = .05 + v * .55, y = z < .24 ? .14 : Math.max(.008, .14 - (z - .24) * 1.6); return [.18 + (u - .5) * (.22 + .08 * v) + .03 * sin(v * 9), y + .016 * sin(u * 11 + v * 8), z]; });
    garment(-.52, .0, .22, .34, .26, .8, [.015, .12, .09], 6); garment(.5, .0, .1, .2, .3, -.3, [.03, .03, .035], 3);
    b.mat(.45, .05, .12, .6); b.tor(-.2, .02, .42, .05, .007, { rx: H, arc: 5, tube: 4 }); for (const s of [-1, 1]) b.sph(-.2 + s * .05, .025, .4, .04, .016, .045, { seg: 10, rows: 5, cut: H });
    const shoe = (x, z, ry, rz) => { b.push(x, .05, z, 0, ry, rz); b.mat(.012, .008, .006, .15); b.sph(0, 0, .03, .048, .035, .09, { seg: 12, rows: 7 }); b.box(0, .012, -.055, .085, .07, .075, { bev: .03 }); b.mat(.1, .05, .02, .6); b.box(0, -.033, 0, .09, .014, .2, { bev: .005 }); b.box(0, -.045, -.072, .08, .022, .05); b.pop(); };
    shoe(.46, .36, .9, 0); shoe(-.4, -.02, -.6, 1.2);
    b.mat(.7, .66, .5, .9); for (let i = 0; i < 9; i++) b.box(-.45 + rnd(i) * .9, .006 + i * .0004, .26 + rnd(i + 20) * .34, .075, .002, .034, { ry: rnd(i + 7) * 6 });
    b.mat(.02, .09, .05, .9); for (let i = 0; i < 9; i++) b.box(-.44 + rnd(i) * .9, .0085 + i * .0004, .268 + rnd(i + 20) * .34, .022, .001, .022, { ry: rnd(i + 7) * 6 });
    b.mat(.04, .01, .05, .3); b.box(.02, .012, .46, .09, .016, .125, { bev: .007, ry: .4 }); b.mat(.3, .5, .8, .2, 0, .6); b.box(.02, .0215, .46, .07, .002, .1, { ry: .4 });
  } },
  //</suitcase>
};
