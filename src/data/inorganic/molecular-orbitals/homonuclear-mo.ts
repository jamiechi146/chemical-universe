// IN-K15 同核双原子分子轨道与 s–p 混合（知识页，可视化类型 mo-diagram 的 main-group 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { LevelSpec, MainGroupData, MgMolecule } from '../../../knowledge/maingroup.ts';

// valence orbitals in the textbook order; the σg(2p) level lies above πu(2p) up to N2 and below it from O2 on
const S = (id: string, b: 1 | -1, alias: string): LevelSpec => ({ id, b, alias });
const low = [S('1σg', 1, 'σg(2s)'), S('1σu', -1, 'σu*(2s)')];
const pu = S('1πu', 1, 'πu(2p)');
const sg = S('2σg', 1, 'σg(2p)');
const high = [S('1πg', -1, 'πg*(2p)'), S('2σu', -1, 'σu*(2p)')];

const A2 = (id: string, name: string, el: string, d: number, electrons: number, first: string, note: string, mix = 1): MgMolecule => ({
  id, name, group: 'Dinfh', electrons, first, note, mix,
  atoms: [{ el, at: [0, 0, -d / 2] }, { el, at: [0, 0, d / 2] }],
  geometry: 'Albright 第 2 版，表 6.1',
  left: [0], right: [1], cols: [el, el], sticks: [[0, 1]], bonds: 1,
  levels: [...low, ...(electrons >= 12 ? [sg, pu] : [pu, sg]), ...high],
});

