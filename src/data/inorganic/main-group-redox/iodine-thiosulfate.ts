import type { LpDef, LpMode, Reaction, Vec3 } from '../../../engine/types.ts';
import { coneDir, vfrom, vnorm } from '../../../engine/geom.ts';
import { hal3, halSpec, sigmaStar, type Pos } from '../helpers.ts';

/*
 * I2 + 2 S2O3(2−) → 2 I− + S4O6(2−). Atoms: thiosulfate A = Sa (outer sulfur) – Sb(O)3, thiosulfate C = Sc – Sd(O)3.
 *   1  Sa− + I1–I2        → [Sa–I1–I2]−   (I2S2O3 2−, three-centre four-electron bond like I3−)
 *   2  [Sa–I1–I2]−        → Sa–I1 + I2−   (IS2O3−)
 *   3  Sc− + Sa–I1 (SN2)  → Sc–Sa + I1−
 * Sa stays at the origin, everything that is attacked or leaves moves along x. Lengths (Å): S–S 2.05, S–O 1.47, S–I 2.42.
 */
const PA: Vec3 = [0, -0.75, 0.66]; // side on which the SO3 groups of A and C hang: S–S–S–S torsion about 97° in the product
const PC: Vec3 = [0, 0.75, 0.66];
/** direction at `ang`° from +x towards p */
const off = (p: Vec3, ang: number): Vec3 => {
  const a = (ang * Math.PI) / 180;
  return vnorm([Math.cos(a), p[1] * Math.sin(a), p[2] * Math.sin(a)]);
};
/** outer sulfur s at S0, SO3 group q along d */
const thio = (s: string, q: string, S0: Vec3, d: Vec3): Pos => {
  const Q = vfrom(S0, d, 2.05);
  return { [s]: S0, [q]: Q, ...Object.fromEntries([60, 180, 300].map((az, i) => [`${q}${i + 1}`, vfrom(Q, coneDir(d, [1, 0, 0], 70.5, az), 1.47)])) };
};
const f = (ang: number, i1: number, i2: Vec3, c: Vec3): Pos => ({ ...thio('Sa', 'Sb', [0, 0, 0], off(PA, ang)), I1: [i1, 0, 0], I2: i2, ...thio('Sc', 'Sd', c, off(PC, 103)) });
const F: Pos[] = [
  f(103, 3.9, [6.57, 0, 0], [-5.4, 0.5, 0]),
  f(103, 3.15, [5.87, 0, 0], [-5.2, 0.4, 0]),
  f(103, 2.65, [5.6, 0, 0], [-5.0, 0.3, 0]),
  f(103, 2.5, [6.1, 0, 0], [-4.8, 0.2, 0]),
  f(103, 2.42, [5.6, 3.3, 0], [-3.7, 0, 0]),
  f(90, 2.85, [5.7, 3.4, 0], [-2.6, 0, 0]),
  f(77, 4.6, [5.7, 3.6, 0], [-2.05, 0, 0]),
];

const oLps = (o: string, q: string, n: number): LpDef[] => Array.from({ length: n }, (_, k) => ({ id: `${o}${'abc'[k]}`, atom: o, away: q, ang: n === 2 ? 60 : 70, az: (360 / n) * k }));
const so3Bonds = (q: string) => [{ a: q, b: `${q}1`, o: 2 }, { a: q, b: `${q}2`, o: 1 }, { a: q, b: `${q}3`, o: 2 }];
const so3Lps = (q: string) => [...oLps(`${q}1`, q, 2), ...oLps(`${q}2`, q, 3), ...oLps(`${q}3`, q, 2)];
const tet = (a: string, b: string): Record<string, LpMode> => ({ a1: { tet: [a, b], k: 0 }, a2: { tet: [a, b], k: 1 } });
/** the two pairs of Sa in the plane across the I–S–S axis (transition state 3) */
const flat: Record<string, LpMode> = Object.fromEntries([120, 240].map((az, i) => [`a${i + 1}`, { dir: coneDir([1, 0, 0], PA, 90, az) }]));
const Y: Vec3 = [0, 1, 0];

