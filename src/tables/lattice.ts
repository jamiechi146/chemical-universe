// Lattice and hydration enthalpies as sums of ΔfH° of the NBS tables (298.15 K, 1 bar). Pure functions, shared by
// the page, the export and validate.ts.
import { CRYSTAL_PICKS, D_ROW, ION_PICKS } from '../data/tables/structure/lattice-picks.ts';
import type { CrystalPick, IonPick } from '../data/tables/nbs/types.ts';
import { nbs, nbsNum } from './potentials.ts';

const decimals = (v: string) => (v.replace('*', '').split('.')[1] ?? '').length;
/** a sum is printed with the digits of its least precise term, one decimal at most */
const digits = (list: string[]) => Math.min(1, ...list.map(decimals));
/** rounds halves away from zero, which binary fractions such as 2584.85 would miss */
const fix = (v: number, d: number) => (v + Math.sign(v) * 1e-9).toFixed(d);
const H = (species: string) => {
  const v = nbs(species).H;
  if (v === '') throw new Error(`no ΔfH° of ${species}`);
  return v;
};

export interface Sum { v: number; text: string }
const sum = (terms: [number, string][]): Sum => {
  const v = terms.reduce((a, [k, x]) => a + k * nbsNum(x), 0);
  return { v, text: fix(v, digits(terms.map(([, x]) => x))) };
};

/** MXₙ(s) → Mⁿ⁺(g) + n X⁻(g) */
export function lattice(p: CrystalPick): Sum & { cation: string; anion: string; solid: string } {
  const [cation, anion, solid] = [H(`${p.cation}(g)`), H(`${p.anion}(g)`), H(`${p.solid}(s)`)];
  return { ...sum([[1, cation], [p.n, anion], [-1, solid]]), cation, anion, solid };
}

/** ΔfH°(aq) − ΔfH°(g), and the same on the scale where the hydration of H⁺ is 0 */
export function hydration(p: IonPick): { gas: string; aq: string; raw: Sum; rel: Sum } {
  const [gas, aq, h] = [H(`${p.ion}(g)`), H(`${p.ion}(aq)`), H('H⁺(g)')];
  return { gas, aq, raw: sum([[1, aq], [-1, gas]]), rel: sum([[1, aq], [-1, gas], [p.z, h]]) };
}

/** hydration of all ions of a salt, Mⁿ⁺(g) + n X⁻(g) → aq; the conventions for single ions cancel */
export const saltHydration = (p: CrystalPick): Sum | null => {
  const [c, a] = [p.cation, p.anion].map((x) => ION_PICKS.find((i) => i.ion === x));
  if (!c || !a) return null;
  const [hc, ha] = [hydration(c), hydration(a)];
  return sum([[1, hc.aq], [-1, hc.gas], [p.n, ha.aq], [-p.n, ha.gas]]);
};
/** MXₙ(s) → Mⁿ⁺(aq) + n X⁻(aq) = lattice enthalpy + hydration */
export const solution = (p: CrystalPick): Sum | null => {
  const s = saltHydration(p);
  const l = lattice(p);
  if (!s) return null;
  const v = l.v + s.v;
  return { v, text: fix(v, Math.min(...[l.text, s.text].map(decimals))) };
};

/** first-row M²⁺ against the number of d electrons: lattice enthalpy of MCl₂ or hydration of M²⁺; null = no data */
export function dRow(view: 'cl2' | 'hyd'): { sym: string; n: number; v: Sum | null; id: string }[] {
  return D_ROW.map((sym, n) => {
    const c = CRYSTAL_PICKS.find((p) => p.id === `${sym}Cl2`);
    const i = ION_PICKS.find((p) => p.id === `${sym}2`);
    return view === 'cl2' ? { sym, n, v: c ? lattice(c) : null, id: `${sym}Cl2` } : { sym, n, v: i ? hydration(i).raw : null, id: `${sym}2` };
  });
}
/** parabola through d⁰, d⁵ and d¹⁰, the ions without ligand field stabilization: a construction, not a measurement */
export function baseline(row: { n: number; v: Sum | null }[]): (n: number) => number {
  const [a, b, c] = [0, 5, 10].map((n) => row.find((r) => r.n === n)!.v!.v);
  return (n) => (a * (n - 5) * (n - 10)) / 50 - (b * n * (n - 10)) / 25 + (c * n * (n - 5)) / 50;
}
