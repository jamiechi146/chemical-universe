// T09 coupling constants (Duke University NMR Center), T10 infrared bands and T11 mass-spectrometric fragments
// (W. Reusch, Virtual Textbook of Organic Chemistry). Ranges as given by the sources.
export type JClass = 'HH' | 'CH' | 'F';
export const J_CLASSES: Record<JClass, string> = { HH: 'H–H 偶合', CH: 'C–H 一键偶合', F: '含 F 的偶合' };
export interface Coupling { cls: JClass; zh: string; path: string; type: string; j: [number, number] }
const J = (cls: JClass, zh: string, path: string, type: string, lo: number, hi = lo): Coupling => ({ cls, zh, path, type, j: [lo, hi] });
export const COUPLINGS: Coupling[] = [
  J('HH', '饱和碳上的同碳 H', 'H–C–H', '²J', -15, -10),
  J('HH', '饱和链上的邻位 H', 'H–C–C–H', '³J', 6, 8),
  J('HH', '醛基 H 与 α-H', 'H–C–CH=O', '³J', 2, 3),
  J('HH', '端烯的同碳 H', '=CH₂', '²J', 0, 3),
  J('HH', '烯，顺式', 'H–C=C–H（cis）', '³J', 6, 12),
  J('HH', '烯，反式', 'H–C=C–H（trans）', '³J', 12, 18),
  J('HH', '芳环，邻位', 'H–C–C–H', '³J', 6, 10),
  J('HH', '芳环，间位', 'H–C–C–C–H', '⁴J', 1, 3),
  J('CH', '烷基', 'sp³ C–H', '¹J', 125, 135),
  J('CH', '连 N、O、S 的碳', 'XC–H', '¹J', 135, 155),
  J('CH', '烯', '=C–H', '¹J', 155, 170),
  J('CH', '芳环', '芳 C–H', '¹J', 155, 165),
  J('CH', '炔', '≡C–H', '¹J', 240, 250),
  J('F', 'C–F 一键', 'C–F', '¹J', 160),
  J('F', 'C–F 二键', 'C–C–F', '²J', 20, 50),
  J('F', 'C–F 三键', 'C–C–C–F', '³J', 5),
  J('F', 'H–F 二键', 'H–C–F', '²J', 40, 60),
  J('F', 'H–F 三键', 'H–C–C–F', '³J', 2, 15),
];

export type IrClass = 'xh' | 'triple' | 'co' | 'cc' | 'low';
export const IR_CLASSES: Record<IrClass, string> = { xh: 'O–H、N–H、C–H 伸缩', triple: '三键与累积双键', co: 'C=O 伸缩', cc: 'C=C 与芳环', low: '单键伸缩、弯曲与其他' };
/** str strong, med medium, wk weak, var variable */
export type Intensity = 'str' | 'med' | 'wk' | 'var' | 'med-str' | 'med-wk';
export interface Band { cls: IrClass; zh: string; vib: string; at: [number, number][]; int: Intensity; note?: string }
const B = (cls: IrClass, zh: string, vib: string, at: [number, number][], int: Intensity, note?: string): Band => ({ cls, zh, vib, at, int, note });
export const IR_BANDS: Band[] = [
  B('xh', '醇、酚（游离）', 'O–H 伸缩', [[3580, 3650]], 'var', '通常尖锐'),
  B('xh', '醇、酚（氢键）', 'O–H 伸缩', [[3200, 3550]], 'str', '通常宽'),
  B('xh', '羧酸', 'O–H 伸缩', [[2500, 3300]], 'str', '很宽，与 C–H 重叠'),
  B('xh', '伯胺', 'N–H 伸缩', [[3400, 3500]], 'wk', '稀溶液，两个峰'),
  B('xh', '仲胺', 'N–H 伸缩', [[3300, 3400]], 'wk', '稀溶液，一个峰'),
  B('xh', '末端炔', '≡C–H 伸缩', [[3300, 3300]], 'str', '通常尖锐'),
  B('xh', '烯', '=C–H 伸缩', [[3020, 3100]], 'med', '通常尖锐'),
  B('xh', '芳环', '芳 C–H 伸缩', [[3030, 3030]], 'var', '可能有几个峰'),
  B('xh', '烷基', 'C–H 伸缩', [[2850, 3000]], 'str', '两到三个峰'),
  B('xh', '醛', 'C–H 伸缩', [[2690, 2840]], 'med', '两个峰'),
  B('xh', '硫醇', 'S–H 伸缩', [[2550, 2600]], 'wk', '尖锐'),
  B('triple', '腈', 'C≡N 伸缩', [[2240, 2260]], 'med', '尖锐'),
  B('triple', '炔', 'C≡C 伸缩', [[2100, 2250]], 'var', '对称的炔很弱'),
  B('triple', '异氰酸酯、叠氮、烯酮等', '累积双键的反对称伸缩', [[2100, 2270]], 'med'),
  B('co', '酰氯', 'C=O 伸缩', [[1785, 1815]], 'str'),
  B('co', '酸酐', 'C=O 伸缩', [[1750, 1750], [1820, 1820]], 'str', '两个峰'),
  B('co', '环丁酮', 'C=O 伸缩', [[1780, 1780]], 'str', '环越小，频率越高'),
  B('co', '环戊酮', 'C=O 伸缩', [[1745, 1745]], 'str'),
  B('co', '酯', 'C=O 伸缩', [[1735, 1750]], 'str'),
  B('co', '醛（饱和）', 'C=O 伸缩', [[1720, 1740]], 'str'),
  B('co', '酮（饱和）', 'C=O 伸缩', [[1710, 1720]], 'str'),
  B('co', '羧酸', 'C=O 伸缩', [[1705, 1720]], 'str', '氢键缔合的二聚体'),
  B('co', '芳酮', 'C=O 伸缩', [[1690, 1690]], 'str', '共轭使频率降低'),
  B('co', 'α,β-不饱和醛酮', 'C=O 伸缩', [[1675, 1675]], 'str', '共轭使频率降低'),
  B('co', '酰胺', 'C=O 伸缩（酰胺 I 带）', [[1630, 1695]], 'str'),
  B('cc', '烯', 'C=C 伸缩', [[1630, 1680]], 'var', '对称的烯很弱'),
  B('cc', '芳环', '环骨架伸缩', [[1500, 1500], [1600, 1600]], 'med-wk', '两个峰，共轭时三个'),
  B('low', '伯胺', 'NH₂ 剪式弯曲', [[1550, 1650]], 'med-str'),
  B('low', '硝基', 'N=O 伸缩', [[1510, 1550], [1320, 1380]], 'str', '反对称与对称'),
  B('low', '烷基 CH₃', 'C–H 弯曲', [[1370, 1390]], 'med'),
  B('low', '砜', 'S=O 伸缩', [[1300, 1350], [1120, 1160]], 'str', '反对称与对称'),
  B('low', '亚砜', 'S=O 伸缩', [[1030, 1060]], 'str'),
  B('low', '酯', 'C–O 伸缩', [[1000, 1300]], 'str', '两个峰'),
  B('low', '醇、酚', 'C–O 伸缩', [[970, 1250]], 'str'),
  B('low', '烯', '=C–H 面外弯曲', [[880, 995]], 'str'),
  B('low', '芳环', 'C–H 弯曲与环变形', [[690, 900]], 'med-str'),
];

