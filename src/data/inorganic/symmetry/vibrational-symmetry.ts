// IN-K12 振动的对称性与 IR / Raman 活性（知识页，可视化类型 ir-spectrum 的 symmetry 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { SymmetryIrData } from '../../../knowledge/vibmodes.ts';

const SHIM = '波数：T. Shimanouchi, NSRDS-NBS 39（NIST Chemistry WebBook）';
const CCC = '波数：NIST CCCBDB，实验振动能级';
const data: SymmetryIrData = {
  mode: 'symmetry',
  molecules: [
    { mol: 'h2o', source: SHIM, k: { HO: 7.673, 'HH@O': 0.662, rr: -0.094 }, modes: [{ s: 'A_{1}', nu: 3657, type: '对称伸缩' }, { s: 'A_{1}', nu: 1595, type: '弯曲' }, { s: 'B_{1}', nu: 3756, type: '反对称伸缩' }] },
    { mol: 'nh3', source: SHIM, k: { HN: 6.429, 'HH@N': 0.554, rr: -0.008, bb: -0.082 }, modes: [{ s: 'A_{1}', nu: 3337, type: '对称伸缩' }, { s: 'A_{1}', nu: 950, type: '对称变形，伞式' }, { s: 'E', nu: 3444, type: '简并伸缩' }, { s: 'E', nu: 1627, type: '简并变形' }] },
    { mol: 'co2', source: `${CCC}（ν₁ 是扣除 Fermi 共振后的值）`, k: { CO: 15.472, rrt: 1.277, lin: 0.77 }, modes: [{ s: 'Σ_{g}^{+}', nu: 1333, type: '对称伸缩' }, { s: 'Π_{u}', nu: 667, type: '弯曲' }, { s: 'Σ_{u}^{+}', nu: 2349, type: '反对称伸缩' }] },
    { mol: 'bf3', source: CCC, k: { BF: 6.593, rr: 1.117, 'FF@B': 1.02, oop: 2.596 }, modes: [{ s: 'A_{1}′', nu: 888, type: '对称伸缩' }, { s: 'A_{2}″', nu: 691, type: '面外弯曲' }, { s: 'E′', nu: 1449, type: '简并伸缩' }, { s: 'E′', nu: 480, type: '面内弯曲' }] },
    { mol: 'ch4', source: SHIM, k: { CH: 4.899, rr: 0.052, 'HH@C': 0.503, bb: -0.025 }, modes: [{ s: 'A_{1}', nu: 2917, type: '对称伸缩' }, { s: 'E', nu: 1534, type: '简并弯曲' }, { s: 'T_{2}', nu: 3019, type: '简并伸缩' }, { s: 'T_{2}', nu: 1306, type: '简并弯曲' }] },
    { mol: 'xef4', source: `${CCC}（B₂g、B₂ᵤ、低频 Eᵤ 的归属待核实）`, k: { FXe: 3.111, rr: 0.09, rrt: 0.143, 'FF@Xe': 0.506, linz: 1.061, lin: -0.053 }, modes: [{ s: 'A_{1g}', nu: 554, type: '对称伸缩' }, { s: 'A_{2u}', nu: 291, type: '同向面外弯曲' }, { s: 'B_{1g}', nu: 524, type: '相邻键反相伸缩' }, { s: 'B_{2g}', nu: 218, type: '面内弯曲' }, { s: 'B_{2u}', nu: 216, type: '交替面外弯曲' }, { s: 'E_{u}', nu: 586, type: '简并伸缩' }, { s: 'E_{u}', nu: 161, type: '面内弯曲' }] },
    { mol: 'sf6', source: CCC, k: { FS: 5.456, rr: 0.349, rrt: -0.145, 'FF@S': 2.299, lin: -0.237, bb: 0.211, rb: 0.795 }, modes: [{ s: 'A_{1g}', nu: 774, type: '对称伸缩' }, { s: 'E_{g}', nu: 642, type: '简并伸缩' }, { s: 'T_{1u}', nu: 948, type: '简并伸缩' }, { s: 'T_{1u}', nu: 616, type: '弯曲' }, { s: 'T_{2g}', nu: 525, type: '弯曲' }, { s: 'T_{2u}', nu: 347, type: '弯曲' }] },
    {
      mol: 'c12c2h2cl2', source: SHIM, k: { CC: 9.005, CH: 5.206, CCl: 3.725, 'CCl@C': 1.412, 'CH@C': 0.727, 'ClH@C': 0.177, rb: 0.356, oop: 1.246, tors: 0.618, oo: -0.149, ot: -0.159 },
      modes: [{ s: 'A_{1}', nu: 3077, type: 'C–H 伸缩' }, { s: 'A_{1}', nu: 1587, type: 'C=C 伸缩' }, { s: 'A_{1}', nu: 1179, type: 'C–H 弯曲' }, { s: 'A_{1}', nu: 711, type: 'C–Cl 伸缩' }, { s: 'A_{1}', nu: 173, type: 'CCCl 变形' }, { s: 'A_{2}', nu: 876, type: 'C–H 面外弯曲' }, { s: 'A_{2}', nu: 406, type: '扭转' }, { s: 'B_{1}', nu: 3072, type: 'C–H 伸缩' }, { s: 'B_{1}', nu: 1303, type: 'C–H 弯曲' }, { s: 'B_{1}', nu: 857, type: 'C–Cl 伸缩' }, { s: 'B_{1}', nu: 571, type: 'CCCl 变形' }, { s: 'B_{2}', nu: 697, type: 'C–H 面外弯曲' }],
    },
    {
      mol: 't12c2h2cl2', source: SHIM, k: { CC: 9.44, CH: 5.281, CCl: 4.118, 'CCl@C': 0.948, 'CH@C': 0.617, 'ClH@C': 0.396, rb: 0.633, oop: 1.227, tors: 0.673, oo: -0.141, ot: -0.175 },
      modes: [{ s: 'A_{g}', nu: 3073, type: 'C–H 伸缩' }, { s: 'A_{g}', nu: 1578, type: 'C=C 伸缩' }, { s: 'A_{g}', nu: 1274, type: 'C–H 弯曲' }, { s: 'A_{g}', nu: 846, type: 'C–Cl 伸缩' }, { s: 'A_{g}', nu: 350, type: 'CCCl 变形' }, { s: 'A_{u}', nu: 900, type: 'C–H 面外弯曲' }, { s: 'A_{u}', nu: 227, type: '扭转' }, { s: 'B_{g}', nu: 763, type: 'C–H 面外弯曲' }, { s: 'B_{u}', nu: 3090, type: 'C–H 伸缩' }, { s: 'B_{u}', nu: 1200, type: 'C–H 弯曲' }, { s: 'B_{u}', nu: 828, type: 'C–Cl 伸缩' }, { s: 'B_{u}', nu: 250, type: 'CCCl 变形' }],
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'vibrational-symmetry',
  title: '振动的对称性与 IR / Raman 活性（Symmetry of vibrations）',
  viz: 'ir-spectrum',
  data,
  defaults: { mol: 'h2o', mode: 3, partner: 1, phase: 1 },
  formulas: [
    {
      tex: String.raw`\Gamma_{\text{振动}}=\Gamma_{3N}-\Gamma_{\text{平动}}-\Gamma_{\text{转动}}`,
      note: '平动按 x、y、z 变换，转动按 Rₓ、R_y、R_z 变换。非直线分子剩 3N − 6 种振动，直线分子剩 3N − 5 种（绕分子轴的转动不存在）。',
    },
    {
      tex: String.raw`\chi_{3N}(R)=N_{\text{不动}}(R)\,\bigl(\pm1+2\cos\theta\bigr)`,
      note: '只有不改变位置的原子对特征标有贡献。每个原子贡献操作矩阵的迹：转动 θ 角取 +1，转动加反映（含 σ、i）取 −1。',
    },
    {
      tex: String.raw`\begin{gathered}\left(\frac{\partial\boldsymbol\mu}{\partial Q}\right)_0\neq0\iff\text{IR}\\ \left(\frac{\partial\boldsymbol\alpha}{\partial Q}\right)_0\neq0\iff\text{Raman}\end{gathered}`,
      note: 'Q 是简正坐标，μ 是偶极矩，α 是极化率。对称性给出必要条件：Q 与 x、y、z 之一同对称性才可能有红外活性，与 x²、xy 等二次函数同对称性才可能有拉曼活性。只适用于简谐近似下的基频，倍频和合频要另算。',
    },
    {
      tex: String.raw`\text{有 }i:\quad x,y,z\in u,\quad x^2,xy,\dots\in g`,
      note: '互斥规则（mutual exclusion）：有对称中心的分子，同一个基频不可能既有红外活性又有拉曼活性。两种都不活性的振动是可能的，例如 SF₆ 的 T₂u。',
    },
  ],
  conventions: [
    '波数是气相或液相的实测基频，取自 NIST 汇编；ν 的编号按惯例：先按对称性排，再按波数从高到低。SF₆ 的 ν₆ 和 XeF₄ 的 ν₅ 两种光谱都不活性，不能直接看到，数值是间接得到的。',
    '箭头是计算得到的：用一组简谐力常数建立方程，按不可约表示分块求解。力常数由实测波数拟合，算出的波数与实测相差不超过 7%；它们只用来画位移，不当作测量结果。',
    '同一对称性只出现一次的振动，位移方向基本由对称性和质心不动决定；同一对称性出现多次时，伸缩与弯曲的混合程度依赖力常数，属于示意。',
    '振幅放大到约 0.3 Å，便于观看。所有振动按同一速度播放，不代表真实频率。',
    '坐标轴：主轴为 z，C₂ᵥ 的分子平面为 xz。CO₂ 属于无限群 D∞h，计算用它的子群 D₂ₕ，再换回 Σ、Π 的名称。',
    '棒图只表示一个基频是否允许，高度与强度无关；简并的振动只画一根。',
  ],
  steps: [
    { title: '水的三种振动', text: '默认是 H₂O 的反对称伸缩 ν₃，属于 B₁。按“播放”看原子怎样运动，再切到 ν₁、ν₂：它们在任何对称操作下都不变，属于 A₁。三种都有红外和拉曼活性。' },
    { title: '在振动，红外却看不见', text: '换到 CO₂，选 ν₁。两个 C=O 键同步伸长，偶极矩始终为零，红外谱中没有这条带；但分子变大变小，极化率改变，拉曼能看到。ν₂、ν₃ 正好相反。' },
    { title: '互斥规则', text: '看 CO₂、反式 CHCl=CHCl、XeF₄ 和 SF₆ 的棒图：朝上和朝下的棒从不共用一个基频。如果某个分子的红外和拉曼没有重合的基频，它很可能有对称中心。' },
    { title: '区分顺式和反式', text: '比较两种 CHCl=CHCl。反式的 C=C 伸缩（1578 cm⁻¹）只在拉曼中出现；顺式没有对称中心，同一种振动（1587 cm⁻¹）在红外中也出现。' },
    { title: '简并振动', text: '选 NH₃ 的 ν₃ 或 CH₄ 的 ν₃，拖动“简并的第几个”。两个或三个位移图样不同，波数相同，在谱图中只算一条带。' },
    { title: '看不见的振动', text: '选 SF₆ 的 ν₆（T₂u），两种光谱都不活性。它的波数只能由合频等间接得到。' },
    { title: '数谱带判结构', text: 'BF₃ 的 ν₁ 没有红外活性，NH₃ 的 ν₁ 有。平面的 D₃ₕ 比三角锥的 C₃ᵥ 少一条红外带，这样可以判断 AX₃ 是不是平面的。' },
  ],
  crossLinks: ['inorganic/organometallic-bonding/carbonyl-ir'],
  prerequisites: ['inorganic/symmetry/character-tables', 'organic/structure-determination/ir-modes'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 4 章，4.4.2 Molecular Vibrations（表 4.11–4.13，例 4.4、4.7）',
    'T. Shimanouchi, Tables of Molecular Vibrational Frequencies, Consolidated Volume I, NSRDS-NBS 39, National Bureau of Standards, 1972（经 NIST Chemistry WebBook，SRD 69 查阅：H₂O、NH₃、CH₄、CHCl=CHCl）',
    'NIST Computational Chemistry Comparison and Benchmark Database（CCCBDB，SRD 101），Experimental vibrational levels：CO₂、BF₃、SF₆、XeF₄',
  ],
};

export default item;
