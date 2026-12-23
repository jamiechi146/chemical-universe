import type { Reaction, Vec3 } from '../../../engine/types.ts';
import { ligAtoms, ligBonds, type Pos } from '../helpers.ts';
import { PT, attackLobes, below, donor, entering, five, freeWaterLps, hal, leaving, nh3, planar, ptNode, sharedLobes, waterAtoms, waterBonds } from './associative-substitution.ts';

/*
 * [Pt(NH3)4]2+ + 2 Cl− → trans-[PtCl2(NH3)2] + 2 NH3. Square plane = xz.
 *   1  C1 replaces N1 (+x), trans to N2 (−x)      2  C2 replaces N2 (−x), trans to C1
 * Lengths (Å): Pt–Cl 2.33, Pt–N 2.05.
 */
const X: Vec3 = [1, 0, 0];
const MX: Vec3 = [-1, 0, 0];
const Z: Vec3 = [0, 0, 1];
const RC = 2.33;
const RN = 2.05;
const wait: Vec3 = [-2.6, 3.7, -1.8];
const SIDE: Pos = { ...nh3('N3', [0, 0, RN], X), ...nh3('N4', [0, 0, -RN], X) };
const F: Pos[] = [
  ...[0, 1, 2, 3].map((s): Pos => ({ Pt: PT, ...SIDE, ...nh3('N1', leaving(X, s, RN), Z), ...nh3('N2', [-RN, 0, 0], Z), C1: entering(X, s, RC), C2: wait, ...below(s) })),
  ...[0, 1, 2, 3, 4].map((s): Pos => ({ Pt: PT, ...SIDE, ...nh3('N1', leaving(X, 4, RN), Z), ...nh3('N2', leaving(MX, s, RN), Z), C1: entering(X, 4, RC), C2: entering(MX, s, RC), ...below(s) })),
];
const AM = ['N1', 'N2', 'N3', 'N4'];
const q = { Pt: '2+', C1: '−', C2: '−' };

