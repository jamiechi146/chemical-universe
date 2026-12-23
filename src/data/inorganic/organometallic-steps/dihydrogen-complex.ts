import type { AtomDef, BondDef, LinkDef, MetalState, OrbitalDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, basis, coneDir, fill2, vadd, vfrom, vmul, vsub } from '../../../engine/geom.ts';
import { d4, type Pos } from '../helpers.ts';

/*
 * [W(CO)3(PR3)2] + H2 ⇌ [W(CO)3(PR3)2(η2-H2)] ⇌ [W(H)2(CO)3(PR3)2] (R = cyclohexyl).
 * W at the origin; the two phosphines along ±y, CO at −x and ±z, the free site at +x. H2 binds side-on with H–H parallel to P–W–P.
 * PR3 = PH3, except that one phosphine keeps a C–C–H piece (drawn as ethyl) whose C–H bond fills the free site before H2 comes.
 * Electron count: W(0) d6 + 3 CO + 2 PR3 = 16; +2 from the agostic C–H or from H2 = 18. Dihydride: W(II) d4, seven donors = 18.
 * Dihydride drawn as a pentagonal bipyramid: H, H, P, CO, P in the xy plane, two CO on the axis (qualitative).
 * Lengths (Å): W–P 2.48, W–CO 2.02, C–O 1.15, W–H(H2) 1.90, H–H 0.74 → 0.89 → 1.87, W–H(hydride) 1.72.
 */
const O: Vec3 = [0, 0, 0];
const X: Vec3 = [1, 0, 0];
const Z: Vec3 = [0, 0, 1];
const xy = (t: number, r = 1): Vec3 => [r * Math.cos(t * D2R), r * Math.sin(t * D2R), 0];
/** phosphine 1 at pa° from +x with its ethyl group: az = turn of P–Cα about W–P (0 = towards +x), tor = torsion W–P–Cα–Cβ, bend = angle Cα–Cβ–H */
function ethylP(pa: number, az: number, tor: number, wpc: number, bend: number): Pos {
  const P = xy(pa, 2.48);
  const w = vsub(O, P);
  const A = vfrom(P, coneDir(w, X, wpc, az), 1.86);
  const B = vfrom(A, coneDir(vsub(P, A), vsub(O, A), 109.5, tor), 1.54);
  const H = vfrom(B, coneDir(vsub(A, B), vsub(O, B), bend, 0), 1.12);
  const [a1, a2] = fill2(A, P, B);
  const [b1, b2] = fill2(B, A, H);
  const [p1, p2] = fill2(P, O, A);
  return { P1: P, P1a: vfrom(P, p1, 1.42), P1b: vfrom(P, p2, 1.42), A, A1: vfrom(A, a1, 1.09), A2: vfrom(A, a2, 1.09), B, HB: H, B1: vfrom(B, b1, 1.09), B2: vfrom(B, b2, 1.09) };
}
function f(p1: Pos, p2: number, h2: { c: Vec3; d: number }): Pos {
  const Q = xy(-p2, 2.48);
  return {
    W: O, ...p1, P2: Q, ...Object.fromEntries([0, 1, 2].map((i) => [`P2${'abc'[i]}`, vfrom(Q, coneDir(Q, [-1, 0, 0], 62, 120 * i), 1.42)])),
    ...Object.fromEntries(([['1', [-1, 0, 0]], ['2', Z], ['3', [0, 0, -1]]] as [string, Vec3][]).flatMap(([k, d]) => [['C' + k, vmul(d, 2.02)], ['O' + k, vmul(d, 3.17)]])),
    H1: vadd(h2.c, [0, h2.d / 2, 0]), H2: vadd(h2.c, [0, -h2.d / 2, 0]),
  };
}
/** centre of H2 for a given W–H distance and H–H distance */
const at = (r: number, d: number): { c: Vec3; d: number } => ({ c: [Math.sqrt(r * r - (d * d) / 4), 0, 0], d });
const F: Pos[] = [
  f(ethylP(85, 0, 0, 99, 119), 90, { c: [5.2, -1.9, 0], d: 0.74 }),
  f(ethylP(87, 28, 50, 107, 112), 90, { c: [3.0, -0.75, 0], d: 0.75 }),
  f(ethylP(90, 56, 105, 114, 110), 90, at(1.9, 0.89)),
  f(ethylP(97, 56, 130, 114, 110), 97, at(1.77, 1.35)),
  f(ethylP(105, 56, 150, 114, 110), 105, at(1.72, 2 * 1.72 * Math.sin(33 * D2R))),
];

