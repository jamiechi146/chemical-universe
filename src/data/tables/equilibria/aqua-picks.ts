// Cations of the table of aqua-ion acidities and, for each of them, the row chosen from NIST SRD 46 (25 °C, I = 0,
// water). The database gives lg K₁ of M + OH⁻ ⇌ MOH; the page computes pKa = pKw − lg K₁ with PKW below. Content of
// this site: the selection, names and remarks (CC BY 4.0); the values are data of NIST SRD 46. Be²⁺ and Co³⁺ have no
// row at I = 0 and come from minteq.v4.dat (USGS PHREEQC). scripts/fetch-srd46.ts checks every row.
import type { AquaPick, Ref } from './srd46-types.ts';

/** lg K of H⁺ + OH⁻ ⇌ H₂O */
export const PKW: Ref = [170297, '13.997'];

const ITEM = {
  aqua: 'acid-base-concepts/aqua-cation-acidity', hydrolysis: 'acid-base/aqua-hydrolysis', olation: 'condensation/iron-olation', ampho: 'acid-base/aluminium-amphoterism', inert: 'main-group-trends/inert-pair',
};
/** `src` is a row of SRD 46 or a value from another source; `links` are keys of ITEM, added to the item on this trend */
const A = (sym: string, q: 1 | 2 | 3 | 4, z: number, zh: string, en: string, src: Ref | AquaPick['other'], links = '', note?: string): AquaPick => ({
  id: sym.toLowerCase() + q, ion: sym + ['⁺', '²⁺', '³⁺', '⁴⁺'][q - 1], zh: `${zh}离子`, en: `${en} ion`, z, q,
  ...(Array.isArray(src) ? { ref: src } : { other: src }), ...(note ? { note } : {}),
  links: `aqua ${links}`.trim().split(' ').map((k) => `inorganic/${ITEM[k as keyof typeof ITEM]}`),
});
const POLY = '电荷高，浓度稍高就生成多核物种，这个 pKa 只适用于很稀的溶液。';
const STRONG = '已接近强酸，很难测准，误差较大。';

export const AQUA_PICKS: AquaPick[] = [
  A('Li', 1, 3, '锂', 'lithium', [170319, '0.36']),
  A('Na', 1, 11, '钠', 'sodium', [170323, '0.1']),
  A('Ag', 1, 47, '银', 'silver', [170872, '2.0']),
  A('Tl', 1, 81, '铊(I) ', 'thallium(I)', [170904, '0.79'], 'inert'),

  A('Be', 2, 4, '铍', 'beryllium', { pKa: '5.40', I: '0.0', source: 'minteq' }, '', 'NIST SRD 46 第 8 版只有离子强度 3.0 的数值（lg K₁ = 8.18），所以改取 USGS PHREEQC 数据库 minteq.v4.dat 的数值。'),
  A('Mg', 2, 12, '镁', 'magnesium', [170382, '2.6']),
  A('Ca', 2, 20, '钙', 'calcium', [170394, '1.30']),
  A('Sr', 2, 38, '锶', 'strontium', [170401, '0.82']),
  A('Ba', 2, 56, '钡', 'barium', [170406, '0.64']),
  A('Sn', 2, 50, '锡(II) ', 'tin(II)', [171017, '10.6'], 'inert'),
  A('Pb', 2, 82, '铅(II) ', 'lead(II)', [171072, '6.4'], 'inert'),

  A('V', 2, 23, '钒(II) ', 'vanadium(II)', [170656, '7.51'], '', '比 Mn²⁺（10.6）和 Fe²⁺（9.4）低得多，数据库中也只有这一个数值，待核实。'),
  A('Mn', 2, 25, '锰(II) ', 'manganese(II)', [170663, '3.4']),
  A('Fe', 2, 26, '铁(II) ', 'iron(II)', [170674, '4.6']),
  A('Co', 2, 27, '钴(II) ', 'cobalt(II)', [170687, '4.3']),
  A('Ni', 2, 28, '镍(II) ', 'nickel(II)', [170701, '4.1']),
  A('Cu', 2, 29, '铜(II) ', 'copper(II)', [170717, '6.5'], '', 'Miessler 第 5 版表 6.8 的 Ka 换算成 pKa 是 9.3，比这里大 1.8，待核实。'),
  A('Zn', 2, 30, '锌', 'zinc', [170931, '5.0']),
  A('Cd', 2, 48, '镉', 'cadmium', [170964, '3.9']),
  A('Hg', 2, 80, '汞(II) ', 'mercury(II)', [170988, '10.60']),

  A('Al', 3, 13, '铝', 'aluminium', [171113, '9.00'], 'hydrolysis ampho', POLY),
  A('Sc', 3, 21, '钪', 'scandium', [170416, '9.7'], 'hydrolysis'),
  A('La', 3, 57, '镧', 'lanthanum', [170449, '5.5'], 'hydrolysis'),
  A('Ti', 3, 22, '钛(III) ', 'titanium(III)', [170750, '12.7'], 'hydrolysis'),
  A('V', 3, 23, '钒(III) ', 'vanadium(III)', [170758, '11.7'], 'hydrolysis'),
  A('Cr', 3, 24, '铬(III) ', 'chromium(III)', [170772, '10.34'], 'hydrolysis'),
  A('Fe', 3, 26, '铁(III) ', 'iron(III)', [170797, '11.81'], 'hydrolysis olation', POLY),
  A('Co', 3, 27, '钴(III) ', 'cobalt(III)', { pKa: '1.29', I: '3.0', source: 'minteq' }, 'hydrolysis', '取自 USGS PHREEQC 数据库 minteq.v4.dat，那里注明离子强度是 3.0，不能与离子强度为 0 的数值直接比较。NIST SRD 46 第 8 版在同样条件下给 lg K₁ = 13.52，用离子强度 3.0 的 pKw（13.87–14.20）换算，pKa 约为 0.4–0.7，两者不一致，待核实。'),
  A('Ga', 3, 31, '镓', 'gallium', [171145, '11.4'], 'hydrolysis'),
  A('In', 3, 49, '铟', 'indium', [171161, '10.07'], 'hydrolysis'),
  A('Tl', 3, 81, '铊(III) ', 'thallium(III)', [171183, '13.4'], 'hydrolysis inert', STRONG),
  A('Bi', 3, 83, '铋(III) ', 'bismuth(III)', [171210, '12.9'], 'hydrolysis inert', POLY),

  A('Th', 4, 90, '钍(IV) ', 'thorium(IV)', [170532, '10.8'], 'hydrolysis', POLY),
  A('U', 4, 92, '铀(IV) ', 'uranium(IV)', [170575, '13.4'], 'hydrolysis', POLY + STRONG),
  A('Zr', 4, 40, '锆(IV) ', 'zirconium(IV)', [170838, '14.3'], 'hydrolysis', POLY + STRONG),
];
