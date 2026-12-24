// IN-K77 ν(CO) 谱带的数目与位置（知识页，可视化类型 ir-spectrum 的 carbonyl 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { CarbonylCompound, CarbonylData, GeometryId } from '../../../knowledge/carbonyl.ts';

const MI = 'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014';
const TAB = 'Miessler 5e，表 13.10';
const DI = 'Miessler 5e，13.8.1 Infrared Spectra（二羰基）';
const bands: [GeometryId, number, string][] = [
  ['oh6', 1, TAB], ['c4v5', 3, TAB], ['cis4', 4, TAB], ['trans4', 1, TAB], ['fac3', 2, TAB], ['mer3', 3, TAB], ['cis2', 2, DI], ['trans2', 1, DI],
  ['tbp5', 2, TAB], ['tbpax4', 3, TAB], ['tbpeq4', 4, TAB], ['td4', 1, TAB], ['td3', 2, TAB],
];
const one = (id: string, name: string, nu: number): CarbonylCompound => ({ id, name, geometry: 'oh6', series: 'charge', obs: [{ irrep: 'T1u', nu }], source: '实测值：Miessler 5e，13.4.1 节' });
const fac = (id: string, name: string, a: number, e: number, source = 'Miessler 5e，表 13.11'): CarbonylCompound => ({ id, name, geometry: 'fac3', series: 'donor', obs: [{ irrep: 'A1', nu: a }, { irrep: 'E', nu: e }], source: `实测值：${source}` });

