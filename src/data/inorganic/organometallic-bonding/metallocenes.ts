// IN-K79 二茂铁与弯曲茂金属（知识页，可视化类型 mo-diagram 的 fragments 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { FoSpec, FragmentData, FragSystem, LinkSpec } from '../../../knowledge/fragment-mo.ts';
import { YAEHMOP_LIGANDS, bentSandwich, sandwich } from '../../../knowledge/organometallic-geometry.ts';
import { COMPLEX_PAR_SOURCE } from '../../../knowledge/eht-metals.ts';

/** fragment orbitals of a parallel sandwich; the names in the two point groups differ only in the endings */
const levels = (M: string, h: boolean): FoSpec[] => {
  const [a, b, e1, e1x, e2, e2x] = h ? ["a1'", "a2''", "e1''", "e1'", "e2'", "e2''"] : ['a1g', 'a2u', 'e1g', 'e1u', 'e2g', 'e2u'];
  const m = (id: string, irrep: string, n: number, l: number): FoSpec => ({ id, side: 0, irrep, n, is: { el: [M], l, min: 0.99 } });
  const p = (id: string, irrep: string, n: number): FoSpec => ({ id, side: 1, irrep, n, is: { el: ['C'], l: 1, m: [2], min: 0.95 } });
  return [
    m('s', a, 2, 0), m('d(xz, yz)', e1, 1, 2), m('d(xy, x²−y²)', e2, 1, 2), m('d(z²)', a, 1, 2),
    p('π₄,₅ −', e2x, 3), p('π₄,₅ +', e2, 3), p('π₂,₃ −', e1, 3), p('π₂,₃ +', e1x, 3), p('π₁ −', b, 3), p('π₁ +', a, 3),
  ];
};
const links: LinkSpec[] = [{ kind: 'pidon', fo: ['π₂,₃ −'] }, { kind: 'back', fo: ['π₄,₅ +'] }];
const RULE = '离子法：两个 C₅H₅⁻ 的环 π 电子共 12 个，加上 M²⁺ 的 d 电子';
const MO_SRC = 'Albright 第 2 版 20.3 节（图 20.13）';

interface One { M: string; d: number; n: number; from: string; note: string; config?: Record<string, number>; homo?: string; deviation?: string; order?: string[]; links?: LinkSpec[] }
const one = ({ M, d, n, from, note, config, homo, deviation, order = ['3e1g', '3e2g', '4a1g', '4e1g'], links: L = links }: One): FragSystem => ({
  id: M, name: `${M}(C₅H₅)₂，${n + 12} 电子`, cols: [`${M}²⁺`, '(C₅H₅⁻)₂'],
  geo: (g) => sandwich(M, g.d, 36), controls: { d: [1.95, 2.6, d, 0.01] },
  geometry: `M–C ${d.toFixed(2)} Å：${from}；C–C 1.43 Å、C–H 1.09 Å（示意，待核实）`,
  group: 'D5d', electrons: [n, 52], counting: `${RULE} ${n} 个，共 ${n + 12} 个`,
  fo: levels(M, false), links: L, top: -4, character: { '4a1g': 0 }, first: '4e1g', config,
  expect: { homo, order, source: MO_SRC, deviation },
  note,
});
const d0 = (r: { mos: { id: string; E: number }[] }, id: string) => r.mos.find((m) => m.id === id)!.E;

