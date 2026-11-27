// OG-K12 楔形式、Newman 式与 Fischer 投影（知识页，可视化类型 molecule-3d）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { Molecule3dData } from '../../../knowledge/cip.ts';

const data: Molecule3dData = {
  mode: 'projections',
  molecules: ['glyceraldehyde', 'alanine', '2-bromo-3-chlorobutane', 'tartaric-acid', 'butane'],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'structure-projections',
  title: '楔形式、Newman 式与 Fischer 投影（Wedge, Newman and Fischer projections）',
  viz: 'molecule-3d',
  data,
  defaults: { mol: 'glyceraldehyde', view: 'fischer', rot: 0, labels: true, mirror: false },
  formulas: [
    {
      tex: String.raw`\text{Fischer：横键}\to\text{朝向观察者},\quad \text{竖键}\to\text{远离观察者}`,
      note: 'Fischer 投影把每个立体中心画成十字；主链竖直排列（通常氧化程度最高的碳在上）。只适用于表示构型，不表示真实构象。',
    },
    {
      tex: String.raw`\text{交换任意两个基团}\Rightarrow\text{构型反转};\quad \text{纸面内旋转 }180^\circ\Rightarrow\text{构型不变}`,
      note: 'Fischer 投影的操作规则：在纸面内转 90° 会把横、竖键对调，相当于构型反转，所以不允许。',
    },
    {
      tex: String.raw`\phi=0^\circ\ \text{全重叠},\quad 60^\circ\ \text{邻位交叉},\quad 120^\circ\ \text{部分重叠},\quad 180^\circ\ \text{对位交叉}`,
      note: 'Newman 投影中两个基团的二面角 φ 与构象名称。',
    },
  ],
  conventions: [
    '三种画法都由当前的三维结构生成：Fischer 投影按每个立体中心的手性（上下两个主链原子与横向取代基的三重积符号）决定左右；Newman 投影把各取代基投影到垂直于所选 C–C 键的平面上；楔形式由 OpenChemLib 根据当前构型绘制。',
    'Fischer 投影的主链和 Newman 投影所沿的键在分子库中指定；基团的缩写（OH、CH₃、CHO、COOH、CH₂OH 等）由原子组成自动生成。',
    '“绕 Newman 键旋转”转动后面的碳及其取代基，只改变构象。',
  ],
  steps: [
    { title: 'Fischer 投影', text: '默认显示 (R)-甘油醛的 Fischer 投影：CHO 在上，CH₂OH 在下，OH 在右——这就是 D-甘油醛。D/L 命名就是以 Fischer 投影中 OH 的左右来定义的。' },
    { title: '从 Fischer 投影读 R/S', text: '甘油醛中 H 在横键上（朝向观察者），从图中读出 OH → CHO → CH₂OH 是逆时针，要反过来，所以是 R，与三维模型给出的结果一致。' },
    { title: '同一个分子，三种画法', text: '切换“画法”：三维模型、楔形式、Newman 投影、Fischer 投影表示的是同一个分子，R/S 始终不变。按“镜像”时，三种画法同时变成对映体。' },
    { title: 'Newman 投影与构象', text: '切换到丁烷，选 Newman 投影，拖动旋转角度：两个甲基的二面角从 180°（对位交叉）变到 60°（邻位交叉）、0°（全重叠）。构象改变，分子还是同一个。' },
    { title: '两个立体中心', text: '切换到 2-溴-3-氯丁烷或酒石酸，看 Fischer 投影：每个立体中心是一个十字。酒石酸的内消旋体在 Fischer 投影中上下对称（有一条水平的对称线）。' },
  ],
  crossLinks: ['organic/conformation/acyclic-conformations', 'organic/stereochemistry/stereoisomers'],
  prerequisites: ['organic/stereochemistry/chirality-cip'],
  sources: [
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：结构表示与立体化学相关章节（章节号待核实）',
  ],
};

export default item;