const rx: Reaction = {
  id: 'transplatin-synthesis',
  module: 'square-planar-substitution',
  equation: '[Pt(NH₃)₄]²⁺ + 2Cl⁻ → trans-[PtCl₂(NH₃)₂] + 2NH₃',
  netCharge: 0,
  view: { target: [0, -0.4, 0], dir: [0.4, 0.45, 1], dist: 14.5 },
  atoms: [{ id: 'Pt', el: 'Pt' }, ...['C1', 'C2'].map((id) => ({ id, el: 'Cl', lab: 'Cl' })), ...AM.flatMap((n) => ligAtoms(n, 'NH3')), ...waterAtoms('W')],
  bonds: [
    ...AM.map((n) => ({ a: 'Pt', b: n, o: 1, dative: n })), ...['C1', 'C2'].map((c) => ({ a: 'Pt', b: c, o: 0, dative: c })), ...AM.flatMap((n) => ligBonds(n, 'NH3')), ...waterBonds('W'),
  ],
  lps: [...hal('C1', Z), donor('C1', 1), ...hal('C2', Z), donor('C2', 1), donor('N1', 0), donor('N2', 0), ...freeWaterLps('W')],
  spectators: ['W', 'Wa', 'Wb'],
  simplified: '平面下方只画了一个水分子代表溶剂。两步中也都有溶剂先进攻的平行路径，图中没有画（见“缔合取代”）。',
  fields: [{ metal: 'Pt', z: 'W', x: 'N3', ligands: [...['C1', 'C2'].map((a) => ({ a, s: 0.65, p: 0.12, r0: RC })), ...AM.map((a) => ({ a, s: 1, r0: RN }))] }],
  orbitals: [
    { id: 'a1', lobes: attackLobes('C1'), nodes: ptNode }, { id: 'a2', lobes: attackLobes('C2'), nodes: ptNode }, { id: 'sh', lobes: sharedLobes('C1', 'N2') },
  ],
  arrows: [
    { id: 'e1', from: { lp: 'C1p' }, to: { atom: 'Pt' }, side: [1, 0, 0] }, { id: 'l1', from: { bond: ['Pt', 'N1'] }, to: { atom: 'N1' }, side: [0, -1, 0] },
    { id: 'e2', from: { lp: 'C2p' }, to: { atom: 'Pt' }, side: [-1, 0, 0] }, { id: 'l2', from: { bond: ['Pt', 'N2'] }, to: { atom: 'N2' }, side: [0, -1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：[Pt(NH₃)₄]²⁺ 与两个 Cl⁻', ep: 0, pos: F[0], q, metals: { Pt: planar }, arrows: ['e1'], orbs: ['a1'],
      text: '四个 NH₃ 完全等同，第一个 Cl⁻ 取代哪一个都一样。', orb: 'Cl⁻ 的孤对电子（HOMO）与 Pt 上垂直于平面的空 6p 轨道（LUMO）同相重叠。',
    },
    { title: '过渡态 1：Cl⁻ 接近', ts: true, ep: 0.12, pos: F[1], q, bonds: { 'Pt-C1': 0.5 }, lp: { C1p: 0.5 }, arrows: ['e1'], orbs: ['a1'], text: 'NH₃ 的反位效应弱，Pt–N 键又牢，这一步很慢，需要加热。', orb: 'Cl⁻ 的电子对流进 Pt 的空轨道。' },
    { title: '五配位中间体', ep: 0.24, pos: F[2], q, metals: { Pt: five }, bonds: { 'Pt-C1': 1 }, lp: { C1p: 0 }, arrows: ['l1'], text: '三角双锥：Cl⁻、要离开的 NH₃ 和它对面的 NH₃ 在赤道平面上。' },
    { title: '过渡态 2：第一个 NH₃ 离开', ts: true, ep: 0.36, pos: F[3], q, bonds: { 'Pt-N1': 0.5 }, lp: { N1p: 0.5 }, arrows: ['l1'], text: 'NH₃ 带着电子对离开，Cl⁻ 移进平面。' },
    {
      title: '[PtCl(NH₃)₃]⁺：第二个 Cl⁻ 取代谁？', ep: 0.5, pos: F[4], q, metals: { Pt: planar }, bonds: { 'Pt-N1': 0 }, lp: { N1p: 1 }, arrows: ['e2'], orbs: ['sh'],
      text: '三个 NH₃ 不再等同：一个对着 Cl⁻，另外两个互相对着。Cl⁻ 的反位效应比 NH₃ 强，所以对着 Cl⁻ 的那个 NH₃ 更容易离开。第二个 Cl⁻ 正好落在第一个 Cl⁻ 的对面，得到反式产物。',
      orb: 'Cl⁻ 与它对面的 NH₃ 共用 Pt 的同一个 p 轨道来成 σ 键，互相竞争，对面的 Pt–N 键因此变弱。',
    },
    { title: '过渡态 3：第二个 Cl⁻ 接近', ts: true, ep: 0.62, pos: F[5], q, bonds: { 'Pt-C2': 0.5 }, lp: { C2p: 0.5 }, arrows: ['e2'], orbs: ['a2'], text: '第二个 Cl⁻ 从上方进攻，对着第一个 Cl⁻ 的 NH₃ 向下弯。', orb: 'Cl⁻ 的孤对电子与 Pt 的空 6p 轨道同相重叠。' },
    { title: '第二个五配位中间体', ep: 0.74, pos: F[6], q, metals: { Pt: five }, bonds: { 'Pt-C2': 1 }, lp: { C2p: 0 }, arrows: ['l2'], text: '赤道平面上是两个 Cl⁻ 和要离开的 NH₃，另外两个 NH₃ 在轴向。' },
    { title: '过渡态 4：第二个 NH₃ 离开', ts: true, ep: 0.86, pos: F[7], q, bonds: { 'Pt-N2': 0.5 }, lp: { N2p: 0.5 }, arrows: ['l2'], text: 'NH₃ 离开，第二个 Cl⁻ 移进平面。' },
    { title: '产物：反铂 trans-[PtCl₂(NH₃)₂]', ep: 1, pos: F[8], q, metals: { Pt: planar }, bonds: { 'Pt-N2': 0 }, lp: { N2p: 1 }, text: '两个 Cl⁻ 在 Pt 的两侧相对。它与顺铂组成相同，只是加料顺序不同，结果就不同：起决定作用的都是 Cl⁻ 的反位效应。' },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.4, type: 'R', label: '[Pt(NH₃)₄]²⁺' }, { id: 'TS1', x: 0.12, E: 0.93, type: 'TS', label: 'Cl⁻ 进攻‡' }, { id: 'I1', x: 0.24, E: 0.76, type: 'I', label: '五配位' }, { id: 'TS2', x: 0.36, E: 0.89, type: 'TS', label: 'NH₃ 离开‡' },
      { id: 'I2', x: 0.5, E: 0.36, type: 'I', label: '[PtCl(NH₃)₃]⁺' }, { id: 'TS3', x: 0.62, E: 0.79, type: 'TS', label: 'Cl⁻ 进攻‡' }, { id: 'I3', x: 0.74, E: 0.63, type: 'I', label: '五配位' }, { id: 'TS4', x: 0.86, E: 0.75, type: 'TS', label: 'NH₃ 离开‡' }, { id: 'P', x: 1, E: 0.28, type: 'P', label: '反铂' },
    ],
  },
  factors: [
    {
      id: 'site', label: '第二个 Cl⁻ 取代哪个 NH₃',
      options: [
        { label: '对着 Cl⁻ 的', text: '反位效应 Cl⁻ > NH₃，这个 Pt–N 键较弱，过渡态较低，得到反铂。' },
        { label: '对着 NH₃ 的', dE: { TS3: 0.1, I3: 0.07, TS4: 0.1 }, text: '会得到顺式异构体，但对面的 NH₃ 反位效应弱，这条路较慢。' },
      ],
    },
    {
      id: 'start', label: '从哪个配合物出发',
      options: [
        { label: '[Pt(NH₃)₄]²⁺ + Cl⁻', text: '第二步受 Cl⁻ 的反位效应控制，得到反式。' },
        { label: '[PtCl₄]²⁻ + NH₃', jump: 'cisplatin-synthesis', text: '同样的规律，却得到顺式。' },
      ],
    },
    {
      id: 'acid', label: '用什么提供 Cl⁻',
      options: [
        { label: '中性的氯化物溶液', text: '放出的 NH₃ 还会重新配位，反应难以进行到底。' },
        { label: '浓盐酸，加热', dE: { P: -0.14, I2: -0.07 }, text: '放出的 NH₃ 立刻被质子化成 NH₄⁺，不能再配位，平衡向产物移动。' },
      ],
    },
  ],
  caveats: [
    '五配位物种是中间体还是过渡态、两个过渡态哪个更高，都随反应而不同，图中只是示意。',
    '键长取典型值，d 轨道能级和轨道形状都是定性示意。能级按只含 σ、π 作用的角重叠模型计算，没有考虑 6s 与 5d(z²) 的混合；计入后 d(z²) 会低得多。',
  ],
};
export default rx;
