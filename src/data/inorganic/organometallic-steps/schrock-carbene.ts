import type { AtomDef, BondDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, tet3, vadd, vcross, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { d4, hal3, halSpec, type Pos } from '../helpers.ts';

/*
 * Np = CH2CMe3. [TaClNp4] + LiNp → [TaNp5] + LiCl;  [TaNp5] → [Ta(=CHCMe3)Np3] + CMe4 (α-H abstraction).
 * Ta at the origin. Ca (+x) becomes the alkylidene, Cb (+y) takes its hydrogen Ha and leaves as neopentane; Hb stays on Ca.
 * The other three neopentyls (S1–S3) are cut down to CH3.
 * Bookkeeping: Ta–Ca is written as an ordinary covalent bond from the start, because it becomes the Ta=C double bond; all other Ta–C
 * and Ta–Cl bonds are dative (ionic counting). Ta is d0, +5 throughout.
 * Lengths (Å): Ta–C 2.17, Ta=C 1.96, Ta–Cl 2.36, C···H 1.39 in the four-centre transition state, Ta···Hb 2.2 (agostic) in the product.
 */
const TA: Vec3 = [0, 0, 0];
const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
/** CMe3 on C: Q along d, three methyls (ids <k>Q, <k>M1…) turned by `turn`° from hint */
function tbu(k: string, C: Vec3, d: Vec3, hint: Vec3, turn: number): Pos {
  const Q = vfrom(C, d, 1.54);
  const o: Pos = { [`${k}Q`]: Q };
  tet3(d, hint, turn).forEach((e, i) => {
    const M = vfrom(Q, e, 1.54);
    o[`${k}M${i + 1}`] = M;
    tet3(e, vmul(d, -1)).forEach((h, j) => (o[`${k}M${i + 1}${'abc'[j]}`] = vfrom(M, h, 1.09)));
  });
  return o;
}
const me = (k: string, C: Vec3): Pos => ({ [k]: C, ...Object.fromEntries(tet3(C, [0, 1, 0.3], 60).map((d, i) => [k + 'abc'[i], vfrom(C, d, 1.09)])) });
const rot = (d: number): Vec3 => [Math.cos(d * D2R), Math.sin(d * D2R), 0];
/** CbHH'(CMe3): the free direction (towards Ta or towards Ha) is -u; the tert-butyl group lies near `hint` (+ az°), leaning away by `open` */
function np(C: Vec3, u: Vec3, hint: Vec3, az = 0, turn = 40, open = 0.25): Pos {
  const [q0, a, b] = tet3(u, hint, az);
  const q = vnorm(vadd(q0, vmul(u, open)));
  return { Cb: C, Hc: vfrom(C, a, 1.1), Hd: vfrom(C, b, 1.1), ...tbu('b', C, q, u, turn) };
}
/** Ca with its groups given by directions */
const ca = (C: Vec3, q: Vec3, a: Vec3 | null, b: Vec3, turn: number): Pos => ({ Ca: C, ...(a ? { Ha: a } : {}), Hb: vfrom(C, b, 1.12), ...tbu('a', C, q, X, turn) });
const spec = (s1: Vec3, s2: Vec3, s3: Vec3): Pos => ({ ...me('S1', vfrom(TA, s1, 2.17)), ...me('S2', vfrom(TA, s2, 2.17)), ...me('S3', vfrom(TA, s3, 2.17)) });

const CA0: Vec3 = [2.17, 0, 0];
const HA0: Vec3 = vfrom(CA0, [0.33, 0.94, 0], 1.1);
const Q0: Vec3 = vnorm([0.66, -0.38, -0.65]);
const B0: Vec3 = vnorm([0.3, -0.36, 0.88]);
const start = ca(CA0, Q0, HA0, B0, 90);
/* four-centre transition state in the xy plane */
const CA2 = vmul(rot(4), 2.1);
const CB2 = vmul(rot(79), 2.45);
const HA2 = vfrom(vmul(vadd(CA2, CB2), 0.5), [0.7, 0.72, 0], 0.08);
/* product: Ta=C along x, alkylidene plane turned about x so that Hb points up and forward */
const PH = 50 * D2R;
const N0: Vec3 = [0, Math.sin(PH), Math.cos(PH)];
const CA3: Vec3 = [1.96, 0, 0];
const Q3 = vadd(vmul(X, Math.cos(17 * D2R)), vmul(N0, -Math.sin(17 * D2R)));
const B3 = vadd(vmul(X, -Math.cos(84 * D2R)), vmul(N0, Math.sin(84 * D2R)));
const PI: Vec3 = vcross(X, N0); // direction of the π bond
const S0: [Vec3, Vec3, Vec3] = [[0, -1, 0], [-0.5, -0.02, 0.87], [-0.5, -0.02, -0.87]];
const S3: [Vec3, Vec3, Vec3] = [[-0.36, -0.93, 0], [-0.36, 0.47, 0.81], [-0.36, 0.47, -0.81]];
const mid = (t: number) => S0.map((v, i) => vnorm(vadd(vmul(v, 1 - t), vmul(S3[i], t)))) as [Vec3, Vec3, Vec3];

const licl = (Li: Vec3, Cl: Vec3): Pos => ({ Li, Cl });
const FREE: Vec3 = [0.55, 5.0, 0.3];
const HAX = vnorm([0.75, -0.66, 0]);
const F: Pos[] = [
  { Ta: TA, ...start, ...spec(...S0), ...np([1.5, 4.45, 0.5], vnorm([0.93, 0.1, -0.33]), [0.8, 0.3, -1], 45, 15), ...licl([-0.45, 4.6, 1.2], [-0.28, 2.34, 0]) },
  { Ta: TA, ...start, ...spec(...S0), ...np([1.32, 2.72, 0], vnorm([0.82, 0.48, -0.32]), [0.5, 0.3, -1], 60, 25), ...licl([-0.35, 3.75, 1.15], [-1.65, 2.1, 0.35]) },
  { Ta: TA, ...start, ...spec(...S0), ...np([0, 2.2, 0], Y, [0.25, 0, -1], 13, 130), ...licl([-2.7, 4.7, 1.6], [-4.1, 3.2, 1.9]) },
  { Ta: TA, ...ca(CA2, vnorm([0.75, -0.28, -0.6]), HA2, vnorm([0.42, -0.2, 0.88]), 60), ...spec(...mid(0.4)), ...np(CB2, vnorm(vadd(vmul(vnorm(CB2), 0.5), vmul(vnorm(vsub(CB2, HA2)), 0.5))), [0.2, 0.2, -1], 0, 170), ...licl([-4.2, 4.6, 1.8], [-5.4, 3.0, 2.0]) },
  { Ta: TA, ...ca(CA3, Q3, vfrom(FREE, HAX, 1.09), B3, 60), ...spec(...S3), ...np(FREE, vmul(HAX, -1), [0.1, 0.4, -1], 0, 200, 0), ...licl([-4.6, 4.6, 1.9], [-5.8, 3.0, 2.1]) },
];

const tA = (k: string): AtomDef[] => [{ id: `${k}Q`, el: 'C' }, ...[1, 2, 3].flatMap((i) => [{ id: `${k}M${i}`, el: 'C' }, ...['a', 'b', 'c'].map((h) => ({ id: `${k}M${i}${h}`, el: 'H' }))])];
const tB = (k: string): BondDef[] => [1, 2, 3].flatMap((i) => [{ a: `${k}Q`, b: `${k}M${i}`, o: 1 }, ...['a', 'b', 'c'].map((h) => ({ a: `${k}M${i}`, b: `${k}M${i}${h}`, o: 1 }))]);
const SP = ['S1', 'S2', 'S3'];
const atoms: AtomDef[] = [
  { id: 'Ta', el: 'Ta' }, { id: 'Ca', el: 'C', lab: 'Cᵅ' }, { id: 'Ha', el: 'H' }, { id: 'Hb', el: 'H' }, { id: 'Cb', el: 'C' }, { id: 'Hc', el: 'H' }, { id: 'Hd', el: 'H' }, ...tA('a'), ...tA('b'),
  ...SP.flatMap((s) => [{ id: s, el: 'C' }, ...['a', 'b', 'c'].map((h) => ({ id: s + h, el: 'H' }))]), { id: 'Li', el: 'Li' }, { id: 'Cl', el: 'Cl' },
];
const bonds: BondDef[] = [
  { a: 'Ta', b: 'Ca', o: 1 }, { a: 'Ca', b: 'Ha', o: 1 }, { a: 'Ca', b: 'Hb', o: 1 }, { a: 'Ca', b: 'aQ', o: 1 }, ...tB('a'), { a: 'Ta', b: 'Cb', o: 0, dative: 'Cb' }, { a: 'Li', b: 'Cb', o: 1, dative: 'Cb' }, { a: 'Cb', b: 'Ha', o: 0 },
  { a: 'Cb', b: 'Hc', o: 1 }, { a: 'Cb', b: 'Hd', o: 1 }, { a: 'Cb', b: 'bQ', o: 1 }, ...tB('b'), ...SP.flatMap((s) => [{ a: 'Ta', b: s, o: 1, dative: s }, ...['a', 'b', 'c'].map((h) => ({ a: s, b: s + h, o: 1 }))]),
  { a: 'Ta', b: 'Cl', o: 1, dative: 'Cl' }, { a: 'Li', b: 'Cl', o: 0, dative: 'Cl' },
];
const lps: LpDef[] = hal3('x', 'Ta').map((l) => ({ ...l, atom: 'Cl' }));
const low = 'Ta(V) 是 d⁰，没有 d 电子，只靠配体给的电子；配体又大又多，装不下更多配体';
const ta: MetalState = { ox: 5, d: 0, ve: 10, unpaired: 0, why: low };
const ta12: MetalState = { ox: 5, d: 0, ve: 12, unpaired: 0, why: '亚烷基、三个烷基共给 10 个电子，C–H 键（agostic）再补 2 个；仍远少于 18，早期高价金属常常这样' };
const qs = { S1: '−', S2: '−', S3: '−' };
const q0 = { ...qs, Ta: '4+', Cb: '−', Cl: '−', Li: '+' };

const rx: Reaction = {
  id: 'schrock-carbene',
  module: 'organometallic-steps',
  equation: '[TaCl₂(CH₂ᵗBu)₃] + 2LiCH₂ᵗBu → [Ta(=CHᵗBu)(CH₂ᵗBu)₃] + CMe₄ + 2LiCl',
  netCharge: 0,
  view: { target: [-0.2, 2.1, 0], dir: [-0.27, -0.17, 0.95], dist: 17.5 },
  atoms, bonds, lps,
  links: [{ id: 'ag', kind: 'sigma', metal: 'Ta', atoms: ['Hb', 'Ca'], pairs: 1, on: 0 }],
  spectators: [...SP.flatMap((s) => [s, `${s}a`, `${s}b`, `${s}c`]), ...['a', 'b'].flatMap((k) => tA(k).map((a) => a.id))],
  simplified: '不参加反应的三个新戊基（CH₂CMe₃）画成 CH₃。第一次烷基化（TaCl₂R₃ → TaClR₄）没有画，它与图中的第二次相同。新戊基锂在溶液中是聚集体，图中画成单个分子。',
  truncated: { S1: '叔丁基（图中换成 H）', S2: '叔丁基（图中换成 H）', S3: '叔丁基（图中换成 H）' },
  orbitals: [
    {
      id: 'four',
      lobes: [
        { at: 'Cb', toward: 'Ha', len: 1.2, w: 0.8, ph: 1 }, { at: 'Ha', dir: X, shape: 's', w: 0.75, ph: 1 }, { at: 'Ca', toward: 'Ha', len: 1.0, w: 0.7, ph: 1 },
        { at: 'Ta', dir: rot(8), len: 1.35, w: 0.8, ph: 1 }, { at: 'Ta', dir: rot(76), len: 1.35, w: 0.8, ph: 1 },
      ],
    },
    {
      id: 'pi',
      lobes: [
        { at: 'Ca', dir: PI, len: 1.15, w: 0.8, ph: 1 }, { at: 'Ca', dir: vmul(PI, -1), len: 1.15, w: 0.8, ph: -1 },
        ...d4('Ta', vnorm(vadd(X, PI)), vnorm(vsub(X, PI)), 1, 1.3, 0.75),
      ],
    },
  ],
  arrows: [
    { id: 'a1', from: { bond: ['Li', 'Cb'] }, to: { atom: 'Ta' }, side: [1, 0, 0] },
    { id: 'a2', from: { bond: ['Ta', 'Cl'] }, to: { atom: 'Li' }, side: [-1, 0, 0] },
    { id: 'b1', from: { bond: ['Ta', 'Cb'] }, to: { atom: 'Ha' }, side: [0, 1, 0] },
    { id: 'b2', from: { bond: ['Ca', 'Ha'] }, to: { bond: ['Ta', 'Ca'] }, side: [1, 0, 0] },
  ],
  keyframes: [
    {
      title: '反应物：[TaCl(CH₂ᵗBu)₄] 与 LiCH₂ᵗBu', ep: 0, pos: F[0], q: q0, metals: { Ta: ta }, arrows: ['a1', 'a2'],
      text: '目标原本是把五个新戊基都装到 Ta 上。Ta(V) 是 d⁰，只有 10 个价电子，有空轨道可以接受进攻。新戊基没有 β-氢，所以不会走常见的 β-氢消除。',
    },
    {
      title: '过渡态 1：烷基换掉 Cl', ts: true, ep: 0.22, pos: F[1], q: q0, arrows: ['a1', 'a2'], bonds: { 'Li-Cb': 0.5, 'Ta-Cb': 0.5, 'Ta-Cl': 0.5, 'Li-Cl': 0.5 },
      text: '新戊基带着自己的电子对从 Li 移到 Ta，Cl⁻ 同时从 Ta 移到 Li。',
    },
    {
      title: '中间体：非常拥挤的 [Ta(CH₂ᵗBu)₅]', ep: 0.42, pos: F[2], q: q0, metals: { Ta: ta }, arrows: ['b1', 'b2'], bonds: { 'Li-Cb': 0, 'Ta-Cb': 1, 'Ta-Cl': 0, 'Li-Cl': 1 }, lpSpec: halSpec('x', 'Li'),
      text: '五个大的烷基挤在一起，Cᵅ 上的一个 H 被推到旁边那个烷基的碳附近。放走一个烷基就能减轻拥挤。',
    },
    {
      title: '过渡态 2：旁边的烷基夺走 α-氢（决速步）', ts: true, ep: 0.68, pos: F[3], q: { ...qs, Ta: 'δ+', Cb: 'δ−', Li: '+', Cl: '−' }, arrows: ['b1', 'b2'], orbs: ['four'], bonds: { 'Ta-Cb': 0.5, 'Cb-Ha': 0.5, 'Ca-Ha': 0.5, 'Ta-Ca': 1.5 },
      text: 'Ta、Cᵅ、H、C 组成四元环。H 直接从一个碳转到另一个碳，不先生成 Ta–H。Ta 没有 d 电子可以拿出来，氧化态一直是 +5，所以这一步叫 α-氢攫取，不是氧化性的 α-消除。',
      orb: 'Ta–C 键的一对电子转去与 H 成键，Cᵅ–H 键的一对电子转去与 Ta 成键。Ta 的空 d 轨道与两个碳同相重叠，四个原子上的电子一起移动，不需要先断开任何一根键。',
    },
    {
      title: '产物：Schrock 卡宾 [Ta(=CHᵗBu)(CH₂ᵗBu)₃] 与新戊烷', ep: 1, pos: F[4], q: { ...qs, Ta: '3+', Li: '+', Cl: '−' }, metals: { Ta: ta12 }, orbs: ['pi'], bonds: { 'Ta-Cb': 0, 'Cb-Ha': 1, 'Ca-Ha': 0, 'Ta-Ca': 2 }, link: { ag: 1 },
      text: 'Ta=C 双键比 Ta–C 单键短 0.2 Å 左右。留在 Cᵅ 上的 H 弯向 Ta，Ta=C–C 几乎拉直：C–H 键的电子也分一点给缺电子的 Ta，这叫 agostic 作用。CMe₄ 离开后不再回来。',
      orb: 'Cᵅ 的 p 轨道与 Ta 的一个 d 轨道同相重叠，形成 π 键。这对电子主要在碳上，所以 Schrock 卡宾的碳带负电性，是亲核的，与 Fischer 卡宾相反。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: 'TaClR₄ + LiR' }, { id: 'TS1', x: 0.22, E: 0.74, type: 'TS', label: '烷基化‡' }, { id: 'I', x: 0.42, E: 0.46, type: 'I', label: 'TaR₅' },
      { id: 'TS2', x: 0.68, E: 0.88, type: 'TS', label: 'α-氢攫取‡' }, { id: 'P', x: 1, E: 0.1, type: 'P', label: 'Ta=CHR + CMe₄' },
    ],
  },
  factors: [
    {
      id: 'st', label: '在哪一级烷基化之后消除（部分争议）',
      options: [
        { label: '先到 TaR₅，再消除', text: '教材采用这种写法，并指出 TaR₅ 已经能够分离出来，随后才放出新戊烷。图中按它画。' },
        { label: '在 TaClR₄ 就消除', text: '另一种看法是：TaClR₄ 已经够挤，先失去新戊烷生成 [TaCl(=CHR)R₂]，再被 LiR 换掉最后一个 Cl。两条路的关键步骤相同，都是旁边的烷基夺走 α-氢，最终产物也相同；哪一条为主可能与温度和溶剂有关（待核实）。' },
      ],
    },
    {
      id: 'size', label: '拥挤程度',
      options: [
        { label: '新戊基（大）', text: '烷基又大又没有 β-氢，α-氢攫取成为最容易走的路，还能减轻拥挤。' },
        { label: '甲基（小）', dE: { TS2: 0.1, I: -0.16, P: 0.12 }, text: 'CH₃ 很小，不拥挤，同样条件下不发生 α-氢攫取。要得到 Ta=CH₂，需要先使配合物带正电，再用强碱拿走 CH₃ 上的 H⁺。' },
      ],
    },
    {
      id: 'beta', label: '烷基有没有 β-氢',
      options: [
        { label: '没有（新戊基、苄基）', text: '只能动用 α-氢。' },
        { label: '有（乙基、丁基）', jump: 'beta-hydride', text: 'β-氢离空轨道更近，通常先走 β-氢消除，得到烯烃和金属氢化物，留不到卡宾。' },
      ],
    },
  ],
  caveats: [
    '消除发生在哪一级烷基化之后存在争议，见“影响因素”。所引论文只核对了题录，没有读全文（待核实）。',
    'Ta–Cᵅ 键后来要变成双键，所以从头就按普通共价键画，其余的 Ta–C、Ta–Cl 键按离子法记账（碳、氯标“−”）。因此 Ta 旁边标的是 4+，产物中是 3+，但氧化态始终是 +5。',
    '产物中的 agostic C–H 按同类的缺电子亚烷基配合物画出，Ta…H 约 2.2 Å、Ta=C–C 约 163° 是示意值。中间体和过渡态中有没有 agostic 作用没有定论，图中没有画。',
    '新戊烷离开后，为了看清楚，亚烷基绕 Ta=C 轴转了一个角度。',
    '键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
