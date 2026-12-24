// IN-K29 给体–受体配合物与卤键（知识页，可视化类型 mo-diagram 的 pmo 模式，带加合物数据）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { Atom } from '../../../knowledge/eht.ts';
import type { PmoData, PmoSystem } from '../../../knowledge/pmo.ts';

const rad = Math.PI / 180;
// NH3: N–H 1.012 Å, HNH 106.67°, hydrogens away from the acceptor
const nr = (2 * 1.012 * Math.sin((106.67 / 2) * rad)) / Math.sqrt(3);
const nz = -Math.sqrt(1.012 ** 2 - nr ** 2);
const nh3: Atom[] = [{ el: 'N', at: [0, 0, 0] }, ...[90, 210, 330].map((a): Atom => ({ el: 'H', at: [nr * Math.cos(a * rad), nr * Math.sin(a * rad), nz] }))];
const N_NAMES = { 'A:1a1': 'σ(s)', 'A:1e': 'σ(NH)', 'A:2a1': 'n', 'A:2e': 'σ*(NH)', 'A:3a1': 'σ*(s)' };
const X_NAMES = { 'B:1a1': 'σ(s)', 'B:2a1': 'σ*(s)', 'B:3a1': 'σ', 'B:1e': 'π', 'B:2e': 'π*', 'B:4a1': 'σ*' };
const onN = (id: string, name: string, x: string, r: number, d: PmoSystem['d'], geometry: string, note: string): PmoSystem => ({
  id, name, cols: ['NH₃', id === 'I2' ? 'I₂' : 'ICl'], group: 'C3v', d, dLabel: 'N···I 距离 / Å', sticks: [[0, 1], [0, 2], [0, 3], [4, 5]],
  geo: (q) => ({ a: nh3, b: [{ el: 'I', at: [0, 0, q] }, { el: x, at: [0, 0, q + r] }] }),
  geometry, electrons: [8, 14], names: { ...N_NAMES, ...X_NAMES }, first: 'B:4a1', note,
  adduct: { donor: 'A:2a1', acceptor: 'B:4a1', local: 'B:2e', axis: 'z' },
});
const M = 'Miessler 等，Inorganic Chemistry，第 5 版';

