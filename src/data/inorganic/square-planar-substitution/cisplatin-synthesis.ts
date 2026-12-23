import type { Reaction, Vec3 } from '../../../engine/types.ts';
import { ligAtoms, ligBonds, type Pos } from '../helpers.ts';
import { PT, attackLobes, below, donor, entering, five, freeWaterLps, hal, leaving, nh3, planar, ptNode, sharedLobes, waterAtoms, waterBonds } from './associative-substitution.ts';

/*
 * [PtCl4]2− + 2 NH3 → cis-[PtCl2(NH3)2] + 2 Cl−. Square plane = xz.
 *   1  N1 replaces C2 (+x), trans to C1 (−x)      2  N2 replaces C3 (+z), trans to C4 (−z), a chloride
 * Lengths (Å): Pt–Cl 2.33, Pt–N 2.05.
 */
const X: Vec3 = [1, 0, 0];
const Z: Vec3 = [0, 0, 1];
const RC = 2.33;
const RN = 2.05;
const C1: Vec3 = [-RC, 0, 0];
const C4: Vec3 = [0, 0, -RC];
const wait: Vec3 = [-2.6, 3.7, -1.8];
const park: Vec3 = leaving(X, 4, RC);
const F: Pos[] = [
  ...[0, 1, 2, 3].map((s): Pos => ({ Pt: PT, C1, C4, C3: [0, 0, RC], C2: leaving(X, s, RC), ...nh3('N1', entering(X, s, RN), Z), ...nh3('N2', wait, X), ...below(s) })),
  ...[0, 1, 2, 3, 4].map((s): Pos => ({ Pt: PT, C1, C4, C3: leaving(Z, s, RC), C2: park, ...nh3('N1', entering(X, 4, RN), Z), ...nh3('N2', entering(Z, s, RN), X), ...below(s) })),
];
const q = { Pt: '2+', C1: '−', C2: '−', C3: '−', C4: '−' };

