// Electrons in one p or d shell: microstates, Russell–Saunders terms and the states of dⁿ in an octahedral or
// tetrahedral field. Pure functions, no DOM; shared by the microstate table, Orgel and Tanabe–Sugano diagrams.
//
// Method: every microstate is a Slater determinant (a bit mask over the spin orbitals). The electron repulsion
//   H_ee = ½ Σ <ab|cd> a†_a a†_b a_d a_c ,  <ab|cd> = Σ_k c^k(a,c) c^k(d,b) F^k   (Condon–Shortley coefficients)
// is diagonalized completely within the configuration, together with the one-electron ligand field
//   e_g at +0.6 Δ, t2g at −0.4 Δ.  No spin–orbit coupling, no other configurations.
// Racah parameters of a d shell, with F2 = F²/49 and F4 = F⁴/441:  A = F⁰ − 49 F4,  B = F2 − 5 F4,  C = 35 F4.
// Energies here leave out A · n(n−1)/2, which is the same for all states of dⁿ.
// Octahedral symmetry: each irreducible representation Γ is projected onto its first row with the 24 rotations of
// the group O, and S² is diagonalized inside; the Hamiltonian then falls apart into blocks no larger than 10 × 10.
import { jacobi } from './huckel.ts';

type Mat = number[][];
const zeros = (n: number, m = n): Mat => Array.from({ length: n }, () => new Array<number>(m).fill(0));
const popcount = (x: number) => { let c = 0; for (; x; x &= x - 1) c++; return c; };
export const L_LETTERS = 'SPDFGHIKLM';
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const sup = (n: number) => String(n).split('').map((c) => SUP[+c]).join('');

/** eigenvalues in ascending order with eigenvectors: vectors[k] belongs to values[k] */
function eigh(A: Mat): { values: number[]; vectors: Mat } {
  if (A.length === 1) return { values: [A[0][0]], vectors: [[1]] };
  const { values, vectors } = jacobi(A);
  const ord = values.map((_, i) => i).sort((p, q) => values[p] - values[q]);
  return { values: ord.map((i) => values[i]), vectors: ord.map((i) => vectors[i]) };
}
const expect = (v: number[], M: Mat) => v.reduce((s, vi, i) => (vi === 0 ? s : s + vi * M[i].reduce((t, m, j) => t + m * v[j], 0)), 0);

/* ---------- one-electron angular integrals ---------- */
const fact = (n: number): number => (n < 2 ? 1 : n * fact(n - 1));
/** Wigner 3j symbol, integer arguments (Racah formula) */
function w3j(a: number, b: number, c: number, al: number, be: number, ga: number): number {
  if (al + be + ga !== 0 || c < Math.abs(a - b) || c > a + b || Math.abs(al) > a || Math.abs(be) > b || Math.abs(ga) > c) return 0;
  const pre = Math.sqrt((fact(a + b - c) * fact(a - b + c) * fact(-a + b + c)) / fact(a + b + c + 1)) *
    Math.sqrt(fact(a + al) * fact(a - al) * fact(b + be) * fact(b - be) * fact(c + ga) * fact(c - ga));
  let s = 0;
  for (let t = Math.max(0, b - c - al, a - c + be); t <= Math.min(a + b - c, a - al, b + be); t++)
    s += (t % 2 ? -1 : 1) / (fact(t) * fact(c - b + t + al) * fact(c - a + t - be) * fact(a + b - c - t) * fact(a - t - al) * fact(b - t + be));
  return ((a - b - ga) % 2 ? -1 : 1) * pre * s;
}
/** Condon–Shortley c^k(l m, l m′) */
const ck = (l: number, k: number, m: number, mp: number) => (m % 2 ? -1 : 1) * (2 * l + 1) * w3j(l, k, l, 0, 0, 0) * w3j(l, k, l, -m, m - mp, mp);

/** two-electron integrals <ab|cd> in the basis m = l … −l (index = l − m), flat array; F = [F⁰, F², F⁴] */
function repulsion(l: number, F: number[]): Float64Array {
  const w = 2 * l + 1;
  const V = new Float64Array(w ** 4);
  for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) for (let c = 0; c < w; c++) {
    const d = a + b - c;
    if (d < 0 || d >= w) continue;
    let s = 0;
    F.forEach((f, i) => f && (s += f * ck(l, 2 * i, l - a, l - c) * ck(l, 2 * i, l - d, l - b)));
    V[((a * w + b) * w + c) * w + d] = s;
  }
  return V;
}
/** Slater integrals F⁰, F², F⁴ that belong to the Racah parameters A = 0, B, C */
const racahToF = (B: number, C: number) => { const f4 = C / 35; return [49 * f4, 49 * (B + 5 * f4), 441 * f4]; };

