// IN-K80 Fischer 与 Schrock 卡宾、卡拜（知识页，可视化类型 mo-diagram 的 fragments 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { FoSpec, FragmentData, FragResult, FragSystem } from '../../../knowledge/fragment-mo.ts';
import { Mol, YAEHMOP_LIGANDS, carbene, pyramid, threeMethyls } from '../../../knowledge/organometallic-geometry.ts';
import { COMPLEX_PAR_SOURCE } from '../../../knowledge/eht-metals.ts';

/** share of the carbon p function in the filled π and the empty π* orbital */
const pShare = (r: FragResult): string => {
  const k = r.fo.findIndex((f) => f.spec.id.startsWith('p('));
  const top = (list: FragResult['mos']) => list.reduce((a, b) => (b.from[k] > a.from[k] ? b : a));
  const pi = top(r.mos.filter((m) => m.occ > 0));
  const anti = top(r.mos.filter((m) => m.occ === 0));
  const x = pi.from[k];
  const y = anti.from[k];
  if (x < 0.005) return '反馈关闭时，碳的 p 轨道是空的非键轨道，金属与碳之间没有 π 键。';
  return `碳的 p 轨道在满的 M–C π 轨道中占 ${Math.round(100 * x)}%，在空的 π* 轨道中占 ${Math.round(100 * y)}%。${x < 0.35 && y > 0.5 ? '空轨道主要在碳上，亲核试剂进攻碳。' : x > 0.42 ? '满的 π 轨道有很大一部分在碳上，碳容易被亲电试剂进攻。' : '处在两种极端之间。'}`;
};
const cr5: FoSpec[] = [
  { id: 'a₁（空）', side: 0, irrep: "a'", n: 19, is: { el: ['Cr'], l: 2, m: [0], min: 0.3 } },
  { id: 'd(xz)', side: 0, irrep: "a'", n: 18, is: { el: ['Cr'], l: 2, m: [2], min: 0.6 } },
  { id: 'd(yz)', side: 0, irrep: "a''", n: 10, is: { el: ['Cr'], l: 2, m: [3], min: 0.6 } },
  { id: 'd(xy)', side: 0, irrep: "a''", n: 9, is: { el: ['Cr'], l: 2, m: [4], min: 0.5 } },
];
const common: Pick<FragSystem, 'group' | 'links' | 'shifts' | 'top' | 'minShare' | 'report'> = {
  group: 'Cs',
  links: [{ kind: 'sigma', fo: ['σ'] }, { kind: 'back', fo: ['p(y)'] }],
  shifts: [{ kind: 'metal', fo: ['d(yz)'], range: [-1.5, 1.5, 0, 0.25] }, { kind: 'acceptor', fo: ['p(y)'], range: [-1.5, 1.5, 0, 0.25] }],
  top: -5, minShare: 0.45, report: pShare,
};
const lig = (sigma: number, p: number, pMin: number): FoSpec[] => [
  { id: 'p(y)', side: 1, irrep: "a''", n: p, is: { el: ['C'], l: 1, m: [1], min: pMin } },
  { id: 'σ', side: 1, irrep: "a'", n: sigma, is: { el: ['C'], l: 1, m: [2], min: 0.7 } },
];
const CO5 = 'Cr–CO 1.88 Å、C–O 1.15 Å（示意，待核实）';

