// OG-K09 影响酸性的结构因素（电负性、共振、诱导、杂化）（知识页，可视化类型 pka-ladder）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { PkaData } from '../../../knowledge/pka.ts';

// pKa in water, 25 °C. "approx": estimates (very weak or very strong acids, outside the measurable range of
// water); "tbd": not yet checked against a second source.
const data: PkaData = {
  acids: [
    { id: 'methane', name: '甲烷 CH₄', smiles: 'C', base: '[CH3-]', pKa: 50, solvent: 'H2O', approx: true, tbd: true },
    { id: 'ammonia', name: '氨 NH₃', smiles: 'N', base: '[NH2-]', pKa: 38, solvent: 'H2O', approx: true, tbd: true },
    { id: 'water', name: '水 H₂O', smiles: 'O', base: '[OH-]', pKa: 15.7, solvent: 'H2O' },
    { id: 'hf', name: '氟化氢 HF', smiles: 'F', base: '[F-]', pKa: 3.2, solvent: 'H2O' },
    { id: 'hcl', name: '氯化氢 HCl', smiles: 'Cl', base: '[Cl-]', pKa: -7, solvent: 'H2O', approx: true, tbd: true },
    { id: 'hbr', name: '溴化氢 HBr', smiles: 'Br', base: '[Br-]', pKa: -9, solvent: 'H2O', approx: true, tbd: true },
    { id: 'hi', name: '碘化氢 HI', smiles: 'I', base: '[I-]', pKa: -10, solvent: 'H2O', approx: true, tbd: true },
    { id: 'ethane', name: '乙烷 CH₃CH₃', smiles: 'CC', base: 'C[CH2-]', pKa: 50, solvent: 'H2O', approx: true, tbd: true },
    { id: 'ethene', name: '乙烯 CH₂=CH₂', smiles: 'C=C', base: 'C=[CH-]', pKa: 44, solvent: 'H2O', approx: true, tbd: true },
    { id: 'ethyne', name: '乙炔 HC≡CH', smiles: 'C#C', base: 'C#[C-]', pKa: 25, solvent: 'H2O', approx: true },
    { id: 'ethanol', name: '乙醇 CH₃CH₂OH', smiles: 'CCO', base: 'CC[O-]', pKa: 15.93, solvent: 'H2O', approx: true },
    { id: 'phenol', name: '苯酚 C₆H₅OH', smiles: 'Oc1ccccc1', base: '[O-]c1ccccc1', pKa: 10.0, solvent: 'H2O' },
    { id: 'acetic', name: '乙酸 CH₃COOH', smiles: 'CC(=O)O', base: 'CC(=O)[O-]', pKa: 4.76, solvent: 'H2O' },
    { id: 'chloroacetic', name: '氯乙酸 ClCH₂COOH', smiles: 'ClCC(=O)O', base: 'ClCC(=O)[O-]', pKa: 2.86, solvent: 'H2O' },
    { id: 'dichloroacetic', name: '二氯乙酸 Cl₂CHCOOH', smiles: 'ClC(Cl)C(=O)O', base: 'ClC(Cl)C(=O)[O-]', pKa: 1.35, solvent: 'H2O' },
    { id: 'trichloroacetic', name: '三氯乙酸 Cl₃CCOOH', smiles: 'ClC(Cl)(Cl)C(=O)O', base: 'ClC(Cl)(Cl)C(=O)[O-]', pKa: 0.512, solvent: 'H2O' },
    { id: 'butanoic', name: '丁酸', smiles: 'CCCC(=O)O', base: 'CCCC(=O)[O-]', pKa: 4.82, solvent: 'H2O' },
    { id: 'cl4-butanoic', name: '4-氯丁酸', smiles: 'ClCCCC(=O)O', base: 'ClCCCC(=O)[O-]', pKa: 4.52, solvent: 'H2O' },
    { id: 'cl3-butanoic', name: '3-氯丁酸', smiles: 'CC(Cl)CC(=O)O', base: 'CC(Cl)CC(=O)[O-]', pKa: 4.05, solvent: 'H2O', tbd: true },
    { id: 'cl2-butanoic', name: '2-氯丁酸', smiles: 'CCC(Cl)C(=O)O', base: 'CCC(Cl)C(=O)[O-]', pKa: 2.86, solvent: 'H2O', tbd: true },
    { id: 'nitro3-phenol', name: '3-硝基苯酚', smiles: 'Oc1cccc(c1)[N+](=O)[O-]', base: '[O-]c1cccc(c1)[N+](=O)[O-]', pKa: 8.36, solvent: 'H2O' },
    { id: 'nitro4-phenol', name: '4-硝基苯酚', smiles: 'Oc1ccc(cc1)[N+](=O)[O-]', base: '[O-]c1ccc(cc1)[N+](=O)[O-]', pKa: 7.2, solvent: 'H2O' },
    { id: 'dinitrophenol', name: '2,4-二硝基苯酚', smiles: 'Oc1ccc(cc1[N+](=O)[O-])[N+](=O)[O-]', base: '[O-]c1ccc(cc1[N+](=O)[O-])[N+](=O)[O-]', pKa: 4.07, solvent: 'H2O' },
    { id: 'picric', name: '2,4,6-三硝基苯酚（苦味酸）', smiles: 'Oc1c(cc(cc1[N+](=O)[O-])[N+](=O)[O-])[N+](=O)[O-]', base: '[O-]c1c(cc(cc1[N+](=O)[O-])[N+](=O)[O-])[N+](=O)[O-]', pKa: 0.3, solvent: 'H2O', approx: true },
  ],
  factors: [
    {
      id: 'electronegativity',
      label: '电负性（同一周期）',
      members: ['methane', 'ammonia', 'water', 'hf'],
      why: '同一周期从左到右，与 H 相连的原子电负性增大，共轭碱上的负电荷越来越能被稳定，酸性依次增强：CH₄ < NH₃ < H₂O < HF。',
    },
    {
      id: 'size',
      label: '原子大小（同一族）',
      members: ['hf', 'hcl', 'hbr', 'hi'],
      why: '同一族从上到下，原子半径增大，H–X 键变弱，负电荷分散在更大的体积中，酸性增强：HF < HCl < HBr < HI。这里大小的影响超过了电负性（F 最电负，HF 却最弱）。',
    },
    {
      id: 'hybridization',
      label: '杂化（碳的 s 成分）',
      members: ['ethane', 'ethene', 'ethyne'],
      why: '共轭碱的孤对电子所在轨道 s 成分越高（sp³ 25 %、sp² 33 %、sp 50 %），离原子核越近、越稳定，所以末端炔的 C–H（pKa 约 25）比烯烃、烷烃的 C–H 酸性强得多。',
    },
    {
      id: 'resonance',
      label: '共振（负电荷离域）',
      members: ['ethanol', 'phenol', 'acetic'],
      why: '乙醇负离子的负电荷集中在一个 O 上；酚氧负离子的负电荷可以离域到苯环的邻、对位碳上；乙酸根的负电荷平均分在两个等价的 O 上（两个共振式等价）。离域越有效，共轭碱越稳定，酸性越强。',
    },
    {
      id: 'induction',
      label: '诱导效应（取代基数目）',
      members: ['acetic', 'chloroacetic', 'dichloroacetic', 'trichloroacetic'],
      why: '电负性的 Cl 通过 σ 键把电子密度拉离羧基，稳定了羧酸根的负电荷。每多一个 Cl，酸性就进一步增强。',
    },
    {
      id: 'distance',
      label: '诱导效应（距离）',
      members: ['butanoic', 'cl4-butanoic', 'cl3-butanoic', 'cl2-butanoic'],
      why: '诱导效应沿 σ 键传递时迅速衰减：Cl 在 α 位（2-氯丁酸）时影响最大，在 β、γ 位时依次减弱，到 4 位已接近丁酸本身。',
    },
    {
      id: 'phenols',
      label: '取代苯酚（共振与诱导）',
      members: ['phenol', 'nitro3-phenol', 'nitro4-phenol', 'dinitrophenol', 'picric'],
      why: '硝基在对位（或邻位）时，酚氧负离子的负电荷可以通过共振离域到硝基的 O 上，酸性大大增强；在间位时只能通过诱导效应起作用，增强较少（3-硝基苯酚 8.36 对 4-硝基苯酚约 7.2）。硝基越多，酸性越强，苦味酸已是强酸。',
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'pka-factors',
  title: '影响酸性的结构因素（Structural factors in acidity）',
  viz: 'pka-ladder',
  data,
  defaults: { factor: 'electronegativity', pick: 4, base: true },
  formulas: [
    {
      tex: String.raw`\mathrm{HA}+\mathrm{H_2O}\rightleftharpoons\mathrm{A^-}+\mathrm{H_3O^+},\qquad pK_a=-\log_{10}K_a`,
      note: 'Ka 是水溶液中的酸解离平衡常数（稀溶液，25 °C）。pKa 越小，酸越强；pKa 相差 1，Ka 相差 10 倍。',
    },
    {
      tex: String.raw`\frac{K_a(\mathrm{HA})}{K_a(\mathrm{HB})}=10^{\,pK_a(\mathrm{HB})-pK_a(\mathrm{HA})},\qquad \Delta G^\circ=2.303\,RT\,pK_a`,
      note: '两种酸的相对强度；1 个 pKa 单位对应 25 °C 下约 5.7 kJ·mol⁻¹ 的标准自由能差。',
    },
  ],
  conventions: [
    'pKa 是水溶液中 25 °C 的文献值。比水弱得多或比 H₃O⁺ 强得多的酸（CH₄、NH₃、烷烃、烯烃、HCl、HBr、HI）在水中无法直接测量，表中为外推或估计值，用“≈”标出，不同教材的数值可能相差几个单位。',
    '水的 pKa 取 15.7（以 [H₂O] = 55.5 mol·L⁻¹ 计入平衡常数的教材惯例）；按 IUPAC 以水的活度为 1 计算时为 14.0。比较时只要在同一惯例下即可。',
    '标“待核实”的数值尚未与第二个来源核对。',
    '共轭碱的结构图由 OpenChemLib 从 SMILES 画出；“Ka 比”是相对于该组第一个酸计算的 10^ΔpKa。',
  ],
  steps: [
    { title: '判断酸性的思路', text: '比较酸性，就是比较共轭碱的稳定性：共轭碱上的负电荷越稳定，酸越强。四个因素分别从不同角度稳定负电荷。' },
    { title: '电负性与原子大小', text: '同一周期看电负性（CH₄ < NH₃ < H₂O < HF），同一族看原子大小（HF < HCl < HBr < HI）。两者方向不同时，同一族内大小的影响更大。' },
    { title: '杂化', text: '切换到“杂化”：乙炔（sp）的 C–H 比乙烷（sp³）强约 25 个 pKa 单位，相当于 Ka 大 10²⁵ 倍左右。' },
    { title: '共振', text: '切换到“共振”：乙醇、苯酚、乙酸的 O–H 相同，差别全在共轭碱中负电荷能否离域。打开“共轭碱”看结构。' },
    { title: '诱导效应', text: '“诱导效应”两组：Cl 越多酸性越强；Cl 离羧基越远，影响越小。' },
    { title: '共振与诱导共同作用', text: '“取代苯酚”：对位硝基能通过共振接受负电荷，间位硝基只能通过诱导效应起作用，所以 4-硝基苯酚的酸性比 3-硝基苯酚强。' },
  ],
  crossLinks: ['organic/carbonyl/enolate-control', 'organic/elimination/e1cb', 'organic/structure-bonding/hybrid-orbitals'],
  prerequisites: ['organic/structure-bonding/allyl-delocalization'],
  sources: [
    '乙醇、二氯乙酸、三氯乙酸的 pKa：J. W. Zheng, O. Lafontant-Joseph, IUPAC Digitized pKa Dataset, v2.4a, 2026（与数据表“水中的 pKa”一致）',
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：酸碱与 pKa 相关章节及 pKa 表（章节号待核实）',
    'E. V. Anslyn, D. A. Dougherty, Modern Physical Organic Chemistry, University Science Books, 2006：酸碱化学相关章节（章节号待核实）',
  ],
};

export default item;
