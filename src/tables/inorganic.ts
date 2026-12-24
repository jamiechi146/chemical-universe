// Calculations behind the inorganic data tables (pure functions, shared by the pages, the export and validate.ts).
import type { AquaPick, KspPick, Ref, StabilityPick } from '../data/tables/equilibria/srd46-types.ts';
import { SRD46 } from '../data/tables/equilibria/srd46.generated.ts';
import { PKW } from '../data/tables/equilibria/aqua-picks.ts';

/** number behind a printed value; the database puts less certain values in parentheses */
export const num = (v: string) => +v.replace(/[()]/g, '');
export const unsure = (v: string) => v.startsWith('(');
const decimals = (v: string) => (v.replace(/[()]/g, '').split('.')[1] ?? '').length;
/** the database gives the spread in units of the last printed digit: "+/-3" at -9.750 means ±0.003 */
export function spread(v: string, err: string): string {
  const m = err.match(/^(\+\/-|\+|-)(\d+)$/);
  if (!m) return '';
  const d = decimals(v);
  return `${m[1] === '+/-' ? '±' : m[1] === '-' ? '−' : '+'}${(+m[2] / 10 ** d).toFixed(d)}`;
}
export const row = (r: Ref) => SRD46[r[0]];

/** pKa of an aqua ion from lg K₁ of its first hydroxido complex: pKa = pKw − lg K₁ (25 °C, I = 0) */
export function aquaPka(p: AquaPick): { v: number; text: string } {
  const digits = p.other ? decimals(p.other.pKa) : decimals(p.ref![1]);
  const v = p.other ? +p.other.pKa : num(PKW[1]) - num(p.ref![1]);
  return { v, text: v.toFixed(digits) };
}

/** stepwise constants lg Kₙ = lg βₙ − lg βₙ₋₁, only where both values refer to the same ionic strength */
export function steps(p: StabilityPick): { n: number; lgK: number | null }[] {
  return p.betas.map(([n, ref]) => {
    if (n === 1) return { n, lgK: num(ref[1]) };
    const before = p.betas.find(([m]) => m === n - 1);
    return { n, lgK: before && row(before[1]).I === row(ref).I ? num(ref[1]) - num(before[1][1]) : null };
  });
}

/** K from lg K with two significant figures, as [mantissa, exponent] */
export function power(lg: number): [string, number] {
  let e = Math.floor(lg);
  let m = +(10 ** (lg - e)).toPrecision(2);
  if (m >= 10) [m, e] = [m / 10, e + 1];
  return [m.toFixed(1), e];
}
export const lgKsp = (p: KspPick) => num(p.ref[1]);

export { composition, imbalance } from './formula.ts';
