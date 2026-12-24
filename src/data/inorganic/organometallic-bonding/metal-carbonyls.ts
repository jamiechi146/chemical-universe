// IN-K76 金属羰基：反馈 π 键（知识页，可视化类型 mo-diagram 的 fragments 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { FoSpec, FragmentData, FragSystem } from '../../../knowledge/fragment-mo.ts';
import { Mol, OCTAHEDRON } from '../../../knowledge/fragment-geometry.ts';
import { COMPLEX_PAR_SOURCE } from '../../../knowledge/eht-metals.ts';

/** Cr(CO)₅ with the open site on +z, then a diatomic ligand X–Y with X on the metal */
const build = (X: string, Y: string, xy: number) => (g: { d: number }) => {
  const m = new Mol();
  m.add('Cr', [0, 0, 0]);
  for (const u of OCTAHEDRON.slice(1)) m.co(u, 1.918, 1.141);
  const split = m.atoms.length;
  m.add(Y, [0, 0, g.d + xy], m.add(X, [0, 0, g.d], 0));
  return { atoms: m.atoms, split, sticks: m.sticks };
};
const left: FoSpec[] = [
  { id: 'a₁（空）', side: 0, irrep: 'a1', n: 8, is: { el: ['Cr'], l: 2, m: [0], min: 0.3 } },
  { id: 'd(xz,yz)', side: 0, irrep: 'e', n: 7, is: { el: ['Cr'], l: 2, m: [2, 3], min: 0.6 } },
  { id: 'd(xy)', side: 0, irrep: 'b2', n: 2, is: { el: ['Cr'], l: 2, m: [4], min: 0.6 } },
];
const common: Pick<FragSystem, 'group' | 'electrons' | 'minShare' | 'links' | 'shifts' | 'top'> = {
  group: 'C4v',
  electrons: [56, 10],
  minShare: 0.2,
  links: [{ kind: 'sigma', fo: ['σ（HOMO）'] }, { kind: 'back', fo: ['π*（LUMO）'] }],
  shifts: [{ kind: 'metal', fo: ['d(xz,yz)'], range: [-1.5, 1.5, 0, 0.25] }, { kind: 'acceptor', fo: ['π*（LUMO）'], range: [-1, 2, 0, 0.25] }],
};
const ligand = (el: [string, string], sigma: number, pi: number): FoSpec[] => [
  { id: 'π*（LUMO）', side: 1, irrep: 'e', n: 2, is: { el, l: 1, m: [0, 1], min: 0.99 } },
  { id: 'σ（HOMO）', side: 1, irrep: 'a1', n: 3, is: { el: [el[0]], l: 1, m: [2], min: sigma } },
  { id: 'π', side: 1, irrep: 'e', n: 1, is: { el, l: 1, m: [0, 1], min: pi } },
];

