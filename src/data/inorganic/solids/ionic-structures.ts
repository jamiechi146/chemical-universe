// IN-K31 离子晶体的典型结构（知识页，可视化类型 crystal-cell）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { CellData } from '../../../knowledge/crystal.ts';

const data: CellData = {
  mode: 'cell',
  structures: [
    { id: 'nacl', label: '氯化钠型 NaCl', note: 'Cl⁻ 按面心立方排列，Na⁺ 占满全部八面体空隙，所以个数比是 1 : 1。' },
    { id: 'cscl', label: '氯化铯型 CsCl', note: 'Cl⁻ 按简单立方排列，Cs⁺ 在立方体中心。中心和顶点是不同的离子，所以它不是体心立方。' },
    { id: 'sphalerite', label: '闪锌矿型 ZnS（立方）', note: 'S²⁻ 按面心立方排列，Zn²⁺ 只占一半的四面体空隙。把两种原子换成同一种，就是金刚石。' },
    { id: 'wurtzite', label: '纤锌矿型 ZnS（六方）', note: 'S²⁻ 按六方密堆积排列，Zn²⁺ 也占一半的四面体空隙。近邻与闪锌矿相同，只是层的堆积顺序不同。' },
    { id: 'fluorite', label: '萤石型 CaF₂', note: 'Ca²⁺ 按面心立方排列，F⁻ 占满全部四面体空隙，所以个数比是 1 : 2。' },
    { id: 'li2o', label: '反萤石型 Li₂O', note: '与萤石的位置相同，只是阴、阳离子互换：O²⁻ 在面心立方位置，Li⁺ 占满四面体空隙。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'ionic-structures',
  title: '离子晶体的典型结构（Typical structures of ionic crystals）',
  viz: 'crystal-cell',
  data,
  defaults: { struct: 'nacl', style: 'ball', ext: false, cut: false },
  formulas: [
    {
      tex: String.raw`\mathrm{A}_m\mathrm{X}_n:\qquad m\cdot \mathrm{CN(A)}=n\cdot \mathrm{CN(X)}`,
      note: '每条 A–X 近邻关系在两边各数一次，所以两种离子的配位数与个数成反比。适用于只数异号近邻、同种离子环境都相同的晶体。例如 CaF₂：1 × 8 = 2 × 4。',
    },
    {
      tex: String.raw`\begin{gathered}d_{\mathrm{NaCl}}=\tfrac12a,\quad d_{\mathrm{CsCl}}=\tfrac{\sqrt3}{2}a\\ d_{\mathrm{ZnS}}=d_{\mathrm{CaF_2}}=\tfrac{\sqrt3}{4}a\end{gathered}`,
      note: '阴、阳离子最短距离与晶格常数 a 的关系，只适用于这几种立方晶体。',
    },
    {
      tex: String.raw`N_{\mathrm T}=2N,\qquad N_{\mathrm O}=N`,
      note: 'N 个球密堆积时，四面体空隙有 2N 个，八面体空隙有 N 个。由占据的空隙比例可以直接得到化学式。',
    },
  ],
  conventions: [
    '配位数（coordination number）只数最近的异号离子。',
    '晶格常数和坐标取自文献，来源写在右侧的表里；ZnS 的共价成分很高，这里仍按离子的写法标出电荷。',
    '“空间填充”用六配位的晶体半径（crystal radius）。配位数不是 6 的离子，半径会略有不同，所以球可能稍有重叠或空隙。',
    '个别晶体的原点移到了某个离子上，这只改变晶胞的画法，不改变结构。',
  ],
  steps: [
    { title: '氯化钠', text: '默认画面：Cl⁻ 在顶点和面心，Na⁺ 在棱中点和体心。把画法换成“Na 的配位多面体”，看到 6 个 Cl⁻ 围成的八面体；再勾选“画多个晶胞”，看八面体怎样共用棱。' },
    { title: '氯化铯', text: '选 CsCl：中心的 Cs⁺ 有 8 个 Cl⁻。阳离子大，周围放得下更多阴离子。' },
    { title: '闪锌矿与纤锌矿', text: '先后选两种 ZnS，看 Zn 的配位多面体：都是四面体，距离也几乎相同（约 2.34 Å）。差别在更远的层：一个是 ABCABC，一个是 ABAB。' },
    { title: '萤石', text: '选 CaF₂：Ca²⁺ 周围有 8 个 F⁻，F⁻ 周围有 4 个 Ca²⁺。看右侧的表，每个晶胞有 4 个 Ca²⁺ 和 8 个 F⁻。' },
    { title: '反萤石', text: '选 Li₂O：配位数 4 和 8 互换了。它与闪锌矿的差别是四面体空隙全部占满，而不是占一半。' },
    { title: '核对个数', text: '对任一结构勾选“沿晶胞边界切开”，只剩属于这个晶胞的部分，再与右侧表中的合计对照。' },
  ],
  crossLinks: ['inorganic/solids/lattice-energy', 'inorganic/solids/radius-ratio', 'inorganic/solids/close-packing'],
  prerequisites: ['inorganic/solids/unit-cells'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 7 章，7.1.2 Structures of Binary Compounds；第 2 章表 2.9（晶体半径）',
    'T. L. Brown et al., Chemistry: The Central Science, 12th ed., Pearson, 2012：第 12 章，12.5 Ionic Solids',
  ],
};

export default item;
