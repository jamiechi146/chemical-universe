// CO stretching bands of metal carbonyls, mode "carbonyl" of the "ir-spectrum" type (pure functions, no DOM).
//   geometry -> point group (symmetry.ts, from the coordinates) -> representation of the CO stretches -> irreducible
//   parts -> IR activity (contains x, y, z) and Raman activity (contains quadratic functions), all from the matrices;
//   positions: energy-factored CO force field (Cotton-Kraihanzel): one constant per kind of CO, one interaction constant
//   for cis (or non-linear) pairs, one for trans pairs; every CO is a separate oscillator with the reduced mass of CO;
//   IR intensities: equal bond-dipole derivatives along the M-CO directions (illustrative).
// Force constants are in N/m (1 mdyn/Å = 100 N/m), wavenumbers in cm⁻¹.
import { charGroup, type GroupName } from './characters.ts';
import { hooke } from './ir.ts';
import { analyse, mul, same, trace, type Mat, type PointGroup, type SymAtom, type Vec } from './symmetry.ts';

export type GeometryId = 'oh6' | 'c4v5' | 'cis4' | 'trans4' | 'fac3' | 'mer3' | 'cis2' | 'trans2' | 'tbp5' | 'tbpax4' | 'tbpeq4' | 'td4' | 'td3';
export interface CarbonylGeometry {
  id: GeometryId;
  name: string;
  /** directions of the CO ligands and of the other ligands L */
  co: Vec[];
  L: Vec[];
  /** kind of each CO: 1 or 2 (equivalent CO have the same number) */
  cls: number[];
  /** the class labels need words in the interface: how the two kinds differ */
  kinds: 'one' | 'trans' | 'axial';
}
const s2 = Math.SQRT1_2;
const [X, Y, Z]: Vec[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const neg = (v: Vec): Vec => [-v[0], -v[1], -v[2]];
const eq3 = (k: number): Vec => [Math.cos((2 * Math.PI * k) / 3), Math.sin((2 * Math.PI * k) / 3), 0];
/** three directions around +z like the edges of an octahedron (angle 90 deg) or of a tetrahedron, pointing to -z */
const cone = (k: number, cosT: number): Vec => [Math.sqrt(1 - cosT * cosT) * Math.cos((2 * Math.PI * k) / 3), Math.sqrt(1 - cosT * cosT) * Math.sin((2 * Math.PI * k) / 3), cosT];
const R3 = 1 / Math.sqrt(3);
// Orientation: principal axis z; in C2v the axial CO lie on x, so that B1 is symmetric to the xz plane.
export const GEOMETRIES: CarbonylGeometry[] = [
  { id: 'oh6', name: 'M(CO)₆', co: [X, neg(X), Y, neg(Y), Z, neg(Z)], L: [], cls: [1, 1, 1, 1, 1, 1], kinds: 'one' },
  { id: 'c4v5', name: 'M(CO)₅L', co: [Z, X, neg(X), Y, neg(Y)], L: [neg(Z)], cls: [1, 2, 2, 2, 2], kinds: 'trans' },
  { id: 'cis4', name: 'cis-M(CO)₄L₂', co: [[0, s2, s2], [0, -s2, s2], X, neg(X)], L: [[0, s2, -s2], [0, -s2, -s2]], cls: [1, 1, 2, 2], kinds: 'trans' },
  { id: 'trans4', name: 'trans-M(CO)₄L₂', co: [X, neg(X), Y, neg(Y)], L: [Z, neg(Z)], cls: [1, 1, 1, 1], kinds: 'one' },
  { id: 'fac3', name: 'fac-M(CO)₃L₃', co: [0, 1, 2].map((k) => cone(k, R3)), L: [0, 1, 2].map((k) => neg(cone(k, R3))), cls: [1, 1, 1], kinds: 'one' },
  { id: 'mer3', name: 'mer-M(CO)₃L₃', co: [Z, X, neg(X)], L: [neg(Z), Y, neg(Y)], cls: [1, 2, 2], kinds: 'trans' },
  { id: 'cis2', name: 'cis-M(CO)₂L₄', co: [[s2, 0, s2], [-s2, 0, s2]], L: [[s2, 0, -s2], [-s2, 0, -s2], Y, neg(Y)], cls: [1, 1], kinds: 'one' },
  { id: 'trans2', name: 'trans-M(CO)₂L₄', co: [Z, neg(Z)], L: [X, neg(X), Y, neg(Y)], cls: [1, 1], kinds: 'one' },
  { id: 'tbp5', name: 'M(CO)₅', co: [Z, neg(Z), eq3(0), eq3(1), eq3(2)], L: [], cls: [1, 1, 2, 2, 2], kinds: 'axial' },
  { id: 'tbpax4', name: 'ax-M(CO)₄L', co: [Z, eq3(0), eq3(1), eq3(2)], L: [neg(Z)], cls: [1, 2, 2, 2], kinds: 'axial' },
  { id: 'tbpeq4', name: 'eq-M(CO)₄L', co: [X, neg(X), [0, Math.sqrt(3) / 2, 0.5], [0, -Math.sqrt(3) / 2, 0.5]], L: [neg(Z)], cls: [1, 1, 2, 2], kinds: 'axial' },
  { id: 'td4', name: 'M(CO)₄', co: [[R3, R3, R3], [R3, -R3, -R3], [-R3, R3, -R3], [-R3, -R3, R3]], L: [], cls: [1, 1, 1, 1], kinds: 'one' },
  { id: 'td3', name: 'M(CO)₃L', co: [0, 1, 2].map((k) => cone(k, 1 / 3)), L: [neg(Z)], cls: [1, 1, 1], kinds: 'one' },
];
export const geometry = (id: string) => GEOMETRIES.find((g) => g.id === id);

/** M, C, O and L positions (Å); the lengths only serve the drawing, the symmetry depends on the directions */
export const LEN = { MC: 1.95, CO: 1.15, ML: 2.3 };
export function atomsOf(g: CarbonylGeometry): SymAtom[] {
  const at = (el: string, u: Vec, r: number): SymAtom => ({ el, x: u[0] * r, y: u[1] * r, z: u[2] * r });
  return [at('M', X, 0), ...g.co.map((u) => at('C', u, LEN.MC)), ...g.co.map((u) => at('O', u, LEN.MC + LEN.CO)), ...g.L.map((u) => at('L', u, LEN.ML))];
}

/* ---------- symmetric eigenvalue problem (cyclic Jacobi) ---------- */
export function eigen(A: number[][]): { values: number[]; vectors: number[][] } {
  const n = A.length;
  const a = A.map((r) => [...r]);
  const v: number[][] = a.map((_, i) => a.map((__, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        off += a[p][q] ** 2;
        if (Math.abs(a[p][q]) < 1e-14) continue;
        const th = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = (th < 0 ? -1 : 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) [a[k][p], a[k][q]] = [c * a[k][p] - s * a[k][q], s * a[k][p] + c * a[k][q]];
        for (let k = 0; k < n; k++) [a[p][k], a[q][k]] = [c * a[p][k] - s * a[q][k], s * a[p][k] + c * a[q][k]];
        for (let k = 0; k < n; k++) [v[k][p], v[k][q]] = [c * v[k][p] - s * v[k][q], s * v[k][p] + c * v[k][q]];
      }
    if (off < 1e-22) break;
  }
  const order = a.map((_, i) => i).sort((i, j) => a[j][j] - a[i][i]);
  return { values: order.map((i) => a[i][i]), vectors: order.map((i) => v.map((r) => r[i])) };
}
const dotN = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

/* ---------- reduction of the CO stretching representation ---------- */
export interface Irrep {
  /** plain label, e.g. "T1u"; pretty(label) gives subscripts */
  label: string;
  deg: number;
  /** how many times it occurs among the CO stretches */
  count: number;
  chi: number[];
  ir: boolean;
  raman: boolean;
}
export interface CarbonylSymmetry {
  pg: PointGroup;
  /** perm[g][i]: CO number i is carried to CO number perm[g][i] */
  perm: number[][];
  /** number of CO left in place by each operation */
  chi: number[];
  irreps: Irrep[];
}
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const isMat = (m: Mat, d: Vec) => near(m[0], d[0]) && near(m[4], d[1]) && near(m[8], d[2]);

/** Mulliken label from the characters (enough for the groups of the geometries above) */
function mulliken(pg: PointGroup, chi: number[], deg: number): string {
  const find = (f: (o: PointGroup['ops'][number]) => boolean) => pg.ops.findIndex(f);
  const c = (i: number) => (i < 0 ? undefined : chi[i]);
  const cubic = pg.name === 'Oh' || pg.name === 'Td';
  let s = deg === 3 ? 'T' : deg === 2 ? 'E' : 'A';
  if (deg === 1 && !cubic && c(find((o) => o.kind === 'C' && o.n === pg.elements[pg.principal].n && o.k === 1))! < 0) s = 'B';
  if (cubic) {
    const four = c(find((o) => o.kind === (pg.name === 'Oh' ? 'C' : 'S') && o.n === 4))!;
    if (deg !== 2) s += four > 0 ? '1' : '2';
  } else if (deg === 1) {
    // twofold axis along x (D groups) or mirror plane xz (Cnv); in D3h / C3v any of the equivalent elements
    const d = pg.name[0] === 'D';
    let i = find((o) => isMat(o.m, d ? [1, -1, -1] : [1, -1, 1]));
    if (i < 0) i = find((o) => (d ? o.kind === 'C' && o.n === 2 && Math.abs(o.axis![2]) < 1e-6 : o.kind === 's'));
    s += c(i)! > 0 ? '1' : '2';
  }
  const inv = c(find((o) => o.kind === 'i'));
  if (inv !== undefined) return s + (inv > 0 ? 'g' : 'u');
  const sh = c(find((o) => o.kind === 's' && isMat(o.m, [1, 1, -1])));
  return sh !== undefined && pg.name[0] === 'D' ? s + (sh > 0 ? "'" : "''") : s;
}

const cache = new Map<string, CarbonylSymmetry>();
export function symmetryOf(g: CarbonylGeometry): CarbonylSymmetry {
  const hit = cache.get(g.id);
  if (hit) return hit;
  const pg = analyse(atomsOf(g));
  const n = g.co.length;
  const perm = pg.ops.map((o) => o.perm.slice(1, n + 1).map((j) => j - 1));
  // An invariant matrix with a different value for every set of equivalent pairs: its eigenspaces are the irreducible
  // subspaces, without accidental degeneracies.
  const W = Array.from({ length: n }, () => new Array<number>(n).fill(NaN));
  let id = 0;
  for (let i = 0; i < n; i++)
    for (let j = i; j < n; j++)
      if (Number.isNaN(W[i][j])) {
        const w = Math.sin(1 + 7.31 * ++id) * 3 + id * 0.37;
        for (const p of perm) W[p[i]][p[j]] = W[p[j]][p[i]] = w;
      }
  const e = eigen(W);
  const irreps: Irrep[] = [];
  const h = pg.order;
  for (let a = 0; a < n; ) {
    let b = a;
    while (b < n && Math.abs(e.values[b] - e.values[a]) < 1e-7) b++;
    const sp = e.vectors.slice(a, b);
    const chi = perm.map((p) => sp.reduce((s, v) => s + v.reduce((t, x, i) => t + x * v[p[i]], 0), 0));
    const old = irreps.find((r) => r.chi.every((x, i) => near(x, chi[i])));
    if (old) old.count++;
    else {
      const xyz = pg.ops.map((o) => trace(o.m));
      const quad = pg.ops.map((o, i) => (xyz[i] ** 2 + trace(mul(o.m, o.m))) / 2);
      irreps.push({ label: mulliken(pg, chi, b - a), deg: b - a, count: 1, chi, ir: dotN(chi, xyz) / h > 0.5, raman: dotN(chi, quad) / h > 0.5 });
    }
    a = b;
  }
  irreps.sort((p, q) => (p.label < q.label ? -1 : 1));
  const out = { pg, perm, chi: perm.map((p) => p.filter((j, i) => i === j).length), irreps };
  cache.set(g.id, out);
  return out;
}
/** "A1g" -> "A_{1g}", "A2''" -> "A_{2}″": the label markup of viz/plot2d.ts */
export const markup = (label: string) => label.replace(/^(.)([0-9gu]+)/, '$1_{$2}').replace("''", '″').replace("'", '′');
/** "A_{1g} + E_{g} + T_{1u}" */
export const gammaText = (s: CarbonylSymmetry) => s.irreps.map((r) => (r.count > 1 ? r.count : '') + markup(r.label)).join(' + ');
export const irBands = (s: CarbonylSymmetry) => s.irreps.reduce((n, r) => n + (r.ir ? r.count : 0), 0);
export const ramanBands = (s: CarbonylSymmetry) => s.irreps.reduce((n, r) => n + (r.raman ? r.count : 0), 0);

/* ---------- force field ---------- */
export interface ForceField {
  k1: number;
  k2: number;
  /** interaction of cis (all non-linear) pairs */
  kc: number;
  /** interaction of trans pairs */
  kt: number;
}
export interface Level {
  id: string;
  irrep: Irrep;
  /** eigenvalue (N/m) */
  k: number;
  nu: number;
  /** orthonormal vectors over the CO ligands, one per degenerate partner */
  vecs: number[][];
  /** relative IR intensity of the whole level: sum over the partners of |sum c_i u_i|² */
  I: number;
}
/** wavenumber of a CO oscillator with the (effective) force constant k in N/m, and back */
export const nuOf = (k: number) => (k > 0 ? hooke(k, 'C', 'O') : 0);
export const kOf = (nu: number) => (nu / hooke(1, 'C', 'O')) ** 2;

export function forceMatrix(g: CarbonylGeometry, f: ForceField): number[][] {
  return g.co.map((u, i) => g.co.map((w, j) => (i === j ? (g.cls[i] === 1 ? f.k1 : f.k2) : u[0] * w[0] + u[1] * w[1] + u[2] * w[2] < -0.99 ? f.kt : f.kc)));
}
export function levels(g: CarbonylGeometry, f: ForceField): Level[] {
  const s = symmetryOf(g);
  const F = forceMatrix(g, f);
  const n = g.co.length;
  const out: Level[] = [];
  for (const r of s.irreps) {
    // orthonormal basis of the range of the projection operator of this irreducible representation
    const basis: number[][] = [];
    for (let j = 0; j < n && basis.length < r.deg * r.count; j++) {
      const v = new Array<number>(n).fill(0);
      s.perm.forEach((p, o) => (v[p[j]] += (r.deg * r.chi[o]) / s.pg.order));
      for (const b of basis) { const d = dotN(v, b); v.forEach((_, i) => (v[i] -= d * b[i])); }
      const l = Math.sqrt(dotN(v, v));
      if (l > 1e-6) basis.push(v.map((x) => x / l));
    }
    const Fb = basis.map((a) => basis.map((b) => dotN(a, F.map((row) => dotN(row, b)))));
    const e = eigen(Fb);
    for (let c = 0; c < r.count; c++) {
      const space = e.vectors.slice(c * r.deg, (c + 1) * r.deg).map((q) => g.co.map((_, i) => q.reduce((t, x, b) => t + x * basis[b][i], 0)));
      const vecs = tidy(g, space);
      const k = e.values[c * r.deg];
      const I = vecs.reduce((t, v) => t + [0, 1, 2].reduce((q, a) => q + v.reduce((z, x, i) => z + x * g.co[i][a], 0) ** 2, 0), 0);
      out.push({ id: `${r.label}#${c + 1}`, irrep: r, k, nu: nuOf(k), vecs, I: r.ir ? I : 0 });
    }
  }
  return out.sort((a, b) => b.nu - a.nu || (a.id < b.id ? -1 : 1));
}
/** real partners of a degenerate level along x, y, z or like z², x²−y² instead of an arbitrary mixture */
function tidy(g: CarbonylGeometry, space: number[][]): number[][] {
  const tries = [g.co.map((u) => u[2]), g.co.map((u) => u[0]), g.co.map((u) => u[1]), g.co.map((u) => 3 * u[2] ** 2 - 1), g.co.map((u) => u[0] ** 2 - u[1] ** 2), ...g.co.map((_, i) => g.co.map((__, j) => (i === j ? 1 : 0)))];
  const out: number[][] = [];
  for (const t of tries) {
    if (out.length === space.length) break;
    const v = new Array<number>(t.length).fill(0);
    for (const b of space) { const d = dotN(t, b); b.forEach((x, i) => (v[i] += d * x)); }
    for (const b of out) { const d = dotN(v, b); b.forEach((x, i) => (v[i] -= d * x)); }
    const l = Math.sqrt(dotN(v, v));
    if (l > 0.1) {
      const big = v.reduce((m, x) => (Math.abs(x) > Math.abs(m) + 1e-6 ? x : m), 0);
      out.push(v.map((x) => (x / l) * (big < 0 ? -1 : 1)));
    }
  }
  return out;
}

/* ---------- item data and fits ---------- */
export interface CarbonylCompound {
  id: string;
  name: string;
  geometry: GeometryId;
  series: string;
  /** observed bands (cm⁻¹); a Raman-only band is marked */
  obs: { irrep: string; nu: number; raman?: boolean }[];
  /** where the values were read */
  source: string;
}
export interface CarbonylData {
  mode: 'carbonyl';
  /** geometries offered, with the number of IR bands given by the textbook */
  geometries: { id: GeometryId; bands: number; source: string }[];
  series: { id: string; name: string; note: string }[];
  compounds: CarbonylCompound[];
  /** free CO (cm⁻¹) */
  free: { nu: number; source: string };
}
export const isCarbonyl = (d: unknown): d is CarbonylData => (d as { mode?: string } | undefined)?.mode === 'carbonyl';

/** force constants from the observed bands; null when there are fewer bands than constants */
export function fit(c: CarbonylCompound): ForceField | null {
  const l = (id: string, i = 0) => c.obs.filter((o) => o.irrep === id).map((o) => kOf(o.nu)).sort((a, b) => b - a)[i];
  if (c.geometry === 'oh6' && c.obs.length === 3) {
    const [A, E, T] = [l('A1g'), l('Eg'), l('T1u')];
    const k = (A + 2 * E + 3 * T) / 6;
    return { k1: k, k2: k, kc: (A - E) / 6, kt: k - T };
  }
  if (c.geometry === 'fac3' && c.obs.length === 2) {
    const [A, E] = [l('A1'), l('E')];
    return { k1: (A + 2 * E) / 3, k2: (A + 2 * E) / 3, kc: (A - E) / 3, kt: 0 };
  }
  if (c.geometry === 'tbpax4' && c.obs.length === 3) {
    // E: k2 - kc; A1: [[k1, √3 kc], [√3 kc, k2 + 2 kc]]  ->  (S - 3x)(E + 3x) - 3x² = P with x = kc
    const [a, b, E] = [l('A1'), l('A1', 1), l('E')];
    const [S, P] = [a + b - E, a * b];
    const [qa, qb, qc] = [-12, 3 * S - 3 * E, S * E - P];
    const D = qb * qb - 4 * qa * qc;
    if (D < 0) return null;
    const x = [(-qb + Math.sqrt(D)) / (2 * qa), (-qb - Math.sqrt(D)) / (2 * qa)].filter((v) => v > 0).sort((p, q) => p - q)[0];
    return x === undefined ? null : { k1: S - 3 * x, k2: E + x, kc: x, kt: 0 };
  }
  return null;
}
/** levels shown for a compound: all of them after a fit, otherwise only the observed ones (effective constant) */
export function compoundLevels(c: CarbonylCompound): Level[] {
  const g = geometry(c.geometry)!;
  const f = fit(c);
  if (f) return levels(g, f);
  return c.obs.map((o) => {
    const k = kOf(o.nu);
    return { ...levels(g, { k1: k, k2: k, kc: 0, kt: 0 }).find((x) => x.irrep.label === o.irrep)!, k, nu: o.nu };
  });
}

/* ---------- checks ---------- */
/** analytic secular equations of the energy-factored force field (k1, k2, kc, kt as above), eigenvalues per irreducible part */
export function analytic(id: GeometryId, { k1, k2, kc, kt }: ForceField): Record<string, number[]> {
  const two = (a: number, b: number, d: number) => { const r = Math.sqrt(((a - d) / 2) ** 2 + b * b); return [(a + d) / 2 + r, (a + d) / 2 - r]; };
  const r2 = Math.SQRT2;
  const r3 = Math.sqrt(3);
  switch (id) {
    case 'oh6': return { A1g: [k1 + kt + 4 * kc], Eg: [k1 + kt - 2 * kc], T1u: [k1 - kt] };
    case 'c4v5': return { A1: two(k1, 2 * kc, k2 + kt + 2 * kc), B1: [k2 + kt - 2 * kc], E: [k2 - kt] };
    case 'cis4': return { A1: two(k1 + kc, 2 * kc, k2 + kt), B1: [k2 - kt], B2: [k1 - kc] };
    case 'trans4': return { A1g: [k1 + kt + 2 * kc], B1g: [k1 + kt - 2 * kc], Eu: [k1 - kt] };
    case 'fac3': case 'td3': return { A1: [k1 + 2 * kc], E: [k1 - kc] };
    case 'mer3': return { A1: two(k1, r2 * kc, k2 + kt), B1: [k2 - kt] };
    case 'cis2': return { A1: [k1 + kc], B1: [k1 - kc] };
    case 'trans2': return { A1g: [k1 + kt], A2u: [k1 - kt] };
    case 'tbp5': return { "A1'": two(k1 + kt, r2 * r3 * kc, k2 + 2 * kc), "A2''": [k1 - kt], "E'": [k2 - kc] };
    case 'tbpax4': return { A1: two(k1, r3 * kc, k2 + 2 * kc), E: [k2 - kc] };
    case 'tbpeq4': return { A1: two(k1 + kt, 2 * kc, k2 + kc), B1: [k1 - kt], B2: [k2 - kc] };
    case 'td4': return { A1: [k1 + 3 * kc], T2: [k1 - kc] };
  }
}
const GROUP: Record<GeometryId, string> = { oh6: 'Oh', c4v5: 'C4v', cis4: 'C2v', trans4: 'D4h', fac3: 'C3v', mer3: 'C2v', cis2: 'C2v', trans2: 'D4h', tbp5: 'D3h', tbpax4: 'C3v', tbpeq4: 'C2v', td4: 'Td', td3: 'C3v' };
/** IR-active and Raman-active species of the character tables */
const IR: Record<string, string[]> = { Oh: ['T1u'], D4h: ['A2u', 'Eu'], D3h: ["A2''", "E'"], Td: ['T2'], C4v: ['A1', 'E'], C3v: ['A1', 'E'], C2v: ['A1', 'B1', 'B2'] };
const RAMAN: Record<string, string[]> = { Oh: ['A1g', 'Eg', 'T2g'], D4h: ['A1g', 'B1g', 'B2g', 'Eg'], D3h: ["A1'", "E'", "E''"], Td: ['A1', 'E', 'T2'], C4v: ['A1', 'B1', 'B2', 'E'], C3v: ['A1', 'E'], C2v: ['A1', 'A2', 'B1', 'B2'] };

export function checkCarbonyl(d: CarbonylData): string[] {
  const out: string[] = [];
  const bad = (m: string) => out.push(`carbonyl: ${m}`);
  if (!(d.free?.nu > 0) || !d.free.source) bad('缺少游离 CO 的波数或出处');
  for (const e of d.geometries) {
    const g = geometry(e.id);
    if (!g) { bad(`未知构型 ${e.id}`); continue; }
    if (!e.source) bad(`${e.id} 的谱带数没有出处`);
    const s = symmetryOf(g);
    if (s.pg.name !== GROUP[g.id]) bad(`${g.id} 的点群应为 ${GROUP[g.id]}，得到 ${s.pg.name}`);
    const table = charGroup(s.pg.name as GroupName);
    const cls = s.pg.ops.map((o) => { const i = table.ops.findIndex((m) => same(m, o.m, 1e-3)); return table.classes.findIndex((c) => c.ops.includes(i)); });
    for (const r of s.irreps) if (table.irreps.find((x) => cls.every((c, i) => c >= 0 && near(x.chi[c], r.chi[i])))?.name !== markup(r.label)) bad(`${g.id}/${r.label} 与特征标表不符`);
    const nIr = irBands(s);
    if (nIr !== e.bands) bad(`${g.id} 应有 ${e.bands} 条红外谱带，得到 ${nIr}`);
    if (s.irreps.reduce((n, r) => n + r.deg * r.count, 0) !== g.co.length) bad(`${g.id} 约化后的维数不等于 CO 个数`);
    for (const r of s.irreps) {
      const m = r.chi.reduce((t, x, i) => t + x * s.chi[i], 0) / s.pg.order;
      if (Math.abs(m - r.count) > 1e-6) bad(`${g.id}/${r.label} 约化公式给出 ${m}，应为 ${r.count}`);
      if (r.ir !== IR[s.pg.name].includes(r.label)) bad(`${g.id}/${r.label} 红外活性不对`);
      if (r.raman !== RAMAN[s.pg.name].includes(r.label)) bad(`${g.id}/${r.label} Raman 活性不对`);
    }
    // equivalent CO have the same class number, and the class number changes between inequivalent CO
    g.co.forEach((_, i) => g.co.forEach((__, j) => { if (s.perm.some((p) => p[i] === j) !== (g.cls[i] === g.cls[j])) bad(`${g.id} 中 CO ${i + 1} 与 ${j + 1} 的分类与对称性不符`); }));
    for (const f of [{ k1: 1400, k2: 1400, kc: 0, kt: 0 }, { k1: 1550, k2: 1610, kc: 28, kt: 56 }, { k1: 1900, k2: 1400, kc: 50, kt: 100 }, { k1: 1400, k2: 1900, kc: 33, kt: 41 }]) {
      const ls = levels(g, f);
      const want = analytic(g.id, f);
      for (const [r, vs] of Object.entries(want)) {
        const got = ls.filter((l) => l.irrep.label === r).map((l) => l.k).sort((a, b) => b - a);
        if (got.length !== vs.length || got.some((x, i) => Math.abs(x - vs[i]) > 1e-6)) bad(`${g.id}/${r} 的本征值 ${got.map((x) => x.toFixed(3))} 与久期方程的解 ${vs.map((x) => x.toFixed(3))} 不符`);
      }
      if (new Set(ls.map((l) => l.irrep.label)).size !== Object.keys(want).length) bad(`${g.id} 的不可约表示与久期方程不符`);
      const F = forceMatrix(g, f);
      if (Math.abs(ls.reduce((t, l) => t + l.k * l.vecs.length, 0) - F.reduce((t, r, i) => t + r[i], 0)) > 1e-6) bad(`${g.id} 本征值之和不等于矩阵的迹`);
      for (const l of ls) {
        if (l.vecs.length !== l.irrep.deg) bad(`${g.id}/${l.id} 简并分量个数不对`);
        if (!Number.isFinite(l.nu) || l.nu <= 0) bad(`${g.id}/${l.id} 波数无效`);
        for (const v of l.vecs) if (F.some((row, i) => Math.abs(dotN(row, v) - l.k * v[i]) > 1e-5)) bad(`${g.id}/${l.id} 不是本征向量`);
        const raw = l.vecs.reduce((t, v) => t + [0, 1, 2].reduce((q, a) => q + v.reduce((z, x, i) => z + x * g.co[i][a], 0) ** 2, 0), 0);
        if (!l.irrep.ir && raw > 1e-9) bad(`${g.id}/${l.id} 红外非活性，但偶极变化不为零`);
      }
    }
  }
  // two CO at the angle phi: I(sym) / I(asym) = cot²(phi/2)
  const c2 = levels(geometry('cis2')!, { k1: 1600, k2: 1600, kc: 30, kt: 60 });
  if (Math.abs(c2[0].I / c2[1].I - 1) > 1e-9) bad('夹角 90° 的二羰基，两条谱带的强度比应为 1');
  const t3 = levels(geometry('td3')!, { k1: 1600, k2: 1600, kc: 30, kt: 60 });
  if (Math.abs(t3[0].I / t3[1].I - 1 / 8) > 1e-9) bad('M(CO)₃L 的 A₁ 与 E 强度比应为 1/8（CO 与主轴的夹角余弦为 1/3）');
  for (const c of d.compounds) {
    if (!c.source) bad(`${c.id} 没有出处`);
    if (!d.series.some((s) => s.id === c.series)) bad(`${c.id} 的系列不存在`);
    const g = geometry(c.geometry);
    if (!g || !d.geometries.some((x) => x.id === c.geometry)) { bad(`${c.id} 的构型不存在`); continue; }
    const s = symmetryOf(g);
    for (const o of c.obs) {
      const r = s.irreps.find((x) => x.label === o.irrep);
      if (!r) bad(`${c.id}: ${g.id} 没有 ${o.irrep}`);
      else if (o.raman ? !r.raman : !r.ir) bad(`${c.id}/${o.irrep} 的活性与标注不符`);
      if (!(o.nu > 1500 && o.nu < 2400)) bad(`${c.id}/${o.irrep} 的波数超出 ν(CO) 范围`);
    }
    const f = fit(c);
    const ls = compoundLevels(c);
    if (f && !(f.k1 > 0 && f.k2 > 0 && f.kc > 0 && f.kt >= 0)) bad(`${c.id} 拟合出的力常数不合理：${JSON.stringify(f)}`);
    for (const o of c.obs) if (!ls.some((l) => l.irrep.label === o.irrep && Math.abs(l.nu - o.nu) < 0.01)) bad(`${c.id}/${o.irrep} 拟合后没有重现 ${o.nu} cm⁻¹`);
  }
  return out;
}
