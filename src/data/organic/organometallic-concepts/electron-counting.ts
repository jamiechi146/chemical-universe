// OG-K27 金属有机配合物的电子计数（18 电子规则）（知识页，可视化类型 electron-count）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { EcountData } from '../../../knowledge/ecount.ts';

const L = (label: string, count = 1) => ({ label, L: 1, X: 0, count });
const X = (label: string, count = 1) => ({ label, L: 0, X: 1, count });
const Cp = (count = 1) => ({ label: 'η⁵-C₅H₅（Cp）', L: 2, X: 1, count });

const data: EcountData = {
  complexes: [
    { id: 'cr-co6', name: 'Cr(CO)₆', metal: 'Cr', group: 6, charge: 0, ligands: [L('CO', 6)], note: '八面体：6 个 M–C σ 成键轨道和 3 个 t₂g 轨道（与 CO 的 π* 形成反馈键）正好被 18 个电子填满。' },
    { id: 'fe-co5', name: 'Fe(CO)₅', metal: 'Fe', group: 8, charge: 0, ligands: [L('CO', 5)], note: '三角双锥。' },
    { id: 'ni-co4', name: 'Ni(CO)₄', metal: 'Ni', group: 10, charge: 0, ligands: [L('CO', 4)], note: '四面体，d¹⁰。' },
    { id: 'ferrocene', name: '二茂铁 Fe(η⁵-C₅H₅)₂', metal: 'Fe', group: 8, charge: 0, ligands: [Cp(2)], note: 'Cp 在共价法中算 5 电子（L₂X），在离子法中算 Cp⁻ 的 6 电子；两种方法都得 18。' },
    { id: 'pd-pph3-4', name: 'Pd(PPh₃)₄', metal: 'Pd', group: 10, charge: 0, ligands: [L('PPh₃', 4)], note: '溶液中容易解离出 PPh₃，生成 16 电子、14 电子的活性物种，进入交叉偶联的催化循环。' },
    { id: 'wilkinson', name: 'Wilkinson 催化剂 RhCl(PPh₃)₃', metal: 'Rh', group: 9, charge: 0, ligands: [X('Cl'), L('PPh₃', 3)], note: '平面四方形的 d⁸ 配合物，16 电子是稳定的；它可以接受 H₂ 的氧化加成，变成 18 电子的 Rh(III)。' },
    { id: 'vaska', name: 'Vaska 配合物 IrCl(CO)(PPh₃)₂', metal: 'Ir', group: 9, charge: 0, ligands: [X('Cl'), L('CO'), L('PPh₃', 2)], note: '平面四方形 d⁸，16 电子。' },
    { id: 'vaska-h2', name: 'IrH₂Cl(CO)(PPh₃)₂（Vaska 配合物与 H₂ 氧化加成后）', metal: 'Ir', group: 9, charge: 0, ligands: [X('Cl'), X('H', 2), L('CO'), L('PPh₃', 2)], note: '氧化加成使氧化态 +2、配位数 +2、电子数 +2：Ir(I) d⁸ 16 电子 → Ir(III) d⁶ 18 电子。' },
    { id: 'zeise', name: 'Zeise 盐的负离子 [PtCl₃(η²-C₂H₄)]⁻', metal: 'Pt', group: 10, charge: -1, ligands: [X('Cl', 3), L('η²-C₂H₄')], note: '平面四方形 Pt(II) d⁸，16 电子；乙烯以 π 键给电子，同时接受 Pt 的 d 电子反馈（Dewar–Chatt–Duncanson）。' },
    { id: 'cp2ticl2', name: '二氯二茂钛 Cp₂TiCl₂', metal: 'Ti', group: 4, charge: 0, ligands: [Cp(2), X('Cl', 2)], note: 'Ti(IV) d⁰，16 电子：前过渡金属的配合物常常达不到 18 电子，空间上放不下更多配体。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'electron-counting',
  title: '金属有机配合物的电子计数（18 电子规则）（Electron counting）',
  viz: 'electron-count',
  data,
  defaults: { cx: 'ferrocene', method: 'covalent', step: 1, drop: false },
  formulas: [
    {
      tex: String.raw`N_\text{共价}=n_\text{族}+\sum(2n_L+n_X)-q`,
      note: '共价法（中性配体法）：金属按中性原子计电子（族序数），L 型配体给 2 个电子，X 型配体给 1 个电子，再减去配合物的电荷 q。',
    },
    {
      tex: String.raw`\mathrm{OS}=q+\sum n_X,\qquad d^n=n_\text{族}-\mathrm{OS},\qquad N_\text{离子}=d^n+\sum(2n_L+2n_X)`,
      note: '离子法：X 型配体按负离子（X⁻）计，给 2 个电子；金属的氧化态由此确定。两种方法得到的总电子数相同，本页对每个配合物都同时算两种方法并核对。',
    },
    {
      tex: String.raw`N=18\ \ (\text{常见}),\qquad N=16\ \ (\text{平面四方形 }d^8\text{；或前过渡金属})`,
      note: '18 电子规则：金属的 9 个价轨道（5 个 d、1 个 s、3 个 p）全部填满时较稳定。平面四方形的 d⁸ 配合物（Rh(I)、Ir(I)、Pd(II)、Pt(II)）通常是 16 电子；前过渡金属的配合物也常常少于 18 电子。',
    },
  ],
  conventions: [
    '配体按 Green 的共价键分类（CBC）：CO、PR₃、η²-烯烃为 L；Cl、H、烷基为 X；η⁵-Cp 为 L₂X，η³-烯丙基为 LX。',
    '“族”指 IUPAC 族序数，即中性金属原子的价电子数。',
    '“解离一个 L 配体”去掉一个 CO 或膦配体，用来看 18 电子 → 16 电子的变化。',
  ],
  steps: [
    { title: '逐个加入配体', text: '拖动“已计入的配体”：从金属本身的电子数开始，依次加上各配体给出的电子。二茂铁中 Fe 有 8 个电子，每个 Cp 给 5 个（共价法），合计 18。' },
    { title: '两种方法', text: '切换到“离子法”：Cp 按 Cp⁻ 计（6 个电子），Fe 为 Fe(II)、d⁶，6 + 12 = 18。两种方法的总数相同，只是电子在金属和配体之间的划分不同。' },
    { title: '16 电子配合物', text: 'Wilkinson 催化剂、Vaska 配合物、Zeise 盐都是平面四方形 d⁸，16 电子。它们有一个空的配位位置，可以结合底物或进行氧化加成。' },
    { title: '氧化加成', text: '比较 Vaska 配合物与 H₂ 加成后的 IrH₂Cl(CO)(PPh₃)₂：氧化态从 +1 变为 +3，d⁸ 变为 d⁶，电子数从 16 变为 18。' },
    { title: '配体解离', text: '打开“解离一个 L 配体”：18 电子的 Pd(PPh₃)₄ 变成 16 电子；催化循环中这样的不饱和物种才是真正的活性物种。' },
  ],
  crossLinks: ['organic/organometallic/suzuki', 'organic/organometallic/wilkinson', 'organic/organometallic/monsanto'],
  prerequisites: ['organic/structure-bonding/sigma-pi'],
  sources: [
    'M. L. H. Green, J. Organomet. Chem. 1995, 500, 127（共价键分类 CBC）',
    'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 6th ed., Wiley, 2014（电子计数）',
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：金属有机化学相关章节（章节号待核实）',
  ],
};

export default item;
