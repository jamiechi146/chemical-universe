// OG-K07 杂环芳香性：吡啶与吡咯（知识页，可视化类型 huckel）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { HuckelData } from '../../../knowledge/huckel.ts';

const data: HuckelData = {
  mode: 'molecules',
  nMin: 5,
  nMax: 6,
  molecules: [
    {
      id: 'pyridine',
      name: '吡啶（pyridine）',
      ring: ['N1', 'C', 'C', 'C', 'C', 'C'],
      charge: 0,
      note: 'N 的孤对电子在环平面内的 sp² 轨道上，不参与 π 体系，所以吡啶有碱性（共轭酸 pKa 约 5.2）。N 比 C 电负，π 电子偏向 N，C2、C4 带部分正电荷，LUMO 比苯低：亲电取代比苯难（主要在 C3），亲核取代发生在 C2、C4。',
    },
    {
      id: 'pyrrole',
      name: '吡咯（pyrrole）',
      ring: ['N2', 'C', 'C', 'C', 'C'],
      charge: 0,
      note: 'N 的孤对电子在 p 轨道上，是 6 个 π 电子的一部分，所以吡咯几乎没有碱性（质子化发生在碳上）。孤对电子离域到环上，π 电荷 N 为正、碳为负，HOMO 比苯高：亲电取代比苯快得多，主要在 C2。C2 的选择性来自进攻 C2 时中间体的共振式更多；简单 Hückel 的基态 π 电荷（C3 略负于 C2）不能单独解释它。',
    },
    {
      id: 'furan',
      name: '呋喃（furan）',
      ring: ['O2', 'C', 'C', 'C', 'C'],
      charge: 0,
      note: 'O 的一对孤对电子在 p 轨道上参与 π 体系，另一对在环平面内。O 比 N 更电负，孤对电子离域得更少，芳香性比吡咯弱（一般认为呋喃 < 吡咯 < 噻吩）。',
    },
    {
      id: 'benzene',
      name: '苯（benzene）',
      ring: ['C', 'C', 'C', 'C', 'C', 'C'],
      charge: 0,
      note: '对照：6 个碳各提供一个 p 电子，π 电荷全部为零，HOMO、LUMO 各是一对简并轨道。',
    },
    {
      id: 'cyclopentadienyl',
      name: '环戊二烯负离子（cyclopentadienide）',
      ring: ['C', 'C', 'C', 'C', 'C'],
      charge: -1,
      note: '对照：与吡咯等电子（五元环、6 个 π 电子）；负电荷平均分在 5 个碳上，各 −0.2。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'heteroaromatics',
  title: '杂环芳香性：吡啶与吡咯（Pyridine and pyrrole）',
  viz: 'huckel',
  data,
  defaults: { mol: 'pyridine', mo: 3, pop: true },
  formulas: [
    {
      tex: String.raw`\alpha_X=\alpha+h_X\beta,\qquad \beta_{CX}=k_{CX}\beta`,
      note: '杂原子的 Hückel 参数（Streitwieser）：吡啶型 N（提供 1 个 π 电子）h = 0.5、k = 1.0；吡咯型 N（提供 2 个 π 电子）h = 1.5、k = 0.8；呋喃型 O（提供 2 个 π 电子）h = 2.0、k = 0.8。h > 0 表示杂原子比碳电负（β < 0，所以 α_X 更低）。',
    },
    {
      tex: String.raw`q_r=e_r-\sum_i n_i c_{ir}^2`,
      note: 'π 电荷：e_r 为原子 r 提供的 π 电子数（碳和吡啶型 N 为 1，吡咯型 N 和呋喃型 O 为 2）。正值表示这个原子“给出”了 π 电子。',
    },
    {
      tex: String.raw`N_\pi=6=4n+2\quad(n=1)`,
      note: '吡啶、吡咯、呋喃都是平面单环、环上每个原子都有 p 轨道参与共轭，π 电子都是 6 个，都符合 Hückel 规则。区别在于杂原子的孤对电子是否计入 π 体系。',
    },
  ],
  conventions: [
    'α、β 都是负值（β < 0），E = α + xβ 中 x 越大能量越低；图中成键轨道画在下方。',
    'h、k 是经验参数，不同教材的取值略有不同；只用于比较趋势，π 电荷和能级的具体数字不代表实验值。',
    '只计 π 电子；吡啶 N 的孤对电子、吡咯 N–H 的 σ 键、呋喃 O 的第二对孤对电子都在环平面内，不进入计算。',
    '含杂原子的环没有简并能级，轨道由数值对角化（Jacobi 法）得到；全碳环仍用解析解，并画出节面。',
    '图中圆面积正比于系数的平方 c²，颜色表示 p 轨道上瓣的相位；“π 电荷与键级”打开时显示 q_r 和 π 键级。',
  ],
  steps: [
    { title: '吡啶', text: '默认显示吡啶的 π 电荷：N 带负电（约 −0.20），C2、C4 带正电，C3 接近零。π 电子被电负的 N 拉走，环整体缺电子。' },
    { title: '吡啶的轨道', text: '拖动“分子轨道”：苯的两对简并轨道在吡啶中分裂。LUMO 比苯低，所以吡啶更容易接受亲核试剂（在 C2、C4 进攻）。' },
    { title: '吡咯', text: '切换到吡咯：N 提供两个 π 电子，π 电荷 N 为正（约 +0.28），四个碳都带负电，环富电子。HOMO 比苯高（α + 0.618β 对 α + β），所以亲电取代比苯快得多。' },
    { title: '碱性的差别', text: '吡啶 N 的孤对电子不在 π 体系里，质子化不破坏芳香性，所以有碱性；吡咯 N 的孤对电子属于芳香六隅体，质子化会破坏芳香性，所以几乎没有碱性。' },
    { title: '对照', text: '切换到环戊二烯负离子：它与吡咯等电子，但五个原子相同，负电荷平均分布。把 N 换进环中（吡咯），电荷分布变得不均匀，这就是杂原子的影响。' },
  ],
  crossLinks: ['organic/acids-bases/pka-factors', 'organic/substitution/nitration'],
  prerequisites: ['organic/structure-bonding/aromaticity'],
  sources: [
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：芳香杂环相关章节（章节号待核实）',
    'A. Streitwieser, Molecular Orbital Theory for Organic Chemists, Wiley, 1961（杂原子 Hückel 参数；表号待核实）',
  ],
};

export default item;
