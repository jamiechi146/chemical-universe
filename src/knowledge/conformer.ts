// Conformational energies for the "conformer-energy" visualization type (pure functions, also used by the
// validation script). Energies are literature data from the item's data file; the code only interpolates,
// integrates Boltzmann populations and derives geometric quantities.

export const R_GAS = 8.314462618e-3; // kJ mol⁻¹ K⁻¹

/* ---------- torsion about one bond ---------- */

/** V(φ) = a₀ + a₁cos φ + a₂cos 2φ + a₃cos 3φ, φ in degrees (0 = eclipsed / syn) */
export const torsionV = (a: number[], deg: number) => {
  const p = (deg * Math.PI) / 180;
  return a[0] + a[1] * Math.cos(p) + a[2] * Math.cos(2 * p) + a[3] * Math.cos(3 * p);
};

/** fit a₀ … a₃ through the energies at φ = 0°, 60°, 120°, 180° (exact: four points, four coefficients) */
export function fitTorsion(e0: number, e60: number, e120: number, e180: number): number[] {
  const rows = [0, 60, 120, 180].map((d) => {
    const p = (d * Math.PI) / 180;
    return [1, Math.cos(p), Math.cos(2 * p), Math.cos(3 * p)];
  });
  const A = rows.map((r, i) => [...r, [e0, e60, e120, e180][i]]);
  // Gaussian elimination with partial pivoting
  for (let c = 0; c < 4; c++) {
    let piv = c;
    for (let r = c + 1; r < 4; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    [A[c], A[piv]] = [A[piv], A[c]];
    for (let r = 0; r < 4; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let k = c; k < 5; k++) A[r][k] -= f * A[c][k];
    }
  }
  return A.map((r, i) => r[4] / r[i]);
}

/**
 * Classical Boltzmann populations over the torsion angle (uniform measure in φ): the fraction of molecules
 * with φ in each named range at temperature T (K).
 */
export function torsionPopulations(a: number[], T: number, ranges: { id: string; from: number; to: number }[]) {
  const N = 3600;
  const w = (d: number) => Math.exp(-torsionV(a, d) / (R_GAS * T));
  let total = 0;
  const acc: Record<string, number> = Object.fromEntries(ranges.map((r) => [r.id, 0]));
  for (let i = 0; i < N; i++) {
    const d = (360 * (i + 0.5)) / N;
    const x = w(d);
    total += x;
    for (const r of ranges) if (d >= r.from && d < r.to) acc[r.id] += x;
  }
  for (const k in acc) acc[k] /= total;
  return acc;
}

/* ---------- cyclohexane ---------- */

/** axial ⇌ equatorial: K = [eq]/[ax] = exp(A / RT), A in kJ/mol; returns the equatorial fraction */
export const equatorialFraction = (A: number, T: number) => {
  const K = Math.exp(A / (R_GAS * T));
  return K / (1 + K);
};

/**
 * Idealized chair cyclohexane (Å): C–C 1.53 Å, puckering ±0.25 Å; atom k at 60k°. `flip` inverts the
 * puckering (ring flip). Axial direction at atom k: along ±z on the side of its displacement; equatorial:
 * outward, tilted slightly to the opposite side.
 */
export function chair(flip: boolean) {
  const h = 0.25 * (flip ? -1 : 1);
  const r = Math.sqrt(1.53 ** 2 - 4 * h * h);
  const atoms = Array.from({ length: 6 }, (_, k) => {
    const a = (k * Math.PI) / 3;
    const z = k % 2 ? -h : h;
    return { x: r * Math.cos(a), y: r * Math.sin(a), z };
  });
  const axial = atoms.map((p) => [0, 0, Math.sign(p.z)] as const);
  const equatorial = atoms.map((p) => {
    const len = Math.hypot(p.x, p.y);
    const v = [p.x / len, p.y / len, -0.33 * Math.sign(p.z)];
    const l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l] as const;
  });
  return { atoms, axial, equatorial };
}

/* ---------- ring strain ---------- */

/** strain energy from heats of combustion per CH₂: n·(ΔH_c per CH₂ − reference) */
export const strainEnergy = (n: number, perCH2: number, ref: number) => n * (perCH2 - ref);

/** Baeyer: deviation of the internal angle of a planar n-gon from the tetrahedral angle (degrees) */
export const baeyerDeviation = (n: number) => (180 * (n - 2)) / n - 109.47;

/* ---------- data ---------- */

export interface TorsionMolecule {
  id: string;
  name: string;
  /** label of the groups on the front / back carbon at φ = 0, 120, 240 (front) and φ + 0, 120, 240 (back) */
  front: [string, string, string];
  back: [string, string, string];
  /** energies (kJ/mol) at φ = 0, 60, 120, 180 */
  e: [number, number, number, number];
  /** conformation ranges for the populations (degrees, 0–360) */
  ranges: { id: string; label: string; from: number; to: number }[];
  /** named conformations (angle in degrees, label) */
  names: { at: number; label: string }[];
}

export interface Substituent {
  id: string;
  label: string;
  /** A value (kJ/mol): ΔG° for axial → equatorial */
  A: number;
  approx?: boolean;
  tbd?: boolean;
}

export interface Ring {
  n: number;
  name: string;
  /** heat of combustion per CH₂ (kJ/mol, gas) */
  perCH2: number;
  tbd?: boolean;
}

export type ConformerData =
  | { mode: 'torsion'; molecules: TorsionMolecule[] }
  | { mode: 'ring-flip'; levels: { id: string; label: string; e: number }[]; substituents: Substituent[] }
  | { mode: 'strain'; rings: Ring[]; reference: number };

export function checkConformerData(d: unknown): string[] {
  const x = d as Partial<{ mode: string; molecules: TorsionMolecule[]; levels: unknown[]; substituents: Substituent[]; rings: Ring[]; reference: number }>;
  if (!x) return ['conformer-energy: 缺少 data'];
  if (x.mode === 'torsion') return x.molecules?.length ? x.molecules.flatMap((m) => (m.e.every(Number.isFinite) && m.ranges.length ? [] : [`conformer-energy: ${m.id} 数据不完整`])) : ['conformer-energy: molecules 不能为空'];
  if (x.mode === 'ring-flip') return x.levels?.length && x.substituents?.length ? [] : ['conformer-energy: ring-flip 需要 levels 与 substituents'];
  if (x.mode === 'strain') return x.rings?.length && Number.isFinite(x.reference) ? [] : ['conformer-energy: strain 需要 rings 与 reference'];
  return ['conformer-energy: data.mode 必须是 torsion、ring-flip 或 strain'];
}
