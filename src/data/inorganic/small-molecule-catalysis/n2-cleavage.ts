import type { AtomDef, BondDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, coneDir, vadd, vdot, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { d4, type Pos } from '../helpers.ts';

/*
 * 2 [Mo(NR2)3] + N2 → [(R2N)3Mo–N–N–Mo(NR2)3] → 2 [N≡Mo(NR2)3]; amides N(tBu)Ar cut down to NH2.
 *   1  N2 binds end-on to one Mo    2  the second Mo binds the other end → linear dimer (triplet)    3  zigzag ‡, N–N splits
 * Everything that reacts lies in the xy plane, the Mo–Mo axis runs along x.
 * Bookkeeping: Mo–N(N2) bonds are covalent (they end as Mo≡N), the amides are dative NH2−.
 *   dimer drawn as Mo(V)=N–N=Mo(V): the only integer Lewis form with one unpaired electron on each Mo.
 * Lengths (Å): Mo–NH2 1.96, Mo–N 1.99 (first adduct), 1.90 (dimer), 1.65 (nitride); N–N 1.10 → 1.12 → 1.21 → 1.65 (‡).
 */
const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const xy = (t: number): Vec3 => [Math.cos(t * D2R), Math.sin(t * D2R), 0];
const K3 = [1, 2, 3];
/** Mo(NH2)3: metal m at M, free side along u, amides at angle th from u, turned by az0; the NH2 planes contain the axis u */
function site(m: string, M: Vec3, u: Vec3, th: number, az0: number): Pos {
  const p: Pos = { [m]: M };
  for (const k of K3) {
    const d = coneDir(u, Y, th, az0 + 120 * (k - 1));
    const w = vnorm(vsub(vnorm(u), vmul(d, vdot(vnorm(u), d))));
    const N = vfrom(M, d, 1.96);
    const id = `${m}n${k}`;
    p[id] = N;
    p[`${id}a`] = vfrom(N, vadd(vmul(d, 0.5), vmul(w, 0.866)), 1.01);
    p[`${id}b`] = vfrom(N, vadd(vmul(d, 0.5), vmul(w, -0.866)), 1.01);
  }
  return p;
}
const AZ1 = 180, AZ2 = 0;
const L = (M: Vec3, th: number, u: Vec3 = X) => site('Ma', M, u, th, AZ1);
const R = (M: Vec3, th: number, u: Vec3 = [-1, 0, 0]) => site('Mb', M, u, th, AZ2);
const F: Pos[] = [
  { ...L([-4.4, -0.3, 0], 90), ...R([4.5, 0.3, 0], 90), N1: [-0.75, 1.5, 0], N2: vfrom([-0.75, 1.5, 0], xy(20), 1.1) },
  { ...L([-3.7, -0.2, 0], 94), ...R([4.5, 0.3, 0], 90), N1: [-1.15, 0.25, 0], N2: vfrom([-1.15, 0.25, 0], xy(12), 1.1) },
  { ...L([-3.1, 0, 0], 99), ...R([4.4, 0.2, 0], 90), N1: [-1.11, 0, 0], N2: [0.01, 0, 0] },
  { ...L([-2.75, 0, 0], 101), ...R([3.05, 0.1, 0], 94), N1: [-0.8, 0, 0], N2: [0.35, 0, 0] },
  { ...L([-2.505, 0, 0], 102), ...R([2.505, 0, 0], 102), N1: [-0.605, 0, 0], N2: [0.605, 0, 0] },
  { ...L([-2.456, -0.27, 0], 103, [0.947, 0.32, 0]), ...R([2.456, 0.27, 0], 103, [-0.947, -0.32, 0]), N1: [-0.77, 0.3, 0], N2: [0.77, -0.3, 0] },
  { ...L(vfrom([-1.65, 0.85, 0], xy(200), 1.65), 104, xy(20)), ...R(vfrom([1.65, -0.85, 0], xy(20), 1.65), 104, xy(200)), N1: [-1.65, 0.85, 0], N2: [1.65, -0.85, 0] },
];

const AM = ['Ma', 'Mb'].flatMap((m) => K3.map((k) => `${m}n${k}`));
const atoms: AtomDef[] = [
  { id: 'Ma', el: 'Mo' }, { id: 'Mb', el: 'Mo' }, { id: 'N1', el: 'N' }, { id: 'N2', el: 'N' }, ...AM.flatMap((n) => [{ id: n, el: 'N' }, { id: n + 'a', el: 'H' }, { id: n + 'b', el: 'H' }]),
];
const bonds: BondDef[] = [
  { a: 'N1', b: 'N2', o: 3 }, { a: 'Ma', b: 'N1', o: 0 }, { a: 'Mb', b: 'N2', o: 0 },
  ...AM.flatMap((n) => [{ a: n.slice(0, 2), b: n, o: 1, dative: n }, { a: n, b: n + 'a', o: 1 }, { a: n, b: n + 'b', o: 1 }]),
];
const lps: LpDef[] = [
  { id: 'a1', atom: 'N1', away: 'N2' }, { id: 'a2', atom: 'N2', away: 'N1' }, { id: 'b1', atom: 'N1', dir: Y, on: 0 }, { id: 'b2', atom: 'N2', dir: [0, -1, 0], on: 0 },
  // amide lone pair not used for the σ bond (it lies across the NH2 plane)
  ...AM.map((n) => ({ id: `p${n}`, atom: n, perp: [n + 'a', n + 'b'] }) as LpDef),
  // unpaired d electrons, three on each Mo at first
  { id: 'e1', atom: 'Ma', e: 1, dir: [-0.5, 0.87, 0] }, { id: 'e2', atom: 'Ma', e: 1, dir: X }, { id: 'e3', atom: 'Ma', e: 1, dir: [-0.5, -0.87, 0] },
  { id: 'f1', atom: 'Mb', e: 1, dir: [0.5, -0.87, 0] }, { id: 'f2', atom: 'Mb', e: 1, dir: [-1, 0, 0] }, { id: 'f3', atom: 'Mb', e: 1, dir: [0.5, 0.87, 0] },
];
const am = Object.fromEntries(AM.map((n) => [n, '−']));
const three: MetalState = { ox: 3, d: 3, ve: 9, unpaired: 3, why: '三个又大又强的酰胺配体把 Mo 围住，再也装不下别的大配体，只有 9 个价电子（酰胺 N 上另一对电子的 π 给予没有计入）。这正是它能抓住 N₂ 的原因' };
const add: MetalState = { ox: 3, d: 3, ve: 11, unpaired: 1, why: '酰胺太大，配位数停在 4' };
const dim: MetalState = { ox: 5, d: 1, ve: 11, unpaired: 1, why: '按 Mo=N–N=Mo 计数，每个 Mo 还留一个 d 电子；酰胺的 π 给予没有计入' };
const nit: MetalState = { ox: 6, d: 0, ve: 12, unpaired: 0, why: 'Mo(VI) 没有 d 电子；四面体形，酰胺的 π 给予没有计入' };
const pl = (at: string, s: 1 | -1, len = 1.0, w = 0.7) => [{ at, dir: Y, len, w, ph: s }, { at, dir: vmul(Y, -1), len, w, ph: -s as 1 | -1 }];
const dxy = (at: string, s: 1 | -1) => d4(at, xy(45), xy(135), s, 1.3, 0.68);

const rx: Reaction = {
  id: 'n2-cleavage',
  module: 'small-molecule-catalysis',
  equation: '2[Mo(N[t-Bu]Ar)₃] + N₂ → 2[N≡Mo(N[t-Bu]Ar)₃]',
  netCharge: 0,
  view: { target: [0, 0, 0], dir: [0.12, 0.3, 0.95], dist: 17 },
  atoms, bonds, lps,
  spectators: AM.flatMap((n) => [n, n + 'a', n + 'b']),
  simplified: '酰胺配体 N(t-Bu)Ar（Ar = 3,5-二甲基苯基）画成 NH₂。真实的配体大得多，它们把 Mo 围住，使两个 Mo 不能直接成键。',
  truncated: Object.fromEntries(AM.map((n) => [n, 't-Bu 和 Ar（图中换成 H）'])),
  orbitals: [
    {
      id: 'back', nodes: [{ between: ['N1', 'N2'], r: 0.65 }],
      lobes: [...dxy('Ma', 1), ...pl('N1', 1, 0.95, 0.65), ...pl('N2', -1, 1.05, 0.72)],
    },
    {
      id: 'eg', nodes: [{ between: ['N1', 'N2'], r: 0.7 }],
      lobes: [...dxy('Ma', 1), ...pl('N1', 1), ...pl('N2', -1), ...dxy('Mb', 1)],
    },
    {
      id: 'mix', nodes: [{ between: ['N1', 'N2'], r: 0.6 }],
      lobes: [
        { at: 'N1', toward: 'N2', len: 0.75, w: 0.6, ph: -1 }, { at: 'N1', away: 'N2', len: 1.05, w: 0.75, ph: 1 }, { at: 'N2', toward: 'N1', len: 0.75, w: 0.6, ph: 1 }, { at: 'N2', away: 'N1', len: 1.05, w: 0.75, ph: -1 },
        ...d4('Ma', xy(63), xy(153), 1, 1.25, 0.65), ...d4('Mb', xy(63), xy(153), -1, 1.25, 0.65),
      ],
    },
  ],
  arrows: [
    { id: 'c1', from: { lp: 'a1' }, to: { atom: 'Ma' }, side: Y },
    { id: 'c2', from: { lp: 'a2' }, to: { atom: 'Mb' }, side: Y },
    { id: 'h1', from: { lp: 'e1' }, to: { bond: ['Ma', 'N1'] }, side: Y, half: true },
    { id: 'h2', from: { bond: ['N1', 'N2'], t: 0.35 }, to: { bond: ['Ma', 'N1'] }, side: Y, half: true },
    { id: 'h3', from: { bond: ['N1', 'N2'], t: 0.65 }, to: { bond: ['Mb', 'N2'] }, side: [0, -1, 0], half: true },
    { id: 'h4', from: { lp: 'f1' }, to: { bond: ['Mb', 'N2'] }, side: [0, -1, 0], half: true },
  ],
  keyframes: [
    {
      title: '反应物：两个三配位的 Mo(III) 与 N₂', ep: 0, pos: F[0], q: { ...am, Ma: '3+', Mb: '3+' }, radicals: ['Ma', 'Mb'], metals: { Ma: three, Mb: three }, arrows: ['c1'],
      text: '每个 Mo 只连三个酰胺，排成平面三角形。Mo(III) 是 d³，三个电子分占三个轨道，自旋平行，S = 3/2。平面上下都空着，N₂ 用一端的孤对电子靠近。',
    },
    {
      title: '过渡态 1：N₂ 端基靠近', ts: true, ep: 0.14, pos: F[1], q: { ...am, Ma: '3+', Mb: '3+' }, arrows: ['c1'], bonds: { 'Ma-N1': 0.4 }, lp: { a1: 0.6, e2: 0.5, e3: 0.5 },
      text: 'N₂ 是很弱的配体，结合很慢。朝向 N₂ 的 d 轨道被顶高，里面的那个单电子要搬到别的 d 轨道里去配对。',
    },
    {
      title: '中间体：[Mo(N₂)(NR₂)₃] 与另一个 Mo(III)', ep: 0.3, pos: F[2], q: { ...am, Ma: '2+', N1: '+', Mb: '3+' }, radicals: ['Ma', 'Mb'], metals: { Ma: add, Mb: three }, arrows: ['c2'], orbs: ['back'], bonds: { 'Ma-N1': 1 }, lp: { a1: 0, e2: 0, e3: 0 },
      text: '左边 Mo 的三个 d 电子都挤进一对简并的 d 轨道，两个配对，剩一个单电子，S = 1/2。N₂ 的外端仍有孤对电子，还能再接一个 Mo。',
      orb: '这对 d 轨道与 N₂ 的 π* 同相重叠，电子由 Mo 流向 N₂。π* 在两个 N 之间有节面，所以 N≡N 变弱。',
    },
    {
      title: '过渡态 2：第二个 Mo 接上来', ts: true, ep: 0.44, pos: F[3], q: { ...am, Ma: '3+', Mb: '3+' }, arrows: ['c2'], bonds: { 'Mb-N2': 0.5, 'Ma-N1': 1.4, 'N1-N2': 2.2 }, lp: { a2: 0.5, f2: 0.5, f3: 0.5, b1: 0.4, b2: 0.3 },
      text: 'N₂ 外端的孤对电子给第二个 Mo，两边的 Mo 一起向 N₂ 送电子。',
    },
    {
      title: '中间体：直线形的 Mo–N–N–Mo（三重态）', ep: 0.6, pos: F[4], q: { ...am, Ma: '3+', Mb: '3+' }, radicals: ['Ma', 'Mb'], metals: { Ma: dim, Mb: dim }, arrows: ['h1', 'h2', 'h3', 'h4'], orbs: ['eg'],
      bonds: { 'Mb-N2': 2, 'Ma-N1': 2, 'N1-N2': 1 }, lp: { a2: 0, f2: 0, f3: 0, b1: 1, b2: 1 },
      text: '四个原子排成直线。N₂ 的 4 个 π 电子加上两个 Mo 的 6 个 d 电子，共 10 个。前 8 个填满两组成对的轨道；最后 2 个分占一对简并轨道，自旋平行，所以是三重态。N–N 约 1.21 Å，接近双键；图中画的是 Mo=N–N=Mo 这一个共振式。',
      orb: '这是第二组轨道，里面有 4 个电子：每个 Mo 的 d 轨道与邻近的 N 同相，两个 N 之间反相。它使 Mo–N 变强，同时使 N–N 变弱。N₂ 就这样被活化。',
    },
    {
      title: '过渡态 3：弯成之字形，N–N 断开（决速步）', ts: true, ep: 0.79, pos: F[5], q: { ...am, Ma: '3+', Mb: '3+' }, arrows: ['h1', 'h2', 'h3', 'h4'], orbs: ['mix'],
      bonds: { 'N1-N2': 0.5, 'Ma-N1': 2.5, 'Mb-N2': 2.5 }, lp: { e1: 0.5, f1: 0.5 },
      text: '直线形时，最高的两个电子在 π 型轨道里，进不了 N–N 的 σ*，因为对称性不同。分子一弯，两者就能混合。三重态也必须在这一带变成单重态：两个单电子的自旋相反，才能与 N–N 的两个电子分别配对。',
      orb: '弯曲后，平面内的 d 轨道与 N–N 的 σ* 同相重叠。电子流进 σ*，两个 N 之间出现节面，最后一根 N–N 键断开。',
    },
    {
      title: '产物：两个 Mo(VI) 氮化物 N≡Mo', ep: 1, pos: F[6], q: { ...am, Ma: '3+', Mb: '3+' }, metals: { Ma: nit, Mb: nit }, bonds: { 'N1-N2': 0, 'Ma-N1': 3, 'Mb-N2': 3 }, lp: { e1: 0, f1: 0 },
      lpSpec: { b1: { away: 'Ma' }, b2: { away: 'Mb' } },
      text: '每个 N 与一个 Mo 形成三键，自己还留一对孤对电子。两个 Mo 各交出 3 个 d 电子，由 +3 变成 +6，没有未成对电子。N₂ 需要 6 个电子才能完全断开，两个 d³ 的 Mo 正好提供 6 个。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.66, type: 'R', label: '2 Mo(III) + N₂' }, { id: 'TS1', x: 0.14, E: 0.82, type: 'TS', label: 'N₂ 配位‡' }, { id: 'I1', x: 0.3, E: 0.68, type: 'I', label: 'Mo–N₂' }, { id: 'TS2', x: 0.44, E: 0.76, type: 'TS', label: '第二个 Mo‡' },
      { id: 'I2', x: 0.6, E: 0.4, type: 'I', label: 'Mo–N–N–Mo' }, { id: 'TS3', x: 0.79, E: 0.74, type: 'TS', label: '之字形‡' }, { id: 'P', x: 1, E: 0.06, type: 'P', label: '2 N≡Mo' },
    ],
  },
  factors: [
    {
      id: 'd', label: '金属的 d 电子数',
      options: [
        { label: 'Mo(III)，d³', text: '两个金属共有 6 个 d 电子，正好把 N₂ 还原成两个 N³⁻。' },
        { label: '换成 d² 的金属', dE: { I2: -0.06, TS3: 0.26, P: 0.5 }, text: '两个金属只有 4 个 d 电子，不够断开整个 N≡N。反应通常停在桥连的 N₂ 配合物。' },
        { label: 'W(III)，d³', dE: { I2: -0.06, TS3: -0.08, P: -0.06 }, text: '电子数同样够。W 的 5d 轨道伸得更远，更容易把电子交给 N₂，W≡N 也更强。计算预测 W 比 Mo 更有利，但能不能做成三配位的 W(III) 是另一个问题。' },
      ],
    },
    {
      id: 'size', label: '酰胺配体的大小',
      options: [
        { label: 'N(t-Bu)Ar（很大）', text: '两个 Mo 不能靠近，三个 d 电子都留着，用来对付 N₂。' },
        { label: 'NMe₂（小）', dE: { R: -0.5, TS1: 0.1 }, text: '两个 Mo(III) 直接成键，得到 (Me₂N)₃Mo≡Mo(NMe₂)₃。d 电子都用在 Mo≡Mo 三键上，不再与 N₂ 反应。' },
      ],
    },
    {
      id: 'T', label: '温度',
      options: [
        { label: '先低温，再升到室温', text: '低温时，N₂ 结合不受熵的拖累，直线形的二聚体可以积累；升温后，它才断开成氮化物。' },
        { label: '一直高温', dE: { I1: 0.12, TS1: 0.1, TS2: 0.1, I2: 0.1 }, text: '三个分子变成一个，熵减少。温度越高，N₂ 越难结合，第一步变慢。' },
      ],
    },
    {
      id: 'cmp', label: '与工业合成氨比较',
      options: [
        { label: '溶液中的两个 Mo', text: 'N₂ 端基结合，两个金属从两头拉开它。得到的 Mo≡N 很稳定，难以继续加氢，所以这个反应不是催化循环。' },
        { label: '铁表面', jump: 'haber-bosch', text: 'N₂ 躺在表面上，由许多铁原子一起提供电子。N 原子与表面结合得不太牢，还能加氢变成 NH₃ 离开。' },
      ],
    },
  ],
  caveats: [
    '二聚体的电子高度离域，Mo–N≡N–Mo、Mo=N=N=Mo、Mo=N–N=Mo 都是它的共振式。图中选最后一个，因为它能表示“每个 Mo 一个单电子”。N–N 画成单键，但真实键长约 1.21 Å，更接近双键。氧化态 +5 也只是按这个共振式计数。',
    '弯箭头用鱼钩箭头：N–N 键的两个电子各去一边，与两个 Mo 的单电子配对。实际的电子移动是整个 π 体系一起变化。',
    'Mo 与 N₂ 的 N 之间最后要变成三键，所以从头按普通共价键画；酰胺按离子法画成 NR₂⁻。因此 Mo 旁边标的电荷不总等于氧化态，氧化态见“金属状态”。',
    '二聚体在 20 °C 是三重态，这一点有实验依据（所引 2008 年论文的摘要）。自旋在哪一步改变、以及各步的能垒，图中按一般理解画出（待核实）；所引论文没有读全文。键长 1.21 Å 与 d² 金属、小酰胺的结果也按通常说法写出（待核实）。',
    '能量图和轨道为定性示意。',
  ],
};
export default rx;
