import type { AtomDef, BondDef, LpDef, MetalState, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, tet3, vfrom } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * [Mn(CO)5(CH3)] + 13CO → cis-[Mn(CO)4(13CO)(COCH3)].
 *   1  CH3 migrates to the cis carbonyl C1 → square-pyramidal, 16-electron acyl with a vacancy where CH3 was
 *   2  13CO (C6) takes the vacancy
 * variant 'back': the same path backwards, with the label in the CO opposite to the one that leaves (C2) → label trans to CH3.
 * Mn at the origin; CH3 on +y, C1 on +x; the reacting atoms stay in the xy plane.
 * Lengths (Å): Mn–CO 1.85, Mn–CH3 2.19, Mn–acyl 2.05, C–O 1.14 (CO), 1.21 (acyl), C–C 1.51.
 */
const O: Vec3 = [0, 0, 0];
const xy = (t: number): Vec3 => [Math.cos(t * D2R), Math.sin(t * D2R), 0];
const REST: Record<string, Vec3> = { 2: [0, -1, 0], 3: [-1, 0, 0], 4: [0, 0, 1], 5: [0, 0, -1] };
const Z: Vec3 = [0, 0, 1];
interface G {
  /** methyl carbon, direction (deg) from C to the middle of its three H */
  m: Vec3; u: number;
  /** reacting carbonyl: Mn–C angle and length, direction and length of C–O */
  c: [number, number]; o: [number, number];
  /** entering CO and the direction of its C–O */
  e: Vec3; eo: number;
}
const f = ({ m, u, c, o, e, eo }: G): Pos => {
  const C1 = vfrom(O, xy(c[0]), c[1]);
  return {
    Mn: O, ...Object.fromEntries(Object.entries(REST).flatMap(([k, d]) => [[`C${k}`, vfrom(O, d, 1.85)], [`O${k}`, vfrom(O, d, 2.99)]])),
    Cm: m, ...Object.fromEntries(tet3(xy(u), Z).map((d, i) => ['H' + 'abc'[i], vfrom(m, d, 1.09)])),
    C1, O1: vfrom(C1, xy(o[0]), o[1]), C6: e, O6: vfrom(e, xy(eo), 1.14),
  };
};
const acyl: Vec3 = vfrom([2.05, 0, 0], xy(62), 1.51);
const F: Pos[] = [
  f({ m: [0, 2.19, 0], u: 90, c: [0, 1.85], o: [0, 1.14], e: [-1.7, 4.7, 0], eo: 110 }),
  f({ m: vfrom(O, xy(51), 2.36), u: 68, c: [-2, 1.92], o: [-28, 1.17], e: [-1.2, 4.4, 0], eo: 105 }),
  f({ m: acyl, u: 62, c: [0, 2.05], o: [-59, 1.21], e: [-0.4, 3.9, 0], eo: 95 }),
  f({ m: acyl, u: 62, c: [0, 2.05], o: [-59, 1.21], e: [0, 2.65, 0], eo: 90 }),
  f({ m: acyl, u: 62, c: [0, 2.07], o: [-59, 1.21], e: [0, 1.86, 0], eo: 90 }),
];

