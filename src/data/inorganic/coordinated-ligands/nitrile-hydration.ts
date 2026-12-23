import type { LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, tet3, vfrom } from '../../../engine/geom.ts';
import { bound, ligAtoms, ligBonds, ligIds, protonOrbs, type Pos } from '../helpers.ts';

/*
 * [Co(NH3)5(NCCH3)]3+ + OH− → [Co(NH3)5(NHCOCH3)]2+, everything that reacts lies in the xy plane.
 *   1  OH− (O–Ho) adds to the nitrile carbon; the new lone pair of N appears on the other side of C=N
 *   2  a second OH− (W) takes Ho          3  a water (V) gives Va to N, C=O forms; OH− is set free again
 * N keeps the pair it gives to Co throughout. Lengths (Å): Co–N 1.93–1.96, N≡C 1.14, N=C 1.29, N–C(amidate) 1.33, C=O 1.26.
 */
const q = Math.SQRT1_2;
const EQ: Vec3[] = [[0, q, q], [0, q, -q], [0, -q, -q], [0, -q, q]];
const xy = (deg: number): Vec3 => [Math.cos(deg * D2R), Math.sin(deg * D2R), 0];
const O0: Vec3 = [0, 0, 0];
const N: Vec3 = [1.93, 0, 0];
const LP = xy(-69); // side of N on which the new lone pair appears
const UH = xy(30); // O–Ho
interface G { nc: number; a: number; co: number; b: number; me: number; ho: Vec3; oh: number; w: Vec3; vr: number; va: number }
/** a: direction N→C; b: direction C→O; me: direction C→CH3 (degrees in the plane); va: N···Va, vr: N···V */
function f(g: G): Pos {
  const C = vfrom(N, xy(g.a), g.nc);
  const O = vfrom(C, xy(g.b), g.co);
  const Cm = vfrom(C, xy(g.me), 1.48);
  const V = vfrom(N, LP, g.vr);
  const p: Pos = { Co: O0, N, C, O, Cm, Ho: vfrom(O, g.ho, g.oh), W: g.w, Wh: vfrom(g.w, xy(75), 0.97), V, Va: vfrom(N, LP, g.va), Vb: vfrom(V, xy(-15), 0.97) };
  tet3(xy(g.me), [0, 0, 1], 0).forEach((h, i) => (p[`Hm${i + 1}`] = vfrom(Cm, h, 1.09)));
  EQ.forEach((d, i) => Object.assign(p, bound(`N${i + 1}`, 'NH3', O0, d, 1.96, 30 * i)));
  return Object.assign(p, bound('N5', 'NH3', O0, [-1, 0, 0], 1.96));
}
const imi = { nc: 1.29, a: 42, co: 1.35, b: 102, me: -18, ho: UH };
const OI = f({ ...imi, oh: 0.97, w: O0, vr: 3, va: 2 }).O; // oxygen of the imidate
const far: Vec3 = [6.7, 4.3, 0];
const F: Pos[] = [
  f({ nc: 1.14, a: 0, co: 3.0, b: 70, me: 0, ho: xy(5), oh: 0.97, w: far, vr: 3.4, va: 2.43 }),
  f({ nc: 1.19, a: 18, co: 2.0, b: 85, me: -8, ho: xy(18), oh: 0.97, w: [6.2, 4.1, 0], vr: 3.25, va: 2.28 }),
  f({ ...imi, oh: 0.98, w: vfrom(OI, UH, 2.75), vr: 3.0, va: 2.03 }),
  f({ ...imi, oh: 1.22, w: vfrom(OI, UH, 2.44), vr: 2.95, va: 1.98 }),
  f({ ...imi, nc: 1.3, co: 1.31, oh: 1.8, w: vfrom(OI, UH, 2.77), vr: 2.85, va: 1.87 }),
  f({ ...imi, nc: 1.31, co: 1.28, oh: 1.9, w: vfrom(OI, UH, 2.87), vr: 2.5, va: 1.26 }),
  f({ ...imi, nc: 1.33, co: 1.26, oh: 1.95, w: vfrom(OI, UH, 2.92), vr: 2.95, va: 1.02 }),
];

