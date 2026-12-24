// IN-K26 溶剂的拉平效应与 Hammett 酸度（知识页，可视化类型 pka-ladder 的 leveling 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { LevelingData } from '../../../knowledge/leveling.ts';

const T62 = 'pK(离子积)：Miessler 第 5 版，表 6.2';
const T63 = 'Miessler 第 5 版，表 6.3';
const PKA = '站内数据表“pKa（水）”';
const media = (id: string, label: string, a: number, b = a): LevelingData['media'][number] => ({ id, label, H0: [a, b], source: a === b ? T63 : `${T63}（随 SbF₅ 的比例变化）` });

const data: LevelingData = {
  mode: 'leveling',
  solvents: [
    { id: 'h2so4', label: '硫酸', cation: 'H₃SO₄⁺', anion: 'HSO₄⁻', pKion: 3.4, anchor: { edge: 'mid', pKa: -11.9 }, source: `${T62}（10 °C）；位置：以纯硫酸的 H₀ = −11.9（表 6.3）为中点` },
    { id: 'hoac', label: '冰醋酸', cation: 'CH₃COOH₂⁺', anion: 'CH₃COO⁻', pKion: 14.45, anchor: { edge: 'high', pKa: 4.76 }, source: `${T62}；位置：右端取乙酸在水中的 pKa 4.76（${PKA}）` },
    { id: 'h2o', label: '水', cation: 'H₃O⁺', anion: 'OH⁻', pKion: 14, anchor: { edge: 'low', pKa: 0 }, source: `${T62}；位置：左端 H₃O⁺ 取 0` },
    { id: 'nh3', label: '液氨', cation: 'NH₄⁺', anion: 'NH₂⁻', pKion: 27, anchor: { edge: 'low', pKa: 14 + Math.log10(1.8e-5) }, source: `${T62}；位置：左端取 NH₄⁺ 在水中的 pKa（由 Brown 第 12 版表 D.2 的 Kb 算出）` },
  ],
  acids: [
    { id: 'hclo4', label: 'HClO₄', pKa: -10, approx: true, source: 'pKa：Miessler 第 5 版，6.3.8 节',
      measured: { hoac: { K: 1.3e-5, source: 'Harris 第 10 版，11-9 节' } },
      known: { h2so4: { fate: 'partial', source: '纯 HClO₄ 的 H₀（−13.0）比硫酸（−11.9）更负，说明它比硫酸强，能把一部分质子交给硫酸；水中的估计值在这里不够用。' } } },
    { id: 'hcl', label: 'HCl', pKa: -7, approx: true, source: 'pKa：Bruice 第 8 版，表 2.2', measured: { hoac: { K: 2.8e-9, source: 'Harris 第 10 版，11-9 节' } } },
    { id: 'hno3', label: 'HNO₃', pKa: -1.4, approx: true, source: 'pKa：Hughbanks, CHEM 462 讲义 class6-1' },
    { id: 'hoac', label: 'CH₃COOH', pKa: 4.76, source: `pKa：${PKA}` },
    { id: 'phoh', label: 'C₆H₅OH', pKa: 9.994, source: `pKa：${PKA}` },
    { id: 'etoh', label: 'C₂H₅OH', pKa: 15.93, source: `pKa：${PKA}` },
  ],
  media: [
    { id: 'ph0', label: '稀的强酸水溶液（pH 0）', H0: [0, 0], source: '定义：在稀水溶液中 H₀ 与 pH 相等' },
    media('hf', 'HF', -11.0),
    media('h2so4', 'H₂SO₄（100%）', -11.9),
    media('hclo4', 'HClO₄', -13.0),
    media('tfoh', 'CF₃SO₃H', -14.6),
    media('hso3f', 'HSO₃F', -15.6),
    media('magic', 'HSO₃F : SbF₅', -21, -25),
    media('hsbf6', 'HF : SbF₅', -21, -28),
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'solvent-leveling',
  title: '溶剂的拉平效应与 Hammett 酸度（Leveling effect and Hammett acidity）',
  viz: 'pka-ladder',
  data,
  defaults: { view: 'solvent', sol: 'h2o', acid: 'hcl', med: 'h2so4', pk: -12 },
  qualitative: true,
  formulas: [
    { tex: String.raw`2\,\mathrm{HS}\rightleftharpoons \mathrm{H_2S^+}+\mathrm{S^-},\qquad K_{\text{ion}}=[\mathrm{H_2S^+}][\mathrm{S^-}]`, note: '两性溶剂 HS 的自身电离。溶剂中能存在的最强酸是 H₂S⁺，最强碱是 S⁻。只适用于既能给出又能接受质子的溶剂。' },
    { tex: String.raw`\text{区分范围的宽度}=\mathrm pK_{\text{ion}}`, note: '酸的 pKa 落在这个范围内才能比较强弱。比左端更强的酸全部变成 H₂S⁺，这就是拉平。' },
    { tex: String.raw`H_0=\mathrm pK_{\mathrm{BH^+}}-\lg\frac{[\mathrm{BH^+}]}{[\mathrm B]}`, note: 'Hammett 酸度函数：B 是中性的弱碱指示剂，如硝基苯胺，两种形式之比由吸收光谱测得。前提是不同指示剂的活度系数之比相同，所以要用结构相似的一组指示剂。' },
  ],
  conventions: [
    '横轴用水中的 pKa 作共同标度，左边酸性强。把别的溶剂放到这个标度上，只用一个参考点（见出处），没有计入溶剂化和离子对的差别，所以各范围的位置是定性的，宽度才是实测值。',
    '硫酸的范围以它的 H₀ 为中点。H₀ 在稀水溶液中与 pH 相等，但在浓酸中与 pKa 标度的衔接是近似的。',
    'H₀ 越负，介质的酸性越强。比 100% 硫酸更强的介质称为超强酸。',
    '液氨的 pK(离子积) 取 27，乙酸 14.45，水 14.0，硫酸 3.4，均为 Miessler 表 6.2 的数值，测量温度不完全相同。',
  ],
  steps: [
    { title: '水中的强酸一样强', text: '默认是 HCl 在水中。依次选择 HClO₄、HCl、HNO₃，红线都在水的范围左边，全部变成 H₃O⁺，所以在水中分不出强弱。' },
    { title: '换成冰醋酸', text: '把溶剂改为冰醋酸。乙酸比水难接受质子，HClO₄ 和 HCl 都只部分电离，电离常数相差几千倍，强弱就分出来了。' },
    { title: '换成液氨', text: '把溶剂改为液氨，选择乙酸。氨容易接受质子，乙酸在这里完全电离，与 HCl 一样强。相反，苯酚、乙醇这样的弱酸却可以在液氨中比较。' },
    { title: '硫酸', text: '在硫酸中，大多数酸几乎不电离，乙酸甚至反过来接受质子。只有比硫酸更强的 HClO₄ 等还表现为酸。' },
    { title: 'Hammett 酸度', text: '切换到“Hammett 酸度”。在这么浓的酸里，pH 没有意义，改用弱碱指示剂被质子化的比例来量度。每种介质对应一个 H₀。' },
    { title: '选对指示剂', text: '把指示剂的 pK 调到 1.0，相当于 4-硝基苯胺：它在硫酸中完全质子化，量不出差别。把 pK 调到 −12 附近，两种形式才同时存在。' },
  ],
  crossLinks: ['inorganic/acid-base/superacid', 'inorganic/acid-base/proton-transfer'],
  prerequisites: ['inorganic/acid-base-concepts/oxoacid-strength'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 6 章，6.3.1 Nonaqueous Solvents and Acid–Base Strength、6.3.2 Brønsted–Lowry Superacids（表 6.2、6.3）',
    'D. C. Harris, C. A. Lucy, Quantitative Chemical Analysis, 10th ed., W. H. Freeman, 2020：第 11 章，11-9 The Leveling Effect',
  ],
};

export default item;
