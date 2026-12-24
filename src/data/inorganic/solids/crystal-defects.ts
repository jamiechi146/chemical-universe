// IN-K40 晶体缺陷与非整比化合物（知识页，可视化类型 crystal-cell 的 defect 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { DefectData } from '../../../knowledge/crystal.ts';

const data: DefectData = {
  mode: 'defect',
  kinds: {
    none: { label: '完整晶体 NaCl', note: '真实的晶体总有缺陷，这只是比较的起点。', source: '晶格常数：D. Walker et al., Am. Mineral. 2004, 89, 204（COD 9003308）' },
    schottky: { label: 'Schottky 缺陷（NaCl）', note: '阳离子空位和阴离子空位成对出现，所以晶体不带电，密度变小。碱金属卤化物是典型例子。', source: 'H. Rickert, Beispiele für die Fehlordnung in festen Stoffen, 1973（摘要）；空位自由能：S. K. Wonnell, L. M. Slifkin, Radiat. Eff. Defects Solids 1991, 119–121, 135, doi:10.1080/10420159108224867（摘要）' },
    frenkel: { label: 'Frenkel 缺陷（AgCl）', note: 'Ag⁺ 离开原位，挤进空隙，原子一个不少，所以密度基本不变。这里把 Ag⁺ 画在四面体空隙的中心；计算研究认为，两个 Ag⁺ 分占一个位置的“分裂间隙”更稳定。', source: 'J. Corish, J. Chem. Soc., Faraday Trans. 2 1989, 85, 437, doi:10.1039/F29898500437；D. J. Wilson, A. A. Sokol, S. A. French, J. Phys.: Condens. Matter 2004（均读摘要）' },
    antifrenkel: { label: '阴离子 Frenkel 缺陷（CaF₂）', note: 'F⁻ 离开原位，进入空着的立方体中心。萤石中一半的 F⁻ 立方体没有 Ca²⁺，正好容纳它。', source: 'K.-D. Li, H. Y. Xiao, L. M. Wang, Nucl. Instrum. Methods Phys. Res. B 2008（摘要）' },
    fcentre: { label: 'F 中心（NaCl）', note: 'Cl⁻ 离开后，空位里留下一个电子。这个电子能吸收可见光，使无色晶体带颜色。把晶体放在碱金属蒸气中加热就能产生。', source: 'H. Seidel, Ber. Bunsenges. Phys. Chem. 1971, 75, 618, doi:10.1002/bbpc.19710750704（摘要）' },
    impurity: { label: '杂质取代（NaCl 中掺 Ca²⁺）', note: '一个 Ca²⁺ 顶替一个 Na⁺ 后多出一个正电荷，所以还要再空出一个 Na⁺ 的位置。', source: 'Miessler 5e，7.1.3 与 7.6（取代与电荷平衡的一般原则；NaCl 掺 Ca²⁺ 只是示例）' },
    'fe-vacancy': { label: '非整比 Fe₁₋ₓO：简单空位', note: '每空出一个 Fe²⁺ 的位置，就有两个 Fe²⁺ 变成 Fe³⁺，电荷仍然平衡。Fe³⁺ 的位置只是示意。', source: '晶格常数：R. W. G. Wyckoff, Crystal Structures, 1963（COD 9008636）；C. R. A. Catlow, B. E. F. Fender, J. Phys. C 1975, 8, 3267, doi:10.1088/0022-3719/8/20/005（摘要）' },
    'fe-cluster': { label: '非整比 Fe₁₋ₓO：4:1 缺陷簇', note: '空位不是随机分布的：4 个空位围住 1 个进入四面体空隙的 Fe³⁺，这样比分散的空位更稳定。', source: 'C. R. A. Catlow, B. E. F. Fender, J. Phys. C 1975, 8, 3267, doi:10.1088/0022-3719/8/20/005；M. R. Press, D. E. Ellis, Phys. Rev. B 1987（均读摘要）' },
  },
  // free energy of one cation vacancy in NaCl: h − s·k_B·T; both vacancies of the pair cost almost the same energy
  schottky: { h: 1.24, s: 6.53, Tmax: 1074, source: 'S. K. Wonnell, L. M. Slifkin, Radiat. Eff. Defects Solids 1991, 119–121, 135（摘要：(1.24 ± 0.12) eV − (6.53 ± 1.4) kT）；熔点 1074 K：Brown 12e' },
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'crystal-defects',
  title: '晶体缺陷与非整比化合物（Crystal defects and nonstoichiometric compounds）',
  viz: 'crystal-cell',
  data,
  defaults: { kind: 'schottky', n: 1, style: 'ball', T: 1074 },
  formulas: [
    {
      tex: String.raw`\frac{n}{N}\approx e^{-\Delta G_{\mathrm S}/2k_{\mathrm B}T}=e^{\Delta S_{\mathrm S}/2k_{\mathrm B}}\,e^{-\Delta H_{\mathrm S}/2k_{\mathrm B}T}`,
      note: '热平衡时 Schottky 缺陷的比例。ΔG_S 是生成一对空位的自由能，除以 2 是因为两种空位的浓度相等，乘积固定。适用于很纯、缺陷很少、互不影响的晶体。',
    },
    {
      tex: String.raw`\mathrm{Fe}_{1-x}\mathrm O=\mathrm{Fe^{2+}_{1-3x}\,Fe^{3+}_{2x}\,O}`,
      note: '由电荷平衡得到：每个空位配两个 Fe³⁺。x 是 Fe 总数的缺额；有四面体位置的 Fe³⁺ 时，x 用空位数减去间隙离子数来算，式子仍然成立。',
    },
    {
      tex: String.raw`\frac{\rho}{\rho_0}=\frac{m}{m_0}`,
      note: '缺陷晶体与完整晶体的密度比，假设晶胞大小不变。实际上晶格常数也会略有变化。',
    },
  ],
  conventions: [
    '画面是 2 × 2 × 2 个晶胞的一块，含整数个化学式单位，本身不带电。小方框是空位：深青色是阳离子空位，红色是阴离子空位。',
    '缺陷的浓度为了看清楚而大大提高了。Miessler 给出的量级是，即使接近熔点，空位也只有约万分之一。',
    '缺陷周围的离子实际上会移动一点，这里没有画出。缺陷的位置由程序固定选取，只是示意。',
    '空位比例用一种阳离子空位的自由能 1.24 eV − 6.53 k_BT 估算，并假设两种空位相同。这组数值的误差较大，结果只看数量级。',
  ],
  steps: [
    { title: 'Schottky 缺陷', text: '默认画面：一对空位，一个 Na⁺ 和一个 Cl⁻。增加缺陷数目，看密度下降，总电荷始终是 0。' },
    { title: '温度的作用', text: '拖动温度：越热，平衡时的空位越多。空位虽然要花能量，但使熵增加，所以温度高于 0 K 的晶体都不会完美。' },
    { title: 'Frenkel 缺陷', text: '选 AgCl 的 Frenkel 缺陷：Ag⁺ 进入黄色四面体标出的空隙，密度不变。CaF₂ 则是 F⁻ 移动，进入空着的立方体。' },
    { title: 'F 中心', text: '选 F 中心：蓝色的球表示留在空位里的电子。晶体中 Na 比 Cl 稍多，但仍不带电。' },
    { title: '杂质带来空位', text: '选掺 Ca²⁺ 的 NaCl：一个 Ca²⁺ 配一个阳离子空位。这种空位的数目由杂质决定，与温度无关。' },
    { title: '非整比的 FeO', text: '选 Fe₁₋ₓO 的简单空位，增加数目：组成从 Fe₀.₉₆₉O 变到 Fe₀.₈₇₅O，深色的 Fe³⁺ 随之增多。这类组成可变的化合物叫非整比化合物。' },
    { title: '空位聚在一起', text: '选 4:1 缺陷簇：4 个空位围着一个四面体中的 Fe³⁺。这一小块像 Fe₃O₄ 的结构，说明非整比不只是随机少了几个原子。' },
  ],
  crossLinks: ['inorganic/solids/complex-structures', 'inorganic/solids/lattice-energy'],
  prerequisites: ['inorganic/solids/ionic-structures'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 7 章，7.6 Imperfections in Solids、7.1.3（没有使用 Schottky、Frenkel 这两个名称）',
    'T. L. Brown et al., Chemistry: The Central Science, 12th ed., Pearson, 2012：第 11 章，11.1（NaCl 熔点 1074 K）',
    '各类缺陷的文献见右侧“数据来源”；除教材外，都只读到摘要（待核实）',
  ],
};

export default item;
