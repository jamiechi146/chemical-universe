// Bond dipoles as vectors (pure functions) for the "dipoles" mode of the visualization type "molecule-3d".
// A bond vector points from the less to the more electronegative atom; its length is the electronegativity
// difference (configuration-energy scale). This is a picture of direction and relative size, not a dipole moment
// in debye: real moments also depend on distances, charges and lone pairs, and are only quoted when measured.
import type { Vec } from './symmetry.ts';
import type { ShapeMol } from './shape-molecules.ts';

/** electronegativities (Pauling units) from Miessler, Fischer, Tarr, Inorganic Chemistry 5e, Table 3.5 */
export const CHI: Record<string, number> = { H: 2.3, B: 2.051, C: 2.544, N: 3.066, O: 3.61, F: 4.193, P: 2.253, S: 2.589, Cl: 2.869, Br: 2.685, Xe: 2.582 };

export interface DipoleMol {
  /** id in shape-molecules.ts */
  id: string;
  /** measured dipole moment in debye with its source; left out where symmetry forbids one or no value was read */
  mu?: number;
  source?: string;
  /** remark shown with the conclusion (content language) */
  note?: string;
  /** lone pairs on the central atom (atom 0) */
  lone?: number;
}
export interface DipoleData {
  mode: 'dipoles';
  molecules: DipoleMol[];
}

export interface BondVector {
  /** tail (positive end) and head (negative end): atom indices */
  from: number;
  to: number;
  v: Vec;
  size: number;
}
const vec = (m: ShapeMol, i: number): Vec => [m.atoms[i].x, m.atoms[i].y, m.atoms[i].z];
const norm = (v: Vec) => Math.hypot(v[0], v[1], v[2]);

export function bondVectors(m: ShapeMol): BondVector[] {
  return m.bonds.map(([a, b]) => {
    const d = CHI[m.atoms[b].el] - CHI[m.atoms[a].el];
    const [from, to] = d >= 0 ? [a, b] : [b, a];
    const [p, q] = [vec(m, from), vec(m, to)];
    const r: Vec = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const s = Math.abs(d) / norm(r);
    return { from, to, v: [r[0] * s, r[1] * s, r[2] * s] as Vec, size: Math.abs(d) };
  }).filter((x) => x.size > 1e-9);
}

/** directions of the lone pairs of atom 0: opposite the bonds (1), tetrahedral pair (2, bent) or +-normal (2, planar) */
export function loneDirections(m: ShapeMol, n: number): Vec[] {
  if (!n) return [];
  const u = m.bonds.filter(([a, b]) => a === 0 || b === 0).map(([a, b]) => {
    const w = vec(m, a === 0 ? b : a).map((x, k) => x - vec(m, 0)[k]) as Vec;
    const l = norm(w);
    return w.map((x) => x / l) as Vec;
  });
  const s = [0, 1, 2].map((k) => u.reduce((t, w) => t + w[k], 0)) as Vec;
  const c: Vec = [u[0][1] * u[1][2] - u[0][2] * u[1][1], u[0][2] * u[1][0] - u[0][0] * u[1][2], u[0][0] * u[1][1] - u[0][1] * u[1][0]];
  const nrm = c.map((x) => x / norm(c)) as Vec;
  if (norm(s) < 1e-6) return n === 2 ? [nrm, nrm.map((x) => -x) as Vec] : [];
  const back = s.map((x) => -x / norm(s)) as Vec;
  if (n === 1) return [back];
  const h = (109.47 / 2) * (Math.PI / 180);
  return [1, -1].map((g) => [0, 1, 2].map((k) => Math.cos(h) * back[k] + g * Math.sin(h) * nrm[k]) as Vec);
}

export const total = (vs: Vec[]): Vec => [0, 1, 2].map((k) => vs.reduce((s, v) => s + v[k], 0)) as Vec;
export const length = norm;