/* ---------- determinants ---------- */
/** strings of k electrons in w orbitals, as bit masks */
const strings = (w: number, k: number) => Array.from({ length: 1 << w }, (_, i) => i).filter((i) => popcount(i) === k);
/** apply a (annihilation) or a† (creation) for spin orbital p; the sign counts the occupied orbitals below p */
const flip = (det: number, p: number) => ({ det: det ^ (1 << p), sign: popcount(det & ((1 << p) - 1)) % 2 ? -1 : 1 });

/** matrix of H_ee over determinants (spin up: bits 0 … w−1, spin down: bits w … 2w−1) */
function repulsionMatrix(dets: number[], w: number, V: Float64Array): Mat {
  const at = new Map(dets.map((d, i) => [d, i]));
  const H = zeros(dets.length);
  dets.forEach((ket, j) => {
    const occ = Array.from({ length: 2 * w }, (_, p) => p).filter((p) => ket & (1 << p));
    for (let x = 0; x < occ.length; x++) for (let y = x + 1; y < occ.length; y++) {
      const c = occ[x], d = occ[y];
      const s1 = flip(ket, c), s2 = flip(s1.det, d); // a_d a_c
      // both orders of the created pair (direct and exchange part)
      for (let a = 0; a < 2 * w; a++) {
        if (s2.det & (1 << a) || a >= w !== c >= w) continue;
        for (let b = 0; b < 2 * w; b++) {
          if (b === a || s2.det & (1 << b) || b >= w !== d >= w) continue;
          const v = V[(((a % w) * w + (b % w)) * w + (c % w)) * w + (d % w)];
          if (Math.abs(v) < 1e-14) continue;
          const s3 = flip(s2.det, b), s4 = flip(s3.det, a); // a†_a a†_b
          const i = at.get(s4.det);
          if (i !== undefined) H[i][j] += s1.sign * s2.sign * s3.sign * s4.sign * v;
        }
      }
    }
  });
  return H;
}
/** matrix of a one-electron operator Σ h[p][q] a†_p a_q between two lists of determinants (rows: bra) */
function oneBody(bra: number[], ket: number[], h: Mat): Mat {
  const at = new Map(bra.map((d, i) => [d, i]));
  const M = zeros(bra.length, ket.length);
  ket.forEach((k, j) => {
    for (let q = 0; q < h.length; q++) {
      if (!(k & (1 << q))) continue;
      const s1 = flip(k, q);
      for (let p = 0; p < h.length; p++) {
        if (!h[p][q] || s1.det & (1 << p)) continue;
        const s2 = flip(s1.det, p);
        const i = at.get(s2.det);
        if (i !== undefined) M[i][j] += h[p][q] * s1.sign * s2.sign;
      }
    }
  });
  return M;
}
const gram = (M: Mat): Mat => { // Mᵀ M
  const n = M[0].length, R = zeros(n);
  for (const row of M) for (let i = 0; i < n; i++) if (row[i]) for (let j = 0; j < n; j++) R[i][j] += row[i] * row[j];
  return R;
};
/** S² = S₋S₊ + M_S(M_S + 1) over determinants of one M_S */
function spinSquared(dets: number[], w: number, ms: number): Mat {
  const raise = zeros(2 * w);
  for (let i = 0; i < w; i++) raise[i][i + w] = 1;
  const up = [...new Set(dets.flatMap((d) => Array.from({ length: w }, (_, i) => i).filter((i) => d & (1 << (i + w)) && !(d & (1 << i))).map((i) => (d ^ (1 << (i + w))) | (1 << i))))];
  const S2 = up.length ? gram(oneBody(up, dets, raise)) : zeros(dets.length);
  dets.forEach((_, i) => (S2[i][i] += ms * (ms + 1)));
  return S2;
}

