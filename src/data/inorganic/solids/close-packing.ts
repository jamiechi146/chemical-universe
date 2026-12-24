// IN-K33 金属的密堆积与空隙（知识页，可视化类型 crystal-cell 的 layers 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { LayerData } from '../../../knowledge/crystal.ts';

const data: LayerData = {
  mode: 'layers',
  notes: {
    ABC: '第三层不在第一层的正上方，第四层才与第一层对齐。这就是立方密堆积，也就是面心立方，例如 Cu。',
    AB: '第三层正好在第一层的正上方。这就是六方密堆积，例如 Mg。八面体空隙上下连成直的通道。',
    ABAC: '一半的层周围像六方密堆积，另一半像立方密堆积。近邻数和占有率仍然相同。',
  },
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'close-packing',
  title: '金属的密堆积与空隙（Close packing of metals and its holes）',
  viz: 'crystal-cell',
  data,
  defaults: { stack: 'ABC', n: 4, style: 'ball', hole: 'none', near: false, outline: true },
  formulas: [
    {
      tex: String.raw`\eta=\frac{\pi}{3\sqrt2}=74.05\%`,
      note: '等径硬球密堆积的空间占有率。只要每一层都是密堆积层，而且相邻两层互相嵌合，不管顺序是 ABAB 还是 ABCABC，结果都相同。',
    },
    {
      tex: String.raw`h=\sqrt{\tfrac23}\,d,\qquad \left(\frac ca\right)_{\text{理想}}=\sqrt{\tfrac83}=1.633`,
      note: '相邻两层的距离 h（d 是球心间的最短距离），以及六方密堆积的理想轴比。只在球完全接触时成立，真实金属会偏离。',
    },
    {
      tex: String.raw`\begin{gathered}r_{\mathrm T}/R=\tfrac{\sqrt6}{2}-1=0.225\\ r_{\mathrm O}/R=\sqrt2-1=0.414\end{gathered}`,
      note: '能放进四面体空隙和八面体空隙的最大小球，R 是堆积球的半径。前提是大球互相接触。',
    },
  ],
  conventions: [
    '这里画的是理想的等径硬球，长度以最短球心距离 d 为单位；层数有限，边缘的原子近邻不全。',
    'A、B、C 是层在水平方向上的三种位置，不同颜色只表示位置不同，原子都是同一种。',
    '硬球只是几何模型。金属采取哪种堆积由电子结构决定，不能只靠几何推出。',
  ],
  steps: [
    { title: '一层', text: '把层数调到 1：每个球在同一层里有 6 个近邻，这是一层球最紧的排法。' },
    { title: '两层', text: '层数调到 2：第二层的球落在第一层的凹处。凹处有两组，只能用其中一组，另一组上方就留下八面体空隙。' },
    { title: '第三层的选择', text: '层数调到 4，切换 ABCABC 和 ABAB：第三层可以落在新的位置 C，也可以回到 A 的正上方。' },
    { title: '12 个近邻', text: '勾选“突出一个原子的近邻”：同层 6 个，上层 3 个，下层 3 个，两种堆积都是 12。' },
    { title: '面心立方藏在哪里', text: '选 ABCABC、至少 4 层，勾选“晶胞边框”：立方体用一个顶点立着，体对角线垂直于密堆积层。' },
    { title: '空隙', text: '把“空隙”换成四面体空隙，再换成八面体空隙。平均每个原子有 2 个四面体空隙和 1 个八面体空隙；八面体空隙更大，能放半径 0.414 R 的球。' },
    { title: '真实金属', text: 'Mg 的轴比是 5.210/3.209 = 1.624，接近理想值；Zn 是 4.947/2.665 = 1.856，明显拉长，所以 Zn 的 12 个近邻其实分成 6 个较近和 6 个较远。' },
  ],
  crossLinks: ['inorganic/solids/radius-ratio', 'inorganic/solids/ionic-structures'],
  prerequisites: ['inorganic/solids/unit-cells'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 7 章，7.1.1 Close-Packed Structures 与 Metallic Crystals',
    'R. W. G. Wyckoff, Crystal Structures, 2nd ed., vol. 1, Interscience, 1963（Mg、Zn 的晶格常数，COD 9008506、9008522）',
  ],
};

export default item;
