// IN-K57 Irving–Williams 序列（知识页，可视化类型 property-plot）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { PropertyData, Quantity } from '../../../knowledge/property.ts';
import { BOOK, RADII, SRC, ie, lfseAqua } from '../../../knowledge/property-ions.ts';

const SYM = ['Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn'];
const K = SYM.map((s) => `${s}2+`);
const v = (...a: (number | null)[]) => Object.fromEntries(K.map((k, i) => [k, a[i]]).filter((x): x is [string, number] => x[1] !== null));
const of = (f: (s: string) => number) => Object.fromEntries(SYM.map((s, i) => [K[i], f(s)]));
const logK = (id: string, label: string, values: Record<string, number>, extra: Partial<Quantity> = {}): Quantity => ({ id, label, unit: '', digits: 2, src: 'minteq', values, ...extra });
const COND = '水溶液，水合离子结合完全去质子的配体。数据库把数值整理到约 25 °C、零离子强度，但多数条目没有逐条写明原始条件。';

const data: PropertyData = {
  keyKind: 'ion',
  sources: {
    minteq: SRC.minteq, step: `相邻两级累积常数的 log β 相减；log β 取自 ${SRC.minteq}`, shannon: SRC.shannon,
    ie: `IE₁ + IE₂，${SRC.nistIon}`, lf: `高自旋八面体的 LFSE 系数 × Δₒ；${SRC.delta}`,
  },
  keys: SYM.map((s, i) => ({ id: K[i], label: `${s}²⁺`, z: 25 + i })),
  quantities: [
    logK('en', 'log K₁（乙二胺）', v(2.74, 4.26, 5.5, 7.32, 10.5, 5.66), { condition: COND }),
    logK('gly', 'log K₁（甘氨酸根）', v(3.19, 4.31, 5.07, 6.15, 8.57, 5.38), { condition: COND }),
    logK('nta', 'log K₁（NTA³⁻）', v(8.573, 10.19, 11.6667, 12.79, 14.4, 11.95), { condition: COND }),
    logK('edta', 'log K₁（EDTA⁴⁻）', v(15.6, 16, 18.1657, 20.1, 20.5, 18), { condition: COND }),
    logK('sal', 'log K₁（水杨酸根 2−）', v(6.5, 7.2, 7.4289, 8.2, 11.3, 7.71), { condition: COND }),
    logK('ac', 'log K₁（乙酸根）', v(1.4, 1.4, 1.38, 1.37, 2.21, 1.58), { condition: COND }),
    logK('k2', 'log K₂（乙二胺）', v(4.8 - 2.74, 7.73 - 4.26, 10.1 - 5.5, 13.5 - 7.32, 19.6 - 10.5, 10.6 - 5.66), { src: 'step', calc: true }),
    logK('k3', 'log K₃（乙二胺）', v(null, 10.17 - 7.73, 13.2 - 10.1, 17.6 - 13.5, null, 13.9 - 10.6), { src: 'step', calc: true, missing: { 'Mn2+': '数据库没有收录第三级', 'Cu2+': '数据库没有收录第三级' } }),
    { id: 'r', label: '六配位晶体半径', unit: 'pm', digits: 1, src: 'shannon', values: Object.fromEntries(K.map((k) => [k, RADII[k]])), condition: 'Mn²⁺、Fe²⁺、Co²⁺ 为高自旋。' },
    { id: 'ie', label: '前两级电离能之和', unit: 'eV', digits: 2, src: 'ie', calc: true, values: of((s) => ie(s, 0) + ie(s, 1)) },
    { id: 'lf', label: '水合离子的 LFSE', unit: 'kJ/mol', digits: 0, src: 'lf', calc: true, values: of((s) => lfseAqua(s)!) },
  ],
  sets: [
    { id: 'all', label: '六种配体的 log K₁', x: ['z'], yLabel: 'log K₁', series: [{ id: 'edta', label: 'EDTA⁴⁻', q: 'edta', keys: K }, { id: 'nta', label: 'NTA³⁻', q: 'nta', keys: K }, { id: 'sal', label: '水杨酸根', q: 'sal', keys: K }, { id: 'en', label: '乙二胺', q: 'en', keys: K }, { id: 'gly', label: '甘氨酸根', q: 'gly', keys: K }, { id: 'ac', label: '乙酸根', q: 'ac', keys: K }] },
    { id: 'en', label: '乙二胺的逐级常数', x: ['z'], yLabel: 'log K', series: [{ id: 'en', label: 'log K₁', q: 'en', keys: K }, { id: 'k2', label: 'log K₂', q: 'k2', keys: K }, { id: 'k3', label: 'log K₃', q: 'k3', keys: K }] },
    { id: 'why', label: '三个原因：半径、电离能、LFSE', x: ['order'], y: ['r', 'ie', 'lf'], series: [{ id: 'a', label: 'M²⁺', keys: K }] },
    { id: 'corr', label: 'log K₁ 与电离能、半径的关系', x: ['ie', 'r'], y: ['en', 'gly', 'edta'], series: [{ id: 'a', label: 'M²⁺', keys: K, line: false }] },
  ],
  notes: [
    { set: 'all', text: '含 N 配体、NTA、EDTA 和水杨酸根的线形状相同：从 Mn²⁺ 升到 Cu²⁺，到 Zn²⁺ 下降。这就是 Irving–Williams 序列。乙酸根结合得很弱，前四个离子几乎一样，只有 Cu²⁺ 突出。' },
    { set: 'en', text: 'Cu²⁺ 的 K₁、K₂ 都是最大的。但数据库没有收录 Cu²⁺ 的 K₃：Jahn–Teller 畸变使轴向的两个位置结合很弱，第三个乙二胺难以按八面体方式螯合。' },
    { set: 'why', q: 'r', text: '半径从 Mn²⁺ 减小到 Ni²⁺，Cu²⁺、Zn²⁺ 又略增。静电吸引因此总体增强，但它解释不了 Cu²⁺ 的突出。' },
    { set: 'why', q: 'ie', text: '电离能之和总体增大，在 Cu²⁺ 处最高，到 Zn²⁺ 下降，与序列的形状最像。离子越想得到电子，与配体的共价成键就越强。' },
    { set: 'why', q: 'lf', text: '高自旋的 Mn²⁺ 和 Zn²⁺ 没有 LFSE，Ni²⁺ 最大。配体换成场更强的 N 时，Fe²⁺ 到 Cu²⁺ 都多得一份稳定化，Mn²⁺ 和 Zn²⁺ 没有。' },
    { set: 'corr', text: '电离能越大，配合物越稳定，六个点大体排成一条带。用半径作横坐标时，Cu²⁺ 明显偏高。相关不等于因果，这里没有拟合直线。' },
    { key: 'Cu2+', text: 'Cu²⁺ 是 d⁹：Jahn–Teller 畸变让四个平面内的键变短变强，前几级稳定常数因此特别大。' },
    { key: 'Zn2+', text: 'Zn²⁺ 是 d¹⁰，没有 LFSE，所以回落到与 Co²⁺ 相近。' },
    { key: 'Mn2+', text: 'Mn²⁺ 是高自旋 d⁵：半径最大，又没有 LFSE，所以结合最弱。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'irving-williams',
  title: 'Irving–Williams 序列（Irving–Williams series）',
  viz: 'property-plot',
  sourced: true,
  data,
  defaults: { set: 'all', x: 'z', y: '', key: 'Cu2+' },
  formulas: [
    { tex: String.raw`\mathrm{Mn^{2+}<Fe^{2+}<Co^{2+}<Ni^{2+}<Cu^{2+}>Zn^{2+}}`, note: '高自旋二价离子的配合物稳定性次序，对许多 N、O 配体成立。配体使金属变成低自旋时（例如 Fe²⁺ 与三个联吡啶），或配体限定了几何形状时，次序可以改变。' },
    { tex: String.raw`K_1=\frac{[\mathrm{ML}]}{[\mathrm M][\mathrm L]},\qquad \Delta G^\circ=-RT\ln K_1`, note: '以活度表示时才是真正的常数；用浓度表示时要注明离子强度。log K₁ 差 1，相当于 25 °C 时 5.7 kJ/mol。' },
    { tex: String.raw`\log K_i=\log\beta_i-\log\beta_{i-1}`, note: '由累积常数 β 求逐级常数。两个 log β 要在相同条件下测定，否则误差会叠加。' },
  ],
  conventions: [
    '稳定常数比较的是配体与水的竞争：水合离子放出水，结合配体。',
    '配体写成参与结合的去质子形式。实际溶液中还要考虑质子的竞争。',
    'Irving 与 Williams 在 1948 年（Nature 162, 746）和 1953 年（J. Chem. Soc., 3192）提出这个次序。本站只核对了书目信息，没有读到原文；次序依据 Miličević 等（2011）的综述部分。',
    'Co²⁺ 的数值与其他离子来自数据库的不同批次。',
  ],
  steps: [
    { title: '看出规律', text: '默认图是六种配体。各条线的高低差别很大，形状却一样：升到 Cu²⁺，再落到 Zn²⁺。' },
    { title: '第一个原因：静电', text: '显示范围选“三个原因”，纵坐标用半径。离子变小，与配体靠得更近，结合更强。' },
    { title: '第二个原因：共价', text: '纵坐标换成电离能之和。它从 Mn 到 Cu 总体增大，说明 3d 和 4s 能级降低，更接近配体孤对电子的能量，成键更强。' },
    { title: '第三个原因：配体场', text: '纵坐标换成 LFSE。Ni²⁺ 的稳定化最大，Mn²⁺ 和 Zn²⁺ 为 0。这使中间几个离子额外升高。' },
    { title: 'Cu²⁺ 为什么超过 Ni²⁺', text: 'Cu²⁺ 的 LFSE 比 Ni²⁺ 小，却更稳定。原因是它的电离能最大，再加上 Jahn–Teller 畸变使平面内的四个键增强。' },
    { title: '代价出现在第三级', text: '选“乙二胺的逐级常数”，高亮 Cu²⁺：前两级最大，第三级缺失。畸变增强了平面内的键，也削弱了轴向的键。' },
  ],
  crossLinks: ['inorganic/ligand-field/jahn-teller', 'inorganic/acid-base-concepts/aqua-cation-acidity'],
  prerequisites: ['inorganic/coordination/stability-constants', 'inorganic/ligand-field/lfse'],
  sources: ['A. Miličević, G. Branica, N. Raos, Molecules 2011, 16, 1103, doi:10.3390/molecules16021103', SRC.minteq, `${BOOK.mi}：第 10 章，10.1.1（稳定常数）、10.3.3（LFSE，表 10.6）`],
};

export default item;
