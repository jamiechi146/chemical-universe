// Pure functions of tables T07-T15: nominal masses, bond dissociation energies, unit conversion of A values.
import { BDE, HF } from '../data/tables/structure/bonds.ts';

const NOMINAL: Record<string, number> = { H: 1, C: 12, N: 14, O: 16, F: 19, S: 32, Cl: 35, Br: 79, I: 127 };
/** mass number of a formula from the most abundant isotopes ("C2H4O2" → 60) */
export function nominalMass(f: string): number {
  let m = 0;
  if (f.replace(/([A-Z][a-z]?)(\d*)/g, '') !== '') throw new Error(`cannot read formula ${f}`);
  for (const [, el, n] of f.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
    if (!(el in NOMINAL)) throw new Error(`unknown element ${el} in ${f}`);
    m += NOMINAL[el] * (n ? +n : 1);
  }
  return m;
}

/** D298(A–B) = ΔfH(A) + ΔfH(B) − ΔfH(AB), with the uncertainties added in quadrature (null when one is unknown) */
export const bondEnergies = () =>
  BDE.map(([cls, bond, ab, a, b, name]) => {
    const [x, y, z] = [HF[a], HF[b], HF[ab]];
    // for two equal fragments the same uncertainty counts twice, not in quadrature
    const parts = a === b ? [2 * (x[1] ?? NaN), z[1] ?? NaN] : [x[1] ?? NaN, y[1] ?? NaN, z[1] ?? NaN];
    const u = Math.hypot(...parts);
    return { cls, bond, name, ids: [ab, a, b], d: x[0] + y[0] - z[0], u: Number.isFinite(u) ? u : null };
  });

export const KCAL = 4.184;
