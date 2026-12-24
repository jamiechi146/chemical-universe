// IN-K09 对称元素与对称操作（知识页，可视化类型 symmetry-3d 的 operations 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { SymmetryData } from '../../../knowledge/viz/symmetry-3d.ts';

const data: SymmetryData = { mode: 'operations', molecules: ['nh3', 'h2o', 'bf3', 'xef4', 'ch4', 'ethane', 'allene', 'benzene', 'ferrocene', 'sf6', 'co2', 'h2o2', 'chfclbr'] };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'symmetry-operations',
  title: '对称元素与对称操作（Symmetry elements and operations）',
  viz: 'symmetry-3d',
  data,
  defaults: { mol: 'nh3', el: '0', op: '0', t: 1, all: false, num: true },
  formulas: [
    {
      tex: String.raw`C_n(z)=\begin{pmatrix}\cos\theta&-\sin\theta&0\\\sin\theta&\cos\theta&0\\0&0&1\end{pmatrix},\qquad\theta=\frac{2\pi}{n}`,
      note: '绕 z 轴逆时针转 2π/n 的矩阵，作用在列向量 (x, y, z) 上。Cₙᵏ 表示连续做 k 次，Cₙⁿ = E。',
    },
    {
      tex: String.raw`\sigma_h=\begin{pmatrix}1&0&0\\0&1&0\\0&0&-1\end{pmatrix},\qquad i=\begin{pmatrix}-1&0&0\\0&-1&0\\0&0&-1\end{pmatrix}`,
      note: '对 xy 平面的反映，和对原点的反演。原点取在分子中心，主轴取 z 轴。',
    },
    {
      tex: String.raw`\begin{gathered}S_n=\sigma_h C_n,\qquad S_4^{\,2}=C_2\\S_1=\sigma,\qquad S_2=i\end{gathered}`,
      note: '旋转反映：先转 2π/n，再对垂直于轴的平面反映；这两步谁先谁后结果相同。分子有 Sₙ 轴时，单独的 Cₙ 或 σₕ 不一定是它的对称操作。',
    },
    {
      tex: String.raw`\hat R\,\vec r_a=\vec r_{b}\quad(\text{原子 }a,b\text{ 是同种元素})`,
      note: '判断标准：操作 R 把每个原子都移到一个同种原子原来的位置上。程序就是这样逐个检验的，容许误差 0.005 Å。',
    },
  ],
  conventions: [
    '旋转以逆时针为正（迎着轴的箭头方向看），与 Miessler 一致。Albright 一书取顺时针；两种取法得到的操作集合相同，只是 C₃ 与 C₃² 互换。',
    '操作作用在分子上，坐标轴和对称元素不动。',
    '元素是几何对象（点、线、面），操作是动作。一根 C₃ 轴对应 C₃、C₃² 两个操作；一个对称面只对应一个操作。',
    'σₕ 垂直于主轴；σᵥ、σd 包含主轴。有两组这样的平面时，通过原子较多的一组记为 σᵥ，另一组记为 σd；C₂′ 与 C₂″ 也按这个办法区分。',
    '只考虑原子的位置，不考虑孤对电子。对称元素由程序从坐标找出，不是手工标注的。',
  ],
  steps: [
    { title: '旋转', text: '默认是 NH₃ 的 C₃ 轴。按“执行操作”，三个 H 依次换位，N 不动。转完以后，如果不看编号，就看不出分子动过。' },
    { title: '不是任意角度都行', text: '把“操作进度”拖到中间。原子没有落在原来的位置上，所以这个角度不是对称操作。半透明的影子是原来的分子。选 CO₂ 的 C∞ 轴再试：转多少度都重合。' },
    { title: '反映', text: '在“对称元素”中选一个 σᵥ。平面内的原子不动，两侧的原子互换。H₂O 的两个对称面不同：一个就是分子平面，另一个只通过 O。' },
    { title: '反演', text: '选乙烷（交叉式）或 SF₆ 的 i。每个原子穿过中心到对面。CH₄ 没有对称中心：C–H 键的正对面没有 H。' },
    { title: '旋转反映', text: '选 CH₄ 的 S₄。前一半是转 90°，这时原子不重合；后一半是反映，这时才重合。所以 CH₄ 有 S₄，但没有 C₄。丙二烯也是这样。' },
    { title: '同一根轴上的多种操作', text: '选苯的 C₆ 轴，在“操作”中依次选 C₆、C₃、C₂、C₃²、C₆⁵。再看同一根轴上的 S₆ 和 S₃。打开“显示全部元素”，看它们都交于一点，这就是“点群”名称的由来。' },
    { title: '没有对称性', text: 'CHFClBr 的四个取代基都不同，除了什么都不做（E），没有别的对称操作。H₂O₂ 只有一根 C₂ 轴。它们都没有 σ、i 和 Sₙ，所以是手性的。' },
  ],
  crossLinks: ['organic/stereochemistry/chirality-cip'],
  prerequisites: ['inorganic/molecular-shape/vsepr'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 4 章，4.1 Symmetry Elements and Operations；4.3.1 Matrices',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 4 章，4.2 Symmetry of Molecules',
  ],
};

export default item;
