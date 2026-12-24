// Two-orbital interactions for the "mo-diagram" visualization type (pure functions, also used by the
// validation script).
//
// 1. Two-centre overlap. Orbitals are hydrogen-like functions (or hybrids of them) on centres A = origin and
//    B = (d, 0, 0), in bohr. Overlap integrals S = ∫ φ_A φ_B dτ are integrated numerically in cylindrical
//    coordinates about the A–B axis: σ-type products are symmetric about the axis (factor 2π), π-type
//    products vary as cos²φ (factor π).
// 2. Orbital energies, qualitative: with overlap, E± = (α ± β)/(1 ± S) and β = K·S·α (Wolfsberg–Helmholz,
//    K = 1.75); without overlap (donor–acceptor picture), the 2 × 2 secular problem
//    E = (ε_d + ε_a)/2 ∓ √(Δ²/4 + β²).
import { checkPmo, type PmoData } from './pmo.ts';
import { checkAcidity, type AcidityData } from './acidity.ts';
import { checkIsolobal } from './isolobal.ts';
import { checkFragments, type FragmentData } from './fragment-mo.ts';
import { psi, radialNorm } from './hydrogen.ts';
import { checkMolecule, type MoleculeData } from './octahedral.ts';
import { checkMainGroup, type MainGroupData } from './maingroup.ts';
import { HYBRID_SETS, Z_CARBON, terms as hybridTerms } from './hybrid.ts';

export type OverlapKind = 'ss' | 'pp-sigma' | 'pp-pi' | 'sp3-sigma';

export interface Term {
  n: number;
  l: number;
  m: number;
  c: number;
}

export interface Fragment {
  /** orbital on A; the orbital on B is its mirror image through the plane x = d/2 (pointing back at A) */
  termsA: Term[];
  termsB: Term[];
  Z: number;
  /** σ (symmetric about the axis) or π (one nodal plane containing the axis) */
  type: 'sigma' | 'pi';
}

/** an sp³ hybrid pointing along +x: (s + √3 p_x)/2 */
const SP3_X = [0.5, Math.sqrt(3) / 2, 0, 0];

export function fragment(kind: OverlapKind): Fragment {
  switch (kind) {
    case 'ss':
      return { termsA: [{ n: 1, l: 0, m: 0, c: 1 }], termsB: [{ n: 1, l: 0, m: 0, c: 1 }], Z: 1, type: 'sigma' };
    case 'pp-sigma':
      // p_x on A points at B; on B the orbital pointing at A is −p_x
      return { termsA: [{ n: 2, l: 1, m: 1, c: 1 }], termsB: [{ n: 2, l: 1, m: 1, c: -1 }], Z: Z_CARBON, type: 'sigma' };
    case 'pp-pi':
      return { termsA: [{ n: 2, l: 1, m: 0, c: 1 }], termsB: [{ n: 2, l: 1, m: 0, c: 1 }], Z: Z_CARBON, type: 'pi' };
    case 'sp3-sigma': {
      const a = hybridTerms(SP3_X);
      return { termsA: a, termsB: a.map((t) => ({ ...t, c: t.m === 1 ? -t.c : t.c })), Z: Z_CARBON, type: 'sigma' };
    }
  }
}

const value = (terms: Term[], Z: number, x: number, y: number, z: number, norms: number[]) =>
  terms.reduce((s, t, i) => s + t.c * psi(t.n, t.l, t.m, Z, x, y, z, norms[i]), 0);

/** S = ∫ φ_A φ_B dτ by Simpson's rule in (x, ρ) */
export function overlap(f: Fragment, d: number, nx = 240, nr = 120): number {
  const nA = f.termsA.map((t) => radialNorm(t.n, t.l, f.Z));
  const nB = f.termsB.map((t) => radialNorm(t.n, t.l, f.Z));
  const reach = 24 / f.Z;
  const x0 = -reach;
  const x1 = d + reach;
  const hx = (x1 - x0) / nx;
  const hr = reach / nr;
  const w = (i: number, n: number) => (i === 0 || i === n ? 1 : i % 2 ? 4 : 2);
  let s = 0;
  for (let i = 0; i <= nx; i++) {
    const x = x0 + i * hx;
    for (let j = 0; j <= nr; j++) {
      const r = j * hr;
      if (r === 0) continue; // the integrand carries a factor ρ
      // σ: sample in the xy plane (φ = 0); π: sample on the +z side (cos φ = 1)
      const [y, z] = f.type === 'sigma' ? [r, 0] : [0, r];
      const a = value(f.termsA, f.Z, x, y, z, nA);
      const b = value(f.termsB, f.Z, x - d, y, z, nB);
      s += w(i, nx) * w(j, nr) * a * b * r;
    }
  }
  return s * (hx / 3) * (hr / 3) * (f.type === 'sigma' ? 2 * Math.PI : Math.PI);
}

