// Extended Hückel calculations (pure functions; shared by the "molecule" mode of mo-diagram, Walsh diagrams etc.).
//   basis     valence Slater orbitals, R ∝ r^(n−1) e^(−ζr); d orbitals of metals are double-ζ
//   overlap   exact two-centre integrals: quadrature in prolate spheroidal coordinates in the frame of each atom
//             pair, then rotation of the p and d functions to the molecular axes
//   H_ii      valence-state ionization energies (eV);  H_ij = K S_ij (H_ii + H_jj)/2 with the weighted K of
//             Ammeter et al.: K = 1.75 + Δ² + Δ⁴(1 − 1.75), Δ = (H_ii − H_jj)/(H_ii + H_jj)
//   H c = E S c, eigenvectors normalised with overlap
// Good for the order, symmetry and shape of orbitals; the energies are qualitative.
import { eighGeneral } from '../chem/linalg.ts';

export type V3 = [number, number, number];
export const BOHR = 0.529177; // Å

export interface Shell { n: number; l: number; H: number; z: number; z2?: number; c1?: number; c2?: number }
export interface Atom { el: string; at: V3 }
export interface Ao { atom: number; n: number; l: number; m: number; H: number; z: [number, number][] }
export interface Mo { E: number; c: number[] }

/** order of the real functions: s · p x y z · d z², x²−y², xz, yz, xy */
export const L_LABELS = [['s'], ['x', 'y', 'z'], ['z²', 'x²−y²', 'xz', 'yz', 'xy']];

export const aos = (atoms: Atom[], par: Record<string, Shell[]>): Ao[] =>
  atoms.flatMap((a, i) =>
    par[a.el].flatMap((s) =>
      Array.from({ length: 2 * s.l + 1 }, (_, m) => ({ atom: i, n: s.n, l: s.l, m, H: s.H, z: (s.z2 ? [[s.z, s.c1!], [s.z2, s.c2!]] : [[s.z, 1]]) as [number, number][] })),
    ),
  );

/* ---------- functions ---------- */
const fact = (n: number): number => (n < 2 ? 1 : n * fact(n - 1));
const norm = (n: number, z: number) => Math.pow(2 * z, n + 0.5) / Math.sqrt(fact(2 * n));
const R3 = Math.sqrt(3);
const YS = Math.sqrt(1 / (4 * Math.PI));
const YP = Math.sqrt(3 / (4 * Math.PI));
const YD = Math.sqrt(5 / (4 * Math.PI));

/** real spherical harmonic at a unit vector */
export function angular(l: number, m: number, x: number, y: number, z: number): number {
  if (l === 0) return YS;
  if (l === 1) return YP * (m === 0 ? x : m === 1 ? y : z);
  return YD * (m === 0 ? (3 * z * z - 1) / 2 : m === 1 ? (R3 / 2) * (x * x - y * y) : m === 2 ? R3 * x * z : m === 3 ? R3 * y * z : R3 * x * y);
}
const radial = (n: number, zs: [number, number][], r: number) => {
  let s = 0;
  for (const [z, c] of zs) s += c * norm(n, z) * Math.exp(-z * r);
  return s * Math.pow(r, n - 1);
};
/** value of an atomic orbital at a displacement (bohr) from its nucleus */
export function aoValue(a: { n: number; l: number; m: number; z: [number, number][] }, x: number, y: number, z: number): number {
  const r = Math.hypot(x, y, z);
  if (r < 1e-9) return a.l === 0 ? radial(a.n, a.z, 1e-9) * YS : 0;
  return radial(a.n, a.z, r) * angular(a.l, a.m, x / r, y / r, z / r);
}

/* ---------- quadrature ---------- */
function gaussLegendre(n: number): [number[], number[]] {
  const x: number[] = [];
  const w: number[] = [];
  for (let i = 0; i < n; i++) {
    let t = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
    let dp = 0;
    for (let it = 0; it < 100; it++) {
      let p0 = 1;
      let p1 = t;
      for (let k = 2; k <= n; k++) [p0, p1] = [p1, ((2 * k - 1) * t * p1 - (k - 1) * p0) / k];
      dp = (n * (t * p1 - p0)) / (t * t - 1);
      const d = p1 / dp;
      t -= d;
      if (Math.abs(d) < 1e-15) break;
    }
    x.push(t);
    w.push(2 / ((1 - t * t) * dp * dp));
  }
  return [x, w];
}
const GE = gaussLegendre(32);
const GX = gaussLegendre(48);

