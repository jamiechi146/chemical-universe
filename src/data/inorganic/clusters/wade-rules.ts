// IN-K88 硼烷与 Wade 规则（知识页，可视化类型 cluster-count）
import type { ClusterData } from '../../../knowledge/cluster.ts';
import { STRUCTURE_SOURCES as X } from '../../../knowledge/cluster-structures.ts';
import type { Knowledge } from '../../../knowledge/types.ts';

const MI = 'Miessler 第 5 版 15.4';
const AL = 'Albright 第 2 版 22.3';
const data: ClusterData = {
  mode: 'main',
  species: [
    { id: 'b6h6', name: 'B₆H₆²⁻', vertices: [['B', 6]], h: 6, charge: -2, known: { N: 6 }, xyz: 'b6h6', source: `${MI} 表 15.8；${X.b6h6}`, note: '六个硼占满八面体的全部顶点。' },
    { id: 'b7h7', name: 'B₇H₇²⁻', vertices: [['B', 7]], h: 7, charge: -2, known: { N: 7 }, source: `${MI} 表 15.8、图 15.14`, note: '七个硼组成五角双锥。' },
    { id: 'b10h10', name: 'B₁₀H₁₀²⁻', vertices: [['B', 10]], h: 10, charge: -2, known: { N: 10 }, xyz: 'b10h10', source: `${MI} 图 15.15；${X.b10h10}`, note: '两个帽上的硼只有 4 个相邻硼，其余 8 个硼各有 5 个。' },
    { id: 'b12h12', name: 'B₁₂H₁₂²⁻', vertices: [['B', 12]], h: 12, charge: -2, known: { N: 12 }, xyz: 'b12h12', source: `${AL}（22.21）；${X.b12h12}`, note: '十二个硼完全等价。这个 −2 价离子先由分子轨道理论预言，后来才合成出来。' },
    { id: 'c2b4h6', name: 'C₂B₄H₆', vertices: [['C', 2], ['B', 4]], h: 6, charge: 0, known: { N: 6 }, carbons: 'trans', source: `${MI}.2；${AL}（1,6-异构体比 1,2-异构体稳定）`, note: 'CH⁺ 与 BH 等电子，所以它与 B₆H₆²⁻ 形状相同。图中是较稳定的 1,6-异构体，两个碳处在对位。' },
    { id: 'c2b10h12', name: 'C₂B₁₀H₁₂', vertices: [['C', 2], ['B', 10]], h: 12, charge: 0, known: { N: 12 }, carbons: 'adjacent', source: `${MI} 表 15.9`, note: '它与 B₁₂H₁₂²⁻ 等电子。图中是两个碳相邻的 1,2-异构体。' },
    { id: 'b5h9', name: 'B₅H₉', vertices: [['B', 5]], h: 9, charge: 0, known: { N: 6, missing: 1 }, xyz: 'b5h9', source: `${MI} 表 15.8、图 8.15；${X.b5h9}`, note: '五个硼组成四方锥，另外 4 个氢桥在底面的四条边上。' },
    { id: 'b6h10', name: 'B₆H₁₀', vertices: [['B', 6]], h: 10, charge: 0, known: { N: 7, missing: 1 }, bridges: 4, source: `${MI} 表 15.8、图 15.14`, note: '六个硼组成五角锥。它也有 6 个硼，但比 B₆H₆²⁻ 多一对骨架电子，所以笼子打开了。' },
    { id: 'c2b4h8', name: 'C₂B₄H₈', vertices: [['C', 2], ['B', 4]], h: 8, charge: 0, known: { N: 7, missing: 1 }, carbons: 'adjacent', bridges: 2, source: `${MI} 图 15.16；${AL}（22.11）`, note: '六个骨架原子组成五角锥，两个碳在底面相邻。' },
    { id: 'b10h14', name: 'B₁₀H₁₄', vertices: [['B', 10]], h: 14, charge: 0, known: { N: 11, missing: 1 }, xyz: 'b10h14', bridges: 4, source: `${MI} 例 15.4、图 15.15；${X.b10h14}`, note: '十八面体去掉有 6 个邻居的顶点，留下一个船形开口。' },
    { id: 'b4h10', name: 'B₄H₁₀', vertices: [['B', 4]], h: 10, charge: 0, known: { N: 6, missing: 2 }, xyz: 'b4h10', source: `${MI} 表 15.8、图 8.15；${X.b4h10}`, note: '八面体去掉两个相邻的顶点，剩下蝴蝶形。' },
    { id: 'b9h15', name: 'B₉H₁₅', vertices: [['B', 9]], h: 15, charge: 0, known: { N: 11, missing: 2 }, xyz: 'b9h15', source: `${MI} 表 15.9；${X.b9h15}`, note: '十八面体去掉两个相邻的顶点。' },
    { id: 'b4cl4', name: 'B₄Cl₄', vertices: [['B', 4]], h: 4, charge: 0, known: 'tetrahedron', source: 'Albright 第 2 版 22.4', note: '它是四面体，只有 4 对骨架电子，而巢式三角双锥（四面体）按规则要 6 对。四面体最低的 4 个骨架轨道（a₁ 和 t₂）填满后，上面还有一段较大的能隙，所以这个电子数也稳定。氯在计数时与氢一样只算 1 个电子；能级图中另外包括它的 3 对孤对电子。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'wade-rules',
  title: '硼烷与 Wade 规则（Boranes and Wade’s rules）',
  viz: 'cluster-count',
  data,
  defaults: { sp: 'b6h6', step: 4, de: 0, dv: 0, keep: false, lig: true },
  qualitative: true,
  formulas: [
    { tex: String.raw`p=\tfrac12\left(T-2n\right),\qquad T=3n_{\mathrm B}+4n_{\mathrm C}+n_{\mathrm H}-q`, note: 'T 是价电子总数，n 是骨架原子数，q 是电荷，p 是骨架电子对数。适用于每个骨架原子都有一根向外的 B–H（C–H）键或一对向外的孤对电子的主族簇。' },
    { tex: String.raw`p=N+1`, note: 'N 是母体三角面多面体的顶点数。去掉几个顶点后，骨架成键轨道的数目不变，所以同一条式子也用于巢式和网式。例外：四面体要看作缺一个顶点的三角双锥，需要 6 对。' },
    { tex: String.raw`\begin{gathered}T=4n+2\ \text{(closo)},\quad 4n+4\ \text{(nido)}\\ 4n+6\ \text{(arachno)},\quad 4n+8\ \text{(hypho)}\end{gathered}`, note: '由上面两式得到，把 N = n、n + 1、n + 2、n + 3 代入即可。只用于主族簇；过渡金属簇每个顶点要再加 10 个电子。' },
    { tex: String.raw`[(\mathrm{BH})_a(\mathrm{CH})_b\mathrm{H}_c]^{d-}:\ p=\tfrac12\left(2a+3b+c+d\right)`, note: '按碎片计数：BH 给 2 个骨架电子，CH 给 3 个，其余每个氢给 1 个（不管是桥氢还是 BH₂ 中多出的氢）。它与第一式等价，页面用它核对。' },
  ],
  conventions: [
    '先写价电子总数，再减去骨架外的电子。每个顶点向外的键算 2 个电子，桥氢的电子算在骨架内。',
    '英文词头：closo 闭式（顶点齐全），nido 巢式（缺 1 个），arachno 网式（缺 2 个），hypho 敞网式（缺 3 个）。',
    '多面体由程序计算：把点放在球面上推开，取凸包，再把各条棱调到等长。真实的笼子各条棱并不等长。',
    '标明“测得的晶体结构”的簇，坐标来自文献；其余的簇画等边骨架，棱长取 1.77 Å，只为作图。X 射线定出的氢位置误差较大。B₁₀H₁₄ 的文献只给出硼的坐标，图中的氢是示意。',
    '能级由扩展 Hückel 法按图中的坐标算出，只看能级的数目、次序和能隙，不看数值。',
  ],
  steps: [
    { title: '数电子', text: '选 B₆H₆²⁻，把计数步骤从 1 拖到 4。26 个价电子减去 6 根 B–H 键的 12 个，剩 14 个，即 7 对。八面体有 12 条边，7 对电子不够每条边一根键，所以电子是离域在整个笼子上的。' },
    { title: '为什么是 N + 1 对', text: '每个硼向笼内伸出一个 sp 杂化轨道，它们全部同相，在中心重叠成 1 个能量很低的成键轨道；沿表面的 p 轨道再组合出 N 个成键轨道。能级图中，被占据的能级到这里正好填满，上面隔着一段能隙。' },
    { title: '加电子，笼子打开', text: '把“骨架电子对的增减”调到 +1：6 个顶点、8 对电子，母体变成五角双锥，缺一个顶点。这就是 B₆H₁₀ 的五角锥。勾选“骨架不变，只加电子”，看多出的一对电子只能进入能隙上方的轨道。' },
    { title: '去掉顶点，电子不变', text: '“骨架电子对的增减”留在 0，把“顶点的增减”调到 −1、−2。B₆H₆²⁻ 依次变成四方锥（B₅H₉）和蝴蝶形（B₄H₁₀）。三者都是 7 对骨架电子，母体都是八面体。' },
    { title: '碳硼烷', text: '比较 B₆H₆²⁻ 与 C₂B₄H₆、B₁₂H₁₂²⁻ 与 C₂B₁₀H₁₂。CH 比 BH 多一个电子，用两个 CH 代替两个 BH，正好抵掉 −2 电荷，形状不变。' },
    { title: '规则管不到的地方', text: 'B₄Cl₄ 只有 4 对骨架电子，却是四面体。规则也不说明缺哪个顶点、碳放在哪里。一般的趋势是碳占相邻原子少的位置，两个碳尽量离得远；1,2-C₂B₁₀H₁₂ 没有遵守后一条，它是合成时直接得到的异构体。' },
  ],
  crossLinks: ['inorganic/condensation/carborane-synthesis', 'inorganic/clusters/carbonyl-clusters'],
  prerequisites: ['inorganic/molecular-orbitals/three-center-bonds'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 15 章，15.4.1 Boranes、15.4.2 Heteroboranes（表 15.6–15.9，图 15.13–15.16）',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 22 章，22.1–22.4',
    `晶体结构（Crystallography Open Database）：${['b6h6', 'b10h10', 'b12h12', 'b5h9', 'b10h14', 'b4h10', 'b9h15'].map((k) => X[k]).join('；')}`,
  ],
};

export default item;
