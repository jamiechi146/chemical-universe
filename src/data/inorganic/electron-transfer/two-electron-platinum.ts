import type { MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { bound, dz2, hal3, ligAtoms, ligBonds, ligIds, type Pos } from '../helpers.ts';

/*
 * trans-[Pt(NH3)4Cl2]2+ (PtA) + [*Pt(NH3)4]2+ (PtB) + Cl−, two-electron inner-sphere transfer through a chloride bridge.
 * Everything lies on the x axis: Clx – PtB – Clb – PtA – Clt.
 *   1  Clx adds to the free axial site of Pt(II)      2  the pair in d(z²) of PtB goes to PtA, Clb moves from PtA to PtB
 *   3  Clt leaves the new Pt(II) (mirror image of step 1; the reaction is degenerate)
 * Ionic counting: every Pt–ligand bond is dative, Cl keeps −1. Lengths (Å): Pt(IV)–Cl 2.31, Pt–N 2.05, axial Cl on Pt(II) 2.6–2.75.
 */
const q = Math.SQRT1_2;
const X: Vec3 = [1, 0, 0];
const MX: Vec3 = [-1, 0, 0];
const EA: Vec3[] = [[0, q, q], [0, q, -q], [0, -q, -q], [0, -q, q]];
const EB: Vec3[] = [[0, 1, 0], [0, 0, 1], [0, -1, 0], [0, 0, -1]];
const LA = ['A1', 'A2', 'A3', 'A4'];
const LB = ['B1', 'B2', 'B3', 'B4'];
const f = (x: Vec3, b: number, br: number, a: number, t: Vec3): Pos => {
  const PtA: Vec3 = [a, 0, 0];
  const PtB: Vec3 = [b, 0, 0];
  const p: Pos = { PtA, PtB, Clx: x, Clb: [br, 0, 0], Clt: t };
  EA.forEach((d, i) => Object.assign(p, bound(LA[i], 'NH3', PtA, d, 2.05, 30 * i)));
  EB.forEach((d, i) => Object.assign(p, bound(LB[i], 'NH3', PtB, d, 2.05, 30 * i)));
  return p;
};
const F: Pos[] = [
  f([-6.3, 1.7, 0], -3.2, 1.09, 3.4, [5.71, 0, 0]),
  f([-6.25, 0.5, 0], -3.2, 1.09, 3.4, [5.71, 0, 0]),
  f([-5.95, 0, 0], -3.2, 1.09, 3.4, [5.71, 0, 0]),
  f([-4.95, 0, 0], -2.35, 0.55, 2.9, [5.22, 0, 0]),
  f([-5.0, 0, 0], -2.55, 0, 2.55, [5.0, 0, 0]),
  f([-5.22, 0, 0], -2.9, -0.55, 2.35, [4.95, 0, 0]),
  f([-5.71, 0, 0], -3.4, -1.09, 3.2, [6.25, 0.5, 0]),
  f([-5.71, 0, 0], -3.4, -1.09, 3.2, [6.3, 1.7, 0]),
];
const sq: MetalState = { ox: 2, d: 8, ve: 16, unpaired: 0, why: '平面四方形 d⁸，垂直于平面的轨道空着，16 电子就很稳定' };
const five: MetalState = { ox: 2, d: 8, ve: 18, unpaired: 0 };
const oct: MetalState = { ox: 4, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const before = { PtA: '4+', PtB: '2+', Clx: '−', Clb: '−', Clt: '−' };
const after = { PtA: '2+', PtB: '4+', Clx: '−', Clb: '−', Clt: '−' };
const lig = (r: string[]) => r.map((a) => ({ a, s: 1, r0: 2.05 }));

const rx: Reaction = {
  id: 'two-electron-platinum',
  module: 'electron-transfer',
  equation: 'trans-[Pt(NH₃)₄Cl₂]²⁺ + [*Pt(NH₃)₄]²⁺ ⇌ [Pt(NH₃)₄]²⁺ + trans-[*Pt(NH₃)₄Cl₂]²⁺（Cl⁻ 催化）',
  netCharge: 3,
  view: { target: [0, 0, 0], dir: [0.15, 0.3, 1], dist: 17 },
  atoms: [
    { id: 'PtA', el: 'Pt' }, { id: 'PtB', el: 'Pt', lab: '*Pt' }, { id: 'Clx', el: 'Cl' }, { id: 'Clb', el: 'Cl' }, { id: 'Clt', el: 'Cl' },
    ...[...LA, ...LB].flatMap((n) => ligAtoms(n, 'NH3')),
  ],
  bonds: [
    { a: 'PtB', b: 'Clx', o: 0, dative: 'Clx' }, { a: 'PtB', b: 'Clb', o: 0, dative: 'Clb' }, { a: 'PtA', b: 'Clb', o: 1, dative: 'Clb' }, { a: 'PtA', b: 'Clt', o: 1, dative: 'Clt' },
    ...LA.flatMap((n) => [{ a: 'PtA', b: n, o: 1, dative: n }, ...ligBonds(n, 'NH3')]),
    ...LB.flatMap((n) => [{ a: 'PtB', b: n, o: 1, dative: n }, ...ligBonds(n, 'NH3')]),
  ],
  lps: [
    ...hal3('Clx', 'PtB'), { id: 'x0', atom: 'Clx', toward: 'PtB' }, ...hal3('Clt', 'PtA'), { id: 't0', atom: 'Clt', toward: 'PtA', on: 0 },
    { id: 'bB', atom: 'Clb', toward: 'PtB' }, { id: 'bA', atom: 'Clb', toward: 'PtA', on: 0 }, { id: 'c1', atom: 'Clb', dir: [0, 1, 0.3] }, { id: 'c2', atom: 'Clb', dir: [0, -1, 0.3] },
    { id: 'dB', atom: 'PtB', toward: 'Clb' }, { id: 'dA', atom: 'PtA', toward: 'Clb', on: 0 },
  ],
  spectators: [...LA, ...LB].flatMap((n) => ligIds(n, 'NH3')),
  simplified: 'Pt(II) 有 8 个 d 电子，图中只画出要转移的那一对（在 d(z²) 里）；溶剂水没有画出。',
  fields: [
    { metal: 'PtB', z: 'Clb', x: 'B1', ligands: [...lig(LB), { a: 'Clx', s: 0.65, p: 0.12, r0: 2.31 }, { a: 'Clb', s: 0.65, p: 0.12, r0: 2.31 }] },
    { metal: 'PtA', z: 'Clb', x: 'A1', ligands: [...lig(LA), { a: 'Clt', s: 0.65, p: 0.12, r0: 2.31 }, { a: 'Clb', s: 0.65, p: 0.12, r0: 2.31 }] },
  ],
  orbitals: [
    {
      id: 'ax',
      lobes: [{ at: 'Clx', toward: 'PtB', len: 1.3, w: 0.85, ph: 1 }, { at: 'PtB', toward: 'Clx', len: 1.25, w: 0.8, ph: 1 }, { at: 'PtB', away: 'Clx', len: 1.25, w: 0.8, ph: -1 }],
    },
    {
      id: 'et', nodes: [{ between: ['Clb', 'PtA'], r: 0.8 }],
      lobes: [...dz2('PtB', X, 1), { at: 'Clb', toward: 'PtB', len: 1.05, w: 0.72, ph: 1 }, { at: 'Clb', toward: 'PtA', len: 0.85, w: 0.6, ph: -1 }, ...dz2('PtA', MX, 1)],
    },
  ],
  arrows: [
    { id: 'add', from: { lp: 'x0' }, to: { atom: 'PtB' }, side: [0, 1, 0] },
    { id: 'e1', from: { lp: 'dB' }, to: { atom: 'Clb' }, side: [0, 1, 0], bend: 1.1 }, { id: 'e2', from: { bond: ['Clb', 'PtA'] }, to: { atom: 'PtA' }, side: [0, 1, 0], bend: 1.1 },
    { id: 'go', from: { bond: ['PtA', 'Clt'] }, to: { atom: 'Clt' }, side: [0, 1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：Pt(IV)、Pt(II) 与 Cl⁻', ep: 0, pos: F[0], q: before, metals: { PtA: oct, PtB: sq }, arrows: ['add'], orbs: ['ax'],
      text: '右边是八面体的 Pt(IV)，低自旋 d⁶，自己几乎不交换配体。左边是平面四方形的 *Pt(II)，d⁸，平面的两侧空着。* 是同位素标记，用来分辨两个 Pt。',
      orb: 'Cl⁻ 的孤对电子与 *Pt(II) 上垂直于平面的空 6p 轨道同相重叠。',
    },
    {
      title: '过渡态 1：Cl⁻ 靠近 *Pt(II)', ts: true, ep: 0.14, pos: F[1], q: before, arrows: ['add'], orbs: ['ax'], bonds: { 'PtB-Clx': 0.4 }, lp: { x0: 0.6 },
      text: '溶液中游离的 Cl⁻ 从平面的一侧接上去，能垒很低。', orb: 'Cl⁻ 的电子对进入空轨道。',
    },
    {
      title: '五配位的 [*Pt(NH₃)₄Cl]⁺', ep: 0.28, pos: F[2], q: before, metals: { PtA: oct, PtB: five }, bonds: { 'PtB-Clx': 1 }, lp: { x0: 0 },
      text: '这个 Cl⁻ 结合得很松，键比正常的 Pt–Cl 键长得多。它有两个作用：把 *Pt 上 d(z²) 的电子推高，使它们更容易给出；*Pt 变成 Pt(IV) 以后，第六个配位点已经有了配体。',
    },
    {
      title: '前体：Pt(IV) 上的 Cl 对着 *Pt(II)', ep: 0.4, pos: F[3], q: before, metals: { PtA: oct, PtB: five }, arrows: ['e1', 'e2'], orbs: ['et'],
      text: 'Pt(IV) 上的一个 Cl 靠近 *Pt(II) 的另一侧，五个原子排成一条直线：Cl–*Pt⋯Cl–Pt–Cl。',
      orb: '*Pt(II) 的 d(z²) 有一对电子（HOMO），与 Pt(IV)–Cl 的 σ*（LUMO）在 Cl 一侧同相重叠。两个轨道都沿着桥的方向，所以一次可以送过去两个电子。',
    },
    {
      title: '过渡态 2：Cl 在正中间，两个电子转移', ts: true, ep: 0.52, pos: F[4], q: { PtA: 'δ+', PtB: 'δ+', Clx: '−', Clb: '−', Clt: '−' }, arrows: ['e1', 'e2'], orbs: ['et'],
      bonds: { 'PtB-Clb': 0.5, 'PtA-Clb': 0.5, 'PtA-Clt': 0.8, 'PtB-Clx': 0.9 }, lp: { dB: 0.5, dA: 0.5, bB: 0.5, bA: 0.5 },
      text: '桥上的 Cl 到两个 Pt 的距离相等，左右完全对称，两个 Pt 都接近 +3 价。一对电子从 *Pt 移向 Pt，Cl 从 Pt 移向 *Pt。', orb: '电子流进 Pt–Cl 的 σ*，原来的 Pt–Cl 键断开，同时形成新的 *Pt–Cl 键。',
    },
    {
      title: '价态互换：*Pt(IV) 与五配位的 Pt(II)', ep: 0.64, pos: F[5], q: after, metals: { PtA: five, PtB: oct }, bonds: { 'PtB-Clb': 1, 'PtA-Clb': 0, 'PtA-Clt': 1, 'PtB-Clx': 1 }, lp: { dB: 0, dA: 1, bB: 0, bA: 1 },
      text: '左边变成八面体的 Pt(IV)，它的两个 Cl 一个来自溶液，一个来自对方。右边变成 Pt(II)，剩下的那个 Cl 结合变松。',
    },
    {
      title: '过渡态 3：Cl⁻ 离开', ts: true, ep: 0.8, pos: F[6], q: after, arrows: ['go'], bonds: { 'PtA-Clt': 0.4 }, lp: { t0: 0.6 },
      text: '这一步正好是第一步倒过来。',
    },
    {
      title: '产物：两个 Pt 互换了价态和配体', ep: 1, pos: F[7], q: after, metals: { PtA: sq, PtB: oct }, bonds: { 'PtA-Clt': 0 }, lp: { t0: 1 },
      text: '放出一个 Cl⁻，数目没有减少，所以 Cl⁻ 是催化剂。不带标记时，产物与反应物完全相同；用同位素标记 Pt 或 Cl，才能看出反应发生过。借助这条路，惰性的 Pt(IV) 也能较快地更换配体。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.35, type: 'R', label: 'Pt(IV) + *Pt(II) + Cl⁻' }, { id: 'TS1', x: 0.14, E: 0.5, type: 'TS', label: '加 Cl⁻‡' }, { id: 'I1', x: 0.28, E: 0.43, type: 'I', label: '五配位 *Pt(II)' },
      { id: 'TS2', x: 0.52, E: 0.85, type: 'TS', label: '双电子转移‡' }, { id: 'I2', x: 0.64, E: 0.43, type: 'I', label: '五配位 Pt(II)' }, { id: 'TS3', x: 0.8, E: 0.5, type: 'TS', label: '失 Cl⁻‡' }, { id: 'P', x: 1, E: 0.35, type: 'P', label: 'Pt(II) + *Pt(IV) + Cl⁻' },
    ],
  },
  factors: [
    {
      id: 'cl', label: '溶液中的 Cl⁻',
      options: [
        { label: '有', text: '速率与 [Pt(IV)]、[Pt(II)]、[Cl⁻] 都成正比，说明过渡态里三者各有一个。' },
        { label: '没有', dE: { TS1: 0.1, I1: 0.1, TS2: 0.13, I2: 0.1, TS3: 0.1 }, text: '*Pt(II) 的另一侧只能由水占据。水给电子的能力弱，d(z²) 的电子推不高，反应慢得多。图中抬高的部分只是示意。' },
      ],
    },
    {
      id: 'x', label: '桥联的卤离子',
      options: [
        { label: 'Cl⁻', text: '能同时连两个 Pt，电子可以通过。' },
        { label: 'Br⁻ 或 I⁻', dE: { TS2: -0.08 }, text: '更大、更容易极化，Pt(IV)–X 的 σ* 能量也更低，电子转移更快。' },
        { label: 'NH₃（没有卤离子）', dE: { TS2: 0.15 }, text: 'NH₃ 唯一的孤对电子已经给了 Pt，不能搭桥，这条路走不通。' },
      ],
    },
    {
      id: 'n', label: '一次转移几个电子',
      options: [
        { label: '两个：Pt(II)/Pt(IV)', text: 'Pt(III) 不稳定，两个电子一起走，不经过 Pt(III)。配体同时跟着转移。' },
        { label: '一个：Cr(II)/Co(III)', jump: 'inner-sphere', text: '同样是配体搭桥，但两种金属相邻的价态只差 1，每次只转移一个电子。' },
      ],
    },
  ],
  caveats: [
    '速率方程和卤离子的快慢顺序是这类反应的通常说法，没有读到原始论文全文（待核实）。',
    '图中把第一步的五配位配合物画成中间体；它的寿命和键长没有对照实验（待核实）。',
    '弯箭头把 Pt–Cl 键的电子对画成留给 Pt，Cl 像 Cl⁺ 那样转移；按离子法计数，也可以说 Cl⁻ 从一个 Pt 转到另一个 Pt，同时有两个电子反向转移。两种说法结果相同。',
    '键长取典型值，d 轨道能级和轨道形状都是定性示意。能级没有计入 6s 与 5d(z²) 的混合。',
  ],
};
export default rx;