/* ---------- microstates and terms of a free atom or ion ---------- */
export interface Micro { det: number; ML: number; MS: number; text: string }
export interface Cell { ML: number; MS: number; micro: Micro[] }
export interface Term { L: number; S: number; /** 1, 2 … when the same term occurs more than once */ k: number; label: string; count: number; E: number }
export interface Shell {
  l: number; n: number; micro: Micro[]; cells: Map<string, Cell>;
  /** in the order in which the table is taken apart: largest M_L first, then largest M_S */
  terms: Term[];
}
export const cellKey = (ML: number, MS: number) => `${ML},${MS}`;
const SHELLS = new Map<string, Shell>();
const shellEnergies = (l: number, ratio: number) => (l === 2 ? racahToF(1, ratio) : [0, 25, 0]); // d: units of B; p: units of F₂ = F²/25
const occText = (det: number, l: number) => {
  const w = 2 * l + 1;
  const out: string[] = [];
  for (let i = 0; i < w; i++) for (const [bit, s] of [[i, '⁺'], [i + w, '⁻']] as const) if (det & (1 << bit)) out.push(`${l - i < 0 ? '−' : ''}${Math.abs(l - i)}${s}`);
  return out.join(' ');
};
/** H_ee, L² and S² over the microstates of one (M_L, M_S) cell */
function cellOperators(dets: number[], l: number, F: number[], ML: number, MS: number) {
  const w = 2 * l + 1;
  const up = zeros(2 * w);
  for (let i = 1; i < w; i++) { const m = l - i; const c = Math.sqrt(l * (l + 1) - m * (m + 1)); up[i - 1][i] = c; up[i - 1 + w][i + w] = c; }
  const raised = new Set<number>();
  for (const d of dets) for (let i = 1; i < w; i++) for (const o of [0, w]) if (d & (1 << (i + o)) && !(d & (1 << (i - 1 + o)))) raised.add((d ^ (1 << (i + o))) | (1 << (i - 1 + o)));
  const L2 = raised.size ? gram(oneBody([...raised], dets, up)) : zeros(dets.length);
  dets.forEach((_, i) => (L2[i][i] += ML * (ML + 1)));
  return { H: repulsionMatrix(dets, w, repulsion(l, F)), L2, S2: spinSquared(dets, w, MS) };
}
/** simultaneous eigenvectors of H_ee, L², S² in one cell */
function cellStates(dets: number[], l: number, F: number[], ML: number, MS: number) {
  const { H, L2, S2 } = cellOperators(dets, l, F, ML, MS);
  // irrational weights keep the three commuting operators from producing accidental degeneracies
  const K = H.map((r, i) => r.map((x, j) => x + 3.1415926 * 7 * L2[i][j] + 2.7182818 * 97 * S2[i][j]));
  return eigh(K).vectors.map((v) => ({
    c: v, E: expect(v, H),
    L: Math.round((Math.sqrt(1 + 4 * expect(v, L2)) - 1) / 2),
    S: Math.round(Math.sqrt(1 + 4 * expect(v, S2)) - 1) / 2,
  })).sort((a, b) => a.E - b.E);
}
export const termLabel = (L: number, S: number) => `${sup(Math.round(2 * S + 1))}${L_LETTERS[L]}`;

