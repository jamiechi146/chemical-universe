// IN-K45 手性配合物（Δ 与 Λ）（知识页，可视化类型 molecule-3d 的 coord-chiral 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import { TRIS, type ChiralData } from '../../../knowledge/complex.ts';

const M = 'G. L. Miessler 等, Inorganic Chemistry, 5th ed.：';

const data: ChiralData = {
  mode: 'coord-chiral',
  complexes: [
    { id: 'co-en3', name: '[Co(en)₃]³⁺', metal: 'Co', rings: TRIS.map((at) => ({ at, kind: 'en' as const })), mono: [], note: '三个 en 像螺旋桨的三片桨叶。', source: `${M}9.3.5，图 9.14、9.15` },
    { id: 'cr-ox3', name: '[Cr(ox)₃]³⁻', metal: 'Cr', rings: TRIS.map((at) => ({ at, kind: 'ox' as const })), mono: [], note: '草酸根（ox）的环是平的，但三个环的排列仍然有手性。', source: `${M}9.3.5；习题 4 章（[Cr(C₂O₄)₃]³⁻ 的点群）` },
    { id: 'cis-en2', name: '顺式-[CoCl₂(en)₂]⁺', metal: 'Co', rings: [TRIS[0], TRIS[1]].map((at) => ({ at, kind: 'en' as const })), mono: [{ at: 0, kind: 'Cl' }, { at: 3, kind: 'Cl' }], note: '只有两个螯合环，也足以产生手性。', source: `${M}例 9.3` },
    { id: 'trans-en2', name: '反式-[CoCl₂(en)₂]⁺', metal: 'Co', rings: [{ at: [1, 2], kind: 'en' }, { at: [3, 4], kind: 'en' }], mono: [{ at: 0, kind: 'Cl' }, { at: 5, kind: 'Cl' }], note: '两个环在同一平面上，这个平面就是对称面。这里不考虑 en 环自身的扭曲。', source: `${M}9.3.5` },
    { id: 'co-edta', name: '[Co(edta)]⁻', metal: 'Co', rings: [{ at: [3, 2], kind: 'en' }, { at: [3, 4], kind: 'gly' }, { at: [3, 0], kind: 'gly' }, { at: [2, 1], kind: 'gly' }, { at: [2, 5], kind: 'gly' }], mono: [], note: 'edta 用 2 个 N 和 4 个 O 配位，形成 5 个环。环 1（N–N）与其他环都共用 N，所以不参与判定；环的编号是任意的。', source: `${M}9.3.5，图 9.16` },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'chiral-complexes',
  title: '手性配合物：Δ 与 Λ（Chiral complexes）',
  viz: 'molecule-3d',
  data,
  defaults: { cpx: 'co-en3', hand: '1', both: false, pair: '0-1', view: 'front' },
  formulas: [
    {
      tex: String.raw`\chi=\operatorname{sgn}\left[(\mathbf w\times\mathbf u)\cdot(\mathbf p_u-\mathbf p_w)\right],\qquad \mathbf u\cdot\mathbf w>0`,
      note: 'u、w 是两个螯合环的“配位原子–配位原子”连线的方向，p_u − p_w 是沿公垂线从后一条线指向前一条线的矢量。χ = −1（顺时针）为 Δ，χ = +1（逆时针）为 Λ。只用于不共用配位原子、又不共面的两个环；对调两条线，结果不变。',
    },
    {
      tex: String.raw`\text{手性}\iff\text{没有 }S_n\text{ 轴}\quad(S_1=\sigma,\ S_2=i)`,
      note: '判断分子有没有手性的一般条件。把螯合环看成平的，只看环的排列时，[M(L–L)₃] 的点群是 D₃，只有旋转轴，所以有手性。',
    },
  ],
  conventions: [
    '从前往后看：前面的线相对后面的线顺时针转不超过 90°，记作 Δ（delta）；逆时针记作 Λ（lambda）。',
    '每一对不共用配位原子、又不共面的环给出一个字母。所有字母相同时只写一个；不同时全部写出，次序任意。',
    'Δ、Λ 只描述空间排列，不表示旋光方向。旋光的正负还随波长改变，要靠实验测定。',
    'Δ、Λ 描述螯合环的排列，R、S 描述有四个不同取代基的原子，两套记号各自独立。',
    '键长和 90° 的螯合角都是示意；真实 en 环的 N–Co–N 角略小于 90°。',
  ],
  steps: [
    { title: '默认：两条线怎样比较', text: '画面正对着两个环。红线连接前面那个环的两个 N，蓝线连接后面那个环的两个 N，虚线是把蓝线平移到前面。从虚线到红线顺时针转 60°，所以是 Δ。' },
    { title: '看成螺旋桨', text: '把“视角”换成“沿三重轴看”：三片桨叶从前到后都沿顺时针方向倾斜，像右手螺旋。这也是 Δ。' },
    { title: '换成镜像', text: '把“结构”换成“镜像”，每一对环的结果都变成 Λ。再打开“并排显示”：左右两个结构隔着镜面相对，怎样旋转都不能重合。' },
    { title: '两个环也够了', text: '选顺式-[CoCl₂(en)₂]⁺，只有一对环，仍有 Δ 和 Λ。换成反式，两个环共面，分子有对称面，就没有手性。' },
    { title: '环不必扭曲', text: '选 [Cr(ox)₃]³⁻：草酸根的环是平的，手性完全来自三个环的排列。' },
    { title: '一个配体，三个字母', text: '选 [Co(edta)]⁻。10 对环中只有 3 对符合条件，得到两种字母，要全部写出。教材图 9.16 的结构是 ΛΔΛ，与这里的原结构字母相同。' },
    { title: 'Δ 与 Λ 可以互变', text: '有些配合物会外消旋化：不断键的方式是三角扭转，断键的方式是先解离一个配位原子。Co(III)、Cr(III) 配合物反应慢，可以拆分成单一的对映体。' },
  ],
  crossLinks: ['inorganic/isomerization/trigonal-twist'],
  prerequisites: ['inorganic/coordination/coordination-isomers', 'organic/stereochemistry/chirality-cip'],
  sources: ['G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 9 章 9.3.3 Chirality、9.3.5 Combinations of Chelate Rings、9.3.8（拆分与旋光）'],
};

export default item;
