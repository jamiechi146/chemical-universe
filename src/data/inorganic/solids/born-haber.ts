// IN-K38 Born–Haber 循环与溶解的能量（知识页，可视化类型 energy-cycle 的 steps 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { Cycle, CycleData, Step } from '../../../knowledge/energy-cycle.ts';
import { EA, IE } from '../../../knowledge/element-data.ts';

const MI = 'Miessler 第 5 版';
const BR = 'Brown 第 12 版';
const C = `${BR}，附录 C`;
const T01 = '站内周期表（NIST）';
const FIG = `${BR}，图 7.11`;
const T72 = `${BR}，表 7.2`;

const sub = (el: string, dH: number, n = 1): Step => ({ id: `sub-${el}`, label: `${el}(s) → ${el}(g)：原子化`, state: '', dH: n * dH, source: C, why: `把固体 ${el} 拆成气态原子，要克服金属键，所以吸热。` });
const ion1 = (el: string): Step => ({ id: `ie1-${el}`, label: `${el}(g) → ${el}⁺(g) + e⁻：第一电离能`, state: '', dH: IE.values[el], source: T01, why: '从气态原子移走一个电子，总是吸热。' });
const ion2 = (el: string, dH: number, source: string, why: string): Step => ({ id: `ie2-${el}`, label: `${el}⁺(g) → ${el}²⁺(g) + e⁻：第二电离能`, state: '', dH, source, why });
const atomX = (el: string, dH: number, n: 1 | 2): Step => ({ id: `at-${el}`, label: `${n === 1 ? '½ ' : ''}${el}₂(g) → ${n === 1 ? '' : '2 '}${el}(g)：断开 ${el}–${el} 键`, state: '', dH: n * dH, source: C, why: `断开共价键，吸热。数值是 ${n} 倍的气态 ${el} 原子生成焓。` });
const addX = (el: string, n: 1 | 2): Step => ({ id: `ea-${el}`, label: `${n === 1 ? '' : '2 '}${el}(g) + ${n === 1 ? '' : '2 '}e⁻ → ${n === 1 ? '' : '2 '}${el}⁻(g)：结合电子`, state: '', dH: -n * EA.values[el], source: FIG, why: `卤素原子结合一个电子会放热。放出的热量远小于金属的电离能，所以单靠电子转移并不能使反应放热。` });
const lat = (ions: string, solid: string, dH?: number, source = '由循环求得', flag?: Step['flag'], why = '气态离子结合成晶体，放出大量的热。它抵消前面各步的吸热，是离子化合物稳定的主要原因。'): Step => ({ id: 'lattice', label: `${ions} → ${solid}(s)：晶格焓`, state: `${solid}(s)`, dH, source, lattice: true, flag, why });
/** fill in the state after every step */
const states = (steps: Step[], st: string[]): Step[] => {
  if (steps.length !== st.length) throw new Error('born-haber: steps and states differ in number');
  return steps.map((s, i) => ({ ...s, state: st[i] }));
};

const R0 = 'r₀ 由站内“离子晶体的典型结构”条目的晶胞参数求得；M 取自 Miessler 表 7.2，ρ = 30 pm';
const NACL_LATTICE = -(410.9 + 107.7 + 121.7 + IE.values.Na - EA.values.Cl);
const MGCL2_LATTICE = -(641.6 + 147.1 + 2 * 121.7 + IE.values.Mg + 1451 - 2 * EA.values.Cl);
const MG2 = '第二个电子仍是 3s 电子，移走它比第一个难，但还可以承受。';

