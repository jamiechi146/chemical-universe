// Isotopic abundances as printed: "[a, b]" (interval), "v(u)" (uncertainty in the last digits) or a bare number.
export function abundance(x: string): { lo: number; hi: number; mid: number } {
  const s = x.replace(/ /g, '');
  const i = s.match(/^\[([\d.]+),([\d.]+)\]$/);
  if (i) return { lo: +i[1], hi: +i[2], mid: (+i[1] + +i[2]) / 2 };
  const m = s.match(/^(\d+(?:\.(\d+))?)(?:\((\d+)\))?$/);
  if (!m) throw new Error(`cannot read abundance ${x}`);
  const u = m[3] ? +m[3] * 10 ** -(m[2]?.length ?? 0) : 0;
  return { lo: +m[1] - u, hi: +m[1] + u, mid: +m[1] };
}
