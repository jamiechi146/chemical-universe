// IN-K35 TiO₂、钙钛矿与尖晶石结构（知识页，可视化类型 crystal-cell）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { CellData } from '../../../knowledge/crystal.ts';

const data: CellData = {
  mode: 'cell',
  structures: [
    { id: 'rutile', label: '金红石 TiO₂', note: 'TiO₆ 八面体略有变形：4 条 Ti–O 是 1.947 Å，2 条是 1.982 Å。八面体沿 c 轴共用棱，连成直柱，柱与柱之间共用顶点。' },
    { id: 'perovskite', label: '钙钛矿型 SrTiO₃', note: 'TiO₆ 八面体只共用顶点，连成三维骨架；大的 Sr²⁺ 填在 8 个八面体之间的空腔里。' },
    { id: 'spinel', label: '尖晶石 MgAl₂O₄（正尖晶石）', note: 'O²⁻ 近似按立方密堆积排列。Mg²⁺ 占 1/8 的四面体空隙，Al³⁺ 占 1/2 的八面体空隙。这里画的是理想的正尖晶石；取坐标的那个样品，四面体位置上测得约 32% 是 Al。' },
    { id: 'magnetite', label: '磁铁矿 Fe₃O₄（反尖晶石）', note: 'Fe（T）是四面体位置，全是 Fe³⁺；Fe（O）是八面体位置，Fe²⁺ 和 Fe³⁺ 各占一半，平均是 +2.5。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'complex-structures',
  title: 'TiO₂、钙钛矿与尖晶石结构（Rutile, perovskite and spinel structures）',
  viz: 'crystal-cell',
  data,
  defaults: { struct: 'rutile', style: 'poly:Ti', ext: false, cut: false },
  formulas: [
    {
      tex: String.raw`t=\frac{r_{\mathrm A}+r_{\mathrm O}}{\sqrt2\,(r_{\mathrm B}+r_{\mathrm O})}`,
      note: 'Goldschmidt 容忍因子（tolerance factor），用于 ABO₃。t = 1 时，A–O 与 B–O 同时刚好接触，对应理想的立方钙钛矿；偏离 1 时，八面体倾斜或换成别的结构。它是硬球模型，只作粗略判断。',
    },
    {
      tex: String.raw`\begin{gathered}\text{正尖晶石 }[\mathrm A]^{\mathrm T}[\mathrm B_2]^{\mathrm O}\mathrm O_4\\ \text{反尖晶石 }[\mathrm B]^{\mathrm T}[\mathrm{AB}]^{\mathrm O}\mathrm O_4\end{gathered}`,
      note: 'T 表示四面体位置，O（上标）表示八面体位置。这是两种极端情况，真实样品常常介于两者之间。',
    },
    {
      tex: String.raw`\begin{gathered}\text{每个晶胞有 }32\text{ 个 }\mathrm{O^{2-}}\\ \text{四面体空隙 }64\text{ 个，占 }8\text{ 个}\\ \text{八面体空隙 }32\text{ 个，占 }16\text{ 个}\end{gathered}`,
      note: '尖晶石晶胞中空隙的占据情况，把 O²⁻ 看作理想的立方密堆积。实际的 O²⁻ 略微偏离理想位置。',
    },
  ],
  conventions: [
    '晶格常数和坐标取自文献，来源写在右侧的表里。',
    'ABO₃ 中 A 是较大的阳离子，B 是较小的阳离子。这里把 Ti 放在顶点、Sr 放在体心；把 Sr 放在顶点的画法是同一结构。',
    '配位多面体的顶点是 O 的中心。伸出晶胞的 O 是为了补全多面体。',
    '钙钛矿和尖晶石的细节不在 Miessler 第 7 章中，属于教材外补充。',
  ],
  steps: [
    { title: '金红石的八面体', text: '默认画面是体心 Ti 的八面体：6 个 O 分属 4 长、2 短两组。看右侧的表，O 的配位数是 3，三个 Ti 与 O 在同一平面内。' },
    { title: '八面体怎样相连', text: '勾选“画多个晶胞”：沿 c 轴（竖直方向）相邻的八面体共用一条棱，成为直柱；不同的柱之间只共用顶点。' },
    { title: '钙钛矿的骨架', text: '选 SrTiO₃，看 Ti 的配位多面体：8 个八面体在顶点上相连。再看 Sr 的配位多面体，它有 12 个 O 近邻，是立方八面体。' },
    { title: '容忍因子', text: '用六配位晶体半径（Sr²⁺ 132 pm、Ti⁴⁺ 75 pm、O²⁻ 126 pm）算得 t = 0.91。Sr²⁺ 实际是 12 配位，半径更大，所以真实的 t 更接近 1，与立方结构相符。' },
    { title: '尖晶石的两种空隙', text: '选尖晶石，分别看 Mg 的四面体和 Al 的八面体。八面体之间共用棱，四面体只与八面体共用顶点。' },
    { title: '为什么 Fe₃O₄ 是反尖晶石', text: '选磁铁矿，比较两种位置的 Fe–O 距离：四面体 1.889 Å，八面体 2.058 Å。高自旋 Fe²⁺（d⁶）在八面体场中的稳定化能更大，Fe³⁺（d⁵）在哪种位置都是零，所以 Fe²⁺ 占八面体位置。' },
  ],
  crossLinks: ['inorganic/ligand-field/lfse', 'inorganic/solids/close-packing'],
  prerequisites: ['inorganic/solids/close-packing', 'inorganic/solids/ionic-structures'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 7 章，7.1.2 Rutile；第 2 章表 2.9、2.12（晶体半径）',
    'V. M. Goldschmidt, Naturwissenschaften 1926, 14, 477, doi:10.1007/BF01507527（容忍因子，原文未核对，待核实）',
    'R. J. Hill, J. R. Craig, G. V. Gibbs, Phys. Chem. Miner. 1979, 4, 317, doi:10.1007/BF00307535（尖晶石结构综述，原文未核对，待核实）',
  ],
};

export default item;
