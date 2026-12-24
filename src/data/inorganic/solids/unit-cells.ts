// IN-K30 晶胞与四类晶体（知识页，可视化类型 crystal-cell）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { CellData } from '../../../knowledge/crystal.ts';

const data: CellData = {
  mode: 'cell',
  structures: [
    { id: 'cu', label: '金属晶体：铜（面心立方）', note: '金属晶体（metallic crystal）：每个原子同等地吸引周围 12 个原子，没有方向性，所以铜能弯折而不碎。' },
    { id: 'nacl', label: '离子晶体：氯化钠', note: '离子晶体（ionic crystal）：阴、阳离子交替排列，晶体里没有单独的 NaCl 分子，化学式只表示个数比。' },
    { id: 'diamond', label: '共价晶体：金刚石', note: '共价晶体（covalent network crystal）：整块晶体由共价键连成网，所以很硬、熔点很高。' },
    { id: 'co2', label: '分子晶体：二氧化碳（干冰）', note: '分子晶体（molecular crystal）：分子内是共价键，分子之间只有较弱的分子间作用力，所以干冰容易升华。' },
    { id: 'po', label: '简单立方：钋（α-Po）', note: '只有 8 个顶点上有原子，8 × 1/8 = 1，所以每个晶胞只有 1 个原子。' },
    { id: 'fe', label: '体心立方：铁（α-Fe）', note: '中心的原子完全属于这个晶胞，加上顶点的 8 × 1/8，共 2 个原子。' },
    { id: 'mg', label: '六方密堆积：镁', note: '晶胞的底面是 60° 和 120° 的菱形。顶点原子合起来仍算 1 个，加上内部的 1 个，共 2 个原子。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'unit-cells',
  title: '晶胞与四类晶体（Unit cells and the four kinds of crystals）',
  viz: 'crystal-cell',
  data,
  defaults: { struct: 'cu', style: 'ball', ext: false, cut: false, hole: 'none' },
  formulas: [
    {
      tex: String.raw`N=\tfrac18N_{\text{顶点}}+\tfrac14N_{\text{棱}}+\tfrac12N_{\text{面}}+N_{\text{内部}}`,
      note: '一个晶胞分摊到的原子数。对直角晶胞，每个位置的份额就是这些分数；对斜的晶胞，单个顶点的份额不同，但 8 个顶点合起来仍是 1，所以总数不变。',
    },
    {
      tex: String.raw`\rho=\frac{Z\,M}{N_{\mathrm A}V}`,
      note: '晶体的密度。Z 是每个晶胞中的化学式单位数，M 是摩尔质量，V 是晶胞体积。适用于没有缺陷的晶体。',
    },
    {
      tex: String.raw`\eta=\frac{N\cdot\frac43\pi r^3}{V},\qquad r=\tfrac12d_{\min}`,
      note: '空间占有率，只用于一种原子的晶体：把原子当作等径硬球，最近的两个球刚好接触。',
    },
  ],
  conventions: [
    '晶胞（unit cell）是晶体中能重复出整个晶体的平行六面体。同一晶体可以选不同的晶胞，这里用习惯上的晶胞。',
    '长度单位是 Å（1 Å = 100 pm）。晶格常数和原子坐标取自文献，画面中的数字都由它们算出，来源写在右侧的表里。',
    '“球棍”画法中球的大小只为看清楚；“空间填充”画法中，金属和金刚石的半径取最短距离的一半，NaCl 用晶体半径，CO₂ 用范德华半径（C 1.70 Å、O 1.52 Å）。',
    '金属中画出的连线只表示最近邻，不表示一条条单独的共价键。',
  ],
  steps: [
    { title: '数原子', text: '看铜的晶胞：8 个顶点和 6 个面心都有原子。勾选“沿晶胞边界切开”，顶点只剩 1/8，面心只剩 1/2，加起来正好是 4 个。' },
    { title: '晶胞怎样重复', text: '取消切开，勾选“画多个晶胞”：晶胞在三个方向上紧挨着重复，没有空隙。顶点上的原子同时属于 8 个晶胞。' },
    { title: '三种立方金属', text: '依次选钋、铁、铜，看右侧的配位数和空间占有率：6、8、12，对应 52.36%、68.02%、74.05%。近邻越多，堆得越紧。' },
    { title: '离子晶体', text: '选氯化钠：Cl⁻ 在顶点和面心，Na⁺ 在棱的中点和体心，各有 4 个。再选 Na 的配位多面体，可以看到 6 个 Cl⁻ 围成八面体。' },
    { title: '共价晶体', text: '选金刚石：每个 C 只有 4 个近邻，方向固定，占有率只有 34.01%。硬度来自共价键强，不来自堆得紧。' },
    { title: '分子晶体', text: '选干冰：分子的中心在顶点和面心，每个晶胞有 4 个 CO₂。换成“空间填充”，分子之间只是互相接触，没有化学键。' },
  ],
  crossLinks: ['inorganic/solids/ionic-structures', 'inorganic/solids/allotropes', 'inorganic/solids/close-packing'],
  prerequisites: [],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 7 章，7.1.1 Simple Structures',
    'T. L. Brown et al., Chemistry: The Central Science, 12th ed., Pearson, 2012：第 12 章，12.1、12.3、12.5–12.7（四类晶体的分类与性质）',
    'A. Bondi, J. Phys. Chem. 1964, 68, 441, doi:10.1021/j100785a001（范德华半径）',
  ],
};

export default item;
