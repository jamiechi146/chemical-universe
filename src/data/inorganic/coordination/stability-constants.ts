// IN-K46 逐级稳定常数与物种分布（知识页，可视化类型 speciation）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { SpData } from '../../../knowledge/speciation.ts';

const lg = (...x: number[]) => x.map((v) => 10 ** v);
const MI = 'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014';
const ST = 'J. W. Steed, J. L. Atwood, Supramolecular Chemistry, 3rd ed., Wiley, 2022';
const HA = 'D. C. Harris, C. A. Lucy, Quantitative Chemical Analysis, 10th ed., W. H. Freeman, 2020';

const data: SpData = {
  systems: [
    {
      id: 'ni-nh3', label: 'Ni²⁺ – NH₃', ligand: 'NH₃', sites: 6,
      species: ['Ni²⁺', 'Ni(NH₃)²⁺', 'Ni(NH₃)₂²⁺', 'Ni(NH₃)₃²⁺', 'Ni(NH₃)₄²⁺', 'Ni(NH₃)₅²⁺', 'Ni(NH₃)₆²⁺'],
      K: lg(2.8, 2.24, 1.73, 1.19, 0.75, 0.03),
      source: `${ST}：1.5.3 节（lg K₁–K₆）`,
      note: '六个常数逐级变小，相邻两级只差 0.4 到 0.7 个数量级。所以没有哪一种中间物能占绝大多数，溶液里总是几种配合物并存。',
    },
    {
      id: 'cu-nh3', label: 'Cu²⁺ – NH₃', ligand: 'NH₃', sites: 4,
      species: ['Cu²⁺', 'Cu(NH₃)²⁺', 'Cu(NH₃)₂²⁺', 'Cu(NH₃)₃²⁺', 'Cu(NH₃)₄²⁺'],
      K: lg(3.99, 3.34, 2.73, 1.97),
      source: `${HA}：附录 I（30 °C，离子强度 0；书中给 lg β，这里相减得到 lg K）`,
      note: 'Cu²⁺ 的 d⁹ 构型使两个轴向位置结合很弱，通常只数平面上的四个 NH₃。统计因子因此按四个位置计算。',
    },
    {
      id: 'ag-nh3', label: 'Ag⁺ – NH₃', ligand: 'NH₃', sites: 2,
      species: ['Ag⁺', 'Ag(NH₃)⁺', 'Ag(NH₃)₂⁺'],
      K: lg(3.31, 3.92),
      source: `${HA}：附录 I（25 °C，离子强度 0；书中给 lg β，这里相减得到 lg K）`,
      note: '这里 K₂ 比 K₁ 大，与一般规律相反：第二个 NH₃ 结合得更牢。Ag(NH₃)⁺ 因此始终是少数。常见的解释是配位方式由水合离子变为直线形两配位。',
    },
    {
      id: 'cu-en', label: 'Cu²⁺ – en', ligand: 'en',
      species: ['Cu²⁺', 'Cu(en)²⁺', 'Cu(en)₂²⁺', 'Cu(en)₃²⁺'],
      K: [3e10, 1e9, 0.1], approx: [2],
      source: `${MI}：第 10 章习题 10.4（25 °C；K₃ 原书标为估计值）`,
      note: '前两步很强，第三步几乎不发生。第三个 en 必须占据一个轴向位置，而 d⁹ 的 Cu²⁺ 有 Jahn–Teller 伸长，轴向的键很弱。',
    },
    {
      id: 'ni-en', label: 'Ni²⁺ – en', ligand: 'en',
      species: ['Ni²⁺', 'Ni(en)²⁺', 'Ni(en)₂²⁺', 'Ni(en)₃²⁺'],
      K: [2e7, 1e6, 1e4],
      source: `${MI}：第 10 章习题 10.4（25 °C）`,
      note: 'Ni²⁺ 是 d⁸，没有 Jahn–Teller 伸长，第三个 en 照样结合得很牢。与 Cu²⁺ 比较，差别全在 K₃。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'stability-constants',
  title: '逐级稳定常数与物种分布（Stepwise stability constants and speciation）',
  viz: 'speciation',
  data,
  defaults: { sys: 'ni-nh3', axis: 'free', lgL: -2, lgM: -2, ratio: 4, step: 1, d: 0, stat: false },
  formulas: [
    {
      tex: String.raw`K_i=\frac{[\mathrm{ML}_i]}{[\mathrm{ML}_{i-1}][\mathrm{L}]},\quad \beta_n=\frac{[\mathrm{ML}_n]}{[\mathrm M][\mathrm L]^n}`,
      note: '逐级稳定常数 K 与累积稳定常数 β；βₙ 等于 K₁ 到 Kₙ 的乘积。M 指水合离子，被换下的水不写进表达式。用浓度代替活度，只在离子强度固定时才是常数。',
    },
    {
      tex: String.raw`\alpha_i=\frac{\beta_i[\mathrm L]^i}{\sum_{j=0}^{n}\beta_j[\mathrm L]^j},\qquad \beta_0=1`,
      note: '各物种占金属总量的份额。它只取决于游离配体的浓度 [L]，与金属总量无关。前提是只生成单核配合物。',
    },
    {
      tex: String.raw`c_{\mathrm L}=[\mathrm L]+c_{\mathrm M}\,\bar n,\qquad \bar n=\sum_i i\,\alpha_i`,
      note: '配体的质量守恒。已知两个总浓度时，由它解出 [L]。右边随 [L] 单调增加，所以只有一个解。',
    },
    {
      tex: String.raw`\frac{K_{i+1}}{K_i}=\frac{(N-i)\,i}{(N-i+1)(i+1)}`,
      note: '统计因子：N 个等价而且互不影响的位置。空位越来越少，可脱落的配体越来越多，所以 K 逐级减小。只适用于单齿配体。',
    },
  ],
  conventions: [
    'K 的单位是 L·mol⁻¹，相当于以 1 mol/L 为标准浓度。lg 指以 10 为底的对数。',
    '横轴有两种：游离配体的浓度，或配体总量与金属总量之比。前者是计算的自变量，后者才是配溶液时能直接控制的量。',
    '没有计入配体的质子化（如 NH₃ 变成 NH₄⁺）和金属的水解。实际溶液要在足够碱、又不析出氢氧化物的条件下才接近这里的结果。',
    '各组常数来自不同的书，温度和离子强度不完全相同，不宜比较小的差别。“改变 lg K”得到的是假想数值。',
  ],
  steps: [
    { title: '拖动游离配体浓度', text: '默认是 Ni²⁺ 与 NH₃。向右拖动 lg[L]：金属依次变成 1、2、3……配位的物种，每条曲线先升后降。各曲线在任何位置相加都等于 1。' },
    { title: '交点就是 lg K', text: '相邻两种物种的曲线相交时，两者一样多，这时 lg[L] = −lg K。用表中的数值对照图上的交点。' },
    { title: '换成总浓度', text: '把横轴改为“总配体 : 总金属”。比值取 6 时，也得不到纯的 Ni(NH₃)₆²⁺，因为后几步的 K 很小，还要有大量游离的 NH₃。把总金属浓度调低，配合物会进一步解离。' },
    { title: '统计因子', text: '打开“只按统计因子算的曲线”。实测的常数降得比统计预期更快，说明先结合的配体还会削弱后面的结合，例如配体之间的排斥。' },
    { title: 'K₂ 大于 K₁', text: '切换到 Ag⁺ – NH₃：中间物 Ag(NH₃)⁺ 的份额一直不高。把第 2 步的 lg K 调小，它的峰就升高。' },
    { title: '比较两个 en 体系', text: '切换 Cu²⁺ – en 与 Ni²⁺ – en。前者停在两个 en，后者能接上第三个，原因是 Cu²⁺ 的 Jahn–Teller 伸长。' },
  ],
  crossLinks: ['inorganic/coordination/chelate-effect', 'inorganic/octahedral-substitution/copper-ammine', 'inorganic/octahedral-substitution/silver-ammine'],
  prerequisites: ['inorganic/coordination/coordination-geometries'],
  sources: [
    `${MI}：第 10 章，10.1.1 Thermodynamic Data；习题 10.4`,
    `${ST}：第 1 章，1.5.3 Cooperative Binding of More than One Guest（统计因子与 Ni²⁺–NH₃ 的常数）`,
    `${HA}：第 6 章，Box 6-2 Notation for Formation Constants；附录 I`,
  ],
};

export default item;
