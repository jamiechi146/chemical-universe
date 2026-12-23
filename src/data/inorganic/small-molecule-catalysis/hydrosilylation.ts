import type { AtomDef, BondDef, CycleDef, Keyframe, LinkDef, LpDef, MetalState, ProfilePoint, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, tet3, vadd, vcross, vdot, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { type Pos } from '../helpers.ts';

/*
 * CH3CH=CH2 + H–SiR3 → CH3CH2CH2–SiR3 with a Pt(0) phosphine complex; SiR3 cut to SiH3, PR3 to PH3.
 *   1 oxidative addition of Si–H   2 alkene inserts   3 the next alkene binds (T-shaped Pt(II) turns)   4 reductive elimination
 *   default (Chalk–Harrod): T = H goes to the alkene, U = SiH3 stays and leaves with the alkyl (Si–C bond)
 *   variant 'mod' (modified Chalk–Harrod): T = SiH3 goes to the alkene, U = H stays and leaves with the alkyl (C–H bond)
 * Pt at the origin, everything that reacts lies in or near the xy plane. T starts on +y, U on −x, alkene on +x, P on −y;
 * after the insertion U swings from −x to +y (cis to the alkyl) and the second alkene takes −x.
 * Ca = carbon that binds Pt, Cb = carbon that receives T. Ionic counting: H−, SiR3−, R−, PR3, C=C one pair each.
 * Lengths (Å): Pt–P 2.30, Pt–H 1.58, Pt–Si 2.36, Pt–C(alkene) 2.14–2.3, Pt–C 2.08, Si–H 1.48, Si–C 1.87, C=C 1.40 → C–C 1.53.
 */
const O: Vec3 = [0, 0, 0];
const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const MY: Vec3 = [0, -1, 0];
const xy = (t: number): Vec3 => [Math.cos(t * D2R), Math.sin(t * D2R), 0];
const pol = (a: number, r: number): Vec3 => vmul(xy(a), r);
const ph3 = (a: number): Pos => {
  const P = pol(a, 2.3);
  return { P, ...Object.fromEntries(tet3(xy(a), [0, 0, 1]).map((d, i) => ['P' + 'abc'[i], vfrom(P, d, 1.42)])) };
};
/** SiH3 at c, its three H pointing away from the partner (axis u) */
const sih3 = (c: Vec3, u: Vec3, roll = 0): Pos => ({ Si: c, ...Object.fromEntries(tet3(u, [0, 0, 1], roll).map((d, i) => ['S' + 'abc'[i], vfrom(c, d, 1.48)])) });
const methyl = (p: string, c: Vec3, d: Vec3, roll = 0): Pos => {
  const M = vfrom(c, d, 1.51);
  return { [p]: M, ...Object.fromEntries(tet3(d, [0, 0, 1], roll).map((h, i) => [p + 'abc'[i], vfrom(M, h, 1.09)])) };
};
/** substituents of the two alkene carbons: f = front, b = back; the methyl group is on the back of Ca (mod) or Cb (default) */
const subs = (n: '1' | '2', mod: boolean, ca: Vec3, cb: Vec3, a: [Vec3, Vec3], b: [Vec3, Vec3], roll = 0): Pos => {
  const at = (id: string, c: Vec3, d: Vec3) => ({ [id + n]: vfrom(c, d, 1.09) });
  return {
    ['Ca' + n]: ca, ['Cb' + n]: cb, ...at('A', ca, a[0]), ...at('B', cb, b[0]), ...at('E', mod ? cb : ca, mod ? b[1] : a[1]), ...methyl('M' + n, mod ? ca : cb, mod ? a[1] : b[1], roll),
  };
};
/** alkene: substituents bent away from Pt by `bend` */
const alkene = (n: '1' | '2', mod: boolean, ca: Vec3, cb: Vec3, bend: number): Pos => {
  const t = vnorm(vsub(ca, cb));
  let out: Vec3 = [-t[1], t[0], 0];
  if (vdot(out, vadd(ca, cb)) < 0) out = vmul(out, -1);
  const s = (T: Vec3, z: number) => vnorm(vadd(vadd(vmul(T, 0.5), [0, 0, 0.866 * z]), vmul(out, bend)));
  return subs(n, mod, ca, cb, [s(t, 1), s(t, -1)], [s(vmul(t, -1), 1), s(vmul(t, -1), -1)], 20);
};
const ene = (n: '1' | '2', mod: boolean, ang: number, r: number, cc: number, bend: number, flip = 1) => {
  const m = pol(ang, r);
  const u = vmul(xy(ang + 90), flip);
  return alkene(n, mod, vfrom(m, u, -cc / 2), vfrom(m, u, cc / 2), bend);
};
/**
 * alkyl: Ca at c, bonded to a parent in direction −u; phi turns the chain about u (0 = in the plane, counter-clockwise side; + = backwards);
 * psi turns the group T about Ca–Cb (0 = same side as Pt). Returns T's direction through `T`.
 */
function alkyl(mod: boolean, c: Vec3, u: Vec3, [phi, psi, roll]: number[]): Pos {
  const v: Vec3 = vnorm(vcross([0, 0, 1], u));
  const w: Vec3 = vcross(u, v);
  const h = vadd(vmul(v, Math.cos(phi * D2R)), vmul(w, -Math.sin(phi * D2R)));
  const [dc, af, ab] = tet3(u, h);
  const cb = vfrom(c, dc, 1.53);
  const back = vmul(u, -1);
  const s = vnorm(vsub(back, vmul(dc, vdot(back, dc))));
  const n = vcross(dc, s);
  const [dt, bf, bb] = tet3(dc, vadd(vmul(s, Math.cos(psi * D2R)), vmul(n, Math.sin(psi * D2R))));
  const T = mod ? sih3(vfrom(cb, dt, 1.88), dt) : { H: vfrom(cb, dt, 1.09) };
  return { ...subs('1', mod, c, cb, [af, ab], [bf, bb], roll), ...T };
}
/** H or SiH3 bound to Pt (or to a partner at `from`) */
const grp = (si: boolean, c: Vec3, u: Vec3): Pos => (si ? sih3(c, u) : { H: c });

const E0 = (mod: boolean) => ene('1', mod, 0, 2.03, 1.41, 0.28);
const park = (mod: boolean): Pos => ene('2', mod, 206, 5.2, 1.34, 0);
const mid = (a: Vec3, b: Vec3, f: number): Vec3 => vadd(vmul(a, 1 - f), vmul(b, f));
/** conformation of the propyl chain [phi, psi, roll of CH3] in frames 6–9, chosen by a clash search */
const CONF = { ch: [[17, -53, 36], [-34, -69, 33], [-40, -40, -10], [-17, -37, -57]], mod: [[-11, -25, -46], [-18, -44, -24], [-21, -38, 24], [-36, -59, 3]] };
const frames = (mod: boolean): Pos[] => {
  const cf = mod ? CONF.mod : CONF.ch;
  const T = (c: Vec3, u: Vec3) => grp(mod, c, u);
  const U = (c: Vec3, u: Vec3) => grp(!mod, c, u);
  // free silane, its Si–H towards Pt
  const S0: Vec3 = mod ? [-1.1, 4.1, 0] : [-3.2, 3.1, 0];
  const dH: Vec3 = mod ? vnorm([-0.55, -0.83, 0]) : vnorm([0.85, -0.53, 0]);
  const si1 = mod ? pol(100, 2.68) : pol(141, 2.65);
  const h1 = mod ? pol(143, 1.66) : pol(100, 1.64);
  const c3 = pol(mod ? 8 : 9, 2.08);
  const c5 = pol(mod ? 15 : 18, mod ? 2.16 : 2.25);
  const u5 = mod ? pol(64, 1.62) : pol(75, 2.5);
  // product: group U at the end of the chain
  const pc: Vec3 = mod ? [2.9, 2.2, 0] : [3.0, 2.3, 0];
  const pu: Vec3 = vfrom(pc, mod ? xy(130) : xy(138), mod ? 1.09 : 1.87);
  return [
    { Pt: O, ...ph3(205), ...E0(mod), ...sih3(S0, vmul(dH, -1)), H: vfrom(S0, dH, 1.48), ...park(mod) },
    { Pt: O, ...ph3(238), ...ene('1', mod, 0, 2.08, 1.4, 0.24), ...sih3(si1, vnorm(vsub(si1, mid(O, h1, 0.4)))), H: h1, ...park(mod) },
    { Pt: O, ...ph3(270), ...ene('1', mod, 0, 2.17, 1.39, 0.2), ...T(pol(90, mod ? 2.36 : 1.57), Y), ...U(pol(180, mod ? 1.57 : 2.36), [-1, 0, 0]), ...park(mod) },
    mod
      ? { Pt: O, ...ph3(268), ...alkene('1', mod, pol(-1, 2.14), pol(33, 2.62), 0.4), ...sih3(pol(84, 2.56), vnorm(vsub(pol(84, 2.56), mid(O, pol(33, 2.62), 0.45)))), H: pol(180, 1.58), ...park(mod) }
      : { Pt: O, ...ph3(268), ...alkene('1', mod, pol(8, 2.14), pol(41, 2.66), 0.36), H: pol(70, 1.66), ...sih3(pol(180, 2.37), [-1, 0, 0]), ...park(mod) },
    { Pt: O, ...ph3(268), ...alkyl(mod, c3, xy(mod ? 8 : 9), [0, 0, 20]), ...U(pol(180, mod ? 1.6 : 2.4), [-1, 0, 0]), ...park(mod) },
    { Pt: O, ...ph3(270), ...alkyl(mod, pol(4, 2.08), xy(4), cf[0]), ...U(pol(118, mod ? 1.6 : 2.4), xy(118)), ...ene('2', mod, 194, 3.6, 1.35, 0.05) },
    { Pt: O, ...ph3(272), ...alkyl(mod, pol(0, 2.08), X, cf[1]), ...U(pol(88, mod ? 1.57 : 2.36), xy(88)), ...ene('2', mod, 180, 2.2, 1.39, 0.2) },
    { Pt: O, ...ph3(290), ...alkyl(mod, c5, vnorm(vsub(c5, mid(O, u5, 0.45))), cf[2]), ...U(u5, vnorm(vsub(u5, mid(O, c5, 0.45)))), ...ene('2', mod, 180, 2.12, 1.4, 0.24) },
    { Pt: O, ...ph3(335), ...alkyl(mod, pc, vnorm(vsub(pc, pu)), cf[3]), ...U(pu, vnorm(vsub(pu, pc))), ...ene('2', mod, 180, 2.03, 1.41, 0.28) },
  ];
};
const F = frames(false);
const G = frames(true);

const NN = ['1', '2'] as const;
const mkAtoms = (mod: boolean): AtomDef[] => [
  { id: 'Pt', el: 'Pt' }, { id: 'P', el: 'P' }, ...['Pa', 'Pb', 'Pc'].map((id) => ({ id, el: 'H' })), { id: 'Si', el: 'Si' }, { id: 'H', el: 'H' }, ...['Sa', 'Sb', 'Sc'].map((id) => ({ id, el: 'H' })),
  ...NN.flatMap((n) => [{ id: 'Ca' + n, el: 'C', lab: mod ? 'C2' : 'C1' }, { id: 'Cb' + n, el: 'C', lab: mod ? 'C1' : 'C2' }, { id: 'M' + n, el: 'C' }, ...['A', 'B', 'E'].map((x) => ({ id: x + n, el: 'H' })), ...['a', 'b', 'c'].map((x) => ({ id: 'M' + n + x, el: 'H' }))]),
];
const mkBonds = (mod: boolean): BondDef[] => [
  { a: 'Pt', b: 'P', o: 1, dative: 'P' }, ...['Pa', 'Pb', 'Pc'].map((b) => ({ a: 'P', b, o: 1 })), { a: 'Si', b: 'H', o: 1 }, ...['Sa', 'Sb', 'Sc'].map((b) => ({ a: 'Si', b, o: 1 })),
  { a: 'Pt', b: 'H', o: 0, dative: 'H' }, { a: 'Pt', b: 'Si', o: 0, dative: 'Si' }, { a: 'Pt', b: 'Ca1', o: 0, dative: 'Ca1' }, { a: 'Cb1', b: mod ? 'Si' : 'H', o: 0 }, { a: 'Ca1', b: mod ? 'H' : 'Si', o: 0 },
  ...NN.flatMap((n) => [
    { a: 'Ca' + n, b: 'Cb' + n, o: 2 }, { a: 'Ca' + n, b: 'A' + n, o: 1 }, { a: 'Cb' + n, b: 'B' + n, o: 1 }, { a: (mod ? 'Cb' : 'Ca') + n, b: 'E' + n, o: 1 }, { a: (mod ? 'Ca' : 'Cb') + n, b: 'M' + n, o: 1 }, ...['a', 'b', 'c'].map((x) => ({ a: 'M' + n, b: 'M' + n + x, o: 1 })),
  ]),
];
const links: LinkDef[] = NN.map((n) => ({ id: 'e' + n, kind: 'eta', metal: 'Pt', atoms: ['Ca' + n, 'Cb' + n], pairs: 1, on: n === '1' ? 1 : 0 }));
const lps: LpDef[] = [{ id: 'd', atom: 'Pt', dir: xy(118) }];

const pt0: MetalState = { ox: 0, d: 10, ve: 14, unpaired: 0, why: 'd¹⁰ 的 Pt(0) 常常只有三配位或二配位；电子数低，才能接受 Si–H' };
const pt2: MetalState = { ox: 2, d: 8, ve: 16, unpaired: 0, why: '平面四方形 d⁸，垂直于平面的 p 轨道空着，16 电子就很稳定' };
const pt14: MetalState = { ox: 2, d: 8, ve: 14, unpaired: 0, why: '三配位，平面上空着一个位置，很快会再接一个配体' };

const orbitals = (T: 'H' | 'Si', U: 'H' | 'Si'): Reaction['orbitals'] => [
  {
    id: 'oa', nodes: [{ between: ['Si', 'H'], r: 0.7 }],
    lobes: [{ at: 'Pt', toward: 'Si', len: 1.5, w: 0.9, ph: 1 }, { at: 'Pt', toward: 'H', len: 1.2, w: 0.7, ph: -1 }, { at: 'Si', toward: 'Pt', len: 1.1, w: 0.8, ph: 1 }, { at: 'H', shape: 's', w: 0.85, ph: -1 }],
  },
  {
    id: 'ins', nodes: [{ between: ['Ca1', 'Cb1'], r: 0.7 }],
    lobes: [
      { at: 'Pt', toward: T, len: 1.1, w: 0.75, ph: 1 }, T === 'H' ? { at: 'H', shape: 's', w: 0.95, ph: 1 } : { at: 'Si', toward: 'Pt', len: 1.2, w: 0.85, ph: 1 }, { at: 'Cb1', toward: T, len: 1.0, w: 0.75, ph: 1 }, { at: 'Cb1', away: T, len: 1.0, w: 0.7, ph: -1 },
      { at: 'Ca1', toward: 'Pt', len: 1.0, w: 0.75, ph: -1 }, { at: 'Ca1', away: 'Pt', len: 1.0, w: 0.7, ph: 1 }, { at: 'Pt', toward: 'Ca1', len: 1.1, w: 0.75, ph: -1 },
    ],
  },
  {
    id: 'pi',
    lobes: [
      { at: 'Ca2', toward: 'Pt', len: 1.0, w: 0.7, ph: 1 }, { at: 'Cb2', toward: 'Pt', len: 1.0, w: 0.7, ph: 1 }, { at: 'Ca2', away: 'Pt', len: 1.0, w: 0.7, ph: -1 }, { at: 'Cb2', away: 'Pt', len: 1.0, w: 0.7, ph: -1 }, { at: 'Pt', dir: xy(186), len: 1.6, w: 1.0, ph: 1 },
    ],
  },
  {
    id: 're',
    lobes: [
      { at: 'Ca1', toward: U, len: 1.1, w: 0.75, ph: 1 }, U === 'H' ? { at: 'H', shape: 's', w: 0.95, ph: 1 } : { at: 'Si', toward: 'Ca1', len: 1.3, w: 0.9, ph: 1 }, { at: 'Pt', dir: xy(42), len: 1.35, w: 0.95, ph: 1 }, { at: 'Pt', dir: xy(222), len: 0.6, w: 0.5, ph: -1 },
    ],
  },
];
const arrows = (T: string, U: string): Reaction['arrows'] => [
  { id: 'o1', from: { lp: 'd' }, to: { atom: 'H' }, side: Y }, { id: 'o2', from: { bond: ['Si', 'H'] }, to: { atom: 'Si' }, side: Y },
  { id: 'i1', from: { bond: ['Pt', T] }, to: { atom: 'Cb1' }, side: Y }, { id: 'i2', from: { bond: ['Ca1', 'Cb1'] }, to: { atom: 'Pt' }, side: MY },
  { id: 'c', from: { bond: ['Ca2', 'Cb2'] }, to: { atom: 'Pt' }, side: Y },
  { id: 'r1', from: { bond: ['Pt', 'Ca1'] }, to: { atom: U }, side: X }, { id: 'r2', from: { bond: ['Pt', U] }, to: { atom: 'Pt' }, side: [-1, 0, 0] },
];
const cyc = (names: [string, string, string], s: string[]): CycleDef => ({
  title: '硅氢加成循环',
  nodes: [
    { id: 'a', label: 'Pt(烯烃)L', ox: 'Pt(0)', e: 14, ep: 0 }, { id: 'b', label: names[0], ox: 'Pt(II)', e: 16, ep: 0.26 }, { id: 'c', label: names[1], ox: 'Pt(II)', e: 14, ep: 0.52 }, { id: 'd', label: names[2], ox: 'Pt(II)', e: 16, ep: 0.74 },
  ],
  steps: s,
});
const pts = (e: number[], l: string[]): ProfilePoint[] =>
  ([['R', 0, 'R'], ['TS1', 0.13, 'TS'], ['I1', 0.26, 'I'], ['TS2', 0.4, 'TS'], ['I2', 0.52, 'I'], ['TS3', 0.63, 'TS'], ['I3', 0.74, 'I'], ['TS4', 0.87, 'TS'], ['P', 1, 'P']] as const).map(([id, x, type], i) => ({ id, x, type, E: e[i], label: l[i] }));

interface Tx { ts2: string; ins: [string, string]; i2: [string, string]; i3: string; ts4: [string, string, string]; end: string; i1: string }
const kf = (P: Pos[], T: 'H' | 'Si', U: 'H' | 'Si', t: Tx): Keyframe[] => {
  const TC = `Cb1-${T}`;
  const UC = `Ca1-${U}`;
  return [
    {
      title: '起点：Pt(0) 烯烃配合物与硅烷', ep: 0, pos: P[0], metals: { Pt: pt0 }, arrows: ['o1', 'o2'], orbs: ['oa'],
      text: 'Pt(0) 是 d¹⁰，电子多、配体少。硅烷的 Si–H 键比 C–H 键弱，Si 又比较大、比较正，所以容易被 Pt 打开。旁边的另一个丙烯留到后面用。',
      orb: 'Pt 的满 d 轨道与 Si–H 的 σ* 同相重叠：朝 Si 的一瓣和朝 H 的一瓣相位相反。电子流进 σ*，Si–H 键就断开。',
    },
    { title: '过渡态 1：Si–H 氧化加成', ts: true, ep: 0.13, pos: P[1], q: { Pt: 'δ+', H: 'δ−', Si: 'δ−' }, arrows: ['o1', 'o2'], orbs: ['oa'], bonds: { 'Si-H': 0.5, 'Pt-H': 0.5, 'Pt-Si': 0.5 }, lp: { d: 0.5 }, text: 'Pt、H、Si 组成三元环。能垒很低。', orb: 'Pt 失去一对 d 电子，换来两根新键。' },
    {
      title: '平面四方形的 Pt(II) 硅基氢化物', ep: 0.26, pos: P[2], q: { Pt: '2+', H: '−', Si: '−' }, metals: { Pt: pt2 }, arrows: ['i1', 'i2'], orbs: ['ins'], bonds: { 'Si-H': 0, 'Pt-H': 1, 'Pt-Si': 1 }, lp: { d: 0 },
      text: t.i1, orb: `Pt–${T} 键的电子对与 C=C 的 π* 同相重叠，π* 的另一端与 Pt 同相重叠。`,
    },
    {
      title: t.ins[0], ts: true, ep: 0.4, pos: P[3], q: { Pt: '2+', [T]: 'δ−', [U]: '−', Ca1: 'δ−' }, arrows: ['i1', 'i2'], orbs: ['ins'], bonds: { [`Pt-${T}`]: 0.5, [TC]: 0.5, 'Pt-Ca1': 0.5, 'Ca1-Cb1': 1.5 }, link: { e1: 0.4 }, text: t.ts2, orb: t.ins[1],
    },
    { title: t.i2[0], ep: 0.52, pos: P[4], q: { Pt: '2+', [U]: '−', Ca1: '−' }, metals: { Pt: pt14 }, arrows: ['c'], bonds: { [`Pt-${T}`]: 0, [TC]: 1, 'Pt-Ca1': 1, 'Ca1-Cb1': 1 }, link: { e1: 0 }, text: t.i2[1] },
    { title: `过渡态 3：${U} 转到烷基旁边，第二个丙烯进来`, ts: true, ep: 0.63, pos: P[5], q: { Pt: '2+', [U]: '−', Ca1: '−' }, arrows: ['c'], orbs: ['pi'], link: { e2: 0.4 }, text: `插入后 ${U} 与烷基互为反位，隔得太远，不能直接成键。三配位的 Pt(II) 容易变形，${U} 转到烷基的邻位，丙烯补上空出的位置。`, orb: '丙烯的 π 电子对着 Pt 的空轨道，同相重叠。' },
    { title: `四配位：烷基与 ${U} 相邻`, ep: 0.74, pos: P[6], q: { Pt: '2+', [U]: '−', Ca1: '−' }, metals: { Pt: pt2 }, arrows: ['r1', 'r2'], orbs: ['re'], link: { e2: 1 }, text: t.i3, orb: t.ts4[2] },
    { title: t.ts4[0], ts: true, ep: 0.87, pos: P[7], q: { Pt: 'δ+', [U]: 'δ−', Ca1: 'δ−' }, arrows: ['r1', 'r2'], orbs: ['re'], bonds: { [`Pt-${U}`]: 0.5, 'Pt-Ca1': 0.5, [UC]: 0.5 }, lp: { d: 0.5 }, text: t.ts4[1], orb: t.ts4[2] },
    { title: '产物离开，Pt(0) 烯烃配合物再生', ep: 1, pos: P[8], metals: { Pt: pt0 }, bonds: { [`Pt-${U}`]: 0, 'Pt-Ca1': 0, [UC]: 1 }, lp: { d: 1 }, lpSpec: { d: { dir: xy(75) } }, text: t.end },
  ];
};

const mod: Partial<ReactionBody> = {
  atoms: mkAtoms(true), bonds: mkBonds(true), orbitals: orbitals('Si', 'H'), arrows: arrows('Si', 'H'),
  cycle: cyc(['H–Pt(SiR₃)(烯烃)L', '(β-硅基烷基)Pt(H)L', '再接一个烯烃'], ['Si–H 氧化加成', '烯烃插入 Pt–Si', '变形，烯烃配位', 'C–H 还原消除']),
  profile: { points: pts([0.6, 0.68, 0.42, 0.98, 0.42, 0.54, 0.36, 0.5, 0.08], ['Pt(0) + 硅烷', 'Si–H‡', 'Pt(H)(Si)', '插入 Pt–Si‡', '硅基烷基', '变形‡', '四配位', 'C–H 偶联‡', '产物 + Pt(0)']) },
  keyframes: kf(G, 'Si', 'H', {
    i1: 'Pt 从 0 价变成 +2 价，d¹⁰ 变成 d⁸。这里 SiR₃ 与烯烃相邻，H 与烯烃相对，所以轮到 SiR₃ 去进攻烯烃。',
    ins: ['过渡态 2：烯烃插入 Pt–Si 键（决速步）', 'Si–C 键和 Pt–C 键同时形成。'],
    ts2: 'Pt、Si、C、C 组成四元环。Si 去末端碳，Pt 去带甲基的碳。Si 的成键轨道有方向性，转向碳时要先离开 Pt，不像 H 的 1s 轨道那样各个方向都一样，所以能垒比插入 Pt–H 高。',
    i2: ['β-硅基烷基 Pt(II)', 'Si–C 键在这一步就生成了。Pt 是 14 电子，三配位。如果这时 β 位的 H 转到 Pt 上，就放出烯基硅烷，这正是改良机理能解释、原机理解释不了的副产物。'],
    i3: 'H 与烷基处于顺位，可以成键。C–H 还原消除很快，因为 H 的 1s 轨道没有方向性。',
    ts4: ['过渡态 4：C–H 还原消除', '两根与 Pt 相连的键变成一根 C–H 键。', '碳的 σ 轨道与 H 的 1s 同相靠拢，Pt 的空轨道也与它们同相。'],
    end: '得到的也是正丙基硅烷，与原机理的产物相同，但各根键生成的先后次序相反。Pt 回到 0 价，已经带着下一个丙烯。',
  }),
};

const rx: Reaction = {
  id: 'hydrosilylation',
  module: 'small-molecule-catalysis',
  equation: 'CH₃CH=CH₂ + HSiR₃ → CH₃CH₂CH₂SiR₃（Pt(0) 催化）',
  netCharge: 0,
  view: { target: [0, 0.6, 0], dir: [0.1, 0.22, 0.97], dist: 17 },
  atoms: mkAtoms(false), bonds: mkBonds(false), lps, links,
  spectators: ['P', 'Pa', 'Pb', 'Pc'],
  simplified: 'SiR₃ 画成 SiH₃，膦 PR₃ 画成 PH₃，R–CH=CH₂ 取丙烯。工业上常用的 Karstedt 催化剂没有膦，Pt 上连的是烯烃和硅氧烷。',
  truncated: { Si: '三个 R 或 OR 基团（图中换成 H）', P: '三个有机基团（图中换成 H）' },
  orbitals: orbitals('H', 'Si'), arrows: arrows('H', 'Si'),
  cycle: cyc(['H–Pt(SiR₃)(烯烃)L', '(正丙基)Pt(SiR₃)L', '再接一个烯烃'], ['Si–H 氧化加成', '烯烃插入 Pt–H', '变形，烯烃配位', 'Si–C 还原消除']),
  keyframes: kf(F, 'H', 'Si', {
    i1: 'Pt 从 0 价变成 +2 价，d¹⁰ 变成 d⁸。H 与烯烃相邻，这是插入的前提。',
    ins: ['过渡态 2：烯烃插入 Pt–H 键', 'C–H 键和 Pt–C 键同时形成，Pt–H 键和 π 键同时减弱。'],
    ts2: 'Pt、H 和两个碳在同一平面内组成四元环。H 去带甲基的碳，Pt 去末端碳，这样甲基离 Pt 最远。H 和 Pt 从 C=C 的同一面加上去，是顺式加成。',
    i2: ['正丙基 Pt(II)', 'C–H 键已经生成，Pt 仍是 +2 价。三配位，14 电子。这一步可逆，烷基随时可以把 β-氢还给 Pt，所以末端烯烃有时会异构化成内烯烃。'],
    i3: '硅基与丙基处于顺位，这是还原消除的前提。新来的丙烯从 Pt 上拉走一些电子，也有利于 Pt 回到 0 价。',
    ts4: ['过渡态 4：Si–C 还原消除（决速步）', '两根与 Pt 相连的键变成一根 Si–C 键。Si 和 C 都要转向对方，能垒较高。', 'Si 和 C 的 σ 轨道同相靠拢，变成 Si–C 成键轨道。Pt 的空轨道也与它们同相。原来的两对电子，一对留给 Si–C 键，另一对还给 Pt。'],
    end: '得到正丙基硅烷。Si 在链的末端，与 HX 加成的 Markovnikov 取向相反。Pt 回到 0 价，已经带着下一个丙烯，可以接着走下一圈。',
  }),
  profile: { points: pts([0.6, 0.68, 0.42, 0.56, 0.44, 0.56, 0.38, 0.86, 0.08], ['Pt(0) + 硅烷', 'Si–H‡', 'Pt(H)(Si)', '插入 Pt–H‡', '正丙基 Pt', '变形‡', '四配位', 'Si–C 偶联‡', '产物 + Pt(0)']) },
  variantFactor: 'way',
  variants: { mod },
  factors: [
    {
      id: 'way', label: '烯烃插入哪一根键（部分争议）',
      options: [
        { label: '插入 Pt–H（Chalk–Harrod）', text: '先生成 C–H 键，最后生成 Si–C 键。对 Pt 的计算研究多支持这条路。它只能给出烷基硅烷，解释不了烯基硅烷副产物。' },
        { label: '插入 Pt–Si（改良 Chalk–Harrod）', variant: 'mod', text: '先生成 Si–C 键，最后生成 C–H 键。中途 β-氢消除可以放出烯基硅烷。计算认为 Rh 走这条路，Pt 走这条路的能垒较高。' },
      ],
    },
    {
      id: 'reg', label: '区域选择性',
      options: [
        { label: '直链产物', text: 'Pt 和 Si 都很大，倾向于待在末端碳上。大的配体使直链产物更占优势。' },
        { label: '支链产物', dE: { TS2: 0.1, I2: 0.08, TS4: 0.08, P: 0.05 }, text: 'Pt 或 Si 接到带甲基的碳上，位阻较大，通常是少量副产物。图中没有画这种取向。' },
      ],
    },
    {
      id: 'si', label: '硅上的基团',
      options: [
        { label: '烷基硅烷，如 HSiEt₃', text: '反应较慢，而且基团越大越慢。' },
        { label: '含氯或烷氧基，如 HSiCl₃', dE: { TS1: -0.03, I1: -0.06, TS4: -0.06 }, text: '吸电子基使 Si–H 的 σ* 能量降低，也使 Pt–Si 键变强，Pt 更容易打开 Si–H。得到的产物还能水解，再连到玻璃或硅橡胶上。' },
      ],
    },
    {
      id: 'sub', label: '底物',
      options: [
        { label: '末端烯烃', text: '最常见，得到直链烷基硅烷。' },
        { label: '炔烃', dE: { TS2: -0.06, P: -0.08 }, text: '同样是顺式加成，得到烯基硅烷。有时看到反式产物，那是因为中间的烯基金属发生了异构化。' },
        { label: '与硼氢化比较', jump: 'organic/hydroboration', text: 'B–H 不需要催化剂就能加到烯烃上，因为 B 有空轨道，能直接接受 π 电子。Si–H 没有这样的空轨道，要先由 Pt 打开。两者都是顺式加成，B 和 Si 都到末端碳。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：烯烃插入 Pt–H 还是 Pt–Si，要看金属、配体和底物，两条路也可能同时存在。对 Pt(0) 的决速步，有的计算认为是插入之后烷基与硅基的重新排列，有的认为是 Si–C 还原消除；图中取后者（待核实）。',
    '真正的催化物种没有定论：高温或长时间反应后会出现铂的纳米颗粒，教材认为它们可能才是活性物种。图中按均相的单核 Pt 画。',
    '第二个丙烯在还原消除之前就结合，是一种合理的画法，用来说明 Pt 怎样回到起点；它也可能在产物离开之后才结合（待核实）。',
    'H、SiR₃、烷基都按离子法计为负离子，所以 Pt 记为 +2 价。Si 的电负性比 H 小，SiR₃ 上的负号只是计数约定。',
    '键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
