// Sources of the tables of solution equilibria (docs/proposals/inorganic-data-tables.md, batch 1). NIST grants the right to publish
// the data and derivative works under two conditions: NIST is named, and changes are stated with their date.
import type { TableSource } from '../types.ts';

export const SRD46_SOURCE = (what: string): TableSource => ({
  id: 'srd46', what,
  cite: 'A. E. Martell, R. M. Smith, R. J. Motekaitis, NIST Critically Selected Stability Constants of Metal Complexes, NIST Standard Reference Database 46, Version 8.0, National Institute of Standards and Technology, 2004；本站作了选取和换算（2026-12-24），NIST 不对结果作担保',
  url: 'https://doi.org/10.18434/M32154', accessed: '2026-12-24', rights: 'NIST：可以发布和改编，须注明 NIST 并写明改动',
});

export const MINTEQ_SOURCE: TableSource = {
  id: 'minteq', what: 'Be²⁺ 和 Co³⁺ 的 pKa',
  cite: 'U.S. Geological Survey, PHREEQC Version 3，数据库文件 minteq.v4.dat',
  url: 'https://github.com/phreeqc-dev/phreeqc3/blob/master/database/minteq.v4.dat', accessed: '2026-12-24', rights: 'USGS：可以使用、复制、修改和分发，须注明 USGS',
};
