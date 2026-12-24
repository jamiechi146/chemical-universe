// IN-K03 电离能、电子亲和能、原子半径与电负性（知识页，可视化类型 property-plot）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { PlotSet, PropertyData } from '../../../knowledge/property.ts';
import { ALLEN, EA, ELEMENT_SOURCES, IE, PAULING, RADIUS, elementKeys, symbols } from '../../../knowledge/element-data.ts';

const el = symbols(1, 118);
const w = (s: string) => s.split(' ');
const period = (n: number, from: number, to: number): PlotSet => ({ id: `p${n}`, label: `第 ${n} 周期`, x: ['group'], series: [{ id: 'a', label: `第 ${n} 周期`, keys: symbols(from, to) }] });
const group = (n: number, keys: string): PlotSet => ({ id: `g${n}`, label: `第 ${n} 族`, x: ['period'], series: [{ id: 'a', label: `第 ${n} 族`, keys: w(keys) }] });

const data: PropertyData = {
  keyKind: 'element',
  sources: ELEMENT_SOURCES,
  keys: elementKeys(el),
  quantities: [IE, EA, RADIUS, ALLEN, PAULING],
  sets: [
    { id: 'all', label: '全部元素', x: ['z'], series: [{ id: 'a', label: '全部元素', keys: el }] },
    period(2, 3, 10),
    period(3, 11, 18),
    period(4, 19, 36),
    period(5, 37, 54),
    { id: 'p23', label: '第 2、3 周期对比', x: ['group'], series: [{ id: 'a', label: '第 2 周期', keys: symbols(3, 10) }, { id: 'b', label: '第 3 周期', keys: symbols(11, 18) }] },
    group(1, 'Li Na K Rb Cs'),
    group(2, 'Be Mg Ca Sr Ba'),
    group(13, 'B Al Ga In Tl'),
    group(14, 'C Si Ge Sn Pb'),
    group(15, 'N P As Sb Bi'),
    group(16, 'O S Se Te Po'),
    group(17, 'F Cl Br I At'),
    group(18, 'He Ne Ar Kr Xe Rn'),
    { id: 'scale', label: '两种电负性标度对比', x: ['z'], yLabel: '电负性', series: [{ id: 'a', label: 'Allen', q: 'allen', line: false, keys: Object.keys(PAULING.values) }, { id: 'b', label: 'Pauling（早期）', q: 'pauling', line: false, keys: Object.keys(PAULING.values) }] },
    {
      id: 'corr', label: '主族元素：电离能与半径', x: ['r'], y: ['ie', 'allen'],
      series: [{ id: 'a', label: '第 2 周期', keys: symbols(3, 10), line: false }, { id: 'b', label: '第 3 周期', keys: symbols(11, 18), line: false }, { id: 'c', label: '第 4 周期', keys: w('K Ca Ga Ge As Se Br Kr'), line: false }, { id: 'd', label: '第 5 周期', keys: w('Rb Sr In Sn Sb Te I Xe'), line: false }],
    },
  ],
  notes: [
    { set: 'all', q: 'ie', text: '每个周期从碱金属的最低点升到稀有气体的最高点，再突然下降：新的主层离核更远，又被内层屏蔽。' },
    { set: 'all', q: 'ea', text: '卤素最高，因为得到一个电子就达到稀有气体的排布。缺口有两种：Be、N、Mg 和稀有气体的负离子不稳定；d 区、f 区和第 6 周期以后的元素没有收录数据。' },
    { set: 'all', q: 'r', text: '同周期向右减小，到下一周期的碱金属突然增大。镧系之后的元素（Hf 起）与上一周期同族元素几乎一样大。' },
    { set: 'all', q: 'allen', text: '同周期向右增大，同族向下总体减小。只有主族元素和第 12 族有数值。' },
    { q: 'pauling', text: '早期 Pauling 数值只精确到 0.1，而且只有 13 个元素。' },
    { set: 'p2', q: 'ie', text: '总趋势是增大，因为核电荷增加，而同层电子互相屏蔽得很少。有两处下降：Be → B 和 N → O。' },
    { set: 'p3', q: 'ie', text: '与第 2 周期形状相同：总体增大，在 Mg → Al 和 P → S 两处下降。' },
    { set: 'p4', q: 'ie', text: '过渡元素之间变化很小：新增的 3d 电子在内层，大体抵消了核电荷的增加。Zn → Ga 下降，因为开始填能量更高的 4p。' },
    { set: 'p5', q: 'ie', text: '与第 4 周期相似：4d 元素变化较小，Cd → In 下降。' },
    { set: 'p23', q: 'ie', text: '两条线形状相同，第 3 周期整体较低，因为最外层电子离核更远。' },
    { set: 'p23', q: 'ea', text: '第 3 周期的 O 族和 F 族元素（S、Cl）反而比 O、F 大：第 2 周期原子太小，加入的电子受到的排斥强。' },
    { set: 'p23', q: 'r', text: '同周期向右减小，同族向下增大。' },
    { set: 'p4', q: 'r', text: '3d 元素的半径先减小，后来几乎不变，到 Cu、Zn 略微增大：3d 电子增多后，互相排斥抵消了核电荷的增加。' },
    { set: 'p5', q: 'r', text: '4d 元素同样先减小后增大，到 Cd 明显变大。' },
    { set: 'g13', q: 'ie', text: '不是单调下降：Ga 略高于 Al，Tl 高于 In。原因是 3d 和 4f 电子屏蔽得差，Tl 还有相对论效应。' },
    { set: 'g14', q: 'ie', text: 'Pb 略高于 Sn：4f 电子屏蔽得差，再加上 6s、6p 的相对论收缩。' },
    { set: 'g13', q: 'r', text: 'Ga 与 Al 几乎一样大：Ga 之前填满了 3d，而 3d 电子屏蔽得差，使外层收缩。' },
    { set: 'g13', q: 'allen', text: 'Ga 高于 Al，原因也是 3d 电子屏蔽得差。' },
    { set: 'g14', q: 'allen', text: 'Ge 略高于 Si，原因也是 3d 电子屏蔽得差；到 Pb 又回升。' },
    { set: 'g17', q: 'ea', text: '最大的是 Cl，不是 F：F 太小，加入的电子与原有的 2p 电子排斥较强。' },
    { set: 'g16', q: 'ea', text: '最大的是 S，不是 O，原因与 F、Cl 相同。' },
    { set: 'g1', q: 'ie', text: '同族向下减小：最外层 s 电子的主量子数增大，离核更远。' },
    { set: 'g2', q: 'ie', text: '同族向下减小，原因与第 1 族相同。' },
    { set: 'g18', q: 'ie', text: '同族向下减小。He 是全部元素中最高的。' },
    { set: 'scale', text: '两种标度的次序大体相同，数值不同：例如 F 是 4.19 和 4.0，Ge 是 1.99 和 1.8。Pauling 用键能，Allen 用原子的价电子能量。比较电负性时只能用同一种标度。' },
    { set: 'corr', q: 'ie', text: '半径小的元素电离能大：两者都由有效核电荷和主量子数决定。但点不在一条线上，说明没有严格的函数关系。' },
    { set: 'corr', q: 'allen', text: '半径小的元素电负性大。稀有气体在 Allen 标度里数值也很高。' },
    { q: 'ie', text: '数值大表示电子难失去。' },
    { q: 'ea', text: '数值大表示容易得到一个电子。' },
    { q: 'r', text: '半径由有效核电荷和最外层的主量子数共同决定。' },
    { q: 'allen', text: '数值大表示在键中吸引电子的能力强。' },
    { key: 'B', q: 'ie', text: 'B 失去的是 2p 电子，它的能量高于 2s，又被 2s 电子部分屏蔽，所以比 Be 容易失去。' },
    { key: 'Al', q: 'ie', text: 'Al 失去的是 3p 电子，能量高于 Mg 的 3s，所以电离能较低。' },
    { key: 'O', q: 'ie', text: 'O 的第四个 2p 电子要与另一个电子成对，成对的排斥使它更容易失去，所以低于 N。' },
    { key: 'S', q: 'ie', text: 'S 的第四个 3p 电子必须成对，排斥使它更容易失去，所以低于 P。' },
    { key: 'Ga', q: 'ie', text: 'Ga 失去的是 4p 电子，能量高于 Zn 的 4s。' },
    { key: 'N', q: 'ea', text: 'N 的 2p 亚层是半满的，新电子只能进入已有电子的轨道，排斥抵消了吸引。' },
    { key: 'F', q: 'ea', text: 'F 原子很小，加入的电子受到较强的排斥，所以电子亲和能低于 Cl。' },
    { key: 'Hf', q: 'r', text: 'Hf（144 pm）与 Zr（145 pm）几乎相同，这是镧系收缩的结果。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'periodic-trends',
  title: '电离能、电子亲和能、原子半径与电负性（Periodic trends）',
  viz: 'property-plot',
  sourced: true,
  data,
  defaults: { set: 'p2', y: 'ie', x: 'group', key: 'O' },
  formulas: [
    {
      tex: String.raw`\begin{aligned}\mathrm{A(g)}&\to\mathrm{A^+(g)+e^-}&\Delta U&=IE_1\\ \mathrm{A^-(g)}&\to\mathrm{A(g)+e^-}&\Delta U&=EA\end{aligned}`,
      note: '都是气态、0 K 的过程。这样定义时，数值越大，电子被结合得越牢。不少教材把电子亲和能定义为得电子过程的能量变化，符号正好相反。',
    },
    {
      tex: String.raw`IE\approx \frac{Z^{*2}}{2n^2}\,E_\mathrm h`,
      note: '类氢原子的估计，Z* 是最外层电子的有效核电荷。它只说明趋势：Z* 增大时电离能增大，n 增大时减小。它不能算出准确数值。',
    },
    {
      tex: String.raw`\langle r\rangle\approx\frac{3n^2-l(l+1)}{2Z^*}\,a_0`,
      note: '同样是类氢估计。同周期 n 不变而 Z* 增大，所以半径减小；同族 n 增大，所以半径增大。',
    },
    {
      tex: String.raw`\chi_{\text{Allen}}\propto\frac{n\,\varepsilon_s+m\,\varepsilon_p}{n+m}`,
      note: 'Allen 标度，适用于 s 区和 p 区元素。n、m 是价层 s、p 电子数，ε 是气态原子中这些电子的平均电离能（取正值）。',
    },
  ],
  conventions: [
    '能量以 kJ/mol 为单位，半径以 pm 为单位（1 pm = 0.01 Å）。',
    '电子亲和能取正值表示负离子稳定。',
    '电负性没有唯一的标度（存在争议）：Pauling 用键能，Mulliken 用电离能与电子亲和能的平均值，Allred–Rochow 用有效核电荷与半径，Allen 用价电子的平均能量。次序大体一致，数值不能混用。',
    '镧系和锕系元素不列入族，因为第 3 族的归属有争议。',
    '缺少数据的元素不画点，折线在那里断开，不做插值。',
  ],
  steps: [
    { title: '同周期的两处下降', text: '默认是第 2 周期的电离能。总体向右增大，但 B 低于 Be，O 低于 N。分别高亮 B 和 O，看原因。' },
    { title: '第 3 周期重复同样的形状', text: '把显示范围改为“第 2、3 周期对比”：两条线几乎平行。周期性来自价电子排布的重复。' },
    { title: '全部元素', text: '改为“全部元素”：电离能呈锯齿形，峰是稀有气体，谷是碱金属。再把纵坐标换成共价半径，峰和谷正好反过来。' },
    { title: '电子亲和能', text: '纵坐标换成电子亲和能，选第 17 族：最大的是 Cl，不是 F。选第 2 周期：Be、N、Ne 处断开，因为它们不结合电子。' },
    { title: '不完全规则的族', text: '选第 13 族，看电离能和半径：Al 与 Ga 几乎相同，Tl 的电离能又回升。d 电子和 f 电子屏蔽得差，这两处最明显。' },
    { title: '电负性的标度', text: '选“两种电负性标度对比”：次序基本相同，数值不同。使用电负性差时，要说明用的是哪种标度。' },
  ],
  crossLinks: ['inorganic/atomic-structure/effective-charge', 'inorganic/atomic-structure/relativistic-lanthanide', 'organic/structure-bonding/sigma-pi'],
  prerequisites: ['inorganic/atomic-structure/electron-configuration'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 2 章，2.3 Periodic Properties of Atoms；第 3 章，3.2.3 Electronegativity and Atomic Size Effects；第 8 章，8.1 General Trends in Main Group Chemistry',
    'T. L. Brown 等, Chemistry: The Central Science, 12th ed., Pearson, 2012：第 7 章，7.5 Electron Affinities',
    'NIST Atomic Spectra Database, Ground States and Ionization Energies（见站内数据表“元素周期表”）',
  ],
};

export default item;
