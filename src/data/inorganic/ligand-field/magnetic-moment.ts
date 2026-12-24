// IN-K58 磁化率与自旋磁矩（知识页，可视化类型 magnetism 的 ion 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { MagnetismData } from '../../../knowledge/magnetism.ts';

const SRC = 'Miessler 第 5 版，表 10.3（Calculated and Experimental Magnetic Moments）';
const data: MagnetismData = {
  mode: 'ion',
  ions: [
    { id: 'cu2', label: 'Cu²⁺', u: 1, L: 2, obs: [1.7, 2.2], source: SRC },
    { id: 'ni2', label: 'Ni²⁺', u: 2, L: 3, obs: [2.8, 4.0], source: SRC },
    { id: 'cr3', label: 'Cr³⁺', u: 3, L: 3, obs: [3.8, 3.8], source: SRC },
    { id: 'co2', label: 'Co²⁺', u: 3, L: 3, obs: [4.1, 5.2], source: SRC },
    { id: 'fe2', label: 'Fe²⁺', u: 4, L: 2, obs: [5.1, 5.5], source: SRC },
    { id: 'mn2', label: 'Mn²⁺', u: 5, L: 0, obs: [5.9, 5.9], source: SRC },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'magnetic-moment',
  title: '磁化率与自旋磁矩（Magnetic susceptibility and the spin-only moment）',
  viz: 'magnetism',
  data,
  defaults: { ion: 'mn2', u: 5, g: 2, theta: 0, T: 300, y: 'chiT' },
  formulas: [
    {
      tex: String.raw`\mu_{\mathrm{so}}=g\sqrt{S(S+1)}\approx\sqrt{u(u+2)}`,
      note: '自旋磁矩公式，单位 μ_B，u 是未成对电子数，S = u/2。条件：轨道角动量被配体场淬灭，g ≈ 2。第一过渡系的多数配合物近似适用；重过渡金属和镧系不适用。',
    },
    {
      tex: String.raw`\chi=\frac{N_A}{k_BT}\,\frac{\sum_i \left(E_i^{(1)}\right)^2 e^{-E_i^{(0)}/k_BT}}{\sum_i e^{-E_i^{(0)}/k_BT}}`,
      note: 'van Vleck 公式（略去二级 Zeeman 项）。E⁽⁰⁾ 是无磁场时的能级，E⁽¹⁾ 是能级随磁场变化的斜率。条件：磁场弱，Zeeman 能远小于 k_BT，而且零场时没有磁化。',
    },
    {
      tex: String.raw`\chi T=\frac{N_A\mu_B^2}{3k_B}\,g^2S(S+1)\approx\frac{g^2}{8}\,S(S+1)`,
      note: 'Curie 定律。把自旋 S 的 2S + 1 个 Zeeman 能级 E⁽¹⁾ = g m_S μ_B 代入 van Vleck 公式就得到它。单位 cm³ K mol⁻¹；系数的准确值是 0.12505。',
    },
    {
      tex: String.raw`\mu_{\mathrm{eff}}=2.828\sqrt{\chi T}`,
      note: '由实测的摩尔磁化率换算有效磁矩。χ 用 cm³ mol⁻¹，并且已扣除抗磁部分。',
    },
    {
      tex: String.raw`\chi=\frac{C}{T-\theta}`,
      note: 'Curie–Weiss 定律，C 是 Curie 常数。只在温度明显高于 |θ| 时成立；θ < 0 表示离子间以反铁磁作用为主，θ > 0 表示以铁磁作用为主。',
    },
  ],
  conventions: [
    '磁学文献常用 CGS 单位：χ 用 cm³ mol⁻¹，χT 用 cm³ K mol⁻¹。换成 SI 要乘 4π × 10⁻⁶ m³ cm⁻³。',
    'θ 的符号按 χ = C/(T − θ)。有的书写成 T + θ，符号正好相反，读文献时要先看公式。',
    '曲线由公式算出，不是实验数据。g 和 θ 可以自由改变，取值为示意。',
    '实测磁矩的范围取自 Miessler 表 10.3，≈ 的值只给了一个数。该表没有注明温度。',
    '红色虚线 √(4S(S+1)+L(L+1)) 假设自旋和轨道各自独立，都完全自由。它是一个参照，不是配合物中的真实情况。',
  ],
  steps: [
    { title: '默认：Mn²⁺', text: '5 个未成对电子，S = 5/2，χT = 4.38 cm³ K mol⁻¹，μ_eff = 5.92 μ_B。它的 L = 0，没有轨道贡献，实测值约 5.9，与自旋公式一致。' },
    { title: '数未成对电子', text: '改变未成对电子数。相邻两个 u 的 χT 相差很大，所以一次磁性测量就能判断高自旋还是低自旋。' },
    { title: '为什么 χT 是平的', text: '每个离子像一个小磁针，磁场让它们偏向一侧，热运动把它们打乱。温度越高越乱，χ 与 1/T 成正比，乘上 T 就成了常数。把纵坐标换成 1/χ，得到过原点的直线。' },
    { title: 'Weiss 温度', text: '拖动 θ。取负值时低温的 χT 下弯，取正值时上翘；1/χ 的直线平移，与横轴的交点就是 θ。浅红色区域里定律不可靠。' },
    { title: '轨道贡献', text: '选 Co²⁺ 或 Fe²⁺，看右侧的图：实测值高于蓝线。配体场没有完全淬灭它们的轨道角动量。Cr³⁺ 则与蓝线几乎重合。' },
    { title: 'g 因子', text: '把 g 从 2.0 调到 2.2：χT 按 g² 增大，约增 21%。轨道贡献不大时，常把它折算进 g。' },
  ],
  crossLinks: ['inorganic/ligand-field/spin-crossover', 'inorganic/ligand-field/exchange-coupling'],
  prerequisites: ['inorganic/ligand-field/spin-states'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 10 章，10.1.2 Magnetic Susceptibility（表 10.3）',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 24 章，24.3 Properties Associated with the Magnetic Moment',
  ],
};

export default item;