export function shell(l: number, n: number, ratio = 4.5): Shell {
  const key = `${l}|${n}|${ratio}`;
  const hit = SHELLS.get(key);
  if (hit) return hit;
  const w = 2 * l + 1;
  const micro: Micro[] = strings(2 * w, n).map((det) => {
    let ML = 0, ms2 = 0;
    for (let i = 0; i < w; i++) { if (det & (1 << i)) { ML += l - i; ms2++; } if (det & (1 << (i + w))) { ML += l - i; ms2--; } }
    return { det, ML, MS: ms2 / 2, text: occText(det, l) };
  });
  const cells = new Map<string, Cell>();
  for (const m of micro) {
    const k = cellKey(m.ML, m.MS);
    if (!cells.has(k)) cells.set(k, { ML: m.ML, MS: m.MS, micro: [] });
    cells.get(k)!.micro.push(m);
  }
  // take the table apart by counting only
  const left = new Map([...cells].map(([k, c]) => [k, c.micro.length]));
  const terms: Term[] = [];
  for (;;) {
    const top = [...cells.values()].filter((c) => left.get(cellKey(c.ML, c.MS))! > 0 && c.ML >= 0 && c.MS >= 0).sort((a, b) => b.ML - a.ML || b.MS - a.MS)[0];
    if (!top) break;
    const [L, S] = [top.ML, top.MS];
    for (let a = -L; a <= L; a++) for (let b = -S; b <= S; b++) left.set(cellKey(a, b), left.get(cellKey(a, b))! - 1);
    terms.push({ L, S, k: 1 + terms.filter((t) => t.L === L && t.S === S).length, label: termLabel(L, S), count: (2 * L + 1) * (2 * S + 1), E: NaN });
  }
  // energies: diagonalize in the cell M_L = L, M_S = S
  const F = shellEnergies(l, ratio);
  for (const t of terms) {
    const same = cellStates(cells.get(cellKey(t.L, t.S))!.micro.map((m) => m.det), l, F, t.L, t.S).filter((s) => s.L === t.L && s.S === t.S);
    t.E = same[t.k - 1].E;
  }
  const out = { l, n, micro, cells, terms };
  SHELLS.set(key, out);
  return out;
}
/** ground term by Hund's first and second rule: largest S, then largest L */
export const hundTerm = (s: Shell) => [...s.terms].sort((a, b) => b.S - a.S || b.L - a.L)[0];
/** the eigenfunction of one term in one cell of the table: coefficients over the microstates of the cell */
export function termInCell(s: Shell, t: Term, ML: number, MS: number, ratio = 4.5): number[] | null {
  if (Math.abs(ML) > t.L || Math.abs(MS) > t.S) return null;
  const cell = s.cells.get(cellKey(ML, MS));
  if (!cell) return null;
  const found = cellStates(cell.micro.map((m) => m.det), s.l, shellEnergies(s.l, ratio), ML, MS).filter((x) => x.L === t.L && x.S === t.S)[t.k - 1];
  if (!found) return null;
  const big = found.c.reduce((a, b) => (Math.abs(b) > Math.abs(a) + 1e-9 ? b : a), 0);
  return found.c.map((x) => (big < 0 ? -x : x) + 0);
}

/* ---------- dⁿ in a cubic field ---------- */
export type Irrep = 'A1' | 'A2' | 'E' | 'T1' | 'T2';
export const IRREPS: Irrep[] = ['A1', 'A2', 'E', 'T1', 'T2'];
export const DEG: Record<Irrep, number> = { A1: 1, A2: 1, E: 2, T1: 3, T2: 3 };
export interface Block { S: number; sym: Irrep; dim: number; /** H = B·b + C·c + Δ·v */ b: Mat; c: Mat; v: Mat; L2: Mat }
export interface DnModel { n: number; blocks: Block[] }
export interface State {
  /** "3T1#1": multiplicity, irreducible representation, number from below within that symmetry */
  key: string; S: number; sym: Irrep; index: number;
  /** energy, units of B, relative to the barycentre */
  E: number;
  /** mean number of electrons in e_g */
  eg: number;
}

// real d orbitals as traceless symmetric matrices f(r) = rᵀ A r, orthonormal: z², x²−y², xz, yz, xy
const Q: Mat[] = (() => {
  const off = (i: number, j: number) => { const M = zeros(3); M[i][j] = M[j][i] = Math.SQRT1_2; return M; };
  const dg = (a: number, b: number, c: number) => { const s = Math.hypot(a, b, c); return [[a / s, 0, 0], [0, b / s, 0], [0, 0, c / s]]; };
  return [dg(-1, -1, 2), dg(1, -1, 0), off(0, 2), off(1, 2), off(0, 1)];
})();
const FIELD = [0.6, 0.6, -0.4, -0.4, -0.4];
/** the 24 rotations of the group O with their 5 × 5 matrices and the first diagonal element of every irrep */
const OPS = (() => {
  const out: { D: Mat; d11: Record<Irrep, number> }[] = [];
  for (const p of [[0, 1, 2], [1, 2, 0], [2, 0, 1], [1, 0, 2], [0, 2, 1], [2, 1, 0]]) for (let s = 0; s < 8; s++) {
    const sg = [s & 1 ? -1 : 1, s & 2 ? -1 : 1, s & 4 ? -1 : 1];
    const even = (p[1] - p[0] + 3) % 3 === 1 ? 1 : -1;
    if (even * sg[0] * sg[1] * sg[2] !== 1) continue; // proper rotations only
    const R = zeros(3);
    p.forEach((c, r) => (R[r][c] = sg[r]));
    // R A Rᵀ expanded in the five orbitals
    const D = zeros(5);
    Q.forEach((A, a) => {
      const M = zeros(3);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) for (let l = 0; l < 3; l++) M[i][j] += R[i][k] * A[k][l] * R[j][l];
      Q.forEach((B, b) => (D[b][a] = B.reduce((t, r, i) => t + r.reduce((u, x, j) => u + x * M[i][j], 0), 0)));
    });
    // A2 = +1 for E, C3, C4² and −1 for C4, C2′: the parity of the permutation of the axes
    out.push({ D, d11: { A1: 1, A2: even, E: D[0][0], T1: R[2][2], T2: even * R[2][2] } });
  }
  return out;
})();
const det = (M: Mat): number => (M.length === 0 ? 1 : M.length === 1 ? M[0][0] : M[0].reduce((s, x, j) => (x ? s + (j % 2 ? -1 : 1) * x * det(M.slice(1).map((r) => r.filter((_, k) => k !== j))) : s), 0));
const bits = (x: number) => [0, 1, 2, 3, 4].filter((i) => x & (1 << i));

