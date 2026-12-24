// IN-K54 π 给体、π 受体与光谱化学序列（知识页，可视化类型 mo-diagram 的 fragments 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { FoSpec, FragmentData, FragSystem } from '../../../knowledge/fragment-mo.ts';
import { Mol, OCTAHEDRON, along } from '../../../knowledge/fragment-geometry.ts';
import { COMPLEX_PAR_SOURCE } from '../../../knowledge/eht-metals.ts';

const metal: FoSpec[] = [
  { id: '4p', side: 0, irrep: 't1u', n: 1, is: { el: ['Cr'], l: 1, min: 0.99 } },
  { id: '4s', side: 0, irrep: 'a1g', n: 1, is: { el: ['Cr'], l: 0, min: 0.99 } },
  { id: 'd(e_g)', side: 0, irrep: 'eg', n: 1, is: { el: ['Cr'], l: 2, m: [0, 1], min: 0.99 } },
  { id: 'd(t₂g)', side: 0, irrep: 't2g', n: 1, is: { el: ['Cr'], l: 2, m: [2, 3, 4], min: 0.99 } },
];
const ml6 = (el: string) => (g: { d: number }) => {
  const m = new Mol();
  m.add('Cr', [0, 0, 0]);
  for (const u of OCTAHEDRON) m.add(el, along(u, g.d), 0);
  return { atoms: m.atoms, split: 1, sticks: m.sticks };
};
const gap = { label: 'Δₒ', lower: 'd(t₂g)', upper: 'd(e_g)' };
const halide = (el: string, name: string, d: [number, number, number, number], geometry: string, note: string): FragSystem => ({
  id: el, name, cols: ['Cr³⁺', `6 ${el}⁻`], geo: ml6(el), controls: { d }, geometry, group: 'Oh',
  electrons: [3, 48], counting: 'Cr(III) 有 3 个 d 电子，每个卤离子有 8 个价电子，共 51 个', dn: [-3, 7],
  fo: [
    ...metal,
    { id: 'σ(a₁g)', side: 1, irrep: 'a1g', n: 2, is: { el: [el], l: 1, min: 0.85 } },
    { id: 'σ(e_g)', side: 1, irrep: 'eg', n: 2, is: { el: [el], l: 1, min: 0.85 } },
    { id: 'σ,π(t₁u)', side: 1, irrep: 't1u', n: 2, is: { el: [el], l: 1, min: 0.85 } },
    { id: 'π(t₂g)', side: 1, irrep: 't2g', n: 1, is: { el: [el], l: 1, min: 0.99 } },
  ],
  links: [{ kind: 'pidon', fo: ['π(t₂g)'] }, { kind: 'sigma', fo: ['σ(a₁g)', 'σ(e_g)', 'σ,π(t₁u)'] }],
  shifts: [{ kind: 'donor', fo: ['π(t₂g)'], range: [-2, 2, 0, 0.25] }],
  gap, first: '2t2g',
  expect: { homo: '2t2g', lumo: '3eg', order: ['1t2g', '2t2g', '3eg'], source: 'Miessler 第 5 版 10.3.2 节；Albright 第 2 版 15.3 节' },
  note,
});

