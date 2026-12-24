// IN-K68 镧系离子的 f–f 光谱与磁性（知识页，可视化类型 uv-vis-spectrum 的 lanthanide 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { LanthanideData } from '../../../knowledge/lanthanide.ts';

const S1 = 'D. C. Stewart，UCRL-182（1948）';
const S2 = 'D. C. Stewart，ANL-5624（1956）';
const data: LanthanideData = {
  mode: 'lanthanide',
  dd: { nu: 20200, eps: 5, w: 4000, kind: 'd-d', label: '[Ti(H₂O)₆]³⁺，495 nm（ε 和带宽为示意）', epsNote: 'assumed' },
  muSrc: 'H. Lueken，Course of lectures on magnetism of lanthanide ions（RWTH Aachen，2008），表 2（295 K；自旋–轨道常数也取自该表）',
  levelSrc: '取自 LaF₃ 晶体中的光谱（ANL-88-8），是各能级子能级的平均，舍入到 10 cm⁻¹。',
  ions: [
    { id: 'Ce', el: 'Ce', n: 1, zeta: 625, mu: [2.3, 2.5], src: `${S1}，表 4`,
      bands: [{ nm: 238, eps: 655, to: '5d', fd: true }, { nm: 253, eps: 755, to: '5d', fd: true }, { nm: 296, eps: 25, to: '5d', fd: true }],
      note: '只有一个 4f 电子，²F 只有两个能级：²F₅/₂ 和 ²F₇/₂，相差约 2200 cm⁻¹，f–f 跃迁在红外区。图中的谱带是 4f → 5d 跃迁，宇称允许，ε 高达几百，而且很宽，因为 5d 轨道伸到外面，受水分子影响。' },
    { id: 'Pr', el: 'Pr', n: 2, zeta: 758, mu: [3.4, 3.6], src: `${S1}，表 5`,
      bands: [{ nm: 444, eps: 9.8, to: '³P₂' }, { nm: 468.9, eps: 4.35, to: '³P₁' }, { nm: 482.5, eps: 3.85, to: '³P₀' }, { nm: 590, eps: 1.86, to: '¹D₂' }, { nm: 1025, eps: 0.23, to: '¹G₄' }],
      note: '蓝紫光区三条谱带加上黄光区一条，剩下绿光最多。³P 谱带与基态 ³H₄ 的多重度相同，¹D₂ 要改变多重度，所以弱一些，但并不弱很多：自旋–轨道耦合已经把不同多重度混在一起。' },
    { id: 'Nd', el: 'Nd', n: 3, zeta: 884, mu: [3.4, 3.5], src: `${S1}，表 6`,
      bands: [{ nm: 354, eps: 4.13, to: '⁴D₃/₂ 等' }, { nm: 522.3, eps: 3.74, to: '⁴G₇/₂ 等' }, { nm: 575.5, eps: 5.97, to: '⁴G₅/₂、²G₇/₂' }, { nm: 742.5, eps: 5.6, to: '⁴F₇/₂、⁴S₃/₂' }, { nm: 797, eps: 6.9, to: '⁴F₅/₂、²H₉/₂' }, { nm: 868, eps: 2.9, to: '⁴F₃/₂' }],
      note: '575 nm 附近的谱带最显眼，吸收黄光。同一张表里，另一组实验者在 575.2 nm 测得 ε = 7.4：谱带太窄，仪器狭缝的宽度会影响峰高。Nd³⁺ 的 ⁴F₃/₂ 能级就是 Nd:YAG 激光的上能级。' },
    { id: 'Pm', el: 'Pm', n: 4, zeta: 1000, mu: null, src: 'Pm 有放射性，两份报告都没有测它的光谱',
      bands: [],
      note: 'Pm 没有稳定同位素，这里没有画光谱。出处的表中 2.9 μ_B 一值取自 Nd²⁺ 化合物，它与 Pm³⁺ 同为 4f⁴，所以没有当作 Pm³⁺ 的实测值。' },
    { id: 'Sm', el: 'Sm', n: 5, zeta: 1157, mu: [1.6, 1.6], levels: [0, 1060, 2270, 3590, 4980, 6390], src: `${S1}，表 7`,
      bands: [{ nm: 362, eps: 0.69, to: '⁴D₃/₂' }, { nm: 374.6, eps: 0.66, to: '⁶P₇/₂' }, { nm: 401.6, eps: 2.98, to: '⁶P₃/₂' }, { nm: 464, eps: 0.5, to: '⁴I₁₃/₂ 等' }, { nm: 479, eps: 0.55, to: '⁴I₁₁/₂ 等' }, { nm: 955, eps: 0.35, to: '⁶F₁₁/₂' }, { nm: 1095, eps: 1.42, to: '⁶F₉/₂' }],
      note: 'g_J√(J(J+1)) 只有 0.85，明显低于实测值。原因是 ⁶H₇/₂ 只高约 1000 cm⁻¹：磁场把它混进基态（二级 Zeeman 效应），室温下还有少量离子处在这个能级上。把温度调到 5 K，算出的磁矩回到 0.85 附近。' },
    { id: 'Eu', el: 'Eu', n: 6, zeta: 1326, mu: [3.5, 3.5], levels: [0, 370, 1030, 1900, 2900, 3980, 5050], src: `${S1}，表 8`,
      bands: [{ nm: 317.7, eps: 0.739, to: '⁵H' }, { nm: 361.7, eps: 0.418, to: '⁵D₄' }, { nm: 394.3, eps: 2.36, to: '⁵L₆' }, { nm: 465, eps: 0.052, to: '⁵D₂' }, { nm: 526.2, eps: 0.078, to: '⁵D₁' }, { nm: 536, eps: 0.029, to: '⁵D₁', hot: true }],
      note: '基态 J = 0，简单公式给出 0，实测却有 3.5。⁷F₁ 只高约 370 cm⁻¹，室温下约三分之一的离子处在这个能级上，磁场还把它混进基态。光谱给出同样的证据：526.2 和 536.0 nm 两条谱带到达同一个 ⁵D₁，相差约 350 cm⁻¹，后一条从 ⁷F₁ 出发。计算值 3.25 用的是 LaF₃ 晶体中测得的能级；若用 ζ 按 Landé 规则计算则是 3.62。实测值在两者之间。' },
    { id: 'Gd', el: 'Gd', n: 7, zeta: 1450, mu: [7.8, 7.9], src: `${S1}，表 9`,
      bands: [{ nm: 272.7, eps: 2.04, to: '⁶I' }, { nm: 275.6, eps: 1.22, to: '⁶I' }, { nm: 305, eps: 0.042, to: '⁶P₅/₂' }, { nm: 310.8, eps: 0.086, to: '⁶P₇/₂' }],
      note: '半充满，七个电子自旋全部平行，L = 0，磁矩就是只算自旋的值。所有 f–f 激发都要翻转一个自旋，第一条谱带已在 311 nm，所以溶液无色。' },
    { id: 'Tb', el: 'Tb', n: 8, zeta: 1709, mu: [9.7, 9.8], src: `${S2}，表 II`,
      bands: [{ nm: 219, eps: 388, to: '5d', fd: true }, { nm: 351, eps: 0.3, to: '⁵L₉ 等' }, { nm: 369, eps: 0.36, to: '⁵L₁₀' }, { nm: 378, eps: 0.19, to: '⁵D₃' }, { nm: 487.5, eps: 0.03, to: '⁵D₄' }],
      note: '从 Tb³⁺ 起，4f 壳层超过半充满，基态的 J 变成 L + S，自旋和轨道磁矩相加，磁矩变大。报告在 219 nm 测到 ε = 388 的强谱带：拆开半充满壳层多出来的那个电子比较容易进入 5d。它在画面左边缘以外。' },
    { id: 'Dy', el: 'Dy', n: 9, zeta: 1932, mu: [10.2, 10.6], src: `${S2}，表 III`,
      bands: [{ nm: 325.1, eps: 1.8, to: '⁶P₃/₂ 等' }, { nm: 350.5, eps: 2.57, to: '⁶P₇/₂' }, { nm: 364.7, eps: 2.16, to: '⁶P₅/₂ 等' }, { nm: 387.5, eps: 0.89, to: '⁴I₁₃/₂ 等' }, { nm: 453, eps: 0.28, to: '⁴I₁₅/₂' }, { nm: 809, eps: 1.87, to: '⁶F₅/₂' }, { nm: 911, eps: 2.51, to: '⁶F₇/₂' }, { nm: 1102, eps: 1.55, to: '⁶F₉/₂、⁶H₇/₂' }],
      note: '磁矩在 Dy³⁺ 和 Ho³⁺ 处最大。强谱带都在紫外和近红外，可见区只有很弱的几条，所以颜色很浅。' },
    { id: 'Ho', el: 'Ho', n: 10, zeta: 2141, mu: [10.3, 10.5], src: `${S2}，表 IV`,
      bands: [{ nm: 361.2, eps: 2.0, to: '³H₆、⁵G₅' }, { nm: 416.1, eps: 2.46, to: '⁵G₅' }, { nm: 451, eps: 3.92, to: '⁵G₆' }, { nm: 485.5, eps: 1.71, to: '⁵F₃' }, { nm: 536.5, eps: 4.44, to: '⁵F₄、⁵S₂' }, { nm: 641, eps: 2.83, to: '⁵F₅' }, { nm: 1160, eps: 0.72, to: '⁵I₆' }],
      note: '可见区有好几条尖锐的谱带。451 nm 附近的谱带对配体特别敏感，称为超灵敏跃迁（hypersensitive transition）：高氯酸盐溶液的 ε 是 3.92，报告引用的另一组氯化物溶液数据是 5.10。' },
    { id: 'Er', el: 'Er', n: 11, zeta: 2369, mu: [9.4, 9.5], src: `${S2}，表 V`,
      bands: [{ nm: 255, eps: 7.97, to: '⁴D₇/₂' }, { nm: 364.4, eps: 2.06, to: '⁴G₉/₂ 等' }, { nm: 379.3, eps: 6.66, to: '⁴G₁₁/₂' }, { nm: 487.5, eps: 2.15, to: '⁴F₇/₂' }, { nm: 523.5, eps: 3.46, to: '²H₁₁/₂' }, { nm: 542, eps: 0.76, to: '⁴S₃/₂' }, { nm: 654, eps: 2.12, to: '⁴F₉/₂' }, { nm: 980, eps: 1.03, to: '⁴I₁₁/₂' }],
      note: '523.5 nm 的谱带吸收绿光，所以溶液带粉红色。它与 379.3 nm 的谱带都是超灵敏跃迁。' },
    { id: 'Tm', el: 'Tm', n: 12, zeta: 2628, mu: [7.5, 7.5], src: `${S2}，表 VI`,
      bands: [{ nm: 262, eps: 0.95, to: '³P₂' }, { nm: 360, eps: 0.79, to: '¹D₂' }, { nm: 464.2, eps: 0.46, to: '¹G₄' }, { nm: 682.5, eps: 2.34, to: '³F₃' }, { nm: 781, eps: 1.01, to: '³H₄' }, { nm: 1223, eps: 0.88, to: '³H₅' }],
      note: '最强的可见谱带在红光区 682.5 nm。781 nm 的上能级有的书写作 ³F₄：³H₄ 与 ³F₄ 混合得很厉害，名称随计算方法而变。' },
    { id: 'Yb', el: 'Yb', n: 13, zeta: 2870, mu: [4.5, 4.5], src: `${S2}，表 VII`,
      bands: [{ nm: 978, eps: 2.0, to: '²F₅/₂' }],
      note: '相当于 4f 壳层里有一个空穴，只有 ²F₇/₂ 和 ²F₅/₂ 两个能级，所以整个 f–f 光谱只有近红外的一条谱带。可见区没有吸收，溶液无色。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'lanthanide-spectra',
  title: '镧系离子的 f–f 光谱与磁性（f–f spectra and magnetism of the lanthanide ions）',
  viz: 'uv-vis-spectrum',
  data,
  defaults: { ion: 'Pr', w: 400, cl: 0.3, T: 295, dd: false, unit: 'nm' },
  formulas: [
    {
      tex: String.raw`\begin{aligned}S&=\max\Bigl(\sum m_s\Bigr),\quad L=\max\Bigl(\sum m_l\Bigr)\\ J&=\begin{cases}|L-S|&n<7\\ L+S&n\ge 7\end{cases}\end{aligned}`,
      note: 'Hund 规则，只用来找基态。前提是电子排斥 > 自旋–轨道耦合 > 配体场，4f 离子符合。',
    },
    {
      tex: String.raw`\begin{aligned}g_J&=1+\frac{J(J+1)+S(S+1)-L(L+1)}{2J(J+1)}\\ \mu_{\mathrm{eff}}&=g_J\sqrt{J(J+1)}\ \mu_B\end{aligned}`,
      note: '取自旋的 g = 2。适用条件：只有基态能级有离子占据，而且离上一个能级远大于 kT。Sm³⁺ 和 Eu³⁺ 不满足。',
    },
    {
      tex: String.raw`\begin{aligned}\mu_{\mathrm{eff}}^2&=\sum_J p_J\bigl[g_J^2J(J+1)+3kT\,\alpha_J\bigr]\\ p_J&=\frac{(2J+1)\,e^{-E_J/kT}}{\sum_{J'}(2J'+1)\,e^{-E_{J'}/kT}}\end{aligned}`,
      note: 'van Vleck 公式（自由离子），μ_eff 以 μ_B 为单位。p_J 是能级 J 的占据份额，即右侧表格的最后一列。α_J 是二级 Zeeman 项，大小与 1/ΔE 成正比：能级越近，磁场越容易把它们混合。没有计入配体场，所以很低温度下的数值不可靠。',
    },
    {
      tex: String.raw`E_J-E_{J-1}=\lambda J,\qquad \lambda=\pm\frac{\zeta_{4f}}{2S}`,
      note: 'Landé 间隔规则。n < 7 取正号，n > 7 取负号，所以后半段 J 大的能级反而最低。这个规则只是近似，Sm³⁺ 和 Eu³⁺ 改用实测能级。',
    },
  ],
  conventions: [
    'ε 的单位是 L mol⁻¹ cm⁻¹。位置和 ε 取自两份高氯酸溶液的测量报告，只列主要谱带。报告的作者说明，波长较长处仪器的狭缝会压低窄谱带的 ε。',
    '上能级的归属：把谱带的能量与 LaF₃ 晶体中的能级（ANL-88-8）对照得到。写“等”的谱带含有几个靠得很近的能级，只写主要的一个。',
    '谱带画成波数坐标下的高斯曲线。半高宽 400 cm⁻¹ 是从报告的谱图估读的量级，可以用滑块改变；真实谱带的形状不对称，还有配体场分裂。4f → 5d 谱带的带宽取 4000 cm⁻¹，是示意。',
    '颜色只用画出的谱带计算，算法与“配合物的颜色与 d–d 吸收”一页相同。带宽是估计的，所以颜色只能看趋势。',
    '光谱项写成 ²S⁺¹L_J。4f 轨道从 m_l = +3 开始填，先填自旋向上。',
    '磁矩图的圆圈是当前温度的计算值，红色粗线是 295 K 的实测范围，两者只有在 295 K 附近才能直接比较。',
  ],
  steps: [
    { title: '窄而弱的谱带', text: '默认是 Pr³⁺。谱带很窄，ε 不到 10。勾选“叠加 d–d 谱带”对比：4f 轨道藏在 5s、5p 壳层里面，几乎不受配体振动的影响，所以能级尖锐。' },
    { title: '为什么 ε 小', text: 'f–f 跃迁不改变宇称，按 Laporte 规则禁阻，配体只能稍稍打破这条规则。换成 Ce³⁺ 对比：4f → 5d 跃迁宇称允许，ε 大几十到几百倍，谱带也宽。' },
    { title: '颜色', text: '依次选 Nd³⁺、Er³⁺、Ho³⁺，把“浓度 × 光程”调大。谱带窄，只切掉可见光的几小段，所以颜色很浅。Gd³⁺ 和 Yb³⁺ 在可见区没有谱带，无色。' },
    { title: '基态怎么来', text: '看右侧的方框图：电子先占满不同的轨道，自旋平行，再从 m_l = +3 起成对。把箭头对应的 m_s 和 m_l 相加，就得到 S 和 L。' },
    { title: '两个高峰', text: '看磁矩图。轨道磁矩没有被配体场淬灭，所以曲线与只算自旋的虚线完全不同。前半段 L 与 S 反向，磁矩小；后半段同向，磁矩大。' },
    { title: 'Eu³⁺ 和 Sm³⁺', text: '选 Eu³⁺，拖动温度。300 K 时磁矩约 3.3，降到 5 K 时趋近 0，因为离子都回到 J = 0 的 ⁷F₀。表格列出每个能级的占据份额。再选 Sm³⁺，变化方向相同，幅度小一些。' },
  ],
  crossLinks: ['inorganic/electronic-spectra/term-symbols', 'inorganic/atomic-structure/relativistic-lanthanide', 'inorganic/electronic-spectra/complex-colour'],
  prerequisites: ['inorganic/electronic-spectra/selection-rules', 'inorganic/ligand-field/magnetic-moment'],
  sources: [
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 15 章，15.3 f-Block Complexes（谱带尖锐的原因、4f → 5d 谱带、没有配体场效应）',
    'D. C. Stewart, Light Absorption of Solutions of the Tri-Valent Ions of the Lanthanide and Actinide Rare Earths I, UCRL-182, University of California Radiation Laboratory, 1948',
    'D. C. Stewart, Absorption Spectra of Lanthanide and Actinide Rare Earths III, ANL-5624, Argonne National Laboratory, 1956',
    'W. T. Carnall, G. L. Goodman, K. Rajnak, R. S. Rana, A Systematic Analysis of the Spectra of the Lanthanides Doped into Single Crystal LaF₃, ANL-88-8, Argonne National Laboratory, 1988',
    'H. Lueken, Course of lectures on magnetism of lanthanide ions under varying ligand and magnetic fields, RWTH Aachen University, 2008：第 1 章（公式 1–4，表 2）',
  ],
};

export default item;
