import type { CycleDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vadd, vfrom, vnorm, vsub } from '../../../engine/geom.ts';
import { bound, d4, ligAtoms, ligBonds, ligIds, type Pos } from '../helpers.ts';

/*
 * Permanganate + oxalic acid. Drawn: the fast Mn(III) part, 2 Mn(III) + C2O4(2−) → 2 Mn(II) + 2 CO2.
 *   (1) one electron goes from the chelating oxalate to Mn1, the Mn1–O2 bond opens;  (2) the C–C bond breaks → CO2 + CO2•− (on Mn1);
 *   (3) CO2•− gives its electron to a second Mn(III) (Mn2, outer-sphere) and leaves as CO2.
 * Mn1 left, oxalate in the xy plane (O1, O3 on C1; O2, O4 on C2), Mn2 = [Mn(H2O)6]3+ on the right.
 * Lengths (Å): Mn(III)–O 1.95 (equatorial), 2.2 (axial, Jahn–Teller); Mn(II)–O 2.18; C–C 1.55; CO2 1.16.
 */
const M1: Vec3 = [-2.6, 0, 0];
const h = Math.SQRT1_2;
const A: Record<string, Vec3> = { A1: [-h, h, 0], A2: [-h, -h, 0], A3: [0, 0, 1], A4: [0, 0, -1] };
const B: Record<string, Vec3> = { B1: [h, h, 0], B2: [-h, h, 0], B3: [-h, -h, 0], B4: [h, -h, 0], B5: [0, 0, 1], B6: [0, 0, -1] };
const at = (deg: number): Vec3 => [Math.cos(deg * D2R), Math.sin(deg * D2R), 0];
const waters = (M: Vec3, S: Record<string, Vec3>, eq: number, ax: number): Pos =>
  Object.assign({}, ...Object.entries(S).map(([k, d]) => bound(k, 'H2O', M, d, Math.abs(d[2]) > 0.5 ? ax : eq, Math.abs(d[2]) > 0.5 ? 45 : 90)));
