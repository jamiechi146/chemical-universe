// T12 bond dissociation energies, computed from the 298.15 K enthalpies of formation below, and T13 bond lengths.
// All numbers are experimental values listed in NIST CCCBDB, release 22, with its reference codes.

/** enthalpy of formation (gas, 298.15 K, kJ/mol), uncertainty (null = not given), reference code of CCCBDB */
export const HF: Record<string, [number, number | null, string]> = {
  H: [218.0, 0.01, 'CODATA'], F: [79.38, 0.3, 'CODATA'], Cl: [121.31, 0.01, 'CODATA'], Br: [111.87, 0.12, 'CODATA'], I: [106.76, 0.04, 'CODATA'],
  OH: [37.36, 0.13, '2006Rus/Pin:6592'], NH2: [186.2, 1.0, '2005Rus/Bog:573'], CH3: [146.7, 0.3, '2005Rus/Bog:573'], C2H5: [120.9, 1.7, '1994Ber/Ell:2744'],
  iC3H7: [86.6, 2.0, '1997See/Sla:1709'], tC4H9: [51.46, 1.7, '1994Ber/Ell:2744'], C2H3: [299.0, 5.0, '1996Tsang'], C2H: [568.52, 5.0, 'Gurvich'], Bn: [208.0, 1.7, '2005Rus/Bog:573'],
  CH3O: [21.0, 2.1, '2005Rus/Bog:573'], C2H5O: [-13.6, 4.0, '2005Rus/Bog:573'], PhO: [54.0, 6.0, 'webbook'],
  H2: [0, 0, 'CODATA'], CH4: [-74.6, 0.3, 'Gurvich'], C2H6: [-84.0, 0.4, 'Gurvich'], C3H8: [-104.7, 0.5, 'TRC'], iC4H10: [-135.0, 0.6, 'TRC'], C3H6: [19.7, 1.1, 'TRC'], PhMe: [50.0, 0.63, 'webbook'],
  C2H4: [52.4, 0.5, 'Gurvich'], C2H2: [227.4, 0.8, 'Gurvich'], CH3Cl: [-81.87, 0.6, 'Gurvich'], CH3Br: [-36.4, 0.5, 'Gurvich'], CH3I: [15.5, 0.8, '2005Rus/Bog:573'],
  CH3OH: [-201.0, 0.6, 'Gurvich'], CH3NH2: [-22.5, null, 'TRC'], HF: [-273.3, 0.7, 'CODATA'], HCl: [-92.31, 0.1, 'CODATA'], HBr: [-36.29, 0.16, 'CODATA'], HI: [26.5, 0.1, 'CODATA'],
  H2O: [-241.81, 0.03, '2006Rus/Pin:6592'], C2H5OH: [-234.8, 0.5, 'Gurvich'], PhOH: [-96.36, 0.59, 'webbook'], Cl2: [0, 0, 'CODATA'], Br2: [30.91, 0.11, 'CODATA'], H2O2: [-135.77, 0.17, '2006Rus/Pin:6592'],
};

export type BondClass = 'ch' | 'cc' | 'cx' | 'oh' | 'hx' | 'other';
export const BOND_CLASSES: Record<BondClass, string> = { ch: 'C–H 键', cc: 'C–C 键', cx: 'C–X 键', oh: 'O–H 键', hx: 'H–H 与 H–X 键', other: 'X–X 与 O–O 键' };
/** [class, bond, molecule, fragment, fragment, name of the molecule] */
export const BDE: [BondClass, string, string, string, string, string][] = [
  ['ch', 'CH₃–H', 'CH4', 'CH3', 'H', '甲烷'], ['ch', 'C₂H₅–H', 'C2H6', 'C2H5', 'H', '乙烷（伯 C–H）'], ['ch', '(CH₃)₂CH–H', 'C3H8', 'iC3H7', 'H', '丙烷（仲 C–H）'], ['ch', '(CH₃)₃C–H', 'iC4H10', 'tC4H9', 'H', '异丁烷（叔 C–H）'],
  ['ch', 'C₆H₅CH₂–H', 'PhMe', 'Bn', 'H', '甲苯（苄位）'], ['ch', 'CH₂=CH–H', 'C2H4', 'C2H3', 'H', '乙烯'], ['ch', 'HC≡C–H', 'C2H2', 'C2H', 'H', '乙炔'],
  ['cc', 'CH₃–CH₃', 'C2H6', 'CH3', 'CH3', '乙烷'], ['cc', 'CH₃–C₂H₅', 'C3H8', 'CH3', 'C2H5', '丙烷'], ['cc', 'CH₃–CH(CH₃)₂', 'iC4H10', 'CH3', 'iC3H7', '异丁烷'], ['cc', 'CH₃–CH=CH₂', 'C3H6', 'CH3', 'C2H3', '丙烯'],
  ['cx', 'CH₃–Cl', 'CH3Cl', 'CH3', 'Cl', '氯甲烷'], ['cx', 'CH₃–Br', 'CH3Br', 'CH3', 'Br', '溴甲烷'], ['cx', 'CH₃–I', 'CH3I', 'CH3', 'I', '碘甲烷'], ['cx', 'CH₃–OH', 'CH3OH', 'CH3', 'OH', '甲醇'], ['cx', 'C₂H₅–OH', 'C2H5OH', 'C2H5', 'OH', '乙醇'], ['cx', 'CH₃–NH₂', 'CH3NH2', 'CH3', 'NH2', '甲胺'],
  ['oh', 'HO–H', 'H2O', 'OH', 'H', '水'], ['oh', 'CH₃O–H', 'CH3OH', 'CH3O', 'H', '甲醇'], ['oh', 'C₂H₅O–H', 'C2H5OH', 'C2H5O', 'H', '乙醇'], ['oh', 'C₆H₅O–H', 'PhOH', 'PhO', 'H', '苯酚'],
  ['hx', 'H–H', 'H2', 'H', 'H', '氢'], ['hx', 'H–F', 'HF', 'H', 'F', '氟化氢'], ['hx', 'H–Cl', 'HCl', 'H', 'Cl', '氯化氢'], ['hx', 'H–Br', 'HBr', 'H', 'Br', '溴化氢'], ['hx', 'H–I', 'HI', 'H', 'I', '碘化氢'],
  ['other', 'Cl–Cl', 'Cl2', 'Cl', 'Cl', '氯'], ['other', 'Br–Br', 'Br2', 'Br', 'Br', '溴（气态）'], ['other', 'HO–OH', 'H2O2', 'OH', 'OH', '过氧化氢'],
];

