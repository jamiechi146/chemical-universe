// IN-K87 金属–金属多重键：[Re₂Cl₈]²⁻ 的 δ 键（知识页，可视化类型 mo-diagram 的 fragments 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { FoSpec, FragmentData, FragResult } from '../../../knowledge/fragment-mo.ts';
import { YAEHMOP_LIGANDS, dimerX8 } from '../../../knowledge/organometallic-geometry.ts';
import { bondOrder, foOverlap } from '../../../knowledge/organometallic-check.ts';
import { COMPLEX_PAR_SOURCE } from '../../../knowledge/eht-metals.ts';

const both = (id: string, irrep: string, n: number, m: number[], min: number): FoSpec[] =>
  ([0, 1] as const).map((side) => ({ id: id + '₁₂'[side], side, irrep, n, is: { el: ['Re'], l: 2, m, min } }));
const E = (r: FragResult, id: string) => r.mos.find((m) => m.id === id)!.E;
const S = (r: FragResult, a: string) => foOverlap(r, a + '₁', a + '₂').toFixed(3);

const data: FragmentData = {
  mode: 'fragments',
  par: YAEHMOP_LIGANDS,
  systems: [
    {
      id: 'Re2Cl8', name: '[Re₂Cl₈]²⁻', cols: ['ReCl₄⁻（下）', 'ReCl₄⁻（上）'],
      geo: (g) => dimerX8('Re', 'Cl', g.d, 2.29, 104, g.twist),
      controls: { twist: [0, 45, 0, 1], d: [2, 3.2, 2.24, 0.04] },
      geometry: 'Re–Re 2.24 Å：Miessler 第 5 版 15.3 节；Re–Cl 2.29 Å、Re–Re–Cl 104°（典型值，待核实）',
      group: 'D4', fragGroup: 'C4', electrons: [36, 36], dn: [-2, 2],
      counting: '每个 Re(III) 有 4 个 d 电子，每个 Cl⁻ 有 8 个价电子',
      fo: [...both('δ', 'b', 5, [1, 4], 0.7), ...both('π', 'e', 5, [2, 3], 0.6), ...both('σ', 'a', 5, [0], 0.75)],
      links: [], dimer: true, weak: 0.005, minShare: 0.5, top: -7, first: '5b2',
      expect: { homo: '5b2', lumo: '5b1', order: ['4a1', '9e', '5b2', '5b1', '5a2', '10e'], source: 'Miessler 第 5 版 15.3.1 节（图 15.9）', deviation: '教材图中 σ* 最高、π* 其次，这里 σ* 略低于 π*，因为每个 Re 的 σ 轨道混入了 s 和 p 成分。这两组轨道都是空的，不影响键级。' },
      report: (r, g) => {
        const d = r.electrons - 64;
        const n = bondOrder(r, ['4a1', '9e', '5b2'], ['5b1', '5a2', '10e']);
        const gap = Math.abs(E(r, '5b1') - E(r, '5b2'));
        const flat = g.twist > 44.5;
        return `两个 Re 上的轨道重叠：σ ${S(r, 'σ')}，π ${S(r, 'π')}，δ ${S(r, 'δ')}；δ 与 δ* 相差 ${gap.toFixed(2)} eV。${d} 个 d 电子对应的形式键级是 ${n}。${flat ? '扭转 45° 时 δ 重叠为零，δ 与 δ* 等高：形式计数中的 δ 键实际不存在，只剩 1 个 σ 键和 2 个 π 键。' : d === 10 ? 'δ 和 δ* 都填满，δ 键抵消，重叠式不再有优势：[Os₂Cl₈]²⁻ 就几乎是交错式。' : ''}`;
      },
      note: '每个 Re 的 4 根 Re–Cl 键沿 x、y 方向（重叠式），d(x²−y²) 用来与 Cl 成键，剩下的 d(xy) 面对面重叠，形成 δ 键。δ 重叠只有 σ 的十分之一左右，但它要求两个 ReCl₄ 完全对齐，所以离子采取看起来更拥挤的重叠式。',
    },
    {
      id: 'Re2', name: '没有配体的 Re₂⁶⁺（对照）', cols: ['Re³⁺（下）', 'Re³⁺（上）'],
      geo: (g) => ({ atoms: [{ el: 'Re', at: [0, 0, -g.d / 2] }, { el: 'Re', at: [0, 0, g.d / 2] }], split: 1, sticks: [[0, 1]] }),
      controls: { d: [2, 3.2, 2.24, 0.04] },
      geometry: 'Re–Re 取与 [Re₂Cl₈]²⁻ 相同的 2.24 Å（示意）',
      group: 'D4', fragGroup: 'C4', electrons: [4, 4], dn: [-2, 2],
      counting: '每个 Re(III) 有 4 个 d 电子',
      fo: [...both('δ(xy)', 'b', 2, [4], 0.99), ...both('δ(x²−y²)', 'b', 1, [1], 0.99), ...both('π', 'e', 1, [2, 3], 0.99), ...both('σ', 'a', 1, [0], 0.99)],
      links: [], dimer: true, weak: 0.005, minShare: 0.5, first: '1a1',
      expect: { order: ['1a1', '1b1', '2b1', '2e'], source: 'Miessler 第 5 版 15.3.1 节（图 15.8、图 15.9 左侧）', deviation: '教材的次序是 σ 低于 π、π* 低于 σ*；这里两组都靠得很近，次序相反，因为 Re 的 6s 也参与 σ 作用。' },
      report: (r) => `两个 Re 上的轨道重叠：σ ${S(r, 'σ')}，π ${S(r, 'π')}，δ ${S(r, 'δ(xy)')}。${r.electrons} 个 d 电子对应的形式键级是 ${bondOrder(r, ['1a1', '1e', '1b1', '1b2'], ['2b1', '2b2', '1a2', '2e'])}。`,
      note: '没有配体时，五个 d 轨道全部可以成键：1 个 σ、2 个 π、2 个等高的 δ，最多是五重键。接上 Cl 后，其中一个 δ 轨道 d(x²−y²) 被 Re–Cl 键占用，所以 [Re₂Cl₈]²⁻ 最多是四重键。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'metal-metal-bonds',
  title: '金属–金属多重键：[Re₂Cl₈]²⁻ 的 δ 键（Metal–metal multiple bonds）',
  viz: 'mo-diagram',
  data,
  defaults: { sys: 'Re2Cl8', mo: '5b2', k: 1, twist: 0, d: 2.24, dn: 0, iso: 0.1 },
  qualitative: true,
  formulas: [
    {
      tex: String.raw`\text{键级}=\tfrac12\,(n_{\text{成键}}-n_{\text{反键}}),\qquad \sigma^2\pi^4\delta^2:\ \tfrac12(2+4+2)=4`,
      note: '形式键级，只数金属–金属的 σ、π、δ 轨道及其反键轨道中的电子，不反映每根键的强弱。',
    },
    {
      tex: String.raw`S_\delta(\chi)\approx S_\delta(0)\,\cos 2\chi`,
      note: 'χ 是两个 ReCl₄ 之间的扭转角。d(xy) 绕键轴转 χ 后，与另一端的重叠正比于 cos 2χ，45° 时为零。条件：只考虑两端 d(xy) 的重叠；计算中混入了 Cl 的成分，所以略有偏差，但 45° 时仍严格为零（对称性决定）。',
    },
    {
      tex: String.raw`S_\sigma>S_\pi>S_\delta`,
      note: '同一距离下，d 轨道面对面的方式不同，重叠依次减小：σ 是一处正对，π 是两处侧面，δ 是四处侧面。适用于通常的键长，约 2 Å 以上。',
    },
  ],
  conventions: [
    '方法是扩展 Hückel 法，图中能量只表示高低次序，是定性示意。',
    COMPLEX_PAR_SOURCE + '。Cl 也用同一文件的参数。',
    'z 轴是 Re–Re 键轴。扭转角为 0° 时，Cl 在 x、y 轴的上下方，所以 δ 键由 d(xy) 组成。',
    '扭转过程中保持的对称性是 D₄。重叠式是 D₄ₕ，5b₂ 即 b₂g（δ），5b₁ 即 b₁u（δ*）；交错式是 D₄d。编号数的是全部价层轨道。',
    'σ、π、δ 按绕键轴的节面数命名：分别有 0、1、2 个包含键轴的节面。',
    '图中左右两边各是一个 ReCl₄⁻，单独填电子时从低到高依次填，与成键后的分配不同。',
    '改变电子数或扭转角时，键长和键角不变；扭转 45° 时 δ 与 δ* 等高，图中仍把两个电子画在同一个轨道里。',
  ],
  steps: [
    { title: 'δ 键', text: '默认轨道 5b₂：两个 Re 的 d(xy) 面对面，四个瓣分别同相重叠，有两个互相垂直的节面包含键轴。它是 HOMO。' },
    { title: 'δ* 轨道', text: '选 5b₁：上下反相，中间多出一个水平节面。它只比 δ 高一点，δ→δ* 吸收落在可见区，所以这类化合物颜色鲜艳，[Re₂Cl₈]²⁻ 是蓝色。' },
    { title: 'σ 与 π', text: '选 9e 和 4a₁：π 键有两个，σ 键一个。比较结论中的重叠：σ 最大，π 次之，δ 很小。' },
    { title: '转动一端', text: '把扭转角从 0° 拖到 45°：δ 重叠按 cos 2χ 降到零，δ 与 δ* 合并；σ 和 π 几乎不变。所以重叠式结构是 δ 键存在的证据。' },
    { title: '改变电子数', text: '加 2 个电子，相当于 [Os₂Cl₈]²⁻：δ* 填满，键级降到 3，离子变成几乎交错。减 2 个电子，键级也是 3，因为 δ 空了。' },
    { title: '四重键有多强', text: '拉长 Re–Re 距离，δ 重叠最先消失。形式键级是 4，但考虑电子相关的计算给出的有效键级约 3.2，因为 δ* 等反键轨道也有一部分占据。这个键究竟该叫“四重键”还是“弱的四重键”，存在争议。' },
    { title: '没有配体时', text: '切换到 Re₂⁶⁺：δ 轨道有两个，等高。与配合物比较，可以看出 Cl 用掉了其中的 d(x²−y²)。' },
  ],
  crossLinks: ['inorganic/photochemistry/manganese-homolysis'],
  prerequisites: ['inorganic/ligand-field/crystal-field-shapes', 'inorganic/molecular-orbitals/homonuclear-mo'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 15 章，15.3 Metal–Metal Bonds（图 15.7–15.10，表 15.5；有效键级 3.2 见该节脚注，引自 L. Gagliardi, B. O. Roos, Inorg. Chem. 2003, 42, 1599）',
    'T. A. Albright, J. K. Burdett, M.-H. Whangbo, Orbital Interactions in Chemistry, 2nd ed., Wiley, 2013：第 17 章，17.4 Molecules Built Up from ML₅ Fragments（图 17.7，M₂L₁₀ 的 σ、π、δ 轨道）',
  ],
};

export default item;
