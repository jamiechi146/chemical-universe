// OG-K15 环己烷：椅式构象、翻环与 A 值（知识页，可视化类型 conformer-energy）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { ConformerData } from '../../../knowledge/conformer.ts';

const data: ConformerData = {
  mode: 'ring-flip',
  levels: [
    { id: 'chair', label: '椅式', e: 0 },
    { id: 'half-chair', label: '半椅式', e: 45 },
    { id: 'twist-boat', label: '扭船式', e: 23 },
    { id: 'boat', label: '船式', e: 29 },
  ],
  substituents: [
    { id: 'me', label: 'CH₃', A: 7.3 },
    { id: 'et', label: 'CH₂CH₃', A: 7.5 },
    { id: 'ipr', label: 'CH(CH₃)₂', A: 9.2 },
    { id: 'tbu', label: 'C(CH₃)₃', A: 20, approx: true },
    { id: 'ph', label: 'C₆H₅', A: 11.7 },
    { id: 'oh', label: 'OH', A: 3.6, tbd: true },
    { id: 'cl', label: 'Cl', A: 2.2, tbd: true },
    { id: 'br', label: 'Br', A: 2.0, tbd: true },
    { id: 'cn', label: 'CN', A: 0.8, tbd: true },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'cyclohexane',
  title: '环己烷：椅式构象、翻环与 A 值（Cyclohexane: chair, ring flip and A values）',
  viz: 'conformer-energy',
  data,
  defaults: { sub: 'me', flip: false, T: 298 },
  formulas: [
    {
      tex: String.raw`K=\frac{[\text{平伏}]}{[\text{直立}]}=e^{A/RT}`,
      note: 'A 值是取代基从直立键转到平伏键的标准自由能变化（取正值），由此得到 25 °C 时平伏构象所占的比例。',
    },
    {
      tex: String.raw`A(\mathrm{CH_3})\approx7.3\ \mathrm{kJ\,mol^{-1}}\Rightarrow K\approx19,\ \text{平伏}\approx95\%`,
      note: '甲基处于直立键时与 C3、C5 上的直立氢有两个 1,3-双直立相互作用（相当于两个邻位交叉的丁烷单元）。',
    },
  ],
  conventions: [
    '能量（kJ·mol⁻¹）取教材常用值：半椅式（翻环的过渡态）约 45，扭船式约 23，船式约 29（Anslyn & Dougherty 给出 10.8、5.5、6.9 kcal·mol⁻¹）。翻环路径的横坐标只是示意。',
    'A 值取常用值；叔丁基的 A 值很大（约 20 以上，常写作 > 4.7 kcal·mol⁻¹），按 20 计算；OH 的 A 值随溶剂变化较大。标“待核实”的数值尚未与第二个来源核对。',
    '椅式结构用理想几何（C–C 1.53 Å）画出，只用于示意直立键和平伏键的方向。取代基的 A 值不改变翻环路径中间各点的能量（近似）。',
  ],
  steps: [
    { title: '椅式构象', text: '环己烷的椅式构象中所有键角接近四面体角，所有 C–H 键都是交叉式，几乎没有张力。每个碳上有一个直立键（与环平均平面垂直）和一个平伏键（大致沿环向外）。' },
    { title: '翻环', text: '按“翻环”：经过半椅式（过渡态，约 45 kJ·mol⁻¹）、扭船式（中间体），环翻转到另一个椅式，原来的直立键全部变成平伏键，反之亦然。室温下每秒翻环约 10⁵ 次。' },
    { title: 'A 值', text: '取代基在平伏键上更稳定。甲基 A ≈ 7.3 kJ·mol⁻¹，室温下约 95% 处于平伏键；叔丁基 A 很大，几乎完全处于平伏键，可以“锁住”环的构象。' },
    { title: '温度', text: '拖动温度：温度升高，直立构象的比例增大；但 A 值越大，这种变化越小。' },
  ],
  crossLinks: ['organic/reduction/stereoselective-hydride', 'organic/elimination/e2'],
  prerequisites: ['organic/conformation/acyclic-conformations'],
  sources: [
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：环己烷构象相关章节（章节号待核实）',
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：环己烷构象与 A 值（章节号待核实）',
  ],
};

export default item;
