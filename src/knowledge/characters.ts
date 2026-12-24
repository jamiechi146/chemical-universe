// Group representations computed from real operation matrices (pure functions, no DOM).
//   charGroup(name)    operations (closure of one matrix per class), classes in textbook order, irreducible
//                      representations as matrices: every irrep is spanned by polynomials in x, y, z, and the matrix
//                      D(R) is found by applying R to them. No character is typed in.
//   repXyz, repAxial, repAtoms, repPoly      representation matrices of a basis
//   characters, reduce                        reducible characters per class and the reduction formula, term by term
//   irActive / ramanActive, vibrations        activity from x, y, z and the quadratic functions; Gamma(3N) - T - R
//   projection, salcs                         projection operators and orthonormal symmetry-adapted combinations
//   product, gaussIntegral                    direct products and the integral that the selection rule is about
// Conventions: matrices act on column vectors; (R f)(r) = f(R^-1 r); R f_n = sum_k D_kn(R) f_k. Principal axis = z.
// sigma-v contains x (C2v: sigma-v = xz, the plane of the molecule, as in Miessler); C2' lies along x.
// Names use the markup of viz/plot2d.ts: "A_{1g}", "E′".
import { axisMatrix, centroid, closure, conjugacyClasses, det, IDENTITY, INVERSION, multiplicationTable, permutation, same, unit, type Mat, type SymAtom, type Vec } from './symmetry.ts';
import { shapeById } from './shape-molecules.ts';

export type GroupName = 'C2v' | 'C3v' | 'C4v' | 'C2h' | 'D2h' | 'D3h' | 'D4h' | 'Td' | 'Oh';
export const GROUP_NAMES: GroupName[] = ['C2v', 'C3v', 'C4v', 'C2h', 'D2h', 'D3h', 'D4h', 'Td', 'Oh'];
export const GROUP_LABEL: Record<GroupName, string> = { C2v: 'C_{2v}', C3v: 'C_{3v}', C4v: 'C_{4v}', C2h: 'C_{2h}', D2h: 'D_{2h}', D3h: 'D_{3h}', D4h: 'D_{4h}', Td: 'T_{d}', Oh: 'O_{h}' };

/** polynomial: terms c·x^i·y^j·z^k */
export type Poly = [number, number, number, number][];
export type M = number[][];

export interface CharClass {
  /** "C_{3}", without the number of operations */
  label: string;
  /** indices into ops */
  ops: number[];
}
export interface Irrep {
  name: string;
  dim: number;
  /** functions that span it: partners in a fixed order, equally normalised */
  f: Poly[];
  /** one matrix per operation */
  D: M[];
  /** one character per class */
  chi: number[];
}
export interface CharGroup {
  name: GroupName;
  ops: Mat[];
  /** name of each operation = label of its class */
  classOf: number[];
  classes: CharClass[];
  irreps: Irrep[];
  table: number[][];
}

