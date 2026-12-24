// Rows of the tables taken from NIST SRD 46 (docs/proposals/inorganic-data-tables.md, batch 1). A pick names the
// database row and the value printed there; scripts/fetch-srd46.ts looks the row up and fails when they differ, so
// every number on the page can be traced to one row of the database. Values are never averaged.

/** [verkn_ligand_metalID in the SQL export, value as printed] */
export type Ref = [row: number, v: string];

export type KspClass = 'halide' | 'fluoride' | 'sulfate' | 'carbonate' | 'chromate' | 'hydroxide' | 'oxide' | 'other' | 'sulfide';

export interface KspPick {
  id: string;
  /** formula of the solid with water of crystallization, e.g. CaSO₄·2H₂O */
  solid: string;
  zh: string;
  en: string;
  /** mineral or modification, e.g. 方解石（calcite） */
  phase?: string;
  cls: KspClass;
  /** balanced equation whose equilibrium constant is the value, e.g. AgCl(s) ⇌ Ag⁺ + Cl⁻ */
  eq: string;
  ref: Ref;
  note?: string;
  /** items of the library: <subject>/<module>/<item> */
  links: string[];
}

export interface AquaPick {
  id: string;
  /** Fe³⁺ */
  ion: string;
  zh: string;
  en: string;
  /** atomic number and charge */
  z: number;
  q: number;
  /** lg K₁ of M + OH⁻ ⇌ MOH */
  ref?: Ref;
  /** value from another source, printed as pKa (only where SRD 46 has none under these conditions) */
  other?: { pKa: string; I: string; source: 'minteq' };
  note?: string;
  links: string[];
}

export type LigandId = 'nh3' | 'en' | 'edta' | 'cn' | 'scn' | 'cl' | 'br' | 'i' | 'f' | 'oh' | 's2o3' | 'ox' | 'phen' | 'bipy' | 'gly' | 'nta';

export interface StabilityPick {
  id: string;
  /** Cu²⁺ */
  metal: string;
  ligand: LigandId;
  /** overall constants β of M + nL ⇌ MLₙ: [n, row] */
  betas: [n: number, ref: Ref][];
  note?: string;
  links: string[];
}

/** a database row as written to srd46.generated.ts */
export interface SrdRow {
  ligand: string;
  metal: string;
  /** quotient the constant refers to, as printed in the database */
  beta: string;
  /** °C */
  T: string;
  /** ionic strength, mol/L */
  I: string;
  v: string;
  /** spread printed by the database in the last digit; empty = not given */
  err: string;
  /** footnote, e.g. the background electrolyte */
  foot: string;
}
