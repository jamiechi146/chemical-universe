// IN-K02 核外电子排布（知识页，可视化类型 electron-filling）
import type { Knowledge } from '../../../knowledge/types.ts';

const item: Knowledge = {
  kind: 'knowledge',
  id: 'electron-configuration',
  title: '核外电子排布（Electron configuration）',
  viz: 'electron-filling',
  defaults: { Z: 7, q: 0, k: 7, exc: true },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\begin{gathered}\text{先填 } n+l \text{ 较小的亚层}\\ n+l \text{ 相同时，先填 } n \text{ 较小的}\end{gathered}`,
      note: '构造原理的经验次序（Klechkowsky 规则）：1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d 6p 7s 5f 6d 7p。适用于中性原子的基态，有约二十个例外；不适用于阳离子。',
    },
    {
      tex: String.raw`(n,\,l,\,m_l,\,m_s)_i\neq(n,\,l,\,m_l,\,m_s)_j\qquad(i\neq j)`,
      note: 'Pauli 不相容原理：同一原子中没有两个电子的四个量子数完全相同。所以一个轨道最多容纳 2 个电子，而且自旋相反；一个亚层最多容纳 2(2l + 1) 个。',
    },
    {
      tex: String.raw`E=\Pi_c\,n_c+\Pi_e\,n_e,\qquad \Pi_c>0,\quad \Pi_e<0`,
      note: '同一亚层内比较不同排法时用：第一项是 Coulomb 排斥乘以成对电子的对数，第二项是交换作用乘以自旋平行的电子对数。只适用于能量相同的轨道。成对少、平行多的排法能量最低，这就是 Hund 规则。',
    },
  ],
  conventions: [
    '图中自下而上是填入的次序，不是能量标度，级间距离没有意义。3d 与 4s 的能量高低会随核电荷和电荷数改变。',
    '每个方框是一个轨道，箭头表示自旋。规定先放自旋向上的电子，方框从左到右对应 mₗ = +l 到 −l；换一种放法，能量相同。',
    '排布式按主量子数从小到大书写，例如 Fe 写作 [Ar] 3d⁶ 4s²。',
    '中性原子和气态阳离子的基态取自 NIST 原子光谱数据库；第 109 号以后没有数据，只给出规则的预测。',
    '负离子按规则填入，只表示排布。气态的 O²⁻、N³⁻ 等并不稳定，它们只存在于晶体中。',
  ],
  steps: [
    { title: '逐个填入', text: '默认元素是氮。按“清空”，再反复按“填入下一个电子”：电子先填 1s，再填 2s，最后填 2p。右栏给出每个电子的一组量子数。' },
    { title: 'Hund 规则', text: '看氮的三个 2p 电子：它们分占三个轨道，自旋平行。再把 Z 调到 8，氧的第四个 2p 电子只能成对，所以氧只有 2 个未成对电子。' },
    { title: '4s 先于 3d', text: '把 Z 从 18 调到 21：K 和 Ca 的电子进入 4s，到 Sc 才开始填 3d。因为 4s 的 n + l = 4，小于 3d 的 5。' },
    { title: '例外', text: '把 Z 调到 24（Cr）或 29（Cu）：虚框标出与预测不同的亚层。取消“采用实测排布”，可以对照规则的预测。Pd（46）最特别，5s 是空的。' },
    { title: '例外的原因（存在争议）', text: '传统说法是“半满和全满的亚层特别稳定”。另一种解释认为，关键是 (n−1)d 与 ns 的能量随核电荷变化而交叉，再加上电子成对的排斥能；它不需要假设半满有特别的稳定性。W 是 5d⁴ 6s²，不是 5d⁵ 6s¹，说明半满的说法不能处处成立。' },
    { title: '离子先失去 ns', text: '把 Z 设为 26，离子电荷调到 2，再调到 3：Fe²⁺ 是 [Ar] 3d⁶，Fe³⁺ 是 [Ar] 3d⁵。失去电子后有效核电荷增大，3d 比 4s 降得更多，所以剩下的电子留在 3d。' },
    { title: '规则也有失灵的时候', text: '把 Z 设为 28，电荷设为 1：气态 Ni⁺ 是 3d⁹，而不是 3d⁸ 4s¹。这类例外多出现在 +1 价和镧系、锕系的低价离子；常见的 d 区 +2、+3 价离子没有 s 电子。' },
  ],
  crossLinks: ['inorganic/atomic-structure/effective-charge', 'inorganic/atomic-structure/periodic-trends'],
  prerequisites: ['inorganic/atomic-structure/atomic-orbitals'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 2 章，2.2.3 The Aufbau Principle、2.2.4 Shielding',
    'NIST Atomic Spectra Database, Ground States and Ionization Energies（中性原子见站内数据表“元素周期表”；+1 到 +4 价离子读取于 2026-12-23）',
  ],
};

export default item;
