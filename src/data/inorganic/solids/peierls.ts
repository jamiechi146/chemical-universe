// IN-K42 Peierls 畸变（知识页，可视化类型 band-structure 的 peierls 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { BandData } from '../../../knowledge/band.ts';

const data: BandData = { mode: 'peierls', orbital: 'p' };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'peierls',
  title: 'Peierls 畸变（Peierls distortion）',
  viz: 'band-structure',
  data,
  defaults: { d: 0.2, kappa: 2, f: 1, x: 0.5, fold: false },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`E(k)=\alpha\pm\sqrt{\beta_1^2+\beta_2^2+2\beta_1\beta_2\cos ka'}`,
      note: '键长交替的链：短键的共振积分是 β₁，长键的是 β₂，晶胞含两个原子，长 a′ = 2a。条件：每个原子一个轨道，只考虑相邻作用，忽略重叠。β₁ = β₂ 时回到均匀链。',
    },
    {
      tex: String.raw`\begin{aligned}\beta_1&=(1+\delta)\beta,\quad \beta_2=(1-\delta)\beta\\ E_g&=2\,|\beta_1-\beta_2|=4\delta\,|\beta|\end{aligned}`,
      note: '能隙出现在 k = π/a′ = π/2a，与 δ 成正比。假设短键的增强与长键的减弱相等，只适用于小的畸变。',
    },
    {
      tex: String.raw`\frac{E_{\mathrm{tot}}(\delta)}{N}=\frac{2}{\pi}\int_0^{k_F a}\!\!E(k)\,\mathrm d(ka)+\tfrac12\,\kappa\,|\beta|\,\delta^2`,
      note: '每个原子的总能量：第一项是电子能量（每个状态 2 个电子），第二项是骨架形变的代价，取简谐近似。半满时，δ 很小的情况下电子能量按 δ² ln δ 下降，比 δ² 快，所以在 0 K 的一维链中畸变总是有利。',
    },
  ],
  conventions: [
    '能量以 α 为零点，以 |β| 为单位，β < 0。骨架刚度 κ 也以 |β| 为单位，它的取值只是示意。',
    'δ 表示 β 的相对变化，不是键长的变化。图中的长短键只是示意。',
    'k 以 π/a 为单位，a 是均匀链的原子间距。畸变后晶胞长 a′ = 2a，第一布里渊区的边界是 π/2a；图中按扩展区画法，可以折叠。',
    '轨道画成与链垂直的 p 轨道，即聚乙炔的 π 体系。画的是 Bloch 函数的实部，系数的大小用瓣的大小表示。',
    '只考虑周期加倍（二聚）的畸变和 0 K 的情形。电子数偏离半满时，有利的畸变可能有别的周期，这里没有计算。',
  ],
  steps: [
    { title: '均匀的链', text: '把 δ 拖到 0。每个原子有 1 个 π 电子，能带正好填到一半，在 k = π/2a 处两部分相接，没有能隙，应当是金属。' },
    { title: '边界处有两个简并的轨道', text: '在 k = π/2a，轨道每隔两个原子变号。这种图案有两种放法：同相的一对落在奇数键上，或落在偶数键上。均匀链中两者能量相同，与环丁二烯的两个非键轨道相似。' },
    { title: '二聚打开能隙', text: '增大 δ。同相的一对落在短键上的轨道降低，落在长键上的升高，于是出现能隙 4δ|β|。把 k 从 0.5 拖到 0.55，可以看到进入上带后节面移到了短键里。' },
    { title: '为什么总能量降低', text: '半满时，下降的状态都有电子，上升的都空着。离边界越远，变化越小。右图中“电子”一条总是向下，“骨架”一条总是向上，两者之和在 δ ≠ 0 处有最低点。按“移到最低点”可以直接跳过去。' },
    { title: '骨架的抵抗', text: '增大 κ：骨架越硬，最低点的 δ 越小。聚乙炔的 σ 骨架倾向于键长均匀，所以键长只差 0.07–0.09 Å；氢链没有这种骨架，常压下完全分成 H₂ 分子。' },
    { title: '拿走一些电子', text: '把电子数从 1 调到 0.8。能带顶部受益最多的状态空了，畸变的好处变小，κ = 2 时链回到均匀，仍是金属。这与聚乙炔掺入卤素等受体后变成良导体的趋势一致。' },
    { title: '与 Jahn–Teller 效应的关系', text: '两者道理相同：简并的轨道没有填满时，降低对称性能使能量下降。Jahn–Teller 效应说的是分子，Peierls 畸变说的是一维固体。二维和三维固体的能带不一定都能这样打开能隙，所以不一定发生。' },
  ],
  crossLinks: ['inorganic/ligand-field/jahn-teller', 'inorganic/solids/band-structure'],
  prerequisites: ['inorganic/solids/band-structure'],
  sources: [
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 13 章，13.2 Distortions in One-Dimensional Systems（式 13.34–13.35，图 13.8–13.10）',
  ],
};

export default item;