const AM = ['N1', 'N2', 'N3', 'N4', 'N5'];
const co3: MetalState = { ox: 3, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const m = { Co: co3 };
const lps: LpDef[] = [
  { id: 'n2', atom: 'N', dir: LP, on: 0 }, { id: 'n3', atom: 'N', dir: [0, 0, 1], on: 0 },
  { id: 'oa', atom: 'O', toward: 'C' }, { id: 'ob', atom: 'O', tet: ['C', 'Ho'], k: 0 }, { id: 'oc', atom: 'O', tet: ['C', 'Ho'], k: 1 }, { id: 'od', atom: 'O', toward: 'Ho', on: 0 },
  { id: 'wa', atom: 'W', toward: 'Ho' }, { id: 'wb', atom: 'W', tet: ['Ho', 'Wh'], k: 0 }, { id: 'wc', atom: 'W', tet: ['Ho', 'Wh'], k: 1 },
  { id: 'v1', atom: 'V', toward: 'Va', on: 0 }, { id: 'v2', atom: 'V', tet: ['Va', 'Vb'], k: 0 }, { id: 'v3', atom: 'V', tet: ['Va', 'Vb'], k: 1 },
];

const rx: Reaction = {
  id: 'nitrile-hydration',
  module: 'coordinated-ligands',
  equation: '[Co(NH₃)₅(NCCH₃)]³⁺ + OH⁻ → [Co(NH₃)₅(NHCOCH₃)]²⁺',
  netCharge: 1,
  view: { target: [2.6, 0.4, 0], dir: [-0.27, 0.19, 0.94], dist: 15 },
  atoms: [
    { id: 'Co', el: 'Co' }, { id: 'N', el: 'N' }, { id: 'C', el: 'C' }, { id: 'Cm', el: 'C' }, { id: 'Hm1', el: 'H' }, { id: 'Hm2', el: 'H' }, { id: 'Hm3', el: 'H' },
    { id: 'O', el: 'O' }, { id: 'Ho', el: 'H' }, { id: 'W', el: 'O' }, { id: 'Wh', el: 'H' }, { id: 'V', el: 'O' }, { id: 'Va', el: 'H' }, { id: 'Vb', el: 'H' },
    ...AM.flatMap((n) => ligAtoms(n, 'NH3')),
  ],
  bonds: [
    { a: 'Co', b: 'N', o: 1, dative: 'N' }, { a: 'N', b: 'C', o: 3, ref: 'O' }, { a: 'C', b: 'Cm', o: 1 }, ...[1, 2, 3].map((i) => ({ a: 'Cm', b: `Hm${i}`, o: 1 })),
    { a: 'C', b: 'O', o: 0, ref: 'N' }, { a: 'O', b: 'Ho', o: 1 }, { a: 'W', b: 'Wh', o: 1 }, { a: 'W', b: 'Ho', o: 0 }, { a: 'V', b: 'Va', o: 1 }, { a: 'V', b: 'Vb', o: 1 }, { a: 'N', b: 'Va', o: 0 },
    ...AM.flatMap((n) => [{ a: 'Co', b: n, o: 1, dative: n }, ...ligBonds(n, 'NH3')]),
  ],
  lps,
  spectators: AM.flatMap((n) => ligIds(n, 'NH3')),
  simplified: '溶液中的碱和水各画一个：上方的 OH⁻ 夺走质子，下方的 H₂O 交出质子，净结果是 OH⁻ 复原。',
  fields: [{ metal: 'Co', z: 'N', x: 'N1', ligands: [...AM.map((a) => ({ a, s: 1, r0: 1.96 })), { a: 'N', s: 0.95, r0: 1.93 }] }],
  orbitals: [
    {
      id: 'add', nodes: [{ between: ['N', 'C'], r: 0.7 }],
      lobes: [
        { at: 'O', toward: 'C', len: 1.3, w: 0.85, ph: 1 }, { at: 'C', dir: [0.1, 0.99, 0], len: 1.2, w: 0.8, ph: 1 }, { at: 'C', dir: [-0.1, -0.99, 0], len: 1.2, w: 0.8, ph: -1 },
        { at: 'N', dir: [-0.1, 0.99, 0], len: 0.85, w: 0.6, ph: -1 }, { at: 'N', dir: [0.1, -0.99, 0], len: 0.85, w: 0.6, ph: 1 },
      ],
    },
    { id: 'pt', lobes: protonOrbs('O', 'Ho', 'W', 0.85), nodes: [{ between: ['O', 'Ho'], r: 0.5 }] },
    { id: 'pn', lobes: protonOrbs('V', 'Va', 'N', 0.85), nodes: [{ between: ['V', 'Va'], r: 0.5 }] },
  ],
  arrows: [
    { id: 'a1', from: { lp: 'oa' }, to: { atom: 'C' }, side: [1, 0, 0] }, { id: 'p1', from: { bond: ['N', 'C'] }, to: { atom: 'N' }, side: [0, -1, 0] },
    { id: 'b2', from: { lp: 'wa' }, to: { atom: 'Ho' }, side: [0, 1, 0] }, { id: 'l2', from: { bond: ['O', 'Ho'] }, to: { atom: 'O' }, side: [0, 1, 0] },
    { id: 'b3', from: { lp: 'n2' }, to: { atom: 'Va' }, side: [1, 0, 0] }, { id: 'l3', from: { bond: ['V', 'Va'] }, to: { atom: 'V' }, side: [1, 0, 0] },
    { id: 'c3', from: { lp: 'od' }, to: { bond: ['C', 'O'] }, side: [1, 0, 0] }, { id: 'p3', from: { bond: ['N', 'C'] }, to: { atom: 'N' }, side: [-1, 1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：[Co(NH₃)₅(NCCH₃)]³⁺ 与 OH⁻', ep: 0, pos: F[0], q: { Co: '3+', O: '−', W: '−' }, metals: m, arrows: ['a1', 'p1'], orbs: ['add'],
      text: '乙腈用 N 上的孤对电子配位，Co–N–C–C 四个原子在一条直线上。Co³⁺ 吸引电子，使腈基的 C 带更多正电荷。游离的乙腈在同样的碱里几乎不反应，配位以后反应快得多。',
      orb: 'OH⁻ 的孤对电子（HOMO）与 C≡N 的 π*（LUMO）在 C 上同相重叠。π* 在 C 上的瓣比在 N 上大，配位又使它的能量降低，所以进攻点是 C。',
    },
    {
      title: '过渡态 1：OH⁻ 加到腈基的 C 上（决速步）', ts: true, ep: 0.2, pos: F[1], q: { Co: '3+', O: 'δ−', N: 'δ−', W: '−' }, arrows: ['a1', 'p1'], orbs: ['add'], bonds: { 'C-O': 0.5, 'N-C': 2.5 }, lp: { oa: 0.5, n2: 0.5 },
      text: 'C–O 键形成，C≡N 的一对 π 电子移到 N 上，直线形的配体弯折。Co–N 键始终没有断。', orb: '电子流进 π*，C≡N 键变弱，C 从 sp 变成 sp²。',
    },
    {
      title: '亚氨酸根中间体 Co–N=C(OH)CH₃', ep: 0.4, pos: F[2], q: { Co: '3+', N: '−', W: '−' }, metals: m, arrows: ['b2', 'l2'], orbs: ['pt'], bonds: { 'C-O': 1, 'N-C': 2 }, lp: { oa: 0, n2: 1 },
      text: '新生成的孤对电子留在 N 上，与刚接上的 OH 分处 C=N 的两侧。N 带负电荷，由 Co³⁺ 稳定。接下来只需要移动质子。', orb: '另一个 OH⁻ 的孤对电子与 O–H 的 σ* 同相重叠。',
    },
    {
      title: '过渡态 2：O 失去质子', ts: true, ep: 0.5, pos: F[3], q: { Co: '3+', N: '−', O: 'δ−', W: 'δ−' }, arrows: ['b2', 'l2'], orbs: ['pt'], bonds: { 'O-Ho': 0.5, 'W-Ho': 0.5 }, lp: { wa: 0.5, od: 0.5 },
      text: '质子转移很快。', orb: 'O–H 的电子对留给 O。',
    },
    {
      title: '去质子化的中间体', ep: 0.62, pos: F[4], q: { Co: '3+', N: '−', O: '−' }, metals: m, arrows: ['b3', 'l3', 'c3', 'p3'], orbs: ['pn'], bonds: { 'O-Ho': 0, 'W-Ho': 1 }, lp: { wa: 0, od: 1 },
      text: '负电荷分布在 N 和 O 上，图中只画了一个共振式。N 的碱性比 O 强，所以质子加到 N 上。', orb: 'N 的孤对电子与水的 O–H σ* 同相重叠。',
    },
    {
      title: '过渡态 3：N 得到质子', ts: true, ep: 0.76, pos: F[5], q: { Co: '3+', N: 'δ−', O: 'δ−', V: 'δ−' }, arrows: ['b3', 'l3', 'c3', 'p3'], orbs: ['pn'], bonds: { 'N-Va': 0.5, 'V-Va': 0.5, 'C-O': 1.5, 'N-C': 1.5 }, lp: { n2: 0.5, n3: 0.5, od: 0.5, v1: 0.5 },
      text: 'N–H 键形成，双键从 C=N 移到 C=O。C=O 键更强，这是反应放热、不能回头的主要原因。', orb: '电子对从 N 流向 H，水的 O–H 键断开。',
    },
    {
      title: '产物：[Co(NH₃)₅(NHCOCH₃)]²⁺，OH⁻ 复原', ep: 1, pos: F[6], q: { Co: '3+', N: '−', V: '−' }, metals: m, bonds: { 'N-Va': 1, 'V-Va': 0, 'C-O': 2, 'N-C': 1 }, lp: { n2: 0, n3: 1, od: 0, v1: 1 },
      lpSpec: { ob: { away: 'C', ang: 60, az: 0, hint: [1, 0, 0] }, oc: { away: 'C', ang: 60, az: 180, hint: [1, 0, 0] } },
      text: '乙酰胺以失去质子的形式留在 Co 上，仍然用 N 配位。Co 的氧化数和其余五个 NH₃ 都没有变：反应全部发生在配体上。N 剩下的一对电子与 C=O 共轭，所以 N 附近接近平面形。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.56, type: 'R', label: '腈配合物 + OH⁻' }, { id: 'TS1', x: 0.2, E: 0.88, type: 'TS', label: 'OH⁻ 加成‡' }, { id: 'I1', x: 0.4, E: 0.36, type: 'I', label: '亚氨酸根' },
      { id: 'TS2', x: 0.5, E: 0.42, type: 'TS', label: '失质子‡' }, { id: 'I2', x: 0.62, E: 0.34, type: 'I', label: '去质子化' }, { id: 'TS3', x: 0.76, E: 0.42, type: 'TS', label: 'N 得质子‡' }, { id: 'P', x: 1, E: 0.1, type: 'P', label: '酰胺根配合物' },
    ],
  },
  factors: [
    {
      id: 'm', label: '腈有没有配位',
      options: [
        { label: '配位在 Co(III) 上', text: 'Co³⁺ 吸引电子，降低 π* 的能量，还稳定加成后 N 上的负电荷。' },
        { label: '游离的 CH₃CN', dE: { TS1: 0.12, I1: 0.28, TS2: 0.3, I2: 0.32, TS3: 0.26 }, text: '加成后的负电荷没有金属来稳定，反应慢得多，通常要加热。一般认为配位能使反应加快约百万倍（倍数待核实）。' },
        { label: '配位在 Ru(II) 上', dE: { TS1: 0.1, I1: 0.18, TS2: 0.18, I2: 0.18, TS3: 0.16 }, text: 'Ru(II) 富电子，把 d 电子反馈到腈的 π* 中，抵消了吸电子作用，腈几乎没有被活化。可见起作用的是金属的吸电子能力，不只是“有没有金属”。' },
      ],
    },
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: '碱性', text: 'OH⁻ 是进攻试剂，速率与它的浓度成正比。产物是酰胺根配合物，带 2+ 电荷。' },
        { label: '中性', dE: { TS1: 0.1 }, text: '只有水可以进攻，它的亲核性弱得多，反应很慢。' },
        { label: '反应后再加酸', dE: { P: -0.04 }, text: '酰胺根的 O 得到质子，变成中性的乙酰胺配体。中性酰胺用 N 配位不稳定，会慢慢从 Co 上脱落或改用 O 配位。' },
      ],
    },
  ],
  caveats: [
    '质子从 O 移到 N 时，由哪些水分子和 OH⁻ 传递、是分步还是同时，没有逐一核对，图中按两步画出（待核实）。',
    '所引论文只读到题录，配位加速的倍数没有对照原文（待核实）。',
    '酰胺根中 Co 与 O 在 C–N 键的同侧还是异侧，图中取加成时直接得到的构型，没有对照晶体结构（待核实）。',
    '键长取典型值，d 轨道能级和能量图为定性示意。',
  ],
};
export default rx;
