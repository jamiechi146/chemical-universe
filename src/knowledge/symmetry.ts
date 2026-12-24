// Point-group symmetry of a set of atoms, found from the coordinates (pure functions, no DOM).
//   findMatrices   every orthogonal matrix that maps the atoms onto themselves (complete, no guessing of axes)
//   classify       matrix -> E, C_n^k, sigma, i, S_n^k with its axis (rotation counterclockwise about the axis)
//   analyse        operations, atom permutations, symmetry elements, multiplication table, classes, principal axis
//   flowChart      the usual question-by-question assignment of the point group
//   referenceGroup / identify   the same groups built independently from generators, compared by operation counts
// Linear molecules have infinitely many operations: analyse() then returns one representative of each kind.
// Matrices are row-major arrays of 9 numbers acting on column vectors; the product a·b means "first b, then a".

export type Vec = [number, number, number];
export type Mat = number[];
export interface SymAtom {
  el: string;
  x: number;
  y: number;
  z: number;
}
export type OpKind = 'E' | 'C' | 's' | 'i' | 'S';
export interface Op {
  kind: OpKind;
  /** C_n^k / S_n^k; n = 1 for E, sigma and i; Infinity for the representatives of linear molecules */
  n: number;
  k: number;
  /** unit vector: rotation axis, or normal of the mirror plane */
  axis: Vec | null;
  /** rotation angle in radians, 0 to 2 pi, counterclockwise seen against the axis direction */
  angle: number;
  m: Mat;
  /** perm[i] = j: the operation carries atom i to the place of atom j */
  perm: number[];
}
export type ElementKind = 'C' | 's' | 'i' | 'S';
export interface SymElement {
  kind: ElementKind;
  n: number;
  dir: Vec | null;
  /** operations (indices into ops) that belong to this element */
  ops: number[];
  /** planes: 'h' | 'v' | 'd' | "v'" | ''; twofold axes of D groups: "'" | "''" | '' */
  sub: string;
  /** atoms on the axis, in the plane, or at the centre */
  atoms: number[];
}
export interface PointGroup {
  name: string;
  linear: boolean;
  /** number of operations; Infinity for linear molecules */
  order: number;
  centre: Vec;
  ops: Op[];
  elements: SymElement[];
  /** index of the principal axis in elements, -1 without rotation axes */
  principal: number;
  /** table[a][b] = index of "first b, then a"; empty for linear molecules */
  table: number[][];
  /** conjugacy classes (indices into ops); empty for linear molecules */
  classes: number[][];
}

