import type { LpDef, LpMode, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vadd, vcross, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { d4, type Pos } from '../helpers.ts';

/*
 * 2 [Fe(C2O4)3]3− + light → 2 [Fe(C2O4)2]2− + C2O4(2−) + 2 CO2. Two complexes: FeA (left) absorbs the photon, FeB (right) is reduced later.
 *   hv   FeA(III)–oxalate → FeA(II)–C2O4•− (LMCT, ligand A)     TS1  C–C and FeA–O2 break: CO2 + CO2•− (still on FeA)
 *   TS2  CO2•− gives its electron to FeB(III), leaves as CO2     TS3  FeB(II) loses oxalate D (both Fe–O bonds in one frame)
 * Oxalate x: O1x–C1x(–O3x)–C2x(–O4x)–O2x; A–C on FeA, D–F on FeB. A and D lie in the xy plane.
 * Lengths (Å): Fe(III)–O 2.00, Fe(II)–O 2.14, C–C 1.55, C–O 1.27 / 1.23, CO2 1.16. Bite angle about 80°.
 */
const FA: Vec3 = [-4.6, 0, 0];
const FB: Vec3 = [4.3, 0.9, 0];
const h = Math.SQRT1_2;
const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];
const at = (deg: number): Vec3 => [Math.cos(deg * D2R), Math.sin(deg * D2R), 0];
/** planar oxalate chelating M: m = direction from M to the middle of the C–C bond, w = in-plane normal of m towards O1 */
function chelate(k: string, M: Vec3, m: Vec3, w: Vec3, r: number): Pos {
  const p = (a: number, b: number): Vec3 => vadd(M, vadd(vmul(m, a), vmul(w, b)));
  const a = r * Math.cos(40.5 * D2R);
  const b = r * Math.sin(40.5 * D2R);
  const c = a + Math.sqrt(1.27 ** 2 - (b - 0.775) ** 2);
  return { ['O1' + k]: p(a, b), ['O2' + k]: p(a, -b), ['C1' + k]: p(c, 0.775), ['C2' + k]: p(c, -0.775), ['O3' + k]: p(c + 1.035, 1.44), ['O4' + k]: p(c + 1.035, -1.44) };
}
// the two chelates that stay: each joins one in-plane site (left, up or down) with one site on the z axis
const U1: Vec3 = [-h, h, 0];
const U2: Vec3 = [-h, -h, 0];
const pair = (u: Vec3, z: number): [Vec3, Vec3] => { const a = vmul(Z, z); return [vnorm(vadd(u, a)), vnorm(vsub(u, a))]; };
const stay = (ks: string, M: Vec3, r: number): Pos => ({ ...chelate(ks[0], M, ...pair(U1, 1), r), ...chelate(ks[1], M, ...pair(U2, -1), r) });
const co2 = (C: Vec3, d: Vec3, a: string, c: string, b: string): Pos => ({ [c]: C, [a]: vfrom(C, d, -1.16), [b]: vfrom(C, d, 1.16) });

const A0 = chelate('A', FA, X, Y, 2.0);
// TS1: the C2A end swings out and away, C–C stretched
const O1s: Vec3 = vadd(FA, [1.57, 1.36, 0]);
const C1s = vfrom(O1s, at(-18), 1.27);
const C2s = vadd(C1s, [0.2, -2.05, 0]);
const A1: Pos = { O1A: O1s, C1A: C1s, O3A: vfrom(C1s, at(38), 1.23), C2A: C2s, O2A: vfrom(C2s, at(-166), 1.21), O4A: vfrom(C2s, at(-38), 1.19) };
const O1b: Vec3 = vadd(FA, [1.6, 1.42, 0]);
const C1b = vfrom(O1b, at(2), 1.25);
const A2: Pos = { O1A: O1b, C1A: C1b, O3A: vfrom(C1b, at(52), 1.24), ...co2(vadd(FA, [3.9, -3.3, 0]), at(-12), 'O2A', 'C2A', 'O4A') };
const O1t: Vec3 = vadd(FA, [1.95, 1.95, 0]);
const C1t = vfrom(O1t, at(6), 1.21);
const A3: Pos = { O1A: O1t, C1A: C1t, O3A: vfrom(C1t, at(30), 1.19) };
const A4: Pos = co2(vadd(FA, [3.9, 3.9, 0]), at(8), 'O1A', 'C1A', 'O3A');
const far4: Pos = co2(vadd(FA, [4.0, -3.6, 0]), at(-12), 'O2A', 'C2A', 'O4A');

