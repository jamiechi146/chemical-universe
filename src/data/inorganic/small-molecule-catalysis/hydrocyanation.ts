import type { AtomDef, BondDef, CycleDef, LinkDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, coneDir, fill2, tet3, vadd, vdot, vfrom, vlen, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { d4, type Pos } from '../helpers.ts';

/*
 * C2H4 + HCN → CH3CH2CN on NiL2 (L = P(O-o-tolyl)3, drawn as PH3), the cycle of Crabtree 7e, Eq. (9.20):
 *   1  H–CN adds to Ni(0) (oxidative addition)     2  ethylene binds (18 e, five-coordinate)
 *   3  Ni–H adds across C=C                         4  C–CN bond formation, NiL2 comes back (reductive elimination)
 * Ni at the origin; H, CN and both carbons of ethylene stay in the xy plane while they react. P2 steps back to −z when ethylene is bound.
 * Lengths (Å): Ni–P 2.15–2.20, Ni–H 1.46, Ni–CN 1.88, C≡N 1.16, Ni–C(ethylene) 2.05, Ni–C(ethyl) 1.98, C–C 1.33 → 1.53.
 */
const O: Vec3 = [0, 0, 0];
const Z: Vec3 = [0, 0, 1];
const xy = (t: number, r = 1): Vec3 => [r * Math.cos(t * D2R), r * Math.sin(t * D2R), 0];
/** point in the xy plane at ra from A and rb from B, left of A → B */
function tri(A: Vec3, ra: number, B: Vec3, rb: number): Vec3 {
  const d = vlen(vsub(B, A));
  const u = vnorm(vsub(B, A));
  const x = (d * d + ra * ra - rb * rb) / (2 * d);
  return vadd(vadd(A, vmul(u, x)), vmul([-u[1], u[0], 0], Math.sqrt(Math.max(0, ra * ra - x * x))));
}
const ph3 = (id: string, d: Vec3, r = 2.16): Pos => {
  const P = vfrom(O, d, r);
  return { [id]: P, ...Object.fromEntries(tet3(d, Z).map((h, i) => [id + 'abc'[i], vfrom(P, h, 1.42)])) };
};
const L2 = (a: Vec3, b: Vec3, r?: number): Pos => ({ Ni: O, ...ph3('P1', a, r), ...ph3('P2', b, r) });
/** cyanide: carbon and the direction C → N */
const cn = (C: Vec3, a: number): Pos => ({ Cn: C, N: vfrom(C, xy(a), 1.16) });
/** CH2=CH2 or the four-membered ring: substituents bent away from Ni by `b` */
function ene(ca: Vec3, cb: Vec3, b: number): Pos {
  const t = vnorm(vsub(ca, cb));
  const n: Vec3 = [-t[1], t[0], 0];
  const out = vdot(n, vadd(ca, cb)) > 0 ? n : vmul(n, -1);
  const s = (T: Vec3, z: number) => vnorm(vadd(vadd(vmul(T, 0.55), [0, 0, 0.85 * z]), vmul(out, b)));
  const m = vmul(t, -1);
  return { Ca: ca, Cb: cb, A1: vfrom(ca, s(t, 1), 1.09), A2: vfrom(ca, s(t, -1), 1.09), B1: vfrom(cb, s(m, 1), 1.09), B2: vfrom(cb, s(m, -1), 1.09) };
}
/** CH2=CH2 centred at m with C=C turned by a° from +x (Ca at the start, Cb at the end) */
const free = (m: Vec3, a: number): Pos => ene(vadd(m, xy(a, -0.665)), vadd(m, xy(a, 0.665)), 0);
/** ethyl on Ca whose fourth neighbour is at X; psi turns Cb out of the plane, roll turns the CH3 group */
function ethyl(ca: Vec3, X: Vec3, ang: number, psi: number, roll: number): Pos {
  const ax = vsub(X, ca);
  const cb = vfrom(ca, coneDir(ax, [-ax[1] * -1, -ax[0], 0], ang, psi), 1.53);
  const [a2, a1] = fill2(ca, X, cb);
  const [h, b1, b2] = tet3(vsub(cb, ca), vsub(X, cb), roll);
  return { Ca: ca, Cb: cb, A1: vfrom(ca, a1, 1.09), A2: vfrom(ca, a2, 1.09), H: vfrom(cb, h, 1.09), B1: vfrom(cb, b1, 1.09), B2: vfrom(cb, b2, 1.09) };
}
const back: Vec3 = [-0.15, -0.2, -1];
const c4a = xy(-6, 2.05), c4b = xy(34, 2.05);
const c5a = xy(4, 2.0);
const c5b = vfrom(c5a, xy(101), 1.43);
const c7n = xy(-28, 1.95);
const F: Pos[] = [
  { ...L2(xy(100), xy(-100), 2.12), H: [3.6, 0.5, 0], ...cn([3.6, -0.57, 0], -90), ...free([2.9, 4.2, 0], -20) },
  { ...L2(xy(116), xy(-116)), H: xy(27, 1.55), ...cn(xy(-13, 1.95), -46), ...free([3.6, 3.9, 0], -10) },
  { ...L2(xy(135), xy(-135)), H: xy(45, 1.46), ...cn(xy(-45, 1.88), -45), ...free([4.4, 1.9, 0], 40) },
  { ...L2(xy(155), [-0.42, -0.7, -0.62]), H: xy(74, 1.46), ...cn(xy(-60, 1.88), -60), ...ene(vadd(xy(12, 2.95), xy(102, -0.68)), vadd(xy(12, 2.95), xy(102, 0.68)), 0.06) },
  { ...L2(xy(184), back, 2.2), H: xy(97, 1.48), ...cn(xy(-74, 1.88), -74), ...ene(c4a, c4b, 0.2) },
  { ...L2(xy(172), [-0.12, -0.42, -0.9], 2.18), H: tri(O, 1.56, c5b, 1.5), ...cn(xy(-68, 1.88), -68), ...ene(c5a, c5b, 0.32) },
  { ...L2(xy(138), xy(-135)), ...ethyl(xy(45, 1.98), O, 111, 72, 60), ...cn(xy(-45, 1.88), -45) },
  { ...L2(xy(131), xy(-124)), ...ethyl(xy(28, 2.08), vmul(c7n, 0.62), 110, 76, 60), ...cn(c7n, -47) },
  { ...L2(xy(100), xy(-100), 2.12), ...ethyl([4.3, 0.6, 0], [4.3, -0.87, 0], 112, 76, 60), ...cn([4.3, -0.87, 0], -90) },
];

const atoms: AtomDef[] = [
  { id: 'Ni', el: 'Ni' }, { id: 'H', el: 'H' }, { id: 'Cn', el: 'C' }, { id: 'N', el: 'N' }, { id: 'Ca', el: 'C' }, { id: 'Cb', el: 'C' }, ...['A1', 'A2', 'B1', 'B2'].map((id) => ({ id, el: 'H' })),
  ...['P1', 'P2'].flatMap((p) => [{ id: p, el: 'P' }, ...['a', 'b', 'c'].map((s) => ({ id: p + s, el: 'H', lab: '' }))]),
];
const bonds: BondDef[] = [
  { a: 'H', b: 'Cn', o: 1 }, { a: 'Cn', b: 'N', o: 3 }, { a: 'Ni', b: 'H', o: 0, dative: 'H' }, { a: 'Ni', b: 'Cn', o: 0, dative: 'Cn' }, { a: 'Ca', b: 'Cb', o: 2 }, { a: 'H', b: 'Cb', o: 0 }, { a: 'Ni', b: 'Ca', o: 0, dative: 'Ca' }, { a: 'Ca', b: 'Cn', o: 0 },
  { a: 'Ca', b: 'A1', o: 1 }, { a: 'Ca', b: 'A2', o: 1 }, { a: 'Cb', b: 'B1', o: 1 }, { a: 'Cb', b: 'B2', o: 1 },
  ...['P1', 'P2'].flatMap((p) => [{ a: 'Ni', b: p, o: 1, dative: p }, ...['a', 'b', 'c'].map((s) => ({ a: p, b: p + s, o: 1 }))]),
];
const links: LinkDef[] = [{ id: 'ene', kind: 'eta', metal: 'Ni', atoms: ['Ca', 'Cb'], pairs: 1, on: 0 }];
const lps: LpDef[] = [{ id: 'd', atom: 'Ni', dir: [1, 0.12, 0] }, { id: 'n', atom: 'N', away: 'Cn' }];
const ni0: MetalState = { ox: 0, d: 10, ve: 14, unpaired: 0, why: 'd¹⁰ 的 Ni(0) 只带两个大体积配体，缺电子又有空位，所以很活泼；溶液里它还会与第三个配体或乙烯结合' };
const sq: MetalState = { ox: 2, d: 8, ve: 16, unpaired: 0, why: '平面四方形 d⁸，垂直于平面的 p 轨道空着，16 电子就稳定' };
const five: MetalState = { ox: 2, d: 8, ve: 18, unpaired: 0 };
const qH = { Ni: '2+', H: '−', Cn: '−' };
const qE = { Ni: '2+', Ca: '−', Cn: '−' };
const cycle: CycleDef = {
  title: '催化循环',
  nodes: [
    { id: 'a', label: 'NiL₂', ox: 'Ni(0)', e: 14, ep: 0 }, { id: 'b', label: 'HNi(CN)L₂', ox: 'Ni(II)', e: 16, ep: 0.22 }, { id: 'c', label: 'HNi(CN)(C₂H₄)L₂', ox: 'Ni(II)', e: 18, ep: 0.44 }, { id: 'd', label: 'EtNi(CN)L₂', ox: 'Ni(II)', e: 16, ep: 0.68 },
  ],
  steps: ['+ HCN，氧化加成', '+ C₂H₄，配位', '插入 Ni–H 键', '还原消除，放出 EtCN'],
};

const rx: Reaction = {
  id: 'hydrocyanation',
  module: 'small-molecule-catalysis',
  equation: 'C₂H₄ + HCN → CH₃CH₂CN（Ni[P(OAr)₃]₄ 催化，Ar = 邻甲苯基）',
  netCharge: 0,
  view: { target: [1.4, 0.7, 0], dir: [-0.22, 0.4, 0.89], dist: 14.5 },
  atoms, bonds, links, lps, cycle,
  spectators: ['P1', 'P2'].flatMap((p) => [p, p + 'a', p + 'b', p + 'c']),
  simplified: '亚磷酸酯 P(OAr)₃ 画成 PH₃，只画两个。加入的催化剂 NiL₄ 要先失去配体，这一步没有画。',
  truncated: { P1: '三个邻甲苯氧基 OAr', P2: '三个邻甲苯氧基 OAr' },
  orbitals: [
    {
      id: 'oa', nodes: [{ between: ['H', 'Cn'], r: 0.6 }],
      lobes: [...d4('Ni', xy(38), xy(-52), 1, 1.4, 0.8), { at: 'H', shape: 's', w: 0.95, ph: 1 }, { at: 'Cn', toward: 'H', len: 0.75, w: 0.55, ph: -1 }, { at: 'Cn', toward: 'Ni', len: 1.1, w: 0.8, ph: -1 }],
    },
    {
      id: 'back', nodes: [{ between: ['Ca', 'Cb'], r: 0.7 }],
      lobes: [...d4('Ni', xy(59), xy(-31), 1, 1.35, 0.75), { at: 'Cb', dir: xy(194), len: 1.0, w: 0.7, ph: 1 }, { at: 'Cb', dir: xy(14), len: 0.95, w: 0.65, ph: -1 }, { at: 'Ca', dir: xy(194), len: 1.0, w: 0.7, ph: -1 }, { at: 'Ca', dir: xy(14), len: 0.95, w: 0.65, ph: 1 }],
    },
    {
      id: 'ins', nodes: [{ between: ['Ca', 'Cb'], r: 0.7 }],
      lobes: [
        { at: 'Ni', toward: 'H', len: 1.1, w: 0.75, ph: 1 }, { at: 'H', shape: 's', w: 1.0, ph: 1 }, { at: 'Cb', dir: xy(170), len: 1.05, w: 0.75, ph: 1 }, { at: 'Cb', dir: xy(-10), len: 0.8, w: 0.6, ph: -1 },
        { at: 'Ca', dir: xy(182), len: 1.05, w: 0.75, ph: -1 }, { at: 'Ca', dir: xy(2), len: 0.8, w: 0.6, ph: 1 }, { at: 'Ni', dir: xy(0), len: 1.1, w: 0.75, ph: -1 },
      ],
    },
    {
      id: 're',
      lobes: [{ at: 'Ca', toward: 'Cn', len: 1.1, w: 0.75, ph: 1 }, { at: 'Cn', toward: 'Ca', len: 1.05, w: 0.75, ph: 1 }, { at: 'Ni', dir: [1, 0, 0], len: 1.3, w: 0.95, ph: 1 }, { at: 'Ni', dir: [-1, 0, 0], len: 0.55, w: 0.45, ph: -1 }],
    },
  ],
  arrows: [
    { id: 'o1', from: { lp: 'd' }, to: { atom: 'H' }, side: [0, 1, 0] }, { id: 'o2', from: { bond: ['H', 'Cn'] }, to: { bond: ['Ni', 'Cn'] }, side: [0, -1, 0] },
    { id: 'e', from: { bond: ['Ca', 'Cb'] }, to: { atom: 'Ni' }, side: [0, 1, 0] },
    { id: 'i1', from: { bond: ['Ni', 'H'] }, to: { atom: 'Cb' }, side: [0, 1, 0] }, { id: 'i2', from: { bond: ['Ca', 'Cb'] }, to: { bond: ['Ni', 'Ca'] }, side: [0, -1, 0] },
    { id: 'r1', from: { bond: ['Ni', 'Ca'] }, to: { atom: 'Cn' }, side: [1, 0, 0] }, { id: 'r2', from: { bond: ['Ni', 'Cn'] }, to: { atom: 'Ni' }, side: [0, -1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：NiL₂、HCN 与乙烯', ep: 0, pos: F[0], q: {}, metals: { Ni: ni0 }, arrows: ['o1', 'o2'], orbs: ['oa'],
      text: 'HCN 是弱酸，自己不会加到乙烯上。Ni(0) 富电子，又有空位，由它先把 H–CN 键拆开。',
      orb: 'Ni 的一个满 d 轨道与 H–C 的 σ* 同相重叠：两个瓣分别对上 H 和 C。电子进入 σ*，H–C 键就变弱。',
    },
    {
      title: '过渡态 1：氧化加成', ts: true, ep: 0.11, pos: F[1], q: { Ni: 'δ+', H: 'δ−', Cn: 'δ−' }, arrows: ['o1', 'o2'], orbs: ['oa'], bonds: { 'H-Cn': 0.5, 'Ni-H': 0.5, 'Ni-Cn': 0.5 }, lp: { d: 0.5 },
      text: 'H–C 键一边拉长，Ni–H 和 Ni–C 键一边形成。', orb: '同一个 d 轨道的电子继续流进 H–C 的 σ*。',
    },
    {
      title: '氢化物 HNi(CN)L₂', ep: 0.22, pos: F[2], q: qH, metals: { Ni: sq }, arrows: ['e'], bonds: { 'H-Cn': 0, 'Ni-H': 1, 'Ni-Cn': 1 }, lp: { d: 0 },
      text: 'Ni 从 0 价升到 +2 价，成为平面四方形，16 电子。H 和 CN 处于相邻位置。乙烯可以从它们之间进来。',
    },
    {
      title: '过渡态 2：乙烯靠近', ts: true, ep: 0.33, pos: F[3], q: qH, arrows: ['e'], link: { ene: 0.4 },
      text: '其他配体让开位置，一个 L 退到后面。乙烯的 π 电子开始给 Ni。',
    },
    {
      title: '五配位的乙烯配合物', ep: 0.44, pos: F[4], q: qH, metals: { Ni: five }, arrows: ['i1', 'i2'], orbs: ['back'], link: { ene: 1 },
      text: '乙烯补上一对电子，Ni 到了 18 电子。C=C 与 Ni–H 相邻，而且在同一平面，这是插入的前提。',
      orb: 'Ni 的满 d 轨道反馈给乙烯的 π*，两个瓣分别与两个碳同相。反馈使 C=C 变弱，为插入做准备。',
    },
    {
      title: '过渡态 3：插入 Ni–H 键', ts: true, ep: 0.56, pos: F[5], q: { Ni: '2+', H: 'δ−', Ca: 'δ−', Cn: '−' }, arrows: ['i1', 'i2'], orbs: ['ins'], link: { ene: 0.4 }, bonds: { 'Ni-H': 0.5, 'H-Cb': 0.5, 'Ca-Cb': 1.5, 'Ni-Ca': 0.5 },
      text: 'Ni、H 和两个碳组成平面四元环。H 带着一对电子到一个碳上，π 电子变成另一个碳与 Ni 的键。H 和 Ni 从烯烃的同一面加上去（顺式加成）。',
      orb: 'Ni–H 的 σ 电子与 π* 在一个碳上同相重叠；π* 的另一端与 Ni 的 d 轨道同相重叠。四个原子处处同相。',
    },
    {
      title: '乙基配合物 EtNi(CN)L₂', ep: 0.68, pos: F[6], q: qE, metals: { Ni: sq }, link: { ene: 0 }, bonds: { 'Ni-H': 0, 'H-Cb': 1, 'Ca-Cb': 1, 'Ni-Ca': 1 }, arrows: ['r1', 'r2'],
      text: 'Ni 回到平面四方形，16 电子。乙基与 CN 相邻，可以成键。到这里为止各步都可逆：乙基上的 β-氢可以回到 Ni 上，重新放出乙烯。',
    },
    {
      title: '过渡态 4：C–CN 成键（决速步）', ts: true, ep: 0.84, pos: F[7], q: { Ni: 'δ+', Ca: 'δ−', Cn: 'δ−' }, arrows: ['r1', 'r2'], orbs: ['re'], bonds: { 'Ni-Ca': 0.5, 'Ni-Cn': 0.5, 'Ca-Cn': 0.5 }, lp: { d: 0.5 },
      text: '两个碳靠拢，C–C 键形成，同时离开 Ni。Ni–CN 键很强，所以这一步最慢。能从 Ni 上分走电子的配体和酸都能帮忙，见“影响因素”。',
      orb: '乙基碳和氰基碳的 σ 轨道同相靠拢，Ni 的空轨道也与它们同相。原来的两对 Ni–C 电子，一对变成 C–C 键，另一对留给 Ni。',
    },
    {
      title: '产物：丙腈，NiL₂ 复原', ep: 1, pos: F[8], q: {}, metals: { Ni: ni0 }, bonds: { 'Ni-Ca': 0, 'Ni-Cn': 0, 'Ca-Cn': 1 }, lp: { d: 1 },
      text: 'Ni 回到 0 价，可以再接一个 HCN。这一步不可逆，它把前面的平衡都拉过来。净结果是 H 和 CN 分别加到 C=C 的两端。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.56, type: 'R', label: 'NiL₂ + HCN + C₂H₄' }, { id: 'TS1', x: 0.11, E: 0.68, type: 'TS', label: '氧化加成‡' }, { id: 'I1', x: 0.22, E: 0.48, type: 'I', label: 'Ni–H' }, { id: 'TS2', x: 0.33, E: 0.6, type: 'TS', label: '配位‡' }, { id: 'I2', x: 0.44, E: 0.42, type: 'I', label: '乙烯配合物' },
      { id: 'TS3', x: 0.56, E: 0.58, type: 'TS', label: '插入‡' }, { id: 'I3', x: 0.68, E: 0.32, type: 'I', label: '乙基配合物' }, { id: 'TS4', x: 0.84, E: 0.8, type: 'TS', label: 'C–CN 成键‡' }, { id: 'P', x: 1, E: 0.1, type: 'P', label: 'EtCN + NiL₂' },
    ],
  },
  factors: [
    {
      id: 'la', label: 'Lewis 酸助催化剂',
      options: [
        { label: '不加', text: 'C–CN 成键最慢，决定速率。' },
        { label: '加入 BPh₃、ZnCl₂ 等', dE: { I3: -0.04, TS4: -0.16 }, text: 'Lewis 酸与氰基 N 上的孤对电子结合，把电子从 Ni 上拉走。Ni 更愿意收回一对电子，C–CN 成键因此变快。它也会改变产物中直链与支链的比例。' },
      ],
    },
    {
      id: 'l', label: '配体 L',
      options: [
        { label: '大体积的亚磷酸酯', text: '体积大，NiL₄ 容易失去配体，空出位置；又是 π 受体，能分走 Ni(0) 的电子，使还原消除容易。' },
        { label: '强给电子的膦', dE: { TS1: -0.04, I1: -0.06, I2: -0.05, TS3: -0.04, I3: -0.08, TS4: 0.08 }, text: 'Ni 上的电子更多，H–CN 加成容易，但 Ni(II) 也更稳定，不愿意回到 Ni(0)，催化变慢。' },
      ],
    },
    {
      id: 'x', label: '第五个配体',
      options: [
        { label: '没有', text: '四配位的 EtNi(CN)L₂ 直接消除。图中按这种情形画。' },
        { label: '另一个 L 或乙烯先结合', dE: { TS4: -0.1 }, text: '1986 年对乙烯氢氰化的研究认为，还原消除走缔合途径：先有一个配体结合，成为五配位，再放出丙腈。新配体在 C–CN 成键时稳定了正在生成的 Ni(0)。' },
      ],
    },
    {
      id: 's', label: '底物',
      options: [
        { label: '乙烯', text: '两端相同，只有一种产物，最适合研究机理。' },
        { label: '1,3-丁二烯', text: '加两分子 HCN 得到己二腈 NC(CH₂)₄CN，它是制造尼龙-66 的原料。这是工业上最大的用途。中间体是 π-烯丙基镍，步骤更多，图中没有画。' },
      ],
    },
  ],
  caveats: [
    '循环按 Crabtree 第 7 版的写法画。1986 年的论文在溶液中看到的中间体是 (C₂H₄)NiL(CN)(C₂H₅)，即其中一个 L 被乙烯换掉；L 与乙烯在哪一步进出，图中做了简化（待核实）。',
    'H–CN 加到 Ni(0) 上，也可能是 H⁺ 先到 Ni 上，CN⁻ 随后配位；图中画成一步完成（待核实）。',
    '五配位的 Ni(II) 很容易变形，图中的形状只是示意。',
    'Lewis 酸和配体的影响按通常的认识写出，没有逐一核对原始数据（待核实）。HCN 有剧毒。',
    'H、烷基和 CN 按离子法计为负离子。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
