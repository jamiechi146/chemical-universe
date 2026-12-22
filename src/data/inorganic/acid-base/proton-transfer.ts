import type { Keyframe, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { lp3 } from '../../organic/helpers.ts';
import { ammonia, protonArrows, protonOrbs, water, waterLps, type Pos } from '../helpers.ts';

/*
 * HCl + H2O → H3O+ + Cl− (default) and H3O+ + NH3 → H2O + NH4+ (variant). The donor, the proton and the acceptor lie
 * on the x axis. Bond lengths (Å): H–Cl 1.27, O–H 0.97, H3O+ 0.99, NH4+ 1.02; the transition state is close to midway.
 */
const X: Vec3 = [1, 0, 0];
const MX: Vec3 = [-1, 0, 0];
const hcl = (cl: number, h: number, o: number): Pos => ({ Cl: [cl, 0, 0], H: [h, 0, 0], ...water('O', [o, 0, 0], MX, 30) });
const F: Pos[] = [hcl(-2.05, -0.78, 1.0), hcl(-1.75, -0.2, 1.02), hcl(-2.0, -0.02, 0.98)];
const nh = (o: number, h: number, n: number): Pos => ({ ...water('O', [o, 0, 0], X, 30), H: [h, 0, 0], ...ammonia('N', [n, 0, 0], MX, 0) });
const G: Pos[] = [nh(-1.35, -0.35, 1.3), nh(-1.25, -0.08, 1.2), nh(-1.45, 0.2, 1.22)];

const ammoniaBranch: Partial<ReactionBody> = {
  equation: 'H₃O⁺ + NH₃ → H₂O + NH₄⁺（水溶液）',
  netCharge: 1,
  atoms: [{ id: 'O', el: 'O' }, { id: 'Oa', el: 'H' }, { id: 'Ob', el: 'H' }, { id: 'H', el: 'H' }, { id: 'N', el: 'N' }, { id: 'Na', el: 'H' }, { id: 'Nb', el: 'H' }, { id: 'Nc', el: 'H' }],
  bonds: [{ a: 'O', b: 'Oa', o: 1 }, { a: 'O', b: 'Ob', o: 1 }, { a: 'O', b: 'H', o: 1 }, { a: 'N', b: 'H', o: 0 }, ...['a', 'b', 'c'].map((k) => ({ a: 'N', b: 'N' + k, o: 1 }))],
  lps: [...waterLps('O', 'H', 0), { id: 'n', atom: 'N', toward: 'H' }],
  orbitals: [{ id: 'pt', lobes: protonOrbs('O', 'H', 'N'), nodes: [{ between: ['O', 'H'], r: 0.6 }] }],
  arrows: protonArrows('O', 'H', 'N', 'n'),
  keyframes: [
    {
      title: '反应物：H₃O⁺ 与 NH₃', ep: 0, pos: G[0], q: { O: '+' }, arrows: ['NH', 'OH'], orbs: ['pt'],
      text: 'NH₃ 比 H₂O 更容易给出孤对电子：N 的电负性比 O 小，对孤对电子的吸引较弱，所以 NH₃ 是更强的碱。',
      orb: 'N 的孤对电子（HOMO）与 O–H 的 σ*（LUMO）同相重叠：电子流进 σ*，O–H 键随之减弱。',
    },
    {
      title: '过渡态：质子在 O 与 N 之间', ts: true, ep: 0.45, pos: G[1], q: { O: 'δ+', N: 'δ+' }, arrows: ['NH', 'OH'], orbs: ['pt'],
      bonds: { 'O-H': 0.55, 'N-H': 0.45 }, lp: { O1: 0.45, n: 0.55 },
      text: '质子沿 O···N 连线移动。这一步几乎没有能垒，反应快慢只取决于两者在水中相遇的速度。',
      orb: 'O–H 的电子对退回 O，N 的孤对电子变成 N–H 成键电子。',
    },
    {
      title: '产物：NH₄⁺ 与 H₂O', ep: 1, pos: G[2], q: { N: '+' },
      bonds: { 'O-H': 0, 'N-H': 1 }, lp: { O1: 1, n: 0 },
      text: '质子从较强的酸 H₃O⁺ 转到较强的碱 NH₃，生成较弱的酸 NH₄⁺ 和较弱的碱 H₂O，平衡偏向右边。四个 N–H 键完全相同。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.62, type: 'R', label: 'H₃O⁺ + NH₃' },
      { id: 'TS', x: 0.45, E: 0.68, type: 'TS', label: '‡' },
      { id: 'P', x: 1, E: 0.12, type: 'P', label: 'NH₄⁺ + H₂O' },
    ],
  },
};

const keyframes: Keyframe[] = [
  {
    title: '反应物：HCl 与 H₂O（氢键）', ep: 0, pos: F[0], q: { H: 'δ+', Cl: 'δ−' }, arrows: ['OH', 'ClH'], orbs: ['pt'],
    text: 'HCl 是极性分子，H 带部分正电荷。水分子的一对孤对电子朝向这个 H，先形成氢键。水是碱（接受质子），HCl 是酸（给出质子）。',
    orb: '水的孤对电子（HOMO）与 H–Cl 的 σ*（LUMO）同相重叠：电子流进 σ*，H–Cl 键随之减弱。',
  },
  {
    title: '过渡态：质子在 Cl 与 O 之间', ts: true, ep: 0.45, pos: F[1], q: { Cl: 'δ−', O: 'δ+' }, arrows: ['OH', 'ClH'], orbs: ['pt'],
    bonds: { 'Cl-H': 0.5, 'O-H': 0.5 }, lp: { c4: 0.5, O1: 0.5 },
    text: 'O–H 键形成的同时，H–Cl 键断裂，两者同步进行，所以溶液里从来没有“裸露”的 H⁺。在水中这一步几乎没有能垒。',
    orb: 'H–Cl 的成键电子对退回 Cl，水的孤对电子变成 O–H 成键电子。',
  },
  {
    title: '产物：H₃O⁺ 与 Cl⁻', ep: 1, pos: F[2], q: { O: '+', Cl: '−' },
    bonds: { 'Cl-H': 0, 'O-H': 1 }, lp: { c4: 1, O1: 0 },
    text: 'H₃O⁺ 是三角锥形，三个 O–H 键完全相同，正电荷由整个离子分担。周围的水继续稳定两个离子，稀溶液中 HCl 几乎全部电离。',
  },
];

const rx: Reaction = {
  id: 'proton-transfer',
  module: 'acid-base',
  equation: 'HCl + H₂O → H₃O⁺ + Cl⁻（水溶液）',
  netCharge: 0,
  view: { target: [0, 0, 0], dir: [0.15, 0.3, 1], dist: 9 },
  atoms: [{ id: 'Cl', el: 'Cl' }, { id: 'H', el: 'H' }, { id: 'O', el: 'O' }, { id: 'Oa', el: 'H' }, { id: 'Ob', el: 'H' }],
  bonds: [{ a: 'Cl', b: 'H', o: 1 }, { a: 'O', b: 'H', o: 0 }, { a: 'O', b: 'Oa', o: 1 }, { a: 'O', b: 'Ob', o: 1 }],
  lps: [...lp3('Cl', 'H'), { id: 'c4', atom: 'Cl', toward: 'H', on: 0 }, ...waterLps('O', 'H')],
  simplified: '只画出直接参与的分子。周围的水没有画，但它们对稳定离子必不可少：单独一个 HCl 和一个 H₂O 不会电离。',
  orbitals: [{ id: 'pt', lobes: protonOrbs('Cl', 'H', 'O'), nodes: [{ between: ['Cl', 'H'], r: 0.6 }] }],
  arrows: protonArrows('Cl', 'H', 'O', 'O1'),
  keyframes,
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.55, type: 'R', label: 'HCl + H₂O' },
      { id: 'TS', x: 0.45, E: 0.62, type: 'TS', label: '‡' },
      { id: 'P', x: 1, E: 0.12, type: 'P', label: 'H₃O⁺ + Cl⁻' },
    ],
  },
  variantFactor: 'pair',
  variants: { nh3: ammoniaBranch },
  factors: [
    {
      id: 'pair', label: '哪一对酸碱',
      options: [
        { label: 'HCl + H₂O', text: 'HCl 是强酸：Cl⁻ 接受质子的能力比 H₂O 弱得多，质子留在水上。' },
        { label: 'H₃O⁺ + NH₃', variant: 'nh3', text: '质子总是从较强的酸转到较强的碱。NH₃ 的碱性比 H₂O 强，所以 H₃O⁺ 把质子交给 NH₃。' },
      ],
    },
    {
      id: 'strength', label: '酸的强弱（默认为强酸）',
      options: [
        { label: '强酸', text: '产物比反应物稳定得多，电离几乎完全。' },
        { label: '弱酸（例如 HF）', dE: { P: 0.5, TS: 0.08 }, text: 'H–F 键强得多，而且 F⁻ 是比 Cl⁻ 强的碱，会把质子夺回来。产物的能量高于反应物，平衡偏向左边，只有一小部分电离。' },
      ],
    },
    {
      id: 'medium', label: '环境',
      options: [
        { label: '水溶液', text: '水分子包围并稳定 H₃O⁺ 和 Cl⁻，这是电离能够发生的主要原因。' },
        { label: '气相（没有溶剂）', dE: { P: 0.75, TS: 0.3 }, text: '没有水稳定离子，把正负电荷分开要付出很高的能量，HCl 分子保持完整。' },
      ],
    },
  ],
  caveats: [
    '质子转移往往不止涉及两个分子：在水中，质子会继续沿氢键传给下一个水分子，见“质子在水中的接力传递”。',
    '过渡态的位置和高度是定性示意；键长取典型值。',
  ],
};
export default rx;
