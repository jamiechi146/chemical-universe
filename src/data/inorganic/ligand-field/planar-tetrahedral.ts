// IN-K61 四配位几何的互变（知识页，correlation-diagram 的 levels 模式，模型 NiH₄ 的扩展 Hückel 计算）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { CorrelationData } from '../../../knowledge/correlation.ts';
import { geoShape, geoSource, TETRAHEDRAL } from '../../../knowledge/geolevels.ts';

const S = 'Albright 第 2 版，16.4';
const Td: [number, number] = [TETRAHEDRAL, TETRAHEDRAL];
const build = { kind: 'ml4' as const, el: 'Ni', L: 'H', r: 1.5 };
const data: CorrelationData = {
  mode: 'levels',
  cases: [
    {
      id: 'NiH4', label: '模型 NiH₄',
      source: geoSource({
        build, range: [TETRAHEDRAL, 180], steps: 18, show: ['1a1', '1e', '1b2', '1b1', '2a1', '2e', '2b2'],
        about: {
          '1a1': { alias: 'M–L 成键', note: '全对称的成键轨道，随角度变化很小。' },
          '1e': { alias: 'M–L 成键（主要是 p）', note: '平面形时金属只能用 p(x)、p(y) 成键。离开平面后 d(xz)、d(yz) 也能参与，能量明显下降。' },
          '1b2': { alias: 'M–L 成键（x²−y²）', note: '平面形时 x²−y² 正对四个配体，成键最强；离开平面后重叠变小，能量升高。' },
          '1b1': { alias: 'd(xy)', note: '在整条路径上与配体的 σ 轨道没有重叠，能量不变。' },
          '2a1': { alias: 'd(z²)', note: '平面形时略带反键性，由 4s 混合抵消了大部分。四面体中配体落在它的节面上，变成非键。' },
          '2e': { alias: 'd(xz)、d(yz)', note: '平面形时是非键轨道。配体离开平面后与它们重叠，它们变成反键，能量上升。' },
          '2b2': { alias: 'd(x²−y²)', note: '平面形时是很高的反键轨道。配体离开平面后重叠变小，能量急剧下降，最后与 2e 合成四面体的 2t₂。' },
        },
      }),
      shape: geoShape(build),
      x: { label: '反式 L–M–L 键角', unit: '°', start: 180 }, y: { label: 'E', unit: 'eV', digits: 2 }, ends: ['四面体', '平面四方形'],
      electrons: { min: 0, max: 10, start: 8, label: 'd 电子数', offset: 8 },
      spins: { high: ['1b1', '2a1', '2e', '2b2'] }, sum: true, sel: '2b2', noncrossing: true,
      examples: [
        { e: 0, name: 'd⁰（如 TiCl₄）', x: Td, src: S },
        { e: 2, high: true, name: '高自旋 d²（如 Cr(CH₃)₄）', x: Td, src: S },
        { e: 4, high: true, name: '高自旋 d⁴', x: [180, 180], note: '四个电子分占 xy、xz、yz、z²，最高的 x²−y² 空着。', src: S },
        { e: 8, high: false, name: '低自旋 d⁸', x: [180, 180], note: '八个电子恰好填满四个较低的轨道，x²−y² 空着，共 16 个价电子。', src: S },
        { e: 8, high: true, name: '高自旋 d⁸', x: Td, note: '一个电子被迫进入 x²−y²，平面形就不再有利。', src: S },
        { e: 10, name: 'd¹⁰（如 Ni(CO)₄）', x: Td, note: '反键的 x²−y² 也填满，四面体中它低得多。共 18 个价电子。', src: S },
      ],
      note: 'd⁸ 的两种自旋态对应两种形状：同一条路径上既要变形，又要改变自旋。单重态 d⁸ 沿这条路径互变时，占据轨道与空轨道相交，热反应是对称禁阻的。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'planar-tetrahedral',
  title: '四配位几何的互变与轨道相关图（Square planar–tetrahedral interconversion）',
  viz: 'correlation-diagram',
  data,
  defaults: { case: 'NiH4', x: 180, e: 8, sel: '2b2', high: false, sum: true },
  qualitative: true,
  formulas: [
    { tex: String.raw`D_{4h}\ \longrightarrow\ D_{2d}\ \longrightarrow\ T_d`, note: '两个反式 L–M–L 键角同时从 180° 减小到 109.5°，沿途保持 D₂d 对称性。相关线只能连接在 D₂d 中对称性相同的轨道，同一种对称性的曲线不相交。' },
    { tex: String.raw`\begin{aligned}b_{1g}+e_g&\to b_2+e\to t_2\\ a_{1g}+b_{2g}&\to a_1+b_1\to e\end{aligned}`, note: '五个 d 轨道从平面形经 D₂d 到四面体的去向：平面形最高的 x²−y² 与原本非键的 xz、yz 合成四面体的 t₂，z² 与 xy 合成 e。' },
    { tex: String.raw`E(\theta)\approx\sum_i n_i\,\varepsilon_i(\theta)`, note: '用占据轨道能量之和比较形状。它不含电子成对能，所以可以比较同一自旋态的不同形状，不能比较高自旋与低自旋哪个更稳定。' },
  ],
  conventions: [
    '模型配体是 H，只有 σ 作用；Ni–H 取 1.50 Å 且保持不变（示意）。真实的高自旋四面体 Ni(II) 键更长，例如 Ni–Br 平面形 2.30 Å、四面体 2.36 Å（Albright 表 16.1）。',
    '配体位于 xz 和 yz 平面内。这样取坐标时，指向配体的 x²−y² 在 D₂d 中属于 b₂，xy 属于 b₁。Albright 的图沿用平面形的下标，两个名称互换。',
    'H 的参数来自 Albright 的图表；Ni 的参数取自程序 YAeHMOP 的参数文件（文件没有写明原始文献，待核实）。结果是定性示意。',
    '电子数按离子法：四个 H⁻ 提供 8 个电子，填在三组成键轨道中，其余是 d 电子。',
  ],
  steps: [
    { title: '平面四方形', text: '默认是低自旋 d⁸，键角 180°。高亮的 x²−y² 正对四个配体，能量远高于其他 d 轨道，而且是空的。' },
    { title: '拖向四面体', text: '减小键角：x²−y² 急剧下降，xz、yz 上升，三者在 109.5° 汇合成 t₂；z² 与 xy 汇合成 e。' },
    { title: '低自旋 d⁸', text: '看下方的能量之和：最低点在 180°。上升的 xz、yz 是满的，下降的 x²−y² 是空的，所以保持平面。' },
    { title: '高自旋 d⁸', text: '勾选“高自旋”：x²−y² 有了一个电子，最低点移向四面体一侧。Ni(II) 用体积大的弱场配体时就是这种情况。' },
    { title: '其他电子数', text: '依次试 d⁰、d¹⁰：四面体最好。低自旋 d⁶ 的最低点落在两者之间，说明两个极端都不稳定。Albright 引用的计算也得到畸变的结构，不过是另一种 D₂d 形变：两个键角变小，另外四个变大。' },
    { title: 'd⁹', text: 'd⁹ 的能量曲线最低点也在中间：Cu(II) 的四配位结构从平面形到扁四面体都有。' },
  ],
  crossLinks: ['inorganic/isomerization/planar-tetrahedral-isomerization'],
  prerequisites: ['inorganic/ligand-field/crystal-field-shapes', 'inorganic/molecular-orbitals/walsh'],
  sources: [
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 16 章，16.2 The Square Planar ML₄ Molecule，16.4 The Square Planar–Tetrahedral ML₄ Interconversion（图 16.4、表 16.1）',
    'YAeHMOP 程序的参数文件 eht_parms.dat，github.com/greglandrum/yaehmop（Ni 的扩展 Hückel 参数）',
  ],
};

export default item;
