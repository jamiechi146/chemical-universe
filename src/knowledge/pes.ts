// Potential energy surfaces for the "energy-surface" visualization type (pure functions, also used by the
// validation script).
//
// LEPS surface (London–Eyring–Polanyi–Sato) for a collinear atom-transfer reaction A + B–C → A–B + C, with
// r₁ = r(A–B), r₂ = r(B–C), r₃ = r₁ + r₂. Each pair has a Morse curve (D, β, r₀); with the Sato parameter Δ
//   Q = D/4 · [(3 + Δ)e^{−2β(r−r₀)} − (2 + 6Δ)e^{−β(r−r₀)}] / (1 + Δ)
//   J = D/4 · [(1 + 3Δ)e^{−2β(r−r₀)} − (6 + 2Δ)e^{−β(r−r₀)}] / (1 + Δ)
//   V = Q₁ + Q₂ + Q₃ − √(½[(J₁ − J₂)² + (J₂ − J₃)² + (J₃ − J₁)²])
// At r = r₀ and the third atom far away, V = −D (the Morse minimum).

export interface Morse {
  D: number;
  beta: number;
  r0: number;
}

const QJ = (m: Morse, r: number, sato: number) => {
  const e1 = Math.exp(-m.beta * (r - m.r0));
  const e2 = e1 * e1;
  return {
    Q: (m.D / 4) * ((3 + sato) * e2 - (2 + 6 * sato) * e1) / (1 + sato),
    J: (m.D / 4) * ((1 + 3 * sato) * e2 - (6 + 2 * sato) * e1) / (1 + sato),
  };
};

export interface Leps {
  AB: Morse;
  BC: Morse;
  AC: Morse;
  sato: number;
}

export function lepsV(s: Leps, r1: number, r2: number): number {
  const a = QJ(s.AB, r1, s.sato);
  const b = QJ(s.BC, r2, s.sato);
  const c = QJ(s.AC, r1 + r2, s.sato);
  return a.Q + b.Q + c.Q - Math.sqrt(0.5 * ((a.J - b.J) ** 2 + (b.J - c.J) ** 2 + (c.J - a.J) ** 2));
}

/** golden-section minimum of f on [a, b] */
function golden(f: (x: number) => number, a: number, b: number, tol = 1e-6): number {
  const g = (Math.sqrt(5) - 1) / 2;
  let c = b - g * (b - a);
  let d = a + g * (b - a);
  while (Math.abs(b - a) > tol) {
    if (f(c) < f(d)) b = d;
    else a = c;
    c = b - g * (b - a);
    d = a + g * (b - a);
  }
  return (a + b) / 2;
}

/**
 * Reaction path and saddle point: with u = r₁ − r₂ and w = r₁ + r₂, the path is the valley floor
 * w*(u) = argmin_w V; the saddle point is the maximum of V along it (there ∂V/∂u = ∂V/∂w = 0).
 */
export function lepsPath(s: Leps, uMin = -2.6, uMax = 2.6, n = 261) {
  const floor = (u: number) => {
    const w = golden((w2) => lepsV(s, (w2 + u) / 2, (w2 - u) / 2), Math.abs(u) + 0.8, Math.abs(u) + 4);
    return { u, w, r1: (w + u) / 2, r2: (w - u) / 2, V: lepsV(s, (w + u) / 2, (w - u) / 2) };
  };
  const path = Array.from({ length: n }, (_, i) => floor(uMin + ((uMax - uMin) * i) / (n - 1)));
  // refine the maximum along the path
  let k = 0;
  path.forEach((p, i) => {
    if (p.V > path[k].V) k = i;
  });
  const lo = path[Math.max(0, k - 1)].u;
  const hi = path[Math.min(n - 1, k + 1)].u;
  const uTS = golden((u) => -floor(u).V, lo, hi, 1e-7);
  const ts = floor(uTS);
  const reactant = path[n - 1]; // r1 long: A far from B–C
  const product = path[0]; // r2 long: A–B formed, C far away
  return { path, ts, reactant, product };
}

