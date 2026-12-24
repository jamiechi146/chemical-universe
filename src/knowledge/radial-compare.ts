// Penetration and shielding with hydrogen-like radial functions (no DOM): mode "radial-compare" of the visualization
// type "atomic-orbital". Every electron gets a hydrogen-like R_nl with an effective nuclear charge from Slater's rules.
// Left out: exchange, self-consistency, and the orthogonality of orbitals that have different effective charges;
// the numbers are therefore only good for comparing s, p, d and f with each other.
import { atomConf, name, slater, L_NAME, type Conf } from './aufbau.ts';
import { radial, radialNorm } from './hydrogen.ts';

export interface RadialData { mode: 'radial-compare' }

export type Orb = [n: number, l: number];
/** orbitals compared in one picture and the elements for which the comparison makes sense */
export const RSETS: { id: string; orbs: Orb[]; Z: [number, number] }[] = [
  { id: 'n2', orbs: [[2, 0], [2, 1]], Z: [3, 10] },
  { id: 'n3', orbs: [[3, 0], [3, 1], [3, 2]], Z: [11, 18] },
  { id: 'n4', orbs: [[4, 0], [4, 1], [4, 2], [4, 3]], Z: [19, 36] },
  { id: 'd', orbs: [[4, 0], [3, 2]], Z: [21, 30] },
  { id: 'f', orbs: [[6, 0], [5, 2], [4, 3]], Z: [57, 71] },
];

/** 'own': each orbital with its own Slater charge; 'same': all with that of the s orbital (only the shapes differ) */
export type Model = 'own' | 'same';

/** configuration with at least one electron in n l: an outer electron is promoted if the subshell is empty */
export function withElectron(Z: number, n: number, l: number): Conf {
  const c = { ...atomConf(Z) };
  if (c[name(n, l)]) return c;
  const from = Object.keys(c).sort((a, b) => +b[0] - +a[0] || L_NAME.indexOf(b[1]) - L_NAME.indexOf(a[1]))[0];
  c[from]--;
  if (!c[from]) delete c[from];
  c[name(n, l)] = 1;
  return c;
}
export const zStar = (Z: number, n: number, l: number) => slater(Z, withElectron(Z, n, l), n, l).Zeff;

export interface Curve {
  n: number; l: number; label: string; Zs: number; P: number[]; cum: number[]; mean: number; rMax: number;
  /** extra attraction because the core does not screen completely where the electron penetrates it, in hartree:
   *  <N_core/r - V_core(r)>, V_core = Q(r)/r + integral of the core density/r' outside r (first order, > 0 = more stable) */
  gain: number;
}
export interface Radial { r: number[]; curves: Curve[]; core: number[]; nCore: number; rc: number; rEnd: number }

/** probability of finding the electron of a curve inside r0 */
export function inside(x: Radial, c: Curve, r0: number): number {
  const i = x.r.findIndex((q) => q >= r0);
  if (i <= 0) return i < 0 ? c.cum[c.cum.length - 1] : 0;
  const f = (r0 - x.r[i - 1]) / (x.r[i] - x.r[i - 1]);
  return c.cum[i - 1] + f * (c.cum[i] - c.cum[i - 1]);
}

const N = 3000;

export function compute(setId: string, Z: number, model: Model): Radial {
  const set = RSETS.find((s) => s.id === setId) ?? RSETS[0];
  const same = zStar(Z, ...set.orbs[0]);
  const charges = set.orbs.map(([n, l]) => (model === 'same' ? same : zStar(Z, n, l)));
  const mean = (n: number, l: number, Zs: number) => (3 * n * n - l * (l + 1)) / (2 * Zs);
  const rEnd = 2.4 * Math.max(...set.orbs.map(([n, l], i) => mean(n, l, charges[i])));
  // cubic spacing: dense near the nucleus, where the inner shells are
  const r = Array.from({ length: N + 1 }, (_, i) => rEnd * (i / N) ** 3);
  const density = (n: number, l: number, Zs: number) => {
    const norm = radialNorm(n, l, Zs);
    return r.map((x) => (x * radial(n, l, Zs, x, norm)) ** 2);
  };
  const atom = atomConf(Z);
  const inSet = new Set(set.orbs.map(([n, l]) => name(n, l)));
  const core = r.map(() => 0);
  let nCore = 0;
  for (const [s, k] of Object.entries(atom)) {
    if (inSet.has(s)) continue;
    const n = +s[0];
    const l = L_NAME.indexOf(s[1]);
    density(n, l, slater(Z, atom, n, l).Zeff).forEach((p, i) => (core[i] += k * p));
    nCore += k;
  }
  const cumulative = (P: number[]) => {
    const out = [0];
    for (let i = 1; i <= N; i++) out.push(out[i - 1] + ((P[i] + P[i - 1]) / 2) * (r[i] - r[i - 1]));
    return out;
  };
  const Q = cumulative(core);
  const ic = Q.findIndex((q) => q >= 0.9 * nCore);
  // potential of the core electrons times r: Q(r) + r * integral of core/r' from r outwards
  const outer = r.map(() => 0);
  for (let i = N - 1; i > 0; i--) outer[i] = outer[i + 1] + ((core[i] / r[i] + core[i + 1] / r[i + 1]) / 2) * (r[i + 1] - r[i]);
  const extra = r.map((x, i) => (i ? (nCore - Q[i]) / x - outer[i] : 0));
  const curves = set.orbs.map(([n, l], i): Curve => {
    const P = density(n, l, charges[i]);
    let gain = 0;
    for (let j = 1; j <= N; j++) gain += ((P[j] * extra[j] + P[j - 1] * extra[j - 1]) / 2) * (r[j] - r[j - 1]);
    let m = 0;
    P.forEach((p, j) => { if (p > P[m]) m = j; });
    return { n, l, label: name(n, l), Zs: charges[i], P, cum: cumulative(P), mean: mean(n, l, charges[i]), rMax: r[m], gain };
  });
  return { r, curves, core, nCore, rc: r[ic], rEnd };
}
