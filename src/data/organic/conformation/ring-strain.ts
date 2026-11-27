// OG-K16 小环张力（角张力与扭转张力）（知识页，可视化类型 conformer-energy）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { ConformerData } from '../../../knowledge/conformer.ts';

const data: ConformerData = {
  mode: 'strain',
  reference: 658.6,
  rings: [
    { n: 3, name: '环丙烷', perCH2: 697.1 },
    { n: 4, name: '环丁烷', perCH2: 686.2 },
    { n: 5, name: '环戊烷', perCH2: 664.0 },
    { n: 6, name: '环己烷', perCH2: 658.6 },
    { n: 7, name: '环庚烷', perCH2: 662.4, tbd: true },
    { n: 8, name: '环辛烷', perCH2: 663.6, tbd: true },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'ring-strain',
  title: '小环张力：角张力与扭转张力（Ring strain）',
  viz: 'conformer-energy',
  data,
  defaults: { n: 3, per: false },
  formulas: [
    {
      tex: String.raw`E_\text{张力}=n\left(\Delta H_c/\mathrm{CH_2}-658.6\ \mathrm{kJ\,mol^{-1}}\right)`,
      note: '用每个 CH₂ 的燃烧热与无张力参照（长链烷烃中每个 CH₂ 的燃烧热，约 658.6 kJ·mol⁻¹）之差乘以 CH₂ 数得到环的总张力能（气相）。',
    },
    {
      tex: String.raw`\theta_\text{平面}=\frac{180^\circ(n-2)}{n},\qquad \Delta\theta=\theta_\text{平面}-109.47^\circ`,
      note: 'Baeyer 的角张力模型：假设环是平面的，内角与四面体角之差越大，角张力越大。这一模型只对小环成立。',
    },
  ],
  conventions: [
    '燃烧热取教材常用表值；环庚烷、环辛烷的数值待核实。',
    '左侧的平面多边形只表示 Baeyer 模型假设的几何；真实的五元环以上都不是平面的。',
  ],
  steps: [
    { title: '环丙烷', text: '张力能约 115 kJ·mol⁻¹：内角 60°，比四面体角小将近 50°（角张力），而且三个碳必然共平面，所有 C–H 键都是重叠式（扭转张力）。C–C 键是弯曲的“香蕉键”，比普通 σ 键弱，所以环丙烷容易开环。' },
    { title: '环丁烷', text: '张力能约 110 kJ·mol⁻¹：环略微折叠成“蝴蝶”形，减少了重叠，但内角更接近 88°，角张力仍很大。' },
    { title: '环戊烷与环己烷', text: '平面五边形的内角 108° 已很接近四面体角，但平面时有 10 对重叠氢，所以环戊烷折成信封式，张力约 27。环己烷采取椅式构象，键角和扭转角都理想，张力约为零——比 Baeyer 平面模型的预测好得多。' },
    { title: '中环', text: '七、八元环的张力又有所增加，主要来自跨环的氢原子之间的空间排斥和不可避免的部分重叠。' },
  ],
  crossLinks: ['organic/addition/simmons-smith', 'organic/rearrangement/tiffeneau-demjanov'],
  prerequisites: ['organic/conformation/cyclohexane'],
  sources: [
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：环张力与燃烧热表（章节号待核实）',
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：环的构象相关章节（章节号待核实）',
  ],
};

export default item;
