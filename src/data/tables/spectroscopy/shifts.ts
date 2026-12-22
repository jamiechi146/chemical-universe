// T07 and T08: measured 1H and 13C chemical shifts of simple compounds in CDCl3. Values as printed in tables S1 and
// S2 of the source; the grouping by chemical environment is ours.
export type ShiftClass = 'alkyl' | 'alpha' | 'hetero' | 'vinyl' | 'aryl' | 'carbonyl' | 'exch' | 'nitrile';
export const H_CLASSES: Partial<Record<ShiftClass, string>> = { alkyl: '烷基 C–H', alpha: '与 C=O、C≡N、C=C 或芳环相邻', hetero: '与 N、O、卤素相连的 C–H', vinyl: '烯氢', aryl: '芳氢与杂芳氢', carbonyl: '醛基与甲酰基 H', exch: 'O–H 与 N–H（随浓度变化）' };
export const C_CLASSES: Partial<Record<ShiftClass, string>> = { alkyl: '烷基碳', alpha: '与 C=O、C≡N、C=C 或芳环相邻', hetero: '与 N、O、卤素相连的碳', vinyl: '烯碳', aryl: '芳碳与杂芳碳', nitrile: '腈碳', carbonyl: '羰基碳' };

export interface Shift {
  zh: string;
  en: string;
  /** which atoms of the compound */
  at: string;
  /** ppm; a pair is a multiplet range */
  d: number | [number, number];
  /** multiplicity as printed (1H only) */
  m?: string;
  cls: ShiftClass;
}
const S = (cls: ShiftClass, zh: string, en: string, at: string, d: number | [number, number], m?: string): Shift => ({ cls, zh, en, at, d, m });

export const H_SHIFTS: Shift[] = [
  S('alkyl', '甲烷', 'methane', 'CH₄', 0.22, 's'),
  S('alkyl', '乙烷', 'ethane', 'CH₃', 0.87, 's'),
  S('alkyl', '丙烷', 'propane', 'CH₃', 0.9, 't'),
  S('alkyl', '丙烷', 'propane', 'CH₂', 1.32, 'sept'),
  S('alkyl', '环己烷', 'cyclohexane', 'CH₂', 1.43, 's'),
  S('alkyl', '乙醚', 'diethyl ether', 'CH₃', 1.21, 't'),
  S('alkyl', '乙醇', 'ethanol', 'CH₃', 1.25, 't'),
  S('alkyl', '2-丙醇', '2-propanol', 'CH₃', 1.22, 'd'),
  S('alkyl', '叔丁醇', 'tert-butyl alcohol', 'CH₃', 1.28, 's'),
  S('alpha', '丙烯', 'propylene', 'CH₃（烯丙位）', 1.73, 'dt'),
  S('alpha', '乙酸乙酯', 'ethyl acetate', 'CH₃C=O', 2.05, 's'),
  S('alpha', '乙酸', 'acetic acid', 'CH₃', 2.1, 's'),
  S('alpha', '乙腈', 'acetonitrile', 'CH₃', 2.1, 's'),
  S('alpha', '丙酮', 'acetone', 'CH₃', 2.17, 's'),
  S('alpha', '甲苯', 'toluene', 'CH₃（苄位）', 2.36, 's'),
  S('alpha', '丁酮', 'ethyl methyl ketone', 'CH₂C=O', 2.46, 'q'),
  S('alpha', '丙二酸二甲酯', 'dimethyl malonate', 'CH₂', 3.4, 's'),
  S('hetero', '三乙胺', 'triethylamine', 'NCH₂', 2.53, 'q'),
  S('hetero', '吡咯烷', 'pyrrolidine', 'NCH₂', 2.87, 'm'),
  S('hetero', '乙醚', 'diethyl ether', 'OCH₂', 3.48, 'q'),
  S('hetero', '甲醇', 'methanol', 'CH₃', 3.49, 's'),
  S('hetero', '乙醇', 'ethanol', 'OCH₂', 3.72, 'q'),
  S('hetero', '1,2-二氯乙烷', '1,2-dichloroethane', 'ClCH₂', 3.73, 's'),
  S('hetero', '四氢呋喃', 'tetrahydrofuran', 'OCH₂', 3.76, 'm'),
  S('hetero', '2-丙醇', '2-propanol', 'OCH', 4.04, 'sept'),
  S('hetero', '乙酸乙酯', 'ethyl acetate', 'OCH₂', 4.12, 'q'),
  S('hetero', '硝基甲烷', 'nitromethane', 'CH₃NO₂', 4.33, 's'),
  S('hetero', '二氯甲烷', 'dichloromethane', 'CH₂Cl₂', 5.3, 's'),
  S('hetero', '氯仿', 'chloroform', 'CHCl₃', 7.26, 's'),
  S('vinyl', '丙烯', 'propylene', '=CH₂（一个 H）', 4.94, 'dm'),
  S('vinyl', '丙烯', 'propylene', '=CH₂（另一个 H）', 5.03, 'dm'),
  S('vinyl', '乙烯', 'ethylene', '=CH₂', 5.4, 's'),
  S('vinyl', '丙烯', 'propylene', '=CH–', 5.83, 'm'),
  S('aryl', '吡咯', 'pyrrole', 'H-3、H-4', 6.26, 'm'),
  S('aryl', '呋喃', 'furan', 'H-3、H-4', 6.4, 'dd'),
  S('aryl', '吡咯', 'pyrrole', 'H-2、H-5', 6.83, 'm'),
  S('aryl', '甲苯', 'toluene', '邻、对位 H', 7.17, 'm'),
  S('aryl', '甲苯', 'toluene', '间位 H', 7.25, 'm'),
  S('aryl', '吡啶', 'pyridine', 'H-3、H-5', 7.29, 'm'),
  S('aryl', '苯', 'benzene', 'CH', 7.36, 's'),
  S('aryl', '呋喃', 'furan', 'H-2、H-5', 7.45, 'dd'),
  S('aryl', '吡啶', 'pyridine', 'H-4', 7.68, 'm'),
  S('aryl', '苯甲醛', 'benzaldehyde', '邻位 H', [7.88, 7.91], 'm'),
  S('aryl', '吡啶', 'pyridine', 'H-2、H-6', 8.62, 'm'),
  S('carbonyl', 'N,N-二甲基甲酰胺', 'dimethylformamide', 'HC(=O)N', 8.02, 's'),
  S('carbonyl', '苯甲醛', 'benzaldehyde', 'CHO', 10.03, 's'),
  S('exch', '甲醇', 'methanol', 'OH', 1.09, 's'),
  S('exch', '乙醇', 'ethanol', 'OH', 1.32, 's'),
  S('exch', '水', 'water', 'H₂O', 1.56, 's'),
  S('exch', '吡咯', 'pyrrole', 'NH', 8.4, 'br t'),
];

