// IN-K74 第二周期元素的特殊性（知识页，可视化类型 property-plot）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { PlotSeries, PropertyData } from '../../../knowledge/property.ts';
import { ALLEN, ELEMENT_SOURCES, RADIUS, elementKeys, only } from '../../../knowledge/element-data.ts';
import { BONDS, BOOK, PP_SINGLE } from '../../../knowledge/property-ions.ts';

const w = (s: string) => s.split(' ');
const G = { 14: w('C Si Ge Sn'), 15: w('N P As Sb'), 16: w('O S Se Te'), 17: w('F Cl Br I') };
const EL = Object.values(G).flat();
const P2 = w('C N O F');
const P3 = w('Si P S Cl');
const groups: PlotSeries[] = Object.entries(G).map(([g, keys]) => ({ id: `g${g}`, label: `第 ${g} 族`, keys }));
const from = (f: (b: [number, number, number]) => number) => Object.fromEntries(Object.entries(BONDS).map(([k, b]) => [k, f(b)]));
const noSi = { Si: '表中没有收录 Si 的多重键' };
const step = Object.fromEntries(EL.filter((s) => !P2.includes(s)).map((s) => { const g = Object.values(G).find((a) => a.includes(s))!; return [s, RADIUS.values[s] - RADIUS.values[g[g.indexOf(s) - 1]]]; }));