const formation: Cycle[] = [
  {
    id: 'nacl', label: 'NaCl', kind: 'formation', start: 'Na(s) + ½ Cl₂(g)',
    steps: states([sub('Na', 107.7), atomX('Cl', 121.7, 1), ion1('Na'), addX('Cl', 1), lat('Na⁺(g) + Cl⁻(g)', 'NaCl')],
      ['Na(g) + ½ Cl₂(g)', 'Na(g) + Cl(g)', 'Na⁺(g) + e⁻ + Cl(g)', 'Na⁺(g) + Cl⁻(g)', 'NaCl(s)']),
    direct: { label: 'Na(s) + ½ Cl₂(g) → NaCl(s)：生成焓', dH: -410.9, source: C },
    model: { M: 1.74756, zz: 1, r: 282.0, source: R0 },
    printed: [{ dH: -788, source: `${BR}，表 8.2` }],
  },
  {
    id: 'lif', label: 'LiF', kind: 'formation', start: 'Li(s) + ½ F₂(g)',
    steps: states([
      { ...sub('Li', 161), source: `${MI}，7.2 节` },
      { ...atomX('F', 79, 1), source: `${MI}，7.2 节` },
      { ...ion1('Li'), dH: 520, source: `${MI}，7.2 节` },
      { ...addX('F', 1), source: `${MI}，7.2 节` },
      lat('Li⁺(g) + F⁻(g)', 'LiF'),
    ], ['Li(g) + ½ F₂(g)', 'Li(g) + F(g)', 'Li⁺(g) + e⁻ + F(g)', 'Li⁺(g) + F⁻(g)', 'LiF(s)']),
    direct: { label: 'Li(s) + ½ F₂(g) → LiF(s)：生成焓', dH: -618, source: `${MI}，7.2 节` },
    model: { M: 1.74756, zz: 1, r: 209, source: 'r₀ 取 Miessler 表 2.9 的晶体半径之和（90 + 119 pm）；M 取自表 7.2，ρ = 30 pm' },
    printed: [{ dH: -1050, source: `${MI}，7.2 节` }, { dH: -1030, source: `${BR}，表 8.2` }],
  },
  {
    id: 'cscl', label: 'CsCl', kind: 'formation', start: 'Cs(s) + ½ Cl₂(g)',
    steps: states([sub('Cs', 76.5), atomX('Cl', 121.7, 1), ion1('Cs'), addX('Cl', 1), lat('Cs⁺(g) + Cl⁻(g)', 'CsCl')],
      ['Cs(g) + ½ Cl₂(g)', 'Cs(g) + Cl(g)', 'Cs⁺(g) + e⁻ + Cl(g)', 'Cs⁺(g) + Cl⁻(g)', 'CsCl(s)']),
    direct: { label: 'Cs(s) + ½ Cl₂(g) → CsCl(s)：生成焓', dH: -442.8, source: C },
    model: { M: 1.76267, zz: 1, r: 356, source: 'r₀ 与 M 取自 Miessler 7.1.2 节和表 7.2，ρ = 30 pm' },
    printed: [{ dH: -657, source: `${BR}，表 8.2` }],
  },
  {
    id: 'mgcl2', label: 'MgCl₂', kind: 'formation', start: 'Mg(s) + Cl₂(g)',
    steps: states([sub('Mg', 147.1), atomX('Cl', 121.7, 2), ion1('Mg'), ion2('Mg', 1451, T72, MG2), addX('Cl', 2), lat('Mg²⁺(g) + 2 Cl⁻(g)', 'MgCl₂')],
      ['Mg(g) + Cl₂(g)', 'Mg(g) + 2 Cl(g)', 'Mg⁺(g) + e⁻ + 2 Cl(g)', 'Mg²⁺(g) + 2 e⁻ + 2 Cl(g)', 'Mg²⁺(g) + 2 Cl⁻(g)', 'MgCl₂(s)']),
    direct: { label: 'Mg(s) + Cl₂(g) → MgCl₂(s)：生成焓', dH: -641.6, source: C },
    printed: [{ dH: -2526, source: 'Ryan、Norris, Cambridge International AS & A Level Chemistry, 3rd ed., 19.1 节' }],
  },
  {
    id: 'caf2', label: 'CaF₂', kind: 'formation', start: 'Ca(s) + F₂(g)',
    steps: states([sub('Ca', 179.3), atomX('F', 80.0, 2), ion1('Ca'), ion2('Ca', 1145, `${BR}，例题 7.5`, '第二个电子仍是 4s 电子。Ca 比 Mg 大，所以两级电离能都比 Mg 小。'), addX('F', 2), lat('Ca²⁺(g) + 2 F⁻(g)', 'CaF₂')],
      ['Ca(g) + F₂(g)', 'Ca(g) + 2 F(g)', 'Ca⁺(g) + e⁻ + 2 F(g)', 'Ca²⁺(g) + 2 e⁻ + 2 F(g)', 'Ca²⁺(g) + 2 F⁻(g)', 'CaF₂(s)']),
    direct: { label: 'Ca(s) + F₂(g) → CaF₂(s)：生成焓', dH: -1219.6, source: C },
    model: { M: 2.51939, zz: 2, r: 236.6, source: R0 },
  },
  {
    id: 'mgo', label: 'MgO', kind: 'formation', start: 'Mg(s) + ½ O₂(g)',
    steps: states([
      sub('Mg', 147.1),
      { ...atomX('O', 247.5, 1), label: '½ O₂(g) → O(g)：断开 O=O 键' },
      ion1('Mg'), ion2('Mg', 1451, T72, MG2),
      { ...addX('O', 1), why: '第一个电子受到 O 原子核的吸引，放热。' },
      { id: 'ea2', label: 'O⁻(g) + e⁻ → O²⁻(g)：第二电子亲和', state: '', source: '由循环求得', why: '第二个电子要加到已经带负电的 O⁻ 上，必须克服排斥，所以强烈吸热。气态 O²⁻ 不稳定，这个值无法直接测量，只能从循环反推。教材的数值因此不一致：剑桥教材用 +798，Zumdahl 用 +878 kJ/mol。' },
      lat('Mg²⁺(g) + O²⁻(g)', 'MgO', -3795, `${BR}，表 8.2`, undefined, '离子电荷之积是 NaCl 的 4 倍，离子间距又更短，所以晶格焓约为 NaCl 的 5 倍。它补偿了两级电离能和第二电子亲和的吸热。'),
    ], ['Mg(g) + ½ O₂(g)', 'Mg(g) + O(g)', 'Mg⁺(g) + e⁻ + O(g)', 'Mg²⁺(g) + 2 e⁻ + O(g)', 'Mg²⁺(g) + e⁻ + O⁻(g)', 'Mg²⁺(g) + O²⁻(g)', 'MgO(s)']),
    direct: { label: 'Mg(s) + ½ O₂(g) → MgO(s)：生成焓', dH: -601.8, source: C },
    model: { M: 1.74756, zz: 4, r: 210.6, source: 'r₀ 与站内“晶格能与 Madelung 常数”条目相同（COD 9008671）；M 取自 Miessler 表 7.2，ρ = 30 pm' },
  },
  {
    id: 'mgcl', label: 'MgCl（假想）', kind: 'formation', start: 'Mg(s) + ½ Cl₂(g)',
    steps: states([sub('Mg', 147.1), atomX('Cl', 121.7, 1), ion1('Mg'), addX('Cl', 1), lat('Mg⁺(g) + Cl⁻(g)', 'MgCl', NACL_LATTICE, '假设与 NaCl 相同', 'assumed', '没有实测值。这里假设 Mg⁺ 与 Na⁺ 一样大，晶格焓取 NaCl 的数值。')],
      ['Mg(g) + ½ Cl₂(g)', 'Mg(g) + Cl(g)', 'Mg⁺(g) + e⁻ + Cl(g)', 'Mg⁺(g) + Cl⁻(g)', 'MgCl(s)']),
    direct: { label: 'Mg(s) + ½ Cl₂(g) → MgCl(s)：生成焓', source: '由循环求得' },
    hypothetical: '生成焓虽是负值，但 2 MgCl → MgCl₂ + Mg 还会再放出约 380 kJ 的热。所以得不到 MgCl：它不是相对于单质不稳定，而是相对于 MgCl₂ 不稳定。',
  },
  {
    id: 'nacl2', label: 'NaCl₂（假想）', kind: 'formation', start: 'Na(s) + Cl₂(g)',
    steps: states([sub('Na', 107.7), atomX('Cl', 121.7, 2), ion1('Na'), ion2('Na', 4562, T72, '第二个电子来自内层的 2p，离核近、受到的有效核电荷大，所以第二电离能是第一电离能的 9 倍。'), addX('Cl', 2), lat('Na²⁺(g) + 2 Cl⁻(g)', 'NaCl₂', MGCL2_LATTICE, '假设与 MgCl₂ 相同', 'assumed', '没有实测值。这里假设 Na²⁺ 与 Mg²⁺ 一样大，晶格焓取 MgCl₂ 的数值。')],
      ['Na(g) + Cl₂(g)', 'Na(g) + 2 Cl(g)', 'Na⁺(g) + e⁻ + 2 Cl(g)', 'Na²⁺(g) + 2 e⁻ + 2 Cl(g)', 'Na²⁺(g) + 2 Cl⁻(g)', 'NaCl₂(s)']),
    direct: { label: 'Na(s) + Cl₂(g) → NaCl₂(s)：生成焓', source: '由循环求得' },
    hypothetical: '生成焓是很大的正值。晶格焓再大，也补偿不了拆开内层电子所需的能量，所以钠只形成 Na⁺。',
  },
];

