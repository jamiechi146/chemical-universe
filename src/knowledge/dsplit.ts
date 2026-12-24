// d-orbital splitting in ideal coordination geometries (type "d-splitting"), pure functions without DOM.
// Level energies come from the angular overlap model shared with the reaction pages (src/engine/dlevels.ts).
// Two choices of the energy zero:
//   'ion'  – angular overlap / ligand field: zero = d orbitals of the free ion; σ and π antibonding raise the levels,
//            so their sum is Σ(e_σ + 2e_π) over the ligands and is NOT zero;
//   'mean' – crystal field: zero = average of the five levels (barycentre), so the five shifts add up to zero.
// Energies in 10³ cm⁻¹. Electrons: orbital energies plus a mean pairing energy P for every electron pair.
import { D_NAMES, aomMatrix, fall, piF, sigma, tangents, type DName, type LigandField } from '../engine/dlevels.ts';
import type { Vec3 } from '../engine/types.ts';

export const GEOMETRIES = ['octahedral', 'elongated', 'square-planar', 'square-pyramidal', 'trigonal-bipyramidal', 'tetrahedral', 'trigonal-planar', 'linear'] as const;
export type Geometry = (typeof GEOMETRIES)[number];
export type Zero = 'ion' | 'mean';
export type SpinChoice = 'auto' | 'high' | 'low';
export { D_NAMES, type DName };