const F: Pos[] = [
  { FeA: FA, FeB: FB, ...A0, ...stay('BC', FA, 2.0), ...chelate('D', FB, X, Y, 2.0), ...stay('EF', FB, 2.0) },
  { ...A1, ...stay('BC', FA, 2.1) },
  { ...A2, ...stay('BC', FA, 2.14) },
  { ...A3, ...chelate('D', FB, X, Y, 2.07), ...stay('EF', FB, 2.07) },
  { ...A4, ...far4, ...chelate('D', FB, X, Y, 2.14), ...stay('EF', FB, 2.14) },
  { ...chelate('D', vadd(FB, [0.45, -0.75, 0]), X, Y, 2.14) },
  { ...chelate('D', vadd(FB, [0.9, -3.4, 0]), X, Y, 2.14) },
];

const LIG = ['A', 'B', 'C', 'D', 'E', 'F'];
const feOf = (k: string) => ('ABC'.includes(k) ? 'FeA' : 'FeB');
const six = (k: string) => ['O1', 'O2', 'O3', 'O4', 'C1', 'C2'].map((a) => a + k);
const minus = Object.fromEntries(LIG.flatMap((k) => [['O1' + k, '−'], ['O2' + k, '−']]));
const q = (o: Record<string, string>) => ({ ...minus, FeA: '3+', FeB: '3+', ...o });
const fe3: MetalState = { ox: 3, d: 5, ve: 17, unpaired: 5, spin: 'high', why: 'C₂O₄²⁻ 是弱场配体，高自旋 d⁵；经典配合物不受 18 电子规则约束' };
const lmct: MetalState = { ox: 2, d: 6, ve: 18, unpaired: 4, spin: 'high', occ: [2, 1, 1, 1, 1] };
const fe2six: MetalState = { ox: 2, d: 6, ve: 18, unpaired: 4, spin: 'high' };
const fe2five: MetalState = { ox: 2, d: 6, ve: 16, unpaired: 4, spin: 'high', why: '高自旋 d⁶；空出的一个位置由溶剂水补上，图中没有画出' };
const fe2four: MetalState = { ox: 2, d: 6, ve: 14, unpaired: 4, spin: 'high', why: '高自旋 d⁶；空出的两个位置由溶剂水补上，图中没有画出' };

const N: Record<string, Vec3> = { A: Z, D: Z, B: vcross(U1, Z), C: vcross(U2, Z), E: vcross(U1, Z), F: vcross(U2, Z) };
/** terminal O or free carboxylate O: two pairs in the plane of the oxalate */
const end = (id: string, C: string, k: string): LpDef[] => [0, 180].map((az, i) => ({ id: id + 'ab'[i], atom: id, away: C, ang: 60, az, hint: vcross(vnorm(N[k]), at(37)) }) as LpDef);
/** coordinated O: `s` in the plane (away from Fe and C), `p` perpendicular to it; `m` = the pair given to Fe, visible when the bond is broken */
const coord = (id: string, C: string, M: string): LpDef[] => [
  { id: id + 's', atom: id, opp: [C, M] }, { id: id + 'p', atom: id, perp: [C, M] }, { id: id + 'm', atom: id, toward: M, on: 0 },
];
const free = (id: string, C: string): Record<string, LpMode> => ({ [id + 's']: { away: C, ang: 60, az: 0, hint: Y }, [id + 'm']: { away: C, ang: 60, az: 180, hint: Y } });

