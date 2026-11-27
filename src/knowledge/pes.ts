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

/* ---------- data ---------- */

export interface PesData {
  mode: 'leps';
  /** Morse parameters of the B–C bond (eV, Å⁻¹, Å); A–B uses the same β and r₀ with D scaled by the parameter */
  bond: Morse;
  sato: number;
}

export function checkPesData(d: unknown): string[] {
  const x = d as Partial<PesData> | undefined;
  if (!x || x.mode !== 'leps' || !x.bond) return ['energy-surface: data.mode 必须是 leps，并给出 bond'];
  const b = x.bond;
  if (![b.D, b.beta, b.r0, x.sato].every((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0)) return ['energy-surface: Morse 参数无效'];
  return [];
}

/** the surface for a product bond D(A–B) = (1 + δ)·D(B–C) */
export function surfaceFor(d: PesData, delta: number): Leps {
  const bc = d.bond;
  return { BC: bc, AB: { ...bc, D: bc.D * (1 + delta) }, AC: bc, sato: d.sato };
}