const X: Vec3 = [1, 0, 0];
const mX: Vec3 = [-1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const mY: Vec3 = [0, -1, 0];
const Z: Vec3 = [0, 0, 1];
const mZ: Vec3 = [0, 0, -1];
const R3 = Math.sqrt(3);
const T = 1 / R3;
const TRI: Vec3[] = [X, [-0.5, R3 / 2, 0], [-0.5, -R3 / 2, 0]];
/** unit vectors to the ligands; z is the main axis, the ligands of the square lie on ±x and ±y */
const DIRS: Record<Geometry, Vec3[]> = {
  octahedral: [Z, X, Y, mX, mY, mZ],
  elongated: [Z, X, Y, mX, mY, mZ],
  'square-planar': [X, Y, mX, mY],
  'square-pyramidal': [Z, X, Y, mX, mY],
  'trigonal-bipyramidal': [Z, ...TRI, mZ],
  tetrahedral: [[T, T, T], [-T, -T, T], [T, -T, -T], [-T, T, -T]],
  'trigonal-planar': TRI,
  linear: [Z, mZ],
};

export interface Ligand extends LigandField {
  /** metal–ligand distance relative to the reference distance */
  r: number;
}

/** ligands of a geometry; q = relative length of the two axial bonds (only 'elongated') */
export function ligandsOf(geo: Geometry, es: number, ep: number, q = 1): Ligand[] {
  return DIRS[geo].map((dir) => {
    const r = geo === 'elongated' && Math.abs(dir[2]) > 0.9 ? q : 1;
    const f = fall(r, 1);
    return { dir, s: es * f, p: ep * f, r };
  });
}

/** energies in the order of D_NAMES, zero = free ion. In all geometries above the matrix is diagonal in the real d orbitals. */
export const levels = (L: LigandField[]): number[] => aomMatrix(L).map((row, i) => row[i]);
/** largest off-diagonal element (0 for the geometries above; used by the check) */
export const offDiagonal = (L: LigandField[]): number => Math.max(...aomMatrix(L).flatMap((row, i) => row.map((x, j) => (i === j ? 0 : Math.abs(x)))));
export const mean = (E: number[]): number => E.reduce((a, b) => a + b, 0) / E.length;
/** Σ(e_σ + 2e_π): by how much all five levels together lie above the free ion */
export const traceOf = (L: LigandField[]): number => L.reduce((a, l) => a + l.s + 2 * l.p, 0);

/** angular factors of one ligand for one d orbital */
export function factors(dir: Vec3, orb: DName): { sigma: number; pi: Vec3; pi2: number } {
  const k = D_NAMES.indexOf(orb);
  const [t1, t2] = tangents(dir);
  const [a, b] = [piF(dir, t1)[k], piF(dir, t2)[k]];
  const pi: Vec3 = [a * t1[0] + b * t2[0], a * t1[1] + b * t2[1], a * t1[2] + b * t2[2]];
  return { sigma: sigma(dir)[k], pi, pi2: a * a + b * b };
}

/* ---------- electrons ---------- */
export interface Filling {
  /** electrons in each orbital, order of D_NAMES */
  occ: number[];
  unpaired: number;
  pairs: number;
  /** Σ n_i E_i with the zero of E */
  orbital: number;
  /** orbital energy + P · pairs */
  total: number;
}

/** groups of degenerate orbitals, lowest first */
export function groups(E: number[]): number[][] {
  const tol = 1e-6 * Math.max(1, ...E.map(Math.abs));
  const out: number[][] = [];
  for (const i of [0, 1, 2, 3, 4].sort((a, b) => E[a] - E[b] || a - b)) {
    const g = out[out.length - 1];
    if (g && E[i] - E[g[0]] < tol) g.push(i);
    else out.push([i]);
  }
  return out;
}

const finish = (E: number[], occ: number[], P: number): Filling => {
  const pairs = occ.filter((x) => x === 2).length;
  const orbital = occ.reduce((a, x, i) => a + x * E[i], 0);
  return { occ, unpaired: occ.filter((x) => x === 1).length, pairs, orbital, total: orbital + P * pairs };
};

/** best filling for each possible number of unpaired electrons, most unpaired first */
export function spinStates(E: number[], n: number, P: number): Filling[] {
  const order = groups(E).flat();
  const out: Filling[] = [];
  for (let u = Math.min(n, 10 - n); u >= 0; u -= 2) {
    const occ = [0, 0, 0, 0, 0];
    const pairs = (n - u) / 2;
    order.forEach((i, k) => (occ[i] = k < pairs ? 2 : k < pairs + u ? 1 : 0));
    out.push(finish(E, occ, P));
  }
  return out;
}

/** low spin: fill level by level, Hund's rule only inside a degenerate set */
export function lowSpin(E: number[], n: number, P: number): Filling {
  const occ = [0, 0, 0, 0, 0];
  let left = n;
  for (const g of groups(E)) {
    for (const i of g) if (left > 0) (occ[i]++, left--);
    for (const i of g) if (left > 0) (occ[i]++, left--);
  }
  return finish(E, occ, P);
}

export function fillD(E: number[], n: number, P: number, spin: SpinChoice): Filling {
  if (spin === 'low') return lowSpin(E, n, P);
  const all = spinStates(E, n, P);
  return spin === 'high' ? all[0] : all.reduce((a, b) => (b.total < a.total - 1e-9 ? b : a));
}

/** ligand field stabilization energy: orbital energy measured from the average of the five levels */
export const lfse = (E: number[], f: Filling): number => f.orbital - mean(E) * f.occ.reduce((a, b) => a + b, 0);

/**
 * angular overlap balance: 2 σ electrons per ligand (and, for π donors, 4 π electrons) go down by what the d orbitals
 * go up; d electrons in the antibonding levels cancel part of it
 */
export const ligandGain = (L: LigandField[]): number => -L.reduce((a, l) => a + 2 * l.s + 4 * Math.max(0, l.p), 0);

/* ---------- item data ---------- */
export interface Preset {
  id: string;
  label: string;
  /** Δo (10³ cm⁻¹), or e_σ and e_π */
  D?: number;
  es?: number;
  ep?: number;
  P?: number;
  n: number;
  /** measured number of unpaired electrons, where a source states it */
  unpaired?: number;
  note?: string;
  source: string;
}
export type Control = 'set' | 'geo' | 'orb' | 'lob' | 'D' | 'es' | 'ep' | 'q' | 'n' | 'spin' | 'P' | 'zero';
export interface SplitData {
  geometries: Geometry[];
  controls: Control[];
  /** extra picture or table in the side panel */
  side: 'zero' | 'geometry' | 'spin' | 'ligands';
  presets?: Preset[];
}
export const RANGE = { D: [4, 40, 0.1], es: [0, 12, 0.05], ep: [-2.5, 2.5, 0.05], q: [1, 1.8, 0.02], P: [8, 32, 0.1] } as const;

export function checkSplitData(d: unknown): string[] {
  const p: string[] = [];
  const x = d as SplitData;
  if (!x || !Array.isArray(x.geometries) || !Array.isArray(x.controls)) return ['data: geometries / controls missing'];
  for (const g of x.geometries) if (!GEOMETRIES.includes(g)) p.push(`unknown geometry ${g}`);
  if (x.controls.length < 2) p.push('fewer than two controls');
  if (x.controls.includes('D') && (x.controls.includes('es') || x.controls.includes('ep'))) p.push('use either D or e_σ / e_π');
  if (x.controls.includes('q') && !x.geometries.includes('elongated')) p.push('q without the elongated geometry');
  for (const s of x.presets ?? []) {
    if (!s.source) p.push(`preset ${s.id}: no source`);
    if ((s.D === undefined) === (s.es === undefined)) p.push(`preset ${s.id}: give either D or es`);
    for (const k of ['D', 'es', 'ep', 'P'] as const) if (s[k] !== undefined && (s[k]! < RANGE[k][0] || s[k]! > RANGE[k][1])) p.push(`preset ${s.id}: ${k} outside the slider`);
    if (!Number.isInteger(s.n) || s.n < 0 || s.n > 10) p.push(`preset ${s.id}: n`);
  }
  return p;
}