/** Θ_lλ(cos θ): polar part with ∫Θ² sin θ dθ = 1 (λ = 0 σ, 1 π, 2 δ) */
const theta = (l: number, lam: number, c: number, s: number): number =>
  l === 0 ? Math.SQRT1_2 : l === 1 ? (lam === 0 ? Math.sqrt(1.5) * c : (R3 / 2) * s) : lam === 0 ? Math.sqrt(5 / 8) * (3 * c * c - 1) : lam === 1 ? (Math.sqrt(15) / 2) * s * c : (Math.sqrt(15) / 4) * s * s;

const pairMemo = new Map<string, number[]>();
/** pairOverlap with a memo: symmetry-equal pairs of a large complex are integrated once */
function pairOverlapMemo(a: Ao, b: Ao, R: number): number[] {
  const k = `${a.n}${a.l}${a.z}|${b.n}${b.l}${b.z}|${R.toFixed(9)}`;
  let s = pairMemo.get(k);
  if (!s) {
    if (pairMemo.size > 20000) pairMemo.clear();
    pairMemo.set(k, (s = pairOverlap(a, b, R)));
  }
  return s;
}

/** overlap of two shells at distance R (bohr) for λ = 0 … min(l); both z axes point from A to B */
function pairOverlap(a: Ao, b: Ao, R: number): number[] {
  const nl = Math.min(a.l, b.l) + 1;
  const out = new Array<number>(nl).fill(0);
  // ξ from 1 to where the product has died out
  const zmin = Math.min(...a.z.map((q) => q[0])) + Math.min(...b.z.map((q) => q[0]));
  const X = 1 + 60 / (zmin * R);
  // the interval is split so that a compact (large ζ) function is resolved as well
  const cuts = [1, 1 + 4 / (zmin * R), 1 + 16 / (zmin * R), X];
  for (let k = 0; k < 3; k++) {
    const half = (cuts[k + 1] - cuts[k]) / 2;
    const mid = (cuts[k + 1] + cuts[k]) / 2;
    for (let i = 0; i < GX[0].length; i++) {
      const xi = mid + half * GX[0][i];
      for (let j = 0; j < GE[0].length; j++) {
        const eta = GE[0][j];
        const ra = (R * (xi + eta)) / 2;
        const rb = (R * (xi - eta)) / 2;
        const rho = (R / 2) * Math.sqrt((xi * xi - 1) * (1 - eta * eta));
        const za = (R * (1 + xi * eta)) / 2;
        const dv = GX[1][i] * half * GE[1][j] * (R ** 3 / 8) * (xi * xi - eta * eta);
        const f = radial(a.n, a.z, ra) * radial(b.n, b.z, rb) * dv;
        for (let L = 0; L < nl; L++) out[L] += f * theta(a.l, L, za / ra, rho / ra) * theta(b.l, L, (za - R) / rb, rho / rb);
      }
    }
  }
  return out;
}