/** gradient by central differences (checks that the saddle point is stationary) */
export function lepsGrad(s: Leps, r1: number, r2: number, h = 1e-5): [number, number] {
  return [(lepsV(s, r1 + h, r2) - lepsV(s, r1 - h, r2)) / (2 * h), (lepsV(s, r1, r2 + h) - lepsV(s, r1, r2 - h)) / (2 * h)];
}

/** how far the transition state is along the reaction: 0 = like the reactants, 1 = like the products */
export const tsLateness = (s: Leps, ts: { r1: number; r2: number }) => {
  const stretch = ts.r2 - s.BC.r0;
  const remaining = ts.r1 - s.AB.r0;
  return stretch / (stretch + remaining);
};

export const EV_TO_KJ = 96.485;

/* ---------- Curtin–Hammett: two interconverting conformers, each reacting irreversibly ---------- */

export const R_KJ = 8.314462618e-3; // kJ mol⁻¹ K⁻¹
/** Eyring: k = (k_B T / h) · exp(−ΔG‡ / RT), s⁻¹ */
export const eyring = (dG: number, T: number) => 2.083661912e10 * T * Math.exp(-dG / (R_KJ * T));

export interface ChInput {
  /** G(B) − G(A) */
  dG: number;
  /** barrier of A ⇌ B measured from the lower conformer */
  barrier: number;
  /** G(TS_A) − G(A) */
  tsA: number;
  /** G(TS_B) − G(TS_A) */
  dTS: number;
  T: number;
}

/**
 * A ⇌ B (k_AB, k_BA), A → P_A (k_A), B → P_B (k_B), starting from the equilibrium mixture of A and B. The linear
 * system x' = Mx is solved exactly: final products from ∫x dt = −M⁻¹x₀, time courses from the eigenvalues of M.
 */
export function curtinHammett(c: ChInput) {
  const G = { A: 0, B: c.dG, TSAB: Math.max(0, c.dG) + c.barrier, TSA: c.tsA, TSB: c.tsA + c.dTS };
  const kAB = eyring(G.TSAB - G.A, c.T);
  const kBA = eyring(G.TSAB - G.B, c.T);
  const kA = eyring(G.TSA - G.A, c.T);
  const kB = eyring(G.TSB - G.B, c.T);
  const K = Math.exp(-c.dG / (R_KJ * c.T));
  const x0 = [1 / (1 + K), K / (1 + K)];
  const m = [
    [-(kAB + kA), kBA],
    [kAB, -(kBA + kB)],
  ];
  const det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
  const inv = [
    [m[1][1] / det, -m[0][1] / det],
    [-m[1][0] / det, m[0][0] / det],
  ];
  const integ = [-(inv[0][0] * x0[0] + inv[0][1] * x0[1]), -(inv[1][0] * x0[0] + inv[1][1] * x0[1])];
  const PA = kA * integ[0];
  const PB = kB * integ[1];
  // eigen-decomposition for the time course
  const tr = m[0][0] + m[1][1];
  const disc = Math.sqrt(Math.max(0, tr * tr - 4 * det));
  const l1 = (tr + disc) / 2;
  const l2 = (tr - disc) / 2;
  const vec = (l: number) => (Math.abs(m[0][1]) > 0 ? [m[0][1], l - m[0][0]] : [l - m[1][1], m[1][0]]);
  const v1 = vec(l1);
  const v2 = vec(l2);
  const dv = v1[0] * v2[1] - v1[1] * v2[0];
  const c1 = (x0[0] * v2[1] - x0[1] * v2[0]) / dv;
  const c2 = (v1[0] * x0[1] - v1[1] * x0[0]) / dv;
  const at = (t: number) => {
    const e1 = Math.exp(l1 * t);
    const e2 = Math.exp(l2 * t);
    const i1 = (e1 - 1) / l1;
    const i2 = (e2 - 1) / l2;
    return {
      A: c1 * v1[0] * e1 + c2 * v2[0] * e2,
      B: c1 * v1[1] * e1 + c2 * v2[1] * e2,
      PA: kA * (c1 * v1[0] * i1 + c2 * v2[0] * i2),
      PB: kB * (c1 * v1[1] * i1 + c2 * v2[1] * i2),
    };
  };
  return {
    G,
    k: { kAB, kBA, kA, kB },
    K,
    x0,
    ratio: PB / PA,
    /** Curtin–Hammett limit (fast interconversion): exp(−ΔΔG‡/RT) */
    chLimit: Math.exp(-c.dTS / (R_KJ * c.T)),
    /** slow interconversion (kinetic quench): the starting population ratio */
    quenchLimit: K,
    at,
    /** time scale of the reactions (for plotting) */
    tau: [-1 / l1, -1 / l2],
  };
}