/** dissolution: lattice broken, cation and anion hydrated */
const solution = (id: string, m: string, x: string, lattice: number, hm: number, hx: number, src: string, extra: string): Cycle => ({
  id, label: `${m}${x}`, kind: 'solution', start: `${m}${x}(s)`,
  steps: [
    { id: 'lattice', label: `${m}${x}(s) → ${m}⁺(g) + ${x}⁻(g)：拆开晶格`, state: `${m}⁺(g) + ${x}⁻(g)`, dH: lattice, source: src, lattice: true, why: `晶格焓的相反数，吸热。${extra}` },
    { id: 'hyd-c', label: `${m}⁺(g) → ${m}⁺(aq)：水合`, state: `${m}⁺(aq) + ${x}⁻(g)`, dH: hm, source: src, why: '水分子的 O 端朝向阳离子，放热。离子越小，水分子靠得越近，放热越多。' },
    { id: 'hyd-a', label: `${x}⁻(g) → ${x}⁻(aq)：水合`, state: `${m}⁺(aq) + ${x}⁻(aq)`, dH: hx, source: src, why: '水分子的 H 端朝向阴离子，放热。单个离子的水合焓要靠人为的划分才能得到，不同的书可以相差几十 kJ/mol，只有正负离子之和有明确的意义。' },
  ],
  direct: { label: `${m}${x}(s) → ${m}⁺(aq) + ${x}⁻(aq)：溶解焓`, source: '由循环求得' },
});
const S = `${MI}，7.2.2 节`;
const dissolution: Cycle[] = [
  solution('s-lif', 'Li', 'F', 1025, -519, -506, S, '两种离子都小，晶格特别牢固。'),
  solution('s-lii', 'Li', 'I', 745, -519, -293, S, '大的 I⁻ 使离子间距变长，晶格较弱，而小的 Li⁺ 水合仍然很强。'),
  solution('s-csf', 'Cs', 'F', 724, -276, -506, S, '大的 Cs⁺ 使晶格较弱，而小的 F⁻ 水合仍然很强。'),
  solution('s-csi', 'Cs', 'I', 590, -276, -293, S, '两种离子都大，晶格弱，但水合更弱。'),
  solution('s-rbcl', 'Rb', 'Cl', 689, -358, -316, S, '晶格焓与两个水合焓之和只差 15，溶解焓是两个大数相减的小结果，对误差很敏感。'),
];

