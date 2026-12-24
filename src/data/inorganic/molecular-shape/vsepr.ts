// IN-K07 价层电子对互斥模型（VSEPR）（知识页，可视化类型 molecule-3d 的 vsepr 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { VseprData, VseprExample } from '../../../knowledge/vsepr.ts';

const ex = (id: string, name: string, centre: string, outer: string, x: number, e: number, valence: number, need: number, angles: number[], source: string, order = 1, charge = 0): VseprExample => ({
  id, name, centre, outer, x, e, valence, need, angles, source, order, charge,
});

const data: VseprData = {
  mode: 'vsepr',
  examples: [
    ex('co2', 'CO₂', 'C', 'O', 2, 0, 4, 2, [], 'Miessler 图 3.8', 2),
    ex('bf3', 'BF₃', 'B', 'F', 3, 0, 3, 1, [], 'Miessler 表 3.7'),
    ex('so3', 'SO₃', 'S', 'O', 3, 0, 6, 2, [], 'Miessler 图 3.8', 2),
    ex('sncl2', 'SnCl₂（气态）', 'Sn', 'Cl', 2, 1, 4, 1, [95], 'Miessler 图 3.13'),
    ex('ch4', 'CH₄', 'C', 'H', 4, 0, 4, 1, [], 'Miessler 图 3.10'),
    ex('nf4', 'NF₄⁺', 'N', 'F', 4, 0, 5, 1, [], 'Miessler 图 3.23', 1, 1),
    ex('nh3', 'NH₃', 'N', 'H', 3, 1, 5, 1, [106.6], 'Miessler 表 3.6'),
    ex('nf3', 'NF₃', 'N', 'F', 3, 1, 5, 1, [102.2], 'Miessler 表 3.6'),
    ex('ph3', 'PH₃', 'P', 'H', 3, 1, 5, 1, [93.2], 'Miessler 表 3.6'),
    ex('h2o', 'H₂O', 'O', 'H', 2, 2, 6, 1, [104.5], 'Miessler 表 3.6'),
    ex('of2', 'OF₂', 'O', 'F', 2, 2, 6, 1, [103.3], 'Miessler 表 3.6'),
    ex('h2s', 'H₂S', 'S', 'H', 2, 2, 6, 1, [92.1], 'Miessler 表 3.6'),
    ex('pcl5', 'PCl₅', 'P', 'Cl', 5, 0, 5, 1, [], 'Miessler 图 3.8'),
    ex('sf4', 'SF₄', 'S', 'F', 4, 1, 6, 1, [173, 101.6], 'Miessler 图 3.13'),
    ex('brf3', 'BrF₃', 'Br', 'F', 3, 2, 7, 1, [86.2], 'Miessler 图 3.13'),
    ex('clf3', 'ClF₃', 'Cl', 'F', 3, 2, 7, 1, [87.5], 'Miessler 图 3.12'),
    ex('xef2', 'XeF₂', 'Xe', 'F', 2, 3, 8, 1, [], 'Miessler 图 3.13'),
    ex('sf6', 'SF₆', 'S', 'F', 6, 0, 6, 1, [], 'Miessler 图 3.8'),
    ex('if5', 'IF₅', 'I', 'F', 5, 1, 7, 1, [81.9], 'Miessler 图 3.13'),
    ex('xef4', 'XeF₄', 'Xe', 'F', 4, 2, 8, 1, [], 'Miessler 图 3.13'),
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'vsepr',
  title: '价层电子对互斥模型（VSEPR）',
  viz: 'molecule-3d',
  data,
  defaults: { x: 3, e: 1, ex: 'nh3', site: '0', geo: 'real', lone: true },
  formulas: [
    {
      tex: String.raw`n_{\text{孤对}}=\frac{V-q-\sum_i b_i}{2},\qquad SN=m+n_{\text{孤对}}`,
      note: 'V 是中心原子的价电子数，q 是整个粒子的电荷，bᵢ 是第 i 个外围原子达到稳定结构还需要的电子数（H 和卤素为 1，O 为 2），m 是外围原子数。SN 叫空间数（steric number），也叫电子域数。适用于主族元素作中心、没有未成对电子的分子和离子。',
    },
    {
      tex: String.raw`\text{孤对–孤对}>\text{孤对–键}>\text{键–键}`,
      note: '电子对之间排斥的强弱次序，是归纳出来的经验规则。它能说明键角变大还是变小，不能给出变化多少。',
    },
    {
      tex: String.raw`FC=V-2\,n_{\text{孤对}}-\sum_i(\text{键级})_i`,
      note: '中心原子的形式电荷（formal charge）：价电子数，减去孤对中的电子数，再减去键级之和（每根键的两个电子平分）。它依赖所写的 Lewis 结构，不是原子的真实电荷。',
    },
  ],
  conventions: [
    '单键、双键和三键都只算一个成键方向。CO₂ 和 SO₃ 按双键写 Lewis 结构。',
    '“理想值”是把每个电子域看成球面上的一个点，让总排斥最小得到的多面体：直线、三角形、四面体、三角双锥、八面体。程序核对过，从任意起点出发都会回到这些形状。',
    '“实测值”来自教材所引的实验数据，出处写在右栏。图上的角度由画出的坐标量出。',
    '孤对的方向无法测量，图中画在理想位置，大小只是示意。所有键画成一样长；真实的 PCl₅、SF₄、ClF₃ 中，轴向键比赤道键长。',
  ],
  steps: [
    { title: '先数电子域', text: '默认是 NH₃：N 有 5 个价电子，三个 H 各需要 1 个，剩下 2 个是一对孤对电子。3 个键加 1 对孤对，共 4 个电子域，按四面体排列。只看原子，就是三角锥形。' },
    { title: '孤对压小键角', text: '把孤对数从 0 调到 1，再把成键方向数调到 2、孤对数调到 2：CH₄ 109.5°、NH₃ 106.6°、H₂O 104.5°。孤对只受一个原子核吸引，铺得更开，把键挤到一起。把“键角”切到“理想值”可以对比。' },
    { title: '孤对放在哪里', text: '选 4 个键、1 对孤对（SF₄）。切换“孤对的位置”：孤对在赤道上有 2 个 90° 的孤对–键接触，在轴上有 3 个。接触越少越好，所以孤对在赤道上，分子是跷跷板形。' },
    { title: 'T 形与平面四边形', text: '选 3 个键、2 对孤对（ClF₃）和 4 个键、2 对孤对（XeF₄）。先避免两对孤对成 90°，再让孤对–键的 90° 接触最少，就得到 T 形和平面四边形。' },
    { title: '外围原子和中心原子的影响', text: '在 NH₃、NF₃、PH₃ 之间切换。F 把成键电子拉向自己，中心附近的键–键排斥变小，所以 NF₃ 的键角更小。PH₃ 只有 93.2°，离四面体角很远，说明“四个等同的电子域”在第三周期已经很粗略。' },
    { title: '模型的适用范围：存在争议', text: 'VSEPR 只看中心原子周围的电子对，常常能猜对形状，但理论依据一直有争论。[SeCl₆]²⁻ 和 [TeCl₆]²⁻ 有 7 个电子域，却是正八面体：孤对没有影响形状。N(CF₃)₃ 的键角比 N(CH₃)₃ 大，与电负性规律相反，要用基团的大小解释。它也不适合有 d 电子的过渡金属配合物。另一种观点用分子轨道说明形状：H₂O 弯曲，是因为弯曲后有一个占据轨道能量下降，不需要两对等同的孤对。' },
  ],
  crossLinks: ['organic/structure-bonding/hybrid-orbitals'],
  prerequisites: [],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 3 章，3.2 Valence Shell Electron-Pair Repulsion（键角：表 3.6、图 3.10、3.12、3.13）；习题 3.26',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 7 章 7.5 节，第 14 章 14.1 节（VSEPR 与分子轨道两种解释的比较）',
  ],
};

export default item;