/* ---------- kinetic isotope effect ---------- */

/** hcN_A in kJ mol⁻¹ per cm⁻¹ */
export const CM_TO_KJ = 0.0119626566;
export const MASS = { C: 12.0, H: 1.00782503, D: 2.01410178 };
/** reduced masses of C–H and C–D, and ν(C–D) from ν(C–H) for the same force constant */
export const muCH = (MASS.C * MASS.H) / (MASS.C + MASS.H);
export const muCD = (MASS.C * MASS.D) / (MASS.C + MASS.D);
export const nuD = (nuH: number) => nuH * Math.sqrt(muCH / muCD);
/** zero-point energy ½hν (kJ/mol) */
export const zpe = (nu: number) => 0.5 * nu * CM_TO_KJ;

/**
 * Semiclassical primary KIE: k_H/k_D = exp(f · [ZPE(C–H) − ZPE(C–D)] / RT), where f is the fraction of the
 * stretching zero-point energy difference lost in the transition state. Westheimer: f is largest for a
 * symmetric transition state; here f = 4x(1 − x) for a transition-state position x (illustrative).
 */
export function kie(nuH: number, x: number, T: number) {
  const f = 4 * x * (1 - x);
  const dZ = zpe(nuH) - zpe(nuD(nuH));
  return { f, dZPE: dZ, ratio: Math.exp((f * dZ) / (R_KJ * T)), nuD: nuD(nuH), max: Math.exp(dZ / (R_KJ * T)) };
}

/* ---------- data ---------- */

export type PesData =
  | {
      mode: 'leps';
      /** Morse parameters of the B–C bond (eV, Å⁻¹, Å); A–B uses the same β and r₀ with D scaled by the parameter */
      bond: Morse;
      sato: number;
    }
  | { mode: 'curtin-hammett' }
  | { mode: 'kie' }
  /** two-state electron transfer (src/knowledge/marcus.ts): reaction with a driving force, or mixed-valence complex */
  | { mode: 'marcus' }
  | { mode: 'mixed-valence' };

export function checkPesData(d: unknown): string[] {
  const x = d as Partial<{ mode: string; bond: Morse; sato: number }> | undefined;
  if (['curtin-hammett', 'kie', 'marcus', 'mixed-valence'].includes(x?.mode ?? '')) return [];
  if (!x || x.mode !== 'leps' || !x.bond) return ['energy-surface: data.mode 必须是 leps、curtin-hammett、kie、marcus 或 mixed-valence'];
  const b = x.bond;
  if (![b.D, b.beta, b.r0, x.sato].every((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0)) return ['energy-surface: Morse 参数无效'];
  return [];
}

/** the surface for a product bond D(A–B) = (1 + δ)·D(B–C) */
export function surfaceFor(d: PesData, delta: number): Leps {
  if (d.mode !== 'leps') throw new Error('not a LEPS surface');
  const bc = d.bond;
  return { BC: bc, AB: { ...bc, D: bc.D * (1 + delta) }, AC: bc, sato: d.sato };
}
