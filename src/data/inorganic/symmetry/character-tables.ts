// IN-K11 群表示与特征标表（知识页，可视化类型 character-table 的 reduce 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { CharData } from '../../../knowledge/chartable.ts';

const data: CharData = {
  mode: 'reduce',
  molecules: [
    { mol: 'nh3', bases: ['s', 'xyz', 'd', 'all'] },
    { mol: 'h2o', bases: ['xyz', 's', 'd', 'all'] },
    { mol: 't12c2h2cl2', bases: ['sH', 'xyz', 'all'] },
    { mol: 'bf3', bases: ['s', 'pz', 'pt', 'xyz', 'd', 'all'] },
    { mol: 'xef4', bases: ['s', 'pz', 'pt', 'xyz', 'd', 'all'] },
    { mol: 'ch4', bases: ['s', 'xyz', 'd', 'all'] },
    { mol: 'sf6', bases: ['s', 'pi', 'xyz', 'd', 'all'] },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'character-tables',
  title: '群表示与特征标表（Representations and character tables）',
  viz: 'character-table',
  data,
  defaults: { mol: 'nh3', basis: 's', cls: 3, irrep: 3 },
  formulas: [
    {
      tex: String.raw`\hat R\,f_n=\sum_k D_{kn}(R)\,f_k,\qquad \chi(R)=\sum_n D_{nn}(R)`,
      note: '一组函数在操作 R 下只在彼此之间变换时，每个操作对应一个矩阵 D(R)。全部矩阵合起来就是群的一个表示（representation）。对角元之和 χ 叫特征标（character）。同一类操作的 χ 相同，换一组等价的函数 χ 也不变。',
    },
    {
      tex: String.raw`\sum_{R} D^{(i)}_{mn}(R)^{*}\,D^{(j)}_{m'n'}(R)=\frac{h}{l_i}\,\delta_{ij}\,\delta_{mm'}\,\delta_{nn'}`,
      note: '广义正交定理（great orthogonality theorem）。对有限群的不可约酉表示成立；h 是群的阶，lᵢ 是表示的维数。本页的矩阵都是实正交矩阵，复共轭可以略去。',
    },
    {
      tex: String.raw`\frac1h\sum_{c} g_c\,\chi_i(c)^{*}\chi_j(c)=\delta_{ij},\qquad \sum_i l_i^{2}=h`,
      note: '上式取 m = n、m′ = n′ 再求和，就得到特征标的正交关系。g_c 是一类中的操作个数。由此还能推出：不可约表示的个数等于类的个数。',
    },
    {
      tex: String.raw`n_i=\frac1h\sum_{c} g_c\,\chi(c)\,\chi_i(c)^{*}`,
      note: '约化公式：可约表示 Γ 中含有第 i 个不可约表示的次数。只对有限群能直接用。结果必须是非负整数，否则特征标一定写错了。',
    },
  ],
  conventions: [
    '主轴取 z。σᵥ 平面包含 x 轴；C₂ᵥ 的分子平面是 xz，与 Miessler 一致。改用 yz 作分子平面时，B₁ 与 B₂ 互换。',
    'D₄ₕ 中，C₂′ 沿 x、y 轴经过 F 原子，C₂″ 在两轴之间；反过来取时，B₁ 与 B₂ 互换。',
    '符号按 Mulliken 的习惯：A、B 是一维，E 是二维，T 是三维；下标 g、u 表示对反演对称、反对称；′、″ 表示对 σₕ 对称、反对称。',
    '表中的特征标不是抄来的：程序让每个操作的矩阵作用在一组具体的多项式上，再取迹。校验时与教材的特征标表比较。',
    '图中画出所选那一类的一个操作：虚线是轴，浅色平面是镜面。函数的颜色表示它对 χ 的贡献。',
    'C₃ 和 C₄ 这类群有一对复的一维表示，本页的七个群没有这种情况。',
  ],
  steps: [
    { title: '从函数到矩阵', text: '默认是 NH₃ 的三个 H 1s，记作 φ₁、φ₂、φ₃。选第 2 类 C₃：三个函数轮换位置，右栏矩阵的对角线全是 0，所以 χ = 0。' },
    { title: '特征标怎样数', text: '选第 3 类 σᵥ：平面经过 φ₁，它不动，记 1；另外两个互换，记 0，χ = 1。把基函数换成 3N，规则相同：换了位置的原子一律记 0，只需看不动的原子。' },
    { title: '不可约表示从哪里来', text: '把基函数换成 x、y、z。C₃ 转动时 z 不变，x 和 y 互相混合，没有办法拆开，于是得到一维的 A₁（z）和二维的 E（x, y）。右侧“所属函数”一列就是这样来的。' },
    { title: '约化', text: '拖动“不可约表示”，看约化公式的每一项。三个 H 1s 的 Γ = 3、0、1，得到 A₁ + E，没有 A₂。维数 1 + 2 = 3，与函数个数相同。' },
    { title: 'p 轨道要看方向', text: '换到 BF₃，比较 F 的 σ 函数和沿 z 的 p 轨道。后者在 σₕ 下反号，图中变成红色，χ = −3，约化结果从 A₁′ + E′ 变成 A₂″ + E″。' },
    { title: 'd 轨道的分裂', text: '选 SF₆ 和“中心原子的五个 d”，得到 E_g + T₂g；选 CH₄，得到 E + T₂；选 XeF₄，分成四组。对称性只告诉我们分成几组，谁高谁低要靠配体场的计算。' },
    { title: '大群也一样', text: 'Oₕ 有 48 个操作，但只分成 10 类，所以约化公式只有 10 项。每一项都要乘上类中的操作个数，漏乘是最常见的错误。' },
  ],
  crossLinks: ['inorganic/symmetry/salc', 'inorganic/symmetry/vibrational-symmetry'],
  prerequisites: ['inorganic/symmetry/point-groups'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 4 章，4.3 Properties and Representations of Groups（表 4.7），4.4.2 Molecular Vibrations；附录 C',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 4 章，4.3 Representations of Groups，4.4 Symmetry Properties of Orbitals',
  ],
};

export default item;
