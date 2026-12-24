// IN-K82 σ 配合物：η²-H₂ 与抓氢键（知识页，可视化类型 mo-diagram 的 fragments 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { FoSpec, FragmentData, FragSystem } from '../../../knowledge/fragment-mo.ts';
import type { V3 } from '../../../knowledge/eht.ts';
import { Mol, OCTAHEDRON, along, dir, phosphine } from '../../../knowledge/fragment-geometry.ts';
import { COMPLEX_PAR_SOURCE } from '../../../knowledge/eht-metals.ts';

const w5 = () => {
  const m = new Mol();
  m.add('W', [0, 0, 0]);
  for (const u of OCTAHEDRON.slice(1)) m.co(u, 2.03, 1.14);
  return m;
};
/** H₂ with its midpoint on the z axis, in the xz plane; tilt 0 = side-on, 90 = end-on */
const h2 = (m: Mol, d: number, hh: number, tilt: number) => {
  const split = m.atoms.length;
  const u = dir(90 - tilt);
  const lower = m.add('H', along(u, -hh / 2, [0, 0, d]), 0);
  if (tilt < 45) m.add('H', along(u, hh / 2, [0, 0, d]), 0);
  else m.add('H', along(u, hh / 2, [0, 0, d]));
  m.sticks.push([lower, split + 1]);
  return { atoms: m.atoms, split, sticks: m.sticks };
};
const five: FoSpec[] = [
  { id: 'a₁（空）', side: 0, irrep: "a'", n: 19, is: { el: ['W'], l: 2, m: [0], min: 0.2 } },
  { id: 'd(xz)', side: 0, irrep: "a'", n: 18, is: { el: ['W'], l: 2, m: [2], min: 0.55 } },
  { id: 'd(yz)', side: 0, irrep: "a''", n: 10, is: { el: ['W'], l: 2, m: [3], min: 0.55 } },
  { id: 'd(xy)', side: 0, irrep: "a''", n: 9, is: { el: ['W'], l: 2, m: [4], min: 0.55 } },
];
const hh: FoSpec[] = [
  { id: 'σ*', side: 1, irrep: "a'", n: 2, is: { el: ['H'], l: 0, min: 0.99 } },
  { id: 'σ', side: 1, irrep: "a'", n: 1, is: { el: ['H'], l: 0, min: 0.99 } },
];
const common: Pick<FragSystem, 'group' | 'links' | 'minShare' | 'top'> = { group: 'Cs', links: [{ kind: 'sigma', fo: ['σ'] }, { kind: 'back', fo: ['σ*'] }], minShare: 0.3, top: 6 };

