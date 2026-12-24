// IN-K25 水合阳离子的酸性（知识页，可视化类型 property-plot）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { PlotKey, PropertyData } from '../../../knowledge/property.ts';
import { ALLEN, ELEMENT_SOURCES } from '../../../knowledge/element-data.ts';
import { BOOK, RADII, SRC } from '../../../knowledge/property-ions.ts';

const w = (s: string) => s.split(' ');
/** pKa of the first deprotonation of M^z+(aq); Cr, Hg, Tl(III) are differences of two log K of the database */
const PKA: Record<string, number> = {
  'Ag+': 11.997, 'Tl+': 13.207, 'Be2+': 5.397, 'Mg2+': 11.397, 'Ca2+': 12.697, 'Sr2+': 13.177, 'Ba2+': 13.357, 'Mn2+': 10.597, 'Fe2+': 9.397, 'Co2+': 9.697, 'Ni2+': 9.897, 'Cu2+': 7.497, 'Zn2+': 8.997, 'Cd2+': 10.097, 'Pb2+': 7.597,
  'Al3+': 4.997, 'Fe3+': 2.187, 'Co3+': 1.291, 'U4+': 0.597, 'Cr3+': 9.5688 - 5.9118, 'Hg2+': 6.194 - 2.797, 'Tl3+': 3.291 - 2.694, 'Sc3+': 13.997 - 9.7,
};
const SUP: Record<string, string> = { '1': '⁺', '2': '²⁺', '3': '³⁺', '4': '⁴⁺' };
const parse = (k: string) => { const m = /^([A-Z][a-z]?)(\d?)\+$/.exec(k)!; return { sym: m[1], q: +(m[2] || 1) }; };
const ions = Object.keys(PKA);
const keys: PlotKey[] = ions.map((k) => ({ id: k, label: parse(k).sym + SUP[parse(k).q] }));
const over = (f: (r: number, q: number) => number) => Object.fromEntries(ions.map((k) => [k, f(RADII[k], parse(k).q)]));

