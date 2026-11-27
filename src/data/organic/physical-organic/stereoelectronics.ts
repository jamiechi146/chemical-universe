// OG-K21 立体电子效应：反式共平面与异头效应（知识页，可视化类型 mo-diagram）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { MoData } from '../../../knowledge/mo.ts';

const data: MoData = {
  mode: 'stereo',
  presets: [
    {
      id: 'e2',
      label: 'E2：β-C–H → σ*(C–Br)',
      donor: 'σ(C–H)',
      acceptor: 'σ*(C–Br)',
      delta: 1.5,
      note: 'E2 中被碱夺取的 β-H 与离去基团反式共平面（θ = 180°）时，σ(C–H) 与 σ*(C–Br) 重叠最好；在环己烷中这要求 H 与 Br 都处于直立键（反式双直立），所以平伏的 Br 很难发生 E2。',
    },
    {
      id: 'anomeric',
      label: '异头效应：n(O) → σ*(C–Cl)',
      donor: 'n(O)',
      acceptor: 'σ*(C–Cl)',
      delta: 1.0,
      note: '在 2-氯四氢吡喃中，Cl 处于直立键时，环 O 的一对 p 型孤对电子与 C–Cl 键反式共平面，n → σ*(C–Cl) 的相互作用使直立构象更稳定，与通常的空间位阻偏好相反（异头效应）。存在争议：另一种解释认为平伏构象中 C–Cl 键的偶极与环 O 孤对电子的偶极大致同向、相互排斥，直立构象的总偶极较小，所以更稳定；两种因素可能都有贡献。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'stereoelectronics',
  title: '立体电子效应：反式共平面与异头效应（Stereoelectronic effects）',
  viz: 'mo-diagram',
  data,
  qualitative: true,
  defaults: { preset: 'e2', theta: 180 },
  formulas: [
    {
      tex: String.raw`\Delta E\approx\frac{2\,[\beta_0\,S(\theta)]^2}{\Delta}`,
      note: '给体轨道（充满）与相邻键的反键轨道 σ*（空）之间的二阶稳定化：正比于重叠的平方，反比于两者的能量差 Δ。',
    },
    {
      tex: String.raw`S(\theta)\propto|\cos\theta|,\qquad S(180^\circ)>S(0^\circ)`,
      note: '重叠随二面角按 |cos θ| 变化：90° 时为零。σ* 的大瓣位于碳上背离 X 的一侧，所以反式共平面（180°）的重叠大于顺式共平面（0°）；本页把顺式的重叠取为反式的一半（示意）。',
    },
  ],
  conventions: [
    'Δ、β₀ 以及顺式/反式重叠之比都是示意值；n(O) 的能量比 σ(C–H) 高，与 σ* 的能量差更小，所以异头效应的例子用较小的 Δ。',
    '能级图忽略重叠积分，成键、反键组合移动的幅度相等。',
    '异头效应的成因存在争议（超共轭与偶极两种解释），见该例子的说明。',
  ],
  steps: [
    { title: '反式共平面', text: '默认 θ = 180°：给体 σ(C–H) 与 σ*(C–Br) 反式共平面，重叠最大，稳定化最大。这正是 E2 消除要求的几何关系。' },
    { title: '旋转', text: '拖动 θ：到 90° 时两个轨道正交，重叠为零；回到 0°（顺式共平面）时重叠恢复，但比反式小。所以 E2 优先反式消除，顺式消除只在构象受限时发生。' },
    { title: '异头效应', text: '切换到“异头效应”：n(O) 是能量更高的给体，与 σ*(C–Cl) 的能量差更小，相互作用更强。2-卤代四氢吡喃、糖的异头碳上的电负性取代基因此倾向于直立键。' },
    { title: '其他例子', text: 'Beckmann 重排中，与离去基团（OH₂⁺）反式共平面的基团迁移；这同样是 σ(C–C) → σ*(N–O) 的立体电子要求。' },
  ],
  crossLinks: ['organic/elimination/e2', 'organic/rearrangement/beckmann'],
  prerequisites: ['organic/structure-bonding/frontier-orbitals', 'organic/conformation/cyclohexane'],
  sources: [
    'P. Deslongchamps, Stereoelectronic Effects in Organic Chemistry, Pergamon, 1983',
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：立体电子效应与异头效应（章节号待核实）',
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：立体电子效应相关章节（章节号待核实）',
  ],
};

export default item;
