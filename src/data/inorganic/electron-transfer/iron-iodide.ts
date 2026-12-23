import type { MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { bound, dz2, hal3, ligAtoms, ligBonds, ligIds, ligand, type Pos } from '../helpers.ts';

/*
 * 2 Fe3+ + 2 I− → 2 Fe2+ + I2 in water.
 *   1  I1− replaces the water W of Fe1            → [FeI]2+
 *   2  I2− comes up behind I1, one electron goes to Fe1, W returns  → Fe1(II) + I2•−
 *   3  I2•− gives its σ* electron to Fe2 (outer sphere)             → Fe2(II) + I2
 * Fe1, I1 and I2 lie on the x axis; Fe2 waits below. Water ligands are dative, high-spin iron throughout.
 * I2•− is a two-centre three-electron bond (order ½), handled as a delocalised centre with ½− on each iodine.
 * Lengths (Å): Fe(III)–O 2.00, Fe(II)–O 2.13, Fe–I 2.65, I–I 2.67 (I2), 3.2 (I2•−): typical values.
 */
const q = Math.SQRT1_2;
const EQ: Vec3[] = [[0, q, q], [0, q, -q], [0, -q, -q], [0, -q, q]];
const D2: Vec3[] = [[q, q, 0], [-q, q, 0], [q, -q, 0], [-q, -q, 0], [0, 0, 1], [0, 0, -1]];
const MX: Vec3 = [-1, 0, 0];
const X: Vec3 = [1, 0, 0];
const LA = ['A1', 'A2', 'A3', 'A4', 'A5'];
const LB = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6'];
interface G { f1: number; r1: number; w: Vec3; wd: Vec3; i1: Vec3; i2: Vec3; f2: Vec3; r2: number }
const f = (g: G): Pos => {
  const Fe1: Vec3 = [g.f1, 0, 0];
  const p: Pos = { Fe1, Fe2: g.f2, I1: g.i1, I2: g.i2, ...ligand('W', 'H2O', g.w, g.wd, 90) };
  EQ.forEach((d, i) => Object.assign(p, bound(LA[i], 'H2O', Fe1, d, g.r1, 90)));
  Object.assign(p, bound('A5', 'H2O', Fe1, MX, g.r1));
  D2.forEach((d, i) => Object.assign(p, bound(LB[i], 'H2O', g.f2, d, g.r2, i < 4 ? 90 : 45)));
  return p;
};
const DN: Vec3 = [0.35, -0.94, 0];
const F: Pos[] = [
  f({ f1: -4.2, r1: 2.0, w: [-2.2, 0, 0], wd: X, i1: [-0.4, 2.9, 0], i2: [3.5, 1.4, 0], f2: [3.0, -6.0, 0], r2: 2.0 }),
  f({ f1: -4.2, r1: 2.0, w: [-2.5, -2.3, 0], wd: [0.6, -0.8, 0], i1: [-1.1, 1.2, 0], i2: [3.5, 1.2, 0], f2: [3.0, -6.0, 0], r2: 2.0 }),
  f({ f1: -4.2, r1: 2.02, w: [-2.4, -4.2, 0], wd: DN, i1: [-1.55, 0, 0], i2: [2.6, 0.3, 0], f2: [3.0, -6.0, 0], r2: 2.0 }),
  f({ f1: -4.3, r1: 2.07, w: [-2.6, -2.7, 0], wd: [0.55, -0.84, 0], i1: [-1.3, 0, 0], i2: [2.0, 0, 0], f2: [3.0, -6.0, 0], r2: 2.0 }),
  f({ f1: -4.7, r1: 2.13, w: [-2.57, 0, 0], wd: X, i1: [1.1, 0, 0], i2: [4.3, 0, 0], f2: [3.0, -5.4, 0], r2: 2.0 }),
  f({ f1: -4.7, r1: 2.13, w: [-2.57, 0, 0], wd: X, i1: [1.3, 0, 0], i2: [4.23, 0, 0], f2: [3.0, -5.2, 0], r2: 2.07 }),
  f({ f1: -4.7, r1: 2.13, w: [-2.57, 0, 0], wd: X, i1: [1.5, 0.4, 0], i2: [4.17, 0.4, 0], f2: [3.0, -5.9, 0], r2: 2.13 }),
];
const fe3: MetalState = { ox: 3, d: 5, ve: 17, unpaired: 5, spin: 'high', why: '弱场配体，高自旋 d⁵；经典配合物不受 18 电子规则约束' };
const fe2: MetalState = { ox: 2, d: 6, ve: 18, unpaired: 4, spin: 'high' };
const aqua = (n: string) => ({ a: n, s: 0.8, p: 0.12, r0: 2.0 });

const rx: Reaction = {
  id: 'iron-iodide',
  module: 'electron-transfer',
  equation: '2Fe³⁺ + 2I⁻ → 2Fe²⁺ + I₂（经 [FeI]²⁺ 与 I₂•⁻）',
  netCharge: 4,
  view: { target: [0, -1.5, 0], dir: [0.12, 0.22, 1], dist: 19 },
  atoms: [
    { id: 'Fe1', el: 'Fe' }, { id: 'Fe2', el: 'Fe' }, { id: 'I1', el: 'I' }, { id: 'I2', el: 'I' }, ...ligAtoms('W', 'H2O'),
    ...[...LA, ...LB].flatMap((n) => ligAtoms(n, 'H2O')),
  ],
  bonds: [
    { a: 'Fe1', b: 'W', o: 1, dative: 'W' }, { a: 'Fe1', b: 'I1', o: 0, dative: 'I1' }, { a: 'I1', b: 'I2', o: 0 }, ...ligBonds('W', 'H2O'),
    ...LA.flatMap((n) => [{ a: 'Fe1', b: n, o: 1, dative: n }, ...ligBonds(n, 'H2O')]), ...LB.flatMap((n) => [{ a: 'Fe2', b: n, o: 1, dative: n }, ...ligBonds(n, 'H2O')]),
  ],
  centers: { diiodide: ['I1', 'I2'] },
  lps: [
    ...hal3('I1', 'Fe1'), { id: 'i1', atom: 'I1', toward: 'Fe1' }, ...hal3('I2', 'I1'), { id: 'i2', atom: 'I2', toward: 'I1' }, { id: 'r', atom: 'I2', away: 'I1', e: 1, on: 0 },
    { id: 'wm', atom: 'W', tet: ['Wa', 'Wb'], k: 0, on: 0 }, { id: 'wf', atom: 'W', tet: ['Wa', 'Wb'], k: 1 },
    ...[...LA, ...LB].map((o) => ({ id: `l${o}`, atom: o, tet: [`${o}a`, `${o}b`] as [string, string], k: 1 as const })),
    { id: 'e1', atom: 'Fe1', e: 1, dir: [0.5, 0.87, 0], on: 0 }, { id: 'e2', atom: 'Fe2', e: 1, dir: [0, 1, 0], on: 0 },
  ],
  spectators: [...LA, ...LB].flatMap((n) => ligIds(n, 'H2O')),
  simplified: '溶剂水只画一个：先从 Fe 上离开、后来又补回空位的是同一个水分子，它代表溶剂里的任意一个水分子。',
  // only Fe1: the panel follows the iron that binds iodide
  fields: [{ metal: 'Fe1', z: 'A5', x: 'A1', ligands: [...LA.map(aqua), aqua('W'), { a: 'I1', s: 0.45, p: 0.12, r0: 2.65 }] }],
  orbitals: [
    {
      id: 'et', nodes: [{ between: ['Fe1', 'I1'], r: 0.8 }],
      lobes: [
        { at: 'I2', toward: 'I1', len: 1.4, w: 0.95, ph: 1 }, { at: 'I2', away: 'I1', len: 1.2, w: 0.8, ph: -1 }, { at: 'I1', toward: 'I2', len: 1.3, w: 0.9, ph: 1 }, { at: 'I1', toward: 'Fe1', len: 0.95, w: 0.7, ph: -1 }, ...dz2('Fe1', X, 1, 1.1, 0.7),
      ],
    },
    {
      id: 'so', nodes: [{ between: ['I1', 'I2'], r: 0.9 }],
      lobes: [{ at: 'I1', toward: 'I2', len: 0.95, w: 0.7, ph: -1 }, { at: 'I1', away: 'I2', len: 1.35, w: 0.9, ph: 1 }, { at: 'I2', toward: 'I1', len: 0.95, w: 0.7, ph: 1 }, { at: 'I2', away: 'I1', len: 1.35, w: 0.9, ph: -1 }],
    },
  ],
  arrows: [
    { id: 's1', from: { lp: 'i1' }, to: { atom: 'Fe1' }, side: [0, 1, 0] }, { id: 's2', from: { bond: ['Fe1', 'W'] }, to: { atom: 'W' }, side: [0, -1, 0] },
    { id: 't1', from: { bond: ['Fe1', 'I1'] }, to: { atom: 'Fe1' }, side: [0, 1, 0], half: true }, { id: 't2', from: { bond: ['Fe1', 'I1'] }, to: { bond: ['I1', 'I2'] }, side: [0, 1, 0], half: true }, { id: 't3', from: { lp: 'i2' }, to: { bond: ['I1', 'I2'] }, side: [0, -1, 0], half: true },
    { id: 'u', from: { lp: 'r' }, to: { atom: 'Fe2' }, side: [1, 0, 0], half: true },
  ],
  keyframes: [
    {
      title: '反应物：两个 [Fe(H₂O)₆]³⁺ 与两个 I⁻', ep: 0, pos: F[0], q: { Fe1: '3+', Fe2: '3+', I1: '−', I2: '−' }, metals: { Fe1: fe3, Fe2: fe3 }, arrows: ['s1', 's2'],
      text: 'Fe³⁺ 是高自旋 d⁵，配位水换得较快。I⁻ 靠近其中一个 Fe³⁺，准备取代一个水。',
    },
    {
      title: '过渡态 1：I⁻ 进来，水离开', ts: true, ep: 0.14, pos: F[1], q: { Fe1: '3+', Fe2: '3+', I1: '−', I2: '−' }, arrows: ['s1', 's2'], bonds: { 'Fe1-W': 0.4, 'Fe1-I1': 0.35 }, lp: { i1: 0.6, wm: 0.5 },
      text: '普通的配体取代，氧化态不变。',
    },
    {
      title: '[Fe(H₂O)₅I]²⁺', ep: 0.3, pos: F[2], q: { Fe1: '3+', Fe2: '3+', I1: '−', I2: '−' }, metals: { Fe1: fe3, Fe2: fe3 }, arrows: ['t1', 't2', 't3'], orbs: ['et'], bonds: { 'Fe1-W': 0, 'Fe1-I1': 1 }, lp: { i1: 0, wm: 1 },
      text: 'I⁻ 直接连着 Fe³⁺，电子可以沿着这个键过去。但单独生成 I 原子代价太大，要等第二个 I⁻ 从背后靠近，帮忙稳定它。',
      orb: '第二个 I⁻ 的孤对电子与 Fe–I 的 σ* 在 I 的外侧同相重叠。电子由两个 I 共同给出，流向 Fe 的 d 轨道。',
    },
    {
      title: '过渡态 2：第一个电子转移（决速步）', ts: true, ep: 0.46, pos: F[3], q: { Fe1: 'δ+', Fe2: '3+', I1: 'δ−', I2: 'δ−' }, arrows: ['t1', 't2', 't3'], orbs: ['et'],
      bonds: { 'Fe1-I1': 0.5, 'I1-I2': 0.25, 'Fe1-W': 0.3 }, lp: { i2: 0.5, r: 0.5, e1: 0.5, wm: 0.7 },
      text: '一个电子到了 Fe 上，两个 I 之间开始成键，Fe–I 键断开，水补回空位。过渡态里有一个 Fe³⁺ 和两个 I⁻，所以速率与 [Fe³⁺][I⁻]² 成正比。', orb: 'Fe–I 之间有节面，电子进去，这个键就断开。',
    },
    {
      title: 'Fe²⁺ 与 I₂•⁻', ep: 0.62, pos: F[4], q: { Fe1: '2+', Fe2: '3+', I1: '½−', I2: '½−' }, metals: { Fe1: fe2, Fe2: fe3 }, radicals: ['I2', 'Fe1'], arrows: ['u'], orbs: ['so'],
      bonds: { 'Fe1-I1': 0, 'I1-I2': 0.5, 'Fe1-W': 1 }, lp: { i2: 0, r: 1, e1: 1, wm: 0 }, lpSpec: Object.fromEntries([0, 120, 240].map((az, i) => [`I1${i}`, { away: 'I2', ang: 70.5, az, hint: [0, 1, 0] as Vec3 }])),
      text: 'I₂•⁻ 是自由基：两个 I 之间有三个电子，键级只有一半，键比 I₂ 长。未成对电子由两个 I 平分，图中画在一个 I 上。另一个 Fe 仍是 Fe³⁺（高自旋 d⁵，5 个未成对电子）。',
      orb: '三个电子中，两个在成键的 σ 轨道，一个在反键的 σ* 轨道（SOMO，图中所示）。这个电子能量高，容易给出。',
    },
    {
      title: '过渡态 3：第二个电子转移', ts: true, ep: 0.8, pos: F[5], q: { Fe1: '2+', Fe2: 'δ+', I1: 'δ−', I2: 'δ−' }, arrows: ['u'], orbs: ['so'], bonds: { 'I1-I2': 0.75 }, lp: { r: 0.5, e2: 0.5 },
      text: 'I₂•⁻ 把 σ* 里的电子交给另一个 Fe³⁺。图中按外层机理画：配位水没有离开，I 不直接连 Fe。Fe–O 键随着伸长。', orb: 'σ* 里的电子离开，I–I 键变短、变强。',
    },
    {
      title: '产物：两个 Fe²⁺ 与 I₂', ep: 1, pos: F[6], q: { Fe1: '2+', Fe2: '2+' }, metals: { Fe1: fe2, Fe2: fe2 }, radicals: ['Fe1', 'Fe2'], bonds: { 'I1-I2': 1 }, lp: { r: 0, e2: 1 },
      text: '生成的 I₂ 使淀粉变蓝；I⁻ 过量时，它与 I⁻ 结合成棕黄色的 I₃⁻。每个 Fe³⁺ 只接受一个电子，两个 I⁻ 要失去两个电子，所以是 2 : 2。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.52, type: 'R', label: '2Fe³⁺ + 2I⁻' }, { id: 'TS1', x: 0.14, E: 0.68, type: 'TS', label: '取代‡' }, { id: 'I1', x: 0.3, E: 0.5, type: 'I', label: '[FeI]²⁺' },
      { id: 'TS2', x: 0.46, E: 0.88, type: 'TS', label: '第一个电子‡' }, { id: 'I2', x: 0.62, E: 0.63, type: 'I', label: 'Fe²⁺ + I₂•⁻' }, { id: 'TS3', x: 0.8, E: 0.72, type: 'TS', label: '第二个电子‡' }, { id: 'P', x: 1, E: 0.28, type: 'P', label: '2Fe²⁺ + I₂' },
    ],
  },
  factors: [
    {
      id: 'x', label: '卤离子',
      options: [
        { label: 'I⁻', text: 'E°(I₂/I⁻) ≈ 0.54 V，低于 E°(Fe³⁺/Fe²⁺) ≈ 0.77 V，Fe³⁺ 能氧化 I⁻。' },
        { label: 'Br⁻、Cl⁻', dE: { TS2: 0.12, I2: 0.3, TS3: 0.3, P: 0.6 }, text: 'E° 分别约为 1.07 V 和 1.36 V，都比 Fe³⁺ 高，不会被氧化，只生成 [FeBr]²⁺、[FeCl]²⁺ 这类配离子。所以有 FeCl₃、FeBr₃，却得不到稳定的 FeI₃。' },
      ],
    },
    {
      id: 'f', label: '加入 F⁻',
      options: [
        { label: '不加', text: 'Fe³⁺ 以水合离子存在，氧化性足够。' },
        { label: '加入', dE: { R: -0.25, TS1: 0.05, P: 0.05 }, text: 'F⁻ 与 Fe³⁺ 结合很牢，与 Fe²⁺ 结合很弱，Fe³⁺ 变得难还原，I⁻ 不再被氧化。碘量法测铜时加 F⁻，就是为了防止 Fe³⁺ 干扰。' },
      ],
    },
    {
      id: 'p', label: '产物的去向',
      options: [
        { label: 'I₂ 留在溶液里', text: 'Fe²⁺ 和 I₂ 积累后，逆反应变得明显，反应不会完全。' },
        { label: '除去 I₂（加 S₂O₃²⁻ 或萃取）', dE: { P: -0.12 }, jump: 'iodine-thiosulfate', text: 'I₂ 不断被拿走，平衡一直向右移动，反应可以进行到底。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：第一个电子转移一般认为经 [FeI]²⁺ 进行（内层），I₂•⁻ 与第二个 Fe³⁺ 的反应是内层还是外层，没有对照原始文献；图中取外层（待核实）。',
    '速率与 [Fe³⁺][I⁻]² 成正比，是反应初期、产物很少时的通常说法（待核实）。',
    'Fe 上的圆点只画出新得到的那个电子；Fe³⁺、Fe²⁺ 的全部 d 电子数见画面左下角的金属状态。右侧的 d 轨道图只跟踪与 I⁻ 结合的那个 Fe。',
    '一部分 Fe³⁺ 在溶液中以 [Fe(OH)]²⁺ 存在，也能参加反应，图中没有画。键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