export type LengthClass = 'cc' | 'ch' | 'co' | 'cn' | 'cx' | 'xh';
export const LENGTH_CLASSES: Record<LengthClass, string> = { cc: '碳碳键', ch: 'C–H 键', co: '碳氧键', cn: '碳氮键', cx: '碳与卤素、S、Si', xh: 'O–H、N–H、S–H' };
/** [class, bond, kind, molecule (zh), molecule (en), length in Å, reference code of CCCBDB, type of structure if stated] */
export const LENGTHS: [LengthClass, string, string, string, string, number, string, string?][] = [
  ['cc', 'C–C', 'sp³–sp³', '乙烷', 'ethane', 1.536, '1966Herzberg'], ['cc', 'C–C', 'sp³–sp²（C=O）', '丙酮', 'acetone', 1.52, '1998Kuc'], ['cc', 'C–C', 'sp²–sp²', '1,3-丁二烯', '1,3-butadiene', 1.476, '1966Herzberg'], ['cc', 'C–C', 'sp³–sp', '丙炔', 'propyne', 1.46, '1973Dun/McK:232'],
  ['cc', 'C–C', '芳环', '苯', 'benzene', 1.397, '1966Herzberg'], ['cc', 'C=C', '双键', '乙烯', 'ethylene', 1.339, '1966Herzberg'], ['cc', 'C=C', '共轭双键', '1,3-丁二烯', '1,3-butadiene', 1.337, '1966Herzberg'], ['cc', 'C≡C', '三键', '乙炔', 'acetylene', 1.203, '1998Kuc', 'rm'],
  ['ch', 'C–H', 'sp³', '甲烷', 'methane', 1.087, '1979Hir:213', 're'], ['ch', 'C–H', 'sp²', '乙烯', 'ethylene', 1.086, '1966Herzberg'], ['ch', 'C–H', '芳环', '苯', 'benzene', 1.084, '1966Herzberg'], ['ch', 'C–H', 'sp', '乙炔', 'acetylene', 1.063, '1998Kuc', 'rm'],
  ['co', 'C–O', '醇', '甲醇', 'methanol', 1.427, '1955Ven/Gor:1200'], ['co', 'C–O', '酯，烷氧一侧', '甲酸甲酯', 'methyl formate', 1.437, '1976Hellwege(II/7)'], ['co', 'C–O', '羧酸', '甲酸', 'formic acid', 1.343, '1966Herzberg'], ['co', 'C–O', '酯，酰基一侧', '甲酸甲酯', 'methyl formate', 1.334, '1976Hellwege(II/7)'],
  ['co', 'C=O', '酮', '丙酮', 'acetone', 1.214, '1998Kuc'], ['co', 'C=O', '酰胺', '甲酰胺', 'formamide', 1.21, '1974Hir/Sug:251'], ['co', 'C=O', '醛', '甲醛', 'formaldehyde', 1.205, 'Gurvich'], ['co', 'C=O', '羧酸', '甲酸', 'formic acid', 1.202, '1966Herzberg'],
  ['cn', 'C–N', '胺', '甲胺', 'methylamine', 1.471, '1998Kuc', 'r0'], ['cn', 'C–N', '酰胺', '甲酰胺', 'formamide', 1.35, '1974Hir/Sug:251'], ['cn', 'C=N', '亚胺', '甲亚胺', 'methanimine', 1.273, '1979Har/Lau:619'], ['cn', 'C≡N', '腈', '乙腈', 'acetonitrile', 1.157, '1966Herzberg'],
  ['cx', 'C–F', '', '氟甲烷', 'fluoromethane', 1.383, '1999Dem/Bre:129'], ['cx', 'C–Cl', '', '氯甲烷', 'chloromethane', 1.785, '1973Dun/McK:232'], ['cx', 'C–Br', '', '溴甲烷', 'bromomethane', 1.934, '1998Kuc', 're'], ['cx', 'C–I', '', '碘甲烷', 'iodomethane', 2.136, '1998Kuc', 'rs'],
  ['cx', 'C–S', '', '甲硫醇', 'methanethiol', 1.818, '1966Herzberg'], ['cx', 'C–Si', '', '甲基硅烷', 'methylsilane', 1.869, '1998Kuc'],
  ['xh', 'O–H', '', '水', 'water', 0.958, '1979Hoy/Bun:1', 're'], ['xh', 'N–H', '', '氨', 'ammonia', 1.012, '1966Herzberg'], ['xh', 'S–H', '', '甲硫醇', 'methanethiol', 1.329, '1966Herzberg'],
];
