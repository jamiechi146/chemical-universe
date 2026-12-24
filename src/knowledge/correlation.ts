// Data model of the "correlation-diagram" type: levels as functions of one parameter (pure, no DOM).
//   mode "levels"  any set of curves: Walsh diagrams (orbital energy against angle), Jahn–Teller splitting,
//                  planar–tetrahedral interconversion, bent nitrosyls, two crossing states ...
//                  The curves are numbers on a grid, or a function that computes them once when the page opens.
//   mode "orgel"   states of largest spin of dⁿ, −Δ (tetrahedral) to +Δ (octahedral), computed by dn.ts
//   mode "tanabe"  all states of dⁿ relative to the ground state, E/B against Δ/B, computed by dn.ts
import { fitBands, type BandFit } from './dn.ts';
import type { Ao, Atom } from './eht.ts';

/** labels may carry markup: "2a_{1}", "³T_{1g}" */
export interface LevelCurve {
  id: string; label: string;
  /** energy at every grid point */
  y: number[];
  /** number of electrons the level can hold (2 for an orbital, 4 for an e pair ...); only for diagrams with electrons */
  cap?: number;
  /** symmetry: levels with the same `sym` do not cross (checked when `noncrossing` is set) */
  sym?: string;
  /** one sentence about this level (shown when it is selected) */
  note?: string;
  /** common name, shown in the table and the list */
  alias?: string;
  /** other names at the left and the right end of the range (higher symmetry) */
  ends?: [string, string];
}
export interface CurveSet { x: number[]; curves: LevelCurve[]; /** added to the sum of the occupied levels (levels that are not drawn, restoring energy) */ base?: number[] }
/** geometry at a parameter value and shape of a level there; shown in 3D beside the diagram (positions in Å) */
export interface Shape { atoms(x: number): Atom[]; sticks: [number, number][]; orbital(id: string, x: number): { bas: Ao[]; atoms: Atom[]; c: number[] } }
/** measured geometry for an electron number (and spin state) of the control: a value or a range */
export interface Example { e: number; high?: boolean; name: string; x?: [number, number]; note?: string; src: string }
export interface LevelCase {
  id: string; label: string;
  source: CurveSet | ((extra: Record<string, number>) => CurveSet | Promise<CurveSet>);
  /** further sliders; their values are passed to `source` */
  extra?: { id: string; label: string; min: number; max: number; step: number; start: number }[];
  x: { label: string; unit?: string; digits?: number; step?: number; start?: number; marks?: { x: number; label: string }[] };
  y: { label: string; unit?: string; digits?: number };
  /** names of the two ends of the parameter range, e.g. ["90°", "直线形"] */
  ends?: [string, string];
  /** number of electrons distributed over the levels from below; without it the levels are states */
  electrons?: { min: number; max: number; start: number; step?: number; /** what the number counts */ label?: string; /** electrons in the levels drawn on top of that number */ offset?: number };
  /** control high spin / low spin: levels filled together with parallel spins (low: groups that stay together also then) */
  spins?: { high: string[]; low?: string[][]; start?: 'high' };
  shape?: Shape;
  examples?: Example[];
  /** false: the lowest point of the sum is illustrative and not compared with the measured value */
  compare?: boolean;
  /** level highlighted at the start */
  sel?: string;
  /** what the curve of the sum is called, if not just the sum of the occupied levels */
  sumLabel?: string;
  /** further rows of the side panel, computed at the parameter value (labels are content) */
  table?: (s: { x: number; best: { x: number; gain: number }; n: number; high: boolean; extra: Record<string, number> }) => [string, string][];
  /** names of electron numbers, e.g. { 8: "H₂O" } */
  names?: Record<number, string>;
  /** allowed transitions between levels, drawn as arrows at the current parameter value */
  transitions?: { from: string; to: string; kind: 'allowed' | 'weak' | 'forbidden'; note?: string }[];
  /** draw the sum of the occupied level energies as well */
  sum?: boolean;
  noncrossing?: boolean;
  /** end of the conclusion text */
  note: string;
}
/** measured spin-allowed bands of a complex, assigned to states of dn.ts ("3T2#1") */
export interface ComplexBands { id: string; label: string; n: number; bands: { nu: number; key: string }[]; note?: string; src: string }
export type CorrelationData =
  | { mode: 'levels'; cases: LevelCase[] }
  | { mode: 'orgel'; configs: number[]; range: number; ratio: number }
  | { mode: 'tanabe'; configs: number[]; range: number; ratio: number; complexes: ComplexBands[] };