interface G { m2: Vec3; e1: number; x1: number; e2: number; x2: number; ox: Pos }
const f = (g: G): Pos => ({ Mn1: M1, Mn2: g.m2, ...waters(M1, A, g.e1, g.x1), ...waters(g.m2, B, g.e2, g.x2), ...g.ox });
/** chelate-shaped oxalate turned by th degrees about O1 (O2 then moves away from Mn1); cc = C–C, open = widening of O2–C2–O4 */
function oxalate(th: number, cc: number, open: number, rc: [number, number]): Pos {
  const O1: Vec3 = vadd(M1, [1.47, 1.28, 0]);
  const t = (d: number) => at(d + th);
  const C1 = vfrom(O1, t(-23.2), 1.28);
  const C2 = vfrom(C1, t(-90), cc);
  return { O1, C1, O3: vfrom(C1, t(31), 1.23), C2, O2: vfrom(C2, t(-157 + open / 2), rc[0]), O4: vfrom(C2, t(-31 - open / 2), rc[1]) };
}
const M2: Vec3 = [5.6, 1.7, 0];
const far: Vec3 = [1.5, -3.1, 0];
const co2 = (C: Vec3, d: Vec3, a: string, c: string, b: string): Pos => ({ [c]: C, [a]: vfrom(C, d, -1.16), [b]: vfrom(C, d, 1.16) });
const O1b: Vec3 = vadd(M1, [1.6, 1.45, 0]);
const Cb = vfrom(O1b, at(4), 1.25);
const O1t: Vec3 = vadd(M1, [2.15, 1.75, 0]);
const Ct = vfrom(O1t, at(-6), 1.22);
const F: Pos[] = [
  f({ m2: M2, e1: 1.95, x1: 2.2, e2: 1.95, x2: 2.2, ox: oxalate(0, 1.55, 0, [1.28, 1.22]) }),
  f({ m2: M2, e1: 2.05, x1: 2.2, e2: 1.95, x2: 2.2, ox: oxalate(11, 1.57, 0, [1.27, 1.22]) }),
  f({ m2: M2, e1: 2.16, x1: 2.19, e2: 1.95, x2: 2.2, ox: oxalate(30, 1.6, 0, [1.27, 1.22]) }),
  f({ m2: M2, e1: 2.17, x1: 2.19, e2: 1.95, x2: 2.2, ox: oxalate(32, 2.05, -24, [1.21, 1.19]) }),
  f({ m2: [5.4, 1.7, 0], e1: 2.18, x1: 2.19, e2: 1.95, x2: 2.2, ox: { O1: O1b, C1: Cb, O3: vfrom(Cb, at(50), 1.24), ...co2(far, at(-10), 'O2', 'C2', 'O4') } }),
  f({ m2: [5.2, 1.7, 0], e1: 2.18, x1: 2.19, e2: 2.05, x2: 2.2, ox: { O1: O1t, C1: Ct, O3: vfrom(Ct, at(28), 1.2), ...co2(vadd(far, [0.2, -0.2, 0]), at(-10), 'O2', 'C2', 'O4') } }),
  f({ m2: [5.4, 1.7, 0], e1: 2.18, x1: 2.19, e2: 2.18, x2: 2.19, ox: { ...co2([-0.3, 3.8, 0], at(8), 'O1', 'C1', 'O3'), ...co2(vadd(far, [0.3, -0.3, 0]), at(-10), 'O2', 'C2', 'O4') } }),
];
const AW = Object.keys(A);
const BW = Object.keys(B);
const mn3: MetalState = { ox: 3, d: 4, ve: 16, unpaired: 4, spin: 'high', why: '弱场配体，高自旋 d⁴；成键以 σ 给予为主，不受 18 电子规则约束' };
const mn2five: MetalState = { ox: 2, d: 5, ve: 15, unpaired: 5, spin: 'high', why: '高自旋 d⁵；草酸根的一端松开后，空位由溶剂水补上，图中没有画出' };
const mn2four: MetalState = { ox: 2, d: 5, ve: 13, unpaired: 5, spin: 'high', why: '高自旋 d⁵；空出的两个位置由溶剂水补上，图中没有画出' };
const mn2six: MetalState = { ox: 2, d: 5, ve: 17, unpaired: 5, spin: 'high', why: '高自旋 d⁵ 的水配合物，不受 18 电子规则约束' };
const end = (id: string, C: string): LpDef[] => [0, 180].map((az, i) => ({ id: `${id}${'ab'[i]}`, atom: id, away: C, ang: 60, az, hint: [0, 1, 0] }) as LpDef);
const u = vnorm(vsub([1.47, -1.28, 0], [0, 0, 0]));
const v = vnorm([1.47, 1.28, 0]);

const cycle: CycleDef = {
  title: '自催化循环',
  nodes: [
    { id: 'ox', label: '[Mn(C₂O₄)]⁺', ox: 'Mn(+3)', ep: 0 },
    { id: 'rad', label: 'Mn²⁺·C₂O₄•⁻', ox: 'Mn(+2)', ep: 0.36 },
    { id: 'mn', label: 'Mn²⁺', ox: 'Mn(+2)', ep: 1 },
  ],
  steps: ['分子内电子转移', '放出 2CO₂', '被 MnO₄⁻ 氧化（未画出）'],
};

