// Data of the "microstate-table" type (pure; the calculation is in dn.ts).
export interface MicrostateData {
  /** offered configurations: [l, n] with l = 1 (p) or 2 (d) */
  configs: [1 | 2, number][];
  /** C/B used for the term energies of d shells */
  ratio: number;
}

export function checkMicrostateData(d: MicrostateData): string[] {
  const out: string[] = [];
  if (!d.configs?.length) out.push('no configurations');
  for (const [l, n] of d.configs ?? []) if (![1, 2].includes(l) || !Number.isInteger(n) || n < 1 || n > 4 * l + 1) out.push(`configuration l = ${l}, n = ${n}`);
  if (!(d.ratio > 0)) out.push('ratio');
  return out;
}
