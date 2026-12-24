// IN-K78 烯烃配合物：Dewar–Chatt–Duncanson 模型（知识页，可视化类型 mo-diagram 的 fragments 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { FoSpec, FragmentData, FragSystem } from '../../../knowledge/fragment-mo.ts';
import { Mol, OCTAHEDRON, ethylene, phosphine } from '../../../knowledge/fragment-geometry.ts';
import { COMPLEX_PAR_SOURCE } from '../../../knowledge/eht-metals.ts';

const c2h4: FoSpec[] = [
  { id: 'π*', side: 1, irrep: 'b', n: 3, is: { el: ['C'], l: 1, m: [2], min: 0.85 } },
  { id: 'π', side: 1, irrep: 'a', n: 4, is: { el: ['C'], l: 1, m: [2], min: 0.8 } },
];
const common: Pick<FragSystem, 'group' | 'links' | 'shifts' | 'energy'> = {
  group: 'C2',
  links: [{ kind: 'sigma', fo: ['π'] }, { kind: 'back', fo: ['π*'] }],
  shifts: [{ kind: 'acceptor', fo: ['π*'], range: [-2, 1, 0, 0.25] }],
  energy: true,
};
const rot = (start: number): [number, number, number, number] => [0, 90, start, 5];

const data: FragmentData = {
  mode: 'fragments',
  systems: [
    {
      ...common, id: 'PtCl3', name: '[PtCl₃(C₂H₄)]⁻', cols: ['PtCl₃⁻', 'C₂H₄'],
      geo: (g) => {
        const m = new Mol();
        m.add('Pt', [0, 0, 0]);
        m.add('Cl', [0, 0, -2.34], 0);
        for (const x of [2.302, -2.302]) m.add('Cl', [x, 0, 0], 0);
        ethylene(m, g.d, g.rot, 1.375);
        return { atoms: m.atoms, split: 4, sticks: m.sticks };
      },
      controls: { d: [1.8, 3.2, 2.02, 0.05], rot: rot(0) },
      geometry: 'Pt–C 2.13 Å、C–C 1.375 Å、Pt–Cl 2.34 Å（反位）和 2.30 Å（顺位）：Love 等 1975 年的中子衍射值，转引自检索摘要；CH₂ 后弯 15°（示意）',
      electrons: [32, 12], counting: 'Pt(II) 有 8 个 d 电子，三个 Cl⁻ 各有 8 个价电子，C₂H₄ 有 12 个。按配体给电子计数，金属周围是 16 个电子',
      fo: [
        { id: 'a₁（空）', side: 0, irrep: 'a', n: 9, is: { el: ['Pt'], l: 2, m: [0, 1], min: 0.4 } },
        { id: 'd(xz)', side: 0, irrep: 'b', n: 8, is: { el: ['Pt'], l: 2, m: [2], min: 0.6 } },
        { id: 'd(xy)', side: 0, irrep: 'a', n: 8, is: { el: ['Pt'], l: 2, m: [4], min: 0.6 } },
        { id: 'd(z²)', side: 0, irrep: 'a', n: 7, is: { el: ['Pt'], l: 2, m: [0, 1], min: 0.6 } },
        { id: 'd(yz)', side: 0, irrep: 'b', n: 7, is: { el: ['Pt'], l: 2, m: [3], min: 0.6 } },
        ...c2h4,
      ],
      bonds: [{ a: 4, b: 7, label: 'C–C' }], minShare: 0.4, first: '9b',
      expect: { homo: '10b', lumo: '13a', order: ['10a', '9b', '10b', '13a', '11b'], source: 'Albright 第 2 版 18.4 节（图 18.8）；Miessler 第 5 版 13.5.1 节' },
      note: '乙烯用满的 π 轨道给出电子，进入金属指向它的空轨道；金属用满的 d 轨道把电子送进乙烯的 π*。两者都削弱 C=C 键，所以它从 133.7 pm 变长到 137.5 pm。乙烯绕 z 轴转 90° 后，π* 改与 d(xz) 作用，得到的电子几乎不变；能量仍然升高，是因为 CH₂ 靠近了两侧的 Cl，满轨道互相排斥。所以晶体中 C=C 垂直于 PtCl₃ 平面。',
    },
    {
      ...common, id: 'PtP2', name: 'Pt(PH₃)₂(C₂H₄)', cols: ['Pt(PH₃)₂', 'C₂H₄'],
      geo: (g) => {
        const m = new Mol();
        m.add('Pt', [0, 0, 0]);
        for (const f of [0, 180]) phosphine(m, 180 - 55.8, f, 2.27);
        const split = m.atoms.length;
        ethylene(m, g.d, g.rot, 1.43, 25);
        return { atoms: m.atoms, split, sticks: m.sticks };
      },
      controls: { d: [1.8, 3.2, 1.99, 0.05], rot: rot(90) },
      geometry: 'Pt–C 2.11 Å、C–C 1.43 Å、Pt–P 2.27 Å、P–Pt–P 111.6°（参照 Pt(PPh₃)₂(C₂H₄) 的近似值，待核实），PPh₃ 简化为 PH₃',
      electrons: [26, 12], counting: 'Pt(0) 有 10 个 d 电子，两个 PH₃ 各有 8 个价电子，C₂H₄ 有 12 个。按配体给电子计数，金属周围是 16 个电子',
      fo: [
        { id: 'a₁（空）', side: 0, irrep: 'a', n: 8, is: { el: ['Pt'], l: 1, m: [2], min: 0.5 } },
        { id: 'd(xz)–p(x)', side: 0, irrep: 'b', n: 6, is: { el: ['Pt'], l: 2, m: [2], min: 0.2 } },
        { id: 'd(x²−y²)', side: 0, irrep: 'a', n: 7, is: { el: ['Pt'], l: 2, m: [0, 1], min: 0.5 } },
        { id: 'd(yz)', side: 0, irrep: 'b', n: 5, is: { el: ['Pt'], l: 2, m: [3], min: 0.9 } },
        ...c2h4,
      ],
      bonds: [{ a: 9, b: 12, label: 'C–C' }], minShare: 0.4, first: '8b',
      expect: { homo: '8b', lumo: '9b', order: ['8b', '9b'], source: 'Albright 第 2 版 19.4 节与 19.5 节（图示 19.32、19.33）' },
      note: 'd¹⁰ 的 PtL₂ 片段有一个特别高的满轨道 d(xz)–p(x)，它在 P–Pt–P 平面内，并被两个膦推高、朝乙烯一侧伸出。乙烯躺在这个平面内时，π* 正好与它重叠，反馈很强，接近“金属杂环丙烷”。转动 90° 后，π* 只能与低而紧缩的 d(yz) 作用，体系明显升高，所以这类配合物是平面的。',
    },
    {
      ...common, id: 'CrCO5', name: 'Cr(CO)₅(C₂H₄)', cols: ['Cr(CO)₅', 'C₂H₄'],
      geo: (g) => {
        const m = new Mol();
        m.add('Cr', [0, 0, 0]);
        for (const u of OCTAHEDRON.slice(1)) m.co(u, 1.9, 1.14);
        const split = m.atoms.length;
        ethylene(m, g.d, g.rot, 1.39);
        return { atoms: m.atoms, split, sticks: m.sticks };
      },
      controls: { d: [1.9, 3.3, 2.15, 0.05], rot: rot(0) },
      geometry: 'Cr–C(乙烯) 2.26 Å、C–C 1.39 Å、Cr–CO 1.90 Å（示意，待核实）',
      electrons: [56, 12], counting: 'Cr(CO)₅ 有 56 个价电子，C₂H₄ 有 12 个。按配体给电子计数，金属周围是 18 个电子',
      fo: [
        { id: 'a₁（空）', side: 0, irrep: 'a', n: 15, is: { el: ['Cr'], l: 2, m: [0], min: 0.3 } },
        { id: 'd(xz)', side: 0, irrep: 'b', n: 13, is: { el: ['Cr'], l: 2, m: [2, 3], min: 0.6 } },
        { id: 'd(yz)', side: 0, irrep: 'b', n: 14, is: { el: ['Cr'], l: 2, m: [2, 3], min: 0.6 } },
        { id: 'd(xy)', side: 0, irrep: 'a', n: 14, is: { el: ['Cr'], l: 2, m: [4], min: 0.6 } },
        ...c2h4,
      ],
      bonds: [{ a: 11, b: 14, label: 'C–C' }], minShare: 0.4, first: '15b',
      expect: { homo: '16b', source: 'Albright 第 2 版 18.4 节（图 18.8）' },
      note: 'Cr(CO)₅ 的 d(xz) 和 d(yz) 能量相同，不论乙烯怎样转，π* 总能找到一个满的 d 轨道组合。转到 45° 时与它作用的是两者的组合，能量只略微升高。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'alkene-complexes',
  title: '烯烃配合物：Dewar–Chatt–Duncanson 模型（Alkene complexes）',
  viz: 'mo-diagram',
  data,
  defaults: { sys: 'PtCl3', mo: '9b', k: 1, off: 'none', d: 2.02, rot: 0, shift_acceptor: 0, iso: 0.1 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\Delta E\approx-2\frac{\langle\pi|H|\sigma_M\rangle^2}{E(\sigma_M)-E(\pi)}-2\frac{\langle d_\pi|H|\pi^{*}\rangle^2}{E(\pi^{*})-E(d_\pi)}`,
      note: '二阶微扰近似，忽略重叠；两项分别是 σ 给电子和反馈 π，每项各有 2 个电子。能级差越小，稳定化越大。它没有包含满轨道之间的排斥。',
    },
    {
      tex: String.raw`S(\theta)=S_{yz}\cos\theta\ \ (d_{yz}),\qquad S(\theta)=S_{xz}\sin\theta\ \ (d_{xz})`,
      note: '乙烯绕 z 轴从 y 方向转过 θ 时，π* 与两个 d 轨道的重叠。条件：只转动，不改变距离。两个 d 轨道相同时（C₄v 片段），重叠的平方和与 θ 无关。',
    },
  ],
  conventions: [
    '方法是扩展 Hückel 法，图中能量只表示高低次序，是定性示意。',
    COMPLEX_PAR_SOURCE + '。',
    'z 轴从金属指向乙烯的中点。PtCl₃ 和 PtP₂ 都在 xz 平面内；转角为 0° 时 C=C 沿 y 轴，90° 时沿 x 轴。',
    '转动时保持的对称性只有 C₂，所以轨道只分 a（绕 z 轴转 180° 不变）和 b（变号）两类。编号数的是全部价层轨道。',
    '轨道能量之和只反映轨道作用，不是真实的转动能垒，也没有让配体结构随转角变化。',
    '重叠布居和电子转移数依赖参数，只用来比较大小。',
  ],
  steps: [
    { title: '反馈 π 键', text: '默认轨道 9b：Pt 的 d(yz) 与乙烯的 π* 同相重叠，电子从金属流向乙烯。' },
    { title: 'σ 给电子', text: '选 10a：乙烯的 π 轨道整个对着金属的空轨道，绕键轴对称，所以叫 σ 给电子。能级图中它低于乙烯原来的 π。' },
    { title: '关闭其中一种', text: '分别关闭两种作用，看 C–C 的重叠布居：关闭任何一种，它都回升。π 给出电子和 π* 得到电子都削弱 C=C 键。' },
    { title: '取代基的影响', text: '把 π* 向下移动，相当于在烯烃上接 F、CN 等吸电子基：反馈增强，C–C 键更弱。实际上 π 也会同时下降，σ 给电子减弱。' },
    { title: '转动乙烯', text: '拖动转角，看结论中 π* 得到的电子。[PtCl₃(C₂H₄)]⁻ 几乎不变，因为两个方向都有满的 d 轨道；Pt(PH₃)₂(C₂H₄) 从 90° 转到 0° 时减少一半以上，因为只有平面内的那个轨道又高又伸展。两者的能量都升高，但原因不同：前者是与 Cl 的排斥，后者是失去反馈。' },
    { title: 'd¹⁰ 与 d⁸ 比较', text: '切换到 Pt(PH₃)₂(C₂H₄)：π* 得到的电子多得多，C–C 键更弱（实测约 1.43 Å，待核实）。强反馈的极端就是金属杂环丙烷。' },
  ],
  crossLinks: ['organic/oxidation/wacker'],
  prerequisites: ['inorganic/organometallic-bonding/metal-carbonyls'],
  sources: [
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 18 章，18.4（图 18.8）；第 19 章，19.4 与 19.5（ML₂ 片段及其烯烃配合物）',
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 13 章，13.5.1 Linear Pi Systems',
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 5 章，5.1',
    'R. A. Love, T. F. Koetzle, G. J. B. Williams, L. C. Andrews, R. Bau, Inorg. Chem. 1975, 14, 2653（Zeise 盐的中子衍射结构）',
  ],
};

export default item;
