// OG-K04 共振与离域：烯丙基体系（知识页，可视化类型 huckel）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { HuckelData } from '../../../knowledge/huckel.ts';

const data: HuckelData = { mode: 'chain', nMin: 3, nMax: 3, qMin: -1, qMax: 1 };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'allyl-delocalization',
  title: '共振与离域：烯丙基体系（Allyl system）',
  viz: 'huckel',
  data,
  defaults: { n: 3, q: 1, mo: 2, frost: true, pop: false },
  formulas: [
    {
      tex: String.raw`x=\sqrt2,\ 0,\ -\sqrt2\qquad(E=\alpha+x\beta)`,
      note: '烯丙基的三个 π 分子轨道（简单 Hückel 法，三个碳原子各提供一个 2p 轨道，忽略重叠积分）：成键、非键、反键各一个。',
    },
    {
      tex: String.raw`\psi_1=\tfrac12\phi_1+\tfrac{1}{\sqrt2}\phi_2+\tfrac12\phi_3,\quad \psi_2=\tfrac{1}{\sqrt2}(\phi_1-\phi_3),\quad \psi_3=\tfrac12\phi_1-\tfrac{1}{\sqrt2}\phi_2+\tfrac12\phi_3`,
      note: 'ψ2 在中心碳上的系数为零：节面正好穿过 C2。正离子、自由基、负离子的差别只在 ψ2 中有 0、1、2 个电子。',
    },
    {
      tex: String.raw`q_r=1-\sum_i n_i c_{ir}^2,\qquad p_{rs}=\sum_i n_i c_{ir}c_{is}`,
      note: 'Coulson 的 π 电荷（相对于有一个 π 电子的中性 sp² 碳）和 π 键级；n_i 为轨道 i 中的电子数。',
    },
    {
      tex: String.raw`E_{\text{离域}}=E_\pi-E_\pi(\text{定域})=2\sqrt2\,\beta-2\beta\approx0.828\,\beta`,
      note: '定域参照：一个孤立的 C=C π 键加一个孤立的 p 轨道。因为多出的电子进入 x = 0 的轨道，正离子、自由基、负离子的离域能相同。β < 0，所以离域使能量降低。',
    },
  ],
  conventions: [
    'α、β 都是负值（β < 0），E = α + xβ 中 x 越大能量越低；图中成键轨道画在下方。',
    '只计 π 电子，所有 C–C 键取同一个 β（键长相等），不考虑电子间排斥；数值只用于比较趋势。',
    'π 电荷 q_r 取“正值 = 缺电子”的约定：正离子两端各 +0.5，负离子两端各 −0.5。',
    '链状体系的 Frost 作图：以 α 为圆心、2|β| 为半径作圆，内接 2n + 2 边形、一个顶点朝下，取一侧的 n 个顶点（去掉最上和最下两个）作为能级。',
    '图中圆面积正比于系数的平方 c²（半径正比于 |c|），颜色表示 p 轨道上瓣的相位。',
  ],
  steps: [
    { title: '三个分子轨道', text: '拖动“分子轨道”：ψ1 没有节点，三个系数同号；ψ2 的节面穿过中心碳，两端系数大小相等、符号相反；ψ3 有两个节点。' },
    { title: '烯丙基正离子', text: '电荷 +1：两个 π 电子都在 ψ1 中，ψ2 空着。打开“π 电荷与键级”：正电荷平均分在 C1 和 C3 上（各 +0.5），中心碳为 0。这正是两个共振式（正电荷在 C1 或 C3）的平均。' },
    { title: '自由基与负离子', text: '电荷 0 时 ψ2 中有一个电子（未成对电子分布在两端，各占 ½）；电荷 −1 时 ψ2 中有两个电子，两端各 −0.5。因为 ψ2 在 C2 上的系数为零，中心碳上始终没有多出的电荷或自旋。' },
    { title: '键级', text: '两个 C–C 键的 π 键级都是 0.707（1/√2）：介于单键（0）和双键（1）之间，两根键等长。这与共振式“每根键半个 π 键”的说法一致。' },
    { title: '离域能', text: '三种体系的离域能都是 0.828|β|：多出的电子进入非键轨道 ψ2，能量与孤立 p 轨道相同，所以只有 ψ1 的两个电子带来稳定化。' },
    { title: '与反应的联系', text: '烯丙基正离子两端都可以被亲核试剂进攻（SN1′ 给出重排产物），NBS 溴代经过的烯丙基自由基两端都可以成键，共轭二烯加 HX 得到 1,2- 和 1,4-两种产物，都是这个电荷 / 自旋分布的结果。' },
  ],
  crossLinks: ['organic/substitution/sn1-prime', 'organic/substitution/nbs', 'organic/addition/diene-hx'],
  prerequisites: ['organic/structure-bonding/sigma-pi'],
  sources: [
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：离域与共轭相关章节（章节号待核实）',
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：Hückel 理论相关章节（章节号待核实）',
    'C. A. Coulson, Proc. R. Soc. Lond. A 1939, 169, 413（π 键级）',
  ],
};

export default item;
