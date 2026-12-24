// IN-K65 Orgel 图与弱场谱项分裂（知识页，可视化类型 correlation-diagram 的 orgel 模式）
import type { CorrelationData } from '../../../knowledge/correlation.ts';
import type { Knowledge } from '../../../knowledge/types.ts';

const data: CorrelationData = { mode: 'orgel', configs: [1, 2, 3, 4, 5, 6, 7, 8, 9], range: 20, ratio: 4.5 };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'orgel',
  title: 'Orgel 图与弱场谱项分裂（Orgel diagrams and term splitting in a weak field）',
  viz: 'correlation-diagram',
  data,
  defaults: { n: 2, x: 10, ratio: 4.5, sel: '' },
  formulas: [
    {
      tex: String.raw`\begin{aligned}S&\to A_{1g}&P&\to T_{1g}\\ D&\to E_g+T_{2g}&F&\to A_{2g}+T_{1g}+T_{2g}\end{aligned}`,
      note: '自由离子谱项在八面体场中的分裂。由旋转群降到 O 群得到，只与 L 有关；自旋不受静电场影响，所以多重度不变。四面体场中相同，只是去掉 g。',
    },
    {
      tex: String.raw`E(A_{2})=E_F\mp\tfrac{6}{5}\Delta,\qquad E(T_{2})=E_F\mp\tfrac{1}{5}\Delta`,
      note: 'F 谱项分裂出的 A₂ 和 T₂，没有同对称性的态与它们混合，所以是直线。上面的符号（负）用于 d³、d⁸ 的八面体场和 d²、d⁷ 的四面体场，下面的符号（正）用于相反的情形。只适用于最大自旋的态。',
    },
    {
      tex: String.raw`\begin{gathered}\begin{vmatrix}E_F\pm\tfrac{3}{5}\Delta-E&\tfrac{2}{5}\Delta\\[4pt] \tfrac{2}{5}\Delta&E_P-E\end{vmatrix}=0\\ E_P-E_F=15B\end{gathered}`,
      note: '来自 F 和 P 的两个 T₁ 对称性相同，会混合。符号的选法与上一式相同：A₂ 下降时 T₁(F) 上升。图中曲线由 dⁿ 组态的完整对角化算出，这个 2 × 2 行列式是它在最大自旋下的结果。',
    },
    {
      tex: String.raw`d^{n}(O_h)\;\longleftrightarrow\;d^{10-n}(T_d),\qquad d^{n}\;\longleftrightarrow\;d^{n+5}`,
      note: '前一条是空穴关系，对所有态都成立（差一个常数）；后一条只对 n ≤ 4 的最大自旋态成立，因为半充满的 d⁵ 是球对称的。',
    },
  ],
  conventions: [
    '横坐标向右是八面体场 Δo/B，向左是四面体场 Δt/B，两边都从零开始。同一金属和配体时 Δt 约为 Δo 的 4/9，这里不自动换算。',
    '纵坐标是能量除以 Racah 参数 B，以自由离子的基态谱项为零。只画最大自旋的态。',
    '最大自旋的态之间的能量差与 C 无关，所以这里没有 C/B 滑块。',
    '重心规则：每个谱项分裂后，按简并度加权的平均能量不变（混合只在两个 T₁ 之间重新分配能量）。',
    '符号：八面体场的态带下标 g，四面体场没有对称中心，不带 g。括号里的 F、P 表示来自哪个自由离子谱项。',
    '不含自旋轨道耦合和 Jahn–Teller 畸变。',
  ],
  steps: [
    { title: '默认：d² 八面体场', text: '³F 分裂成 ³T₁g、³T₂g 和 ³A₂g，最低的是 ³T₁g(F)。竖线上的三个箭头是三个自旋允许的跃迁。' },
    { title: '拖到零场', text: '把 Δ/B 拖到 0：曲线汇合成 ³F 和 ³P，相差 15B，这就是自由离子的谱项。' },
    { title: '拖到左侧：四面体场', text: 'Δ 变到左侧，次序整个倒过来，³A₂ 变成基态。原因是四面体场中 e 轨道低、t₂ 轨道高，与八面体场相反。' },
    { title: '为什么曲线会弯', text: '高亮 ³T₁g(F) 或 ³T₁g(P)：两者对称性和自旋都相同，互相排斥，所以越靠近越弯，但不相交。³T₂g 和 ³A₂g 没有这样的伙伴，是直线。' },
    { title: '换成 d³ 和 d⁸', text: '两者的图与 d² 左右相反：基态是 A₂g，第一个跃迁 A₂g → T₂g 的能量正好等于 Δo。读这个谱带就直接得到 Δo。' },
    { title: 'D 谱项的情形', text: '选 d¹、d⁴、d⁶ 或 d⁹：只有一个 D 谱项，分裂成 E 和 T₂，自旋允许的跃迁只有一个，能量等于 Δ。' },
    { title: 'd⁵ 与适用范围', text: '选 d⁵：只有 ⁶A₁g 一个六重态，没有自旋允许的跃迁，所以高自旋 Mn(II) 的颜色很浅。d⁴ 到 d⁷ 场强较大时会变成低自旋，那时要改用 Tanabe–Sugano 图。' },
  ],
  crossLinks: ['inorganic/electronic-spectra/tanabe-sugano', 'inorganic/electronic-spectra/selection-rules'],
  prerequisites: ['inorganic/electronic-spectra/term-symbols', 'inorganic/ligand-field/spin-states'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 11 章，11.3.2 Correlation Diagrams（表 11.6）、11.3.5 Applications of Tanabe–Sugano Diagrams（图 11.12）、11.3.6 Tetrahedral Complexes（空穴关系）',
  ],
};

export default item;
