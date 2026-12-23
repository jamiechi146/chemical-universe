import type { ArrowDef, AtomDef, BondDef, LinkDef, Lobe, LpDef, MetalState, OrbitalDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vadd, vcross, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { d4, hal3, type Pos } from '../helpers.ts';

/*
 * FeCl2 + 2 C5H5− → Fe(η5-C5H5)2 + 2 Cl−. Fe stays at the origin, the final axis is y, the rings slide along x.
 * Ring P (hydrogens Q) comes from above and displaces Cl1; ring R (hydrogens S) comes from below and displaces Cl2.
 * Each ring: η1 (Fe–C1 σ bond) → η3 (C5, C1, C2) → η5. For the second ring the slip is one step, with η3 as the transition state.
 * Lengths (Å): Fe–Cl 2.15–2.2, Fe–C(σ) 2.05, Fe–C(η5) 2.27 (high spin) and 2.05 (low spin, centroid 1.66), C–C 1.42.
 */
const FE: Vec3 = [0, 0, 0];
const R5 = 1.205;
const N5 = [1, 2, 3, 4, 5];
const nx = (k: number) => (k % 5) + 1;
interface Ring { c: Vec3; n: Vec3; e: Vec3; dip?: number }
/** ring with centre c, normal n (towards Fe) and carbon 1 along e; dip: bend of the H on carbon 1 away from Fe */
function ring(p: 'P' | 'R', { c, n, e, dip = 0 }: Ring): Pos {
  const u = vnorm(n);
  const a = vnorm(e);
  const b = vcross(u, a);
  const h = p === 'P' ? 'Q' : 'S';
  const o: Pos = {};
  N5.forEach((k) => {
    const d = vadd(vmul(a, Math.cos(72 * (k - 1) * D2R)), vmul(b, Math.sin(72 * (k - 1) * D2R)));
    const g = (k === 1 ? dip : 0) * D2R;
    o[p + k] = vfrom(c, d, R5);
    o[h + k] = vfrom(o[p + k], vadd(vmul(d, Math.cos(g)), vmul(u, -Math.sin(g))), 1.08);
  });
  return o;
}
/** η1 ring whose carbon 1 is at distance r on the y axis (up = 1) or below (−1), the ring displaced towards −s·x */
function eta1(up: 1 | -1, s: 1 | -1, r: number, dip: number, ang = 112): Ring {
  const c = -Math.cos(ang * D2R), q = Math.sin(ang * D2R);
  const e: Vec3 = [s * q, -up * c, 0];
  const n: Vec3 = [-s * c, -up * q, 0];
  return { c: vadd([0, up * r, 0], vmul(e, -R5)), n, e, dip };
}
const flat = (up: 1 | -1, s: 1 | -1, x: number, h: number, tilt = 0): Ring => ({ c: [-s * x, up * h, 0], n: [-s * Math.sin(tilt * D2R), -up * Math.cos(tilt * D2R), 0], e: [s * Math.cos(tilt * D2R), -up * Math.sin(tilt * D2R), 0] });
/** final position of the lower ring: turned by 36° so that the two rings are eclipsed */
const turned = (h: number): Ring => ({ c: [0, -h, 0], n: [0, 1, 0], e: [-Math.cos(36 * D2R), 0, Math.sin(36 * D2R)] });
const xy = (t: number, r: number): Vec3 => [r * Math.cos(t * D2R), r * Math.sin(t * D2R), 0];
const f = (p: Ring, r: Ring, cl1: Vec3, cl2: Vec3): Pos => ({ Fe: FE, ...ring('P', p), ...ring('R', r), Cl1: cl1, Cl2: cl2 });
const W: Ring = { c: [4.3, -4.0, 0], n: [-0.55, 0.83, 0], e: [-0.83, -0.55, 0] };
const W2: Ring = { c: [3.4, -3.8, 0], n: [-0.5, 0.86, 0], e: [-0.86, -0.5, 0] };
const F: Pos[] = [
  f(eta1(1, 1, 4.6, 0), W, xy(0, 2.15), xy(180, 2.15)),
  f(eta1(1, 1, 2.7, 20), W, xy(-22, 2.7), xy(208, 2.18)),
  f(eta1(1, 1, 2.05, 52), W, [5.4, 0.6, 0], xy(238, 2.2)),
  f(flat(1, 1, 0.95, 2.05, 14), W, [5.6, 0.9, 0], xy(236, 2.2)),
  f(flat(1, 1, 0.72, 2.12, 7), W, [5.6, 1.1, 0], xy(234, 2.2)),
  f(flat(1, 1, 0.35, 2.04, 3), W, [5.6, 1.2, 0], xy(232, 2.2)),
  f(flat(1, 1, 0, 1.93), W2, [5.6, 1.3, 0], xy(230, 2.2)),
  f(flat(1, 1, 0, 1.93), eta1(-1, -1, 2.75, 20), [5.6, 1.4, 0], xy(207, 2.75)),
  f(flat(1, 1, 0, 1.93), eta1(-1, -1, 2.1, 52), [5.6, 1.4, 0], [-5.2, -1.0, 0]),
  f(flat(1, 1, 0, 1.8), flat(-1, -1, 0.65, 1.92, 7), [5.6, 1.4, 0], [-5.4, -1.2, 0]),
  f(flat(1, 1, 0, 1.66), turned(1.66), [5.6, 1.4, 0], [-5.6, -1.4, 0]),
];

const atoms: AtomDef[] = [
  { id: 'Fe', el: 'Fe' }, { id: 'Cl1', el: 'Cl' }, { id: 'Cl2', el: 'Cl' },
  ...['P', 'R'].flatMap((p) => N5.map((k) => ({ id: p + k, el: 'C', lab: k === 1 ? 'C1' : '' }))), ...['Q', 'S'].flatMap((p) => N5.map((k) => ({ id: p + k, el: 'H', lab: '' }))),
];
const rb = (p: string, h: string, c: string): BondDef[] => [...N5.map((k) => ({ a: p + k, b: p + nx(k), o: 1.5, ref: c })), ...N5.map((k) => ({ a: p + k, b: h + k, o: 1 })), { a: 'Fe', b: `${p}1`, o: 0, dative: `${p}1` }];
const bonds: BondDef[] = [{ a: 'Fe', b: 'Cl1', o: 1, dative: 'Cl1' }, { a: 'Fe', b: 'Cl2', o: 1, dative: 'Cl2' }, ...rb('P', 'Q', '@cp1'), ...rb('R', 'S', '@cp2')];
const links: LinkDef[] = [
  { id: 'p3', kind: 'eta', metal: 'Fe', atoms: ['P5', 'P1', 'P2'], pairs: 2, on: 0 }, { id: 'p5', kind: 'eta', metal: 'Fe', atoms: N5.map((k) => `P${k}`), pairs: 3, on: 0 }, { id: 'r5', kind: 'eta', metal: 'Fe', atoms: N5.map((k) => `R${k}`), pairs: 3, on: 0 },
];
const lps: LpDef[] = [...hal3('Cl1', 'Fe'), ...hal3('Cl2', 'Fe'), { id: 'x1', atom: 'Cl1', toward: 'Fe', on: 0 }, { id: 'x2', atom: 'Cl2', toward: 'Fe', on: 0 }];
/** orders of the ring bonds C1–C2, C2–C3, C3–C4, C4–C5, C5–C1 */
const ord = (p: string, ...o: number[]) => Object.fromEntries(o.map((v, i) => [`${p}${i + 1}-${p}${nx(i + 1)}`, v]));
const DIENE = [1, 2, 1, 2, 1];
const ALLYL = [1.5, 1, 2, 1, 1.5];
const AROM = [1.5, 1.5, 1.5, 1.5, 1.5];

const hs = (ve: number, why: string): MetalState => ({ ox: 2, d: 6, ve, unpaired: 4, spin: 'high', why });
const few = '配体少、键又偏离子性，Fe(II) 还有好几个空轨道，保持高自旋';
const ls: MetalState = { ox: 2, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const q0 = { Fe: '2+', Cl1: '−', Cl2: '−' };

/** first ring: π orbital of the attacking carbon with an empty Fe orbital */
const sig = (id: string, c: string, d: Vec3): OrbitalDef => ({ id, lobes: [{ at: c, toward: 'Fe', len: 1.3, w: 0.85, ph: 1 }, { at: c, away: 'Fe', len: 0.9, w: 0.65, ph: -1 }, { at: 'Fe', dir: d, len: 1.4, w: 0.95, ph: 1 }] });
/** one-node π orbitals of both rings (amplitude ∝ x) with the d orbital in the xy plane; both rings eclipsed in the last frame */
const node1 = (p: string, up: 1 | -1): Lobe[] =>
  N5.flatMap((k) => {
    const x = p === 'P' ? Math.cos(72 * (k - 1) * D2R) : F[10][`R${k}`][0] / R5;
    const s = Math.sign(x) * up as 1 | -1;
    const g = 0.45 + 0.5 * Math.abs(x);
    const into: Vec3 = [0, -up, 0];
    return [{ at: p + k, dir: into, len: g, w: 0.62 * g + 0.12, ph: s }, { at: p + k, dir: vmul(into, -1), len: g, w: 0.62 * g + 0.12, ph: -s as 1 | -1 }];
  });
const orbitals: OrbitalDef[] = [
  sig('s1', 'P1', [0, 1, 0]), sig('s2', 'R1', [0, -1, 0]),
  { id: 'e1', lobes: [...d4('Fe', vnorm([1, 1, 0]), vnorm([-1, 1, 0]), 1, 1.3, 0.7), ...node1('P', 1), ...node1('R', -1)] },
];
const arrows: ArrowDef[] = [
  { id: 'p', from: { bond: ['P1', 'P2'] }, to: { atom: 'Fe' }, side: [1, 0, 0] }, { id: 'l1', from: { bond: ['Fe', 'Cl1'] }, to: { atom: 'Cl1' }, side: [0, 1, 0] },
  { id: 'h1', from: { bond: ['P4', 'P5'] }, to: { atom: 'Fe' }, side: [-1, 0, 0] }, { id: 'h2', from: { bond: ['P2', 'P3'] }, to: { bond: ['P3', 'P4'] }, side: [-1, 1, 0] },
  { id: 'h3', from: { bond: ['P3', 'P4'] }, to: { atom: 'Fe' }, side: [-1, 0, 0] },
  { id: 'r', from: { bond: ['R1', 'R2'] }, to: { atom: 'Fe' }, side: [1, 0, 0] }, { id: 'l2', from: { bond: ['Fe', 'Cl2'] }, to: { atom: 'Cl2' }, side: [0, 1, 0] },
  { id: 'k1', from: { bond: ['R4', 'R5'] }, to: { atom: 'Fe' }, side: [1, 0, 0] }, { id: 'k2', from: { bond: ['R2', 'R3'] }, to: { atom: 'Fe' }, side: [1, 0, 0] },
];

const rx: Reaction = {
  id: 'ferrocene-synthesis',
  module: 'organometallic-steps',
  equation: 'FeCl₂ + 2C₅H₅⁻ → Fe(η⁵-C₅H₅)₂ + 2Cl⁻',
  netCharge: -2,
  view: { target: [0.3, -0.1, 0], dir: [0.05, 0.45, 1], dist: 16 },
  atoms, bonds, links, lps, orbitals, arrows,
  centers: { cp1: N5.map((k) => `P${k}`), cp2: N5.map((k) => `R${k}`), al: ['P5', 'P1', 'P2'] },
  simplified: '没有画出溶剂（四氢呋喃）和 Na⁺。溶液中的 FeCl₂ 还结合着溶剂分子，也可能以氯桥相连；图中画成直线形的单个 FeCl₂。',
  keyframes: [
    {
      title: '反应物：FeCl₂ 与两个 C₅H₅⁻', ep: 0, pos: F[0], q: { ...q0, '@cp1': '−', '@cp2': '−' }, metals: { Fe: hs(10, few) }, arrows: ['p', 'l1'], orbs: ['s1'],
      text: '环戊二烯基负离子有 6 个 π 电子，是芳香的，负电荷由五个碳平分。Fe(II) 是 d⁶，这时是高自旋，有 4 个未成对电子。',
      orb: '环的 π 电子与 Fe 的空轨道同相重叠，电子由环流向 Fe。',
    },
    {
      title: '过渡态 1：第一个环取代 Cl⁻', ts: true, ep: 0.09, pos: F[1], q: { Fe: '2+', Cl1: 'δ−', Cl2: '−', P1: 'δ−' }, arrows: ['p', 'l1'], orbs: ['s1'],
      bonds: { 'Fe-P1': 0.5, 'Fe-Cl1': 0.5, ...ord('P', 1.25, 1.75, 1.25, 1.75, 1.25) }, lp: { x1: 0.5 },
      text: '环用一个碳接近 Fe，Cl⁻ 带着电子对离开。', orb: '重叠集中到一个碳上，开始形成 Fe–C σ 键。',
    },
    {
      title: 'η¹：只有一个碳与 Fe 相连', ep: 0.18, pos: F[2], q: { ...q0, P1: '−', '@cp2': '−' }, metals: { Fe: hs(10, few) }, arrows: ['h1', 'h2'],
      bonds: { 'Fe-P1': 1, 'Fe-Cl1': 0, ...ord('P', ...DIENE) }, lp: { x1: 1 },
      text: '环暂时失去芳香性，成了两个双键的二烯。这个环还有两对 π 电子没有用上，而 Fe 很缺电子。',
    },
    {
      title: '过渡态 2：环向 Fe 滑移', ts: true, ep: 0.27, pos: F[3], q: { Fe: '2+', Cl1: '−', Cl2: '−' }, arrows: ['h1', 'h2'],
      bonds: { 'Fe-P1': 0.5, ...ord('P', 1.25, 1.5, 1.5, 1.5, 1.25) }, link: { p3: 0.5 },
      text: '整个环在平面内滑动，邻近的两个碳也靠近 Fe。',
    },
    {
      title: 'η³：三个碳与 Fe 结合', ep: 0.36, pos: F[4], q: { ...q0, '@al': '−', '@cp2': '−' }, metals: { Fe: hs(12, few) }, arrows: ['h3'],
      bonds: { 'Fe-P1': 0, ...ord('P', ...ALLYL) }, link: { p3: 1 },
      text: '三个碳像烯丙基负离子一样给出两对电子，剩下一个孤立的双键。这一步是否真的停留，有争议：它可能只是滑移途中的一个位置。',
    },
    {
      title: '过渡态 3：继续滑向环的中心', ts: true, ep: 0.43, pos: F[5], q: { Fe: '2+', Cl1: '−', Cl2: '−' }, arrows: ['h3'], bonds: ord('P', 1.5, 1.25, 1.75, 1.25, 1.5), link: { p3: 0.5, p5: 0.5 },
      text: '最后一个双键也开始给电子，能垒很低。',
    },
    {
      title: 'η⁵：五个碳等同', ep: 0.52, pos: F[6], q: { ...q0, '@cp1': '−', '@cp2': '−' }, metals: { Fe: hs(14, '半夹心的中间体，还可以再接受两对电子；这样的物种通常由溶剂或膦补上空位') }, arrows: ['r', 'l2'], orbs: ['s2'], bonds: ord('P', ...AROM), link: { p3: 0, p5: 1 },
      text: 'Fe 到了环中心的正下方，环恢复芳香性，一共给出三对电子。Fe–C 键还比较长，因为高自旋的 Fe(II) 较大。第二个环从下方进攻。',
      orb: '第二个环的 π 电子与 Fe 下方的空轨道同相重叠。',
    },
    {
      title: '过渡态 4：第二个环取代 Cl⁻', ts: true, ep: 0.64, pos: F[7], q: { Fe: '2+', Cl1: '−', Cl2: 'δ−', '@cp1': '−', R1: 'δ−' }, arrows: ['r', 'l2'], orbs: ['s2'],
      bonds: { 'Fe-R1': 0.5, 'Fe-Cl2': 0.5, ...ord('R', 1.25, 1.75, 1.25, 1.75, 1.25) }, lp: { x2: 0.5 }, text: '过程与第一个环相同。', orb: 'Fe–C σ 键形成，Cl⁻ 带走 Fe–Cl 键的电子对。',
    },
    {
      title: '一个 η⁵ 环，一个 η¹ 环', ep: 0.74, pos: F[8], q: { ...q0, '@cp1': '−', R1: '−' }, metals: { Fe: hs(14, '第二个环只给出一对电子，还差四个电子') }, arrows: ['k1', 'k2'],
      bonds: { 'Fe-R1': 1, 'Fe-Cl2': 0, ...ord('R', ...DIENE) }, lp: { x2: 1 },
      text: '还差四个电子，正好是下面这个环没有用上的两对 π 电子。',
    },
    {
      title: '过渡态 5：第二个环滑移，自旋改变', ts: true, ep: 0.85, pos: F[9], q: { Fe: '2+', Cl1: '−', Cl2: '−', '@cp1': '−' }, arrows: ['k1', 'k2'],
      bonds: { 'Fe-R1': 0.5, ...ord('R', 1.25, 1.75, 1.25, 1.75, 1.25) }, link: { r5: 0.5 },
      text: '仍然是 η¹→η³→η⁵，这里合成一步。电子对越来越多，有两个 d 轨道被推得很高，电子留在里面不合算，于是全部挤进较低的三个 d 轨道配对：高自旋变成低自旋。',
    },
    {
      title: '产物：二茂铁', ep: 1, pos: F[10], q: { ...q0, '@cp1': '−', '@cp2': '−' }, metals: { Fe: ls }, orbs: ['e1'], bonds: { 'Fe-R1': 0, ...ord('R', ...AROM) }, link: { r5: 1 },
      text: '两个环各给三对电子，加上 d⁶，正好 18 电子。成键和非键轨道恰好填满，反键轨道全空，所以它稳定、反磁性。反键电子没有了，两个环都向 Fe 靠近。图中两个环是重叠式。',
      orb: '每个环有一对只含一个节面的 π 轨道，对称性正好与 Fe 的两个 d 轨道相同，图中是其中之一：左右两半相位相反，处处同相重叠，这是夹心结构中最重要的成键作用。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.78, type: 'R', label: 'FeCl₂ + 2Cp⁻' }, { id: 'TS1', x: 0.09, E: 0.9, type: 'TS', label: '取代 1‡' }, { id: 'I1', x: 0.18, E: 0.66, type: 'I', label: 'η¹' }, { id: 'TS2', x: 0.27, E: 0.73, type: 'TS', label: '滑移‡' }, { id: 'I2', x: 0.36, E: 0.61, type: 'I', label: 'η³' },
      { id: 'TS3', x: 0.43, E: 0.66, type: 'TS', label: '滑移‡' }, { id: 'I3', x: 0.52, E: 0.48, type: 'I', label: 'η⁵' }, { id: 'TS4', x: 0.64, E: 0.62, type: 'TS', label: '取代 2‡' }, { id: 'I4', x: 0.74, E: 0.4, type: 'I', label: 'η⁵, η¹' }, { id: 'TS5', x: 0.85, E: 0.48, type: 'TS', label: '滑移，自旋改变‡' }, { id: 'P', x: 1, E: 0.08, type: 'P', label: '二茂铁' },
    ],
  },
  factors: [
    {
      id: 'm', label: '金属',
      options: [
        { label: 'Fe²⁺（d⁶）', text: '产物正好 18 电子，是第一过渡系的茂金属中最稳定的一个。' },
        { label: 'Co²⁺（d⁷）', dE: { P: 0.2 }, text: '同样得到夹心结构，但有 19 个电子，多出的一个在反键轨道里，所以 Cp₂Co 有顺磁性，很容易失去这个电子，变成 18 电子的 [Cp₂Co]⁺。' },
        { label: 'Ni²⁺（d⁸）', dE: { P: 0.26 }, text: '20 个电子，两个在反键轨道里，顺磁性，也活泼得多。' },
        { label: 'Mn²⁺（d⁵）', dE: { P: 0.3 }, text: 'Cp₂Mn 是高自旋 d⁵，键以离子性为主，非常活泼。换成给电子更强的 Cp* 以后变成低自旋，稳定得多。这说明自旋状态很重要。' },
      ],
    },
    {
      id: 's', label: '产物的自旋状态',
      options: [
        { label: '低自旋（实际）', text: '两个环的场足够强，6 个 d 电子全部配对，Fe–C 键短。' },
        { label: '假如仍是高自旋', dE: { P: 0.28 }, text: '会有两个电子占据反键的 d 轨道，Fe–C 键变长变弱，能量高得多。二茂铁不取这种状态。' },
      ],
    },
    {
      id: 'b', label: '环的来源',
      options: [
        { label: 'C₅H₅⁻（NaCp）', text: '环戊二烯先用强碱去质子。得到的负离子已经有 6 个 π 电子，可以直接配位。' },
        { label: '中性的 C₅H₆', dE: { R: -0.5 }, text: '没有碱时，环戊二烯只是普通的二烯，中间有一个 sp³ 碳，不能作为 Cp⁻ 配位。先失去质子才能反应。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：η¹→η³→η⁵ 的滑移顺序由已知的 η¹、η³、η⁵ 配合物类推，这个反应很快，没有直接观察到各个中间体。η³-Cp 的稳定例子很少，图中的 η³ 可能不是真正的中间体（待核实）。',
    '自旋在哪一步改变没有实验依据，图中放在第二个环滑移的时候（待核实）。中间各帧的“高自旋”是按弱场推断的。',
    '从环指向 Fe 的弯箭头，起点画在一根 C–C 键上，只代表整个 π 体系中的一对电子。',
    '气相和低温下，二茂铁的两个环是重叠式；转动的能垒很小，室温下在不停转动。',
    '能量图和轨道为定性示意，键长取典型值。',
  ],
};
export default rx;
