// IN-K56 Jahn–Teller 效应：八面体的四方畸变（知识页，correlation-diagram 的 levels 模式，角重叠模型）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { CorrelationData, Example, LevelCase } from '../../../knowledge/correlation.ts';
import { fillSets } from '../../../knowledge/correlation.ts';
import { D_LINES, elastic, geoShape, geoSource, jtStrength, tetragonalLevels } from '../../../knowledge/geolevels.ts';

const f2 = (x: number) => x.toFixed(2).replace('-', '−');
const mk = (id: string, label: string, el: string, L: string, r: number, e: number, high: boolean, ex: Omit<Example, 'e' | 'high'>, note: string): LevelCase => {
  const build = { kind: 'oct' as const, el, L, r };
  const caps = D_LINES.map((l) => 2 * l.deg);
  /** energy of dⁿ, order of D_LINES */
  const energy = (q: number, n: number, hs: boolean, o: Record<string, number>) => {
    const E = tetragonalLevels(q, { ep: o.ep, ds: o.ds });
    return fillSets(E, caps, n, hs ? [0, 0, 0, 0] : [0, 0, 1, 1]).reduce((s, k, i) => s + k * E[i], elastic(q));
  };
  return {
    id, label,
    source: geoSource({
      build, range: [0.8, 1.4], steps: 60, show: ['xz/yz', 'xy', 'z2', 'x2-y2'],
      about: {
        z2: { alias: 'd_{z²}', note: '主要指向 z 轴上的两个配体。轴向键拉长时反键作用减弱，能量下降。' },
        'x2-y2': { alias: 'd_{x²−y²}', note: '指向赤道平面的四个配体。轴向键拉长时赤道键缩短，能量升高。' },
        xy: { alias: 'd_{xy}', note: '在赤道平面内，指向配体之间，只有 π 作用，所以分裂很小。' },
        'xz/yz': { alias: 'd_{xz}, d_{yz}', note: '一对简并轨道，指向配体之间，只有 π 作用，所以分裂很小。' },
      },
    }),
    shape: geoShape(build),
    x: { label: '轴向与赤道键长之比', digits: 2, step: 0.01, start: 1, marks: [{ x: 1, label: 'Oₕ' }] }, y: { label: 'E', unit: 'eσ', digits: 2 }, ends: ['压缩 D₄ₕ', '拉长 D₄ₕ'],
    electrons: { min: 1, max: 10, start: e, label: 'd 电子数' },
    spins: { high: ['xz/yz', 'xy', 'z2', 'x2-y2'], low: [['xz/yz', 'xy'], ['z2', 'x2-y2']], ...(high ? { start: 'high' as const } : {}) },
    extra: [{ id: 'ds', label: '4s 混入 z² 的程度 κ（示意）', min: 0, max: 0.3, step: 0.05, start: 0.25 }, { id: 'ep', label: 'π 作用 eπ/eσ', min: 0, max: 0.25, step: 0.05, start: 0.15 }],
    sum: true, sumLabel: 'd 电子能量 + 恢复能（示意）', sel: 'z2', compare: false,
    examples: [{ e, ...(high ? { high: true } : {}), ...ex }],
    table: ({ x, n, high: hs, extra }) => {
      const E = tetragonalLevels(x, { ep: extra.ep, ds: extra.ds });
      const g = (q: number) => energy(q, n, hs, extra) - energy(1, n, hs, extra);
      const side = (lo: number, hi: number) => { let b = 1; for (let q = lo; q <= hi + 1e-9; q += 0.01) if (g(q) < g(b) - 1e-9) b = q; return Math.abs(b - 1) < 5e-3 ? '不稳定化，停在正八面体' : `${f2(b)}，降低 ${f2(-g(b))} eσ`; };
      return [
        ['一阶 Jahn–Teller 效应', { strong: '强（e_g 占据不均）', weak: '弱（t₂g 占据不均）', none: '无' }[jtStrength(n, hs, Math.max(extra.ep, 0.05))]],
        ['e_g 的分裂 E(x²−y²) − E(z²)', `${f2(E[1] - E[0])} eσ`],
        ['t₂g 的分裂 E(xy) − E(xz, yz)', `${f2(E[3] - E[2])} eσ`],
        ['拉长一侧的最低点', side(1, 1.4)],
        ['压缩一侧的最低点', side(0.8, 1)],
      ];
    },
    note: `${note} 恢复能是示意值，算出的最低点只说明畸变的方向，不预测大小。`,
  };
};
const data: CorrelationData = {
  mode: 'levels',
  cases: [
    mk('Cu', 'Cu(II)，CuBr₂', 'Cu', 'Br', 2.54, 9, false, { name: 'CuBr₂（Cu–Br 4 × 2.40 Å，2 × 3.18 Å）', x: [1.33, 1.33], src: 'Albright 第 2 版，15.4' }, 'd⁹ 的 e_g 上有三个电子。拉长时两个电子随 z² 下降，只有一个随 x²−y² 上升，净降低。'),
    mk('Cr', '高自旋 Cr(II)，CrF₂', 'Cr', 'F', 2.09, 4, true, { name: 'CrF₂（Cr–F 4 × 2.00 Å，2 × 2.43 Å）', x: [1.22, 1.22], src: 'Miessler 第 5 版，9.4（配位数 6）' }, '高自旋 d⁴ 的 e_g 上只有一个电子，拉长时它在 z² 上，能量降低。'),
    mk('Mn', '高自旋 Mn(III)，MnF₃', 'Mn', 'F', 1.91, 4, true, { name: 'MnF₃（Mn–F 1.79、1.91、2.09 Å 各两个）', x: [1.13, 1.13], note: 'MnF₃ 的六根键有三种长度，不是严格的四方畸变；这里取最长的一对与其余四根平均值之比。', src: 'Miessler 第 5 版，第 10 章习题（MnF₃ 的键长）' }, 'Mn(III) 与 Cr(II) 同为 d⁴。[Mn(H₂O)₆]³⁺ 在某些明矾晶体中却是没有畸变的八面体（Miessler 10.5）。'),
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'jahn-teller',
  title: 'Jahn–Teller 效应（Jahn–Teller effect）',
  viz: 'correlation-diagram',
  data,
  defaults: { case: 'Cu', x: 1.2, e: 9, sel: 'z2', high: false, ds: 0.25, ep: 0.15, sum: true },
  qualitative: true,
  formulas: [
    { tex: String.raw`E(z^2)=2e_\sigma^{ax}+e_\sigma^{eq},\qquad E(x^2-y^2)=3e_\sigma^{eq}`, note: '角重叠模型中 e_g 两个轨道的能量，只计 σ 作用。正八面体中两者都等于 3e_σ。' },
    { tex: String.raw`E(xz,yz)=2e_\pi^{ax}+2e_\pi^{eq},\qquad E(xy)=4e_\pi^{eq}`, note: 't₂g 的能量，只来自 π 作用。e_π 比 e_σ 小得多，所以 t₂g 的分裂小，对应的 Jahn–Teller 效应弱。' },
    { tex: String.raw`e_\sigma\propto r^{-5},\qquad 2e_\sigma^{ax}+4e_\sigma^{eq}=6e_\sigma`, note: '畸变坐标的取法：六个配体的作用总量不变，轴向减弱多少，赤道就增强多少。于是在一阶近似下，拉长与压缩完全对称，z² 与 x²−y² 的能量之和不变。r⁻⁵ 是常用的近似。' },
    { tex: String.raw`\Delta E(z^2)=-\kappa\left(2\sqrt{e_\sigma^{ax}}-2\sqrt{e_\sigma^{eq}}\right)^2`, note: '降为 D₄ₕ 后，金属的 4s 与 z² 同为 a₁g，可以混合，总是使 z² 下降。κ = e_ds/e_σ 是示意参数。' },
    { tex: String.raw`E_{\text{总}}=\sum_i n_iE_i+\tfrac12K\left(\frac{e_\sigma^{eq}}{e_\sigma}-1\right)^2`, note: '电子能一阶下降，恢复能二阶上升，所以简并态总会畸变。K = 27 e_σ 是示意值，畸变大小不能当作预测。' },
  ],
  conventions: [
    'z 轴是畸变轴。横坐标大于 1 为拉长，小于 1 为压缩，等于 1 为正八面体。能量以自由离子的 d 轨道为零点，单位 e_σ 取正八面体的值。',
    '“低自旋”指 t₂g 先填满，t₂g 与 e_g 内部仍各自遵守洪特规则。所以 d⁸ 总是 z² 与 x²−y² 各一个电子；很大的畸变会使 d⁸ 变成低自旋的平面四方形，这里不计。',
    '三维图中只画金属的 d 轨道，径向部分只用来确定大小。键长按所选例子的正八面体平均距离换算。',
    '弱、强的判断来自正八面体处能量的斜率，与 Miessler 10.5 的表一致。',
  ],
  steps: [
    { title: '正八面体', text: '把横坐标拖到 1.00：z² 与 x²−y² 能量相同。d⁹ 有三个电子，可以是 (z²)²(x²−y²)¹ 或 (z²)¹(x²−y²)²，轨道简并。' },
    { title: '拉长', text: '拖到大于 1：轴向配体远离，z² 下降；赤道配体靠近，x²−y² 上升。下方的总能量曲线在正八面体处有一个尖点，两边都更低。' },
    { title: '为什么多数是拉长', text: '把 κ 调到 0：拉长与压缩一样好，一阶近似分不出高下。调大 κ：拉长时 z² 上有两个电子，得到双份的 4s 混合稳定化，所以 Cu(II) 几乎都是拉长。' },
    { title: 'e_g 上有一个电子', text: '选择 CrF₂ 或 MnF₃：高自旋 d⁴ 同样强烈畸变。低自旋 d⁷ 也属于这一类。' },
    { title: '弱效应', text: '把 d 电子数改为 1 或 2：只有 t₂g 占据不均，分裂小，畸变常常观察不到。把 e_π 调到 0，t₂g 就不再分裂。' },
    { title: '没有效应', text: '试 d³、d⁸、d¹⁰ 和高自旋 d⁵：能量曲线在 1.00 处最低。这些组态没有轨道简并。' },
  ],
  crossLinks: ['inorganic/octahedral-substitution/copper-ammine'],
  prerequisites: ['inorganic/ligand-field/spin-states'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 10 章，10.5 The Jahn–Teller Effect（图 10.29 与表）及习题；第 9 章（CrF₂ 的键长）',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 7 章，7.4.1；第 15 章，15.4 Distortions from an Octahedral Geometry（图 15.8）',
  ],
};

export default item;
