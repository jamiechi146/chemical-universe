import type { AtomDef, BondDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { coneDir, vfrom, vmul } from '../../../engine/geom.ts';
import { dz2, hal3, halSpec, type Pos } from '../helpers.ts';

/*
 * trans-[IrCl(CO)(PR3)2] + CH3I → trans addition, two steps (SN2, then I− binds). Ir at the origin, the reaction axis is x:
 * CH3I comes from +x, I− goes round over the gap at +y and binds at −x. The four ligands lie on the diagonals of the yz plane,
 * so that Ir stays visible from the front. Phosphines are drawn as PH3.
 * Lengths (Å): Ir–Cl 2.38, Ir–CO 1.82–1.88, Ir–P 2.32–2.35, Ir–CH3 2.08–2.14, C–I 2.14, Ir–I 2.80 (trans to CH3).
 */
const O: Vec3 = [0, 0, 0];
const X: Vec3 = [1, 0, 0];
const MX: Vec3 = [-1, 0, 0];
/** direction at angle th from +x, azimuth az from +y towards +z */
const dir = (th: number, az: number): Vec3 => coneDir(X, [0, 1, 0], th, az);
/** c: Ir–C distance; h: angle between the C–H bonds and +x; I: iodine; th: angle between +x and the four ligands */
function f(c: number, h: number, I: Vec3, th: number, rC = 1.84): Pos {
  const C: Vec3 = [c, 0, 0];
  const o: Pos = { Ir: O, C, I, Cl: vmul(dir(th, 45), 2.38), Cc: vmul(dir(th, 225), rC), Oc: vmul(dir(th, 225), rC + 1.15) };
  [60, 180, 300].forEach((az, i) => (o[`H${i + 1}`] = vfrom(C, dir(h, az), 1.085)));
  ([['P1', 135], ['P2', 315]] as const).forEach(([p, az]) => {
    const d = dir(th, az);
    o[p] = vmul(d, 2.33);
    [0, 120, 240].forEach((t, i) => (o[p + 'abc'[i]] = vfrom(o[p], coneDir(d, X, 62, t), 1.42)));
  });
  return o;
}
const F = [
  f(4.3, 109.5, [6.44, 0, 0], 90, 1.82),
  f(2.65, 90, [5.2, 0, 0], 92),
  f(2.08, 70.5, [3.5, 5.0, 0], 96, 1.87),
  f(2.08, 70.5, [-3.4, 5.0, 0], 96, 1.87),
  f(2.11, 70.5, [-3.35, 0.9, 0], 92, 1.87),
  f(2.14, 70.5, [-2.8, 0, 0], 90, 1.88),
];

const PH = ['P1', 'P2'].flatMap((p) => ['a', 'b', 'c'].map((s) => p + s));
const HS = ['H1', 'H2', 'H3'];
const atoms: AtomDef[] = [
  { id: 'Ir', el: 'Ir' }, { id: 'C', el: 'C' }, ...HS.map((id) => ({ id, el: 'H' })), { id: 'I', el: 'I' }, { id: 'Cl', el: 'Cl' }, { id: 'Cc', el: 'C' }, { id: 'Oc', el: 'O' }, { id: 'P1', el: 'P' }, { id: 'P2', el: 'P' }, ...PH.map((id) => ({ id, el: 'H', lab: '' })),
];
const bonds: BondDef[] = [
  { a: 'Ir', b: 'C', o: 0, dative: 'C' }, { a: 'C', b: 'I', o: 1 }, { a: 'Ir', b: 'I', o: 0, dative: 'I' }, ...HS.map((h) => ({ a: 'C', b: h, o: 1 })),
  { a: 'Ir', b: 'Cl', o: 1, dative: 'Cl' }, { a: 'Ir', b: 'Cc', o: 1, dative: 'Cc' }, { a: 'Cc', b: 'Oc', o: 3 }, { a: 'Ir', b: 'P1', o: 1, dative: 'P1' }, { a: 'Ir', b: 'P2', o: 1, dative: 'P2' }, ...PH.map((h) => ({ a: h.slice(0, 2), b: h, o: 1 })),
];
const lps: LpDef[] = [{ id: 'd', atom: 'Ir', dir: X }, ...hal3('I', 'C'), { id: 'x', atom: 'I', toward: 'C', on: 0 }, ...hal3('Cl', 'Ir'), { id: 'o', atom: 'Oc', away: 'Cc' }];
const free = { Ir: '3+', C: '−', I: '−', Cl: '−', Cc: '−', Oc: '+' };
const r16: MetalState = { ox: 1, d: 8, ve: 16, unpaired: 0, why: '平面四方形 d⁸：指向四个配体的 d 轨道能量很高，空着更稳定，所以是 16 电子' };
const i16: MetalState = { ox: 3, d: 6, ve: 16, unpaired: 0, spin: 'low', why: 'CH₃⁺ 不带来电子：Ir 用自己的一对 d 电子形成 Ir–C 键，电子总数不变；CH₃ 的对面还空着' };

const rx: Reaction = {
  id: 'vaska-methyl-iodide',
  module: 'organometallic-steps',
  equation: 'trans-[IrCl(CO)(PPh₃)₂] + CH₃I → [Ir(CH₃)(I)Cl(CO)(PPh₃)₂]（CH₃ 与 I 为反式）',
  netCharge: 0,
  view: { target: [0.6, 0.9, 0], dir: [0.4, 0.12, 1], dist: 15 },
  atoms, bonds, lps,
  spectators: ['P1', 'P2', ...PH],
  simplified: 'PPh₃ 的三个苯基都画成 H。没有画出溶剂。',
  truncated: { P1: '三个苯基', P2: '三个苯基' },
  orbitals: [
    {
      id: 'sn', nodes: [{ between: ['C', 'I'], r: 0.7 }],
      lobes: [
        ...dz2('Ir', X, 1, 1.4, 0.8), { at: 'C', away: 'I', len: 1.2, w: 0.85, ph: 1 }, { at: 'C', toward: 'I', len: 0.65, w: 0.5, ph: -1 }, { at: 'I', toward: 'C', len: 0.7, w: 0.55, ph: 1 }, { at: 'I', away: 'C', len: 1.1, w: 0.75, ph: -1 },
      ],
    },
    { id: 'in', lobes: [{ at: 'I', toward: 'Ir', len: 1.35, w: 0.9, ph: 1 }, { at: 'Ir', dir: MX, len: 1.45, w: 0.95, ph: 1 }] },
  ],
  arrows: [
    { id: 'a', from: { lp: 'd' }, to: { atom: 'C' }, side: [0, 1, 0] }, { id: 'l', from: { bond: ['C', 'I'] }, to: { atom: 'I' }, side: [0, 1, 0] },
    { id: 'b', from: { lp: 'x' }, to: { atom: 'Ir' }, side: [-1, 0, 0] },
  ],
  keyframes: [
    {
      title: '反应物：Ir(I) 对准 C–I 键的背面', ep: 0, pos: F[0], q: { Ir: '+', Cl: '−', Cc: '−', Oc: '+' }, metals: { Ir: r16 }, arrows: ['a', 'l'], orbs: ['sn'],
      text: 'Ir(I) 是 d⁸，富电子，这里它是亲核试剂。它用垂直于平面的电子对，从 I 的背面进攻碳，与有机化学中的 SN2 完全相同。',
      orb: 'Ir 的满 d(z²) 轨道垂直于配合物的平面（z 指这根垂直的轴，图中为水平方向），能量高，又没有配体挡着。它与 C–I 的 σ* 在碳的背面同相重叠，电子进入反键轨道，C–I 键断开。',
    },
    {
      title: '过渡态 1：Ir、C、I 成一直线（决速步）', ts: true, ep: 0.26, pos: F[1], q: { Ir: '+', C: '', I: 'δ−', Cl: '−', Cc: '−', Oc: '+' }, arrows: ['a', 'l'], orbs: ['sn'], bonds: { 'Ir-C': 0.5, 'C-I': 0.5 }, lp: { d: 0.5, x: 0.5 },
      text: '碳的三个 H 摊平。两个分子必须对成一条直线，电荷又在分开，周围的溶剂也被约束住，所以活化熵是很大的负值。',
      orb: 'Ir–C 之间同相重叠，正在成键；C–I 之间有节面，正在断开。',
    },
    {
      title: '离子对：五配位的 Ir(III) 正离子与 I⁻', ep: 0.44, pos: F[2], q: free, metals: { Ir: i16 }, bonds: { 'Ir-C': 1, 'C-I': 0 }, lp: { d: 0, x: 1 }, lpSpec: { ...halSpec('I', 'Ir'), x: { toward: 'Ir' } },
      text: '碳的构型翻转了，像雨伞翻面。Ir 变成 +3 价，配合物整体带一个正电荷，价电子仍是 16 个。CH₃ 的反位效应很强，它的对面空着。',
    },
    {
      title: 'I⁻ 转到空着的一侧', ep: 0.6, pos: F[3], q: free, metals: { Ir: i16 }, arrows: ['b'], orbs: ['in'],
      text: 'I⁻ 在溶液里自由移动。I⁻ 离开以后可以换成溶液中的别的负离子，这是分步机理的特点。',
      orb: 'CH₃ 对面有一个空的 σ 型轨道，I⁻ 的孤对电子与它同相重叠。',
    },
    {
      title: '过渡态 2：I⁻ 与 Ir 结合', ts: true, ep: 0.76, pos: F[4], q: { ...free, I: 'δ−' }, arrows: ['b'], orbs: ['in'], bonds: { 'Ir-I': 0.5 }, lp: { x: 0.5 },
      text: '正负离子互相吸引，这一步很快。', orb: 'Ir–I 键形成。',
    },
    {
      title: '产物：CH₃ 与 I 互为反式', ep: 1, pos: F[5], q: free, metals: { Ir: { ox: 3, d: 6, ve: 18, unpaired: 0, spin: 'low' } }, bonds: { 'Ir-I': 1 }, lp: { x: 0 },
      text: '八面体的 Ir(III)，d⁶，18 电子。电子数分两次变化：第一步氧化态升高 2，电子数不变；第二步 I⁻ 带来两个电子，氧化态不变。合起来才是完整的氧化加成。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.42, type: 'R', label: 'Ir(I) + CH₃I' }, { id: 'TS1', x: 0.26, E: 0.88, type: 'TS', label: 'SN2‡' }, { id: 'I', x: 0.52, E: 0.6, type: 'I', label: '离子对' }, { id: 'TS2', x: 0.76, E: 0.68, type: 'TS', label: 'I⁻ 结合‡' }, { id: 'P', x: 1, E: 0.16, type: 'P', label: 'Ir(III)' },
    ],
  },
  factors: [
    {
      id: 'solv', label: '溶剂',
      options: [
        { label: '苯（非极性）', text: '过渡态有电荷分离，非极性溶剂稳定不了它，反应较慢。' },
        { label: 'DMF（极性）', dE: { TS1: -0.13, I: -0.2, TS2: -0.14 }, text: '极性溶剂稳定带电的过渡态和离子对，反应明显加快。对比之下，H₂ 的协同加成几乎不受溶剂极性影响。' },
      ],
    },
    {
      id: 't', label: '活化熵与温度',
      options: [
        { label: '较低温度', text: '教材给出的活化熵约为 −40 至 −50 eu（约 −170 至 −210 J/(mol·K)），比 H₂ 加成的约 −20 eu 更负，因为除了两个分子合成一个，溶剂也被电荷约束。' },
        { label: '升高温度', dE: { TS1: 0.07, I: 0.05, TS2: 0.06, P: 0.07 }, text: '活化熵为负，所以活化自由能随温度升高而变大。反应仍会加快，但不如活化熵接近零的反应加快得多。' },
      ],
    },
    {
      id: 'x', label: 'Ir 上的卤素',
      options: [
        { label: 'Cl', text: 'Cl⁻ 向 Ir 做 π 给予，平面形的 Ir(I) 更富电子，亲核性较强。' },
        { label: 'I', dE: { TS1: 0.06 }, text: '一般认为换成 Br、I 后，与 CH₃I 的反应变慢；与 H₂ 的反应则相反，Ir–I 的最快。两种顺序相反，说明机理不同（CH₃I 的顺序待核实）。' },
      ],
    },
    {
      id: 'rx', label: '卤代烷',
      options: [
        { label: 'CH₃I', text: '碳上没有位阻，I⁻ 又是好的离去基团，走 SN2 最合适。' },
        { label: 'CH₃Cl', dE: { TS1: 0.2, P: 0.1 }, text: 'C–Cl 键强，Cl⁻ 离去较难。活性顺序是 RI、RBr、RCl 依次降低。' },
        { label: '位阻较大的卤代烷', dE: { TS1: 0.14, I: 0.06 }, jump: 'radical-oxidative-addition', text: '背面进攻受阻：CH₃I 快于 C₂H₅I，又快于 i-PrI。这时自由基途径可能抢先，碳的构型不再是翻转，而是消旋。' },
      ],
    },
  ],
  caveats: [
    '这里用 CH₃I，看不出碳的构型是否翻转；翻转是用带手性碳的卤代烷证明的。',
    '从离子对得到的产物，R 与 X 可以是顺式，也可以是反式。对 Vaska 配合物与 CH₃I，得到的是反式产物。',
    '离子对没有直接观察到，它是由动力学和溶剂效应推断的。I⁻ 绕到另一侧的路线只是示意；实际上它也可以来自溶液中的另一个 I⁻。',
    'CH₃ 按离子法计为 CH₃⁻，所以 Ir 是 +3 价。实际的 Ir–C 键是共价键，碳并不带一个完整的负电荷。',
    '配位的 CO 中，C 标“−”、O 标“+”是 Lewis 结构的形式电荷。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