const atoms: AtomDef[] = [
  { id: 'W', el: 'W' }, { id: 'H1', el: 'H' }, { id: 'H2', el: 'H' }, { id: 'P1', el: 'P' }, { id: 'P2', el: 'P' }, { id: 'A', el: 'C' }, { id: 'B', el: 'C' }, { id: 'HB', el: 'H' },
  ...['P1a', 'P1b', 'A1', 'A2', 'B1', 'B2', 'P2a', 'P2b', 'P2c'].map((id) => ({ id, el: 'H', lab: '' })), ...['1', '2', '3'].flatMap((k) => [{ id: 'C' + k, el: 'C' }, { id: 'O' + k, el: 'O' }]),
];
const one = (a: string, b: string): BondDef => ({ a, b, o: 1 });
const bonds: BondDef[] = [
  one('H1', 'H2'), { a: 'W', b: 'H1', o: 0, dative: 'H1' }, { a: 'W', b: 'H2', o: 0, dative: 'H2' }, { a: 'W', b: 'P1', o: 1, dative: 'P1' }, { a: 'W', b: 'P2', o: 1, dative: 'P2' },
  ...['1', '2', '3'].flatMap((k) => [{ a: 'W', b: 'C' + k, o: 1, dative: 'C' + k }, { a: 'C' + k, b: 'O' + k, o: 3 }]),
  one('P1', 'A'), one('A', 'B'), one('B', 'HB'), one('B', 'B1'), one('B', 'B2'), one('A', 'A1'), one('A', 'A2'), one('P1', 'P1a'), one('P1', 'P1b'), one('P2', 'P2a'), one('P2', 'P2b'), one('P2', 'P2c'),
];
const links: LinkDef[] = [{ id: 'ag', kind: 'sigma', metal: 'W', atoms: ['HB', 'B'], pairs: 1 }, { id: 'h2', kind: 'sigma', metal: 'W', atoms: ['H1', 'H2'], pairs: 1, on: 0 }];
const w0: MetalState = { ox: 0, d: 6, ve: 18, unpaired: 0 };
const w2: MetalState = { ox: 2, d: 4, ve: 18, unpaired: 0 };
const co = { C1: '−', O1: '+', C2: '−', O2: '+', C3: '−', O3: '+' };
const [, U, V] = basis(Z, [1, 1, 0]);
const orbitals: OrbitalDef[] = [
  { id: 'give', lobes: [{ between: ['H1', 'H2'], w: 0.95, ph: 1 }, { at: 'W', dir: X, len: 1.35, w: 0.95, ph: 1 }, { at: 'W', dir: vmul(X, -1), len: 0.8, w: 0.6, ph: -1 }] },
  {
    id: 'back', nodes: [{ between: ['H1', 'H2'], r: 0.75 }],
    // d(xy): the lobe between +x and +y is in phase with H1 (upper), the one between +x and −y with H2 (lower)
    lobes: [...d4('W', U, V, 1, 1.5, 0.75), { at: 'H1', shape: 's', dir: X, w: 0.95, ph: 1 }, { at: 'H2', shape: 's', dir: X, w: 0.95, ph: -1 }],
  },
];

