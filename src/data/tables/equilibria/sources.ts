// Source of the pKa table (content). The data file is under CC BY-NC 4.0, not CC BY 4.0 (see LICENSE-CONTENT).
import type { TableSource } from '../types.ts';
import { FETCHED } from '../elements/elements.generated.ts';

export const PKA_SOURCES: TableSource[] = [
  {
    id: 'iupac-pka', what: '全部 pKa 数值、可靠性评级和备注',
    cite: 'J. W. Zheng, O. Lafontant-Joseph, IUPAC Digitized pKa Dataset, v2.4a, 2026. © 2026 International Union of Pure and Applied Chemistry (IUPAC). Reproduced by permission of International Union of Pure and Applied Chemistry',
    url: 'https://doi.org/10.5281/zenodo.7236452', accessed: FETCHED, rights: 'CC BY-NC 4.0',
  },
];
