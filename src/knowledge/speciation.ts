// Distribution of the complexes ML, ML₂ … MLₙ from stepwise stability constants (pure functions, no DOM).
// Free ligand [L] is the root of the ligand mass balance [L] + c_M·n̄([L]) = c_L, which has exactly one solution.

export interface SpSystem {
  id: string;
  label: string;
  /** labels of M, ML, ML₂ … (plain text) */
  species: string[];
  ligand: string;
  /** stepwise constants K₁ … Kₙ (L/mol) */
  K: number[];
  /** index of constants that are estimates in the source */
  approx?: number[];
  /** equivalent sites of the metal for a monodentate ligand (statistical comparison); absent for chelates */
  sites?: number;
  source: string;
  note: string;
}
export interface SpData { systems: SpSystem[] }

/** lg β₀ … lg βₙ from lg K, with one step shifted by `d` decades */
export function lgBeta(K: number[], step = 0, d = 0): number[] {
  const out = [0];
  K.forEach((k, i) => out.push(out[i] + Math.log10(k) + (i + 1 === step ? d : 0)));
  return out;
}
/**
 * lg K₁ … lg Kₙ that the numbers of free and occupied sites alone would give, scaled to the measured K₁:
 * Kᵢ ∝ (N − i + 1)/i for N equivalent, independent sites
 */
export const statLgK = (K1: number, n: number, sites: number): number[] => Array.from({ length: n }, (_, i) => Math.log10(K1) + Math.log10((sites - i) / (i + 1) / sites));
/** fractions α₀ … αₙ of the metal at lg[L] (scaled to the largest term, so nothing overflows) */
export function fractions(lgb: number[], lgL: number): number[] {
  const e = lgb.map((b, i) => b + i * lgL);
  const m = Math.max(...e);
  const t = e.map((x) => 10 ** (x - m));
  const s = t.reduce((a, b) => a + b, 0);
  return t.map((x) => x / s);
}
export const meanN = (a: number[]) => a.reduce((s, x, i) => s + i * x, 0);
/** lg of the free ligand concentration for total metal cM and total ligand cL (mol/L) */
export function freeLigand(lgb: number[], cM: number, cL: number): number {
  let lo = -40, hi = Math.log10(cL);
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (10 ** m + cM * meanN(fractions(lgb, m)) > cL) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
export function checkSpData(d: unknown): string[] {
  const x = d as SpData | undefined;
  if (!x?.systems?.length) return ['speciation: systems 不能为空'];
  return x.systems.flatMap((s) => [
    ...(s.species.length === s.K.length + 1 ? [] : [`speciation: ${s.id} 的物种数应比常数多 1`]),
    ...(s.K.every((k) => Number.isFinite(k) && k > 0) ? [] : [`speciation: ${s.id} 的稳定常数无效`]),
    ...(s.sites === undefined || s.sites >= s.K.length ? [] : [`speciation: ${s.id} 的位点数少于配体数`]),
    ...(s.source ? [] : [`speciation: ${s.id} 缺少出处`]),
  ]);
}
