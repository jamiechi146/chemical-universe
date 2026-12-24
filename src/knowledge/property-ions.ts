// Sourced ion and ligand data shared by "property-plot" items on ions (IN-K25, IN-K28, IN-K52, IN-K57, IN-K74,
// IN-K75, IN-K85), the quantities computed from them, and their checks. No DOM. Nothing is fitted.
import { ELEMENTS } from '../data/tables/elements/elements.generated.ts';
import { EV_KJ } from '../tables/elements.ts';
import { fillD, lfse } from './dsplit.ts';
import { ELEMENT_SOURCES } from './element-data.ts';
import type { PropertyData } from './property.ts';
import type { Knowledge } from './types.ts';

export const BOOK = {
  mi: 'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014',
  br: 'T. L. Brown 等, Chemistry: The Central Science, 12th ed., Pearson, 2012',
  cr: 'R. H. Crabtree, The Organometallic Chemistry of the Transition Metals, 7th ed., Wiley, 2019',
};
export const SRC = {
  minteq: 'USGS PHREEQC 数据库 minteq.v4.dat（log K 引自 NIST Standard Reference Database 46），github.com/usgs-coupled/phreeqc3',
  shannon: 'R. D. Shannon, Acta Crystallogr. A 1976, 32, 751, doi:10.1107/S0567739476001551，六配位晶体半径（经 Wikipedia “Ionic radius” 转录，未读原文；与 Miessler 表 2.9、Brown 图 7.7 中共有的离子一致）',
  nistIon: `NIST Atomic Spectra Database, Ground States and Ionization Energies（离子）；中性原子取自${ELEMENT_SOURCES.nist}`,
  delta: `${BOOK.mi}：表 10.6（水合离子的 Δₒ；Mn²⁺ 是估计值）`,
};

/** successive ionization energies in eV, from the ion M^q+ (q = 1, 2, 3, 4); q = 0 comes from the site's periodic table */
const ION_IE: Record<string, (number | undefined)[]> = {
  Li: [75.640097], Na: [47.28636], K: [31.625], Mg: [15.035271, 80.1436], Ca: [11.871719, 50.91316], Al: [18.82855, 28.447642, 119.9924],
  V: [14.634, 29.3111], Cr: [16.486305, 30.959], Mn: [15.63999, 33.668], Fe: [16.19921, 30.651], Co: [17.0844, 33.5], Ni: [18.168838, 35.187], Cu: [20.29239, 36.841], Zn: [17.96439, 39.7233],
  Ag: [21.4844], Au: [20.203], Cd: [16.908313, 37.468], Hg: [18.75688, 34.49],
  B: [25.15483, 37.93059], Ga: [20.51514, 30.72576], In: [18.87041, 28.04415], Tl: [20.4283, 29.852],
  C: [24.383143, 47.88778, 64.49352], Si: [16.34585, 33.493, 45.14179], Ge: [15.93461, 34.0576, 45.7155], Sn: [14.63307, 30.506, 40.74], Pb: [15.032499, 31.9373, 42.33256],
  N: [29.60125, 47.4453, 77.4735, 97.8901], P: [19.76949, 30.20264, 51.44387, 65.02511], As: [18.5892, 28.349, 50.15, 62.77], Sb: [16.626, 25.3235, 43.804, 55], Bi: [16.703, 25.57075, 45.37, 54.856],
};
/** energy to remove one electron from E^q+, eV */
export function ie(sym: string, q: number): number {
  const v = q === 0 ? +(ELEMENTS.find((e) => e.sym === sym)?.ie ?? NaN) : ION_IE[sym]?.[q - 1];
  if (v === undefined || !Number.isFinite(v)) throw new Error(`no ionization energy of ${sym} ${q}+`);
  return v;
}
/** energy to remove the two ns electrons once the np electrons are gone, kJ/mol: group 13 = IE2 + IE3, 14 = IE3 + IE4, 15 = IE4 + IE5 */
export const nsPair = (sym: string, group: number): number => (ie(sym, group - 12) + ie(sym, group - 11)) * EV_KJ;
/** absolute hardness and electronegativity of the cation M^q+ (Pearson): I = IE of the ion, A = IE of the ion with one charge less */
export const hardness = (sym: string, q: number) => ({ eta: (ie(sym, q) - ie(sym, q - 1)) / 2, chi: (ie(sym, q) + ie(sym, q - 1)) / 2 });

