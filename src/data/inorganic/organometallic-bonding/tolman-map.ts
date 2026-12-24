// IN-K85 膦配体的电子与立体参数（知识页，可视化类型 property-plot）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { PropertyData } from '../../../knowledge/property.ts';
import { BOOK } from '../../../knowledge/property-ions.ts';

type Class = 'alkyl' | 'aryl' | 'mixed' | 'ester' | 'x' | 'f';
/** id, label, name, class, cone angle, ν(CO) read from the figure, true = the angle was read from the figure too */
const L: [string, string, string, Class, number, number, boolean?][] = [
  ['PF3', 'PF₃', '三氟化磷', 'x', 104, 2110.7], ['PCl3', 'PCl₃', '三氯化磷', 'x', 124, 2097.1],
  ['POMe3', 'P(OMe)₃', '亚磷酸三甲酯', 'ester', 107, 2079.7], ['POEt3', 'P(OEt)₃', '亚磷酸三乙酯', 'ester', 109, 2076.6], ['POiPr3', 'P(OiPr)₃', '亚磷酸三异丙酯', 'ester', 129, 2075.9, true], ['POPh3', 'P(OPh)₃', '亚磷酸三苯酯', 'ester', 128, 2085.1], ['POoTol3', 'P(O-o-Tol)₃', '亚磷酸三(邻甲苯)酯', 'ester', 141, 2084.6],
  ['PMe3', 'PMe₃', '三甲基膦', 'alkyl', 118, 2064.4], ['PEt3', 'PEt₃', '三乙基膦', 'alkyl', 132, 2061.7], ['PBu3', 'PBu₃', '三正丁基膦', 'alkyl', 130, 2060.5], ['PiPr3', 'PiPr₃', '三异丙基膦', 'alkyl', 160, 2059.5, true], ['PCy3', 'PCy₃', '三环己基膦', 'alkyl', 170, 2056.9], ['PtBu3', 'PtBu₃', '三叔丁基膦', 'alkyl', 182, 2056.8],
  ['PMe2Ph', 'PMe₂Ph', '二甲基苯基膦', 'mixed', 122, 2065.3], ['PMePh2', 'PMePh₂', '甲基二苯基膦', 'mixed', 136, 2067.7], ['POMePh2', 'P(OMe)Ph₂', '二苯基亚膦酸甲酯', 'mixed', 132, 2072.1],
  ['PPh3', 'PPh₃', '三苯基膦', 'aryl', 145, 2069.3], ['PTol3', 'P(p-Tol)₃', '三(对甲苯基)膦', 'aryl', 145, 2067.1], ['PArCl3', 'P(p-ClC₆H₄)₃', '三(对氯苯基)膦', 'aryl', 145, 2073.1], ['PoTol3', 'P(o-Tol)₃', '三(邻甲苯基)膦', 'aryl', 194, 2067.1],
  ['PC6F53', 'P(C₆F₅)₃', '三(五氟苯基)膦', 'f', 184, 2091.1],
];
const EXTRA: [string, string, string, number][] = [['PArCF3', 'P(p-CF₃C₆H₄)₃', '三(对三氟甲基苯基)膦', 145], ['PArF3', 'P(p-FC₆H₄)₃', '三(对氟苯基)膦', 145], ['PAn3', 'P(p-MeOC₆H₄)₃', '三(对甲氧基苯基)膦', 145], ['PPh2Cy', 'PPh₂Cy', '环己基二苯基膦', 162]];
const of = (...c: Class[]) => L.filter((l) => c.includes(l[3])).map((l) => l[0]);
const RU: Record<string, number> = { PBu3: 8.1e-4, PCy3: 0.13, POMePh2: 1.7, PAn3: 1.8, PTol3: 4.1, PPh3: 7.5, PArF3: 8.5, PArCl3: 17.9, PArCF3: 48 };
const MO: Record<string, number> = { PMePh2: 1.33e-5, POoTol3: 1.6e-4, PPh3: 3.16e-3, PPh2Cy: 6.4e-2 };

