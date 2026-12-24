// IN-K10 分子点群的判定（知识页，可视化类型 symmetry-3d 的 flow 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { SymmetryData } from '../../../knowledge/viz/symmetry-3d.ts';

const data: SymmetryData = {
  mode: 'flow',
  molecules: ['nh3', 'h2o', 'bf3', 'pcl5', 'xef4', 'brf5', 'benzene', 'ethane', 'allene', 'osmocene', 'ferrocene', 't12c2h2cl2', 'boh3', 'h2o2', 'tfcot', 'chfclbr', 'h2cclbr', 'hclbrc2', 'ch4', 'sf6', 'b12h12', 'hcn', 'co2'],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'point-groups',
  title: '分子点群的判定（Assigning point groups）',
  viz: 'symmetry-3d',
  data,
  defaults: { mol: 'nh3', step: 1, all: false, num: false },
  formulas: [
    {
      tex: String.raw`\begin{gathered}A,B\in G\Rightarrow AB\in G,\qquad A(BC)=(AB)C\\E\in G,\qquad A^{-1}\in G\end{gathered}`,
      note: '群的四条性质。一个分子的全部对称操作满足这四条，所以构成一个群。AB 表示先做 B，再做 A，结果一般与次序有关。',
    },
    {
      tex: String.raw`\begin{gathered}|C_n|=n,\qquad |C_{nv}|=|C_{nh}|=|D_n|=2n\\|D_{nh}|=|D_{nd}|=4n\end{gathered}`,
      note: '群的阶（order），即对称操作的个数。S₂ₙ 的阶是 2n。高对称的群：Td 为 24，Oₕ 为 48，Iₕ 为 120。直线分子的群有无穷多个操作。',
    },
    {
      tex: String.raw`\text{手性}\iff G\text{ 中没有 }\sigma,\ i,\ S_n`,
      note: '只由旋转组成的点群（C₁、Cₙ、Dₙ、T、O、I）对应手性分子。σ 就是 S₁，i 就是 S₂，所以也可以说：没有任何 Sₙ 轴。前提是分子的构型和构象固定。',
    },
  ],
  conventions: [
    '用 Schoenflies 符号。流程与 Miessler 图 4.7 一致：先挑出对称性很低和很高的，再依次问主轴、垂直的 C₂、σₕ、σᵥ / σd、S₂ₙ。',
    '主轴是 n 最大的旋转轴。有几根等价的主轴时，任取一根；丙二烯的三根 C₂ 不等价，取与 S₄ 重合的那根。',
    '答案由程序给出：先从坐标找出全部对称操作，再按流程回答；另外用操作的种类和数目与标准群比较，两种方法结果一致。',
    '坐标由键长和键角算出。除了注明出处的分子，键长、键角取作图用的近似值，不影响点群。',
    '点群对应画出的构象：乙烷取交叉式，二茂铁取交错式，Os(C₅H₅)₂ 取重叠式，B(OH)₃ 取平面式。',
  ],
  steps: [
    { title: '按步骤走一遍', text: '默认是 NH₃。按“下一步”，每次回答一个问题，图中显示作为依据的对称元素。NH₃：主轴 C₃，没有垂直的 C₂，没有 σₕ，有三个 σᵥ，所以是 C₃ᵥ。' },
    { title: 'C 类还是 D 类', text: '比较 NH₃ 和 BF₃。BF₃ 是平面的，有三根垂直于主轴的 C₂，进入 D 类；又有 σₕ，所以是 D₃ₕ。只要有一根垂直的 C₂，就一定有 n 根。' },
    { title: 'Dₙₕ 与 Dₙd', text: '比较重叠式 Os(C₅H₅)₂（D₅ₕ）和交错式 Fe(C₅H₅)₂（D₅d）。交错以后没有 σₕ，但仍有五个包含主轴的平面，并多了对称中心。乙烷和丙二烯也是 Dₙd。' },
    { title: '容易看错的分子', text: '丙二烯的主轴是 C₂，两根垂直的 C₂ 夹在两个 CH₂ 平面之间，不经过任何 H。1,3,5,7-四氟环辛四烯没有对称面，但有 S₄，点群就是 S₄。' },
    { title: '对称性很低', text: 'CHFClBr 只有 E（C₁）；H₂C=CClBr 只有分子平面（Cₛ）；反式交叉的 HClBrC–CHClBr 只有对称中心（Cᵢ）。第一步问有没有旋转轴，就能把它们分出来。' },
    { title: '对称性很高', text: 'CH₄、SF₆、[B₁₂H₁₂]²⁻ 都有几根方向不同的高次轴，不能用“一根主轴”的办法。看有没有 C₅、C₄，再看对称面和对称中心，分别得到 Td、Oₕ、Iₕ。' },
    { title: '点群有什么用', text: '走到最后一步，右栏列出全部操作，结论写出两个直接推论：能不能有偶极矩，是不是手性。H₂O₂ 属于 C₂，两者都满足。操作按类合并后，就是特征标表的表头。' },
  ],
  crossLinks: ['inorganic/coordination/chiral-complexes'],
  prerequisites: ['inorganic/symmetry/symmetry-operations'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 4 章，4.2 Point Groups（图 4.7，表 4.2–4.5）；4.3 Properties and Representations of Groups；4.4.1 Chirality',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 4 章，4.2 Symmetry of Molecules（Scheme 4.1）',
  ],
};

export default item;
