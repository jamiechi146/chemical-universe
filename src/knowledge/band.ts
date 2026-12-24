// Tight-binding (Hückel) chain, from a finite number of atoms to the infinite crystal; pure functions, no DOM.
//
// One orbital per atom, spacing a. The atoms are numbered p = 0, 1, 2 …; even atoms have the Coulomb integral α + Dβ
// (lower), odd ones α − Dβ (higher); the resonance integral is β₁ = (1 + d)β between p = 2j and 2j + 1 and
// β₂ = (1 − d)β between 2j + 1 and 2j + 2. Overlap is neglected.
// Energies are given as e = (E − α)/|β|. β < 0, so bonding combinations have e < 0.
// Wavevectors are given as x = ka/π. The extended zone 0 ≤ x ≤ 1 is used: the lower band for x < ½, the upper one for
// x > ½. When d = D = 0 the two pieces join and give e = −2 cos(ka). The cell with two atoms (a' = 2a) has the zone
// edge π/a' = π/(2a), i.e. x = ½.
import { jacobi } from './huckel.ts';

export interface Chain { d: number; D: number }
export interface BandData {
  /** chain: from the finite chain to the band, atoms of one or two kinds; peierls: dimerization of the chain */
  mode: 'chain' | 'peierls';
  /** orbital drawn on each atom */
  orbital: 's' | 'p';
}

/** energy of the state x of the infinite chain (extended zone) */
export function energy(x: number, c: Chain): number {
  const v = Math.sqrt(Math.max(0, c.D ** 2 + (2 * Math.cos(Math.PI * x)) ** 2 + (2 * c.d * Math.sin(Math.PI * x)) ** 2));
  return x <= 0.5 ? -v : v;
}
/** the value just above the zone edge (upper band) */
export const upperEdge = (c: Chain) => Math.sqrt(c.D ** 2 + 4 * c.d ** 2);
export const gap = (c: Chain) => 2 * upperEdge(c);
export const bandBottom = (c: Chain) => energy(0, c);

/** amplitude of the state x on the atoms p = 0 … n − 1 (complex: e^{ipπx} times the coefficient of the site) */
export function amplitudes(x: number, c: Chain, n: number): { re: number; im: number }[] {
  const e = energy(x, c);
  const t1 = 1 + c.d, t2 = 1 - c.d, th = Math.PI * x;
  // H = [[−D, h], [h*, +D]] with h = −(t1 e^{iθ} + t2 e^{−iθ}) = −2 cos θ − 2 i d sin θ
  const hr = -(t1 + t2) * Math.cos(th), hi = -(t1 - t2) * Math.sin(th), h2 = hr * hr + hi * hi;
  let even: [number, number], odd: [number, number];
  if (h2 < 1e-18) {
    // no coupling at the edge: the lower state sits on the even atoms, the upper one on the odd ones
    if (c.D < 1e-9) { even = [Math.SQRT1_2, 0]; odd = [Math.SQRT1_2, 0]; }
    else if (x <= 0.5) { even = [1, 0]; odd = [0, 0]; } else { even = [0, 0]; odd = [1, 0]; }
  } else {
    // (−D − e) c₀ + h c₁ = 0, h* c₀ + (D − e) c₁ = 0: use the better conditioned row
    const a = h2, b = e - c.D;
    if (Math.abs(b) > Math.abs(e + c.D)) { even = [1, 0]; odd = [hr / b, -hi / b]; }
    else { odd = [((e + c.D) * hr) / a, (-(e + c.D) * hi) / a]; even = [1, 0]; }
    const s = Math.sqrt(even[0] ** 2 + even[1] ** 2 + odd[0] ** 2 + odd[1] ** 2);
    even = [even[0] / s, even[1] / s];
    odd = [odd[0] / s, odd[1] / s];
  }
  return Array.from({ length: n }, (_, p) => {
    const [u, v] = p % 2 ? odd : even, C = Math.cos(p * th), S = Math.sin(p * th);
    return { re: u * C - v * S, im: u * S + v * C };
  });
}

