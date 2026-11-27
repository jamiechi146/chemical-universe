// OG-K19 Hammett 方程（σ、ρ）（知识页，可视化类型 lfer-plot）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { LferData } from '../../../knowledge/lfer.ts';

// σ: Hansch, Leo, Taft, Chem. Rev. 1991, 91, 165. ρ: textbook values (conditions in the notes).
const data: LferData = {
  substituents: [
    { id: 'H', label: 'H', sm: 0, sp: 0, spPlus: 0 },
    { id: 'NH2', label: 'NH₂', sm: -0.16, sp: -0.66, spPlus: -1.3, tbd: true },
    { id: 'OCH3', label: 'OCH₃', sm: 0.12, sp: -0.27, spPlus: -0.78 },
    { id: 'CH3', label: 'CH₃', sm: -0.07, sp: -0.17, spPlus: -0.31 },
    { id: 'F', label: 'F', sm: 0.34, sp: 0.06, spPlus: -0.07 },
    { id: 'Cl', label: 'Cl', sm: 0.37, sp: 0.23, spPlus: 0.11 },
    { id: 'Br', label: 'Br', sm: 0.39, sp: 0.23, spPlus: 0.15 },
    { id: 'CF3', label: 'CF₃', sm: 0.43, sp: 0.54, spPlus: 0.61 },
    { id: 'CN', label: 'CN', sm: 0.56, sp: 0.66, spPlus: 0.66 },
    { id: 'NO2', label: 'NO₂', sm: 0.71, sp: 0.78, spPlus: 0.79 },
  ],
  reactions: [
    {
      id: 'benzoic',
      label: '取代苯甲酸的电离（水，25 °C）',
      rho: 1.0,
      scale: 'sigma',
      kind: 'K',
      note: '这是定义 σ 的参照反应：ρ = 1。吸电子基稳定羧酸根的负电荷，使酸性增强（σ > 0）；给电子基相反。',
    },
    {
      id: 'phenylacetic',
      label: '取代苯乙酸的电离（水，25 °C）',
      rho: 0.49,
      scale: 'sigma',
      kind: 'K',
      tbd: true,
      note: '羧基与苯环之间隔了一个 CH₂，取代基的影响被削弱，ρ 只有苯甲酸的一半左右。',
    },
    {
      id: 'ester',
      label: '取代苯甲酸乙酯的碱性水解',
      rho: 2.5,
      scale: 'sigma',
      kind: 'k',
      tbd: true,
      note: 'ρ 为正且较大：决速步是 OH⁻ 加到羰基上，生成带负电的四面体中间体，吸电子基使这一步明显加快。',
    },
    {
      id: 'anilinium',
      label: '取代苯胺正离子的电离（水，25 °C）',
      rho: 2.89,
      scale: 'sigma',
      kind: 'K',
      tbd: true,
      note: 'ρ 比苯甲酸大得多：N 直接连在苯环上，N 上的孤对电子与苯环共轭，取代基的影响更直接。',
    },
    {
      id: 'cumyl',
      label: '取代枯基氯的溶剂解（SN1，90% 丙酮）',
      rho: -4.54,
      scale: 'sigma+',
      kind: 'k',
      note: 'ρ 为负且很大：决速步生成碳正离子，正电荷与苯环直接共轭，给电子基（特别是对位的 OCH₃、NH₂）通过共振强烈稳定它，所以对位要用 σ⁺。Brown 与 Okamoto 正是用这个反应定义了 σ⁺。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'hammett',
  title: 'Hammett 方程（σ、ρ）（The Hammett equation）',
  viz: 'lfer-plot',
  data,
  defaults: { rx: 'benzoic', pos: 'para', sub: 'NO2' },
  formulas: [
    {
      tex: String.raw`\log\frac{k_X}{k_H}=\rho\,\sigma_X\qquad\left(\log\frac{K_X}{K_H}=\rho\,\sigma_X\right)`,
      note: '适用于间位、对位取代的苯衍生物（邻位有空间效应，不适用）。σ 只与取代基和位置有关，ρ 只与反应和条件有关。',
    },
    {
      tex: String.raw`\sigma_X=\log\frac{K_X}{K_H}\ \ (\text{取代苯甲酸在 }25\ ^\circ\mathrm{C}\text{ 水中的电离})`,
      note: 'σ > 0 为吸电子基，σ < 0 为给电子基。',
    },
    {
      tex: String.raw`\Delta\Delta G^\ddagger=-2.303\,RT\,\rho\,\sigma`,
      note: '线性自由能关系：取代基对活化（或反应）自由能的影响与它对苯甲酸电离自由能的影响成正比。',
    },
  ],
  conventions: [
    '图中的点由文献的 σ 和 ρ 计算（log = ρσ），所以都落在直线上；它们是理想值，不是实验速率。真实的数据点会在直线附近散布。',
    'σ 取自 Hansch、Leo、Taft 的综述；ρ 取教材常用值，标“待核实”的数值与条件尚未与第二个来源核对。',
    '用 σ⁺ 的反应中，对位取代基用 σp⁺，间位仍用 σm（间位取代基不能与反应中心直接共轭）。',
  ],
  steps: [
    { title: 'σ：取代基的电子效应', text: '右栏列出各取代基的 σ。NO₂、CN 为正（吸电子），NH₂、OCH₃ 在对位为负（共振给电子），在间位却为正（只剩诱导吸电子）。' },
    { title: 'ρ 的符号', text: 'ρ > 0：反应中心在过渡态（或产物）中积累负电荷，吸电子基加速；ρ < 0：积累正电荷，给电子基加速。切换反应，比较苯甲酸电离（+1）、酯水解（约 +2.5）与枯基氯溶剂解（−4.5）。' },
    { title: 'ρ 的大小', text: '|ρ| 越大，反应对取代基越敏感，说明反应中心的电荷变化越大，或者离苯环越近（比较苯甲酸与苯乙酸）。' },
    { title: 'σ⁺', text: '当反应中心的正电荷能与对位给电子基直接共轭时（如碳正离子），普通 σp 低估了给电子能力，要用更负的 σp⁺。' },
    { title: '用于判断机理', text: '测出一系列取代物的速率，作 Hammett 图，由 ρ 的符号和大小推断决速步中电荷的变化；直线出现转折，常常意味着机理或决速步改变。' },
  ],
  crossLinks: ['organic/substitution/nitration', 'organic/substitution/acyl-substitution'],
  prerequisites: ['organic/physical-organic/energy-surfaces', 'organic/acids-bases/pka-factors'],
  sources: [
    'C. Hansch, A. Leo, R. W. Taft, Chem. Rev. 1991, 91, 165（σ 值）',
    'L. P. Hammett, J. Am. Chem. Soc. 1937, 59, 96（Hammett 方程）',
    'H. C. Brown, Y. Okamoto, J. Am. Chem. Soc. 1958, 80, 4979（σ⁺）',
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：线性自由能关系相关章节（章节号待核实）',
  ],
};

export default item;