/** <ab|cd> transformed to the real d orbitals */
function realRepulsion(B: number, C: number): Float64Array {
  const V = repulsion(2, racahToF(B, C));
  const h = Math.SQRT1_2;
  // U[m index][orbital] = [re, im]; m index 0 … 4 = +2 … −2
  const U: [number, number][][] = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => [0, 0] as [number, number]));
  U[2][0] = [1, 0];
  U[0][1] = [h, 0]; U[4][1] = [h, 0];
  U[1][2] = [-h, 0]; U[3][2] = [h, 0];
  U[1][3] = [0, h]; U[3][3] = [0, h];
  U[0][4] = [0, -h]; U[4][4] = [0, h];
  let re = Float64Array.from(V), im = new Float64Array(625);
  for (let axis = 0; axis < 4; axis++) {
    const st = 5 ** (3 - axis);
    const nr = new Float64Array(625), ni = new Float64Array(625);
    for (let i = 0; i < 625; i++) {
      if (!re[i] && !im[i]) continue;
      const m = Math.floor(i / st) % 5, base = i - m * st;
      for (let o = 0; o < 5; o++) {
        const [a, b0] = U[m][o]; const b = axis < 2 ? -b0 : b0; // bra orbitals are conjugated
        if (!a && !b) continue;
        nr[base + o * st] += re[i] * a - im[i] * b; ni[base + o * st] += re[i] * b + im[i] * a;
      }
    }
    re = nr; im = ni;
  }
  return re;
}
/** l_x, l_y, l_z in the real d orbitals are i·K with K real and antisymmetric */
const LK: Mat[] = [0, 1, 2].map((ax) => {
  // generator of the rotation about the axis acting on the quadratic forms: δA = G A + A Gᵀ
  const G = zeros(3); const [i, j] = [(ax + 1) % 3, (ax + 2) % 3]; G[i][j] = -1; G[j][i] = 1;
  const K = zeros(5);
  Q.forEach((A, a) => {
    const M = zeros(3);
    for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let k = 0; k < 3; k++) M[x][y] += G[x][k] * A[k][y] + A[x][k] * G[y][k];
    Q.forEach((B, b) => (K[b][a] = B.reduce((t, r, p) => t + r.reduce((u, x, q) => u + x * M[p][q], 0), 0)));
  });
  return K;
});

