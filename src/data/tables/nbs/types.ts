// Rows of the tables computed from the NBS Tables of Chemical Thermodynamic Properties and, for chromium, vanadium
// and manganese, from minteq.v4.dat (docs/proposals/inorganic-data-tables.md, batch 2). A species is written as
// formula and phase, e.g. MnO₄⁻(aq); scripts/fetch-nbs.ts finds its row in the NIST file and copies the values.

/** one row of the NIST file */
export interface NbsRow {
  /** record number in the CSV file */
  row: number;
  /** state as abbreviated there: ao, cr, cr2, am, l, g */
  state: string;
  /** name and state description, e.g. "precipitated" */
  about: string;
  /** ΔfH° and ΔfG° at 298.15 K in kJ/mol, as printed; empty = not given; * = corrected in the errata of 1989 */
  H: string;
  G: string;
}

export type Medium = 'acid' | 'base';
export type CoupleGroup = 'ho' | 'n' | 'hal' | 'sp' | 's' | 'p' | 'd4' | 'df';

export interface CouplePick {
  id: string;
  /** symbol of the element that is reduced */
  el: string;
  group: CoupleGroup;
  medium: Medium;
  /** the two sides without H₂O, H⁺, OH⁻ and e⁻, e.g. "PtCl₆²⁻(aq)" and "PtCl₄²⁻(aq) + 2 Cl⁻(aq)" */
  ox: string;
  red: string;
  /** only for the couples taken from minteq.v4.dat: Σ k·lg K of these reactions is lg K of the half-reaction */
  lgK?: [k: number, reaction: string, value: string][];
  note?: string;
  links: string[];
}

export type CrystalClass = 'f1' | 'cl1' | 'br1' | 'i1' | 'f2' | 'cl2';

export interface CrystalPick {
  id: string;
  /** MgCl₂ */
  solid: string;
  zh: string;
  en: string;
  /** Mg²⁺ and Cl⁻; `n` anions per formula */
  cation: string;
  anion: string;
  n: 1 | 2;
  cls: CrystalClass;
  note?: string;
  links: string[];
}

export interface IonPick {
  id: string;
  ion: string;
  zh: string;
  en: string;
  z: number;
  note?: string;
  links: string[];
}