/* ---------- polynomials ---------- */
export const evalPoly = (p: Poly, r: Vec) => p.reduce((s, [c, i, j, k]) => s + c * r[0] ** i * r[1] ** j * r[2] ** k, 0);
export const mulPoly = (a: Poly, b: Poly): Poly => {
  const m = new Map<string, [number, number, number, number]>();
  for (const [c, i, j, k] of a)
    for (const [d, l, n, o] of b) {
      const key = `${i + l},${j + n},${k + o}`;
      const t = m.get(key) ?? [0, i + l, j + n, k + o];
      t[0] += c * d;
      m.set(key, t);
    }
  return [...m.values()].filter((t) => Math.abs(t[0]) > 1e-12);
};
const X: Poly = [[1, 1, 0, 0]], Y: Poly = [[1, 0, 1, 0]], Z: Poly = [[1, 0, 0, 1]], ONE: Poly = [[1, 0, 0, 0]];
const times = (...p: Poly[]) => p.reduce(mulPoly);
const XY = times(X, Y), XZ = times(X, Z), YZ = times(Y, Z), XYZ = times(XY, Z);
const X2Y2: Poly = [[1, 2, 0, 0], [-1, 0, 2, 0]], Y2Z2: Poly = [[1, 0, 2, 0], [-1, 0, 0, 2]], Z2X2: Poly = [[1, 0, 0, 2], [-1, 2, 0, 0]];
const Z2: Poly = [[2, 0, 0, 2], [-1, 2, 0, 0], [-1, 0, 2, 0]];
const R3X2Y2: Poly = X2Y2.map(([c, ...e]) => [c * Math.sqrt(3), ...e]);
/** x³ − 3xy² (cos 3φ) and 3x²y − y³ (sin 3φ) */
const COS3: Poly = [[1, 3, 0, 0], [-3, 1, 2, 0]], SIN3: Poly = [[3, 2, 1, 0], [-1, 0, 3, 0]];
const CUBE = times(X2Y2, Y2Z2, Z2X2);
/** the five d functions, all with the same norm on the sphere */
export const D_POLY: [string, Poly][] = [
  ['z^{2}', Z2.map(([c, ...e]) => [c / (2 * Math.sqrt(3)), ...e])], ['x^{2}−y^{2}', X2Y2.map(([c, ...e]) => [c / 2, ...e])], ['xz', XZ], ['yz', YZ], ['xy', XY],
];

/** a totally symmetric polynomial of each group (not a function of r alone): f times it has the species of f */
export const INVARIANT: Record<string, Poly> = {
  C2v: Z, C3v: [...Z, ...COS3], C4v: Z, C2h: XY, D2h: X2Y2, D3h: COS3, D4h: [[1, 2, 2, 0]], Td: XYZ, Oh: [[1, 2, 2, 0], [1, 0, 2, 2], [1, 2, 0, 2]],
};

/* ---------- groups ---------- */
const C = (n: number, u: Vec = [0, 0, 1]) => axisMatrix(u, (2 * Math.PI) / n);
const S = (n: number, u: Vec = [0, 0, 1]) => axisMatrix(u, (2 * Math.PI) / n, true);
const sg = (u: Vec) => axisMatrix(unit(u), 0, true);
const C2 = (u: Vec) => axisMatrix(unit(u), Math.PI);
const D111 = unit([1, 1, 1]);
const gu = (g: [string, Poly[]][], odd: (n: string) => [string, Poly]): [string, Poly[]][] => [
  ...g.map(([n, f]): [string, Poly[]] => [n.replace(/\}?$/, (e) => (e ? 'g}' : '_{g}')), f]),
  ...g.map(([n]): [string, Poly[]] => { const [to, q] = odd(n); return [n.replace(/\}?$/, (e) => (e ? 'u}' : '_{u}')), g.find((x) => x[0] === to)![1].map((p) => mulPoly(p, q))]; }),
];
const T2F = [YZ, XZ, XY];
const T1F = [times(YZ, Y2Z2), times(XZ, Z2X2), times(XY, X2Y2)];

