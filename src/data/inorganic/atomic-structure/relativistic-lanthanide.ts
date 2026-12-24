// IN-K06 镧系收缩与相对论效应（知识页，可视化类型 property-plot）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { PlotKey, PropertyData, Quantity } from '../../../knowledge/property.ts';
import { ELEMENT_SOURCES, IE, RADIUS, elementKeys, only, symbols } from '../../../knowledge/element-data.ts';

const w = (s: string) => s.split(' ');
const LN = symbols(57, 71);
const ROW4 = symbols(21, 30);
const ROW5 = symbols(39, 48);
const ROW6 = ['La', ...symbols(72, 80)];
const HEAVY = symbols(55, 82);
const F_BLOCK = symbols(58, 70);

/** La stands in group 3 here, as in the source of the radii */
const keys: PlotKey[] = elementKeys(symbols(1, 100)).map((k) => (k.id === 'La' ? { ...k, group: 3 } : k));

const HARTREE_EV = 27.211386;
/** orbital energies in hartree, neutral atoms: [ns LDA, ns ScRLDA, (n-1)d LDA, (n-1)d ScRLDA] (NIST SRD 141) */
const EPS: Record<string, [number, number, number?, number?]> = {
  Cu: [-0.172056, -0.17804, -0.202272, -0.196202],
  Ag: [-0.157407, -0.172492, -0.298706, -0.282334],
  Cs: [-0.078699, -0.08162],
  Ba: [-0.118967, -0.122827],
  La: [-0.132233, -0.139796, -0.141085, -0.118483],
  Lu: [-0.155112, -0.175779, -0.103686, -0.071136],
  Hf: [-0.166465, -0.192551, -0.143805, -0.106303],
  Ta: [-0.174814, -0.205362, -0.182464, -0.139951],
  W: [-0.181413, -0.215946, -0.220603, -0.173012],
  Re: [-0.186859, -0.225105, -0.258639, -0.205868],
  Os: [-0.191489, -0.233282, -0.296791, -0.238716],
  Ir: [-0.195511, -0.240755, -0.335189, -0.271664],
  Pt: [-0.161308, -0.217611, -0.273634, -0.235132],
  Au: [-0.162334, -0.221999, -0.304738, -0.262411],
  Hg: [-0.205137, -0.260552, -0.452552, -0.371655],
  Tl: [-0.28502, -0.359528, -0.674544, -0.576123],
  Pb: [-0.357187, -0.450774, -0.902393, -0.784774],
};
const eV = (f: (e: [number, number, number?, number?]) => number | undefined, only?: string[]) =>
  Object.fromEntries(Object.entries(EPS).filter(([s]) => !only || only.includes(s)).map(([s, e]) => [s, f(e)] as const).filter((x): x is [string, number] => x[1] !== undefined).map(([s, v]) => [s, v * HARTREE_EV]));
const G11 = w('Cu Ag Au');
const noF = Object.fromEntries(F_BLOCK.map((s) => [s, '本页没有收录 4f 区元素']));
const noD = { ...noF, Cs: '基态没有 5d 电子', Ba: '基态没有 5d 电子' };
const ALPHA = 1 / 137.035999;

const energy = (id: string, label: string, values: Record<string, number>, extra: Partial<Quantity> = {}): Quantity => ({ id, label, unit: 'eV', digits: 2, src: 'srd141', values, ...extra });
const diff = (a: string[], b: string[]) => Object.fromEntries(a.map((s, i) => [s, RADIUS.values[s] - RADIUS.values[b[i]]]));

