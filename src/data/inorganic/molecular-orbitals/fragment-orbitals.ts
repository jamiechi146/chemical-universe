// IN-K22 片段轨道法与微扰分子轨道理论（知识页，可视化类型 mo-diagram 的 pmo 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { Atom } from '../../../knowledge/eht.ts';
import type { PmoData } from '../../../knowledge/pmo.ts';

const rad = Math.PI / 180;
/** three hydrogens around the z axis, the first one at the angle `a0` */
const ring = (rho: number, z: number, a0: number): Atom[] => [0, 120, 240].map((a) => ({ el: 'H', at: [rho * Math.cos((a + a0) * rad), rho * Math.sin((a + a0) * rad), z] }));
// H2O: HOH 104.48°; ethane: C–H 1.091 Å, HCC 110.91°
const hx = Math.sin((104.48 / 2) * rad);
const hz = -Math.cos((104.48 / 2) * rad);
const cr = 1.091 * Math.sin(110.91 * rad);
const cz = 1.091 * Math.cos(110.91 * rad);
const AL = 'Albright 等，第 2 版';

const data: PmoData = {
  mode: 'pmo',
  systems: [
    {
      id: 'H2O', name: 'H₂O', cols: ['O', 'H···H'], group: 'C2v', d: [0.8, 1.8, 0.958], dLabel: 'O–H 距离 / Å', sticks: [[0, 1], [0, 2]],
      geo: (d) => ({ a: [{ el: 'O', at: [0, 0, 0] }], b: [{ el: 'H', at: [hx * d, 0, hz * d] }, { el: 'H', at: [-hx * d, 0, hz * d] }] }),
      geometry: 'NIST CCCBDB（O–H 0.958 Å，104.48°）', electrons: [6, 2],
      names: { 'A:1a1': '2s', 'A:2a1': '2p(z)', 'A:1b1': '2p(x)', 'A:1b2': '2p(y)', 'B:1a1': 'σ₊', 'B:1b1': 'σ₋' }, first: 'A:2a1',
      expect: { order: ['1a1', '1b1', '2a1', '1b2'], src: `${AL}，图 7.2` },
      note: 'O 的 2s 和 2p(z) 本来正交，不能直接混合，但两者都与 H···H 的 σ₊ 重叠，于是通过它间接混合，这就是二级混合。结果 2a₁ 稍微偏向没有氢的一侧，成为孤对电子。2p(y) 找不到对称性相同的对象，保持原样。',
    },
    {
      id: 'C2H6', name: 'C₂H₆', cols: ['CH₃', 'CH₃'], group: 'C3v', twin: true, d: [1.3, 3, 1.536], dLabel: 'C–C 距离 / Å', sticks: [[0, 4], [0, 1], [0, 2], [0, 3], [4, 5], [4, 6], [4, 7]],
      geo: (d) => ({ a: [{ el: 'C', at: [0, 0, -d / 2] }, ...ring(cr, -d / 2 + cz, 90)], b: [{ el: 'C', at: [0, 0, d / 2] }, ...ring(cr, d / 2 - cz, 270)] }),
      geometry: 'NIST CCCBDB（C–C 1.536 Å，C–H 1.091 Å，HCC 110.91°），交错构象', electrons: [7, 7],
      names: { 'A:1a1': 'σs', 'A:1e': 'π', 'A:2a1': 'n', 'A:2e': 'π*', 'A:3a1': 'σ*', 'B:1a1': 'σs′', 'B:1e': 'π′', 'B:2a1': 'n′', 'B:2e': 'π*′', 'B:3a1': 'σ*′' }, first: 'A:2a1',
      expect: { order: ['1a1g', '1a2u', '1eu', '2a1g', '1eg'], src: `${AL}，图 10.1`, swap: '教材的次序相反' },
      note: '两个 CH₃ 完全相同，每个能级都有一个等高的伙伴，所以一级能量最重要，这是它与 H₂O 的根本区别。两个 n 轨道正对着，重叠最大，裂分也最大，成键组合就是 C–C σ 键。两个填满的 π 组相互作用，成键与反键都填满，净效果是排斥，这与旋转能垒有关。注意：本页算出 2a₁g 比 1e_g 略高，教材的次序相反，HOMO 是 e_g。两者能量接近，这个次序超出了方法的精度。',
    },
    {
      id: 'HF', name: 'HF', cols: ['F⁻', 'H⁺'], group: 'Cinfv', d: [0.8, 2, 0.917], dLabel: 'H–F 距离 / Å', sticks: [[0, 1]],
      geo: (d) => ({ a: [{ el: 'F', at: [0, 0, 0] }], b: [{ el: 'H', at: [0, 0, d] }] }),
      geometry: 'NIST CCCBDB（H–F 0.917 Å）', electrons: [8, 0],
      names: { 'A:1σ': '2s', 'A:2σ': '2p(z)', 'A:1π': '2p(x,y)', 'B:1σ': 'H 1s' }, first: 'A:2σ',
      expect: { order: ['1σ', '2σ', '1π'], src: `${AL}，图 3.3` },
      note: '三轨道问题：F 的 2s、2p(z) 与 H 1s。中间的 2σ 同时受到上方 H 1s 的压低和下方 2s 的抬高，两者部分抵消，所以能量变化不大，但形状明显改变。',
    },
    {
      id: 'H3', name: 'H₃（直线形）', cols: ['H₂', 'H'], group: 'Cinfv', d: [0.8, 2, 0.93], dLabel: '相邻 H–H 距离 / Å', sticks: [[0, 1], [1, 2]],
      geo: (d) => ({ a: [{ el: 'H', at: [0, 0, -d] }, { el: 'H', at: [0, 0, 0] }], b: [{ el: 'H', at: [0, 0, d] }] }),
      geometry: '示意：两段距离相等，起始值 0.93 Å', electrons: [2, 1],
      names: { 'A:1σ': 'σ', 'A:2σ': 'σ*', 'B:1σ': '1s' }, first: 'B:1σ',
      expect: { order: ['1σ', '2σ'], src: `${AL}，图 3.2` },
      note: '中间的轨道被 σ 推高、被 σ* 压低。两段距离相等时，中心原子上的系数正好抵消为零，这是对称性的要求。把“显示的轨道”切换到“加上一级混合”，中心原子上只剩很小的系数，精确解中则完全消失。教材用不含重叠修正的论证得到能量也正好抵消；这里计入了重叠，所以能量略有升高。',
    },
    {
      id: 'H2', name: 'H₂', cols: ['H', 'H'], group: 'Cinfv', twin: true, d: [0.6, 2, 0.741], dLabel: 'H–H 距离 / Å', sticks: [[0, 1]],
      geo: (d) => ({ a: [{ el: 'H', at: [0, 0, -d / 2] }], b: [{ el: 'H', at: [0, 0, d / 2] }] }),
      geometry: 'NIST CCCBDB（H–H 0.741 Å）', electrons: [1, 1],
      names: { 'A:1σ': '1s', 'B:1σ': '1s′' }, first: 'A:1σ',
      expect: { order: ['1σg'], src: `${AL}，2.1` },
      note: '最简单的情形：两个等高的能级。一级能量使两个组合一低一高，对称分开；二级能量把两者一起抬高，所以反键轨道升高的比成键轨道降低的多。氢的重叠很大，级数收敛得慢，把重叠倍数调到 0.3 再比较。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'fragment-orbitals',
  title: '片段轨道法与微扰分子轨道理论（Fragment orbitals and perturbational MO theory）',
  viz: 'mo-diagram',
  data,
  defaults: { sys: 'H2O', mo: 'A:2a1', k: 1, view: 'exact', lam: 1, dE: 0, d: 0.958, near: true, iso: 0.16 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\begin{aligned}\tilde S_{ij}&=\langle\varphi_i|\varphi_j\rangle\\ \tilde H_{ij}&=\langle\varphi_i|\hat H|\varphi_j\rangle\end{aligned}\qquad i\in A,\ j\in B`,
      note: '两个片段之间的重叠积分和共振积分。同一片段内的轨道彼此正交，直接作用为零。对称性不同的轨道，两个积分都为零。',
    },
    {
      tex: String.raw`\begin{aligned}e_\pm^{(1)}&=\pm(\tilde H_{ij}-e^0\tilde S_{ij})\\ e_\pm^{(2)}&=-\tilde S_{ij}(\tilde H_{ij}-e^0\tilde S_{ij})\end{aligned}`,
      note: '两个能级相等时（简并微扰，相位取得使重叠为正）。一级能量与重叠成正比；二级能量对两个组合都是正的，所以反键升高的比成键降低的多。',
    },
    {
      tex: String.raw`e_i^{(2)}=\sum_{j\in B}\frac{(\tilde H_{ij}-e_i^0\tilde S_{ij})^2}{e_i^0-e_j^0}`,
      note: '两个能级不等时（非简并微扰），一级能量为零。高处的 j 把 i 压低，低处的 j 把 i 抬高；能级差越小、重叠越大，作用越强。只在 |t⁽¹⁾| 远小于 1 时可靠。',
    },
    {
      tex: String.raw`\begin{aligned}t_{ji}^{(1)}&=\frac{\tilde H_{ij}-e_i^0\tilde S_{ij}}{e_i^0-e_j^0}\\ t_{ki}^{(2)}&=\sum_{j\in B}\frac{(\tilde H_{ij}-e_i^0\tilde S_{ij})(\tilde H_{jk}-e_i^0\tilde S_{jk})}{(e_i^0-e_k^0)(e_i^0-e_j^0)}\end{aligned}`,
      note: '混合系数。t⁽¹⁾：对方片段的 j 混入 i，j 在上方时按成键方式混入，在下方时按反键方式混入。t⁽²⁾：同一片段的 k 借助 j 混入 i。',
    },
  ],
  conventions: [
    '轨道用扩展 Hückel 法计算，参数取自 Albright 一书的图表 1.3 和 2.9。能量单位写作 eV，但只作定性示意。',
    '“精确值”指同一个扩展 Hückel 问题直接求解的结果，不是真实分子的精确能量。微扰级数是对它的近似。',
    '勾选“相近的能级先单独组合”时，两个片段中相差不到 1 eV 的能级先单独求解，再与其他能级作用。教材只对相等的能级这样做，1 eV 的界限是本页的约定。表中写成 a + b 或 a − b 的，就是这样组合出来的轨道，+ 表示同相。',
    '“重叠的倍数”同时改变片段之间的 S̃ 和 H̃。“右侧片段能级移动”模拟换成电负性不同的原子，H̃ 按 Wolfsberg–Helmholz 公式相应改变。',
    'H₂O 放在 xz 平面内；其他分子的键轴为 z。编号只数价层轨道。片段的电子数只决定怎样填图，不影响能级。',
  ],
  steps: [
    { title: '从片段出发', text: '默认是 H₂O：左边是 O 的四个价轨道，右边是 H···H 的 σ₊ 和 σ₋。只有对称性相同的轨道才连线。选“2p(y) 而来”的轨道，它没有对象，能量不变。' },
    { title: '零级、一级、二级', text: '选 2a₁（由 2p(z) 而来），依次把“显示的轨道”设为零级、一级、精确解。2p(z) 与 σ₊ 能量相近，所以零级就是这两者的组合；一级再混入 2s，使电子云从有氢的一侧转向另一侧。' },
    { title: '重叠的作用', text: '把重叠倍数从 1 降到 0.3：级数与精确值几乎重合。再升到 1.2：误差迅速增大。右侧表格列出每一项。' },
    { title: '能级差的作用', text: '选 HF，拖动“右侧片段能级移动”。H 1s 越靠近 F 2p，作用越强；移到很远时，两个片段几乎互不影响。' },
    { title: '等高的能级', text: '切换到 C₂H₆，看 n 与 n′ 的组合：一级能量不为零，裂分很大。再移动右侧片段的能级，g 和 u 的标记消失，因为两个 CH₃ 不再等价。' },
    { title: '级数什么时候失效', text: '选 H₂O 并取消勾选“相近的能级先单独组合”。2p(z) 与 σ₊ 只差约 0.3 eV，分母太小，二级能量大得没有意义。这时必须先把它们当作简并能级处理。' },
  ],
  crossLinks: ['organic/structure-bonding/frontier-orbitals', 'inorganic/molecular-orbitals/heteronuclear-mo', 'inorganic/organometallic-bonding/metal-carbonyls'],
  prerequisites: ['inorganic/molecular-orbitals/polyatomic-mo'],
  sources: [
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 2 章，2.1；第 3 章，3.1–3.4（公式 3.10–3.33，图 3.2、3.3）；第 7 章，7.1（图 7.2）；第 10 章，10.2（图 10.1）',
    'NIST Computational Chemistry Comparison and Benchmark Database, SRD 101（实验键长与键角）',
  ],
};

export default item;