/** Shannon crystal radii, coordination number 6, pm; high spin for Mn, Fe, Co(II), low spin for Co(III) */
export const RADII: Record<string, number> = {
  'Ag+': 129, 'Tl+': 164, 'Be2+': 59, 'Mg2+': 86, 'Ca2+': 114, 'Sr2+': 132, 'Ba2+': 149, 'Mn2+': 97, 'Fe2+': 92, 'Co2+': 88.5, 'Ni2+': 83, 'Cu2+': 87, 'Zn2+': 88, 'Cd2+': 109, 'Hg2+': 116, 'Pb2+': 133,
  'Al3+': 67.5, 'Sc3+': 88.5, 'Cr3+': 75.5, 'Fe3+': 78.5, 'Co3+': 68.5, 'Tl3+': 102.5, 'U4+': 103,
};

/* ---------- hydration of M2+ (IN-K52) ---------- */
const CAL = 4.184e-3; // kJ/mol per cal/mol
/** enthalpy of a gaseous electron at 298.15 K, 5/2 RT, kJ/mol */
export const E_THERMAL = (2.5 * 8.314462618 * 298.15) / 1000;
/** [symbol, d electrons, ΔHf of M(g) in kJ/mol (Brown, appendix C), ΔHf of M2+(aq) in cal/mol (OBIGT), Δo in cm-1 (Miessler, table 10.6)] */
export const M2: [string, number, number, number, number | null][] = [
  ['Ca', 0, 179.3, -129800, null], ['V', 3, 514.2, -54000, 12300], ['Cr', 4, 397.5, -39000, 9250], ['Mn', 5, 280.7, -52900, 7850], ['Fe', 6, 415.5, -22050, 9350],
  ['Co', 7, 439, -13900, 8400], ['Ni', 8, 429.7, -12900, 8600], ['Cu', 9, 338.4, 15700, 7850], ['Zn', 10, 130.7, -36660, 0],
];
/** M2+(g) + 2 H+(aq) + 2 e-(g) → M2+(aq) + H2(g), kJ/mol */
export const hydration = (sym: string): number => {
  const [, , atom, aq] = M2.find((m) => m[0] === sym)!;
  return aq * CAL - (atom + (ie(sym, 0) + ie(sym, 1)) * EV_KJ + 2 * E_THERMAL);
};
const OCT = [-0.4, 0.6, -0.4, 0.6, -0.4]; // t2g and eg in units of Δo (order of the orbitals is irrelevant here)
/** octahedral LFSE in units of Δo (negative = stabilization), computed by the filling rules of dsplit.ts */
export const lfseOct = (n: number, spin: 'high' | 'low'): number => { const x = lfse(OCT, fillD(OCT, n, 0, spin)); return Math.abs(x) < 1e-12 ? 0 : x; };
export const CM_KJ = 0.01196266; // 1 cm-1 in kJ/mol
/** LFSE of the high-spin aqua ion with the measured Δo, kJ/mol */
export const lfseAqua = (sym: string): number | undefined => {
  const m = M2.find((x) => x[0] === sym)!;
  const c = lfseOct(m[1], 'high');
  return c === 0 ? 0 : m[4] === null ? undefined : c * m[4] * CM_KJ;
};
/** construction, not a measurement: the parabola through the three ions without LFSE (d0, d5, d10) */
export const baseline = (n: number): number => {
  const [a, b, c] = ['Ca', 'Mn', 'Zn'].map(hydration);
  return (a * (n - 5) * (n - 10)) / 50 - (b * n * (n - 10)) / 25 + (c * n * (n - 5)) / 50;
};

/* ---------- bonds (IN-K74, IN-K75) ---------- */
/** average bond enthalpies, kJ/mol: Brown table 8.4; P from the enthalpies of formation in Brown appendix C */
export const HF_P = { P: 316.4, P2: 144.3, P4: 58.9 };
export const PP_SINGLE = (4 * HF_P.P - HF_P.P4) / 6;
export const PP_TRIPLE = 2 * HF_P.P - HF_P.P2;
/** element → [bond order n of the multiple bond, its enthalpy, single-bond enthalpy] */
export const BONDS: Record<string, [number, number, number]> = { C: [2, 614, 348], N: [3, 941, 163], O: [2, 495, 146], P: [3, PP_TRIPLE, PP_SINGLE], S: [2, 418, 266] };
/** mean E–Cl bond energies, kJ/mol: [low oxidation state, high oxidation state], Norman & Winter 2025, table 2 */
export const ECL: Record<string, [number, number]> = { Ga: [463, 360], In: [435, 328], Tl: [364, 260], Ge: [385, 349], Sn: [386, 323], Pb: [304, 243] };
export const CL2 = 242;
/** ECl(n) + Cl2 → ECl(n+2), all gases, from the mean bond energies; n = 1 (group 13) or 2 (group 14) */
export const chlorination = (sym: string, n: 1 | 2): number => n * ECL[sym][0] + CL2 - (n + 2) * ECL[sym][1];