const data: PropertyData = {
  keyKind: 'element',
  sources: {
    ...ELEMENT_SOURCES,
    ln: 'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：表 15.2（原书以 Å 为单位，没有写明配位数）',
    srd141: 'S. Kotochigova, Z. H. Levine, E. L. Shirley, M. D. Stiles, C. W. Clark, Atomic Reference Data for Electronic Structure Calculations, NIST Standard Reference Database 141, doi:10.18434/T4ZP4F（LDA 与 ScRLDA 轨道能，由 Hartree 换算为 eV）',
    shift: '由 NIST SRD 141 的两列轨道能相减：ScRLDA − LDA',
    rdiff: '由 Miessler 第 5 版表 2.8 的半径相减',
    dirac: '类氢离子 Dirac 方程的 1s 解析解（点电荷原子核）：⟨r⟩ 之比 = (1 + 2γ)/3',
  },
  keys,
  quantities: [
    { id: 'ln', label: 'Ln³⁺ 离子半径', unit: 'pm', digits: 0, src: 'ln', values: Object.fromEntries(LN.map((s, i) => [s, [116, 114, 113, 111, 109, 108, 107, 105, 104, 103, 102, 100, 99, 99, 98][i]])) },
    RADIUS,
    { id: 'd43', label: '与上一周期的半径差（第 5 周期）', unit: 'pm', digits: 0, src: 'rdiff', calc: true, values: diff(ROW5, ROW4) },
    { id: 'd54', label: '与上一周期的半径差（第 6 周期）', unit: 'pm', digits: 0, src: 'rdiff', calc: true, values: diff(ROW6, ROW5) },
    energy('sN', '6s 轨道能，不含相对论', eV((e) => e[0], HEAVY), { missing: noF }),
    energy('sR', '6s 轨道能，含相对论', eV((e) => e[1], HEAVY), { missing: noF }),
    energy('dN', '5d 轨道能，不含相对论', eV((e) => e[2], HEAVY), { missing: noD }),
    energy('dR', '5d 轨道能，含相对论', eV((e) => e[3], HEAVY), { missing: noD }),
    energy('gN', 'ns 轨道能，不含相对论', eV((e) => e[0], G11)),
    energy('gR', 'ns 轨道能，含相对论', eV((e) => e[1], G11)),
    energy('sS', '6s 的相对论位移', eV((e) => e[1] - e[0], HEAVY), { src: 'shift', calc: true, missing: noF }),
    energy('dS', '5d 的相对论位移', eV((e) => (e[2] === undefined || e[3] === undefined ? undefined : e[3] - e[2]), HEAVY), { src: 'shift', calc: true, missing: noD }),
    { id: 'ratio', label: '类氢离子 1s 平均半径之比（含 / 不含相对论）', unit: '', digits: 3, src: 'dirac', calc: true, values: Object.fromEntries(keys.map((k) => [k.id, (1 + 2 * Math.sqrt(1 - (k.z! * ALPHA) ** 2)) / 3])) },
    only(IE, G11),
  ],
  sets: [
    { id: 'ln', label: '镧系：Ln³⁺ 半径', x: ['z'], y: ['ln'], series: [{ id: 'a', label: 'Ln³⁺', keys: LN }] },
    { id: 'rows', label: '三个过渡系的共价半径', x: ['group'], y: ['r'], series: [{ id: 'a', label: '第 4 周期', keys: ROW4 }, { id: 'b', label: '第 5 周期', keys: ROW5 }, { id: 'c', label: '第 6 周期', keys: ROW6 }] },
    { id: 'gap', label: '比上一周期大多少', x: ['group'], yLabel: '半径差', series: [{ id: 'a', label: '第 5 周期 − 第 4 周期', q: 'd43', keys: ROW5 }, { id: 'b', label: '第 6 周期 − 第 5 周期', q: 'd54', keys: ROW6 }] },
    { id: 's', label: '6s 轨道能（Cs 到 Pb）', x: ['z'], yLabel: '6s 轨道能', series: [{ id: 'a', label: '不含相对论', q: 'sN', keys: HEAVY }, { id: 'b', label: '含相对论', q: 'sR', keys: HEAVY }] },
    { id: 'd', label: '5d 轨道能（La 到 Pb）', x: ['z'], yLabel: '5d 轨道能', series: [{ id: 'a', label: '不含相对论', q: 'dN', keys: HEAVY }, { id: 'b', label: '含相对论', q: 'dR', keys: HEAVY }] },
    { id: 'shift', label: '6s 与 5d 的相对论位移', x: ['z'], yLabel: '相对论位移', series: [{ id: 'a', label: '6s', q: 'sS', keys: HEAVY }, { id: 'b', label: '5d', q: 'dS', keys: HEAVY }] },
    { id: 'g11', label: 'Cu、Ag、Au：ns 轨道能', x: ['period'], yLabel: 'ns 轨道能', series: [{ id: 'a', label: '不含相对论', q: 'gN', keys: G11 }, { id: 'b', label: '含相对论', q: 'gR', keys: G11 }] },
    { id: 'm11', label: 'Cu、Ag、Au：实测性质', x: ['period'], y: ['ie', 'r'], series: [{ id: 'a', label: '第 11 族', keys: G11 }] },
    { id: 'dirac', label: '1s 收缩的估计', x: ['z'], y: ['ratio'], series: [{ id: 'a', label: '1s', keys: keys.map((k) => k.id) }] },
  ],
  notes: [
    { set: 'ln', text: '从 La³⁺ 到 Lu³⁺ 共缩小 18 pm，每步只有 0 到 2 pm。4f 电子互相屏蔽得差，每增加一个质子，外层的 5s、5p 就被拉近一点。' },
    { set: 'rows', text: '第 5 周期比第 4 周期大；第 6 周期从 Hf 起却与第 5 周期几乎一样大。两者之间隔着 14 个镧系元素的收缩。' },
    { set: 'gap', text: '第 3 族的 La 还比 Y 大 7 pm，到第 4 族差值就降到 −1 pm，之后都在 −1 到 +2 pm 之间。所以 Zr 与 Hf、Nb 与 Ta 的化学性质非常接近，难以分离。' },
    { set: 's', text: '加入相对论后，6s 总是更低。差距从 Cs 的 0.08 eV 增加到 Au 的 1.62 eV。' },
    { set: 'd', text: '加入相对论后，5d 反而升高：s、p 内层收缩后，对 5d 的屏蔽更强，这叫间接效应。' },
    { set: 'shift', text: '6s 向下移，5d 向上移，方向相反。两者总体随 Z 增大：到 Pb，6s 下移约 2.5 eV，5d 上移约 3.2 eV。5d 在 Pt、Au 处较小，因为它们的排布是 5dⁿ 6s¹。' },
    { set: 'g11', text: '不含相对论时，Au 的 6s 与 Ag 的 5s 相近；加入相对论后，Au 明显更低。5d 与 6s 靠近，5d → 6s 的跃迁进入可见光区，这是金呈黄色的原因。' },
    { set: 'm11', q: 'ie', text: '同族向下本应减小，Au 却比 Cu 和 Ag 都高，与 6s 的相对论稳定化一致。' },
    { set: 'm11', q: 'r', text: 'Au 与 Ag 的半径相同。镧系收缩和相对论收缩都有贡献。' },
    { set: 'dirac', text: '只有一个电子时的直接效应：Z 越大，1s 电子越快，收缩越明显。它不能直接用到 6s，因为 6s 在多电子原子中。' },
    { set: 's', key: 'Pt', text: 'Pt 的排布是 5d⁹ 6s¹，与左侧的 5dⁿ 6s² 不同，所以曲线在这里有转折。' },
    { set: 's', key: 'Au', text: 'Au：6s 从 −4.42 eV 降到 −6.04 eV。' },
    { set: 'shift', key: 'Au', text: 'Au 的 6s 下移 1.62 eV，比左侧元素都大；5d 上移 1.15 eV。' },
    { set: 'rows', key: 'Hf', text: 'Zr 145 pm，Hf 144 pm。' },
    { set: 'dirac', key: 'Au', text: 'Au 的 Zα = 0.576：1s 的平均半径缩小约 12%。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'relativistic-lanthanide',
  title: '镧系收缩与相对论效应（Lanthanide contraction and relativistic effects）',
  viz: 'property-plot',
  sourced: true,
  data,
  defaults: { set: 'ln', y: 'ln', x: 'z', key: 'Gd' },
  formulas: [
    {
      tex: String.raw`\gamma=\sqrt{1-(Z\alpha)^2},\qquad \frac{\langle r\rangle_{1s}^{\text{Dirac}}}{\langle r\rangle_{1s}^{\text{Schrödinger}}}=\frac{1+2\gamma}{3}`,
      note: '只有一个电子的离子，原子核看作点电荷，α ≈ 1/137.036。Z 越大，核附近的电子速度越接近光速，轨道收缩越多。Au 约为 0.88。',
    },
    {
      tex: String.raw`\Delta\varepsilon_{\text{rel}}=\varepsilon_{\text{ScRLDA}}-\varepsilon_{\text{LDA}}`,
      note: '中性原子的轨道能之差。LDA 是密度泛函的局域密度近似，ScRLDA 再加入标量相对论效应（不含自旋–轨道耦合）。轨道能不等于电离能，只看差值的方向和趋势。',
    },
    {
      tex: String.raw`\Delta r_{\text{Ln}}=r(\mathrm{La^{3+}})-r(\mathrm{Lu^{3+}})`,
      note: '镧系收缩的大小。只能用同一配位数、同一套半径数据来比较。',
    },
  ],
  conventions: [
    '直接效应：s 和 p(1/2) 电子能到达核附近，速度快，轨道收缩，能量降低。间接效应：内层 s、p 收缩后屏蔽更强，d、f 轨道向外扩展，能量升高。',
    'Ln³⁺ 半径取自 Crabtree 表 15.2，由 Å 换算为 pm。原书没有写明配位数，应为八配位的离子半径（待核实）。',
    '第 3 族在这里按半径数据的来源放 La；换成 Lu 时，结论不变。',
    '相对论位移没有收录 4f 区的 Ce 到 Yb，曲线在那里断开。',
    '两种效应各占多少存在争议，见分步说明的最后两条。',
  ],
  steps: [
    { title: '镧系收缩', text: '默认显示 Ln³⁺ 的半径，从 116 pm 平稳降到 98 pm。每一步都很小，累积起来却有 18 pm。' },
    { title: '对后面元素的影响', text: '显示范围选“三个过渡系的共价半径”：第 5、第 6 周期的线从 Hf 起几乎重合。再选“比上一周期大多少”，差值接近 0。' },
    { title: '6s 降低', text: '选“6s 轨道能”，高亮 Au：加入相对论后，6s 降低 1.62 eV。' },
    { title: '5d 升高', text: '选“6s 与 5d 的相对论位移”：两条线方向相反。6s 更难失去，5d 更容易参与成键，所以 Au 有 +3 价，Pt 有 +4、+6 价。' },
    { title: '金与银的差别', text: '选“Cu、Ag、Au：实测性质”：Au 的第一电离能最高，半径与 Ag 相同。只看主量子数，会得出相反的预测。' },
    { title: '争议：镧系收缩中有多少来自相对论', text: '主流的写法是：镧系收缩主要由 4f 屏蔽不完全引起，相对论是次要原因。Laerdahl 等（1998）比较了 La 和 Lu 化合物的键长，算出相对论占镧系收缩的 10% 到 30%，在锕系中占 40% 到 50%。比例与所选的化合物和计算方法有关。' },
    { title: '争议：对第 6 周期后段元素的影响', text: '另一个问题是，Hf 到 Bi 的特殊性质由什么引起。Pitzer（1979）认为，4f 电子的填入和相对论效应的影响大小相近，只用镧系收缩来解释并不完整。' },
  ],
  crossLinks: ['inorganic/atomic-structure/radial-penetration', 'inorganic/main-group-trends/inert-pair'],
  prerequisites: ['inorganic/atomic-structure/periodic-trends', 'inorganic/atomic-structure/effective-charge'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 2 章，2.3.3 Covalent and Ionic Radii（表 2.8）',
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 15 章，15.3 f-Block Complexes（表 15.2）',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 2 章，2.3（第 6 周期的相对论效应）',
    'S. Kotochigova 等, NIST Standard Reference Database 141, doi:10.18434/T4ZP4F',
    'J. K. Laerdahl, K. Fægri, L. Visscher, T. Saue, J. Chem. Phys. 1998, 109, 10806, doi:10.1063/1.477686（只读了摘要）',
    'K. S. Pitzer, Acc. Chem. Res. 1979, 12, 271, doi:10.1021/ar50140a001（只读了摘要）',
  ],
};

export default item;