/** one representative matrix per class (textbook order) and the functions that span each irrep */
const DEF: Record<GroupName, { cls: [string, Mat][]; ir: [string, Poly[]][] }> = {
  C2v: {
    cls: [['E', IDENTITY], ['C_{2}', C(2)], ['σ_{v}(xz)', sg([0, 1, 0])], ['σ_{v}′(yz)', sg([1, 0, 0])]],
    ir: [['A_{1}', [ONE]], ['A_{2}', [XY]], ['B_{1}', [X]], ['B_{2}', [Y]]],
  },
  C3v: { cls: [['E', IDENTITY], ['C_{3}', C(3)], ['σ_{v}', sg([0, 1, 0])]], ir: [['A_{1}', [ONE]], ['A_{2}', [SIN3]], ['E', [X, Y]]] },
  C4v: {
    cls: [['E', IDENTITY], ['C_{4}', C(4)], ['C_{2}', C(2)], ['σ_{v}', sg([0, 1, 0])], ['σ_{d}', sg([1, -1, 0])]],
    ir: [['A_{1}', [ONE]], ['A_{2}', [times(XY, X2Y2)]], ['B_{1}', [X2Y2]], ['B_{2}', [XY]], ['E', [X, Y]]],
  },
  C2h: { cls: [['E', IDENTITY], ['C_{2}', C(2)], ['i', INVERSION], ['σ_{h}', sg([0, 0, 1])]], ir: [['A_{g}', [ONE]], ['B_{g}', [XZ]], ['A_{u}', [Z]], ['B_{u}', [X]]] },
  D2h: {
    cls: [['E', IDENTITY], ['C_{2}(z)', C(2)], ['C_{2}(y)', C2([0, 1, 0])], ['C_{2}(x)', C2([1, 0, 0])], ['i', INVERSION], ['σ(xy)', sg([0, 0, 1])], ['σ(xz)', sg([0, 1, 0])], ['σ(yz)', sg([1, 0, 0])]],
    ir: [['A_{g}', [ONE]], ['B_{1g}', [XY]], ['B_{2g}', [XZ]], ['B_{3g}', [YZ]], ['A_{u}', [XYZ]], ['B_{1u}', [Z]], ['B_{2u}', [Y]], ['B_{3u}', [X]]],
  },
  D3h: {
    cls: [['E', IDENTITY], ['C_{3}', C(3)], ['C_{2}', C2([1, 0, 0])], ['σ_{h}', sg([0, 0, 1])], ['S_{3}', S(3)], ['σ_{v}', sg([0, 1, 0])]],
    ir: [['A_{1}′', [ONE]], ['A_{2}′', [SIN3]], ['E′', [X, Y]], ['A_{1}″', [times(Z, SIN3)]], ['A_{2}″', [Z]], ['E″', [XZ, YZ]]],
  },
  D4h: {
    cls: [['E', IDENTITY], ['C_{4}', C(4)], ['C_{2}', C(2)], ['C_{2}′', C2([1, 0, 0])], ['C_{2}″', C2([1, 1, 0])], ['i', INVERSION], ['S_{4}', S(4)], ['σ_{h}', sg([0, 0, 1])], ['σ_{v}', sg([0, 1, 0])], ['σ_{d}', sg([1, -1, 0])]],
    ir: [
      ['A_{1g}', [ONE]], ['A_{2g}', [times(XY, X2Y2)]], ['B_{1g}', [X2Y2]], ['B_{2g}', [XY]], ['E_{g}', [XZ, YZ]],
      ['A_{1u}', [times(XYZ, X2Y2)]], ['A_{2u}', [Z]], ['B_{1u}', [XYZ]], ['B_{2u}', [times(Z, X2Y2)]], ['E_{u}', [X, Y]],
    ],
  },
  Td: {
    cls: [['E', IDENTITY], ['C_{3}', C(3, D111)], ['C_{2}', C(2)], ['S_{4}', S(4)], ['σ_{d}', sg([1, -1, 0])]],
    ir: [['A_{1}', [ONE]], ['A_{2}', [CUBE]], ['E', [Z2, R3X2Y2]], ['T_{1}', [times(X, Y2Z2), times(Y, Z2X2), times(Z, X2Y2)]], ['T_{2}', [X, Y, Z]]],
  },
  Oh: {
    cls: [['E', IDENTITY], ['C_{3}', C(3, D111)], ['C_{2}', C2([1, 1, 0])], ['C_{4}', C(4)], ['C_{4}^{2}', C(2)], ['i', INVERSION], ['S_{4}', S(4)], ['S_{6}', S(6, D111)], ['σ_{h}', sg([0, 0, 1])], ['σ_{d}', sg([1, -1, 0])]],
    // xyz is A2u, so a g species times xyz gives the u species with 1 and 2 exchanged
    ir: gu([['A_{1}', [ONE]], ['A_{2}', [CUBE]], ['E', [Z2, R3X2Y2]], ['T_{1}', T1F], ['T_{2}', T2F]], (n) => [({ 'A_{1}': 'A_{2}', 'A_{2}': 'A_{1}', E: 'E', 'T_{1}': 'T_{2}', 'T_{2}': 'T_{1}' } as Record<string, string>)[n], XYZ])
      // the simplest functions of the two species that have some of lower degree
      .map(([n, f]): [string, Poly[]] => (n === 'T_{1u}' ? [n, [X, Y, Z]] : n === 'T_{2u}' ? [n, [times(X, Y2Z2), times(Y, Z2X2), times(Z, X2Y2)]] : [n, f])),
  },
};

