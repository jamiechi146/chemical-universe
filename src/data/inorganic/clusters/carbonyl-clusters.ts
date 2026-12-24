// IN-K89 金属羰基簇的电子计数（知识页，可视化类型 cluster-count）
import type { ClusterData } from '../../../knowledge/cluster.ts';
import { STRUCTURE_SOURCES as X } from '../../../knowledge/cluster-structures.ts';
import type { Knowledge } from '../../../knowledge/types.ts';

const MI = 'Miessler 第 5 版 15.4.4';
const AL = 'Albright 第 2 版';
const data: ClusterData = {
  mode: 'metal',
  species: [
    { id: 'os3', name: 'Os₃(CO)₁₂', vertices: [['Os', 3]], h: 0, co: 12, charge: 0, known: { N: 5, missing: 2 }, xyz: 'os3', source: `Crabtree 第 7 版 13.3；${X.os3}`, note: '三个锇组成三角形，可以看作三角双锥去掉两个顶端。' },
    { id: 'rh4', name: 'Rh₄(CO)₁₂', vertices: [['Rh', 4]], h: 0, co: 12, charge: 0, known: { N: 5, missing: 1 }, xyz: 'rh4', source: `${AL} 21、22 章；${X.rh4}`, note: '四个铑组成四面体，也就是三角双锥去掉一个顶端。3 个 CO 桥连两个铑，计数时与端基 CO 没有区别。' },
    { id: 'os5', name: 'Os₅(CO)₁₆', vertices: [['Os', 5]], h: 0, co: 16, charge: 0, known: { N: 5 }, source: `${MI} 表 15.12`, note: '五个锇占满三角双锥。' },
    { id: 'ru5c', name: 'Ru₅C(CO)₁₅', vertices: [['Ru', 5]], h: 0, co: 15, inner: 'C', charge: 0, known: { N: 6, missing: 1 }, xyz: 'ru5c', source: `${MI} 表 15.13、15.4.5；${X.ru5c}`, note: '五个钌组成四方锥。底面附近的碳原子把 4 个价电子全部交给簇。' },
    { id: 'rh6', name: 'Rh₆(CO)₁₆', vertices: [['Rh', 6]], h: 0, co: 16, charge: 0, known: { N: 6 }, xyz: 'rh6', source: `${MI} 表 15.13；${X.rh6}`, note: '7 对骨架电子离域在整个八面体上，与 B₆H₆²⁻ 相同。' },
    { id: 'ru6c', name: 'Ru₆C(CO)₁₇', vertices: [['Ru', 6]], h: 0, co: 17, inner: 'C', charge: 0, known: { N: 6 }, source: `${MI} 表 15.13、15.4.5`, note: '碳在八面体的中心。它的 2s、2p 轨道与簇的 a₁g、t₁u 骨架轨道对称性相同，只降低它们的能量，不增加成键轨道的数目。' },
    { id: 'os6', name: 'Os₆(CO)₁₈', vertices: [['Os', 6]], h: 0, co: 18, charge: 0, known: { N: 5, caps: 1 }, source: `${AL} 22.5（22.71）`, note: '它是三角双锥外加一个帽，也叫双帽四面体。加帽的金属不需要新的骨架成键轨道。' },
    { id: 'rh7', name: '[Rh₇(CO)₁₆]³⁻', vertices: [['Rh', 7]], h: 0, co: 16, charge: -3, known: { N: 6, caps: 1 }, source: `${MI} 表 15.13`, note: '七个铑组成加帽八面体。' },
    { id: 'h2os6', name: 'H₂Os₆(CO)₁₈', vertices: [['Os', 6]], h: 2, co: 18, charge: 0, known: { N: 6, missing: 1, caps: 1 }, source: `${MI} 表 15.13；${AL} 22.5（22.72）`, note: '它是加帽四方锥。加帽巢式与闭式八面体同样需要 7 对骨架电子，规则分不出实际取哪一种。' },
    { id: 'hfe4', name: '[Fe₄(CO)₁₃H]⁻', vertices: [['Fe', 4]], h: 1, co: 13, charge: -1, known: 'butterfly', source: `${MI} 表 15.13 的注`, note: '四个铁组成蝴蝶形，像缺两个顶点的八面体，但电子数是巢式的。Miessler 把它列为 Wade 规则预测不准的例子。' },
    { id: 'pt6', name: '[Pt₆(CO)₁₂]²⁻', vertices: [['Pt', 6]], h: 0, co: 12, charge: -2, known: 'prism', source: `${AL} 22.4（22.60）`, note: '六个铂组成三棱柱，不是八面体。电子数相同的镍簇 [Ni₆(CO)₁₂]²⁻ 接近八面体，说明两种形状的能量相差不大。' },
    { id: 'h2os3', name: 'H₂Os₃(CO)₁₀', vertices: [['Os', 3]], h: 2, co: 10, charge: 0, known: { N: 5, missing: 2 }, xyz: 'h2os3', source: X.h2os3, note: '46 个电子比 Os₃(CO)₁₂ 少 2 个。三角形只有 3 条边，多出来的一对成键电子属于两个氢桥连的那条边，这条边最短，常写成 Os=Os 或两个三中心两电子键。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'carbonyl-clusters',
  title: '金属羰基簇的电子计数（Electron counting in metal carbonyl clusters）',
  viz: 'cluster-count',
  data,
  defaults: { sp: 'os3', rule: 'ean', step: 4, de: 0, dv: 0, lig: true },
  formulas: [
    { tex: String.raw`T=\sum v_{\mathrm M}+2n_{\mathrm{CO}}+n_{\mathrm H}+v_{\text{inner}}-q`, note: 'T 是簇的价电子总数。v(M) 是中性金属的族数，每个 CO 给 2 个电子，不管是端基还是桥基；包在里面的原子交出全部价电子。' },
    { tex: String.raw`T=18n-2y\quad\Rightarrow\quad y=\tfrac12\left(18n-T\right)`, note: '18 电子规则（EAN 规则）：y 是金属–金属键数。每根键在两个金属上各算一次，所以要减去 2y。只有当每条边都能写成一根两中心两电子键时才成立，一般用于 n ≤ 5 的小簇。' },
    { tex: String.raw`T=15n\ \left(y=\tfrac32n\right)`, note: '上式的特例：每个金属正好与 3 个金属相邻的多面体，如四面体（60）和三棱柱（90）。' },
    { tex: String.raw`p=\tfrac12\left(T-12n\right)=N+1`, note: 'Wade–Mingos 规则：每个金属有 6 对电子用于金属–配体键或不成键，其余是骨架电子。N 是母体三角面多面体的顶点数。' },
    { tex: String.raw`\begin{gathered}T=14n+2\ \text{(closo)},\quad 14n+4\ \text{(nido)}\\ 14n+6\ \text{(arachno)},\quad 14n\ \text{(capped)}\end{gathered}`, note: '由上式得到。比主族簇的 4n + 2 等多 10n，因为金属多 5 个 d 轨道。加帽型是顶点比母体多 1 个的情形。' },
  ],
  conventions: [
    '配体按中性计，电荷单独加减，不指定金属的氧化态。',
    '“顶点的增减”是加上或去掉一个带 12 个骨架外电子的金属顶点，骨架电子数不变。',
    '标明“测得的晶体结构”的簇，坐标来自文献；其余的簇画等边骨架，配体由程序按互相推开的原则摆放，只是示意，不区分端基和桥基。',
    '距离小于 3.2 Å 的两个金属算作相邻，画一条边。边只表示相邻，不等于一根两电子键。',
  ],
  steps: [
    { title: '三角形：每条边一根键', text: '选 Os₃(CO)₁₂ 和 18 电子规则。3 × 8 + 12 × 2 = 48，比 54 少 6，需要 3 根 Os–Os 键，正好是三角形的三条边。' },
    { title: '四个和五个金属', text: '依次选 Rh₄(CO)₁₂（60 电子，6 条边）、Os₅(CO)₁₆（72 电子，9 条边）和 Ru₅C(CO)₁₅（74 电子，8 条边）。两种规则都成立，得到同样的形状。' },
    { title: '六个金属：18 电子规则失效', text: '选 Rh₆(CO)₁₆。86 个电子要求 11 根键，但八面体有 12 条边。换成 Wade–Mingos 规则：86 − 72 = 14，即 7 对骨架电子，正好是闭式八面体，与 B₆H₆²⁻ 一样。' },
    { title: '加电子，骨架打开', text: '在 Wade–Mingos 规则下，把 Os₅(CO)₁₆ 的骨架电子对加 1：三角双锥变成四方锥，少一条边。这与 18 电子规则一致：多 2 个电子，就少一根金属–金属键。' },
    { title: '加帽与包在里面的原子', text: '比较 Os₆(CO)₁₈、[Rh₇(CO)₁₆]³⁻ 与 Rh₆(CO)₁₆，再看 Ru₆C(CO)₁₇。帽和中心的碳都不增加骨架成键轨道：帽只多带 12 个骨架外电子，碳只交出 4 个价电子。' },
    { title: '规则失败的例子', text: '选 [Fe₄(CO)₁₃H]⁻、[Pt₆(CO)₁₂]²⁻ 和 H₂Os₆(CO)₁₈，比较程序给出的预测与已知结构。电子数只限定可能的形状；形状能量接近时，配体和金属的种类也起作用。' },
  ],
  crossLinks: ['inorganic/clusters/wade-rules', 'inorganic/organometallic-bonding/isolobal', 'organic/organometallic-concepts/electron-counting'],
  prerequisites: ['inorganic/clusters/wade-rules', 'inorganic/organometallic-bonding/isolobal'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 15 章，15.4.4 Carbonyl Clusters、15.4.5 Carbon-Centered Clusters（表 15.11–15.13）',
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 13 章，13.3 Clusters and Nanoparticles（式 13.7）',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 22 章，22.1、22.3–22.5',
    `晶体结构（Crystallography Open Database）：${['os3', 'rh4', 'ru5c', 'rh6', 'h2os3'].map((k) => X[k]).join('；')}`,
  ],
};

export default item;
