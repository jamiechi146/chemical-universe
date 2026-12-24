// IN-K36 硅酸盐的结构（知识页，可视化类型 crystal-cell 的 silicate 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { SilicateData } from '../../../knowledge/crystal.ts';

const data: SilicateData = {
  mode: 'silicate',
  source: '几何：理想的正四面体，Si–O 取 1.62 Å（示意；石英实测 1.605–1.614 Å，Levien 等 1980，COD 9000775）；连接方式：Miessler 5e，图 7.24',
  units: {
    ortho: { label: '孤立四面体 SiO₄⁴⁻', note: '四面体之间没有共用的氧，靠金属阳离子连接。' },
    pyro: { label: '双四面体 Si₂O₇⁶⁻', note: '两个四面体共用一个氧。键角可以在很宽的范围内变化。' },
    ring3: { label: '三元环 Si₃O₉⁶⁻', note: '每个四面体用两个顶点相连，围成环。环是有限的，但 O 与 Si 之比和单链相同。' },
    ring6: { label: '六元环 Si₆O₁₈¹²⁻', note: '六个四面体围成环，绿柱石 Be₃Al₂Si₆O₁₈ 中就有这种环。' },
    chain: { label: '单链 SiO₃²⁻', note: '四面体用两个顶点连成无限的链。' },
    double: { label: '双链 Si₄O₁₁⁶⁻', note: '两条单链并在一起，隔一个四面体多共用一个氧。角闪石类矿物（如透闪石）有这种双链，常呈纤维状。' },
    sheet: { label: '层 Si₂O₅²⁻', note: '每个四面体用三个顶点连成层，另一个顶点都朝同一边。滑石、高岭石和云母都有这种层，容易分层剥开。' },
    framework: { label: '三维骨架 SiO₂', note: '四个顶点全部共用。这里画的是理想的立方网，Si–O–Si 取 180°；真实的二氧化硅键角约 144°，石英还是螺旋形的。' },
  },
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'silicates',
  title: '硅酸盐的结构（Structures of silicates）',
  viz: 'crystal-cell',
  data,
  defaults: { unit: 'ortho', style: 'both', size: 3, angle: 144, al: 0 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\frac{N_{\mathrm O}}{N_{\mathrm{Si}}}=4-\frac s2`,
      note: 's 是平均每个四面体共用的顶点数。共用的氧属于两个四面体，各算一半。适用于只共用顶点、每个氧最多连两个 Si 的硅酸盐。',
    },
    {
      tex: String.raw`q=2N_{\mathrm O}-4N_{\mathrm{Si}}-3N_{\mathrm{Al}}`,
      note: '硅氧骨架的负电荷数，把 Si、Al、O 按 +4、+3、−2 计算。这是计数用的形式电荷，Si–O 键实际上有明显的共价成分。',
    },
  ],
  conventions: [
    '画面是理想化的示意：四面体都是正四面体，Si–O 取 1.62 Å。真实矿物中的四面体会扭转和变形。',
    '链、双链、层和骨架是无限的，画面只取一段；结论中的式子按无限的结构计算，不按画出的原子数。',
    '深红色的球是两个四面体共用的氧（桥氧），亮红色的球是只属于一个四面体的氧。金属阳离子没有画出。',
    '用 Al 取代时，Al 的位置只是示意。Al 四面体实际上略大，这里没有画出差别。',
  ],
  steps: [
    { title: '孤立的四面体', text: '默认画面：一个 Si 连四个 O，电荷是 4 − 4 × 2 = −4。' },
    { title: '共用一个顶点', text: '选双四面体，拖动 Si–O–Si 键角：两个四面体绕共用的氧弯折，Si 之间的距离随之变化。' },
    { title: '共用两个顶点', text: '依次选三元环、六元环和单链：O 与 Si 之比都是 3。首尾相接就成环，一直连下去就成链。' },
    { title: '双链', text: '选双链：一半的四面体共用 3 个顶点，另一半共用 2 个，平均 2.5 个，所以式子是 Si₄O₁₁⁶⁻。' },
    { title: '层', text: '选层并增大尺寸：六元环铺满一个平面。另一侧露出的氧可以与 Mg²⁺ 或 Al³⁺ 相连。' },
    { title: '骨架', text: '选三维骨架：四个顶点全部共用，O 与 Si 之比降到 2，电荷也变成零，这就是二氧化硅。' },
    { title: '用 Al 取代 Si', text: '在层或骨架中调高 Al 的比例：每换一个就多一个负电荷，要靠 Na⁺、K⁺、Ca²⁺ 等补上。白云母约有 25% 的 Si 被取代；沸石中的阳离子可以交换，也是这个原因。' },
  ],
  crossLinks: ['inorganic/condensation/silicate-condensation'],
  prerequisites: ['inorganic/solids/unit-cells'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 7 章，7.7 Silicates（图 7.24、例 7.6）；第 8 章第 2 族元素一节（绿柱石）',
    'T. L. Brown et al., Chemistry: The Central Science, 12th ed., Pearson, 2012：第 22 章，硅酸盐部分',
    'L. Levien, C. T. Prewitt, D. J. Weidner, Am. Mineral. 1980, 65, 920（石英的键长与键角，COD 9000775）',
  ],
};

export default item;