const PTS: Vec[] = Array.from({ length: 24 }, (_, i) => { const z = 1 - (2 * i + 1) / 24; const r = Math.sqrt(1 - z * z); return [r * Math.cos(2.4 * i + 0.3), r * Math.sin(2.4 * i + 0.3), z]; });
/** solve A x = b (small, well conditioned) */
function solve(A: M, b: number[]): number[] {
  const n = b.length;
  const m = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(m[k][i]) > Math.abs(m[p][i])) p = k;
    [m[i], m[p]] = [m[p], m[i]];
    for (let k = 0; k < n; k++) if (k !== i) { const f = m[k][i] / m[i][i]; for (let j = i; j <= n; j++) m[k][j] -= f * m[i][j]; }
  }
  return m.map((r, i) => r[n] / r[i]);
}
const clean = (x: number) => { const r = Math.round(x * 2) / 2; return Math.abs(x - r) < 1e-9 ? r + 0 : x; };
/** R^-1 r = transpose times r */
const back = (R: Mat, r: Vec): Vec => [R[0] * r[0] + R[3] * r[1] + R[6] * r[2], R[1] * r[0] + R[4] * r[1] + R[7] * r[2], R[2] * r[0] + R[5] * r[1] + R[8] * r[2]];
/** matrix of R in a set of functions that R maps onto itself (least squares over points of a sphere, exact) */
export function polyMatrix(f: Poly[], R: Mat): M {
  const F = PTS.map((p) => f.map((g) => evalPoly(g, p)));
  const N = f.map((_, a) => f.map((_x, b) => F.reduce((s, r) => s + r[a] * r[b], 0)));
  const cols = f.map((g) => { const v = PTS.map((p) => evalPoly(g, back(R, p))); return solve(N, f.map((_, a) => F.reduce((s, r, i) => s + r[a] * v[i], 0))); });
  return f.map((_, k) => cols.map((c) => clean(c[k])));
}
export const traceOf = (m: M) => m.reduce((s, r, i) => s + r[i], 0);

const cache = new Map<GroupName, CharGroup>();
export function charGroup(name: GroupName): CharGroup {
  const hit = cache.get(name);
  if (hit) return hit;
  const def = DEF[name];
  const ops = closure(def.cls.map((c) => c[1])).map((m) => m.map(clean));
  const table = multiplicationTable(ops);
  const cc = conjugacyClasses(table);
  const classes = def.cls.map(([label, m]) => {
    const i = ops.findIndex((o) => same(o, m, 1e-6));
    const c = cc.find((x) => x.includes(i))!;
    return { label, ops: [i, ...c.filter((x) => x !== i)] };
  });
  const irreps = def.ir.map(([n, f]) => {
    const D = ops.map((R) => polyMatrix(f, R));
    return { name: n, dim: f.length, f, D, chi: classes.map((c) => clean(traceOf(D[c.ops[0]]))) };
  });
  const g: CharGroup = { name, ops, classOf: ops.map((_, i) => classes.findIndex((c) => c.ops.includes(i))), classes, irreps, table };
  cache.set(name, g);
  return g;
}
export const irrepIndex = (g: CharGroup, name: string) => g.irreps.findIndex((x) => x.name === name);