const data: CycleData = { mode: 'steps', cycles: [...formation, ...dissolution] };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'born-haber',
  title: 'Born–Haber 循环与溶解的能量（Born–Haber cycle and energetics of dissolution）',
  viz: 'energy-cycle',
  data,
  defaults: { cyc: 'nacl', step: 5, dr: 0 },
  formulas: [
    {
      tex: String.raw`\Delta_fH^\circ=\sum\Delta_{\mathrm{at}}H+\sum I-\sum A+\Delta_{\mathrm{latt}}H`,
      note: 'Hess 定律：焓是状态函数，经过气态离子的多步路线与直接化合的总焓变相等。I 是电离能，A 是电子亲和能（放热时取正值）。',
    },
    {
      tex: String.raw`\Delta_{\mathrm{latt}}H=\Delta_fH^\circ-\left(\sum\Delta_{\mathrm{at}}H+\sum I-\sum A\right)`,
      note: '晶格焓不能直接测量，由其余各步反推。循环中只能有一个未知量。',
    },
    {
      tex: String.raw`U=-\frac{N_AM\,|z_+z_-|e^2}{4\pi\varepsilon_0r_0}\left(1-\frac{\rho}{r_0}\right)`,
      note: 'Born–Mayer 方程，用来独立计算晶格能，与循环的结果对照。ρ 是经验常数，取 30 pm。只考虑点电荷的静电作用和短程排斥，不含色散作用和共价成分。',
    },
    {
      tex: String.raw`\Delta_{\mathrm{sol}}H=-\Delta_{\mathrm{latt}}H+\Delta_{\mathrm{hyd}}H(\mathrm M^+)+\Delta_{\mathrm{hyd}}H(\mathrm X^-)`,
      note: '溶解焓，适用于无限稀释。溶解度由 ΔG 决定，还要加上熵的贡献，所以不能只看溶解焓。',
    },
  ],
  conventions: [
    '全部是 298 K 的摩尔焓变，单位 kJ/mol，吸热为正。晶格焓指气态离子结合成晶体，是负值；Brown 等书把相反的过程称为晶格能，取正值。',
    '电离能和电子亲和能严格说是 0 K 的内能变化。按 Miessler 的做法直接当作焓变使用，误差只有几个 kJ/mol。',
    '每一步都列出出处。标“由循环求得”的数值是计算结果，标“假设”的只用于假想的化合物。各书的数据略有差别，所以同一晶格焓可以相差 10 到 20 kJ/mol。',
    '数据表“晶格焓与水合焓”由 NBS 的生成焓统一算出，写的是把晶体拆开的方向，所以取正值；数值与这里可以相差几 kJ/mol 到十几 kJ/mol。',
    'Brown 表 8.2 把 MgCl₂ 的晶格能印作 2326，与它自己的附录 C 算出的 2523 不符，疑为印刷错误，这里不采用（待核实）。',
    '改变离子间距只重算晶格这一步，按与距离成反比处理，其他各步不变，所得是假想的结果。',
  ],
  steps: [
    { title: '沿循环走一遍', text: '默认是 NaCl。依次改变“看第几步”：前三步把能量抬高，结合电子只降回一小部分，最后的晶格焓才使总结果变成放热。' },
    { title: '循环必须闭合', text: '虚线箭头是直接化合的一步，它与各步之和相等，表中的残差为 0。晶格焓就是利用这一点求出来的。' },
    { title: '与静电模型比较', text: '比较表中循环得到的晶格焓和 Born–Mayer 模型值。NaCl 和 CsCl 只差几个百分点，说明离子模型对它们相当好。' },
    { title: '为什么是 MgCl₂，不是 MgCl', text: '切换到 MgCl₂ 和假想的 MgCl。多移走一个电子要付出 1451 kJ/mol，但晶格焓增加得更多，所以 Mg 形成 2+ 离子。' },
    { title: '为什么没有 NaCl₂', text: '切换到假想的 NaCl₂，看第 4 步：第二个电子来自内层，要 4562 kJ/mol，晶格焓补不回来。' },
    { title: '溶解的能量', text: '切换到 LiF、LiI、CsF、CsI（溶解）。一大一小的离子组合晶格弱、水合强，溶解放热；两个都小或两个都大时，溶解焓接近 0 或为正。' },
    { title: '还要看熵', text: 'CsI 的溶解吸热，LiF 的溶解焓约为 0，但 CsI 饱和溶液的浓度是 LiF 的 60 倍以上。差别来自熵：小离子把周围的水排得很整齐，使溶解的熵变减小。' },
  ],
  crossLinks: ['inorganic/solids/ionic-structures', 'inorganic/main-group-redox/sodium-water'],
  prerequisites: ['inorganic/solids/lattice-energy', 'inorganic/atomic-structure/periodic-trends'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 5 章，5.3.2（LiF 的分步能量）；第 7 章，7.2 Thermodynamics of Ionic Crystal Formation；表 2.9',
    'T. L. Brown 等, Chemistry: The Central Science, 12th ed., Pearson, 2012：第 8 章，8.2 Ionic Bonding（Born–Haber 循环）；表 7.2、图 7.11、附录 C',
    'L. Ryan, R. Norris, Cambridge International AS & A Level Chemistry Coursebook, 3rd ed., Cambridge University Press：第 19 章 Lattice energy',
    'S. S. Zumdahl 等, Chemistry, 11th ed., Cengage, 2024：第 8 章（O 的第二电子亲和能）',
  ],
};

export default item;
