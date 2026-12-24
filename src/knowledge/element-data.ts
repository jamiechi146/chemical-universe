// Element properties used by several "property-plot" items (IN-K03, IN-K05, IN-K06 ...), each with its source.
// First ionization energies come from the site's periodic table (data table T01, NIST ASD); the others are single
// values read from the named textbook tables. Nothing is interpolated: elements without a value stay out.
import { ELEMENTS } from '../data/tables/elements/elements.generated.ts';
import { SOURCES } from '../data/tables/elements/sources.ts';
import { EV_KJ, group, period } from '../tables/elements.ts';
import type { PlotKey, Quantity } from './property.ts';

const S = (t: string) => t.trim().split(/\s+/);
export const symbols = (from: number, to: number) => ELEMENTS.slice(from - 1, to).map((e) => e.sym);

/** plot keys of elements by symbol; lanthanides and actinides have no group (place of group 3 disputed) */
export const elementKeys = (syms: string[]): PlotKey[] =>
  syms.map((s) => {
    const e = ELEMENTS.find((x) => x.sym === s)!;
    return { id: s, label: s, name: e.zh, z: e.z, group: group(e.z) ?? undefined, period: period(e.z) };
  });

const nist = SOURCES.find((s) => s.id === 'nist-asd')!;
export const ELEMENT_SOURCES = {
  nist: `站内数据表“元素周期表”：${nist.cite}，读取日期 ${nist.accessed}`,
  radii: 'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：表 2.8 Nonpolar Covalent Radii',
  ea: 'T. L. Brown 等, Chemistry: The Central Science, 12th ed., Pearson, 2012：图 7.11（原书把放热记为负值，这里改变了符号）',
  allen: 'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：表 3.5 Electronegativity（J. B. Mann, T. L. Meek, L. C. Allen, J. Am. Chem. Soc. 2000, 122, 2780）',
  pauling: 'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：表 3.3 Early Values of Pauling Electronegativities',
};

/** symbols and values in parallel, checked for equal length */
function pair(syms: string, vals: string): Record<string, number> {
  const [a, b] = [S(syms), S(vals)];
  if (a.length !== b.length) throw new Error(`element data: ${a.length} symbols, ${b.length} values`);
  return Object.fromEntries(a.map((s, i) => [s, +b[i]]));
}
const all = <T,>(syms: string, v: T): Record<string, T> => Object.fromEntries(S(syms).map((s) => [s, v]));

export const IE: Quantity = {
  id: 'ie', label: '第一电离能', unit: 'kJ/mol', digits: 0, src: 'nist',
  values: Object.fromEntries(ELEMENTS.filter((e) => e.ie).map((e) => [e.sym, +e.ie! * EV_KJ])),
  flag: Object.fromEntries(ELEMENTS.filter((e) => e.ieKind === 'theory' || e.ieKind === 'semi').map((e) => [e.sym, e.ieKind === 'theory' ? 'NIST 标为理论计算值' : 'NIST 标为半经验值'])),
  missing: Object.fromEntries(ELEMENTS.filter((e) => !e.ie).map((e) => [e.sym, 'NIST 数据库没有这个元素的数值'])),
  condition: '气态原子失去第一个电子所需的能量；由 eV 换算，1 eV = 96.485 kJ/mol。',
};

export const EA: Quantity = {
  id: 'ea', label: '电子亲和能', unit: 'kJ/mol', digits: 0, src: 'ea',
  values: pair('H Li B C O F Na Al Si P S Cl K Ca Ga Ge As Se Br Rb Sr In Sn Sb Te I', '73 60 27 122 141 328 53 43 134 72 200 349 48 2 30 119 78 195 325 47 5 30 107 103 190 295'),
  missing: all('He Be N Ne Mg Ar Kr Xe', '气态负离子不稳定，原子不结合电子'),
  condition: '定义为 A⁻(g) → A(g) + e⁻ 所需的能量，数值越大，负离子越稳定。',
};

export const RADIUS: Quantity = {
  id: 'r', label: '共价半径', unit: 'pm', digits: 0, src: 'radii',
  values: pair(
    `H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr
     Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn`,
    `32 31 123 89 82 77 75 73 71 69 154 136 118 111 106 102 99 98 203 174 144 132 122 118 117 117 116 115 117 125 126 122 120 117 114 111
     216 191 162 145 134 130 127 125 125 128 134 148 144 140 140 136 133 126 235 198 169 144 134 130 128 126 127 130 134 149 148 147 146 146 146 145`,
  ),
  flag: { At: '原书加括号的估计值', Rn: '原书加括号的估计值' },
  condition: '由非极性分子的键长得到。不同教材的半径定义不同，数值不能混用。',
};

export const ALLEN: Quantity = {
  id: 'allen', label: '电负性（Allen 标度）', unit: '', digits: 2, src: 'allen',
  values: pair(
    'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Zn Ga Ge As Se Br Kr Rb Sr Cd In Sn Sb Te I Xe Cs Ba Hg Tl Pb Bi Po At Rn',
    '2.300 4.160 0.912 1.576 2.051 2.544 3.066 3.610 4.193 4.787 0.869 1.293 1.613 1.916 2.253 2.589 2.869 3.242 0.734 1.034 1.588 1.756 1.994 2.211 2.424 2.685 2.966 0.706 0.963 1.521 1.656 1.824 1.984 2.158 2.359 2.582 0.659 0.881 1.765 1.789 1.854 2.01 2.19 2.39 2.60',
  ),
  flag: all('Bi Po At Rn', '原书加括号的估计值'),
  condition: '由气态原子价电子的平均电离能算出，再换算到与 Pauling 标度相近的大小。',
};

export const PAULING: Quantity = {
  id: 'pauling', label: '电负性（Pauling 早期数值）', unit: '', digits: 1, src: 'pauling',
  values: pair('H C N O F Si P S Cl Ge As Se Br', '2.1 2.5 3.0 3.5 4.0 1.8 2.1 2.5 3.0 1.8 2.0 2.4 2.8'),
  condition: '由键能算出，规定 C 到 F 依次为 2.5 到 4.0。这里只有 13 个元素。',
};

/** a quantity restricted to some elements (an item keeps only the values of its own keys) */
export function only(q: Quantity, syms: string[]): Quantity {
  const cut = <T,>(r: Record<string, T> | undefined) => r && Object.fromEntries(Object.entries(r).filter(([s]) => syms.includes(s)));
  return { ...q, values: cut(q.values)!, flag: cut(q.flag), missing: cut(q.missing), srcOf: cut(q.srcOf) };
}
