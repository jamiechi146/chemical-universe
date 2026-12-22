// The physical constants shown in table T03 (content list docs/data/tables-organic.md): CODATA quantity name,
// symbol and names. Values are read from the CODATA listing by scripts/fetch-tables.ts.
export type ConstGroup = 'basic' | 'particle' | 'chem' | 'atomic';
export const CONST_GROUPS: Record<ConstGroup, string> = { basic: '基本常数', particle: '粒子', chem: '化学常用', atomic: '原子尺度' };

/** [id, CODATA name, symbol (HTML), Chinese name, group] */
export const CONST_PICKS: [string, string, string, string, ConstGroup][] = [
  ['c', 'speed of light in vacuum', '<i>c</i>', '真空光速', 'basic'],
  ['h', 'Planck constant', '<i>h</i>', 'Planck 常数', 'basic'],
  ['hbar', 'reduced Planck constant', '<i>ħ</i>', '约化 Planck 常数', 'basic'],
  ['e', 'elementary charge', '<i>e</i>', '元电荷', 'basic'],
  ['k', 'Boltzmann constant', '<i>k</i>', 'Boltzmann 常数', 'basic'],
  ['NA', 'Avogadro constant', '<i>N</i><sub>A</sub>', 'Avogadro 常数', 'basic'],
  ['alpha', 'fine-structure constant', '<i>α</i>', '精细结构常数', 'basic'],
  ['eps0', 'vacuum electric permittivity', '<i>ε</i><sub>0</sub>', '真空介电常数', 'basic'],
  ['mu0', 'vacuum mag. permeability', '<i>μ</i><sub>0</sub>', '真空磁导率', 'basic'],
  ['me', 'electron mass', '<i>m</i><sub>e</sub>', '电子质量', 'particle'],
  ['mp', 'proton mass', '<i>m</i><sub>p</sub>', '质子质量', 'particle'],
  ['mn', 'neutron mass', '<i>m</i><sub>n</sub>', '中子质量', 'particle'],
  ['mu', 'atomic mass constant', '<i>m</i><sub>u</sub>', '原子质量常数', 'particle'],
  ['ge', 'electron g factor', '<i>g</i><sub>e</sub>', '电子 g 因子', 'particle'],
  ['gammap', 'proton gyromag. ratio', '<i>γ</i><sub>p</sub>', '质子旋磁比', 'particle'],
  ['R', 'molar gas constant', '<i>R</i>', '摩尔气体常数', 'chem'],
  ['F', 'Faraday constant', '<i>F</i>', 'Faraday 常数', 'chem'],
  ['Vm100', 'molar volume of ideal gas (273.15 K, 100 kPa)', '<i>V</i><sub>m</sub>', '理想气体摩尔体积（273.15 K，100 kPa）', 'chem'],
  ['Vm101', 'molar volume of ideal gas (273.15 K, 101.325 kPa)', '<i>V</i><sub>m</sub>', '理想气体摩尔体积（273.15 K，101.325 kPa）', 'chem'],
  ['p0', 'standard-state pressure', '<i>p</i>°', '标准压力', 'chem'],
  ['atm', 'standard atmosphere', 'atm', '标准大气压', 'chem'],
  ['sigma', 'Stefan-Boltzmann constant', '<i>σ</i>', 'Stefan–Boltzmann 常数', 'chem'],
  ['a0', 'Bohr radius', '<i>a</i><sub>0</sub>', 'Bohr 半径', 'atomic'],
  ['Eh', 'Hartree energy', '<i>E</i><sub>h</sub>', 'Hartree 能量', 'atomic'],
  ['Rinf', 'Rydberg constant', '<i>R</i><sub>∞</sub>', 'Rydberg 常数', 'atomic'],
  ['muB', 'Bohr magneton', '<i>μ</i><sub>B</sub>', 'Bohr 磁子', 'atomic'],
  ['muN', 'nuclear magneton', '<i>μ</i><sub>N</sub>', '核磁子', 'atomic'],
  ['eV', 'electron volt', 'eV', '电子伏特', 'atomic'],
];