const data: FragmentData = {
  mode: 'fragments',
  systems: [
    {
      ...common, id: 'CO', name: 'Cr(CO)₅–CO', cols: ['Cr(CO)₅', 'CO'], geo: build('C', 'O', 1.141),
      controls: { d: [1.7, 3.2, 1.918, 0.05] },
      geometry: 'Cr–C 1.918 Å、C–O 1.141 Å（Jost 等 1975 年的中子衍射值，转引自检索摘要）',
      counting: 'Cr(CO)₅ 有 6 + 5 × 10 = 56 个价电子，CO 有 10 个',
      fo: [...left, ...ligand(['C', 'O'], 0.35, 0.99)],
      bonds: [{ a: 11, b: 12, label: 'C–O' }],
      first: '8e',
      expect: { homo: '2b2', order: ['8e', '2b2', '9e', '12a1'], source: 'Miessler 第 5 版 13.4.1 节；Albright 第 2 版 15.3 节与 17.2 节', deviation: '在完整的 Cr(CO)₆ 中，8e 与 2b₂ 是同一组 t₂g，能量相等；画成片段后它们才分开标记。σ 给电子对 C–O 键的影响也与 Miessler 的说法不同：书中认为它也削弱 C–O 键，而这里算出它使重叠布居略微增大，因为 CO 的 HOMO 稍带反键性质。几乎没有反馈的 [Ir(CO)₆]³⁺ 的 ν(CO) 高达 2254–2295 cm⁻¹（Crabtree 第 4 章），高于游离 CO，支持后一种看法。' },
      note: 'CO 用 HOMO 的 σ 电子对（C 上的瓣最大）给电子，同时用空的 π* 接受金属 d 电子。两者互相促进：σ 给电子使金属更富电子，反馈 π 又把电子带走。电子进入反键的 π*，所以反馈 π 明显削弱 C–O 键。',
    },
    {
      ...common, id: 'N2', name: 'Cr(CO)₅–N₂', cols: ['Cr(CO)₅', 'N₂'], geo: build('N', 'N', 1.12),
      controls: { d: [1.7, 3.2, 1.95, 0.05] },
      geometry: '为了比较，Cr–N 取 1.95 Å、N–N 取 1.12 Å（示意，待核实）',
      counting: 'Cr(CO)₅ 有 56 个价电子，N₂ 有 10 个',
      fo: [...left, ...ligand(['N', 'N'], 0.45, 0.99)],
      bonds: [{ a: 11, b: 12, label: 'N–N' }],
      first: '8e',
      expect: { homo: '8e', order: ['2b2', '8e', '12a1'], source: 'Miessler 第 5 版 13.4.1 节（练习 13.4）；Albright 第 2 版 15.3 节，表 15.1' },
      note: 'N₂ 与 CO 等电子，但两端相同，σ 和 π* 都平均分布在两个 N 上，与金属的重叠较小。所以 N₂ 的给电子和接受电子能力都比 CO 弱，Cr–N₂ 键也弱得多。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'metal-carbonyls',
  title: '金属羰基：反馈 π 键（Metal carbonyls and π back-bonding）',
  viz: 'mo-diagram',
  data,
  defaults: { sys: 'CO', mo: '8e', k: 1, off: 'none', d: 1.918, shift_metal: 0, shift_acceptor: 0, iso: 0.1 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\psi_{\pi}\approx d_{\pi}+\lambda\,\pi^{*},\qquad \lambda\approx-\frac{H_{d\pi^{*}}-E_dS_{d\pi^{*}}}{E_{\pi^{*}}-E_d}`,
      note: '一阶微扰近似，要求 |λ| 远小于 1。λ² 大致就是转移到 π* 上的电子比例：金属 d 能级越高、π* 越低，反馈越强。',
    },
    {
      tex: String.raw`\tilde\nu=\frac{1}{2\pi c}\sqrt{\frac{k}{\mu}}`,
      note: '谐振子近似，μ 是 C 和 O 的约化质量。C–O 键越弱，力常数 k 越小，伸缩频率越低。此式把 CO 当作孤立的双原子分子，忽略几个 CO 之间的耦合。',
    },
  ],
  conventions: [
    '方法是扩展 Hückel 法，图中能量只表示高低次序，是定性示意。z 轴沿所研究的金属–配体键，点群 C₄v。',
    COMPLEX_PAR_SOURCE + '。',
    '轨道编号数的是全部价层轨道。CO 的 HOMO 在教材中叫 3σ（只数价层）或 5σ，LUMO 叫 1π*（只数价层）或 2π。',
    '给出或得到的电子数、重叠布居都是 Mulliken 布居，依赖参数，只用来比较大小。',
    '“能级移动”只改变所选轨道的能量，几何构型和共振积分不变。',
  ],
  steps: [
    { title: '反馈 π 键', text: '默认轨道 8e：金属的 d(xz) 与 CO 的 π* 同相重叠，成为成键轨道。它装着原来的 d 电子，所以电子从金属流向 CO。拖动“第几个”可看另一个 d(yz)。' },
    { title: '两个片段', text: '在能级图上点右边的 σ（HOMO）和 π*（LUMO）：两者在 C 上的瓣都比在 O 上的大，所以 CO 用 C 端配位。再点左边的 a₁（空），它指向空缺的配位点。' },
    { title: '分别关闭两种作用', text: '关闭反馈 π，C–O 的重叠布居回升，甚至略高于游离 CO；关闭 σ 给电子，它反而下降。所以 C–O 键变弱来自反馈 π。' },
    { title: '金属的电子密度', text: '拖动金属 d 能级：向上相当于金属带负电或配体更富电子，反馈增强，C–O 键变弱。这对应实测的 ν(CO)：[V(CO)₆]⁻ 1859、Cr(CO)₆ 2000、[Mn(CO)₆]⁺ 2100 cm⁻¹，游离 CO 是 2143 cm⁻¹。' },
    { title: '距离', text: '把 CO 拉远：π 型重叠比 σ 型重叠衰减得快，反馈先消失。' },
    { title: '与 N₂ 比较', text: '切换到 N₂：给出的电子明显更少，得到的也略少，金属与配体之间的重叠布居小得多。N₂ 的两端相同，没有像 CO 的 C 端那样大的瓣。' },
  ],
  crossLinks: ['organic/organometallic-concepts/electron-counting'],
  prerequisites: ['inorganic/molecular-orbitals/heteronuclear-mo', 'inorganic/ligand-field/pi-effects'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 13 章，13.4.1 Carbonyl (CO) Complexes（ν(CO) 数值）',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 15 章，15.3 π-Effects in an Octahedron（表 15.1、图 15.5）',
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 4 章（羰基配合物）',
  ],
};

export default item;