const data: PropertyData = {
  keyKind: 'ligand',
  sources: {
    fig: `${BOOK.cr}：图 4.3（Tolman 图，原始文献：C. A. Tolman, Chem. Rev. 1977, 77, 313）。由图上点的位置读出，误差约 ±1 cm⁻¹、±1°`,
    ang: `${BOOK.mi}：表 14.1、14.2 和图 14.3（Tolman 锥角）`,
    ru: `${BOOK.mi}：表 14.2`,
    mo: `${BOOK.mi}：图 14.3 中的表`,
  },
  keys: [...L.map(([id, label, name]) => ({ id, label, name })), ...EXTRA.map(([id, label, name]) => ({ id, label, name }))],
  quantities: [
    { id: 'nu', label: '电子参数 ν(CO)，A₁', unit: 'cm⁻¹', digits: 0, src: 'fig', values: Object.fromEntries(L.map((l) => [l[0], l[5]])), missing: Object.fromEntries(EXTRA.map((e) => [e[0], '图 4.3 中没有这个配体'])), condition: '(R₃P)Ni(CO)₃ 的 A₁ 伸缩振动频率。数值越小，膦给电子越强。' },
    { id: 'ang', label: '锥角 θ', unit: '°', digits: 0, src: 'ang', srcOf: Object.fromEntries(L.filter((l) => l[6]).map((l) => [l[0], 'fig'])), values: Object.fromEntries([...L.map((l) => [l[0], l[4]] as const), ...EXTRA.map((e) => [e[0], e[3]] as const)]), condition: '锥的顶点是金属，M–P 距离取 228 pm，锥面刚好包住配体最外层原子的 van der Waals 球。' },
    { id: 'ru', label: 'Ru–PR₃ 解离速率常数 k₁', unit: 's⁻¹', digits: 4, src: 'ru', log: true, values: RU, condition: '含 N-杂环卡宾的钌烯烃复分解催化剂放出膦，353 K。' },
    { id: 'mo', label: 'cis-Mo(CO)₄L₂ 取代速率常数 k', unit: 's⁻¹', digits: 6, src: 'mo', log: true, values: MO, condition: 'cis-Mo(CO)₄L₂ + CO → Mo(CO)₅L + L。P(OPh)₃ 和 PMe₂Ph 只给出上限（分别小于 1.0 × 10⁻⁵ 和 1.0 × 10⁻⁶ s⁻¹），没有画。' },
  ],
  sets: [
    { id: 'map', label: 'Tolman 图', x: ['ang'], y: ['nu'], series: [{ id: 'alkyl', label: '烷基膦', keys: of('alkyl'), line: false }, { id: 'aryl', label: '芳基膦', keys: of('aryl', 'f'), line: false }, { id: 'mixed', label: '混合型', keys: of('mixed'), line: false }, { id: 'ester', label: '亚磷酸酯', keys: of('ester'), line: false }, { id: 'x', label: '卤化磷', keys: of('x'), line: false }] },
    { id: 'steric', label: '只改体积：电子参数相近的配体', x: ['ang'], y: ['nu'], series: [{ id: 'a', label: 'ν(CO) 约 2064 到 2068', keys: ['PMe3', 'PMe2Ph', 'PMePh2', 'PTol3', 'PoTol3'], line: false }] },
    { id: 'elec', label: '只改电子：锥角相近的配体', x: ['nu'], y: ['ang'], series: [{ id: 'a', label: 'θ 约 128° 到 132°', keys: ['PBu3', 'PEt3', 'POMePh2', 'POiPr3', 'POPh3'], line: false }] },
    { id: 'mo', label: '体积控制的解离：Mo', x: ['ang'], y: ['mo'], series: [{ id: 'a', label: 'cis-Mo(CO)₄L₂', keys: Object.keys(MO), line: false }] },
    { id: 'ru', label: '体积与电子共同作用：Ru', x: ['ang', 'nu'], y: ['ru'], series: [{ id: 'a', label: '烷基膦', keys: ['PBu3', 'PCy3'], line: false }, { id: 'b', label: '含芳基的配体', keys: ['POMePh2', 'PAn3', 'PTol3', 'PPh3', 'PArF3', 'PArCl3', 'PArCF3'], line: false }] },
  ],
  notes: [
    { set: 'map', text: '越往下，给电子越强；越往右，体积越大。烷基膦在下方，芳基膦居中，亚磷酸酯偏上，PF₃ 最高。两个参数大体互相独立，所以可以分别调节。' },
    { set: 'steric', text: '这五个配体的给电子能力几乎相同，锥角却从 118° 变到 194°。在这一组里换配体，看到的变化主要来自体积。' },
    { set: 'elec', text: '这五个配体体积几乎相同，ν(CO) 却相差约 25 cm⁻¹。在这一组里换配体，看到的变化主要来自电子效应。' },
    { set: 'mo', text: '配体越大，解离越快：锥角从 136° 到 162°，速率增大近 5000 倍。拥挤使 M–P 键变长变弱，离去后得到缓解。' },
    { set: 'ru', text: '体积：PCy₃（170°）比 PBu₃（130°）快约 160 倍。电子：七个含芳基的配体中，锥角同为 145° 的六个，吸电子取代基越强，解离越快，因为 Ru–P 键更弱。' },
    { set: 'map', key: 'PF3', text: 'PF₃ 的 P–F σ* 轨道能量低，是很强的 π 受体，与 CO 相当。它从 Ni 拿走电子，留给 CO 的反馈就少，所以 ν(CO) 高。' },
    { set: 'map', key: 'PtBu3', text: 'PtBu₃ 给电子很强，体积又很大，金属上往往只能容下一到两个。它常用来得到配位不饱和的 Pd(0)。' },
    { set: 'map', key: 'PoTol3', text: '与对位异构体相比，邻位的甲基靠近金属，锥角从 145° 增到 194°，电子参数却不变。' },
    { set: 'map', key: 'PC6F53', text: 'P(C₆F₅)₃ 体积大而给电子弱，落在右上方，这个区域的配体很少。' },
    { set: 'map', key: 'POPh3', text: 'P(OPh)₃ 的 Tolman 锥角是 128°，由包埋体积 %Vbur 推算的是 155°。亚磷酸酯的锥角可能被低估。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'tolman-map',
  title: '膦配体的电子与立体参数（Tolman 图，Tolman map）',
  viz: 'property-plot',
  sourced: true,
  data,
  defaults: { set: 'map', y: 'nu', x: 'ang', key: 'PPh3' },
  formulas: [
    { tex: String.raw`\text{TEP}=\tilde\nu(\mathrm{CO},A_1)\ \text{of}\ [(\mathrm{R_3P})\mathrm{Ni(CO)_3}]`, note: 'Tolman 电子参数（TEP）。膦给电子越强，Ni 向 CO π* 的反馈越多，C–O 键越弱，频率越低。它反映 σ 给体和 π 受体的总效果，不能把两者分开。' },
    { tex: String.raw`\theta=\frac23\sum_{i=1}^{3}\frac{\theta_i}{2}`, note: '三个取代基不同时，锥角取三个半角之和的 2/3。θᵢ/2 是第 i 个取代基的半锥角，顶点在距 P 228 pm 的金属处。取代基可以转动，所以这是理想化的数值。' },
    { tex: String.raw`\tilde\nu=\frac{1}{2\pi c}\sqrt{\frac{k}{\mu}}`, note: '把 C–O 看作谐振子，说明频率随力常数 k 增大。实际的 A₁ 振动是三个 CO 耦合的结果，这里只作定性说明。' },
  ],
  conventions: [
    'ν(CO) 从 Crabtree 图 4.3 的点位读出，误差约 ±1 cm⁻¹，不是原始数据表的数值。',
    '锥角优先采用 Miessler 列出的数值；PiPr₃ 和 P(OiPr)₃ 从同一张图读出，误差约 ±1°。',
    '锥角原来用空间填充模型量出。现在也常用包埋体积 %Vbur，它从晶体结构计算，适用于形状不规则的配体。',
    '缩写：Cy 环己基，Tol 甲苯基，o- 邻位，p- 对位，iPr 异丙基，tBu 叔丁基。',
  ],
  steps: [
    { title: '两个坐标', text: '默认图的横坐标是体积（锥角），纵坐标是电子参数。高亮 PPh₃，它在图的中部，常作为比较的起点。' },
    { title: '电子参数从哪里来', text: '膦把电子给 Ni，Ni 再把电子反馈到 CO 的 π* 轨道。高亮 PtBu₃ 和 PF₃：前者使 ν(CO) 最低，后者使它最高。' },
    { title: '只改一个因素', text: '显示范围选“只改体积”，沿横坐标比较 PMe₃ 和 P(o-Tol)₃；再选“只改电子”，比较 PBu₃ 和 P(OPh)₃。用这两组配体可以分辨反应受哪个因素控制。' },
    { title: '体积加快解离', text: '选“体积控制的解离”。锥角每增大一些，Mo 放出配体的速率就明显增大。纵坐标是对数。' },
    { title: '电子效应也有影响', text: '选“体积与电子共同作用”。锥角为 145° 的六个点排成一条竖线：体积相同，速率仍相差约 27 倍，差别来自对位取代基。' },
    { title: '用来选择催化剂', text: '强给电子的配体有利于氧化加成，大体积的配体有利于配体解离和还原消除。选配体时，先在图上确定要往哪个方向移动。' },
  ],
  crossLinks: ['inorganic/organometallic-steps/carbonyl-substitution'],
  prerequisites: ['inorganic/organometallic-bonding/carbonyl-ir'],
  sources: [`${BOOK.mi}：第 14 章，14.1.1 Ligand Dissociation and Substitution（表 14.1、14.2，图 14.1、14.3）`, `${BOOK.cr}：第 4 章，4.2 Phosphines（图 4.2、4.3）`],
};

export default item;
