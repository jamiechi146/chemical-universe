import type { Reaction, Vec3 } from '../../../engine/types.ts';
import { hal3, halSpec, sigmaStar, type Pos } from '../helpers.ts';

/*
 * Cl2 + 2 Br− → Br2 + 2 Cl− in two halogen transfers, each through a trihalide with a three-centre four-electron bond:
 *   Br1− + Cl1–Cl2 → [Br1–Cl1–Cl2]− → Br1–Cl1 + Cl2−   and   Br2− + Br1–Cl1 → [Br2–Br1–Cl1]− → Br2–Br1 + Cl1−
 * Everything reacts on the x axis (order Br2, Br1, Cl1, Cl2). Lengths (Å): Cl–Cl 1.99, Br–Cl 2.14, Br–Br 2.28.
 */
const f = (b2: Vec3, b1: number, c1: number, c2: Vec3): Pos => ({ Br2: b2, Br1: [b1, 0, 0], Cl1: [c1, 0, 0], Cl2: c2 });
const F: Pos[] = [
  f([-5.2, 2.6, 0], -3.4, 0, [1.99, 0, 0]),
  f([-5.2, 2.5, 0], -2.8, 0, [2.07, 0, 0]),
  f([-5.2, 2.4, 0], -2.42, 0, [2.36, 0, 0]),
  f([-5.3, 2.2, 0], -2.22, 0, [3.0, 0, 0]),
  f([-5.6, 1.2, 0], -2.14, 0, [4.2, -1.3, 0]),
  f([-5.2, 0, 0], -2.2, 0, [4.5, -1.7, 0]),
  f([-4.86, 0, 0], -2.3, 0.12, [4.7, -1.9, 0]),
  f([-4.75, 0, 0], -2.38, 0.75, [4.8, -2.0, 0]),
  f([-4.7, 0, 0], -2.42, 1.7, [4.9, -2.1, 0]),
];

