// IN-K81 等瓣类似（知识页，可视化类型 mo-diagram 的 isolobal 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { FoSpec, FragGroup, FragSystem } from '../../../knowledge/fragment-mo.ts';
import type { IsoFragment, IsolobalData } from '../../../knowledge/isolobal.ts';
import { YAEHMOP_LIGANDS, carbonylFragment, hydride } from '../../../knowledge/organometallic-geometry.ts';
import { COMPLEX_PAR_SOURCE } from '../../../knowledge/eht-metals.ts';

const ALBRIGHT = 'Albright 第 2 版 21.1 节与 21.2 节（示意图 21.1，图示 21.18）';
interface Part { id: string; name: string; group: FragGroup; at: string; lig: string; e: [number, number]; geo: FragSystem['geo']; geometry: string; first: string; homo: string; order: string[]; metal: boolean }
const system = (p: Part): FragSystem => ({
  id: p.id, name: p.name, cols: [p.at, p.lig], geo: p.geo, controls: {}, geometry: p.geometry, group: p.group, electrons: p.e,
  counting: p.metal ? '中性金属原子的价电子，加上每个 CO 的 10 个价电子' : 'C 有 4 个价电子，每个 H 有 1 个',
  fo: [{ id: p.metal ? 'd(z²)' : 's', side: 0, irrep: 'a1', n: 1, is: { el: [p.at], l: p.metal ? 2 : 0, min: 0.99 } } satisfies FoSpec],
  links: [], minShare: -1, top: 40, first: p.first, expect: { homo: p.homo, order: p.order, source: ALBRIGHT }, note: p.name,
});
const CH = '四面体角 109.5°，C–H 1.09 Å（保留甲烷的角度，示意）';
const MCO = (d: string) => `保留八面体的角度；M–CO ${d} Å、C–O 1.14 Å（示意，待核实）`;

const ch3: IsoFragment = {
  name: 'CH₃', electrons: 7, full: 8, parent: 'CH₄', frontier: ['2a1'], others: [{ id: '1e', label: 'σ(C–H)' }],
  system: system({ id: 'CH3', name: 'CH₃', group: 'C3v', at: 'C', lig: 'H₃', e: [4, 3], geo: () => hydride('C', 3, 1.09), geometry: CH, first: '2a1', homo: '2a1', order: ['1e', '2a1'], metal: false }),
};
const mnco5: IsoFragment = {
  name: 'Mn(CO)₅', electrons: 17, full: 18, parent: 'Cr(CO)₆', frontier: ['8a1'], others: [{ id: '7e', label: 'd(xz)、d(yz)' }, { id: '2b2', label: 'd(xy)' }],
  system: system({ id: 'MnCO5', name: 'Mn(CO)₅', group: 'C4v', at: 'Mn', lig: '(CO)₅', e: [7, 50], geo: () => carbonylFragment('Mn', 5, 1.85, 1.14), geometry: MCO('1.85'), first: '8a1', homo: '8a1', order: ['2b2', '7e', '8a1'], metal: true }),
};
const ch2: IsoFragment = {
  name: 'CH₂', electrons: 6, full: 8, parent: 'CH₄', frontier: ['2a1', '1b1'], others: [{ id: '1b2', label: 'σ(C–H)' }],
  system: system({ id: 'CH2', name: 'CH₂', group: 'C2v', at: 'C', lig: 'H₂', e: [4, 2], geo: () => hydride('C', 2, 1.09), geometry: CH, first: '2a1', homo: '2a1', order: ['1b2', '2a1', '1b1'], metal: false }),
};
const feco4: IsoFragment = {
  name: 'Fe(CO)₄', electrons: 16, full: 18, parent: 'Cr(CO)₆', frontier: ['6b1', '10a1'], others: [{ id: '9a1', label: 'd' }, { id: '6b2', label: 'd' }, { id: '3a2', label: 'd' }],
  system: system({ id: 'FeCO4', name: 'Fe(CO)₄', group: 'C2v', at: 'Fe', lig: '(CO)₄', e: [8, 40], geo: () => carbonylFragment('Fe', 4, 1.8, 1.14), geometry: MCO('1.80'), first: '6b1', homo: '6b1', order: ['9a1', '6b1', '10a1'], metal: true }),
};
const ch: IsoFragment = {
  name: 'CH', electrons: 5, full: 8, parent: 'CH₄', frontier: ['2a1', '1e'], others: [],
  system: system({ id: 'CH', name: 'CH', group: 'C4v', at: 'C', lig: 'H', e: [4, 1], geo: () => hydride('C', 1, 1.09), geometry: CH, first: '1e', homo: '1e', order: ['1a1', '2a1', '1e'], metal: false }),
};
const coco3: IsoFragment = {
  name: 'Co(CO)₃', electrons: 15, full: 18, parent: 'Cr(CO)₆', frontier: ['7e', '6a1'], others: [{ id: '5a1', label: 'd' }, { id: '6e', label: 'd' }],
  system: system({ id: 'CoCO3', name: 'Co(CO)₃', group: 'C3v', at: 'Co', lig: '(CO)₃', e: [9, 30], geo: () => carbonylFragment('Co', 3, 1.8, 1.14), geometry: MCO('1.80'), first: '7e', homo: '7e', order: ['6e', '7e', '6a1'], metal: true }),
};

