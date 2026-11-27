// Mass spectrometry for the "ms-fragmentation" visualization type (pure functions, also used by the validation
// script): formulas, nominal and monoisotopic masses, isotope patterns from natural abundances (polynomial
// convolution), and checks that every fragment ion plus its neutral loss adds up to the molecular ion.

export type Formula = Record<string, number>;

export function parseFormula(f: string): Formula {
  const out: Formula = {};
  for (const m of f.matchAll(/([A-Z][a-z]?)(\d*)/g)) if (m[1]) out[m[1]] = (out[m[1]] ?? 0) + (m[2] ? Number(m[2]) : 1);
  return out;
}

export const formulaText = (f: Formula) =>
  ['C', 'H', ...Object.keys(f).filter((e) => e !== 'C' && e !== 'H').sort()]
    .filter((e) => f[e])
    .map((e) => `${e}${f[e] > 1 ? f[e] : ''}`)
    .join('');

export const addFormula = (a: Formula, b: Formula): Formula => {
  const o = { ...a };
  for (const k in b) o[k] = (o[k] ?? 0) + b[k];
  return o;
};

export const sameFormula = (a: Formula, b: Formula) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((k) => (a[k] ?? 0) === (b[k] ?? 0));
};

/** nominal (integer) masses of the most abundant isotope */
export const NOMINAL: Record<string, number> = { C: 12, H: 1, N: 14, O: 16, F: 19, S: 32, Cl: 35, Br: 79 };
/** monoisotopic masses */
export const MONO: Record<string, number> = { C: 12, H: 1.00782503, N: 14.00307401, O: 15.99491462, F: 18.99840316, S: 31.97207117, Cl: 34.96885268, Br: 78.9183371 };
/** natural isotope abundances by mass offset from the lightest isotope (0, +1, +2, …) */
export const ABUND: Record<string, number[]> = {
  C: [0.9893, 0.0107],
  H: [0.999885, 0.000115],
  N: [0.99636, 0.00364],
  O: [0.99757, 0.00038, 0.00205],
  F: [1],
  S: [0.9499, 0.0075, 0.0425, 0, 0.0001],
  Cl: [0.7576, 0, 0.2424],
  Br: [0.5069, 0, 0.4931],
};

export const nominalMass = (f: Formula) => Object.entries(f).reduce((s, [e, n]) => s + NOMINAL[e] * n, 0);
export const monoMass = (f: Formula) => Object.entries(f).reduce((s, [e, n]) => s + MONO[e] * n, 0);

/** isotope pattern relative to the nominal mass: intensities at +0, +1, +2, … (sum 1), small tail dropped */
export function isotopePattern(f: Formula, maxShift = 6): number[] {
  let p = [1];
  for (const [e, n] of Object.entries(f))
    for (let i = 0; i < n; i++) {
      const a = ABUND[e];
      const q = new Array(Math.min(maxShift + 1, p.length + a.length - 1)).fill(0);
      p.forEach((x, j) => a.forEach((y, k) => {
        if (j + k <= maxShift) q[j + k] += x * y;
      }));
      p = q;
    }
  const s = p.reduce((a, b) => a + b, 0);
  return p.map((x) => x / s);
}

export interface Fragment {
  id: string;
  /** formula of the ion */
  ion: string;
  /** formula of the neutral lost from M•⁺ ('' for the molecular ion) */
  loss: string;
  /** how it forms (content) */
  process: string;
  /** relative intensity (illustrative) */
  rel: number;
}

export interface MsMolecule {
  id: string;
  name: string;
  formula: string;
  fragments: Fragment[];
}

export type MsData = { molecules: MsMolecule[] };

export function checkMsData(d: unknown): string[] {
  const x = d as Partial<MsData> | undefined;
  if (!x?.molecules?.length) return ['ms-fragmentation: molecules 不能为空'];
  const out: string[] = [];
  for (const m of x.molecules) {
    const M = parseFormula(m.formula);
    for (const f of m.fragments) {
      const sum = addFormula(parseFormula(f.ion), parseFormula(f.loss));
      if (!sameFormula(sum, M)) out.push(`ms-fragmentation: ${m.id}/${f.id}：碎片 ${f.ion} 加上中性丢失 ${f.loss || '—'} 不等于分子式 ${m.formula}`);
    }
    if (!m.fragments.some((f) => f.rel === 100)) out.push(`ms-fragmentation: ${m.id} 没有基峰（相对强度 100）`);
  }
  return out;
}
