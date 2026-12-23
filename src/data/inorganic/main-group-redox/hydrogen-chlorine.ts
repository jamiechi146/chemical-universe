import type { CycleDef, LpDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { halSpec, type Pos } from '../helpers.ts';

/*
 * H2 + Cl2 → 2 HCl, light-induced chain. Two Cl2 are drawn: Cl1–Cl2 is split by light, Cl3–Cl4 is used by the chain;
 * the atoms Cl2 and Cl4 left over at the end recombine (termination).
 *   0  Cl1–Cl2 + hν → Cl1• + Cl2•      1  Cl1• + H1–H2 → Cl1–H1 + H2•
 *   2  H2• + Cl3–Cl4 → H2–Cl3 + Cl4•   3  Cl2• + Cl4• → Cl2–Cl4
 * Lengths (Å): Cl–Cl 1.99, H–H 0.74, H–Cl 1.27; collinear transition states (Cl–H 1.40, H–H 0.98).
 */
const f = (c1: number, c2: [number, number], h1: number, h2: number, c3: number, c4: [number, number]): Pos => ({
  Cl1: [c1, 1, 0], Cl2: [c2[0], c2[1], 0], H1: [h1, 1, 0], H2: [h2, 1, 0], Cl3: [c3, 1, 0], Cl4: [c4[0], c4[1], 0],
});
const F: Pos[] = [
  f(-2.7, [-2.7, -0.99], -0.37, 0.37, 2.5, [4.49, 1]),
  f(-2.7, [-2.7, -1.6], -0.37, 0.37, 2.5, [4.49, 1]),
  f(-2.5, [-2.4, -2.4], -0.37, 0.37, 2.5, [4.49, 1]),
  f(-1.75, [-2.2, -2.4], -0.35, 0.63, 2.7, [4.69, 1]),
  f(-2.2, [-2.1, -2.4], -0.93, 0.8, 2.8, [4.79, 1]),
  f(-2.4, [-2.0, -2.4], -1.13, 1.05, 2.9, [5.05, 1]),
  f(-2.6, [-1.9, -2.3], -1.33, 1.63, 2.9, [2.6, -2.3]),
  f(-2.6, [-1.35, -2.3], -1.33, 1.63, 2.9, [1.35, -2.3]),
  f(-2.6, [-1.0, -2.3], -1.33, 1.63, 2.9, [0.99, -2.3]),
];
const hal = (id: string, from: string, r: string, to: string): LpDef[] => [
  ...Object.entries(halSpec(id, from)).map(([k, m]) => ({ id: k, atom: id, ...m }) as LpDef), { id: r, atom: id, toward: to, e: 1, on: 0 },
];
const Y: Vec3 = [0, 1, 0];
const D: Vec3 = [0, -1, 0];
const P: Vec3 = [1, 0, 0];

const cycle: CycleDef = {
  title: '链传递循环',
  nodes: [{ id: 'cl', label: 'Cl•', ox: '载体 1', ep: 0.27 }, { id: 'h', label: 'H•', ox: '载体 2', ep: 0.5 }],
  steps: ['+ H₂，放出 HCl', '+ Cl₂，放出 HCl'],
};

const rx: Reaction = {
  id: 'hydrogen-chlorine',
  module: 'main-group-redox',
  equation: 'H₂ + Cl₂ → 2HCl（hν）',
  netCharge: 0,
  view: { target: [0.9, -0.6, 0], dir: [0.1, 0.2, 1], dist: 16 },
  atoms: [{ id: 'Cl1', el: 'Cl' }, { id: 'Cl2', el: 'Cl' }, { id: 'H1', el: 'H' }, { id: 'H2', el: 'H' }, { id: 'Cl3', el: 'Cl' }, { id: 'Cl4', el: 'Cl' }],
  bonds: [
    { a: 'Cl1', b: 'Cl2', o: 1 }, { a: 'H1', b: 'H2', o: 1 }, { a: 'Cl3', b: 'Cl4', o: 1 }, { a: 'Cl1', b: 'H1', o: 0 }, { a: 'H2', b: 'Cl3', o: 0 }, { a: 'Cl2', b: 'Cl4', o: 0 },
  ],
  lps: [...hal('Cl1', 'Cl2', 'r1', 'H1'), ...hal('Cl2', 'Cl1', 'r2', 'Cl4'), ...hal('Cl3', 'Cl4', 'r3', 'H2').slice(0, 3), ...hal('Cl4', 'Cl3', 'r4', 'Cl2'), { id: 'rh', atom: 'H2', toward: 'Cl3', e: 1, on: 0 }],
  orbitals: [
    {
      id: 'ex', nodes: [{ between: ['Cl1', 'Cl2'], r: 0.8 }],
      lobes: [
        { at: 'Cl1', toward: 'Cl2', len: 0.8, w: 0.6, ph: 1 }, { at: 'Cl1', away: 'Cl2', len: 1.25, w: 0.85, ph: -1 }, { at: 'Cl2', toward: 'Cl1', len: 0.8, w: 0.6, ph: -1 }, { at: 'Cl2', away: 'Cl1', len: 1.25, w: 0.85, ph: 1 },
      ],
    },
    { id: 'p1', lobes: [{ at: 'Cl1', toward: 'H1', len: 1.35, w: 0.9, ph: 1 }, { at: 'Cl1', away: 'H1', len: 1.35, w: 0.9, ph: -1 }, { at: 'H1', shape: 's', w: 1.05, ph: 1 }, { at: 'H2', shape: 's', w: 1.05, ph: 1 }] },
    {
      id: 'p2', nodes: [{ between: ['Cl3', 'Cl4'], r: 0.8 }],
      lobes: [
        { at: 'H2', shape: 's', w: 1.3, ph: 1 }, { at: 'Cl3', away: 'Cl4', len: 1.3, w: 0.9, ph: 1 }, { at: 'Cl3', toward: 'Cl4', len: 0.75, w: 0.55, ph: -1 }, { at: 'Cl4', toward: 'Cl3', len: 0.75, w: 0.55, ph: 1 }, { at: 'Cl4', away: 'Cl3', len: 1.2, w: 0.8, ph: -1 },
      ],
    },
    { id: 'tt', lobes: [{ at: 'Cl2', toward: 'Cl4', len: 1.35, w: 0.9, ph: 1 }, { at: 'Cl2', away: 'Cl4', len: 1.1, w: 0.75, ph: -1 }, { at: 'Cl4', toward: 'Cl2', len: 1.35, w: 0.9, ph: 1 }, { at: 'Cl4', away: 'Cl2', len: 1.1, w: 0.75, ph: -1 }] },
  ],
  arrows: [
    { id: 'i1', from: { bond: ['Cl1', 'Cl2'] }, to: { atom: 'Cl1' }, side: [-1, 0, 0], half: true }, { id: 'i2', from: { bond: ['Cl1', 'Cl2'] }, to: { atom: 'Cl2' }, side: P, half: true },
    { id: 'a1', from: { lp: 'r1' }, to: { bond: ['Cl1', 'H1'] }, side: Y, half: true }, { id: 'a2', from: { bond: ['H1', 'H2'] }, to: { bond: ['Cl1', 'H1'] }, side: D, half: true }, { id: 'a3', from: { bond: ['H1', 'H2'] }, to: { atom: 'H2' }, side: Y, half: true },
    { id: 'b1', from: { lp: 'rh' }, to: { bond: ['H2', 'Cl3'] }, side: Y, half: true }, { id: 'b2', from: { bond: ['Cl3', 'Cl4'] }, to: { bond: ['H2', 'Cl3'] }, side: D, half: true }, { id: 'b3', from: { bond: ['Cl3', 'Cl4'] }, to: { atom: 'Cl4' }, side: Y, half: true },
    { id: 't1', from: { lp: 'r2' }, to: { bond: ['Cl2', 'Cl4'] }, side: Y, half: true }, { id: 't2', from: { lp: 'r4' }, to: { bond: ['Cl2', 'Cl4'] }, side: D, half: true },
  ],
  keyframes: [
    {
      title: '反应物：H₂ 与 Cl₂', ep: 0, pos: F[0], arrows: ['i1', 'i2'], orbs: ['ex'], photo: 'hν：Cl₂ 的 π* → σ* 激发，Cl–Cl 键均裂',
      text: '在暗处常温下，H₂ 与 Cl₂ 的混合气几乎不反应。Cl–Cl 键比 H–H 键弱得多，紫光或紫外光足以把它打断。',
      orb: '光把一个电子从 Cl₂ 的 π*（HOMO）激发到 σ*（LUMO，图中所示）。σ* 在两个 Cl 之间有节面，电子进去，键就不能维持。',
    },
    {
      title: '链引发：Cl–Cl 键均裂（hν / ‡）', ts: true, ep: 0.13, pos: F[1], arrows: ['i1', 'i2'], orbs: ['ex'], bonds: { 'Cl1-Cl2': 0.5 }, lp: { r1: 0.5, r2: 0.5 },
      text: '两个 Cl 各带走一个电子。能量由光子提供，图中这个峰表示激发，不是靠加热翻过的过渡态。', orb: 'σ* 中有了电子，两个 Cl 分开。',
    },
    {
      title: '两个 Cl 原子', ep: 0.27, pos: F[2], radicals: ['Cl1', 'Cl2'], arrows: ['a1', 'a2', 'a3'], orbs: ['p1'], bonds: { 'Cl1-Cl2': 0 }, lp: { r1: 1, r2: 1 }, lpSpec: { ...halSpec('Cl1', 'H1', 90), ...halSpec('Cl2', 'Cl4', 90) },
      text: 'Cl 原子有一个未成对电子，十分活泼，去夺取 H₂ 中的一个 H。', orb: 'Cl 的 3p 单电子轨道（SOMO）能量低，与 H–H 的 σ 成键轨道同相重叠，沿 H–H 键的方向重叠最大，所以三个原子排成一条直线。',
    },
    {
      title: '过渡态：Cl 夺取 H（链传递 1）', ts: true, ep: 0.38, pos: F[3], radicals: ['Cl2'], arrows: ['a1', 'a2', 'a3'], orbs: ['p1'], bonds: { 'Cl1-H1': 0.5, 'H1-H2': 0.5 }, lp: { r1: 0.5, rh: 0.5 },
      text: 'H–Cl 键与 H–H 键的强度几乎相同，一步的热效应接近零，但仍有一个不高的能垒。它是链传递中较慢的一步。', orb: '一个电子进入新的 H–Cl 键，另一个留在离开的 H 上。',
    },
    {
      title: 'HCl 与 H 原子', ep: 0.5, pos: F[4], q: { H2: '•' }, radicals: ['Cl2', 'H2'], exceptions: { H2: 'radical' }, arrows: ['b1', 'b2', 'b3'], orbs: ['p2'], bonds: { 'Cl1-H1': 1, 'H1-H2': 0 }, lp: { r1: 0, rh: 1 }, lpSpec: halSpec('Cl1', 'H1'),
      text: '得到第一个 HCl 和一个 H 原子。H 原子遇到另一个 Cl₂ 分子。', orb: 'H 的 1s 单电子（SOMO）与 Cl–Cl 的 σ*（LUMO）外侧的瓣同相重叠。',
    },
    {
      title: '过渡态：H 夺取 Cl（链传递 2）', ts: true, ep: 0.6, pos: F[5], radicals: ['Cl2'], arrows: ['b1', 'b2', 'b3'], orbs: ['p2'], bonds: { 'H2-Cl3': 0.5, 'Cl3-Cl4': 0.5 }, lp: { rh: 0.5, r4: 0.5 }, lpSpec: halSpec('Cl3', 'Cl4', 90),
      text: '断开弱的 Cl–Cl 键，形成强的 H–Cl 键，放热很多，能垒极低。', orb: '电子进入 Cl–Cl 的 σ*，键断开。',
    },
    {
      title: '第二个 HCl，Cl 原子再生', ep: 0.75, pos: F[6], radicals: ['Cl2', 'Cl4'], arrows: ['t1', 't2'], orbs: ['tt'], bonds: { 'H2-Cl3': 1, 'Cl3-Cl4': 0 }, lp: { rh: 0, r4: 1 }, lpSpec: { ...halSpec('Cl3', 'H2'), ...halSpec('Cl4', 'Cl2', 90) },
      text: '放出的 Cl 原子可以再去夺取另一个 H₂ 中的 H，两步反复进行，这就是链反应。一个光子引发的链可以生成大量的 HCl。',
      orb: '两个 Cl 原子的单电子轨道相遇时同相重叠，形成 σ 键。',
    },
    {
      title: '链终止：两个 Cl 原子结合', ts: true, ep: 0.87, pos: F[7], arrows: ['t1', 't2'], orbs: ['tt'], bonds: { 'Cl2-Cl4': 0.5 }, lp: { r2: 0.5, r4: 0.5 },
      text: '两个自由基结合几乎没有能垒，图中的小峰只是示意。放出的能量要由器壁或第三个分子带走，否则刚形成的键会马上断开。', orb: '两个单电子配成一对。',
    },
    {
      title: '产物：2HCl 与复原的 Cl₂', ep: 1, pos: F[8], bonds: { 'Cl2-Cl4': 1 }, lp: { r2: 0, r4: 0 }, lpSpec: { ...halSpec('Cl2', 'Cl4'), ...halSpec('Cl4', 'Cl2') },
      text: '图中共画了两个 Cl₂：净消耗一个，另一个在终止时重新生成。H 的氧化数从 0 升到 +1，Cl 从 0 降到 −1。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.42, type: 'R', label: 'H₂ + 2Cl₂' }, { id: 'TS1', x: 0.13, E: 0.96, type: 'TS', label: 'hν / ‡' }, { id: 'I1', x: 0.27, E: 0.84, type: 'I', label: '2Cl•' },
      { id: 'TS2', x: 0.38, E: 0.91, type: 'TS', label: '夺 H‡' }, { id: 'I2', x: 0.5, E: 0.85, type: 'I', label: 'HCl + H•' }, { id: 'TS3', x: 0.6, E: 0.88, type: 'TS', label: '夺 Cl‡' },
      { id: 'I3', x: 0.75, E: 0.53, type: 'I', label: '2HCl + 2Cl•' }, { id: 'TS4', x: 0.87, E: 0.55, type: 'TS', label: '结合‡' }, { id: 'P', x: 1, E: 0.08, type: 'P', label: '2HCl + Cl₂' },
    ],
  },
  cycle,
  factors: [
    {
      id: 'l', label: '引发方式',
      options: [
        { label: '光照', text: '光子直接打断 Cl–Cl 键，自由基多，反应可以快到爆炸。' },
        { label: '点燃', text: '高温使一部分 Cl₂ 热解离成 Cl 原子，后面的链传递相同。H₂ 在 Cl₂ 中安静地燃烧，火焰苍白色。' },
        { label: '暗处、常温', dE: { TS1: 0.03 }, text: '没有光子，热运动几乎不能打断 Cl–Cl 键，链无法开始。混合气可以保存，但见光就有爆炸的危险。' },
      ],
    },
    {
      id: 'x', label: '卤素',
      options: [
        { label: 'Cl₂', text: '夺取 H 的一步热效应接近零，链很长。' },
        { label: 'Br₂', dE: { TS2: 0.08, I2: 0.1, TS3: 0.08, P: 0.12, I3: 0.05, TS4: 0.05 }, text: 'H–Br 键比 H–H 键弱，Br 原子夺取 H 明显吸热，这一步慢，需要加热；生成的 HBr 还会与 H 原子反应，减慢总反应。' },
        { label: 'F₂', dE: { TS1: -0.2, I1: -0.22, TS2: -0.27, I2: -0.32, TS3: -0.33, I3: -0.2, TS4: -0.2, P: -0.06 }, text: 'F–F 键很弱，H–F 键很强，两步链传递都大量放热。H₂ 与 F₂ 混合，在暗处也可能爆炸。' },
      ],
    },
    {
      id: 'o', label: '有没有 O₂',
      options: [
        { label: '没有', text: '链可以传递很多次。' },
        { label: '混有少量 O₂', text: 'O₂ 与链载体（Cl 原子、H 原子）结合，生成不活泼的自由基，链提前终止，反应明显变慢。' },
      ],
    },
  ],
  caveats: [
    '光激发那一步的峰代表光子的能量，不是热活化的过渡态；两个 Cl 原子结合本来没有能垒，小峰只为表示这是一个基元步骤。',
    '真实的链里，两个 Cl 原子各自引发一条链；图中只跟踪其中一条，并让剩下的两个 Cl 原子结合。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
