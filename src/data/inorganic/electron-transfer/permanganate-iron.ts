import type { LpDef, LpMode, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { tet3, vadd, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { bound, d4, ligAtoms, ligBonds, ligIds, protonArrows, protonOrbs, type Pos } from '../helpers.ts';

/*
 * First one-electron step of MnO4− + 5 Fe2+ + 8 H+ → Mn2+ + 5 Fe3+ + 4 H2O:
 *   1  [Fe(H2O)6]2+ → MnO4− (outer sphere, through the hydrogen bond A6–H···O1)   → Fe(III) + MnO4 2−
 *   2  H3O+ gives a proton to MnO4 2−                                                → HMnO4−
 * Mn–O bonds are drawn as covalent Lewis bonds (three Mn=O and one Mn–O− in MnO4−), so that Mn(VII) = 7 shared pairs.
 * Fe–O bonds are dative. Lengths (Å): Fe(II)–O 2.12, Fe(III)–O 2.00, Mn–O 1.61 (VII), 1.66 (VI), Mn–OH 1.78.
 */
const q = Math.SQRT1_2;
const EQ: Vec3[] = [[0, q, q], [0, q, -q], [0, -q, -q], [0, -q, q]];
const X: Vec3 = [1, 0, 0];
const LA = ['A1', 'A2', 'A3', 'A4', 'A5'];
const D1: Vec3 = vnorm([-0.85, 0.53, 0]);
const [DO2, DO3, DO4] = (() => {
  const t = tet3(vmul(D1, -1), [-0.22, -0.98, 0]);
  return t[1][2] < t[2][2] ? [t[0], t[1], t[2]] : [t[0], t[2], t[1]];
})();
const B: Vec3 = vnorm([0.9, -0.35, 0.2]); // O4 → proton
interface G { fe: number; mn: Vec3; m1: number; m4: number; w: number; h: number }
const f = (g: G): Pos => {
  const Fe: Vec3 = [-3.3, 0, 0];
  const p: Pos = { Fe, Mn: g.mn, O1: vfrom(g.mn, D1, g.m1), O2: vfrom(g.mn, DO2, g.m1), O3: vfrom(g.mn, DO3, g.m1), O4: vfrom(g.mn, DO4, g.m4), ...bound('A6', 'H2O', Fe, X, g.fe) };
  EQ.forEach((d, i) => Object.assign(p, bound(LA[i], 'H2O', Fe, d, g.fe, 90)));
  Object.assign(p, bound('A5', 'H2O', Fe, [-1, 0, 0], g.fe));
  const W = vfrom(p.O4, B, g.w);
  const t = tet3(B, [0, 1, 0], 20);
  return { ...p, W, Hc: vfrom(p.O4, B, g.h), Wa: vfrom(W, t[0], 0.98), Wb: vfrom(W, t[1], 0.98) };
};
/** Mn such that O1 accepts the hydrogen bond of A6 (O···O = d) */
const near = (fe: number, d: number, m1: number): Vec3 => vsub(vfrom([-3.3 + fe, 0, 0], [0.61, 0.79, 0], d), vmul(D1, m1));
const F: Pos[] = [
  f({ fe: 2.12, mn: vadd(near(2.12, 2.75, 1.61), [1.5, 0.6, 0]), m1: 1.61, m4: 1.61, w: 3.6, h: 2.6 }),
  f({ fe: 2.12, mn: near(2.12, 2.75, 1.61), m1: 1.61, m4: 1.61, w: 3.6, h: 2.6 }),
  f({ fe: 2.06, mn: near(2.06, 2.68, 1.62), m1: 1.62, m4: 1.64, w: 3.4, h: 2.4 }),
  f({ fe: 2.0, mn: near(2.0, 2.65, 1.65), m1: 1.65, m4: 1.67, w: 2.6, h: 1.58 }),
  f({ fe: 2.0, mn: near(2.0, 2.7, 1.64), m1: 1.64, m4: 1.72, w: 2.42, h: 1.2 }),
  f({ fe: 2.0, mn: vadd(near(2.0, 2.75, 1.63), [1.2, 0.5, 0]), m1: 1.63, m4: 1.78, w: 3.0, h: 0.97 }),
];
const S1 = vnorm(vadd(D1, DO2)); // twofold axes of the tetrahedron: lobes of the e orbitals
const S2 = vnorm(vadd(D1, DO3));

const fe2: MetalState = { ox: 2, d: 6, ve: 18, unpaired: 4, spin: 'high' };
const fe3: MetalState = { ox: 3, d: 5, ve: 17, unpaired: 5, spin: 'high', why: '弱场的水配合物，高自旋 d⁵；经典配合物不受 18 电子规则约束' };
const mn7: MetalState = { ox: 7, d: 0, ve: 14, unpaired: 0, why: '四面体含氧酸根，按 7 对共用电子计；d⁰，靠 O 的 π 给予稳定，不受 18 电子规则约束' };
const mn6: MetalState = { ox: 6, d: 1, ve: 13, unpaired: 1, why: '四面体含氧酸根，d¹，不受 18 电子规则约束' };
const oxo = (o: string): LpDef[] => [0, 180].map((az, i) => ({ id: `${o}${'ab'[i]}`, atom: o, away: 'Mn', ang: 60, az, hint: [0, 1, 0.4] as Vec3 }));
const oat: Record<string, LpMode> = Object.fromEntries([0, 120, 240].map((az, i) => [`O1${'abc'[i]}`, { away: 'Mn', ang: 70.5, az, hint: [-0.5, -0.85, 0] as Vec3 }]));

const rx: Reaction = {
  id: 'permanganate-iron',
  module: 'electron-transfer',
  equation: 'MnO₄⁻ + Fe²⁺ + H₃O⁺ → HMnO₄⁻ + Fe³⁺ + H₂O（第一次电子转移；总：MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O）',
  netCharge: 2,
  view: { target: [0.3, 0.5, 0], dir: [0.1, 0.2, 1], dist: 15 },
  atoms: [
    { id: 'Fe', el: 'Fe' }, { id: 'Mn', el: 'Mn' }, { id: 'O1', el: 'O' }, { id: 'O2', el: 'O' }, { id: 'O3', el: 'O' }, { id: 'O4', el: 'O' },
    ...ligAtoms('A6', 'H2O'), { id: 'W', el: 'O' }, { id: 'Wa', el: 'H' }, { id: 'Wb', el: 'H' }, { id: 'Hc', el: 'H' }, ...LA.flatMap((n) => ligAtoms(n, 'H2O')),
  ],
  bonds: [
    { a: 'Mn', b: 'O1', o: 1 }, { a: 'Mn', b: 'O2', o: 2 }, { a: 'Mn', b: 'O3', o: 2 }, { a: 'Mn', b: 'O4', o: 2 },
    { a: 'W', b: 'Wa', o: 1 }, { a: 'W', b: 'Wb', o: 1 }, { a: 'W', b: 'Hc', o: 1 }, { a: 'O4', b: 'Hc', o: 0 },
    ...['A6', ...LA].flatMap((n) => [{ a: 'Fe', b: n, o: 1, dative: n }, ...ligBonds(n, 'H2O')]),
  ],
  lps: [
    ...Object.entries(oat).map(([id, m]) => ({ id, atom: 'O1', ...m }) as LpDef), ...oxo('O2'), ...oxo('O3'),
    { id: 'p1', atom: 'O4', tet: ['Mn', 'Hc'], k: 0 }, { id: 'p2', atom: 'O4', tet: ['Mn', 'Hc'], k: 1 }, { id: 'p3', atom: 'O4', toward: 'Hc', on: 0 },
    { id: 'w1', atom: 'W', opp: ['Wa', 'Wb', 'Hc'] }, { id: 'w2', atom: 'W', toward: 'Hc', on: 0 },
    ...['A6', ...LA].map((o) => ({ id: `l${o}`, atom: o, tet: [`${o}a`, `${o}b`] as [string, string], k: 1 as const })),
    { id: 'e', atom: 'Fe', e: 1, dir: [0.71, 0.71, 0] }, { id: 'm', atom: 'Mn', e: 1, dir: S1, on: 0 },
  ],
  spectators: LA.flatMap((n) => ligIds(n, 'H2O')),
  simplified: '只画 MnO₄⁻ 得到第一个电子和第一个质子的过程。后面还要再接受 4 个电子和 7 个质子，涉及 Mn(VI)、Mn(V)、Mn(IV)、Mn(III) 等中间价态，图中没有画。',
  fields: [{ metal: 'Fe', z: 'A6', x: 'A1', ligands: ['A6', ...LA].map((a) => ({ a, s: 0.8, p: 0.12, r0: 2.0 })) }],
  orbitals: [
    { id: 'et', lobes: [...d4('Fe', [q, q, 0], [-q, q, 0], 1, 1.2, 0.7), ...d4('Mn', S1, S2, 1, 1.15, 0.7)] },
    { id: 'pt', lobes: protonOrbs('W', 'Hc', 'O4', 0.9), nodes: [{ between: ['W', 'Hc'], r: 0.5 }] },
  ],
  arrows: [
    { id: 'et', from: { lp: 'e' }, to: { atom: 'Mn' }, side: [0, 1, 0], bend: 1.1, half: true }, { id: 'pi', from: { bond: ['Mn', 'O4'] }, to: { atom: 'O4' }, side: [0, 1, 0] },
    ...protonArrows('W', 'Hc', 'O4', 'p3'),
  ],
  keyframes: [
    {
      title: '反应物：MnO₄⁻、[Fe(H₂O)₆]²⁺ 与 H₃O⁺', ep: 0, pos: F[0], q: { Fe: '2+', O1: '−', W: '+' }, radicals: ['Fe'], metals: { Fe: fe2, Mn: mn7 },
      text: 'MnO₄⁻ 中 Mn 是 +7 价，d⁰，没有 d 电子。它的紫色来自光把 O 上的电子激发到 Mn 上。四条 Mn–O 键其实一样长，图中只画一个共振式。Fe²⁺ 是高自旋 d⁶。',
    },
    {
      title: '相遇：配位水与 MnO₄⁻ 形成氢键', ep: 0.16, pos: F[1], q: { Fe: '2+', O1: '−', W: '+' }, radicals: ['Fe'], metals: { Fe: fe2, Mn: mn7 }, arrows: ['et', 'pi'], orbs: ['et'],
      text: '一正一负两个离子互相吸引，配位水的 O–H 对着 MnO₄⁻ 的 O。Fe 和 Mn 没有共用配体，电子要隔着这道氢键过去。',
      orb: '高自旋 d⁶ 的第六个 d 电子在 Fe 的 t₂g 轨道里，与别的电子配对，能量较高，最先失去。MnO₄⁻ 的 LUMO 是一组以 Mn 的 e 轨道为主的 π* 轨道，能量低，正好接受它。',
    },
    {
      title: '过渡态 1：电子从 Fe 转到 Mn（决速步）', ts: true, ep: 0.36, pos: F[2], q: { Fe: 'δ+', O1: '−', O4: 'δ−', W: '+' }, arrows: ['et', 'pi'], orbs: ['et'], bonds: { 'Mn-O4': 1.5 }, lp: { e: 0.5, m: 0.5, p3: 0.5 },
      text: 'Fe–O 键先缩短，Mn–O 键先伸长，两边能量相等时，电子转移。', orb: '电子进入 Mn–O 的 π* 轨道，Mn–O 之间的 π 键减弱，这对电子退回 O 上。',
    },
    {
      title: '[Fe(H₂O)₆]³⁺ 与 MnO₄²⁻', ep: 0.58, pos: F[3], q: { Fe: '3+', O1: '−', O4: '−', W: '+' }, radicals: ['Mn'], metals: { Fe: fe3, Mn: mn6 }, arrows: ['O4Hc', 'WHc'], orbs: ['pt'], bonds: { 'Mn-O4': 1 }, lp: { e: 0, m: 1, p3: 1 },
      text: 'MnO₄²⁻（锰酸根，绿色）中 Mn 是 +6 价，d¹。负电荷增加，O 的碱性变强，马上从 H₃O⁺ 得到质子。', orb: 'O 的孤对电子与 H₃O⁺ 中 O–H 的 σ* 同相重叠。',
    },
    {
      title: '过渡态 2：质子转移', ts: true, ep: 0.76, pos: F[4], q: { Fe: '3+', O1: '−', O4: 'δ−', W: 'δ+' }, arrows: ['O4Hc', 'WHc'], orbs: ['pt'], bonds: { 'O4-Hc': 0.5, 'W-Hc': 0.5 }, lp: { p3: 0.5, w2: 0.5 },
      text: '质子转移非常快。酸性越强，这一步越有利，前面的电子转移也就更不容易倒退。', orb: 'O–H 的电子对留给水。',
    },
    {
      title: '第一步的产物：HMnO₄⁻、Fe³⁺ 与 H₂O', ep: 1, pos: F[5], q: { Fe: '3+', O1: '−' }, radicals: ['Mn'], metals: { Fe: fe3, Mn: mn6 }, bonds: { 'O4-Hc': 1, 'W-Hc': 0 }, lp: { p3: 0, w2: 1 },
      text: 'Mn(VI) 在酸中不稳定，很快继续得电子：与另外 4 个 Fe²⁺ 反应，O 逐个得到质子变成水离开，最后得到几乎无色的 Mn²⁺。滴定时多出的一滴 MnO₄⁻ 使溶液变成浅粉色，就到了终点。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.5, type: 'R', label: 'MnO₄⁻ + Fe²⁺' }, { id: 'TS1', x: 0.36, E: 0.78, type: 'TS', label: '电子转移‡' }, { id: 'I', x: 0.58, E: 0.57, type: 'I', label: 'MnO₄²⁻ + Fe³⁺' },
      { id: 'TS2', x: 0.76, E: 0.62, type: 'TS', label: '质子转移‡' }, { id: 'P', x: 1, E: 0.38, type: 'P', label: 'HMnO₄⁻ + Fe³⁺' },
    ],
  },
  factors: [
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: '强酸性', text: 'O 能得到足够的质子，以水的形式离开，Mn 一直还原到 Mn²⁺，每个 MnO₄⁻ 得到 5 个电子。' },
        { label: '中性、弱碱性', dE: { TS2: 0.08, P: 0.15 }, text: '质子不够，还原停在 MnO₂（棕色沉淀），每个 MnO₄⁻ 只得到 3 个电子。所以滴定 Fe²⁺ 必须在强酸中进行。' },
        { label: '强碱性', dE: { TS2: 0.3, P: 0.3 }, text: 'MnO₄²⁻ 没有质子可得，反而能稳定存在，MnO₄⁻ 只得到 1 个电子。Fe²⁺ 在碱中先沉淀，不能用来滴定。' },
      ],
    },
    {
      id: 'acid', label: '用哪种酸',
      options: [
        { label: '稀 H₂SO₄', text: 'SO₄²⁻ 不会被 MnO₄⁻ 氧化，是滴定的标准条件。' },
        { label: '盐酸', text: 'MnO₄⁻ 会把一部分 Cl⁻ 氧化成 Cl₂，Fe²⁺ 的存在还会诱导这个反应，消耗的 MnO₄⁻ 偏多，结果偏高。' },
        { label: '再加 H₃PO₄', dE: { P: -0.08 }, text: '磷酸根与 Fe³⁺ 结合成无色配合物，Fe²⁺ 更容易被氧化，也去掉了 Fe³⁺ 的黄色，终点更清楚。' },
      ],
    },
    {
      id: 'red', label: '还原剂',
      options: [
        { label: 'Fe²⁺', text: '一次给一个电子，常温下很快。' },
        { label: 'H₂C₂O₄', dE: { TS1: 0.14 }, jump: 'permanganate-oxalate', text: '开始时很慢，需要加热；生成 Mn²⁺ 以后反应自己加快（自催化）。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：第一次电子转移按外层机理画。也可能是 MnO₄⁻ 的 O 直接配位到 Fe 上（内层），或者电子和质子一起转移；没有读到原始论文全文（待核实）。',
    'Mn(VI) 以后各中间价态的去向（与 Fe²⁺ 反应，还是互相歧化）没有定论。',
    '能量图只包括第一步。第一步本身几乎不放热，整个反应的能量主要来自后面几步。',
    '圆点只画出要转移的那个电子；Fe 的全部 d 电子见“金属与 d 轨道”图。键长取典型值，轨道为定性示意。',
  ],
};
export default rx;
