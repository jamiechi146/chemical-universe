// Hybrid orbitals of a second-row atom: orthonormal combinations of 2s, 2p_x, 2p_y, 2p_z (pure functions,
// used by the "hybrid-orbital" visualization type and the validation script).
//
// Conventions: coefficient vectors are [s, p_x, p_y, p_z]. The 2s function is taken with the sign that
// makes it positive in the valence region (the hydrogen-like 2s is negative outside its radial node, so the
// sampled function is −ψ_200); p_x, p_y, p_z are the real orbitals m = +1, −1, 0 of src/knowledge/hydrogen.ts.
// An equivalent hybrid s + λp (λ² = 1, 2, 3 for sp, sp², sp³) has s character 1/(1 + λ²); two equivalent
// hybrids make the angle θ with 1 + λ² cos θ = 0 (Coulson).

export type HybridKind = 'sp3' | 'sp2' | 'sp';

export interface HybridSet {
  kind: HybridKind;
  /** λ² of the equivalent hybrids */
  lambda2: number;
  /** hybrid orbitals, [s, px, py, pz] */
  hybrids: number[][];
  /** unhybridized p orbitals left over, [s, px, py, pz] */
  leftover: number[][];
  /** labels of the leftover p orbitals */
  leftoverLabels: string[];
}

const r2 = Math.SQRT2;
const r3 = Math.sqrt(3);
const r6 = Math.sqrt(6);

export const HYBRID_SETS: Record<HybridKind, HybridSet> = {
  // tetrahedral: directions (1,1,1), (1,−1,−1), (−1,1,−1), (−1,−1,1)
  sp3: {
    kind: 'sp3',
    lambda2: 3,
    hybrids: [
      [0.5, 0.5, 0.5, 0.5],
      [0.5, 0.5, -0.5, -0.5],
      [0.5, -0.5, 0.5, -0.5],
      [0.5, -0.5, -0.5, 0.5],
    ],
    leftover: [],
    leftoverLabels: [],
  },
  // trigonal, in the xy plane; p_z left over
  sp2: {
    kind: 'sp2',
    lambda2: 2,
    hybrids: [
      [1 / r3, 2 / r6, 0, 0],
      [1 / r3, -1 / r6, 1 / r2, 0],
      [1 / r3, -1 / r6, -1 / r2, 0],
    ],
    leftover: [[0, 0, 0, 1]],
    leftoverLabels: ['2p_z'],
  },
  // linear, along x; p_y and p_z left over
  sp: {
    kind: 'sp',
    lambda2: 1,
    hybrids: [
      [1 / r2, 1 / r2, 0, 0],
      [1 / r2, -1 / r2, 0, 0],
    ],
    leftover: [
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ],
    leftoverLabels: ['2p_y', '2p_z'],
  },
};

/** direction (unit vector) of a hybrid: its p part */
export function direction(h: number[]): [number, number, number] {
  const l = Math.hypot(h[1], h[2], h[3]) || 1;
  return [h[1] / l, h[2] / l, h[3] / l];
}

/** s character (fraction) of a hybrid */
export const sCharacter = (h: number[]) => (h[0] * h[0]) / h.reduce((a, b) => a + b * b, 0);

/** Coulson: angle (degrees) between two equivalent hybrids s + λp */
export const coulsonAngle = (lambda2: number) => (Math.acos(-1 / lambda2) * 180) / Math.PI;

/** angle (degrees) between the directions of two hybrids */
export function angleBetween(a: number[], b: number[]): number {
  const [x, y] = [direction(a), direction(b)];
  const d = Math.max(-1, Math.min(1, x[0] * y[0] + x[1] * y[1] + x[2] * y[2]));
  return (Math.acos(d) * 180) / Math.PI;
}

/** effective nuclear charge of carbon 2s / 2p by Slater's rules: 6 − (2 × 0.85 + 3 × 0.35) */
export const Z_CARBON = 3.25;

/** the hydrogen-like terms of a hybrid for the orbital sampler (2s with the valence-positive sign) */
export function terms(h: number[]): { n: number; l: number; m: number; c: number }[] {
  return [
    { n: 2, l: 0, m: 0, c: -h[0] },
    { n: 2, l: 1, m: 1, c: h[1] },
    { n: 2, l: 1, m: -1, c: h[2] },
    { n: 2, l: 1, m: 0, c: h[3] },
  ].filter((t) => t.c !== 0);
}

/* ---------- data of the "hybrid-orbital" visualization type ---------- */

export interface HybridData {
  /** hybridizations offered, in this order */
  kinds: HybridKind[];
}

export function checkHybridData(d: unknown): string[] {
  const x = d as Partial<HybridData> | undefined;
  if (!x || !Array.isArray(x.kinds) || !x.kinds.length) return ['hybrid-orbital: data.kinds 不能为空'];
  return x.kinds.filter((k) => !(k in HYBRID_SETS)).map((k) => `hybrid-orbital: 未知的杂化方式 ${k}`);
}
