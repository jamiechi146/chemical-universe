// IN-K47 螯合效应与大环效应（知识页，可视化类型 energy-cycle 的 pairs 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { CycleData } from '../../../knowledge/energy-cycle.ts';

const MI = 'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014';
const ST = 'J. W. Steed, J. L. Atwood, Supramolecular Chemistry, 3rd ed., Wiley, 2022';

const data: CycleData = {
  mode: 'pairs',
  pairs: [
    {
      id: 'cd', label: 'Cd²⁺：4 CH₃NH₂ 与 2 en', effect: 'chelate',
      open: { label: 'Cd(CH₃NH₂)₄²⁺', k: 4, dH: -57.3, dS: -67.3 },
      closed: { label: 'Cd(en)₂²⁺', k: 2, dH: -56.5, dS: 14.1 },
      lgK: [Math.log10(3.3e6), Math.log10(4.0e10)],
      source: `${MI}：表 10.2（25 °C，水溶液）`,
      why: '两边都形成 4 个 Cd–N 键，ΔH 几乎相同。用 2 个 en 代替 4 个甲胺时，少束缚两个分子，净增加两个自由运动的分子，熵因此更有利。',
    },
    {
      id: 'cu', label: 'Cu²⁺：2 NH₃ 与 1 en', effect: 'chelate',
      open: { label: 'Cu(NH₃)₂²⁺', k: 2, dH: -46.4, dS: -8 },
      closed: { label: 'Cu(en)²⁺', k: 1, dH: -54.4, dS: 23 },
      lgK: [Math.log10(4.5e7), Math.log10(4.4e10)],
      source: `${MI}：表 10.2（25 °C，水溶液）`,
      why: '熵仍然有利，但 ΔH 也更负了 8 kJ/mol。常见的解释是 en 的烷基使 N 的给电子能力更强。这里焓也有贡献，不能只用熵来解释。',
    },
    {
      id: 'zn', label: 'Zn²⁺：开链四胺与大环四胺', effect: 'macrocycle',
      open: { label: 'Zn(开链四胺)²⁺', k: 1, dH: -44.4, dS: (19.8 / 298) * 1000 },
      closed: { label: 'Zn(大环四胺)²⁺', k: 1, dH: -61.9, dS: (25.6 / 298) * 1000 },
      lgK: [11.25, 15.34],
      source: `${ST}：表 1.6（298 K；书中给 −TΔS，这里换算成 ΔS）`,
      why: '两种配体都是四齿，各束缚一个分子，所以不能用分子数来解释。大环在配位以前就已经排好，孤对电子之间的排斥在合成时已经“付过”；它的溶剂化也较弱，要断开的氢键少，所以焓更有利。大环柔性小，配位时失去的构象自由度也少。',
    },
    {
      id: 'k', label: 'K⁺：开链聚醚 EG5 与 18-冠-6（甲醇）', effect: 'macrocycle',
      open: { label: 'K(EG5)⁺', k: 1, dH: -36.4, dS: -84 },
      closed: { label: 'K(18-冠-6)⁺', k: 1, dH: -56.0, dS: -71 },
      lgK: [11368 / (8.314462618 * 298 * Math.LN10), 34842 / (8.314462618 * 298 * Math.LN10)],
      csolv: 792 / 32.042,
      source: `${ST}：表 3.4（298 K，甲醇溶液）；甲醇密度 0.792 g/cm³ 取自 Brown 第 12 版习题`,
      why: 'EG5 是五甘醇二甲醚，与 18-冠-6 一样有 6 个 O。冠醚更稳定，大约五分之四来自焓，其余来自熵。它的六个 O 已经朝向空腔，而 EG5 要先从伸展的形状卷起来。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'chelate-effect',
  title: '螯合效应与大环效应（Chelate and macrocyclic effects）',
  viz: 'energy-cycle',
  data,
  defaults: { sys: 'cd', T: 298, x: false },
  formulas: [
    {
      tex: String.raw`\Delta G^\circ=\Delta H^\circ-T\Delta S^\circ=-RT\ln K`,
      note: '由量热或 lg K 随温度的变化得到 ΔH° 和 ΔS°。这里假定两者在 273–373 K 内不随温度改变，离 298 K 越远，误差越大。',
    },
    {
      tex: String.raw`\Delta\Delta G^\circ=\Delta G^\circ_{\text{环}}-\Delta G^\circ_{\text{链}}=\Delta\Delta H^\circ-T\,\Delta\Delta S^\circ`,
      note: '两个配合物之差，也就是配体置换反应的 ΔG°。负值表示螯合或大环配合物更稳定。只有给电子原子的种类和数目相近时，才能把差值归因于成环。',
    },
    {
      tex: String.raw`K_x=K_c\,(c_{\text{溶剂}})^{k},\qquad \Delta S^\circ_x=\Delta S^\circ_c+kR\ln c_{\text{溶剂}}`,
      note: '把浓度单位由 mol/L 换成摩尔分数，适用于稀溶液。k 是结合的配体数；水的浓度约 55.3 mol/L。两边 k 不同时，差值随单位改变。',
    },
  ],
  conventions: [
    '反应都写成水合（或溶剂化）金属离子与配体结合，被换下的溶剂分子不写进 K。默认的标准态是溶质 1 mol/L。',
    '能量单位 kJ/mol，熵的单位 J/(mol·K)。图中蓝色箭头画的是 −TΔS，向下表示熵有利。',
    '摩尔分数的画面只改变熵这一项。换单位不改变任何可测量的平衡浓度，只改变 ΔS° 的数值和对它的解释。',
    'Zn²⁺ 的两个四胺，书中只说是图中 Cu²⁺ 配合物的无甲基类似物，没有写出名称（待核实）。',
  ],
  steps: [
    { title: '典型的螯合效应', text: '默认比较 Cd²⁺ 的两个配合物。红色箭头（ΔH）几乎一样长，蓝色箭头方向相反，所以稳定性的差别几乎全部来自熵。' },
    { title: '改变温度', text: '拖动温度：温度越高，−TΔS 的份量越大，两者的 ΔG° 差距也越大。由焓决定的体系则变化不大。' },
    { title: '焓也有贡献的例子', text: '切换到 Cu²⁺：ΔH 相差 8 kJ/mol，约占总差值的一半。所以“螯合效应完全是熵效应”的说法并不普遍成立。' },
    { title: '换一种标准态', text: '勾选“浓度用摩尔分数”，再看 Cd²⁺：螯合配合物的优势大幅缩小。结合 4 个分子的一方与结合 2 个分子的一方，受单位的影响不同。' },
    { title: '大环效应', text: '切换到 Zn²⁺ 或 K⁺ 的体系。两边都只结合一个配体，换单位时差值不变。大环更稳定主要来自焓，同时也有熵的贡献。' },
    { title: '动力学上的螯合效应', text: '螯合配体的取代通常也更慢：一端断开后仍留在金属附近，很容易重新结合。这是速率问题，与这里的平衡常数要分开看。' },
    { title: '存在争议：焓与熵各占多少', text: '多数教材把螯合效应归因于熵。另一种观点认为，这个熵的优势有一大部分是标准态的选取造成的：K 的量纲不同，本来就不能直接比较；改用摩尔分数后，效应几乎消失，气相中的差别也很小。双方都承认的实验事实是：在通常的稀溶液里，螯合配体总能置换相应的单齿配体。' },
  ],
  crossLinks: ['inorganic/octahedral-substitution/chelation', 'inorganic/coordinated-ligands/template-macrocycle'],
  prerequisites: ['inorganic/coordination/stability-constants'],
  sources: [
    `${MI}：第 10 章，10.1.1 Thermodynamic Data（表 10.2）；第 12 章，12.4.5 The Kinetic Chelate Effect`,
    `${ST}：第 1 章，1.5.2 The Chelate Effect、1.6.1 Macrocycles and Preorganisation（表 1.6）；第 3 章，表 3.4`,
    'T. L. Brown 等, Chemistry: The Central Science, 12th ed., Pearson, 2012：第 23 章，Entropy and the Chelate Effect',
    'D. K. Cabbiness, D. W. Margerum, J. Am. Chem. Soc. 1969, 91, 6540–6541, doi:10.1021/ja01051a091（大环效应的首次提出，转引自 Steed 一书）',
  ],
};

export default item;