const data: FragmentData = {
  mode: 'fragments',
  systems: [
    {
      id: 'CO', name: 'Cr(CO)₆', cols: ['Cr', '6 CO'], group: 'Oh',
      geo: (g) => { const m = new Mol(); m.add('Cr', [0, 0, 0]); for (const u of OCTAHEDRON) m.co(u, g.d, 1.141); return { atoms: m.atoms, split: 1, sticks: m.sticks }; },
      controls: { d: [1.75, 2.5, 1.918, 0.05] },
      geometry: 'Cr–C 1.918 Å、C–O 1.141 Å（Jost 等 1975 年的中子衍射值，转引自检索摘要）',
      electrons: [6, 60], counting: 'Cr(0) 有 6 个 d 电子，每个 CO 有 10 个价电子，共 66 个；其中 6 个 CO 的 σ 电子对加上 d 电子是 18 个', dn: [-6, 4],
      fo: [
        ...metal,
        { id: '2π*(t₂u)', side: 1, irrep: 't2u', n: 2, is: { el: ['C', 'O'], l: 1, min: 0.95 } },
        { id: '2π*(t₂g)', side: 1, irrep: 't2g', n: 2, is: { el: ['C', 'O'], l: 1, min: 0.95 } },
        { id: 'σ(e_g)', side: 1, irrep: 'eg', n: 3, is: { el: ['C'], l: 1, min: 0.2 } },
        { id: 'σ(t₁u)', side: 1, irrep: 't1u', n: 4, is: { el: ['C'], l: 1, min: 0.2 } },
        { id: 'σ(a₁g)', side: 1, irrep: 'a1g', n: 3, is: { el: ['C', 'O'], l: 1, min: 0.6 } },
      ],
      links: [{ kind: 'back', fo: ['2π*(t₂g)'] }, { kind: 'sigma', fo: ['σ(e_g)', 'σ(t₁u)', 'σ(a₁g)'] }],
      shifts: [{ kind: 'acceptor', fo: ['2π*(t₂g)'], range: [-1, 3, 0, 0.25] }],
      gap, first: '2t2g',
      expect: { homo: '2t2g', order: ['3a1g', '4t1u', '3eg', '2t2g', '2t2u', '4eg'], source: 'Miessler 第 5 版 10.3.2 节（图 10.7）；Albright 第 2 版 15.3 节', deviation: '算出的 LUMO 是 CO 自己的 2t₂u 组合，它与金属没有作用；e_g* 比 CO 的各个 π* 组合高得多。扩展 Hückel 法明显高估了强反键轨道的能量，所以这里的 Δₒ 只能比较大小。' },
      note: 'CO 的 2π* 是空的，比金属 d 轨道高。t₂g 与它同相混合后下降，电子流向配体，Δₒ 变大。这样的配体叫 π 受体，位于光谱化学序列的强场一端。',
    },
    {
      id: 'H', name: '[CrH₆]³⁻（假想）', cols: ['Cr³⁺', '6 H⁻'], group: 'Oh', geo: ml6('H'),
      controls: { d: [1.5, 2.2, 1.7, 0.05] }, geometry: '假想的模型，Cr–H 取 1.70 Å（示意）',
      electrons: [3, 12], counting: 'Cr(III) 有 3 个 d 电子，每个 H⁻ 给出 2 个，共 15 个', dn: [-3, 7],
      fo: [...metal, { id: 'σ(e_g)', side: 1, irrep: 'eg', n: 1, is: { el: ['H'], l: 0, min: 0.99 } }, { id: 'σ(t₁u)', side: 1, irrep: 't1u', n: 1, is: { el: ['H'], l: 0, min: 0.99 } }, { id: 'σ(a₁g)', side: 1, irrep: 'a1g', n: 1, is: { el: ['H'], l: 0, min: 0.99 } }],
      links: [{ kind: 'sigma', fo: ['σ(e_g)', 'σ(t₁u)', 'σ(a₁g)'] }],
      gap, first: '1t2g',
      expect: { homo: '1t2g', lumo: '2eg', order: ['1a1g', '1eg', '1t2g', '2eg'], source: 'Miessler 第 5 版 10.3.1 节；Albright 第 2 版 15.2 节' },
      note: 'H⁻ 只有一个 1s 轨道，没有 π 轨道，所以 t₂g 是纯粹的非键轨道，Δₒ 只由 σ 作用决定。NH₃ 这类只给 σ 电子的配体与它相似，位于序列中间。',
    },
    halide('F', '[CrF₆]³⁻', [1.75, 2.4, 1.9, 0.05], 'Cr–F 取 1.90 Å（按离子半径估计的近似值，待核实）', 'F⁻ 的 2p 轨道是满的，比金属 d 轨道低。t₂g 与它反相混合后上升，成为反键的 t₂g*，Δₒ 变小。这样的配体叫 π 给体，位于序列的弱场一端。'),
    halide('Cl', '[CrCl₆]³⁻', [2.1, 2.9, 2.34, 0.05], 'Cr–Cl 取 2.34 Å（近似值，待核实）', 'Cl⁻ 的 3p 轨道比 F⁻ 的 2p 更接近金属 d 轨道，π 作用抬高 t₂g 更多；它的 σ 作用又较弱，所以 Δₒ 比 F⁻ 更小。'),
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'pi-effects',
  title: 'π 给体、π 受体与光谱化学序列（π effects and the spectrochemical series）',
  viz: 'mo-diagram',
  data,
  defaults: { sys: 'CO', mo: '2t2g', k: 1, off: 'none', d: 1.918, shift_acceptor: 0, dn: 0, iso: 0.1 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\Gamma_\pi=T_{1g}+T_{2g}+T_{1u}+T_{2u}`,
      note: '六个配体的 12 个 π 轨道在 O_h 点群中的约化结果。金属只有 t₂g（d(xy)、d(xz)、d(yz)）能与其中的 T₂g 作用；T₁u 与金属 p 轨道对称性相同，但那里 σ 作用占主导；T₁g 和 T₂u 没有匹配的金属轨道。',
    },
    {
      tex: String.raw`\Delta E(t_{2g})\approx\frac{\left(H_{d\pi}-E_dS_{d\pi}\right)^2}{E_d-E_\pi}`,
      note: '二阶微扰近似，要求能级差远大于相互作用。π 给体的满轨道较低（E_π < E_d），t₂g 上升；π 受体的空轨道较高（E_π > E_d），t₂g 下降。能级差越小，移动越大。',
    },
    {
      tex: String.raw`\Delta_o=E(e_g^{*})-E(t_{2g}),\qquad \Delta_o(\pi\text{ 给体})<\Delta_o(\text{只有 }\sigma)<\Delta_o(\pi\text{ 受体})`,
      note: '条件：σ 给电子能力相近。σ 作用抬高 e_g*，π 作用移动 t₂g，两者一起决定 Δₒ。这是总的趋势，不是每一对配体都严格满足。',
    },
  ],
  conventions: [
    '方法是扩展 Hückel 法（与“八面体配合物的分子轨道”相同），图中能量只表示高低次序，是定性示意。',
    COMPLEX_PAR_SOURCE + '。金属参数没有按氧化态修正。',
    '轨道编号数的是配合物的全部价层轨道，所以 Cr(CO)₆ 的前线轨道叫 2t₂g；教材常把它简称为 t₂g。',
    '“能级移动”只改变所选配体轨道的能量，共振积分不变。“关闭”某种作用，是把这组配体轨道与金属之间的重叠和共振积分都设为零。',
    '给出或得到的电子数是 Mulliken 布居的变化，依赖参数，只用来比较大小。改变电子数时按能级从低到高填充，没有重新计算能级，也不考虑高自旋。',
  ],
  steps: [
    { title: '只有 σ 作用', text: '选 [CrH₆]³⁻，看 1t₂g：它完全在金属上，与配体没有重叠。这是比较的起点。' },
    { title: 'π 受体：CO', text: '选 Cr(CO)₆，看 2t₂g：金属 d 轨道的瓣与 CO 的 π* 同相相连，电子延伸到配体上。它是成键轨道，能量下降。' },
    { title: '关闭反馈 π', text: '把“相互作用”改为关闭反馈 π：t₂g 上升，Δₒ 变小。两次 Δₒ 的差就是 π 受体的贡献。' },
    { title: 'π 给体：F⁻', text: '选 [CrF₆]³⁻，看 2t₂g：金属与 F 的 2p 之间有节面，这是反键轨道。关闭 π 给电子后，t₂g 下降，Δₒ 变大。' },
    { title: '移动配体的 π 能级', text: '拖动能级移动：π 受体的空轨道越低，或 π 给体的满轨道越高，就越接近金属 d 轨道，作用越强。' },
    { title: '光谱化学序列', text: '依次切换 Cl⁻、F⁻、H⁻、CO，看 Δₒ：从弱场到强场递增。常见的次序是 I⁻ < Br⁻ < Cl⁻ < F⁻ < H₂O < NH₃ < CN⁻ < CO，两端分别是 π 给体和 π 受体。' },
    { title: '电子数', text: '对 Cr(CO)₆ 增加电子：先进入 CO 自己的 π* 组合，这是计算高估 e_g* 的结果。对 [CrF₆]³⁻ 增加电子：先填 t₂g*，它有反键性质，所以 π 给体配合物不强求 18 个电子。' },
  ],
  crossLinks: ['inorganic/organometallic-bonding/metal-carbonyls'],
  prerequisites: ['inorganic/ligand-field/ligand-field-mo'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 10 章，10.3（配体场理论与 π 成键）',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 15 章，15.3 π-Effects in an Octahedron',
    'A. Jost, B. Rees, W. B. Yelon, Acta Crystallogr. B 1975, 31, 2649（Cr(CO)₆ 的中子衍射结构；页码待核实）',
  ],
};

export default item;