/* ---------- representations of a basis ---------- */
/** x, y, z: the operation matrices themselves */
export const repXyz = (g: CharGroup): M[] => g.ops.map((R) => [R.slice(0, 3), R.slice(3, 6), R.slice(6, 9)]);
/** rotations Rx, Ry, Rz (axial vectors): det(R)·R */
export const repAxial = (g: CharGroup): M[] => repXyz(g).map((m, i) => m.map((r) => r.map((x) => x * det(g.ops[i]) + 0)));
export const repPoly = (g: CharGroup, f: Poly[]): M[] => g.ops.map((R) => polyMatrix(f, R));
/** a function on an atom: v = null for an s orbital, a sigma bond or a bond stretch; a unit vector for a p orbital or a displacement */
export interface AtomFn {
  atom: number;
  v: Vec | null;
}
/** the functions at one atom must span a space that every operation leaves on symmetry-related atoms */
export function repAtoms(g: CharGroup, atoms: SymAtom[], fns: AtomFn[]): M[] {
  const c = centroid(atoms);
  return g.ops.map((R) => {
    const perm = permutation(atoms, R, c, 5e-3);
    if (!perm) throw new Error(`the molecule does not have the symmetry ${g.name} in this orientation`);
    return fns.map((k) => fns.map((n) => {
      if (perm[n.atom] !== k.atom) return 0;
      if (!k.v || !n.v) return k.v || n.v ? 0 : 1;
      const w: Vec = [R[0] * n.v[0] + R[1] * n.v[1] + R[2] * n.v[2], R[3] * n.v[0] + R[4] * n.v[1] + R[5] * n.v[2], R[6] * n.v[0] + R[7] * n.v[1] + R[8] * n.v[2]];
      return clean(k.v[0] * w[0] + k.v[1] * w[1] + k.v[2] * w[2]);
    }));
  });
}
export const characters = (g: CharGroup, D: M[]): number[] => g.classes.map((c) => clean(traceOf(D[c.ops[0]])));

export interface ReduceTerm {
  /** number of operations in the class, reducible character, irreducible character */
  g: number;
  chi: number;
  chiI: number;
  p: number;
}
export interface Reduction {
  irrep: number;
  n: number;
  sum: number;
  terms: ReduceTerm[];
}
/** n_i = (1/h) sum over classes of g_c·chi(c)·chi_i(c), with every term */
export const reduce = (g: CharGroup, chi: number[]): Reduction[] => g.irreps.map((ir, irrep) => {
  const terms = g.classes.map((c, k) => ({ g: c.ops.length, chi: chi[k], chiI: ir.chi[k], p: c.ops.length * chi[k] * ir.chi[k] + 0 }));
  const sum = clean(terms.reduce((s, t) => s + t.p, 0));
  return { irrep, n: clean(sum / g.ops.length), sum, terms };
});
/** multiplicities as text in the plot2d markup: "3A_{1} + A_{2}" */
export const sumText = (g: CharGroup, n: number[]) => n.map((k, i) => (k ? `${k === 1 ? '' : k}${g.irreps[i].name}` : '')).filter(Boolean).join(' + ') || '0';

