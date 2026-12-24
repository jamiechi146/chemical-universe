// IN-K28 软硬酸碱（知识页，可视化类型 property-plot）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { PropertyData } from '../../../knowledge/property.ts';
import { BOOK, SRC, hardness } from '../../../knowledge/property-ions.ts';

const w = (s: string) => s.split(' ');
const CAT: [string, string, number, string][] = [
  ['Li+', 'Li', 1, 'Li⁺'], ['Na+', 'Na', 1, 'Na⁺'], ['K+', 'K', 1, 'K⁺'], ['Mg2+', 'Mg', 2, 'Mg²⁺'], ['Ca2+', 'Ca', 2, 'Ca²⁺'], ['Mn2+', 'Mn', 2, 'Mn²⁺'], ['Al3+', 'Al', 3, 'Al³⁺'],
  ['Fe2+', 'Fe', 2, 'Fe²⁺'], ['Co2+', 'Co', 2, 'Co²⁺'], ['Ni2+', 'Ni', 2, 'Ni²⁺'], ['Cu2+', 'Cu', 2, 'Cu²⁺'], ['Zn2+', 'Zn', 2, 'Zn²⁺'],
  ['Cu+', 'Cu', 1, 'Cu⁺'], ['Ag+', 'Ag', 1, 'Ag⁺'], ['Au+', 'Au', 1, 'Au⁺'], ['Tl+', 'Tl', 1, 'Tl⁺'], ['Cd2+', 'Cd', 2, 'Cd²⁺'], ['Hg2+', 'Hg', 2, 'Hg²⁺'],
];
/** χ and η in eV, Miessler table 6.16 */
const BASE: Record<string, [string, number, number]> = { F: ['F⁻', 10.41, 7.01], Cl: ['Cl⁻', 8.31, 4.7], Br: ['Br⁻', 7.6, 4.24], I: ['I⁻', 6.76, 3.7], H2O: ['H₂O', 3.1, 9.5], NH3: ['NH₃', 2.6, 8.2], PH3: ['PH₃', 4.1, 6] };
const HAL = w('F Cl Br I');
const hal = (...v: number[]) => Object.fromEntries(HAL.map((h, i) => [h, v[i]]).filter((x) => x[1] !== undefined));
const HG = 6.194;
const cat = (f: 'eta' | 'chi') => Object.fromEntries(CAT.map(([id, s, q]) => [id, hardness(s, q)[f]]));

