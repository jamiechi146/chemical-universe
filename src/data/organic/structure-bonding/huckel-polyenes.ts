// OG-K05 直链共轭多烯的 Hückel 分子轨道（知识页，可视化类型 huckel）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { HuckelData } from '../../../knowledge/huckel.ts';

const data: HuckelData = { mode: 'chain', nMin: 2, nMax: 8, qMin: 0, qMax: 0 };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'huckel-polyenes',
  title: '直链共轭多烯的 Hückel 分子轨道（Hückel MOs of linear polyenes）',
  viz: 'huckel',
  data,
  defaults: { n: 4, q: 0, mo: 2, frost: true, pop: false },
  formulas: [
    {
      tex: String.raw`x_k=2\cos\frac{k\pi}{n+1},\qquad k=1,\dots,n\qquad(E_k=\alpha+x_k\beta)`,
      note: '含 n 个碳原子的直链共轭体系（简单 Hückel 法：每个碳提供一个 2p 轨道，只计相邻原子的相互作用，忽略重叠积分）的解析解。能级都不简并。',
    },
    {
      tex: String.raw`c_{jk}=\sqrt{\frac{2}{n+1}}\,\sin\frac{jk\pi}{n+1},\qquad j=1,\dots,n`,
      note: '第 k 个轨道有 k − 1 个节点（系数所在的连续函数 sin(jkπ/(n+1)) 的零点），能量越高节点越多。',
    },
    {
      tex: String.raw`\Delta x_{\text{HOMO–LUMO}}=4\sin\frac{\pi}{2(n+1)}\qquad(n\ \text{为偶数的中性多烯})`,
      note: 'HOMO 为 k = n/2，LUMO 为 k = n/2 + 1。链越长，能隙越小，吸收移向长波。',
    },
    {
      tex: String.raw`p_{rs}=\sum_i n_i c_{ir}c_{is}`,
      note: 'Coulson π 键级。丁二烯：C1–C2 为 0.894，C2–C3 为 0.447，中间的“单键”也带有部分双键性质。',
    },
  ],
  conventions: [
    'α、β 都是负值（β < 0），E = α + xβ 中 x 越大能量越低；图中成键轨道画在下方。',
    '所有 C–C 键取同一个 β（键长相等），不考虑电子间排斥。真实多烯的单、双键长度交替，能隙在链很长时趋于一个有限值，而不像这里一样趋于零。',
    '离域能的参照：n/2 个孤立的 C=C π 键（n 为奇数时再加一个孤立 p 轨道）。',
    '链状体系的 Frost 作图：内接 2n + 2 边形、一个顶点朝下，取一侧的 n 个顶点作为能级。',
    '图中圆面积正比于系数的平方 c²（半径正比于 |c|），颜色表示 p 轨道上瓣的相位；虚线为节点。',
  ],
  steps: [
    { title: '乙烯（n = 2）', text: '一个成键轨道 π（α + β）、一个反键轨道 π*（α − β），两个 π 电子填入 π。这是离域能的参照。' },
    { title: '丁二烯（n = 4）', text: '四个轨道依次有 0、1、2、3 个节点。HOMO 是 ψ2（节点在 C2–C3 之间），LUMO 是 ψ3。打开“π 电荷与键级”：两端的键键级 0.894，中间的键 0.447。' },
    { title: '离域能', text: '丁二烯的 π 能量为 4α + 4.472β，比两个孤立的乙烯（4α + 4β）低 0.472|β|；己三烯低 0.988|β|。' },
    { title: '能隙随链长减小', text: '把 n 从 2 增加到 8：HOMO 和 LUMO 越来越靠近 α，能隙从 2|β| 降到约 0.695|β|。这就是共轭链越长、紫外–可见吸收越向长波移动的原因（定性趋势）。' },
    { title: '端点系数', text: 'HOMO 和 LUMO 在链两端的系数符号，决定了周环反应中端点成键时的相位是否匹配：丁二烯 HOMO（ψ2）两端反号，LUMO（ψ3）两端同号。' },
    { title: 'Frost 作图', text: '打开 Frost 圆：2n + 2 边形一侧的 n 个顶点正好给出 n 个能级，这是直链体系的作图法。' },
  ],
  crossLinks: ['organic/pericyclic/diels-alder', 'organic/pericyclic/electrocyclic-4pi'],
  prerequisites: ['organic/structure-bonding/allyl-delocalization'],
  sources: [
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：离域与共轭相关章节（章节号待核实）',
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：Hückel 理论相关章节（章节号待核实）',
    'C. A. Coulson, Proc. R. Soc. Lond. A 1939, 169, 413（π 键级）',
  ],
};

export default item;
