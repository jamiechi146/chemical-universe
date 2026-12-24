// IN-K37 晶格能与 Madelung 常数（知识页，可视化类型 lattice-sum）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { LatticeData } from '../../../knowledge/lattice.ts';

const BROWN = 'T. L. Brown 等，Chemistry: The Central Science，第 12 版，表 8.2';

const data: LatticeData = {
  salts: [
    {
      id: 'NaCl', label: 'NaCl（氯化钠型）', structure: 'nacl', ions: ['Na', 'Cl'], z: 1,
      r0: 279.8, r0Source: 'I. N. Levine, Physical Chemistry, 6th ed., 23.5 节（0 K 的 X 射线衍射值）',
      exp: 786, expSource: 'I. N. Levine, Physical Chemistry, 6th ed., 23.4–23.5 节（0 K，Born–Haber 循环）',
      note: 'r₀ = 279.8 pm 和实验值 −786 kJ·mol⁻¹ 都是 0 K 的数据（Levine）。n = 8.4 由 NaCl 的压缩系数推出。模型算得偏小，主要因为没有计入色散作用（约 21 kJ·mol⁻¹）。',
    },
    {
      id: 'MgO', label: 'MgO（氯化钠型，±2 价）', structure: 'nacl', ions: ['Mg', 'O'], z: 2,
      r0: 210.6, r0Source: 'R. W. G. Wyckoff, Crystal Structures, 2nd ed., vol. 1, 1963（COD 9008671，a = 4.2112 Å，r₀ = a/2）',
      exp: 3795, expSource: BROWN,
      note: '结构与 NaCl 相同，M 也相同，但电荷之积是 4 倍，距离又短，所以晶格能约为 NaCl 的 5 倍。表列值 −3795 kJ·mol⁻¹ 取自 Brown 表 8.2。O²⁻ 在气相中不能稳定存在，它的第二电子亲和能不能直接测量，所以这个值不是纯粹的实验结果。',
    },
    {
      id: 'CsCl', label: 'CsCl（氯化铯型）', structure: 'cscl', ions: ['Cs', 'Cl'], z: 1,
      r0: 356, r0Source: 'Miessler 第 5 版，7.1.2 节（CsCl 的离子间距）',
      exp: 657, expSource: BROWN,
      note: 'r₀ = 356 pm（Miessler），实验值 −657 kJ·mol⁻¹（Brown 表 8.2）。配位数从 6 升到 8，M 只从 1.748 增加到 1.763。CsCl 的晶格能比 NaCl 小，原因是 r₀ 更长。n 要取到 20 以上才能得到实验值，这不合理，说明模型缺了一部分吸引；Cs⁺ 和 Cl⁻ 都大而易极化，色散作用不能忽略。',
    },
    {
      id: 'ZnS', label: 'ZnS（闪锌矿型，±2 价）', structure: 'zns', ions: ['Zn', 'S'], z: 2,
      r0: 234.2, r0Source: 'B. J. Skinner, Am. Mineral. 1961, 46, 1399（a = 5.4093 Å，r₀ = √3a/4）',
      note: '所用教材没有给出 ZnS 的实验晶格能，这里不列。S²⁻ 的第二电子亲和能同样不能直接测量。ZnS 的键有明显的共价成分，按 ±2 的点电荷计算只是形式上的模型。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'lattice-energy',
  title: '晶格能与 Madelung 常数（Lattice energy and the Madelung constant）',
  viz: 'lattice-sum',
  data,
  defaults: { salt: 'NaCl', view: 'sum', method: 'blocks', N: 2, n: 8.4 },
  formulas: [
    {
      tex: String.raw`\begin{aligned}M&=-\sum_{j\neq 0}\frac{q_j/q_0}{r_j/r_0}\\ M(\mathrm{NaCl})&=6-\frac{12}{\sqrt2}+\frac{8}{\sqrt3}-\frac{6}{\sqrt4}+\cdots\end{aligned}`,
      note: 'Madelung 常数：一个参考离子与其他全部离子的静电作用，以最近的一对异号离子为单位。q₀ 是参考离子的电荷。适用于把离子看作点电荷、阴阳离子电荷数相同的 AB 型晶体。这个级数是条件收敛的，结果依赖求和的次序，按球层相加得不到确定的值。',
    },
    {
      tex: String.raw`\begin{aligned}M&=-\lim_{N\to\infty}\sum_{j\in\text{block }N}w_j\,\frac{q_j/q_0}{r_j/r_0}\\ w_j&=1,\ \tfrac12,\ \tfrac14,\ \tfrac18\end{aligned}`,
      note: 'Evjen 的做法：按立方块求和，内部、面、棱、角上的离子分别按 1、½、¼、⅛ 计入，每个方块都是中性的。条件是方块的表面不留下常数电势。NaCl 满足；CsCl 和 ZnS 要取平均才能消去它。',
    },
    {
      tex: String.raw`E_{\text{Coul}}=-\frac{N_A M\,|z_+z_-|\,e^2}{4\pi\varepsilon_0\,r_0}`,
      note: '一摩尔 AB 晶体的静电能。每一对离子的作用只算一次。',
    },
    {
      tex: String.raw`\begin{aligned}U(r)&=-\frac{N_A M|z_+z_-|e^2}{4\pi\varepsilon_0 r}+\frac{B}{r^{\,n}}\\ U(r_0)&=-\frac{N_A M|z_+z_-|e^2}{4\pi\varepsilon_0 r_0}\left(1-\frac1n\right)\end{aligned}`,
      note: 'Born–Landé 方程。排斥项写成 r 的负 n 次方是经验近似，B 由“r₀ 处能量最低”定出。忽略色散作用和零点能，严格说只对 0 K 成立。',
    },
  ],
  conventions: [
    'M 以最近的阴阳离子距离 r₀ 为单位，不含电荷，与 Miessler 表 7.2 相同。有的书以晶胞边长为单位，或把电荷并入 M，数值就不同。',
    '晶格能 U 指气态离子结合成一摩尔晶体的能量变化，是负值；把晶体拆成气态离子所需的能量取正值。',
    '数据表“晶格焓与水合焓”列的是由生成焓算出的实验值，是 298 K 的焓，取正值；它与这里用离子模型算出的能量含义不同，NaCl 相差几 kJ/mol，银盐相差大得多。',
    '能量单位 kJ·mol⁻¹，距离单位 pm。N_A·e²/(4πε₀) = 138935 kJ·pm·mol⁻¹（CODATA 常数）。',
    '虚线的准确值由 Ewald 求和算出，只用到晶体结构，不是抄来的数。',
    '图中的离子大小只是示意，没有按离子半径画。Born 指数 n 可以自由调节；只有 NaCl 的 8.4 有出处。',
  ],
  steps: [
    { title: '第一层吸引，第二层排斥', text: '把求和方式改成“球形”，步数从 1 开始增加。第 1 层是 6 个 Cl⁻，和是 6；第 2 层是 12 个 Na⁺，和变成 −2.49。每一层的离子越来越多，部分和一直大幅摆动，不会收敛。' },
    { title: '问题在于净电荷', text: '看结论中的净电荷：球形范围里阴阳离子数目不等，净电荷也在摆动。远处的一层虽然每个离子作用弱，但离子多，加起来的影响并不小。' },
    { title: '改用中性方块', text: '求和方式改回“中性方块”。面、棱、角上的离子由相邻的方块分享，图中颜色较淡。每个方块都是中性的，第 1、2、3 步依次得 1.456、1.752、1.747，很快趋于 1.7476。' },
    { title: 'CsCl：两个极限', text: '晶体换成 CsCl，部分和在两个值之间来回跳。N 为奇数时，方块的面上全是 Cl⁻；N 为偶数时全是 Cs⁺。两种表面使内部电势偏移相同的大小、相反的方向，相邻两步取平均就得到 1.7627。' },
    { title: 'ZnS：从两种离子看', text: '晶体换成 ZnS。以 Zn²⁺ 和以 S²⁻ 为参考的两列收敛到不同的值。表面使两处的电势移动同样多，而两种离子电荷相反，所以取平均后偏移消去，得 1.6381。晶体是中性的，它的总能量本来就不受这个常数影响。' },
    { title: '能量曲线与 Born 指数', text: '画面改成“能量曲线”。静电吸引把离子拉近，排斥只在很近时才显著，两者之和在 r₀ 处最低。调大 n，排斥变“硬”，它在 r₀ 处抵消的能量占静电能的 1/n，U 更负。' },
    { title: '与实验比较', text: 'NaCl 取 n = 8.4，算得约 −764 kJ·mol⁻¹，实验值 −786。MgO 的结构和 M 相同，电荷之积是 4 倍，能量约为 −4000。可见影响晶格能最大的是电荷，其次是距离，结构类型的影响很小。' },
  ],
  crossLinks: ['inorganic/solids/born-haber'],
  prerequisites: ['inorganic/solids/ionic-structures'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 7 章，7.2.1 Lattice Energy and the Madelung Constant（表 7.2）；7.1.2（CsCl 的离子间距）',
    'I. N. Levine, Physical Chemistry, 6th ed., McGraw-Hill, 2009：第 23 章，23.4、23.5（Born–Landé 方程，NaCl 的 r₀、n 与实验值）',
    'T. L. Brown, H. E. LeMay, B. E. Bursten, C. J. Murphy, P. M. Woodward, Chemistry: The Central Science, 12th ed., Pearson, 2012：第 8 章，表 8.2（MgO 与 CsCl 的晶格能）',
    'R. W. G. Wyckoff, Crystal Structures, 2nd ed., vol. 1, Interscience, 1963（MgO 的晶格常数，经 Crystallography Open Database 9008671）',
    'B. J. Skinner, Am. Mineral. 1961, 46, 1399（ZnS 的晶格常数）',
  ],
};

export default item;