const MODELS = new Map<number, DnModel>();
/** symmetry-adapted Hamiltonian of dⁿ (n = 1 … 9); built once per n */
export function dnModel(n: number): DnModel {
  const hit = MODELS.get(n);
  if (hit) return hit;
  const nb = Math.floor(n / 2), na = n - nb, ms = (na - nb) / 2;
  const sa = strings(5, na), sb = strings(5, nb), N = sa.length * sb.length;
  const dets = sa.flatMap((a) => sb.map((b) => a | (b << 5)));
  const Hb = repulsionMatrix(dets, 5, realRepulsion(1, 0));
  const Hc = repulsionMatrix(dets, 5, realRepulsion(0, 1));
  const S2 = spinSquared(dets, 5, ms);
  const field = dets.map((d) => FIELD.reduce((s, f, i) => s + f * ((d >> i & 1) + (d >> (i + 5) & 1)), 0));
  const L2 = zeros(N);
  for (const K of LK) {
    const k2 = zeros(10);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) k2[i][j] = k2[i + 5][j + 5] = Math.abs(K[i][j]) < 1e-12 ? 0 : K[i][j];
    gram(oneBody(dets, dets, k2)).forEach((r, i) => r.forEach((x, j) => (L2[i][j] += x)));
  }
  // projectors on the first row of every irreducible representation
  const P = Object.fromEntries(IRREPS.map((g) => [g, zeros(N)])) as Record<Irrep, Mat>;
  for (const { D, d11 } of OPS) {
    const minor = (s: number[]) => s.map((r) => { const R = bits(r); return s.map((c) => { const C = bits(c); return det(R.map((i) => C.map((j) => D[i][j]))); }); });
    const Da = minor(sa), Db = minor(sb);
    for (let a = 0; a < sa.length; a++) for (let c = 0; c < sa.length; c++) {
      if (Math.abs(Da[a][c]) < 1e-12) continue;
      for (let b = 0; b < sb.length; b++) for (let d = 0; d < sb.length; d++) {
        const x = Da[a][c] * Db[b][d];
        if (Math.abs(x) < 1e-12) continue;
        for (const g of IRREPS) if (d11[g]) P[g][a * sb.length + b][c * sb.length + d] += (DEG[g] / 24) * d11[g] * x;
      }
    }
  }
  const apply = (M: Mat, v: number[]) => M.map((r) => r.reduce((s, x, i) => (x && v[i] ? s + x * v[i] : s), 0));
  const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
  const blocks: Block[] = [];
  for (const g of IRREPS) {
    const basis: Mat = [];
    for (let j = 0; j < N; j++) {
      let v = P[g].map((r) => r[j]);
      for (let pass = 0; pass < 2; pass++) for (const b of basis) { const s = dot(b, v); v = v.map((x, i) => x - s * b[i]); }
      const nn = Math.sqrt(dot(v, v));
      if (nn > 1e-6) basis.push(v.map((x) => x / nn));
    }
    if (!basis.length) continue;
    const inBasis = (M: Mat, B: Mat) => { const MB = B.map((v) => apply(M, v)); return B.map((v) => MB.map((w) => dot(v, w))); };
    const spin = eigh(inBasis(S2, basis));
    const groups = new Map<number, Mat>();
    spin.values.forEach((s2, k) => {
      const S = Math.round(Math.sqrt(1 + 4 * Math.max(0, s2)) - 1) / 2;
      const v = new Array<number>(N).fill(0);
      spin.vectors[k].forEach((c, i) => basis[i].forEach((x, q) => (v[q] += c * x)));
      groups.set(S, [...(groups.get(S) ?? []), v]);
    });
    for (const [S, B] of [...groups].sort((x, y) => y[0] - x[0]))
      blocks.push({ S, sym: g, dim: B.length, b: inBasis(Hb, B), c: inBasis(Hc, B), L2: inBasis(L2, B), v: B.map((x) => B.map((y) => x.reduce((s, xi, i) => s + xi * field[i] * y[i], 0))) });
  }
  const m = { n, blocks };
  MODELS.set(n, m);
  return m;
}
/** a model computed elsewhere (Web Worker) */
export const seedModel = (m: DnModel) => void (MODELS.has(m.n) || MODELS.set(m.n, m));
/** all states (or those of spin `only`) at Δ/B = delta (negative: tetrahedral field of size |Δ|), C/B = ratio, units of B */
export function dnStates(n: number, delta: number, ratio: number, only?: number): State[] {
  return dnModel(n).blocks.filter((bl) => only === undefined || bl.S === only).flatMap((bl) => {
    const H = bl.b.map((r, i) => r.map((x, j) => x + ratio * bl.c[i][j] + delta * bl.v[i][j]));
    const { values, vectors } = eigh(H);
    return values.map((E, i) => ({ key: `${Math.round(2 * bl.S + 1)}${bl.sym}#${i + 1}`, S: bl.S, sym: bl.sym, index: i + 1, E, eg: expect(vectors[i], bl.v) + 0.4 * n }));
  });
}
export const groundState = (states: State[]) => states.reduce((a, b) => (b.E < a.E - 1e-9 || (Math.abs(b.E - a.E) < 1e-9 && b.S > a.S) ? b : a));
/** free-ion term from which every state starts: key → "³F" (states of one symmetry do not cross) */
export function parents(n: number, ratio: number): Map<string, string> {
  const out = new Map<string, string>();
  for (const bl of dnModel(n).blocks) {
    const H = bl.b.map((r, i) => r.map((x, j) => x + ratio * bl.c[i][j]));
    // a very small multiple of L² separates terms of equal energy (²H and ²P of d³) without changing the order
    const { vectors } = eigh(H.map((r, i) => r.map((x, j) => x + 1e-5 * Math.PI * bl.L2[i][j])));
    vectors.forEach((v, i) => out.set(`${Math.round(2 * bl.S + 1)}${bl.sym}#${i + 1}`, termLabel(Math.round((Math.sqrt(1 + 4 * Math.max(0, expect(v, bl.L2))) - 1) / 2), bl.S)));
  }
  return out;
}
/** largest total spin of dⁿ */
export const maxSpin = (n: number) => Math.min(n, 10 - n) / 2;
/** Δ/B (octahedral, up to `hi`) at which the ground state changes from high spin to low spin, or null */
export function spinCrossover(n: number, ratio: number, hi = 80): number | null {
  if (n < 4 || n > 7) return null;
  const S = maxSpin(n);
  const low = n % 2 ? 0.5 : n === 4 ? 1 : 0; // t2g⁴: S = 1; t2g⁵, t2g⁶e_g: S = ½; t2g⁶: S = 0
  const min = (d: number, s: number) => Math.min(...dnStates(n, d, ratio, s).map((x) => x.E));
  const gap = (d: number) => min(d, low) - min(d, S);
  if (gap(hi) > 0) return null;
  let [a, b] = [0, hi];
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (gap(m) > 0) a = m; else b = m; }
  return (a + b) / 2;
}
export interface DnCurves {
  n: number; ratio: number; x: number[]; cross: number | null;
  states: { key: string; S: number; sym: Irrep; index: number; parent: string; E: number[]; eg: number[] }[];
}
/** state energies over a range of Δ/B; the point of the spin change is one of the grid points */
export function dnCurves(n: number, ratio: number, lo: number, hi: number, steps: number, only?: number): DnCurves {
  const cross = lo >= 0 ? spinCrossover(n, ratio, hi) : null;
  const x = Array.from({ length: steps + 1 }, (_, i) => lo + ((hi - lo) * i) / steps);
  if (cross !== null) x.push(cross);
  x.sort((a, b) => a - b);
  const par = parents(n, ratio);
  const all = x.map((d) => dnStates(n, d, ratio, only));
  return { n, ratio, x, cross, states: all[0].map((s, i) => ({ key: s.key, S: s.S, sym: s.sym, index: s.index, parent: par.get(s.key)!, E: all.map((r) => r[i].E), eg: all.map((r) => r[i].eg) })) };
}

