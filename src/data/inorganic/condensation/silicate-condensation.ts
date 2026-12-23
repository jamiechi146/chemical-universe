import type { AtomDef, BondDef, Keyframe, LpDef, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, tet3, vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { crown, protonArrows, protonOrbs, water, waterLps, type Pos } from '../helpers.ts';

/*
 * 2 Si(OH)4 → (HO)3Si–O–Si(OH)3 + H2O. SiB at the origin (B1–B3 and the leaving oxygen L on −x); X enters along +x and
 * becomes the bridge; SiA carries A1–A3. Every other oxygen "k" has its hydrogen "kh".
 *   base (default): OH− (Q) takes H0 from X → (HO)3SiO−; attack → 5-coordinate silicon; OH− (L) leaves
 *   acid (variant): H3O+ (W) protonates L; X–H0 displaces water; H0 goes to another water (V)
 * Lengths (Å): Si–O 1.63, 5-coordinate 1.68 (equatorial) and 1.8 (axial).
 */
const AO = ['A1', 'A2', 'A3'];
const BO = ['B1', 'B2', 'B3'];
const Y: Vec3 = [0, 1, 0];
const oh = (k: string, O: Vec3, d: Vec3, side: Vec3): Pos => ({ [k]: O, [k + 'h']: vfrom(O, vadd(vmul(vnorm(d), 0.4), vmul(vnorm(side), 0.92)), 0.96) });
const SA: Vec3[] = [[0, 0, 1], [0.3, -0.6, -0.8], [0.4, 0.9, 0]];
/** th: angle of B1–B3 from +x; l: Si–L; x: Si–X distance; ang: direction of X→SiA from +x; ra: X–SiA */
interface G { th: number; l: number; x: number; ang: number; ra: number; rb?: number; lh?: Vec3 }
function core(g: G): Pos {
  const X: Vec3 = [g.x, 0, 0];
  const u: Vec3 = [Math.cos(g.ang * D2R), Math.sin(g.ang * D2R), 0];
  const SiA = vfrom(X, u, g.ra);
  const p: Pos = { SiB: [0, 0, 0], X, SiA, ...oh('L', [-g.l, 0, 0], [-1, 0, 0], g.lh ?? [0, -0.6, 0.8]) };
  tet3(u, [0, 0, 1], 0).forEach((d, i) => Object.assign(p, oh(AO[i], vfrom(SiA, d, 1.63), d, SA[i])));
  crown(3, g.th, 60).forEach((d, i) => Object.assign(p, oh(BO[i], vmul(d, g.rb ?? 1.63), d, [[-0.6, -0.2, 0.8], [-0.6, 0.1, -0.8], [-0.6, -0.3, -0.8]][i] as Vec3)));
  return p;
}
const H0: Vec3 = vnorm([0.32, -0.94, 0.05]);
const base = (g: G, h: number, q: number, qd: Vec3 = H0): Pos => {
  const p = core(g);
  const Q = vfrom(p.X, qd, q);
  return { ...p, H0: vfrom(p.X, qd, h), Q, Qh: vfrom(Q, vnorm([0.75, -0.3, 0.6]), 0.96) };
};
const F: Pos[] = [
  base({ th: 70.5, l: 1.63, x: 3.5, ang: 38, ra: 1.63 }, 1.0, 2.65),
  base({ th: 70.5, l: 1.63, x: 3.5, ang: 38, ra: 1.6 }, 1.21, 2.42),
  base({ th: 70.5, l: 1.63, x: 3.4, ang: 36, ra: 1.57 }, 1.75, 2.71),
  base({ th: 81, l: 1.68, x: 2.35, ang: 38, ra: 1.6, rb: 1.65 }, 2.6, 3.5),
  base({ th: 89, l: 1.78, x: 1.82, ang: 40, ra: 1.63, rb: 1.68 }, 3.0, 3.9),
  base({ th: 98, l: 2.35, x: 1.7, ang: 40, ra: 1.63, rb: 1.65 }, 3.1, 4.0),
  base({ th: 109.5, l: 3.7, x: 1.63, ang: 37, ra: 1.63 }, 3.2, 4.1),
];

const siO = (ks: string[], s: string): BondDef[] => ks.flatMap((k) => [{ a: s, b: k, o: 1 }, { a: k, b: k + 'h', o: 1 }]);
const ohA = (ks: string[]): AtomDef[] => ks.flatMap((k) => [{ id: k, el: 'O' }, { id: k + 'h', el: 'H' }]);
const coreAtoms: AtomDef[] = [{ id: 'SiB', el: 'Si' }, { id: 'X', el: 'O' }, { id: 'H0', el: 'H' }, { id: 'SiA', el: 'Si' }, ...ohA(['L', ...AO, ...BO])];
const coreBonds: BondDef[] = [...siO(['L', ...BO], 'SiB'), ...siO(AO, 'SiA'), { a: 'SiA', b: 'X', o: 1 }, { a: 'SiB', b: 'X', o: 0 }, { a: 'X', b: 'H0', o: 1 }];
const own = (ks: string[], s: string): LpDef[] => ks.flatMap((k) => [0, 1].map((i) => ({ id: k + 'l' + i, atom: k, tet: [s, k + 'h'] as [string, string], k: i as 0 | 1 })));
const coreLps: LpDef[] = [...own(BO, 'SiB'), ...own(AO, 'SiA'), ...own(['L'], 'SiB'), { id: 'lx', atom: 'L', toward: 'SiB', on: 0 }];
const attackOrb = {
  id: 'sn', nodes: [{ between: ['SiB', 'L'] as [string, string], r: 0.7 }],
  lobes: [
    { at: 'X', toward: 'SiB', len: 1.3, w: 0.85, ph: 1 as const }, { at: 'SiB', dir: [1, 0, 0] as Vec3, len: 1.35, w: 0.95, ph: 1 as const }, { at: 'SiB', dir: [-1, 0, 0] as Vec3, len: 0.65, w: 0.5, ph: -1 as const },
    { at: 'L', toward: 'SiB', len: 0.7, w: 0.5, ph: 1 as const }, { at: 'L', away: 'SiB', len: 0.95, w: 0.65, ph: -1 as const },
  ],
};

/* ---------- acid branch ---------- */
const LU: Vec3 = vnorm([-0.45, 0.89, 0]);
const acidFrame = (g: G, h: number, w: number, h0: number, v: number, wPos?: Vec3): Pos => {
  const p = core(g);
  const W = wPos ?? vfrom(p.L, LU, w);
  return { ...p, HL: vfrom(p.L, LU, h), ...water('W', W, vmul(LU, -1), 20, [0, 0, 1]), H0: vfrom(p.X, H0, h0), ...water('V', vfrom(p.X, H0, v), vmul(H0, -1), 40, [0, 0, 1]) };
};
const lh: Vec3 = [-0.1, -0.7, 0.7];
const A: Pos[] = [
  acidFrame({ th: 70.5, l: 1.65, x: 3.5, ang: 38, ra: 1.63, lh }, 1.6, 2.6, 0.97, 2.85),
  acidFrame({ th: 70.5, l: 1.7, x: 3.5, ang: 38, ra: 1.63, lh }, 1.21, 2.42, 0.97, 2.85),
  acidFrame({ th: 72, l: 1.8, x: 3.3, ang: 38, ra: 1.63, lh }, 1.0, 2.7, 0.97, 2.85),
  acidFrame({ th: 89, l: 2.15, x: 2.05, ang: 40, ra: 1.66, rb: 1.62, lh }, 0.98, 2.8, 0.98, 2.8),
  acidFrame({ th: 107, l: 3.5, x: 1.74, ang: 38, ra: 1.74, rb: 1.61, lh }, 0.97, 2.9, 1.01, 2.6),
  acidFrame({ th: 108, l: 3.6, x: 1.68, ang: 38, ra: 1.68, lh }, 0.97, 2.9, 1.21, 2.42),
  acidFrame({ th: 109.5, l: 3.7, x: 1.63, ang: 37, ra: 1.63, lh }, 0.97, 2.9, 1.7, 2.68),
];
const acidLps: LpDef[] = [
  ...own(BO, 'SiB'), ...own(AO, 'SiA'), { id: 'L1', atom: 'L', toward: 'HL' }, { id: 'L2', atom: 'L', opp: ['SiB', 'Lh', 'HL'] }, { id: 'lx', atom: 'L', toward: 'SiB', on: 0 },
  { id: 'x1', atom: 'X', toward: 'SiB' }, { id: 'x2', atom: 'X', opp: ['SiA', 'H0', 'SiB'] }, { id: 'x3', atom: 'X', toward: 'H0', on: 0 }, ...waterLps('W', 'HL', 0), ...waterLps('V', 'H0'),
];
const acidK: Keyframe[] = [
  {
    title: '反应物：两个 Si(OH)₄ 与 H₃O⁺', ep: 0, pos: A[0], q: { W: '+' }, arrows: ['LHL', 'WHL'], orbs: ['pl'],
    text: '酸性溶液中几乎没有 SiO⁻，亲核试剂只能是中性的 Si–OH，能力弱。酸的作用是活化另一个硅：先把它的一个 OH 质子化。', orb: 'OH 上氧的孤对电子与 H₃O⁺ 的 O–H σ* 同相重叠。',
  },
  { title: '过渡态 1：OH 得到质子', ts: true, ep: 0.12, pos: A[1], q: { W: 'δ+', L: 'δ+' }, arrows: ['LHL', 'WHL'], orbs: ['pl'], bonds: { 'L-HL': 0.5, 'W-HL': 0.5 }, lp: { L1: 0.5, W1: 0.5 }, text: '质子转移很快。', orb: 'O–H 的电子对留在水上。' },
  {
    title: '(HO)₃Si–OH₂⁺', ep: 0.28, pos: A[2], q: { L: '+' }, arrows: ['at', 'lv'], orbs: ['sn'], bonds: { 'L-HL': 1, 'W-HL': 0 }, lp: { L1: 0, W1: 1 },
    text: '离去基团从 OH⁻ 变成了水，硅的部分正电荷也更大，弱的亲核试剂也能进攻了。', orb: '另一个 Si–OH 的孤对电子从背面与 Si–OH₂⁺ 的 σ*（LUMO）同相重叠。',
  },
  {
    title: '过渡态 2：进攻与离去', ts: true, ep: 0.5, pos: A[3], q: { X: 'δ+', L: 'δ+' }, arrows: ['at', 'lv'], orbs: ['sn'], bonds: { 'SiB-X': 0.5, 'SiB-L': 0.5 }, lp: { x1: 0.5, lx: 0.5 },
    text: '硅周围有五个氧，进来的氧和离开的水在一条直线上。这一步最慢。', orb: '电子流进 σ*，Si–OH₂ 键断开。',
  },
  {
    title: '质子化的二聚体', ep: 0.72, pos: A[4], q: { X: '+' }, arrows: ['VH0', 'XH0'], orbs: ['pv'], bonds: { 'SiB-X': 1, 'SiB-L': 0 }, lp: { x1: 0, lx: 1 },
    lpSpec: { L1: { opp: ['HL', 'Lh', 'SiB'] }, L2: { opp: ['HL', 'Lh', 'SiB'] } },
    text: '桥氧连着两个硅和一个氢，带正电荷，酸性很强。', orb: '溶剂水的孤对电子与桥氧 O–H 的 σ* 同相重叠。',
  },
  { title: '过渡态 3：失去质子', ts: true, ep: 0.85, pos: A[5], q: { X: 'δ+', V: 'δ+' }, arrows: ['VH0', 'XH0'], orbs: ['pv'], bonds: { 'X-H0': 0.5, 'V-H0': 0.5 }, lp: { x3: 0.5, V1: 0.5 }, text: '质子交给溶剂水。', orb: 'O–H 的电子对留在桥氧上。' },
  {
    title: '产物：二聚体、H₂O 与 H₃O⁺', ep: 1, pos: A[6], q: { V: '+' }, bonds: { 'X-H0': 0, 'V-H0': 1 }, lp: { x3: 1, V1: 0 },
    text: 'H⁺ 复原，所以酸是催化剂。已经接上 Si–O–Si 的硅电子更少，再被质子化较难，因此酸性条件下链的末端优先反应，得到支化少的长链。',
  },
];
const acid: Partial<ReactionBody> = {
  equation: '2Si(OH)₄ → (HO)₃Si–O–Si(OH)₃ + H₂O（H⁺ 催化）',
  netCharge: 1,
  view: { target: [0.3, 0, 0], dir: [0.12, 0.2, 1], dist: 14.5 },
  atoms: [...coreAtoms, { id: 'HL', el: 'H' }, ...['W', 'V'].flatMap((k) => [{ id: k, el: 'O' }, { id: k + 'a', el: 'H' }, { id: k + 'b', el: 'H' }])],
  bonds: [...coreBonds, { a: 'L', b: 'HL', o: 0 }, { a: 'W', b: 'HL', o: 1 }, { a: 'V', b: 'H0', o: 0 }, ...['W', 'V'].flatMap((k) => [{ a: k, b: k + 'a', o: 1 }, { a: k, b: k + 'b', o: 1 }])],
  lps: acidLps,
  special: [],
  orbitals: [attackOrb, { id: 'pl', lobes: protonOrbs('W', 'HL', 'L', 0.85), nodes: [{ between: ['W', 'HL'], r: 0.5 }] }, { id: 'pv', lobes: protonOrbs('X', 'H0', 'V', 0.85), nodes: [{ between: ['X', 'H0'], r: 0.5 }] }],
  arrows: [
    ...protonArrows('W', 'HL', 'L', 'L1', [-0.9, -0.45, 0]), { id: 'at', from: { lp: 'x1' }, to: { atom: 'SiB' }, side: Y }, { id: 'lv', from: { bond: ['SiB', 'L'] }, to: { atom: 'L' }, side: [0, -1, 0] },
    ...protonArrows('X', 'H0', 'V', 'V1', [1, 0.3, 0]),
  ],
  keyframes: acidK,
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.42, type: 'R', label: '2Si(OH)₄' }, { id: 'TS1', x: 0.12, E: 0.58, type: 'TS', label: '质子化‡' }, { id: 'I1', x: 0.28, E: 0.52, type: 'I', label: 'Si–OH₂⁺' }, { id: 'TS2', x: 0.5, E: 0.88, type: 'TS', label: '取代‡' },
      { id: 'I2', x: 0.72, E: 0.44, type: 'I', label: '质子化二聚体' }, { id: 'TS3', x: 0.85, E: 0.5, type: 'TS', label: '失质子‡' }, { id: 'P', x: 1, E: 0.3, type: 'P', label: 'Si–O–Si' },
    ],
  },
};

