// OG-K17 势能面、过渡态与 Hammond 假说（知识页，可视化类型 energy-surface）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { PesData } from '../../../knowledge/pes.ts';

const data: PesData = { mode: 'leps', bond: { D: 4.746, beta: 1.942, r0: 0.742 }, sato: 0.18 };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'energy-surfaces',
  title: '势能面、过渡态与 Hammond 假说（Potential energy surfaces and the Hammond postulate）',
  viz: 'energy-surface',
  data,
  defaults: { delta: 0, path: true },
  formulas: [
    {
      tex: String.raw`V(r_{AB},r_{BC})=Q_{AB}+Q_{BC}+Q_{AC}-\sqrt{\tfrac12\left[(J_{AB}-J_{BC})^2+(J_{BC}-J_{AC})^2+(J_{AC}-J_{AB})^2\right]}`,
      note: 'LEPS 势能面（London–Eyring–Polanyi–Sato）：三个原子排成一条直线（A + B–C → A–B + C），每对原子之间用 Morse 势描述，Q、J 为库仑项和交换项，Sato 参数 Δ 调节能垒高低。',
    },
    {
      tex: String.raw`\left.\frac{\partial V}{\partial r_{AB}}=\frac{\partial V}{\partial r_{BC}}=0\right|_{\ddagger},\qquad E_a=V_\ddagger-V_\text{反应物}`,
      note: '过渡态是势能面上的鞍点：沿反应路径是能量最高点，沿垂直方向是能量最低点。本页先沿每条 r_AB − r_BC = 常数的直线求能量最低点得到“谷底”路径，再在路径上找能量最高点。',
    },
    {
      tex: String.raw`\Delta E<0\ \Rightarrow\ \ddagger\ \text{接近反应物};\qquad \Delta E>0\ \Rightarrow\ \ddagger\ \text{接近产物}`,
      note: 'Hammond 假说：过渡态的结构与能量相近的那一侧（反应物或产物）相似。',
    },
  ],
  conventions: [
    'Morse 参数取 H₂ 的值（D = 4.746 eV，β = 1.942 Å⁻¹，r₀ = 0.742 Å），Sato 参数 Δ = 0.18；改变“新键强度”时，A–B 键的 D 按比例增减，β 和 r₀ 不变。这是用于说明概念的模型体系，能垒和反应能的数值只是示意，不对应某个真实反应。',
    '只考虑共线（三个原子在一条直线上）的几何；能量以分离的反应物 A + B–C 为零点，单位 kJ·mol⁻¹（1 eV = 96.485 kJ·mol⁻¹）。',
    '“过渡态位置”= B–C 键的伸长 /（B–C 键的伸长 + A–B 键距成键还差的长度）：0 表示与反应物相同，1 表示与产物相同。',
  ],
  steps: [
    { title: '读势能面', text: '横轴是 A 与 B 的距离，纵轴是 B 与 C 的距离，颜色表示能量（蓝低橙高）。右下方的谷是反应物 A + B–C（B–C 成键、A 远离），左上方的谷是产物 A–B + C。' },
    { title: '鞍点', text: '虚线是连接两个谷的反应路径，红点是鞍点（过渡态 ‡）。沿路径看它是能量最高点；垂直于路径看它是最低点。右侧是沿路径的能量剖面。' },
    { title: '对称反应', text: '新键强度为 0 时，A–B 与 B–C 完全相同（如 H + H₂），过渡态在正中间，两个键长相等。' },
    { title: 'Hammond 假说', text: '增大新键强度（放热反应）：过渡态移向反应物一侧——B–C 键只略微伸长，A 还离得较远，能垒也降低。减小新键强度（吸热反应）：过渡态移向产物一侧，能垒接近反应吸热的量。' },
    { title: '与真实反应的联系', text: '例如自由基卤代中，氯原子夺氢放热、过渡态“早”，对不同 C–H 键的选择性低；溴原子夺氢吸热、过渡态“晚”，更像自由基中间体，所以选择性高。' },
  ],
  crossLinks: ['organic/substitution/radical-halogenation', 'organic/substitution/sn2', 'organic/substitution/sn1'],
  prerequisites: [],
  sources: [
    'G. S. Hammond, J. Am. Chem. Soc. 1955, 77, 334（Hammond 假说）',
    'S. Sato, J. Chem. Phys. 1955, 23, 592（LEPS 势能面）',
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：势能面与过渡态理论相关章节（章节号待核实）',
  ],
};

export default item;
