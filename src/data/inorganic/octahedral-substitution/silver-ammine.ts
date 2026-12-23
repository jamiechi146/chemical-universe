import type { LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { ammonia, ligAtoms, ligBonds, type Pos } from '../helpers.ts';

/*
 * AgCl(s) + 2 NH3 → [Ag(NH3)2]+ + Cl−, shown on one corner of the solid: the cube Ag4Cl4 cut from the rock-salt lattice
 * (edge 2.77 Å), standing on its body diagonal: Ag1 at the +x corner, Cla/Clb/Clc its neighbours, Ag2–Ag4 behind, Cld at −x.
 *   1  NH3 (N1) binds Ag1, Ag1–Cla breaks    2  NH3 (N2) binds, Ag1–Clb and Ag1–Clc break
 *   3  Cla, now held by two Ag+ only, leaves
 * Ionic counting: Ag 1+, Cl −, every Ag–Cl and Ag–N bond dative. Ag–N 2.12 Å in the linear complex.
 */
const K = 2.77 / Math.sqrt(3);
const RHO = 2.77 * Math.sqrt(2 / 3);
const pt = (x: number, az: number): Vec3 => [x, RHO * Math.cos(az * D2R), RHO * Math.sin(az * D2R)];
const cube: Pos = { Clb: pt(K / 2, 120), Clc: pt(K / 2, 240), Ag2: pt(-K / 2, 60), Ag3: pt(-K / 2, 180), Ag4: pt(-K / 2, 300), Cld: [-1.5 * K, 0, 0] };
const A0: Vec3 = pt(K / 2, 0);
/** Ag1, direction and distance of the two ammonias (from Ag1), Cla */
const f = (ag: Vec3, d1: Vec3, r1: number, d2: Vec3, r2: number, cla: Vec3 = A0): Pos => {
  const u1 = vnorm(d1);
  const u2 = vnorm(d2);
  return { ...cube, Ag1: ag, Cla: cla, ...ammonia('N1', vfrom(ag, u1, r1), vmul(u1, -1), 0, [0, 0, 1]), ...ammonia('N2', vfrom(ag, u2, r2), vmul(u2, -1), 0, [0, 0, 1]) };
};
const F: Pos[] = [
  f([1.5 * K, 0, 0], [0.62, 0.78, 0], 3.9, [0.75, -0.66, 0], 4.6),
  f([2.62, -0.25, 0], [0.55, 0.84, 0], 2.7, [0.75, -0.66, 0], 4.4),
  f([2.72, -0.5, 0], [0.62, 0.78, 0], 2.2, [0.7, -0.71, 0], 4.0),
  f([3.7, -0.2, 0], [0.3, 0.95, 0], 2.16, [0.35, -0.94, 0], 2.6),
  f([5.3, 0, 0], [0, 1, 0], 2.12, [0, -1, 0], 2.12),
  f([5.4, 0, 0], [0, 1, 0], 2.12, [0, -1, 0], 2.12, [1.0, 3.35, 0]),
  f([5.5, 0, 0], [0, 1, 0], 2.12, [0, -1, 0], 2.12, [1.6, 5.0, 0]),
];
/* neighbours of each chloride */
const NB: Record<string, string[]> = { Cla: ['Ag1', 'Ag2', 'Ag4'], Clb: ['Ag1', 'Ag2', 'Ag3'], Clc: ['Ag1', 'Ag3', 'Ag4'], Cld: ['Ag2', 'Ag3', 'Ag4'] };
const CL = Object.keys(NB);
const chg = { ...Object.fromEntries(['Ag1', 'Ag2', 'Ag3', 'Ag4'].map((a) => [a, '+'])), ...Object.fromEntries(CL.map((c) => [c, '−'])) };
const ag = (n: number): MetalState => ({ ox: 1, d: 10, ve: 10 + 2 * n, unpaired: 0, why: n === 2 ? 'd¹⁰，直线形二配位在 Ag(I) 中很常见，只有 14 个价电子' : 'd¹⁰，晶体角上的 Ag⁺ 只画出三个邻居，不受 18 电子规则约束' });
const lps: LpDef[] = [
  ...CL.flatMap((c): LpDef[] => [...NB[c].map((a): LpDef => ({ id: `${c}-${a}`, atom: c, toward: a, on: 0 })), { id: c + 'f', atom: c, opp: NB[c] }]),
  { id: 'n1', atom: 'N1', toward: 'Ag1' }, { id: 'n2', atom: 'N2', toward: 'Ag1' },
];
const s5 = (n: string) => [{ at: n, toward: 'Ag1', len: 1.3, w: 0.85, ph: 1 as const }, { at: 'Ag1', shape: 's' as const, w: 2.1, ph: 1 as const }];

const rx: Reaction = {
  id: 'silver-ammine',
  module: 'octahedral-substitution',
  equation: 'AgCl(s) + 2NH₃ → [Ag(NH₃)₂]⁺ + Cl⁻',
  netCharge: 0,
  view: { target: [1.5, 0, 0], dir: [0.12, 0.25, 1], dist: 14 },
  atoms: [
    ...['Ag1', 'Ag2', 'Ag3', 'Ag4'].map((id) => ({ id, el: 'Ag', lab: 'Ag' })), ...CL.map((id) => ({ id, el: 'Cl', lab: 'Cl' })), ...ligAtoms('N1', 'NH3'), ...ligAtoms('N2', 'NH3'),
  ],
  bonds: [
    ...CL.flatMap((c) => NB[c].map((a) => ({ a, b: c, o: 1, dative: c }))), { a: 'Ag1', b: 'N1', o: 0, dative: 'N1' }, { a: 'Ag1', b: 'N2', o: 0, dative: 'N2' }, ...ligBonds('N1', 'NH3'), ...ligBonds('N2', 'NH3'),
  ],
  lps,
  spectators: ['Ag2', 'Ag3', 'Ag4', 'Cld'],
  simplified: '固体只画出表面一个角上的 4 个 Ag⁺ 和 4 个 Cl⁻，后面还连着整块晶体；溶剂水没有画出。',
  orbitals: [
    { id: 'o1', lobes: s5('N1') }, { id: 'o2', lobes: s5('N2') },
  ],
  arrows: [
    { id: 'e1', from: { lp: 'n1' }, to: { atom: 'Ag1' }, side: [1, 0, 0] }, { id: 'la', from: { bond: ['Ag1', 'Cla'] }, to: { atom: 'Cla' }, side: [0.6, 0.8, 0] },
    { id: 'e2', from: { lp: 'n2' }, to: { atom: 'Ag1' }, side: [1, 0, 0] }, { id: 'lb', from: { bond: ['Ag1', 'Clb'] }, to: { atom: 'Clb' }, side: [0, -1, 0.3] }, { id: 'lc', from: { bond: ['Ag1', 'Clc'] }, to: { atom: 'Clc' }, side: [0, 1, 0] },
    { id: 'l2', from: { bond: ['Ag2', 'Cla'] }, to: { atom: 'Cla' }, side: [-1, 0, 0] }, { id: 'l4', from: { bond: ['Ag4', 'Cla'] }, to: { atom: 'Cla' }, side: [-1, 0, 0] },
  ],
  keyframes: [
    {
      title: '反应物：AgCl 固体的一角与 NH₃', ep: 0, pos: F[0], q: chg, metals: { Ag1: ag(3) }, arrows: ['e1', 'la'], orbs: ['o1'],
      text: 'AgCl 难溶于水。晶体内部每个离子有六个邻居，角上的 Ag⁺ 邻居少，最容易离开。氨水中的 NH₃ 用孤对电子接近它。',
      orb: 'NH₃ 的孤对电子与 Ag⁺ 空的 5s 轨道同相重叠，形成 Ag–N σ 键。',
    },
    {
      title: '过渡态 1：第一个 NH₃ 配位', ts: true, ep: 0.18, pos: F[1], q: chg, arrows: ['e1', 'la'], orbs: ['o1'], bonds: { 'Ag1-N1': 0.45, 'Ag1-Cla': 0.4 }, lp: { n1: 0.55, 'Cla-Ag1': 0.6 },
      text: 'Ag–N 键形成，Ag⁺ 与一个 Cl⁻ 之间的作用减弱。', orb: 'N 的电子对流进 Ag⁺ 的 5s 轨道。',
    },
    {
      title: 'Ag⁺ 被拉出一半', ep: 0.36, pos: F[2], q: chg, metals: { Ag1: ag(3) }, arrows: ['e2', 'lb', 'lc'], orbs: ['o2'], bonds: { 'Ag1-N1': 1, 'Ag1-Cla': 0 }, lp: { n1: 0, 'Cla-Ag1': 1 },
      text: '这个 Ag⁺ 连着一个 NH₃ 和两个 Cl⁻。第二个 NH₃ 从另一侧靠近。', orb: '第二个 NH₃ 的孤对电子同样与 Ag⁺ 的 5s 轨道重叠。',
    },
    {
      title: '过渡态 2：Ag⁺ 离开晶体', ts: true, ep: 0.54, pos: F[3], q: chg, arrows: ['e2', 'lb', 'lc'], orbs: ['o2'], bonds: { 'Ag1-N2': 0.45, 'Ag1-Clb': 0.35, 'Ag1-Clc': 0.35 }, lp: { n2: 0.55, 'Clb-Ag1': 0.65, 'Clc-Ag1': 0.65 },
      text: '第二个 NH₃ 配位，剩下的两个 Ag⁺⋯Cl⁻ 作用断开。', orb: '两个 NH₃ 趋向 Ag⁺ 的两侧。',
    },
    {
      title: '直线形的 [Ag(NH₃)₂]⁺', ep: 0.7, pos: F[4], q: chg, metals: { Ag1: ag(2) }, arrows: ['l2', 'l4'], bonds: { 'Ag1-N2': 1, 'Ag1-Clb': 0, 'Ag1-Clc': 0 }, lp: { n2: 0, 'Clb-Ag1': 1, 'Clc-Ag1': 1 },
      text: 'N–Ag–N 是 180°。Ag⁺ 是 d¹⁰，5s 与 5p（以及 4d）轨道混合后指向相反的两侧，所以常见直线形二配位。晶体一角现在多出负电荷。',
    },
    {
      title: '过渡态 3：Cl⁻ 离开晶体', ts: true, ep: 0.84, pos: F[5], q: chg, arrows: ['l2', 'l4'], bonds: { 'Ag2-Cla': 0.4, 'Ag4-Cla': 0.4 }, lp: { 'Cla-Ag2': 0.6, 'Cla-Ag4': 0.6 },
      text: '少了一个邻居的 Cl⁻ 被水拉走。水合没有画出。',
    },
    {
      title: '产物：[Ag(NH₃)₂]⁺ 与 Cl⁻', ep: 1, pos: F[6], q: chg, metals: { Ag1: ag(2) }, bonds: { 'Ag2-Cla': 0, 'Ag4-Cla': 0 }, lp: { 'Cla-Ag2': 1, 'Cla-Ag4': 1 },
      lpSpec: { 'Cla-Ag1': { dir: [0.94, -0.33, 0] }, 'Cla-Ag2': { dir: [-0.47, -0.33, 0.82] }, 'Cla-Ag4': { dir: [-0.47, -0.33, -0.82] }, Claf: { dir: [0, 1, 0] } },
      text: '溶液里的自由 Ag⁺ 被 NH₃ 结合，浓度降得很低，AgCl 就继续溶解，直到平衡。氧化数没有变化。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.38, type: 'R', label: 'AgCl + 2NH₃' }, { id: 'TS1', x: 0.18, E: 0.6, type: 'TS', label: '配位‡' }, { id: 'I1', x: 0.36, E: 0.5, type: 'I', label: '一个 NH₃' },
      { id: 'TS2', x: 0.54, E: 0.7, type: 'TS', label: 'Ag⁺ 离开‡' }, { id: 'I2', x: 0.7, E: 0.54, type: 'I', label: '[Ag(NH₃)₂]⁺' }, { id: 'TS3', x: 0.84, E: 0.63, type: 'TS', label: 'Cl⁻ 离开‡' }, { id: 'P', x: 1, E: 0.46, type: 'P', label: '溶解' },
    ],
  },
  factors: [
    {
      id: 'x', label: '卤化银',
      options: [
        { label: 'AgCl', text: '溶度积 1.8 × 10⁻¹⁰。溶解的平衡常数仍小于 1，但氨水稍浓就能溶解不少。' },
        { label: 'AgBr', dE: { P: 0.12, I2: 0.08, TS3: 0.1 }, text: '溶度积 5.2 × 10⁻¹³，更难溶，只微溶于浓氨水。' },
        { label: 'AgI', dE: { P: 0.26, I2: 0.18, TS3: 0.2, TS2: 0.06 }, text: 'Ag⁺ 与 I⁻ 都软，Ag–I 的共价成分多，溶度积最小，氨水中几乎不溶。用氨水可以区分这三种沉淀。' },
      ],
    },
    {
      id: 'l', label: '加什么配体',
      options: [
        { label: 'NH₃', text: '与 Ag⁺ 形成中等稳定的配离子。' },
        { label: 'S₂O₃²⁻', dE: { P: -0.24, I2: -0.18, TS3: -0.18, TS2: -0.06 }, text: 'S 是软的配位原子，与软的 Ag⁺ 结合更牢，连 AgBr 也能溶解。黑白照相的定影就用它。' },
        { label: 'CN⁻', dE: { P: -0.34, I2: -0.28, TS3: -0.28, TS2: -0.08 }, text: '生成极稳定的 [Ag(CN)₂]⁻，三种卤化银都能溶解。氰化物剧毒。' },
      ],
    },
    {
      id: 'h', label: '再加酸',
      options: [
        { label: '不加', text: '溶液保持澄清。' },
        { label: '加硝酸', dE: { P: 0.3, I2: 0.2, TS3: 0.22 }, text: 'H⁺ 与 NH₃ 结合成 NH₄⁺，Ag⁺ 失去配体，又与 Cl⁻ 沉淀成白色的 AgCl。这是检验 Cl⁻ 的一步。' },
      ],
    },
  ],
  caveats: [
    '真实的溶解发生在整个晶体表面，也可能先溶出少量 Ag⁺，再在溶液中与 NH₃ 结合；图中画成 NH₃ 直接把 Ag⁺ 带离表面，先后顺序是示意（待核实）。',
    'Ag⁺ 与 Cl⁻ 之间主要是离子作用，图中的连线表示相邻关系，不是普通的共价键。',
    '银氨溶液久置会析出易爆炸的物质，应现用现配，用后加酸处理。',
    'Ag–N 键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
