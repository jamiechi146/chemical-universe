// Magnetic susceptibility of isolated ions, spin-crossover compounds and exchange-coupled pairs (type "magnetism"),
// pure functions without DOM. CGS units as in the chemical literature: χ in cm³ mol⁻¹, χT in cm³ K mol⁻¹,
// energies in cm⁻¹ (exchange) or kJ mol⁻¹ (spin crossover), moments in Bohr magnetons.

// CODATA 2018 values
const NA = 6.02214076e23;
const KB = 1.380649e-23; // J/K
const HC = 6.62607015e-34 * 2.99792458e10; // J per cm⁻¹
const MUB = 9.2740100783e-21; // erg/G
/** Boltzmann constant in cm⁻¹ per K */
export const K_CM = KB / HC;
/** N_A μ_B² / 3k in cm³ K mol⁻¹: χT = CURIE · g² S(S+1) */
export const CURIE = (NA * MUB * MUB) / (3 * KB * 1e7);
/** gas constant in kJ mol⁻¹ K⁻¹ */
export const R_KJ = (NA * KB) / 1000;
/** 1 eV in cm⁻¹ */
export const EV_CM = 1.602176634e-19 / HC;

/** χT of S for one ion (Curie law) */
export const curieChiT = (S: number, g: number): number => CURIE * g * g * S * (S + 1);
/** effective moment from χT: μ_eff = √(3k/N μ_B²) √(χT) = 2.828 √(χT) */
export const muEff = (chiT: number): number => Math.sqrt(Math.max(0, chiT) / CURIE);
/** spin-only moment for u unpaired electrons, g = 2 */
export const spinOnly = (u: number): number => Math.sqrt(u * (u + 2));
/** moment for free spin and orbital momenta without spin–orbit coupling: √(4S(S+1) + L(L+1)) */
export const spinOrbit = (S: number, L: number): number => Math.sqrt(4 * S * (S + 1) + L * (L + 1));

/** Curie–Weiss law, χT; only for T > θ */
export const curieWeiss = (S: number, g: number, theta: number, T: number): number => (curieChiT(S, g) * T) / (T - theta);

export interface Level {
  /** energy without field (cm⁻¹) */
  E0: number;
  /** first-order Zeeman coefficient in units of μ_B */
  E1: number;
}
/** van Vleck equation without second-order terms: χT = (N μ_B²/k) Σ E1² e^(−E0/kT) / Σ e^(−E0/kT) */
export function vanVleck(levels: Level[], T: number): number {
  const low = Math.min(...levels.map((l) => l.E0));
  let num = 0;
  let den = 0;
  for (const l of levels) {
    const b = Math.exp(-(l.E0 - low) / (K_CM * T));
    num += l.E1 * l.E1 * b;
    den += b;
  }
  return (3 * CURIE * num) / den;
}
/** 2S+1 Zeeman levels of a spin S at energy E0 */
export const zeeman = (S: number, g: number, E0 = 0): Level[] => Array.from({ length: Math.round(2 * S + 1) }, (_, i) => ({ E0, E1: g * (i - S) }));

/* ---------- two coupled spins 1/2, H = −J S1·S2 ---------- */
/** singlet at +3J/4, triplet at −J/4: E(S) − E(T) = J */
export const pairLevels = (J: number, g: number): Level[] => [...zeeman(0, g, (3 * J) / 4), ...zeeman(1, g, -J / 4)];
/** Bleaney–Bowers equation, χT per mole of pairs: 2N g²μ_B²/k / (3 + e^(−J/kT)) */
export function bleaneyBowers(J: number, g: number, T: number): number {
  return (6 * CURIE * g * g) / (3 + Math.exp(Math.min(600, -J / (K_CM * T))));
}
/** fraction of pairs in the triplet state */
export const tripletShare = (J: number, T: number): number => 3 / (3 + Math.exp(Math.min(600, -J / (K_CM * T))));
/** temperature of the maximum of χ for J < 0 (golden-section search); null for J ≥ 0 */
export function chiMaximum(J: number, g: number): number | null {
  if (J >= 0) return null;
  const f = (T: number) => bleaneyBowers(J, g, T) / T;
  let a = (0.2 * -J) / K_CM;
  let b = (3 * -J) / K_CM;
  const q = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 80; i++) {
    const [c, d] = [b - q * (b - a), a + q * (b - a)];
    if (f(c) > f(d)) b = d;
    else a = c;
  }
  return (a + b) / 2;
}
/** J = J_F − (Δe)²/U (cm⁻¹; Δe and U in eV) */
export const exchangeJ = (JF: number, de: number, U: number): { J: number; JF: number; JAF: number } => {
  const JAF = -((de * de) / U) * EV_CM;
  return { J: JF + JAF, JF, JAF };
};

