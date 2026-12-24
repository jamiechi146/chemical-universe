// IN-K75 惰性电子对效应（知识页，可视化类型 property-plot）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { PlotSeries, PropertyData } from '../../../knowledge/property.ts';
import { elementKeys } from '../../../knowledge/element-data.ts';
import { BOOK, ECL, SRC, chlorination, nsPair } from '../../../knowledge/property-ions.ts';

const w = (s: string) => s.split(' ');
const G13 = w('Ga In Tl');
const G14 = w('Ge Sn Pb');
const IE_SETS: [number, string[]][] = [[13, w('Al Ga In Tl')], [14, w('Si Ge Sn Pb')], [15, w('P As Sb Bi')]];
const EL = IE_SETS.flatMap((x) => x[1]);
const NW = 'N. C. Norman, M. J. Winter, Chemistry 2025, 7, 170, doi:10.3390/chemistry7050170';
/** outermost s orbital energies in hartree, neutral atoms [LDA, ScRLDA], NIST SRD 141 */
const EPS: Record<string, [number, number]> = { Ga: [-0.328019, -0.336407], In: [-0.290497, -0.310881], Tl: [-0.28502, -0.359528], Ge: [-0.426523, -0.438208], Sn: [-0.369349, -0.396243], Pb: [-0.357187, -0.450774] };
const HARTREE_EV = 27.211386;
const map = <T,>(o: Record<string, T>, f: (v: T, k: string) => number) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v, k)]));
const two: PlotSeries[] = [{ id: 'a', label: '第 13 族', keys: G13 }, { id: 'b', label: '第 14 族', keys: G14 }];