export interface Fragment { kind: 'ion' | 'loss'; m: number; f: string[]; note?: string }
const F = (kind: 'ion' | 'loss', m: number, f: string, note?: string): Fragment => ({ kind, m, f: f.split(' '), note });
/** formulas are checked against the nominal mass by scripts/validate.ts */
export const FRAGMENTS: Fragment[] = [
  F('ion', 15, 'CH3'), F('ion', 18, 'H2O'), F('ion', 26, 'C2H2 CN'), F('ion', 27, 'C2H3'), F('ion', 28, 'C2H4 CO'), F('ion', 29, 'C2H5 CHO'),
  F('ion', 30, 'CH4N', 'CH₂=NH₂⁺，伯胺的 α 断裂'), F('ion', 31, 'CH3O', 'CH₂=OH⁺，伯醇的 α 断裂'), F('ion', 35, 'Cl', '同位素 ³⁷Cl 在 37'), F('ion', 39, 'C3H3'),
  F('ion', 41, 'C3H5 C2H3N', 'C₃H₅⁺ 为烯丙基正离子'), F('ion', 42, 'C3H6 C2H2O C2H4N'), F('ion', 43, 'C3H7 C2H3O', '丙基或乙酰基正离子'), F('ion', 44, 'C2H4O'), F('ion', 46, 'NO2'),
  F('ion', 56, 'C4H8'), F('ion', 57, 'C4H9', '丁基正离子'), F('ion', 60, 'C2H4O2', '羧酸的 McLafferty 重排'), F('ion', 79, 'Br', '同位素 ⁸¹Br 在 81'), F('ion', 91, 'C7H7', '苄基或䓬鎓离子'), F('ion', 127, 'I'),
  F('loss', 1, 'H'), F('loss', 15, 'CH3'), F('loss', 17, 'HO'), F('loss', 18, 'H2O', '醇常见'), F('loss', 20, 'HF'), F('loss', 27, 'C2H3 HCN'), F('loss', 28, 'C2H4 CO'), F('loss', 30, 'CH2O'), F('loss', 31, 'CH3O', '甲酯常见'),
  F('loss', 32, 'CH4O S'), F('loss', 35, 'Cl'), F('loss', 36, 'HCl'), F('loss', 42, 'C3H6 C2H2O C2H4N'), F('loss', 43, 'C3H7 C2H3O'), F('loss', 44, 'CO2 CH2NO'), F('loss', 45, 'C2H5O', '乙酯常见'),
  F('loss', 57, 'C4H9'), F('loss', 59, 'C2H3O2'), F('loss', 60, 'C2H4O2'), F('loss', 64, 'SO2'), F('loss', 79, 'Br'), F('loss', 80, 'HBr'), F('loss', 127, 'I'), F('loss', 128, 'HI'),
];
