// IN-K24 含氧酸与氢化物的酸性规律（知识页，可视化类型 pka-ladder 的 rules 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { RulesData } from '../../../knowledge/oxoacid.ts';

const data: RulesData = {
  mode: 'rules',
  sources: {
    br: 'T. L. Brown 等, Chemistry: The Central Science, 12th ed., 2012：表 D.1（25 °C 的 Ka）',
    br16: 'T. L. Brown 等, Chemistry: The Central Science, 12th ed., 2012：图 16.17',
    mi: 'G. L. Miessler 等, Inorganic Chemistry, 5th ed., 2014：6.3.8 节',
    ha: 'D. C. Harris, C. A. Lucy, Quantitative Chemical Analysis, 10th ed., 2020：附录 G',
    ha6: 'D. C. Harris, C. A. Lucy, Quantitative Chemical Analysis, 10th ed., 2020：Box 6-4',
    hu: 'T. Hughbanks, CHEM 462 讲义 class6-1, Texas A&M University',
    bru: 'P. Y. Bruice, Organic Chemistry, 8th ed., 2016：表 2.2',
    wa: 'L. G. Wade, J. W. Simek, Organic Chemistry, 10th global ed., 2023：表 2-2',
    kl: 'D. R. Klein, Organic Chemistry, 4th ed., 2021：3.4 节',
  },
  oxo: [
    { id: 'hclo', label: 'HClO', n: 0, q: 1, k: [{ Ka: 3.0e-8, src: 'br' }], note: '没有端基 O，共轭碱 ClO⁻ 的负电荷只能集中在一个 O 上，所以是弱酸。' },
    { id: 'hbro', label: 'HBrO', n: 0, q: 1, k: [{ Ka: 2.5e-9, src: 'br' }], note: '与 HClO、HIO 比较：n 相同时，中心原子的电负性越小，酸性越弱。规则没有考虑这一点。' },
    { id: 'hio', label: 'HIO', n: 0, q: 1, k: [{ Ka: 2.3e-11, src: 'br' }], note: 'I 的电负性比 Cl 小，吸引电子的能力弱，所以比规则预测的更弱。' },
    { id: 'h3bo3', label: 'H₃BO₃', n: 0, q: 3, k: [{ Ka: 5.8e-10, src: 'br' }], note: '数值恰好接近规则，但机理不同：B(OH)₃ 不是给出自己的质子，而是接受 OH⁻ 生成 B(OH)₄⁻，水因此放出质子。' },
    { id: 'h3aso3', label: 'H₃AsO₃', n: 0, q: 3, k: [{ Ka: 5.1e-10, src: 'br' }], note: '真实结构是 As(OH)₃，没有端基 O，所以是弱酸。分子式相似的 H₃PO₃ 却强得多，因为结构不同。' },
    { id: 'hclo2', label: 'HClO₂', n: 1, q: 1, k: [{ Ka: 1.1e-2, src: 'br' }], note: '一个端基 O 分担了共轭碱的负电荷，Ka 比 HClO 大几十万倍。' },
    { id: 'hno2', label: 'HNO₂', n: 1, q: 1, k: [{ Ka: 4.5e-4, src: 'br' }], note: '一个端基 O，是中等强度的弱酸。' },
    { id: 'h3po4', label: 'H₃PO₄', n: 1, q: 3, k: [{ Ka: 7.5e-3, src: 'br' }, { Ka: 6.2e-8, src: 'br' }, { Ka: 4.2e-13, src: 'br' }], note: '两条规则都符合得很好：n = 1，每失去一个质子 pKa 约增加 5。' },
    { id: 'h3aso4', label: 'H₃AsO₄', n: 1, q: 3, k: [{ Ka: 5.6e-3, src: 'br' }, { Ka: 1.0e-7, src: 'br' }, { Ka: 3.0e-12, src: 'br' }], note: '与 H₃PO₄ 的结构相同，n 和 OH 数目都相同，各级 pKa 也很接近。' },
    { id: 'h2so3', label: 'H₂SO₃', n: 1, q: 2, k: [{ Ka: 1.7e-2, src: 'br' }, { Ka: 6.4e-8, src: 'br' }], note: '溶液中主要是溶解的 SO₂，H₂SO₃ 分子极少，所以这是把两者合在一起算的表观值。' },
    { id: 'h2seo3', label: 'H₂SeO₃', n: 1, q: 2, k: [{ Ka: 2.3e-3, src: 'br' }, { Ka: 5.3e-9, src: 'br' }], note: '比 H₂SO₃ 弱一些，因为 Se 的电负性比 S 小。' },
    { id: 'h5io6', label: 'H₅IO₆', n: 1, q: 5, k: [{ Ka: 2.8e-2, src: 'br' }, { Ka: 5.3e-9, src: 'br' }], note: '有 5 个 OH，但端基 O 只有 1 个，酸性就和 n = 1 的其他酸相近。可见起作用的是端基 O，不是 OH 的数目。' },
    { id: 'h2co3', label: 'H₂CO₃', n: 1, q: 2, k: [{ Ka: 2e-4, src: 'ha6', approx: true }, { Ka: 5.6e-11, src: 'br' }], note: '这里用的是真正的 H₂CO₃ 分子的常数，与规则相符。溶解的 CO₂ 只有约 0.2% 成为 H₂CO₃。',
      naive: { first: { Ka: 4.3e-7, src: 'br' }, text: '表中常见的 6.4 是表观值：它把所有溶解的 CO₂ 都当作 H₂CO₃，而其中约 99.8% 并没有水合，所以显得比规则弱得多。' } },
    { id: 'h3po3', label: 'H₃PO₃', n: 1, q: 2, k: [{ pKa: 1.5, src: 'ha', approx: true }, { pKa: 6.78, src: 'ha' }], note: '真实结构是 HPO(OH)₂：一个 H 直接连在 P 上，不电离，所以 n = 1，而且只有两级电离。',
      naive: { n: 0, text: '如果按分子式写成 P(OH)₃，n = 0，规则预测 pKa 约为 8，与实测相差很大。偏差正好说明这个结构是错的。' } },
    { id: 'h3po2', label: 'H₃PO₂', n: 1, q: 1, k: [{ pKa: 1.3, src: 'ha', approx: true }], note: '真实结构是 H₂PO(OH)：两个 H 直接连在 P 上，只有一个 OH，所以是一元酸，n = 1。',
      naive: { n: 0, text: '如果把两个 O 都当作 OH，n = 0，规则预测 pKa 约为 8，与实测相差很大。' } },
    { id: 'hio3', label: 'HIO₃', n: 2, q: 1, k: [{ Ka: 1.7e-1, src: 'br' }], note: '有两个端基 O，规则预测为强酸，实测只是较强的弱酸。中心原子 I 的电负性小，规则高估了它的酸性。' },
    { id: 'hclo3', label: 'HClO₃', n: 2, q: 1, k: [{ pKa: -1, src: 'mi', approx: true }], note: '强酸，在水中被拉平，数值只是估计。' },
    { id: 'hno3', label: 'HNO₃', n: 2, q: 1, k: [{ pKa: -1.4, src: 'hu', approx: true }], note: '强酸，在水中被拉平，数值只是估计。与 HNO₂ 比较，多一个端基 O，pKa 减小约 5。' },
    { id: 'h2so4', label: 'H₂SO₄', n: 2, q: 2, k: [{ pKa: -2, src: 'hu', approx: true }, { Ka: 1.2e-2, src: 'br' }], note: '第一级是强酸，数值只是估计；第二级 HSO₄⁻ 是中等强度的弱酸，与规则预测的 3 相差约 1。' },
    { id: 'hclo4', label: 'HClO₄', n: 3, q: 1, k: [{ pKa: -10, src: 'mi', approx: true }], note: '三个端基 O，共轭碱 ClO₄⁻ 的负电荷分散在四个等价的 O 上。它是常见的最强的含氧酸之一，pKa 只能间接估计。' },
  ],
  hydrides: [
    { id: 'ch4', label: 'CH₄', group: 14, period: 2, k: { pKa: 50, src: 'wa', approx: true } },
    { id: 'nh3', label: 'NH₃', group: 15, period: 2, k: { pKa: 38, src: 'kl', approx: true } },
    { id: 'h2o', label: 'H₂O', group: 16, period: 2, k: { pKa: 15.7, src: 'bru' } },
    { id: 'hf', label: 'HF', group: 17, period: 2, k: { pKa: 3.2, src: 'bru' } },
    { id: 'h2s', label: 'H₂S', group: 16, period: 3, k: { pKa: 7.0, src: 'bru' } },
    { id: 'hcl', label: 'HCl', group: 17, period: 3, k: { pKa: -7, src: 'bru', approx: true } },
    { id: 'h2se', label: 'H₂Se', group: 16, period: 4, k: { Ka: 1.3e-4, src: 'br16' } },
    { id: 'hbr', label: 'HBr', group: 17, period: 4, k: { pKa: -9, src: 'bru', approx: true } },
    { id: 'hi', label: 'HI', group: 17, period: 5, k: { pKa: -10, src: 'bru', approx: true } },
  ],
  why: {
    period: '同一周期从左到右，中心原子的电负性增大，原子大小变化不大，负电荷在共轭碱上越来越稳定，所以酸性增强。',
    group: '同一族从上到下，电负性减小，酸性却增强：原子变大，X–H 键变弱，共轭碱的负电荷也分散在更大的体积里。这里大小的影响超过了电负性。',
  },
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'oxoacid-strength',
  title: '含氧酸与氢化物的酸性规律（Acidity of oxoacids and hydrides）',
  viz: 'pka-ladder',
  data,
  defaults: { view: 'rule', acid: 'h3po4', k: 1, real: true, dir: 'period' },
  formulas: [
    { tex: String.raw`\mathrm pK_{a1}\approx 8-5n\qquad[\,\mathrm{XO}_n(\mathrm{OH})_m\,]`, note: 'Pauling 第一规则：n 是端基 O（不带 H 的 O）的数目，m 是 OH 的数目。这是经验规则，适用于水溶液中的单核含氧酸，误差常有 1 左右，有时更大。' },
    { tex: String.raw`\mathrm pK_{a,k+1}\approx \mathrm pK_{a,k}+5`, note: 'Pauling 第二规则：同一个中心原子上的质子逐级电离，每一级的 Ka 约减小到十万分之一。质子在不同原子上时（如二元羧酸）不适用。' },
    { tex: String.raw`\mathrm pK_a=-\lg K_a,\qquad \frac{K_a(1)}{K_a(2)}=10^{\,\mathrm pK_a(2)-\mathrm pK_a(1)}`, note: '比较两种酸的强弱，溶剂和温度必须相同。' },
  ],
  conventions: [
    '实测值都是水溶液、约 25 °C 的文献值，不是计算结果；规则值和差值由代码算出。站内 pKa 数据表目前只收有机酸，所以这里的数值取自教材。',
    '带“≈”的是估计值。强酸在水中被拉平，极弱的酸在水中测不出来，它们的数值在各书中可以相差几个单位。CH₄ 取 50、NH₃ 取 38，与有机部分的条目一致；Bruice 的书取 60 和 36。',
    'H₂O 取 15.7，与有机部分的条目一致。它把水的浓度 55.5 mol/L 也除了进去；按水的活度为 1 的写法则是 14.0。',
    '“按真实的结构和形态”关闭时，H₃PO₃ 和 H₃PO₂ 按分子式当作全是 OH，H₂CO₃ 改用表观常数。',
  ],
  steps: [
    { title: '数端基 O', text: '默认画面中，酸按端基 O 的数目分成四列，虚线是规则。每多一个端基 O，pKa 大约减小 5。原因是端基 O 吸引电子，并分担共轭碱的负电荷。' },
    { title: 'OH 的数目不重要', text: '依次选择 HClO₂、H₃PO₄、H₅IO₆：OH 有 1 个、3 个、5 个，但 n 都是 1，pKa 都在 2 左右。' },
    { title: '用规则发现结构', text: '选择 H₃PO₃，关闭“按真实的结构和形态”：点落到 n = 0 一列，偏离虚线很远。打开后回到 n = 1，与规则相符。所以它有一个 P–H 键。' },
    { title: '用规则发现形态', text: '选择 H₂CO₃，同样切换：表观值 6.4 偏离规则，真正的 H₂CO₃ 分子约为 3.7，与规则接近。差别来自没有水合的 CO₂。' },
    { title: '逐级电离', text: '切换到“逐级电离”，选择 H₃PO₄。红色实线与虚线几乎重合。从已经带负电的离子上再移走一个质子，要克服更强的静电吸引。' },
    { title: '氢化物', text: '切换到“氢化物”，改变比较方向：从左到右和从上到下酸性都增强，但原因不同，前者看电负性，后者看原子大小和键的强弱。' },
  ],
  crossLinks: ['inorganic/acid-base-concepts/solvent-leveling', 'inorganic/acid-base/proton-transfer', 'inorganic/main-group-substitution/pcl3-hydrolysis'],
  prerequisites: ['organic/acids-bases/pka-factors'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 6 章，6.3.7 Binary Hydrogen Compounds、6.3.8 Oxyacids',
    'T. L. Brown 等, Chemistry: The Central Science, 12th ed., Pearson, 2012：第 16 章，16.10 Acid–Base Behavior and Chemical Structure；表 D.1',
    'D. C. Harris, C. A. Lucy, Quantitative Chemical Analysis, 10th ed., W. H. Freeman, 2020：第 6 章，Box 6-4 Carbonic Acid；附录 G',
    'P. Y. Bruice, Organic Chemistry, 8th ed., Pearson, 2016：第 2 章，表 2.2',
    'L. G. Wade, J. W. Simek, Organic Chemistry, 10th global ed., Pearson, 2023：第 2 章，表 2-2（CH₄ 的 pKa）',
    'D. R. Klein, Organic Chemistry, 4th ed., Wiley, 2021：第 3 章，3.4 节（NH₃ 的 pKa）',
    'S. Contakes, Inorganic Chemistry (LibreTexts)，6.3.7 节（Pauling 规则）；T. Hughbanks, CHEM 462 讲义 class6-1, Texas A&M University（Pauling 规则与强酸的 pKa 估计值）',
  ],
};

export default item;