/** label of a state with markup: "³T_{1g}" (octahedral) or "³T_{1}" (tetrahedral) */
export const stateLabel = (S: number, sym: Irrep, oct = true) => `${sup(Math.round(2 * S + 1))}${sym[0]}${sym.length > 1 || oct ? `_{${sym.slice(1)}${oct ? 'g' : ''}}` : ''}`;

/* ---------- from band positions to Δ and B ---------- */
export interface BandFit { delta: number; B: number; Delta: number; rms: number; calc: number[] }
/** least squares for Δ and B from spin-allowed bands (cm⁻¹) assigned to states; needs at least two bands */
export function fitBands(n: number, bands: { nu: number; key: string }[], ratio = 4.5, hi = 60): BandFit {
  const S = maxSpin(n);
  const at = (d: number) => {
    const st = dnStates(n, d, ratio, S);
    const g = Math.min(...st.map((s) => s.E));
    const e = bands.map((b) => st.find((s) => s.key === b.key)!.E - g);
    const B = e.reduce((t, x, i) => t + x * bands[i].nu, 0) / e.reduce((t, x) => t + x * x, 0);
    const r = Math.sqrt(e.reduce((t, x, i) => t + (B * x - bands[i].nu) ** 2, 0) / e.length);
    return { delta: d, B, Delta: d * B, rms: r, calc: e.map((x) => B * x) };
  };
  let best = at(1);
  for (let d = 1.5; d <= hi; d += 0.5) { const f = at(d); if (f.rms < best.rms) best = f; }
  let [a, b] = [Math.max(0.1, best.delta - 0.5), best.delta + 0.5];
  for (let i = 0; i < 40; i++) { const [p, q] = [a + (b - a) * 0.382, a + (b - a) * 0.618]; if (at(p).rms < at(q).rms) b = q; else a = p; }
  return at((a + b) / 2);
}
