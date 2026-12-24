// IN-K14 直积与光谱选律（知识页，可视化类型 character-table 的 product 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { CharData } from '../../../knowledge/chartable.ts';

const data: CharData = { mode: 'product', molecules: ['sf6', 'ch4', 'xef4', 'bf3', 'nh3', 'h2o', 't12c2h2cl2'] };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'direct-product',
  title: '直积与光谱选律（Direct products and selection rules）',
  viz: 'character-table',
  data,
  defaults: { mol: 'sf6', gi: 'T_{2g}', op: 'mu', gf: 'E_{g}', vib: 'none' },
  formulas: [
    {
      tex: String.raw`\chi_{i\times j}(R)=\chi_i(R)\,\chi_j(R)`,
      note: '直积（direct product）：fᵢ 与 fⱼ 的全部乘积组成的表示，特征标逐类相乘。结果一般可约，用约化公式拆开。两个函数属于同一组简并函数、并且要考虑交换时，应改用对称或反对称直积。',
    },
    {
      tex: String.raw`\int \psi_f^{*}\,\hat\mu\,\psi_i\,d\tau\neq0\;\Rightarrow\;\Gamma_f\times\Gamma_\mu\times\Gamma_i\supset\Gamma_1`,
      note: '积分是一个数，任何对称操作都不能改变它，所以只有被积函数中全对称的部分有贡献。这是积分不为零的必要条件；满足时积分的大小仍要具体计算，也可能很小。Γ₁ 是全对称表示，复表示时 Γf 取复共轭。',
    },
    {
      tex: String.raw`\Gamma_i\times\Gamma_j\supset\Gamma_1\iff\Gamma_i=\Gamma_j`,
      note: '对实表示成立。算符全对称时，例如重叠积分和哈密顿矩阵元，只有对称性相同的轨道才能相互作用。',
    },
    {
      tex: String.raw`g\times g=g,\quad u\times u=g,\quad g\times u=u`,
      note: 'Laporte 选律：电偶极算符 μ（x、y、z）是 u，所以有对称中心的分子中，g→g 和 u→u 跃迁禁阻，g→u 才可能允许。没有对称中心的分子不受这条限制。',
    },
  ],
  conventions: [
    'μ 的三个分量按 x、y、z 变换，拉曼散射的极化率按二次函数 x²、xy 等变换。',
    '只讨论空间部分。自旋选律 ΔS = 0 要另外考虑，这里不涉及。',
    '图中的函数是各表示的代表：一个多项式乘以高斯函数，不是真实分子的轨道。只看正负两半能不能抵消，积分的大小没有意义。',
    '图中的颜色是被积函数沿视线积分后的值，因此正负两部分之和就是整个三维积分。维数大于 1 时，从伙伴函数和偏振方向中选一个有代表性的画出。',
    '“同时激发的振动”只乘进它的对称性，图不变。可选的振动由该分子的 3N 表示减去平动和转动得到。',
    '点群都取分子的点群；SF₆ 在这里代表八面体 ML₆，CH₄ 代表四面体 ML₄。',
  ],
  steps: [
    { title: 'd–d 跃迁为什么弱', text: '默认是 Oₕ 中的 T₂g → E_g，即八面体配合物的 d–d 跃迁。乘积全是 u，不含 A₁g。图中蓝、橙两部分大小相等，总和为 0，跃迁禁阻。' },
    { title: '允许的跃迁', text: '把始态改成 A₁g，终态改成 T₁u。乘积中出现 A₁g，图中只剩一种颜色，x、y、z 三个方向都允许。例如 s → p 就是这种情况。' },
    { title: '偏振', text: '换到 D₄ₕ（XeF₄），始态取 A₁g。终态取 A₂u 时，只有 z 方向的光有效；取 E_u 时，只有 x、y 方向有效。用偏振光照射单晶，可以据此指认谱带。' },
    { title: '振动帮忙', text: '回到 Oₕ 的 T₂g → E_g，在“同时激发的振动”中选 T₁u 或 T₂u。乘积里出现了 A₁g，这就是振动耦合（vibronic coupling）：所以八面体配合物仍有颜色，但吸收弱。' },
    { title: '四面体没有对称中心', text: '换到 T_d（CH₄ 骨架），始态 E，终态 T₂。乘积含 A₁，不受 Laporte 选律限制，因此四面体配合物的 d–d 吸收一般比八面体的强。' },
    { title: '重叠和能量积分', text: '把算符换成“全对称”。只有始态和终态相同时，次数才是 1。这就是“对称性相同的轨道才能成键”的来源。' },
    { title: '拉曼与红外', text: '始态取全对称表示，终态取一个振动的对称性：算符为 μ 时得到红外选律，换成极化率得到拉曼选律。在 Oₕ 中，同一个表示不会两者都允许，这是互斥规则。' },
  ],
  crossLinks: ['inorganic/electronic-spectra/selection-rules'],
  prerequisites: ['inorganic/symmetry/character-tables'],
  sources: [
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 4 章，4.6 Direct Products，4.7 Symmetry Properties, Integrals, and the Noncrossing Rule',
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 11 章，11.3.1 Selection Rules，11.3.6 Tetrahedral Complexes；第 4 章，4.4.2 Molecular Vibrations',
  ],
  qualitative: true,
};

export default item;