export const extraStart = (c: LevelCase): Record<string, number> => Object.fromEntries((c.extra ?? []).map((q) => [q.id, q.start]));
export const loadCurves = async (c: LevelCase, extra = extraStart(c)): Promise<CurveSet> => (typeof c.source === 'function' ? c.source(extra) : c.source);

export function checkCurves(c: LevelCase, s: CurveSet): string[] {
  const out: string[] = [];
  const at = (m: string) => out.push(`${c.id}: ${m}`);
  if (s.x.length < 2 || s.x.some((x, i) => !Number.isFinite(x) || (i > 0 && x <= s.x[i - 1]))) at('the grid must be finite and ascending');
  if (!s.curves.length) at('no curves');
  if (new Set(s.curves.map((k) => k.id)).size !== s.curves.length) at('curve ids repeat');
  for (const k of s.curves) {
    if (k.y.length !== s.x.length || k.y.some((y) => !Number.isFinite(y))) at(`${k.id}: one finite value per grid point`);
    if (c.electrons && !(k.cap && k.cap > 0)) at(`${k.id}: capacity missing`);
  }
  if (c.electrons) {
    const cap = s.curves.reduce((t, k) => t + (k.cap ?? 0), 0);
    if (c.electrons.max + (c.electrons.offset ?? 0) > cap) at(`${c.electrons.max} electrons but room for ${cap}`);
    if (c.electrons.start < c.electrons.min || c.electrons.start > c.electrons.max) at('start value outside the electron range');
  }
  for (const t of c.transitions ?? []) for (const e of [t.from, t.to]) if (!s.curves.some((k) => k.id === e)) at(`transition: no level ${e}`);
  if (c.noncrossing) for (const p of s.curves) for (const q of s.curves) {
    if (p.id >= q.id || !p.sym || p.sym !== q.sym) continue;
    const sg = new Set(p.y.map((y, i) => Math.sign(y - q.y[i])).filter(Boolean));
    if (sg.size > 1) at(`${p.id} and ${q.id} have the same symmetry but cross`);
  }
  return out;
}
/** options of a "levels" case: electron numbers, spin states, further sliders at both ends, examples with sources, 3D shapes */
export async function checkCase(c: LevelCase): Promise<string[]> {
  const out: string[] = [];
  const at = (m: string) => out.push(`${c.id}: ${m}`);
  const ends = (c.extra ?? []).flatMap((q) => [q.min, q.max].map((v) => ({ ...extraStart(c), [q.id]: v })));
  for (const extra of [extraStart(c), ...ends]) {
    const s = await loadCurves(c, extra);
    if (extra !== ends[0]) out.push(...checkCurves(c, s));
    if (s.base && (s.base.length !== s.x.length || s.base.some((y) => !Number.isFinite(y)))) at('base: one finite value per grid point');
    if (!c.electrons) continue;
    for (let n = c.electrons.min; n <= c.electrons.max; n++) for (const high of c.spins ? [false, true] : [false]) {
      for (const i of [0, s.x.length >> 1, s.x.length - 1]) { const o = occupation(c, s, s.curves.map((q) => q.y[i]), n, high); if (o.reduce((a, b) => a + b, 0) !== n + (c.electrons.offset ?? 0) || o.some((k, j) => k < 0 || k > s.curves[j].cap!)) at(`${n} electrons are not conserved`); }
      if (totals(c, s, n, high).some((y) => !Number.isFinite(y))) at('the sum is not finite');
      if (c.table) for (const x of [s.x[0], s.x[s.x.length - 1]]) if (c.table({ x, best: { x, gain: 0 }, n, high, extra }).some(([a, b]) => !a || !b || /NaN|Infinity|undefined/.test(b))) at('side table');
    }
    const [lo, hi] = [s.x[0], s.x[s.x.length - 1]];
    for (const e of c.examples ?? []) {
      if (!e.src) at(`${e.name}: source missing`);
      if (e.x && !(lo - 1e-9 <= e.x[0] && e.x[0] <= e.x[1] && e.x[1] <= hi + 1e-9)) at(`${e.name}: value outside the range`);
      if (c.electrons && (e.e < c.electrons.min || e.e > c.electrons.max)) at(`${e.name}: electron number outside the range`);
    }
    if (c.shape && extra !== ends[0]) for (const x of [lo, (lo + hi) / 2, hi]) for (const q of s.curves) if (!c.shape.orbital(q.id, x).c.every(Number.isFinite)) at(`${q.id}: orbital at ${x}`);
    if (c.sel && !s.curves.some((q) => q.id === c.sel)) at(`no level ${c.sel}`);
  }
  return [...new Set(out)];
}
/** checks that need no curves */
export function checkCorrelationData(d: CorrelationData): string[] {
  const out: string[] = [];
  if (d.mode === 'levels') {
    if (!d.cases?.length) out.push('no cases');
    for (const c of d.cases ?? []) if (!c.note || !c.x?.label || !c.y?.label) out.push(`${c.id}: label or note missing`);
    return out;
  }
  const [lo, hi] = d.mode === 'orgel' ? [1, 9] : [2, 8];
  if (!d.configs.length || d.configs.some((n) => !Number.isInteger(n) || n < lo || n > hi)) out.push(`configs must lie in ${lo} … ${hi}`);
  if (!(d.range > 0) || !(d.ratio > 0)) out.push('range / ratio');
  if (d.mode === 'tanabe') for (const c of d.complexes) {
    if (!d.configs.includes(c.n)) out.push(`${c.id}: d${c.n} is not offered`);
    if (c.bands.length < 2) out.push(`${c.id}: two bands are needed for Δ and B`);
    if (!c.src) out.push(`${c.id}: source missing`);
  }
  return out;
}
/** value of a curve between grid points (linear) */
export function valueAt(x: number[], y: number[], at: number): number {
  if (at <= x[0]) return y[0];
  const i = x.findIndex((v) => v >= at);
  if (i < 0) return y[y.length - 1];
  return y[i - 1] + ((y[i] - y[i - 1]) * (at - x[i - 1])) / (x[i] - x[i - 1]);
}
/** electrons in every level when they are filled from below */
export function fill(E: number[], cap: number[], n: number): number[] {
  const occ = E.map(() => 0);
  for (const i of E.map((_, i) => i).sort((a, b) => E[a] - E[b])) { occ[i] = Math.min(n, cap[i]); n -= occ[i]; }
  return occ;
}
/** the same, but levels with the same number ≥ 0 in `sets` are filled together with as many parallel spins as possible (cap = 2 × degeneracy) */
export function fillSets(E: number[], cap: number[], n: number, sets: number[]): number[] {
  const groups = new Map<string, number[]>();
  E.forEach((_, i) => { const k = sets[i] >= 0 ? `s${sets[i]}` : `l${i}`; groups.set(k, [...(groups.get(k) ?? []), i]); });
  const occ = E.map(() => 0);
  for (const g of [...groups.values()].map((q) => q.sort((a, b) => E[a] - E[b])).sort((a, b) => E[a[0]] - E[b[0]]))
    for (const f of [0.5, 1]) for (const i of g) { const k = Math.min(n, f * cap[i] - occ[i]); occ[i] += k; n -= k; }
  return occ;
}
/** electrons in the levels of a case for the number n of its control */
export function occupation(c: LevelCase, s: CurveSet, E: number[], n: number, high = false): number[] {
  const cap = s.curves.map((q) => q.cap ?? 0), m = n + (c.electrons?.offset ?? 0);
  if (!c.spins) return fill(E, cap, m);
  return fillSets(E, cap, m, s.curves.map((q) => (high ? (c.spins!.high.includes(q.id) ? 0 : -1) : (c.spins!.low ?? []).findIndex((g) => g.includes(q.id)))));
}
/** energy curve of a case: occupied levels plus `base` */
export const totals = (c: LevelCase, s: CurveSet, n: number, high = false): number[] => s.x.map((_, i) => { const E = s.curves.map((q) => q.y[i]); return occupation(c, s, E, n, high).reduce((t, o, k) => t + o * E[k], s.base?.[i] ?? 0); });
/** sum of the occupied level energies at every grid point */
export const levelSum = (s: CurveSet, n: number) => s.x.map((_, i) => { const E = s.curves.map((c) => c.y[i]); const o = fill(E, s.curves.map((c) => c.cap ?? 0), n); return E.reduce((t, e, k) => t + e * o[k], 0); });

const FITS = new Map<string, BandFit>();
/** Δ and B of a complex from its bands (cached) */
export function fitOf(c: ComplexBands): BandFit {
  if (!FITS.has(c.id)) FITS.set(c.id, fitBands(c.n, c.bands));
  return FITS.get(c.id)!;
}
