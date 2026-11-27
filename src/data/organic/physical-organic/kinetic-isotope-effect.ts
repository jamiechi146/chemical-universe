// OG-K20 动力学同位素效应（知识页，可视化类型 energy-surface）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { PesData } from '../../../knowledge/pes.ts';

const data: PesData = { mode: 'kie' };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'kinetic-isotope-effect',
  title: '动力学同位素效应（Kinetic isotope effects）',
  viz: 'energy-surface',
  data,
  defaults: { nu: 3000, x: 0.5, T: 298 },
  formulas: [
    {
      tex: String.raw`\tilde\nu=\frac{1}{2\pi c}\sqrt{\frac{k}{\mu}},\qquad \mu=\frac{m_1m_2}{m_1+m_2},\qquad \frac{\tilde\nu_\mathrm{C-D}}{\tilde\nu_\mathrm{C-H}}=\sqrt{\frac{\mu_\mathrm{CH}}{\mu_\mathrm{CD}}}\approx\frac{1}{1.36}`,
      note: '谐振子近似：同位素取代不改变势能曲线（力常数 k 相同），只改变约化质量，所以 C–D 的伸缩频率比 C–H 低。',
    },
    {
      tex: String.raw`E_0=\tfrac12h\nu,\qquad \frac{k_H}{k_D}\approx\exp\!\left(\frac{f\,(E_{0,\mathrm{H}}-E_{0,\mathrm{D}})}{RT}\right)`,
      note: '半经典处理：反应物中 C–H 的零点能比 C–D 高；若过渡态中这一伸缩振动完全消失（f = 1），H 的有效能垒低出整个零点能差，298 K 时 k_H/k_D 约为 7。不考虑隧穿和弯曲振动。',
    },
    {
      tex: String.raw`f=4x(1-x)\quad(\text{示意})`,
      note: 'Westheimer：过渡态越对称（氢在给体与受体之间的正中，x = 0.5），伸缩零点能损失越多，同位素效应越大；过渡态很早或很晚时 f 变小。这里用 4x(1 − x) 示意这一趋势。',
    },
  ],
  conventions: [
    '质量：C 12.000，H 1.00783，D 2.01410；hcN_A = 0.011963 kJ·mol⁻¹·cm⁻¹。',
    '右图的经典能垒（60 kJ·mol⁻¹）与 f 的形式只是示意；k_H/k_D 的上限（f = 1）是由零点能差算出的。',
  ],
  steps: [
    { title: '零点能', text: '左图：C–H 与 C–D 在同一条势能曲线上，但 C–D 的约化质量更大，频率更低（约 2200 对 3000 cm⁻¹），零点能也更低，相差约 4.8 kJ·mol⁻¹。' },
    { title: '一级同位素效应', text: '如果决速步中 C–H 键断裂，过渡态里这个伸缩振动消失，H 与 D 的有效能垒相差约等于零点能差，298 K 时 k_H/k_D ≈ 7。' },
    { title: '过渡态的对称性', text: '拖动“过渡态位置”：对称的过渡态（0.5）同位素效应最大；过渡态很早或很晚时 k_H/k_D 变小。' },
    { title: '用来判断决速步', text: '苯的硝化用 C₆D₆ 时 k_H/k_D ≈ 1：决速步是生成 σ 络合物，C–H 键断裂不在决速步。E2 消除通常有明显的一级同位素效应（3 左右到 8），说明 C–H 键在决速步中断裂。' },
    { title: '温度', text: '温度升高，k_H/k_D 变小，因为零点能差相对于 RT 变小了。' },
  ],
  crossLinks: ['organic/substitution/nitration', 'organic/substitution/sulfonation', 'organic/elimination/e2'],
  prerequisites: ['organic/physical-organic/energy-surfaces'],
  sources: [
    'F. H. Westheimer, Chem. Rev. 1961, 61, 265（同位素效应与过渡态对称性）',
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：动力学同位素效应（章节号待核实）',
  ],
};

export default item;
