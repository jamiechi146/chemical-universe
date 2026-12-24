// IN-K66 Tanabe–Sugano 图（知识页，可视化类型 correlation-diagram 的 tanabe 模式）
import type { CorrelationData } from '../../../knowledge/correlation.ts';
import type { Knowledge } from '../../../knowledge/types.ts';

const M = 'Miessler 等，Inorganic Chemistry，第 5 版，第 11 章';
const data: CorrelationData = {
  mode: 'tanabe', configs: [2, 3, 4, 5, 6, 7, 8], range: 40, ratio: 4.5,
  complexes: [
    { id: 'v-aqua', label: '[V(H₂O)₆]³⁺', n: 2, bands: [{ nu: 17800, key: '3T2#1' }, { nu: 25700, key: '3T1#2' }], src: `${M}，例题 11.8`, note: '教材用图解法得到 Δo ≈ 19 000 cm⁻¹、B ≈ 610 cm⁻¹。' },
    { id: 'v-fluoro', label: '[VF₆]³⁻', n: 2, bands: [{ nu: 14800, key: '3T2#1' }, { nu: 23250, key: '3T1#2' }], src: `${M}，习题 11.14d` },
    { id: 'cr-ox', label: '[Cr(C₂O₄)₃]³⁻', n: 3, bands: [{ nu: 17400, key: '4T2#1' }, { nu: 23600, key: '4T1#1' }], src: `${M}，习题 11.14a`, note: 'd³ 的第一个谱带就等于 Δo。' },
    { id: 'co-ammine', label: '[Co(NH₃)₆]²⁺', n: 7, bands: [{ nu: 9000, key: '4T2#1' }, { nu: 21100, key: '4T1#2' }], src: `${M}，习题 11.15`, note: '到 ⁴A₂g 的跃迁要同时激发两个电子，太弱，没有观察到。' },
    { id: 'ni-aqua', label: '[Ni(H₂O)₆]²⁺', n: 8, bands: [{ nu: 8500, key: '3T2#1' }, { nu: 15400, key: '3T1#1' }, { nu: 26000, key: '3T1#2' }], src: `${M}，习题 11.30`, note: '三个谱带只有两个参数，拟合有偏差；教材直接把第一个谱带 8500 cm⁻¹ 当作 Δo。' },
    { id: 'ni-ammine', label: '[Ni(NH₃)₆]²⁺', n: 8, bands: [{ nu: 10750, key: '3T2#1' }, { nu: 17500, key: '3T1#1' }, { nu: 28200, key: '3T1#2' }], src: `${M}，习题 11.30`, note: 'NH₃ 的场比 H₂O 强，Δo 更大；B 更小，表示共价性更强。' },
    { id: 'ni-en', label: '[Ni(en)₃]²⁺', n: 8, bands: [{ nu: 11200, key: '3T2#1' }, { nu: 18350, key: '3T1#1' }, { nu: 29000, key: '3T1#2' }], src: `${M}，习题 11.14c` },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'tanabe-sugano',
  title: 'Tanabe–Sugano 图（Tanabe–Sugano diagrams）',
  viz: 'correlation-diagram',
  data,
  defaults: { cx: 'free', n: 6, x: 10, ratio: 4.5, B: 800, sel: '', other: true },
  formulas: [
    {
      tex: String.raw`\begin{gathered}\hat H=\sum_i \hat h_{\mathrm{LF}}(i)+\sum_{i<j}\frac{e^2}{4\pi\varepsilon_0 r_{ij}}\\ \frac{E}{B}=f\!\left(\frac{\Delta_o}{B},\frac{C}{B}\right)\end{gathered}`,
      note: '配体场与电子排斥一起对角化，两者都不当作微扰。除以 B 之后，图只依赖 Δo/B 和 C/B。这里只取 dⁿ 一个组态，在这个模型里结果是精确的；不含自旋轨道耦合。',
    },
    {
      tex: String.raw`B=F_2-5F_4,\quad C=35F_4,\qquad F_2=\tfrac{F^2}{49},\ F_4=\tfrac{F^4}{441}`,
      note: 'Racah 参数与 Slater 积分的关系，只适用于 d 电子。同一多重度的谱项之差常只含 B，不同多重度的谱项之差还含 C。',
    },
    {
      tex: String.raw`\begin{gathered}\frac{\partial E}{\partial\Delta_o}=\tfrac{3}{5}\langle n_{e_g}\rangle-\tfrac{2}{5}\langle n_{t_{2g}}\rangle\\ \text{斜率（相对基态）}\to\Delta n_{e_g}\end{gathered}`,
      note: '由 Hellmann–Feynman 定理得到。强场极限下，每条线相对基态的斜率是整数，等于从 t₂g 激发到 e_g 的电子数。',
    },
    {
      tex: String.raw`\begin{gathered}\frac{\nu_2}{\nu_1}=\frac{E_2/B}{E_1/B}\;\to\;\frac{\Delta_o}{B}\\ B=\frac{\nu_1}{E_1/B},\quad \Delta_o=B\cdot\frac{\Delta_o}{B}\end{gathered}`,
      note: '由两个自旋允许谱带的位置求 Δo 和 B。前提是谱带归属正确、配合物接近正八面体。页面上用最小二乘法完成这一步。',
    },
  ],
  conventions: [
    '横坐标 Δo/B，纵坐标 E/B，基态的能量取为零，所以基态是横轴本身。',
    'C/B 默认取 4.5，对所有 dⁿ 相同，可以用滑块改。不同书上的图用的 C/B 略有不同，自旋态改变处会差一两个单位。',
    'C/B = 4.5 时算得的自旋态改变处：d⁴ 26.8，d⁵ 28.4，d⁶ 18.9，d⁷ 21.2。教材写出 d⁴ 约为 27，其余三个从图上看约为 28、20 和 22。',
    '态的符号按 O_h 群；带括号的字母表示来自哪个自由离子谱项。同一对称性的线不相交。',
    'B 的滑块只用来把 E/B 换算成 cm⁻¹ 和 nm，不改变图形。配合物中的 B 小于自由离子的 B。',
    'd¹ 和 d⁹ 没有电子排斥引起的分裂，不需要这种图。四面体 dⁿ 用八面体 d¹⁰⁻ⁿ 的图。',
  ],
  steps: [
    { title: '默认：d⁶ 弱场', text: 'Δo/B = 10，基态是 ⁵T₂g，高自旋。只有一条自旋允许的线 ⁵E_g，所以只有一个自旋允许的谱带。' },
    { title: '越过竖线', text: '把 Δo/B 拖过虚线：¹A₁g 变成基态，自旋从 2 变为 0，允许的激发态也换成单重态。右栏的 e_g 电子数从 2 变为接近 0。线上的折点来自基态的改变，能量本身是连续的。' },
    { title: '其他自旋态改变', text: '把 d 电子数换成 4、5、7，看竖线的位置。d²、d³、d⁸ 没有竖线，因为 t₂g 的填法只有一种自旋。' },
    { title: 'C/B 的作用', text: '改变 C/B：竖线移动，自旋禁阻的线移动，而 d²、d³、d⁸ 的自旋允许的线不动。原因是 C 只进入不同自旋之间的能量差。' },
    { title: '由谱带求 Δo 和 B', text: '在“配合物”中选 [V(H₂O)₆]³⁺：页面由 17 800 和 25 700 cm⁻¹ 两个谱带拟合出 Δo/B、Δo 和 B，并把滑块移到那里。右栏对比算出的和实测的位置。' },
    { title: '双电子激发', text: '仍看 d²：³A₂g 的斜率约为 ³T₂g 的两倍，因为它的组态是 e_g²，要激发两个电子，谱带很弱。' },
    { title: '配体的比较', text: '依次选 Ni(II) 的三个配合物：从 H₂O 到 NH₃ 再到 en，Δo 增大，符合光谱化学序列。' },
  ],
  crossLinks: ['inorganic/photochemistry/photoaquation', 'inorganic/electronic-spectra/complex-colour'],
  prerequisites: ['inorganic/electronic-spectra/orgel', 'inorganic/electronic-spectra/selection-rules'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 11 章，11.3.2 Correlation Diagrams、11.3.3 Tanabe–Sugano Diagrams、11.3.5 Applications of Tanabe–Sugano Diagrams（例题 11.8，图 11.14）',
    'Y. Tanabe, S. Sugano, J. Phys. Soc. Jpn. 1954, 9, 766–779, doi:10.1143/JPSJ.9.766（原始文献，只核对了题录）',
  ],
};

export default item;
