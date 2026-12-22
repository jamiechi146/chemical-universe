import type { LpMode, Reaction, Vec3 } from '../../../engine/types.ts';
import { vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { lp3 } from '../../organic/helpers.ts';
import { crown, protonArrows, protonOrbs, water, type Pos } from '../helpers.ts';

/*
 * NCl3 + OH− + H2O → [Cl2N–Cl–OH]− → NHCl2 + HOCl + OH−. The mechanism (attack at chlorine, common intermediate
 * Cl2NClOH−, protonation at nitrogen by a general acid) follows Kumar, Shinness and Margerum, Inorg. Chem. 1987, 26, 3430.
 * N at the origin, Cl1 on +x, OH beyond it on the same line; the water that gives its proton sits above N.
 * Lengths (Å): N–Cl 1.76, O–Cl 1.69 (HOCl).
 */
const UP: Vec3 = crown(1, 108, 0)[0];
interface G { nc: number; co: number; th: number; h: number; w: number }
function frame(g: G): Pos {
  const O: Vec3 = [g.nc + g.co, 0, 0];
  const [a, b] = [crown(1, g.th, 122)[0], crown(1, g.th, 238)[0]];
  const W = vmul(UP, g.w);
  return {
    N: [0, 0, 0], Cl1: [g.nc, 0, 0], Cl2: vmul(a, 1.76), Cl3: vmul(b, 1.76), O, Ho: vfrom(O, vnorm([0.25, -0.75, 0.61]), 0.96),
    ...water('W', W, vmul(UP, 1), 40, [0, 0, 1]), H: vadd(W, vmul(UP, -g.h)),
  };
}
const F: Pos[] = [
  frame({ nc: 1.76, co: 3.1, th: 108, h: 0.98, w: 3.05 }),
  frame({ nc: 1.86, co: 2.3, th: 107, h: 0.98, w: 2.95 }),
  frame({ nc: 2.05, co: 1.98, th: 106, h: 1.0, w: 2.8 }),
  frame({ nc: 2.35, co: 1.8, th: 106, h: 1.25, w: 2.5 }),
  frame({ nc: 3.5, co: 1.69, th: 107, h: 1.95, w: 2.97 }),
];
for (const p of F) { // the water above N: its two own hydrogens are Wa and Wb, the third direction carries H
  const t = water('W', p.W, vmul(UP, -1), 40, [0, 0, 1]);
  p.Wa = t.Wa;
  delete p.Wb;
}
/** three lone pairs of Cl1: tetrahedral at a terminal Cl, in the equatorial plane when it is three-centre bonded */
const cl = (from: string, ang: number): Record<string, LpMode> =>
  Object.fromEntries([0, 120, 240].map((az, i) => [`k${i}`, { away: from, ang, az, hint: [0, 1, 0] as Vec3 }]));
const Y: Vec3 = [0, 1, 0];

const rx: Reaction = {
  id: 'ncl3-hydrolysis',
  module: 'main-group-substitution',
  equation: 'NCl₃ + H₂O → NHCl₂ + HOCl（OH⁻ 催化；逐步得到 NH₃ + 3HOCl）',
  netCharge: -1,
  view: { target: [1.4, 0.4, 0], dir: [0.2, 0.25, 1], dist: 11.5 },
  atoms: [{ id: 'N', el: 'N' }, ...['Cl1', 'Cl2', 'Cl3'].map((id) => ({ id, el: 'Cl' })), { id: 'O', el: 'O' }, { id: 'Ho', el: 'H' }, { id: 'W', el: 'O' }, { id: 'Wa', el: 'H' }, { id: 'H', el: 'H' }],
  bonds: [
    ...['Cl1', 'Cl2', 'Cl3'].map((c) => ({ a: 'N', b: c, o: 1 })), { a: 'Cl1', b: 'O', o: 0 }, { a: 'O', b: 'Ho', o: 1 },
    { a: 'W', b: 'Wa', o: 1 }, { a: 'W', b: 'H', o: 1 }, { a: 'N', b: 'H', o: 0 },
  ],
  lps: [
    { id: 'n', atom: 'N', toward: 'H' }, { id: 'n2', atom: 'N', dir: [1, 0, 0], on: 0 },
    ...[0, 1, 2].map((i) => ({ id: `k${i}`, atom: 'Cl1', away: 'N', ang: 70.5, az: 120 * i, hint: Y })), ...['Cl2', 'Cl3'].flatMap((c) => lp3(c, 'N', Y)),
    { id: 'o1', atom: 'O', toward: 'Cl1' }, { id: 'o2', atom: 'O', tet: ['Cl1', 'Ho'], k: 0 }, { id: 'o3', atom: 'O', tet: ['Cl1', 'Ho'], k: 1 },
    { id: 'w1', atom: 'W', tet: ['H', 'Wa'], k: 0 }, { id: 'w2', atom: 'W', tet: ['H', 'Wa'], k: 1 }, { id: 'w3', atom: 'W', toward: 'H', on: 0 },
  ],
  special: [{ kind: '3c4e', atoms: ['N', 'Cl1', 'O'] }],
  orbitals: [
    {
      id: 'sn', lobes: [
        { at: 'O', toward: 'Cl1', len: 1.25, w: 0.8, ph: 1 }, { at: 'Cl1', dir: [1, 0, 0], len: 1.35, w: 0.9, ph: 1 }, { at: 'Cl1', dir: [-1, 0, 0], len: 0.65, w: 0.5, ph: -1 },
        { at: 'N', toward: 'Cl1', len: 0.7, w: 0.5, ph: 1 }, { at: 'N', away: 'Cl1', len: 0.9, w: 0.6, ph: -1 },
      ], nodes: [{ between: ['N', 'Cl1'], r: 0.7 }],
    },
    { id: 'pt', lobes: protonOrbs('W', 'H', 'N', 0.9), nodes: [{ between: ['W', 'H'], r: 0.5 }] },
  ],
  arrows: [
    { id: 'att', from: { lp: 'o1' }, to: { atom: 'Cl1' }, side: Y, bend: 0.8 },
    ...protonArrows('W', 'H', 'N', 'n', [1, 0.3, 0]),
    { id: 'lv', from: { bond: ['N', 'Cl1'] }, to: { atom: 'N' }, side: [0, -1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：NCl₃、OH⁻ 与水', ep: 0, pos: F[0], q: { O: '−', Cl1: 'δ+' }, arrows: ['att'], orbs: ['sn'],
      text: 'N 的电负性与 Cl 接近，N 上又有孤对电子，所以 N 不缺电子；Cl 反而是可以被进攻的一端。这与 PCl₃ 正好相反。',
      orb: 'OH⁻ 的孤对电子（HOMO）沿 N–Cl 键的延长线，与 N–Cl 的 σ*（LUMO）在 Cl 外侧的大瓣同相重叠。',
    },
    {
      title: '过渡态 1：OH⁻ 进攻 Cl', ts: true, ep: 0.16, pos: F[1], q: { O: 'δ−', Cl1: 'δ−' }, arrows: ['att'], orbs: ['sn'], bonds: { 'Cl1-O': 0.45 }, lp: { o1: 0.55 }, lpSpec: cl('N', 82),
      text: 'O 与 Cl 开始成键，N–Cl 键变长。', orb: '电子流进 N–Cl 的 σ*，N–Cl 键减弱。',
    },
    {
      title: '中间体 [Cl₂N–Cl–OH]⁻', ep: 0.36, pos: F[2], q: { Cl1: '−' }, arrows: ['NH', 'WH', 'lv'], orbs: ['pt'], bonds: { 'Cl1-O': 1 }, lp: { o1: 0 }, lpSpec: cl('N', 90),
      text: 'N–Cl–O 在一条直线上。Cl 是第三周期元素，能容纳这种结构；N 不能，所以水不会去进攻 N。',
      orb: 'N–Cl–O 是三中心四电子键，两条键都偏弱。N 的孤对电子同时与水的 O–H σ* 重叠，准备接受质子。',
    },
    {
      title: '过渡态 2：N 得到质子，N–Cl 断裂', ts: true, ep: 0.6, pos: F[3], q: { Cl1: 'δ−', W: 'δ−' }, arrows: ['NH', 'WH', 'lv'], orbs: ['pt'], bonds: { 'N-Cl1': 0.5, 'W-H': 0.5, 'N-H': 0.5 }, lp: { n: 0.5, n2: 0.5, w3: 0.5 }, lpSpec: cl('O', 80),
      text: '水把质子交给 N；N–Cl 键断开，电子留给 N。水因此变成 OH⁻，补上第一步用掉的那个，所以 OH⁻ 是催化剂。', orb: 'N 的孤对电子变成 N–H 键。',
    },
    {
      title: '产物：NHCl₂、HOCl 与 OH⁻', ep: 1, pos: F[4], q: { W: '−' }, bonds: { 'N-Cl1': 0, 'W-H': 0, 'N-H': 1 }, lp: { n: 0, n2: 1, w3: 1 }, lpSpec: cl('O', 70.5),
      text: '一个 N–Cl 换成了 N–H，Cl 带着正的氧化态进入 HOCl。继续下去，形式上得到 NH₃ 和 3 个 HOCl。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.36, type: 'R', label: 'NCl₃ + OH⁻' }, { id: 'TS1', x: 0.16, E: 0.66, type: 'TS', label: '进攻 Cl‡' }, { id: 'I', x: 0.36, E: 0.54, type: 'I', label: '[Cl₂NClOH]⁻' },
      { id: 'TS2', x: 0.6, E: 0.86, type: 'TS', label: '质子化‡' }, { id: 'P', x: 1, E: 0.52, type: 'P', label: 'NHCl₂ + HOCl' },
    ],
  },
  factors: [
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: '碱性', text: 'OH⁻ 是强亲核试剂，反应快；磷酸二氢根、碳酸氢根等能给出质子的物种会使第二步更快。' },
        { label: '中性，没有缓冲盐', dE: { TS1: 0.16, TS2: 0.16, I: 0.1 }, text: '水的亲核性弱得多。文献测得此时的速率常数只有约 10⁻⁶ s⁻¹，反应极慢。' },
      ],
    },
    {
      id: 'c', label: '换成其他三卤化物',
      options: [
        { label: 'NCl₃', text: '进攻点是 Cl，产物是 HOCl。' },
        { label: 'PCl₃', jump: 'pcl3-hydrolysis', text: 'P 缺电子，而且能扩展配位，进攻点是 P，产物是 HCl 和亚磷酸。' },
        { label: 'NF₃', dE: { TS1: 0.38, I: 0.4, TS2: 0.3, P: 0.25 }, text: 'F 的电负性最大，不带部分正电荷，也不能像 Cl 那样接受进攻；N 又不能扩展配位。所以 NF₃ 不水解。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：教材常写 NCl₃ + 3H₂O → NH₃ + 3HOCl。但在碱性溶液中，生成的 NHCl₂ 会很快与另一个 NCl₃ 反应，实际测得的产物主要是 N₂、OCl⁻ 和 Cl⁻，得不到多少 NH₃。',
    '这一步可逆，而且平衡强烈偏向 NCl₃ 一侧，所以能量图里产物画得比反应物高；反应能进行下去，是因为 HOCl 在碱中变成 OCl⁻，NHCl₂ 又被后续反应消耗。能量图为定性示意。',
    'NCl₃ 纯品受热、受撞击会爆炸，图中只说明机理。',
    '键长取典型值；中间体的几何未经结构测定，为示意。',
  ],
};
export default rx;
