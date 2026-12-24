// IN-K39 从分子轨道到能带（知识页，可视化类型 band-structure 的 chain 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { BandData } from '../../../knowledge/band.ts';

const data: BandData = { mode: 'chain', orbital: 's' };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'band-structure',
  title: '从分子轨道到能带（From molecular orbitals to bands）',
  viz: 'band-structure',
  data,
  defaults: { N: 8, D: 0, f: 1, x: 0, fold: false },
  formulas: [
    {
      tex: String.raw`E_j=\alpha+2\beta\cos\frac{j\pi}{N+1},\qquad j=1,2,\dots,N`,
      note: 'N 个相同原子排成开链时的能级，与直链多烯的 Hückel 结果相同。条件：每个原子一个轨道，只考虑相邻原子的作用，忽略重叠。',
    },
    {
      tex: String.raw`\psi_k=\frac{1}{\sqrt N}\sum_{p}e^{ikpa}\,\chi_p`,
      note: 'Bloch 函数：无限长（或首尾相接）的链中，由平移对称性定出的轨道组合。k 是波矢，a 是原子间距。',
    },
    {
      tex: String.raw`E(k)=\alpha+2\beta\cos ka,\qquad 0\le |k|\le \frac{\pi}{a}`,
      note: '无限链的能带，宽度是 4|β|。条件与第一式相同。相邻轨道重叠越大，|β| 越大，能带越宽。',
    },
    {
      tex: String.raw`E(k)=\alpha\pm\sqrt{\Delta^2+4\beta^2\cos^2 ka},\qquad E_g=2\Delta`,
      note: '两种原子交替排列的链：Coulomb 积分分别是 α − Δ（Y 原子）和 α + Δ（X 原子），Δ > 0。能隙出现在 k = π/2a。',
    },
    {
      tex: String.raw`n(E)=\frac{1}{\pi}\left|\frac{\mathrm d(ka)}{\mathrm dE}\right|=\frac{1}{\pi\sqrt{4\beta^2-(E-\alpha)^2}}`,
      note: '一维均匀链中每个原子的态密度（不计自旋）。曲线越平，同样的能量范围里状态越多，所以带边处趋于无穷大。这个发散是一维体系特有的。',
    },
  ],
  conventions: [
    '能量以 α 为零点，以 |β| 为单位。β < 0，所以向下是成键，向上是反键。不换算成 eV。',
    '忽略重叠，所以能带上下对称。计入重叠后，反键一侧会比成键一侧更宽。',
    'k 以 π/a 为单位，只画 k ≥ 0 的一半；k 与 −k 能量相同。两种原子交替时，晶胞长 2a，第一布里渊区的边界是 π/2a。图中默认按扩展区画法，也可以折叠到缩小的布里渊区。',
    '晶体轨道画的是 Bloch 函数的实部。每个原子的轨道画成球形的 s 轨道，圆的面积表示系数大小。',
    '费米能级按 0 K 计算。有能隙时，E_F 取在能隙正中。',
    '这是一维模型，只用来说明能带怎样形成，不对应某一种具体的金属。',
  ],
  steps: [
    { title: '从两个原子开始', text: '把原子数调到 2：一个成键、一个反键能级，与 H₂ 相同。再逐个增加原子，能级越来越多，但都落在 −2 到 +2|β| 之间，间隔越来越小。' },
    { title: '能级变成能带', text: '原子数调到 40，能级已经几乎连成一片。中间图上的圆点就是这些能级，它们正好落在无限链的 E(k) 曲线上。N 趋于无穷，点连成线，就是能带。' },
    { title: 'k 是什么', text: '把 k 从 0 拖到 1。k = 0 时相邻原子全部同相，没有节面；k = π/a 时每两个原子之间都有节面。k 决定相邻原子之间的相位差，也就决定了成键与反键的多少。' },
    { title: '态密度', text: '看右图：带的上下边缘处曲线平，状态密集；中间曲线陡，状态稀疏。阴影是已被电子占据的部分。' },
    { title: '填充电子：金属', text: '每个原子 1 个电子时，能带填到一半。费米能级紧上方就是空轨道，电子受很小的电场作用就能进入，所以能导电。改变电子数，看 E_F 怎样移动；填到 2 时整条带填满。' },
    { title: '能隙：半导体与绝缘体', text: '保持每个原子 1 个电子，增大 Δ。能带在 k = π/2a 处分成两条，下带填满、上带全空。能隙小时，热激发能让少量电子进入上带，是半导体；能隙大时是绝缘体。例如 Si 的能隙是 1.11 eV，金刚石是 5.5 eV，两者之间没有严格的分界。' },
    { title: '能隙从哪里来', text: 'Δ 不为零时，把 k 停在 0.5。下带的轨道只在能级低的 Y 原子上，上带的只在 X 原子上。Δ = 0 时两种组合能量相同，没有能隙。' },
    { title: '满带也可能是金属', text: 'Mg 这样的金属，s 带按电子数应当填满，仍然导电，因为 s 带与上面的 p 带重叠。这里只画了一条带，看不到这种重叠。' },
  ],
  crossLinks: ['inorganic/solids/peierls', 'inorganic/solids/allotropes'],
  prerequisites: ['inorganic/molecular-orbitals/homonuclear-mo', 'organic/structure-bonding/huckel-polyenes'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 7 章，7.3 Molecular Orbitals and Band Structure（图 7.14–7.16，表 7.3）',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 13 章，13.1 Energy Bands；13.2（两种原子交替的链）',
    'T. L. Brown, H. E. LeMay, B. E. Bursten, C. J. Murphy, P. M. Woodward, Chemistry: The Central Science, 12th ed., Pearson, 2012：第 12 章（金刚石与硅的能隙）',
  ],
};

export default item;