const data: FragmentData = {
  mode: 'fragments',
  systems: [
    {
      ...common, id: 'WCO5', name: 'W(CO)₅(H₂)', cols: ['W(CO)₅', 'H₂'],
      geo: (g) => h2(w5(), g.d, g.inner, g.tilt),
      controls: { d: [1.6, 3.2, 1.85, 0.05], inner: [0.74, 1.6, 0.82, 0.02], tilt: [0, 90, 0, 5] },
      geometry: 'H–H 0.82 Å 是 W(CO)₃(PiPr₃)₂(H₂) 的中子衍射值（转引自检索摘要）；W 到 H–H 中点 1.85 Å、W–CO 2.03 Å 为示意值，待核实',
      electrons: [56, 2], counting: 'W(CO)₅ 有 6 + 5 × 10 = 56 个价电子，H₂ 有 2 个。按配体给电子计数，金属周围是 18 个电子',
      fo: [...five, ...hh],
      shifts: [{ kind: 'metal', fo: ['d(xz)'], range: [-1, 2, 0, 0.25] }],
      bonds: [{ a: 11, b: 12, label: 'H–H' }], energy: true, first: "19a'",
      expect: { homo: "10a''", source: 'Albright 第 2 版 15.3 节（图示 15.25–15.27，表 15.1）；Miessler 第 5 版 13.4.3 节（图 13.20）；Crabtree 第 7 版 3.4 节' },
      note: 'H₂ 没有孤对电子，它用 H–H 键的 σ 电子对给电子，三个原子共用 2 个电子，是三中心二电子键。H₂ 侧面配位时，满的 d(xz) 还能把电子送进空的 σ*。两种作用都削弱 H–H 键。',
    },
    {
      ...common, id: 'Kubas', name: 'W(CO)₃(PH₃)₂(H₂)', cols: ['W(CO)₃(PH₃)₂', 'H₂'],
      geo: (g) => {
        const m = new Mol();
        m.add('W', [0, 0, 0]);
        for (const u of [dir(180), dir(90, 90), dir(90, 270)]) m.co(u, 2.0, 1.15);
        for (const f of [0, 180]) phosphine(m, 90, f, 2.45);
        return h2(m, g.d, g.inner, g.tilt);
      },
      controls: { d: [1.6, 3.2, 1.85, 0.05], inner: [0.74, 1.6, 0.82, 0.02], tilt: [0, 90, 0, 5] },
      geometry: '参照 Kubas 的 W(CO)₃(PiPr₃)₂(H₂)，PiPr₃ 简化为 PH₃，H₂ 与 P–W–P 轴平行；H–H 0.82 Å 是中子衍射值（转引自检索摘要），其余距离为示意值，待核实',
      electrons: [52, 2], counting: '片段有 6 + 3 × 10 + 2 × 8 = 52 个价电子，H₂ 有 2 个。按配体给电子计数，金属周围是 18 个电子',
      fo: [
        { id: 'a₁（空）', side: 0, irrep: "a'", n: 17, is: { el: ['W'], l: 2, m: [0], min: 0.2 } },
        { id: 'd(xz)', side: 0, irrep: "a'", n: 16, is: { el: ['W'], l: 2, m: [2], min: 0.6 } },
        { id: 'd(xy)', side: 0, irrep: "a''", n: 10, is: { el: ['W'], l: 2, m: [4], min: 0.55 } },
        { id: 'd(yz)', side: 0, irrep: "a''", n: 9, is: { el: ['W'], l: 2, m: [3], min: 0.55 } },
        ...hh,
      ],
      shifts: [{ kind: 'metal', fo: ['d(xz)'], range: [-1, 2, 0, 0.25] }],
      bonds: [{ a: 15, b: 16, label: 'H–H' }], energy: true, first: "17a'",
      expect: { homo: "17a'", source: 'Miessler 第 5 版 13.4.3 节；Crabtree 第 7 版 3.4 节' },
      note: '两个 CO 换成膦以后，d(xz) 少了两个 π 受体来稳定它，能量升高，给 σ* 的反馈更强。金属越富电子，H–H 键越长；反馈足够强时键断开，成为二氢化物，这就是氧化加成。所以 H₂ 配合物多出现在带有 CO 等 π 受体的金属上。',
    },
    {
      ...common, id: 'CH4', name: 'W(CO)₅(CH₄)', cols: ['W(CO)₅', 'CH₄'],
      geo: (g) => {
        const m = w5();
        const split = m.atoms.length;
        const H: V3 = [-0.4, 0, g.d];
        const u = dir(65); // from the bridging H to C
        const h = m.add('H', H, 0);
        const C = along(u, g.inner, H);
        const c = m.add('C', C, h);
        const e1 = dir(155);
        for (const k of [0, 120, 240]) {
          const a = (k * Math.PI) / 180;
          m.add('H', along([u[0] / 3 + 0.9428 * Math.cos(a) * e1[0], 0.9428 * Math.sin(a), u[2] / 3 + 0.9428 * Math.cos(a) * e1[2]], 1.09, C), c);
        }
        return { atoms: m.atoms, split, sticks: m.sticks };
      },
      controls: { d: [1.7, 3.2, 1.95, 0.05], inner: [1.09, 1.6, 1.15, 0.03] },
      geometry: '示意模型：W–H 约 2.0 Å，配位的 C–H 键 1.15 Å（待核实）；其余 C–H 1.09 Å',
      electrons: [56, 8], counting: 'W(CO)₅ 有 56 个价电子，CH₄ 有 8 个',
      fo: [
        ...five,
        { id: 'σ*(C–H)', side: 1, irrep: "a'", n: 4, is: { el: ['H', 'C'], l: 0, min: 0.3 } },
        { id: 'σ(C–H)', side: 1, irrep: "a'", n: 3, is: { el: ['H'], l: 0, min: 0.3 } },
      ],
      links: [{ kind: 'sigma', fo: ['σ(C–H)'] }, { kind: 'back', fo: ['σ*(C–H)'] }],
      bonds: [{ a: 11, b: 12, label: 'C–H' }], first: "16a'",
      expect: { source: 'Crabtree 第 7 版 3.4 节（Agostic Species）；Albright 第 2 版 18.2 节' },
      note: 'C–H 键也能用 σ 电子对配位。它的 σ 能级较低，σ* 较高，而且碳的一侧有位阻，所以作用比 H₂ 弱得多，烷烃配合物很少见。如果这根 C–H 键属于已经配位的配体，螯合会帮助它靠近金属，这就是抓氢键（agostic interaction），前提是金属有空轨道（例如 16 电子）。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'sigma-complexes',
  title: 'σ 配合物：η²-H₂ 与抓氢键（σ complexes and agostic bonds）',
  viz: 'mo-diagram',
  data,
  defaults: { sys: 'WCO5', mo: "19a'", k: 1, off: 'none', d: 1.85, inner: 0.82, tilt: 0, shift_metal: 0, iso: 0.08 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\Delta E_{\text{反馈}}\approx-2\,\frac{\langle d_{xz}|H|\sigma^{*}\rangle^2}{E(\sigma^{*})-E(d_{xz})}`,
      note: '二阶微扰近似，忽略重叠。H–H 键拉长时 σ* 下降，分母变小，反馈增强，键又进一步变弱：这是从 H₂ 配合物走向二氢化物的原因。',
    },
    {
      tex: String.raw`d_{\mathrm{HD}}=1.42-0.0167\,J_{\mathrm{HD}}`,
      note: 'Morris 经验式，d 的单位是 Å，J 的单位是 Hz。适用于含 HD 的配合物：游离 HD 的 J 是 43 Hz，经典氢化物约 1 Hz，H₂ 配合物在 15–34 Hz。',
    },
  ],
  conventions: [
    '方法是扩展 Hückel 法，图中能量只表示高低次序，是定性示意。',
    COMPLEX_PAR_SOURCE + '。',
    'z 轴从金属指向 H–H 键的中点，H₂ 在 xz 平面内。倾斜角 0° 是侧面配位（η²），90° 是端基配位。整个过程只保留 xz 镜面（点群 Cₛ）：a′ 对它对称，a″ 反对称。',
    '配合物轨道的编号数的是全部价层轨道。',
    '重叠布居和电子转移数依赖参数，只用来比较大小。拖动键长时其他配体不动，能量之和不能当作反应能垒。',
  ],
  steps: [
    { title: '反馈到 σ*', text: '默认轨道 19a′：满的 d(xz) 与 H₂ 的 σ* 同相混合，两个 H 的符号相反。混合不大，但它决定 H–H 键能否断开。' },
    { title: 'H₂ 的 σ 给电子', text: '在图的右侧点 σ，再点左侧的 a₁（空）：满的 σ 轨道正对着金属的空轨道。这一对电子由 W、H、H 三个原子共用。' },
    { title: '侧面与端基', text: '把倾斜角拖到 90°：σ 给电子仍在，但 d(xz) 与 σ* 的净重叠几乎为零，反馈消失。所以 H₂ 侧面配位。' },
    { title: '拉长 H–H', text: '倾斜角回到 0°，拖动配体内的键长：σ* 得到的电子增多，H–H 的重叠布居下降，逐渐接近二氢化物。实测的 H₂ 配合物从约 0.8 Å 到 1.5 Å 连续分布。' },
    { title: '金属的影响', text: '把金属 d 能级向上移，或切换到含膦的 W(CO)₃(PH₃)₂(H₂)：反馈都增强。' },
    { title: 'C–H 键', text: '切换到 W(CO)₅(CH₄)：同样的两种作用，都更弱。分子内的同类作用就是抓氢键。' },
  ],
  crossLinks: ['inorganic/organometallic-steps/dihydrogen-complex'],
  prerequisites: ['inorganic/organometallic-bonding/metal-carbonyls', 'inorganic/molecular-orbitals/three-center-bonds'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 13 章，13.4.3 Hydride and Dihydrogen Complexes',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 15 章，15.3；第 18 章，18.2（抓氢键）',
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 3 章，3.4 Sigma Complexes（H₂ 配合物、Morris 经验式、抓氢键）',
  ],
};

export default item;
