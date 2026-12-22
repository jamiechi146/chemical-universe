// Unit conversion (table T04). Every factor is computed from SI definitions and the CODATA constants; none is typed
// in as a number from a table. A unit is given by its conversion to and from the base unit of its group.
import { CONSTANTS } from '../data/tables/constants/constants.generated.ts';
import type { ConstantRow } from '../data/tables/types.ts';

/** numeric value of a printed constant ("8.314 462 618..." × 10^exp) */
export const numeric = (r: ConstantRow) => +(r.v.replace(/\.\.\.$/, '').replace(/ /g, '') + `e${r.exp}`);
export const K = Object.fromEntries(CONSTANTS.map((r) => [r.id, numeric(r)])) as Record<string, number>;

export interface Unit {
  id: string;
  /** symbol (HTML) */
  label: string;
  name: string;
  to: (x: number) => number;
  from: (b: number) => number;
}
export interface UnitGroup {
  id: string;
  zh: string;
  en: string;
  /** what the conversion rests on (content) */
  note: string;
  /** value shown first, in the first unit */
  start: number;
  units: Unit[];
}
/** proportional unit: 1 unit = f base units */
const U = (id: string, label: string, name: string, f: number): Unit => ({ id, label, name, to: (x) => x * f, from: (b) => b / f });

const perMol = 1 / K.NA;
export const UNIT_GROUPS: UnitGroup[] = [
  {
    id: 'energy', zh: '能量', en: 'Energy', start: 100,
    note: '前两个是每摩尔的能量，其余是每个粒子的能量，两者用 Avogadro 常数换算；cm⁻¹、Hz、K 是对应的波数、频率和温度，按 E = hcν̃、E = hν、E = kT 换算。1 cal = 4.184 J（热化学卡）。',
    units: [
      U('kj', 'kJ/mol', '千焦每摩尔', 1000 * perMol), U('kcal', 'kcal/mol', '千卡每摩尔', 4184 * perMol), U('ev', 'eV', '电子伏特', K.e), U('eh', '<i>E</i><sub>h</sub>', 'Hartree', K.Eh),
      U('cm', 'cm<sup>−1</sup>', '波数', K.h * K.c * 100), U('hz', 'Hz', '频率', K.h), U('k', 'K', '温度', K.k),
    ],
  },
  {
    id: 'photon', zh: '光的波长与光子能量', en: 'Wavelength and photon energy', start: 500,
    note: 'E = hc/λ，λ 是真空中的波长。波长越长，能量越低，所以波长和其他几个量成反比。',
    units: [
      { id: 'nm', label: 'nm', name: '波长', to: (x) => (K.h * K.c) / (x * 1e-9), from: (b) => (K.h * K.c) / b / 1e-9 },
      U('pcm', 'cm<sup>−1</sup>', '波数', K.h * K.c * 100), U('thz', 'THz', '频率', K.h * 1e12), U('pev', 'eV', '光子能量', K.e), U('pkj', 'kJ/mol', '每摩尔光子的能量', 1000 * perMol),
    ],
  },
  {
    id: 'pressure', zh: '压力', en: 'Pressure', start: 1, note: '1 atm = 101 325 Pa；1 Torr = 1/760 atm（定义）。',
    units: [U('atm', 'atm', '标准大气压', K.atm), U('bar', 'bar', '巴', 1e5), U('kpa', 'kPa', '千帕', 1000), U('pa', 'Pa', '帕', 1), U('torr', 'Torr', '托', K.atm / 760)],
  },
  {
    id: 'length', zh: '长度', en: 'Length', start: 1, note: '1 Å = 10⁻¹⁰ m；a₀ 是 Bohr 半径。',
    units: [U('ang', 'Å', '埃', 1e-10), U('nml', 'nm', '纳米', 1e-9), U('pm', 'pm', '皮米', 1e-12), U('a0', '<i>a</i><sub>0</sub>', 'Bohr 半径', K.a0), U('m', 'm', '米', 1)],
  },
  {
    id: 'temperature', zh: '温度', en: 'Temperature', start: 25, note: 'T/K = t/°C + 273.15；t/°F = 1.8 t/°C + 32。',
    units: [
      { id: 'degc', label: '°C', name: '摄氏温度', to: (x) => x + 273.15, from: (b) => b - 273.15 },
      U('kelvin', 'K', '热力学温度', 1),
      { id: 'degf', label: '°F', name: '华氏温度', to: (x) => (x - 32) / 1.8 + 273.15, from: (b) => (b - 273.15) * 1.8 + 32 },
    ],
  },
  {
    id: 'dipole', zh: '偶极矩', en: 'Dipole moment', start: 1, note: '1 D = 10⁻²¹/c C·m（c 取以 m/s 为单位的数值）；原子单位是 e·a₀。',
    units: [U('debye', 'D', '德拜', 1e-21 / K.c), U('cm-si', 'C·m', '库仑米', 1), U('ea0', '<i>e</i><i>a</i><sub>0</sub>', '原子单位', K.e * K.a0)],
  },
];

/** up to 8 significant digits, powers of ten for very large and small numbers */
export function show(x: number): string {
  if (!Number.isFinite(x)) return '';
  if (x === 0) return '0';
  const a = Math.abs(x);
  return a >= 1e7 || a < 1e-4 ? x.toExponential(7).replace(/\.?0+e/, 'e').replace('e+', 'e') : String(+x.toPrecision(8));
}
