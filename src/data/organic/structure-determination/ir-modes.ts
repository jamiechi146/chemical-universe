// OG-K25 红外光谱：官能团特征吸收与振动模式（知识页，可视化类型 ir-spectrum）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { IrData } from '../../../knowledge/ir.ts';

// Normal modes: gas-phase fundamentals of H₂O and CO₂; displacements are schematic (centre of mass fixed);
// partial charges are illustrative. Band ranges: correlation-table values; force constants: illustrative.
const data: IrData = {
  modes: [
    {
      id: 'h2o',
      name: '水 H₂O',
      linear: false,
      atoms: [
        { el: 'O', x: 0, y: 0, q: -0.66 },
        { el: 'H', x: -0.7575, y: -0.5865, q: 0.33 },
        { el: 'H', x: 0.7575, y: -0.5865, q: 0.33 },
      ],
      modes: [
        { id: 'sym', label: '对称伸缩 ν₁', nu: 3657, d: [[0, 0.02315], [-0.23721, -0.18367], [0.23721, -0.18367]] },
        { id: 'bend', label: '弯曲 ν₂', nu: 1595, d: [[0, 0.02989], [0.18367, -0.23721], [-0.18367, -0.23721]] },
        { id: 'asym', label: '反对称伸缩 ν₃', nu: 3756, d: [[0.02989, 0], [-0.23721, -0.18367], [-0.23721, 0.18367]] },
      ],
    },
    {
      id: 'co2',
      name: '二氧化碳 CO₂',
      linear: true,
      atoms: [
        { el: 'C', x: 0, y: 0, q: 0.8 },
        { el: 'O', x: -1.16, y: 0, q: -0.4 },
        { el: 'O', x: 1.16, y: 0, q: -0.4 },
      ],
      modes: [
        { id: 'sym', label: '对称伸缩 ν₁', nu: 1333, d: [[0, 0], [-0.3, 0], [0.3, 0]] },
        { id: 'bend', label: '弯曲 ν₂', nu: 667, deg: 2, d: [[0, -0.79975], [0, 0.3], [0, 0.3]] },
        { id: 'asym', label: '反对称伸缩 ν₃', nu: 2349, d: [[-0.79975, 0], [0.3, 0], [0.3, 0]] },
      ],
    },
  ],
  molecules: [
    {
      id: 'ethanol',
      name: '乙醇',
      bands: [
        { id: 'oh', label: 'O–H 伸缩（氢键）', from: 3200, to: 3550, strength: 0.75, broad: true, bond: { a: 'O', b: 'H', k: 720 } },
        { id: 'ch', label: 'C–H 伸缩（sp³）', from: 2850, to: 2980, strength: 0.6, bond: { a: 'C', b: 'H', k: 480 } },
        { id: 'co', label: 'C–O 伸缩', from: 1050, to: 1100, strength: 0.7, bond: { a: 'C', b: 'O', k: 500 } },
      ],
    },
    {
      id: 'acetone',
      name: '丙酮',
      bands: [
        { id: 'ch', label: 'C–H 伸缩（sp³）', from: 2900, to: 3000, strength: 0.35, bond: { a: 'C', b: 'H', k: 480 } },
        { id: 'co', label: 'C=O 伸缩（酮）', from: 1705, to: 1725, strength: 0.9, bond: { a: 'C', b: 'O', k: 1200 } },
      ],
    },
    {
      id: 'ethyl-acetate',
      name: '乙酸乙酯',
      bands: [
        { id: 'ch', label: 'C–H 伸缩（sp³）', from: 2900, to: 3000, strength: 0.35, bond: { a: 'C', b: 'H', k: 480 } },
        { id: 'co', label: 'C=O 伸缩（酯）', from: 1735, to: 1750, strength: 0.9, bond: { a: 'C', b: 'O', k: 1250 } },
        { id: 'coc', label: 'C–O 伸缩（酯）', from: 1000, to: 1300, strength: 0.75 },
      ],
    },
    {
      id: 'acetonitrile',
      name: '乙腈',
      bands: [
        { id: 'ch', label: 'C–H 伸缩（sp³）', from: 2900, to: 3000, strength: 0.3, bond: { a: 'C', b: 'H', k: 480 } },
        { id: 'cn', label: 'C≡N 伸缩', from: 2240, to: 2260, strength: 0.55, bond: { a: 'C', b: 'N', k: 1850 } },
      ],
    },
    {
      id: 'hexyne',
      name: '1-己炔',
      bands: [
        { id: 'cch', label: '≡C–H 伸缩', from: 3260, to: 3330, strength: 0.7, bond: { a: 'C', b: 'H', k: 590 } },
        { id: 'ch', label: 'C–H 伸缩（sp³）', from: 2850, to: 2960, strength: 0.6, bond: { a: 'C', b: 'H', k: 480 } },
        { id: 'cc', label: 'C≡C 伸缩', from: 2100, to: 2140, strength: 0.25, bond: { a: 'C', b: 'C', k: 1560 } },
      ],
    },
    {
      id: 'propanoic',
      name: '丙酸',
      bands: [
        { id: 'oh', label: 'O–H 伸缩（羧酸二聚体）', from: 2500, to: 3300, strength: 0.6, broad: true, bond: { a: 'O', b: 'H', k: 720 } },
        { id: 'co', label: 'C=O 伸缩（羧酸）', from: 1700, to: 1725, strength: 0.9, bond: { a: 'C', b: 'O', k: 1180 } },
        { id: 'coh', label: 'C–O 伸缩', from: 1210, to: 1320, strength: 0.6 },
      ],
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'ir-modes',
  title: '红外光谱：官能团特征吸收与振动模式（Infrared spectroscopy）',
  viz: 'ir-spectrum',
  data,
  defaults: { view: 'groups', mol: 'ethanol', band: 1, deut: false, mm: 'h2o', mode: 1, phase: 0.6 },
  formulas: [
    {
      tex: String.raw`\tilde\nu=\frac{1}{2\pi c}\sqrt{\frac{k}{\mu}},\qquad \mu=\frac{m_1m_2}{m_1+m_2}`,
      note: '谐振子（Hooke 定律）：键越强（k 大）、原子越轻（μ 小），伸缩频率越高。所以 X–H 伸缩在高波数，三键高于双键，双键高于单键。',
    },
    {
      tex: String.raw`N_\text{振动}=3N-6\ (\text{非线形}),\qquad 3N-5\ (\text{线形})`,
      note: 'N 个原子的分子有 3N 个自由度，扣除 3 个平动和 3 个（线形分子 2 个）转动，剩下的是简正振动模式数。',
    },
    {
      tex: String.raw`\text{红外活性}\iff\frac{\partial\boldsymbol\mu}{\partial Q}\neq0`,
      note: '只有振动时分子偶极矩发生变化的模式才吸收红外光。CO₂ 的对称伸缩不改变偶极矩（两个 C=O 偶极始终抵消），所以红外非活性。',
    },
  ],
  conventions: [
    '特征吸收范围取常用对照表的数值；谱图形状（峰宽、相对强度）只是示意，不是某个化合物的实测谱。',
    '振动模式的波数为 H₂O、CO₂ 气相基频的实验值；位移箭头是示意（保持质心不动），红外活性由部分电荷（示意值）计算的偶极变化判断。CO₂ 的 ν₁ 在 Raman 光谱中因 Fermi 共振分裂为两条。',
    'Hooke 估算用的力常数是示意值，只用于说明 k 和 μ 的作用；氢键、共轭等使真实峰位偏离。',
  ],
  steps: [
    { title: '读谱图', text: '横轴是波数（左边高、右边低），纵轴是透过率，吸收峰向下。4000–1500 cm⁻¹ 是官能团区，1500 cm⁻¹ 以下是指纹区。' },
    { title: 'X–H 伸缩', text: '乙醇的 O–H 伸缩在 3200–3550 cm⁻¹，因为分子间氢键而又宽又强；C–H 伸缩在 3000 cm⁻¹ 以下（sp³），末端炔的 ≡C–H 在约 3300 cm⁻¹。' },
    { title: '羰基', text: 'C=O 伸缩在 1700–1750 cm⁻¹ 附近，是谱图中最强、最容易认出的峰之一：酮约 1715，酯约 1740，羧酸约 1710。' },
    { title: '同位素替换', text: '打开“H 换成 D”：X–H 伸缩移到约 1/1.36（C–D）到 1/1.37（O–D）的位置，力常数不变，只是约化质量变大。' },
    { title: '振动模式', text: '切换到“振动模式”：H₂O 有 3 个模式，全部红外活性；CO₂ 有 4 个（弯曲二重简并），对称伸缩不改变偶极矩，红外非活性。拖动“位移”看原子怎样运动。' },
  ],
  crossLinks: ['organic/structure-determination/proton-nmr'],
  prerequisites: [],
  sources: [
    'R. M. Silverstein, F. X. Webster, D. J. Kiemle, Spectrometric Identification of Organic Compounds, 7th ed., Wiley, 2005（特征吸收对照表）',
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：红外光谱相关章节（章节号待核实）',
    'G. Herzberg, Molecular Spectra and Molecular Structure II: Infrared and Raman Spectra of Polyatomic Molecules, Van Nostrand, 1945（H₂O、CO₂ 基频）',
  ],
};

export default item;