const data: PmoData = {
  mode: 'pmo',
  systems: [
    onN('I2', 'H₃N···I₂', 'I', 2.665, [2.3, 4, 2.7], 'I–I 2.665 Å 与 NH₃ 的构型取自 NIST CCCBDB；N···I 起始值 2.70 Å 为示意', 'I₂ 是受体（Lewis 酸），它的 LUMO 是 σ*(I–I)，沿键轴伸向外侧。NH₃ 的孤对电子从键的延长线方向进入这个轨道，形成卤键。N···I 的起始距离是示意值。'),
    onN('ICl', 'H₃N···ICl', 'Cl', 2.321, [2.3, 4, 2.71], 'I–Cl 2.321 Å 取自 NIST CCCBDB；N···I 2.711 Å 是气相转动光谱的结果（取自检索到的论文摘录，没有读到原文，待核实）', 'ICl 的 σ* 主要在碘上，因为碘的电负性较小，所以给体与碘而不是与氯成键。同样距离下，它接受的电子比 I₂ 多。N···I 的起始距离 2.71 Å 来自气相转动光谱（待核实）。'),
    {
      id: 'I3', name: 'I₃⁻', cols: ['I⁻', 'I₂'], group: 'Cinfv', d: [2.8, 4.5, 2.92], dLabel: 'I⁻···I 距离 / Å', sticks: [[0, 1], [1, 2]],
      geo: (q) => ({ a: [{ el: 'I', at: [0, 0, 0] }], b: [{ el: 'I', at: [0, 0, q] }, { el: 'I', at: [0, 0, q + 2.92] }] }),
      geometry: '两段 I–I 都取 2.92 Å（I₃⁻ 的键长，与本站反应条目 IN-R021 相同）', electrons: [8, 14],
      names: { 'A:1σ': '5s', 'A:2σ': '5p(z)', 'A:1π': '5p(x,y)', 'B:1σ': 'σ(s)', 'B:2σ': 'σ*(s)', 'B:3σ': 'σ', 'B:1π': 'π', 'B:2π': 'π*', 'B:4σ': 'σ*' }, first: 'B:4σ',
      adduct: { donor: 'A:2σ', acceptor: 'B:4σ', local: 'B:2π', axis: 'z' },
      note: 'I⁻ 是很强的给体，转移的电子最多，两段 I–I 距离变得相等，成为三中心四电子键。这是卤键的极限情形：分不清哪个是给体、哪个是受体。这里 I₂ 部分的键长固定在 I₃⁻ 中的数值，所以“分开时”一栏不是普通的 I₂ 分子。',
    },
  ],
  adducts: {
    spectra: [
      { base: 'I₂ 蒸气', vis: 520 }, { base: '己烷', vis: 520, ct: 225 }, { base: '苯', vis: 500, ct: 300 }, { base: '甲醇', vis: 450, ct: 240 }, { base: 'KI 水溶液', vis: 360 },
    ],
    spectraSrc: `${M}，图 6.11 的说明文字（近似值；KI 溶液的电荷转移谱带只说“能量更高”，没有给数字）`,
    shifts: [{ base: '吡啶', dnu: 4560 }, { base: 'THF', dnu: 2280 }, { base: '乙腈', dnu: 1610 }, { base: '苯', dnu: 450 }],
    shiftsSrc: `${M}，表 6.11（15 °C，庚烷中；只取四种碱）`,
    views: [
      { title: '静电为主：', text: 'Řezáč 和 de la Lande 用约束密度泛函计算，电荷转移平均只占相互作用能的 10% 左右，不是决定因素。卤素原子背对共价键的一端带部分正电（σ 空穴），吸引给体的负电荷，也能解释直线形。', src: 'J. Řezáč, A. de la Lande, Phys. Chem. Chem. Phys. 2017, 19, 791（摘要）' },
      { title: '电荷转移不可缺少：', text: 'Thirman 等人发现，CX₃I（X = F、Cl、Br、I）的键强次序与 σ 空穴的大小正好相反，这个次序来自电荷转移；静电作用不总是最大的稳定因素。', src: 'J. Thirman, E. Engelage, S. M. Huber, M. Head-Gordon, Phys. Chem. Chem. Phys. 2018, 20, 905（摘要）' },
    ],
  },
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'charge-transfer-adducts',
  title: '给体–受体配合物与卤键（Donor–acceptor adducts and halogen bonds）',
  viz: 'mo-diagram',
  data,
  defaults: { sys: 'I2', mo: 'B:4a1', k: 1, view: 'exact', lam: 1, d: 2.7, iso: 0.1 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\Delta E_{n\to\sigma^*}\approx-2\,\frac{(\tilde H_{n\sigma^*}-e_n\tilde S_{n\sigma^*})^2}{e_{\sigma^*}-e_n}`,
      note: '给体孤对电子（两个电子）与 σ* 空轨道作用的二级稳定化能。给体能级越高、σ* 越低、重叠越大，作用越强。只算这一项，不含静电、色散和填满轨道之间的排斥。',
    },
    {
      tex: String.raw`\psi_{\text{成键}}\approx n+\lambda\,\sigma^*,\qquad \psi_{\text{反键}}\approx\sigma^*-\lambda'\,n`,
      note: '两个轨道组合成加合物的一对轨道。前者装有两个电子，主要在给体上；后者是空的，主要在受体上。前者到后者的跃迁就是电荷转移跃迁。',
    },
    {
      tex: String.raw`\Delta\tilde\nu=\tilde\nu_{\text{加合物}}-\tilde\nu_{\mathrm{I_2}}`,
      note: 'I₂ 可见区谱带（π* → σ*）的蓝移。给体把 σ* 推高，而 π* 对称性不同，几乎不动，所以能量差变大。可以用来比较给体的强弱，但不等于键能。',
    },
  ],
  conventions: [
    '轨道用扩展 Hückel 法计算，能量只作定性示意：算出的 I₂ 的 π*→σ* 能量约 5.3 eV，实验约 2.4 eV（520 nm）。只看变化的方向，不看绝对值。',
    '转移的电子数按 Mulliken 方法计算，重叠部分平分给两边，数值依赖方法。',
    '改变距离时，两个分子各自的构型保持不变。真实的加合物中 I–I 键会伸长。',
    'σ 和 σ* 中标 (s) 的主要由 s 轨道组成。z 轴沿给体与卤素的连线，受体在上方。',
    '电荷转移谱带的位置取决于给体能级的高低，所以在不同溶剂中没有简单的规律。',
  ],
  steps: [
    { title: '受体轨道', text: '默认显示由 σ* 而来的空轨道：两个碘之间有节面，外侧的大瓣伸向 NH₃，与孤对电子反相，是加合物的反键轨道。' },
    { title: '给体轨道', text: '选“来自 n”的轨道：NH₃ 的孤对电子混入少量 σ*，延伸到碘上。这就是加合物中的给体–受体键。' },
    { title: '改变距离', text: '把 N···I 从 4 Å 拉近到 2.5 Å，看右侧表格：转移的电子增多，I–I 的重叠布居下降，π*→σ* 能量升高。' },
    { title: '颜色变化', text: '看实测谱带：I₂ 在己烷中是紫色，与蒸气几乎相同；在甲醇等好的给体中，可见区谱带移向短波，溶液变成棕色，同时紫外区出现新的电荷转移谱带。' },
    { title: '为什么是直线', text: '看重叠随角度变化的曲线：给体在键的延长线上时重叠最大，转到侧面时几乎为零。实验中气相 ClF 与甲醛的加合物，O···Cl–F 角是 176.8°。' },
    { title: '比较三种体系', text: '切换到 ICl 和 I₃⁻，比较转移的电子数。ICl 是更强的受体，I⁻ 是更强的给体。' },
    { title: '静电还是电荷转移', text: '面板最下面列出两种看法（存在争议）。电荷转移没有唯一的定义，不同的能量拆分方法给出的份额可以相差很大。两种作用都偏爱直线形，所以单看几何构型不能判断。' },
  ],
  crossLinks: ['inorganic/main-group-redox/triiodide', 'inorganic/acid-base-concepts/hsab', 'inorganic/electronic-spectra/charge-transfer-spectra'],
  prerequisites: ['inorganic/molecular-orbitals/heteronuclear-mo'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 6 章，6.4.2 Spectroscopic Support for Frontier Orbital Interactions（图 6.10、6.11）、6.4.5 Halogen Bonds（表 6.11）',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 3 章，3.2（微扰公式）；图表 1.3 与 2.9（轨道参数）',
    'J. Řezáč, A. de la Lande, On the role of charge transfer in halogen bonding, Phys. Chem. Chem. Phys. 2017, 19, 791–803（摘要）',
    'J. Thirman, E. Engelage, S. M. Huber, M. Head-Gordon, Characterizing the interplay of Pauli repulsion, electrostatics, dispersion and charge transfer in halogen bonding with energy decomposition analysis, Phys. Chem. Chem. Phys. 2018, 20, 905–915（摘要）',
    'NIST Computational Chemistry Comparison and Benchmark Database, SRD 101（I₂、ICl、NH₃ 的构型）',
  ],
};

export default item;
