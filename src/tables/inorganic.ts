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

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const plainDigits = (s: string, set: string) => [...s].map((c) => set.indexOf(c)).join('');

/** atoms and charge of a formula written with Unicode sub- and superscripts, e.g. CaSO₄·2H₂O(s), Hg₂²⁺ */
export function composition(formula: string): { atoms: Record<string, number>; q: number } {
  let f = formula.replace(/\((?:s|aq|g|l)\)$/, '');
  let q = 0;
  f = f.replace(new RegExp(`([${SUP}]*)([⁺⁻])$`), (_, d: string, s: string) => {
    q = (d ? +plainDigits(d, SUP) : 1) * (s === '⁺' ? 1 : -1);
    return '';
  });
  const atoms: Record<string, number> = {};
  if (f === 'e') return { atoms, q };
  for (const part of f.split('·')) {
    const [, k, rest] = part.match(/^(\d*)(.*)$/)!;
    const stack: Record<string, number>[] = [{}];
    const add = (to: Record<string, number>, el: string, n: number) => (to[el] = (to[el] ?? 0) + n);
    const re = new RegExp(`([A-Z][a-z]?)([${SUB}]*)|([([])|([)\\]])([${SUB}]*)`, 'gy');
    let at = 0;
    for (let m = re.exec(rest); m; m = re.exec(rest)) {
      at = re.lastIndex;
      if (m[1]) add(stack.at(-1)!, m[1], m[2] ? +plainDigits(m[2], SUB) : 1);
      else if (m[3]) stack.push({});
      else {
        const inner = stack.pop()!;
        if (!stack.length) throw new Error(`unbalanced brackets in ${formula}`);
        for (const [el, n] of Object.entries(inner)) add(stack.at(-1)!, el, n * (m[5] ? +plainDigits(m[5], SUB) : 1));
      }
    }
    if (at !== rest.length || stack.length !== 1) throw new Error(`cannot read the formula ${formula}`);
    for (const [el, n] of Object.entries(stack[0])) add(atoms, el, n * (k ? +k : 1));
  }
  return { atoms, q };
}

/** what is left over between the two sides of "a A + b B ⇌ c C + d D"; empty when atoms and charge balance */
export function imbalance(eq: string): string[] {
  const sum: Record<string, number> = {};
  const sides = eq.split(' ⇌ ');
  if (sides.length !== 2) throw new Error(`no equilibrium: ${eq}`);
  sides.forEach((side, i) =>
    side.split(' + ').forEach((term) => {
      const m = term.match(/^(?:(\d+|½) )?(\S+)$/);
      if (!m) throw new Error(`cannot read the term ${term}`);
      const k = (m[1] === '½' ? 0.5 : +(m[1] ?? 1)) * (i ? -1 : 1);
      const c = composition(m[2]);
      for (const [el, n] of Object.entries(c.atoms)) sum[el] = (sum[el] ?? 0) + k * n;
      sum.charge = (sum.charge ?? 0) + k * c.q;
    }),
  );
  return Object.entries(sum).filter(([, n]) => Math.abs(n) > 1e-9).map(([el, n]) => `${el} ${n}`);
}
