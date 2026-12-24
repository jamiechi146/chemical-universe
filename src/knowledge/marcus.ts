// Two-state electron-transfer model of Marcus and Hush (pure functions, no DOM). Energies in eV, reduced coordinate
// q: 0 = minimum of the reactant state, 1 = minimum of the product state, so G₁ = λq² and G₂ = λ(q − 1)² + ΔG°.

export const KB = 8.617333262e-5; // eV/K
export const HBAR = 6.582119569e-16; // eV·s
export const CM = 8065.544; // cm⁻¹ per eV
export const EV_KJ = 96.485;

export const g1 = (l: number, q: number) => l * q * q;
export const g2 = (l: number, dG: number, q: number) => l * (q - 1) ** 2 + dG;
/** adiabatic surfaces [lower, upper]: eigenvalues of ((G₁, H), (H, G₂)) */
export function adiabatic(l: number, dG: number, H: number, q: number): [number, number] {
  const a = g1(l, q), b = g2(l, dG, q);
  const s = Math.sqrt((a - b) ** 2 + 4 * H * H) / 2;
  return [(a + b) / 2 - s, (a + b) / 2 + s];
}
/** classical barrier (λ + ΔG°)²/4λ, with weak coupling */
export const barrier = (l: number, dG: number) => (l + dG) ** 2 / (4 * l);
export const crossing = (l: number, dG: number) => 0.5 + dG / (2 * l);
/** weak-coupling (non-adiabatic) rate constant in s⁻¹ inside the precursor pair */
export const rateNA = (l: number, dG: number, H: number, T: number) => ((2 * Math.PI) / HBAR) * H * H * (4 * Math.PI * l * KB * T) ** -0.5 * Math.exp(-barrier(l, dG) / (KB * T));
/** lg of the rate relative to the maximum at ΔG° = −λ */
export const lgRel = (l: number, dG: number, T: number) => -barrier(l, dG) / (KB * T * Math.LN10);
export type Region = 'normal' | 'activationless' | 'inverted';
export const region = (l: number, dG: number): Region => (Math.abs(dG + l) < 0.005 ? 'activationless' : -dG > l ? 'inverted' : 'normal');

/* mixed-valence system: r = 2H/λ, e = ΔG° between the two charge distributions (0 for a symmetrical complex) */
export type MvClass = 'I' | 'II' | 'III';
export interface MvState {
  /** minima of the lower surface, the global one first */
  min: { q: number; E: number; /** share of the extra electron on centre A */ share: number; /** vertical excitation energy */ gap: number }[];
  /** barrier from the global minimum (0 with one minimum) */
  barrier: number;
  cls: MvClass;
}
/** share of the extra electron on A (reactant state) in the lower adiabatic state */
export function shareA(l: number, e: number, H: number, q: number): number {
  const d = g2(l, e, q) - g1(l, q);
  return H < 1e-12 ? (d >= 0 ? 1 : 0) : (1 + d / Math.sqrt(d * d + 4 * H * H)) / 2;
}
export function mvState(l: number, r: number, e: number): MvState {
  const H = (r * l) / 2;
  const f = (q: number) => adiabatic(l, e, H, q)[0];
  // stationary points: q = share on B, solved on a grid of sign changes of the derivative and refined by bisection
  const df = (q: number) => q - (1 - shareA(l, e, H, q)); // dE/dq = 2λ(q − share on B)
  const N = 4001; // odd: the symmetrical point q = ½ falls between two grid points
  const at = (i: number) => -0.2 + (1.4 * i) / N;
  const minima: number[] = [], maxima: number[] = [];
  for (let i = 0; i < N; i++) {
    let a = at(i), b = at(i + 1);
    const up = df(b) > df(a);
    if (df(a) * df(b) > 0) continue;
    for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if (df(a) * df(m) <= 0) b = m; else a = m; }
    (up ? minima : maxima).push((a + b) / 2);
  }
  const min = minima.map((q) => { const [lo, hi] = adiabatic(l, e, H, q); return { q, E: lo, share: shareA(l, e, H, q), gap: hi - lo }; }).sort((x, y) => (Math.abs(x.E - y.E) < 1e-9 ? x.q - y.q : x.E - y.E));
  // with H = 0 the lower surface has a cusp at the crossing instead of a smooth maximum
  const top = min.length > 1 ? Math.max(...maxima.map(f), H < 1e-9 ? f(crossing(l, e)) : -Infinity) : min[0].E;
  return { min, barrier: top - min[0].E, cls: r < 0.01 ? 'I' : min.length > 1 || e !== 0 && r < 1 ? 'II' : 'III' };
}
/**
 * Classical band shape: Boltzmann population of the lower surface, vertical excitation, transition moment ∝ 2H/ΔE.
 * Returns the absorption (∝ energy × moment² × population) in `n` bins between 0 and `eMax`, maximum 1.
 */
export function mvSpectrum(l: number, r: number, e: number, T: number, eMax: number, n: number): number[] {
  const H = (r * l) / 2;
  const out = new Array<number>(n).fill(0);
  if (H < 1e-9) return out;
  const E0 = mvState(l, r, e).min[0].E;
  const N = 40000;
  for (let i = 0; i <= N; i++) {
    const [a, b] = adiabatic(l, e, H, -1 + (3 * i) / N);
    const k = Math.floor(((b - a) / eMax) * n);
    if (k >= 0 && k < n) out[k] += (b - a) * ((2 * H) / (b - a)) ** 2 * Math.exp(-(a - E0) / (KB * T));
  }
  const m = Math.max(...out);
  return m > 0 ? out.map((x) => x / m) : out;
}