const rx: Reaction = {
  id: 'permanganate-oxalate',
  module: 'electron-transfer',
  equation: '2MnO₄⁻ + 5H₂C₂O₄ + 6H⁺ → 2Mn²⁺ + 10CO₂ + 8H₂O（画出其中一段：2Mn(III) + C₂O₄²⁻ → 2Mn²⁺ + 2CO₂）',
  netCharge: 4,
  view: { target: [1.4, 0, 0], dir: [0.08, 0.22, 1], dist: 17 },
  atoms: [
    { id: 'Mn1', el: 'Mn' }, { id: 'Mn2', el: 'Mn' }, { id: 'O1', el: 'O' }, { id: 'O2', el: 'O' }, { id: 'O3', el: 'O' }, { id: 'O4', el: 'O' }, { id: 'C1', el: 'C' }, { id: 'C2', el: 'C' },
    ...[...AW, ...BW].flatMap((w) => ligAtoms(w, 'H2O')),
  ],
  bonds: [
    { a: 'Mn1', b: 'O1', o: 1, dative: 'O1' }, { a: 'Mn1', b: 'O2', o: 1, dative: 'O2' }, { a: 'C1', b: 'O1', o: 1 }, { a: 'C1', b: 'O3', o: 2 }, { a: 'C2', b: 'O2', o: 1 }, { a: 'C2', b: 'O4', o: 2 }, { a: 'C1', b: 'C2', o: 1 },
    ...AW.flatMap((w) => [{ a: 'Mn1', b: w, o: 1, dative: w }, ...ligBonds(w, 'H2O')]), ...BW.flatMap((w) => [{ a: 'Mn2', b: w, o: 1, dative: w }, ...ligBonds(w, 'H2O')]),
  ],
  lps: [
    ...end('O1', 'C1'), ...end('O2', 'C2'), ...end('O3', 'C1'), ...end('O4', 'C2'), { id: 'r2', atom: 'O2', toward: 'Mn1', e: 1, on: 0 }, { id: 'rc', atom: 'C1', opp: ['O1', 'O3'], e: 1, on: 0 },
    ...[...AW, ...BW].map((w) => ({ id: `l${w}`, atom: w, tet: [`${w}a`, `${w}b`] as [string, string], k: 1 as const })),
  ],
  spectators: [...AW, ...BW].flatMap((w) => ligIds(w, 'H2O')),
  simplified: '只画 Mn(III) 氧化草酸根的一段。MnO₄⁻ 怎样一步步变成 Mn(III)、草酸根怎样配位到 Mn(III) 上，都没有画出；空出的配位点实际上会由水补上。',
  fields: [
    { metal: 'Mn1', z: 'A3', x: 'A1', ligands: [...AW.map((a) => ({ a, s: 0.8, p: 0.12, r0: 2.0 })), { a: 'O1', s: 0.8, p: 0.14, r0: 1.95 }, { a: 'O2', s: 0.8, p: 0.14, r0: 1.95 }] },
    { metal: 'Mn2', z: 'B5', x: 'B1', ligands: BW.map((a) => ({ a, s: 0.8, p: 0.12, r0: 2.0 })) },
  ],
  orbitals: [
    { id: 'lm', lobes: [...d4('Mn1', u, v, 1, 1.15, 0.7), { at: 'O2', toward: 'Mn1', len: 1.05, w: 0.7, ph: 1 }, { at: 'O2', away: 'Mn1', len: 0.7, w: 0.5, ph: -1 }, { at: 'O1', toward: 'Mn1', len: 0.75, w: 0.5, ph: -1 }] },
    {
      id: 'cc',
      lobes: [
        { at: 'O2', par: ['C2', 'C1'], len: 1.0, w: 0.65, ph: 1 }, { at: 'O2', par: ['C1', 'C2'], len: 1.0, w: 0.65, ph: -1 }, { at: 'C2', toward: 'C1', len: 0.95, w: 0.65, ph: 1 }, { at: 'C1', toward: 'C2', len: 0.95, w: 0.65, ph: 1 },
      ],
    },
  ],
  arrows: [
    { id: 'm1', from: { bond: ['Mn1', 'O2'] }, to: { atom: 'Mn1' }, side: [-0.6, -1, 0], half: true }, { id: 'm2', from: { bond: ['Mn1', 'O2'] }, to: { atom: 'O2' }, side: [-0.6, -1, 0], half: true },
    { id: 'c1', from: { lp: 'r2' }, to: { bond: ['C2', 'O2'] }, side: [0, -1, 0], half: true }, { id: 'c2', from: { bond: ['C1', 'C2'] }, to: { bond: ['C2', 'O2'] }, side: [-1, 0, 0], half: true }, { id: 'c3', from: { bond: ['C1', 'C2'] }, to: { atom: 'C1' }, side: [1, 0, 0], half: true },
    { id: 't1', from: { lp: 'rc' }, to: { atom: 'Mn2' }, side: [0, -1, 0], half: true, bend: 0.6 }, { id: 't2', from: { bond: ['Mn1', 'O1'] }, to: { bond: ['C1', 'O1'] }, side: [0, 1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：Mn(III) 草酸配合物与另一个 Mn(III)', ep: 0, pos: F[0], q: { Mn1: '3+', Mn2: '3+', O1: '−', O2: '−' }, metals: { Mn1: mn3, Mn2: mn3 }, arrows: ['m1', 'm2'], orbs: ['lm'],
      text: '溶液中一旦有了 Mn²⁺，它就被 MnO₄⁻ 氧化成 Mn(III)，并与草酸根结合。Mn(III) 是高自旋 d⁴，两个轴向的水离得较远（Jahn–Teller 效应）。Mn(III) 很想再得到一个电子。',
      orb: '草酸根 O 的孤对电子指向 Mn(III) 空的 d(x²−y²) 型轨道，两者同相重叠。电子可以沿这条 Mn–O 键从草酸根转到 Mn。',
    },
    {
      title: '过渡态 1：草酸根给出一个电子', ts: true, ep: 0.17, pos: F[1], q: { Mn1: 'δ+', Mn2: '3+', O1: '−', O2: 'δ−' }, arrows: ['m1', 'm2'], orbs: ['lm'], bonds: { 'Mn1-O2': 0.5 }, lp: { r2: 0.5 },
      text: 'Mn–O 键的一对电子分开：一个归 Mn，一个留在 O 上。', orb: '电子进入对 Mn–O 键反键的 d 轨道，这条键变长。',
    },
    {
      title: 'Mn(II) 与草酸根自由基', ep: 0.36, pos: F[2], q: { Mn1: '2+', Mn2: '3+', O1: '−', O2: '•' }, radicals: ['O2'], exceptions: { O2: 'radical' }, metals: { Mn1: mn2five, Mn2: mn3 }, arrows: ['c1', 'c2', 'c3'], orbs: ['cc'], bonds: { 'Mn1-O2': 0 }, lp: { r2: 1 },
      text: 'Mn 变成 +2。草酸根少了一个电子，成为 C₂O₄•⁻，它中间的 C–C 键很弱。', orb: 'O 上的单电子轨道与 C–C 的 σ 键在同一平面内，同相重叠；C–C 断开时，正好形成 C=O。',
    },
    {
      title: '过渡态 2：C–C 键断开', ts: true, ep: 0.5, pos: F[3], q: { Mn1: '2+', Mn2: '3+', O1: '−' }, arrows: ['c1', 'c2', 'c3'], orbs: ['cc'], bonds: { 'C1-C2': 0.5, 'C2-O2': 1.5 }, lp: { r2: 0.5, rc: 0.5 },
      text: '一个 CO₂ 开始变直、离开。形成稳定的 CO₂ 是这一步的推动力。', orb: 'C–C 键的一个电子进入新的 C=O 键，另一个留在 C 上。',
    },
    {
      title: '第一个 CO₂ 与 CO₂•⁻', ep: 0.66, pos: F[4], q: { Mn1: '2+', Mn2: '3+', O1: '−', C1: '•' }, radicals: ['C1'], exceptions: { C1: 'radical' }, metals: { Mn1: mn2five, Mn2: mn3 }, arrows: ['t1', 't2'], bonds: { 'C1-C2': 0, 'C2-O2': 2 }, lp: { r2: 0, rc: 1 },
      text: '留下的 CO₂•⁻ 是弯曲的，单电子主要在 C 上。它是很强的还原剂，会立刻把电子交给附近的氧化剂。图中的氧化剂是另一个 Mn(III)，也可以是 MnO₄⁻ 或溶解的 O₂。',
    },
    {
      title: '过渡态 3：第二个电子转移', ts: true, ep: 0.8, pos: F[5], q: { Mn1: '2+', Mn2: 'δ+', O1: 'δ−' }, arrows: ['t1', 't2'], bonds: { 'Mn1-O1': 0.5, 'C1-O1': 1.5 }, lp: { rc: 0.5 },
      text: '电子越过水合层到达第二个 Mn(III)，这是外层电子转移。C 失去电子后，O 的一对电子补过来形成 C=O。',
    },
    {
      title: '产物：两个 Mn²⁺ 与两个 CO₂', ep: 1, pos: F[6], q: { Mn1: '2+', Mn2: '2+' }, metals: { Mn1: mn2four, Mn2: mn2six }, bonds: { 'Mn1-O1': 0, 'C1-O1': 2 }, lp: { rc: 0 },
      text: '每个 C 从 +3 升到 +4，两个 Mn 各得到一个电子。新生成的 Mn²⁺ 又可以被 MnO₄⁻ 氧化成 Mn(III)，去氧化更多草酸根：产物使反应变快，这就是自催化。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.62, type: 'R', label: 'Mn(III)–草酸根' }, { id: 'TS1', x: 0.17, E: 0.86, type: 'TS', label: '电子转移‡' }, { id: 'I1', x: 0.36, E: 0.6, type: 'I', label: 'C₂O₄•⁻' }, { id: 'TS2', x: 0.5, E: 0.68, type: 'TS', label: 'C–C 断开‡' },
      { id: 'I2', x: 0.66, E: 0.42, type: 'I', label: 'CO₂•⁻' }, { id: 'TS3', x: 0.8, E: 0.47, type: 'TS', label: '第二次转移‡' }, { id: 'P', x: 1, E: 0.08, type: 'P', label: '2Mn²⁺ + 2CO₂' },
    ],
  },
  cycle,
  factors: [
    {
      id: 'mn', label: '溶液中的 Mn²⁺',
      options: [
        { label: '反应已经开始', text: '已有的 Mn²⁺ 与 MnO₄⁻ 反应生成 Mn(III)，图中的途径畅通，紫色很快褪去。' },
        { label: '刚滴入第一滴 KMnO₄', dE: { TS1: 0.12 }, text: '几乎没有 Mn²⁺，Mn(III) 生成得很慢，第一滴的紫色要过一会儿才褪去。图中抬高的第一个峰代表这段没有画出的慢过程。' },
        { label: '事先加入少量 MnSO₄', dE: { TS1: -0.02 }, text: '一开始就有催化剂，诱导期消失，第一滴也很快褪色。这是证明自催化的简单实验。' },
      ],
    },
    {
      id: 'T', label: '温度',
      options: [
        { label: '加热到约 75–85 °C', text: '反应够快，适合滴定。温度再高，草酸会部分分解，使结果不准。' },
        { label: '室温', dE: { TS1: 0.03 }, text: '反应慢，容易把还没反应完的紫色误认为终点。' },
      ],
    },
    {
      id: 'H', label: '酸度',
      options: [
        { label: '足够的硫酸', text: 'MnO₄⁻ 被还原到 Mn²⁺，计量关系固定，可以用来标定 KMnO₄。不用盐酸，因为 Cl⁻ 会被氧化。' },
        { label: '酸不够', text: 'Mn(III) 歧化或水解，生成棕色的 MnO₂ 沉淀，计量关系被破坏。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：MnO₄⁻ 怎样变成 Mn(III)，中间经过哪些价态和配合物，没有定论，图中因此从 Mn(III) 草酸配合物开始。',
    '参加反应的 Mn(III) 配合物连有一个还是几个草酸根，取决于草酸的浓度；图中取一个。Mn(III) 夺取电子和 C–C 断开是分步还是同时，没有对照原始文献（待核实）。',
    '滴定的温度范围和指示现象是通常的实验知识，没有在所引文献中核对（待核实）。',
    '键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
