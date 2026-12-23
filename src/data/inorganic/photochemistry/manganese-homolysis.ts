import type { AtomDef, BondDef, LpDef, LpMode, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, coneDir, vadd, vmul } from '../../../engine/geom.ts';
import { halSpec, sigmaStar, type Pos } from '../helpers.ts';

/*
 * Mn2(CO)10 + 2 CCl4 —hν→ 2 Mn(CO)5Cl + 2 •CCl3. σ → σ* of the Mn–Mn bond, homolysis, then two Cl abstractions.
 * Everything lies about the xy plane; the second half (M2, CCl4 no. 2) is the first one turned by 180° about z.
 * u = direction of the open site of a Mn(CO)5 unit, at the angle phi from +x (Mn1) or from −x (Mn2).
 * Lengths (Å): Mn–Mn 2.90, Mn–C 1.80 (axial) and 1.86, C–O 1.14, Mn–Cl 2.38, C–Cl 1.77.
 */
const Z: Vec3 = [0, 0, 1];
interface Half {
  /** distance of Mn from the origin along x, phi in degrees, angle between u and the four equatorial CO */
  m: number; phi: number; th: number;
  /** distances of Cl and C from Mn along u, angle of the other three Cl from u, or a fixed place of C with Cl pointing down */
  cl?: number; c: number | Vec3; fan: number; r?: number;
}
function half(n: 1 | 2, h: Half): Pos {
  const u: Vec3 = [Math.cos(h.phi * D2R), Math.sin(h.phi * D2R), 0];
  const M: Vec3 = [-h.m, 0, 0];
  const o: Pos = { [`M${n}`]: M };
  const put = (k: number, d: Vec3, r: number) => { o[`${n}C${k}`] = vadd(M, vmul(d, r)); o[`${n}O${k}`] = vadd(M, vmul(d, r + 1.14)); };
  put(0, vmul(u, -1), 1.8);
  // 22.5°: after the 180° turn of the second half the two sets of four CO are staggered by 45° (D4d)
  [0, 90, 180, 270].forEach((a, i) => put(i + 1, coneDir(u, Z, h.th, a + 22.5), 1.86));
  const C = typeof h.c === 'number' ? vadd(M, vmul(u, h.c)) : h.c;
  const w: Vec3 = typeof h.c === 'number' ? u : [0, 1, 0];
  o[`K${n}`] = C;
  o[`L${n}`] = h.cl ? vadd(M, vmul(u, h.cl)) : vadd(C, vmul(w, -1.77));
  [0, 120, 240].forEach((a, i) => (o[`L${n}${'abc'[i]}`] = vadd(C, vmul(coneDir(w, Z, h.fan, a), h.r ?? 1.77))));
  return n === 1 ? o : Object.fromEntries(Object.entries(o).map(([k, [x, y, z]]) => [k, [-x, -y, z] as Vec3]));
}
const T = 70.5;
const S: Record<string, Half> = {
  bound: { m: 1.45, phi: 0, th: 86, c: [-0.7, 6.8, 0], fan: T },
  long: { m: 1.65, phi: 0, th: 86, c: [-0.7, 6.8, 0], fan: T },
  apart: { m: 2.3, phi: 4, th: 85, c: [-2.2, 6.6, 0], fan: T },
  free: { m: 4.7, phi: 26, th: 85, cl: 3.6, c: 5.37, fan: T },
  ts: { m: 4.8, phi: 27, th: 87, cl: 2.7, c: 4.78, fan: 75, r: 1.75 },
  done: { m: 5.0, phi: 28, th: 89, cl: 2.38, c: 5.9, fan: 80, r: 1.72 },
};
const both = (a: Half, b = a): Pos => ({ ...half(1, a), ...half(2, b) });