const data: MainGroupData = {
  mode: 'main-group',
  mixing: true,
  dq: [-2, 2],
  scale: [0.9, 1.5],
  molecules: [
    A2('Li2', 'Li₂', 'Li', 2.67, 2, '1σg', 'Li₂：两个电子填满 1σg，得到一根单键。1πu 和 2σg 都是空的。Li 的 2p 能级是计算值。'),
    A2('Be2', 'Be₂', 'Be', 2.45, 4, '1σu', 'Be₂：成键与反键各一对，键级为 0。s–p 混合使 1σu 的反键性减弱，所以实际上还留有极弱的结合。'),
    A2('B2', 'B₂', 'B', 1.59, 6, '1πu', 'B₂ 是顺磁性分子：最后两个电子分别占据两个 1πu 轨道，自旋平行。这说明 1πu 低于 2σg，是 s–p 混合的直接证据。'),
    A2('C2', 'C₂', 'C', 1.24, 8, '1πu', 'C₂ 是反磁性分子：四个电子填满 1πu，2σg 仍然空着。'),
    A2('N2', 'N₂', 'N', 1.11, 10, '2σg', 'N₂：光电子能谱中最先电离的是 2σg，其次才是 1πu，可见 2σg 较高。'),
    A2('O2', 'O₂', 'O', 1.21, 12, '1πg', 'O₂ 有两个自旋平行的 1πg 电子，所以是顺磁性的。扩展 Hückel 法在完全混合时仍把 2σg 排在 1πu 之上，与光电子能谱不符；所以这里的起始值把混合程度调低到 0.5，这是按实验次序人为选定的。', 0.5),
    A2('F2', 'F₂', 'F', 1.42, 14, '1πg', 'F₂：1πg 也填满了，只剩一根单键。2s 与 2p 相差 21.6 eV，混合很弱，2σg 低于 1πu。'),
    A2('Ne2', 'Ne₂', 'Ne', 3.1, 16, '2σu', 'Ne₂：成键与反键轨道全部填满，键级为 0。距离很远，轨道几乎不重叠，能级基本等于原子的 2s 和 2p。'),
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'homonuclear-mo',
  title: '同核双原子分子轨道与 s–p 混合（Homonuclear diatomics and s–p mixing）',
  viz: 'mo-diagram',
  data,
  defaults: { mol: 'N2', mo: '2σg', k: 1, dq: 0, s: 1, mix: 1, iso: 0.18 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\psi_{\pm}=N_{\pm}\left(\varphi_A\pm\varphi_B\right),\qquad E_{\pm}=\frac{H_{AA}\pm H_{AB}}{1\pm S_{AB}}`,
      note: '两个相同的原子轨道组合成一个成键轨道和一个反键轨道。只在 s–p 混合为 0 时严格成立；此时 2s 只与 2s 组合，2p 只与 2p 组合。',
    },
    {
      tex: String.raw`\Delta E(2\sigma_g)\approx\frac{\left(H_{12}-E_2S_{12}\right)^2}{E_2-E_1}>0`,
      note: 'E₁、E₂ 是混合前 1σg、2σg 的能级。二阶微扰，适用于相互作用远小于能级差的情形。1σg 和 2σg 对称性相同，混合后低的更低，高的更高。从 Li 到 Ne，2s 与 2p 的差越来越大，分母变大，2σg 被推高得越来越少。',
    },
    {
      tex: String.raw`\text{键级}=\tfrac12\left(n_{\text{成键}}-n_{\text{反键}}\right)`,
      note: '按教材的成键、反键分类计数。它不考虑各轨道成键强弱的差别，所以只是粗略的指标。',
    },
  ],
  conventions: [
    '分子轴取为 z 轴。编号只数价层轨道，1σg 就是 Miessler 所写的 σg(2s)，2σg 就是 σg(2p)。g、u 表示对反演中心对称或反对称。',
    '“s–p 混合程度”λ 是乘在一个原子的 s 与另一个原子的 p 之间的重叠积分和共振积分上的系数：0 表示不混合，1 表示按扩展 Hückel 法完整计算。',
    '轨道能量取原子的平均电离能，Slater 指数取能量优化值，都来自 Albright 一书的图表 2.9 和 1.3。Li、Be 的 2p 能级是计算值；它们的 2p 指数在书中没有给出，这里取与 2s 相同（待核实）。',
    '能级图只表示高低次序，是定性示意。改变电子数时不重新计算能级和键长。',
    '等值面取网格上 |ψ| 最大值的一个比例；整体的正负号没有物理意义。',
  ],
  steps: [
    { title: 'N₂ 的 2σg', text: '默认显示 N₂ 的最高占据轨道 2σg：两端的瓣大，中间的瓣小，很像两个向外的孤对电子。算出的重叠布居接近 0。' },
    { title: '关掉混合', text: '把“s–p 混合程度”拖到 0：2σg 变成纯粹的 2p–2p 组合，中间的瓣变大，能级降到 1πu 之下。' },
    { title: '混合怎样改变次序', text: '慢慢把混合程度加回到 1：大约过了 0.3，N₂ 的 2σg 就升到 1πu 之上。1σu 同时下降，因为它与更高的 2σu 混合。' },
    { title: 'B₂ 与 C₂', text: '切换到 B₂：1πu 上有两个未成对电子，与它的顺磁性相符。C₂ 的 1πu 正好填满。对这两个分子，本方法在混合为 0 时也把 1πu 排在稍低处，因为硼、碳的 2p 轨道较大，短距离下头碰头重叠反而变小。' },
    { title: 'O₂ 与 F₂', text: '切换到 O₂，把混合程度从 0.5 拖到 1：大约过了 0.75，次序就变得与实验相反。扩展 Hückel 法高估了 O₂ 的混合。F₂ 在完全混合时次序仍然正确。' },
    { title: '键级与键长', text: '在 O₂ 中改变电子数，观察键级。O₂⁺、O₂、O₂⁻、O₂²⁻ 的键级是 2.5、2、1.5、1；实验键长依次是 111.6、120.8、135、150.4 pm，后两个随阳离子而变。' },
    { title: '两端：Li₂、Be₂ 与 Ne₂', text: '逐个切换：Li₂ 键级为 1，Be₂ 和 Ne₂ 键级为 0。' },
  ],
  crossLinks: ['inorganic/small-molecule-catalysis/dioxygen-binding', 'inorganic/molecular-orbitals/photoelectron', 'inorganic/molecular-orbitals/heteronuclear-mo'],
  prerequisites: ['inorganic/atomic-structure/atomic-orbitals', 'organic/structure-bonding/sigma-pi'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 5 章，5.2 Homonuclear Diatomic Molecules（能级次序、磁性、键长表 5.1）',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 6 章，6.3 Molecular Orbitals of Diatomic Molecules（表 6.1）；轨道参数见第 1 章图表 1.3 与第 2 章图表 2.9',
  ],
};

export default item;
