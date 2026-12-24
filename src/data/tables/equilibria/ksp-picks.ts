// Solids of the table of solubility products and, for each of them, the row chosen from NIST SRD 46 (25 °C, I = 0,
// water). Content of this site: the selection, names, equations and remarks (CC BY 4.0); the values are data of
// NIST SRD 46. A pick names the row and the value printed there; scripts/fetch-srd46.ts fails when they differ.
// Sulfides are listed as dissolution in acid, the form used by the database, so no value for S²⁻ is assumed.
import type { KspClass, KspPick, Ref } from './srd46-types.ts';

export const KSP_CLASSES: Record<KspClass, string> = {
  halide: '氯化物、溴化物、碘化物', fluoride: '氟化物', sulfate: '硫酸盐', carbonate: '碳酸盐', chromate: '铬酸盐',
  hydroxide: '氢氧化物', oxide: '氧化物', other: '其他盐', sulfide: '硫化物（酸溶形式）',
};

const ITEM = {
  hsab: 'acid-base-concepts/hsab', aqua: 'acid-base-concepts/aqua-cation-acidity', photo: 'photochemistry/silver-halide', ammine: 'octahedral-substitution/silver-ammine',
  inert: 'main-group-trends/inert-pair', lattice: 'solids/lattice-energy', haber: 'solids/born-haber', structure: 'solids/ionic-structures', co2: 'acid-base/co2-hydration',
  chromate: 'condensation/chromate-dichromate', phosphate: 'condensation/phosphate-condensation', olation: 'condensation/iron-olation', hydrolysis: 'acid-base/aqua-hydrolysis',
  ampho: 'acid-base/aluminium-amphoterism', pourbaix: 'redox/pourbaix', oxalate: 'photochemistry/ferrioxalate',
};
type More = Partial<Pick<KspPick, 'phase' | 'note' | 'eq'>>;
/** rows of one lane: the equation is solid(s) + `left` ⇌ ions + `right`; `links` are keys of ITEM */
const lane = (cls: KspClass, left = '', right = '') => (id: string, solid: string, zh: string, en: string, ref: Ref, ions: string, links: string, more: More = {}): KspPick => ({
  id, solid, zh, en, cls, eq: `${solid}(s)${left} ⇌ ${ions}${right}`, ref, links: links.split(' ').map((k) => `inorganic/${ITEM[k as keyof typeof ITEM]}`), ...more,
});
const [hal, fl, sulf, carb, chrom, oh, other] = (['halide', 'fluoride', 'sulfate', 'carbonate', 'chromate', 'hydroxide', 'other'] as const).map((c) => lane(c));
const ox = lane('oxide', ' + H₂O');
const sul = lane('sulfide', ' + 2 H⁺', ' + H₂S(aq)');

// The export of the database names the metal Hg⁺, but its values are those of the ion Hg₂²⁺ (checked with the NBS
// tables and with Hg2CO3 in minteq.v4.dat).
const HG2 = '数据库把金属写成 Hg⁺。水溶液中的离子是 Hg₂²⁺，数值按 [Hg₂²⁺] 计。';
const nbs = (lg: string, d: string) => `由 NBS 热力学表（1982）的 ΔfG° 算得 ${lg}，差 ${d} 个数量级，待核实。`;
const HARRIS = 'Harris《Quantitative Chemical Analysis》第 10 版附录 F';
const ZNS = '数据库只写 alpha 和 beta，没有写矿物名。较难溶的 α 型应是闪锌矿，β 型应是纤锌矿，待核实。不少书的 α、β 用法正好相反。';

