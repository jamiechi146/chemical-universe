import type { Reaction, Vec3 } from '../../../engine/types.ts';
import { vmul } from '../../../engine/geom.ts';
import { lp3 } from '../../organic/helpers.ts';
import { attack, attackAtoms, attackBonds, attackLps, crown, protonArrows, protonOrbs, type Pos } from '../helpers.ts';

/*
 * SiCl4 + 2 H2O → Cl3Si–OH + H3O+ + Cl−. Si at the origin, water enters along +x, Cl1 (−x) leaves: inversion through a
 * trigonal bipyramid. th = angle of the three equatorial Cl from +x (70.5 → 90 → 109.5).
 * Lengths (Å): Si–Cl 2.02 (axial 2.2), Si–O 1.95 (H2O adduct) → 1.63 (silanol).
 */
interface G { ox: number; h: number; w: number; th: number; r: number; c1: number }
const EQ = ['Cl2', 'Cl3', 'Cl4'];
const frame = (g: G): Pos => ({ Si: [0, 0, 0], ...attack(g.ox, g.h, g.w), Cl1: [-g.c1, 0, 0], ...Object.fromEntries(crown(3, g.th, 0).map((d, i) => [EQ[i], vmul(d, g.r)])) });
const F: Pos[] = [
  frame({ ox: 3.4, h: 0.97, w: 2.8, th: 70.5, r: 2.02, c1: 2.02 }),
  frame({ ox: 2.45, h: 0.98, w: 2.75, th: 82, r: 2.04, c1: 2.08 }),
  frame({ ox: 1.98, h: 1.01, w: 2.62, th: 89, r: 2.07, c1: 2.17 }),
  frame({ ox: 1.88, h: 1.21, w: 2.42, th: 90, r: 2.08, c1: 2.2 }),
  frame({ ox: 1.74, h: 1.68, w: 2.67, th: 91, r: 2.09, c1: 2.26 }),
  frame({ ox: 1.68, h: 1.75, w: 2.74, th: 99, r: 2.06, c1: 2.8 }),
  frame({ ox: 1.63, h: 1.85, w: 2.83, th: 109, r: 2.02, c1: 3.9 }),
];
const Y: Vec3 = [0, 1, 0];

