// Atoms, charges and balance of formulas written with Unicode sub- and superscripts (pure functions, no data).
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