const COS = [1, 2, 3, 4, 5, 6];
const mkAtoms = (label: number): AtomDef[] => [
  { id: 'Mn', el: 'Mn' }, { id: 'Cm', el: 'C' }, ...['Ha', 'Hb', 'Hc'].map((id) => ({ id, el: 'H' })),
  ...COS.flatMap((k) => [{ id: `C${k}`, el: 'C', ...(k === label ? { lab: '¹³C' } : {}) }, { id: `O${k}`, el: 'O' }]),
];
const bonds: BondDef[] = [
  { a: 'Mn', b: 'Cm', o: 1, dative: 'Cm' }, { a: 'Cm', b: 'C1', o: 0 }, ...['Ha', 'Hb', 'Hc'].map((h) => ({ a: 'Cm', b: h, o: 1 })),
  ...COS.flatMap((k) => [{ a: 'Mn', b: `C${k}`, o: k === 6 ? 0 : 1, dative: `C${k}` }, { a: `C${k}`, b: `O${k}`, o: 3 }]),
];
const lps: LpDef[] = [
  ...COS.map((k) => ({ id: `o${k}`, atom: `O${k}`, away: `C${k}` }) as LpDef),
  { id: 'n1', atom: 'O1', away: 'C1', ang: 60, az: 180, hint: [0, 1, 0], on: 0 }, { id: 'c6', atom: 'C6', away: 'O6' },
];
const bentO = { o1: { away: 'C1', ang: 60, az: 0, hint: [0, 1, 0] as Vec3 }, n1: { away: 'C1', ang: 60, az: 180, hint: [0, 1, 0] as Vec3 } };
/** formal charges: Mn(I), every bound or free CO is C− O+ */
const q = (carbonyls: number[], neg: string) => ({ Mn: '+', [neg]: '−', ...Object.fromEntries(carbonyls.flatMap((k) => [[`C${k}`, '−'], [`O${k}`, '+']])) });
const qA = q(COS, 'Cm');
const qB = q([2, 3, 4, 5, 6], 'C1');
const mn18: MetalState = { ox: 1, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const mn16: MetalState = { ox: 1, d: 6, ve: 16, unpaired: 0, spin: 'low', why: '甲基迁移后空出一个配位位置，是短寿命的五配位中间体' };

const back: Partial<ReactionBody> = {
  atoms: mkAtoms(2),
  spectators: [3, 4, 5].flatMap((k) => [`C${k}`, `O${k}`]),
  equation: 'cis-[Mn(CO)₄(¹³CO)(COCH₃)] → [Mn(CO)₄(¹³CO)(CH₃)] + CO（逆反应，标记实验）',
  keyframes: [
    {
      title: '起点：¹³C 在乙酰基顺位的 CO 上', ep: 0, pos: F[4], q: qB, metals: { Mn: mn18 }, arrows: ['l'], lpSpec: bentO,
      bonds: { 'Mn-Cm': 0, 'Cm-C1': 1, 'C1-O1': 2, 'Mn-C6': 1 }, lp: { n1: 1, c6: 0 },
      text: '乙酰基的顺位有四个 CO，只有一个带 ¹³C。加热时，这四个中的任何一个都可能离开。这里画的是带标记的 CO 正对面的那个离开。',
    },
    { title: '过渡态 1：放出一个 CO', ts: true, ep: 0.25, pos: F[3], q: qB, arrows: ['l'], bonds: { 'Mn-C6': 0.5 }, lp: { c6: 0.5 }, text: 'Mn–CO 键断开，电子对回到 C 上。' },
    {
      title: '中间体：16 电子的乙酰基配合物', ep: 0.5, pos: F[2], q: qB, metals: { Mn: mn16 }, arrows: ['rm', 'ro'], orbs: ['mig'], bonds: { 'Mn-C6': 0 }, lp: { c6: 1 },
      text: '空位在乙酰基的旁边。接下来是甲基移到空位上，还是乙酰基里的 CO 移到空位上？两种走法得到的标记位置不同。', orb: '乙酰基的 C–C 键电子与 Mn 朝向空位的空轨道重叠，甲基由此回到 Mn 上。',
    },
    {
      title: '过渡态 2：甲基迁回 Mn', ts: true, ep: 0.72, pos: F[1], q: { Mn: '+', Cm: 'δ−', C1: 'δ−' }, arrows: ['rm', 'ro'], orbs: ['mig'], bonds: { 'Mn-Cm': 0.5, 'Cm-C1': 0.5, 'C1-O1': 2.5 }, lp: { n1: 0.5 },
      text: '与正反应是同一个过渡态，这就是微观可逆性。', orb: 'C–C 键的电子对转给 Mn，同时 O 的一对孤对电子补成 C≡O。',
    },
    {
      title: '产物：¹³CO 在甲基的反位', ep: 1, pos: F[0], q: qA, metals: { Mn: mn18 }, bonds: { 'Mn-Cm': 1, 'Cm-C1': 0, 'C1-O1': 3 }, lp: { n1: 0 }, lpSpec: { o1: { away: 'C1' } },
      text: '甲基占了空位，正好在 ¹³CO 的对面。如果移动的是 CO，甲基会留在原来乙酰基的位置，¹³CO 就只可能在它的顺位。实验中确实有反位产物，顺位与反位之比是 2∶1，所以移动的是甲基。',
    },
  ],
  profile: {
    points: [
      { id: 'P', x: 0, E: 0.24, type: 'R', label: '乙酰基配合物' }, { id: 'TS2', x: 0.25, E: 0.76, type: 'TS', label: '失去 CO‡' }, { id: 'I', x: 0.5, E: 0.64, type: 'I', label: '16 电子' },
      { id: 'TS1', x: 0.72, E: 0.84, type: 'TS', label: '甲基迁移‡' }, { id: 'R', x: 1, E: 0.4, type: 'P', label: '甲基配合物 + CO' },
    ],
  },
};

const rx: Reaction = {
  id: 'carbonyl-insertion',
  module: 'organometallic-steps',
  equation: '[Mn(CO)₅(CH₃)] + ¹³CO → cis-[Mn(CO)₄(¹³CO)(COCH₃)]',
  netCharge: 0,
  view: { target: [0.3, 1.3, 0], dir: [0.36, 0.26, 0.9], dist: 14.5 },
  atoms: mkAtoms(6), bonds, lps,
  spectators: [2, 3, 4, 5].flatMap((k) => [`C${k}`, `O${k}`]),
  orbitals: [
    {
      id: 'mig', nodes: [{ between: ['C1', 'O1'], r: 0.65 }],
      lobes: [
        { at: 'Cm', toward: 'Mn', len: 1.25, w: 0.85, ph: 1 }, { at: 'Mn', toward: 'Cm', len: 1.05, w: 0.7, ph: 1 },
        { at: 'C1', dir: [0, 1, 0], len: 1.2, w: 0.8, ph: 1 }, { at: 'C1', dir: [0, -1, 0], len: 1.2, w: 0.8, ph: -1 }, { at: 'O1', dir: [0, 1, 0], len: 0.85, w: 0.6, ph: -1 }, { at: 'O1', dir: [0, -1, 0], len: 0.85, w: 0.6, ph: 1 },
      ],
    },
    { id: 'vac', lobes: [{ at: 'Mn', dir: [0, 1, 0], len: 1.6, w: 1.0, ph: 1 }, { at: 'Mn', dir: [0, -1, 0], len: 0.6, w: 0.5, ph: -1 }, { at: 'C6', toward: 'Mn', len: 1.3, w: 0.85, ph: 1 }] },
  ],
  arrows: [
    { id: 'm', from: { bond: ['Mn', 'Cm'] }, to: { atom: 'C1' }, side: [1, 1, 0] }, { id: 'o', from: { bond: ['C1', 'O1'] }, to: { atom: 'O1' }, side: [0, -1, 0] },
    { id: 'c', from: { lp: 'c6' }, to: { atom: 'Mn' }, side: [-1, 0, 0] },
    { id: 'l', from: { bond: ['Mn', 'C6'] }, to: { atom: 'C6' }, side: [-1, 0, 0] }, { id: 'rm', from: { bond: ['Cm', 'C1'] }, to: { atom: 'Mn' }, side: [0, 1, 0] }, { id: 'ro', from: { lp: 'n1' }, to: { bond: ['C1', 'O1'] }, side: [0, -1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：甲基配合物与 ¹³CO', ep: 0, pos: F[0], q: qA, metals: { Mn: mn18 }, arrows: ['m', 'o'], orbs: ['mig'],
      text: '名字叫“羰基插入”，看上去像是外来的 CO 插进 Mn–CH₃ 键。但 Mn 已经有 18 个价电子，¹³CO 此时进不来。先动的是甲基，它向旁边（顺位）的 CO 移动。',
      orb: 'Mn–CH₃ 的 σ 成键电子主要在 C 上，像一个亲核的 CH₃⁻。它与顺位 CO 的空 π* 轨道在 C 上同相重叠。反位的 CO 太远，重叠不到。',
    },
    {
      title: '过渡态 1：甲基迁移', ts: true, ep: 0.28, pos: F[1], q: { Mn: '+', Cm: 'δ−', C1: 'δ−' }, arrows: ['m', 'o'], orbs: ['mig'], bonds: { 'Mn-Cm': 0.5, 'Cm-C1': 0.5, 'C1-O1': 2.5 }, lp: { n1: 0.5 }, lpSpec: bentO,
      text: '甲基同时连着 Mn 和羰基碳，三者排成三角形。甲基始终用同一侧的轨道成键，所以迁移碳的构型保持。', orb: '电子对从 Mn–C 键转入 C–C 键，C≡O 的一对 π 电子退回到 O 上。',
    },
    {
      title: '中间体：16 电子的乙酰基配合物', ep: 0.5, pos: F[2], q: qB, metals: { Mn: mn16 }, arrows: ['c'], orbs: ['vac'], bonds: { 'Mn-Cm': 0, 'Cm-C1': 1, 'C1-O1': 2 }, lp: { n1: 1 },
      text: '原来的两个配体 CH₃⁻ 和 CO 合成一个乙酰基，只占一个位置。空位就在甲基原来的地方，与乙酰基相邻。Mn 仍是 +1 价，但少了一对电子。', orb: 'Mn 在空位方向有一个空的 σ 型轨道，正好接受 ¹³CO 碳上的孤对电子。',
    },
    {
      title: '过渡态 2：¹³CO 占据空位', ts: true, ep: 0.74, pos: F[3], q: qB, arrows: ['c'], orbs: ['vac'], bonds: { 'Mn-C6': 0.5 }, lp: { c6: 0.5 },
      text: '这一步与甲基迁回 Mn 竞争。CO 的浓度越高，中间体被截住的机会越大。', orb: '¹³CO 的孤对电子与空轨道同相重叠，形成 Mn–C 键。',
    },
    {
      title: '产物：¹³CO 在乙酰基的顺位', ep: 1, pos: F[4], q: qB, metals: { Mn: mn18 }, bonds: { 'Mn-C6': 1 }, lp: { c6: 0 },
      text: '¹³C 只出现在端羰基里，乙酰基中一点也没有。这直接否定了“外来 CO 插进 Mn–CH₃ 键”的说法：乙酰基里的 CO 是原来就在 Mn 上的那一个。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.4, type: 'R', label: '甲基配合物 + CO' }, { id: 'TS1', x: 0.28, E: 0.84, type: 'TS', label: '甲基迁移‡' }, { id: 'I', x: 0.5, E: 0.64, type: 'I', label: '16 电子' },
      { id: 'TS2', x: 0.74, E: 0.76, type: 'TS', label: 'CO 结合‡' }, { id: 'P', x: 1, E: 0.24, type: 'P', label: '乙酰基配合物' },
    ],
  },
  variantFactor: 'lab',
  variants: { back },
  factors: [
    {
      id: 'lab', label: '¹³C 标记实验',
      options: [
        { label: '加入 ¹³CO', text: '¹³C 只在乙酰基顺位的 CO 里。外来的 CO 不进入乙酰基。但这个实验分不清移动的是甲基还是 CO。' },
        { label: '逆反应：标记在顺位 CO', variant: 'back', text: '动画画的是其中一种情形。四个顺位 CO 离开的机会相等：1/4 失去标记，2/4 得到顺位产物，1/4 得到反位产物。实测顺∶反 = 2∶1，说明移动的是甲基。' },
      ],
    },
    {
      id: 'acid', label: 'Lewis 酸',
      options: [
        { label: '不加', text: '甲基迁移较慢，中间体也不稳定。' },
        { label: '加 AlCl₃ 或 H⁺', dE: { TS1: -0.16, I: -0.2, TS2: -0.2 }, text: '酰基的 O 比普通 CO 的 O 碱性强得多。Lewis 酸结合在 O 上，稳定过渡态和中间体，迁移可以加快很多个数量级。' },
      ],
    },
    {
      id: 'trap', label: '截住中间体的配体',
      options: [
        { label: '浓度高', text: '中间体一生成就被截住，速率只由甲基迁移决定，与配体浓度无关。用膦代替 CO 也一样，得到 [Mn(CO)₄(PR₃)(COCH₃)]。' },
        { label: '浓度低', dE: { TS2: 0.14 }, text: '中间体多数又变回甲基配合物，速率随配体浓度增加。' },
      ],
    },
    {
      id: 'r', label: '迁移的基团',
      options: [
        { label: 'CH₃', text: 'Mn–CH₃ 键不太强，插入在热力学上有利，也可以逆转。如果换成手性的烷基，碳的构型在正、逆两个方向都保持。' },
        { label: 'CF₃ 或 H', dE: { TS1: 0.1, I: 0.22, TS2: 0.16, P: 0.34 }, text: 'Mn–CF₃ 键和 Mn–H 键比 Mn–CH₃ 键强，插入得不偿失。反应朝相反的方向走：CF₃CO 或 CHO 配合物放出 CO。' },
      ],
    },
  ],
  caveats: [
    '中间体的空位在溶液中可能被溶剂、乙酰基的 O 或 C–H 弱配位，图中画成“裸”的四方锥（存在争议，待核实）。',
    '标记实验的推理假定中间体不会很快重排成三角双锥。',
    'CO 的 C 标“−”、O 标“+”是 Lewis 结构的形式电荷；CH₃ 和乙酰基按离子法计为负离子，所以 Mn 始终是 +1 价。',
    '键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
