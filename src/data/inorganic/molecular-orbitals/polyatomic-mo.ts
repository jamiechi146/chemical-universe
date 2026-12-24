// IN-K20 多原子分子轨道（知识页，可视化类型 mo-diagram 的 main-group 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { Atom } from '../../../knowledge/eht.ts';
import type { MainGroupData } from '../../../knowledge/maingroup.ts';

const rad = Math.PI / 180;
/** three equal atoms around the z axis, the first one in the yz plane (axes of Miessler) */
const ring = (el: string, rho: number, z: number): Atom[] => [90, 210, 330].map((a) => ({ el, at: [rho * Math.cos(a * rad), rho * Math.sin(a * rad), z] }));
// H2O: r = 0.958 Å, HOH 104.48°, molecule in the xz plane
const wx = 0.958 * Math.sin((104.48 / 2) * rad);
const wz = -0.958 * Math.cos((104.48 / 2) * rad);
// NH3: r = 1.012 Å, HNH 106.67°
const nr = (2 * 1.012 * Math.sin((106.67 / 2) * rad)) / Math.sqrt(3);
const nz = -Math.sqrt(1.012 ** 2 - nr ** 2);

const data: MainGroupData = {
  mode: 'main-group',
  dq: [-2, 2],
  scale: [0.9, 1.4],
  molecules: [
    {
      id: 'H2O', name: 'H₂O', group: 'C2v', electrons: 8, first: '2a1',
      atoms: [{ el: 'O', at: [0, 0, 0] }, { el: 'H', at: [wx, 0, wz] }, { el: 'H', at: [-wx, 0, wz] }],
      geometry: 'NIST CCCBDB（O–H 0.958 Å，104.48°）',
      left: [0], right: [1, 2], cols: ['O', 'H···H'], sticks: [[0, 1], [0, 2]], bonds: 2,
      levels: [{ id: '1a1', b: 1, alias: '主要是 O 2s' }, { id: '1b1', b: 1, alias: 'O–H 成键' }, { id: '2a1', b: 0, alias: '面内孤对' }, { id: '1b2', b: 0, alias: 'O 2p(y) 孤对' }, { id: '2b1', b: -1 }, { id: '3a1', b: -1 }],
      note: 'H₂O 的四对价电子处在四个不同的能级上，两对孤对电子并不等价：1b₂ 是纯粹的 O 2p，2a₁ 在分子平面内。这里算出 1a₁ 成键、2a₁ 接近非键；Miessler 则把 1a₁ 近似看作非键、2a₁ 看作弱成键。两种归类都给出两对成键电子。',
    },
    {
      id: 'NH3', name: 'NH₃', group: 'C3v', electrons: 8, first: '2a1',
      atoms: [{ el: 'N', at: [0, 0, 0] }, ...ring('H', nr, nz)],
      geometry: 'NIST CCCBDB（N–H 1.012 Å，106.67°）',
      left: [0], right: [1, 2, 3], cols: ['N', '3 个 H'], sticks: [[0, 1], [0, 2], [0, 3]], bonds: 3,
      levels: [{ id: '1a1', b: 1, alias: '主要是 N 2s' }, { id: '1e', b: 1, alias: 'N–H 成键' }, { id: '2a1', b: 0, alias: '孤对电子' }, { id: '2e', b: -1 }, { id: '3a1', b: -1 }],
      note: 'NH₃ 的 HOMO（2a₁）朝向没有氢的一侧，就是用来配位的孤对电子。三根 N–H 键对应 1a₁ 和一对简并的 1e。',
    },
    {
      id: 'BF3', name: 'BF₃', group: 'D3h', electrons: 24, first: "2a2''",
      atoms: [{ el: 'B', at: [0, 0, 0] }, ...ring('F', 1.307, 0)],
      geometry: 'NIST CCCBDB（B–F 1.307 Å）',
      left: [0], right: [1, 2, 3], cols: ['B', '3 个 F'], sticks: [[0, 1], [0, 2], [0, 3]], bonds: 3,
      levels: [
        { id: "1a1'", b: 0, alias: 'F 2s' }, { id: "1e'", b: 0, alias: 'F 2s' }, { id: "2a1'", b: 1, alias: 'σ 成键' }, { id: "2e'", b: 1, alias: 'σ 成键' }, { id: "1a2''", b: 1, alias: 'π 成键' },
        { id: "3e'", b: 0, alias: 'F 孤对' }, { id: "1e''", b: 0, alias: 'F 孤对' }, { id: "1a2'", b: 0, alias: 'F 孤对' }, { id: "2a2''", b: -1, alias: 'LUMO，B 2p(z)' }, { id: "3a1'", b: -1 }, { id: "4e'", b: -1 },
      ],
      reorder: { ids: ["2e'", "1a2''", "3e'", "1e''", "1a2'"], why: '2e′ 与 1a₂″ 的计算能量只差约 0.1 eV，三组 F 孤对轨道之间也只差约 0.2 eV，次序不可靠。' },
      note: 'BF₃ 的 LUMO（2a₂″）主要是 B 的空 2p(z) 轨道，在分子平面上下各有一个大瓣，碱的孤对电子从这里进攻，所以 BF₃ 是 Lewis 酸。填满的 1a₂″ 是三个 F 与 B 之间的 π 键，算出的 B 份额不到一成，比较弱；按计数，平均键级大于 1。',
    },
    {
      id: 'CO2', name: 'CO₂', group: 'Dinfh', electrons: 16, first: '1πg',
      atoms: [{ el: 'C', at: [0, 0, 0] }, { el: 'O', at: [0, 0, 1.162] }, { el: 'O', at: [0, 0, -1.162] }],
      geometry: 'NIST CCCBDB（C–O 1.162 Å）',
      left: [0], right: [1, 2], cols: ['C', 'O···O'], sticks: [[0, 1], [0, 2]], bonds: 2,
      levels: [
        { id: '1σg', b: 0, alias: 'O 2s' }, { id: '1σu', b: 0, alias: 'O 2s' }, { id: '2σg', b: 1, alias: 'σ 成键' }, { id: '2σu', b: 1, alias: 'σ 成键' }, { id: '1πu', b: 1, alias: 'π 成键' }, { id: '1πg', b: 0, alias: 'O 孤对' },
        { id: '2πu', b: -1, alias: 'LUMO' }, { id: '3σg', b: -1 }, { id: '3σu', b: -1 },
      ],
      reorder: { ids: ['2σu', '1πu'], why: '扩展 Hückel 法把 2σu 排在 1πu 之上，教材的次序相反。' },
      note: 'CO₂ 有两对 σ 成键电子和两对 π 成键电子，平均到两根 C–O 键，每根键级为 2。HOMO（1πg）只在两个 O 上，C 位于节面。LUMO（2πu）主要在 C 上，所以亲核试剂进攻碳。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'polyatomic-mo',
  title: '多原子分子轨道（Molecular orbitals of H₂O, NH₃, BF₃ and CO₂）',
  viz: 'mo-diagram',
  data,
  defaults: { mol: 'H2O', mo: '2a1', k: 1, dq: 0, s: 1, iso: 0.18 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\hat P^{\Gamma}=\frac{d_\Gamma}{h}\sum_{R}\chi_\Gamma(R)^{*}\,\hat R`,
      note: '投影算符：把外围原子的轨道组合成具有对称性 Γ 的群轨道。h 是群的阶，d 是表示的维数。直线形分子用 D₂h 或 C₂v 子群代替无限群，这对 σ 和 π 轨道足够。',
    },
    {
      tex: String.raw`\langle\varphi_i\,|\,\hat H\,|\,\varphi_j\rangle=0\quad\text{当}\ \Gamma_i\neq\Gamma_j`,
      note: '对称性不同的轨道不混合，简并表示中不同的分量之间也不混合。所以可以按不可约表示一组一组地处理。',
    },
    {
      tex: String.raw`\begin{aligned}\Gamma_{\mathrm{H_2O}}&=A_1+B_1,&\Gamma_{\mathrm{NH_3}}&=A_1+E\\ \Gamma_\sigma(\mathrm{BF_3})&=A_1'+E',&\Gamma_{\pi\perp}(\mathrm{BF_3})&=A_2''+E''\end{aligned}`,
      note: '外围原子轨道的约化结果。H₂O、NH₃ 是氢的 1s；BF₃ 只列出指向 B 的 2p 和垂直于平面的 2p。',
    },
  ],
  conventions: [
    '坐标与 Miessler 相同：主轴为 z；H₂O 在 xz 平面内，所以面内组合是 b₁，垂直于平面的 2p(y) 是 b₂。有的教材（包括 Albright）把分子放在 yz 平面，b₁ 与 b₂ 互换。',
    '编号只数价层轨道。Miessler 的图把内层也计入，所以编号更大，例如它的 3a₁ 就是这里 H₂O 和 NH₃ 的 2a₁。',
    '轨道能量和 Slater 指数来自 Albright 一书的图表 2.9 和 1.3。',
    '能级图只表示高低次序，是定性示意。BF₃ 和 CO₂ 有几个靠得很近的能级按教材的次序作了对调，选中该分子时文字会说明。',
  ],
  steps: [
    { title: 'H₂O 的 2a₁', text: '默认轨道 2a₁ 在分子平面内，背向两个氢。它和垂直于平面的 1b₂ 是两对不等价的孤对电子。' },
    { title: 'H₂O 的 1b₁ 与 1b₂', text: '选择 1b₁：O 的 2p(x) 与两个符号相反的 H 1s 重叠成键。选择 1b₂：O 的 2p(y) 垂直于平面，与氢的重叠为零。' },
    { title: 'NH₃', text: '切换到 NH₃，选择 1e，再拖动“简并轨道中的第几个”：两个轨道能量相同，节面互相垂直。' },
    { title: 'BF₃ 的空轨道', text: '切换到 BF₃：默认显示 LUMO。再选择填满的 1a₂″ 对比，两者是同一组 π 作用的反键与成键部分。' },
    { title: 'BF₃ 的孤对电子', text: '选择 1a₂′ 和 1e″：B 的份额为 0，因为 B 没有这种对称性的价层轨道。' },
    { title: 'CO₂', text: '切换到 CO₂，依次看 1πu、1πg、2πu：C 的 2p 在成键轨道中占小份，在 1πg 中为 0，在反键的 2πu 中占大份。' },
    { title: '改变键长和电子数', text: '拉长键，成键与反键的间隔缩小，非键轨道几乎不动。增减电子，看它们进入或离开哪个轨道。' },
  ],
  crossLinks: ['organic/structure-bonding/hybrid-orbitals', 'inorganic/acid-base/lewis-adduct', 'inorganic/ligand-field/ligand-field-mo'],
  prerequisites: ['inorganic/symmetry/character-tables', 'inorganic/molecular-orbitals/heteronuclear-mo'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 5 章，5.4 Molecular Orbitals for Larger Molecules（图 5.25、5.28、5.30、5.32）',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 7 章，7.1 与 7.5（AH₂）；轨道参数见图表 1.3 与 2.9',
    'NIST Computational Chemistry Comparison and Benchmark Database, SRD 101（实验键长与键角）',
  ],
};

export default item;