/** Hückel matrix of the open chain (units of |β|, energies e) */
export function matrix(n: number, c: Chain): number[][] {
  const M = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let p = 0; p < n; p++) {
    M[p][p] = p % 2 ? c.D : -c.D;
    if (p + 1 < n) M[p][p + 1] = M[p + 1][p] = -(p % 2 ? 1 - c.d : 1 + c.d);
  }
  return M;
}
/** levels of the open chain, lowest first */
export function levels(n: number, c: Chain): number[] {
  return jacobi(matrix(n, c)).values.sort((a, b) => a - b);
}
/** analytic levels for d = 0: ±√(D² + 4cos²(jπ/(n+1))); an odd chain has one more even atom and one level at −D */
export function levelsAnalytic(n: number, D: number): number[] {
  const out: number[] = [];
  for (let j = 1; j <= Math.floor(n / 2); j++) { const v = Math.sqrt(D * D + 4 * Math.cos((j * Math.PI) / (n + 1)) ** 2); out.push(v, -v); }
  if (n % 2) out.push(-D);
  return out.sort((a, b) => a - b);
}
/** electrons per level, lowest first (levels are not degenerate) */
export const occupation = (n: number, electrons: number) => Array.from({ length: n }, (_, i) => Math.max(0, Math.min(2, electrons - 2 * i)));

/** density of states per atom (orbitals per unit of e); infinite at the band edges, 0 in the gap */
export function dos(e: number, c: Chain): number {
  const A = c.D ** 2 + 2 + 2 * c.d ** 2, B = 2 * (1 - c.d ** 2);
  if (B < 1e-9) return 0;
  const cos = (e * e - A) / B;
  if (Math.abs(cos) >= 1) return 0;
  return Math.abs(e) / (Math.PI * B * Math.sqrt(1 - cos * cos));
}

export type Kind = 'metal' | 'gap' | 'full' | 'empty';
export interface Filling { xF: number; eF: number; kind: Kind }
/** f electrons per atom, two per orbital: filled up to x = f/2 */
export function fermi(f: number, c: Chain): Filling {
  const x = Math.max(0, Math.min(1, f / 2));
  if (x < 1e-9) return { xF: 0, eF: bandBottom(c), kind: 'empty' };
  if (x > 1 - 1e-9) return { xF: 1, eF: -bandBottom(c), kind: 'full' };
  if (Math.abs(x - 0.5) < 1e-9) return { xF: 0.5, eF: 0, kind: gap(c) > 1e-6 ? 'gap' : 'metal' };
  return { xF: x, eF: energy(x, c), kind: 'metal' };
}

/** electronic energy per atom, 2∫e(x)dx from 0 to f/2 (Simpson) */
export function electronic(f: number, c: Chain): number {
  // the levels are symmetric about e = 0, so f and 2 − f electrons per atom give the same energy
  if (f > 1) return electronic(2 - f, c);
  if (f <= 0) return 0;
  const n = 400, h = f / 2 / n;
  let s = 0;
  for (let i = 0; i <= n; i++) s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * energy(Math.min(0.5, i * h), c);
  return (2 * s * h) / 3;
}
/** energy per atom of the dimerized chain relative to the uniform one: electrons plus elastic term ½κd² */
export const distortion = (d: number, f: number, kappa: number) => {
  const el = electronic(f, { d, D: 0 }) - electronic(f, { d: 0, D: 0 });
  return { el, elastic: 0.5 * kappa * d * d, total: el + 0.5 * kappa * d * d };
};
/** dimerization with the lowest energy on 0 … dMax (grid, then golden-section refinement) */
export function bestDistortion(f: number, kappa: number, dMax = 1): number {
  const E = (d: number) => distortion(d, f, kappa).total;
  let k = 0;
  const g = Array.from({ length: 101 }, (_, i) => (i / 100) ** 2 * dMax), v = g.map(E);
  v.forEach((x, i) => { if (x < v[k] - 1e-12) k = i; });
  if (k === 0 || k === 100) return g[k];
  let a = g[k - 1], b = g[k + 1];
  const G = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 40; i++) { const p = b - G * (b - a), q = a + G * (b - a); if (E(p) < E(q)) b = q; else a = p; }
  return (a + b) / 2;
}

export function checkBandData(d: unknown): string[] {
  const x = d as BandData | undefined;
  return x && ['chain', 'peierls'].includes(x.mode) && ['s', 'p'].includes(x.orbital) ? [] : ['band-structure: data 需要 mode（chain 或 peierls）和 orbital（s 或 p）'];
}
