// IN-K51 高自旋与低自旋（知识页，可视化类型 d-splitting）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { SplitData } from '../../../knowledge/dsplit.ts';

const SRC = 'Miessler 第 5 版，表 10.6（Δₒ 与平均成对能）';
const data: SplitData = {
  geometries: ['octahedral', 'tetrahedral'],
  controls: ['set', 'geo', 'D', 'P', 'n', 'spin'],
  side: 'spin',
  presets: [
    { id: 'fe2', label: '[Fe(H₂O)₆]²⁺（d⁶）', D: 9.35, P: 17.6, n: 6, unpaired: 4, source: SRC },
    { id: 'fe3', label: '[Fe(H₂O)₆]³⁺（d⁵）', D: 14, P: 30, n: 5, unpaired: 5, source: SRC },
    { id: 'co2', label: '[Co(H₂O)₆]²⁺（d⁷）', D: 8.4, P: 22.5, n: 7, unpaired: 3, source: SRC },
    { id: 'co3', label: '[Co(H₂O)₆]³⁺（d⁶）', D: 16.75, P: 21, n: 6, unpaired: 0, note: '它是表中唯一的低自旋水合离子，而 Δₒ 略小于 P。可见“Δₒ 与平均成对能比大小”只是近似判据，两者接近时必须看磁性测量。', source: SRC },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'spin-states',
  title: '高自旋与低自旋（High spin and low spin）',
  viz: 'd-splitting',
  data,
  defaults: { set: 'fe2', geo: 'octahedral', orb: 'z²', D: 9.35, P: 17.6, n: 6, spin: 'auto', zero: 'mean', lob: 'sigma' },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`E=\sum_i n_i\,\varepsilon_i+P\,N_{\text{pair}}`,
      note: '一种填法的能量：轨道能量之和，加上每一对电子付出的成对能 P。这里 P 取平均值，对每一对都相同，这是近似。',
    },
    {
      tex: String.raw`E_{\mathrm{ls}}-E_{\mathrm{hs}}=\begin{cases}P-\Delta_o & d^4,\,d^7\\ 2\left(P-\Delta_o\right) & d^5,\,d^6\end{cases}`,
      note: '八面体场。从高自旋变成低自旋，d⁴ 与 d⁷ 有 1 个电子从 e_g 落到 t₂g 并多出一对，d⁵ 与 d⁶ 有 2 个。所以分界都在 Δₒ = P。',
    },
    {
      tex: String.raw`P=\Pi_c+\Pi_e`,
      note: '成对能有两个来源：两个电子挤在同一轨道的库仑排斥 Π_c，以及自旋平行的电子对减少而损失的交换能 Π_e。后者随 dⁿ 变化，所以不同电子数的 P 不同。',
    },
  ],
  conventions: [
    '“自旋态”选“能量最低”时，程序比较所有可能的未成对电子数，取总能量最低的一种；选“高自旋”或“低自旋”时，强制按该方式填充，并在结论中指出它是否稳定。',
    '四个水合离子的 Δₒ 与 P 取自 Miessler 表 10.6，单位换算为 10³ cm⁻¹。拖动滑块后变成“自定”，数值只是示意。',
    '选“四面体”时，Δₒ 滑块仍表示同样配体的八面体分裂能，实际分裂是它的 4/9。',
    '只讨论基态的电子填法，不含谱项之间的混合和自旋–轨道耦合。',
  ],
  steps: [
    { title: '默认：[Fe(H₂O)₆]²⁺', text: 'd⁶，Δₒ 小于成对能。让第 5、第 6 个电子留在分裂的两组轨道中更划算，得到 4 个未成对电子，高自旋。' },
    { title: '增大 Δₒ', text: '把 Δₒ 向右拖。右侧图中低自旋的直线一路下降，在 Δₒ = P 处穿过零线，之后低自旋更稳定，6 个电子全部进入 t₂g。强场配体（如 CN⁻）起的就是这个作用。' },
    { title: '改变成对能', text: '把 P 拖小，分界点向左移。第二、三过渡系的 4d、5d 轨道更大，成对能较小，Δₒ 又较大，所以几乎都是低自旋。' },
    { title: '哪些电子数有选择', text: '改变 d 电子数。只有 d⁴ 到 d⁷ 在八面体场中有高、低自旋两种填法；d¹ 到 d³、d⁸ 到 d¹⁰ 只有一种。' },
    { title: '中间自旋不占优', text: '看 d⁵、d⁶ 的虚线，它是未成对电子数居中的填法。在理想八面体场中，它与另两条线交在同一点，始终不是最低。对称性降低后（例如平面四方形）它才可能成为基态。' },
    { title: '判据的局限', text: '选 [Co(H₂O)₆]³⁺：按数值模型给出高自旋，实测却是低自旋。Δₒ 与 P 接近时，不能只靠这个简单比较下结论。' },
  ],
  crossLinks: ['inorganic/electron-transfer/cobalt-ammine-exchange', 'inorganic/ligand-field/magnetic-moment', 'inorganic/ligand-field/spin-crossover'],
  prerequisites: ['inorganic/ligand-field/crystal-field', 'inorganic/atomic-structure/electron-configuration'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 10 章，10.3.2 Orbital Splitting and Electron Spin（表 10.5、10.6）、10.3.3',
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 1 章，1.6 The Crystal Field；第 15 章，15.1 Magnetism and Spin States',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 8 章，8.8 Low versus High Spin States；第 15 章，15.2',
  ],
};

export default item;
