// Source of the electrode potentials and of the lattice and hydration enthalpies. The record of the digital version
// names the NIST open licence (https://www.nist.gov/open/license): NIST is named and changes are stated.
import type { TableSource } from '../types.ts';

export const NBS_SOURCE = (what: string): TableSource => ({
  id: 'nbs', what,
  cite: 'D. D. Wagman 等, The NBS Tables of Chemical Thermodynamic Properties, J. Phys. Chem. Ref. Data 1982, 11, Suppl. 2；NIST 数字版（已含 1989 年勘误），说明见 J. J. Reed, J. Res. NIST 2020, 125, 125007。本站作了选取和计算（2026-12-24），NIST 不对结果作担保',
  url: 'https://doi.org/10.18434/M32124', accessed: '2026-12-24', rights: 'NIST：可以发布和改编，须注明 NIST 并写明改动',
});

export const MINTEQ_E: TableSource = {
  id: 'minteq', what: '铬、钒、锰的 7 个电对所用的 lg K',
  cite: 'U.S. Geological Survey, PHREEQC Version 3，数据库文件 minteq.v4.dat；电势由本站换算',
  url: 'https://github.com/phreeqc-dev/phreeqc3/blob/master/database/minteq.v4.dat', accessed: '2026-12-24', rights: 'USGS：可以使用、复制、修改和分发，须注明 USGS',
};
