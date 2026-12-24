// IN-K84 烯丙基、二烯与芳烃配合物（知识页，可视化类型 mo-diagram 的 fragments 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { FoSpec, FragmentData, FragSystem } from '../../../knowledge/fragment-mo.ts';
import { Mol, spin, tricarbonyl } from '../../../knowledge/fragment-geometry.ts';
import { COMPLEX_PAR_SOURCE } from '../../../knowledge/eht-metals.ts';

/** frontier orbitals of M(CO)₃ in the mirror plane xz: numbers as in the C₃ᵥ fragment of Albright, fig. 20.1 */
const m3 = (el: string): FoSpec[] => [
  { id: '2a₁（空）', side: 0, irrep: "a'", n: 13, is: { el: [el, 'C'], l: 1, min: 0.4 } },
  { id: '2e(yz)', side: 0, irrep: "a''", n: 8, is: { el: [el], l: 2, m: [3], min: 0.3 } },
  { id: '2e(xz)', side: 0, irrep: "a'", n: 12, is: { el: [el], l: 2, m: [2], min: 0.3 } },
  { id: '1e(x²−y²)', side: 0, irrep: "a'", n: 11, is: { el: [el], l: 2, m: [1, 2], min: 0.8 } },
  { id: '1e(xy)', side: 0, irrep: "a''", n: 7, is: { el: [el], l: 2, m: [3, 4], min: 0.8 } },
  { id: '1a₁(z²)', side: 0, irrep: "a'", n: 10, is: { el: [el], l: 2, m: [0], min: 0.8 } },
];
const common: Pick<FragSystem, 'minShare' | 'links' | 'top'> = {
  minShare: 0.4, top: 0,
  links: [{ kind: 'sigma', fo: ['ψ₁'] }, { kind: 'pidon', fo: ['ψ₂'] }, { kind: 'back', fo: ['ψ₃'] }],
};
const acceptor = (fo: string) => ({ kind: 'acceptor' as const, fo: [fo], range: [-2, 1, 0, 0.25] as [number, number, number, number] });

