// IN-K59 自旋交叉（知识页，可视化类型 magnetism 的 crossover 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { MagnetismData } from '../../../knowledge/magnetism.ts';

const data: MagnetismData = { mode: 'crossover' };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'spin-crossover',
  title: '自旋交叉（Spin crossover）',
  viz: 'magnetism',
  data,
  defaults: { dH: 13, dS: 65, G: 0, dir: 'heat', T: 200, y: 'gamma' },
  formulas: [
    {
      tex: String.raw`\Delta G=\Delta H-T\Delta S,\qquad T_{1/2}=\frac{\Delta H}{\Delta S}`,
      note: '低自旋 → 高自旋的热力学，ΔH 与 ΔS 当作不随温度变化。低自旋的焓低，高自旋的熵大，所以低温是低自旋，高温是高自旋。',
    },
    {
      tex: String.raw`\ln\frac{1-\gamma}{\gamma}=\frac{\Delta H+\Gamma(1-2\gamma)}{RT}-\frac{\Delta S}{R}`,
      note: 'Slichter–Drickamer 模型，γ 是高自旋分数，Γ 是分子间相互作用（协同）参数。它是平均场近似：每个分子只感受到周围的平均组成。Γ = 0 时就是普通的两态平衡。',
    },
    {
      tex: String.raw`\Gamma>2RT_{1/2}`,
      note: '出现回滞的条件。它来自 G(γ) 在 γ = 1/2 处由极小变成极大；同样是平均场模型的结果。',
    },
    {
      tex: String.raw`\chi T=\gamma\,(\chi T)_{\mathrm{hs}}+(1-\gamma)\,(\chi T)_{\mathrm{ls}}`,
      note: '八面体 d⁶：低自旋 S = 0，忽略其很小的磁化率；高自旋 S = 2，取 g = 2，χT = 3.00 cm³ K mol⁻¹。实际的铁(II) 因轨道贡献会略高。',
    },
  ],
  conventions: [
    '对象是八面体 d⁶，最常见的是铁(II)。条件是两种自旋态的 Gibbs 能差与 k_BT 同一量级，Δₒ 与成对能 P 接近。',
    'ΔH、ΔS、Γ 是示意值，不对应某个化合物。Gütlich 等的综述给出铁(II) 的典型范围：ΔH 约 10–20 kJ mol⁻¹，ΔS 约 50–80 J mol⁻¹ K⁻¹；滑块比这略宽。',
    '升温曲线沿低自旋一支走到它消失为止，降温曲线沿高自旋一支走，这是理想的极限情形。真实样品常在此之前就转变，回滞比模型窄。',
    'G(γ) 图以纯低自旋为零点，含理想混合熵。',
    '不同文献对 Γ 的定义可能差一个倍数，比较数值前先看公式。',
  ],
  steps: [
    { title: '默认：Γ = 0，渐变', text: '分子互不影响，转变是一条平缓的 S 形曲线，跨越上百开。溶液中的自旋交叉就是这样。T½ = ΔH/ΔS = 200 K。' },
    { title: '改变 ΔH 与 ΔS', text: '增大 ΔH，T½ 升高；增大 ΔS，T½ 降低。ΔH 增大相当于配体场变强。' },
    { title: '熵从哪里来', text: '高自旋的自旋简并度是 5，只贡献 R ln 5 ≈ 13.4 J mol⁻¹ K⁻¹，约占总熵变的五分之一到四分之一。其余主要来自振动：两个电子进入反键的 e_g，铁–配体键伸长约 0.2 Å 而变弱，振动频率降低。' },
    { title: '加入协同作用', text: '把 Γ 从 0 往上拖。固体中一个分子变大，会通过晶格推动邻居一起变，曲线变陡；接近 2RT½ 时几乎垂直。' },
    { title: '回滞', text: '把 Γ 调到 5 左右：升温与降温走不同的路线。把 T 放在两个跳变温度之间，再切换变温方向，同一温度下有两个状态。右侧 G(γ) 有两个极小，这就是双稳态。' },
    { title: '真实例子', text: '综述中的两个化合物：[Fe(phen)₂(NCS)₂] 在约 175 K 突变；[Fe(ptz)₆](BF₄)₂ 在约 135 K 转变，回滞约 7 K（ptz 是 1-丙基四唑）。' },
  ],
  crossLinks: ['inorganic/ligand-field/spin-states'],
  prerequisites: ['inorganic/ligand-field/magnetic-moment'],
  sources: [
    'P. Gütlich, A. B. Gaspar, Y. Garcia, Spin state switching in iron coordination compounds, Beilstein J. Org. Chem. 2013, 9, 342–391, doi:10.3762/bjoc.9.39（综述）',
    'C. P. Slichter, H. G. Drickamer, Pressure-Induced Electronic Changes in Compounds of Iron, J. Chem. Phys. 1972, 56, 2142–2160, doi:10.1063/1.1677511（协同模型的原始论文，只读到摘要）',
  ],
};

export default item;
