import type { Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { vfrom, vnorm } from '../../../engine/geom.ts';
import { hal3, halSpec, sigmaStar, type Pos } from '../helpers.ts';

/*
 * HOCl + I− → HOI + Cl−.
 *   default: transfer of Cl+ (I− attacks Cl → ICl + OH−; OH− then attacks I → HOI + Cl−)
 *   variant: transfer of the oxygen (I− attacks O, Cl− leaves in one step)
 * Lengths (Å): O–Cl 1.69, I–Cl 2.32, O–I 1.99.
 */
const oh = (O: Vec3, d: Vec3): Pos => ({ O, H: vfrom(O, vnorm(d), 0.97) });
const f = (i: number, cl: number, O: Vec3, d: Vec3): Pos => ({ I: [i, 0, 0], Cl: [cl, 0, 0], ...oh(O, d) });
const F: Pos[] = [
  f(-3.7, 0, [1.69, 0, 0], [0.22, -0.97, 0]),
  f(-2.8, 0, [2.02, 0, 0], [0.25, -0.97, 0]),
  f(-2.32, 0, [1.7, 3.3, 0], [0.95, -0.15, 0.27]),
  f(-2.32, 0, [-4.9, 2.6, 0], [0.25, 0.92, 0.3]),
  f(-2.3, 0.4, [-4.75, 0, 0], [-0.25, 0.97, 0]),
  f(-2.3, 1.7, [-4.29, 0, 0], [-0.2, 0.98, 0]),
];
const g = (i: number, cl: number, d: Vec3): Pos => ({ I: [i - 1.6, 0, 0], Cl: [cl - 1.6, 0, 0], ...oh([-1.6, 0, 0], d) }) // shifted to stay inside the view of the default path;
const G: Pos[] = [g(-3.6, 1.69, [-0.22, -0.97, 0]), g(-2.5, 2.1, [0, -1, 0]), g(-1.99, 3.7, [0.2, -0.98, 0])];

const oxo: Partial<ReactionBody> = {
  equation: 'HOCl + I⁻ → HOI + Cl⁻（氧原子转移的画法）',
  bonds: [{ a: 'O', b: 'Cl', o: 1 }, { a: 'O', b: 'H', o: 1 }, { a: 'I', b: 'O', o: 0 }],
  lps: [
    ...hal3('Cl', 'O'), { id: 'c1', atom: 'Cl', toward: 'O', on: 0 }, ...hal3('I', 'O'), { id: 'i1', atom: 'I', toward: 'O' },
    { id: 'o1', atom: 'O', dir: [0.2, 0.55, 0.81] }, { id: 'o2', atom: 'O', dir: [0.2, 0.55, -0.81] },
  ],
  orbitals: [sigmaStar('sn', 'I', 'O', 'Cl')],
  arrows: [{ id: 'at', from: { lp: 'i1' }, to: { atom: 'O' }, side: [0, 1, 0] }, { id: 'lv', from: { bond: ['O', 'Cl'] }, to: { atom: 'Cl' }, side: [0, 1, 0] }],
  keyframes: [
    { title: '反应物：HOCl 与 I⁻', ep: 0, pos: G[0], q: { I: '−' }, arrows: ['at', 'lv'], orbs: ['sn'], text: '另一种描述：I⁻ 直接进攻 O，Cl⁻ 作离去基团。', orb: 'I⁻ 的孤对电子与 O–Cl 的 σ* 在 O 一侧同相重叠。O 的电负性大，σ* 在 O 上的系数较小，所以这个方向的重叠不如进攻 Cl。' },
    {
      title: '过渡态：O 上的取代', ts: true, ep: 0.5, pos: G[1], q: { I: 'δ−', Cl: 'δ−' }, arrows: ['at', 'lv'], orbs: ['sn'], bonds: { 'I-O': 0.5, 'O-Cl': 0.5 }, lp: { i1: 0.5, c1: 0.5 },
      lpSpec: { o1: { dir: [0, 0.6, 0.8] }, o2: { dir: [0, 0.6, -0.8] } },
      text: 'I–O 键形成，O–Cl 键同时断开。', orb: '电子流进 σ*。',
    },
    { title: '产物：HOI 与 Cl⁻', ep: 1, pos: G[2], q: { Cl: '−' }, bonds: { 'I-O': 1, 'O-Cl': 0 }, lp: { i1: 0, c1: 1 }, lpSpec: { o1: { dir: [0.2, 0.55, 0.81] }, o2: { dir: [0.2, 0.55, -0.81] } }, text: '产物与 Cl⁺ 转移完全相同，只看产物分不清走的是哪条路。' },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.55, type: 'R', label: 'HOCl + I⁻' }, { id: 'TS1', x: 0.5, E: 0.9, type: 'TS', label: '进攻 O‡' }, { id: 'P', x: 1, E: 0.15, type: 'P', label: 'HOI + Cl⁻' }] },
};