const data: PropertyData = {
  keyKind: 'ion',
  sources: {
    pka: SRC.minteq, srd46: 'NIST Critically Selected Stability Constants of Metal Complexes, SRD 46 第 8 版，doi:10.18434/M32154：lg K₁(Sc³⁺ + OH⁻) = 9.7，I = 0；pKₐ = 13.997 − lg K₁', shannon: SRC.shannon, calc: '电荷与 Shannon 六配位晶体半径之比', charge: '离子的电荷',
    allen: ELEMENT_SOURCES.allen,
  },
  keys,
  quantities: [
    { id: 'pka', label: '水合离子的 pKₐ', unit: '', digits: 2, src: 'pka', values: PKA, srcOf: { 'Sc3+': 'srd46' }, condition: 'pKₐ 指第一步失去质子，25 °C，外推到离子强度为 0；只有 Co³⁺ 例外，它的数值是在离子强度 3.0 下测得的，与其他离子比较时要留意。Sc³⁺ 取自另一来源。Cr³⁺、Hg²⁺、Tl³⁺ 由数据库中的两个 log K 相减得到。' },
    { id: 'z2r', label: 'z²/r', unit: 'Å⁻¹', digits: 1, src: 'calc', calc: true, values: over((r, q) => (q * q * 100) / r) },
    { id: 'zr', label: 'z/r', unit: 'Å⁻¹', digits: 2, src: 'calc', calc: true, values: over((r, q) => (q * 100) / r) },
    { id: 'r', label: '六配位晶体半径', unit: 'pm', digits: 1, src: 'shannon', values: over((r) => r), condition: 'Mn²⁺、Fe²⁺、Co²⁺、Fe³⁺ 为高自旋，Co³⁺ 为低自旋。' },
    { id: 'q', label: '电荷 z', unit: '', digits: 0, src: 'charge', values: over((_, q) => q) },
    { id: 'en', label: '元素的 Allen 电负性', unit: '', digits: 2, src: 'allen', values: Object.fromEntries(w('Be2+ Mg2+ Ca2+ Sr2+ Ba2+ Zn2+ Cd2+ Hg2+ Pb2+').map((k) => [k, ALLEN.values[parse(k).sym]])) },
  ],
  sets: [
    {
      id: 'all', label: '全部离子', x: ['z2r', 'zr', 'r'], y: ['pka'],
      series: [
        { id: 'hard', label: '硬离子（s 区、Al、Sc、U）', keys: w('Be2+ Mg2+ Ca2+ Sr2+ Ba2+ Al3+ Sc3+ U4+'), line: false },
        { id: 'd', label: '第 4 周期的 d 区离子', keys: w('Mn2+ Fe2+ Co2+ Ni2+ Cu2+ Zn2+ Cr3+ Fe3+ Co3+'), line: false },
        { id: 'soft', label: '重的 d¹⁰ 和 s² 离子', keys: w('Ag+ Tl+ Cd2+ Hg2+ Pb2+ Tl3+'), line: false },
      ],
    },
    { id: 'm2', label: '只看 2+ 离子：半径或电负性', x: ['r', 'en'], y: ['pka'], series: [{ id: 'hard', label: 's 区离子', keys: w('Be2+ Mg2+ Ca2+ Sr2+ Ba2+') }, { id: 'soft', label: 'd¹⁰ 与 s² 离子', keys: w('Zn2+ Cd2+ Hg2+ Pb2+'), line: false }] },
    { id: 'row', label: 'Mn²⁺ 到 Zn²⁺', x: ['order'], y: ['pka', 'r'], series: [{ id: 'a', label: '第 4 周期 2+ 离子', keys: w('Mn2+ Fe2+ Co2+ Ni2+ Cu2+ Zn2+') }] },
    { id: 'charge', label: '同一元素，不同电荷', x: ['q'], y: ['pka'], series: [{ id: 'fe', label: 'Fe²⁺、Fe³⁺', keys: w('Fe2+ Fe3+') }, { id: 'co', label: 'Co²⁺、Co³⁺', keys: w('Co2+ Co3+') }, { id: 'tl', label: 'Tl⁺、Tl³⁺', keys: w('Tl+ Tl3+') }] },
  ],
  notes: [
    { set: 'all', text: '总趋势：电荷越大、半径越小，pKₐ 越小，酸性越强。硬离子的点大体连成一条带，重的 d¹⁰ 和 s² 离子明显落在它的下方，酸性比静电模型预期的强。Cr³⁺、Fe³⁺、Co³⁺ 也比 z²/r 相近的 Al³⁺ 更酸。' },
    { set: 'm2', text: '在 s 区离子里，半径越大酸性越弱。Hg²⁺ 与 Ca²⁺、Pb²⁺ 与 Sr²⁺ 大小几乎相同，pKₐ 却低 9.3 和 5.6 个单位。把横坐标换成电负性，Hg²⁺ 就不再孤立：电负性大的金属与 O 的键更共价。' },
    { set: 'row', text: '从 Mn²⁺ 到 Ni²⁺ 只变化约 1 个单位，Cu²⁺ 明显最小。Cu²⁺ 的半径并不是最小的，说明除静电作用外还有共价成键和 Jahn–Teller 畸变的影响。' },
    { set: 'charge', text: '电荷从 2+ 增到 3+，Fe 的 pKₐ 降低 7.2，Co 降低 8.4：增加电荷的影响比改变半径大得多。' },
    { key: 'Hg2+', text: 'Hg²⁺ 的 pKₐ 只有 3.40，半径与它相近的 Ca²⁺ 是 12.70。Hg–O 键共价性强，OH⁻ 与 Hg²⁺ 结合得很牢，所以更容易失去质子。水中的 Hg²⁺ 也不是规则的六配位。' },
    { key: 'Pb2+', text: 'Pb²⁺ 与 Sr²⁺ 大小相同，但它的价层还有 6s² 电子对，配位几何不规则，与 O 的键更共价。' },
    { key: 'Tl3+', text: 'Tl³⁺ 比 Al³⁺ 大得多，酸性却强得多：它同样是重的 d¹⁰ 离子。' },
    { key: 'Ag+', text: 'Ag⁺ 只有 1+ 电荷，酸性很弱。同样是 1+ 的碱金属离子在水中几乎没有酸性。' },
    { key: 'Sc3+', text: 'Sc³⁺ 比 Al³⁺ 大，pKₐ 却略小（4.3 与 5.0），静电模型解释不了这个次序。Miessler 表 6.8 的数值换算成 pKₐ 是 4.96，几乎与 Al³⁺ 相同，所以这个差别有多大还不确定（待核实）。' },
    { key: 'Co3+', text: 'Co³⁺ 的数值是在离子强度 3.0 下测得的，其他离子都外推到 0，两者不能精确比较。Co³⁺ 在水中会氧化水，本来就难以测准（待核实）。' },
    { key: 'Be2+', text: 'Be²⁺ 非常小，是最酸的第 2 族离子。水中它是四配位的 [Be(H₂O)₄]²⁺，这里为了统一仍用六配位半径。' },
    { key: 'U4+', text: 'U⁴⁺ 的电荷更高，在 pH 约为 1 的酸中就已经明显水解。更高价的离子（如 V⁵⁺、Mn⁷⁺）在水中只能以含氧离子存在。' },
    { key: 'Fe3+', text: 'Fe³⁺ 的 pKₐ 是 2.19，比醋酸（4.74）还强。铁(III) 盐溶液呈黄色，来自水解产物。' },
    { key: 'Cu2+', text: 'Cu²⁺ 是这一行里酸性最强的 2+ 离子。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'aqua-cation-acidity',
  title: '水合阳离子的酸性（Acidity of aqua cations）',
  viz: 'property-plot',
  sourced: true,
  data,
  defaults: { set: 'all', y: 'pka', x: 'z2r', key: 'Fe3+' },
  formulas: [
    { tex: String.raw`\begin{aligned}[\mathrm{M(H_2O)}_m]^{z+}+\mathrm{H_2O}&\rightleftharpoons[\mathrm{M(H_2O)}_{m-1}(\mathrm{OH})]^{(z-1)+}+\mathrm{H_3O^+}\\ \mathrm pK_a&=-\log_{10}K_a\end{aligned}`, note: '只指第一步失去质子。浓度较高或 pH 较大时，还会生成多核的羟桥物种，这个式子就不够用了。' },
    { tex: String.raw`E\propto-\frac{z^2}{r}`, note: '静电模型：离子是半径为 r、电荷为 ze 的硬球（Born 模型的形式）。z²/r 越大，金属对水中氧的电子吸引越强，O–H 键越弱。只适用于共价性小的硬离子。' },
    { tex: String.raw`\Delta G^\circ=2.303\,RT\,\mathrm pK_a`, note: '25 °C 时，pKₐ 每差 1，标准吉布斯能差 5.7 kJ/mol。' },
  ],
  conventions: [
    '半径是 Shannon 的“晶体半径”，比传统的“离子半径”大 14 pm。两套半径不能混用。',
    '图中的 z²/r 和 z/r 以 Å 为长度单位，不含常数，只用来比较。',
    '不同来源的 pKₐ 可以相差 0.5 或更多，因为离子强度和数据处理不同。例如 Miessler 表 6.8 的 Ni²⁺ 约为 9.3，这里是 9.90。数据表“水合阳离子的 pKa”取自 NIST SRD 46，个别离子也与这里不同。',
    '图中没有拟合直线。',
  ],
  steps: [
    { title: '静电趋势', text: '默认横坐标是 z²/r。从 Ba²⁺ 到 Mg²⁺、Al³⁺，点从左上走向右下：越小、电荷越高的离子，酸性越强。' },
    { title: '为什么会变酸', text: '水用氧的孤对电子与金属成键，O–H 键上的电子随之移向金属。质子因此更容易离去，留下的 OH⁻ 与金属结合得更牢。' },
    { title: '电荷的作用', text: '显示范围选“同一元素，不同电荷”，高亮 Fe³⁺。多一个正电荷，pKₐ 降低约 7，相当于酸性增强一千万倍以上。' },
    { title: '偏离的离子', text: '选“只看 2+ 离子”，横坐标用半径，高亮 Hg²⁺。它与 Ca²⁺ 一样大，酸性却强约 20 亿倍。' },
    { title: '用电负性解释', text: '把横坐标换成 Allen 电负性：次序大体恢复，只有 Be²⁺ 因为特别小而偏低。静电模型缺少的正是共价成键这一项。' },
    { title: 'd 区的一行', text: '选“Mn²⁺ 到 Zn²⁺”：Cu²⁺ 处最低，与 Irving–Williams 序列中 Cu²⁺ 结合配体最牢是一致的。' },
  ],
  crossLinks: ['inorganic/acid-base/aqua-hydrolysis', 'inorganic/acid-base-concepts/hsab', 'inorganic/ligand-field/irving-williams'],
  prerequisites: ['inorganic/atomic-structure/periodic-trends'],
  sources: [`${BOOK.mi}：第 6 章，6.3.9 Brønsted–Lowry Acidity of Aqueous Cations（表 6.8）；第 2 章，2.3.3（表 2.9）`, `${BOOK.br}：第 16 章，表 16.6 及“A Cation’s Ability to React with Water”；第 7 章，图 7.7`, SRC.minteq, 'NIST Critically Selected Stability Constants of Metal Complexes, SRD 46 第 8 版，doi:10.18434/M32154（Sc³⁺）'],
};

export default item;