const rx: Reaction = {
  id: 'silicate-condensation',
  module: 'condensation',
  equation: '2Si(OH)₄ → (HO)₃Si–O–Si(OH)₃ + H₂O（OH⁻ 催化）',
  netCharge: -1,
  view: { target: [0.5, 0, 0], dir: [0.12, 0.2, 1], dist: 14 },
  atoms: [...coreAtoms, { id: 'Q', el: 'O' }, { id: 'Qh', el: 'H' }],
  bonds: [...coreBonds, { a: 'Q', b: 'H0', o: 0 }, { a: 'Q', b: 'Qh', o: 1 }],
  lps: [
    ...coreLps, { id: 'x1', atom: 'X', toward: 'SiB' }, { id: 'x2', atom: 'X', opp: ['SiA', 'H0', 'SiB'] }, { id: 'x3', atom: 'X', toward: 'H0', on: 0 },
    { id: 'q1', atom: 'Q', toward: 'H0' }, { id: 'q2', atom: 'Q', tet: ['H0', 'Qh'], k: 0 }, { id: 'q3', atom: 'Q', tet: ['H0', 'Qh'], k: 1 },
  ],
  special: [{ kind: '3c4e', atoms: ['X', 'SiB', 'L'] }],
  orbitals: [attackOrb, { id: 'pt', lobes: protonOrbs('X', 'H0', 'Q', 0.85), nodes: [{ between: ['X', 'H0'], r: 0.5 }] }],
  arrows: [...protonArrows('X', 'H0', 'Q', 'q1', [1, 0.3, 0]), { id: 'at', from: { lp: 'x1' }, to: { atom: 'SiB' }, side: Y }, { id: 'lv', from: { bond: ['SiB', 'L'] }, to: { atom: 'L' }, side: Y }],
  keyframes: [
    {
      title: '反应物：两个 Si(OH)₄ 与 OH⁻', ep: 0, pos: F[0], q: { Q: '−' }, arrows: ['QH0', 'XH0'], orbs: ['pt'],
      text: '硅酸是弱酸。碱先夺走其中一个分子的质子。', orb: 'OH⁻ 的孤对电子与 Si–O–H 的 O–H σ* 同相重叠。',
    },
    { title: '过渡态 1：质子转移', ts: true, ep: 0.1, pos: F[1], q: { Q: 'δ−', X: 'δ−' }, arrows: ['QH0', 'XH0'], orbs: ['pt'], bonds: { 'X-H0': 0.5, 'Q-H0': 0.5 }, lp: { q1: 0.5, x3: 0.5 }, text: '质子转移很快。', orb: 'O–H 的电子对留给硅酸的氧。' },
    {
      title: '(HO)₃Si–O⁻ 与 Si(OH)₄', ep: 0.24, pos: F[2], q: { X: '−' }, arrows: ['at'], orbs: ['sn'], bonds: { 'X-H0': 0, 'Q-H0': 1 }, lp: { q1: 0, x3: 1 },
      text: 'SiO⁻ 是强得多的亲核试剂，去进攻另一个中性的 Si(OH)₄。两个都带负电荷时互相排斥，所以碱性太强反而变慢。',
      orb: 'SiO⁻ 的孤对电子（HOMO）从背面与 Si–OH 的 σ*（LUMO）同相重叠。Si 半径大，能再容纳一个氧。',
    },
    { title: '过渡态 2：形成 Si–O 键', ts: true, ep: 0.42, pos: F[3], q: { X: 'δ−', SiB: 'δ−' }, arrows: ['at'], orbs: ['sn'], bonds: { 'SiB-X': 0.4 }, lp: { x1: 0.6 }, text: '另外三个 OH 向后翻，给进来的氧让出位置。', orb: '电子流进 σ*，对面的 Si–OH 键开始变长。' },
    {
      title: '五配位硅中间体', ep: 0.58, pos: F[4], q: { SiB: '−' }, arrows: ['lv'], bonds: { 'SiB-X': 1 }, lp: { x1: 0 },
      text: '三角双锥：进来的 O 和要离开的 OH 在轴向。轴向三个原子共用两对电子（三中心四电子键），所以轴向的键更长、更弱。',
    },
    { title: '过渡态 3：OH⁻ 离开', ts: true, ep: 0.76, pos: F[5], q: { SiB: 'δ−', L: 'δ−' }, arrows: ['lv'], bonds: { 'SiB-L': 0.4 }, lp: { lx: 0.6 }, text: 'OH⁻ 是较差的离去基团，这一步通常最慢；溶剂水用氢键帮助它离开。' },
    {
      title: '产物：Si–O–Si 二聚体与 OH⁻', ep: 1, pos: F[6], q: { L: '−' }, bonds: { 'SiB-L': 0 }, lp: { lx: 1 },
      text: 'OH⁻ 复原，所以碱是催化剂，净结果是脱去一分子水。连接桥氧多的硅酸性更强，更容易变成 SiO⁻，因此碱性条件下倾向于生成高度交联的致密颗粒。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.42, type: 'R', label: '2Si(OH)₄ + OH⁻' }, { id: 'TS1', x: 0.1, E: 0.48, type: 'TS', label: '质子转移‡' }, { id: 'I1', x: 0.24, E: 0.3, type: 'I', label: 'SiO⁻' }, { id: 'TS2', x: 0.42, E: 0.62, type: 'TS', label: '进攻‡' },
      { id: 'I2', x: 0.58, E: 0.55, type: 'I', label: '五配位' }, { id: 'TS3', x: 0.76, E: 0.76, type: 'TS', label: '失 OH⁻‡' }, { id: 'P', x: 1, E: 0.3, type: 'P', label: 'Si–O–Si' },
    ],
  },
  variantFactor: 'cat',
  variants: { acid },
  factors: [
    {
      id: 'cat', label: '催化剂',
      options: [
        { label: '碱（OH⁻）', text: '碱活化亲核试剂：Si–OH 变成 SiO⁻。得到高度交联的颗粒。' },
        { label: '酸（H₃O⁺）', variant: 'acid', text: '酸活化离去基团：Si–OH 变成 Si–OH₂⁺。得到支化较少的链，凝胶更细密。' },
      ],
    },
    {
      id: 'ph', label: '离 pH 2 有多远',
      options: [
        { label: '酸性或碱性足够', text: '有足够的 Si–OH₂⁺ 或 SiO⁻，缩合较快。' },
        { label: 'pH 约 2', dE: { TS2: 0.12, TS3: 0.12 }, text: '接近二氧化硅的等电点，两种活化的物种都最少，缩合最慢，溶胶可以保存较久。' },
      ],
    },
    {
      id: 'src', label: '硅的来源',
      options: [
        { label: 'Si(OH)₄', text: '直接缩合脱水。' },
        { label: 'SiCl₄', jump: 'silicon-hydrolysis', text: '先水解成 Si(OH)₄ 再缩合。水解极快，难以控制。' },
        { label: 'Si(OEt)₄', text: '水解慢，可以用酸、碱和水量来控制，是溶胶–凝胶法最常用的原料。缩合时也可以脱去一分子乙醇。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：酸催化时，硅是经过五配位中间体，还是一步完成取代（图中的画法），没有定论；质子在哪个氧上也难以直接测定。',
    '碱催化路径中，离开的 OH⁻ 很可能在离开的同时就从水或相邻的 OH 得到质子，图中分开来画。',
    '键长取典型值，能量图为定性示意，两条路径的能量不能互相比较。',
  ],
};
export default rx;
