// T14 Hammett substituent constants and T15 A values.
/** [substituent, name, sigma meta, sigma para, sigma para plus (null = no data), source] ; parentheses in the source are kept as "approx" */
export const SIGMA: [string, string, number, number, number | null, 'lmu' | 'wired', boolean?][] = [
  ['N(CH₃)₂', '二甲氨基', -0.16, -0.83, -1.7, 'lmu', true], ['NH₂', '氨基', -0.16, -0.66, -1.3, 'lmu', true], ['OH', '羟基', 0.12, -0.37, -0.92, 'lmu', true], ['OCH₃', '甲氧基', 0.12, -0.27, -0.78, 'lmu'], ['CH₃', '甲基', -0.07, -0.17, -0.31, 'lmu'],
  ['H', '氢', 0, 0, 0, 'lmu'], ['F', '氟', 0.34, 0.06, -0.07, 'lmu'], ['I', '碘', 0.35, 0.18, 0.14, 'lmu'], ['Cl', '氯', 0.37, 0.23, 0.11, 'lmu'], ['Br', '溴', 0.39, 0.23, 0.15, 'lmu'], ['CN', '氰基', 0.56, 0.66, 0.66, 'lmu'], ['NO₂', '硝基', 0.71, 0.78, 0.79, 'lmu'],
  ['C(CH₃)₃', '叔丁基', -0.1, -0.2, null, 'wired'], ['C₂H₅', '乙基', -0.07, -0.15, null, 'wired'], ['NHCOCH₃', '乙酰氨基', 0.07, -0.15, null, 'wired'], ['C₆H₅', '苯基', 0.06, -0.01, null, 'wired'], ['SCH₃', '甲硫基', 0.15, 0, null, 'wired'],
  ['CHO', '甲酰基', 0.35, 0.42, null, 'wired'], ['COCH₃', '乙酰基', 0.38, 0.5, null, 'wired'], ['CO₂H', '羧基', 0.37, 0.45, null, 'wired'], ['CF₃', '三氟甲基', 0.43, 0.54, null, 'wired'],
];

export type AClass = 'c' | 'hal' | 'o' | 'n' | 's';
export const A_CLASSES: Record<AClass, string> = { c: '含碳取代基', hal: '卤素', o: '含氧取代基', n: '含氮取代基', s: '含硫取代基' };
/** [class, substituent, name, A value in kcal/mol (a pair is a range), remark]; ">" marks a lower limit */
export const A_VALUES: [AClass, string, string, number | [number, number], string?][] = [
  ['c', 'CH₃', '甲基', 1.8], ['c', 'C₂H₅', '乙基', 2.0], ['c', 'CH(CH₃)₂', '异丙基', 2.2], ['c', 'c-C₆H₁₁', '环己基', 2.2], ['c', 'C(CH₃)₃', '叔丁基', 4.5, '>'], ['c', 'C₆H₅', '苯基', 3.0], ['c', 'C≡CH', '乙炔基', 0.2], ['c', 'CN', '氰基', 0.2], ['c', 'CO₂H', '羧基', 1.2], ['c', 'CO₂CH₃', '甲氧羰基', 1.1],
  ['hal', 'F', '氟', 0.24], ['hal', 'Cl', '氯', 0.4], ['hal', 'Br', '溴', [0.2, 0.7]], ['hal', 'I', '碘', 0.4],
  ['o', 'OH', '羟基', 0.6, '在能形成氢键的溶剂中为 0.9'], ['o', 'OCH₃', '甲氧基', 0.7], ['o', 'OC₂H₅', '乙氧基', 0.9], ['o', 'OCOCH₃', '乙酰氧基', 0.7],
  ['n', 'NH₂', '氨基', 1.2, '在能形成氢键的溶剂中为 1.8'], ['n', 'N(CH₃)₂', '二甲氨基', 2.1], ['n', 'NO₂', '硝基', 1.0], ['n', 'N₃', '叠氮基', 0.5],
  ['s', 'SH', '巯基', 1.2], ['s', 'SCH₃', '甲硫基', 1.0], ['s', 'SC₆H₅', '苯硫基', 1.2],
];
