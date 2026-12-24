// IN-K48 螯合环的构象（δ 与 λ）（知识页，可视化类型 molecule-3d 的 coord-chelate 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { ChelateData } from '../../../knowledge/complex.ts';

const data: ChelateData = {
  mode: 'coord-chelate',
  metal: 'Co',
  gap: 7.5,
  gapSource: 'G. L. Miessler 等, Inorganic Chemistry, 5th ed.：9.3.6（引 Corey 与 Bailar 的计算：Δ(λλλ) 比 Δ(δδδ) 稳定 7.5 kJ/mol）。平均分给三个环是本页的简化',
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'chelate-conformation',
  title: '螯合环的构象：δ 与 λ（Chelate ring conformations）',
  viz: 'molecule-3d',
  data,
  defaults: { sys: 'ring', tau: 50, hand: 'L', r1: 'd', r2: 'd', r3: 'd', T: 298, view: 'front', H: false },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\tau(\text{N–C–C–N})>0\Rightarrow\delta,\qquad \tau<0\Rightarrow\lambda`,
      note: 'τ 是 en 环上 N–C–C–N 的扭转角，沿 C–C 键看，从前面的 C–N 键顺时针转到后面的为正。它与“C–C 线相对 N–N 线”的判定结果一致，程序对 −60° 到 60° 逐一核对过。适用于有二重轴的五元 en 环。',
    },
    {
      tex: String.raw`x_k=\frac{g_k\,e^{-k\varepsilon/RT}}{\sum_j g_j\,e^{-j\varepsilon/RT}},\qquad g=1,3,3,1`,
      note: 'k 是 ob 环的个数，gₖ 是排法数，ε 是一个 ob 环比 lel 环多出的能量。假设三个环互不影响，每个 ob 环多出的能量相同，并取 ε = 7.5/3 = 2.5 kJ/mol。这是估算，不是实验测得的分布。',
    },
  ],
  conventions: [
    '从环外朝金属看：C–C 线在前，N–N 线在后。C–C 线相对 N–N 线顺时针转是 δ，逆时针是 λ。规则与 Δ、Λ 相同，只是换成小写字母。',
    '在三（乙二胺）配合物中，C–C 键近于平行三重轴的环叫 lel（来自 parallel），倾斜的叫 ob（来自 oblique）。程序以 30° 为界。',
    '环的几何是示意：M–N 2.00 Å、N–C 1.49 Å、C–C 1.51 Å，单环和三环都取 N–M–N 90°，三环图中扭转角固定为 ±50°。',
    '写法 Λ(δδλ) 中，大写字母是三个环的排列，括号里是每个环的构象。',
  ],
  steps: [
    { title: '默认：δ 构象', text: '画面从环外看向金属。红色的 C–C 线相对蓝色的 N–N 线顺时针转，是 δ。虚线是把 N–N 线平移到前面。' },
    { title: '变成 λ', text: '把扭转角从 50° 拖到 −50°，中间经过 0°。0° 时五个原子共面，没有手性；到负值就成了 λ。δ 与 λ 互为镜像，单独一个环时能量相同。' },
    { title: '为什么不是平面', text: '打开“显示氢原子”，把扭转角调到 0°：相邻两个 C 上的氢互相重叠，N–C–C 角也偏大。扭开以后两者都缓解，这与环己烷不取平面是同样的道理。' },
    { title: '三个环放在一起', text: '把“显示”换成 [Co(en)₃]³⁺，默认是 Λ(δδδ)。三个 C–C 键都近于平行三重轴，全是 lel。换成“垂直于三重轴看”更清楚。' },
    { title: '改变环的构象或螺旋桨的手性', text: '把一个环改成 λ，它就变成 ob。把螺旋桨换成 Δ，关系正好相反：λ 环是 lel，δ 环是 ob。Λ(δδδ) 与 Δ(λλλ) 互为镜像，Λ(δδδ) 与 Δ(δδδ) 却不是，所以能量不同。' },
    { title: '能量最低的不一定最多', text: 'lel₃ 能量最低，因为相邻配体的 NH₂ 之间排斥较小。但 lel₂ob 有 3 种排法，能量只高一点，在室温下反而最多。把温度调低，lel₃ 会超过它。教材给出的实验结果也是溶液中 Λ(δδλ) 最多。' },
  ],
  crossLinks: ['organic/conformation/acyclic-conformations'],
  prerequisites: ['inorganic/coordination/chiral-complexes'],
  sources: ['G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 9 章 9.3.6 Ligand Ring Conformation，图 9.17'],
};

export default item;