const data: PropertyData = {
  keyKind: 'species',
  sources: {
    nist: `η = (I − A)/2，χ = (I + A)/2。${SRC.nistIon}`,
    mi616: `${BOOK.mi}：表 6.16（数据来自 R. G. Pearson, Inorg. Chem. 1988, 27, 734）`,
    minteq: SRC.minteq,
    mi613: `${BOOK.mi}：表 6.13`,
    ksp: `${BOOK.mi}：6.6 节正文给出的 Ksp`,
  },
  keys: [
    ...CAT.map(([id, , , label]) => ({ id, label })),
    ...Object.entries(BASE).map(([id, [label]]) => ({ id, label, period: ({ F: 2, Cl: 3, Br: 4, I: 5 } as Record<string, number>)[id] })),
  ],
  quantities: [
    { id: 'eta', label: '绝对硬度 η', unit: 'eV', digits: 2, src: 'nist', calc: true, values: { ...cat('eta'), ...Object.fromEntries(Object.entries(BASE).map(([k, v]) => [k, v[2]])) }, srcOf: Object.fromEntries(Object.keys(BASE).map((k) => [k, 'mi616'])), condition: '金属离子的 I 是它再失去一个电子的电离能，A 是少一个正电荷的离子的电离能。卤离子用相应原子的数值代替。' },
    { id: 'chi', label: '绝对电负性 χ', unit: 'eV', digits: 2, src: 'nist', calc: true, values: { ...cat('chi'), ...Object.fromEntries(Object.entries(BASE).map(([k, v]) => [k, v[1]])) }, srcOf: Object.fromEntries(Object.keys(BASE).map((k) => [k, 'mi616'])) },
    { id: 'fe', label: 'Fe³⁺：log K₁', unit: '', digits: 2, src: 'minteq', values: hal(6.04, 1.48), missing: { Br: '没有收录', I: 'I⁻ 会被 Fe³⁺ 氧化' } },
    { id: 'zn', label: 'Zn²⁺：log K₁', unit: '', digits: 2, src: 'minteq', values: hal(1.3, 0.4, -0.07, -2.0427), flag: { I: 'Zn²⁺ 与 I⁻ 的数值在离子强度 3.0 下测得' } },
    { id: 'pb', label: 'Pb²⁺：log K₁', unit: '', digits: 2, src: 'minteq', values: hal(1.848, 1.55, 1.7, 2), flag: { F: 'Pb²⁺ 与 F⁻ 的数值在离子强度 1.0 下测得' } },
    { id: 'cd', label: 'Cd²⁺：log K₁', unit: '', digits: 2, src: 'minteq', values: hal(1.2, 1.98, 2.15, 2.28) },
    { id: 'ag', label: 'Ag⁺：log K₁', unit: '', digits: 2, src: 'minteq', values: hal(0.4, 3.31, 4.6, 6.6) },
    { id: 'hg', label: 'Hg²⁺：log K₁', unit: '', digits: 2, src: 'minteq', values: hal(7.763 - HG, 13.494 - HG, 15.803 - HG, 19.603 - HG), flag: { F: 'Hg²⁺ 与 F⁻、Br⁻、I⁻ 的数值由离子强度 0.5 下的 log K 换算', Br: 'Hg²⁺ 与 F⁻、Br⁻、I⁻ 的数值由离子强度 0.5 下的 log K 换算', I: 'Hg²⁺ 与 F⁻、Br⁻、I⁻ 的数值由离子强度 0.5 下的 log K 换算' }, condition: 'log K₁ 是金属离子在水中结合第一个卤离子的稳定常数，25 °C（Ag⁺ 与 I⁻ 为 18 °C）；没有另行注明的，离子强度为 0。' },
    { id: 'exch', label: 'CH₃Hg⁺ 与 HX 反应的 log K', unit: '', digits: 2, src: 'mi613', values: hal(Math.log10(4.5e-2), Math.log10(1.8e12), Math.log10(4.2e15), 18), condition: '[CH₃Hg(H₂O)]⁺ + HX ⇌ CH₃HgX + H₃O⁺，298 K。' },
    { id: 'pksp', label: 'AgX 的 pKsp', unit: '', digits: 2, src: 'ksp', values: hal(-Math.log10(205), -Math.log10(1.8e-10), -Math.log10(5.2e-13), -Math.log10(8.3e-17)), condition: 'pKsp 越大，越难溶。' },
  ],
  sets: [
    { id: 'halide', label: '金属离子结合卤离子', x: ['period', 'eta'], yLabel: 'log K₁', series: [{ id: 'fe', label: 'Fe³⁺（硬）', q: 'fe', keys: HAL }, { id: 'zn', label: 'Zn²⁺（交界）', q: 'zn', keys: HAL }, { id: 'pb', label: 'Pb²⁺（表中未列）', q: 'pb', keys: HAL }, { id: 'cd', label: 'Cd²⁺（软）', q: 'cd', keys: HAL }, { id: 'ag', label: 'Ag⁺（软）', q: 'ag', keys: HAL }, { id: 'hg', label: 'Hg²⁺（软）', q: 'hg', keys: HAL }] },
    { id: 'acid', label: '金属离子的绝对硬度', x: ['chi'], y: ['eta'], series: [{ id: 'h', label: '归为硬酸', keys: w('Li+ Na+ K+ Mg2+ Ca2+ Mn2+ Al3+'), line: false }, { id: 'b', label: '归为交界酸', keys: w('Fe2+ Co2+ Ni2+ Cu2+ Zn2+'), line: false }, { id: 's', label: '归为软酸', keys: w('Cu+ Ag+ Au+ Tl+ Cd2+ Hg2+'), line: false }] },
    { id: 'base', label: '碱的绝对硬度', x: ['chi'], y: ['eta'], series: [{ id: 'h', label: '归为硬碱', keys: w('F Cl H2O NH3'), line: false }, { id: 'b', label: '归为交界碱', keys: ['Br'], line: false }, { id: 's', label: '归为软碱', keys: w('I PH3'), line: false }] },
    { id: 'ch3hg', label: '软酸 CH₃Hg⁺ 的交换反应', x: ['order', 'eta'], y: ['exch'], series: [{ id: 'a', label: 'CH₃Hg⁺ + HX', keys: HAL }] },
    { id: 'agx', label: '卤化银的溶解性', x: ['order', 'eta'], y: ['pksp'], series: [{ id: 'a', label: 'AgX', keys: HAL }] },
  ],
  notes: [
    { set: 'halide', text: '斜率的方向不同：Fe³⁺ 和 Zn²⁺ 从 F⁻ 到 I⁻ 向下，Cd²⁺、Ag⁺、Hg²⁺ 向上，Pb²⁺ 几乎是平的。硬酸偏爱硬碱，软酸偏爱软碱。周期 2 到 5 依次是 F⁻、Cl⁻、Br⁻、I⁻。Fe³⁺ 只有 F⁻ 和 Cl⁻ 的数值。' },
    { set: 'acid', text: '硬酸的 η 大多很高，软酸集中在 5 到 10 eV。但 Hg²⁺ 和 Tl⁺ 与 Fe²⁺ 差不多，Cd²⁺ 比 Ni²⁺ 还大，Ag⁺ 也略大于 Cu⁺：单靠 η 不能重现经验分类。' },
    { set: 'base', text: '卤离子从 F⁻ 到 I⁻ 依次变软，与分类一致。但被归为软碱的 PH₃（6.0）比被归为硬碱的 Cl⁻（4.70）数值还大，因为卤离子用的是原子的数据，与分子不能直接比较。' },
    { set: 'ch3hg', text: '从 HF 到 HI，平衡常数增大约 19 个数量级。这里同时包含 H⁺（硬酸）偏爱 F⁻ 和 Hg(II) 偏爱 I⁻ 两个因素。' },
    { set: 'agx', text: 'AgF 易溶，AgI 最难溶。Ag⁺ 是软酸，与 I⁻ 之间的共价成分最大。锂盐的次序大体相反：LiF 最难溶。' },
    { set: 'halide', key: 'F', text: 'F⁻ 是最硬的碱：它对 Fe³⁺ 的 log K₁ 是 6.04，对 Ag⁺ 只有 0.4。' },
    { set: 'halide', key: 'I', text: 'I⁻ 是软碱：对 Hg²⁺ 的 log K₁ 达到 13.4，对 Zn²⁺ 却是负数。' },
    { set: 'acid', key: 'Al3+', text: 'Al³⁺ 的 HOMO 是内层的 2p，HOMO 与 LUMO 相距极远，所以 η 最大。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'hsab',
  title: '软硬酸碱（Hard and soft acids and bases, HSAB）',
  viz: 'property-plot',
  sourced: true,
  data,
  defaults: { set: 'halide', x: 'period', y: '', key: 'I' },
  formulas: [
    { tex: String.raw`\eta=\frac{I-A}{2},\qquad \chi=\frac{I+A}{2}`, note: 'Pearson 的绝对硬度和绝对电负性，I 是电离能，A 是电子亲和能，单位 eV。只由孤立的气态离子或分子决定，不含溶剂和具体的成键对象。' },
    { tex: String.raw`E_{\mathrm{HOMO}}\approx-I,\quad E_{\mathrm{LUMO}}\approx-A\ \Rightarrow\ \eta\approx\tfrac12\left(E_{\mathrm{LUMO}}-E_{\mathrm{HOMO}}\right)`, note: '轨道近似（忽略电离后轨道的弛豫）。HOMO 与 LUMO 相距近，电子云容易变形，就是“软”。' },
    { tex: String.raw`\mathrm{M}^{z+}(\mathrm{aq})+\mathrm X^-(\mathrm{aq})\rightleftharpoons \mathrm{MX}^{(z-1)+}(\mathrm{aq}),\qquad K_1=\frac{[\mathrm{MX}^{(z-1)+}]}{[\mathrm M^{z+}][\mathrm X^-]}`, note: '用稳定常数比较软硬时，对照的是与水的竞争：水本身是硬碱。只比较同一种金属离子对不同卤离子的趋势。' },
  ],
  conventions: [
    'HSAB 是经验规则，不是定律。“软硬”与“强弱”是两回事：强弱决定结合得多牢，软硬决定更偏爱哪一类对象。',
    '存在争议：软硬没有唯一的标度。Pearson 用 η，Drago–Wayland 的 E、C 参数把静电和共价两部分分开写，两者的排序不完全相同。',
    '硬、交界、软的分类取自 Miessler 表 6.14 和 6.15（Pearson 1968）。表 6.15 没有列 Pb²⁺，这里不给它归类；Miessler 把它列在 Ahrland、Chatt 与 Davies 的 (b) 类离子中，(b) 类大体相当于软酸。',
    '金属离子的 η 由 NIST 电离能在本站算出；Al³⁺、Li⁺ 与 Miessler 表 6.16 一致。',
  ],
  steps: [
    { title: '实验现象', text: '默认图是六种金属离子结合四种卤离子的稳定常数。看每条线的方向：硬酸向下，软酸向上。' },
    { title: '硬–硬：静电为主', text: '高亮 F⁻。小而难变形的离子靠得近，静电吸引强。电荷高的 Fe³⁺ 因此最偏爱 F⁻。' },
    { title: '软–软：共价为主', text: '高亮 I⁻。软酸的空轨道与软碱的占据轨道能量接近，重叠后稳定得多。Hg²⁺ 与 I⁻ 就是这样。' },
    { title: '用数字衡量硬度', text: '显示范围选“金属离子的绝对硬度”。η 是 HOMO–LUMO 能级差的一半：Al³⁺、Li⁺ 很大，Au⁺ 最小。' },
    { title: '标度的局限（存在争议）', text: '在同一张图里找 Hg²⁺ 和 Fe²⁺：前者是典型的软酸，η 却比后者略大。再选“碱的绝对硬度”，比较 PH₃ 和 Cl⁻。η 适合比较同类物种，不能代替实验分类。' },
    { title: '在反应中的应用', text: '烯醇负离子有硬的 O 端和软的 C 端：硬的 Me₃SiCl 多在 O 上反应，软的 MeI 多在 C 上反应。溶剂和反离子也有影响，不能只看软硬。' },
  ],
  crossLinks: ['organic/carbonyl/enolate-c-o-alkylation', 'inorganic/acid-base-concepts/aqua-cation-acidity'],
  prerequisites: ['inorganic/atomic-structure/periodic-trends', 'organic/structure-bonding/frontier-orbitals'],
  sources: [`${BOOK.mi}：第 6 章，6.6 Hard and Soft Acids and Bases（表 6.13 至 6.16）`, `${BOOK.cr}：第 1 章，1.5 Soft versus Hard Ligands（表 1.1、1.2）`, `${SRC.nistIon}`, SRC.minteq],
};

export default item;