const rx: Reaction = {
  id: 'dihydrogen-complex',
  module: 'organometallic-steps',
  equation: '[W(CO)₃(PCy₃)₂] + H₂ ⇌ [W(CO)₃(PCy₃)₂(η²-H₂)] ⇌ [W(H)₂(CO)₃(PCy₃)₂]',
  netCharge: 0,
  view: { target: [0.9, 0.6, 0], dir: [-0.34, 0.45, 0.83], dist: 14.5 },
  atoms, bonds, links, orbitals,
  lps: [{ id: 'd', atom: 'W', dir: [1, -1, 0], on: 0 }, ...['1', '2', '3'].map((k) => ({ id: 'o' + k, atom: 'O' + k, away: 'C' + k }))],
  spectators: ['P2', 'P2a', 'P2b', 'P2c', 'P1a', 'P1b', ...['1', '2', '3'].flatMap((k) => ['C' + k, 'O' + k])],
  simplified: '三环己基膦 PCy₃ 画成 PH₃；其中一个保留一小段 C–C–H（画成乙基），用来表示原来占着空位的 C–H 键。',
  truncated: { P1: 'PCy₃：两个环己基画成 H，第三个只留两个碳', P2: 'PCy₃ 的三个环己基' },
  arrows: [
    { id: 'a1', from: { bond: ['H1', 'H2'] }, to: { atom: 'W' }, side: [0, -1, 0], bend: 0.7 },
    { id: 'b1', from: { lp: 'd' }, to: { atom: 'H2' }, side: [0, -1, 0], bend: 0.8 },
    { id: 'b2', from: { bond: ['H1', 'H2'] }, to: { bond: ['W', 'H1'] }, side: [0, 1, 0], bend: 0.8 },
  ],
  keyframes: [
    {
      title: '起点：空位上先占着一根 C–H 键', ep: 0, pos: F[0], q: co, metals: { W: w0 },
      text: '只算三个 CO 和两个膦，W(0) 是 16 电子，第六个位置空着。膦上环己基的一根 C–H 键弯过来，侧着靠在这个空位上，这叫抓氢键（agostic bond）。它给出一对电子，凑成 18，但结合很弱，随时可以让位。',
    },
    {
      title: '过渡态 1：H₂ 进来，C–H 键让位', ts: true, ep: 0.25, pos: F[1], q: co, link: { ag: 0.4, h2: 0.4 }, arrows: ['a1'], orbs: ['give'],
      text: 'H₂ 从空位的方向靠近。C–H 键松开，P 上的这条链转到一边。这一步能垒很低，因为没有真正的共价键断开。',
      orb: 'H–H 的一对 σ 电子给入 W 朝向空位的空轨道，同相重叠。',
    },
    {
      title: 'η²-H₂ 配合物', ep: 0.5, pos: F[2], q: co, metals: { W: w0 }, link: { ag: 0, h2: 1 }, lp: { d: 1 }, arrows: ['b1', 'b2'], orbs: ['back'],
      text: 'H₂ 侧着配位，两个 H 到 W 一样远，H–H 键还在，只从 0.74 Å 伸长到约 0.89 Å（中子衍射得到的值略短，约 0.82 Å）。W 仍然是 0 价、18 电子。H–H 与 P–W–P 平行。',
      orb: 'W 的满 d 轨道同时反馈给 H₂ 的 σ*，上下两半的相位分别对上。反馈往反键轨道里放电子，所以 H–H 变长。CO 是强的 π 受体，分走了 W 的大部分 d 电子，这里的反馈只够拉长 H–H，不够拆开它。',
    },
    {
      title: '过渡态 2：H–H 断开', ts: true, ep: 0.75, pos: F[3], q: { C1: '−', O1: '+', C2: '−', O2: '+', C3: '−', O3: '+', W: 'δ+', H1: 'δ−', H2: 'δ−' }, link: { h2: 0.5 }, bonds: { 'H1-H2': 0.5, 'W-H1': 0.5, 'W-H2': 0.5 }, lp: { d: 0.5 }, arrows: ['b1', 'b2'], orbs: ['back'],
      text: '两个 H 继续分开，两个膦向后让，腾出第七个配位位置。',
      orb: '同一个 d 轨道的电子越来越多地流进 σ*。σ* 填满时，H–H 键就完全断开，两根 W–H 键同时形成。',
    },
    {
      title: '二氢化物：氧化加成完成', ep: 1, pos: F[4], q: { ...co, W: '2+', H1: '−', H2: '−' }, metals: { W: w2 }, link: { h2: 0 }, bonds: { 'H1-H2': 0, 'W-H1': 1, 'W-H2': 1 }, lp: { d: 0 },
      text: 'W 变成 +2 价，七配位，仍是 18 电子。在溶液里它与 η²-H₂ 配合物共存并快速互变，H₂ 配合物占多数。这个体系说明，氧化加成可以停在半路上。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: '抓氢配合物 + H₂' }, { id: 'TS1', x: 0.25, E: 0.7, type: 'TS', label: '让位‡' }, { id: 'I', x: 0.5, E: 0.24, type: 'I', label: 'η²-H₂' },
      { id: 'TS2', x: 0.75, E: 0.66, type: 'TS', label: 'H–H 断裂‡' }, { id: 'P', x: 1, E: 0.32, type: 'P', label: '二氢化物' },
    ],
  },
  factors: [
    {
      id: 'l', label: '其他配体',
      options: [
        { label: '三个 CO + 两个 PR₃', text: 'CO 分走 W 的 d 电子，反馈适中，H₂ 保持完整的状态略占优势。' },
        { label: '几乎全是 PR₃', dE: { TS2: -0.26, P: -0.26 }, text: '膦是强的 σ 给体，几乎不接受反馈。金属电子很多，H–H 会被拆开：例如 Mo(PMe₃)₅H₂ 是真正的二氢化物。' },
      ],
    },
    {
      id: 'm', label: '金属',
      options: [
        { label: 'W', text: '5d 轨道伸得远，反馈较强，两种形式能量接近，都能看到。' },
        { label: 'Mo', dE: { I: 0.06, TS2: 0.12, P: 0.2 }, text: '同族的 Mo 反馈较弱，W–H 换成 Mo–H 也较弱，[Mo(CO)₃(PCy₃)₂(H₂)] 基本停在 H₂ 配合物。' },
      ],
    },
    {
      id: 'o', label: 'H–H 的朝向',
      options: [
        { label: '平行于 P–W–P', text: '这时反馈来自 xy 平面内的 d 轨道。它只与一个 CO 共用，电子较多，反馈最强。' },
        { label: '平行于 OC–W–CO', dE: { I: 0.08, TS2: 0.08 }, text: '这时要用的 d 轨道已经被三个 CO 分享，给 H₂ 的反馈较弱，所以能量略高。但差别不大，H₂ 在 W 上可以像螺旋桨一样转动。' },
      ],
    },
    {
      id: 'n', label: '怎样知道 H–H 还在',
      options: [
        { label: '¹J(H,D) 大：H₂ 配合物', text: '换成 HD，¹H NMR 上会看到 H 与 D 的偶合：游离的 HD 约 43 Hz，HD 配合物 15–34 Hz。由经验式 d(H–H) = 1.42 − 0.0167J（Å，Hz）可以估算距离，例如 J = 33 Hz 时约为 0.87 Å。' },
        { label: '¹J(H,D) 约 1 Hz：二氢化物', text: 'H 与 D 之间已经没有键，偶合几乎消失。' },
      ],
    },
  ],
  caveats: [
    '绿色的线表示 H–H 或 C–H 键侧着与 W 结合，这对电子由三个原子共用。CO 中 C 标“−”、O 标“+”是 Lewis 结构的形式电荷；W–H 键按离子法记账，H 标“−”。',
    '二氢化物没有晶体结构可对照，图中按五角双锥示意：两个 H、两个膦和一个 CO 在同一平面，另外两个 CO 在轴向（待核实）。',
    'H₂ 是先等 C–H 键离开，还是与它同时进出，图中没有区分；溶液中两种形式的比例、能垒高低只是定性表示（待核实）。',
    'η²-H₂ 配合物的 H–H 距离随测定方法不同，0.82 与 0.89 Å 都有报道（待核实）。能量图和轨道为定性示意。',
  ],
};
export default rx;
