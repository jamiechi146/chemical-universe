// IN-K27 卤化硼的 Lewis 酸性顺序（知识页，可视化类型 mo-diagram 的 acidity 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { AcidityData } from '../../../knowledge/acidity.ts';

const M = 'Miessler 等，Inorganic Chemistry，第 5 版';
const RS = 'D. Rodrigues Silva 等，Chem. Asian J. 2020, 15, 4043（DOI 10.1002/asia.202001127，开放获取）';
const data: AcidityData = {
  mode: 'acidity',
  rSrc: 'NIST CCCBDB（实验 B–X 键长：1.307、1.742、1.893 Å）',
  dftSrc: `${RS}，表 1。三者都取 B–N = 1.687 Å 时的值，原文单位 kcal/mol`,
  halides: [
    { id: 'F', r: 1.307, dE: -18.3, dInt: -40.6, dStrain: 22.3 },
    { id: 'Cl', r: 1.742, dE: -21.0, dInt: -41.3, dStrain: 20.3 },
    { id: 'Br', r: 1.893, dE: -24.5, dInt: -42.6, dStrain: 18.1 },
  ],
  views: [
    { id: 'pi', title: 'π 键减弱', text: '教材最常用的解释。卤素的孤对电子给到 B 的空 2p(z) 轨道，把 LUMO 抬高，也占住了接受电子的位置。B–X 键从 F 到 Br 变长，这种作用的重要性下降，所以 BF₃ 酸性最弱。', con: '计算显示，B–X 的 π 重叠和 B 2p(z) 上的电子数，BF₃ 反而比 BCl₃ 小。本页的扩展 Hückel 计算也是这样，看上面的条形图。所以不能只说“F 的 π 给电子最强”。', src: `${M}，6.4.6；反对意见见 ${RS} 引言` },
    { id: 'lumo', title: 'LUMO 能量', text: 'Bessac 和 Frenking 的计算认为，BCl₃ 的 LUMO 比 BF₃ 低，与 NH₃ 孤对电子的能量更接近，共价作用更强。', con: '同一系列的后续计算同意 LUMO 逐渐降低，但认为电子对之间的排斥（Pauli 排斥）把这份好处抵消了，总的相互作用能几乎不变。注意：本页的扩展 Hückel 法给不出 LUMO 的正确次序，它算出 BCl₃ 的 LUMO 最高，这一点与上述密度泛函计算相反。', src: `F. Bessac, G. Frenking, Inorg. Chem. 2003, 42, 7990（只读了摘要和他人的转述）；${RS}` },
    { id: 'strain', title: '形变能', text: '平面的 BX₃ 要先弯成锥形才能与碱成键。三者的相互作用能几乎相同，差别来自形变能：B–F 键最强，弯折时损失最大，所以 BF₃ 的键能最小。损失主要在分子平面内的 σ 键，而不在 π 键。', con: '能量怎样拆分，取决于所用的方法和比较时的几何构型。同一篇文章指出，若各自取平衡构型，BF₃ 的形变能反而比 BCl₃ 小，因为它的 B–N 键更长。', src: RS },
    { id: 'lcp', title: '配体紧密堆积', text: 'BX₃ 的三个卤素已经彼此接触。弯成锥形时 X···X 距离不变，B–X 键就必须伸长。拉长又短又强的 B–F 键最费能量，所以 BF₃ 对强碱的酸性较弱。', con: '在相同的弯折角下，三种分子的键伸长的百分数相同，差别全部来自键的强度，所以它与“形变能”的说法其实很接近。密度泛函计算还发现，弯折后卤素之间的距离比平面时稍大，并不严格保持接触。', src: `B. D. Rowsell, R. J. Gillespie, G. L. Heard, Inorg. Chem. 1999, 38, 4659（只读了摘要）；${M}，3.2.4；${RS}` },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'lewis-acidity',
  title: '卤化硼的 Lewis 酸性顺序（Lewis acidity of the boron halides）',
  viz: 'mo-diagram',
  data,
  defaults: { x: 'F', why: 'pi', orb: 'lumo', tilt: 0, pi: true, lcp: false, iso: 0.14 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\text{对强碱（NH}_3\text{）}:\quad \mathrm{BF_3<BCl_3<BBr_3}`,
      note: '与按电负性预测的次序相反。对 CO 这类弱碱，次序不同：BF₃ 比 BCl₃ 强。',
    },
    {
      tex: String.raw`\Delta E=\Delta E_{\mathrm{int}}+\Delta E_{\mathrm{strain}}`,
      note: '键能 = 已经弯好的两个分子之间的相互作用能 + 把它们弯成这个形状所需的形变能。三个量都随 B–N 距离变化，比较时必须取相同的距离。',
    },
    {
      tex: String.raw`d(\mathrm{B{-}X})=\frac{d(\mathrm{X\cdots X})}{2\sin(\angle\mathrm{XBX}/2)}`,
      note: '几何关系。配体紧密堆积模型假设 X···X 不变，由此预测键长：BF₃ 中 F···F 为 226 pm，算出 BF₄⁻ 的 B–F 键长 138.5 pm，实测 138.2 pm。',
    },
    {
      tex: String.raw`S_\pi=\Bigl\langle 2p_z(\mathrm B)\,\Big|\,\tfrac{1}{\sqrt3}\sum_{i=1}^{3}np_z(\mathrm X_i)\Bigr\rangle`,
      note: 'B 的空 2p(z) 与三个卤素 p(z) 同相组合的重叠积分，用 Slater 轨道计算，只对平面构型。',
    },
  ],
  conventions: [
    '轨道能量用扩展 Hückel 法计算，只作定性示意；形变能、相互作用能和键能取自文献的密度泛函计算，不是本页算的。',
    '弯折角是 B–X 键与原来平面的夹角：0° 是平面，19.5° 是正四面体的角度。文献中 NH₃ 加合物的 X–B–X 角之和约 342°，相当于约 14°。',
    'z 轴垂直于分子平面，碱从上方（+z）靠近，所以三个卤素向下弯。',
    '“得到的电子”按 Mulliken 方法计算：重叠部分的电子平分给两个原子，数值依赖方法，只用来比较三个分子。',
    '能量为负表示稳定。条形图的长度表示绝对值，数字带符号。',
  ],
  steps: [
    { title: '空轨道', text: '默认显示 BF₃ 的 LUMO：主要是 B 的 2p(z)，在平面上下各有一个大瓣，与卤素之间有节面。碱的孤对电子就从这里进入。' },
    { title: 'π 键的作用', text: '取消勾选“保留 B 2p(z) 与卤素的作用”：三种卤化硼的 LUMO 都落到同一高度，即单独的 B 2p。再勾选回来，看 LUMO 被抬高多少。把“显示的轨道”换成 π 成键轨道，看卤素怎样给出电子。' },
    { title: '弯成锥形', text: '拖动弯折角到 14° 左右。LUMO 降低，并偏向碱的一侧，因为 2p(z) 混入了 B 的 2s。这对成键有利，但弯折本身要付出能量。' },
    { title: '比较四种解释', text: '依次切换“解释”，看右侧的条形图、论点和反对意见。注意哪些量真的按 F、Cl、Br 单调变化。' },
    { title: '形变能', text: '选“形变能”：三个相互作用能相差不到 5%，形变能却明显递减，它决定了键能的次序。' },
    { title: '配体紧密堆积', text: '勾选“X···X 距离不变”，再拖动弯折角：B–X 键随之伸长。这个简单模型还能预测 BF₄⁻ 和 BCl₄⁻ 的键长。' },
    { title: '弱碱', text: 'CO 这样的弱碱几乎不使 BX₃ 弯折，形变能不起作用，于是次序反过来。任何一种解释都要能同时说明这两种情况。' },
  ],
  crossLinks: ['inorganic/acid-base/lewis-adduct', 'inorganic/molecular-shape/vsepr'],
  prerequisites: ['inorganic/molecular-orbitals/polyatomic-mo'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 6 章，6.4 与 6.4.6（酸性次序与 π 键），习题 6.42；第 3 章，3.2.4 Ligand Close Packing（表 3.7）',
    'D. Rodrigues Silva, L. de Azevedo Santos, M. P. Freitas, C. Fonseca Guerra, T. A. Hamlin, Nature and Strength of Lewis Acid/Base Interaction in Boron and Nitrogen Trihalides, Chem. Asian J. 2020, 15, 4043–4054',
    'B. D. Rowsell, R. J. Gillespie, G. L. Heard, Ligand Close-Packing and the Lewis Acidity of BF₃ and BCl₃, Inorg. Chem. 1999, 38, 4659–4662（摘要）',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：图表 1.3 与 2.9（轨道参数）',
    'NIST Computational Chemistry Comparison and Benchmark Database, SRD 101（实验键长）',
  ],
};

export default item;