/** closed-form overlaps for checking: Slater 1s–1s and 2p–2p (the hydrogen-like 2p is a Slater 2p, ζ = Z/2) */
export const analyticOverlap = {
  ss: (R: number) => Math.exp(-R) * (1 + R + (R * R) / 3),
  /** p = ζR */
  ppPi: (p: number) => Math.exp(-p) * (1 + p + (2 * p * p) / 5 + (p ** 3) / 15),
  ppSigma: (p: number) => Math.exp(-p) * (-1 - p - (p * p) / 5 + (2 * p ** 3) / 15 + (p ** 4) / 15),
};

/** qualitative orbital energies with overlap (Wolfsberg–Helmholz, α < 0 in units of |α|) */
export function whEnergies(S: number, K = 1.75): { bonding: number; antibonding: number } {
  const alpha = -1;
  const beta = K * S * alpha;
  return { bonding: (alpha + beta) / (1 + S), antibonding: (alpha - beta) / (1 - S) };
}

/** two-level interaction without overlap: donor ε_d (filled), acceptor ε_a, coupling β */
export function twoLevel(ed: number, ea: number, beta: number) {
  const mid = (ed + ea) / 2;
  const half = Math.sqrt(((ea - ed) / 2) ** 2 + beta * beta);
  return { lower: mid - half, upper: mid + half, shift: mid - half - Math.min(ed, ea) };
}

/**
 * Hyperconjugation of an empty (cation) or singly occupied (radical) p orbital with adjacent C–H bonds.
 * Each C–H σ orbital couples with β_i = β₀ cos θ_i (θ_i: dihedral between the C–H bond and the p axis).
 * Donors of equal energy couple through one combination with β_eff² = Σ β_i², so the problem stays 2 × 2.
 * Values are illustrative units (ε_σ = −Δ, ε_p = 0).
 */
export const HC = { delta: 1.2, beta0: 0.6 };
export function hyperconjugation(thetas: number[], electronsInP: 0 | 1) {
  const b2 = thetas.reduce((s, th) => s + (HC.beta0 * Math.cos(th)) ** 2, 0);
  const t2 = twoLevel(-HC.delta, 0, Math.sqrt(b2));
  const down = -HC.delta - t2.lower; // stabilization of the bonding combination (≥ 0)
  // two electrons go down by `down`; a third electron (radical) goes up by the same amount
  const stabilization = 2 * down - (electronsInP === 1 ? down : 0);
  return { beta2: b2, lower: t2.lower, upper: t2.upper, stabilization, secondOrder: (2 - electronsInP) * (b2 / HC.delta) };
}

/** dihedral angles of the three C–H bonds of a methyl group rotated by θ */
export const methylAngles = (theta: number) => [theta, theta + (2 * Math.PI) / 3, theta + (4 * Math.PI) / 3];

/**
 * Two orbitals of different energy with overlap: solves det(H − ES) = 0 for H = [[a, b], [b, c]],
 * S = [[1, s], [s, 1]], with b = K·s·(a + c)/2 (Wolfsberg–Helmholz).
 */
export function generalTwoLevel(a: number, c: number, s: number, K = 1.75): { lower: number; upper: number; b: number } {
  const b = (K * s * (a + c)) / 2;
  const A = 1 - s * s;
  const B = -(a + c - 2 * b * s);
  const C = a * c - b * b;
  const disc = Math.sqrt(Math.max(0, B * B - 4 * A * C));
  return { lower: (-B - disc) / (2 * A), upper: (-B + disc) / (2 * A), b };
}

