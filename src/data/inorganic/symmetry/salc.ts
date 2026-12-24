// IN-K13 投影算符与对称性匹配线性组合（知识页，可视化类型 character-table 的 salc 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { CharData } from '../../../knowledge/chartable.ts';

const data: CharData = {
  mode: 'salc',
  molecules: [
    { mol: 'nh3', bases: ['s'] },
    { mol: 'h2o', bases: ['s'] },
    { mol: 'bf3', bases: ['s', 'pz', 'pt'] },
    { mol: 'xef4', bases: ['s', 'pz', 'pt'] },
    { mol: 'ch4', bases: ['s'] },
    { mol: 'sf6', bases: ['s', 'pi'] },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'salc',
  title: '投影算符与对称性匹配线性组合（Projection operators and SALCs）',
  viz: 'character-table',
  data,
  defaults: { mol: 'nh3', basis: 's', irrep: 'E', step: 4, pick: 1, ao: 'p_{x}' },
  formulas: [
    {
      tex: String.raw`\hat P^{(i)}=\frac{l_i}{h}\sum_{R}\chi_i(R)^{*}\,\hat R`,
      note: '特征标投影算符。它作用在任意函数上，只留下属于第 i 个不可约表示的部分。对一维表示直接给出 SALC；对 E、T，每次只得到子空间中的一个函数，要换一个起点再做一次。',
    },
    {
      tex: String.raw`\hat P^{(i)}_{mm'}=\frac{l_i}{h}\sum_{R}D^{(i)}_{mm'}(R)^{*}\,\hat R`,
      note: '完整的投影算符，要用不可约表示的矩阵，不只是特征标。它能把简并的伙伴函数逐个分开，得到的组合按 D 变换。本页归一化后的组合用它算出。',
    },
    {
      tex: String.raw`\psi=N\sum_k c_k\varphi_k,\qquad N=\Bigl(\sum_k c_k^{2}\Bigr)^{-1/2}`,
      note: '归一化系数。这里忽略不同原子上函数的重叠，即假定 ⟨φⱼ|φₖ⟩ = δⱼₖ。计入重叠时 N 会改变，但系数之比和对称性不变。',
    },
    {
      tex: String.raw`\hat P^{(E)}\varphi_1\;\propto\;2\varphi_1-\varphi_2-\varphi_3`,
      note: 'C₃ᵥ 中三个等价函数的例子：E 的贡献是 2φ₁，两个 C₃ 各给出 −1 倍的 φ₂、φ₃，三个 σᵥ 的特征标是 0。归一化后是 (1/√6)(2φ₁ − φ₂ − φ₃)。',
    },
  ],
  conventions: [
    '起点总是 φ₁。表中每一行是一类操作：先把这一类的全部操作作用在 φ₁ 上，加起来，再乘特征标 χ。最后的 Σ 没有乘 lᵢ/h。',
    '坐标轴与特征标表条目相同：主轴是 z，σᵥ 包含 x。',
    '外围原子的 σ 函数画成球，既代表 s 轨道，也代表指向中心的杂化轨道，两者的对称性相同。p 轨道画成一对瓣，编号写在 + 瓣一侧。',
    '颜色表示系数的符号，大小表示系数的绝对值，只作定性示意。整个组合乘以 −1 还是同一个轨道。',
    '中心原子轨道的正负由程序选定，使它与所选组合同相重叠。XeF₄、SF₆ 在这里只用来代表平面四方形和八面体的配体，不讨论 d 轨道实际参与成键的程度。',
  ],
  steps: [
    { title: '累加', text: '选 NH₃ 和 A₁，把“累加到第几类”从 1 拖到 3。每加一类操作，多出几份 φ。A₁ 的特征标全是 1，三个 H 最后系数相等。' },
    { title: 'E 表示', text: '换成 E。σᵥ 的特征标是 0，不起作用；C₃ 的是 −1，给出 −φ₂ − φ₃。累加的结果是 2φ₁ − φ₂ − φ₃。' },
    { title: '第二个伙伴', text: '拖到最后一步，再把组合切到第 2 个：φ₂ − φ₃。它与第 1 个正交，能量相同。单靠特征标得不到它，要用完整的投影算符，或者换起点再正交化。' },
    { title: '投影为零', text: '选 A₂。C₃ 和 σᵥ 的贡献恰好抵消，结果是 0。这说明三个 H 1s 组成不了 A₂ 的组合，与约化结果 A₁ + E 一致。' },
    { title: '和中心原子匹配', text: '回到 E，在“中心原子轨道”中选 p_x。它与第 1 个组合的 + 对 +、− 对 −，处处同相，重叠不为零。换成别的对称性，正负两半的重叠会抵消。' },
    { title: '没有伙伴的组合', text: '选 BF₃、沿 z 的 p 轨道：A₂″ 能与中心的 p_z 组成 π 键。E″ 只能找 d 轨道，而 B 没有可用的 d 轨道，所以这两个组合基本是非键的。' },
    { title: '八面体配合物', text: '选 SF₆ 的骨架当作 ML₆。σ 函数给出 A₁g + E_g + T₁u，分别对应金属的 s、d（z²、x²−y²）和 p。换成垂直于键的 p 轨道，出现 T₂g，它与 d_xy、d_xz、d_yz 形成 π 键。' },
  ],
  crossLinks: ['inorganic/molecular-orbitals/polyatomic-mo'],
  prerequisites: ['inorganic/symmetry/character-tables'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 5 章，5.4.4 NH₃，5.4.5 CO₂ Revisited with Projection Operators，5.4.6 BF₃',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 4 章，4.5 Symmetry-Adapted Wavefunctions',
  ],
};

export default item;
