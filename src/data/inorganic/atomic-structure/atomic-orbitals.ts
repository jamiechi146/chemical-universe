// IN-K01 原子轨道：形状、节面与相位（知识页，可视化类型 atomic-orbital）
import type { Knowledge } from '../../../knowledge/types.ts';

const item: Knowledge = {
  kind: 'knowledge',
  id: 'atomic-orbitals',
  title: '原子轨道：形状、节面与相位（Atomic orbitals: shapes, nodes and phases）',
  viz: 'atomic-orbital',
  defaults: { n: 2, l: 1, m: 0, Z: 1, iso: 0.2, nodes: true },
  formulas: [
    {
      tex: String.raw`\hat H\psi=E\psi,\qquad \psi_{nlm}(r,\theta,\varphi)=R_{nl}(r)\,S_{lm}(\theta,\varphi)`,
      note: '适用于类氢原子（只有一个电子）：非相对论 Schrödinger 方程，原子核看作不动的点电荷。势能只与 r 有关，所以波函数可以分成径向和角度两部分。多电子原子只能近似使用。',
    },
    {
      tex: String.raw`R_{nl}(r)=N_{nl}\,e^{-\rho/2}\rho^{\,l}\,L^{(2l+1)}_{n-l-1}(\rho),\qquad \rho=\frac{2Zr}{na_0}`,
      note: 'L 是广义 Laguerre 多项式；归一化常数 N 使 r²R² 从 0 到无穷的积分等于 1。',
    },
    {
      tex: String.raw`P(r)=r^{2}R_{nl}(r)^{2}`,
      note: '径向分布函数：在半径 r 到 r + dr 的球壳内找到电子的概率为 P(r) dr。它要求角度部分已经归一化。',
    },
    {
      tex: String.raw`N_{\text{径向}}=n-l-1,\qquad N_{\text{角向}}=l,\qquad N_{\text{总}}=n-1`,
      note: '径向节面是球面（R = 0），角向节面是过原子核的平面或锥面（S = 0）。d(z²) 的锥面分上下两半，算作两个。',
    },
    {
      tex: String.raw`\langle r\rangle=\frac{a_0}{2Z}\left[3n^{2}-l(l+1)\right],\qquad E_n=-\frac{Z^{2}}{2n^{2}}\,E_\mathrm{h}`,
      note: '只对类氢原子成立：能量只与 n 有关，同一 n 的各轨道简并。Eₕ 为 Hartree 能量（27.211 eV）。',
    },
  ],
  conventions: [
    '使用实函数形式的轨道（实球谐函数）：m > 0 取 cos(mφ)，m < 0 取 sin(|m|φ)。它们由 +m 和 −m 的复函数线性组合得到，能量不变。',
    '缔合 Legendre 函数不含 Condon–Shortley 相位因子（−1 的 m 次方），所以 m = +1 对应 p(x)，m = −1 对应 p(y)，m = 0 对应 p(z)。改用其他约定时，部分轨道的整体符号会相反，形状和节面不变。',
    '长度以 Bohr 半径 a₀ 为单位，a₀ = 52.9 pm。',
    '等值面取网格上 |ψ| 最大值的一个比例（示意），不是包含固定概率的界面。',
  ],
  steps: [
    { title: 'p 轨道', text: '默认显示 2p(z)：上下两瓣，xy 平面是节面，那里 ψ = 0。把 m 改成 1 或 −1，得到 p(x) 和 p(y)，只有方向不同。' },
    { title: '相位', text: '蓝色表示 ψ > 0，橙色表示 ψ < 0，不是正负电荷。电子出现的概率由 ψ² 决定，与符号无关；但两个轨道重叠时，同号才能成键。' },
    { title: '角向节面', text: '把 n 设为 3，l 从 0 调到 2：过原子核的节面从 0 个增加到 2 个，所以 s 是球形，p 有两瓣，d 多为四瓣。d(z²)（m = 0）的节面是锥面，与 z 轴夹角 54.7°。' },
    { title: '径向节面', text: '把 l 设为 0，n 从 1 调到 3：1s、2s、3s 依次有 0、1、2 个球形节面。右栏的 R(r) 曲线在节面处过零。外层挡住了内层，把等值面调大可以看到里面。' },
    { title: '节面与能量', text: '节面总数是 n − 1，与 l 无关。类氢原子的能量也只由 n 决定：n 越大，节面越多，电子平均离核越远，能量越高。' },
    { title: '核电荷 Z', text: '把 Z 从 1 调到 6：形状和节面数不变，但尺寸按 1/Z 缩小。看右栏横轴的刻度。' },
  ],
  crossLinks: ['organic/structure-bonding/sigma-pi', 'inorganic/atomic-structure/radial-penetration'],
  prerequisites: [],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 2 章，2.2.2 Quantum Numbers and Atomic Wave Functions',
  ],
};

export default item;
