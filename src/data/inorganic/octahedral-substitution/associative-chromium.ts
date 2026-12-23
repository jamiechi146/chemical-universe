import type { LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { vfrom, vnorm } from '../../../engine/geom.ts';
import { bound, dz2, ligAtoms, ligBonds, ligIds, ligand, type Pos } from '../helpers.ts';

/*
 * [Cr(H2O)6]3+ + NCS− → [Cr(NCS)(H2O)5]2+ + H2O, associative interchange (Ia).
 * Cr at the origin; water U on +x leaves below, NCS− enters above through the edge next to it (both in the xy plane);
 * O1–O4 at (0, ±1, ±1)/√2, O5 on −x. Ionic counting, Cr–L bonds dative.
 * Typical lengths (Å): Cr–OH2 1.97, Cr–N 1.98, N=C 1.17, C=S 1.62.
 */
const q = Math.SQRT1_2;
const EQ: Vec3[] = [[0, q, q], [0, q, -q], [0, -q, -q], [0, -q, q]];
const O0: Vec3 = [0, 0, 0];
const NX: Vec3 = [-1, 0, 0];
/** n: position of N, d: direction N→C→S; u, du: leaving water; bend: how far the ligands next to the entering one lean back */
const f = (n: Vec3, d: Vec3, u: Vec3, du: Vec3, bend = 0): Pos => {
  const C = vfrom(n, d, 1.17);
  const p: Pos = { Cr: O0, N: n, C, S: vfrom(C, d, 1.62), ...ligand('U', 'H2O', u, du, 90) };
  EQ.forEach((e, i) => Object.assign(p, bound(`O${i + 1}`, 'H2O', O0, vnorm([-bend, e[1], e[2]]), 1.97, 90)));
  return Object.assign(p, bound('O5', 'H2O', O0, NX, 1.97, 90));
};
const F: Pos[] = [
  f([3.6, 4.2, 0], [0.75, 0.66, 0], [1.97, 0, 0], [1, 0, 0]),
  f([2.4, 3.0, 0], [0.7, 0.71, 0], [1.97, 0, 0], [1, 0, 0]),
  f([1.55, 1.75, 0], [0.75, 0.66, 0], [2.05, -1.0, 0], [0.9, -0.44, 0], 0.16),
  f([1.98, 0, 0], [0.99, 0.12, 0], [2.7, -3.0, 0], [0.45, -0.9, 0]),
  f([1.98, 0, 0], [0.99, 0.12, 0], [3.2, -3.9, 0], [0.45, -0.9, 0]),
];
const AQ = ['O1', 'O2', 'O3', 'O4', 'O5'];
const cr: MetalState = { ox: 3, d: 3, ve: 15, unpaired: 3, why: '3 个 d 电子都在 t₂g，e_g 是空的；经典配合物不受 18 电子规则约束' };
const chg = { Cr: '3+', N: '−' };
const lps: LpDef[] = [
  { id: 'nm', atom: 'N', toward: 'Cr' }, { id: 'n2', atom: 'N', away: 'C', ang: 62, az: 90, hint: [0, 1, 0] },
  { id: 's1', atom: 'S', away: 'C', ang: 60, az: 0, hint: [0, 0, 1] }, { id: 's2', atom: 'S', away: 'C', ang: 60, az: 180, hint: [0, 0, 1] },
  { id: 'um', atom: 'U', toward: 'Cr', on: 0 }, { id: 'uf', atom: 'U', opp: ['Ua', 'Ub', 'Cr'] },
  ...AQ.map((o): LpDef => ({ id: 'l' + o, atom: o, tet: [o + 'a', o + 'b'], k: 1 })),
];

const rx: Reaction = {
  id: 'associative-chromium',
  module: 'octahedral-substitution',
  equation: '[Cr(H₂O)₆]³⁺ + NCS⁻ → [Cr(NCS)(H₂O)₅]²⁺ + H₂O',
  netCharge: 2,
  view: { target: [1, 0, 0], dir: [0.2, 0.2, 1], dist: 13 },
  atoms: [{ id: 'Cr', el: 'Cr' }, { id: 'N', el: 'N' }, { id: 'C', el: 'C' }, { id: 'S', el: 'S' }, ...ligAtoms('U', 'H2O'), ...AQ.flatMap((o) => ligAtoms(o, 'H2O'))],
  bonds: [
    { a: 'Cr', b: 'N', o: 0, dative: 'N' }, { a: 'N', b: 'C', o: 2 }, { a: 'C', b: 'S', o: 2 }, { a: 'Cr', b: 'U', o: 1, dative: 'U' }, ...ligBonds('U', 'H2O'),
    ...AQ.flatMap((o) => [{ a: 'Cr', b: o, o: 1, dative: o }, ...ligBonds(o, 'H2O')]),
  ],
  lps,
  spectators: AQ.flatMap((o) => ligIds(o, 'H2O')),
  simplified: '外层的溶剂水没有画出。',
  fields: [{ metal: 'Cr', z: 'O5', x: 'O1', ligands: [...[...AQ, 'U'].map((a) => ({ a, s: 0.8, p: 0.12, r0: 1.97 })), { a: 'N', s: 0.85, p: 0.1, r0: 1.98 }] }],
  orbitals: [
    { id: 'en', lobes: [{ at: 'N', toward: 'Cr', len: 1.25, w: 0.8, ph: 1 }, { at: 'N', away: 'Cr', len: 0.6, w: 0.45, ph: -1 }, ...dz2('Cr', vnorm([0.7, 0.71, 0]), 1)] },
    { id: 'sg', lobes: [{ at: 'N', toward: 'Cr', len: 1.05, w: 0.7, ph: 1 }, ...dz2('Cr', [1, 0, 0], 1)] },
  ],
  arrows: [
    { id: 'en', from: { lp: 'nm' }, to: { atom: 'Cr' }, side: [-0.7, 0.7, 0] },
    { id: 'lv', from: { bond: ['Cr', 'U'] }, to: { atom: 'U' }, side: [0, -1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：[Cr(H₂O)₆]³⁺ 与 NCS⁻', ep: 0, pos: F[0], q: chg, metals: { Cr: cr },
      text: 'Cr(III) 是 d³，三个电子各占一个 t₂g 轨道，配体场稳定化能大，配合物很惰性：一个配位水平均要几天才换一次。',
    },
    {
      title: '离子对：NCS⁻ 进入外层', ep: 0.25, pos: F[1], q: chg, metals: { Cr: cr }, arrows: ['en', 'lv'], orbs: ['en'],
      text: '正负离子先靠静电吸引碰到一起，这一步很快。NCS⁻ 用 N 一端对着 Cr：Cr(III) 是硬酸，更喜欢硬的 N，而不是软的 S。',
      orb: 'NCS⁻ 上 N 的孤对电子从两个配位水之间伸向 Cr 空的 e_g 型轨道（定性示意）。t₂g 只有三个电子，对进来的孤对电子排斥不大，这是 Cr(III) 能走缔合路线的一个原因。',
    },
    {
      title: '过渡态：七配位', ts: true, ep: 0.5, pos: F[2], q: chg, arrows: ['en', 'lv'], orbs: ['en'], bonds: { 'Cr-N': 0.5, 'Cr-U': 0.5 }, lp: { nm: 0.5, um: 0.5 },
      text: '水还没有完全离开，NCS⁻ 已经明显成键，Cr 周围挤着七个配体。新键在过渡态中占重要地位，所以叫缔合性的交换（I_a），速率随进入的配体变化很大。',
      orb: 'N 的电子对流进 Cr 的空轨道，同时 Cr–OH₂ 键被削弱。',
    },
    {
      title: 'NCS⁻ 占据水的位置', ep: 0.8, pos: F[3], q: chg, metals: { Cr: cr }, orbs: ['sg'], bonds: { 'Cr-N': 1, 'Cr-U': 0 }, lp: { nm: 0, um: 1 },
      text: '离开的水退到外层，其余五个水的位置没有变。', orb: 'N 的孤对电子与 Cr 的 d(z²) 形成 σ 键。',
    },
    {
      title: '产物：[Cr(NCS)(H₂O)₅]²⁺ 与 H₂O', ep: 1, pos: F[4], q: chg, metals: { Cr: cr },
      text: '得到 N 端配位的异硫氰酸根配合物，Cr–N–C 接近直线。产物同样惰性，可以用离子交换柱分离出来。Cr 的氧化数始终是 +3。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.42, type: 'R', label: '反应物' }, { id: 'TS', x: 0.5, E: 0.86, type: 'TS', label: '七配位‡' }, { id: 'P', x: 1, E: 0.28, type: 'P', label: '[Cr(NCS)(H₂O)₅]²⁺' }] },
  factors: [
    {
      id: 'y', label: '进入的配体',
      options: [
        { label: 'NCS⁻', text: '速率常数 1.8 × 10⁻⁶ M⁻¹ s⁻¹，是这一组中最快的。' },
        { label: 'Cl⁻', dE: { TS: 0.06, P: 0.1 }, text: '2.9 × 10⁻⁸ M⁻¹ s⁻¹，比 NCS⁻ 慢约 60 倍。' },
        { label: 'I⁻', dE: { TS: 0.11, P: 0.2 }, text: '8 × 10⁻¹⁰ M⁻¹ s⁻¹，比 NCS⁻ 慢两千多倍。换一个进入的配体，速率就变这么多，说明它在过渡态中已经成键。' },
      ],
    },
    {
      id: 'l', label: '其余五个配体',
      options: [
        { label: 'H₂O：[Cr(H₂O)₆]³⁺', text: '水给电子较弱，Cr 缺电子，容易接受进来的配体，走 I_a。' },
        { label: 'NH₃：[Cr(NH₃)₅(H₂O)]³⁺', dE: { TS: -0.12 }, text: '与 NCS⁻ 反应的速率常数是 4.2 × 10⁻⁴ M⁻¹ s⁻¹，反而快得多；而且不同阴离子的速率相差不到 6 倍，表现为解离性的交换（I_d）。NH₃ 给电子较强，Cr 不那么需要进来的配体，水也较容易离开。' },
      ],
    },
    {
      id: 'm', label: '金属离子',
      options: [
        { label: 'Cr³⁺（d³）', text: '半径较大，t₂g 上电子少，容得下第七个配体。' },
        { label: 'Co³⁺（低自旋 d⁶）', jump: 'aquation', text: '半径小，t₂g 已填满，排斥进来的孤对电子，走以断键为主的 I_d。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：Cr(III) 取代归为 I_a，依据是速率随进入配体变化很大，以及水交换的活化体积为负；也有计算研究讨论过成键与断键各占多少，界限并不分明（待核实）。',
    '七配位是过渡态，不是可以检出的中间体；其中各配体的位置是示意。',
    'NCS⁻ 画成 N=C=S 的共振式，负电荷标在 N 上，实际分布在 N 和 S 两端。',
    '速率常数取自 Miessler 表 12.6；能量图为定性示意。',
  ],
};
export default rx;