/* ---------- functions and activity ---------- */
const LIN: [string, (m: M[], a: M[]) => number[]][] = [
  ['x', (p) => p.map((m) => m[0][0])], ['y', (p) => p.map((m) => m[1][1])], ['z', (p) => p.map((m) => m[2][2])],
  ['R_{x}', (_, a) => a.map((m) => m[0][0])], ['R_{y}', (_, a) => a.map((m) => m[1][1])], ['R_{z}', (_, a) => a.map((m) => m[2][2])],
];
export const QUAD: [string, Poly][] = [
  ['x^{2}+y^{2}+z^{2}', [[1, 2, 0, 0], [1, 0, 2, 0], [1, 0, 0, 2]]], ['x^{2}+y^{2}', [[1, 2, 0, 0], [1, 0, 2, 0]]], ['x^{2}', [[1, 2, 0, 0]]], ['y^{2}', [[1, 0, 2, 0]]], ['z^{2}', [[1, 0, 0, 2]]],
  ['2z^{2}−x^{2}−y^{2}', Z2], ['x^{2}−y^{2}', X2Y2], ['xy', XY], ['xz', XZ], ['yz', YZ],
];
/** functions of x, y, z that belong to a single irrep; quadratic ones without redundant combinations */
const fnCache = new Map<GroupName, { lin: string[][]; quad: string[][] }>();
export function basisFunctions(g: CharGroup): { lin: string[][]; quad: string[][] } {
  const hit = fnCache.get(g.name);
  if (hit) return hit;
  const lin: string[][] = g.irreps.map(() => []), quad: string[][] = g.irreps.map(() => []);
  const [p, a] = [repXyz(g), repAxial(g)];
  // weight of a function in irrep i: (d/h) sum chi_i(R) <f|R f>, for a unit vector f
  const put = (name: string, diag: number[], to: string[][]) => {
    const w = g.irreps.map((ir) => (ir.dim / g.ops.length) * diag.reduce((s, x, o) => s + x * ir.chi[g.classOf[o]], 0));
    const i = w.findIndex((x) => Math.abs(x - 1) < 1e-6);
    if (i >= 0) to[i].push(name);
    return i >= 0;
  };
  for (const [name, f] of LIN) put(name, f(p, a), lin);
  for (const [name, f] of QUAD) {
    // x² and y² apart make their sums and differences redundant, and the full sum contains all of them
    if (/x\^\{2\}.*y/.test(name) && ['C2v', 'C2h', 'D2h'].includes(g.name)) continue;
    if (name.startsWith('x^{2}+y^{2}+') && !['Td', 'Oh'].includes(g.name)) continue;
    if (name.startsWith('2z') && !['Td', 'Oh'].includes(g.name)) continue;
    // weight from <f|R f>, exact Gaussian integrals
    const N = gaussMoment(mulPoly(f, f));
    const diag = g.ops.map((R) => gaussMoment(mulPoly(f, rotatePoly(f, R))) / N);
    put(name, diag, quad);
  }
  const r = { lin, quad };
  fnCache.set(g.name, r);
  return r;
}
/** (R f) as a polynomial, for polynomials of degree <= 2 or any degree by expansion */
export function rotatePoly(f: Poly, R: Mat): Poly {
  // x_i -> sum_j R_ji x_j (transpose acts on the argument)
  const v: Poly[] = [0, 1, 2].map((i) => ([[R[i], 1, 0, 0], [R[3 + i], 0, 1, 0], [R[6 + i], 0, 0, 1]] as Poly).filter((t) => Math.abs(t[0]) > 1e-12));
  let out: Poly = [];
  for (const [c, i, j, k] of f) {
    let t: Poly = [[c, 0, 0, 0]];
    [i, j, k].forEach((e, q) => { for (let n = 0; n < e; n++) t = mulPoly(t, v[q]); });
    out = [...out, ...t];
  }
  return mulPoly(out, ONE);
}
/** integral of p·exp(-r²) over all space */
export const gaussMoment = (p: Poly): number => p.reduce((s, [c, ...e]) => (e.some((n) => n % 2) ? s : s + c * e.reduce((m, n) => { let g = Math.sqrt(Math.PI); for (let k = 1; k < n; k += 2) g *= k / 2; return m * g; }, 1)), 0);

