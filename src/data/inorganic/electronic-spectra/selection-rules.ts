// IN-K64 d–d 跃迁的选律与强度（知识页，可视化类型 uv-vis-spectrum 的 rules 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { UvVisData } from '../../../knowledge/uvvis.ts';

const M = 'Miessler 等，Inorganic Chemistry，第 5 版';
const data: UvVisData = {
  mode: 'rules',
  nu: 18000,
  species: [
    { id: 'mn-aqua', label: '[Mn(H₂O)₆]²⁺', bands: [{ nu: 24900, eps: 0.038, w: 1200, kind: 'spin-forbidden', label: '⁶A₁g → 四重态' }], src: `${M}，习题 11.9`, note: '高自旋 d⁵ 没有别的六重态，所有 d–d 跃迁都是自旋禁阻的，同时又是 Laporte 禁阻的，所以溶液只有极浅的粉红色。' },
    { id: 'co-aqua', label: '[Co(H₂O)₆]²⁺（八面体）', bands: [{ nu: 19500, eps: 4.7, w: 4500, kind: 'd-d', label: '⁴T₁g(F) → ⁴T₁g(P)', epsNote: 'read' }], src: `${M}，图 11.8（读图值）`, note: '自旋允许、Laporte 禁阻，靠振动耦合得到强度，这是八面体配合物最常见的情形。' },
    { id: 'cr-aqua', label: '[Cr(H₂O)₆]³⁺（八面体）', bands: [{ nu: 17400, eps: 15.5, w: 3500, kind: 'd-d', label: '⁴A₂g → ⁴T₂g', epsNote: 'read' }, { nu: 24000, eps: 17, w: 4500, kind: 'd-d', label: '⁴A₂g → ⁴T₁g(F)', epsNote: 'read' }], src: `${M}，图 11.8（读图值）；第一个谱带的位置见表 10.6`, note: '两条谱带都是自旋允许、Laporte 禁阻，ε 都在 5–50 的范围内。' },
    { id: 'co-chloro', label: '[CoCl₄]²⁻（四面体）', bands: [{ nu: 14800, eps: 600, w: 2500, kind: 'd-d', label: '⁴A₂ → ⁴T₁(P)', epsNote: 'tbd' }], src: '位置与 ε 为常见数值，没有核对原始文献（待核实）；蓝色与四面体构型见 Miessler 第 10 章', note: '四面体没有对称中心，同样是 Co(II)，谱带比八面体的水合离子强约两个数量级，所以蓝色很深。' },
    { id: 'mno4', label: 'MnO₄⁻（电荷转移）', bands: [{ nu: 19050, eps: 3340, w: 4000, kind: 'LMCT', label: 'O 2p → Mn 3d', epsNote: 'tbd' }], src: 'S. T. McBeath, D. P. Wilkinson, N. J. D. Graham, Chemosphere 2020, 251, 126626（525 nm 处的 ε；只读了摘要，别处常见的值约为 2400，待核实）', note: '这不是 d–d 跃迁：Mn(VII) 是 d⁰。电子从配体的轨道转到金属的轨道，两条选律都满足，所以更强。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'selection-rules',
  title: 'd–d 跃迁的选律与强度（Selection rules and intensity of d–d transitions）',
  viz: 'uv-vis-spectrum',
  data,
  defaults: { centre: true, vibronic: true, spin: true, soc: true, sys: 'co-aqua', unit: 'nm' },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\begin{gathered}\varepsilon\;\propto\;|\boldsymbol\mu_{fi}|^2,\quad \boldsymbol\mu_{fi}=\int\Psi_f^{*}\,\hat{\boldsymbol\mu}\,\Psi_i\,\mathrm d\tau\\ \hat{\boldsymbol\mu}=-e\sum_i\mathbf r_i\end{gathered}`,
      note: '电偶极跃迁：强度正比于跃迁偶极矩的平方。μ 等于零就是“禁阻”。磁偶极和电四极跃迁弱得多，这里不计。',
    },
    {
      tex: String.raw`g\times u\times g=u\;\Rightarrow\;\int \psi_{d'}\,\mathbf r\,\psi_d\,\mathrm d\tau=0`,
      note: 'Laporte 选律：r 对反演是奇的（u），d 轨道都是偶的（g），被积函数是奇的，积分为零。只在有对称中心时严格成立。',
    },
    {
      tex: String.raw`\hat{\boldsymbol\mu}\ \text{不含自旋}\;\Rightarrow\;\Delta S=0`,
      note: '自旋选律：初态和终态的自旋波函数正交时积分为零。自旋轨道耦合使不同 S 的态混合，S 不再是好量子数，禁阻就被部分解除。金属越重，耦合越强。',
    },
    {
      tex: String.raw`\boldsymbol\mu_{fi}(Q)=\boldsymbol\mu_{fi}(0)+\sum_k\left(\frac{\partial\boldsymbol\mu_{fi}}{\partial Q_k}\right)_0Q_k+\dots`,
      note: '振动耦合（vibronic coupling）：第一项在有对称中心时为零，但 u 对称的振动 Q 使第二项不为零。适用于小振幅振动。',
    },
  ],
  conventions: [
    '图的纵坐标是 ε 的对数，每一大格差 10 倍。红线是按选律估计的谱带，蓝线是实例。',
    '估计值只表示数量级（示意）。八面体、自旋允许取 16，即教材给出的范围 5–50 的几何平均；自旋禁阻的乘以 1/100，结果小于 1，与教材给第一过渡系的范围一致。',
    '四面体的估计值取 500。教材只说“常常强得多”，没有给数值，这个数待核实。',
    '估计的谱带固定画在 18 000 cm⁻¹，半高宽 4000 cm⁻¹；它的位置没有物理意义。',
    '选律说的是单个跃迁的强度。能级差（谱带位置）由 Δ 和电子排斥决定，与选律无关。',
  ],
  steps: [
    { title: '默认：八面体的 d–d 谱带', text: '有对称中心、有振动耦合、自旋不变：ε 在十几上下。对比 [Co(H₂O)₆]²⁺ 的实测谱带，数量级相同。' },
    { title: '关掉振动耦合', text: '取消“振动耦合”：红色谱带消失。假如原子完全不动，八面体配合物的 d–d 跃迁就是严格禁阻的。' },
    { title: '去掉对称中心', text: '取消“有对称中心”：强度升到几百。四面体中金属的 p 轨道和 d 轨道都有 t₂ 对称性，可以混合，跃迁就带上了 d → p 的成分。把实例换成 [CoCl₄]²⁻ 对比。' },
    { title: '自旋禁阻', text: '恢复前两项，再取消“自旋多重度不变”：强度降到 1 以下。把实例换成 [Mn(H₂O)₆]²⁺，它的 ε 只有 0.038。' },
    { title: '关掉自旋轨道耦合', text: '再取消“自旋轨道耦合”：谱带完全消失。Mn(II) 还能看出一点颜色，正是因为这种耦合不等于零。' },
    { title: '与电荷转移比较', text: '把实例换成 MnO₄⁻：ε 达到几千。电荷转移跃迁不受 Laporte 选律限制，比 d–d 谱带强两到三个数量级。' },
  ],
  crossLinks: ['inorganic/symmetry/direct-product', 'inorganic/electronic-spectra/charge-transfer-spectra', 'inorganic/electronic-spectra/tanabe-sugano'],
  prerequisites: ['inorganic/electronic-spectra/complex-colour', 'inorganic/electronic-spectra/term-symbols'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 11 章，11.3.1 Selection Rules、11.3.3（图 11.8 与 [Mn(H₂O)₆]²⁺ 的讨论）、11.3.6 Tetrahedral Complexes、11.3.7 Charge-Transfer Spectra',
  ],
};

export default item;
