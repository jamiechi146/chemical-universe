// IN-K41 晶体学点群与空间群（知识页，可视化类型 crystal-cell 的 symmetry 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import { CRYSTALS } from '../../../knowledge/crystals.ts';
import type { SymmetryData } from '../../../knowledge/crystal-symmetry.ts';

const data: SymmetryData = {
  mode: 'symmetry',
  examples: [
    { id: 'quartz', label: 'α-石英 SiO₂', symbol: 'P3₂21', letter: 'P', group: 'D3', note: '符号里没有 m、滑移面和反轴，所以晶体是手性的。它的镜像属于 P3₁21。',
      parts: [
        { sym: '3₂', along: [0, 0, 1], op: '-y,x-y,2/3+z', note: '沿 c 的 3₂ 螺旋轴：转 120°，再上移 2c/3。Si 和 O 绕着它排成螺旋。' },
        { sym: '2', along: [1, 0, 0], op: 'x-y,-y,-z', note: '沿 a 的二重轴。' },
        { sym: '1', along: [1, -1, 0], op: 'x,y,z', note: '第三类方向上没有对称元素，用 1 占位。' },
      ] },
    { id: 'rutile', label: '金红石 TiO₂', symbol: 'P4₂/mnm', letter: 'P', group: 'D4h', note: '“4₂/m”合在一起说明 c 方向：沿 c 有 4₂ 轴，垂直于 c 有镜面。',
      parts: [
        { sym: '4₂', along: [0, 0, 1], op: '1/2-y,1/2+x,1/2+z', note: '沿 c 的 4₂ 螺旋轴：转 90°，再上移 c/2。它把一个 TiO₆ 八面体送到相邻的另一种取向上。' },
        { sym: 'm', along: [0, 0, 1], op: 'x,y,-z', note: '垂直于 c 的镜面，写在斜线后面。' },
        { sym: 'n', along: [1, 0, 0], op: '1/2-x,1/2+y,1/2+z', note: '垂直于 a 的 n 滑移面：反映后沿 (b + c)/2 平移。' },
        { sym: 'm', along: [1, -1, 0], op: 'y,x,z', note: '垂直于 a − b 对角线的镜面。' },
      ] },
    { id: 'graphite', label: '石墨', symbol: 'P6₃/mmc', letter: 'P', group: 'D6h', note: '相邻两层错开，所以没有沿 c 的单纯六重轴，只有 6₃。',
      parts: [
        { sym: '6₃', along: [0, 0, 1], op: 'x-y,x,1/2+z', note: '沿 c 的 6₃ 螺旋轴：转 60°，再上移 c/2，把一层送到下一层。' },
        { sym: 'm', along: [0, 0, 1], op: 'x,y,1/2-z', note: '垂直于 c 的镜面，就是碳原子层本身。' },
        { sym: 'm', along: [1, 0, 0], op: '-x+y,y,z', note: '垂直于 a 的镜面。' },
        { sym: 'c', along: [1, -1, 0], op: 'y,x,1/2+z', note: '垂直于 a − b 的 c 滑移面：反映后沿 c 平移 c/2。' },
      ] },
    { id: 'p-black', label: '黑磷', symbol: 'Cmca', letter: 'C', group: 'D2h', note: '正交晶系的三个位置依次对应 a、b、c 方向。新版《国际表》把这个群写作 Cmce。',
      parts: [
        { sym: 'm', along: [1, 0, 0], op: '-x,y,z', note: '垂直于 a 的镜面。' },
        { sym: 'c', along: [0, 1, 0], op: 'x,1/2-y,1/2+z', note: '垂直于 b 的 c 滑移面：它把一层磷送到相邻的一层。' },
        { sym: 'a', along: [0, 0, 1], op: '1/2+x,y,1/2-z', note: '垂直于 c 的 a 滑移面。' },
      ] },
    { id: 'co2', label: '干冰 CO₂', symbol: 'Pa-3', letter: 'P', group: 'Th', note: '立方晶系的标志是第二个位置上的 3 或 -3，不是四重轴。C 虽然排在面心位置，但四个分子取向不同，所以点阵是 P，不是 F。',
      parts: [
        { sym: 'a', along: [0, 0, 1], op: '1/2+x,y,1/2-z', note: '垂直于 c 的 a 滑移面。它把一个 CO₂ 分子送到取向不同的另一个上。' },
        { sym: '-3', along: [1, 1, 1], op: '-z,-x,-y', note: '沿体对角线的三重反轴，正好穿过一个 CO₂ 分子的轴线。' },
      ] },
    { id: 'diamond', label: '金刚石', symbol: 'Fd-3m', letter: 'F', group: 'Oh', note: 'F 点阵加上 d 滑移面，这是金刚石结构的标志。',
      parts: [
        { sym: 'd', along: [1, 0, 0], op: '1/4-x,1/4+y,1/4+z', note: '垂直于 a 的 d 滑移面：平移只有 (b + c)/4，因为面心也是点阵点。' },
        { sym: '-3', along: [1, 1, 1], op: '1/4-z,1/4-x,1/4-y', note: '沿体对角线的三重反轴，反演中心在 C–C 键的中点。' },
        { sym: 'm', along: [1, -1, 0], op: 'y,x,z', note: '垂直于面对角线的镜面。' },
      ] },
    { id: 'nacl', label: '氯化钠', symbol: 'Fm-3m', letter: 'F', group: 'Oh', note: '符号里没有写出四重轴，但这几个元素已经推出全部 48 个点操作。',
      parts: [
        { sym: 'm', along: [1, 0, 0], op: '-x,y,z', note: '垂直于 a 的镜面，也代表垂直于 b 和 c 的镜面。' },
        { sym: '-3', along: [1, 1, 1], op: '-z,-x,-y', note: '沿体对角线的三重反轴。' },
        { sym: 'm', along: [1, -1, 0], op: 'y,x,z', note: '垂直于面对角线的镜面。' },
      ] },
  ],
  lattices: {
    aP: '三条棱、三个角都没有限制。任何加心的格子都能改选成更小的 P 格子。',
    mP: '一条棱垂直于另外两条。这里取 b 为特殊方向。',
    mC: '改选 a 和 c 可以把 C 心换成 A 心或 I 心，仍是同一种点阵。Cotton 一书取 c 为特殊方向，写作 I（或 A、B）。',
    oP: '三条棱互相垂直，长度各不相同。',
    oC: '只有一对面有心。写成 A 心或 B 心只是换了棱的名称。',
    oI: '体心。换成更小的格子就会失去直角。',
    oF: '三对面都有心。',
    tP: '四重轴沿 c。',
    tI: '四方晶系只有这一种加心。F 心的四方格子也能改选成 I 心。',
    hP: '六方层正对着堆叠，保留六重轴。',
    hR: '六方层错开 1/3 堆叠，六重轴变成三重反轴。习惯上仍用六方格子，里面多两个点；菱面体格子才是原胞。',
    cP: '三条棱相等并互相垂直。',
    cI: '体心立方。原胞是菱面体，体积是立方格子的一半。',
    cF: '面心立方。原胞是夹角 60° 的菱面体，体积是立方格子的四分之一。',
    tC: '这不是新的点阵：a、b 转 45° 就得到体积小一半的 P 格子，对称性不变。',
    tA: '只在 A 面加心会破坏四重轴：程序算出的对称性只剩正交的 mmm，所以它不属于四方晶系。',
  },
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'crystal-symmetry',
  title: '晶体学点群与空间群（Crystallographic point groups and space groups）',
  viz: 'crystal-cell',
  data,
  defaults: { view: 'fold', fold: 5, lat: 'cF', prim: true, ex: 'quartz', part: 0, t: 1, pg: 'D3' },
  formulas: [
    { tex: String.raw`\frac la=1-2\cos\frac{2\pi}{n}\in\mathbb Z`, note: 'P 和 Q 是相距 a 的两个点阵点，各绕对方转 2π/n，得到的两点相距 l。它们也必须是点阵点，所以 l 是 a 的整数倍，n 只能是 1、2、3、4、6。适用于有平移周期的晶体；准晶没有平移周期，不受这个限制。' },
    { tex: String.raw`\operatorname{tr}\mathbf W=\pm\left(1+2\cos\frac{2\pi}{n}\right)\in\mathbb Z`, note: '同一限制的代数写法。以点阵的基矢为坐标，操作的矩阵只含整数，迹也是整数；迹不随坐标系改变。负号用于反轴。' },
    { tex: String.raw`\mathbf x'=\mathbf W\mathbf x+\mathbf w,\qquad \mathbf r=\frac mn\,\mathbf t\ (n_m)`, note: '空间群的操作：W 是旋转、反映或反轴部分，w 是平移部分。螺旋轴 n_m 转 360°/n 后，沿轴平移 m/n 个周期 t，做 n 次正好移动 m 个周期。' },
    { tex: String.raw`\begin{gathered}a,b,c:\ \tfrac12\mathbf a,\ \tfrac12\mathbf b,\ \tfrac12\mathbf c\\ n:\ \tfrac12(\mathbf a+\mathbf b)\ \text{etc.}\qquad d:\ \tfrac14(\mathbf a\pm\mathbf b)\ \text{etc.}\end{gathered}`, note: '滑移面先反映，再沿面内平移。做两次等于一次点阵平移，所以平移量是某个点阵矢量的一半。d 滑移只在 I 或 F 点阵中出现。' },
  ],
  conventions: [
    '晶体学用 Hermann–Mauguin 符号：n 是旋转轴，n 上加一横是反轴（先转再反演），m 是镜面。本页文字里把上加的一横写成前面的短横，如 -3、Fm-3m。反轴与 Schönflies 的映轴不同：-3 对应 S₆，-4 对应 S₄，-6 对应 S₃。',
    '空间群符号先写点阵字母，再按晶系规定的方向写对称元素。正交：a、b、c。四方：c、a、a − b。三方和六方：c、a、a − b。立方：a、体对角线、面对角线。',
    '旋转方向按右手规则，沿轴的正方向看过来是逆时针。',
    '“点阵”视图的棱长和角度只是举例（示意），有意义的是哪些相等、哪些是直角。',
    'Cotton 把三方和六方合成一个晶系（共六个）；这里按常见的七个晶系分开写。',
  ],
  steps: [
    { title: '为什么没有五重轴', text: '在“旋转限制”视图中把 n 调到 5。绕 P、Q 各转 72° 得到的两点只相距 0.38a，比最短的点阵距离还短，矛盾。n = 7、8 也不行；n = 2、3、4、6 时两点正好隔整数个 a。' },
    { title: '14 种点阵', text: '切换到“点阵”，依次选各种加心格子并显示原胞。加心格子包含 2、3 或 4 个点阵点，保留它是为了让格子的形状显出对称性。再选“四方 C”和“四方 A”，看它们为什么不算新的点阵。' },
    { title: '螺旋轴', text: '切换到“空间群符号”，选 α-石英和 3₂。把操作进度拖到一半：只转了 120°，原子没有落在同种原子上；再平移 2c/3 才全部重合。' },
    { title: '滑移面', text: '选黑磷和 c 滑移面，或金红石的 n 滑移面。一半进度时只做了反映，仍不重合。螺旋轴和滑移面都含有不足一个周期的平移，单个分子不可能有这样的操作。' },
    { title: '怎样读空间群符号', text: '以 P4₂/mnm 为例，逐个切换“符号的第几部分”：P 是点阵，4₂/m 说明 c 方向，n 说明 a 方向，m 说明对角线方向。去掉平移部分，得到点群 4/mmm。' },
    { title: '32 个点群与 230 个空间群', text: '切换到“点群”。程序从常见点群中只留下迹为整数的，正好 32 个；D₄d、D₆d 因为含 S₈、S₁₂ 被排除。14 种点阵、32 个点群与螺旋轴、滑移面的所有不同组合共有 230 个空间群，其中三斜 2 个，单斜 13 个。' },
  ],
  crossLinks: ['inorganic/solids/unit-cells', 'inorganic/solids/close-packing', 'inorganic/symmetry/point-groups'],
  prerequisites: ['inorganic/solids/unit-cells', 'inorganic/symmetry/point-groups'],
  sources: [
    'F. A. Cotton, Chemical Applications of Group Theory, 3rd ed., Wiley, 1990（年份待核实）：第 11 章，11.2、11.4–11.8（表 11.2–11.7）',
    `晶体结构：${['quartz', 'rutile', 'graphite', 'p-black', 'co2', 'diamond', 'nacl'].map((k) => CRYSTALS[k].source).join('；')}`,
  ],
};

export default item;