const NN = [1, 2] as const;
const N5 = [0, 1, 2, 3, 4];
const ABC = ['a', 'b', 'c'];
const atoms: AtomDef[] = NN.flatMap((n) => [
  { id: `M${n}`, el: 'Mn' }, ...N5.flatMap((k) => [{ id: `${n}C${k}`, el: 'C', lab: '' }, { id: `${n}O${k}`, el: 'O', lab: '' }]), { id: `K${n}`, el: 'C' }, { id: `L${n}`, el: 'Cl' }, ...ABC.map((s) => ({ id: `L${n}${s}`, el: 'Cl' })),
]);
const bonds: BondDef[] = NN.flatMap((n) => [
  ...N5.flatMap((k) => [{ a: `M${n}`, b: `${n}C${k}`, o: 1, dative: `${n}C${k}` }, { a: `${n}C${k}`, b: `${n}O${k}`, o: 3 }]), { a: `M${n}`, b: `L${n}`, o: 0, dative: `L${n}` }, { a: `K${n}`, b: `L${n}`, o: 1 }, ...ABC.map((s) => ({ a: `K${n}`, b: `L${n}${s}`, o: 1 })),
]);
const cl = (id: string, from: string): LpDef[] => Object.entries(halSpec(id, from)).map(([k, m]) => ({ id: `p${k}`, atom: id, ...m }) as LpDef);
const spec = (n: 1 | 2, from: string, ang?: number): Record<string, LpMode> => Object.fromEntries(Object.entries(halSpec(`L${n}`, from, ang)).map(([k, m]) => [`p${k}`, m]));
const lps: LpDef[] = NN.flatMap((n) => [
  { id: `e${n}`, atom: `M${n}`, e: 1, away: `${n}C0`, on: 0 } as LpDef, { id: `r${n}`, atom: `K${n}`, e: 1, opp: ABC.map((s) => `L${n}${s}`), on: 0 } as LpDef,
  ...N5.map((k) => ({ id: `o${n}${k}`, atom: `${n}O${k}`, away: `${n}C${k}` }) as LpDef), ...cl(`L${n}`, `K${n}`), ...ABC.flatMap((s) => cl(`L${n}${s}`, `K${n}`)),
]);
const co = Object.fromEntries(NN.flatMap((n) => N5.flatMap((k) => [[`${n}C${k}`, '−'], [`${n}O${k}`, '+']])));
const mm: MetalState = { ox: 0, d: 7, ve: 18, unpaired: 0, spin: 'low' };
const e17 = (why: string): MetalState => ({ ox: 0, d: 7, ve: 17, unpaired: 1, spin: 'low', why });
const exc = e17('σ 和 σ* 各有一个电子，净键级为 0，不再共用电子');
const rad = e17('Mn 有 7 个价电子，五个 CO 给 10 个，合计 17');
const mn1: MetalState = { ox: 1, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const abs = (n: 1 | 2) => [`m${n}`, `k${n}`, `c${n}`];

const rx: Reaction = {
  id: 'manganese-homolysis',
  module: 'photochemistry',
  equation: 'Mn₂(CO)₁₀ + 2CCl₄ —hν→ 2Mn(CO)₅Cl + 2•CCl₃',
  netCharge: 0,
  view: { target: [0, 0, 0], dir: [0.1, 0.22, 0.97], dist: 24 },
  atoms, bonds, lps,
  links: [{ id: 'mm', kind: 'mm', metal: 'M1', atoms: ['M2'], pairs: 1 }],
  spectators: NN.flatMap((n) => N5.flatMap((k) => [`${n}C${k}`, `${n}O${k}`])),
  simplified: '•CCl₃ 之后还会继续反应（例如两个结合成 C₂Cl₆），图中没有画。',
  orbitals: [
    { id: 'sig', lobes: [{ at: 'M1', toward: 'M2', len: 1.45, w: 1.0, ph: 1 }, { at: 'M2', toward: 'M1', len: 1.45, w: 1.0, ph: 1 }, { at: 'M1', away: 'M2', len: 0.6, w: 0.5, ph: -1 }, { at: 'M2', away: 'M1', len: 0.6, w: 0.5, ph: -1 }] },
    { id: 'sst', nodes: [{ between: ['M1', 'M2'], r: 1.0 }], lobes: [{ at: 'M1', toward: 'M2', len: 1.25, w: 0.95, ph: 1 }, { at: 'M2', toward: 'M1', len: 1.25, w: 0.95, ph: -1 }, { at: 'M1', away: 'M2', len: 0.65, w: 0.55, ph: -1 }, { at: 'M2', away: 'M1', len: 0.65, w: 0.55, ph: 1 }] },
    { id: 'somo', lobes: [{ at: 'M1', away: '1C0', len: 1.6, w: 1.05, ph: 1 }, { at: 'M1', toward: '1C0', len: 0.6, w: 0.5, ph: -1 }, { at: 'M2', away: '2C0', len: 1.6, w: 1.05, ph: 1 }, { at: 'M2', toward: '2C0', len: 0.6, w: 0.5, ph: -1 }] },
    sigmaStar('a1', 'M1', 'L1', 'K1', 1.05), sigmaStar('a2', 'M2', 'L2', 'K2', 1.05),
  ],
  arrows: [
    { id: 'h1', from: { bond: ['M1', 'M2'] }, to: { atom: 'M1' }, side: [0, 1, 0], half: true }, { id: 'h2', from: { bond: ['M1', 'M2'] }, to: { atom: 'M2' }, side: [0, -1, 0], half: true },
    ...NN.flatMap((n) => {
      const s = n === 1 ? 1 : -1;
      return [
        { id: `m${n}`, from: { lp: `e${n}` }, to: { bond: [`M${n}`, `L${n}`] as [string, string] }, side: [0.4 * s, -s, 0] as Vec3, half: true },
        { id: `k${n}`, from: { bond: [`K${n}`, `L${n}`] as [string, string] }, to: { bond: [`M${n}`, `L${n}`] as [string, string] }, side: [-0.4 * s, s, 0] as Vec3, half: true },
        { id: `c${n}`, from: { bond: [`K${n}`, `L${n}`] as [string, string] }, to: { atom: `K${n}` }, side: [0.4 * s, -s, 0] as Vec3, half: true },
      ];
    }),
  ],
  keyframes: [
    {
      title: '基态：Mn₂(CO)₁₀ 吸收近紫外光', ep: 0, pos: both(S.bound), q: co, metals: { M1: mm, M2: mm }, arrows: ['h1', 'h2'], orbs: ['sig'], photo: 'hν：Mn–Mn 的 σ → σ*',
      text: '两个 Mn(CO)₅ 只靠一根 Mn–Mn 键连在一起，中间没有桥连的 CO。每个 Mn 有 7 个价电子，加上五个 CO 的 10 个，再加上 Mn–Mn 键带来的 1 个，正好 18。两端的八个 CO 互相错开，这样最不拥挤。',
      orb: '两个 Mn 各拿出一个指向对方的 a₁ 轨道，同相重叠成 σ 键（HOMO 附近），里面有一对电子。',
    },
    {
      title: '激发态 1：一个电子进入 σ*（单重态）', ep: 0.06, q: co, metals: { M1: exc, M2: exc }, radicals: ['M1', 'M2'], orbs: ['sst'], excited: { term: '¹B₂', mult: 1, text: 'Mn–Mn 的 ¹(σσ*)' }, link: { mm: 0 }, lp: { e1: 1, e2: 1 },
      text: 'σ 中剩一个电子，σ* 中有一个电子，净键级是 0，所以图中不再画键。但原子核还没来得及动，两个 Mn 的距离与基态相同。两个电子自旋相反，仍是单重态。',
      orb: 'σ* 是同样两个轨道的反相组合，两个 Mn 之间有节面。电子放进去，正好抵消 σ 键。',
    },
    {
      title: '激发态 2：自旋翻转（三重态）', ep: 0.15, pos: both(S.long), q: co, metals: { M1: exc, M2: exc }, radicals: ['M1', 'M2'], arrows: ['h1', 'h2'], orbs: ['sst'], excited: { term: '³B₂', mult: 3, text: 'Mn–Mn 的 ³(σσ*)' },
      text: '系间窜越：一个电子翻转自旋，两个单电子变成平行。三重态的能量比单重态低，而且 Mn–Mn 越长能量越低，两半互相推开。经过这个三重态是常见的解释，但不是唯一的看法（见要点）。',
      orb: '两个电子自旋相同时，不能进入同一个轨道，所以它们不能重新配成 σ 键。',
    },
    {
      title: '过渡态 1：Mn–Mn 键均裂（几乎没有能垒）', ts: true, ep: 0.32, pos: both(S.apart), q: co, arrows: ['h1', 'h2'], orbs: ['sst'],
      text: '两个 Mn(CO)₅ 各带一个电子分开。图上的小峰只用来标出这一步。', orb: '距离越大，σ 与 σ* 的差别越小，最后各自变回一个 Mn 上的轨道。',
    },
    {
      title: '中间体：两个 17 电子的 •Mn(CO)₅', ep: 0.43, pos: both(S.free), q: co, metals: { M1: rad, M2: rad }, radicals: ['M1', 'M2'], arrows: abs(1), orbs: ['somo'],
      text: '每个 •Mn(CO)₅ 是四方锥，比 18 电子少一个，单电子就在空出来的位置上。它与 •CH₃ 很像：都有一个指向空位的单占轨道。两个自由基可以重新结合，也可以去夺取别的原子。',
      orb: 'SOMO 是 a₁ 轨道，大瓣指向空位。',
    },
    {
      title: '过渡态 2：第一个 Mn 夺取 Cl', ts: true, ep: 0.56, pos: both(S.ts, S.free), q: co, arrows: abs(1), orbs: ['a1'],
      bonds: { 'M1-L1': 0.5, 'K1-L1': 0.5 }, lp: { e1: 0.5, r1: 0.5 }, lpSpec: spec(1, 'K1', 90),
      text: 'Mn、Cl、C 排成一条直线。C–Cl 键均裂：一个电子与 Mn 的单电子配对，另一个留给 C。', orb: 'Mn 的 SOMO 与 C–Cl 的 σ*（LUMO）在 Cl 一侧同相重叠，C–Cl 键随之变弱。',
    },
    {
      title: '第一个 Mn(CO)₅Cl 与 •CCl₃', ep: 0.69, pos: both(S.done, S.free), q: { ...co, M1: '+', L1: '−' }, metals: { M1: mn1, M2: rad }, radicals: ['M2', 'K1'], exceptions: { K1: 'radical' }, arrows: abs(2), orbs: ['somo'],
      bonds: { 'M1-L1': 1, 'K1-L1': 0 }, lp: { e1: 0, r1: 1 }, lpSpec: spec(1, 'M1'),
      text: '按离子法，Cl 记作 Cl⁻，Mn 从 0 变成 +1，d 电子由 7 个变成 6 个，价电子达到 18。未成对电子转移到 C 上。', orb: '另一个 •Mn(CO)₅ 的 SOMO 仍指向空位，接下来发生同样的事。',
    },
    {
      title: '过渡态 3：第二个 Mn 夺取 Cl', ts: true, ep: 0.82, pos: both(S.done, S.ts), q: { ...co, M1: '+', L1: '−' }, arrows: abs(2), orbs: ['a2'],
      bonds: { 'M2-L2': 0.5, 'K2-L2': 0.5 }, lp: { e2: 0.5, r2: 0.5 }, lpSpec: spec(2, 'K2', 90),
      text: '与上一次完全相同。两个 •Mn(CO)₅ 各自反应，先后并不固定。', orb: 'Mn 的 SOMO 与另一个 CCl₄ 的 C–Cl σ* 重叠。',
    },
    {
      title: '产物：2 Mn(CO)₅Cl 与 2 •CCl₃', ep: 1, pos: both(S.done), q: { ...co, M1: '+', L1: '−', M2: '+', L2: '−' }, metals: { M1: mn1, M2: mn1 }, radicals: ['K1', 'K2'], exceptions: { K1: 'radical', K2: 'radical' },
      bonds: { 'M2-L2': 1, 'K2-L2': 0 }, lp: { e2: 0, r2: 1 }, lpSpec: spec(2, 'M2'),
      text: '两个 Mn 都成为 18 电子的八面体 Mn(I)。一个光子断开一根 Mn–Mn 键，得到两个 Mn(CO)₅Cl。生成 Mn(CO)₅Cl 也反过来说明，中间出现过 •Mn(CO)₅ 自由基。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.2, type: 'R', label: 'Mn₂(CO)₁₀' }, { id: 'X1', x: 0.06, E: 1.14, type: 'X', label: 'σσ*', term: '¹B₂', via: 'hv' }, { id: 'X2', x: 0.15, E: 0.96, type: 'X', label: 'σσ*', term: '³B₂', via: 'isc' },
      { id: 'TS1', x: 0.32, E: 1.01, type: 'TS', label: '均裂‡' }, { id: 'I1', x: 0.43, E: 0.62, type: 'I', label: '2 •Mn(CO)₅' }, { id: 'TS2', x: 0.56, E: 0.74, type: 'TS', label: '夺 Cl‡' },
      { id: 'I2', x: 0.69, E: 0.36, type: 'I', label: '一个已反应' }, { id: 'TS3', x: 0.82, E: 0.48, type: 'TS', label: '夺 Cl‡' }, { id: 'P', x: 1, E: 0.1, type: 'P', label: '产物' },
    ],
  },
  factors: [
    {
      id: 'lam', label: '光的波长',
      options: [
        { label: '近紫外（σ → σ*）', text: '光子的能量正好对应 Mn–Mn 的 σ → σ*，主要断开 Mn–Mn 键。' },
        { label: '更短的波长', dE: { X1: 0.08, X2: 0.06 }, jump: 'carbonyl-photosubstitution', text: '激发到更高的状态，断开 Mn–CO 键的比例增加：Mn₂(CO)₁₀ 放出一个 CO，成为 Mn₂(CO)₉，两个 Mn 仍连在一起。这时机理和产物都变了，与 Cr(CO)₆ 失去 CO 类似。图中升高的只是激发态。' },
      ],
    },
    {
      id: 'trap', label: '用什么捕获 •Mn(CO)₅',
      options: [
        { label: '大量 CCl₄', text: 'CCl₄ 的 C–Cl 键弱，Cl 容易被夺走。CCl₄ 很多时，自由基来不及重新结合。' },
        { label: '没有捕获剂', dE: { TS2: 0.3, TS3: 0.3 }, text: '两个 •Mn(CO)₅ 相遇就重新结合成 Mn₂(CO)₁₀，看起来像没有反应。图中升高的能垒表示夺 Cl 这条路走不通。' },
        { label: 'PPh₃', dE: { TS2: 0.3, TS3: 0.3 }, jump: 'seventeen-electron', text: '17 电子的 •Mn(CO)₅ 很容易换配体。它先把一个 CO 换成 PPh₃，再与另一个自由基结合，得到 Mn₂(CO)₉(PPh₃)。动画里的夺 Cl 步骤此时不发生。' },
      ],
    },
    {
      id: 'M', label: '金属',
      options: [
        { label: 'Mn', text: 'Mn–Mn 键较弱，近紫外光就能断开。' },
        { label: 'Re', dE: { X1: 0.06, X2: 0.06, TS1: 0.06, I1: 0.1, TS2: 0.1 }, text: '第三过渡系的金属–金属键更强，激发和断键都需要更多能量，但机理相同：Re₂(CO)₁₀ 光照后也得到 17 电子的 •Re(CO)₅。' },
      ],
    },
  ],
  caveats: [
    '**待核实**：激发以后怎样均裂。图中按常见的说法，先经系间窜越到 ³(σσ*)，再分成两个自由基，因为两个基态的 •Mn(CO)₅ 正好对应三重态。计算研究指出，附近还有别的激发态，单重态也可能直接参与。',
    '激发态中，σ 和 σ* 各有一个电子。图中在每个 Mn 上画一个小点，表示两个单电子由两个 Mn 平均分担，并不是说电子已经分开。',
    '两个自由基刚分开时，被溶剂分子围在一起，一部分会马上重新结合，所以不是每个被吸收的光子都带来产物。',
    '按离子法，Mn(CO)₅Cl 中的 Mn 记作 +1。这里没有真正转移出一个完整的电子，Mn–Cl 是极性共价键。',
    '自由基上的小点表示未成对电子。配位的 CO 中，C 标“−”、O 标“+”是 Lewis 结构的形式电荷。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