/**
 * Frontier-orbital interaction (illustrative units): a filled donor orbital (HOMO) at −1 − gap/2 and an acceptor
 * orbital at −1 + gap/2, overlap s.
 *   2 electrons (HOMO–LUMO, acceptor empty): overlap neglected in the secular problem (Hückel-type), coupling
 *     β = −K·s; dE = −(√(gap² + 4β²) − gap), whose second-order limit is −2β²/gap.
 *   4 electrons (HOMO–HOMO, both filled): without overlap the shifts cancel exactly, so overlap is kept
 *     (det(H − ES) = 0, Wolfsberg–Helmholz); the net change is positive — closed-shell repulsion.
 * dE < 0 is stabilizing.
 */
export function fmo(gap: number, s: number, electrons: 2 | 4, K = 1.75) {
  const hi = -1 + gap / 2;
  const lo = -1 - gap / 2;
  if (electrons === 2) {
    const beta = -K * s;
    const t2 = twoLevel(lo, hi, beta);
    return { donor: lo, acceptor: hi, lower: t2.lower, upper: t2.upper, dE: 2 * (t2.lower - lo), secondOrder: gap > 0 ? (-2 * beta * beta) / gap : -Infinity };
  }
  const t2 = generalTwoLevel(lo, hi, s, K);
  return { donor: lo, acceptor: hi, lower: t2.lower, upper: t2.upper, dE: 2 * (t2.lower - lo) + 2 * (t2.upper - hi), secondOrder: NaN };
}

/**
 * Stereoelectronic donor → acceptor interaction across a C–C (or C–O) bond as a function of the dihedral θ between
 * the donor orbital and the acceptor bond (θ = 180°: antiperiplanar, 0°: synperiplanar). The overlap goes as |cos θ|,
 * but the large back lobe of σ* faces the antiperiplanar donor, so the synperiplanar overlap is scaled by `front`
 * (illustrative 0.5). Stabilization of the two donor electrons from the 2 × 2 problem (no overlap integral).
 */
export function stereoelectronic(thetaDeg: number, delta: number, beta0 = 0.6, front = 0.5) {
  const c = Math.cos((thetaDeg * Math.PI) / 180);
  const overlap = c < 0 ? -c : c * front;
  const t2 = twoLevel(-delta, 0, beta0 * overlap);
  return { overlap, lower: t2.lower, upper: t2.upper, stabilization: 2 * (-delta - t2.lower) };
}

export interface StereoPreset {
  id: string;
  /** label (content) */
  label: string;
  donor: string;
  acceptor: string;
  /** donor–acceptor energy gap (illustrative units) */
  delta: number;
  /** what the dihedral means for this example (content) */
  note: string;
}

/* ---------- data of the "mo-diagram" visualization type ---------- */

export type MoData =
  | { mode: 'two-centre'; kinds: OverlapKind[] }
  | { mode: 'hyperconjugation' }
  | { mode: 'fmo' }
  | { mode: 'stereo'; presets: StereoPreset[] }
  | MoleculeData
  | MainGroupData
  | FragmentData;

export function checkMoData(d: unknown): string[] {
  const x = d as Partial<{ mode: string; kinds: string[] }> | undefined;
  if (x?.mode === 'pmo') return checkPmo(d as PmoData);
  if (x?.mode === 'acidity') return checkAcidity(d as AcidityData);
  if (x?.mode === 'isolobal') return checkIsolobal(d);
  if (!x || !['two-centre', 'hyperconjugation', 'fmo', 'stereo', 'molecule', 'main-group', 'fragments'].includes(x.mode as string)) return ['mo-diagram: data.mode 必须是 two-centre、hyperconjugation、fmo、stereo、molecule、main-group 或 fragments'];
  if (x.mode === 'molecule') return checkMolecule(d);
  if (x.mode === 'main-group') return checkMainGroup(d);
  if (x.mode === 'fragments') return checkFragments(d);
  if (x.mode === 'stereo') return (x as { presets?: StereoPreset[] }).presets?.length ? [] : ['mo-diagram: stereo 模式需要 presets'];
  if (x.mode === 'two-centre') {
    if (!Array.isArray(x.kinds) || !x.kinds.length) return ['mo-diagram: data.kinds 不能为空'];
    const ok: OverlapKind[] = ['ss', 'pp-sigma', 'pp-pi', 'sp3-sigma'];
    return x.kinds.filter((k) => !ok.includes(k as OverlapKind)).map((k) => `mo-diagram: 未知的重叠方式 ${k}`);
  }
  return [];
}

export { HYBRID_SETS };
