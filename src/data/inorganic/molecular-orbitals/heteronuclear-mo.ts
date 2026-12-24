// IN-K16 异核双原子分子轨道（知识页，可视化类型 mo-diagram 的 main-group 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { MainGroupData } from '../../../knowledge/maingroup.ts';

const data: MainGroupData = {
  mode: 'main-group',
  dq: [-2, 2],
  scale: [0.9, 1.6],
  molecules: [
    {
      id: 'CO', name: 'CO', group: 'Cinfv', electrons: 10, first: '3σ',
      atoms: [{ el: 'C', at: [0, 0, -0.564] }, { el: 'O', at: [0, 0, 0.564] }],
      geometry: 'Miessler 第 5 版，表 5.1（112.8 pm）',
      left: [0], right: [1], cols: ['C', 'O'], sticks: [[0, 1]], bonds: 1,
      levels: [
        { id: '1σ', b: 1, alias: 'Miessler：2σ' }, { id: '2σ', b: -1, alias: 'Miessler：2σ*' }, { id: '1π', b: 1 }, { id: '3σ', b: 1 },
        { id: '2π', b: -1, alias: 'Miessler：1π*' }, { id: '4σ', b: -1, alias: 'Miessler：3σ*' },
      ],
      note: 'CO 的 HOMO（3σ）在碳一端有很大的瓣，LUMO（2π）也主要在碳上。所以 CO 用碳与金属配位：3σ 给出电子，2π 接受电子。电离一个 3σ 电子后，伸缩振动波数从 2170 升到 2214 cm⁻¹，说明 3σ 对 C–O 键没有贡献，甚至略带反键性。',
    },
    {
      id: 'HF', name: 'HF', group: 'Cinfv', electrons: 8, first: '2σ',
      atoms: [{ el: 'H', at: [0, 0, -0.4585] }, { el: 'F', at: [0, 0, 0.4585] }],
      geometry: 'Miessler 第 5 版，第 5.4.1 节（91.7 pm）',
      left: [0], right: [1], cols: ['H', 'F'], sticks: [[0, 1]], bonds: 1,
      levels: [{ id: '1σ', b: 0, alias: 'F 2s' }, { id: '2σ', b: 1, alias: 'σ' }, { id: '1π', b: 0, alias: 'F 2p 孤对' }, { id: '3σ', b: -1, alias: 'σ*' }],
      note: 'F 的 2s 比 H 的 1s 低 26 eV 以上，几乎不参与成键；成键主要靠 F 的 2p(z) 与 H 的 1s。两个 1π 轨道完全在 F 上，是孤对电子。所有占据轨道都偏向 F，所以 F 端带负电荷。',
    },
    {
      id: 'LiF', name: 'LiF（气态分子）', group: 'Cinfv', electrons: 8, first: '2σ',
      atoms: [{ el: 'Li', at: [0, 0, -0.782] }, { el: 'F', at: [0, 0, 0.782] }],
      geometry: 'NIST Chemistry WebBook（Huber 与 Herzberg，1.5639 Å）',
      left: [0], right: [1], cols: ['Li', 'F'], sticks: [[0, 1]], bonds: 1,
      levels: [{ id: '1σ', b: 0, alias: 'F 2s' }, { id: '2σ', b: 1, alias: 'σ' }, { id: '1π', b: 0, alias: 'F 2p 孤对' }, { id: '3σ', b: -1, alias: 'σ*，Li 2s' }, { id: '2π', b: 0, alias: 'Li 2p' }, { id: '4σ', b: -1 }],
      reorder: { ids: ['2σ', '1π'], why: '2σ 与 1π 的计算能量只差约 0.01 eV，次序不可靠。' },
      note: 'Li 的 2s（−5.4 eV）与 F 的 2p（−18.6 eV）相差太大，2σ 几乎全在 F 上：Li 的价电子实际上转移给了 F。键级按计数仍是 1，但重叠布居接近 0，结合主要来自 Li⁺ 与 F⁻ 的静电吸引，轨道图没有画出这一部分。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'heteronuclear-mo',
  title: '异核双原子分子轨道（Heteronuclear diatomics: CO, HF, LiF）',
  viz: 'mo-diagram',
  data,
  defaults: { mol: 'CO', mo: '3σ', k: 1, dq: 0, s: 1, iso: 0.18 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\begin{aligned}E_{-}&\approx E_A-\frac{(H_{AB}-E_AS_{AB})^2}{E_B-E_A}\\ E_{+}&\approx E_B+\frac{(H_{AB}-E_BS_{AB})^2}{E_B-E_A}\end{aligned}`,
      note: '取 E_A < E_B。二阶微扰，适用于能级差 E_B − E_A 远大于相互作用的情形。能级差越大，成键的稳定化越小。只有两个轨道相互作用时才能直接套用；CO 的 σ 轨道有四个原子轨道参与。',
    },
    {
      tex: String.raw`\psi_{-}\approx\varphi_A+t\,\varphi_B,\qquad t=\frac{H_{AB}-E_AS_{AB}}{E_A-E_B}`,
      note: '条件同上，此时 |t| 远小于 1。φ_A 是电负性较大的原子的轨道，能量较低。成键轨道偏向电负性大的一方，反键轨道偏向另一方。',
    },
    {
      tex: String.raw`\text{键级}=\tfrac12\left(n_{\text{成键}}-n_{\text{反键}}\right)`,
      note: '按教材的分类计数。CO 的 σ 轨道成键或反键的归类并不绝对，但得到的键级 3 与实验相符。',
    },
  ],
  conventions: [
    '分子轴取为 z 轴。没有反演中心，所以轨道只标 σ、π，不标 g、u。编号只数价层轨道；括号里是 Miessler 使用的名称或轨道的来源。',
    '百分数是 Mulliken 布居分析的结果：重叠部分由两个原子平分。它依赖所用的轨道参数，只看相对大小。',
    '轨道能量和 Slater 指数来自 Albright 一书的图表 2.9 和 1.3；Li 的 2p 能级是计算值，2p 指数取与 2s 相同（待核实）。',
    '能级图只表示高低次序，是定性示意。改变键长时重新计算，改变电子数时不重新计算。',
  ],
  steps: [
    { title: 'CO 的 3σ', text: '默认显示 CO 的 HOMO：碳一端的瓣最大。碳的 2s 和 2p(z) 都与氧的 2p(z) 作用，两者在碳的外侧同相相加。' },
    { title: 'CO 的 1π 与 2π', text: '选择 1π：电子偏向氧。再选择 2π：瓣偏向碳。成键轨道偏向电负性大的原子，反键轨道相反。' },
    { title: 'HF', text: '切换到 HF，依次看 2σ 和 1π：2σ 连接 H 与 F；1π 只在 F 上，与 H 的 1s 没有重叠。' },
    { title: 'LiF', text: '切换到 LiF：2σ 上 Li 的份额几乎为零。从 CO 到 HF 再到 LiF，两边的能级差变大，成键电子越来越偏向一边，这就是从共价到离子的过渡。' },
    { title: '改变键长', text: '拖动键长：CO 的 1π 与 2π 之间的间隔随距离增大而缩小。对 LiF 的占据轨道影响很小。' },
    { title: '增减电子', text: '在 CO 中去掉一个电子（CO⁺）：键级计数变为 2.5，但实验上键反而略微变强，可见键级公式对 3σ 不适用。加一个电子则进入反键的 2π。' },
  ],
  crossLinks: ['inorganic/organometallic-bonding/metal-carbonyls', 'inorganic/molecular-orbitals/photoelectron'],
  prerequisites: ['inorganic/molecular-orbitals/homonuclear-mo', 'inorganic/atomic-structure/periodic-trends'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 5 章，5.3 Heteronuclear Diatomic Molecules（图 5.13、5.14，例 5.3）',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 6 章，6.4 Electronegativity Perturbation 与 6.5（CO⁺ 的振动波数）；轨道参数见图表 1.3 与 2.9',
    'K. P. Huber, G. Herzberg, Constants of Diatomic Molecules，见 NIST Chemistry WebBook, SRD 69（LiF 的键长）',
  ],
};

export default item;