/** a less special set of functions of the same species: (f + projection of a generic polynomial)·(1 + invariant) */
const genericCache = new Map<string, Poly[]>();
export function genericFunctions(g: CharGroup, irrep: number): Poly[] {
  const key = `${g.name}/${irrep}`;
  const hit = genericCache.get(key);
  if (hit) return hit;
  const ir = g.irreps[irrep];
  const q: Poly = [[0.9, 1, 0, 0], [1.1, 0, 1, 0], [0.8, 0, 0, 1], [0.7, 2, 0, 0], [0.5, 0, 2, 0], [1.2, 1, 1, 0], [0.6, 1, 0, 1], [1.3, 0, 1, 1], [0.4, 2, 1, 0], [0.3, 1, 2, 0], [0.7, 2, 0, 1], [0.35, 0, 2, 1], [0.6, 1, 0, 2], [0.45, 0, 1, 2], [0.8, 1, 1, 1], [0.3, 3, 1, 0], [0.2, 0, 3, 1], [0.25, 1, 0, 3], [0.4, 2, 1, 1], [0.7, 1, 2, 1], [0.5, 3, 2, 0], [0.05, 4, 3, 1]];
  const moved = g.ops.map((R) => rotatePoly(q, R));
  const out = ir.f.map((f, m) => {
    const p = mulPoly([...f, ...moved.flatMap((t, o): Poly => { const w = (ir.dim / g.ops.length) * ir.D[o][m][0]; return Math.abs(w) < 1e-12 ? [] : t.map(([c, ...e]) => [c * w, ...e]); })], ONE);
    return mulPoly(mulPoly(p, [...ONE, ...INVARIANT[g.name]]), ONE);
  });
  genericCache.set(key, out);
  return out;
}

const countIn = (g: CharGroup, D: M[]) => reduce(g, characters(g, D)).map((r) => Math.round(r.n));
const QUADSET = QUAD.filter(([n]) => ['x^{2}', 'y^{2}', 'z^{2}', 'xy', 'xz', 'yz'].includes(n)).map((q) => q[1]);
export interface Activity {
  ir: boolean;
  raman: boolean;
}
/** IR: contained in the representation of x, y, z; Raman: contained in that of the quadratic functions */
export function activity(g: CharGroup): Activity[] {
  const v = countIn(g, repXyz(g)), q = countIn(g, repPoly(g, QUADSET));
  return g.irreps.map((_, i) => ({ ir: v[i] > 0, raman: q[i] > 0 }));
}
export interface VibCount {
  all: number[];
  trans: number[];
  rot: number[];
  vib: number[];
  chi: number[];
}
/** species of all 3N motions, translations, rotations and vibrations (non-linear molecules; linear: pass the subgroup D2h) */
export function vibrations(g: CharGroup, atoms: SymAtom[], linear = false): VibCount {
  const D = repAtoms(g, atoms, atoms.flatMap((_, atom) => ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Vec[]).map((v) => ({ atom, v }))));
  const chi = characters(g, D);
  const all = reduce(g, chi).map((r) => r.n);
  const trans = countIn(g, repXyz(g));
  const rot = countIn(g, linear ? repAxial(g).map((m) => [[m[0][0], m[0][1]], [m[1][0], m[1][1]]]) : repAxial(g));
  return { all, trans, rot, vib: all.map((n, i) => n - trans[i] - rot[i]), chi };
}

/* ---------- projection operators ---------- */
/** running sum of chi(R)·R phi after each operation (character projector, without the factor d/h) */
export function projectionSteps(g: CharGroup, D: M[], irrep: number, gen: number): { op: number; chi: number; image: number[]; sum: number[] }[] {
  const sum = D[0].map(() => 0);
  return g.classes.flatMap((c, k) => c.ops.map((op) => {
    const chi = g.irreps[irrep].chi[k];
    const image = D[op].map((r) => r[gen]);
    image.forEach((x, i) => (sum[i] = clean(sum[i] + chi * x)));
    return { op, chi, image, sum: [...sum] };
  }));
}
const dotN = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
/**
 * Orthonormal combinations that transform exactly like the partner functions of the irrep: result[copy][partner].
 * P_11 selects the first partner, P_m1 = (d/h) sum D_m1(R) R makes the others from it. `gen` is tried first.
 */
