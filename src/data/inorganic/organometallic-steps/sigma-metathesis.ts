import type { AtomDef, BondDef, LinkDef, MetalState, OrbitalDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, basis, tet3, vadd, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * [Cp*2Lu–CH3] + *CH4 ⇌ [Cp*2Lu–*CH3] + CH4 (Cp* drawn as Cp). Lu at the origin; the two Cp centroids lie in the xz plane on the −x side
 * (centroid–Lu–centroid 135°), so the open wedge faces +x and the four reacting atoms Lu, C1, H, C2 stay in the xy plane.
 * The exchange is degenerate: frames 4 and 5 are the mirror images (y → −y) of frames 2 and 1 with C1 and C2 exchanged.
 * Electron count (ionic): Lu(III) d0; two Cp− give 12, CH3− 2 = 14; 16 with the C–H bond of methane bound side-on.
 * Typical lengths (Å): Lu–centroid 2.30, Lu–CH3 2.36, C–H 1.09. Four-centre transition state: Lu–C 2.58, C···H 1.35, Lu···H 2.25.
 */
const O: Vec3 = [0, 0, 0];
const N5 = [1, 2, 3, 4, 5];
const nx = (k: number) => (k % 5) + 1;
/** Cp ring (carbons <p>1–5, hydrogens <p>1h–5h) with its centroid at distance r along d */
function ring(p: string, d: Vec3, r: number): Pos {
  const [u, a, b] = basis(d, [0, 1, 0]);
  const c = vfrom(O, u, r);
  const o: Pos = {};
  N5.forEach((k) => {
    const e = vadd(vmul(a, Math.cos(72 * k * D2R)), vmul(b, Math.sin(72 * k * D2R)));
    o[`${p}${k}`] = vfrom(c, e, 1.205);
    o[`${p}${k}h`] = vfrom(c, e, 2.285);
  });
  return o;
}
const W = 67.5 * D2R;
const REST: Pos = { Lu: O, ...ring('P', [-Math.cos(W), 0, Math.sin(W)], 2.3), ...ring('Q', [-Math.cos(W), 0, -Math.sin(W)], 2.3) };
const xy = (t: number, r: number): Vec3 => [r * Math.cos(t * D2R), r * Math.sin(t * D2R), 0];
/** the three hydrogens of carbon k at C, pointing along ax; one of them in the xy plane on the side of `h` */
const me = (k: string, C: Vec3, ax: Vec3, h: Vec3): Pos => ({ [`C${k}`]: C, ...Object.fromEntries(tet3(ax, h).map((d, i) => [`H${k}${'abc'[i]}`, vfrom(C, d, 1.09)])) });
const mir = (v: Vec3): Vec3 => [v[0], -v[1], v[2]];
/** mirror image with the two carbons exchanged (b and c too: a mirror reverses the sense of the three hydrogens) */
const PAIR: Record<string, string> = { C1: 'C2', H1a: 'H2a', H1b: 'H2c', H1c: 'H2b' };
const BACK = Object.fromEntries(Object.entries(PAIR).map(([a, b]) => [b, a]));
const swap = (p: Pos): Pos => Object.fromEntries(Object.entries(p).map(([k, v]) => [PAIR[k] ?? BACK[k] ?? k, mir(v)]));

const m0 = xy(-38, 5.0);
const S0: Pos = { ...me('1', xy(14, 2.36), xy(14, 1), [0, 1, 0]), ...me('2', m0, vsub(m0, [3.2, -1.2, 0]), [0, -1, 0]), H: vfrom(m0, vsub([3.2, -1.2, 0], m0), 1.09) };
const m1 = xy(-31, 3.05);
const h1 = vfrom(m1, vsub([2.2, -0.2, 0], m1), 1.12);
const S1: Pos = { ...me('1', xy(38, 2.4), xy(36, 1), [-0.6, 1, 0]), ...me('2', m1, vsub(m1, h1), [-0.4, -1, 0]), H: h1 };
const cT: Vec3 = [2.2, 1.35, 0];
const hT: Vec3 = [2.25, 0, 0];
const axT = vmul(vadd(vnorm(vsub(O, cT)), vnorm(vsub(hT, cT))), -1);
const T: Pos = { ...me('1', cT, axT, [-0.7, 0.7, 0]), ...me('2', mir(cT), mir(axT), [-0.7, -0.7, 0]), H: hT };
const F: Pos[] = [S0, S1, T, swap(S1), swap(S0)].map((p) => ({ ...REST, ...p }));

const atoms: AtomDef[] = [
  { id: 'Lu', el: 'Lu' }, { id: 'C1', el: 'C' }, { id: 'C2', el: 'C', lab: '¹³C' }, { id: 'H', el: 'H' }, ...['1a', '1b', '1c', '2a', '2b', '2c'].map((h) => ({ id: 'H' + h, el: 'H', lab: '' })),
  ...['P', 'Q'].flatMap((p) => N5.flatMap((k) => [{ id: `${p}${k}`, el: 'C', lab: '' }, { id: `${p}${k}h`, el: 'H', lab: '' }])),
];
const bonds: BondDef[] = [
  { a: 'Lu', b: 'C1', o: 1, dative: 'C1' }, { a: 'Lu', b: 'C2', o: 0, dative: 'C2' }, { a: 'C2', b: 'H', o: 1 }, { a: 'C1', b: 'H', o: 0 },
  ...['1', '2'].flatMap((k) => ['a', 'b', 'c'].map((s) => ({ a: 'C' + k, b: `H${k}${s}`, o: 1 }))),
  ...['P', 'Q'].flatMap((p) => N5.flatMap((k) => [{ a: `${p}${k}`, b: `${p}${nx(k)}`, o: 1.5, ref: p === 'P' ? '@cp' : '@cq' }, { a: `${p}${k}`, b: `${p}${k}h`, o: 1 }])),
];
const links: LinkDef[] = [
  { id: 'cp', kind: 'eta', metal: 'Lu', atoms: N5.map((k) => `P${k}`), pairs: 3 }, { id: 'cq', kind: 'eta', metal: 'Lu', atoms: N5.map((k) => `Q${k}`), pairs: 3 },
  { id: 's2', kind: 'sigma', metal: 'Lu', atoms: ['H', 'C2'], pairs: 1, on: 0 }, { id: 's1', kind: 'sigma', metal: 'Lu', atoms: ['H', 'C1'], pairs: 1, on: 0 },
];
const e14: MetalState = { ox: 3, d: 0, ve: 14, unpaired: 0, why: 'Lu(III) 的 5d 轨道全空，两个 Cp* 又占满了周围的空间，配不进更多配体，所以只有 14 电子' };
const e16: MetalState = { ox: 3, d: 0, ve: 16, unpaired: 0, why: '甲烷的 C–H 键给出一对电子，14 + 2 = 16；Lu 没有 d 电子可以反馈，所以结合很弱' };
const q1 = { Lu: '3+', '@cp': '−', '@cq': '−', C1: '−' };
const q2 = { Lu: '3+', '@cp': '−', '@cq': '−', C2: '−' };
const orbitals: OrbitalDef[] = [
  { id: 'give', lobes: [{ between: ['C2', 'H'], w: 0.9, ph: 1 }, { at: 'Lu', dir: [0.93, -0.36, 0], len: 1.75, w: 1.15, ph: 1 }, { at: 'Lu', dir: [-0.93, 0.36, 0], len: 0.8, w: 0.6, ph: -1 }] },
  {
    id: 'four', lobes: [
      { at: 'H', shape: 's', dir: [1, 0, 0], w: 1.15, ph: 1 }, { at: 'C1', toward: 'H', len: 1.15, w: 0.8, ph: 1 }, { at: 'C2', toward: 'H', len: 1.15, w: 0.8, ph: 1 }, { at: 'C1', away: 'H', len: 0.5, w: 0.4, ph: -1 }, { at: 'C2', away: 'H', len: 0.5, w: 0.4, ph: -1 },
      { at: 'Lu', dir: [1, 0, 0], len: 1.7, w: 1.2, ph: 1 }, { at: 'Lu', dir: [-1, 0, 0], len: 0.75, w: 0.6, ph: -1 },
    ],
  },
];

const rx: Reaction = {
  id: 'sigma-metathesis',
  module: 'organometallic-steps',
  equation: '[Cp*₂LuCH₃] + ¹³CH₄ ⇌ [Cp*₂Lu¹³CH₃] + CH₄（图中 Cp* 画成 Cp）',
  netCharge: 0,
  view: { target: [1.4, 0, 0], dir: [0.2, 0.3, 0.93], dist: 14 },
  atoms, bonds, links, orbitals,
  centers: { cp: N5.map((k) => `P${k}`), cq: N5.map((k) => `Q${k}`) },
  lps: [],
  spectators: ['P', 'Q'].flatMap((p) => N5.flatMap((k) => [`${p}${k}`, `${p}${k}h`])),
  simplified: '两个 Cp*（C₅Me₅）都画成 Cp（C₅H₅），省去十个甲基。',
  truncated: Object.fromEntries(['P', 'Q'].flatMap((p) => N5.map((k) => [`${p}${k}h`, 'Cp* 上的甲基']))),
  arrows: [
    { id: 'a1', from: { bond: ['Lu', 'C1'] }, to: { atom: 'H' }, side: [1, 0.4, 0], bend: 0.7 },
    { id: 'a2', from: { bond: ['C2', 'H'] }, to: { atom: 'Lu' }, side: [-0.4, -1, 0], bend: 0.7 },
  ],
  keyframes: [
    {
      title: '起点：甲基配合物与甲烷', ep: 0, pos: F[0], q: q1, metals: { Lu: e14 }, orbs: ['give'],
      text: '两个 Cp* 环向后张开，右侧留出一个开口，Lu–CH₃ 键就在开口里。Lu 是 +3 价，没有 d 电子。外来的甲烷用 ¹³C 标记，这样才能看出碳有没有交换。',
      orb: 'Lu 在开口方向有能量较低的空轨道，甲烷 C–H 键的一对 σ 电子可以与它同相重叠。这是反应的起因：金属缺电子。',
    },
    {
      title: '甲烷的 C–H 键靠上来', ep: 0.25, pos: F[1], q: q1, metals: { Lu: e16 }, link: { s2: 1 }, arrows: ['a1', 'a2'], orbs: ['give'],
      text: 'C–H 键侧着靠近 Lu，形成很弱的 σ 配合物。它最多是一个很浅的能量低谷，图中没有单独画出。C–H 键被 Lu 拉走一些电子，H 变得更像质子。',
      orb: 'C–H 的 σ 电子给入 Lu 的空轨道。Lu 是 d⁰，没有电子反馈给 C–H 的 σ*，所以结合得弱，也不能靠反馈把 C–H 键拆开。',
    },
    {
      title: '过渡态：风筝形的四中心结构', ts: true, ep: 0.5, pos: F[2], q: { Lu: '3+', '@cp': '−', '@cq': '−', C1: 'δ−', C2: 'δ−', H: 'δ+' }, link: { s2: 0 },
      bonds: { 'Lu-C1': 0.5, 'Lu-C2': 0.5, 'C2-H': 0.5, 'C1-H': 0.5 }, arrows: ['a1', 'a2'], orbs: ['four'],
      text: 'Lu、两个碳和 H 在同一平面内，H 在两个碳中间，C···H···C 接近直线。旧键断开与新键形成同时进行，好像一个 H⁺ 在两个 CH₃⁻ 之间传递。Lu 始终是 +3 价。',
      orb: 'H 的 1s 轨道是球形的，没有方向，可以同时与两个碳的 sp³ 轨道同相重叠；Lu 的空轨道再从开口一侧稳定这些电子。如果中间换成碳，它的 sp³ 轨道只朝一个方向，不能同时照顾两边。',
    },
    {
      title: '新的甲基形成，甲烷还没离开', ep: 0.75, pos: F[3], q: q2, metals: { Lu: e16 }, link: { s1: 1 }, bonds: { 'Lu-C1': 0, 'Lu-C2': 1, 'C2-H': 0, 'C1-H': 1 },
      text: '标记的 ¹³C 成为 Lu 上的甲基；原来的甲基得到 H，变成甲烷，暂时还以 C–H 键挨着 Lu。',
    },
    {
      title: '终点：¹³C 进了配合物', ep: 1, pos: F[4], q: q2, metals: { Lu: e14 }, link: { s1: 0 },
      text: '普通甲烷离开。产物与反应物除了同位素以外完全相同，所以两边能量相等，反应可以来回进行。用 ¹³C 标记，就能在 NMR 上看到这种交换。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.28, type: 'R', label: 'Lu–CH₃' }, { id: 'TS', x: 0.5, E: 0.8, type: 'TS', label: '四中心‡' }, { id: 'P', x: 1, E: 0.28, type: 'P', label: 'Lu–¹³CH₃' }] },
  factors: [
    {
      id: 'd', label: '金属有没有 d 电子',
      options: [
        { label: 'd⁰（Lu、Sc）', text: '氧化加成要从金属拿走两个 d 电子。Lu(III) 一个也没有，氧化态不能再升高，所以只能走 σ 键复分解。' },
        { label: 'd⁸（如 Ir(I)）', jump: 'ch-activation', text: '富电子的低价金属可以把 C–H 键完全拆开，生成金属–氢和金属–碳两根键，氧化态升高 2。请看 C–H 键活化条目。d²–d¹⁰ 的金属两条路都可能，实验上常常难以区分。' },
      ],
    },
    {
      id: 's', label: '与 Lu–CH₃ 反应的键',
      options: [
        { label: 'CH₄', text: '反应物和产物等价，平衡常数约为 1（不计同位素的微小差别）。' },
        { label: '苯的 C–H', dE: { TS: -0.08, P: -0.16 }, text: '生成 Lu–C₆H₅ 和甲烷。sp² 碳的键更强，苯的 π 电子也能先靠近金属，所以比甲烷有利。钪的类似配合物 [Cp*₂ScCH₃] 与苯也这样反应。' },
        { label: 'H₂', dE: { TS: -0.2, P: -0.2 }, text: '生成 Lu–H 和甲烷。H₂ 的两端都是球形的 1s 轨道，四中心过渡态中的重叠更好，反应更容易。' },
      ],
    },
    {
      id: 'm', label: '四中心里正对金属的原子',
      options: [
        { label: 'H', text: '1s 轨道是球形的，可以同时与两边成键。' },
        { label: 'CH₃', dE: { TS: 0.3 }, text: '如果让碳站在中间，就会变成断 C–C 键或把甲基传给另一个碳。sp³ 轨道有方向，不能同时与两边良好重叠，能垒高得多，通常看不到。' },
      ],
    },
  ],
  caveats: [
    'Lu–C 键按离子法记账：电子对归碳，所以甲基标“−”。Cp 环的一个负电荷由五个碳平分，标在环的中心。绿色的线表示 η 配位，以及 C–H 键侧着与 Lu 的结合。',
    'σ 配合物只是按教科书的一般图示画出的弱结合，没有直接观察到（待核实）。',
    '[Cp*₂LuCH₃] 在固体和溶液中还会成为二聚体，图中只画参加反应的单体（待核实）。',
    '过渡态的键长按同类计算的典型值估计，没有对照原始数据（待核实）。能量图和轨道为定性示意。',
  ],
};
export default rx;
