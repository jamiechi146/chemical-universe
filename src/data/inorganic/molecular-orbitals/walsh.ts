// IN-K21 Walsh 图（知识页，可视化类型 correlation-diagram 的 levels 模式，曲线由扩展 Hückel 法计算）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { CorrelationData, Example, LevelCase } from '../../../knowledge/correlation.ts';
import { geoShape, geoSource, type GeoSpec } from '../../../knowledge/geolevels.ts';

const T71 = 'Albright 第 2 版，表 7.1';
const ABOUT2: GeoSpec['about'] = {
  '1b1': { alias: 'A–H 成键', note: '中心原子的 2p(x) 与两个符号相反的 H 1s 重叠。弯曲后 H 离开 p 轨道的轴线，重叠变小，能量升高，所以它倾向于直线形。' },
  '2a1': { alias: '面内的 p(z)', note: '直线形时它是纯粹的 p(z)，与氢没有重叠。弯曲后它能与更高的 2σg 混合，能量下降，电子云甩向没有氢的一侧，成为孤对电子。它倾向于弯曲。' },
  '1b2': { alias: '垂直于平面的 p(y)', note: '它始终垂直于分子平面，与氢没有重叠，能量不随角度改变，对形状没有影响。' },
};
const ABOUT3: GeoSpec['about'] = {
  '1e': { alias: 'A–H 成键', note: '中心原子的 p(x)、p(y) 与三个 H 成键。变成三角锥后重叠变小，能量升高，所以它倾向于平面形。' },
  '2a1': { alias: '平面形时的 p(z)', note: '平面形时它是纯粹的 p(z)（1a₂″），与氢没有重叠。变成三角锥后它与更高的 2a₁′ 混合，能量下降，成为孤对电子。它倾向于三角锥形。' },
};
const ah2 = (id: string, el: string, r: number, e: number, examples: Example[], note: string, high = false): LevelCase => {
  const build = { kind: 'ah2' as const, el, r };
  return {
    id, label: id.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈'[Number(d)]),
    source: geoSource({ build, range: [90, 180], steps: 45, show: ['1b1', '2a1', '1b2'], about: ABOUT2 }), shape: geoShape(build),
    x: { label: 'H–A–H 键角', unit: '°', start: examples[0].x![0] }, y: { label: 'E', unit: 'eV', digits: 2 }, ends: ['C₂ᵥ', '直线形 D∞ₕ'],
    electrons: { min: 4, max: 8, start: e, label: '价电子数', offset: -2 }, spins: { high: ['2a1', '1b2'], ...(high ? { start: 'high' as const } : {}) },
    sum: true, sel: '2a1', examples, noncrossing: true, note,
  };
};
const ah3 = (id: string, el: string, r: number, e: number, examples: Example[], note: string): LevelCase => {
  const build = { kind: 'ah3' as const, el, r };
  return {
    id, label: id.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈'[Number(d)]),
    source: geoSource({ build, range: [90, 120], steps: 30, show: ['1e', '2a1'], about: ABOUT3 }), shape: geoShape(build),
    x: { label: 'H–A–H 键角', unit: '°', start: examples[0].x![0] }, y: { label: 'E', unit: 'eV', digits: 2 }, ends: ['C₃ᵥ', '平面形 D₃ₕ'],
    electrons: { min: 6, max: 8, start: e, label: '价电子数', offset: -2 },
    sum: true, sel: '2a1', examples, noncrossing: true, note,
  };
};
const data: CorrelationData = {
  mode: 'levels',
  cases: [
    ah2('BeH2', 'Be', 1.33, 4, [{ e: 4, name: 'BeH₂', x: [180, 180], src: T71 }], '4 个价电子只填到成键的 1σu，它在直线形时最低，所以 BeH₂ 是直线形。'),
    ah2('BH2', 'B', 1.19, 5, [{ e: 5, name: 'BH₂', x: [127, 127], src: T71 }], '第 5 个电子进入 2a₁，分子开始弯曲。只有一个电子，所以角度仍然较大。'),
    ah2('CH2', 'C', 1.09, 6, [
      { e: 6, high: true, name: 'CH₂（三重态 ³B₁，基态）', x: [134, 134], note: '2a₁ 和 1b₂ 各有一个电子。', src: T71 },
      { e: 6, high: false, name: 'CH₂（单重态 ¹A₁）', x: [102, 102], note: '2a₁ 有两个电子，弯曲得更厉害。单重态与三重态哪个更低，取决于电子排斥，不能由这张图判断。', src: T71 },
    ], '切换高低自旋，比较 2a₁ 上有一个和两个电子时的角度。模型给出的两个最低点都偏大，但先后次序与实验一致。', true),
    ah2('NH2', 'N', 1.03, 7, [{ e: 7, high: false, name: 'NH₂（²B₁，基态）', x: [103, 103], src: T71 }, { e: 7, high: true, name: 'NH₂（²B₁，基态）', x: [103, 103], src: T71 }], '7 个价电子：2a₁ 填满，1b₂ 有一个。把一个电子从 2a₁ 激发到 1b₂ 后，键角增大到 144°（²A₁ 态，出处同上），与 2a₁ 的走向一致。'),
    ah2('H2O', 'O', 0.958, 8, [{ e: 8, name: 'H₂O', x: [104, 104], src: T71 }], 'HOMO 附近的 2a₁ 随弯曲下降，由 Walsh 规则可知 H₂O 弯曲。但在这套参数下 1b₁ 上升得更多，把所有能级加起来，最低点反而落在直线形，与实验矛盾。这是模型的局限：它只加单电子能量，算出的 2a₁ 稳定化不够大。判断形状要以实验为准。'),
    ah2('H2S', 'S', 1.336, 8, [{ e: 8, name: 'H₂S', x: [92, 92], src: T71 }], 'S 的 3p 能级较高，2σg 又较低，两者靠近，2a₁ 下降得比 H₂O 快得多，所以键角接近 90°。'),
    ah3('BH3', 'B', 1.19, 6, [{ e: 6, name: 'BH₃', x: [120, 120], src: 'Albright 第 2 版，9.3（六电子 AH₃ 为平面形）' }], '6 个价电子只填到成键的 1e′，它在平面形时最低。空的 1a₂″ 接受电子对，这就是 BH₃ 的 Lewis 酸性。'),
    ah3('NH3', 'N', 1.012, 8, [{ e: 8, name: 'NH₃', x: [107.2, 107.2], src: 'Albright 第 2 版，表 9.1' }], '8 个价电子填满 2a₁，它随三角锥化下降，所以 NH₃ 是三角锥形。这里的能级之和却在平面形最低，与实验不符，情形和 H₂O 相同，是模型的局限。'),
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'walsh',
  title: 'Walsh 图：分子为什么弯曲（Walsh diagrams）',
  viz: 'correlation-diagram',
  data,
  defaults: { case: 'BH2', x: 127, e: 5, sel: '2a1', high: false, sum: true },
  qualitative: true,
  formulas: [
    { tex: String.raw`E(\theta)\approx\sum_i n_i\,\varepsilon_i(\theta)`, note: 'Walsh 规则的前提：总能量随角度的变化，由占据轨道能量之和决定。它不含电子间排斥和核间排斥的单独变化，所以只用来判断趋势。' },
    { tex: String.raw`\varepsilon_i\approx\varepsilon_i^{0}+\left(\tilde H_{ii}-\varepsilon_i^{0}\tilde S_{ii}\right)+\sum_{j\ne i}\frac{\left(\tilde H_{ij}-\varepsilon_i^{0}\tilde S_{ij}\right)^2}{\varepsilon_i^{0}-\varepsilon_j^{0}}`, note: '几何微扰：上标 0 是直线形或平面形时的轨道能量，波浪号表示形变引起的改变。第一项反映重叠变大或变小；第二项反映原来不能混合的轨道开始混合。适用于小形变。' },
    { tex: String.raw`\varepsilon(2a_1)-\varepsilon(1\pi_u)\propto-\frac{1}{\varepsilon(2\sigma_g)-\varepsilon(1\pi_u)}`, note: '1πu 的 p(z) 与氢没有重叠，一级项为零，2a₁ 的下降全部来自与 2σg 的二级混合。两者能量越近，分子越容易弯曲。' },
  ],
  conventions: [
    '扩展 Hückel 法，轨道能量与 Slater 指数来自 Albright 的图表 2.9 和 1.3，结果是定性示意。',
    'A–H 距离保持不变：H₂O 0.958 Å、H₂S 1.336 Å、NH₃ 1.012 Å；BeH₂ 1.33、BH₂ 与 BH₃ 1.19、CH₂ 1.09、NH₂ 1.03 Å 是取整的近似值（待核实）。',
    'AH₂ 放在 xz 平面，C₂ 轴为 z，所以面内的成键轨道是 b₁，垂直于平面的是 b₂。Albright 把分子放在 yz 平面，b₁ 与 b₂ 互换。',
    '最低的 1a₁ 几乎不随角度变化，没有画出，但它的 2 个电子已计入价电子数和能量之和。更高的反键轨道是空的，也没有画出。',
    '“高自旋”把 2a₁ 与 1b₂ 上的电子尽量分开放。',
  ],
  steps: [
    { title: '看懂横轴', text: '默认是 BH₂。拖动键角到 180°：2a₁ 与 1b₂ 合并成简并的 1πu；左侧标 C₂ᵥ 的名称，右侧标直线形的名称。' },
    { title: '2a₁ 为什么下降', text: '高亮 2a₁，从 180° 慢慢减小键角。右边的三维图中，p(z) 朝外的一瓣变大，朝氢的一瓣变小：它混入了 2σg。' },
    { title: '数电子', text: '依次选择 BeH₂、BH₂、CH₂：4 个电子时直线形最好；电子进入 2a₁ 后，下方的能量之和曲线的最低点离开 180°。' },
    { title: '一个还是两个电子', text: '选择 CH₂，切换“高自旋”：三重态 2a₁ 只有一个电子，实测 134°；单重态有两个电子，实测 102°。' },
    { title: '同族比较', text: '比较 H₂O 与 H₂S：同样 8 个电子，H₂S 的 2a₁ 下降得更多，键角更小。' },
    { title: '模型在哪里失败', text: '看 H₂O 和 NH₃ 的能量之和：最低点落在直线形和平面形，与实验相反。用 HOMO 附近轨道的走向来判断更可靠，具体角度要靠实验或更精确的计算。' },
    { title: 'AH₃', text: '切换到 BH₃ 和 NH₃：平面形的 1a₂″ 在 BH₃ 中是空的，在 NH₃ 中是满的，这决定了一个是平面形，一个是三角锥形。' },
  ],
  crossLinks: ['inorganic/molecular-shape/vsepr'],
  prerequisites: ['inorganic/molecular-orbitals/polyatomic-mo'],
  sources: [
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 7 章，7.1–7.3（图 7.5、表 7.1）；第 9 章，9.3 Shapes of AH₃ Systems（图 9.7、表 9.1）',
  ],
};

export default item;
