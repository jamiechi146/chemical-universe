// Standard potentials computed from ΔfG° (NBS tables) or lg K (minteq.v4.dat): E° = −ΔrG°/(nF) = (RT ln 10/F)·lg K/n.
// Pure functions, shared by the page, the export and validate.ts.
import { NBS } from '../data/tables/nbs/nbs.generated.ts';
import type { CouplePick, NbsRow } from '../data/tables/nbs/types.ts';
import { atomsOf, balance, carrier } from './half-reactions.ts';
export { coupleName, plain } from './half-reactions.ts';

/** kJ/(V·mol) */
export const FARADAY = 96.48533212;
/** V: RT ln 10/F at 298.15 K */
export const NERNST = (8.314462618 * 298.15 * Math.LN10) / 1000 / FARADAY;

/** number behind a printed value; the asterisk marks a correction of 1989 */
export const nbsNum = (v: string) => +v.replace('*', '');
/** half a unit of the last printed digit */
const halfUnit = (v: string) => 0.5 * 10 ** -(v.replace('*', '').split('.')[1] ?? '').length;
export const nbs = (species: string): NbsRow => {
  const r = NBS[species];
  if (!r) throw new Error(`no NBS row for ${species}`);
  return r;
};

export interface Potential {
  E: number;
  /** printed value: two digits where rounding of the source values alone exceeds 2 mV */
  text: string;
  n: number;
  eq: string;
  /** terms with their ΔfG° in kJ/mol as printed; empty for the couples from lg K */
  terms: [number, string, string][];
  /** ΔrG° of the half-reaction as written, kJ/mol */
  dG: number;
}

export function potential(p: CouplePick): Potential {
  const { n, terms, eq } = balance(p);
  if (p.lgK) {
    const lg = p.lgK.reduce((a, [k, , v]) => a + k * +v, 0);
    const E = (NERNST * lg) / n;
    return { E, text: E.toFixed(3), n, eq, terms: [], dG: -n * FARADAY * E };
  }
  const used = terms.map(([k, s]): [number, string, string] => {
    const g = nbs(s).G;
    if (g === '') throw new Error(`no ΔfG° of ${s}`);
    return [k, s, g];
  });
  const dG = used.reduce((a, [k, , g]) => a + k * nbsNum(g), 0);
  const err = used.reduce((a, [k, , g]) => a + Math.abs(k) * (nbsNum(g) === 0 ? 0 : halfUnit(g)), 0) / (n * FARADAY);
  const E = -dG / (n * FARADAY) + 0; // no −0
  return { E, text: E.toFixed(err > 0.003 ? 2 : 3), n, eq, terms: used, dG };
}

/**
 * nE° must add up: per atom of the element, couples define differences of ΔG°/F, so every closed loop of couples of
 * one element and medium has to return to its start. Returns the couples whose E° differs by more than `tol` volts
 * from the value given by the other couples.
 */
export function openLoops(picks: CouplePick[], tol = 0.005): string[] {
  const out: string[] = [];
  const groups = new Map<string, CouplePick[]>();
  for (const p of picks) groups.set(`${p.el} ${p.medium}`, [...(groups.get(`${p.el} ${p.medium}`) ?? []), p]);
  for (const list of groups.values()) {
    const y = new Map<string, number>();
    const rest = new Set(list);
    while (rest.size) {
      const next = [...rest].find((p) => y.has(carrier(p.ox)) || y.has(carrier(p.red))) ?? [...rest][0];
      rest.delete(next);
      const { E, n } = potential(next);
      const d = (n * E) / atomsOf(next);
      const [a, b] = [y.get(carrier(next.ox)), y.get(carrier(next.red))];
      if (a !== undefined && b !== undefined) {
        const off = ((a - b - d) * atomsOf(next)) / n;
        if (Math.abs(off) > tol) out.push(`${next.id}: ${off.toFixed(4)} V`);
      } else if (a !== undefined) y.set(carrier(next.red), a - d);
      else {
        if (b === undefined) y.set(carrier(next.red), 0);
        y.set(carrier(next.ox), (b ?? 0) + d);
      }
    }
  }
  return out;
}
