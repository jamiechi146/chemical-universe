// IN-K63 多电子原子的微态与谱项（知识页，可视化类型 microstate-table）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { MicrostateData } from '../../../knowledge/microstates.ts';

const data: MicrostateData = {
  configs: [[1, 2], [1, 3], [1, 4], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [2, 6], [2, 7], [2, 8], [2, 9]],
  ratio: 4.5,
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'term-symbols',
  title: '多电子原子的微态与谱项（Microstates and term symbols of multielectron atoms）',
  viz: 'microstate-table',
  data,
  defaults: { cfg: 'p2', k: 1, ML: 0, MS: 0, layer: true },
  formulas: [
    {
      tex: String.raw`N=\binom{2(2l+1)}{n}=\frac{[2(2l+1)]!}{n!\,[2(2l+1)-n]!}`,
      note: '同一亚层里 n 个电子的微态数，2(2l+1) 是自旋轨道的个数。适用于等价电子（n、l 都相同）；它已经包含了 Pauli 原理和电子不可区分。p² 有 15 个，d² 有 45 个。',
    },
    {
      tex: String.raw`M_L=\sum_i m_{l,i},\qquad M_S=\sum_i m_{s,i}`,
      note: '每个微态都有确定的 M_L 和 M_S。填满的亚层对两者的贡献都是零，可以不计。',
    },
    {
      tex: String.raw`{}^{2S+1}L:\quad M_L=-L,\dots,L,\quad M_S=-S,\dots,S,\quad (2L+1)(2S+1)\ \text{个微态}`,
      note: '一个谱项在表里占一个矩形，每格一个微态。L = 0, 1, 2, 3, 4, 5, 6 依次写作 S、P、D、F、G、H、I。适用于 LS 耦合（Russell–Saunders 耦合），即自旋轨道耦合远小于电子排斥的情形，对第一过渡系较好，对重元素较差。',
    },
    {
      tex: String.raw`\Psi(L,S,M_L,M_S)=\sum_k c_k\,\Phi_k,\qquad \sum_k c_k^2=1`,
      note: '谱项的波函数是同一格里各微态（Slater 行列式 Φ）的线性组合。系数由电子排斥、L² 和 S² 的共同本征矢求出，不是人为指定的。',
    },
  ],
  conventions: [
    '微态写成 m_l 加上标：2⁺ 表示 m_l = 2、m_s = +1/2，1⁻ 表示 m_l = 1、m_s = −1/2。轨道用复函数形式，这样 m_l 才有确定的值。',
    'd 亚层的能量用 Racah 参数 B、C 表示，取 C/B = 4.5，并略去对同一组态的所有谱项都相同的 A·n(n−1)/2。p 亚层以 F₂ = F²/25 为单位，略去相同的 F⁰ 部分。因此 d² 的 ³F 是 −8B，³P 是 +7B，相差 15B。',
    'C/B 影响不同自旋的谱项之间的距离，不影响谱项的个数，也不影响 ³F 与 ³P 的间距。',
    '计算只取这一个组态，不含自旋轨道耦合，所以没有 J 的分裂，也没有与其他组态的混合。',
    '系数的整体正负号没有物理意义；各微态的相对符号取决于自旋轨道的排列次序，这里按 m_l 从大到小、先自旋向上再自旋向下排列。',
    '同一组态中重复出现的谱项加编号，例如 d³ 的两个 ²D 写作 ²D(1)、²D(2)。编号按能量从低到高。',
  ],
  steps: [
    { title: '数微态', text: '默认是 p²：15 个微态按 M_L（行）和 M_S（列）排好。没有两个电子占同一个自旋轨道，所以 M_L = 2 的那一行只有一个微态 1⁺ 1⁻。' },
    { title: '取出第一个谱项', text: '看最上面一行：M_L 最大是 2，只在 M_S = 0 出现，所以必有 L = 2、S = 0，即 ¹D。红色的 5 格就是它，每格取走一个。' },
    { title: '一步一步取完', text: '把“第几步取出的谱项”改成 2 和 3：剩下的先给出 ³P（9 个），最后一个是 ¹S。5 + 9 + 1 = 15，正好取完。点右栏表格里的谱项也可以。' },
    { title: '着色只是计数', text: '一格里有几个微态时，不能说“这个微态属于 ³P”。看右栏下方的系数：p² 中间那一格，¹S 的波函数由三个微态组合而成，权重各为 1/3。单个微态一般不是能量本征态。' },
    { title: '换成 d²', text: '选 d²：45 个微态归并成 ¹G、³F、¹D、³P、¹S。Hund 规则先比 S，再比 L，所以基态是 ³F。' },
    { title: '空穴与电子等价', text: '依次看 d² 和 d⁸、d³ 和 d⁷：谱项完全相同，间距也相同。原因是 10 − n 个电子等价于 n 个空穴，空穴之间的排斥与电子之间的排斥形式相同。' },
    { title: 'Hund 规则的边界', text: '选 d³，看能量一列：基态 ⁴F 用 Hund 规则判断没有问题，但激发谱项的次序不能用它推，例如 ²H 的 L 最大，却不是最低的二重态。' },
  ],
  crossLinks: ['inorganic/electronic-spectra/orgel', 'inorganic/electronic-spectra/tanabe-sugano', 'inorganic/electronic-spectra/selection-rules'],
  prerequisites: ['inorganic/atomic-structure/electron-configuration'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 11 章，11.2 Quantum Numbers of Multielectron Atoms（表 11.2、11.4）；11.3 的表 11.5；11.3.3 Tanabe–Sugano Diagrams（³F 与 ³P 相差 15B）',
  ],
};

export default item;