const data: PropertyData = {
  keyKind: 'element',
  sources: {
    ie: `第 13 族为 IE₂ + IE₃，第 14 族为 IE₃ + IE₄，第 15 族为 IE₄ + IE₅；${SRC.nistIon}`,
    prom: `${NW}：表 1（原始数据：W. E. Dasent, 1965）`,
    bde: `${NW}：表 2（原始数据：D. M. P. Mingos, 1998；Ga(I)–Cl 取自 CRC 手册第 104 版）`,
    rxn: `n·D(低价) + D(Cl₂) − (n + 2)·D(高价)；D 取自 ${NW}：表 2，D(Cl₂) = 242 kJ/mol 取自 ${BOOK.br}：表 8.4`,
    srd: 'ScRLDA − LDA，由 Hartree 换算为 eV；S. Kotochigova 等, NIST Standard Reference Database 141, doi:10.18434/T4ZP4F',
  },
  keys: elementKeys(EL),
  quantities: [
    { id: 'ns', label: '移去 ns² 电子对所需的能量', unit: 'kJ/mol', digits: 0, src: 'ie', calc: true, values: Object.fromEntries(IE_SETS.flatMap(([g, k]) => k.map((s) => [s, nsPair(s, g)]))), condition: '气态离子，np 电子已经全部移去之后。' },
    { id: 'rel', label: 'ns 轨道能的相对论位移', unit: 'eV', digits: 2, src: 'srd', calc: true, values: map(EPS, ([a, b]) => (b - a) * HARTREE_EV), condition: '中性原子的标量相对论位移，负值表示能量降低。' },
    { id: 'prom', label: 'ns → np 激发能', unit: 'kJ/mol', digits: 0, src: 'prom', values: { Al: 347, Ga: 454, In: 418, Tl: 541, Si: 399, Ge: 502, Sn: 474, Pb: 607 }, condition: '第 13 族：s²p¹ → s¹p²；第 14 族：s²p² → s¹p³。' },
    { id: 'lo', label: '低价 E–Cl 平均键能', unit: 'kJ/mol', digits: 0, src: 'bde', values: map(ECL, (v) => v[0]), condition: '低价指 ECl（第 13 族）和 ECl₂（第 14 族）。' },
    { id: 'hi', label: '高价 E–Cl 平均键能', unit: 'kJ/mol', digits: 0, src: 'bde', values: map(ECL, (v) => v[1]), condition: '高价指 ECl₃（第 13 族）和 ECl₄（第 14 族）。' },
    { id: 'rxn', label: '低价氯化物再加 Cl₂ 的焓变', unit: 'kJ/mol', digits: 0, src: 'rxn', calc: true, values: map(ECL, (_, k) => chlorination(k, G13.includes(k) ? 1 : 2)), condition: 'ECl + Cl₂ → ECl₃（第 13 族），ECl₂ + Cl₂ → ECl₄（第 14 族），全部为气态，由平均键能估算。' },
  ],
  sets: [
    { id: 'ns', label: '说法一：ns² 电子对难失去', x: ['period'], y: ['ns'], series: IE_SETS.map(([g, keys]) => ({ id: `g${g}`, label: `第 ${g} 族`, keys })) },
    { id: 'rel', label: '相对论效应的大小', x: ['period'], y: ['rel'], series: two },
    { id: 'prom', label: '激发能', x: ['period'], y: ['prom'], series: [{ id: 'a', label: '第 13 族', keys: w('Al Ga In Tl') }, { id: 'b', label: '第 14 族', keys: w('Si Ge Sn Pb') }] },
    { id: 'bde', label: '说法二：键能不够补偿', x: ['period'], y: ['hi', 'lo'], series: two },
    { id: 'b14', label: '第 14 族：低价与高价的键能', x: ['period'], yLabel: '平均键能', series: [{ id: 'lo', label: 'ECl₂', q: 'lo', keys: G14 }, { id: 'hi', label: 'ECl₄', q: 'hi', keys: G14 }] },
    { id: 'rxn', label: '两种因素合起来：再加 Cl₂ 是否有利', x: ['period'], y: ['rxn'], series: two },
  ],
  notes: [
    { set: 'ns', text: '如果只看“6s² 惰性”，第 6 周期应当明显最高。实际上 Tl 比 In 高，却低于 Ga；Pb 比 Sn 高，也低于 Ge。所以电离能只能说明一部分。' },
    { set: 'rel', text: '相对论效应使外层 s 轨道降低：第 4 周期约 0.2 到 0.3 eV，第 6 周期达到 2.0 和 2.5 eV。它是 Tl、Pb 的 ns 电子比预期结合得更牢的重要原因。' },
    { set: 'prom', text: '形成更多的键之前，要把一个 ns 电子激发到 np。Tl 和 Pb 的激发能是同族中最大的，比 In、Sn 高约 120 到 130 kJ/mol。' },
    { set: 'bde', q: 'hi', text: '高价氯化物的键能一路减小：从 Ge 到 Pb 减小 106 kJ/mol，从 Ga 到 Tl 减小 100 kJ/mol。原子变大后，轨道更弥散，与 Cl 的重叠变差。' },
    { set: 'bde', q: 'lo', text: '低价氯化物的键都比同一元素的高价键强。Sn 与 Ge 几乎相同，到 Pb 才明显变弱。' },
    { set: 'b14', text: 'ECl₄ 的键始终比 ECl₂ 弱，而且越往下越弱。Pb 从 +2 变到 +4，多得到两条键，每条键却只有 243 kJ/mol。' },
    { set: 'rxn', text: '数值越负，高价越有利。同族向下，放热越来越少：Tl 只有 Ga 的一半不到，Pb 只有 Ge 的三分之一。气态反应由两个分子变成一个，熵减小，再加上凝聚态的影响，PbCl₄ 实际上容易分解为 PbCl₂ 和 Cl₂。' },
    { key: 'Pb', set: 'rxn', text: 'Pb 的 −122 kJ/mol 是由平均键能估算的，不确定度大。用 NIST WebBook 收录的 JANAF 生成焓计算，得到约 −378 kJ/mol，两组数据不一致（待核实）。' },
    { key: 'Tl', set: 'ns', text: 'Tl 的 IE₂ + IE₃ 比 In 高约 320 kJ/mol：4f 和 5d 电子屏蔽得差，再加上 6s 的相对论收缩。' },
    { key: 'Ga', set: 'ns', text: 'Ga 比 Al 高约 380 kJ/mol：中间填入的 3d 电子屏蔽得差。但 Ga 的稳定价态仍是 +3，因为它的键还够强。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'inert-pair',
  title: '惰性电子对效应（Inert pair effect）',
  viz: 'property-plot',
  sourced: true,
  data,
  defaults: { set: 'ns', y: 'ns', x: 'period', key: 'Tl' },
  formulas: [
    { tex: String.raw`E_{ns^2}=IE_{N-1}+IE_N`, note: 'N 是族价（第 13 族为 3，第 14 族为 4）。这是 np 电子移去后，再移去两个 ns 电子的能量。只适用于气态离子；实际化合物中的高价态大多是共价的，并不存在 Pb⁴⁺ 这样的裸离子。' },
    { tex: String.raw`\begin{aligned}\mathrm{ECl_{\mathit n}(g)+Cl_2(g)}&\to\mathrm{ECl_{\mathit n+2}(g)}\\ \Delta H&\approx nD_{\text{低}}+D(\mathrm{Cl_2})-(n+2)D_{\text{高}}\end{aligned}`, note: 'n = 1（第 13 族）或 2（第 14 族）。D 是平均键能，激发能已经包含在里面。只是气相焓变的估算，不含熵和凝聚态的能量。' },
    { tex: String.raw`\Delta\varepsilon_{\text{rel}}=\varepsilon_{ns}^{\text{ScRLDA}}-\varepsilon_{ns}^{\text{LDA}}`, note: '中性原子轨道能之差，标量相对论近似，不含自旋–轨道耦合。轨道能不等于电离能，只看差值的方向和大小。' },
  ],
  conventions: [
    '惰性电子对效应指：第 13 到 15 族的重元素，比族价低 2 的氧化态变得更稳定，例如 Tl⁺、Pb²⁺、Bi³⁺。',
    '“惰性”是历史名称，不表示 6s² 电子对完全不参与成键。',
    '键能是平均值，不同来源可以差几十 kJ/mol，只看同族的趋势。',
    '存在争议：主导因素是 6s 的稳定化，还是重元素的键太弱，没有一致的结论。',
  ],
  steps: [
    { title: '现象', text: 'Al、Ga 的稳定价态是 +3，Tl 却以 +1 为主；Ge 以 +4 为主，Pb 以 +2 为主。PbO₂ 和 Tl(III) 都是强氧化剂。' },
    { title: '说法一：6s² 难失去', text: '默认图是移去 ns² 所需的能量。Tl 高于 In，Pb 高于 Sn，方向正确。但 Ga 和 Ge 更高，它们却没有这种效应，所以这个说法不完整。' },
    { title: '相对论的贡献', text: '显示范围选“相对论效应的大小”。第 6 周期的 s 轨道下移远大于前两个周期，所以 6s 能量低、收缩得紧，与配体重叠也变差。' },
    { title: '说法二：键太弱', text: '选“说法二”，纵坐标用高价的键能。Drago（1958）提出：升到高价要付出激发能，重元素新增的两条键太弱，补偿不了。' },
    { title: '合起来看', text: '选“两种因素合起来”。从上到下，再加一分子 Cl₂ 的放热越来越少，低价因此越来越稳定。这张图同时包含激发能和键能。' },
    { title: '存在争议', text: '常见教材强调填满的 6s² 稳定，或相对论效应；Miessler 也指出真实原因复杂得多。Norman 与 Winter（2025）综述后认为，主要是周期性的键变弱，没有专属于 6s 的特殊效应。两种因素并不互相排斥：相对论效应本身也影响键能。' },
  ],
  crossLinks: ['inorganic/atomic-structure/relativistic-lanthanide', 'inorganic/main-group-trends/second-period-anomaly'],
  prerequisites: ['inorganic/atomic-structure/relativistic-lanthanide'],
  sources: [`${BOOK.mi}：第 8 章，8.5.2 Other Chemistry of the Group 13 Elements；8.6（Ge、Sn、Pb 的 +2 价）`, `${NW}（开放获取；Drago 1958 的观点和 Mingos 的键能依据此文转述，未读原文）`, SRC.nistIon, 'S. Kotochigova 等, NIST Standard Reference Database 141, doi:10.18434/T4ZP4F', 'NIST Chemistry WebBook：PbCl₂、PbCl₄ 的气态生成焓（NIST-JANAF, M. W. Chase, 1998）'],
};

export default item;
