// IN-K08 键的极性与分子的极性（知识页，可视化类型 molecule-3d 的 dipoles 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { DipoleData } from '../../../knowledge/dipole.ts';

const MI = 'Miessler 3.3 节';
const data: DipoleData = {
  mode: 'dipoles',
  molecules: [
    { id: 'hcl', mu: 1.08, source: '实测偶极矩：Brown 表 8.3' },
    { id: 'co2' },
    { id: 'so2', mu: 1.63, source: `实测偶极矩：${MI}`, note: 'S 上的孤对也有贡献，本图没有计入。总偶极矩的方向，教材的说法与只看电负性的结果相反，待核实。' },
    { id: 'h2o', mu: 1.85, source: `实测偶极矩：${MI}`, lone: 2 },
    { id: 'nh3', mu: 1.47, source: `实测偶极矩：${MI}`, lone: 1 },
    { id: 'nf3', mu: 0.23, source: `实测偶极矩：${MI}`, lone: 1 },
    { id: 'bf3' },
    { id: 'ch3cl', mu: 1.9, source: '实测偶极矩：Miessler 表 3.8' },
    { id: 'ch2cl2', mu: 1.6, source: '实测偶极矩：Miessler 表 3.8' },
    { id: 'chcl3', mu: 1.04, source: '实测偶极矩：Miessler 表 3.8' },
    { id: 'ccl4' },
    { id: 'c12c2h2cl2' },
    { id: 't12c2h2cl2' },
    { id: 'pcl5' },
    { id: 'sf6' },
    { id: 'xef4', lone: 2 },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'bond-dipoles',
  title: '键的极性与分子的极性（Bond polarity and molecular polarity）',
  viz: 'molecule-3d',
  data,
  defaults: { mol: 'h2o', bonds: true, total: true, chain: false, lp: 0 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\mu=Q\,r,\qquad 1\ \mathrm{D}=3.33564\times10^{-30}\ \mathrm{C\,m}`,
      note: '偶极矩（dipole moment）的定义：正、负电荷中心各带 +Q 和 −Q，相距 r。适用于总电荷为零的分子；离子的偶极矩与原点的选取有关。',
    },
    {
      tex: String.raw`\vec\mu\approx\sum_i\vec\mu_i(\text{键})+\sum_j\vec\mu_j(\text{孤对})`,
      note: '近似：把分子的偶极矩拆成各键和各孤对的贡献，再按矢量相加。它适合判断是否为零和大致方向，不适合算准确数值，因为同一种键在不同分子中的偶极并不相同。',
    },
    {
      tex: String.raw`\hat R\,\vec\mu=\vec\mu\quad(\text{对每个对称操作 }\hat R)`,
      note: '对称操作不改变分子，所以也不能改变它的偶极矩。只有点群为 C₁、Cₛ、Cₙ、Cₙᵥ（含 C∞ᵥ）的分子才可能有偶极矩。这是严格的结论，不依赖上面的近似。',
    },
  ],
  conventions: [
    '箭头从正端指向负端，这是化学教材常用的画法。物理学中偶极矩矢量的方向正好相反，从负电荷指向正电荷。',
    '键的箭头长度取电负性差，是示意，不是以 D 为单位的键矩。电负性用 Mann–Meek–Allen 的数值（Miessler 表 3.5），与常见的 Pauling 值略有不同。',
    '孤对的贡献没有可靠的单独数值，用滑块表示，只看它与键的矢量和同向还是反向。外围原子上的孤对没有画。',
    '点群由程序从坐标求出，用来判断偶极矩是否必须为零。',
  ],
  steps: [
    { title: '两根键，不抵消', text: '默认是 H₂O。两根 O–H 键的箭头都指向 O，分子是弯的，矢量和不为零。打开“首尾相接”，看两个箭头加起来等于红色箭头。' },
    { title: 'CO₂ 为什么没有极性', text: '切换到 CO₂。C=O 键有极性，但两个箭头大小相等、方向相反，和为零。SO₂ 的键也有极性，因为分子弯曲，抵消不掉，实测 1.63 D。' },
    { title: 'NH₃ 与 NF₃', text: '只看键时，NF₃ 的矢量和比 NH₃ 还大，与实测（0.23 D 和 1.47 D）相反。把“孤对的贡献”慢慢调大：NH₃ 的孤对与键同向，总和变大；NF₃ 的孤对与键反向，几乎抵消。' },
    { title: '取代与对称性', text: '依次选 CH₃Cl、CH₂Cl₂、CHCl₃、CCl₄。每根 C–Cl 键都有极性，只有 CCl₄ 的四个箭头完全抵消。箭头模型给出 CH₃Cl 与 CHCl₃ 一样大，实测是 1.90 D 和 1.04 D：键的偶极不是固定不变的。' },
    { title: '顺式与反式', text: '比较顺式和反式的 CHCl=CHCl。反式有对称中心，矢量和为零；顺式的两根 C–Cl 键在同一侧，有偶极矩。' },
    { title: '高对称的分子', text: 'BF₃、PCl₅、SF₆、XeF₄ 的键都是极性键，矢量和却都是零。XeF₄ 有两对孤对，它们在平面两侧，也互相抵消。' },
  ],
  crossLinks: ['organic/acids-bases/pka-factors'],
  prerequisites: ['inorganic/molecular-shape/vsepr', 'inorganic/atomic-structure/periodic-trends'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 3 章，3.3 Molecular Polarity（表 3.8、图 3.24）；表 3.5（电负性）',
    'T. L. Brown, H. E. LeMay, B. E. Bursten, C. J. Murphy, P. M. Woodward, Chemistry: The Central Science, 12th ed., Pearson, 2012：8.4 Bond Polarity and Electronegativity，9.3 Molecular Shape and Molecular Polarity',
  ],
};

export default item;
