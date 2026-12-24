// IN-K19 超价分子：三中心四电子键（知识页，可视化类型 mo-diagram 的 main-group 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { MainGroupData } from '../../../knowledge/maingroup.ts';

const r = 1.561;
const data: MainGroupData = {
  mode: 'main-group',
  dq: [-2, 2],
  scale: [0.9, 1.4],
  molecules: [
    {
      id: 'XeF2', name: 'XeF₂', group: 'Dinfh', electrons: 22, first: '2σu',
      atoms: [{ el: 'Xe', at: [0, 0, 0] }, { el: 'F', at: [0, 0, 2] }, { el: 'F', at: [0, 0, -2] }],
      geometry: 'Albright 第 2 版，第 14 章（Xe–F 2.00 Å）',
      left: [0], right: [1, 2], cols: ['Xe', 'F···F'], sticks: [[0, 1], [0, 2]], bonds: 2,
      levels: [
        { id: '1σu', b: 0, alias: 'F 2s' }, { id: '1σg', b: 0, alias: 'F 2s' }, { id: '2σg', b: 1, alias: '主要是 Xe 5s' }, { id: '2σu', b: 1, alias: '三中心成键' }, { id: '1πu', b: 0, alias: 'F 孤对' },
        { id: '1πg', b: 0, alias: 'F 孤对' }, { id: '3σg', b: -1, alias: '三中心非键，混入 Xe 5s' }, { id: '2πu', b: 0, alias: 'Xe 5p 孤对' }, { id: '3σu', b: -1, alias: '三中心反键' },
      ],
      note: 'XeF₂ 的 σ 键靠 Xe 的一个 5p(z) 轨道和两个 F：成键的 2σu 上有一对电子，另一对在主要属于 F 的 3σg，反键的 3σu 是空的。这是三中心四电子键。Xe 的 5s 同时参与一个成键轨道和一个反键轨道，两者都填满，净贡献抵消。结果每根 Xe–F 键的键级是 ½，不需要 5d 轨道。',
    },
    {
      id: 'SF6', name: 'SF₆', group: 'Oh', electrons: 48, first: '2eg',
      atoms: [{ el: 'S', at: [0, 0, 0] }, { el: 'F', at: [r, 0, 0] }, { el: 'F', at: [-r, 0, 0] }, { el: 'F', at: [0, r, 0] }, { el: 'F', at: [0, -r, 0] }, { el: 'F', at: [0, 0, r] }, { el: 'F', at: [0, 0, -r] }],
      geometry: 'NIST CCCBDB（S–F 1.561 Å）',
      left: [0], right: [1, 2, 3, 4, 5, 6], cols: ['S', '6 个 F'], sticks: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6]], bonds: 6,
      levels: [
        { id: '1a1g', b: 0, alias: 'F 2s' }, { id: '1t1u', b: 0, alias: 'F 2s' }, { id: '1eg', b: 0, alias: 'F 2s' }, { id: '2a1g', b: 1, alias: 'S 3s 成键' }, { id: '2t1u', b: 1, alias: 'S 3p 成键' },
        { id: '1t2g', b: 0, alias: 'F 孤对' }, { id: '1t2u', b: 0, alias: 'F 孤对' }, { id: '3t1u', b: 0, alias: 'F 孤对' }, { id: '1t1g', b: 0, alias: 'F 孤对' }, { id: '2eg', b: 0, alias: 'F 的 σ 组合' },
        { id: '3a1g', b: -1 }, { id: '4t1u', b: -1 },
      ],
      d: { el: 'S', n: 3, z: 1.83, H: [-8, -1, -3] },
      note: '不加 3d 时，SF₆ 只有四对成键电子（2a₁g 一对、2t₁u 三对），分给六根 S–F 键，每根的键级是 2/3。2eg 的两对电子完全在 F 上。S 周围真正共用的只有 8 个电子，八隅体规则并没有被打破。加入 3d 后 2eg 可以略微成键，存在争议的正是这一步有多重要：高精度计算认为 3d 的贡献很小，主要起极化函数的作用。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'hypervalent',
  title: '超价分子：三中心四电子键（Hypervalent molecules）',
  viz: 'mo-diagram',
  data,
  defaults: { mol: 'XeF2', mo: '2σu', k: 1, dq: 0, s: 1, d3: false, Hd: -3, iso: 0.05 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\Gamma_\sigma(\mathrm{MX_6},O_h)=A_{1g}+E_g+T_{1u}`,
      note: '六个配体 σ 轨道在八面体中的约化结果。中心原子的 s 是 a₁g，p 是 t₁u，只有 d(z²)、d(x²−y²) 是 e_g。没有 d 轨道时，e_g 组合只能留在配体上，是非键轨道。',
    },
    {
      tex: String.raw`\text{平均键级}=\frac{\text{净成键电子对数}}{\text{键数}}:\qquad \mathrm{XeF_2}\ \tfrac12,\qquad \mathrm{SF_6}\ \tfrac46`,
      note: '按不含 d 轨道的模型计数。这是分子轨道上的键级，不包括 S–F、Xe–F 键中很大的离子成分。',
    },
    {
      tex: String.raw`\Delta E_d\approx-\frac{\left(H_{dL}-E_LS_{dL}\right)^2}{E_d-E_L}`,
      note: '二阶微扰，适用于 E_d 远高于配体能级 E_L 的情形。3d 能级越高，它能带来的稳定化越小。',
    },
  ],
  conventions: [
    'XeF₂ 的分子轴是 z 轴；SF₆ 的六个 F 在 ±x、±y、±z 上。编号只数价层轨道。',
    '轨道能量和 Slater 指数来自 Albright 一书的图表 2.9 和 1.3。',
    'S 的 3d 能级和 Slater 指数（1.83，取与 3p 相同）没有可靠的实验依据，是示意值。拖动 3d 能级可以看出结论对它有多敏感。',
    '计算没有自洽的电荷修正，会低估 S 上轨道因正电荷而下降的程度。能级图只表示高低次序，是定性示意。',
  ],
  steps: [
    { title: 'XeF₂ 的 2σu', text: '默认轨道是成键的 2σu：Xe 的 5p(z) 与两个 F 同相重叠，三个原子共用一对电子。Xe 的份额不到一成，图上表现为 F 的内侧瓣向 Xe 伸长；等值面调低时更明显。' },
    { title: 'XeF₂ 的 3σg', text: '选择 3σg：电子主要在两个 F 上，对应三中心体系的非键轨道。Xe 的 5s 混进来，使它略带反键性。' },
    { title: '孤对电子', text: '选择 2πu：两个 Xe 5p 孤对电子垂直于分子轴。加上主要是 5s 的 2σg，Xe 上共有三对孤对电子，与 VSEPR 的直线形一致。' },
    { title: '再加两个电子', text: '把电子数加 2：电子进入反键的 3σu，净键级变为 0，两根 Xe–F 键都不再存在。' },
    { title: 'SF₆ 的 2eg', text: '切换到 SF₆：默认轨道 2eg 上 S 的份额是 0，它是六个 F 的 σ 组合，S 的 s 和 p 都没有这种对称性。' },
    { title: '存在争议：3d 参与多少', text: '勾选“加入中心原子的 3d”，再看 2eg：S 的份额变成百分之几。拖动 3d 能级，能级越低，份额越大。旧教材用 d²sp³ 杂化描述 SF₆，需要两个 3d 轨道充分参与；较新的计算不支持这种说法，Albright 一书明确认为它是错误的。' },
  ],
  crossLinks: ['inorganic/main-group-redox/triiodide', 'inorganic/main-group-substitution/xenon-fluoride-cation', 'inorganic/molecular-orbitals/three-center-bonds'],
  prerequisites: ['inorganic/molecular-shape/vsepr', 'inorganic/molecular-orbitals/three-center-bonds'],
  sources: [
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 14 章，14.1 Orbitals of Octahedrally Based Molecules；轨道参数见图表 1.3 与 2.9',
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 3 章（超价与扩展的电子层）；第 8 章习题 8.43（XeF₂ 的三中心四电子键）',
    'NIST Computational Chemistry Comparison and Benchmark Database, SRD 101（SF₆ 的键长）',
  ],
};

export default item;