const rx: Reaction = {
  id: 'hypochlorite-iodide',
  module: 'main-group-redox',
  equation: 'HOCl + I⁻ → HOI + Cl⁻',
  netCharge: -1,
  view: { target: [0, 0, 0], dir: [0.15, 0.25, 1], dist: 11 },
  atoms: [{ id: 'Cl', el: 'Cl' }, { id: 'I', el: 'I' }, { id: 'O', el: 'O' }, { id: 'H', el: 'H' }],
  bonds: [{ a: 'O', b: 'Cl', o: 1 }, { a: 'O', b: 'H', o: 1 }, { a: 'I', b: 'Cl', o: 0 }, { a: 'I', b: 'O', o: 0 }],
  lps: [
    ...hal3('Cl', 'O'), { id: 'c1', atom: 'Cl', toward: 'I', on: 0 }, ...hal3('I', 'Cl'), { id: 'i1', atom: 'I', toward: 'Cl' },
    { id: 'o1', atom: 'O', tet: ['Cl', 'H'], k: 0 }, { id: 'o2', atom: 'O', tet: ['Cl', 'H'], k: 1 }, { id: 'o3', atom: 'O', toward: 'Cl', on: 0 },
  ],
  orbitals: [sigmaStar('sn', 'I', 'Cl', 'O'), sigmaStar('s2', 'O', 'I', 'Cl')],
  arrows: [
    { id: 'at', from: { lp: 'i1' }, to: { atom: 'Cl' }, side: [0, 1, 0] }, { id: 'lv', from: { bond: ['Cl', 'O'] }, to: { atom: 'O' }, side: [0, 1, 0] },
    { id: 'a2', from: { lp: 'o3' }, to: { atom: 'I' }, side: [0, -1, 0] }, { id: 'l2', from: { bond: ['I', 'Cl'] }, to: { atom: 'Cl' }, side: [0, 1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：HOCl 与 I⁻', ep: 0, pos: F[0], q: { I: '−', Cl: 'δ+' }, arrows: ['at', 'lv'], orbs: ['sn'],
      text: 'HOCl 中 Cl 与电负性更大的 O 相连，氧化数是 +1，带部分正电荷。I⁻ 是软的亲核试剂，进攻 Cl。',
      orb: 'I⁻ 的孤对电子（HOMO）与 Cl–O 的 σ*（LUMO）同相重叠。σ* 在 Cl 上的系数比在 O 上大，进攻点因此是 Cl。',
    },
    {
      title: '过渡态 1：Cl 转移给 I', ts: true, ep: 0.2, pos: F[1], q: { I: 'δ−', O: 'δ−' }, arrows: ['at', 'lv'], orbs: ['sn'], bonds: { 'I-Cl': 0.5, 'O-Cl': 0.5 }, lp: { i1: 0.5, o3: 0.5 }, lpSpec: halSpec('Cl', 'O', 90),
      text: 'Cl 从 O 转到 I 上，相当于转移了一个 Cl⁺，也就是转移了两个电子。溶液中的酸或水同时给 O 递上质子，帮助 O 离开。', orb: '电子流进 σ*，Cl–O 键断开。',
    },
    {
      title: 'ICl 与 OH⁻', ep: 0.42, pos: F[2], q: { O: '−' }, bonds: { 'I-Cl': 1, 'O-Cl': 0 }, lp: { i1: 0, o3: 1 }, lpSpec: halSpec('Cl', 'I'),
      text: '得到氯化碘 ICl。I 的电负性比 Cl 小，现在带部分正电荷的是 I。',
    },
    {
      title: 'OH⁻ 移到 I 的另一侧', ep: 0.52, pos: F[3], q: { O: '−', I: 'δ+' }, arrows: ['a2', 'l2'], orbs: ['s2'], lpSpec: { o3: { toward: 'I' }, o1: { tet: ['I', 'H'], k: 0 }, o2: { tet: ['I', 'H'], k: 1 } },
      text: '水中到处是水和 OH⁻，进攻 I 的不一定是刚才离开的那一个；图中为了原子守恒，用同一个来画。', orb: 'O 的孤对电子与 I–Cl 的 σ* 在 I 外侧的大瓣同相重叠。',
    },
    {
      title: '过渡态 2：ICl 水解', ts: true, ep: 0.72, pos: F[4], q: { O: 'δ−', Cl: 'δ−' }, arrows: ['a2', 'l2'], orbs: ['s2'], bonds: { 'I-O': 0.5, 'I-Cl': 0.5 }, lp: { o3: 0.5, c1: 0.5 }, lpSpec: halSpec('I', 'Cl', 90),
      text: 'Cl 带着电子对离开，成为 Cl⁻。', orb: '电子流进 I–Cl 的 σ*。',
    },
    {
      title: '产物：HOI 与 Cl⁻', ep: 1, pos: F[5], q: { Cl: '−' }, bonds: { 'I-O': 1, 'I-Cl': 0 }, lp: { o3: 0, c1: 1 }, lpSpec: halSpec('I', 'O'),
      text: 'Cl 的氧化数从 +1 降到 −1，I 从 −1 升到 +1。I⁻ 过量时，HOI 再与 I⁻ 和酸反应生成 I₂，所以次氯酸盐能使淀粉–KI 试纸变蓝。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: 'HOCl + I⁻' }, { id: 'TS1', x: 0.2, E: 0.74, type: 'TS', label: '进攻 Cl‡' }, { id: 'I', x: 0.45, E: 0.45, type: 'I', label: 'ICl + OH⁻' },
      { id: 'TS2', x: 0.72, E: 0.52, type: 'TS', label: '水解‡' }, { id: 'P', x: 1, E: 0.15, type: 'P', label: 'HOI + Cl⁻' },
    ],
  },
  variantFactor: 'way',
  variants: { oxo },
  factors: [
    {
      id: 'way', label: '转移的是什么',
      options: [
        { label: 'Cl⁺ 转移', text: 'I⁻ 进攻 Cl，先生成 ICl，再水解。σ* 在 Cl 上更大，I 与 Cl 又都是软的，现在一般采用这种描述。' },
        { label: '氧原子转移', variant: 'oxo', text: 'I⁻ 进攻 O，一步得到 HOI。早期常用的说法，产物相同。' },
      ],
    },
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: '中性、弱酸性', text: '氯以 HOCl 存在。O 可以得到质子后离开，反应极快。' },
        { label: '强碱性', dE: { TS1: 0.2 }, text: '氯以 OCl⁻ 存在，它与 I⁻ 带同种电荷，互相排斥；没有质子帮助，O 以 O²⁻ 的形式离开极困难。反应慢得多，需要水或其他酸给出质子。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：按 Cl⁺ 转移还是按氧原子转移来描述。速率研究表明，能给出质子的酸会加快反应，与 Cl 转移、O 同时得到质子的图像一致；所引论文只读到题录和摘要（待核实）。',
    'ICl 水解很快，很难直接观察到。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