const rx: Reaction = {
  id: 'cisplatin-synthesis',
  module: 'square-planar-substitution',
  equation: '[PtCl₄]²⁻ + 2NH₃ → cis-[PtCl₂(NH₃)₂] + 2Cl⁻',
  netCharge: -2,
  view: { target: [0.4, -0.4, 0.3], dir: [0.75, 0.5, 1], dist: 14.5 },
  atoms: [{ id: 'Pt', el: 'Pt' }, ...['C1', 'C2', 'C3', 'C4'].map((id) => ({ id, el: 'Cl', lab: 'Cl' })), ...ligAtoms('N1', 'NH3'), ...ligAtoms('N2', 'NH3'), ...waterAtoms('W')],
  bonds: [
    ...['C1', 'C2', 'C3', 'C4'].map((c) => ({ a: 'Pt', b: c, o: 1, dative: c })), { a: 'Pt', b: 'N1', o: 0, dative: 'N1' }, { a: 'Pt', b: 'N2', o: 0, dative: 'N2' },
    ...ligBonds('N1', 'NH3'), ...ligBonds('N2', 'NH3'), ...waterBonds('W'),
  ],
  lps: [...hal('C1', Z), ...hal('C2', Z), donor('C2', 0), ...hal('C3', X), donor('C3', 0), ...hal('C4', X), donor('N1', 1), donor('N2', 1), ...freeWaterLps('W')],
  spectators: ['W', 'Wa', 'Wb'],
  simplified: '平面下方只画了一个水分子代表溶剂。两步中也都有溶剂先进攻的平行路径，图中没有画（见“缔合取代”）。',
  fields: [{ metal: 'Pt', z: 'W', x: 'C4', ligands: [...['C1', 'C2', 'C3', 'C4'].map((a) => ({ a, s: 0.65, p: 0.12, r0: RC })), ...['N1', 'N2'].map((a) => ({ a, s: 1, r0: RN }))] }],
  orbitals: [
    { id: 'a1', lobes: attackLobes('N1'), nodes: ptNode }, { id: 'a2', lobes: attackLobes('N2'), nodes: ptNode }, { id: 'sh', lobes: sharedLobes('C4', 'C3') },
  ],
  arrows: [
    { id: 'e1', from: { lp: 'N1p' }, to: { atom: 'Pt' }, side: [1, 0, 0] }, { id: 'l1', from: { bond: ['Pt', 'C2'] }, to: { atom: 'C2' }, side: [0, -1, 0] },
    { id: 'e2', from: { lp: 'N2p' }, to: { atom: 'Pt' }, side: [0, 0, 1] }, { id: 'l2', from: { bond: ['Pt', 'C3'] }, to: { atom: 'C3' }, side: [0, -1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：[PtCl₄]²⁻ 与两个 NH₃', ep: 0, pos: F[0], q, metals: { Pt: planar }, arrows: ['e1'], orbs: ['a1'],
      text: '四个 Cl⁻ 完全等同，第一个 NH₃ 取代哪一个都一样。NH₃ 从平面上方接近 Pt。', orb: 'NH₃ 的孤对电子（HOMO）与 Pt 上垂直于平面的空 6p 轨道（LUMO）同相重叠。',
    },
    { title: '过渡态 1：NH₃ 接近', ts: true, ep: 0.12, pos: F[1], q, bonds: { 'Pt-N1': 0.5 }, lp: { N1p: 0.5 }, arrows: ['e1'], orbs: ['a1'], text: 'Pt–N 键开始形成，要离开的 Cl⁻ 向下弯。', orb: 'NH₃ 的电子对流进 Pt 的空轨道。' },
    { title: '五配位中间体', ep: 0.24, pos: F[2], q, metals: { Pt: five }, bonds: { 'Pt-N1': 1 }, lp: { N1p: 0 }, arrows: ['l1'], text: '三角双锥：进入的 NH₃、离开的 Cl⁻ 和它对面的 Cl⁻ 在赤道平面上。' },
    { title: '过渡态 2：第一个 Cl⁻ 离开', ts: true, ep: 0.36, pos: F[3], q, bonds: { 'Pt-C2': 0.5 }, lp: { C2p: 0.5 }, arrows: ['l1'], text: 'Cl⁻ 离开，NH₃ 移进平面。' },
    {
      title: '[PtCl₃(NH₃)]⁻：第二个 NH₃ 取代谁？', ep: 0.5, pos: F[4], q, metals: { Pt: planar }, bonds: { 'Pt-C2': 0 }, lp: { C2p: 1 }, arrows: ['e2'], orbs: ['sh'],
      text: '现在三个 Cl⁻ 不再等同：两个互相对着，另一个对着 NH₃。Cl⁻ 的反位效应比 NH₃ 强，所以对着 Cl⁻ 的 Cl⁻ 更容易被取代。被取代的位置与已有的 NH₃ 相邻，于是得到顺式产物。',
      orb: '互相对着的两个 Cl⁻ 共用 Pt 的同一个 p 轨道来成 σ 键。一边的配体给电子能力强、占用得多，另一边的键就弱。',
    },
    { title: '过渡态 3：第二个 NH₃ 接近', ts: true, ep: 0.62, pos: F[5], q, bonds: { 'Pt-N2': 0.5 }, lp: { N2p: 0.5 }, arrows: ['e2'], orbs: ['a2'], text: '第二个 NH₃ 从上方进攻，互相对着的两个 Cl⁻ 中有一个向下弯。', orb: 'NH₃ 的孤对电子与 Pt 的空 6p 轨道同相重叠。' },
    { title: '第二个五配位中间体', ep: 0.74, pos: F[6], q, metals: { Pt: five }, bonds: { 'Pt-N2': 1 }, lp: { N2p: 0 }, arrows: ['l2'], text: '赤道平面上是新来的 NH₃、要离开的 Cl⁻ 和它对面的 Cl⁻。第一个 NH₃ 在轴向，不参与竞争。' },
    { title: '过渡态 4：第二个 Cl⁻ 离开', ts: true, ep: 0.86, pos: F[7], q, bonds: { 'Pt-C3': 0.5 }, lp: { C3p: 0.5 }, arrows: ['l2'], text: 'Cl⁻ 离开，第二个 NH₃ 移进平面，落在第一个 NH₃ 旁边。' },
    { title: '产物：顺铂 cis-[PtCl₂(NH₃)₂]', ep: 1, pos: F[8], q, metals: { Pt: planar }, bonds: { 'Pt-C3': 0 }, lp: { C3p: 1 }, text: '两个 NH₃ 相邻，两个 Cl⁻ 也相邻。顺铂是抗癌药；反式异构体没有这种疗效，所以合成时必须控制取代的位置。' },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.5, type: 'R', label: '[PtCl₄]²⁻' }, { id: 'TS1', x: 0.12, E: 0.86, type: 'TS', label: 'NH₃ 进攻‡' }, { id: 'I1', x: 0.24, E: 0.7, type: 'I', label: '五配位' }, { id: 'TS2', x: 0.36, E: 0.82, type: 'TS', label: 'Cl⁻ 离开‡' },
      { id: 'I2', x: 0.5, E: 0.34, type: 'I', label: '[PtCl₃(NH₃)]⁻' }, { id: 'TS3', x: 0.62, E: 0.74, type: 'TS', label: 'NH₃ 进攻‡' }, { id: 'I3', x: 0.74, E: 0.57, type: 'I', label: '五配位' }, { id: 'TS4', x: 0.86, E: 0.69, type: 'TS', label: 'Cl⁻ 离开‡' }, { id: 'P', x: 1, E: 0.18, type: 'P', label: '顺铂' },
    ],
  },
  factors: [
    {
      id: 'site', label: '第二个 NH₃ 取代哪个 Cl⁻',
      options: [
        { label: '对着 Cl⁻ 的', text: '反位效应 Cl⁻ > NH₃，这里的 Pt–Cl 键较弱，过渡态较低，得到顺铂。' },
        { label: '对着 NH₃ 的', dE: { TS3: 0.12, I3: 0.08, TS4: 0.12 }, text: '会得到反式异构体，但 NH₃ 的反位效应弱，这条路较慢，不是主要途径。' },
      ],
    },
    {
      id: 'start', label: '从哪个配合物出发',
      options: [
        { label: '[PtCl₄]²⁻ + NH₃', text: '第二步受 Cl⁻ 的反位效应控制，得到顺式。' },
        { label: '[Pt(NH₃)₄]²⁺ + Cl⁻', jump: 'transplatin-synthesis', text: '加料的顺序反过来，同样的规律却得到反式。' },
      ],
    },
    {
      id: 'hal', label: '卤离子',
      options: [
        { label: 'Cl⁻', text: '反位效应比 NH₃ 强，顺式为主。' },
        { label: '先换成 I⁻', dE: { TS3: -0.07, TS4: -0.05 }, text: 'I⁻ 的反位效应比 Cl⁻ 更强，选择性更好：先用 KI 变成 [PtI₄]²⁻，加 NH₃ 得到 cis-[PtI₂(NH₃)₂]，再用 Ag⁺ 除去 I⁻、换回 Cl⁻（制法细节待核实）。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：反位效应来自两部分。σ 部分：强的 σ 给体削弱对面的键（反位影响，改变反应物的能量）；π 部分：π 接受体稳定五配位过渡态。对 Cl⁻ 与 NH₃ 的差别，两部分各占多少，看法不一。',
    '五配位物种是中间体还是过渡态、两个过渡态哪个更高，都随反应而不同，图中只是示意。',
    '键长取典型值，d 轨道能级和轨道形状都是定性示意。能级按只含 σ、π 作用的角重叠模型计算，没有考虑 6s 与 5d(z²) 的混合；计入后 d(z²) 会低得多。',
  ],
};
export default rx;
