import type { Keyframe, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { bound, dz2, hal3, ligAtoms, ligBonds, ligIds, ligand, type Pos } from '../helpers.ts';

/*
 * [Co(NH3)5Cl]2+ + H2O → [Co(NH3)5(H2O)]3+ + Cl−, dissociative interchange (Id).
 * Co at the origin, Cl on +x, N5 trans to it; N1–N4 at (0, ±1, ±1)/√2, so water W enters above and Cl− leaves below
 * between two of them (both in the xy plane). Ionic counting, all Co–L bonds dative.
 * Typical lengths (Å): Co–N 1.96, Co–Cl 2.27, Co–OH2 1.95.
 */
const q = Math.SQRT1_2;
const EQ: Vec3[] = [[0, q, q], [0, q, -q], [0, -q, -q], [0, -q, q]];
const O0: Vec3 = [0, 0, 0];
const X: Vec3 = [1, 0, 0];
const f = (cl: Vec3, w: Vec3, dw: Vec3, n = 1.96): Pos => {
  const p: Pos = { Co: O0, Cl: cl, ...ligand('W', 'H2O', w, dw, 90) };
  EQ.forEach((d, i) => Object.assign(p, bound(`N${i + 1}`, 'NH3', O0, d, n, 30 * i)));
  return Object.assign(p, bound('N5', 'NH3', O0, [-1, 0, 0], n));
};
const F: Pos[] = [
  f([2.27, 0, 0], [2.4, 3.6, 0], [0.35, 0.94, 0]),
  f([2.55, -0.25, 0], [2.25, 2.6, 0], [0.55, 0.84, 0], 1.95),
  f([3.1, -1.05, 0], [2.1, 1.75, 0], [0.75, 0.66, 0], 1.95),
  f([3.3, -2.3, 0], [1.95, 0, 0], X),
  f([3.6, -3.4, 0], [1.95, 0, 0], X),
];
const AM = ['N1', 'N2', 'N3', 'N4', 'N5'];
const co: MetalState = { ox: 3, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const charge = { Co: '3+', Cl: '−' };
const lps: LpDef[] = [
  ...hal3('Cl', 'Co'), { id: 'cm', atom: 'Cl', toward: 'Co', on: 0 },
  { id: 'wm', atom: 'W', toward: 'Co' }, { id: 'wf', atom: 'W', opp: ['Wa', 'Wb', 'Co'] },
];
const keyframes: Keyframe[] = [
  {
    title: '反应物：[Co(NH₃)₅Cl]²⁺，水在外层', ep: 0, pos: F[0], q: charge, metals: { Co: co }, arrows: ['lv'], orbs: ['sg'],
    text: 'Co(III) 是低自旋 d⁶，6 个 d 电子填满 t₂g，配合物很惰性。它被溶剂水包围着，图中只画出将要进来的那一个。',
    orb: 'Cl⁻ 的孤对电子与 Co 的 d(z²) 成 σ 键。d(z²) 是空的 e_g 轨道，Co–Cl 键伸长时能量降低，可以准备接受别的配体。',
  },
  {
    title: 'Co–Cl 键伸长', ep: 0.3, pos: F[1], q: charge, metals: { Co: co }, arrows: ['lv'],
    text: 'Cl⁻ 先往外走，水还没有真正靠近。溶剂水用氢键拉住 Cl⁻，帮助它离开（没有画出）。',
  },
  {
    title: '过渡态：Cl⁻ 几乎离开，水刚刚靠近', ts: true, ep: 0.5, pos: F[2], q: charge, arrows: ['lv', 'en'], orbs: ['en'], bonds: { 'Co-Cl': 0.35, 'Co-W': 0.2 }, lp: { cm: 0.65, wm: 0.8 },
    text: '旧键断得多，新键成得少，叫作解离性的交换（I_d）。所以速率主要由离去的配体决定，与进来的是谁关系不大。',
    orb: 'Co 空的 d(z²) 朝向空位，水的孤对电子开始与它同相重叠。',
  },
  {
    title: '水进入配位层', ep: 0.8, pos: F[3], q: charge, metals: { Co: co }, bonds: { 'Co-Cl': 0, 'Co-W': 1 }, lp: { cm: 1, wm: 0 },
    text: '水占据 Cl⁻ 留下的位置，Cl⁻ 还在外层。其余五个 NH₃ 没有参加反应。',
  },
  {
    title: '产物：[Co(NH₃)₅(H₂O)]³⁺ 与 Cl⁻', ep: 1, pos: F[4], q: charge, metals: { Co: co },
    text: '溶液从紫红色变成橙红色。Co 的氧化数一直是 +3。配位水连在 +3 价的金属上，比普通的水酸性强得多。',
  },
];

const rx: Reaction = {
  id: 'aquation',
  module: 'octahedral-substitution',
  equation: '[Co(NH₃)₅Cl]²⁺ + H₂O → [Co(NH₃)₅(H₂O)]³⁺ + Cl⁻（酸性水溶液）',
  netCharge: 2,
  view: { target: [1, 0, 0], dir: [0.2, 0.2, 1], dist: 12 },
  atoms: [{ id: 'Co', el: 'Co' }, { id: 'Cl', el: 'Cl' }, ...ligAtoms('W', 'H2O'), ...AM.flatMap((n) => ligAtoms(n, 'NH3'))],
  bonds: [
    { a: 'Co', b: 'Cl', o: 1, dative: 'Cl' }, { a: 'Co', b: 'W', o: 0, dative: 'W' }, ...ligBonds('W', 'H2O'), ...AM.flatMap((n) => [{ a: 'Co', b: n, o: 1, dative: n }, ...ligBonds(n, 'NH3')]),
  ],
  lps,
  spectators: AM.flatMap((n) => ligIds(n, 'NH3')),
  simplified: '溶剂水只画一个：进入配位层的那一个。',
  fields: [{ metal: 'Co', z: 'N5', x: 'N1', ligands: [...AM.map((a) => ({ a, s: 1, r0: 1.96 })), { a: 'Cl', s: 0.65, p: 0.12, r0: 2.27 }, { a: 'W', s: 0.8, p: 0.12, r0: 1.95 }] }],
  orbitals: [
    { id: 'sg', lobes: [{ at: 'Cl', toward: 'Co', len: 1.05, w: 0.72, ph: 1 }, { at: 'Cl', away: 'Co', len: 0.65, w: 0.5, ph: -1 }, ...dz2('Co', X, 1)] },
    { id: 'en', lobes: [{ at: 'W', toward: 'Co', len: 1.1, w: 0.75, ph: 1 }, ...dz2('Co', X, 1)] },
  ],
  arrows: [
    { id: 'lv', from: { bond: ['Co', 'Cl'] }, to: { atom: 'Cl' }, side: [0, -1, 0] },
    { id: 'en', from: { lp: 'wm' }, to: { atom: 'Co' }, side: [-0.6, 0.8, 0] },
  ],
  keyframes,
  profile: { points: [{ id: 'R', x: 0, E: 0.35, type: 'R', label: '反应物' }, { id: 'TS', x: 0.5, E: 0.88, type: 'TS', label: 'Co–Cl 断裂‡' }, { id: 'P', x: 1, E: 0.3, type: 'P', label: '水合物 + Cl⁻' }] },
  factors: [
    {
      id: 'x', label: '离去的配体（[Co(NH₃)₅X]²⁺）',
      options: [
        { label: 'Cl⁻', text: '25 °C 时速率常数约 10⁻⁵·⁸ s⁻¹，半衰期以天计。' },
        { label: 'Br⁻、I⁻、NO₃⁻', dE: { TS: -0.05, P: -0.05 }, text: '与 Co(III) 结合较弱，离开得更快，NO₃⁻ 最快。' },
        { label: 'F⁻', dE: { TS: 0.08, P: 0.12 }, text: '结合最强，比 Cl⁻ 慢十倍以上。把速率常数的对数对平衡常数的对数作图，得到一条直线：键越强，断得越慢，说明过渡态中 X⁻ 已经基本离开。' },
      ],
    },
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: '酸性、中性', text: '进攻的是水，速率与 pH 无关。' },
        { label: '碱性', dE: { TS: -0.2, P: -0.12 }, jump: 'conjugate-base', text: 'OH⁻ 先从一个 NH₃ 上夺走质子，生成的 NH₂⁻ 把 Cl⁻ 推出去，反应快得多。机理不同。' },
      ],
    },
    {
      id: 'c', label: '配合物的电荷',
      options: [
        { label: '2+：[Co(NH₃)₅Cl]²⁺', text: '正电荷吸引 Cl⁻。' },
        { label: '1+：trans-[Co(NH₃)₄Cl₂]⁺', dE: { TS: -0.09 }, text: '正电荷少，带负电的配体较容易离开，水合更快。电荷越正、解离越慢，这也是解离机理的证据。图中的降低只是示意。' },
      ],
    },
  ],
  caveats: [
    '按 I_d 机理画：Cl⁻ 离开与水进入在同一步中，但以断键为主。没有直接检出五配位的中间体。',
    '能量图是定性示意；键长取典型值，过渡态的几何没有对照计算结果（待核实）。',
  ],
};
export default rx;