/* ---------- small linear algebra ---------- */
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: Vec) => Math.sqrt(dot(a, a));
export const unit = (a: Vec): Vec => {
  const l = norm(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const apply = (m: Mat, v: Vec): Vec => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
export const mul = (a: Mat, b: Mat): Mat => {
  const r = new Array<number>(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) r[3 * i + j] += a[3 * i + k] * b[3 * k + j];
  return r;
};
export const det = (m: Mat) => m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
export const trace = (m: Mat) => m[0] + m[4] + m[8];
export const same = (a: Mat, b: Mat, tol = 1e-5) => a.every((x, i) => Math.abs(x - b[i]) < tol);
export const IDENTITY: Mat = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const INVERSION: Mat = [-1, 0, 0, 0, -1, 0, 0, 0, -1];

/** rotation by angle about the unit vector u, followed by reflection in the plane perpendicular to u if improper */
export function axisMatrix(u: Vec, angle: number, improper = false): Mat {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const f = (improper ? -1 : 1) - c;
  const [x, y, z] = u;
  return [c + f * x * x, f * x * y - s * z, f * x * z + s * y, f * x * y + s * z, c + f * y * y, f * y * z - s * x, f * x * z - s * y, f * y * z + s * x, c + f * z * z];
}

/* ---------- finding the operations ---------- */
const TOL = 1e-3;
const pos = (atoms: SymAtom[], c: Vec): Vec[] => atoms.map((a) => [a.x - c[0], a.y - c[1], a.z - c[2]]);
/** centroid of the atoms: every symmetry operation leaves it in place */
export const centroid = (atoms: SymAtom[]): Vec => [0, 1, 2].map((i) => atoms.reduce((s, a) => s + [a.x, a.y, a.z][i], 0) / atoms.length) as Vec;
export const isLinear = (atoms: SymAtom[], tol = TOL) => {
  const p = pos(atoms, centroid(atoms));
  const a = p.reduce((m, v) => (norm(v) > norm(m) ? v : m), [0, 0, 0] as Vec);
  return p.every((v) => norm(cross(a, v)) < tol * Math.max(1, norm(a)));
};

/** where each atom goes under m, or null when m is not a symmetry operation of the set */
export function permutation(atoms: SymAtom[], m: Mat, c = centroid(atoms), tol = TOL): number[] | null {
  const p = pos(atoms, c);
  const out: number[] = [];
  for (let i = 0; i < p.length; i++) {
    const q = apply(m, p[i]);
    const j = p.findIndex((w, x) => atoms[x].el === atoms[i].el && Math.hypot(w[0] - q[0], w[1] - q[1], w[2] - q[2]) < tol);
    if (j < 0 || out.includes(j)) return null;
    out.push(j);
  }
  return out;
}

/** largest distance between a moved atom and the nearest atom of the same element (0 = the picture coincides) */
export function mismatch(atoms: SymAtom[], m: Mat): number {
  const p = pos(atoms, centroid(atoms));
  return Math.max(...p.map((v, i) => {
    const q = apply(m, v);
    return Math.min(...p.filter((_, j) => atoms[j].el === atoms[i].el).map((w) => Math.hypot(w[0] - q[0], w[1] - q[1], w[2] - q[2])));
  }));
}

/**
 * All orthogonal matrices that map a non-linear set of atoms onto itself. Two atoms a, b not collinear with the
 * centroid fix an operation up to a reflection in their plane, so trying every image pair (a', b') with the same
 * elements, distances and angle, with both signs of the third axis, finds every operation.
 */
export function findMatrices(atoms: SymAtom[], tol = TOL): Mat[] {
  const c = centroid(atoms);
  const p = pos(atoms, c);
  const like = (i: number) => p.map((_, j) => j).filter((j) => atoms[j].el === atoms[i].el && Math.abs(norm(p[j]) - norm(p[i])) < tol);
  const cand = p.map((v, i) => ({ i, n: norm(v) > 0.1 ? like(i).length : Infinity })).filter((x) => Number.isFinite(x.n)).sort((x, y) => x.n - y.n);
  const a = cand[0]?.i;
  const b = cand.find((x) => norm(cross(unit(p[a]), unit(p[x.i]))) > 0.05)?.i;
  if (a === undefined || b === undefined) return [];
  const frame = (u: Vec, v: Vec): [Vec, Vec, Vec] => {
    const e1 = unit(u);
    const d = dot(v, e1);
    const e2 = unit([v[0] - d * e1[0], v[1] - d * e1[1], v[2] - d * e1[2]]);
    return [e1, e2, cross(e1, e2)];
  };
  const F = frame(p[a], p[b]);
  const out: Mat[] = [];
  for (const a2 of like(a))
    for (const b2 of like(b)) {
      if (a2 === b2 || Math.abs(dot(p[a2], p[b2]) - dot(p[a], p[b])) > 10 * tol) continue;
      const G = frame(p[a2], p[b2]);
      for (const s of [1, -1]) {
        const m: Mat = [];
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m.push(G[0][i] * F[0][j] + G[1][i] * F[1][j] + s * G[2][i] * F[2][j]);
        if (permutation(atoms, m, c, 5 * tol) && !out.some((x) => same(x, m, 1e-2))) out.push(m);
      }
    }
  return out;
}

/** one direction for each line: z > 0, or z = 0 and x > 0, or z = x = 0 and y > 0 */
export const canonical = (u: Vec): Vec => {
  const e = 1e-4;
  const s = Math.abs(u[2]) > e ? u[2] : Math.abs(u[0]) > e ? u[0] : u[1];
  const v: Vec = s < 0 ? [-u[0], -u[1], -u[2]] : u;
  return v.map((x) => (Math.abs(x) < 1e-12 ? 0 : x)) as Vec;
};

/** axis of a symmetric projector P = u uT */
const projectorAxis = (P: Mat): Vec => {
  const i = [0, 4, 8].reduce((b, d) => (P[d] > P[b] ? d : b), 0) / 4;
  return canonical(unit([P[i], P[3 + i], P[6 + i]]));
};

export function classify(m: Mat): Omit<Op, 'perm'> {
  const improper = det(m) < 0;
  const cos = Math.max(-1, Math.min(1, (trace(m) + (improper ? 1 : -1)) / 2));
  let angle = Math.acos(cos);
  const add = (s: number, P: number) => m.map((x, i) => (s * x + P * IDENTITY[i]) / 2);
  if (angle < 1e-3) return improper ? { kind: 's', n: 1, k: 1, axis: projectorAxis(add(-1, 1)), angle: 0, m } : { kind: 'E', n: 1, k: 1, axis: null, angle: 0, m };
  if (Math.PI - angle < 1e-3) return improper ? { kind: 'i', n: 1, k: 1, axis: null, angle: Math.PI, m } : { kind: 'C', n: 2, k: 1, axis: projectorAxis(add(1, 1)), angle: Math.PI, m };
  const raw = unit([m[7] - m[5], m[2] - m[6], m[3] - m[1]]);
  const axis = canonical(raw);
  if (dot(axis, raw) < 0) angle = 2 * Math.PI - angle;
  const f = angle / (2 * Math.PI);
  let q = 2;
  while (q < 60 && Math.abs(f * q - Math.round(f * q)) > 1e-3) q++;
  let k = Math.round(f * q);
  // S_n^k with n odd reflects only for odd k: rotation by 2/3 turn plus reflection is S3^5
  if (improper && q % 2 && k % 2 === 0) k += q;
  return { kind: improper ? 'S' : 'C', n: q, k, axis, angle, m };
}

/* ---------- names ---------- */
const SUBS: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
const SUPS: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
export const sub = (n: number) => (Number.isFinite(n) ? String(n).replace(/\d/g, (d) => SUBS[d]) : '∞');
export const sup = (n: number) => String(n).replace(/\d/g, (d) => SUPS[d]);
const PLANE: Record<string, string> = { h: 'σₕ', v: 'σᵥ', "v'": 'σᵥ′', d: 'σd', '': 'σ' };
export function opLabel(o: Pick<Op, 'kind' | 'n' | 'k'>): string {
  if (o.kind === 'E' || o.kind === 'i') return o.kind;
  if (o.kind === 's') return 'σ';
  return `${o.kind}${sub(o.n)}${o.k > 1 ? sup(o.k) : ''}`;
}
export function elementLabel(e: Pick<SymElement, 'kind' | 'n' | 'sub'>): string {
  if (e.kind === 'i') return 'i';
  if (e.kind === 's') return PLANE[e.sub] ?? 'σ';
  return `${e.kind}${sub(e.n)}${e.sub === "'" ? '′' : e.sub === "''" ? '″' : ''}`;
}

/* ---------- analysis ---------- */
const parallel = (a: Vec, b: Vec, tol = 0.01) => norm(cross(a, b)) < tol;
const perpendicular = (a: Vec, b: Vec, tol = 0.01) => Math.abs(dot(a, b)) < tol;

function buildElements(ops: Op[], p: Vec[]): SymElement[] {
  const out: SymElement[] = [];
  const on = (dir: Vec) => p.map((_, i) => i).filter((i) => norm(cross(dir, p[i])) < 0.01);
  ops.forEach((o, i) => {
    if (o.kind === 'E') return;
    if (o.kind === 'i') out.push({ kind: 'i', n: 1, dir: null, ops: [i], sub: '', atoms: p.map((_, j) => j).filter((j) => norm(p[j]) < 0.01) });
    else if (o.kind === 's') out.push({ kind: 's', n: 1, dir: o.axis, ops: [i], sub: '', atoms: p.map((_, j) => j).filter((j) => Math.abs(dot(p[j], o.axis!)) < 0.01) });
    else {
      // proper axes: one element per line (C6 contains C3 and C2); improper axes: one per line and order
      const e = out.find((x) => x.kind === o.kind && x.dir && parallel(x.dir, o.axis!) && (o.kind === 'C' || x.n === o.n));
      if (e) {
        e.ops.push(i);
        e.n = Math.max(e.n, o.n);
      } else out.push({ kind: o.kind, n: o.n, dir: o.axis, ops: [i], sub: '', atoms: on(o.axis!) });
    }
  });
  for (const e of out) e.ops.sort((a, b) => ops[a].angle - ops[b].angle);
  return out;
}

/** principal axis: highest order; between equals the one with an improper axis on it, then with most atoms on it */
function principalAxis(el: SymElement[]): number {
  const score = (e: SymElement) => {
    const s = el.filter((x) => x.kind === 'S' && parallel(x.dir!, e.dir!)).reduce((m, x) => Math.max(m, x.n), 0);
    return (Number.isFinite(e.n) ? e.n : 999) * 1e6 + s * 1e3 + e.atoms.length + Math.abs(e.dir![2]) * 0.1;
  };
  let best = -1;
  el.forEach((e, i) => {
    if (e.kind === 'C' && (best < 0 || score(e) > score(el[best]) + 1e-6)) best = i;
  });
  return best;
}

/** two sets of planes or C2 axes exist only for even n; the set through more atoms is sigma-v (or C2') */
function nameSubs(el: SymElement[], pr: number, classOf: (op: number) => number, high: boolean): void {
  const planes = el.filter((e) => e.kind === 's');
  if (pr < 0) return;
  const P = el[pr];
  if (high) {
    const four = el.filter((e) => e.kind === 'C' && e.n === 4);
    const five = el.some((e) => e.kind === 'C' && e.n === 5);
    const inv = el.some((e) => e.kind === 'i');
    for (const s of planes) s.sub = five ? '' : four.length ? (four.some((f) => parallel(f.dir!, s.dir!)) ? 'h' : 'd') : inv ? 'h' : 'd';
    return;
  }
  const c2 = el.filter((e) => e !== P && e.kind === 'C' && e.n === 2 && perpendicular(e.dir!, P.dir!));
  const h = planes.filter((s) => parallel(s.dir!, P.dir!));
  const v = planes.filter((s) => !parallel(s.dir!, P.dir!));
  for (const s of h) s.sub = 'h';
  const split = (list: SymElement[]) => {
    const cls = [...new Set(list.map((e) => classOf(e.ops[0])))].map((c) => list.filter((e) => classOf(e.ops[0]) === c));
    return cls.sort((a, b) => b[0].atoms.length - a[0].atoms.length);
  };
  if (c2.length && h.length && P.n === 2) for (const s of planes) s.sub = ''; // D2h: three equivalent-looking planes
  else if (c2.length && !h.length) for (const s of v) s.sub = 'd';
  else {
    const cl = split(v);
    cl.forEach((c, i) => c.forEach((s) => (s.sub = i === 0 ? 'v' : P.n === 2 ? "v'" : 'd')));
  }
  if (P.n > 2 || el.some((e) => e.kind === 'S' && e.n === 4)) {
    const cc = split(c2);
    if (cc.length > 1 || (!h.length && v.length && P.n % 2 === 0)) cc.forEach((c, i) => c.forEach((e) => (e.sub = i === 0 ? "'" : "''")));
  }
}

const RANK: Record<OpKind, number> = { E: 0, C: 1, i: 2, S: 3, s: 4 };

/** several axes of order 3 or more: cubic or icosahedral group */
const manyHighAxes = (el: SymElement[]) => el.filter((e) => e.kind === 'C' && e.n > 2).length > 1;

export function analyse(atoms: SymAtom[]): PointGroup {
  const centre = centroid(atoms);
  const p = pos(atoms, centre);
  if (isLinear(atoms)) return linearGroup(atoms, centre, p);
  const ops: Op[] = findMatrices(atoms)
    .map((m) => ({ ...classify(m), perm: permutation(atoms, m, centre, 5 * TOL)! }))
    .sort((a, b) => RANK[a.kind] - RANK[b.kind] || b.n - a.n || a.k - b.k || (b.axis?.[2] ?? 0) - (a.axis?.[2] ?? 0));
  const table = multiplicationTable(ops.map((o) => o.m));
  const classes = conjugacyClasses(table);
  const elements = buildElements(ops, p);
  const principal = principalAxis(elements);
  nameSubs(elements, principal, (o) => classes.findIndex((c) => c.includes(o)), manyHighAxes(elements));
  const order: Record<ElementKind, number> = { C: 0, S: 1, i: 2, s: 3 };
  const P = elements[principal];
  elements.sort((a, b) => Number(b === P) - Number(a === P) || order[a.kind] - order[b.kind] || b.n - a.n || a.sub.localeCompare(b.sub));
  const g: PointGroup = { name: '', linear: false, order: ops.length, centre, ops, elements, principal: P ? 0 : -1, table, classes };
  g.name = flowChart(g).at(-1)!.result!;
  return g;
}

/** a representative rotation angle for the C-infinity axis of linear molecules: any angle will do */
export const LINEAR_ANGLE = (2 * Math.PI) / 5;
function linearGroup(atoms: SymAtom[], centre: Vec, p: Vec[]): PointGroup {
  const far = p.reduce((m, v) => (norm(v) > norm(m) ? v : m), [0, 0, 0] as Vec);
  const u = canonical(unit(far));
  const x = unit(cross(Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u));
  const mk = (kind: OpKind, n: number, axis: Vec | null, angle: number, m: Mat): Op => ({ kind, n, k: 1, axis, angle, m, perm: permutation(atoms, m, centre)! });
  const ops = [mk('E', 1, null, 0, IDENTITY), mk('C', Infinity, u, LINEAR_ANGLE, axisMatrix(u, LINEAR_ANGLE)), mk('s', 1, x, 0, axisMatrix(x, 0, true))];
  const central = !!permutation(atoms, INVERSION, centre);
  if (central) ops.push(mk('C', 2, x, Math.PI, axisMatrix(x, Math.PI)), mk('S', Infinity, u, LINEAR_ANGLE, axisMatrix(u, LINEAR_ANGLE, true)), mk('i', 1, null, Math.PI, INVERSION), mk('s', 1, u, 0, axisMatrix(u, 0, true)));
  const elements = buildElements(ops, p);
  for (const e of elements) if (e.kind === 's') e.sub = parallel(e.dir!, u) ? 'h' : 'v';
  const g: PointGroup = { name: '', linear: true, order: Infinity, centre, ops, elements, principal: 0, table: [], classes: [] };
  g.name = flowChart(g).at(-1)!.result!;
  return g;
}

/** table[a][b] = index of the product "first b, then a"; -1 where the product is missing (set not closed) */
export function multiplicationTable(ms: Mat[]): number[][] {
  return ms.map((a) => ms.map((b) => {
    const c = mul(a, b);
    return ms.findIndex((x) => same(x, c, 1e-2));
  }));
}

export function conjugacyClasses(table: number[][]): number[][] {
  const n = table.length;
  const e = table.findIndex((r) => r.every((x, i) => x === i));
  if (e < 0) return [];
  const inv = table.map((r) => r.indexOf(e));
  const seen = new Set<number>();
  const out: number[][] = [];
  for (let a = 0; a < n; a++) {
    if (seen.has(a)) continue;
    const c = [...new Set(table.map((r, x) => table[r[a]]?.[inv[x]]))].sort((p, q) => p - q);
    c.forEach((x) => seen.add(x));
    out.push(c);
  }
  return out;
}

/** label of one operation with the name of its element, e.g. C3^2, sigma-v, C2' */
export function opName(g: Pick<PointGroup, 'ops' | 'elements'>, i: number): string {
  const o = g.ops[i];
  const e = g.elements.find((x) => x.ops.includes(i));
  if (!e || o.kind === 'E' || o.kind === 'i') return opLabel(o);
  if (o.kind === 's') return elementLabel(e);
  return opLabel(o) + (e.n === o.n && e.sub ? (e.sub === "'" ? '′' : '″') : '');
}
/** classes as in the head of a character table: "E", "2C3", "3 sigma-v" */
export const classNames = (g: PointGroup): string[] => g.classes.map((c) => (c.length > 1 ? String(c.length) : '') + opName(g, c[0]));

/* ---------- flow chart ---------- */
export type FlowQuestion = 'axis' | 'mirror' | 'centre' | 'linear' | 'linCentre' | 'cubic' | 'five' | 'four' | 'cubicPlane' | 'principal' | 'c2' | 'sh' | 'sv' | 's2n';
export interface FlowStep {
  q: FlowQuestion;
  yes: boolean;
  /** symmetry elements (indices) that show the answer */
  show: number[];
  /** order of the principal axis (question 'principal') */
  n?: number;
  /** the point group, in the last step */
  result?: string;
}

/** question by question, in the order of Miessler Figure 4.7; every answer is read from the elements found */
export function flowChart(g: Omit<PointGroup, 'name'>): FlowStep[] {
  const el = g.elements;
  const idx = (f: (e: SymElement) => boolean) => el.map((_, i) => i).filter((i) => f(el[i]));
  const inv = idx((e) => e.kind === 'i');
  const planes = idx((e) => e.kind === 's');
  const steps: FlowStep[] = [];
  const ask = (q: FlowQuestion, show: number[], result?: string, n?: number) => {
    steps.push({ q, yes: show.length > 0, show, ...(result ? { result } : {}), ...(n ? { n } : {}) });
    return show.length > 0;
  };
  // 1: low symmetry = no rotation axis at all
  const axes = idx((e) => e.kind === 'C');
  // one axis answers the question: the one of highest order
  if (!ask('axis', axes.length ? [g.principal] : [])) {
    if (ask('mirror', planes, planes.length ? 'Cs' : undefined)) return steps;
    ask('centre', inv, inv.length ? 'Ci' : 'C1');
    return steps;
  }
  // 1: high symmetry
  const P = el[g.principal];
  steps.push({ q: 'linear', yes: g.linear, show: g.linear ? [g.principal] : [] });
  if (g.linear) {
    ask('linCentre', inv, inv.length ? 'D∞h' : 'C∞v');
    return steps;
  }
  const high = idx((e) => e.kind === 'C' && e.n > 2);
  steps.push({ q: 'cubic', yes: high.length > 1, show: high.length > 1 ? high : [] });
  if (high.length > 1) {
    if (ask('five', idx((e) => e.kind === 'C' && e.n === 5))) ask('centre', inv, inv.length ? 'Ih' : 'I');
    else if (ask('four', idx((e) => e.kind === 'C' && e.n === 4))) ask('centre', inv, inv.length ? 'Oh' : 'O');
    else ask('cubicPlane', planes, planes.length ? (inv.length ? 'Th' : 'Td') : 'T');
    return steps;
  }
  // 2-6
  const n = P.n;
  ask('principal', [g.principal], undefined, n);
  const D = ask('c2', idx((e) => e !== P && e.kind === 'C' && e.n === 2 && perpendicular(e.dir!, P.dir!)));
  const L = D ? 'D' : 'C';
  const sh = idx((e) => e.kind === 's' && parallel(e.dir!, P.dir!));
  if (ask('sh', sh, sh.length ? `${L}${n}h` : undefined)) return steps;
  const sv = idx((e) => e.kind === 's' && perpendicular(e.dir!, P.dir!));
  if (ask('sv', sv, sv.length ? `${L}${n}${D ? 'd' : 'v'}` : D ? `D${n}` : undefined) || D) return steps;
  const s2 = idx((e) => e.kind === 'S' && e.n === 2 * n && parallel(e.dir!, P.dir!));
  ask('s2n', s2, s2.length ? `S${2 * n}` : `C${n}`);
  return steps;
}

/* ---------- reference groups from generators ---------- */
const X: Vec = [1, 0, 0];
const Z: Vec = [0, 0, 1];
export function generators(name: string): Mat[] | null {
  const C = (n: number, u: Vec = Z) => axisMatrix(u, (2 * Math.PI) / n);
  const sh = axisMatrix(Z, 0, true);
  const sv = axisMatrix(X, 0, true);
  const diag = unit([1, 1, 1]);
  const gold: Vec = unit([0, 1, (1 + Math.sqrt(5)) / 2]);
  const fixed: Record<string, Mat[]> = {
    C1: [], Cs: [sh], Ci: [INVERSION],
    T: [C(2), C(3, diag)], Td: [axisMatrix(Z, Math.PI / 2, true), C(3, diag)], Th: [C(2), C(3, diag), INVERSION],
    O: [C(4), C(3, diag)], Oh: [C(4), C(3, diag), INVERSION], I: [C(5, gold), C(3, diag)], Ih: [C(5, gold), C(3, diag), INVERSION],
  };
  if (fixed[name]) return fixed[name];
  const m = name.match(/^([CDS])(\d+)([vhd]?)$/);
  if (!m) return null;
  const n = Number(m[2]);
  if (m[1] === 'S') return n % 2 ? null : [axisMatrix(Z, (2 * Math.PI) / n, true)];
  const base = m[1] === 'D' ? [C(n), C(2, X)] : [C(n)];
  if (m[3] === 'h') return [...base, sh];
  if (m[3] === 'v') return m[1] === 'C' ? [...base, sv] : null;
  if (m[3] === 'd') return m[1] === 'D' ? [C(2, X), axisMatrix(Z, Math.PI / n, true)] : null;
  return base;
}
/** all products of the generators */
export function closure(gens: Mat[], max = 200): Mat[] {
  const out: Mat[] = [IDENTITY];
  for (let i = 0; i < out.length && out.length <= max; i++)
    for (const g of gens) {
      const c = mul(g, out[i]);
      if (!out.some((x) => same(x, c, 1e-3))) out.push(c);
    }
  return out;
}
export const referenceGroup = (name: string): Mat[] | null => {
  const g = generators(name);
  return g && closure(g);
};
export const REFERENCE_NAMES = [
  'C1', 'Cs', 'Ci', ...[2, 3, 4, 5, 6].flatMap((n) => [`C${n}`, `C${n}v`, `C${n}h`, `D${n}`, `D${n}h`, `D${n}d`]), 'S4', 'S6', 'S8', 'T', 'Td', 'Th', 'O', 'Oh', 'I', 'Ih',
];
/** numbers of operations of each kind and order, e.g. "C2x3 C3x2 E sx3" */
export function signature(ms: Mat[]): string {
  const c = new Map<string, number>();
  for (const m of ms) {
    const o = classify(m);
    const k = o.kind + (o.n > 1 ? o.n : '');
    c.set(k, (c.get(k) ?? 0) + 1);
  }
  return [...c].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k}x${v}`).join(' ');
}
let refs: Map<string, string> | null = null;
/** point group by comparing operation counts with the reference groups: independent of the flow chart */
export function identify(ms: Mat[]): string | undefined {
  refs ??= new Map(REFERENCE_NAMES.map((n) => [signature(referenceGroup(n)!), n]));
  return refs.get(signature(ms));
}

/** Schoenflies symbol as HTML with subscripts, and as plain text (there is no subscript d) */
export const groupHtml = (name: string) => name.replace(/^(.)(.*)$/, '$1<sub>$2</sub>');
export const groupText = (name: string) => name[0] + name.slice(1).replace(/\d/g, (d) => SUBS[d]).replace('h', 'ₕ').replace('v', 'ᵥ').replace('s', 'ₛ').replace('i', 'ᵢ');
/** a molecule can have a dipole moment only if some direction is left unchanged by every operation: Cn, Cnv, Cs, C1 */
export const allowsDipole = (g: PointGroup): boolean => {
  if (g.linear) return g.name === 'C∞v';
  // average of all matrices projects on the invariant directions
  const P = [0, 0, 0, 0, 0, 0, 0, 0, 0].map((_, i) => g.ops.reduce((s, o) => s + o.m[i], 0) / g.order);
  return trace(P) > 0.5;
};
/** optical activity is excluded by any improper operation (sigma = S1 and i = S2 included) */
export const isChiral = (g: PointGroup): boolean => !g.ops.some((o) => o.kind === 's' || o.kind === 'i' || o.kind === 'S');
