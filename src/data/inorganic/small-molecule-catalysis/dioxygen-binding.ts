import type { AtomDef, BondDef, FieldDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { bound, dz2, ligAtoms, ligBonds, ligIds, type Pos } from '../helpers.ts';

/*
 * [Co(II)(salen)(py)] + O2 → [Co(III)(salen)(py)(O2•−)];  + a second Co(II) → μ-peroxo dimer.
 * salen is drawn without its two benzene rings (N2O2 chelate, the skeleton of acacen), py as NH3.
 * The Co–O2 direction is x; the N2O2 plane is yz, with the ethylene bridge at the back (−z). Complex 1 left, complex 2 right.
 * Every Co–ligand bond is dative with ionic charges: Co 2+/3+, phenolate O −, superoxide and peroxide O −.
 * O2 is drawn as •O–O• so that its two unpaired electrons are counted; the real bond order of O2 is 2.
 * Lengths (Å): Co–N 1.88, Co–O(salen) 1.86, Co–NH3 2.10 (II) and 2.02 (III), Co–O2 1.90, O–O 1.21, 1.35, 1.49.
 */
const X: Vec3 = [1, 0, 0];
const MX: Vec3 = [-1, 0, 0];
const Z: Vec3 = [0, 0, 1];
/** half of the ligand in its own plane: p towards the ethylene bridge (−z), q up; the other half is the mirror image q → −q */
const HALF: [string, number, number, number][] = [['N', 1.375, 1.28, 0], ['O', -1.36, 1.27, 0], ['C1', 1.22, 2.57, 0], ['C2', 0, 3.24, 0], ['C3', -1.22, 2.55, 0], ['H1', 2.11, 3.19, 0], ['H2', 0, 4.32, 0], ['H3', -2.12, 3.15, 0], ['C4', 2.72, 0.74, 0.2]];
/** complex k: Co at M, sixth position along s·x (s = ±1), axial NH3 at distance ax, Co out of the plane by `dome` towards NH3 */
function cx(k: 1 | 2, M: Vec3, ax: number, dome: number): Pos {
  const s = k === 1 ? 1 : -1;
  const p: Pos = { [`Co${k}`]: M, ...bound(`L${k}`, 'NH3', M, [-s, 0, 0], ax, 30) };
  ([['u', 1], ['d', -1]] as const).forEach(([h, m]) => {
    HALF.forEach(([n, a, b, x]) => (p[`${n}${h}${k}`] = [M[0] + s * dome + m * x, M[1] + m * b, M[2] - a]));
    const C = p[`C4${h}${k}`];
    p[`H4${h}${k}`] = vfrom(C, [m * 0.85, m * 0.3, -0.45], 1.09);
    p[`H5${h}${k}`] = vfrom(C, [-m * 0.75, m * 0.6, -0.3], 1.09);
  });
  return p;
}
const f = (c1: Vec3, ax1: number, d1: number, Oa: Vec3, Ob: Vec3, c2: Vec3, ax2: number, d2: number): Pos => ({ ...cx(1, c1, ax1, d1), ...cx(2, c2, ax2, d2), Oa, Ob });
const oo = (A: Vec3, r: number, y = 0.866): Vec3 => vfrom(A, [0.5, y, 0], r);
const S1: Vec3 = [-1.1, 0, 0];
const P1: Vec3 = [-0.37, -0.65, 0];
const P2 = oo(P1, 1.49);
const F: Pos[] = [
  f([-4.3, 0, 0], 2.1, 0.12, [-1.3, 0.2, 0], vfrom([-1.3, 0.2, 0], [0.75, 0.66, 0], 1.21), [4.0, 0.6, 0], 2.1, 0.12),
  f([-3.7, 0, 0], 2.07, 0.07, [-1.45, 0.08, 0], oo([-1.45, 0.08, 0], 1.27), [4.0, 0.6, 0], 2.1, 0.12),
  f([-3.0, 0, 0], 2.02, 0, S1, oo(S1, 1.35), [4.0, 0.6, 0], 2.1, 0.12),
  f([-2.65, -0.35, 0], 2.02, 0, [-0.75, -0.35, 0], oo([-0.75, -0.35, 0], 1.41), [2.35, 0.8, 0], 2.06, 0.06),
  f([-2.27, -0.65, 0], 2.02, 0, P1, P2, [P2[0] + 1.9, P2[1], 0], 2.02, 0),
];
const KS = [1, 2] as const;
const HV = ['u', 'd'] as const;
const each = <T>(g: (s: string, k: 1 | 2, h: 'u' | 'd') => T[]): T[] => KS.flatMap((k) => HV.flatMap((h) => g(`${h}${k}`, k, h)));
const atoms: AtomDef[] = [
  { id: 'Co1', el: 'Co' }, { id: 'Co2', el: 'Co' }, { id: 'Oa', el: 'O' }, { id: 'Ob', el: 'O' }, ...KS.flatMap((k) => ligAtoms(`L${k}`, 'NH3')),
  ...each((s) => [{ id: `N${s}`, el: 'N' }, { id: `O${s}`, el: 'O' }, ...[1, 2, 3, 4].map((i) => ({ id: `C${i}${s}`, el: 'C' })), ...[1, 2, 3, 4, 5].map((i) => ({ id: `H${i}${s}`, el: 'H' }))]),
];
const bonds: BondDef[] = [
  { a: 'Oa', b: 'Ob', o: 1 }, { a: 'Co1', b: 'Oa', o: 0, dative: 'Oa' }, { a: 'Co2', b: 'Ob', o: 0, dative: 'Ob' },
  ...KS.flatMap((k) => [{ a: `Co${k}`, b: `L${k}`, o: 1, dative: `L${k}` }, ...ligBonds(`L${k}`, 'NH3'), { a: `C4u${k}`, b: `C4d${k}`, o: 1 }]),
  ...each((s, k) => [
    { a: `Co${k}`, b: `N${s}`, o: 1, dative: `N${s}` }, { a: `Co${k}`, b: `O${s}`, o: 1, dative: `O${s}` }, { a: `O${s}`, b: `C3${s}`, o: 1 }, { a: `C3${s}`, b: `C2${s}`, o: 2 }, { a: `C2${s}`, b: `C1${s}`, o: 1 }, { a: `C1${s}`, b: `N${s}`, o: 2 },
    { a: `N${s}`, b: `C4${s}`, o: 1 }, { a: `C1${s}`, b: `H1${s}`, o: 1 }, { a: `C2${s}`, b: `H2${s}`, o: 1 }, { a: `C3${s}`, b: `H3${s}`, o: 1 }, { a: `C4${s}`, b: `H4${s}`, o: 1 }, { a: `C4${s}`, b: `H5${s}`, o: 1 },
  ]),
];
const lps: LpDef[] = [
  { id: 'e1', atom: 'Co1', dir: X, e: 1 }, { id: 'e2', atom: 'Co2', dir: MX, e: 1 },
  { id: 'ra', atom: 'Oa', toward: 'Co1', e: 1 }, { id: 'rb', atom: 'Ob', toward: 'Co2', e: 1 },
  { id: 'a1', atom: 'Oa', dir: [0.3, -0.5, 0.8] }, { id: 'a2', atom: 'Oa', dir: [0.3, -0.5, -0.8] }, { id: 'b1', atom: 'Ob', dir: [-0.3, 0.5, 0.8] }, { id: 'b2', atom: 'Ob', dir: [-0.3, 0.5, -0.8] },
  ...each((s, _k, h) => [{ id: `p${s}`, atom: `O${s}`, dir: [0.75, h === 'u' ? -0.2 : 0.2, 0.62] as Vec3 }, { id: `q${s}`, atom: `O${s}`, dir: [-0.75, h === 'u' ? -0.2 : 0.2, 0.62] as Vec3 }]),
];
const salenO = Object.fromEntries(each((s) => [[`O${s}`, '−']]));
const c2: MetalState = { ox: 2, d: 7, ve: 17, unpaired: 1, spin: 'low', why: '五配位的低自旋 d⁷，第六个位置空着，单电子在正对空位的 d(z²) 上' };
const c3: MetalState = { ox: 3, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const field = (k: 1 | 2, O: string): FieldDef => ({
  metal: `Co${k}`, z: `L${k}`, x: `Nu${k}`,
  ligands: [...HV.flatMap((h) => [{ a: `N${h}${k}`, s: 1, r0: 1.88 }, { a: `O${h}${k}`, s: 0.9, p: 0.15, r0: 1.86 }]), { a: `L${k}`, s: 0.8, r0: 2.02 }, { a: O, s: 0.75, p: 0.1, r0: 1.9 }],
});
const V: Vec3 = vnorm([-0.866, 0.5, 0]);
const DESC = '两种写法。第一种：Co 把一个电子转给 O₂，写成 Co(III)–O₂•⁻。第二种：Co 的单电子与 O₂ 的一个单电子配对，形成共价键，电子没有完全转移，写成 Co(II)–O₂。';

const rx: Reaction = {
  id: 'dioxygen-binding',
  module: 'small-molecule-catalysis',
  equation: '[Co(salen)(py)] + O₂ ⇌ [Co(salen)(py)(O₂)]；再加 [Co(salen)(py)] → [{Co(salen)(py)}₂(μ-O₂)]',
  netCharge: 0,
  view: { target: [0, 0.1, 0], dir: [0.34, 0.24, 1], dist: 19 },
  atoms, bonds, lps,
  spectators: [...KS.flatMap((k) => ligIds(`L${k}`, 'NH3')), ...each((s) => [`N${s}`, `O${s}`, ...[1, 2, 3, 4].map((i) => `C${i}${s}`), ...[1, 2, 3, 4, 5].map((i) => `H${i}${s}`)])],
  simplified: 'salen 去掉了两个苯环，只保留 N₂O₂ 螯合骨架；轴向的吡啶（py）用 NH₃ 代替。',
  truncated: { L1: '吡啶', L2: '吡啶' },
  fields: [field(1, 'Oa'), field(2, 'Ob')],
  orbitals: [
    {
      id: 'bind', nodes: [{ between: ['Oa', 'Ob'], r: 0.6 }],
      lobes: [...dz2('Co1', X, 1), { at: 'Oa', toward: 'Co1', len: 1.1, w: 0.72, ph: 1 }, { at: 'Oa', away: 'Co1', len: 0.95, w: 0.65, ph: -1 }, { at: 'Ob', dir: V, len: 1.0, w: 0.68, ph: -1 }, { at: 'Ob', dir: vmul(V, -1), len: 1.0, w: 0.68, ph: 1 }],
    },
    {
      id: 'somo', nodes: [{ between: ['Oa', 'Ob'], r: 0.6 }],
      lobes: [{ at: 'Oa', dir: Z, len: 1.0, w: 0.68, ph: 1 }, { at: 'Oa', dir: vmul(Z, -1), len: 1.0, w: 0.68, ph: -1 }, { at: 'Ob', dir: Z, len: 1.15, w: 0.76, ph: -1 }, { at: 'Ob', dir: vmul(Z, -1), len: 1.15, w: 0.76, ph: 1 }],
    },
    { id: 'second', lobes: [...dz2('Co2', MX, 1), { at: 'Ob', toward: 'Co2', len: 1.15, w: 0.75, ph: 1 }, { at: 'Ob', away: 'Co2', len: 0.95, w: 0.65, ph: -1 }] },
  ],
  arrows: [
    { id: 'm1', from: { lp: 'e1' }, to: { bond: ['Co1', 'Oa'] }, side: [0, -1, 0], half: true }, { id: 'o1', from: { lp: 'ra' }, to: { bond: ['Co1', 'Oa'] }, side: [0, 1, 0], half: true },
    { id: 'm2', from: { lp: 'e2' }, to: { bond: ['Co2', 'Ob'] }, side: [0, 1, 0], half: true }, { id: 'o2', from: { lp: 'rb' }, to: { bond: ['Co2', 'Ob'] }, side: [0, -1, 0], half: true },
  ],
  keyframes: [
    {
      title: '起点：五配位的 Co(II) 与 O₂', ep: 0, pos: F[0], q: { Co1: '2+', Co2: '2+', ...salenO }, metals: { Co1: c2, Co2: c2 }, radicals: ['Co1', 'Co2', 'Oa', 'Ob'], exceptions: { Oa: 'radical', Ob: 'radical' }, arrows: ['m1', 'o1'], orbs: ['bind'],
      text: 'Co 周围有平面的 N₂O₂ 和一个轴向碱，第六个位置空着。Co(II) 是低自旋 d⁷，有一个单电子。O₂ 有两个单电子，所以图中写成 •O–O•，但它的实际键级是 2。',
      orb: 'Co 的单电子在 d(z²) 上，正对空位；O₂ 的单电子在 π* 上。两个轨道同相重叠，两个单电子就能配对。',
    },
    {
      title: '过渡态 1：O₂ 靠近空位', ts: true, ep: 0.2, pos: F[1], q: { Co1: 'δ+', Co2: '2+', ...salenO }, radicals: ['Co2', 'Ob'], arrows: ['m1', 'o1'], orbs: ['bind'], bonds: { 'Co1-Oa': 0.5 }, lp: { e1: 0.5, ra: 0.5 },
      text: 'Co 不用先失去配体，O₂ 直接进入空位，能垒很低。', orb: 'd(z²) 与 π* 沿 Co–O 方向形成 σ 键。O₂ 弯着靠近，π* 的一瓣才能对准 Co。',
    },
    {
      title: '1:1 加合物：端基、弯曲的 O₂', ep: 0.47, pos: F[2], q: { Co1: '3+', Oa: '−', Co2: '2+', ...salenO }, metals: { Co1: c3, Co2: c2 }, radicals: ['Co2', 'Ob'], exceptions: { Ob: 'radical' }, bonds: { 'Co1-Oa': 1 }, lp: { e1: 0, ra: 0 }, orbs: ['bind'],
      text: '一个 O 与 Co 结合，Co–O–O 约 120°。O–O 键变长，接近超氧根的 1.35 Å。这一步可逆：加热或抽真空时，O₂ 又会放出，所以它可以作氧载体。',
      orb: '两个电子占据 Co–O 的 σ 成键轨道。它靠近 Co 还是靠近 O，就决定了 O₂ 上带多少负电荷。',
    },
    {
      title: '同一个加合物：剩下的单电子在哪里', ep: 0.485, pos: F[2], q: { Co1: '3+', Oa: '−', Co2: '2+', ...salenO }, metals: { Co1: c3, Co2: c2 }, radicals: ['Co2', 'Ob'], exceptions: { Ob: 'radical' }, arrows: ['m2', 'o2'], orbs: ['somo'],
      text: DESC + '图中的电荷按第一种写法标出。', orb: '剩下的单电子在 O₂ 的另一个 π* 上，与 Co–O–O 平面垂直，主要分布在两个 O 上，末端的 O 更多。两种写法都同意这一点，它由电子自旋共振谱得出。',
    },
    {
      title: '过渡态 2：第二个 Co(II) 靠近', ts: true, ep: 0.74, pos: F[3], q: { Co1: '3+', Oa: 'δ−', Ob: 'δ−', Co2: 'δ+', ...salenO }, arrows: ['m2', 'o2'], orbs: ['second'], bonds: { 'Co2-Ob': 0.5 }, lp: { e2: 0.5, rb: 0.5 },
      text: '末端 O 上的单电子与第二个 Co 的单电子配对。', orb: '第二个 Co 的 d(z²) 与末端 O 的单电子轨道同相重叠，形成第二根 Co–O 键。',
    },
    {
      title: 'μ-过氧双核物种', ep: 1, pos: F[4], q: { Co1: '3+', Oa: '−', Ob: '−', Co2: '3+', ...salenO }, metals: { Co1: c3, Co2: c3 }, bonds: { 'Co2-Ob': 1 }, lp: { e2: 0, rb: 0 },
      text: '两个 Co 各给出一个电子，O₂ 变成过氧根，O–O 是单键，约 1.49 Å。两个 Co 都是低自旋 d⁶、18 电子，全部电子成对，所以整个分子没有未成对电子。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.68, type: 'R', label: '2Co(II) + O₂' }, { id: 'T1', x: 0.2, E: 0.76, type: 'TS', label: '结合 O₂‡' }, { id: 'I', x: 0.47, E: 0.48, type: 'I', label: '超氧' }, { id: 'T2', x: 0.74, E: 0.66, type: 'TS', label: '第二个 Co‡' }, { id: 'P', x: 1, E: 0.24, type: 'P', label: 'μ-过氧' },
    ],
  },
  factors: [
    {
      id: 'ax', label: '轴向碱',
      options: [
        { label: '有：吡啶', text: '轴向碱给电子，抬高 d(z²)，使 Co(II) 更容易把电子交给 O₂，加合物更稳定。' },
        { label: '没有：四配位 [Co(salen)]', dE: { T1: 0.05, I: 0.16, T2: 0.08, P: 0.1 }, text: '单电子的能量较低，与 O₂ 结合弱。在溶液里，溶剂常常充当轴向碱。' },
      ],
    },
    {
      id: 'dim', label: '停在哪一步',
      options: [
        { label: 'Co 浓度高，周围不拥挤', text: '超氧加合物遇到另一个 Co(II)，继续变成 μ-过氧物种。' },
        { label: '低温、Co 浓度低', dE: { T2: 0.12, P: 0.06 }, text: '第二步变慢，主要看到 1:1 的超氧加合物。' },
        { label: '配体上有大基团', dE: { T2: 0.34, P: 0.42 }, text: '两个 Co 不能靠近，μ-过氧物种不能形成。血红蛋白中，珠蛋白把血红素包起来，起同样的作用。' },
      ],
    },
    {
      id: 'M', label: '金属',
      options: [
        { label: 'Co(II)，d⁷', text: '1:1 加合物有一个单电子，能用电子自旋共振直接观察，所以常用来研究 O₂ 的结合方式。' },
        { label: 'Fe(II)，d⁶（血红蛋白）', dE: { I: -0.08 }, text: '脱氧时 Fe(II) 是高自旋，结合 O₂ 后全部电子成对。O₂ 同样是端基、弯曲地结合。电子分布也有 Fe(II)–O₂ 与 Fe(III)–O₂•⁻ 两种写法。能量图只作示意。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：1:1 加合物的电子分布。早期由电子自旋共振谱得出 Co(III)–O₂•⁻。后来的“自旋配对”模型认为，σ 键的两个电子由 Co 和 O₂ 共用，O₂ 上的负电荷可以从接近 0 到接近 −1，轴向碱和平面配体给电子越强，负电荷越多。氧化态只是记账方法，图中按 Co(III)–O₂•⁻ 计数。',
    'O₂ 在图中始终画成单键，以便标出两个单电子；真正的 O₂ 键级为 2，超氧为 1.5，过氧为 1。',
    '1:1 加合物中，单电子画在末端的 O 上，实际离域在两个 O 上。',
    'μ-过氧物种中，Co–O–O–Co 的扭转角随配体而变，图中画成平面反式只是为了看清（待核实）。',
    '键长取典型值，O–O 长度取游离的 O₂、O₂•⁻ 和 O₂²⁻ 的值（1.21、1.35、1.49 Å），配合物中的实测值会有出入。能量图、d 轨道能级和轨道形状为定性示意。',
  ],
};
export default rx;