const data: CarbonylData = {
  mode: 'carbonyl',
  geometries: bands.map(([id, n, source]) => ({ id, bands: n, source })),
  free: { nu: 2143, source: 'Miessler 5e，13.4.1 节' },
  series: [
    { id: 'charge', name: '电荷系列', note: '这五个配合物电子数相同，只有电荷不同：负电荷越多，反馈越强，波数越低。' },
    { id: 'donor', name: '配体系列', note: '从 PF₃ 到 PMe₃，膦的 σ 给电子能力增强、π 接受能力减弱，留给 CO 的反馈电子变多，波数下降。' },
    { id: 'full', name: '完整解出力常数', note: '这类配合物的谱带足够多，可以把力常数全部解出来。' },
  ],
  compounds: [
    one('ti', '[Ti(CO)₆]²⁻', 1748), one('v', '[V(CO)₆]⁻', 1859), one('cr', 'Cr(CO)₆', 2000), one('mn', '[Mn(CO)₆]⁺', 2100), one('fe', '[Fe(CO)₆]²⁺', 2204),
    fac('pf3', 'fac-Mo(CO)₃(PF₃)₃', 2090, 2055), fac('pcl3', 'fac-Mo(CO)₃(PCl₃)₃', 2040, 1991), fac('pclph2', 'fac-Mo(CO)₃(PClPh₂)₃', 1977, 1885), fac('pme3', 'fac-Mo(CO)₃(PMe₃)₃', 1945, 1854),
    fac('etcn', 'fac-Mo(CO)₃(NCEt)₃', 1920, 1790, 'Miessler 5e，图 4.28'),
    {
      id: 'mo', name: 'Mo(CO)₆', geometry: 'oh6', series: 'full',
      obs: [{ irrep: 'A1g', nu: 2119, raman: true }, { irrep: 'Eg', nu: 2015, raman: true }, { irrep: 'T1u', nu: 2004 }],
      source: '实测值：Raman（吡啶溶液），Miessler 5e，习题 13.31；红外，Crabtree 7e，表 2.10。两者的测量介质不同',
    },
    {
      id: 'feph', name: 'Fe(CO)₄(PPh₃)', geometry: 'tbpax4', series: 'full',
      obs: [{ irrep: 'A1', nu: 2051 }, { irrep: 'A1', nu: 1978 }, { irrep: 'E', nu: 1945 }],
      source: '实测值（己烷）：Miessler 5e，习题 4.33；归属按最低的一条为 E（待核实）',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'carbonyl-ir',
  title: 'ν(CO) 谱带的数目与位置（Number and positions of ν(CO) bands）',
  viz: 'ir-spectrum',
  data,
  defaults: { view: 'model', geo: 'c4v5', cmp: 'cr', k1: 1540, k2: 1650, kc: 28, ck: true, kt: 56, mode: 'E#1' },
  formulas: [
    {
      tex: String.raw`\begin{gathered}\chi(R)=\text{操作 }R\text{ 下不动的 CO 个数}\\ a_i=\frac1h\sum_R\chi(R)\,\chi_i(R)\end{gathered}`,
      note: '以每个 CO 的伸缩为一个基，求可约表示的特征标，再约化。适用条件：ν(CO) 与其他振动相距很远，可以单独考虑；L 只当作一个点，不计它自身的取代基。',
    },
    {
      tex: String.raw`\begin{gathered}\text{红外活性}:\ \Gamma_i\in\Gamma(x,y,z)\\ \text{Raman 活性}:\ \Gamma_i\in\Gamma(x^2,y^2,z^2,xy,xz,yz)\end{gathered}`,
      note: '只对基频成立。有对称中心时，同一个振动不能既有红外活性又有 Raman 活性。实际谱图中，非活性的谱带可能因对称性降低而微弱出现，几条谱带也可能重叠。',
    },
    {
      tex: String.raw`\begin{gathered}\det\left(\mathbf F-\lambda\mathbf 1\right)=0\\ \tilde\nu=\frac{1}{2\pi c}\sqrt{\frac{\lambda}{\mu}},\quad \mu=\frac{m_\mathrm C m_\mathrm O}{m_\mathrm C+m_\mathrm O}\end{gathered}`,
      note: 'Cotton–Kraihanzel 近似：只留下 CO 伸缩，F 的对角元是各个 CO 的力常数，非对角元是 CO 之间的相互作用。它忽略 M–C 伸缩和非谐性，所以得到的 k 只适合互相比较。',
    },
    {
      tex: String.raw`O_h:\ \begin{aligned}\lambda(A_{1g})&=k+k_t+4k_i\\ \lambda(E_g)&=k+k_t-2k_i\\ \lambda(T_{1u})&=k-k_t\end{aligned}`,
      note: 'M(CO)₆ 的久期方程的解。Cotton–Kraihanzel 再假设 kₜ = 2kᵢ，用来减少未知数；这个假设针对八面体配合物。',
    },
    {
      tex: String.raw`\frac{I_\text{对称}}{I_\text{反对称}}=\cot^2\frac{\varphi}{2}`,
      note: '含两个 CO 的配合物，φ 是两个 M–CO 键的夹角，假设每个 CO 的偶极变化大小相同、方向沿键。φ = 90° 时强度相等，φ = 180° 时对称伸缩的强度为零。',
    },
  ],
  conventions: [
    '力常数单位为 N/m；文献中常用 mdyn/Å，1 mdyn/Å = 100 N/m。μ 用 ¹²C 和 ¹⁶O 的质量。',
    '相互作用只分两种：互为反位（夹角 180°）的一对用 kₜ，其余都用 kᵢ。三角双锥和四面体中，夹角 120° 与 90° 的相互作用本来可以不同，这里作了简化。',
    '主轴取 z 轴；C₂ᵥ 中互为反位的两个 CO 在 x 轴上，B₁ 对 xz 平面对称。换一种取法，B₁ 与 B₂ 会互换。',
    '谱带的强度和宽度只作示意：强度由各 CO 偶极变化的矢量和得到，宽度为任取的值。分子中的键长也是示意，动画中的振幅放大了。',
    'Fe(CO)₄(PPh₃) 的三条谱带有两组力常数都能满足，图中取 kᵢ 较小的一组（待核实）。',
  ],
  steps: [
    { title: '先数谱带', text: '在“点群与力常数”中切换构型。对称性越高，红外谱带越少：M(CO)₆ 有 6 个 CO，却只有 1 条；cis-M(CO)₄L₂ 有 4 条。' },
    { title: '看振动为什么没有红外活性', text: '选 M(CO)₆ 的 A₁g：六个 CO 同时伸长，偶极变化两两抵消。换成 T₁u：一个伸长时，对面的缩短，偶极变化相加，所以能吸收红外光。' },
    { title: '区分异构体', text: '比较 cis 与 trans-M(CO)₄L₂（4 条与 1 条），再比较 fac 与 mer-M(CO)₃L₃（2 条与 3 条）。这是用红外光谱判断构型的依据。' },
    { title: '力常数决定位置', text: '拖动 k，所有谱带一起移动。拖动 kᵢ，谱带之间的间隔改变；kᵢ = 0 而且各个 CO 的 k 相同时，全部谱带重合，说明分裂来自 CO 之间的耦合。' },
    { title: '电荷的影响', text: '切换到“实测数据”，依次选 [Ti(CO)₆]²⁻ 到 [Fe(CO)₆]²⁺。波数从 1748 升到 2204 cm⁻¹；最后一个甚至高于游离 CO。' },
    { title: '其他配体的影响', text: '选 fac-Mo(CO)₃(PF₃)₃，再换成 PMe₃。L 给电子越强，金属对 CO 的反馈越强，两条谱带都向低波数移动。' },
  ],
  crossLinks: [],
  prerequisites: ['inorganic/organometallic-bonding/metal-carbonyls', 'inorganic/symmetry/vibrational-symmetry'],
  sources: [
    `${MI}：第 4 章，4.4.2 Molecular Vibrations；第 13 章，13.4.1 Carbonyl (CO) Complexes、13.8.1 Infrared Spectra`,
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 2 章表 2.10；第 10 章，10.8 IR Spectroscopy',
    'F. A. Cotton, Chemical Applications of Group Theory, Wiley：第 10 章，10.7 Illustrative Examples（八面体分子的键伸缩）',
    'F. A. Cotton, C. S. Kraihanzel, J. Am. Chem. Soc. 1962, 84, 4432, doi:10.1021/ja00882a012（力场近似的来源；只核对了题录）',
  ],
};

export default item;