/** checks of these items: textbook values, signs and statements quoted in the texts */
export function checkIonItems(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  const near = (what: string, a: number, b: number, tol: number) => { if (!(Math.abs(a - b) <= tol)) out.push(`${what}：${a}，应为 ${b} ± ${tol}`); };
  const val = (id: string, q: string, k: string): number => {
    const d = items.find(([p]) => p.endsWith(id))?.[1].data as PropertyData | undefined;
    return d?.quantities.find((x) => x.id === q)?.values[k] ?? NaN;
  };
  const has = (id: string) => items.some(([p]) => p.endsWith(id));
  // Miessler table 10.7 (weak and strong field), table 6.16 (Al3+)
  [0, -0.4, -0.8, -1.2, -0.6, 0, -0.4, -0.8, -1.2, -0.6, 0].forEach((e, n) => near(`弱场 LFSE d${n}`, lfseOct(n, 'high'), e, 1e-9));
  [0, -0.4, -0.8, -1.2, -1.6, -2, -2.4, -1.8, -1.2, -0.6, 0].forEach((e, n) => near(`强场 LFSE d${n}`, lfseOct(n, 'low'), e, 1e-9));
  near('Al³⁺ 的绝对硬度', hardness('Al', 3).eta, 45.77, 0.01);
  near('Li⁺ 的绝对硬度', hardness('Li', 1).eta, 35.12, 0.01);
  // hydration enthalpies: both humps lie below the base line, the ions without LFSE on it; Miessler figure 10.12 as read off (V2+ differs by 80 between the sources)
  for (const [s, n] of M2) {
    const d = hydration(s) - baseline(n);
    if (n % 5 === 0 ? Math.abs(d) > 1e-6 : d >= 0) out.push(`${s}²⁺ 的水合焓与基线的位置不对`);
  }
  for (const [s, v] of [['Ca', -2441], ['V', -2898], ['Cr', -2832], ['Mn', -2756], ['Fe', -2886], ['Co', -2937], ['Ni', -2995], ['Cu', -3017], ['Zn', -2962]] as const) near(`${s}²⁺ 水合焓（对照 Miessler 图 10.12）`, hydration(s), v, s === 'V' ? 90 : 45);
  // removing the LFSE must bring the points closer to the base line
  const spread = (f: (s: string) => number) => M2.filter((m) => m[1] % 5).reduce((a, [s, n]) => a + Math.abs(f(s) - baseline(n)), 0);
  if (!(spread((s) => hydration(s) - (lfseAqua(s) ?? 0)) < 0.6 * spread(hydration))) out.push('扣除 LFSE 后没有明显靠近基线');
  if (has('irving-williams')) for (const q of ['en', 'gly', 'nta', 'edta', 'sal']) {
    const v = ['Mn2+', 'Fe2+', 'Co2+', 'Ni2+', 'Cu2+', 'Zn2+'].map((k) => val('irving-williams', q, k));
    if (v.slice(1, 5).some((x, i) => !(x > v[i])) || !(v[5] < v[4])) out.push(`${q}：不符合 Mn < Fe < Co < Ni < Cu > Zn`);
  }
  if (has('second-period-anomaly')) for (const [k, s] of [['N', 1], ['O', 1], ['C', -1], ['P', -1], ['S', -1]] as const) if (Math.sign(val('second-period-anomaly', 'gain', k)) !== s) out.push(`${k}：多重键与单键的比较符号不对`);
  if (has('inert-pair')) for (const g of [['Ga', 'In', 'Tl'], ['Ge', 'Sn', 'Pb']]) {
    const v = g.map((k) => val('inert-pair', 'rxn', k));
    if (!(v[0] < v[1] && v[1] < v[2] && v[2] < 0)) out.push(`${g.join('、')}：氯化焓应逐渐变得不利`);
  }
  if (has('tolman-map')) { near('PF₃ 的 ν(CO)', val('tolman-map', 'nu', 'PF3'), 2110.8, 1); near('PPh₃ 的 ν(CO)', val('tolman-map', 'nu', 'PPh3'), 2068.9, 1); }
  if (has('aqua-cation-acidity')) { near('Fe³⁺ 的 pKa', val('aqua-cation-acidity', 'pka', 'Fe3+'), 2.19, 0.01); near('Cr³⁺ 的 pKa', val('aqua-cation-acidity', 'pka', 'Cr3+'), 3.657, 0.01); }
  return out;
}