export function salcs(g: CharGroup, D: M[], irrep: number, gen = 0): number[][][] {
  const ir = g.irreps[irrep];
  const n = D[0].length;
  const P = (m: number, v: number[]) => {
    const out = v.map(() => 0);
    g.ops.forEach((_, o) => { const w = ir.D[o][m][0]; if (Math.abs(w) > 1e-12) for (let i = 0; i < n; i++) out[i] += (ir.dim / g.ops.length) * w * dotN(D[o][i], v); });
    return out;
  };
  const first: number[][] = [];
  for (const j of [gen, ...Array.from({ length: n }, (_, i) => i).filter((i) => i !== gen)]) {
    const v = P(0, Array.from({ length: n }, (_, i) => (i === j ? 1 : 0)));
    for (const u of first) { const d = dotN(u, v); v.forEach((_, i) => (v[i] -= d * u[i])); }
    const l = Math.sqrt(dotN(v, v));
    if (l > 1e-6) first.push(v.map((x) => x / l));
  }
  return first.map((v) => ir.f.map((_, m) => P(m, v).map((x) => (Math.abs(x) < 1e-10 ? 0 : x))));
}

/* ---------- direct products ---------- */
export const product = (g: CharGroup, ...irr: number[]): number[] => g.classes.map((_, k) => irr.reduce((p, i) => p * g.irreps[i].chi[k], 1) + 0);
/** multiplicity of the totally symmetric species (always the first irrep here) */
export const totallySymmetric = (g: CharGroup, chi: number[]) => reduce(g, chi)[0].n;
/** integral of a·b·c·exp(-r²), each function normalised with the weight exp(-r²) */
export function tripleIntegral(a: Poly, b: Poly, c: Poly): number {
  const N = [a, b, c].reduce((s, p) => s * Math.sqrt(gaussMoment(mulPoly(p, p))), 1);
  return gaussMoment(mulPoly(mulPoly(a, b), c)) / N;
}

/* ---------- example molecules, turned into the standard orientation ---------- */
const TURN: Record<string, Mat> = {
  // C2 along z, molecular plane xz
  c12c2h2cl2: [1, 0, 0, 0, 0, -1, 0, 1, 0],
};
for (const id of ['ch4', 'ccl4']) TURN[id] = axisMatrix([0, 0, 1], Math.PI / 4);
export interface CharMol {
  id: string;
  name: string;
  group: GroupName;
  /** the true group when only a subgroup is used (linear molecules) */
  linear: boolean;
  atoms: SymAtom[];
  bonds: [number, number, number][];
}
export function charMol(id: string): CharMol {
  const s = shapeById(id);
  if (!s) throw new Error(`molecule ${id} not found`);
  const T = TURN[id] ?? IDENTITY;
  const c = centroid(s.atoms);
  const atoms = s.atoms.map((a) => { const v: Vec = [a.x - c[0], a.y - c[1], a.z - c[2]]; return { el: a.el, x: T[0] * v[0] + T[1] * v[1] + T[2] * v[2], y: T[3] * v[0] + T[4] * v[1] + T[5] * v[2], z: T[6] * v[0] + T[7] * v[1] + T[8] * v[2] }; });
  return { id, name: s.name, group: (s.group === 'D∞h' ? 'D2h' : s.group) as GroupName, linear: s.group === 'D∞h', atoms, bonds: s.bonds };
}
/** species of D∞h that a species of the subgroup D2h (z = molecular axis) comes from; x and y partners merge */
export const LINEAR_NAME: Record<string, string> = { 'A_{g}': 'Σ_{g}^{+}', 'B_{1u}': 'Σ_{u}^{+}', 'B_{2u}': 'Π_{u}', 'B_{3u}': 'Π_{u}', 'B_{2g}': 'Π_{g}', 'B_{3g}': 'Π_{g}' };
