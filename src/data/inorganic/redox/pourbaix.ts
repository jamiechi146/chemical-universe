// IN-K70 Pourbaix 图（知识页，可视化类型 redox-diagram 的 pourbaix 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { RedoxData } from '../../../knowledge/redox.ts';

const BR = '生成焓与生成自由能：Brown 第 12 版附录 C';
const BE = 'Brown 第 12 版附录 E';
const BA = 'Bard 第 3 版 2.1.9';
const fe = { id: 'fe', label: 'Fe', phase: 's' as const, a: 1, b: 0, c: 0, z: 0, dHf: 0, dGf: 0, source: BR };
const fe2 = { id: 'fe2', label: 'Fe²⁺', phase: 'aq' as const, a: 1, b: 0, c: 0, z: 2, dHf: -87.86, dGf: -84.93, source: BR };
const fe3 = { id: 'fe3', label: 'Fe³⁺', phase: 'aq' as const, a: 1, b: 0, c: 0, z: 3, dHf: -47.69, dGf: -10.54, source: BR };
const feCheck = [{ ox: 'fe2', red: 'fe', E: -0.44, source: BE }, { ox: 'fe3', red: 'fe2', E: 0.771, source: BE }];

const data: RedoxData = {
  mode: 'pourbaix',
  systems: [
    {
      id: 'fe-oxide', label: '铁（氧化物）', T: [0, 100],
      species: [fe, fe2, fe3,
        { id: 'fe3o4', label: 'Fe₃O₄', phase: 's', a: 3, b: 4, c: 0, z: 0, dHf: -1117.1, dGf: -1014.2, source: BR },
        { id: 'fe2o3', label: 'Fe₂O₃', phase: 's', a: 2, b: 3, c: 0, z: 0, dHf: -822.16, dGf: -740.98, source: BR }],
      check: feCheck,
      note: '没有列入 Fe(OH)⁺、强碱中的 Fe(II) 羟基阴离子和 FeO₄²⁻，因为手头的教材没有给出它们的数据。所以强碱区的图只供参考。',
    },
    {
      id: 'fe-hydroxide', label: '铁（氢氧化物，25 °C）', T: [25, 25],
      species: [fe, fe2, fe3,
        { id: 'feoh2', label: 'Fe(OH)₂', phase: 's', a: 1, b: 2, c: 2, z: 0, ksp: { ion: 'fe2', lg: Math.log10(1.6e-15) }, source: `溶度积：${BA}` },
        { id: 'feoh3', label: 'Fe(OH)₃', phase: 's', a: 1, b: 3, c: 3, z: 0, ksp: { ion: 'fe3', lg: Math.log10(4e-38) }, source: `溶度积：${BA}` }],
      check: feCheck,
      note: '刚沉淀的氢氧化物比陈化后的氧化物容易溶解，所以固体区比“铁（氧化物）”小。',
    },
    {
      id: 'cu', label: '铜', T: [0, 100],
      species: [
        { id: 'cu', label: 'Cu', phase: 's', a: 1, b: 0, c: 0, z: 0, dHf: 0, dGf: 0, source: BR },
        { id: 'cu2', label: 'Cu²⁺', phase: 'aq', a: 1, b: 0, c: 0, z: 2, dHf: 64.77, dGf: 65.49, source: 'Cu²⁺：Levine 第 6 版附录' },
        { id: 'cu2o', label: 'Cu₂O', phase: 's', a: 2, b: 1, c: 0, z: 0, dHf: -170.7, dGf: -147.9, source: BR },
        { id: 'cuo', label: 'CuO', phase: 's', a: 1, b: 1, c: 0, z: 0, dHf: -156.1, dGf: -128.3, source: BR }],
      check: [{ ox: 'cu2', red: 'cu', E: 0.337, source: BE }],
      note: '没有列入强碱中的铜(II)羟基阴离子，也没有列入 Cu⁺（它会歧化，在图上没有稳定区）。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'pourbaix',
  title: 'Pourbaix 图（电势–pH 图，Pourbaix diagrams）',
  viz: 'redox-diagram',
  data,
  defaults: { sys: 'fe-oxide', lgC: -6, T: 25, pH: 7, E: 0.2 },
  formulas: [
    { tex: String.raw`\mathrm{O}+q\,\mathrm{H^+}+n\,e^-\rightleftharpoons\mathrm{R},\qquad E=E^\circ-\frac{2.303RT}{F}\,\frac{q}{n}\,\mathrm{pH}`, note: 'Nernst 方程，25 °C 时 2.303RT/F = 0.0592 V。固体和水的活度取 1；溶解物种的浓度并入截距。' },
    { tex: String.raw`\text{斜率}=-0.0592\,\frac{q}{n}\ \mathrm{V/pH}`, note: '不涉及 H⁺ 的电对（q = 0）是水平线；不涉及电子的酸碱或沉淀平衡（n = 0）是竖直线；两者都有的是斜线。' },
    { tex: String.raw`\begin{aligned}G_i(\mathrm{pH},E)=\frac{1}{a}\bigl[&\Delta_fG_i-b\,\Delta_fG(\mathrm{H_2O})+RT\ln c_i\\&-\nu_{\mathrm{H}}\,2.303RT\,\mathrm{pH}-\nu_eFE\bigr]\end{aligned}`, note: 'a 是物种中的金属原子数，b 是氧原子数，ν 是由金属和水生成该物种时放出的 H⁺ 数和电子数。每一点上 G 最小的物种占据该区；两个 G 相等就是边界，三个相等就是三相交点。' },
    { tex: String.raw`E_a=0-0.0592\,\mathrm{pH},\qquad E_b=1.229-0.0592\,\mathrm{pH}`, note: '水的稳定区：低于 a 线放出 H₂，高于 b 线放出 O₂。25 °C，气体 1 bar。' },
    { tex: String.raw`\Delta G(T)=\Delta H-T\,\Delta S`, note: '改变温度时假定 ΔH 和 ΔS 不变。离子的热容不小，所以离 25 °C 越远，误差越大。' },
  ],
  conventions: [
    '电势相对于标准氢电极（SHE），并规定它在每个温度下都是 0 V。',
    '所有溶解物种取同一个浓度，用浓度代替活度。腐蚀研究中常取 10⁻⁶ mol/L。',
    '图上的边界由数据直接算出，没有手绘；所用固体不同，边界的位置也不同，不同书的图因此不完全一样。',
    'Fe²⁺/Fe 的电势各来源不一致：这里是 −0.44 V，数据表“标准电极电势”由 NBS 数据算得 −0.41 V，那一行的备注列出了几种来源（待核实）。',
  ],
  steps: [
    { title: '先认三种线', text: '看铁的图：Fe³⁺/Fe²⁺ 是水平线（0.77 V），Fe₂O₃/Fe³⁺ 是竖直线，Fe₂O₃/Fe²⁺ 是斜线。右栏表格列出每条边界的方程。' },
    { title: '移动探针', text: '拖动 pH 和电势，红点所在的区就是该条件下热力学上稳定的物种。把电势降到 −0.8 V，进入 Fe 的免蚀区。' },
    { title: '铁为什么会生锈', text: '两条蓝色虚线是水的稳定区。金属铁的区整个在 a 线下方，与水的稳定区没有重叠，所以铁在水中总有被氧化的趋势；在酸中变成 Fe²⁺ 并放出 H₂。' },
    { title: '铜有什么不同', text: '切换到“铜”：Cu 的区有一大块在两条虚线之间，所以没有 O₂ 时铜不与酸反应放出 H₂。' },
    { title: '改变浓度', text: '把 lg 浓度从 −6 调到 0：离子区缩小，固体区扩大，竖直线向左移。浓度只影响有溶解物种参加的边界，Fe₂O₃/Fe₃O₄ 的线不动。' },
    { title: '改变温度与固体', text: '把温度调到 100 °C，斜率变大，固体区也向酸性方向扩展。再切换到“铁（氢氧化物）”，把 lg 浓度调到 0，两条竖直线在 pH 1.5 和 6.6，与 Bard 一书的图相同。' },
    { title: '图不能告诉你什么', text: '它只说明平衡时哪种物种稳定，不说明反应多快，也不说明固体膜能不能挡住腐蚀。例如放出 O₂ 需要比 b 线高得多的电势。' },
  ],
  crossLinks: ['inorganic/redox/ellingham'],
  prerequisites: ['inorganic/redox/latimer-frost'],
  sources: [
    'A. J. Bard, L. R. Faulkner, H. S. White, Electrochemical Methods: Fundamentals and Applications, 3rd ed., Wiley, 2022：第 2 章，2.1.9 Potential-pH Diagrams and Thermodynamic Predictions',
    'T. L. Brown, H. E. LeMay Jr., B. E. Bursten, C. J. Murphy, P. M. Woodward, Chemistry: The Central Science, 12th ed., Pearson, 2012：附录 C 与附录 E',
    'I. N. Levine, Physical Chemistry, 6th ed., McGraw-Hill, 2009：附录（Cu²⁺ 的生成焓与生成自由能）',
  ],
};

export default item;
