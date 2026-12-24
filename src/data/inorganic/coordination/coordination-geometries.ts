// IN-K43 配位数与配位几何（知识页，可视化类型 molecule-3d 的 coord-poly 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { LigandKind, PolyData, PolyExample, Shape } from '../../../knowledge/complex.ts';

const M = (s: string) => `Miessler 第 5 版 ${s}`;
const ex = (id: string, shape: Shape, name: string, metal: string, ligands: LigandKind | LigandKind[], source: string, more: Partial<PolyExample> = {}): PolyExample => ({ id, shape, name, metal, ligands, source: M(source), ...more });

const data: PolyData = {
  mode: 'coord-poly',
  examples: [
    ex('ag-nh3', 'line', '[Ag(NH₃)₂]⁺', 'Ag', 'NH3', '9.4.1', { note: 'Ag⁺ 是 d¹⁰ 离子。氯化银溶于氨水，生成的就是它。' }),
    ex('cu-cl2', 'line', '[CuCl₂]⁻', 'Cu', 'Cl', '9.4.1', { note: 'Cu⁺ 也是 d¹⁰ 离子。' }),
    ex('au-cn2', 'line', '[Au(CN)₂]⁻', 'Au', 'CN', '9.4.1'),
    ex('au-p3', 'triangle', '[Au(PPh₃)₃]⁺', 'Au', 'P', '9.4.1', { donorOnly: true, note: '配体很大时，周围放不下更多配体，配位数就低。' }),
    ex('fe-n3', 'triangle', 'Fe[N(SiMe₃)₂]₃', 'Fe', 'N', '9.4.1', { donorOnly: true }),
    ex('co-cl4', 'tetrahedron', '[CoCl₄]²⁻', 'Co', 'Cl', '9.4.2'),
    ex('ni-co4', 'tetrahedron', 'Ni(CO)₄', 'Ni', 'CO', '9.4.2', { note: 'd⁰ 和 d¹⁰ 的四配位化合物常是四面体。' }),
    ex('mno4', 'tetrahedron', 'MnO₄⁻', 'Mn', 'O', '9.4.2', { note: '图中只画出原子位置，没有区分 Mn–O 键的键级。' }),
    ex('pt-cl4', 'square', '[PtCl₄]²⁻', 'Pt', 'Cl', '9.4.2，图 9.28', { note: '只看配体间的排斥，四面体更好。Pt²⁺ 是 d⁸ 离子，平面四方形时 d 电子的能量更低，所以采取了排斥更大的形状。' }),
    ex('ni-cn4', 'square', '[Ni(CN)₄]²⁻', 'Ni', 'CN', '9.4.2', { note: 'Ni²⁺ 也是 d⁸。换成 Cl⁻，[NiCl₄]²⁻ 却是四面体，可见形状还与配体有关。' }),
    ex('fe-co5', 'tbp', 'Fe(CO)₅', 'Fe', 'CO', '9.4.3', { note: '它的 ¹³C NMR 只有一个信号，说明轴向和赤道的 CO 在快速交换位置。' }),
    ex('cu-cl5', 'tbp', '[CuCl₅]³⁻', 'Cu', 'Cl', '9.4.3 与 10.6'),
    ex('cu-nh5', 'spy', '[Cu(NH₃)₅]²⁺', 'Cu', 'NH3', '9.4.3', { note: '在液氨中有证据表明它是四方锥。' }),
    ex('vo-acac', 'spy', 'VO(acac)₂', 'V', 'O', '9.4.3', { donorOnly: true, note: '锥顶是以双键结合的 O，底面是两个乙酰丙酮根的 4 个 O。' }),
    ex('cr-h2o6', 'octahedron', '[Cr(H₂O)₆]³⁺', 'Cr', 'H2O', '9.3.7'),
    ex('co-no26', 'octahedron', '[Co(NO₂)₆]³⁻', 'Co', 'NO2', '9.4.4，图 9.30'),
    ex('cu-nh4', 'octahedron', '[Cu(NH₃)₄(H₂O)₂]²⁺', 'Cu', ['H2O', 'H2O', 'NH3', 'NH3', 'NH3', 'NH3'], '10.5', { long: [0, 1], note: '这是拉长的八面体：4 个 NH₃ 在平面上，两个 H₂O 在上下较远处（图中拉长的程度是示意）。铜氨溶液中的深蓝色离子就是它，常简写成 [Cu(NH₃)₄]²⁺。表中的角度和排斥能按正八面体计算。' }),
    ex('re-s6', 'prism', 'Re[S₂C₂(C₆H₅)₂]₃', 'Re', 'S', '9.4.4，图 9.32', { donorOnly: true, note: '这是第一个用 X 射线确定的三棱柱配合物。上下两个三角形对齐；扭转 60° 就成了八面体。' }),
    ex('uo2f5', 'pbp', '[UO₂F₅]³⁻', 'U', ['O', 'O', 'F', 'F', 'F', 'F', 'F'], '9.4.5', { note: '两个 O 在轴向，5 个 F 在赤道平面上。' }),
    ex('if7', 'pbp', 'IF₇', 'I', 'F', '9.4.5', { note: '主族元素也有同样的形状。' }),
    ex('w-co4br3', 'coct', '[W(CO)₄Br₃]⁻', 'W', ['CO', 'CO', 'CO', 'CO', 'Br', 'Br', 'Br'], '9.4.5，图 9.33', { note: '一个 CO 盖在另外 3 个 CO 组成的三角形面上。' }),
    ex('nbf7', 'ctp', '[NbF₇]²⁻', 'Nb', 'F', '9.4.5，图 9.33', { note: '第 7 个 F 盖在三棱柱的一个矩形面上。' }),
    ex('yb-nh8', 'sap', '[Yb(NH₃)₈]³⁺', 'Yb', 'NH3', '9.4.6', { note: '上下两个正方形错开 45°。' }),
    ex('zr-f8', 'sap', 'Na₇Zr₆F₃₁ 中的 ZrF₈ 单元', 'Zr', 'F', '9.4.6'),
    ex('zr-acac', 'dodecahedron', 'Zr(acac)₂(NO₃)₂', 'Zr', 'O', '9.4.6', { donorOnly: true, note: '4 个配体各用两个 O 配位。' }),
    ex('cscl', 'cube', 'CsCl 晶体中的 Cs⁺', 'Cs', 'Cl', '9.4.6', { note: '立方体配位只出现在离子晶体里，没有在独立的配合物中见到。' }),
    ex('reh9', 'ttp', '[ReH₉]²⁻', 'Re', 'H', '9.4.7，图 9.35', { note: 'H⁻ 很小，9 个才放得下。结构由中子衍射确认。' }),
    ex('la-nh9', 'csap', '[La(NH₃)₉]³⁺', 'La', 'NH3', '9.4.7，图 9.35', { note: 'La³⁺ 半径大，能容纳 9 个配体。' }),
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'coordination-geometries',
  title: '配位数与配位几何（Coordination numbers and geometries）',
  viz: 'molecule-3d',
  data,
  defaults: { cn: 6, shape: 'octahedron', ex: 'cr-h2o6', faces: true, ang: true },
  formulas: [
    {
      tex: String.raw`E_{\text{排斥}}=\sum_{i<j}\frac{1}{r_{ij}^{\,6}}`,
      note: '把每个配位原子看成单位球面上的一个点，rᵢⱼ 是两点间的距离。只比较配体间排斥的相对大小，不包括金属的 d 电子、配体大小不同和晶体堆积。指数 6 是模型的选择；换指数后数值会变，配位数 5、7、8、9 中差别很小的几种形状，次序也可能变。',
    },
    {
      tex: String.raw`\cos\theta_{\text{四面体}}=-\tfrac13\;\Rightarrow\;\theta=109.5^\circ`,
      note: '正四面体的键角。它和八面体的 90° 一样由对称性固定，与配体无关。只适用于 4 个配体完全相同、没有变形的情形。',
    },
  ],
  conventions: [
    '配位数（coordination number）是直接与中心原子相连的配位原子数，不是配体数：一个双齿配体算 2。',
    '多面体的种类由对称性规定。对称性没有定下来的角度（例如四方锥底面与轴的夹角），取配体间排斥最小的数值，由程序算出。真实配合物的角度会与它相差几度。',
    '键长统一画，不按比例。配体很大的例子只画配位原子，并在说明中写明。',
    '“相邻键角”指多面体的一条棱所对的 配体–金属–配体 键角。',
  ],
  steps: [
    { title: '默认：八面体', text: '配位数 6 最常见，几乎都是八面体：6 个配体等价，相邻键角都是 90°。拖动图形，可以看到 8 个三角形的面。' },
    { title: '配位数 2 和 4：中学常见的例子', text: '把配位数调到 2：[Ag(NH₃)₂]⁺ 是直线形。再调到 4，在“四面体”和“平面四方形”之间切换。右栏显示四面体的配体间排斥小得多。' },
    { title: '为什么还有平面四方形', text: '选 [PtCl₄]²⁻。它的配体间排斥比四面体大，却很稳定，说明形状不只由排斥决定：d⁸ 离子排成平面四方形时，d 电子的能量更低。' },
    { title: '铜氨配离子', text: '在八面体中选 [Cu(NH₃)₄(H₂O)₂]²⁺。平面上 4 个 NH₃ 较近，上下两个 H₂O 较远，所以常被简写成四配位。' },
    { title: '配位数 5：两种形状几乎一样好', text: '把配位数调到 5，比较三角双锥和四方锥。两者的排斥只差约 1.5%，所以容易互相转变，Fe(CO)₅ 的配体就在快速交换位置。' },
    { title: '八面体与三棱柱', text: '在配位数 6 中切换到三棱柱：上下两个三角形对齐，配体靠得更近，排斥大约多 24%。只有少数配合物是三棱柱，例如二硫烯（dithiolene）配体的铼配合物。' },
    { title: '配位数 7 到 9', text: '继续调大配位数。每个配位数都有两三种形状，排斥相差不到约 1.5%（立方体除外，它大约多 11%）。这类配合物多见于半径大的金属：第二、三过渡系和镧系、锕系。' },
  ],
  crossLinks: ['inorganic/octahedral-substitution/copper-ammine', 'inorganic/octahedral-substitution/silver-ammine'],
  prerequisites: ['inorganic/molecular-shape/vsepr'],
  sources: ['G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 9 章 9.4 Coordination Numbers and Structures；第 10 章 10.5（铜氨配离子的拉长）、10.6'],
};

export default item;