/* ---------- spin crossover: Slichter–Drickamer model ---------- */
export interface Crossover {
  /** enthalpy (kJ/mol) and entropy (J/mol/K) of low spin → high spin, interaction Γ (kJ/mol) */
  dH: number;
  dS: number;
  G: number;
}
export const tHalf = (c: Crossover): number => (1000 * c.dH) / c.dS;
/** ∂G/∂γ; zero at equilibrium: ΔH − TΔS + Γ(1 − 2γ) + RT ln(γ/(1−γ)) */
export const slope = (c: Crossover, T: number, x: number): number => c.dH - (T * c.dS) / 1000 + c.G * (1 - 2 * x) + R_KJ * T * Math.log(x / (1 - x));
/** molar Gibbs energy relative to pure low spin */
export const gibbs = (c: Crossover, T: number, x: number): number => {
  const mix = x <= 0 || x >= 1 ? 0 : x * Math.log(x) + (1 - x) * Math.log(1 - x);
  return x * (c.dH - (T * c.dS) / 1000) + c.G * x * (1 - x) + R_KJ * T * mix;
};
/** all high-spin fractions with ∂G/∂γ = 0, lowest first: 1, or 3 (stable, unstable, stable) inside the hysteresis loop */
export function roots(c: Crossover, T: number): number[] {
  // ∂G/∂γ rises from −∞, has its extrema where γ(1−γ) = RT/2Γ, and ends at +∞: one root at most in each interval
  const disc = c.G > 0 ? 1 - (2 * R_KJ * T) / c.G : -1;
  const eps = 1e-15;
  const cuts = disc > 0 ? [eps, (1 - Math.sqrt(disc)) / 2, (1 + Math.sqrt(disc)) / 2, 1 - eps] : [eps, 1 - eps];
  const out: number[] = [];
  const last = cuts.length - 2;
  for (let i = 0; i <= last; i++) {
    let [a, b] = [cuts[i], cuts[i + 1]];
    const fa = slope(c, T, a);
    const fb = slope(c, T, b);
    // at low temperature the root can lie closer to 0 or 1 than a double can resolve
    if (i === 0 && fa >= 0) {
      out.push(eps);
      continue;
    }
    if (i === last && fb <= 0) {
      out.push(1 - eps);
      continue;
    }
    if (fa * fb > 0) continue;
    for (let k = 0; k < 90; k++) {
      const m = (a + b) / 2;
      if (slope(c, T, m) * fa > 0) a = m;
      else b = m;
    }
    out.push((a + b) / 2);
  }
  return out;
}
/** high-spin fraction reached by slow heating (stays on the low-spin branch as long as it exists) or cooling */
export const highSpin = (c: Crossover, T: number, heating: boolean): number => {
  const r = roots(c, T);
  return heating ? r[0] : r[r.length - 1];
};
/** Γ above which the curve has a hysteresis loop: 2RT½ */
export const criticalG = (c: Crossover): number => 2 * R_KJ * tHalf(c);
/** temperatures of the jumps on heating and on cooling (equal when there is no loop; down = 0: the high-spin branch exists at any temperature) */
export function hysteresis(c: Crossover): { up: number; down: number } {
  const t = tHalf(c);
  if (c.G <= criticalG(c) * (1 + 1e-9)) return { up: t, down: t };
  // jump temperature: the branch ends where the slope at its extremum changes sign
  const edge = (heating: boolean) => {
    const three = (T: number) => roots(c, T).length > 1;
    let a = t;
    let b = heating ? 4 * t : t / 40;
    if (!heating && three(b)) return 0;
    for (let i = 0; i < 70; i++) {
      const m = (a + b) / 2;
      if (three(m)) a = m;
      else b = m;
    }
    return a;
  };
  return { up: edge(true), down: edge(false) };
}

/* ---------- item data ---------- */
export interface IonData {
  id: string;
  label: string;
  /** unpaired electrons */
  u: number;
  /** orbital quantum number of the free ion's ground term */
  L: number;
  /** measured moments (μ_B): range */
  obs: [number, number];
  source: string;
}
export type MagnetismData =
  | { mode: 'ion'; ions: IonData[] }
  | { mode: 'crossover'; note?: string }
  | { mode: 'pair'; note?: string };

export const RANGES = {
  g: [1.8, 2.6, 0.01], theta: [-100, 100, 1], T: [5, 400, 1],
  dH: [5, 25, 0.1], dS: [40, 90, 0.5], G: [0, 8, 0.05],
  JF: [0, 200, 1], de: [0, 0.4, 0.005], U: [2, 8, 0.1],
} as const;

export function checkMagnetismData(d: unknown): string[] {
  const x = d as MagnetismData;
  if (!x || !['ion', 'crossover', 'pair'].includes(x.mode)) return ['data: mode missing or unknown'];
  const p: string[] = [];
  if (x.mode === 'ion') {
    if (x.ions.length < 2) p.push('fewer than two ions');
    for (const i of x.ions) {
      if (!i.source) p.push(`${i.id}: no source`);
      if (!Number.isInteger(i.u) || i.u < 1 || i.u > 7) p.push(`${i.id}: unpaired electrons`);
      if (!(i.obs[0] <= i.obs[1]) || i.obs[0] < 1 || i.obs[1] > 8) p.push(`${i.id}: measured moment`);
    }
  }
  return p;
}
