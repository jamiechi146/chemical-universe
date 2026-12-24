// IN-K69 Latimer 图与 Frost 图（知识页，可视化类型 redox-diagram 的 frost 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { FrostSpecies, RedoxData } from '../../../knowledge/redox.ts';

const MI = 'Miessler 第 5 版 8.1';
const HA = 'Harris 第 10 版附录 H';
const BR = 'Brown 第 12 版附录 E';
const NBS = 'NBS 热力学数据表（1982）的 ΔfG°，由本站换算成电势';
/** species: id, label, oxidation number, atoms of the element, O, H, charge */
const s = (id: string, label: string, N: number, x: number, o: number, h: number, z: number): FrostSpecies => ({ id, label, N, x, o, h, z });

const data: RedoxData = {
  mode: 'frost',
  sets: [
    {
      id: 'n', label: '氮（酸性）', pH0: 0, pH: [0, 3],
      species: [s('no3', 'NO₃⁻', 5, 1, 3, 0, -1), s('n2o4', 'N₂O₄', 4, 2, 4, 0, 0), s('hno2', 'HNO₂', 3, 1, 2, 1, 0), s('no', 'NO', 2, 1, 1, 0, 0), s('n2o', 'N₂O', 1, 2, 1, 0, 0), s('n2', 'N₂', 0, 2, 0, 0, 0), s('nh3oh', 'NH₃OH⁺', -1, 1, 1, 4, 1), s('n2h5', 'N₂H₅⁺', -2, 2, 0, 5, 1), s('nh4', 'NH₄⁺', -3, 1, 0, 4, 1)],
      E: [0.803, 1.07, 0.996, 1.59, 1.77, -1.87, 1.41, 1.275],
      source: `电势：${MI}`,
      note: 'pH 大于约 3 时 HNO₂ 变成 NO₂⁻，所以只画到 pH 3。',
      check: [{ from: 'no3', to: 'no', E: 0.96, source: BR }, { from: 'n2', to: 'n2h5', E: -0.23, source: BR }],
    },
    {
      id: 'cl', label: '氯（酸性）', pH0: 0, pH: [0, 1.5],
      species: [s('clo4', 'ClO₄⁻', 7, 1, 4, 0, -1), s('clo3', 'ClO₃⁻', 5, 1, 3, 0, -1), s('hclo2', 'HClO₂', 3, 1, 2, 1, 0), s('hclo', 'HClO', 1, 1, 1, 1, 0), s('cl2', 'Cl₂', 0, 2, 0, 0, 0), s('cl', 'Cl⁻', -1, 1, 0, 0, -1)],
      E: [1.226, 1.157, 1.674, 1.63, 1.3604],
      source: `电势：${HA}`,
      note: 'pH 大于约 2 时 HClO₂ 会电离，所以只画到 pH 1.5。',
      check: [{ from: 'clo3', to: 'cl2', E: 1.458, source: HA }],
    },
    {
      id: 'cl-base', label: '氯（碱性）', pH0: 14, pH: [9, 14],
      species: [s('clo4', 'ClO₄⁻', 7, 1, 4, 0, -1), s('clo3', 'ClO₃⁻', 5, 1, 3, 0, -1), s('clo2', 'ClO₂⁻', 3, 1, 2, 0, -1), s('clo', 'ClO⁻', 1, 1, 1, 0, -1), s('cl2', 'Cl₂', 0, 2, 0, 0, 0), s('cl', 'Cl⁻', -1, 1, 0, 0, -1)],
      E: [0.398, 0.271, 0.681, 0.42, 1.36],
      source: `电势：ClO⁻ 及更低价取自 ${BR}；更高价取自 ${NBS}`,
      note: 'ClO⁻/Cl₂ 的 0.42 V 由 ClO⁻/Cl⁻（0.89 V）和 Cl₂/Cl⁻（1.36 V）算出：2 × 0.89 − 1.36。ClO₄⁻、ClO₃⁻、ClO₂⁻ 的三个电势由 NBS 热力学数据算出，同一套数据给出的 ClO⁻/Cl₂ 和 Cl₂/Cl⁻ 也是 0.42 和 1.36 V，所以可以接在一起。',
      check: [{ from: 'clo', to: 'cl', E: 0.89, source: BR }],
    },
    {
      id: 'mn', label: '锰（酸性）', pH0: 0, pH: [0, 7],
      species: [s('mno4', 'MnO₄⁻', 7, 1, 4, 0, -1), s('mno2', 'MnO₂', 4, 1, 2, 0, 0), s('mn3', 'Mn³⁺', 3, 1, 0, 0, 3), s('mn2', 'Mn²⁺', 2, 1, 0, 0, 2), s('mn', 'Mn', 0, 1, 0, 0, 0)],
      E: [1.692, 0.9, 1.56, -1.182],
      source: `电势：${HA}`,
      note: 'MnO₂/Mn³⁺ 的 0.90 V 由 MnO₂/Mn²⁺（1.230 V）和 Mn³⁺/Mn²⁺（1.56 V）算出。Mn³⁺ 在 pH 稍高时会水解，图中没有考虑。',
      check: [{ from: 'mno4', to: 'mn2', E: 1.507, source: HA }, { from: 'mno2', to: 'mn2', E: 1.23, source: BR }],
    },
    {
      id: 'cu', label: '铜（酸性）', pH0: 0, pH: [0, 4],
      species: [s('cu2', 'Cu²⁺', 2, 1, 0, 0, 2), s('cu1', 'Cu⁺', 1, 1, 0, 0, 1), s('cu', 'Cu', 0, 1, 0, 0, 0)],
      E: [0.161, 0.518],
      source: `电势：${HA}`,
      note: '这几个电对都不涉及 H⁺，所以 pH 不改变图形。',
      check: [{ from: 'cu2', to: 'cu', E: 0.339, source: HA }],
    },
    {
      id: 'o', label: '氧（酸性）', pH0: 0, pH: [0, 11],
      species: [s('o2', 'O₂', 0, 2, 0, 0, 0), s('h2o2', 'H₂O₂', -1, 2, 0, 2, 0), s('h2o', 'H₂O', -2, 1, 0, 2, 0)],
      E: [0.695, 1.763],
      source: `电势：${MI}`,
      check: [{ from: 'o2', to: 'h2o', E: 1.23, source: MI }],
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'latimer-frost',
  title: 'Latimer 图与 Frost 图（Latimer and Frost diagrams）',
  viz: 'redox-diagram',
  data,
  defaults: { set: 'n', a: 1, b: 4, pH: 0 },
  formulas: [
    { tex: String.raw`\Delta G^\circ=-nFE^\circ,\qquad E^\circ_{ac}=\frac{n_1E^\circ_{ab}+n_2E^\circ_{bc}}{n_1+n_2}`, note: '电势不是状态函数，不能直接相加；能相加的是自由能，也就是 nE°。n₁、n₂ 是两步各转移的电子数。25 °C，各物种活度为 1。' },
    { tex: String.raw`y(N)=\frac{\Delta G^\circ(\text{单质}\to\text{物种})}{F}=N\,E^\circ(\text{物种}/\text{单质})`, note: 'Frost 图的纵坐标。按每个原子计算，单质放在零点。Miessler 写成 nE°，n 是氧化数的变化。' },
    { tex: String.raw`E^\circ_{ab}=\frac{y_a-y_b}{N_a-N_b}`, note: '两点连线的斜率就是这一电对的还原电势，两点不相邻也成立。' },
    { tex: String.raw`y_b>\frac{(N_b-N_c)\,y_a+(N_a-N_b)\,y_c}{N_a-N_c}\iff E^\circ_{bc}>E^\circ_{ab}`, note: '物种 b 在 a、c 连线的上方，等价于右边的电势大于左边的电势：b 歧化成 a 和 c 的 ΔG° < 0。' },
    { tex: String.raw`y(\mathrm{pH})=y(0)-0.0592\,\mathrm{pH}\times\frac{\nu_{\mathrm{H^+}}}{x}`, note: 'ν 是由单质和水生成该物种时放出的 H⁺ 数，x 是该物种中这种元素的原子数。只在图中物种不发生电离或沉淀的 pH 范围内使用。' },
  ],
  conventions: [
    '电势都是还原电势，相对于标准氢电极（SHE），25 °C。',
    '横轴从左到右氧化数降低，与 Latimer 图的方向相同，也与 Miessler 一书相同；有些书的方向相反，斜率的数值不变。',
    '改变 pH 时，除 H⁺ 以外的物种活度仍为 1，气体为 1 bar。',
    '数据表“标准电极电势”中的数值由 NBS 热力学数据统一算出，与这里的教材值可以相差几 mV 到几十 mV，含 HNO₂ 和 Mn³⁺ 的电对相差最大。两处各注明来源，没有取平均。',
  ],
  steps: [
    { title: '从 Latimer 图开始', text: '上方一行是氮在酸中的 Latimer 图，箭头上是相邻两个物种之间的还原电势。它紧凑，但看不出谁稳定。' },
    { title: '画成 Frost 图', text: '下方把 nE° 对氧化数作图。默认选中 NO₃⁻ 和 NO，红线的斜率是 0.96 V，正好是稀硝酸还原成 NO 的电势，这个数在 Latimer 图上没有直接给出。' },
    { title: '找最稳定的物种', text: '看图中最低的点：NH₄⁺ 与 N₂ 都在低处。在强酸中 NH₄⁺ 比 N₂ 更低，但 N₂ 的反应极慢，所以它能长期存在。' },
    { title: '判断歧化', text: '切换到“铜”，选第 1 个和第 3 个物种：Cu⁺ 在 Cu²⁺ 与 Cu 的连线上方，所以 2Cu⁺ → Cu²⁺ + Cu 是自发的。“氧”中的 H₂O₂、“锰”中的 Mn³⁺ 也是这样。' },
    { title: '同一元素，酸碱不同', text: '在“氯（酸性）”中选 HClO 和 Cl⁻，Cl₂ 在连线下方，不歧化；切换到“氯（碱性）”，Cl₂ 跑到连线上方，会歧化成 ClO⁻ 和 Cl⁻。这就是用碱液吸收氯气的原因。再选 ClO₃⁻ 和 Cl⁻，ClO⁻ 也在连线上方：加热时它会继续歧化成 ClO₃⁻ 和 Cl⁻，常温下很慢。' },
    { title: '调节 pH', text: '在“锰”中选 MnO₄⁻ 和 Mn²⁺，把 pH 从 0 调到 7，电势明显下降：每转移 5 个电子要消耗 8 个 H⁺，所以高锰酸根在酸中氧化性更强。' },
  ],
  crossLinks: ['inorganic/main-group-redox/chlorine-hydrolysis'],
  prerequisites: [],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 8 章，8.1 General Trends in Main Group Chemistry（氮、氧的 Latimer 图与 Frost 图的画法）',
    'D. C. Harris, Quantitative Chemical Analysis, 10th ed., W. H. Freeman, 2020：附录 H，Standard Reduction Potentials（氯、锰、铜）',
    'T. L. Brown, H. E. LeMay Jr., B. E. Bursten, C. J. Murphy, P. M. Woodward, Chemistry: The Central Science, 12th ed., Pearson, 2012：附录 E（碱性中的 ClO⁻、Cl₂、Cl⁻，以及核对用的电势）',
    'D. D. Wagman 等, The NBS Tables of Chemical Thermodynamic Properties, J. Phys. Chem. Ref. Data 1982, 11, Suppl. 2；NIST 数字版 doi:10.18434/M32124（碱性中的 ClO₄⁻、ClO₃⁻、ClO₂⁻）',
  ],
};

export default item;
