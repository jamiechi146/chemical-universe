import type { Keyframe, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { bound, dz2, ligAtoms, ligBonds, ligIds, ligand, type Pos } from '../helpers.ts';

/*
 * Taube's inner-sphere experiment, three steps as in Miessler, Fischer, Tarr, 5th ed., section 12.8.1:
 *   (1) substitution at labile Cr(II): Cl⁻ bridges the two metals;  (2) electron transfer through the bridge;
 *   (3) the Co–Cl bond breaks, water takes the free site on Co.
 * The bridge lies on the x axis (Co left, Cr right). Equatorial ligands sit at (0, ±1, ±1)/√2, so the leaving and
 * the entering water (W) pass between two of them. W stands for any solvent molecule.
 * All ligands are counted ionically: every metal–ligand bond is dative, Cl keeps −1 throughout.
 * Bond lengths (Å) are typical values: Co(III)–N 1.96, Co(II)–N 2.1–2.2, Co–Cl 2.27, Cr(II)–O 2.07 (equatorial)
 * and 2.39 (axial, Jahn–Teller), Cr(III)–O 1.98, Cr(III)–Cl 2.32.
 */
const q = Math.SQRT1_2;
const EQ: Vec3[] = [[0, q, q], [0, q, -q], [0, -q, -q], [0, -q, q]];
const X: Vec3 = [1, 0, 0];
const MX: Vec3 = [-1, 0, 0];

interface Geo { co: number; cl: number; cr: number; n: number; nax: number; o: number; oax: number; w: Pos }
function frame(g: Geo): Pos {
  const Co: Vec3 = [g.co, 0, 0];
  const Cr: Vec3 = [g.cr, 0, 0];
  const p: Pos = { Co, Cr, Cl: [g.cl, 0, 0], ...g.w };
  EQ.forEach((d, i) => {
    Object.assign(p, bound(`N${i + 1}`, 'NH3', Co, d, g.n, 30 * i));
    Object.assign(p, bound(`O${i + 1}`, 'H2O', Cr, d, g.o, 90));
  });
  Object.assign(p, bound('N5', 'NH3', Co, MX, g.nax), bound('O5', 'H2O', Cr, X, g.oax));
  return p;
}
const W = (O: Vec3, d: Vec3): Pos => ligand('W', 'H2O', O, d, 90);

const F: Pos[] = [
  frame({ co: -4.1, cl: -1.83, cr: 4.1, n: 1.96, nax: 1.96, o: 2.07, oax: 2.39, w: W([1.71, 0, 0], MX) }),
  frame({ co: -3.3, cl: -1.02, cr: 2.2, n: 1.96, nax: 1.96, o: 2.07, oax: 2.35, w: W([0.44, 2.69, 0], [-0.55, 0.84, 0]) }),
  frame({ co: -2.7, cl: -0.4, cr: 2.45, n: 1.97, nax: 1.97, o: 2.07, oax: 2.36, w: W([-0.3, 4.3, 0], [0, 1, 0]) }),
  frame({ co: -2.7, cl: -0.27, cr: 2.28, n: 2.03, nax: 2.05, o: 2.02, oax: 2.1, w: W([-0.4, 4.3, 0], [0, 1, 0]) }),
  frame({ co: -2.75, cl: -0.15, cr: 2.18, n: 2.03, nax: 2.2, o: 1.98, oax: 1.99, w: W([-0.5, 4.2, 0], [0, 1, 0]) }),
  frame({ co: -3.3, cl: 0.1, cr: 2.42, n: 2.12, nax: 2.16, o: 1.98, oax: 1.99, w: W([-1.65, 2.5, 0], [0.55, 0.84, 0]) }),
  frame({ co: -4.3, cl: 1.7, cr: 4.02, n: 2.15, nax: 2.17, o: 1.98, oax: 1.99, w: W([-2.15, 0, 0], X) }),
];

const AMMINES = ['N1', 'N2', 'N3', 'N4', 'N5'];
const AQUAS = ['O1', 'O2', 'O3', 'O4', 'O5'];

const co3: MetalState = { ox: 3, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const cr2: MetalState = { ox: 2, d: 4, ve: 16, unpaired: 4, spin: 'high', why: '弱场的水配合物，成键以 σ 给予为主，不受 18 电子规则约束' };
const cr3: MetalState = { ox: 3, d: 3, ve: 15, unpaired: 3, why: '3 个 d 电子都在 t₂g 轨道，配位饱和；经典配合物不受 18 电子规则约束' };
const co2ls: MetalState = { ox: 2, d: 7, ve: 19, unpaired: 1, spin: 'low', why: '第 7 个 d 电子填进反键的 e_g 轨道，配合物因此变得活泼' };
const co2hs: MetalState = { ox: 2, d: 7, ve: 19, unpaired: 3, spin: 'high', why: '2 个电子在反键的 e_g 轨道，配合物因此变得活泼' };

/** charges and the transferable e_g electron before and after the electron transfer */
const before = { q: { Co: '3+', Cl: '−', Cr: '2+' }, radicals: ['Cr'] };
const after = { q: { Co: '2+', Cl: '−', Cr: '3+' }, radicals: ['Co'] };

const lps: LpDef[] = [
  { id: 'cr', atom: 'Cl', toward: 'Cr' },
  { id: 'co', atom: 'Cl', toward: 'Co', on: 0 },
  { id: 'c1', atom: 'Cl', dir: [0, 1, 0.3] },
  { id: 'c2', atom: 'Cl', dir: [0, -0.3, 1] },
  { id: 'wm', atom: 'W', tet: ['Wa', 'Wb'], k: 0, on: 0 },
  { id: 'wf', atom: 'W', tet: ['Wa', 'Wb'], k: 1 },
  ...AQUAS.map((o) => ({ id: `l${o}`, atom: o, tet: [`${o}a`, `${o}b`] as [string, string], k: 1 as const })),
  { id: 'eCr', atom: 'Cr', e: 1, dir: [-0.5, -0.87, 0] },
  { id: 'eCo', atom: 'Co', e: 1, dir: [0.5, -0.87, 0], on: 0 },
];

const keyframes: Keyframe[] = [
  {
    title: '反应物：[Co(NH₃)₅Cl]²⁺ 与 [Cr(H₂O)₆]²⁺', ep: 0, pos: F[0], ...before, arrows: ['bridge', 'leave'],
    metals: { Co: co3, Cr: cr2 },
    text: 'Co(III) 是低自旋 d⁶，6 个 d 电子都在 t₂g，配体很难离开（惰性）。Cr(II) 是高自旋 d⁴，有一个电子在反键的 e_g 轨道，轴向的水结合得松，换得很快（活泼）。Cl⁻ 还有空闲的孤对电子，可以再去配位另一个金属。',
  },
  {
    title: '过渡态 1：Cl 靠近 Cr，水离开', ts: true, ep: 0.12, pos: F[1], q: before.q, arrows: ['bridge', 'leave'],
    bonds: { 'Cr-W': 0.45, 'Cr-Cl': 0.35 }, lp: { cr: 0.6, wm: 0.5 },
    text: '活泼的一方是 Cr(II)：它先放开一个轴向的水，Cl 的孤对电子填进这个空位。Co–Cl 键没有断。',
  },
  {
    title: '前体配合物：Cl 桥连两个金属', ep: 0.28, pos: F[2], ...before, arrows: ['et'], orbs: ['path'],
    bonds: { 'Cr-W': 0, 'Cr-Cl': 1 }, lp: { cr: 0, wm: 1 },
    metals: { Co: co3, Cr: cr2 },
    text: '[(NH₃)₅Co–Cl–Cr(OH₂)₅]⁴⁺。两个金属共用一个配体，电子还在 Cr 上。Cr–Cl 很长，因为 Cr 的 d(z²) 上有一个反键电子。',
    orb: 'Cr 的 d(z²)（有 1 个电子）和 Co 的 d(z²)（空）都是沿桥方向的 σ 型轨道，Cl 的 pσ 轨道同时与两者同相重叠，连成一条电子通道。',
  },
  {
    title: '过渡态 2：电子经 Cl 转移', ts: true, ep: 0.48, pos: F[3], q: { Co: 'δ+', Cl: '−', Cr: 'δ+' }, arrows: ['et'], orbs: ['path'],
    bonds: { 'Co-Cl': 0.75, 'Cr-Cl': 0.85 }, lp: { eCr: 0.5, eCo: 0.5 },
    text: '电子转移前，键长要先调整：Co 周围的键伸长，使 Co 的 e_g 轨道降低；Cr 周围的键缩短，使 Cr 的 e_g 轨道升高。两边能量相等时，电子从 Cr 转到 Co。对大多数氯桥体系，这一步决定速率。',
    orb: '电子从 Cr 的 σ* 轨道经 Cl 的 pσ 转到 Co 的 σ* 轨道。两个轨道对称性相同，通道畅通。',
  },
  {
    title: '后继配合物：Co(II)–Cl–Cr(III)', ep: 0.64, pos: F[4], ...after, arrows: ['break', 'enter'],
    bonds: { 'Co-Cl': 1, 'Cr-Cl': 1 }, lp: { eCr: 0, eCo: 1 },
    metals: { Co: co2ls, Cr: cr3 },
    text: '现在惰性和活泼对调了：Cr(III) 是 d³，t₂g 半满、e_g 全空，抓紧了 Cl；Co(II) 的 e_g 轨道里有了电子，Co–Cl 键变长变弱。',
  },
  {
    title: '过渡态 3：Co–Cl 断裂', ts: true, ep: 0.8, pos: F[5], q: after.q, arrows: ['break', 'enter'],
    bonds: { 'Co-Cl': 0.4, 'Co-W': 0.35 }, lp: { co: 0.6, wm: 0.6 },
    text: '断开的是 Co–Cl，不是 Cr–Cl，所以 Cl 留在 Cr 上。Co 空出来的位置由水占据。',
  },
  {
    title: '产物：[CrCl(H₂O)₅]²⁺ 与 [Co(NH₃)₅(H₂O)]²⁺', ep: 1, pos: F[6], ...after,
    bonds: { 'Co-Cl': 0, 'Co-W': 1 }, lp: { co: 1, wm: 0 },
    metals: { Co: co2hs, Cr: cr3 },
    text: 'Cl 从 Co 转移到了 Cr。Cr(III) 惰性，产物可以分离出来；即使溶液里另有游离的 Cl⁻，产物中的 Cl 也只来自原来的配合物。这证明电子转移时两个金属共用同一个 Cl。Co(II) 随后很快失去氨，变成 [Co(H₂O)₆]²⁺。',
  },
];

const rx: Reaction = {
  id: 'inner-sphere',
  module: 'electron-transfer',
  equation: '[Co(NH₃)₅Cl]²⁺ + [Cr(H₂O)₆]²⁺ → [Co(NH₃)₅(H₂O)]²⁺ + [CrCl(H₂O)₅]²⁺（酸性水溶液）',
  netCharge: 4,
  view: { target: [0, 0.8, 0], dir: [0.12, 0.22, 1], dist: 17 },
  atoms: [
    { id: 'Co', el: 'Co' }, { id: 'Cl', el: 'Cl' }, { id: 'Cr', el: 'Cr' }, ...ligAtoms('W', 'H2O'),
    ...AMMINES.flatMap((n) => ligAtoms(n, 'NH3')), ...AQUAS.flatMap((o) => ligAtoms(o, 'H2O')),
  ],
  bonds: [
    { a: 'Co', b: 'Cl', o: 1, dative: 'Cl' }, { a: 'Cr', b: 'Cl', o: 0, dative: 'Cl' },
    { a: 'Cr', b: 'W', o: 1, dative: 'W' }, { a: 'Co', b: 'W', o: 0, dative: 'W' }, ...ligBonds('W', 'H2O'),
    ...AMMINES.flatMap((n) => [{ a: 'Co', b: n, o: 1, dative: n }, ...ligBonds(n, 'NH3')]),
    ...AQUAS.flatMap((o) => [{ a: 'Cr', b: o, o: 1, dative: o }, ...ligBonds(o, 'H2O')]),
  ],
  lps,
  spectators: [...AMMINES.flatMap((n) => ligIds(n, 'NH3')), ...AQUAS.flatMap((o) => ligIds(o, 'H2O'))],
  simplified: '溶剂水只画出一个：先从 Cr 上离开、后来占据 Co 空位的是同一个水分子，它代表溶剂里的任意一个水分子。',
  fields: [
    { metal: 'Co', z: 'Cl', x: 'N1', ligands: [...AMMINES.map((a) => ({ a, s: 1, r0: 1.96 })), { a: 'Cl', s: 0.65, p: 0.12, r0: 2.27 }, { a: 'W', s: 0.8, p: 0.12, r0: 1.95 }] },
    { metal: 'Cr', z: 'Cl', x: 'O1', ligands: [...AQUAS.map((a) => ({ a, s: 0.8, p: 0.12, r0: 1.98 })), { a: 'Cl', s: 0.65, p: 0.12, r0: 2.32 }, { a: 'W', s: 0.8, p: 0.12, r0: 1.98 }] },
  ],
  orbitals: [
    {
      id: 'path',
      lobes: [
        ...dz2('Cr', MX, 1),
        { at: 'Cl', toward: 'Cr', len: 1.05, w: 0.72, ph: 1 },
        { at: 'Cl', toward: 'Co', len: 1.05, w: 0.72, ph: -1 },
        ...dz2('Co', X, -1),
      ],
    },
  ],
  arrows: [
    { id: 'bridge', from: { lp: 'cr' }, to: { atom: 'Cr' }, side: [0, -1, 0], bend: 1.1 },
    { id: 'leave', from: { bond: ['Cr', 'W'] }, to: { atom: 'W' }, side: [0, 1, 0] },
    { id: 'et', from: { lp: 'eCr' }, to: { atom: 'Co' }, half: true, side: [0, -1, 0], bend: 1.2 },
    { id: 'break', from: { bond: ['Co', 'Cl'] }, to: { atom: 'Cl' }, side: [0, -1, 0] },
    { id: 'enter', from: { lp: 'wm' }, to: { atom: 'Co' }, side: [-1, 0, 0], bend: 0.6 },
  ],
  keyframes,
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.32, type: 'R', label: '反应物' },
      { id: 'TS1', x: 0.12, E: 0.5, type: 'TS', label: '搭桥‡' },
      { id: 'I1', x: 0.28, E: 0.4, type: 'I', label: '前体' },
      { id: 'TS2', x: 0.48, E: 0.78, type: 'TS', label: '电子转移‡' },
      { id: 'I2', x: 0.64, E: 0.2, type: 'I', label: '后继' },
      { id: 'TS3', x: 0.8, E: 0.34, type: 'TS', label: '断桥‡' },
      { id: 'P', x: 1, E: 0.05, type: 'P', label: '产物' },
    ],
  },
  factors: [
    {
      id: 'bridge', label: '桥联配体 X⁻（[Co(NH₃)₅X]²⁺）',
      options: [
        { label: 'Cl⁻', text: '25 °C 时速率常数约 6 × 10⁵ M⁻¹ s⁻¹（Miessler 表 12.15）。' },
        { label: 'Br⁻', dE: { TS2: -0.05 }, text: '约 1.4 × 10⁶ M⁻¹ s⁻¹，比 Cl⁻ 快：Br 的价层轨道更弥散、更容易极化，电子更容易通过。' },
        { label: 'I⁻', dE: { TS2: -0.09 }, text: '约 3 × 10⁶ M⁻¹ s⁻¹，三者中最快，顺序是 I⁻ > Br⁻ > Cl⁻。' },
      ],
    },
    {
      id: 'co', label: 'Co 上有没有能搭桥的配体',
      options: [
        { label: '有：Cl⁻', text: 'Cl⁻ 配位以后还有孤对电子，能同时连两个金属，走内层机理。' },
        { label: '没有：[Co(NH₃)₆]³⁺', dE: { TS1: 0.05, I1: 0.03, TS2: 0.17 }, jump: 'outer-cross', text: 'NH₃ 的唯一一对孤对电子已经给了 Co，不能搭桥，只能走外层机理。速率常数约 8.9 × 10⁻⁵ M⁻¹ s⁻¹，比 Cl⁻ 桥慢约 10¹⁰ 倍。能量图只示意变慢，外层反应没有桥连的前体。' },
      ],
    },
    {
      id: 'red', label: '还原剂是否活泼（能否让出配位点）',
      options: [
        { label: '活泼：[Cr(H₂O)₆]²⁺', text: '高自旋 d⁴，e_g 上有反键电子，配体交换很快，Cl 可以插进来搭桥。' },
        { label: '惰性：[Ru(NH₃)₆]²⁺', dE: { TS1: 0.12, TS2: 0.09 }, jump: 'outer-cross', text: '低自旋 d⁶，配体不离开，搭不成桥，走外层机理；对 [Co(NH₃)₅Cl]²⁺ 约 2.6 × 10² M⁻¹ s⁻¹。' },
      ],
    },
  ],
  caveats: [
    '总反应是 [Co(NH₃)₅Cl]²⁺ + [Cr(H₂O)₆]²⁺ + 5H₃O⁺ → [Co(H₂O)₆]²⁺ + [CrCl(H₂O)₅]²⁺ + 5NH₄⁺。Co(II) 失去 5 个氨是后续的快反应，没有画出。',
    '黑色圆点只画出要转移的那个 e_g 电子；各金属的全部 d 电子见“金属与 d 轨道”图。',
    '图中先生成低自旋 Co(II)，再变成高自旋。自旋变化与电子转移是先后发生还是同时发生，没有在所引教材中找到说明（待核实）。',
    '键长取典型值，d 轨道能级和轨道形状都是定性示意。',
  ],
};
export default rx;
