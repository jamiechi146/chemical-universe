// IN-K18 三中心键：B₂H₆ 与 FHF⁻（知识页，可视化类型 mo-diagram 的 main-group 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { MainGroupData } from '../../../knowledge/maingroup.ts';

const data: MainGroupData = {
  mode: 'main-group',
  dq: [-2, 2],
  scale: [0.9, 1.4],
  molecules: [
    {
      id: 'B2H6', name: 'B₂H₆', group: 'D2h', electrons: 12, first: '1b3u',
      // z along B–B, bridging hydrogens in the xz plane, terminal hydrogens in the yz plane (axes of Miessler, fig. 8.11)
      atoms: [
        { el: 'B', at: [0, 0, 0.88] }, { el: 'B', at: [0, 0, -0.88] }, { el: 'H', at: [0.98, 0, 0] }, { el: 'H', at: [-0.98, 0, 0] },
        { el: 'H', at: [0, 1.0495, 1.4618] }, { el: 'H', at: [0, -1.0495, 1.4618] }, { el: 'H', at: [0, 1.0495, -1.4618] }, { el: 'H', at: [0, -1.0495, -1.4618] },
      ],
      geometry: 'NIST CCCBDB 的实验坐标（B–B 1.76 Å、端基 B–H 1.20 Å、桥 B–H 1.32 Å）',
      left: [0, 1, 4, 5, 6, 7], right: [2, 3], cols: ['两个 BH₂', '两个桥氢'],
      sticks: [[0, 2], [0, 3], [1, 2], [1, 3], [0, 4], [0, 5], [1, 6], [1, 7]], bonds: 0,
      levels: [
        { id: '1ag', b: 1, alias: '桥键与端基 B–H' }, { id: '1b1u', b: 1, alias: '端基 B–H' }, { id: '1b2u', b: 1, alias: '端基 B–H' }, { id: '1b3u', b: 1, alias: '桥键' },
        { id: '1b3g', b: 1, alias: '端基 B–H' }, { id: '2ag', b: 1, alias: '桥键' }, { id: '1b2g', b: 0, alias: 'B 2p，空' }, { id: '3ag', b: -1 }, { id: '2b2u', b: -1 }, { id: '2b1u', b: -1 }, { id: '2b3u', b: -1 },
        { id: '2b3g', b: -1 }, { id: '4ag', b: -1 }, { id: '3b1u', b: -1 },
      ],
      note: 'B₂H₆ 共 12 个价电子：8 个用于四根端基 B–H 键，剩下 4 个要连接四段 B–H 桥。每个 B–H–B 桥用三个轨道和 2 个电子，就是三中心二电子键（3c–2e），平均每段只有半根键。桥键的贡献分散在 1b₃u 和两个 ag 轨道里。',
    },
    {
      id: 'FHF', name: 'FHF⁻', group: 'Dinfh', electrons: 16, first: '2σu',
      atoms: [{ el: 'H', at: [0, 0, 0] }, { el: 'F', at: [0, 0, 1.145] }, { el: 'F', at: [0, 0, -1.145] }],
      geometry: 'Miessler 第 5 版，第 5.4.1 节（F–H 114.5 pm）',
      left: [0], right: [1, 2], cols: ['H', 'F···F'], sticks: [[0, 1], [0, 2]], bonds: 2,
      levels: [
        { id: '1σg', b: 0, alias: 'F 2s' }, { id: '1σu', b: 0, alias: 'F 2s' }, { id: '2σg', b: 1, alias: '三中心成键' }, { id: '1πu', b: 0, alias: 'F 孤对' }, { id: '1πg', b: 0, alias: 'F 孤对' },
        { id: '2σu', b: 0, alias: '三中心非键' }, { id: '3σg', b: -1, alias: '三中心反键' },
      ],
      note: 'FHF⁻ 的 σ 体系由 H 的 1s 和两个 F 的 2p(z) 组成，装有 4 个电子：2 个在成键的 2σg，2 个在只属于 F 的 2σu。这就是三中心四电子键（3c–4e）。真正成键的只有一对电子，所以每根 F–H 键的键级是 ½，键长 114.5 pm，比 HF 的 91.7 pm 长得多。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'three-center-bonds',
  title: '三中心键：B₂H₆ 与 FHF⁻（Three-center bonds）',
  viz: 'mo-diagram',
  data,
  defaults: { mol: 'B2H6', mo: '1b3u', k: 1, dq: 0, s: 1, iso: 0.18 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\begin{aligned}\psi_1&=\tfrac12\varphi_1+\tfrac{1}{\sqrt2}\varphi_2+\tfrac12\varphi_3,&E_1&=\alpha+\sqrt2\,\beta\\ \psi_2&=\tfrac{1}{\sqrt2}(\varphi_1-\varphi_3),&E_2&=\alpha\\ \psi_3&=\tfrac12\varphi_1-\tfrac{1}{\sqrt2}\varphi_2+\tfrac12\varphi_3,&E_3&=\alpha-\sqrt2\,\beta\end{aligned}`,
      note: '三个中心各出一个轨道的最简模型。条件：三个轨道能量相同，两端之间没有作用，并忽略重叠；φ₂ 是中间原子的轨道，β < 0。',
    },
    {
      tex: String.raw`E(\text{3c–2e})=E(\text{3c–4e})-2\alpha=2\alpha+2\sqrt2\,\beta`,
      note: '在同一模型中，多出的两个电子进入非键的 ψ₂，既不增强也不削弱成键。所以两种三中心键的净成键电子都是一对。',
    },
  ],
  conventions: [
    'B₂H₆ 取 D₂h 点群：z 轴沿 B–B，桥氢在 xz 平面，端基氢在 yz 平面，与 Miessler 相同。FHF⁻ 的分子轴是 z 轴。',
    '编号只数价层轨道。B₂H₆ 能级图的左边是两个 BH₂ 合在一起的轨道，右边是两个桥氢的组合；重叠布居只统计这两部分之间的，所以端基 B–H 轨道虽然成键，这一项却是 0。',
    '轨道能量和 Slater 指数来自 Albright 一书的图表 2.9 和 1.3。FHF⁻ 带负电荷，参数没有按电荷修正。',
    '能级图只表示高低次序，是定性示意。',
  ],
  steps: [
    { title: 'B₂H₆ 的 1b₃u', text: '默认轨道是 1b₃u：两个桥氢的符号相反，各自与两个 B 的 2p(x) 同相重叠，电子同时覆盖两个 B–H–B 桥。' },
    { title: '两个 ag 轨道', text: '选择 1ag 和 2ag：两个桥氢同号，与 B 的 2s 和 2p(z) 重叠。它们也混入了端基 B–H 成分。' },
    { title: '空的 1b₂g', text: '选择 1b₂g：它由两个 B 的 2p(x) 反相组合而成，与桥氢没有重叠，能量不高却是空的。把电子数加 2，它就被填上，得到与乙烷等电子的 B₂H₆²⁻；这时这种桥式结构不再有优势。' },
    { title: 'FHF⁻ 的 2σg', text: '切换到 FHF⁻，选择 2σg：三个原子同相重叠，只有这一对电子真正成键。' },
    { title: 'FHF⁻ 的 2σu', text: '选择 2σu：H 位于节面上，电子只在两个 F 上，是非键轨道。对比 B₂H₆：3c–2e 键没有电子可填到非键轨道，3c–4e 键则填满了它。' },
    { title: '为什么两端要电负性大的原子', text: '3c–4e 键把非键电子对放在两端，所以两端是 F 这样的原子时最稳定。3c–2e 键的电子在中间最密，中间常是 H。' },
    { title: '拉长', text: '拖动键长：成键与反键轨道的间隔变小，2σu 几乎不动。' },
  ],
  crossLinks: ['inorganic/main-group-substitution/diborane-cleavage', 'inorganic/molecular-orbitals/hypervalent'],
  prerequisites: ['inorganic/molecular-orbitals/homonuclear-mo'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 5 章，5.4.1 FHF⁻；第 6 章（FHF⁻ 作为三中心四电子氢键）；第 8 章，8.5.1（乙硼烷，图 8.11–8.14）',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 6 章，6.4（三中心体系的电荷分布）；第 10 章，10.2 A₂H₆ Systems；轨道参数见图表 1.3 与 2.9',
    'NIST Computational Chemistry Comparison and Benchmark Database, SRD 101（B₂H₆ 的实验构型）',
  ],
};

export default item;
