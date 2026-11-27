// OG-K14 乙烷与丁烷的构象和扭转能（知识页，可视化类型 conformer-energy）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { ConformerData } from '../../../knowledge/conformer.ts';

const data: ConformerData = {
  mode: 'torsion',
  molecules: [
    {
      id: 'butane',
      name: '丁烷（C2–C3 键）',
      front: ['CH₃', 'H', 'H'],
      back: ['CH₃', 'H', 'H'],
      e: [19, 3.8, 16, 0],
      ranges: [
        { id: 'gauche', label: '邻位交叉（gauche）', from: 0, to: 120 },
        { id: 'anti', label: '对位交叉（anti）', from: 120, to: 240 },
        { id: 'gauche', label: '邻位交叉（gauche）', from: 240, to: 360 },
      ],
      names: [
        { at: 0, label: '全重叠（CH₃/CH₃ 重叠）' },
        { at: 60, label: '邻位交叉' },
        { at: 120, label: '部分重叠（CH₃/H 重叠）' },
        { at: 180, label: '对位交叉' },
        { at: 240, label: '部分重叠（CH₃/H 重叠）' },
        { at: 300, label: '邻位交叉' },
        { at: 360, label: '全重叠（CH₃/CH₃ 重叠）' },
      ],
    },
    {
      id: 'ethane',
      name: '乙烷',
      front: ['H', 'H', 'H'],
      back: ['H', 'H', 'H'],
      e: [12, 0, 12, 0],
      ranges: [
        { id: 'eclipsed', label: '接近重叠式（±30°）', from: 0, to: 30 },
        { id: 'staggered', label: '接近交叉式（±30°）', from: 30, to: 90 },
        { id: 'eclipsed', label: '接近重叠式（±30°）', from: 90, to: 150 },
        { id: 'staggered', label: '接近交叉式（±30°）', from: 150, to: 210 },
        { id: 'eclipsed', label: '接近重叠式（±30°）', from: 210, to: 270 },
        { id: 'staggered', label: '接近交叉式（±30°）', from: 270, to: 330 },
        { id: 'eclipsed', label: '接近重叠式（±30°）', from: 330, to: 360 },
      ],
      names: [0, 120, 240, 360].map((at) => ({ at, label: '重叠式' })).concat([60, 180, 300].map((at) => ({ at, label: '交叉式' }))),
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'acyclic-conformations',
  title: '乙烷与丁烷的构象和扭转能（Conformations of ethane and butane）',
  viz: 'conformer-energy',
  data,
  defaults: { mol: 'butane', phi: 180, T: 298 },
  formulas: [
    {
      tex: String.raw`V(\phi)=a_0+a_1\cos\phi+a_2\cos2\phi+a_3\cos3\phi`,
      note: '扭转势能随二面角 φ 的变化（φ = 0° 为两个甲基重叠）。本页让曲线正好通过 0°、60°、120°、180° 处的文献能量；乙烷只剩 cos 3φ 项：V = (V₃/2)(1 + cos 3φ)，V₃ ≈ 12 kJ·mol⁻¹。',
    },
    {
      tex: String.raw`p(\phi)\propto e^{-V(\phi)/RT}`,
      note: '构象分布按 Boltzmann 分布计算（经典近似，不计振动零点能和熵的差别），对 φ 积分得到各构象所占比例。',
    },
  ],
  conventions: [
    '能量（kJ·mol⁻¹）取教材常用值：乙烷扭转能垒约 12；丁烷邻位交叉 3.8、CH₃/H 重叠 16、CH₃/CH₃ 全重叠约 19（全重叠的文献值在 19–25 之间，取较低值，待核实）。',
    '曲线在四个点之间的形状由余弦级数决定，是插值，不是计算化学结果；极小、极大的位置因此可能与 60°、120° 相差一两度。',
    'Newman 投影沿 C2→C3（丁烷）或 C1→C2（乙烷）观看，前面碳的取代基固定，后面碳转过 φ。',
  ],
  steps: [
    { title: '乙烷', text: '选乙烷，拖动 φ：交叉式（60°、180°、300°）能量最低，重叠式（0°、120°、240°）最高，相差约 12 kJ·mol⁻¹（扭转张力）。室温下 RT ≈ 2.5 kJ·mol⁻¹，这个能垒很容易越过，所以 C–C 单键可以快速旋转。' },
    { title: '丁烷的四种构象', text: '丁烷沿 C2–C3 看：180° 对位交叉最稳定；60° 邻位交叉高约 3.8（两个甲基靠近的空间张力）；120° 部分重叠约 16；0° 全重叠最高。' },
    { title: '构象分布', text: '右栏给出 298 K 时各构象的比例：对位交叉约 70%，两个邻位交叉合计约 30%。升高温度，比例向 1:2（两种邻位交叉各占一份）靠近。' },
    { title: '与反应的联系', text: 'E2 消除要求离去基团与 β-H 处于反式共平面（φ = 180°），所以只有特定构象能反应，这决定了消除产物的立体化学。' },
  ],
  crossLinks: ['organic/elimination/e2'],
  prerequisites: ['organic/stereochemistry/structure-projections'],
  sources: [
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：构象分析相关章节（章节号待核实）',
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：构象与应变相关章节（章节号待核实）',
  ],
};

export default item;
