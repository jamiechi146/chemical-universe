import type { Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { hal3, halSpec, protonArrows, protonOrbs, sigmaStar, water, waterLps, type Pos } from '../helpers.ts';

/*
 * Default (alkaline): Cl2 + OH− → HOCl + Cl−, then HOCl + OH− → OCl− + H2O.
 * Variant (neutral): Cl2 + 2 H2O → HOCl + H3O+ + Cl−, the second water takes the proton in the same step.
 * Attack along x: O (left) – Cl1 – Cl2. Lengths (Å): Cl–Cl 1.99, O–Cl 1.69 (HOCl), 1.69 (OCl−).
 */
const DH: Vec3 = vnorm([-0.25, -0.97, 0]);
const f = (o: number, c2: number, h: number, q: number, y = 0): Pos => {
  const O: Vec3 = [-o, 0, 0];
  const Q = vfrom(O, DH, q);
  return { O, Cl1: [0, 0, 0], Cl2: [c2, y, 0], H: vfrom(O, DH, h), Q, Qh: vfrom(Q, vnorm([-0.75, -0.3, 0.58]), 0.96) };
};
const F: Pos[] = [f(3.2, 1.99, 0.96, 3.6), f(2.25, 2.3, 0.96, 3.3), f(1.69, 3.7, 0.98, 2.75, -0.6), f(1.69, 4.0, 1.22, 2.44, -0.8), f(1.69, 4.2, 1.85, 2.81, -0.9)];

const g = (o: number, c2: number, h: number, w: number, y = 0): Pos => {
  const O: Vec3 = [-o, 0, 0];
  const W = vfrom(O, DH, w);
  return { O, Cl1: [0, 0, 0], Cl2: [c2, y, 0], H: vfrom(O, DH, h), Hb: vfrom(O, vnorm([-0.35, 0.5, 0.79]), 0.97), ...water('W', W, vmul(DH, -1), 30, [0, 0, 1]) };
};
const G: Pos[] = [g(3.1, 1.99, 0.98, 2.8), g(1.98, 2.45, 1.15, 2.42), g(1.69, 3.8, 1.75, 2.74, -0.5)];
const neutral: Partial<ReactionBody> = {
  equation: 'Cl₂ + 2H₂O ⇌ HOCl + H₃O⁺ + Cl⁻',
  netCharge: 0,
  atoms: [{ id: 'Cl1', el: 'Cl' }, { id: 'Cl2', el: 'Cl' }, { id: 'O', el: 'O' }, { id: 'H', el: 'H' }, { id: 'Hb', el: 'H' }, { id: 'W', el: 'O' }, { id: 'Wa', el: 'H' }, { id: 'Wb', el: 'H' }],
  bonds: [{ a: 'Cl1', b: 'Cl2', o: 1 }, { a: 'O', b: 'Cl1', o: 0 }, { a: 'O', b: 'H', o: 1 }, { a: 'O', b: 'Hb', o: 1 }, { a: 'W', b: 'H', o: 0 }, { a: 'W', b: 'Wa', o: 1 }, { a: 'W', b: 'Wb', o: 1 }],
  lps: [
    ...hal3('Cl1', 'Cl2'), ...hal3('Cl2', 'Cl1'), { id: 'c2', atom: 'Cl2', toward: 'Cl1', on: 0 },
    { id: 'o1', atom: 'O', toward: 'Cl1' }, { id: 'o2', atom: 'O', opp: ['H', 'Hb', 'Cl1'] }, { id: 'o3', atom: 'O', toward: 'H', on: 0 }, ...waterLps('W', 'H'),
  ],
  orbitals: [sigmaStar('sn', 'O', 'Cl1', 'Cl2')],
  arrows: [
    { id: 'at', from: { lp: 'o1' }, to: { atom: 'Cl1' }, side: [0, 1, 0] }, { id: 'lv', from: { bond: ['Cl1', 'Cl2'] }, to: { atom: 'Cl2' }, side: [0, 1, 0] }, ...protonArrows('O', 'H', 'W', 'W1', [1, 0, 0]),
  ],
  keyframes: [
    {
      title: '反应物：Cl₂ 与两个水分子', ep: 0, pos: G[0], arrows: ['at', 'lv', 'WH', 'OH'], orbs: ['sn'],
      text: '没有 OH⁻ 时，由水来进攻。水的亲核性弱，所以需要第二个水分子同时接走质子，增强进攻的 O 的给电子能力。',
      orb: '水的孤对电子与 Cl₂ 的 σ* 同相重叠。',
    },
    {
      title: '过渡态：进攻与质子转移同时进行', ts: true, ep: 0.5, pos: G[1], q: { Cl2: 'δ−', W: 'δ+' }, arrows: ['at', 'lv', 'WH', 'OH'], orbs: ['sn'],
      bonds: { 'O-Cl1': 0.5, 'Cl1-Cl2': 0.5, 'O-H': 0.5, 'W-H': 0.5 }, lp: { o1: 0.5, c2: 0.5, o3: 0.5, W1: 0.5 }, lpSpec: halSpec('Cl1', 'Cl2', 90),
      text: '正、负电荷同时出现在两端，需要周围的水来稳定。', orb: '电子流进 σ*，Cl–Cl 键断开。',
    },
    {
      title: '产物：HOCl、H₃O⁺ 与 Cl⁻', ep: 1, pos: G[2], q: { Cl2: '−', W: '+' }, bonds: { 'O-Cl1': 1, 'Cl1-Cl2': 0, 'O-H': 0, 'W-H': 1 }, lp: { o1: 0, c2: 1, o3: 1, W1: 0 }, lpSpec: halSpec('Cl1', 'O'),
      text: '反应可逆，平衡时大部分氯仍是 Cl₂ 分子。加酸或加 Cl⁻，平衡向左，放出氯气：所以含氯漂白剂不能与酸性清洁剂混用。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.35, type: 'R', label: 'Cl₂ + H₂O' }, { id: 'TS1', x: 0.5, E: 0.85, type: 'TS', label: '‡' }, { id: 'P', x: 1, E: 0.42, type: 'P', label: 'HOCl + HCl' }] },
};

const rx: Reaction = {
  id: 'chlorine-hydrolysis',
  module: 'main-group-redox',
  equation: 'Cl₂ + 2OH⁻ → OCl⁻ + Cl⁻ + H₂O',
  netCharge: -2,
  view: { target: [0, 0, 0], dir: [0.15, 0.25, 1], dist: 11 },
  atoms: [{ id: 'Cl1', el: 'Cl' }, { id: 'Cl2', el: 'Cl' }, { id: 'O', el: 'O' }, { id: 'H', el: 'H' }, { id: 'Q', el: 'O' }, { id: 'Qh', el: 'H' }],
  bonds: [{ a: 'Cl1', b: 'Cl2', o: 1 }, { a: 'O', b: 'Cl1', o: 0 }, { a: 'O', b: 'H', o: 1 }, { a: 'Q', b: 'H', o: 0 }, { a: 'Q', b: 'Qh', o: 1 }],
  lps: [
    ...hal3('Cl1', 'Cl2'), ...hal3('Cl2', 'Cl1'), { id: 'c2', atom: 'Cl2', toward: 'Cl1', on: 0 },
    { id: 'o1', atom: 'O', toward: 'Cl1' }, { id: 'o2', atom: 'O', tet: ['Cl1', 'H'], k: 0 }, { id: 'o3', atom: 'O', tet: ['Cl1', 'H'], k: 1 }, { id: 'o4', atom: 'O', toward: 'H', on: 0 },
    { id: 'q1', atom: 'Q', toward: 'H' }, { id: 'q2', atom: 'Q', tet: ['H', 'Qh'], k: 0 }, { id: 'q3', atom: 'Q', tet: ['H', 'Qh'], k: 1 },
  ],
  orbitals: [sigmaStar('sn', 'O', 'Cl1', 'Cl2'), { id: 'pt', lobes: protonOrbs('O', 'H', 'Q', 0.85), nodes: [{ between: ['O', 'H'], r: 0.5 }] }],
  arrows: [
    { id: 'at', from: { lp: 'o1' }, to: { atom: 'Cl1' }, side: [0, 1, 0] }, { id: 'lv', from: { bond: ['Cl1', 'Cl2'] }, to: { atom: 'Cl2' }, side: [0, 1, 0] }, ...protonArrows('O', 'H', 'Q', 'q1', [1, 0, 0]),
  ],
  keyframes: [
    {
      title: '反应物：Cl₂ 与两个 OH⁻', ep: 0, pos: F[0], q: { O: '−', Q: '−' }, arrows: ['at', 'lv'], orbs: ['sn'],
      text: 'Cl₂ 中两个 Cl 的氧化数都是 0。OH⁻ 进攻其中一个，另一个就带着整对电子离开。',
      orb: 'OH⁻ 的孤对电子（HOMO）沿 Cl–Cl 键的延长线，与 Cl₂ 的 σ*（LUMO）同相重叠。',
    },
    {
      title: '过渡态 1：Cl–Cl 键断开', ts: true, ep: 0.22, pos: F[1], q: { O: 'δ−', Cl2: 'δ−', Q: '−' }, arrows: ['at', 'lv'], orbs: ['sn'], bonds: { 'O-Cl1': 0.5, 'Cl1-Cl2': 0.5 }, lp: { o1: 0.5, c2: 0.5 }, lpSpec: halSpec('Cl1', 'Cl2', 90),
      text: 'O–Cl–Cl 成一条直线，像发生在 Cl 上的 SN2。', orb: '电子流进 σ*，Cl–Cl 键随之断开。',
    },
    {
      title: 'HOCl 与 Cl⁻', ep: 0.5, pos: F[2], q: { Cl2: '−', Q: '−' }, arrows: ['QH', 'OH'], orbs: ['pt'], bonds: { 'O-Cl1': 1, 'Cl1-Cl2': 0 }, lp: { o1: 0, c2: 1 }, lpSpec: halSpec('Cl1', 'O'),
      text: '两个 Cl 的命运不同：得到电子对的变成 Cl⁻（氧化数 −1），与 O 相连的变成 HOCl 中的 Cl（氧化数 +1）。同一种元素一部分被还原、一部分被氧化，这叫歧化。',
      orb: '第二个 OH⁻ 的孤对电子与 O–H 的 σ* 同相重叠。',
    },
    {
      title: '过渡态 2：HOCl 失去质子', ts: true, ep: 0.7, pos: F[3], q: { O: 'δ−', Q: 'δ−', Cl2: '−' }, arrows: ['QH', 'OH'], orbs: ['pt'], bonds: { 'O-H': 0.5, 'Q-H': 0.5 }, lp: { o4: 0.5, q1: 0.5 },
      text: 'HOCl 是弱酸，在碱性溶液中很快失去质子。', orb: 'O–H 的电子对留给 O。',
    },
    {
      title: '产物：OCl⁻、Cl⁻ 与 H₂O', ep: 1, pos: F[4], q: { O: '−', Cl2: '−' }, bonds: { 'O-H': 0, 'Q-H': 1 }, lp: { o4: 1, q1: 0 },
      text: 'HOCl 变成 OCl⁻，平衡被拉向右边，所以碱性溶液能吸收大量的氯气。得到的就是漂白液。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.7, type: 'R', label: 'Cl₂ + 2OH⁻' }, { id: 'TS1', x: 0.22, E: 0.8, type: 'TS', label: '进攻 Cl‡' }, { id: 'I', x: 0.5, E: 0.4, type: 'I', label: 'HOCl + Cl⁻' },
      { id: 'TS2', x: 0.7, E: 0.46, type: 'TS', label: '质子转移‡' }, { id: 'P', x: 1, E: 0.14, type: 'P', label: 'OCl⁻ + Cl⁻' },
    ],
  },
  variantFactor: 'ph',
  variants: { neutral },
  factors: [
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: '碱性', text: 'OH⁻ 亲核性强，反应极快，而且生成 OCl⁻，进行到底。' },
        { label: '中性或酸性', variant: 'neutral', text: '由水进攻，慢得多，而且可逆，只有一部分 Cl₂ 反应。' },
      ],
    },
    {
      id: 'T', label: '温度（碱性溶液）',
      options: [
        { label: '常温', text: '停在 OCl⁻。' },
        { label: '加热', dE: { P: -0.06 }, text: 'OCl⁻ 继续歧化：3OCl⁻ → ClO₃⁻ + 2Cl⁻，得到氯酸盐。这一步在常温下很慢。' },
      ],
    },
  ],
  caveats: [
    'OH⁻ 与 Cl₂ 之间可能先形成寿命很短的 [HO–Cl–Cl]⁻，这里按一步完成画。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