const rx: Reaction = {
  id: 'iodine-thiosulfate',
  module: 'main-group-redox',
  equation: 'I₂ + 2S₂O₃²⁻ → 2I⁻ + S₄O₆²⁻',
  netCharge: -4,
  view: { target: [0.2, 0.5, 0.4], dir: [-0.38, 0.1, 0.92], dist: 17 },
  atoms: [
    { id: 'I1', el: 'I', lab: 'I' }, { id: 'I2', el: 'I', lab: 'I' },
    ...[['Sa', 'Sb'], ['Sc', 'Sd']].flatMap(([s, q]) => [{ id: s, el: 'S', lab: 'S' }, { id: q, el: 'S', lab: 'S' }, ...[1, 2, 3].map((k) => ({ id: `${q}${k}`, el: 'O', lab: 'O' }))]),
  ],
  bonds: [
    { a: 'I1', b: 'I2', o: 1 }, { a: 'Sa', b: 'I1', o: 0 }, { a: 'Sa', b: 'Sb', o: 1 }, ...so3Bonds('Sb'), { a: 'Sc', b: 'Sd', o: 1 }, ...so3Bonds('Sd'), { a: 'Sc', b: 'Sa', o: 0 },
  ],
  special: [{ kind: '3c4e', atoms: ['Sa', 'I1', 'I2'] }],
  lps: [
    { id: 'sa', atom: 'Sa', toward: 'I1' }, { id: 'a1', atom: 'Sa', tet: ['Sb', 'I1'], k: 0 }, { id: 'a2', atom: 'Sa', tet: ['Sb', 'I1'], k: 1 }, ...so3Lps('Sb'),
    { id: 'sc', atom: 'Sc', toward: 'Sa' }, { id: 'c1', atom: 'Sc', tet: ['Sd', 'Sa'], k: 0 }, { id: 'c2', atom: 'Sc', tet: ['Sd', 'Sa'], k: 1 }, ...so3Lps('Sd'),
    ...hal3('I1', 'I2'), { id: 'i1', atom: 'I1', toward: 'Sa', on: 0 }, ...hal3('I2', 'I1'), { id: 'i2', atom: 'I2', toward: 'I1', on: 0 },
  ],
  orbitals: [sigmaStar('s1', 'Sa', 'I1', 'I2', 1.1), sigmaStar('s3', 'Sc', 'Sa', 'I1', 1.05)],
  arrows: [
    { id: 'n1', from: { lp: 'sa' }, to: { atom: 'I1' }, side: Y }, { id: 'l1', from: { bond: ['I1', 'I2'] }, to: { atom: 'I2' }, side: Y },
    { id: 'n3', from: { lp: 'sc' }, to: { atom: 'Sa' }, side: Y }, { id: 'l3', from: { bond: ['Sa', 'I1'] }, to: { atom: 'I1' }, side: Y },
  ],
  keyframes: [
    {
      title: '反应物：I₂ 与两个 S₂O₃²⁻', ep: 0, pos: F[0], q: { Sa: '−', Sb2: '−', Sc: '−', Sd2: '−' }, arrows: ['n1'], orbs: ['s1'],
      text: '硫代硫酸根可以看成硫酸根的一个 O 换成了 S。外侧的 S 体积大、容易极化，是软的亲核试剂；I₂ 是软的亲电试剂，两者很容易结合。',
      orb: '外侧 S 的孤对电子（HOMO）沿 I–I 键的延长线，与 I₂ 的 σ*（LUMO）同相重叠。',
    },
    {
      title: '过渡态 1：S 靠近 I₂', ts: true, ep: 0.12, pos: F[1], q: { Sa: 'δ−', Sb2: '−', I2: 'δ−', Sc: '−', Sd2: '−' }, arrows: ['n1'], orbs: ['s1'], bonds: { 'Sa-I1': 0.4 }, lp: { sa: 0.6 }, lpSpec: halSpec('I1', 'I2', 80),
      text: '和 I⁻ 与 I₂ 结合成 I₃⁻ 一样，几乎没有能垒。', orb: '电子流进 I–I 的 σ*，I–I 键变长、变弱。',
    },
    {
      title: '加合物 I₂S₂O₃²⁻', ep: 0.28, pos: F[2], q: { I1: '−', Sb2: '−', Sc: '−', Sd2: '−' }, arrows: ['l1'], bonds: { 'Sa-I1': 1 }, lp: { sa: 0 }, lpSpec: halSpec('I1', 'I2', 90),
      text: 'S–I–I 接近直线，结构与 I₃⁻ 相似：三个原子共用两对电子（三中心四电子键）。形式电荷标在中间的 I 上，实际上负电荷主要在两端。',
    },
    {
      title: '过渡态 2：I⁻ 离开', ts: true, ep: 0.4, pos: F[3], q: { I2: 'δ−', I1: 'δ−', Sb2: '−', Sc: '−', Sd2: '−' }, arrows: ['l1'], bonds: { 'I1-I2': 0.5 }, lp: { i2: 0.5 }, lpSpec: halSpec('I1', 'Sa', 80),
      text: 'I–I 键断开，电子对归离开的 I。',
    },
    {
      title: '中间体 IS₂O₃⁻ 与第一个 I⁻', ep: 0.55, pos: F[4], q: { I2: '−', Sb2: '−', Sc: '−', Sd2: '−' }, arrows: ['n3', 'l3'], orbs: ['s3'], bonds: { 'I1-I2': 0 }, lp: { i2: 1 }, lpSpec: halSpec('I1', 'Sa'),
      text: '外侧的 S 接上了 I，失去了原来的负电荷，现在轮到它成为亲电中心。第二个硫代硫酸根从 S–I 键的背面进攻它。',
      orb: '第二个 S₂O₃²⁻ 外侧 S 的孤对电子，与 S–I 的 σ* 在 S 的外侧同相重叠。S–I 键弱，σ* 能量低。',
    },
    {
      title: '过渡态 3：S 上的 SN2（决速步）', ts: true, ep: 0.74, pos: F[5], q: { I2: '−', Sb2: '−', Sc: 'δ−', Sd2: '−', I1: 'δ−' }, arrows: ['n3', 'l3'], orbs: ['s3'], bonds: { 'Sc-Sa': 0.5, 'Sa-I1': 0.5 }, lp: { sc: 0.5, i1: 0.5 }, lpSpec: { ...flat, ...halSpec('I1', 'Sa', 75) },
      text: '进攻的 S、被进攻的 S 和离去的 I 接近一条直线。两个负离子互相排斥，所以这一步比前两步慢，但在滴定时仍然瞬间完成。', orb: '电子流进 S–I 的 σ*，S–I 键断开。',
    },
    {
      title: '产物：连四硫酸根与两个 I⁻', ep: 1, pos: F[6], q: { I2: '−', I1: '−', Sb2: '−', Sd2: '−' }, bonds: { 'Sc-Sa': 1, 'Sa-I1': 0 }, lp: { sc: 0, i1: 1 }, lpSpec: { ...tet('Sb', 'Sc'), ...halSpec('I1', 'Sa') },
      text: '两个硫代硫酸根通过一条新的 S–S 键连成 S₄O₆²⁻。每个 S₂O₃²⁻ 失去一个电子，S 的平均氧化数从 +2 升到 +2.5；I 从 0 降到 −1。计量比固定为 1 : 2，所以可以用来滴定 I₂。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.8, type: 'R', label: 'I₂ + 2S₂O₃²⁻' }, { id: 'TS1', x: 0.12, E: 0.84, type: 'TS', label: '结合‡' }, { id: 'I1', x: 0.28, E: 0.52, type: 'I', label: 'I₂S₂O₃²⁻' },
      { id: 'TS2', x: 0.4, E: 0.62, type: 'TS', label: 'I⁻ 离开‡' }, { id: 'I2', x: 0.55, E: 0.55, type: 'I', label: 'IS₂O₃⁻' }, { id: 'TS3', x: 0.74, E: 0.76, type: 'TS', label: 'S 上的 SN2‡' }, { id: 'P', x: 1, E: 0.12, type: 'P', label: 'S₄O₆²⁻ + 2I⁻' },
    ],
  },
  factors: [
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: '中性、弱酸性', text: '反应按 1 : 2 定量进行。碘量法就在这个范围内滴定，用淀粉指示终点：蓝色刚好褪去。' },
        { label: '强酸性', text: 'S₂O₃²⁻ 在酸中会慢慢分解成 S 和 SO₂，SO₂ 又会消耗 I₂，使结果不准。滴定时应边滴边摇，不让局部的酸或硫代硫酸盐过浓。' },
        { label: '强碱性', jump: 'chlorine-hydrolysis', text: 'I₂ 像 Cl₂ 一样歧化，生成 OI⁻；OI⁻ 能把一部分 S₂O₃²⁻ 一直氧化到 SO₄²⁻，计量比不再是 1 : 2。' },
      ],
    },
    {
      id: 'ox', label: '氧化剂',
      options: [
        { label: 'I₂', text: 'I₂ 是较弱的氧化剂，只把 S₂O₃²⁻ 氧化到 S₄O₆²⁻。' },
        { label: 'Cl₂ 或 Br₂', dE: { P: -0.08 }, text: '氧化性更强，可以把 S₂O₃²⁻ 继续氧化到 SO₄²⁻。所以硫代硫酸钠能除去漂白后残留的氯，但不能直接用来滴定 Cl₂：要先让 Cl₂ 与过量 KI 反应，再滴定放出的 I₂。' },
      ],
    },
    {
      id: 'ki', label: '碘的存在形式',
      options: [
        { label: 'I₂', text: 'I₂ 在水中溶解度小，还容易挥发。' },
        { label: 'I₃⁻（加了过量 KI）', dE: { R: -0.05, TS1: -0.04, I2: 0.05, TS3: 0.05 }, jump: 'triiodide', text: 'I₃⁻ 也直接与 S₂O₃²⁻ 反应，产物相同。I⁻ 多时，加合物 I₂S₂O₃²⁻ 不容易放出 I⁻，IS₂O₃⁻ 的浓度降低，第二步变慢，但滴定时仍看不出来。' },
      ],
    },
  ],
  caveats: [
    '两个中间体 I₂S₂O₃²⁻ 和 IS₂O₃⁻ 来自动力学研究（论文只读到题录，待核实）；它们的几何没有实验结构可对照，S–I–I 画成直线是比照 I₃⁻。',
    '第二个 S₂O₃²⁻ 进攻的是 S 还是 I，只看产物分不清；图中按直接生成 S–S 键的 S 上取代来画（待核实）。',
    'S–O 键画成两个双键、一个单键，是共振式之一；实际上每个 –SO₃ 上的三条 S–O 键基本等长。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
