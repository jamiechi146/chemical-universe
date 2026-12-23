import type { LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { vmul, vnorm } from '../../../engine/geom.ts';
import { dz2, hal3, ligAtoms, ligBonds, ligand, type Pos } from '../helpers.ts';

/*
 * [Co(H2O)6]2+ + 4 Cl− → [CoCl4]2− + 6 H2O, one ligand at a time.
 *   1  Cl1 for w1 (−x)      2  Cl2 for w2 (+x) → trans-[CoCl2(H2O)4]
 *   3  w3 (+y) and w4 (−y) leave, the other four fold from a square into a tetrahedron (S4 axis = y)
 *   4  Cl3 for w5           5  Cl4 for w6
 * Every water leaves along or beside the axis of its site. Ionic counting, Co–L dative.
 * Typical lengths (Å): Co–O 2.09 (octahedral), 1.99 (tetrahedral); Co–Cl 2.43 (octahedral), 2.28 (tetrahedral).
 */
const O0: Vec3 = [0, 0, 0];
const at = (d: Vec3, r: number) => vmul(vnorm(d), r);
/** water p at O with its hydrogens pointing along d */
const w = (p: string, O: Vec3, d: Vec3 = O, roll = 0): Pos => ligand(p, 'H2O', O, vnorm(d), roll);
const FAR = {
  w1: w('w1', [-3.6, 3.3, 0], [-0.6, 0.8, 0]), w2: w('w2', [3.6, 3.3, 0], [0.6, 0.8, 0]), w3: w('w3', [0, 4.5, 0]), w4: w('w4', [0, -4.9, 0]),
  w5: w('w5', [-1.7, -3.2, 3.1], [-0.3, -0.7, 0.65]), w6: w('w6', [1.7, -3.2, -3.1], [0.3, -0.7, -0.65]),
};
/* corners of the tetrahedron */
const T = { a: [-0.816, 0.577, 0] as Vec3, b: [0.816, 0.577, 0] as Vec3, c: [0, -0.577, 0.816] as Vec3, d: [0, -0.577, -0.816] as Vec3 };
/* half-way between square and tetrahedron */
const H = { a: [-0.94, 0.33, 0] as Vec3, b: [0.94, 0.33, 0] as Vec3, c: [0, -0.33, 0.94] as Vec3, d: [0, -0.33, -0.94] as Vec3 };
const wait = { Cl1: [-4.9, -1.3, 0] as Vec3, Cl2: [4.9, -1.3, 0] as Vec3, Cl3: [5.3, -4.2, 0] as Vec3, Cl4: [-5.3, -4.2, 0] as Vec3 };
const oct = { w1: w('w1', [-2.09, 0, 0]), w2: w('w2', [2.09, 0, 0]), w3: w('w3', [0, 2.09, 0]), w4: w('w4', [0, -2.09, 0]), w5: w('w5', [0, 0, 2.09]), w6: w('w6', [0, 0, -2.09]) };
const f = (cl: Partial<typeof wait>, ws: Partial<typeof FAR>): Pos => ({ Co: O0, ...wait, ...cl, ...Object.assign({}, ...Object.values({ ...FAR, ...ws })) });
const c12 = { Cl1: [-2.43, 0, 0] as Vec3, Cl2: [2.43, 0, 0] as Vec3 };
const tt = { w5: w('w5', at(T.c, 1.99)), w6: w('w6', at(T.d, 1.99)) };
const tc = { Cl1: at(T.a, 2.28), Cl2: at(T.b, 2.28) };
const F: Pos[] = [
  f({}, oct),
  f({ Cl1: at([-0.85, -0.53, 0], 3.05) }, { ...oct, w1: w('w1', at([-0.86, 0.51, 0], 2.7)) }),
  f({ Cl1: c12.Cl1 }, { ...oct, w1: FAR.w1 }),
  f({ Cl1: c12.Cl1, Cl2: at([0.85, -0.53, 0], 3.05) }, { ...oct, w1: FAR.w1, w2: w('w2', at([0.86, 0.51, 0], 2.7)) }),
  f(c12, { w3: oct.w3, w4: oct.w4, w5: oct.w5, w6: oct.w6 }),
  f({ Cl1: at(H.a, 2.36), Cl2: at(H.b, 2.36) }, { w3: w('w3', [0, 2.85, 0]), w4: w('w4', [0, -2.85, 0]), w5: w('w5', at(H.c, 2.04)), w6: w('w6', at(H.d, 2.04)) }),
  f(tc, tt),
  f({ ...tc, Cl3: at([0.82, -0.57, 0.1], 2.95) }, { ...tt, w5: w('w5', at([-0.25, -0.56, 0.79], 2.5)) }),
  f({ ...tc, Cl3: at(T.c, 2.28) }, { w6: tt.w6 }),
  f({ ...tc, Cl3: at(T.c, 2.28), Cl4: at([-0.82, -0.57, -0.1], 2.95) }, { w6: w('w6', at([0.25, -0.56, -0.79], 2.5)) }),
  f({ ...tc, Cl3: at(T.c, 2.28), Cl4: at(T.d, 2.28) }, {}),
];
const WS = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6'];
const CL = ['Cl1', 'Cl2', 'Cl3', 'Cl4'];
const chg = { Co: '2+', ...Object.fromEntries(CL.map((c) => [c, '−'])) };
const o: MetalState = { ox: 2, d: 7, ve: 19, unpaired: 3, spin: 'high', why: '弱场高自旋 d⁷，两个电子在反键的 e_g 轨道，不受 18 电子规则约束' };
const t: MetalState = { ox: 2, d: 7, ve: 15, unpaired: 3, spin: 'high', why: '四面体弱场配合物，四个配体共给出 8 个电子，不受 18 电子规则约束' };
const lps: LpDef[] = [
  ...CL.flatMap((c): LpDef[] => [...hal3(c, 'Co'), { id: c + 'm', atom: c, toward: 'Co' }]),
  ...WS.flatMap((p): LpDef[] => [{ id: p + 'm', atom: p, toward: 'Co', on: 0 }, { id: p + 'f', atom: p, opp: [p + 'a', p + 'b', 'Co'] }]),
];
const swap = (c: string, p: string, side: Vec3, out: Vec3) => [
  { id: 'e' + c, from: { lp: c + 'm' }, to: { atom: 'Co' }, side }, { id: 'l' + p, from: { bond: ['Co', p] as [string, string] }, to: { atom: p }, side: out },
];

const rx: Reaction = {
  id: 'cobalt-chloride',
  module: 'octahedral-substitution',
  equation: '[Co(H₂O)₆]²⁺ + 4Cl⁻ ⇌ [CoCl₄]²⁻ + 6H₂O',
  netCharge: -2,
  view: { target: O0, dir: [0.35, 0.22, 1], dist: 16 },
  atoms: [{ id: 'Co', el: 'Co' }, ...CL.map((id) => ({ id, el: 'Cl' })), ...WS.flatMap((p) => ligAtoms(p, 'H2O'))],
  bonds: [...CL.map((c) => ({ a: 'Co', b: c, o: 0, dative: c })), ...WS.flatMap((p) => [{ a: 'Co', b: p, o: 1, dative: p }, ...ligBonds(p, 'H2O')])],
  lps,
  simplified: '六个水和四个 Cl⁻ 依次交换，溶液里的平衡其实同时存在多种物种；其余的溶剂水没有画出。',
  fields: [{ metal: 'Co', z: 'w3', x: 'Cl1', ligands: [...WS.map((a) => ({ a, s: 0.8, p: 0.12, r0: 2.09 })), ...CL.map((a) => ({ a, s: 0.62, p: 0.12, r0: 2.43 }))] }],
  orbitals: [
    { id: 's1', lobes: [{ at: 'Cl1', toward: 'Co', len: 1.2, w: 0.8, ph: 1 }, { at: 'Cl1', away: 'Co', len: 0.7, w: 0.5, ph: -1 }, ...dz2('Co', [-1, 0, 0], 1)] },
  ],
  arrows: [
    ...swap('Cl1', 'w1', [0, -1, 0], [0, 1, 0]), ...swap('Cl2', 'w2', [0, -1, 0], [0, 1, 0]),
    { id: 'lw3', from: { bond: ['Co', 'w3'] }, to: { atom: 'w3' }, side: [1, 0, 0] }, { id: 'lw4', from: { bond: ['Co', 'w4'] }, to: { atom: 'w4' }, side: [1, 0, 0] },
    ...swap('Cl3', 'w5', [0, -1, 0], [-1, 0, 0]), ...swap('Cl4', 'w6', [0, -1, 0], [1, 0, 0]),
  ],
  keyframes: [
    {
      title: '反应物：粉红色的 [Co(H₂O)₆]²⁺', ep: 0, pos: F[0], q: chg, metals: { Co: o }, arrows: ['eCl1', 'lw1'], orbs: ['s1'],
      text: 'Co(II) 是高自旋 d⁷，六个水排成八面体。两个电子在反键的 e_g 轨道里，Co–O 键不太牢，水换得很快。',
      orb: 'Cl⁻ 的孤对电子与 Co 的 d(z²)（沿这条键的方向）同相重叠，形成 Co–Cl σ 键。',
    },
    {
      title: '过渡态 1：Cl⁻ 换掉一个水', ts: true, ep: 0.1, pos: F[1], q: chg, arrows: ['eCl1', 'lw1'], orbs: ['s1'], bonds: { 'Co-w1': 0.4, 'Co-Cl1': 0.35 }, lp: { w1m: 0.6, Cl1m: 0.65 },
      text: '水先往外走，Cl⁻ 从旁边补上。', orb: '新的 σ 键形成，旧的 Co–OH₂ 键断开。',
    },
    { title: '[CoCl(H₂O)₅]⁺', ep: 0.2, pos: F[2], q: chg, metals: { Co: o }, arrows: ['eCl2', 'lw2'], bonds: { 'Co-w1': 0, 'Co-Cl1': 1 }, lp: { w1m: 1, Cl1m: 0 }, text: '仍是八面体，颜色变化不大。Cl⁻ 不多时，反应就停在这附近。' },
    { title: '过渡态 2：第二个 Cl⁻ 进入', ts: true, ep: 0.3, pos: F[3], q: chg, arrows: ['eCl2', 'lw2'], bonds: { 'Co-w2': 0.4, 'Co-Cl2': 0.35 }, lp: { w2m: 0.6, Cl2m: 0.65 }, text: '与第一步相同。' },
    {
      title: '[CoCl₂(H₂O)₄]：还是六配位', ep: 0.4, pos: F[4], q: chg, metals: { Co: o }, arrows: ['lw3', 'lw4'], bonds: { 'Co-w2': 0, 'Co-Cl2': 1 }, lp: { w2m: 1, Cl2m: 0 },
      text: 'Cl⁻ 比水大，又带负电荷，互相排斥，六配位开始显得拥挤。图中画反式，粉红色的氯化钴晶体 CoCl₂·6H₂O 里就有这种单元。',
    },
    {
      title: '过渡态 3：失去两个水，变成四面体', ts: true, ep: 0.52, pos: F[5], q: chg, arrows: ['lw3', 'lw4'], bonds: { 'Co-w3': 0.4, 'Co-w4': 0.4 }, lp: { w3m: 0.6, w4m: 0.6 },
      text: '上下两个水离开，留下的四个配体不再待在同一平面，向四面体折过去。两个水一起离开是简化的画法。',
    },
    {
      title: '四面体的 [CoCl₂(H₂O)₂]', ep: 0.62, pos: F[6], q: chg, metals: { Co: t }, arrows: ['eCl3', 'lw5'], bonds: { 'Co-w3': 0, 'Co-w4': 0 }, lp: { w3m: 1, w4m: 1 },
      text: '看右侧的 d 轨道图：八面体是三低两高，四面体倒过来，两低三高，而且分裂小得多。单电子始终是三个，不需要翻转自旋。',
    },
    { title: '过渡态 4：第三个 Cl⁻ 进入', ts: true, ep: 0.72, pos: F[7], q: chg, arrows: ['eCl3', 'lw5'], bonds: { 'Co-w5': 0.45, 'Co-Cl3': 0.4 }, lp: { w5m: 0.55, Cl3m: 0.6 }, text: '四面体周围有空间，Cl⁻ 可以从一个面的中央靠近，再把对面方向上的水挤走。' },
    { title: '[CoCl₃(H₂O)]⁻', ep: 0.81, pos: F[8], q: chg, metals: { Co: t }, arrows: ['eCl4', 'lw6'], bonds: { 'Co-w5': 0, 'Co-Cl3': 1 }, lp: { w5m: 1, Cl3m: 0 }, text: '溶液已经明显变蓝。' },
    { title: '过渡态 5：第四个 Cl⁻ 进入', ts: true, ep: 0.9, pos: F[9], q: chg, arrows: ['eCl4', 'lw6'], bonds: { 'Co-w6': 0.45, 'Co-Cl4': 0.4 }, lp: { w6m: 0.55, Cl4m: 0.6 }, text: '最后一个水被换掉。' },
    {
      title: '产物：深蓝色的 [CoCl₄]²⁻ 与 6H₂O', ep: 1, pos: F[10], q: chg, metals: { Co: t }, bonds: { 'Co-w6': 0, 'Co-Cl4': 1 }, lp: { w6m: 1, Cl4m: 0 },
      text: '四面体没有对称中心，d–d 跃迁不再被宇称选律严格禁阻，所以蓝色比原来的粉红色深得多。粒子数由 5 个变成 7 个，熵增大，但反应吸热。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.32, type: 'R', label: '[Co(H₂O)₆]²⁺' }, { id: 'TS1', x: 0.1, E: 0.52, type: 'TS', label: '‡' }, { id: 'I1', x: 0.2, E: 0.36, type: 'I', label: 'CoCl(H₂O)₅' }, { id: 'TS2', x: 0.3, E: 0.55, type: 'TS', label: '‡' },
      { id: 'I2', x: 0.4, E: 0.42, type: 'I', label: 'CoCl₂(H₂O)₄' }, { id: 'TS3', x: 0.52, E: 0.76, type: 'TS', label: '变形‡' }, { id: 'I3', x: 0.62, E: 0.6, type: 'I', label: 'CoCl₂(H₂O)₂' }, { id: 'TS4', x: 0.72, E: 0.7, type: 'TS', label: '‡' },
      { id: 'I4', x: 0.81, E: 0.56, type: 'I', label: 'CoCl₃(H₂O)' }, { id: 'TS5', x: 0.9, E: 0.67, type: 'TS', label: '‡' }, { id: 'P', x: 1, E: 0.52, type: 'P', label: '[CoCl₄]²⁻' },
    ],
  },
  factors: [
    {
      id: 'T', label: '温度',
      options: [
        { label: '室温', text: 'Cl⁻ 浓度合适时，粉红色与蓝色的离子都不少，溶液呈紫色。' },
        { label: '加热', dE: { I3: -0.1, TS4: -0.1, I4: -0.14, TS5: -0.14, P: -0.24 }, text: '反应吸热、熵增大，升温使平衡移向 [CoCl₄]²⁻，溶液变蓝。图中的升降按吉布斯能的变化来画。' },
        { label: '用冰冷却', dE: { I3: 0.06, TS4: 0.06, I4: 0.09, TS5: 0.09, P: 0.14 }, text: '平衡移回 [Co(H₂O)₆]²⁺，溶液变成粉红色。' },
      ],
    },
    {
      id: 'c', label: '浓度',
      options: [
        { label: '加浓盐酸', dE: { P: -0.16, I4: -0.1, TS5: -0.1 }, text: 'Cl⁻ 增多，平衡右移，变蓝。' },
        { label: '加水稀释', dE: { P: 0.2, I4: 0.12, TS5: 0.12 }, text: 'Cl⁻ 变稀，平衡左移，变回粉红色。变色硅胶用的也是这个变化：干燥时蓝色，吸水后粉红色。' },
      ],
      def: 0,
    },
    {
      id: 'm', label: '金属离子',
      options: [
        { label: 'Co²⁺（d⁷）', text: '高自旋 d⁷ 在八面体和四面体中的配体场稳定化能相差不大，所以两种构型容易互变。' },
        { label: 'Ni²⁺（d⁸）', dE: { TS3: 0.1, I3: 0.18, TS4: 0.18, I4: 0.2, TS5: 0.2, P: 0.22 }, text: 'd⁸ 在八面体中的稳定化能大得多，水溶液中很难变成四面体的 [NiCl₄]²⁻。' },
        { label: 'Zn²⁺（d¹⁰）', dE: { I3: -0.1, TS4: -0.1, I4: -0.12, TS5: -0.12, P: -0.1 }, text: 'd 轨道全满，没有配体场稳定化能，四面体很常见，但没有 d–d 跃迁，始终无色。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：六配位在哪一步变成四配位没有定论。水溶液里 [CoCl]⁺、CoCl₂、[CoCl₃]⁻ 各带几个水，不同实验的归属不完全一致；图中让构型在 CoCl₂ 这一步改变，只是一种常见的画法（待核实）。',
    'd 轨道图的坐标轴沿 Co–OH₂ 与 Co–Cl 方向选定，变成四面体后没有换轴，所以图中较低的两个标为 z² 和 xy；按四面体惯用的坐标轴，它们叫 z² 和 x²−y²（e 组）。',
    '图中的能量是配合物、Cl⁻ 和水的整体定性示意；键长取典型值。',
  ],
};
export default rx;