const rx: Reaction = {
  id: 'silicon-hydrolysis',
  module: 'main-group-substitution',
  equation: 'SiCl₄ + 2H₂O → Cl₃Si–OH + H₃O⁺ + Cl⁻（再重复三次，得到 Si(OH)₄）',
  netCharge: 0,
  view: { target: [0.6, -0.2, 0], dir: [0.3, 0.25, 1], dist: 12 },
  atoms: [{ id: 'Si', el: 'Si' }, { id: 'Cl1', el: 'Cl' }, ...EQ.map((id) => ({ id, el: 'Cl' })), ...attackAtoms],
  bonds: [...['Cl1', ...EQ].map((c) => ({ a: 'Si', b: c, o: 1 })), ...attackBonds('Si')],
  lps: [...['Cl1', ...EQ].flatMap((c) => lp3(c, 'Si', Y)), { id: 'c1', atom: 'Cl1', toward: 'Si', on: 0 }, ...attackLps('Si')],
  special: [{ kind: '3c4e', atoms: ['O', 'Si', 'Cl1'] }],
  orbitals: [
    {
      id: 'sn', lobes: [
        { at: 'O', toward: 'Si', len: 1.35, w: 0.85, ph: 1 },
        { at: 'Si', dir: [1, 0, 0], len: 1.4, w: 1.0, ph: 1 }, { at: 'Si', dir: [-1, 0, 0], len: 0.7, w: 0.55, ph: -1 },
        { at: 'Cl1', toward: 'Si', len: 0.8, w: 0.55, ph: 1 }, { at: 'Cl1', away: 'Si', len: 1.0, w: 0.65, ph: -1 },
      ], nodes: [{ between: ['Si', 'Cl1'], r: 0.7 }],
    },
    { id: 'pt', lobes: protonOrbs('O', 'A', 'W', 0.85), nodes: [{ between: ['O', 'A'], r: 0.5 }] },
  ],
  arrows: [
    { id: 'add', from: { lp: 'o1' }, to: { atom: 'Si' }, side: Y, bend: 0.8 },
    ...protonArrows('O', 'A', 'W', 'W1', [1, 0.4, 0]),
    { id: 'lv', from: { bond: ['Si', 'Cl1'] }, to: { atom: 'Cl1' }, side: Y },
  ],
  keyframes: [
    {
      title: '反应物：SiCl₄ 与水', ep: 0, pos: F[0], q: { Si: 'δ+' }, arrows: ['add'], orbs: ['sn'],
      text: 'Si 比 C 大，Si–Cl 键也更长，四个 Cl 之间留有空隙，水的氧可以靠近 Si。Cl 又拉走电子，使 Si 带较多的部分正电荷。',
      orb: '水的孤对电子（HOMO）从 Cl 的背面与 Si–Cl 的 σ*（LUMO）同相重叠。σ* 能量低，而且在 Si 一侧的瓣很大，所以容易接受电子。',
    },
    {
      title: '过渡态 1：水从背面靠近', ts: true, ep: 0.12, pos: F[1], q: { O: 'δ+', Si: 'δ−' }, arrows: ['add'], orbs: ['sn'], bonds: { 'Si-O': 0.4 }, lp: { o1: 0.6 },
      text: '另外三个 Cl 向后翻，给水让出位置。这时 Si–Cl 键还没有断。', orb: '电子从 O 流进 σ*，对面的 Si–Cl 键开始变长。',
    },
    {
      title: '五配位中间体 Cl₄Si–OH₂', ep: 0.3, pos: F[2], q: { Si: '−', O: '+' }, arrows: ['WA', 'OA'], orbs: ['pt'], bonds: { 'Si-O': 1 }, lp: { o1: 0 },
      text: '三角双锥：O 和一个 Cl 在轴向，另外三个 Cl 在赤道面上。C 太小，这种五配位只能是一闪而过的过渡态；Si 足够大，可以是真正的中间体。',
      orb: '轴向的 O–Si–Cl 是三中心四电子键：三个原子共用两对电子，所以轴向的键比赤道的键长、也弱。O–H 的 σ* 此时接受第二个水的孤对电子。',
    },
    {
      title: '过渡态 2：质子转移', ts: true, ep: 0.44, pos: F[3], q: { Si: '−', O: 'δ+', W: 'δ+' }, arrows: ['WA', 'OA'], orbs: ['pt'], bonds: { 'O-A': 0.5, 'W-A': 0.5 }, lp: { o3: 0.5, W1: 0.5 },
      text: '第二个水分子作碱，接走质子。', orb: 'O–H 的电子对留给 O，O 给 Si 的电子更多。',
    },
    {
      title: '五配位阴离子 [Cl₄Si–OH]⁻', ep: 0.58, pos: F[4], q: { Si: '−', W: '+' }, arrows: ['lv'], bonds: { 'O-A': 0, 'W-A': 1 }, lp: { o3: 1, W1: 0 },
      text: 'OH 的给电子能力比 H₂O 强，把对面的 Cl 往外推。',
    },
    {
      title: '过渡态 3：Cl⁻ 离开', ts: true, ep: 0.76, pos: F[5], q: { Si: 'δ−', Cl1: 'δ−', W: '+' }, arrows: ['lv'], bonds: { 'Si-Cl1': 0.4 }, lp: { c1: 0.6 },
      text: '轴向的 Cl 带着电子对离开，其余三个 Cl 像雨伞一样翻过去，构型翻转。',
    },
    {
      title: '产物：Cl₃Si–OH、H₃O⁺ 与 Cl⁻', ep: 1, pos: F[6], q: { Cl1: '−', W: '+' }, bonds: { 'Si-Cl1': 0 }, lp: { c1: 1 },
      text: '一个 Cl 换成 OH，再重复三次得到 Si(OH)₄，它随后缩合成二氧化硅凝胶。Si–O 键比 Si–Cl 键强得多，所以反应放热、进行到底。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.62, type: 'R', label: 'SiCl₄ + H₂O' }, { id: 'TS1', x: 0.12, E: 0.76, type: 'TS', label: '进攻‡' },
      { id: 'I1', x: 0.3, E: 0.64, type: 'I', label: '五配位' }, { id: 'TS2', x: 0.44, E: 0.7, type: 'TS', label: '质子转移‡' },
      { id: 'I2', x: 0.58, E: 0.42, type: 'I', label: '[Cl₄SiOH]⁻' }, { id: 'TS3', x: 0.76, E: 0.54, type: 'TS', label: '失 Cl⁻‡' },
      { id: 'P', x: 1, E: 0.12, type: 'P', label: 'Cl₃SiOH' },
    ],
  },
  factors: [
    {
      id: 'c', label: '中心原子',
      options: [
        { label: 'SiCl₄', text: 'Si 半径大，能容纳五配位，σ* 能量低，遇水立刻反应。' },
        { label: 'CCl₄', dE: { TS1: 0.3, I1: 0.42, TS2: 0.42, I2: 0.5, TS3: 0.4 }, text: '总反应同样放热，但 C 太小，四个 Cl 把它包得严严实实，水进不去；C 也不能容纳五配位的中间体。能垒太高，所以 CCl₄ 与水长期共存也不反应：这是动力学原因，不是热力学原因。' },
      ],
    },
    {
      id: 'x', label: '离去基团',
      options: [
        { label: 'Cl', text: 'Cl⁻ 稳定，容易离开。' },
        { label: '烷氧基 OR', dE: { TS1: 0.1, I2: 0.04, TS3: 0.18, P: 0.32 }, jump: 'silicate-condensation', text: 'OR 不易离开，水解慢得多，要加酸或碱催化。溶胶–凝胶法正是利用这一点来控制反应速度。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：五配位物种究竟是中间体还是过渡态，取决于取代基、亲核试剂和有没有别的水分子参与；第一步由中性的水进攻时，五配位加合物可能很浅，甚至不存在（待核实）。',
    '计算研究表明，多个水分子成簇时反应更容易；图中只画两个水分子。',
    '早期教材用“Si 有空的 3d 轨道”解释五配位；现在一般认为 3d 轨道参与很少，主要靠 Si–Cl 的 σ* 和较大的半径。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