/** columns: local functions (axes x', y', z' = rows of ax) expressed in the molecular real functions */
function rotation(l: number, ax: [V3, V3, V3]): number[][] {
  if (l === 0) return [[1]];
  if (l === 1) return [0, 1, 2].map((i) => [ax[0][i], ax[1][i], ax[2][i]]);
  // d functions as symmetric traceless matrices, normalised to Σ T² = 3/2
  const T = (x: V3, y: V3, z: V3): number[][][] => {
    const o = (a: V3, b: V3) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => a[i] * b[j]));
    const comb = (...q: [number, number[][]][]) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => q.reduce((s, [c, M]) => s + c * M[i][j], 0)));
    return [
      comb([1, o(z, z)], [-0.5, o(x, x)], [-0.5, o(y, y)]),
      comb([R3 / 2, o(x, x)], [-R3 / 2, o(y, y)]),
      comb([R3 / 2, o(x, z)], [R3 / 2, o(z, x)]),
      comb([R3 / 2, o(y, z)], [R3 / 2, o(z, y)]),
      comb([R3 / 2, o(x, y)], [R3 / 2, o(y, x)]),
    ];
  };
  const G = T([1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const Lc = T(ax[0], ax[1], ax[2]);
  return G.map((g) => Lc.map((t) => g.reduce((s, r, i) => s + r.reduce((q, v, j) => q + v * t[i][j], 0), 0) / 1.5));
}
/** λ and which of its two components each local function belongs to */
const LAM: [number, number][][] = [[[0, 0]], [[1, 0], [1, 1], [0, 0]], [[0, 0], [2, 0], [1, 0], [1, 1], [2, 1]]];

/** overlap matrix; positions in Å */
export function overlaps(atoms: Atom[], bas: Ao[]): number[][] {
  const n = bas.length;
  const S = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_x, j): number => (i === j ? 1 : 0)));
  // shells: runs of functions with the same atom, n and l
  const sh: { i: number; a: Ao }[] = [];
  bas.forEach((a, i) => a.m === 0 && sh.push({ i, a }));
  for (const A of sh)
    for (const B of sh) {
      if (B.i <= A.i || A.a.atom === B.a.atom) continue;
      const p = atoms[A.a.atom].at;
      const q = atoms[B.a.atom].at;
      const d: V3 = [(q[0] - p[0]) / BOHR, (q[1] - p[1]) / BOHR, (q[2] - p[2]) / BOHR];
      const R = Math.hypot(...d);
      const z: V3 = [d[0] / R, d[1] / R, d[2] / R];
      const h: V3 = Math.abs(z[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      const cr = (u: V3, v: V3): V3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      let x = cr(h, z);
      const xl = Math.hypot(...x);
      x = [x[0] / xl, x[1] / xl, x[2] / xl];
      const ax: [V3, V3, V3] = [x, cr(z, x), z];
      const s = pairOverlapMemo(A.a, B.a, R);
      const Ra = rotation(A.a.l, ax);
      const Rb = rotation(B.a.l, ax);
      const la = LAM[A.a.l];
      const lb = LAM[B.a.l];
      for (let i = 0; i < Ra.length; i++)
        for (let j = 0; j < Rb.length; j++) {
          let v = 0;
          la.forEach(([l1, k1], u) => lb.forEach(([l2, k2], w) => {
            if (l1 === l2 && k1 === k2) v += Ra[i][u] * s[l1] * Rb[j][w];
          }));
          S[A.i + i][B.i + j] = S[B.i + j][A.i + i] = v;
        }
    }
  return S;
}

export function hamiltonian(bas: Ao[], S: number[][], K = 1.75): number[][] {
  return S.map((r, i) =>
    r.map((s, j) => {
      const a = bas[i].H;
      const b = bas[j].H;
      if (i === j) return a;
      const D = (a - b) / (a + b);
      return (K + D * D + D ** 4 * (1 - K)) * s * ((a + b) / 2);
    }),
  );
}

export interface Eht { bas: Ao[]; S: number[][]; mos: Mo[]; smin: number }
export function solve(atoms: Atom[], par: Record<string, Shell[]>): Eht {
  const bas = aos(atoms, par);
  const S = overlaps(atoms, bas);
  const r = eighGeneral(hamiltonian(bas, S), S);
  return { bas, S, smin: r.smin, mos: r.values.map((E, i) => ({ E, c: r.vectors[i] })) };
}

/** Mulliken share of the functions selected by `pick` in an orbital (the shares of all functions add up to 1) */
export const share = (e: Eht, m: Mo, pick: (a: Ao) => boolean): number =>
  e.bas.reduce((s, a, i) => (pick(a) ? s + m.c[i] * m.c.reduce((q, c, j) => q + c * e.S[i][j], 0) : s), 0);

/* ---------- symmetry ---------- */
/** how a symmetry operation (3 × 3 matrix) changes an orbital: ⟨ψ|Rψ⟩ */
export function character(e: Eht, atoms: Atom[], m: Mo, op: number[][]): number {
  const ap = (v: V3): V3 => [0, 1, 2].map((i) => op[i][0] * v[0] + op[i][1] * v[1] + op[i][2] * v[2]) as V3;
  const to = atoms.map((a) => {
    const p = ap(a.at);
    return atoms.findIndex((b) => b.el === a.el && Math.hypot(b.at[0] - p[0], b.at[1] - p[1], b.at[2] - p[2]) < 1e-4);
  });
  if (to.some((x) => x < 0)) return NaN; // not a symmetry operation of the molecule
  const cols: [V3, V3, V3] = [ap([1, 0, 0]), ap([0, 1, 0]), ap([0, 0, 1])];
  const rot = [0, 1, 2].map((l) => rotation(l, cols));
  const first = new Map<string, number>();
  e.bas.forEach((a, i) => a.m === 0 && first.set(`${a.atom}:${a.n}:${a.l}`, i));
  const out = new Array<number>(e.bas.length).fill(0);
  e.bas.forEach((a, i) => {
    const j0 = first.get(`${to[a.atom]}:${a.n}:${a.l}`)!;
    for (let k = 0; k < 2 * a.l + 1; k++) out[j0 + k] += rot[a.l][k][a.m] * m.c[i];
  });
  let x = 0;
  for (let i = 0; i < out.length; i++) for (let j = 0; j < out.length; j++) x += m.c[i] * e.S[i][j] * out[j];
  return x;
}

/** one operation of each class of O_h in the order E, 8C3, 6C2, 6C4, 3C2, i, 6S4, 8S6, 3σh, 6σd */
const OH_OPS: number[][][] = (() => {
  const E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const C3 = [[0, 0, 1], [1, 0, 0], [0, 1, 0]];
  const C2p = [[0, 1, 0], [1, 0, 0], [0, 0, -1]];
  const C4 = [[0, -1, 0], [1, 0, 0], [0, 0, 1]];
  const C2 = [[-1, 0, 0], [0, -1, 0], [0, 0, 1]];
  const neg = (M: number[][]) => M.map((r) => r.map((x) => -x));
  return [E, C3, C2p, C4, C2, neg(E), neg(C4), neg(C3), neg(C2), neg(C2p)];
})();
const OH_SIZE = [1, 8, 6, 6, 3, 1, 6, 8, 3, 6];
const OH_G: Record<string, number[]> = { a1: [1, 1, 1, 1, 1], a2: [1, 1, -1, -1, 1], e: [2, -1, 0, 0, 2], t1: [3, 0, -1, 1, -1], t2: [3, 0, 1, -1, -1] };
export const OH_TABLE: Record<string, number[]> = Object.fromEntries(
  Object.entries(OH_G).flatMap(([k, v]) => {
    // improper classes i, S4, S6, σh, σd = i × (E, C4, C3, C2, C2')
    const im = [v[0], v[3], v[1], v[4], v[2]];
    return [[`${k}g`, [...v, ...im]], [`${k}u`, [...v, ...im.map((x) => -x)]]];
  }),
);

export interface Level { E: number; irrep: string; deg: number; mos: number[] }
/** groups degenerate orbitals and assigns each set to an irreducible representation of O_h */
export function levelsOh(e: Eht, atoms: Atom[], tol = 1e-4): Level[] {
  const sets: number[][] = [];
  e.mos.forEach((m, i) => {
    const s = sets[sets.length - 1];
    if (s && Math.abs(e.mos[s[0]].E - m.E) < tol) s.push(i);
    else sets.push([i]);
  });
  return sets.map((mos) => {
    const chi = OH_OPS.map((op) => mos.reduce((s, i) => s + character(e, atoms, e.mos[i], op), 0));
    let irrep = '?';
    for (const [k, t] of Object.entries(OH_TABLE)) {
      const n = chi.reduce((s, x, i) => s + x * t[i] * OH_SIZE[i], 0) / 48;
      if (Math.abs(n - 1) < 1e-3) irrep = irrep === '?' ? k : `${irrep}+${k}`;
    }
    return { E: e.mos[mos[0]].E, irrep, deg: mos.length, mos };
  });
}