const dirP: Vec3 = [0.65, 0.76, 0]; // in the xy plane, perpendicular to FeA–O2A, towards the side of C2A
const rx: Reaction = {
  id: 'ferrioxalate',
  module: 'photochemistry',
  equation: '2[Fe(C₂O₄)₃]³⁻ → 2[Fe(C₂O₄)₂]²⁻ + C₂O₄²⁻ + 2CO₂（hν，一个光子）',
  netCharge: -6,
  view: { target: [0.4, 0.2, 0], dir: [0.06, 0.3, 1], dist: 23.5 },
  atoms: [{ id: 'FeA', el: 'Fe' }, { id: 'FeB', el: 'Fe' }, ...LIG.flatMap((k) => six(k).map((id) => ({ id, el: id[0] })))],
  bonds: LIG.flatMap((k) => [
    { a: feOf(k), b: 'O1' + k, o: 1, dative: 'O1' + k }, { a: feOf(k), b: 'O2' + k, o: 1, dative: 'O2' + k }, { a: 'C1' + k, b: 'O1' + k, o: 1 }, { a: 'C2' + k, b: 'O2' + k, o: 1 },
    { a: 'C1' + k, b: 'O3' + k, o: 2 }, { a: 'C2' + k, b: 'O4' + k, o: 2 }, { a: 'C1' + k, b: 'C2' + k, o: 1 },
  ]),
  lps: [
    ...LIG.flatMap((k) => [...coord('O1' + k, 'C1' + k, feOf(k)), ...coord('O2' + k, 'C2' + k, feOf(k)), ...end('O3' + k, 'C1' + k, k), ...end('O4' + k, 'C2' + k, k)]),
    { id: 'r2', atom: 'O2A', opp: ['C2A', 'FeA'], e: 1, on: 0 }, { id: 'rc', atom: 'C1A', opp: ['O1A', 'O3A'], e: 1, on: 0 },
  ],
  spectators: ['B', 'C', 'E', 'F'].flatMap(six),
  simplified: '溶剂水和阳离子（例如 K⁺）没有画出；空出的配位点实际上会由水补上。最后草酸根的两个 Fe–O 键画成同时断开，实际多半是先后断开。',
  fields: [
    { metal: 'FeA', z: 'O1B', x: 'O1A', ligands: ['A', 'B', 'C'].flatMap((k) => ['O1' + k, 'O2' + k]).map((a) => ({ a, s: 0.8, p: 0.14, r0: 2.0 })) },
    { metal: 'FeB', z: 'O1E', x: 'O1D', ligands: ['D', 'E', 'F'].flatMap((k) => ['O1' + k, 'O2' + k]).map((a) => ({ a, s: 0.8, p: 0.14, r0: 2.0 })) },
  ],
  orbitals: [
    { id: 'lm', lobes: [...d4('FeA', X, Y, 1, 1.25, 0.75), { at: 'O2A', dir: dirP, len: 1.05, w: 0.7, ph: 1 }, { at: 'O2A', dir: vmul(dirP, -1), len: 1.05, w: 0.7, ph: -1 }] },
    {
      id: 'cc',
      lobes: [
        { at: 'O2A', par: ['C2A', 'C1A'], len: 1.0, w: 0.65, ph: 1 }, { at: 'O2A', par: ['C1A', 'C2A'], len: 1.0, w: 0.65, ph: -1 }, { at: 'C2A', toward: 'C1A', len: 0.95, w: 0.65, ph: 1 }, { at: 'C1A', toward: 'C2A', len: 0.95, w: 0.65, ph: 1 },
      ],
    },
  ],
  arrows: [
    { id: 'ct', from: { lp: 'O2As' }, to: { atom: 'FeA' }, side: [-0.4, -1, 0], half: true, bend: 0.8 },
    { id: 'c1', from: { lp: 'r2' }, to: { bond: ['C2A', 'O2A'] }, side: [0, -1, 0], half: true }, { id: 'c2', from: { bond: ['C1A', 'C2A'] }, to: { bond: ['C2A', 'O2A'] }, side: [-1, 0, 0], half: true },
    { id: 'c3', from: { bond: ['C1A', 'C2A'] }, to: { atom: 'C1A' }, side: [1, 0, 0], half: true }, { id: 'c4', from: { bond: ['FeA', 'O2A'] }, to: { atom: 'O2A' }, side: [-0.6, -1, 0] },
    { id: 't1', from: { lp: 'rc' }, to: { atom: 'FeB' }, side: [0, -1, 0], half: true, bend: 0.5 }, { id: 't2', from: { bond: ['FeA', 'O1A'] }, to: { bond: ['C1A', 'O1A'] }, side: [-0.5, 1, 0] },
    { id: 'd1', from: { bond: ['FeB', 'O1D'] }, to: { atom: 'O1D' }, side: [-0.5, 1, 0] }, { id: 'd2', from: { bond: ['FeB', 'O2D'] }, to: { atom: 'O2D' }, side: [-0.5, -1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：两个 [Fe(C₂O₄)₃]³⁻', ep: 0, pos: F[0], q: q({}), metals: { FeA: fe3, FeB: fe3 }, arrows: ['ct'], orbs: ['lm'], photo: 'hν：O 的孤对电子 → Fe(III) 的 3d（LMCT）',
      text: '草酸铁(III) 配合物是绿色的。Fe(III) 是高自旋 d⁵，想得到电子；草酸根容易被氧化。在暗处两者相安无事，紫外光或蓝光会引发电子转移。',
      orb: 'O 的孤对电子轨道与 Fe 半满的 t₂g 型 d 轨道同相重叠。光把一个电子从以 O 为主的轨道送到以 Fe 为主的轨道，这叫配体到金属的电荷转移（ligand-to-metal charge transfer，LMCT）。',
    },
    {
      title: '激发态：Fe(II) 与 C₂O₄•⁻', ep: 0.1, q: q({ FeA: '2+', O2A: '•' }), radicals: ['O2A'], exceptions: { O2A: 'radical' }, metals: { FeA: lmct, FeB: fe3 }, lp: { O2As: 0, r2: 1 }, arrows: ['c1', 'c2', 'c3', 'c4'], orbs: ['cc'],
      excited: { term: '⁶LMCT', mult: 6, atoms: ['FeA', 'O2A'], text: '⁶LMCT：Fe(II)–C₂O₄•⁻' },
      text: '左边的 Fe 变成 +2，一个草酸根少了一个电子。原子核还没有移动。单电子其实分布在整个草酸根上，图中只标在一个 O 上。',
      orb: 'O 上的单电子轨道与 C–C 的 σ 键在同一平面内，同相重叠。C–C 键的一个电子可以流向 C–O 之间，形成 C=O。',
    },
    {
      title: '过渡态 1：C–C 键和一个 Fe–O 键断开', ts: true, ep: 0.24, pos: F[1], q: q({ FeA: '2+', O2A: 'δ−' }), arrows: ['c1', 'c2', 'c3', 'c4'], orbs: ['cc'],
      bonds: { 'C1A-C2A': 0.5, 'C2A-O2A': 1.5, 'FeA-O2A': 0.5 }, lp: { r2: 0.5, rc: 0.5, O2Am: 0.5 },
      text: '失去电子的草酸根中间的 C–C 键很弱。形成稳定的 CO₂ 是断键的推动力，所以能垒很小。', orb: 'C–C 键的两个电子分开：一个进入新的 C=O 键，一个留在另一个 C 上。',
    },
    {
      title: '第一个 CO₂ 与 CO₂•⁻', ep: 0.4, pos: F[2], q: q({ FeA: '2+', O2A: '', C1A: '•' }), radicals: ['C1A'], exceptions: { C1A: 'radical' }, metals: { FeA: fe2five, FeB: fe3 }, arrows: ['t1', 't2'],
      bonds: { 'C1A-C2A': 0, 'C2A-O2A': 2, 'FeA-O2A': 0 }, lp: { r2: 0, rc: 1, O2As: 1, O2Am: 1, O2Ap: 0 }, lpSpec: free('O2A', 'C2A'),
      text: '留下的 CO₂•⁻ 是弯曲的，单电子主要在 C 上。它是很强的还原剂。光的作用到此为止，后面都是热反应。',
    },
    {
      title: '过渡态 2：电子转移给第二个 Fe(III)', ts: true, ep: 0.54, pos: F[3], q: q({ FeA: '2+', O2A: '', FeB: 'δ+', O1A: 'δ−' }), arrows: ['t1', 't2'], bonds: { 'FeA-O1A': 0.5, 'C1A-O1A': 1.5 }, lp: { rc: 0.5 },
      text: 'CO₂•⁻ 把电子交给另一个草酸铁(III) 配合物，这一步不再需要光。C 失去电子后，O 的一对电子补过来，形成第二个 C=O。',
    },
    {
      title: '第二个 CO₂，两个 Fe 都是 +2 价', ep: 0.7, pos: F[4], q: q({ FeA: '2+', O2A: '', FeB: '2+', O1A: '' }), metals: { FeA: fe2four, FeB: fe2six }, bonds: { 'FeA-O1A': 0, 'C1A-O1A': 2 },
      lp: { rc: 0, O1Ap: 0, O1Am: 1 }, lpSpec: free('O1A', 'C1A'), arrows: ['d1', 'd2'],
      text: '所以一个光子最多可以得到两个 Fe(II)。Fe(II) 的正电荷较少、半径较大，与草酸根结合得较松。',
    },
    {
      title: '过渡态 3：草酸根松开', ts: true, ep: 0.84, pos: F[5], q: q({ FeA: '2+', O2A: '', FeB: '2+', O1A: '' }), arrows: ['d1', 'd2'], bonds: { 'FeB-O1D': 0.5, 'FeB-O2D': 0.5 }, lp: { O1Dm: 0.5, O2Dm: 0.5 },
      text: '高自旋的 Fe(II) 换配体很快。草酸根带着孤对电子离开，水补进来（没有画出）。',
    },
    {
      title: '产物：2[Fe(C₂O₄)₂]²⁻、C₂O₄²⁻ 与 2CO₂', ep: 1, pos: F[6], q: q({ FeA: '2+', O2A: '', FeB: '2+', O1A: '' }), metals: { FeA: fe2four, FeB: fe2four }, bonds: { 'FeB-O1D': 0, 'FeB-O2D': 0 }, lp: { O1Dm: 1, O2Dm: 1 },
      text: '一个草酸根失去两个电子，变成两个 CO₂；两个 Fe(III) 各得到一个电子。测出生成了多少 Fe(II)，就能算出吸收了多少光子，这就是化学光量计。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.36, type: 'R', label: '2Fe(III)', term: '⁶A₁' }, { id: 'X1', x: 0.1, E: 0.94, type: 'X', via: 'hv', term: '⁶LMCT', label: '⁶LMCT' }, { id: 'TS1', x: 0.24, E: 0.99, type: 'TS', label: 'C–C 断开‡' },
      { id: 'I1', x: 0.4, E: 0.5, type: 'I', label: 'CO₂ + CO₂•⁻' }, { id: 'TS2', x: 0.54, E: 0.56, type: 'TS', label: '第二次转移‡' }, { id: 'I2', x: 0.7, E: 0.2, type: 'I', label: '2Fe(II)' },
      { id: 'TS3', x: 0.84, E: 0.27, type: 'TS', label: '放出 C₂O₄²⁻‡' }, { id: 'P', x: 1, E: 0.12, type: 'P', label: '产物' },
    ],
  },
  factors: [
    {
      id: 'c', label: 'CO₂•⁻ 把电子交给谁',
      options: [
        { label: '草酸铁浓度高、没有 O₂', text: '几乎都交给第二个 Fe(III)，又得到一个 Fe(II)。' },
        { label: '草酸铁很稀、有 O₂', dE: { TS2: 0.05 }, text: 'CO₂•⁻ 更多地与 O₂ 反应，最后生成 H₂O₂，图中的第二步走得少。H₂O₂ 又能与 Fe(II) 发生 Fenton 反应，可用来降解水中的有机物。' },
      ],
    },
    {
      id: 'l', label: '配体',
      options: [
        { label: 'C₂O₄²⁻', text: '草酸根容易被氧化，而且一旦失去电子就很快裂成 CO₂，电子回不去，所以光反应的效率高。' },
        { label: 'H₂O：[Fe(H₂O)₆]³⁺', dE: { X1: 0.05, TS1: 0.05, I1: 0.28 }, text: '水的电子难拿走，LMCT 需要能量更高的光；电子也容易回到原处，效率低得多。图中升高的几点只表示这两个趋势。' },
      ],
    },
    {
      id: 'p', label: '测定 Fe(II)',
      options: [
        { label: '不加显色剂', text: 'Fe(II) 草酸配合物的颜色很浅，不便测量。' },
        { label: '加入 1,10-菲啰啉', dE: { P: -0.08 }, text: 'Fe(II) 与它生成很稳定的红色配合物，用分光光度法就能测出 Fe(II) 的量，再除以已知的量子产率，得到光子数。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：先转移电子还是先断 Fe–O 键，看法不同。图中画的是先转移电子，纳秒闪光光解和超快光电子能谱支持它；另一组超快 X 射线吸收实验认为，Fe–O 键先断开，电子才转移。',
    'C–C 键什么时候断开也有争议。一种看法是不到 1 皮秒就放出 CO₂，如图所示；另一种看法是 C₂O₄•⁻ 先留在 Fe(II) 上，再由这个自由基配合物去还原另一个 Fe(III)。',
    '有一部分激发的配合物会回到原状，没有画出，所以一个光子得到的 Fe(II) 少于两个。',
    '两个配合物都带负电，靠近时互相排斥。CO₂•⁻ 也可能先离开 Fe(II)，再在溶液中遇到第二个配合物；图中的位置和距离是示意。',
    '键长取典型值（待核实），能量图、d 轨道能级和轨道形状为定性示意。',
  ],
};
export default rx;
