// OG-K06 芳香性：Hückel 规则与 Frost 圆（知识页，可视化类型 huckel）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { HuckelData } from '../../../knowledge/huckel.ts';

const data: HuckelData = { mode: 'monocycle', nMin: 3, nMax: 8 };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'aromaticity',
  title: '芳香性：Hückel 规则与 Frost 圆（Aromaticity）',
  viz: 'huckel',
  data,
  defaults: { n: 6, q: 0, mo: 1, frost: true, chain: false },
  formulas: [
    {
      tex: String.raw`\det(\mathbf{H}-E\mathbf{1})=0,\qquad H_{ii}=\alpha,\quad H_{ij}=\beta\ (\text{相邻}),\quad H_{ij}=0\ (\text{不相邻})`,
      note: '简单 Hückel 分子轨道法（HMO）：只处理 π 电子，每个环原子提供一个 2p 轨道，忽略重叠积分（S = 0），只计相邻原子之间的相互作用。',
    },
    {
      tex: String.raw`E_k=\alpha+2\beta\cos\frac{2\pi k}{n},\qquad k=0,\pm1,\dots`,
      note: '平面单环共轭体系 C_n 的解析解。k 与 −k 给出同一能量，所以除最低的一个（以及 n 为偶数时最高的一个）外，轨道两两简并。',
    },
    {
      tex: String.raw`c_{kj}\propto\cos\frac{2\pi kj}{n}\ \ \text{或}\ \ \sin\frac{2\pi kj}{n}`,
      note: '简并的一对轨道取这两种实函数组合；轨道 k 有 k 个过环中心、垂直于环平面的节面。',
    },
    {
      tex: String.raw`E_\pi=\sum_i n_i E_i=N_\pi\,\alpha+\Big(\sum_i n_i x_i\Big)\beta`,
      note: 'n_i 为轨道 i 中的电子数（按能量从低到高填充，简并轨道先各填一个、自旋平行），N_π 为 π 电子总数。',
    },
    {
      tex: String.raw`N_\pi=4n+2\ \Rightarrow\ \text{闭壳层（芳香）},\qquad N_\pi=4n\ \Rightarrow\ \text{开壳层（反芳香）}`,
      note: 'Hückel 规则：适用于平面、环上每个原子都有 p 轨道参与连续共轭的单环体系。',
    },
  ],
  conventions: [
    'α、β 都是负值（β < 0），所以 E = α + xβ 中 x 越大能量越低；图中成键轨道画在下方。',
    '能量只到 Hückel 近似的精度：不考虑电子间排斥，β 对所有 C–C 键取同一个值（键长相等），因此只适合比较趋势，不给出具体数值。',
    'Frost 圆：以 α 为圆心、2|β| 为半径作圆，内接正 n 边形，一个顶点朝下；各顶点的高度就是各分子轨道的能量（Frost 与 Musulin 的作图法）。',
    '开链对照取同样原子数、同样电子数的直链共轭体系，只是 Hückel 层次的粗略参照：对 3–6 元环，它给出的结论与 Hückel 规则一致（4n + 2 更稳定，4n 更不稳定）；环越大差值越小，7、8 元环的 4n 体系差值接近零甚至变号，所以本页以“闭壳层 / 开壳层”作为主要判据。',
    '图中圆面积正比于系数的平方 c²（半径正比于 |c|），颜色表示 p 轨道上瓣的相位；下瓣相位相反。',
  ],
  steps: [
    { title: '苯（n = 6，电荷 0）', text: '6 个 π 电子正好填满三个成键轨道（ψ1 和简并的 ψ2、ψ3），闭壳层。与开链的己三烯相比，π 能量更低约 1.01|β|，这就是芳香稳定化在 Hückel 层次的体现。' },
    { title: 'Frost 圆', text: '打开 Frost 圆：正六边形内接于圆、顶点朝下，六个顶点的高度依次是 α + 2β、α + β（二重）、α − β（二重）、α − 2β。改变 n，多边形随之改变，能级图也随之改变。' },
    { title: '环丁二烯（n = 4，电荷 0）', text: '4 个 π 电子：ψ1 填满后，剩下 2 个电子分占一对简并的非键轨道（x = 0），开壳层。这是反芳香性的标志；真实的环丁二烯会扭曲成矩形（键长交替），使简并解除。' },
    { title: '离子', text: '环丙烯正离子（n = 3，+1）、环戊二烯负离子（n = 5，−1）、环庚三烯正离子（n = 7，+1）的 π 电子数分别为 2、6、6，都是 4n + 2，都是闭壳层。把电荷改成相反的符号，电子数变成 4n，就成为开壳层。' },
    { title: '节面', text: '拖动“分子轨道”：能量越高的轨道节面越多。ψ1 没有节面，系数全部同号；最高的轨道（n 为偶数时）相邻原子系数全部反号，节面穿过每一根键。' },
    { title: '与开链比较', text: '打开“开链对照”：直链没有简并能级，最后一对电子总能进入一个成键轨道；成环后，4n + 2 体系的能量都更低；3–6 元环的 4n 体系能量更高，7、8 元环的 4n 体系差值接近零（见“约定”）。' },
  ],
  crossLinks: ['organic/substitution/nitration', 'organic/reduction/birch'],
  prerequisites: ['organic/structure-bonding/huckel-polyenes'],
  sources: [
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：离域与共轭、芳香性相关章节（章节号待核实）',
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：Hückel 理论与芳香性相关章节（章节号待核实）',
    'A. A. Frost, B. Musulin, J. Chem. Phys. 1953, 21, 572（Frost 圆）',
  ],
};

export default item;