const data: IsolobalData = {
  mode: 'isolobal',
  par: YAEHMOP_LIGANDS,
  pairs: [
    {
      id: '1', left: ch3, right: mnco5,
      orbitals: [{ id: 'a1', label: 'a₁：指向空位的杂化轨道', l: '2a1', r: '8a1' }],
      charged: { '-1': 'Cr(CO)₅', '1': 'Fe(CO)₅（四方锥片段）' },
      note: '两者都从饱和的母体（CH₄、八面体的 Cr(CO)₆）去掉一个配体得来，各缺 1 个电子。它们都能二聚：C₂H₆、Mn₂(CO)₁₀；也能互相结合：CH₃Mn(CO)₅。',
    },
    {
      id: '2', left: ch2, right: feco4,
      orbitals: [{ id: 'a1', label: 'a₁：两个空位方向同相', l: '2a1', r: '10a1' }, { id: 'b1', label: 'b₁：两个空位方向反相', l: '1b1', r: '6b1' }],
      charged: { '-1': 'Mn(CO)₄', '1': 'Co(CO)₄' },
      note: '两者都缺两个相邻的配体。C₂H₄ 是稳定分子，而 Fe₂(CO)₈ 只能短暂存在；环丙烷对应的三聚体是 Os₃(CO)₁₂，Fe₃(CO)₁₂ 因为有两个桥连 CO，不是严格的对应物。乙烯与 Fe(CO)₄ 的配合物也可以看成环丙烷的类似物。',
    },
    {
      id: '3', left: ch, right: coco3,
      orbitals: [{ id: 'a1', label: 'a₁：沿轴方向', l: '2a1', r: '6a1' }, { id: 'ex', label: 'e：沿 x 方向', l: '1e', r: '7e' }, { id: 'ey', label: 'e：沿 y 方向', l: '1e', r: '7e' }],
      charged: { '-1': 'Fe(CO)₃', '1': 'Ni(CO)₃' },
      note: '两者都缺三个配体，能形成三根键，所以都能做四面体的顶点。把四面体烷 C₄R₄ 中的 CR 逐个换成 Co(CO)₃，得到 (RC)₃Co(CO)₃、(RC)₂Co₂(CO)₆、RCCo₃(CO)₉，最后是 Co₄(CO)₁₂（它有三个桥连 CO）。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'isolobal',
  title: '等瓣类似（The isolobal analogy）',
  viz: 'mo-diagram',
  data,
  defaults: { pair: '1', orb: 'a1', dq: 0, iso: 0.12 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\mathrm{CH_3}\;\overset{\circ}{\longleftrightarrow}\;d^7\text{-}\mathrm{ML_5},\qquad \mathrm{CH_2}\;\overset{\circ}{\longleftrightarrow}\;d^8\text{-}\mathrm{ML_4},\qquad \mathrm{CH}\;\overset{\circ}{\longleftrightarrow}\;d^9\text{-}\mathrm{ML_3}`,
      note: '双向箭头表示等瓣，书上在箭头中间画一个水滴形的轨道瓣。条件：片段来自八面体母体，并保留其余配体的角度；L 是中性的二电子配体。',
    },
    {
      tex: String.raw`8-N(\mathrm{CH}_n)=18-N(\mathrm{ML}_{n+2})=4-n`,
      note: 'N 是片段的价电子数。等式右边是缺少的配体数，也是前线轨道数，还是离满壳层差的电子数。只适用于中性片段；两边增减同样多的电子后，等瓣关系仍然成立。',
    },
  ],
  conventions: [
    '方法是扩展 Hückel 法，图中能量只表示高低次序，是定性示意。',
    COMPLEX_PAR_SOURCE + '。C、O、H 也用同一文件的参数。',
    '缺少配体的一侧朝 +z。CH₂ 的两个 H 在 yz 平面，Fe(CO)₄ 的两个空位在 xz 平面，所以两者的反相组合都是 b₁；教材的坐标不同时写作 b₂。',
    'CH 按 C₄ᵥ 处理，只是为了标出 a₁ 和 e；它真正的点群是 C∞ᵥ。',
    '编号数的是全部价层轨道，所以左右两边编号不同，要比较的只是 a₁、b₁、e 这样的对称性。',
    '分子式中的结构是片段在分子里的样子。单独存在时，片段会调整形状：例如 CH₃ 是平面的。',
    '增减电子时，不重新计算能级。',
  ],
  steps: [
    { title: '一个前线轨道', text: '默认显示 CH₃ 与 Mn(CO)₅ 的 a₁ 轨道。两者都是一个大瓣朝向空位，里面有 1 个电子。Mn 的轨道是 d、p、s 混合成的，更弥散，还延伸到 CO 上。' },
    { title: '不参与比较的轨道', text: '看能级图右边：Mn(CO)₅ 还有三个填满的 d 轨道，相当于八面体的 t₂g。CH₃ 没有对应的轨道。等瓣类似只比较前线轨道，不要求电子总数相同。' },
    { title: '两个前线轨道', text: '切换到 CH₂ 与 Fe(CO)₄，依次查看 a₁ 和 b₁：同相和反相组合各一个。两边的高低次序相反，这是因为 b₁ 在 Fe 上以 d 为主，在 C 上是纯 p。' },
    { title: '三个前线轨道', text: '切换到 CH 与 Co(CO)₃：一个 a₁ 和一对 e，共装 3 个电子，可以形成三根键。' },
    { title: '改变电子数', text: '两边同时去掉 1 个电子：CH₃⁺ 与 Mn(CO)₅⁺ 等瓣，中性的等电子片段是 Cr(CO)₅。它们都有一个空轨道，都是 Lewis 酸，都能与 CO 结合。' },
    { title: '适用范围', text: '数目、对称性和电子数必须相同，能量和伸展程度只要求相近。所以它能预测“可能有这种分子”，不能预测键能、桥连方式和反应快慢。' },
  ],
  crossLinks: ['inorganic/photochemistry/manganese-homolysis'],
  prerequisites: ['inorganic/ligand-field/ligand-field-mo'],
  sources: [
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 21 章，21.1、21.2（示意图 21.1，图 21.1）；第 19 章，19.2（Fe(CO)₄）',
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 15 章，15.2 The Isolobal Analogy（图 15.2、15.3，表 15.3）',
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019：第 2 章，The Isolobal Analogy（图 2.3）',
  ],
};

export default item;