export const KSP_PICKS: KspPick[] = [
  hal('agcl', 'AgCl', '氯化银', 'silver chloride', [177456, '-9.750'], 'Ag⁺ + Cl⁻', 'photo hsab ammine'),
  hal('agbr', 'AgBr', '溴化银', 'silver bromide', [178031, '-12.30'], 'Ag⁺ + Br⁻', 'photo hsab'),
  hal('agi', 'AgI', '碘化银', 'silver iodide', [178443, '-16.08'], 'Ag⁺ + I⁻', 'photo hsab'),
  hal('cucl', 'CuCl', '氯化亚铜', 'copper(I) chloride', [177428, '-6.73'], 'Cu⁺ + Cl⁻', 'hsab'),
  hal('cubr', 'CuBr', '溴化亚铜', 'copper(I) bromide', [178013, '-8.3'], 'Cu⁺ + Br⁻', 'hsab'),
  hal('cui', 'CuI', '碘化亚铜', 'copper(I) iodide', [178423, '-12.0'], 'Cu⁺ + I⁻', 'hsab'),
  hal('hg2cl2', 'Hg₂Cl₂', '氯化亚汞', 'mercury(I) chloride', [177467, '-17.91'], 'Hg₂²⁺ + 2 Cl⁻', 'hsab', { note: HG2 }),
  hal('hg2br2', 'Hg₂Br₂', '溴化亚汞', 'mercury(I) bromide', [178042, '-22.25'], 'Hg₂²⁺ + 2 Br⁻', 'hsab', { note: HG2 }),
  hal('hg2i2', 'Hg₂I₂', '碘化亚汞', 'mercury(I) iodide', [178452, '-28.34'], 'Hg₂²⁺ + 2 I⁻', 'hsab', { note: HG2 }),
  hal('pbcl2', 'PbCl₂', '氯化铅', 'lead(II) chloride', [177669, '-4.78'], 'Pb²⁺ + 2 Cl⁻', 'hsab inert'),
  hal('pbbr2', 'PbBr₂', '溴化铅', 'lead(II) bromide', [178242, '-5.3'], 'Pb²⁺ + 2 Br⁻', 'hsab inert'),
  hal('pbi2', 'PbI₂', '碘化铅', 'lead(II) iodide', [178577, '-8.10'], 'Pb²⁺ + 2 I⁻', 'hsab inert'),

  fl('lif', 'LiF', '氟化锂', 'lithium fluoride', [176629, '-2.77'], 'Li⁺ + F⁻', 'lattice haber'),
  fl('mgf2', 'MgF₂', '氟化镁', 'magnesium fluoride', [176666, '-8.13'], 'Mg²⁺ + 2 F⁻', 'lattice', { note: nbs('−10.13', '2.0') }),
  fl('caf2', 'CaF₂', '氟化钙', 'calcium fluoride', [176672, '-10.50'], 'Ca²⁺ + 2 F⁻', 'lattice structure haber'),
  fl('srf2', 'SrF₂', '氟化锶', 'strontium fluoride', [176678, '-8.58'], 'Sr²⁺ + 2 F⁻', 'lattice structure'),
  fl('baf2', 'BaF₂', '氟化钡', 'barium fluoride', [176684, '-5.82'], 'Ba²⁺ + 2 F⁻', 'lattice structure'),
  fl('pbf2', 'PbF₂', '氟化铅', 'lead(II) fluoride', [177110, '-7.44'], 'Pb²⁺ + 2 F⁻', 'lattice'),

  sulf('ag2so4', 'Ag₂SO₄', '硫酸银', 'silver sulfate', [176098, '-4.82'], '2 Ag⁺ + SO₄²⁻', 'lattice'),
  sulf('caso4-gypsum', 'CaSO₄·2H₂O', '二水合硫酸钙', 'calcium sulfate dihydrate', [175673, '-4.61'], 'Ca²⁺ + SO₄²⁻ + 2 H₂O', 'lattice', { phase: '石膏（gypsum）' }),
  sulf('srso4', 'SrSO₄', '硫酸锶', 'strontium sulfate', [175688, '-6.62'], 'Sr²⁺ + SO₄²⁻', 'lattice', { phase: '天青石（celestite）' }),
  sulf('baso4', 'BaSO₄', '硫酸钡', 'barium sulfate', [175699, '-9.98'], 'Ba²⁺ + SO₄²⁻', 'lattice', { phase: '重晶石（barite）' }),
  sulf('pbso4', 'PbSO₄', '硫酸铅', 'lead(II) sulfate', [176152, '-7.79'], 'Pb²⁺ + SO₄²⁻', 'lattice'),
  sulf('hg2so4', 'Hg₂SO₄', '硫酸亚汞', 'mercury(I) sulfate', [176104, '-6.13'], 'Hg₂²⁺ + SO₄²⁻', 'lattice', { note: HG2 }),

  carb('ag2co3', 'Ag₂CO₃', '碳酸银', 'silver carbonate', [172894, '-11.09'], '2 Ag⁺ + CO₃²⁻', 'co2'),
  carb('mgco3', 'MgCO₃', '碳酸镁', 'magnesium carbonate', [172684, '-7.46'], 'Mg²⁺ + CO₃²⁻', 'co2', { phase: '菱镁矿（magnesite）', note: `${nbs('−5.17', '2.3')}三水合物 MgCO₃·3H₂O 在数据库中另有一行，为 −4.67。` }),
  carb('caco3-calcite', 'CaCO₃', '碳酸钙', 'calcium carbonate', [172694, '-8.48'], 'Ca²⁺ + CO₃²⁻', 'co2', { phase: '方解石（calcite）' }),
  carb('caco3-aragonite', 'CaCO₃', '碳酸钙', 'calcium carbonate', [172698, '-8.30'], 'Ca²⁺ + CO₃²⁻', 'co2', { phase: '文石（aragonite）' }),
  carb('srco3', 'SrCO₃', '碳酸锶', 'strontium carbonate', [172716, '-9.27'], 'Sr²⁺ + CO₃²⁻', 'co2', { phase: '菱锶矿（strontianite）' }),
  carb('baco3', 'BaCO₃', '碳酸钡', 'barium carbonate', [172728, '-8.57'], 'Ba²⁺ + CO₃²⁻', 'co2', { phase: '毒重石（witherite）' }),
  carb('mnco3', 'MnCO₃', '碳酸锰', 'manganese(II) carbonate', [172860, '-10.5'], 'Mn²⁺ + CO₃²⁻', 'co2', { note: '数据库没有写这一行的晶型。菱锰矿（rhodochrosite）另有一行，为 −11.0。' }),
  carb('feco3', 'FeCO₃', '碳酸亚铁', 'iron(II) carbonate', [172864, '-10.8'], 'Fe²⁺ + CO₃²⁻', 'co2'),
  carb('coco3', 'CoCO₃', '碳酸钴', 'cobalt(II) carbonate', [172870, '-11.2'], 'Co²⁺ + CO₃²⁻', 'co2'),
  carb('nico3', 'NiCO₃', '碳酸镍', 'nickel(II) carbonate', [172873, '-11.2'], 'Ni²⁺ + CO₃²⁻', 'co2', { note: `由 NBS 热力学表（1982）的 ΔfG° 算得 −6.85，${HARRIS} 给 −6.87，都差 4 个多数量级，待核实。` }),
  carb('cuco3', 'CuCO₃', '碳酸铜', 'copper(II) carbonate', [172886, '-11.5'], 'Cu²⁺ + CO₃²⁻', 'co2', { note: `${HARRIS} 给 −9.63，差 1.9 个数量级，待核实。从水溶液中沉淀出来的通常是碱式碳酸铜，不是 CuCO₃。` }),
  carb('znco3', 'ZnCO₃', '碳酸锌', 'zinc carbonate', [172911, '-10.8'], 'Zn²⁺ + CO₃²⁻', 'co2'),
  carb('cdco3', 'CdCO₃', '碳酸镉', 'cadmium carbonate', [172917, '-12.1'], 'Cd²⁺ + CO₃²⁻', 'co2', { phase: '菱镉矿（otavite）', note: `由 NBS 热力学表（1982）的 ΔfG° 算得 −11.21，${HARRIS} 给 −13.74，三个数值相差较大，待核实。` }),
  carb('pbco3', 'PbCO₃', '碳酸铅', 'lead(II) carbonate', [172938, '-13.2'], 'Pb²⁺ + CO₃²⁻', 'co2', { phase: '白铅矿（cerussite）' }),
  carb('hg2co3', 'Hg₂CO₃', '碳酸亚汞', 'mercury(I) carbonate', [172895, '-16.05'], 'Hg₂²⁺ + CO₃²⁻', 'co2', { note: HG2 }),

  chrom('ag2cro4', 'Ag₂CrO₄', '铬酸银', 'silver chromate', [171482, '-11.59'], '2 Ag⁺ + CrO₄²⁻', 'chromate'),
  chrom('bacro4', 'BaCrO₄', '铬酸钡', 'barium chromate', [171469, '-9.67'], 'Ba²⁺ + CrO₄²⁻', 'chromate'),
  chrom('pbcro4', 'PbCrO₄', '铬酸铅', 'lead(II) chromate', [171487, '-12.60'], 'Pb²⁺ + CrO₄²⁻', 'chromate'),
  chrom('hg2cro4', 'Hg₂CrO₄', '铬酸亚汞', 'mercury(I) chromate', [171485, '-8.70'], 'Hg₂²⁺ + CrO₄²⁻', 'chromate', { note: HG2 }),
  chrom('cucro4', 'CuCrO₄', '铬酸铜', 'copper(II) chromate', [171478, '-5.44'], 'Cu²⁺ + CrO₄²⁻', 'chromate'),

  oh('mg-oh-2', 'Mg(OH)₂', '氢氧化镁', 'magnesium hydroxide', [170391, '-11.15'], 'Mg²⁺ + 2 OH⁻', 'aqua', { phase: '水镁石（brucite）' }),
  oh('ca-oh-2', 'Ca(OH)₂', '氢氧化钙', 'calcium hydroxide', [170397, '-5.19'], 'Ca²⁺ + 2 OH⁻', 'aqua'),
  oh('ba-oh-2', 'Ba(OH)₂·8H₂O', '八水合氢氧化钡', 'barium hydroxide octahydrate', [170409, '-3.6'], 'Ba²⁺ + 2 OH⁻ + 8 H₂O', 'aqua'),
  oh('al-oh-3', 'Al(OH)₃', '氢氧化铝', 'aluminium hydroxide', [171141, '-33.7'], 'Al³⁺ + 3 OH⁻', 'ampho aqua', { phase: 'α 型（alpha）', note: '数据库只写 alpha。USGS 的 minteq.v4.dat 把同一个数值归给三水铝石（gibbsite），所以这里应是三水铝石，待核实。有的书把三水铝石叫 γ 型。' }),
  oh('mn-oh-2', 'Mn(OH)₂', '氢氧化锰', 'manganese(II) hydroxide', [170671, '-12.8'], 'Mn²⁺ + 2 OH⁻', 'aqua'),
  oh('fe-oh-2', 'Fe(OH)₂', '氢氧化亚铁', 'iron(II) hydroxide', [170684, '-14.43'], 'Fe²⁺ + 2 OH⁻', 'pourbaix aqua', { note: `${nbs('−16.31', '1.9')}本站的 Pourbaix 图用的是 Bard 书中的数值，换算为 −14.80。` }),
  oh('fe-oh-3', 'Fe(OH)₃', '氢氧化铁', 'iron(III) hydroxide', [170825, '-38.8'], 'Fe³⁺ + 3 OH⁻', 'hydrolysis olation pourbaix', { note: '数据库没有写晶型，而晶型影响很大：同样按 [Fe³⁺][OH⁻]³ 计，针铁矿 α-FeO(OH) 为 −41.5，赤铁矿 α-Fe₂O₃ 为 −42.7。本站的 Pourbaix 图用的是 Bard 书中的数值，换算为 −37.40。' }),
  oh('co-oh-2', 'Co(OH)₂', '氢氧化钴', 'cobalt(II) hydroxide', [170698, '-14.9'], 'Co²⁺ + 2 OH⁻', 'aqua'),
  oh('ni-oh-2', 'Ni(OH)₂', '氢氧化镍', 'nickel(II) hydroxide', [170712, '-15.2'], 'Ni²⁺ + 2 OH⁻', 'aqua'),
  oh('cu-oh-2', 'Cu(OH)₂', '氢氧化铜', 'copper(II) hydroxide', [170742, '-19.32'], 'Cu²⁺ + 2 OH⁻', 'aqua'),
  oh('zn-oh-2', 'Zn(OH)₂', '氢氧化锌', 'zinc hydroxide', [170957, '-16.46'], 'Zn²⁺ + 2 OH⁻', 'aqua', { phase: 'ε 型（epsilon）', note: '数据库还列出另外四种晶型（−16.15 到 −16.26）和无定形固体（−15.52）。' }),
  oh('cd-oh-2', 'Cd(OH)₂', '氢氧化镉', 'cadmium hydroxide', [170981, '-14.35'], 'Cd²⁺ + 2 OH⁻', 'aqua', { phase: 'β 型（beta）' }),

  ox('cuo', 'CuO', '氧化铜', 'copper(II) oxide', [170746, '-20.35'], 'Cu²⁺ + 2 OH⁻', 'pourbaix aqua'),
  ox('pbo-red', 'PbO', '氧化铅', 'lead(II) oxide', [171101, '-15.3'], 'Pb²⁺ + 2 OH⁻', 'aqua', { phase: '红色（red）' }),
  ox('hgo-red', 'HgO', '氧化汞', 'mercury(II) oxide', [171011, '-25.44'], 'Hg²⁺ + 2 OH⁻', 'aqua', { phase: '红色（red）' }),
  ox('ag2o', 'Ag₂O', '氧化银', 'silver oxide', [170880, '-7.71'], 'Ag⁺ + OH⁻', 'aqua', { eq: '½ Ag₂O(s) + ½ H₂O ⇌ Ag⁺ + OH⁻', note: '数据库按生成 1 个 Ag⁺ 计，所以 Ag₂O 的系数是 ½。按 1 个 Ag₂O 计时，lg K 要乘以 2，为 −15.42。' }),

  other('ag3po4', 'Ag₃PO₄', '磷酸银', 'silver phosphate', [174494, '-17.59'], '3 Ag⁺ + PO₄³⁻', 'phosphate', { note: nbs('−16.05', '1.5') }),
  other('ca3-po4-2', 'Ca₃(PO₄)₂', '磷酸钙', 'calcium phosphate', [174373, '-28.92'], '3 Ca²⁺ + 2 PO₄³⁻', 'phosphate', { phase: 'β 型（beta）', note: nbs('−32.68', '3.8') }),
  other('hydroxyapatite', 'Ca₅(PO₄)₃OH·H₂O', '羟基磷灰石', 'hydroxyapatite', [174380, '-58.33'], '5 Ca²⁺ + 3 PO₄³⁻ + OH⁻ + H₂O', 'phosphate', { note: '数据库的固相带一个结晶水，而羟基磷灰石通常写成 Ca₅(PO₄)₃OH。水的活度取 1，所以结晶水不出现在平衡常数里。有的书按 Ca₁₀(PO₄)₆(OH)₂ 计，lg K 是这里的 2 倍。' }),
  other('cac2o4', 'CaC₂O₄·H₂O', '一水合草酸钙', 'calcium oxalate monohydrate', [151608, '-8.75'], 'Ca²⁺ + C₂O₄²⁻ + H₂O', 'oxalate'),
  other('agscn', 'AgSCN', '硫氰酸银', 'silver thiocyanate', [172353, '-11.97'], 'Ag⁺ + SCN⁻', 'ammine hsab'),
  other('agcn', 'AgCN', '氰化银', 'silver cyanide', [171965, '-15.74'], 'Ag⁺ + CN⁻', 'ammine hsab'),
  other('cucn', 'CuCN', '氰化亚铜', 'copper(I) cyanide', [171948, '-19.5'], 'Cu⁺ + CN⁻', 'hsab'),
  other('agio3', 'AgIO₃', '碘酸银', 'silver iodate', [178788, '-7.51'], 'Ag⁺ + IO₃⁻', 'ammine'),

  sul('mns-pink', 'MnS', '硫化锰', 'manganese(II) sulfide', [175421, '10.0'], 'Mn²⁺', 'hsab', { phase: '粉红色（pink）' }),
  sul('mns-green', 'MnS', '硫化锰', 'manganese(II) sulfide', [175423, '7.0'], 'Mn²⁺', 'hsab', { phase: '绿色（green）' }),
  sul('fes', 'FeS', '硫化亚铁', 'iron(II) sulfide', [175426, '3.0'], 'Fe²⁺', 'hsab'),
  sul('cos-alpha', 'CoS', '硫化钴', 'cobalt(II) sulfide', [175429, '-0.4'], 'Co²⁺', 'hsab', { phase: 'α 型（alpha）', note: '晶型影响很大：数据库中 β 型为 −4.7。' }),
  sul('nis-alpha', 'NiS', '硫化镍', 'nickel(II) sulfide', [175431, '1.5'], 'Ni²⁺', 'hsab', { phase: 'α 型（alpha）', note: '晶型影响很大：数据库中 β 型为 −4.0，γ 型为 −5.7。' }),
  sul('cus', 'CuS', '硫化铜', 'copper(II) sulfide', [175434, '-15.2'], 'Cu²⁺', 'hsab'),
  sul('cu2s', 'Cu₂S', '硫化亚铜', 'copper(I) sulfide', [175437, '-27.9'], '2 Cu⁺', 'hsab'),
  sul('ag2s', 'Ag₂S', '硫化银', 'silver sulfide', [175448, '-29.2'], '2 Ag⁺', 'hsab'),
  sul('zns-alpha', 'ZnS', '硫化锌', 'zinc sulfide', [175462, '-3.8'], 'Zn²⁺', 'structure hsab', { phase: 'α 型（alpha）', note: ZNS }),
  sul('zns-beta', 'ZnS', '硫化锌', 'zinc sulfide', [175465, '-1.6'], 'Zn²⁺', 'structure hsab', { phase: 'β 型（beta）', note: ZNS }),
  sul('cds', 'CdS', '硫化镉', 'cadmium sulfide', [175472, '-7.0'], 'Cd²⁺', 'hsab', { note: nbs('−8.94', '1.9') }),
  sul('hgs-black', 'HgS', '硫化汞', 'mercury(II) sulfide', [175479, '-31.7'], 'Hg²⁺', 'hsab', { phase: '黑色（black）' }),
  sul('sns', 'SnS', '硫化亚锡', 'tin(II) sulfide', [175483, '-5.0'], 'Sn²⁺', 'hsab'),
  sul('pbs', 'PbS', '硫化铅', 'lead(II) sulfide', [175484, '-7.9'], 'Pb²⁺', 'hsab'),
];
