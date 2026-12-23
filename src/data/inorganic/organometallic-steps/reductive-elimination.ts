import type { AtomDef, BondDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, fill2, tet3, vadd, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { hal3, type Pos } from '../helpers.ts';

/*
 * fac-[PtMe3I(dppe)] → C2H6 + [PtMeI(dppe)], as in Crabtree 7e, Fig. 6.2:
 *   1  I− leaves → five-coordinate [PtMe3(dppe)]+ (16 e)    2  C–C coupling of two cis methyls    3  I− takes the free site
 * Pt at the origin. Axis y: Ca (+y) trans to I (−y). Equatorial plane xz: Cb trans to P2, Cc trans to P1.
 * dppe is cut down to H2P–CH2–CH2–PH2 and does not move.
 * Lengths (Å): Pt–C 2.07–2.10, Pt–P 2.30, Pt–I 2.78 → 2.66, C–C 1.95 (‡) → 1.53, P–C 1.84.
 */
const PT: Vec3 = [0, 0, 0];
const Y: Vec3 = [0, 1, 0];
const eq = (az: number): Vec3 => [Math.cos(az * D2R), 0, Math.sin(az * D2R)];
const EB = eq(45);
const EC = eq(-45);
const DPPE: Pos = (() => {
  const p: Pos = { P1: vmul(eq(137), 2.3), P2: vmul(eq(223), 2.3), D1: [-3.23, 0.35, 0.68], D2: [-3.23, -0.35, -0.68] };
  const h = (c: string, a: Vec3, b: string, r: number) => fill2(p[c], a, p[b]).forEach((d, i) => (p[`${c}${'ab'[i]}`] = vfrom(p[c], d, r)));
  h('P1', PT, 'D1', 1.41); h('P2', PT, 'D2', 1.41); h('D1', p.P1, 'D2', 1.09); h('D2', p.P2, 'D1', 1.09);
  return p;
})();
/** methyl at C whose three-fold axis points along u (away from what it is bound to) */
const me = (id: string, C: Vec3, u: Vec3, hint: Vec3): Pos => ({ [id]: C, ...Object.fromEntries(tet3(u, hint).map((d, i) => [id + '123'[i], vfrom(C, d, 1.09)])) });
/** direction turned from y towards Cb by g° */
const yb = (g: number): Vec3 => vadd(vmul(Y, Math.cos(g * D2R)), vmul(EB, Math.sin(g * D2R)));
const HA: Vec3 = vmul(EB, -1);
/** Ca at angle ga and Cb at angle gb from y, both at distance r; w = weight of the C–C direction in the methyl axes */
function pair(ga: number, gb: number, r: number, w: number): Pos {
  const A = vmul(yb(ga), r);
  const B = vmul(yb(gb), r);
  const ab = vnorm(vsub(A, B));
  const ax = (C: Vec3, s: number) => vnorm(vadd(vmul(vnorm(C), 1 - w), vmul(ab, s * w)));
  return { ...me('Ca', A, ax(A, 1), HA), ...me('Cb', B, ax(B, -1), [0, -1, 0]) };
}
/** free ethane: centre at distance r along the bisector */
function ethane(r: number): Pos {
  const M = vmul(yb(45), r);
  const u = vnorm(vsub(yb(20), yb(70)));
  return { ...me('Ca', vfrom(M, u, 0.765), u, HA), ...me('Cb', vfrom(M, u, -0.765), vmul(u, -1), [0, -1, 0]) };
}
const base: Pos = { Pt: PT, ...DPPE, ...me('Cc', vmul(EC, 2.07), EC, Y) };
const F: Pos[] = [
  { ...base, ...pair(0, 90, 2.08, 0), I: [0, -2.78, 0] },
  { ...base, ...pair(1, 90, 2.07, 0), I: [0.35, -3.6, 0.35] },
  { ...base, ...pair(4, 87, 2.06, 0), I: [1.7, -4.4, 1.7] },
  { ...base, ...pair(20.5, 69.5, 2.35, 0.5), I: [2.5, -4.0, 2.5] },
  { ...base, ...ethane(4.1), I: [2.9, -2.9, 2.9] },
  { ...base, ...ethane(5.0), I: vfrom(PT, [0.707, -0.38, 0.707], 3.6) },
  { ...base, ...ethane(5.4), I: vmul(EB, 2.66) },
];

const H3 = ['1', '2', '3'];
const mA = (id: string): AtomDef[] => [{ id, el: 'C' }, ...H3.map((h) => ({ id: id + h, el: 'H' }))];
const mB = (id: string): BondDef[] => H3.map((h) => ({ a: id, b: id + h, o: 1 }));
const DP = ['P1', 'P2', 'D1', 'D2'];
const atoms: AtomDef[] = [
  { id: 'Pt', el: 'Pt' }, { id: 'I', el: 'I' }, ...mA('Ca'), ...mA('Cb'), ...mA('Cc'), ...DP.flatMap((d) => [{ id: d, el: d[0] === 'P' ? 'P' : 'C' }, { id: d + 'a', el: 'H' }, { id: d + 'b', el: 'H' }]),
];
const bonds: BondDef[] = [
  ...['Ca', 'Cb', 'Cc'].map((c) => ({ a: 'Pt', b: c, o: 1, dative: c })), { a: 'Pt', b: 'I', o: 1, dative: 'I' }, { a: 'Pt', b: 'P1', o: 1, dative: 'P1' }, { a: 'Pt', b: 'P2', o: 1, dative: 'P2' }, { a: 'Ca', b: 'Cb', o: 0 },
  ...mB('Ca'), ...mB('Cb'), ...mB('Cc'), { a: 'P1', b: 'D1', o: 1 }, { a: 'D1', b: 'D2', o: 1 }, { a: 'D2', b: 'P2', o: 1 }, ...DP.flatMap((d) => ['a', 'b'].map((h) => ({ a: d, b: d + h, o: 1 }))),
];
const lps: LpDef[] = [...hal3('i', 'Pt').map((l) => ({ ...l, atom: 'I' })), { id: 'ip', atom: 'I', toward: 'Pt', on: 0 }];
const pt4: MetalState = { ox: 4, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const five: MetalState = { ox: 4, d: 6, ve: 16, unpaired: 0, spin: 'low', why: 'I⁻ 带着自己的电子对离开，少了一个配体，所以活泼' };
const three: MetalState = { ox: 2, d: 8, ve: 14, unpaired: 0, why: '三配位，平面上缺一个配体；很快被 I⁻（或溶剂分子）补上' };
const pt2: MetalState = { ox: 2, d: 8, ve: 16, unpaired: 0, why: '平面四方形 d⁸，垂直于平面的 p 轨道空着，16 电子就很稳定' };
const q4 = { Pt: '4+', Ca: '−', Cb: '−', Cc: '−', I: '−' };
const q2 = { Pt: '2+', Cc: '−', I: '−' };

const rx: Reaction = {
  id: 'reductive-elimination',
  module: 'organometallic-steps',
  equation: '[PtMe₃I(dppe)] → C₂H₆ + [PtMeI(dppe)]',
  netCharge: 0,
  view: { target: [0.4, 0.7, 0], dir: [-0.26, -0.29, 0.92], dist: 15 },
  atoms, bonds, lps,
  spectators: DP.flatMap((d) => [d, d + 'a', d + 'b']),
  simplified: '双膦配体 dppe（Ph₂PCH₂CH₂PPh₂）图中画成 H₂PCH₂CH₂PH₂，四个苯基换成 H。',
  truncated: { P1: '两个苯基（图中换成 H）', P2: '两个苯基（图中换成 H）' },
  orbitals: [
    {
      id: 'tr', nodes: [{ between: ['Pt', 'I'], r: 0.8 }],
      lobes: [{ at: 'Ca', toward: 'Pt', len: 1.2, w: 0.85, ph: 1 }, { at: 'Pt', toward: 'Ca', len: 1.0, w: 0.75, ph: 1 }, { at: 'Pt', toward: 'I', len: 1.0, w: 0.7, ph: 1 }, { at: 'I', toward: 'Pt', len: 1.1, w: 0.8, ph: -1 }],
    },
    {
      id: 'cc',
      lobes: [
        { at: 'Ca', toward: 'Cb', len: 1.1, w: 0.75, ph: 1 }, { at: 'Cb', toward: 'Ca', len: 1.1, w: 0.75, ph: 1 }, { at: 'Pt', dir: yb(45), len: 1.35, w: 0.95, ph: 1 }, { at: 'Pt', dir: vmul(yb(45), -1), len: 0.55, w: 0.45, ph: -1 },
      ],
    },
    {
      id: 'va',
      lobes: [{ at: 'Pt', dir: EB, len: 1.55, w: 1.0, ph: 1 }, { at: 'Pt', dir: vmul(EB, -1), len: 0.6, w: 0.5, ph: -1 }, { at: 'I', toward: 'Pt', len: 1.3, w: 0.95, ph: 1 }],
    },
  ],
  arrows: [
    { id: 'l', from: { bond: ['Pt', 'I'] }, to: { atom: 'I' }, side: [1, 0, 0] },
    { id: 'c1', from: { bond: ['Pt', 'Ca'] }, to: { atom: 'Cb' }, side: Y },
    { id: 'c2', from: { bond: ['Pt', 'Cb'] }, to: { atom: 'Pt' }, side: [0, -1, 0] },
    { id: 'e', from: { lp: 'ip' }, to: { atom: 'Pt' }, side: [0, -1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：八面体的 [PtMe₃I(dppe)]', ep: 0, pos: F[0], q: q4, metals: { Pt: pt4 }, arrows: ['l'], orbs: ['tr'],
      text: 'Pt(IV)，d⁶，18 电子。三个 CH₃ 两两相邻（面式），其中一个正对着 I。配合物很稳定，直接在六配位的状态下消除很困难。',
      orb: 'CH₃⁻ 是极强的 σ 给体，与反位的 I 争用 Pt 的同一组轨道。Pt–I 之间出现反键成分，键又长又弱，I⁻ 因此容易离开。',
    },
    {
      title: '过渡态 1：I⁻ 离开', ts: true, ep: 0.16, pos: F[1], q: q4, arrows: ['l'], bonds: { 'Pt-I': 0.45 }, lp: { ip: 0.55 },
      text: 'Pt–I 键的一对电子随 I⁻ 一起走。这一步可逆，I⁻ 随时可以回来。',
    },
    {
      title: '中间体：五配位的 [PtMe₃(dppe)]⁺ 与 I⁻', ep: 0.3, pos: F[2], q: q4, metals: { Pt: five }, arrows: ['c1', 'c2'], bonds: { 'Pt-I': 0 }, lp: { ip: 1 },
      text: '只剩 16 电子，五个配体可以在 Pt 周围挪动。上面的 CH₃ 和旁边的 CH₃ 开始靠近，八面体里做不到这一点。',
    },
    {
      title: '过渡态 2：两个 CH₃ 偶联（决速步）', ts: true, ep: 0.5, pos: F[3], q: { Pt: 'δ+', Ca: 'δ−', Cb: 'δ−', Cc: '−', I: '−' }, arrows: ['c1', 'c2'], orbs: ['cc'], bonds: { 'Pt-Ca': 0.5, 'Pt-Cb': 0.5, 'Ca-Cb': 0.5 },
      text: 'Pt 和两个碳组成三角形，两根 Pt–C 键一边变弱，C–C 键一边形成。每个碳始终用朝向 Pt 的那一面去成键，三个 H 不翻过去，所以碳的构型保持。',
      orb: '两个碳的 σ 轨道同相靠拢，成为 C–C 成键轨道；Pt 的空轨道也与它们同相重叠，使过渡态不至于太高。原来的两对 Pt–C 电子，一对变成 C–C 键，另一对留给 Pt，所以 d⁶ 变成 d⁸。',
    },
    {
      title: '乙烷离去，留下三配位的 [PtMe(dppe)]⁺', ep: 0.68, pos: F[4], q: q2, metals: { Pt: three }, arrows: ['e'], orbs: ['va'], bonds: { 'Pt-Ca': 0, 'Pt-Cb': 0, 'Ca-Cb': 1 },
      text: 'Pt 从 +4 价降到 +2 价，配位数少了 2，这就是“还原消除”。乙烷是非极性的气体，几乎不与 Pt 结合。',
      orb: '走掉的 CH₃ 留下一个空的 σ 型轨道，与 I⁻ 的孤对电子同相重叠。',
    },
    {
      title: '过渡态 3：I⁻ 回来', ts: true, ep: 0.82, pos: F[5], q: q2, arrows: ['e'], bonds: { 'Pt-I': 0.45 }, lp: { ip: 0.55 },
      text: '正离子与负离子互相吸引，这一步很快。',
    },
    {
      title: '产物：C₂H₆ 与 [PtMeI(dppe)]', ep: 1, pos: F[6], q: q2, metals: { Pt: pt2 }, bonds: { 'Pt-I': 1 }, lp: { ip: 0 },
      text: '平面四方形的 Pt(II)，16 电子。C–C 键强，又放出一个气体分子，所以整个反应有利，难以逆转。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.4, type: 'R', label: 'Pt(IV)' }, { id: 'TS1', x: 0.16, E: 0.72, type: 'TS', label: 'I⁻ 离开‡' }, { id: 'I1', x: 0.3, E: 0.62, type: 'I', label: '五配位' }, { id: 'TS2', x: 0.5, E: 0.92, type: 'TS', label: 'C–C 偶联‡' },
      { id: 'I2', x: 0.68, E: 0.32, type: 'I', label: '三配位' }, { id: 'TS3', x: 0.82, E: 0.38, type: 'TS', label: 'I⁻ 结合‡' }, { id: 'P', x: 1, E: 0.08, type: 'P', label: 'Pt(II) + C₂H₆' },
    ],
  },
  factors: [
    {
      id: 'i', label: '溶液中游离的 I⁻',
      options: [
        { label: '很少', text: '五配位中间体有足够的时间发生 C–C 偶联，得到乙烷。' },
        { label: '加入大量 I⁻', dE: { TS2: 0.1, I1: 0.06 }, text: 'I⁻ 把五配位中间体拉回原来的配合物，乙烷生成变慢。这种抑制说明 I⁻ 必须先离开。图中用升高的能量表示中间体变少。' },
      ],
    },
    {
      id: 'k', label: '消除的是哪两个基团',
      options: [
        { label: 'C–C：生成 C₂H₆', text: '两个碳都用同一面与 Pt 和对方成键，走三元环过渡态。产物最稳定，但能垒较高。' },
        { label: 'C–I：生成 CH₃I', jump: 'vaska-methyl-iodide', text: 'I⁻ 先离开，再从背面进攻正对空位的那个 CH₃，把它以 CH₃I 的形式带走，剩下 [PtMe₂(dppe)]。这是 SN2，碳的构型翻转，正好是 CH₃I 氧化加成的逆过程。它更快，但可以逆转，所以最后仍慢慢变成乙烷。' },
      ],
    },
    {
      id: 'm', label: '金属',
      options: [
        { label: 'Pt(IV)', text: 'Pt–C 键强，偶联需要加热，可以分步研究。' },
        { label: 'Pd(IV)', dE: { TS2: -0.16, I1: -0.04, TS1: -0.04 }, text: 'Pd–C 键较弱，+4 价也较不稳定，类似的三甲基配合物在室温附近就会放出乙烷。钯催化的偶联反应也常以还原消除收尾。' },
      ],
    },
  ],
  caveats: [
    '按离子法记账，每个 CH₃ 是 CH₃⁻，所以 Pt 是 +4 价。两根 Pt–C 键的两对电子，一对变成 C–C 键，一对回到 Pt；弯箭头写成“一个碳进攻、另一个碳交还电子”，实际上两个碳是等价的。',
    '五配位中间体画成四方锥形；它也可能是变形的三角双锥。三配位的 [PtMe(dppe)]⁺ 在溶液中很可能有溶剂分子或乙烷弱配位，图中没有画（待核实）。',
    '是正上方的 CH₃ 与哪一个相邻的 CH₃ 偶联，两种选择等价，图中取其中之一。',
    'C–I 消除更快且可逆、C–C 消除较慢，以及 Pd(IV) 的比较，都按通常的认识写出；所引论文只核对了题录，没有读全文（待核实）。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
