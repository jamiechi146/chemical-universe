import type { AtomDef, BondDef, Keyframe, LpDef, MetalState, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, basis, fill1, vadd, vcross, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { protonOrbs, type Pos } from '../helpers.ts';

/*
 * [Ru(bpy)2(py)(OH2)]2+ + [Ru(bpy)2(py)(O)]2+ → 2 [Ru(bpy)2(py)(OH)]2+ : comproportionation of Ru(II) and Ru(IV).
 *   default: electron and proton move in one step;  variant 'step': electron first, then the proton.
 * O1–H···O2 lies on the x axis, Ru1 lower left, Ru2 upper right. bpy is cut down to HN=CH–CH=NH, pyridine to HN=CH2.
 * Lengths (Å): Ru(II)–OH2 2.13, Ru(III)–OH 1.98, Ru(IV)=O 1.80, Ru–N 2.06.
 * Ionic counting: every Ru–ligand bond is dative; the oxo ligand is O2−, its π donation = second line and a pale pair.
 */
type Fr = [Vec3, Vec3, Vec3]; // Ru → O, and two perpendicular directions
const add = (M: Vec3, u: Vec3, a: number, v: Vec3, b: number): Vec3 => vadd(M, vadd(vmul(u, a), vmul(v, b)));
/** chelating diimine on the bisector u, spread along v */
function chelate(p: string, M: Vec3, u: Vec3, v: Vec3): Pos {
  const Na = add(M, u, 1.6, v, 1.3), Nb = add(M, u, 1.6, v, -1.3), Ca = add(M, u, 2.76, v, 0.73), Cb = add(M, u, 2.76, v, -0.73);
  return {
    [p + '1']: Na, [p + '2']: Nb, [p + '3']: Ca, [p + '4']: Cb,
    [p + '5']: vfrom(Na, fill1(Na, M, Ca), 1.01), [p + '6']: vfrom(Nb, fill1(Nb, M, Cb), 1.01), [p + '7']: vfrom(Ca, fill1(Ca, Na, Cb), 1.08), [p + '8']: vfrom(Cb, fill1(Cb, Nb, Ca), 1.08),
  };
}
/** HN=CH2 along d, in the plane of d and e */
function imine(p: string, M: Vec3, d: Vec3, e: Vec3): Pos {
  const [D, E] = basis(d, e);
  const dir = (deg: number) => vadd(vmul(D, Math.cos(deg * D2R)), vmul(E, Math.sin(deg * D2R)));
  const N = vfrom(M, D, 2.08), C = vfrom(N, dir(50), 1.28);
  return { [p + '1']: N, [p + '2']: C, [p + '3']: vfrom(N, dir(-60), 1.01), [p + '4']: vfrom(C, dir(-10), 1.08), [p + '5']: vfrom(C, dir(110), 1.08) };
}
/** the five nitrogen donors: chelate 1 on −a and +b, chelate 2 on −b and +c, imine on −c */
const shell = (s: string, M: Vec3, [a, b, c]: Fr): Pos => ({
  ...chelate(`${s}p`, M, vnorm(vadd(vmul(a, -1), b)), vnorm(vadd(a, b))), ...chelate(`${s}q`, M, vnorm(vadd(vmul(b, -1), c)), vnorm(vadd(b, c))), ...imine(`${s}r`, M, vmul(c, -1), vmul(a, -1)),
});
const D1: Vec3 = vnorm([0.52, 0.85, 0]); // Ru1 → O1
const D2: Vec3 = vnorm([-0.52, -0.85, 0]); // Ru2 → O2
const frame = (a: Vec3, s: 1 | -1): Fr => {
  const c: Vec3 = [0, 0, s];
  return [a, vnorm(vcross(c, a)), c];
};
const A1 = frame(D1, 1);
const A2 = frame(D2, -1);
interface G { o: number; h: number; r1: number; r2: number }
/** o: half the O···O distance, h: x of the moving H */
const f = (g: G): Pos => {
  const O1: Vec3 = [-g.o, 0, 0], O2: Vec3 = [g.o, 0, 0];
  const Ru1 = vfrom(O1, D1, -g.r1), Ru2 = vfrom(O2, D2, -g.r2);
  return { Ru1, Ru2, O1, O2, H: [g.h, 0, 0], Hw: vfrom(O1, vnorm([-0.45, 0.5, 0.75]), 0.97), ...shell('a', Ru1, A1), ...shell('b', Ru2, A2) };
};
const F: Pos[] = [
  f({ o: 2.1, h: -1.13, r1: 2.13, r2: 1.8 }), f({ o: 1.36, h: -0.37, r1: 2.12, r2: 1.81 }), f({ o: 1.2, h: 0, r1: 2.05, r2: 1.89 }), f({ o: 1.4, h: 0.42, r1: 1.98, r2: 1.98 }), f({ o: 2.1, h: 1.13, r1: 1.98, r2: 1.98 }),
];
const S: Pos[] = [
  F[0], F[1], f({ o: 1.34, h: -0.34, r1: 2.08, r2: 1.86 }), f({ o: 1.32, h: -0.32, r1: 2.04, r2: 1.93 }), f({ o: 1.2, h: 0, r1: 2.01, r2: 1.95 }), F[3], F[4],
];

const lig = (s: string): AtomDef[] => ['p', 'q'].flatMap((k) => ['N', 'N', 'C', 'C', 'H', 'H', 'H', 'H'].map((el, i) => ({ id: `${s}${k}${i + 1}`, el }))).concat(['N', 'C', 'H', 'H', 'H'].map((el, i) => ({ id: `${s}r${i + 1}`, el })));
const ligB = (s: string, M: string): BondDef[] => [
  ...['p', 'q'].flatMap((k) => {
    const n = (i: number) => `${s}${k}${i}`;
    return [
      { a: M, b: n(1), o: 1, dative: n(1) }, { a: M, b: n(2), o: 1, dative: n(2) }, { a: n(1), b: n(3), o: 2 }, { a: n(2), b: n(4), o: 2 }, { a: n(3), b: n(4), o: 1 }, { a: n(1), b: n(5), o: 1 }, { a: n(2), b: n(6), o: 1 }, { a: n(3), b: n(7), o: 1 }, { a: n(4), b: n(8), o: 1 },
    ];
  }),
  { a: M, b: `${s}r1`, o: 1, dative: `${s}r1` }, { a: `${s}r1`, b: `${s}r2`, o: 2 }, { a: `${s}r1`, b: `${s}r3`, o: 1 }, { a: `${s}r2`, b: `${s}r4`, o: 1 }, { a: `${s}r2`, b: `${s}r5`, o: 1 },
];
const donors = (s: string) => [`${s}p1`, `${s}p2`, `${s}q1`, `${s}q2`, `${s}r1`];

const ru2: MetalState = { ox: 2, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const ru3: MetalState = { ox: 3, d: 5, ve: 17, unpaired: 1, spin: 'low', why: 'Ru(II) 失去一个 t₂g 电子；t₂g 基本不影响 σ 键，17 电子的 Ru(III) 配合物仍然稳定' };
const ru3o: MetalState = { ...ru3, why: '每个配体只按一对电子计数；t₂g 上有 5 个电子，O²⁻ 的 π 给予没有计入' };
const ru4: MetalState = { ox: 4, d: 4, ve: 16, unpaired: 2, spin: 'low', why: '每个配体只按一对电子计数；O²⁻ 还向 Ru 作 π 给予（Ru=O 双键），没有计入' };

const lps: LpDef[] = [
  { id: 'w', atom: 'O1', opp: ['Ru1', 'H', 'Hw'] }, { id: 'wh', atom: 'O1', toward: 'H', on: 0 },
  { id: 'oh', atom: 'O2', toward: 'H' }, { id: 'o1', atom: 'O2', tet: ['Ru2', 'H'], k: 0 }, { id: 'o2', atom: 'O2', tet: ['Ru2', 'H'], k: 1, on: 0.35 },
  { id: 'pr', atom: 'Ru1', dir: vnorm(vadd(D1, A1[1])) }, { id: 's1', atom: 'Ru1', dir: vnorm(vadd(D1, A1[1])), e: 1, on: 0 }, { id: 's2', atom: 'Ru2', dir: vnorm(vadd(D2, A2[1])), e: 1, on: 0 },
];
const b1 = A1[1], b2 = A2[1];
const neg = (x: Vec3): Vec3 => vmul(x, -1);
const p1 = vnorm(vadd(D1, b1)), m1 = vnorm(vadd(D1, neg(b1))), p2 = vnorm(vadd(D2, b2)), m2 = vnorm(vadd(D2, neg(b2)));
const orbitals: Reaction['orbitals'] = [
  { id: 'pt', lobes: protonOrbs('O1', 'H', 'O2', 0.9), nodes: [{ between: ['O1', 'H'], r: 0.5 }] },
  {
    id: 'et', nodes: [{ between: ['Ru2', 'O2'], r: 0.7 }],
    lobes: [
      ...([[p1, 1], [neg(p1), 1], [m1, -1], [neg(m1), -1]] as [Vec3, 1 | -1][]).map(([dir, ph]) => ({ at: 'Ru1', dir, len: 1.2, w: 0.68, ph })),
      ...([[p2, 1], [neg(p2), 1], [m2, -1], [neg(m2), -1]] as [Vec3, 1 | -1][]).map(([dir, ph]) => ({ at: 'Ru2', dir, len: 1.2, w: 0.68, ph })),
      { at: 'O2', dir: b2, len: 0.95, w: 0.65, ph: -1 }, { at: 'O2', dir: neg(b2), len: 0.95, w: 0.65, ph: 1 },
    ],
  },
];
const arrows: Reaction['arrows'] = [
  { id: 'e', from: { lp: 'pr' }, to: { atom: 'Ru2' }, side: [-0.4, 1, 0.3], half: true, bend: 0.7 },
  { id: 'p', from: { lp: 'oh' }, to: { atom: 'H' }, side: [0, -1, 0] }, { id: 'l', from: { bond: ['O1', 'H'] }, to: { atom: 'O1' }, side: [0, -1, 0] },
];
const q0 = { Ru1: '2+', Ru2: '4+', O2: '2−' };
const q1 = { Ru1: '3+', Ru2: '3+', O1: '−', O2: '−' };
const both = { lp: { pr: 0, s1: 1, s2: 1, oh: 0, wh: 1, o2: 1 }, bonds: { 'O1-H': 0, 'O2-H': 1, 'Ru2-O2': 1 }, radicals: ['Ru1', 'Ru2'], metals: { Ru1: ru3, Ru2: ru3 } };
const apart: Keyframe = {
  title: '产物：两个 Ru(III)–OH', ep: 1, pos: F[4], q: q1, ...both,
  text: '两个产物完全相同：Ru(II) 失去一个电子和一个质子，Ru(IV) 得到它们，都变成 [Ru(bpy)₂(py)(OH)]²⁺。每个配合物的总电荷始终是 +2，没有电荷的分离，这正是质子与电子一起移动的好处。',
};
const pair: Keyframe = {
  title: '产物对：氢键还连着', ep: 0.8, pos: F[3], q: q1, ...both,
  text: '质子到了右边的 O 上，电子到了右边的 Ru 上。两个 Ru 都是 +3。',
};
const start: Keyframe = {
  title: '反应物：Ru(II)–OH₂ 与 Ru(IV)=O', ep: 0, pos: F[0], q: q0, metals: { Ru1: ru2, Ru2: ru4 },
  text: '左边是 Ru(II) 的水配合物，右边是 Ru(IV) 的氧配合物。Ru=O 中的 O 还有孤对电子，可以接受质子；Ru(IV) 可以接受电子。O 上半透明的一对电子表示它向 Ru 作 π 给予。',
};
const R0 = { id: 'R', x: 0, E: 0.5, type: 'R' as const, label: 'Ru(II)–OH₂ + Ru(IV)=O' };
const P0 = { id: 'P', x: 1, E: 0.34, type: 'P' as const, label: '2Ru(III)–OH' };

const step: Partial<ReactionBody> = {
  equation: 'Ru(II)–OH₂ + Ru(IV)=O → Ru(III)–OH₂ + Ru(III)–O → 2Ru(III)–OH（先电子、后质子的画法）',
  keyframes: [
    start,
    { title: '氢键把两个配合物连起来', ep: 0.12, pos: S[1], q: q0, metals: { Ru1: ru2, Ru2: ru4 }, arrows: ['e'], orbs: ['et'], text: '假如分步进行，可以先转移电子。', orb: 'Ru(II) 的 t₂g 电子转到 Ru=O 的 π* 轨道，这个轨道里还有空位。' },
    { title: '过渡态 1：只转移电子', ts: true, ep: 0.3, pos: S[2], q: { Ru1: 'δ+', Ru2: 'δ+', O2: '2−' }, arrows: ['e'], orbs: ['et'], bonds: { 'Ru2-O2': 1.75 }, lp: { pr: 0.5, s1: 0.5, s2: 0.5 }, text: '质子还留在左边的 O 上。', orb: '电子进入 π*，Ru–O 双键减弱。' },
    {
      title: '高能的中间体：Ru(III)–OH₂ 与 Ru(III)–O', ep: 0.5, pos: S[3], q: { Ru1: '3+', Ru2: '3+', O2: '2−' }, radicals: ['Ru1', 'Ru2'], metals: { Ru1: ru3, Ru2: ru3o }, arrows: ['p', 'l'], orbs: ['pt'], bonds: { 'Ru2-O2': 1.5 }, lp: { pr: 0, s1: 1, s2: 1, o2: 0.6 },
      text: '电子到了，质子没有跟上：左边的配合物带 +3 电荷，配位水成了强酸；右边只带 +1 电荷，O 成了强碱。两边都处在不舒服的状态，能量很高。', orb: '右边 O 的孤对电子与 O–H 的 σ* 同相重叠。',
    },
    { title: '过渡态 2：质子跟上', ts: true, ep: 0.65, pos: S[4], q: { Ru1: '3+', Ru2: '3+', O1: 'δ−', O2: 'δ−' }, arrows: ['p', 'l'], orbs: ['pt'], bonds: { 'O1-H': 0.5, 'O2-H': 0.5, 'Ru2-O2': 1.25 }, lp: { oh: 0.5, wh: 0.5, o2: 0.8 }, text: '酸碱性相差很大，质子转移几乎没有能垒。', orb: 'O–H 的电子对留给左边的 O。' },
    pair, apart,
  ],
  profile: {
    points: [R0, { id: 'TE', x: 0.3, E: 0.94, type: 'TS', label: '电子转移‡' }, { id: 'I', x: 0.5, E: 0.86, type: 'I', label: 'Ru(III)–OH₂ + Ru(III)–O' }, { id: 'TS', x: 0.65, E: 0.89, type: 'TS', label: '质子转移‡' }, P0],
  },
};

const rx: Reaction = {
  id: 'pcet',
  module: 'electron-transfer',
  equation: '[Ru(bpy)₂(py)(OH₂)]²⁺ + [Ru(bpy)₂(py)(O)]²⁺ → 2[Ru(bpy)₂(py)(OH)]²⁺',
  netCharge: 4,
  view: { target: [0, 0, 0], dir: [0.1, 0.12, 1], dist: 17 },
  atoms: [{ id: 'Ru1', el: 'Ru' }, { id: 'Ru2', el: 'Ru' }, { id: 'O1', el: 'O' }, { id: 'O2', el: 'O' }, { id: 'H', el: 'H' }, { id: 'Hw', el: 'H' }, ...lig('a'), ...lig('b')],
  bonds: [{ a: 'Ru1', b: 'O1', o: 1, dative: 'O1' }, { a: 'Ru2', b: 'O2', o: 2, dative: 'O2' }, { a: 'O1', b: 'H', o: 1 }, { a: 'O1', b: 'Hw', o: 1 }, { a: 'O2', b: 'H', o: 0 }, ...ligB('a', 'Ru1'), ...ligB('b', 'Ru2')],
  centers: { oxo: ['O2'] },
  lps, orbitals, arrows,
  spectators: [...lig('a'), ...lig('b')].map((x) => x.id),
  simplified: '联吡啶（bpy）只画配位的部分 HN=CH–CH=NH，吡啶（py）画成 HN=CH₂。溶剂水没有画出。',
  fields: [['Ru1', 'O1', 'a'], ['Ru2', 'O2', 'b']].map(([metal, O, s]) => ({ metal, z: O, x: `${s}q2`, ligands: [...donors(s).map((a) => ({ a, s: 1, r0: 2.06 })), { a: O, s: 0.8, p: 0.12, r0: 2.1 }] })),
  keyframes: [
    start,
    {
      title: '氢键把两个配合物连起来', ep: 0.2, pos: F[1], q: q0, metals: { Ru1: ru2, Ru2: ru4 }, arrows: ['e', 'p', 'l'], orbs: ['pt', 'et'],
      text: '左边配位水的一个 H 与右边的 O 形成氢键。质子要走的路很短，约 0.7 Å；电子的路长得多，但电子很轻，可以隧穿过去。',
      orb: '两组轨道同时起作用。质子：右边 O 的孤对电子与 O–H 的 σ* 同相重叠。电子：从左边 Ru 的 t₂g 轨道转到右边 Ru=O 的 π* 轨道。',
    },
    {
      title: '过渡态：质子与电子同时转移', ts: true, ep: 0.5, pos: F[2], q: { Ru1: 'δ+', Ru2: 'δ+', O1: 'δ−', O2: 'δ−' }, arrows: ['e', 'p', 'l'], orbs: ['pt', 'et'], bonds: { 'O1-H': 0.5, 'O2-H': 0.5, 'Ru2-O2': 1.5 }, lp: { pr: 0.5, s1: 0.5, s2: 0.5, oh: 0.5, wh: 0.5, o2: 0.7 },
      text: 'H⁺ 在两个 O 的中间，电子同时离开左边的 Ru。它们来自不同的轨道，到达不同的原子，所以不是一个氢原子整个搬过去；这样的过程叫协同的质子耦合电子转移。', orb: '质子带正电荷，电子带负电荷，一起移动时电荷互相抵消。',
    },
    pair, apart,
  ],
  profile: { points: [R0, { id: 'TS', x: 0.5, E: 0.76, type: 'TS', label: '协同‡' }, P0] },
  variantFactor: 'way',
  variants: { step },
  factors: [
    {
      id: 'way', label: '协同还是分步',
      options: [
        { label: '协同', text: '一步完成，不经过电荷分离的高能中间体。实验支持这个体系走协同途径。' },
        { label: '先电子、后质子', variant: 'step', text: '中间体的能量高，能垒因此更高。先质子、后电子也有同样的问题：会生成 Ru(II)–OH⁻ 与 Ru(IV)–OH⁺。' },
      ],
    },
    {
      id: 'iso', label: '溶剂',
      options: [
        { label: 'H₂O', text: '可交换的 O–H 中是普通的 H。' },
        { label: 'D₂O', dE: { TS: 0.07 }, text: '配位水变成 O–D，反应慢得多：k(H₂O)/k(D₂O) = 16.1。这样大的同位素效应说明，决速步中确实有 O–H 键断开，也提示质子可能以隧穿的方式转移。' },
      ],
    },
    {
      id: 'lig', label: '左边 Ru(II) 上的配体',
      options: [
        { label: '水', text: '能给出质子，电子与质子可以一起走。' },
        { label: '乙腈（不能给出质子）', dE: { TS: 0.16, P: 0.3 }, text: '没有质子可转移，只能单独转移电子，要付出电荷分离的代价，反应变得困难。图中的升高只是示意。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：协同与分步的界限并不总是清楚；这个体系的结论主要来自很大的同位素效应和分步中间体的能量估计。所引论文只读到题录（待核实）。',
    'Ru 上的黑点只画出要转移的电子：转移前是 Ru(II) 的一对 t₂g 电子，转移后两个 Ru(III) 各有一个未成对电子。Ru(IV) 原有的两个未成对电子没有画，见“金属与 d 轨道”图。',
    '两个配合物之间氢键的几何和 O⋯O 距离是示意；键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
