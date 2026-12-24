// IN-K23 二阶 Jahn–Teller 效应：NH₃ 与 PH₃ 的翻转能垒（知识页，correlation-diagram 的 levels 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { CorrelationData, LevelCase } from '../../../knowledge/correlation.ts';
import { geoShape, geoSource, perturb } from '../../../knowledge/geolevels.ts';

const T91 = 'Albright 第 2 版，表 9.1';
const KCAL = 23.06; // eV → kcal/mol
const ev = (x: number, d = 2) => `${x.toFixed(d).replace('-', '−')} eV`;
const mk = (id: string, name: string, el: string, r: number, angle: number, barrier: number, wide: boolean, note: string): LevelCase => {
  const build = { kind: 'ah3' as const, el, r };
  return {
    id, label: name + (wide ? '：连同 2a₁′ 一起看' : ''),
    source: geoSource({
      build, range: [88, 120], steps: 32, show: wide ? ['1e', '2a1', '3a1'] : ['1e', '2a1'],
      about: {
        '1e': { alias: 'A–H 成键', note: '三角锥化使 p(x)、p(y) 与氢的重叠变小，能量略微升高，倾向于平面形。' },
        '2a1': { alias: 'HOMO，孤对电子', note: '平面形时是纯粹的 p(z)（1a₂″）。一离开平面，它就与 2a₁′ 混合而下降，这就是二阶 Jahn–Teller 稳定化。' },
        '3a1': { alias: '混合的对象', note: '平面形时是 2a₁′：中心原子的 s 与三个氢的反键组合。混合使它升高，但它是空的，不影响总能量。' },
      },
    }),
    shape: geoShape(build),
    x: { label: 'H–A–H 键角', unit: '°', start: 110 }, y: { label: 'E', unit: 'eV', digits: 2 }, ends: ['C₃ᵥ', '平面形 D₃ₕ'],
    electrons: { min: 6, max: 8, start: 8, label: '价电子数', offset: -2 }, sum: true, sel: '2a1', noncrossing: true,
    examples: [{ e: 8, name, x: [angle, angle], src: T91 }],
    table: ({ x, best, n }) => {
      const p = perturb(build, '2a1', ['1a1', '3a1'], 120, x);
      return [
        ['平面形的能级差 ε(2a₁′) − ε(1a₂″)', ev(p.gap[1])],
        ['一级项', ev(p.e1)],
        ['二级项：与 2a₁′ 混合', ev(p.e2[1])],
        ['二级项：与 1a₁′ 混合', `+${ev(p.e2[0])}`],
        ['微扰合计 / 直接计算', `${ev(p.e2[0] + p.e2[1])} / ${ev(p.exact)}`],
        ['混入 2a₁′ 的系数（一级）', p.t[1].toFixed(2)],
        ['这条能量曲线给出的翻转能垒', n === 8 ? `${(best.gain * KCAL).toFixed(0)} kcal/mol` : '—'],
        ['文献计算的翻转能垒', `${barrier} kcal/mol（${(barrier * 4.184).toFixed(0)} kJ/mol）`],
      ];
    },
    note,
  };
};
const N = 'N 的 2p 能级低，N–H 键强，2a₁′ 很高，两者相距很远，混合弱，所以 NH₃ 的能垒低，室温下很快翻转。这个模型算出的稳定化太小，能量之和在平面形最低，得不出能垒；只有 2a₁ 的走向是对的。';
const P = 'P 的 3p 能级较高，3s 与氢的重叠又差，2a₁′ 较低，两者靠近，混合强。2a₁ 下降得又快又多，所以 PH₃ 的键角接近 90°，翻转能垒高。';
const data: CorrelationData = {
  mode: 'levels',
  cases: [
    mk('NH3', 'NH₃', 'N', 1.012, 107.2, 5.7, false, N), mk('PH3', 'PH₃', 'P', 1.42, 93.4, 34.7, false, P),
    mk('NH3w', 'NH₃', 'N', 1.012, 107.2, 5.7, true, N), mk('PH3w', 'PH₃', 'P', 1.42, 93.4, 34.7, true, P),
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'second-order-jahn-teller',
  title: '二阶 Jahn–Teller 效应：NH₃ 与 PH₃ 的翻转能垒（Second-order Jahn–Teller effect）',
  viz: 'correlation-diagram',
  data,
  defaults: { case: 'PH3', x: 110, e: 8, sel: '2a1', sum: true },
  qualitative: true,
  formulas: [
    { tex: String.raw`\begin{aligned}E(q)={}&E_0+q\left\langle\Psi_0\left|\tfrac{\partial H}{\partial q}\right|\Psi_0\right\rangle\\&+\tfrac{q^2}{2}\left\langle\Psi_0\left|\tfrac{\partial^2H}{\partial q^2}\right|\Psi_0\right\rangle\\&+q^2\sum_{j}\frac{\left|\langle\Psi_0|\partial H/\partial q|\Psi_j\rangle\right|^2}{E_0-E_j}+\cdots\end{aligned}`, note: '能量按形变 q 展开。第二项是一阶 Jahn–Teller 项，基态不简并时，对降低对称性的形变为零。第三项是电子云不变时的力常数，为正。最后一项总是负的；它的绝对值超过第三项时，分子自发变形。' },
    { tex: String.raw`\Gamma_q=\Gamma_{\mathrm{HOMO}}\otimes\Gamma_{\mathrm{LUMO}}:\qquad A_2''\otimes A_1'=A_2''`, note: '决定哪种振动能让两个轨道混合。平面形 AH₃ 的 1a₂″ 与 2a₁′ 的直积是 a₂″，正好是伞形翻转的振动。适用于两个轨道都不简并的情形。' },
    { tex: String.raw`\Delta\varepsilon(2a_1)\approx-\frac{\left(\tilde H_{ij}-\varepsilon_i^{0}\tilde S_{ij}\right)^2}{\varepsilon(2a_1')-\varepsilon(1a_2'')}`, note: '孤对电子轨道的稳定化与能级差成反比。用于小形变；右侧表格同时给出直接计算的结果，形变大时微扰会高估。' },
  ],
  conventions: [
    '扩展 Hückel 法，参数来自 Albright 的图表 2.9 和 1.3，结果是定性示意。A–H 距离不变：N–H 1.012 Å、P–H 1.42 Å；实际上平面形的键会短一些。',
    '微扰以平面形为起点；表中“二级项”用同一套计算的 H 与 S 矩阵求得。与更低的 1a₁′ 混合使能量升高，与更高的 2a₁′ 混合使能量降低。',
    '表中的文献能垒也是计算值，由 Albright 转引；键角是微波谱或电子衍射的实测值。',
    '空的 2e′ 没有画出。它在 NH₃ 中比 2a₁′ 低，但 a₂″ ⊗ e′ = e″，不能通过翻转振动与 1a₂″ 混合。最低的 1a₁ 也没有画出，它的 2 个电子已计入。',
  ],
  steps: [
    { title: '平面形', text: '把键角拖到 120°：2a₁ 就是 1a₂″，纯粹的 p(z)，上下两瓣一样大。对称性不允许它与 2a₁′ 混合。' },
    { title: '离开平面', text: '减小键角：对称性从 D₃ₕ 降到 C₃ᵥ，两个轨道都变成 a₁，开始混合。三维图中一瓣变大，另一瓣变小，2a₁ 的能量下降。' },
    { title: '能级差', text: '选择“连同 2a₁′ 一起看”的两个体系：平面形时 PH₃ 的能级差比 NH₃ 小得多。能级差在分母上，所以 PH₃ 的稳定化大。' },
    { title: '比较能垒', text: '在 NH₃ 与 PH₃ 之间切换，看表格最后一行：5.7 对 34.7 kcal/mol。PH₃ 的平面形过渡态要高得多。' },
    { title: '拿走电子', text: '把价电子数减到 6：1a₂″ 空了，没有电子受益于混合，分子保持平面形，例如 BH₃ 和 CH₃⁺。' },
    { title: '检查微扰', text: '键角接近 120° 时，“微扰合计”与“直接计算”相近；键角减到 93° 时，微扰高估了稳定化，因为混合已经不小。' },
  ],
  crossLinks: ['inorganic/isomerization/ammonia-inversion'],
  prerequisites: ['inorganic/molecular-orbitals/walsh'],
  sources: [
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 7 章，7.4.2 Second-Order Jahn–Teller Distortion；第 9 章，9.3 Shapes of AH₃ Systems（图 9.7、表 9.1）',
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 3 章（PH₃ 的键长）',
  ],
};

export default item;