const data: FragmentData = {
  mode: 'fragments',
  par: YAEHMOP_LIGANDS,
  systems: [
    {
      ...common, id: 'fischer', name: '(CO)₅Cr=C(OH)H，Fischer 型', cols: ['Cr(CO)₅', 'C(OH)H'],
      geo: (g) => carbene(pyramid('Cr', 1.88, 1.15), g.d, 'OH'),
      controls: { d: [1.8, 3, 2.04, 0.04] },
      geometry: `Cr–C 2.04 Å、C–OR 1.33 Å：Cr(CO)₅[C(OCH₃)C₆H₅] 的 X 射线值，Miessler 第 5 版 13.6.2 节；${CO5}；取代基简化为 H 和 OH`,
      electrons: [56, 12], counting: '按 L 型配体计数：Cr(0) 有 6 个 d 电子，5 个 CO 和卡宾的 σ 孤对各给 2 个，金属周围共 18 个',
      fo: [...cr5, ...lig(5, 2, 0.8)],
      bonds: [{ a: 11, b: 12, label: 'C–O' }], first: "12a''",
      expect: { homo: "23a'", lumo: "12a''", order: ["11a''", "23a'", "12a''"], source: 'Albright 第 2 版 15.3 节（图 15.6）；Miessler 第 5 版 13.6.2 节（图 13.44）' },
      note: '碳的 p 轨道比 Cr 的 d(yz) 高得多：O 的孤对与它重叠，把它推高；五个 CO 又把 d 轨道压低。能级差大，反馈 π 键就弱，LUMO 主要在碳上。氧化态：把卡宾当作中性的二电子配体，金属是 Cr(0)。',
    },
    {
      ...common, id: 'ch2', name: '(CO)₅Cr=CH₂', cols: ['Cr(CO)₅', 'CH₂'],
      geo: (g) => carbene(pyramid('Cr', 1.88, 1.15), g.d, 'H'),
      controls: { d: [1.8, 3, 2.04, 0.04] },
      geometry: `Cr–C 取与 Fischer 型相同的 2.04 Å（示意）；${CO5}`,
      electrons: [56, 6], counting: '按 L 型配体计数：Cr(0) 有 6 个 d 电子，5 个 CO 和 CH₂ 的 σ 孤对各给 2 个，金属周围共 18 个',
      fo: [...cr5, ...lig(3, 1, 0.99)], first: "11a''",
      expect: { homo: "21a'", lumo: "11a''", order: ["9a''", "21a'", "11a''"], source: 'Albright 第 2 版 15.3 节（图 15.6a、b）' },
      note: '去掉 OH 后，碳的 p 轨道降低，更接近 d(yz)，反馈增强。但 LUMO 仍然主要在碳上，所以它还是亲电的，而且不如带 OR 的稳定。',
    },
    {
      ...common, id: 'schrock', name: '(CH₃)₃Ta=CH₂，Schrock 型', cols: ['Ta(CH₃)₃', 'CH₂'],
      geo: (g) => { const m = new Mol(); m.add('Ta', [0, 0, 0]); threeMethyls(m, 0, 2.268, 109.47); return carbene(m, g.d, 'H'); },
      controls: { d: [1.8, 3, 2.04, 0.04] },
      geometry: 'Ta=C 2.039 Å、Ta–CH₃ 2.268 Å：Ta(C₅H₅)₂(CH₂)(CH₃) 的中子衍射值，转引自检索摘要；键角取四面体角（示意）',
      electrons: [26, 6], counting: '按 X₂ 型配体计数：CH₂²⁻ 和三个 CH₃⁻ 各占金属的一份价电子，Ta(V) 是 d⁰，金属周围共 10 个',
      fo: [
        { id: 'd（空，e）', side: 0, irrep: "a'", n: 9, is: { el: ['Ta'], l: 2, min: 0.8 } },
        { id: 'd(yz)', side: 0, irrep: "a''", n: 6, is: { el: ['Ta'], l: 2, m: [3, 4], min: 0.8 } },
        { id: 'd(z²)', side: 0, irrep: "a'", n: 8, is: { el: ['Ta'], l: 2, m: [0], min: 0.7 } },
        ...lig(3, 1, 0.99),
      ],
      first: "6a''",
      expect: { homo: "6a''", order: ["6a''", "8a''"], source: 'Albright 第 2 版 15.3 节（图 15.6c、d）', deviation: 'Albright 的 DFT 结果中，满的 π 轨道以碳为主。这里只有四成多，因为所用的 Ta 5d 参数偏低；把“金属 d 轨道的能级移动”调到正值，碳的份额就会过半。' },
      note: 'Ta 的 d(yz) 与碳的 p 轨道几乎等高，而且没有 CO 来分走电子，两者平均地混合，形成真正的 M=C 双键。π 电子有近一半在碳上，碳带负电，是亲核的。',
    },
    {
      ...common, id: 'carbyne', name: 'Cl(CO)₄Cr≡CH，卡拜', cols: ['Cr(CO)₄Cl⁻', 'CH⁺'], group: 'C4v',
      geo: (g) => {
        const m = pyramid('Cr', 1.95, 1.14, 'Cl', 2.4);
        const split = m.atoms.length;
        const c = m.add('C', [0, 0, g.d], 0);
        m.add('H', [0, 0, g.d + 1.09], c);
        return { atoms: m.atoms, split, sticks: m.sticks };
      },
      controls: { d: [1.5, 2.8, 1.68, 0.04] },
      geometry: 'Cr≡C 1.68 Å：Cl(CO)₄Cr≡C–C₆H₅ 的 X 射线值，Miessler 第 5 版 13.6.3 节；其余键长为示意（待核实）；苯基简化为 H',
      electrons: [54, 4], counting: '把卡拜看成 CR⁺，给 2 个 σ 电子；Cl⁻ 和 4 个 CO 共给 10 个；Cr(0) 有 6 个 d 电子，金属周围共 18 个',
      fo: [
        { id: 'a₁（空）', side: 0, irrep: 'a1', n: 7, is: { el: ['Cr'], l: 2, m: [0], min: 0.3 } },
        { id: 'd(xz)、d(yz)', side: 0, irrep: 'e', n: 7, is: { el: ['Cr'], l: 2, m: [2, 3], min: 0.55 } },
        { id: 'd(xy)', side: 0, irrep: 'b2', n: 2, is: { el: ['Cr'], l: 2, m: [4], min: 0.5 } },
        { id: 'p(x)、p(y)', side: 1, irrep: 'e', n: 1, is: { el: ['C'], l: 1, m: [0, 1], min: 0.99 } },
        { id: 'σ', side: 1, irrep: 'a1', n: 2, is: { el: ['C'], l: 1, m: [2], min: 0.7 } },
      ],
      links: [{ kind: 'sigma', fo: ['σ'] }, { kind: 'back', fo: ['p(x)、p(y)'] }],
      shifts: [{ kind: 'metal', fo: ['d(xz)、d(yz)'], range: [-1.5, 1.5, 0, 0.25] }, { kind: 'acceptor', fo: ['p(x)、p(y)'], range: [-1.5, 1.5, 0, 0.25] }],
      first: '7e',
      expect: { homo: '2b2', lumo: '8e', order: ['7e', '2b2', '8e'], source: 'Albright 第 2 版 15.3 节（图示 15.23）；Miessler 第 5 版 13.6.3 节（图 13.46）' },
      note: '碳上有两个互相垂直的 p 轨道，与 d(xz)、d(yz) 各形成一个 π 键，加上 σ 键是三重键。Cr–C 只有 1.68 Å，比卡宾的 2.04 Å 短得多。氧化态同样取决于约定：看成 CR⁺ 是 Cr(0)，看成 CR³⁻ 是 Cr(IV)。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'metal-carbenes',
  title: 'Fischer 与 Schrock 卡宾、卡拜（Metal carbenes and carbynes）',
  viz: 'mo-diagram',
  data,
  defaults: { sys: 'fischer', mo: "12a''", k: 1, off: 'none', d: 2.04, shift_metal: 0, shift_acceptor: 0, iso: 0.1 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\psi_\pi=c_M\,d_{yz}+c_C\,p_y,\qquad \frac{c_C}{c_M}\approx\frac{\langle d_{yz}|H|p_y\rangle}{E_\pi-E(p_y)}`,
      note: '二能级近似，忽略重叠。d 低于 p 时，满的 π 轨道以金属为主，空的 π* 以碳为主（Fischer 型）；两者等高时各占一半；d 高于 p 时，满的 π 以碳为主（Schrock 型）。',
    },
    {
      tex: String.raw`\text{L 型}:\ \mathrm{M}^{n+}\,(d^{m})\leftarrow{:}\mathrm{CR_2}\qquad\text{X}_2\text{ 型}:\ \mathrm{M}^{(n+2)+}\,(d^{m-2})=\mathrm{CR_2^{2-}}`,
      note: '两种计数约定：同一个配合物，氧化态相差 2，d 电子数也相差 2，价电子总数相同。它们描述的是同一个电子分布，不是两种不同的分子。',
    },
  ],
  conventions: [
    '方法是扩展 Hückel 法，图中能量只表示高低次序，是定性示意。',
    COMPLEX_PAR_SOURCE + '。C、O、H、Cl 也用同一文件的参数。',
    'z 轴从金属指向卡宾碳，卡宾的取代基在 xz 平面内，所以空的 p 轨道沿 y 方向，与 d(yz) 作用。',
    '卡宾体系只保留一个对称面：a′ 对它不变，a″ 变号。编号数的是全部价层轨道。',
    '氧化态的归属存在争议：Fischer 卡宾通常按 L 型计数，Schrock 卡宾（亚烷基）常按 X₂ 型计数，处在中间的（例如卤代卡宾）两种都不完全合适。IUPAC 建议把所有 M=C 配合物都叫亚烷基配合物（alkylidene）。',
    '能级移动只是用来看趋势，不对应某一个具体的取代基或配体。',
  ],
  steps: [
    { title: 'Fischer 卡宾的 LUMO', text: '默认轨道 12a″：它是 Cr–C 的 π* 轨道，八成在卡宾上，主要是碳的 p 轨道。亲核试剂从这里进攻碳。' },
    { title: '比较两个能级', text: '看能级图左边的 d(yz) 和右边的 p(y)。Fischer 型中 p(y) 高出很多；切换到 (CO)₅Cr=CH₂，差距变小；切换到 (CH₃)₃Ta=CH₂，两者几乎等高。' },
    { title: 'Schrock 卡宾的 HOMO', text: '在 Ta 体系中看 6a″：满的 π 轨道在 Ta 和 C 上几乎平分。碳上电子多，所以亲核，能与 C=O 反应，像磷叶立德那样换成 C=C。' },
    { title: '亲手移动能级', text: '在任一体系中升高金属 d 轨道，或降低配体的受体轨道，看结论中碳的份额：Fischer 型可以连续地变成 Schrock 型。两者是同一种键的两个极端。' },
    { title: '关闭反馈', text: '关闭反馈 π：π 轨道消失，只剩 σ 键。Fischer 卡宾的 C–O 重叠布居随之变大，因为碳失去了来自金属的电子，更依赖 O 的孤对。' },
    { title: '卡拜', text: '切换到卡拜，看 7e：两个互相垂直的 π 键完全等价。改变“简并轨道中的第几个”，可以看到另一个。' },
    { title: '氧化态怎么算', text: '(CH₃)₃Ta=CH₂ 按 X₂ 型是 Ta(V)、d⁰，按 L 型是 Ta(III)、d²。看 6a″ 的份额：π 电子既不全在碳上，也不全在 Ta 上，所以两种写法都是约定。' },
  ],
  crossLinks: ['organic/organometallic/metathesis', 'organic/addition/carbene-spin', 'inorganic/organometallic-steps/fischer-carbene-synthesis', 'inorganic/organometallic-steps/schrock-carbene'],
  prerequisites: ['inorganic/organometallic-bonding/metal-carbonyls'],
  sources: [
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 15 章，15.3 π-Effects in an Octahedron（图 15.6，图示 15.20–15.23）',
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 13 章，13.6.2 Carbene Complexes、13.6.3 Carbyne (Alkylidyne) Complexes（表 13.7，图 13.44、13.46）',
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 11 章，11.1–11.3（图 11.1）',
  ],
};

export default item;
