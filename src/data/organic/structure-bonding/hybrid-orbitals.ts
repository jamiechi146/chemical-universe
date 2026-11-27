// OG-K01 杂化轨道（sp、sp²、sp³）（知识页，可视化类型 hybrid-orbital）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { HybridData } from '../../../knowledge/hybrid.ts';

const data: HybridData = { kinds: ['sp3', 'sp2', 'sp'] };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'hybrid-orbitals',
  title: '杂化轨道（Hybrid orbitals: sp, sp², sp³）',
  viz: 'hybrid-orbital',
  data,
  defaults: { hyb: 'sp3', which: 1, p: true, iso: 0.25 },
  formulas: [
    {
      tex: String.raw`h=\frac{1}{\sqrt{1+\lambda^2}}\left(\phi_{2s}+\lambda\,\phi_{2p}\right),\qquad \lambda^2=3,\ 2,\ 1\ \ (sp^3,\ sp^2,\ sp)`,
      note: '杂化轨道是同一原子上 2s 和 2p 轨道的线性组合；φ_2p 是指向杂化轨道方向的 p 轨道。s 成分为 1/(1 + λ²)：sp³ 25 %，sp² 33.3 %，sp 50 %。',
    },
    {
      tex: String.raw`h_1=\tfrac12\left(\phi_{2s}+\phi_{2p_x}+\phi_{2p_y}+\phi_{2p_z}\right)`,
      note: 'sp³ 的一个例子，指向 (1, 1, 1) 方向。四个 sp³ 杂化轨道的系数矩阵是正交矩阵，所以它们彼此正交、各自归一。',
    },
    {
      tex: String.raw`1+\lambda^2\cos\theta=0\ \Rightarrow\ \theta=109.47^\circ,\ 120^\circ,\ 180^\circ`,
      note: '两个等价杂化轨道之间的夹角（Coulson）：由两个杂化轨道正交的条件推出，sp³、sp²、sp 依次为 109.47°、120°、180°。',
    },
  ],
  conventions: [
    '2s、2p 用类氢原子轨道，有效核电荷取碳的 Slater 值 Z = 3.25（6 − 2 × 0.85 − 3 × 0.35）；这是模型，不是精确的原子轨道。',
    '类氢 2s 函数在径向节面（r ≈ 0.62 a₀）以外为负，这里取 −ψ₂₀₀，使 2s 在成键区域为正；这样 s + λp 的大瓣指向 p 的正方向。符号约定只影响整体相位，不影响形状。',
    'p 轨道用实函数：p_x、p_y、p_z（不含 Condon–Shortley 相位）。z 轴朝上；sp² 的三个杂化轨道在 xy 平面内，sp 沿 x 轴。',
    '等值面取网格上 |ψ| 最大值的一个比例（示意）；蓝色 ψ > 0，橙色 ψ < 0；虚线为杂化轨道的方向。',
    '杂化是描述成键的一种模型（存在争议之处在于适用范围）：例如 CH₄ 的光电子能谱有两个电离能，对应离域的正则分子轨道，而不是四个等价的 sp³ 键轨道；两种描述给出相同的总电子密度，只是表示方法不同。',
  ],
  steps: [
    { title: 'sp³', text: '四个杂化轨道，各含 25 % s 成分，指向正四面体的四个顶点，两两夹角 109.47°，没有剩余的 p 轨道。甲烷、乙烷中的碳。' },
    { title: '一大一小两个瓣', text: '选单个杂化轨道：s 与 p 的正瓣同号相加、与负瓣异号相减，所以朝杂化方向的瓣大、反方向的瓣小。大瓣伸得更远，更利于与另一个原子的轨道重叠成 σ 键。' },
    { title: 'sp²', text: '三个杂化轨道在同一平面内，两两夹角 120°；剩下一个未杂化的 2p_z 垂直于这个平面（半透明显示），可以与相邻原子的 p 轨道肩并肩重叠成 π 键。乙烯、羰基碳、碳正离子。' },
    { title: 'sp', text: '两个杂化轨道沿同一直线、方向相反（180°），剩下 2p_y 和 2p_z 两个互相垂直的 p 轨道，可形成两个 π 键。乙炔、腈。' },
    { title: 's 成分的影响', text: 's 成分越高，电子越靠近原子核：sp 碳的 C–H 键更短，sp 碳比 sp³ 碳“更电负”，所以末端炔的 C–H 酸性明显强于烷烃（见“影响酸性的结构因素”）。' },
  ],
  crossLinks: ['organic/structure-bonding/sigma-pi', 'organic/acids-bases/pka-factors'],
  prerequisites: [],
  sources: [
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：分子结构与杂化相关章节（章节号待核实）',
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：成键模型相关章节（章节号待核实）',
    'J. C. Slater, Phys. Rev. 1930, 36, 57（有效核电荷的 Slater 规则）',
  ],
};

export default item;
