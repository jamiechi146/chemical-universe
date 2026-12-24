// Half-reactions of the table of standard potentials, balanced from the two sides of a couple with H₂O and H⁺
// (acid) or H₂O and OH⁻ (base). Pure and without data: scripts/fetch-nbs.ts uses it to list the species it needs.
import { composition } from './formula.ts';
import type { CouplePick } from '../data/tables/nbs/types.ts';

export interface HalfReaction {
  n: number;
  /** [coefficient, species]; positive = right-hand side; electrons are left out */
  terms: [number, string][];
  /** ox + … + n e⁻ ⇌ red + … */
  eq: string;
}

const parse = (side: string): [number, string][] =>
  side.split(' + ').map((t) => {
    const m = t.match(/^(?:(\d+) )?(\S+)$/);
    if (!m) throw new Error(`cannot read the term ${t}`);
    return [+(m[1] ?? 1), m[2]];
  });
const count = (side: [number, string][], el: string) => side.reduce((a, [k, f]) => a + k * (composition(f).atoms[el] ?? 0), 0);
const charge = (side: [number, string][]) => side.reduce((a, [k, f]) => a + k * composition(f).q, 0);
const WATER = 'H₂O(l)';

export function balance(p: Pick<CouplePick, 'ox' | 'red' | 'medium'>): HalfReaction {
  const [ox, red] = [parse(p.ox), parse(p.red)];
  // waters on the right, then protons on the left, then electrons on the left
  const w = count(ox, 'O') - count(red, 'O');
  const h = count(red, 'H') + 2 * w - count(ox, 'H');
  const n = charge(ox) + h - charge(red);
  const base = p.medium === 'base';
  const water = base ? w - h : w;
  const ion = base ? 'OH⁻(aq)' : 'H⁺(aq)';
  // positive on the right
  const extra: [number, string][] = [[base ? h : -h, ion], [water, WATER]];
  const left = [...ox, ...extra.filter(([k]) => k < 0).map(([k, f]): [number, string] => [-k, f])];
  const right = [...red, ...extra.filter(([k]) => k > 0)];
  const show = (side: [number, string][]) => side.map(([k, f]) => `${k > 1 ? `${k} ` : ''}${f}`).join(' + ');
  return {
    n,
    terms: [...left.map(([k, f]): [number, string] => [-k, f]), ...right],
    eq: `${show(left)} + ${n > 1 ? `${n} ` : ''}e⁻ ⇌ ${show(right)}`,
  };
}
/** atoms of the element that is reduced, per half-reaction */
export const atomsOf = (p: CouplePick) => count(parse(p.ox), p.el);
/** first species of a side: "PtCl₄²⁻(aq) + 2 Cl⁻(aq)" → PtCl₄²⁻(aq) */
export const carrier = (side: string) => parse(side)[0][1];
/** "Cu²⁺/Cu⁺": the two carriers without phase, the short name of a couple */
export const coupleName = (p: CouplePick) => [p.ox, p.red].map((s) => carrier(s).replace(/\((aq|s|l|g)\)$/, (_, x: string) => (x === 'aq' ? '' : `(${x})`))).join('/');
/** formula with ordinary digits and signs, as typed on a keyboard: Cu²⁺ → Cu2+ */
export const plain = (s: string) => [...s].map((c) => '₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻'.indexOf(c)).map((i, k) => (i < 0 ? [...s][k] : i < 20 ? String(i % 10) : i === 20 ? '+' : '-')).join('');