export const C_SHIFTS: Shift[] = [
  S('alkyl', '甲烷', 'methane', 'CH₄', -4.63),
  S('alkyl', '乙烷', 'ethane', 'CH₃', 6.89),
  S('alkyl', '乙酸乙酯', 'ethyl acetate', 'OCH₂CH₃', 14.19),
  S('alkyl', '乙醚', 'diethyl ether', 'CH₃', 15.2),
  S('alkyl', '乙醇', 'ethanol', 'CH₃', 18.41),
  S('alkyl', '2-丙醇', '2-propanol', 'CH₃', 25.14),
  S('alkyl', '环己烷', 'cyclohexane', 'CH₂', 26.94),
  S('alkyl', '叔丁醇', 'tert-butyl alcohol', 'CH₃', 31.25),
  S('alpha', '乙腈', 'acetonitrile', 'CH₃', 1.89),
  S('alpha', '丙烯', 'propylene', 'CH₃（烯丙位）', 19.5),
  S('alpha', '乙酸', 'acetic acid', 'CH₃', 20.81),
  S('alpha', '甲苯', 'toluene', 'CH₃（苄位）', 21.46),
  S('alpha', '丙酮', 'acetone', 'CH₃', 30.92),
  S('alpha', '丙二酸二甲酯', 'dimethyl malonate', 'CH₂', 41.11),
  S('alpha', '环己酮', 'cyclohexanone', 'C-2、C-6', 41.97),
  S('hetero', '1,2-二氯乙烷', '1,2-dichloroethane', 'ClCH₂', 43.5),
  S('hetero', '三乙胺', 'triethylamine', 'NCH₂', 46.25),
  S('hetero', '吡咯烷', 'pyrrolidine', 'NCH₂', 46.93),
  S('hetero', '甲醇', 'methanol', 'CH₃', 50.41),
  S('hetero', '二氯甲烷', 'dichloromethane', 'CH₂Cl₂', 53.52),
  S('hetero', '乙醇', 'ethanol', 'OCH₂', 58.28),
  S('hetero', '乙酸乙酯', 'ethyl acetate', 'OCH₂', 60.49),
  S('hetero', '硝基甲烷', 'nitromethane', 'CH₃NO₂', 62.5),
  S('hetero', '2-丙醇', '2-propanol', 'OCH', 64.5),
  S('hetero', '乙醚', 'diethyl ether', 'OCH₂', 65.91),
  S('hetero', '四氢呋喃', 'tetrahydrofuran', 'OCH₂', 67.97),
  S('hetero', '叔丁醇', 'tert-butyl alcohol', 'C–O', 69.15),
  S('hetero', '氯仿', 'chloroform', 'CHCl₃', 77.36),
  S('vinyl', '丙烯', 'propylene', '=CH₂', 115.74),
  S('vinyl', '乙烯', 'ethylene', '=CH₂', 123.13),
  S('vinyl', '丙烯', 'propylene', '=CH–', 133.91),
  S('aryl', '吡咯', 'pyrrole', 'C-3、C-4', 107.98),
  S('aryl', '呋喃', 'furan', 'C-3、C-4', 109.57),
  S('aryl', '吡咯', 'pyrrole', 'C-2、C-5', 117.77),
  S('aryl', '吡啶', 'pyridine', 'C-3、C-5', 123.75),
  S('aryl', '苯', 'benzene', 'CH', 128.37),
  S('aryl', '吡啶', 'pyridine', 'C-4', 135.96),
  S('aryl', '甲苯', 'toluene', 'C-1（季碳）', 137.89),
  S('aryl', '呋喃', 'furan', 'C-2、C-5', 142.71),
  S('aryl', '吡啶', 'pyridine', 'C-2、C-6', 149.9),
  S('nitrile', '乙腈', 'acetonitrile', 'C≡N', 116.43),
  S('carbonyl', '碳酸二甲酯', 'dimethyl carbonate', 'C=O', 156.45),
  S('carbonyl', 'N,N-二甲基甲酰胺', 'dimethylformamide', 'C=O（酰胺）', 162.62),
  S('carbonyl', '乙酸乙酯', 'ethyl acetate', 'C=O（酯）', 171.36),
  S('carbonyl', '乙酸', 'acetic acid', 'C=O（羧酸）', 175.99),
  S('carbonyl', '苯甲醛', 'benzaldehyde', 'C=O（醛）', 192.67),
  S('carbonyl', '丙酮', 'acetone', 'C=O（酮）', 207.07),
  S('carbonyl', '环己酮', 'cyclohexanone', 'C=O（酮）', 212.57),
];