const data: PropertyData = {
  keyKind: 'element',
  sources: {
    radii: ELEMENT_SOURCES.radii, allen: ELEMENT_SOURCES.allen,
    bond: `${BOOK.br}：表 8.4 Average Bond Enthalpies`,
    p: `P–P 由 P₄ 求得，P≡P 由 P₂ 求得；生成焓取自 ${BOOK.br}：附录 C（P(g) 316.4，P₂(g) 144.3，P₄(g) 58.9 kJ/mol）`,
    gain: `E(多重键) − n × E(单键)，n 是多重键的键级；键焓取自 ${BOOK.br}：表 8.4 和附录 C`,
    diff: '由 Miessler 第 5 版表 2.8 的半径相减',
  },
  keys: elementKeys(EL),
  quantities: [
    { id: 'single', label: 'E–E 单键键焓', unit: 'kJ/mol', digits: 0, src: 'bond', srcOf: { P: 'p' }, values: { C: 348, N: 163, O: 146, F: 155, Si: 226, P: PP_SINGLE, S: 266, Cl: 242, Br: 193, I: 151 }, condition: '平均键焓，随分子略有不同。' },
    { id: 'multi', label: '一个多重键的键焓', unit: 'kJ/mol', digits: 0, src: 'bond', srcOf: { P: 'p' }, values: from((b) => b[1]), missing: noSi, condition: 'C、O、S 取双键（C=C、O₂、S=S），N、P 取三键（N≡N、P≡P）。' },
    { id: 'nsingle', label: '同样数目的单键的键焓之和', unit: 'kJ/mol', digits: 0, src: 'gain', calc: true, values: from((b) => b[0] * b[2]), missing: noSi },
    { id: 'gain', label: '多重键比同数单键多出的键焓', unit: 'kJ/mol', digits: 0, src: 'gain', calc: true, values: from((b) => b[1] - b[0] * b[2]), missing: noSi, condition: '正值表示形成多重键更有利（只看焓）。' },
    only(RADIUS, EL),
    { id: 'dr', label: '比上一周期同族元素大多少', unit: 'pm', digits: 0, src: 'diff', calc: true, values: step },
    only(ALLEN, EL),
  ],
  sets: [
    { id: 'single', label: '单键：第 2 与第 3 周期', x: ['group'], y: ['single'], series: [{ id: 'a', label: '第 2 周期', keys: P2 }, { id: 'b', label: '第 3 周期', keys: P3 }] },
    { id: 'gain', label: '多重键还是单键', x: ['group'], y: ['gain'], series: [{ id: 'a', label: '第 2 周期', keys: w('C N O') }, { id: 'b', label: '第 3 周期', keys: w('Si P S') }] },
    { id: 'pair', label: '多重键与同数单键的对照', x: ['order'], yLabel: '键焓', series: [{ id: 'm', label: '一个多重键', q: 'multi', keys: w('C N O P S') }, { id: 's', label: '同数的单键', q: 'nsingle', keys: w('C N O P S') }] },
    { id: 'x2', label: '卤素 X₂ 的键焓', x: ['period', 'r'], y: ['single'], series: [{ id: 'a', label: '第 17 族', keys: G[17] }] },
    { id: 'down', label: '沿族向下：半径与电负性', x: ['period'], y: ['r', 'allen'], series: groups },
    { id: 'dr', label: '每下一周期，半径增加多少', x: ['period'], y: ['dr'], series: Object.entries(G).map(([g, keys]) => ({ id: `g${g}`, label: `第 ${g} 族`, keys: keys.slice(1) })) },
  ],
  notes: [
    { set: 'single', text: '第 14 族符合预期：C–C 比 Si–Si 强。第 15 到 17 族却相反：N–N、O–O、F–F 都比下一周期的弱。第 2 周期原子小，成键时两个原子上的孤对电子靠得很近，互相排斥。' },
    { set: 'gain', text: '零线以上，形成多重键更有利；零线以下，形成单键更有利。N 和 O 在上方，所以常温下是 N₂ 和 O₂ 气体；P 和 S 在下方，所以形成 P₄ 和 S₈，用单键相连。' },
    { set: 'pair', text: '次序 1 到 5 依次是 C、N、O、P、S。N 的三键比三个 N–N 单键高得多，P 的三键却不如三个 P–P 单键。C 的两种选择相差不大，所以既有大量单键化合物，又有稳定的多重键。' },
    { set: 'x2', text: '从 Cl₂ 到 I₂，键越长越弱。按这个趋势外推，F₂ 应该最强，实际只有 155 kJ/mol，与 I₂ 相近。' },
    { set: 'down', q: 'r', text: '每一族中，从第 2 周期到第 3 周期半径增加得最多，再往下变化较小。第 2 周期与同族其他元素之间隔着一个台阶。' },
    { set: 'down', q: 'allen', text: '第 2 周期的电负性在每一族中都最高，而且比第 3 周期高出一大截。N、O、F 的氢键强也与此有关。' },
    { set: 'dr', text: '第 3 周期的增量在 28 到 34 pm 之间，之后只有 11 到 20 pm。' },
    { key: 'N', set: 'gain', text: 'N≡N 比三个 N–N 单键高出 452 kJ/mol，这是 N₂ 不活泼的主要原因。' },
    { key: 'P', set: 'gain', text: 'P≡P 比三个 P–P 单键低约 115 kJ/mol，所以 P₂ 只在高温下存在。' },
    { key: 'F', set: 'single', text: 'F 原子上有三对孤对电子，F–F 键又短，排斥最明显。' },
    { key: 'F', set: 'x2', text: 'F–F 键弱是 F₂ 非常活泼的原因之一；另一个原因是 F 与其他元素形成的键很强。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'second-period-anomaly',
  title: '第二周期元素的特殊性（Anomalies of the second period）',
  viz: 'property-plot',
  sourced: true,
  data,
  defaults: { set: 'gain', y: 'gain', x: 'group', key: 'N' },
  formulas: [
    { tex: String.raw`\Delta E=E(\text{多重键})-n\,E(\text{单键})`, note: 'n 是多重键的键级（双键为 2，三键为 3）。ΔE > 0 时，原子更倾向于形成多重键的小分子；ΔE < 0 时，更倾向于用单键连成大分子或网络。只比较键焓，不含熵。' },
    { tex: String.raw`E(\mathrm{P{-}P})=\frac{4\,\Delta_\mathrm fH^\circ(\mathrm{P,g})-\Delta_\mathrm fH^\circ(\mathrm{P_4,g})}{6}`, note: 'P₄ 四面体有 6 条相同的 P–P 键，把原子化焓平均分配。298 K，气态。P₄ 的键角只有 60°，存在张力，得到的值可能偏低。' },
    { tex: String.raw`E(\mathrm{P{\equiv}P})=2\,\Delta_\mathrm fH^\circ(\mathrm{P,g})-\Delta_\mathrm fH^\circ(\mathrm{P_2,g})`, note: '双原子分子的键焓就是它的解离焓。298 K，气态。' },
  ],
  conventions: [
    '键焓取正值，表示断开 1 mol 键所需的能量。同一种键在不同分子中略有差别，表中是平均值。',
    'O₂ 按双键处理，键级为 2。实际上它有两个未成对电子，见分子轨道页。',
    'F₂ 的键焓在不同书中略有不同：Brown 给 155，Miessler 给 159 kJ/mol。',
    'Si=Si 键只在大基团保护下才能稳定存在，表中没有数值，图在那里留空。',
  ],
  steps: [
    { title: 'N₂ 与 P₄', text: '默认图比较多重键与同数单键。高亮 N，它远在零线之上；再高亮 P，它在零线之下。同一族的两个元素，单质结构完全不同。' },
    { title: '为什么 π 键在第 2 周期强', text: '2p 轨道小，原子间距短，两个 p 轨道侧面重叠好。第 3 周期原子大，距离远，3p 轨道的侧面重叠小得多，π 键就弱。' },
    { title: '为什么单键反而弱', text: '显示范围选“单键”。N、O、F 原子小，又有孤对电子，成单键时孤对电子之间排斥强。两个因素合在一起，使第 2 周期更偏爱多重键。' },
    { title: 'F₂ 的反常', text: '选“卤素 X₂ 的键焓”。Cl₂、Br₂、I₂ 依次减弱，F₂ 却没有排在最前面。' },
    { title: '尺寸的台阶', text: '选“每下一周期，半径增加多少”。第 2 周期到第 3 周期的一步最大。第 2 周期只有 1s² 内层，价层离核最近。' },
    { title: '其他后果', text: '第 2 周期的价层只有 2s 和 2p，原子又小，中心原子通常最多连四个基团；PCl₅ 存在，NCl₅ 不存在。NCl₃ 与 PCl₃ 的水解方式不同，也与此有关，见对应的反应条目。' },
  ],
  crossLinks: ['inorganic/main-group-substitution/ncl3-hydrolysis', 'inorganic/main-group-trends/inert-pair'],
  prerequisites: ['inorganic/atomic-structure/periodic-trends', 'inorganic/molecular-orbitals/homonuclear-mo'],
  sources: [`${BOOK.mi}：第 8 章，8.1.4 Chemical Properties；8.7.1（N₂ 与磷的同素异形体）；第 2 章，表 2.8`, `${BOOK.br}：第 8 章，表 8.4；附录 C`],
};

export default item;