const rx: Reaction = {
  id: 'halogen-displacement',
  module: 'main-group-redox',
  equation: 'Cl₂ + 2Br⁻ → Br₂ + 2Cl⁻',
  netCharge: -2,
  view: { target: [0, 0, 0], dir: [0.15, 0.35, 1], dist: 12 },
  atoms: [{ id: 'Cl1', el: 'Cl' }, { id: 'Cl2', el: 'Cl' }, { id: 'Br1', el: 'Br' }, { id: 'Br2', el: 'Br' }],
  bonds: [{ a: 'Cl1', b: 'Cl2', o: 1 }, { a: 'Br1', b: 'Cl1', o: 0 }, { a: 'Br2', b: 'Br1', o: 0 }],
  lps: [
    ...hal3('Cl1', 'Cl2'), { id: 'c1', atom: 'Cl1', toward: 'Br1', on: 0 }, ...hal3('Cl2', 'Cl1'), { id: 'c2', atom: 'Cl2', toward: 'Cl1', on: 0 },
    ...hal3('Br1', 'Cl1'), { id: 'b1', atom: 'Br1', toward: 'Cl1' }, ...hal3('Br2', 'Br1'), { id: 'b2', atom: 'Br2', toward: 'Br1' },
  ],
  special: [{ kind: '3c4e', atoms: ['Br1', 'Cl1', 'Cl2'] }, { kind: '3c4e', atoms: ['Br2', 'Br1', 'Cl1'] }],
  orbitals: [sigmaStar('s1', 'Br1', 'Cl1', 'Cl2'), sigmaStar('s2', 'Br2', 'Br1', 'Cl1')],
  arrows: [
    { id: 'a1', from: { lp: 'b1' }, to: { atom: 'Cl1' }, side: [0, 1, 0] }, { id: 'l1', from: { bond: ['Cl1', 'Cl2'] }, to: { atom: 'Cl2' }, side: [0, 1, 0] },
    { id: 'a2', from: { lp: 'b2' }, to: { atom: 'Br1' }, side: [0, 1, 0] }, { id: 'l2', from: { bond: ['Br1', 'Cl1'] }, to: { atom: 'Cl1' }, side: [0, 1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：Cl₂ 与两个 Br⁻', ep: 0, pos: F[0], q: { Br1: '−', Br2: '−' }, arrows: ['a1'], orbs: ['s1'],
      text: 'Br⁻ 不是直接把一个电子交给 Cl₂，而是用一对电子去进攻 Cl。每转移一次卤素原子，就相当于转移了两个电子。',
      orb: 'Br⁻ 的孤对电子（HOMO）沿 Cl–Cl 键的延长线，与 Cl₂ 的 σ*（LUMO）同相重叠。Cl₂ 的 σ* 能量低，所以 Cl₂ 是强氧化剂。',
    },
    {
      title: '过渡态 1：Br⁻ 靠近 Cl₂', ts: true, ep: 0.1, pos: F[1], q: { Br1: 'δ−', Cl2: 'δ−', Br2: '−' }, arrows: ['a1'], orbs: ['s1'], bonds: { 'Br1-Cl1': 0.4 }, lp: { b1: 0.6 }, lpSpec: halSpec('Cl1', 'Cl2', 82),
      text: '没有键必须先断，能垒很低，主要是两个粒子相遇、挤开水分子。', orb: '电子流进 σ*，Cl–Cl 键开始变长。',
    },
    {
      title: '中间体 [Br–Cl–Cl]⁻', ep: 0.25, pos: F[2], q: { Cl1: '−', Br2: '−' }, arrows: ['l1'], bonds: { 'Br1-Cl1': 1 }, lp: { b1: 0 }, lpSpec: halSpec('Cl1', 'Cl2', 90),
      text: '三个原子排成直线，共用两对电子，与 I₃⁻ 是同一类粒子。按形式电荷，“−”标在中间；实际上负电荷主要在两端。',
    },
    {
      title: '过渡态 2：Cl⁻ 离开', ts: true, ep: 0.36, pos: F[3], q: { Cl2: 'δ−', Br2: '−' }, arrows: ['l1'], bonds: { 'Cl1-Cl2': 0.4 }, lp: { c2: 0.6 }, lpSpec: halSpec('Cl1', 'Br1', 82),
      text: '另一端的 Cl 带着电子对离开。',
    },
    {
      title: 'BrCl 与 Cl⁻', ep: 0.5, pos: F[4], q: { Cl2: '−', Br2: '−' }, arrows: ['a2'], orbs: ['s2'], bonds: { 'Cl1-Cl2': 0 }, lp: { c2: 1 }, lpSpec: halSpec('Cl1', 'Br1'),
      text: '得到氯化溴 BrCl。Br 的电负性比 Cl 小，BrCl 中 Br 带部分正电荷，所以第二个 Br⁻ 进攻 Br 这一端。',
      orb: '第二个 Br⁻ 的孤对电子与 Br–Cl 的 σ* 同相重叠。σ* 在电负性较小的 Br 上系数更大，进攻点因此是 Br。',
    },
    {
      title: '过渡态 3：第二个 Br⁻ 靠近', ts: true, ep: 0.6, pos: F[5], q: { Cl2: '−', Br2: 'δ−', Cl1: 'δ−' }, arrows: ['a2'], orbs: ['s2'], bonds: { 'Br2-Br1': 0.4 }, lp: { b2: 0.6 }, lpSpec: halSpec('Br1', 'Cl1', 82),
      text: '与第一步相同，只是换成了 BrCl。', orb: '电子流进 Br–Cl 的 σ*。',
    },
    {
      title: '中间体 [Br–Br–Cl]⁻', ep: 0.72, pos: F[6], q: { Cl2: '−', Br1: '−' }, arrows: ['l2'], bonds: { 'Br2-Br1': 1 }, lp: { b2: 0 }, lpSpec: halSpec('Br1', 'Cl1', 90),
      text: '又一个直线形的三卤负离子。',
    },
    {
      title: '过渡态 4：第二个 Cl⁻ 离开', ts: true, ep: 0.84, pos: F[7], q: { Cl2: '−', Cl1: 'δ−' }, arrows: ['l2'], bonds: { 'Br1-Cl1': 0.4 }, lp: { c1: 0.6 }, lpSpec: halSpec('Br1', 'Br2', 82),
      text: 'Cl 带着电子对离开。',
    },
    {
      title: '产物：Br₂ 与两个 Cl⁻', ep: 1, pos: F[8], q: { Cl2: '−', Cl1: '−' }, bonds: { 'Br1-Cl1': 0 }, lp: { c1: 1 }, lpSpec: halSpec('Br1', 'Br2'),
      text: '溶液变成橙黄色。Cl 得到电子的能力比 Br 强，Cl⁻ 的水合又更强，所以反应朝这个方向进行。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.7, type: 'R', label: 'Cl₂ + 2Br⁻' }, { id: 'TS1', x: 0.1, E: 0.78, type: 'TS', label: '‡' }, { id: 'I1', x: 0.25, E: 0.6, type: 'I', label: '[BrClCl]⁻' },
      { id: 'TS2', x: 0.36, E: 0.67, type: 'TS', label: '‡' }, { id: 'I2', x: 0.5, E: 0.46, type: 'I', label: 'BrCl' }, { id: 'TS3', x: 0.6, E: 0.54, type: 'TS', label: '‡' },
      { id: 'I3', x: 0.72, E: 0.36, type: 'I', label: '[BrBrCl]⁻' }, { id: 'TS4', x: 0.84, E: 0.43, type: 'TS', label: '‡' }, { id: 'P', x: 1, E: 0.22, type: 'P', label: 'Br₂ + 2Cl⁻' },
    ],
  },
  factors: [
    {
      id: 'x2', label: '用哪种卤素去置换',
      options: [
        { label: 'Cl₂ + Br⁻', text: '能进行。氧化性：Cl₂ > Br₂ > I₂，上面的卤素能置换下面的卤离子。' },
        { label: 'I₂ + Br⁻', dE: { I1: 0.1, TS2: 0.2, I2: 0.45, TS3: 0.45, I3: 0.5, TS4: 0.55, P: 0.75 }, jump: 'triiodide', text: '不能进行。I₂ 的氧化性比 Br₂ 弱，反应停在生成三卤负离子的一步，不会放出 Br₂。' },
      ],
    },
    {
      id: 'x', label: '被置换的离子',
      options: [
        { label: 'Br⁻', text: '生成 Br₂，溶液变橙黄色。工业上用 Cl₂ 从海水和卤水中提取溴。' },
        { label: 'I⁻', dE: { TS1: -0.03, I1: -0.05, I2: -0.1, TS3: -0.1, I3: -0.12, TS4: -0.12, P: -0.15 }, text: 'I⁻ 更容易给出电子，反应更快、更彻底，生成 I₂。Cl₂ 过量时，I₂ 会继续被氧化成 IO₃⁻，颜色又褪去。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：水溶液中，Cl₂ 与 HOCl 同时存在，实际的氧化剂可能是其中任何一种；几个中间体的寿命很短，这里按卤素转移的次序画出（待核实）。',
    '溶液中最稳定的混合三卤负离子是 Br 在中间的 [Cl–Br–Cl]⁻；第一步生成的是 Cl 在中间的那一种。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
