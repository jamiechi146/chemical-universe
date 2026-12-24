// Qualitative d-orbital splitting from the angular overlap model (AOM): each ligand raises the d orbitals by
// e_σ·F_σ² + e_π·F_π², summed as a 5 × 5 matrix so that any geometry can be used, including the distorted ones
// that occur while a reaction runs. Octahedron: Δ = 3e_σ − 4e_π; tetrahedron: 4/9 of that.
// Shared by the mechanism page (levels follow the animation) and the "d-splitting" visualization type.
import { eigh } from '../chem/linalg.ts';
import { vcross, vdot, vlen, vnorm, vsub } from './geom.ts';
import type { FieldDef, Vec3 } from './types.ts';

export const D_NAMES = ['z²', 'x²−y²', 'xz', 'yz', 'xy'] as const;
export type DName = (typeof D_NAMES)[number];
const R3 = Math.sqrt(3);

/** F_σ: value of each real d orbital in the direction (x, y, z), 1 for d(z²) along z */
export const sigma = ([x, y, z]: Vec3): number[] => [(3 * z * z - 1) / 2, (R3 / 2) * (x * x - y * y), R3 * x * z, R3 * y * z, R3 * x * y];
/** F_π for a unit tangent t: tangential derivative of F_σ divided by √3 */
export const piF = ([x, y, z]: Vec3, [a, b, c]: Vec3): number[] => [
  (2 * z * c - x * a - y * b) / R3,
  x * a - y * b,
  z * a + x * c,
  z * b + y * c,
  y * a + x * b,
];

export interface LigandField {
  /** direction from the metal, in the axes used for naming the orbitals */
  dir: Vec3;
  s: number;
  p: number;
}

export interface DLevel {
  E: number;
  /** orbital with the largest share */
  name: DName;
  /** coefficients in the order of D_NAMES */
  c: number[];
}

/** two unit tangents perpendicular to the unit vector u (directions of the ligand π orbitals) */
export function tangents(u: Vec3): [Vec3, Vec3] {
  const h: Vec3 = Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const t1 = vnorm(vcross(u, h));
  return [t1, vcross(u, t1)];
}

/** AOM matrix in the basis D_NAMES: Σ over ligands of e_σ F_σ F_σᵀ + e_π (F_π1 F_π1ᵀ + F_π2 F_π2ᵀ) */
export function aomMatrix(ligands: LigandField[]): number[][] {
  const M = Array.from({ length: 5 }, () => new Array<number>(5).fill(0));
  for (const L of ligands) {
    const u = vnorm(L.dir);
    const [t1, t2] = tangents(u);
    const f = sigma(u);
    const g1 = piF(u, t1);
    const g2 = piF(u, t2);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) M[i][j] += L.s * f[i] * f[j] + L.p * (g1[i] * g1[j] + g2[i] * g2[j]);
  }
  return M;
}

export function dLevels(ligands: LigandField[]): DLevel[] {
  const e = eigh(aomMatrix(ligands));
  // name each level by its largest component, every orbital once
  const free = new Set<number>([0, 1, 2, 3, 4]);
  return e.values.map((E, i) => {
    const c = e.vectors[i];
    let k = -1;
    for (const j of free) if (k < 0 || Math.abs(c[j]) > Math.abs(c[k]) + 1e-9) k = j;
    free.delete(k);
    return { E, name: D_NAMES[k], c };
  });
}

/** electrons in each level (lowest first) for n electrons with u of them unpaired */
export function occupy(n: number, u: number): number[] {
  const pairs = (n - u) / 2;
  return [0, 1, 2, 3, 4].map((i) => (i < pairs ? 2 : i < pairs + u ? 1 : 0));
}

/** can n d electrons have u unpaired? `mm` of them are paired with electrons of other metals (metal–metal bonds), each in an orbital of its own */
export const spinPossible = (n: number, u: number, mm = 0) => n >= mm && n <= 10 && u >= 0 && (n - mm - u) % 2 === 0 && u <= Math.min(n, 10 - n) - mm;

/** e_σ and e_π fall off steeply with the metal–ligand distance (taken as r⁻⁵) */
export const fall = (r: number, r0: number) => Math.pow(r0 / r, 5);

/** d levels of a metal centre at the given positions; the local z (and x) axes come from the field definition */
export function levelsAt(F: FieldDef, P: (id: string) => Vec3): DLevel[] {
  const M = P(F.metal);
  const z = vnorm(vsub(P(F.z), M));
  let x: Vec3 = F.x ? vsub(P(F.x), M) : Math.abs(z[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const k = vdot(x, z);
  x = vnorm([x[0] - k * z[0], x[1] - k * z[1], x[2] - k * z[2]]);
  const y = vcross(z, x);
  return dLevels(
    F.ligands.map((L) => {
      const d = vsub(P(L.a), M);
      const f = fall(vlen(d), L.r0);
      return { dir: [vdot(d, x), vdot(d, y), vdot(d, z)] as Vec3, s: L.s * f, p: (L.p ?? 0) * f };
    }),
  );
}