const data: FragmentData = {
  mode: 'fragments',
  par: YAEHMOP_LIGANDS,
  systems: [
    {
      id: 'FeH', name: 'Fe(C₅H₅)₂，重叠式（D₅h）', cols: ['Fe²⁺', '(C₅H₅⁻)₂'],
      geo: (g) => sandwich('Fe', g.d, 0), controls: { d: [1.95, 2.6, 2.064, 0.01] },
      geometry: 'Fe–C 2.064 Å：Miessler 第 5 版表 13.4；C–C 1.43 Å、C–H 1.09 Å（示意，待核实）',
      group: 'D5h', electrons: [6, 52], counting: `${RULE} 6 个，共 18 个`,
      fo: levels('Fe', true), links, top: -4, character: { "4a1'": 0 }, first: "3e1''",
      expect: { homo: "4a1'", lumo: "4e1''", order: ["3e1''", "3e2'", "4a1'", "4e1''"], source: 'Miessler 第 5 版 13.5.2 节（图 13.28、13.29）' },
      note: '18 个电子正好填满成键和非键轨道，空出反键的 4e₁″。最强的作用是环的 π₂,₃ 与 Fe 的 d(xz)、d(yz) 重叠。d(z²) 的锥形节面正对着环，几乎不成键。',
    },
    {
      id: 'FeD', name: 'Fe(C₅H₅)₂，交错式（D₅d）', cols: ['Fe²⁺', '(C₅H₅⁻)₂'],
      geo: (g) => sandwich('Fe', g.d, 36), controls: { d: [1.95, 2.6, 2.064, 0.01] },
      geometry: '两个环相差 36°，其余与重叠式相同',
      group: 'D5d', electrons: [6, 52], counting: `${RULE} 6 个，共 18 个`,
      fo: levels('Fe', false), links, top: -4, character: { '4a1g': 0 }, first: '4a1g',
      expect: { homo: '4a1g', lumo: '4e1g', order: ['3e1g', '3e2g', '4a1g', '4e1g'], source: MO_SRC },
      note: '与重叠式相比，能级几乎不动：每个环的 π 轨道绕轴接近圆形，金属“看不出”两个环错开了多少。气相中的分子是重叠式，或非常接近重叠式。',
    },
    one({ M: 'V', d: 2.28, n: 3, from: '典型值，待核实', config: { '3e2g': 2, '4a1g': 1 }, note: '基态是四重态：3e₂g 有 2 个、4a₁g 有 1 个电子，3 个电子都不成对。两组能级靠得近，分开占据比配对有利。' }),
    one({ M: 'Cr', d: 2.17, n: 4, from: '典型值，待核实', config: { '3e2g': 2, '4a1g': 2 }, note: '基态是三重态。图中的填法 (3e₂g)²(4a₁g)² 取自 Albright 引用的计算；也有人写成 (4a₁g)¹(3e₂g)³（待核实）。两种写法都有 2 个未成对电子。' }),
    one({ M: 'Mn', d: 2.38, n: 5, from: '高自旋 (CH₃C₅H₄)₂Mn 的 2.380 Å，Albright 第 2 版 20.3 节', config: { '3e2g': 2, '4a1g': 1, '4e1g': 2 }, note: 'Mn(C₅H₅)₂ 是高自旋，5 个 d 电子各占一个轨道。反键的 4e₁g 也被占据，所以 Mn–C 特别长；低自旋的 (CH₃C₅H₄)₂Mn 只有 2.144 Å。' }),
    one({ M: 'Co', d: 2.119, n: 7, from: 'Miessler 第 5 版表 13.4', homo: '4e1g', links: [], note: '第 19 个电子进入反键的 4e₁g：Co–C 比 Fe–C 长，也容易失去这个电子，变成 18 电子的 [Co(C₅H₅)₂]⁺。', deviation: '计算把环的 3e₁u 放在 4a₁g 上方。Fe 右边的金属 d 能级更低，这个相对位置取决于参数。' }),
    one({ M: 'Ni', d: 2.196, n: 8, from: 'Miessler 第 5 版表 13.4', homo: '4e1g', links: [], order: ['4a1g', '4e1g'], note: '两个电子分占两个 4e₁g，是三重态。两个反键电子使 Ni–C 更长，解离焓也从 Fe 的 1470 降到 Ni 的 1320 kJ/mol。', deviation: 'Ni 的 3d 参数很低（−14.2 eV），落到了环的 σ 轨道附近：图中 3e₂g 与 4a₁g 的次序和成分都不可靠。4e₁g 是反键的 HOMO，这一点不受影响。' }),
    {
      id: 'bent', name: '弯曲的 Ti(C₅H₅)₂', cols: ['Ti²⁺', '(C₅H₅⁻)₂'],
      geo: (g) => bentSandwich('Ti', 2.38, g.bend), controls: { bend: [0, 60, 50, 5] },
      geometry: 'Ti–C 2.38 Å（典型值，待核实）；弯角 50° 就是“环心–Ti–环心”130°，与 Albright 第 2 版图 20.32 对 Zr(C₅H₅)₂ 用的角度相同',
      group: 'C2v', electrons: [2, 52], counting: `${RULE} 2 个，共 14 个`, dn: [-2, 2],
      fo: [
        ...([['d(xz)', 'b1', 1, [2]], ['d(xy)', 'a2', 1, [4]], ['d(yz)', 'b2', 1, [3]], ['d(x²−y²)', 'a1', 2, [0, 1]], ['d(z²)', 'a1', 1, [0, 1]]] as const).map(([id, irrep, n, m]): FoSpec => ({ id, side: 0, irrep, n, is: { el: ['Ti'], l: 2, m: [...m], min: 0.99 } })),
        ...([['π* b₂', 'b2', 6], ['π* a₁', 'a1', 9], ['π b₁', 'b1', 8], ['π a₂', 'a2', 5], ['π b₂', 'b2', 5], ['π a₁', 'a1', 8]] as const).map(([id, irrep, n]): FoSpec => ({ id, side: 1, irrep, n, is: { el: ['C'], l: 1, m: [0, 2], min: 0.9 } })),
      ],
      links: [{ kind: 'pidon', fo: ['π b₁', 'π a₂'] }, { kind: 'back', fo: ['π* b₂', 'π* a₁'] }],
      top: -5.6, minShare: 0.6, first: '10a1',
      expect: { homo: '9a1', lumo: '6b2', order: ['9a1', '6b2', '10a1'], source: 'Albright 第 2 版 20.4 节（图 20.15）' },
      report: (r, g) => {
        const E = ['9a1', '6b2', '10a1'].map((id) => d0(r, id));
        const n = r.electrons - 52;
        return `弯角 ${g.bend}° 时，以 9a₁ 为零点，6b₂ 高 ${(E[1] - E[0]).toFixed(2)} eV，10a₁ 高 ${(E[2] - E[0]).toFixed(2)} eV。这三个前线轨道共装 ${n} 个 d 电子，相当于 d${'⁰¹²³⁴'[n]} 金属。`;
      },
      note: '环向后弯时，10a₁ 上升最快，6b₂ 缓慢上升，9a₁ 几乎不动。三个轨道都伸向开口一侧，并且都在 yz 平面内，所以最多再接三个配体，而且它们共面。d² 的 Ti(C₅H₅)₂ 接两个 Cl 后，剩下的一个轨道是空的（16 电子）；d⁴ 的 Mo(C₅H₅)₂ 接两个 Cl 后，这个轨道是满的（18 电子）。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'metallocenes',
  title: '二茂铁与弯曲茂金属（Ferrocene and bent metallocenes）',
  viz: 'mo-diagram',
  data,
  defaults: { sys: 'FeH', mo: "3e1''", k: 1, off: 'none', d: 2.064, dn: 0, iso: 0.1 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\psi_j=\frac{1}{\sqrt5}\sum_{k=0}^{4}e^{2\pi i jk/5}\,p_k,\quad E_j=\alpha+2\beta\cos\tfrac{2\pi j}{5}`,
      note: '一个 C₅H₅ 环的 π 轨道（简单 Hückel 近似，不计重叠），j = 0、±1、±2。j = 0 是 π₁，j = ±1 是 π₂,₃，j = ±2 是 π₄,₅；j 的绝对值等于含环轴的节面数。C₅H₅⁻ 的 6 个电子填满 π₁ 和 π₂,₃。',
    },
    {
      tex: String.raw`S=\langle\psi_{j}\,|\,d_{m}\rangle\neq0\ \text{只有当}\ |j|=|m|`,
      note: '环 π 轨道与金属 d 轨道重叠的条件，m 是绕环轴的角动量量子数：d(z²) 配 π₁，d(xz)、d(yz) 配 π₂,₃，d(xy)、d(x²−y²) 配 π₄,₅。五重轴下 |j| = 2 与 3 等价，这里不影响结论。',
    },
    {
      tex: String.raw`N=12+n_d,\qquad N=18\ \Rightarrow\ (e_2)^4(a_1)^2(e_1^{*})^0`,
      note: '离子法计数：两个 C₅H₅⁻ 给出 12 个电子，M²⁺ 给出 n_d 个。N 大于 18 时，多出的电子进入反键的 e₁*。只适用于平行的夹心结构。',
    },
  ],
  conventions: [
    '方法是扩展 Hückel 法，图中能量只表示高低次序，是定性示意。',
    COMPLEX_PAR_SOURCE + '。C 和 H 也用同一文件的参数；C 的数值与 Albright 第 2 版习题 6.1、6.2 所列相同。',
    '平行的夹心分子，z 轴是五重轴。两个环的 π 轨道先组合成“＋”和“−”两组：＋ 表示两个环朝向金属的瓣同号，− 表示异号。',
    '弯曲的分子，z 轴改为二重轴，指向开口一侧；两个环在 ±x 方向，配体所在的平面是 yz。弯角 = 180° − “环心–M–环心”夹角。',
    '编号数的是全部价层轨道，与教材只数部分轨道的编号不同：例如这里的 4a₁g 和 4e₁g，在 Albright 图 20.13 中写作 2a₁g 和 2e₁g。',
    'V、Cr、Mn 按实测或文献的基态填电子，不是从低到高依次配对。改变 M–C 距离时，电子的填法不变。',
    '“成键、非键、反键”按两部分之间重叠布居的正负来标。4a₁ 例外：它的重叠布居约为 −0.07，作用很弱，按教材标为非键。重叠布居和电子转移数依赖参数，只用来比较大小。',
  ],
  steps: [
    { title: '主要的成键轨道', text: '默认轨道 3e₁″：Fe 的 d(xz) 与两个环的 π₂,₃ 同相重叠。在“相互作用”里关闭 π 给电子，它就回到环上，说明这是 Fe–环键的主要来源。' },
    { title: 'HOMO：几乎不成键', text: '选 4a₁′：形状接近孤立的 d(z²)，约 95% 留在 Fe 上。它略高于 3e₂′，与光电子能谱一致；也有计算得到相反的次序，存在争议。' },
    { title: 'LUMO：反键', text: '选 4e₁″：它是 3e₁″ 的反键伙伴，Fe 与环之间多出节面。“三低两高”的 d 轨道分裂与八面体相同。' },
    { title: '重叠式与交错式', text: '切换到交错式：能级几乎不变，只是对称性符号换成 g、u。两种构象的能量差很小，不由这些轨道决定。' },
    { title: '电子数：从 V 到 Ni', text: '依次切换金属，看未成对电子数：3、2、5、0、1、2。18 电子的 Fe 最稳定。Co 和 Ni 的多余电子进入反键轨道，M–C 从 2.064 变为 2.119 和 2.196 Å。' },
    { title: '弯曲之后', text: '切换到弯曲的 Ti(C₅H₅)₂，把弯角从 0° 拖到 60°：平行时一对简并的 d 轨道分开，10a₁ 迅速上升。依次查看 9a₁、6b₂、10a₁，它们都朝开口的上方伸展。' },
    { title: '还能接几个配体', text: '在弯曲体系中改变电子数：三个前线轨道决定了能接的配体数和是否满足 18 电子。这是 Ti(C₅H₅)₂Cl₂ 一类催化剂的成键基础。' },
  ],
  crossLinks: ['inorganic/organometallic-steps/ferrocene-synthesis'],
  prerequisites: ['inorganic/ligand-field/ligand-field-mo', 'organic/structure-bonding/aromaticity'],
  sources: [
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 20 章，20.3 Cp₂M and Metallocenes（图 20.13、20.14），20.4 Cp₂MLₙ Complexes（图 20.15、20.32）',
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 13 章，13.5.2 Cyclic Pi Systems（图 13.27–13.29，表 13.4）',
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 5 章，环戊二烯基配合物（图 5.4–5.7）',
  ],
};

export default item;