const data: FragmentData = {
  mode: 'fragments',
  systems: [
    {
      ...common, id: 'benzene', name: 'Cr(CO)₃(C₆H₆)', cols: ['Cr(CO)₃', 'C₆H₆'], group: 'C3',
      geo: (g) => {
        const m = new Mol();
        m.add('Cr', [0, 0, 0]);
        tricarbonyl(m, 1.845, 1.15, 0);
        const split = m.atoms.length;
        const c = Array.from({ length: 6 }, (_, k) => m.add('C', spin([1.41, 0, g.d], 60 * k + g.rot), 0));
        c.forEach((a, k) => { m.sticks.push([a, c[(k + 1) % 6]]); m.add('H', spin([2.49, 0, g.d], 60 * k + g.rot), a); });
        return { atoms: m.atoms, split, sticks: m.sticks };
      },
      controls: { d: [1.5, 2.8, 1.72, 0.05], rot: [0, 60, 30, 5] },
      geometry: '参照同类 η⁶-芳烃配合物的晶体结构（Cr 到环中心 1.71–1.73 Å、Cr–CO 1.84–1.85 Å，转引自检索摘要）；C–C 取 1.41 Å。“距离”指金属到环平面的距离',
      electrons: [36, 30], counting: 'Cr(CO)₃ 有 6 + 3 × 10 = 36 个价电子，C₆H₆ 有 30 个，其中 6 个 π 电子。按配体给电子计数，金属周围是 18 个电子',
      fo: [
        { id: '2a₁（空）', side: 0, irrep: 'a', n: 7, is: { el: ['Cr', 'C'], l: 1, min: 0.4 } },
        { id: '2e（空）', side: 0, irrep: 'e', n: 7, is: { el: ['Cr'], l: 2, m: [2, 3], min: 0.4 } },
        { id: '1e', side: 0, irrep: 'e', n: 6, is: { el: ['Cr'], l: 2, min: 0.65 } },
        { id: '1a₁(z²)', side: 0, irrep: 'a', n: 6, is: { el: ['Cr'], l: 2, m: [0], min: 0.65 } },
        { id: 'ψ₄,₅', side: 1, irrep: 'e', n: 6, is: { el: ['C'], l: 1, m: [2], min: 0.99 } },
        { id: 'ψ₂,₃', side: 1, irrep: 'e', n: 5, is: { el: ['C'], l: 1, m: [2], min: 0.99 } },
        { id: 'ψ₁', side: 1, irrep: 'a', n: 4, is: { el: ['C'], l: 1, m: [2], min: 0.99 } },
      ],
      links: [{ kind: 'sigma', fo: ['ψ₁'] }, { kind: 'pidon', fo: ['ψ₂,₃'] }, { kind: 'back', fo: ['ψ₄,₅'] }],
      shifts: [acceptor('ψ₄,₅')], bonds: [{ a: 7, b: 8, label: '环上 C–C' }], energy: true, first: '10e',
      expect: { homo: '11e', order: ['10e', '11a', '11e', '15e'], source: 'Albright 第 2 版 20.1 节与 20.2 节；习题 20.2（转动能垒约 0.2 kcal/mol）；Crabtree 第 7 版第 5 章' },
      note: '苯的六个 π 电子占据 ψ₁ 和 ψ₂,₃，三对电子进入 Cr(CO)₃ 的三个空轨道 2a₁ 和 2e，相当于三个配体。金属的 1a₁ 和 1e 装着 6 个 d 电子，与八面体的 t₂g 对应；其中 1e 能把少量电子送进空的 ψ₄,₅。环转动时能量几乎不变，因为 Cr(CO)₃ 对环近似轴对称。',
    },
    {
      ...common, id: 'butadiene', name: 'Fe(CO)₃(C₄H₆)', cols: ['Fe(CO)₃', 'C₄H₆'], group: 'Cs',
      geo: (g) => {
        const m = new Mol();
        m.add('Fe', [0, 0, 0]);
        tricarbonyl(m, 1.78, 1.15, 180);
        const split = m.atoms.length;
        const x = 1.04;
        const c1 = m.add('C', [x - 1.254, 1.367, g.d], 0);
        const c2 = m.add('C', [x, 0.7, g.d], 0);
        const c3 = m.add('C', [x, -0.7, g.d], 0);
        const c4 = m.add('C', [x - 1.254, -1.367, g.d], 0);
        m.sticks.push([c1, c2], [c2, c3], [c3, c4]);
        for (const [c, q] of [[c2, 1], [c3, -1]] as const) m.add('H', [x + 0.96, q * 1.21, g.d], c);
        for (const [c, q] of [[c1, 1], [c4, -1]] as const) { m.add('H', [x - 0.747, q * 2.322, g.d], c); m.add('H', [x - 2.334, q * 1.367, g.d], c); }
        return { atoms: m.atoms, split, sticks: m.sticks };
      },
      controls: { d: [1.4, 2.7, 1.63, 0.05] },
      geometry: '近似模型：Fe–C(内侧) 2.06 Å、Fe–C(端位) 2.14 Å、C–C 约 1.41 Å、Fe–CO 1.78 Å（待核实）；丁二烯取平面 s-顺式。CO 的朝向取计算能量较低的一种（待核实）。“距离”指金属到二烯平面的距离',
      electrons: [38, 22], counting: 'Fe(CO)₃ 有 8 + 30 = 38 个价电子，C₄H₆ 有 22 个，其中 4 个 π 电子。按配体给电子计数，金属周围是 18 个电子',
      fo: [
        ...m3('Fe'),
        { id: 'ψ₄', side: 1, irrep: "a''", n: 6, is: { el: ['C'], l: 1, m: [2], min: 0.99 } },
        { id: 'ψ₃', side: 1, irrep: "a'", n: 7, is: { el: ['C'], l: 1, m: [2], min: 0.99 } },
        { id: 'ψ₂', side: 1, irrep: "a''", n: 5, is: { el: ['C'], l: 1, m: [2], min: 0.99 } },
        { id: 'ψ₁', side: 1, irrep: "a'", n: 5, is: { el: ['C'], l: 1, m: [2], min: 0.99 } },
      ],
      shifts: [acceptor('ψ₃')], bonds: [{ a: 7, b: 8, label: 'C1–C2' }, { a: 8, b: 9, label: 'C2–C3' }], first: "18a'",
      expect: { homo: "18a'", source: 'Crabtree 第 7 版 5.3 节（图 5.3）；Albright 第 2 版习题 20.3 与 20.1 节' },
      note: 'Fe(CO)₃ 的 2e 装有 2 个电子：一个空轨道接受 ψ₂ 的电子，另一个满轨道把电子送进 ψ₃。ψ₂ 在 C1–C2 上成键、在 C2–C3 上反键，ψ₃ 正好相反，所以两种转移都使 C1–C2 变弱、C2–C3 变强，三根 C–C 键变得几乎一样长（实测都约 1.46 Å，Crabtree）。',
    },
    {
      ...common, id: 'allyl', name: 'Co(CO)₃(C₃H₅)', cols: ['Co(CO)₃', 'C₃H₅'], group: 'Cs',
      geo: (g) => {
        const m = new Mol();
        m.add('Co', [0, 0, 0]);
        tricarbonyl(m, 1.78, 1.15, 180);
        const split = m.atoms.length;
        const x = 1.106;
        const c2 = m.add('C', [x, 0, g.d], 0);
        const ends = [1, -1].map((q) => m.add('C', [x - 0.7, q * 1.212, g.d], 0));
        m.sticks.push([c2, ends[0]], [c2, ends[1]]);
        m.add('H', [x + 1.08, 0, g.d], c2);
        ends.forEach((c, i) => { const q = i ? -1 : 1; m.add('H', [x - 0.16, q * 2.147, g.d], c); m.add('H', [x - 1.78, q * 1.212, g.d], c); });
        return { atoms: m.atoms, split, sticks: m.sticks };
      },
      controls: { d: [1.4, 2.7, 1.67, 0.05] },
      geometry: '近似模型：Co–C(中间) 2.00 Å、Co–C(端位) 2.10 Å（参照 Co(C₃H₅)(CO)₂(PPh₂Me) 的 2.02–2.12 Å，转引自检索摘要），C–C 1.40 Å；烯丙基取平面，与 xy 平面平行。“距离”指金属到烯丙基平面的距离',
      electrons: [39, 17], counting: '共价法：Co(CO)₃ 有 9 + 30 = 39 个价电子，烯丙基自由基有 17 个，其中 3 个 π 电子。离子法把它看成 Co(CO)₃⁺ 和 C₃H₅⁻；两种方法得到的总数都是 18 个电子',
      links: [{ kind: 'sigma', fo: ['ψ₁'] }, { kind: 'cov', fo: ['ψ₂'] }, { kind: 'back', fo: ['ψ₃'] }],
      fo: [
        ...m3('Co'),
        { id: 'ψ₃', side: 1, irrep: "a'", n: 6, is: { el: ['C'], l: 1, m: [2], min: 0.99 } },
        { id: 'ψ₂', side: 1, irrep: "a''", n: 4, is: { el: ['C'], l: 1, m: [2], min: 0.99 } },
        { id: 'ψ₁', side: 1, irrep: "a'", n: 5, is: { el: ['C'], l: 1, m: [2], min: 0.99 } },
      ],
      shifts: [acceptor('ψ₃')], bonds: [{ a: 7, b: 8, label: 'C1–C2' }], first: "11a''",
      expect: { homo: "17a'", lumo: "12a''", order: ["11a''", "17a'", "12a''"], source: 'Crabtree 第 7 版 5.2 节（图 5.2）；Albright 第 2 版 20.1 节' },
      note: '烯丙基的 ψ₂ 只在两端的碳上有瓣，中间碳是节点，它与金属的 2e(yz) 能量接近，两者各出一个电子，形成共价键，是最重要的一对作用；ψ₁ 对称，指向金属的 a₁ 型轨道。ψ₃ 很高，反馈很少。真实分子中烯丙基平面会倾斜 5–10°，端位 CH₂ 也会扭转，以改善 ψ₂ 的重叠；这个模型没有画出。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'polyene-complexes',
  title: '烯丙基、二烯与芳烃配合物（Allyl, diene and arene complexes）',
  viz: 'mo-diagram',
  data,
  defaults: { sys: 'benzene', mo: '10e', k: 1, off: 'none', d: 1.72, rot: 30, shift_acceptor: 0, iso: 0.1 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\begin{aligned}\text{链：}&E_j=\alpha+2\beta\cos\frac{j\pi}{n+1}\\ \text{环：}&E_j=\alpha+2\beta\cos\frac{2\pi j}{n}\end{aligned}`,
      note: '含 n 个碳的共轭链（j = 1, 2, …, n）和共轭环（j = 0, ±1, …）的 Hückel π 能级，β < 0。条件：只考虑 π 轨道，忽略重叠，各碳相同。它给出配体前线轨道的数目、节点和高低。',
    },
    {
      tex: String.raw`\text{电子数}=n_d+2n_{\mathrm{CO}}+n_\pi=18`,
      note: '三项依次是金属的 d 电子、CO 给出的电子和配体的 π 电子；前后要用同一种计数方法。Cr(CO)₃(C₆H₆)：6 + 6 + 6；Fe(CO)₃(C₄H₆)：8 + 6 + 4；Co(CO)₃(C₃H₅)：离子法 8 + 6 + 4，共价法 9 + 6 + 3。',
    },
  ],
  conventions: [
    '方法是扩展 Hückel 法，图中能量只表示高低次序，是定性示意。',
    COMPLEX_PAR_SOURCE + '。',
    'z 轴从金属指向配体平面，三个 CO 在下方，彼此成 90°。M(CO)₃ 的轨道名称（1a₁、1e、2e、2a₁）与 Albright 图 20.1 相同；对称性降低后，e 的两个成员分别标出。',
    '苯配合物转动时只保留 C₃ 轴，轨道分 a 和 e；另外两个配合物保留 xz 镜面，轨道分 a′（对称）和 a″（反对称）。配合物轨道的编号数的是全部价层轨道。',
    '能级图中的“σ 给电子”指 ψ₁，“π 给电子”指有一个节面通过 z 轴的 ψ₂，“共价键”指烯丙基的 ψ₂ 与金属各出一个电子，“反馈 π”指空的 π 轨道得到金属电子。严格地说，苯的 ψ₄,₅ 绕 z 轴有两个节面，属于 δ 型。',
    '重叠布居和电子转移数依赖参数，只用来比较大小。',
  ],
  steps: [
    { title: '同一套金属轨道', text: '在三个体系之间切换，看左侧：M(CO)₃ 总是有低的 1a₁、1e（对应八面体的 t₂g）和高的 2e、2a₁。变化的只是电子数和配体的 π 轨道。' },
    { title: '苯：三对 π 电子', text: '默认轨道 10e：苯的 ψ₂,₃ 与金属空的 2e 同相重叠。把这种 π 给电子关闭，两部分之间的重叠布居几乎降到零，可见它是苯–金属键的主要来源。' },
    { title: '转动苯环', text: '拖动转角：能量之和几乎不变。实测和计算的转动能垒都很小，约 0.2 kcal/mol。' },
    { title: '丁二烯：HOMO 与 LUMO', text: '切换到 Fe(CO)₃(C₄H₆)，默认是 HOMO 18a′：满的 2e(xz) 与 ψ₃ 同相混合，这就是反馈。它同时与配体的满轨道反相，重叠布居的两部分（+0.12 与 −0.11）抵消，所以显示为非键。反馈的大小要看结论中 ψ₃ 得到的电子。' },
    { title: 'C–C 键的变化', text: '看结论中 C1–C2 与 C2–C3 的重叠布居：与游离丁二烯相比，前者下降，后者上升。把受体轨道下移，两者的变化更明显。' },
    { title: '烯丙基', text: '切换到 Co(CO)₃(C₃H₅)，默认轨道 11a″：ψ₂ 的两个瓣符号相反，与 2e(yz) 同相重叠，中间碳上没有贡献。' },
    { title: '更强的受体', text: '把配体受体轨道下移：反馈增强。丁二烯的 ψ₃ 比乙烯的 π* 低，所以二烯是更好的受体。' },
  ],
  crossLinks: ['inorganic/organometallic-steps/arene-nucleophile'],
  prerequisites: ['inorganic/organometallic-bonding/alkene-complexes', 'organic/structure-bonding/huckel-polyenes'],
  sources: [
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 5 章，5.2 Allyl Complexes 与 5.3 Diene Complexes（图 5.2、5.3）',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 20 章，20.1、20.2（图 20.1、20.2、20.7）与习题 20.2、20.3',
  ],
};

export default item;
