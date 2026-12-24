// IN-K32 同素异形体：碳、磷、硫（知识页，可视化类型 crystal-cell）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { CellData } from '../../../knowledge/crystal.ts';

const data: CellData = {
  mode: 'cell',
  structures: [
    { id: 'diamond', label: '碳：金刚石', note: '每个 C 用四个 sp³ 轨道成四条单键，连成三维的网。没有能自由移动的电子，所以不导电。' },
    { id: 'graphite', label: '碳：石墨', note: '层内每个 C 用 sp² 轨道成三条键，剩下的 p 轨道连成离域的 π 体系，所以沿层导电。层间距是 c/2 = 3.36 Å，只有弱的作用力，层可以滑动。' },
    { id: 'p-white', label: '磷：白磷（β 型，158 K）', note: '由单独的 P₄ 四面体分子组成。P–P–P 键角只有 60°，键受到张力，所以白磷很活泼。' },
    { id: 'p-black', label: '磷：黑磷', note: '每个 P 仍是三条键，但连成起伏的层。键角接近正常值，没有张力，是最稳定的磷。' },
    { id: 's8', label: '硫：正交硫（α-S₈）', note: '由皱起的 S₈ 环组成，每个 S 有两条键和两对孤对电子。画面是一个完整的晶胞，有 16 个 S₈ 分子。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'allotropes',
  title: '同素异形体：碳、磷、硫（Allotropes of carbon, phosphorus and sulfur）',
  viz: 'crystal-cell',
  data,
  defaults: { struct: 'diamond', style: 'ball', ext: false, cut: false },
  formulas: [
    {
      tex: String.raw`\text{键数}=8-\text{价电子数}`,
      note: '主族元素用单键达到八隅体时，每个原子的键数：C 4 条，P 3 条，S 2 条。只适用于全部是单键的结构；石墨有离域 π 键，每个 C 只有 3 条 σ 键。',
    },
    {
      tex: String.raw`\rho=\frac{Z\,M}{N_{\mathrm A}V}`,
      note: '由晶胞算出的密度，见右侧的表。金刚石 3.52 g/cm³，石墨 2.26 g/cm³，与 Miessler 表 8.8 的 3.513 和 2.260 相符。',
    },
  ],
  conventions: [
    '同素异形体（allotrope）是同一种元素组成的不同单质，差别在原子的连接方式。',
    '坐标取自晶体结构文献，来源写在右侧的表里。只画出一种代表性的晶型，每种单质还有别的晶型。',
    '分子晶体按整个分子画：分子的中心在晶胞内或边界上，就画出整个分子，所以有些原子伸到晶胞外面。',
    '“空间填充”中，石墨、磷和硫用范德华半径（C 1.70 Å、P 1.80 Å、S 1.80 Å），金刚石用最短距离的一半。',
  ],
  steps: [
    { title: '金刚石', text: '看 C 的配位多面体：4 个近邻围成正四面体，C–C 键长 1.544 Å。勾选“画多个晶胞”，看网怎样向三个方向伸展。' },
    { title: '石墨', text: '选石墨并勾选“画多个晶胞”：层内是六元环，键长 1.423 Å，比金刚石短；相邻两层错开，环的中心对着另一层的原子。' },
    { title: '石墨的层间', text: '把画法换成“空间填充”：层内的球深深重叠，层与层之间只是接触。这就是石墨能分层滑动、又能沿层导电的原因。' },
    { title: '白磷', text: '选白磷：晶体里是分开的 P₄ 分子，P–P 约 2.16–2.18 Å。分子之间只有弱的作用力，所以它软、熔点低。' },
    { title: '黑磷', text: '选黑磷并勾选“画多个晶胞”：同样是每个 P 三条键，却连成一整层。加热加压可以把白磷变成黑磷。' },
    { title: '硫', text: '选正交硫：每个 S 只成两条键，8 个 S 连成皱起的环，S–S 约 2.04–2.05 Å。键数从 4、3 到 2，结构也从三维网、层变成了小环。' },
  ],
  crossLinks: ['inorganic/solids/band-structure', 'organic/structure-bonding/hybrid-orbitals'],
  prerequisites: ['inorganic/solids/unit-cells', 'organic/structure-bonding/hybrid-orbitals'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 8 章，8.6.1（碳，表 8.8）、第 15 族元素一节（磷的同素异形体，图 8.29）、第 16 族元素一节（硫，图 8.35）；第 7 章，7.1.1 Diamond',
    'T. L. Brown et al., Chemistry: The Central Science, 12th ed., Pearson, 2012：第 12 章，12.7 Covalent-Network Solids',
    'A. Bondi, J. Phys. Chem. 1964, 68, 441, doi:10.1021/j100785a001（范德华半径）',
  ],
};

export default item;
