// Crystallographic symmetry (mode "symmetry" of the type "crystal-cell"; no DOM).
//   restriction   which rotations carry a lattice into itself: the construction of Cotton, section 11.2
//   bravais       the 14 lattices: primitive vectors, number of points, symmetry found by trying all rotations
//   operations    a space-group operation "1/2+x,-y,z" is taken apart into rotation part, screw or glide translation
//                 and place of the element, and is compared with the atoms of a real structure
//   point groups  the 32 groups are those of the general list whose operations all have whole-number traces
import * as X from './crystal.ts';
import { closure, det, identify, referenceGroup, REFERENCE_NAMES, type Mat } from './symmetry.ts';

type V3 = X.V3;
const { add, sub, mul, dot, cross, len } = X;

/* ---------- restriction ---------- */
/** distance P'Q' in units of the lattice spacing after turning two neighbours about each other by 360°/n */
export const newDistance = (n: number) => 1 - 2 * Math.cos((2 * Math.PI) / n);
export const allowedFold = (n: number) => { const t = 2 * Math.cos((2 * Math.PI) / n); return Math.abs(t - Math.round(t)) < 1e-9; };

/* ---------- lattices ---------- */
export interface Bravais { id: string; /** Pearson symbol */ system: string; centre: 'P' | 'A' | 'C' | 'I' | 'F' | 'R'; cell: X.Cell; /** lattice symmetry (Cotton, table 11.2) */ holo: string; /** the same lattice as another one */ same?: string }
const cell = (a: number, b: number, c: number, al = 90, be = 90, ga = 90): X.Cell => ({ a, b, c, al, be, ga });
/** cell shapes are examples; only their equalities and right angles matter */
export const LATTICES: Bravais[] = [
  { id: 'aP', system: 'triclinic', centre: 'P', cell: cell(1, 1.2, 1.45, 78, 84, 70), holo: 'Ci' },
  { id: 'mP', system: 'monoclinic', centre: 'P', cell: cell(1, 1.25, 1.5, 90, 110, 90), holo: 'C2h' },
  { id: 'mC', system: 'monoclinic', centre: 'C', cell: cell(1.3, 1, 1.5, 90, 110, 90), holo: 'C2h' },
  { id: 'oP', system: 'orthorhombic', centre: 'P', cell: cell(1, 1.25, 1.55), holo: 'D2h' },
  { id: 'oC', system: 'orthorhombic', centre: 'C', cell: cell(1, 1.25, 1.55), holo: 'D2h' },
  { id: 'oI', system: 'orthorhombic', centre: 'I', cell: cell(1, 1.25, 1.55), holo: 'D2h' },
  { id: 'oF', system: 'orthorhombic', centre: 'F', cell: cell(1, 1.25, 1.55), holo: 'D2h' },
  { id: 'tP', system: 'tetragonal', centre: 'P', cell: cell(1, 1, 1.5), holo: 'D4h' },
  { id: 'tI', system: 'tetragonal', centre: 'I', cell: cell(1, 1, 1.5), holo: 'D4h' },
  { id: 'hP', system: 'hexagonal', centre: 'P', cell: cell(1, 1, 1.4, 90, 90, 120), holo: 'D6h' },
  { id: 'hR', system: 'trigonal', centre: 'R', cell: cell(1, 1, 2, 90, 90, 120), holo: 'D3d' },
  { id: 'cP', system: 'cubic', centre: 'P', cell: cell(1, 1, 1), holo: 'Oh' },
  { id: 'cI', system: 'cubic', centre: 'I', cell: cell(1, 1, 1), holo: 'Oh' },
  { id: 'cF', system: 'cubic', centre: 'F', cell: cell(1, 1, 1), holo: 'Oh' },
  { id: 'tC', system: 'tetragonal', centre: 'C', cell: cell(1, 1, 1.5), holo: 'D4h', same: 'tP' },
  { id: 'tA', system: 'tetragonal', centre: 'A', cell: cell(1, 1, 1.5), holo: 'D2h', same: 'oC' },
];
const h = 0.5;
const t = 1 / 3;
export const CENTRING: Record<Bravais['centre'], V3[]> = {
  P: [[0, 0, 0]], A: [[0, 0, 0], [0, h, h]], C: [[0, 0, 0], [h, h, 0]], I: [[0, 0, 0], [h, h, h]],
  F: [[0, 0, 0], [0, h, h], [h, 0, h], [h, h, 0]], R: [[0, 0, 0], [2 * t, t, t], [t, 2 * t, 2 * t]],
};
/** primitive vectors in fractions of the conventional cell */
export const PRIMITIVE: Record<Bravais['centre'], [V3, V3, V3]> = {
  P: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], A: [[1, 0, 0], [0, h, h], [0, -h, h]], C: [[h, -h, 0], [h, h, 0], [0, 0, 1]], I: [[-h, h, h], [h, -h, h], [h, h, -h]],
  F: [[0, h, h], [h, 0, h], [h, h, 0]], R: [[2 * t, t, t], [-t, t, t], [-t, -2 * t, t]],
};
export const lattice = (id: string) => LATTICES.find((l) => l.id === id) ?? LATTICES[0];
export const primitive = (l: Bravais): [V3, V3, V3] => PRIMITIVE[l.centre].map((f) => X.toXyz(X.vectors(l.cell), f)) as [V3, V3, V3];

const col = (v: [V3, V3, V3]): Mat => [v[0][0], v[1][0], v[2][0], v[0][1], v[1][1], v[2][1], v[0][2], v[1][2], v[2][2]];
const inverse = (m: Mat): Mat => {
  const d = det(m);
  return [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4], m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5], m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]].map((x) => x / d);
};
const times = (a: Mat, b: Mat): Mat => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j]));
const act = (m: Mat, v: V3): V3 => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];

/** all rotations and rotoinversions that carry a lattice into itself: images of the basis with the same lengths and angles */
export function latticeGroup(v: [V3, V3, V3]): Mat[] {
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
  const pts: V3[] = [];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) pts.push(X.toXyz(v, [i, j, k]));
  const like = v.map((b) => pts.filter((p) => near(dot(p, p), dot(b, b))));
  const inv = inverse(col(v));
  const out: Mat[] = [];
  for (const a of like[0]) for (const b of like[1]) {
    if (!near(dot(a, b), dot(v[0], v[1]))) continue;
    for (const c of like[2]) if (near(dot(a, c), dot(v[0], v[2])) && near(dot(b, c), dot(v[1], v[2]))) out.push(times(col([a, b, c]), inv));
  }
  return out;
}
export interface LatticeFacts { points: number; volume: number; primitive: number; group: string; order: number }
export function latticeFacts(l: Bravais): LatticeFacts {
  const p = primitive(l);
  const g = latticeGroup(p);
  return { points: CENTRING[l.centre].length, volume: X.volume(X.vectors(l.cell)), primitive: X.volume(p), group: identify(g) ?? '?', order: g.length };
}
/** lattice points in and on one cell */
export function cellPoints(l: Bravais): { f: V3; corner: boolean }[] {
  const out: { f: V3; corner: boolean }[] = [];
  for (const c of CENTRING[l.centre]) for (let i = 0; i <= 1; i++) for (let j = 0; j <= 1; j++) for (let k = 0; k <= 1; k++) {
    const f = add(c, [i, j, k]);
    if (f.every((x) => x <= 1 + 1e-9)) out.push({ f, corner: c.every((x) => x === 0) });
  }
  return out;
}

/* ---------- operations of a space group ---------- */
export interface Operation {
  /** Hermann–Mauguin symbol found from the matrix: m a b c n d 2 2₁ 3₂ 6₃ -1 -3 … */
  symbol: string;
  det: number;
  /** order of the rotation part (1 for inversion, 2 for the plane as rotoinversion) */
  n: number;
  /** axis or normal of the plane, cartesian unit vector and the shortest lattice direction (cell fractions) */
  dir: V3;
  uvw: V3;
  /** rotation angle about dir (degrees, proper part) */
  angle: number;
  /** screw or glide translation: cartesian, and in cell fractions */
  shift: V3;
  shiftF: V3;
  /** a point of the element (cartesian) */
  at: V3;
  R: Mat;
  w: V3;
}
const SUB = '₀₁₂₃₄₅₆';
export function operation(k: X.Crystal, text: string): Operation {
  const V = X.vectors(k.cell);
  const f = X.parseOp(text);
  const w0 = f([0, 0, 0]);
  const W: Mat = ((c: V3[]) => [c[0][0], c[1][0], c[2][0], c[0][1], c[1][1], c[2][1], c[0][2], c[1][2], c[2][2]])([sub(f([1, 0, 0]), w0), sub(f([0, 1, 0]), w0), sub(f([0, 0, 1]), w0)]);
  const R = times(times(col(V), W), inverse(col(V)));
  const w = X.toXyz(V, w0);
  const d = Math.round(det(R));
  const P = R.map((x) => x * d); // proper part
  const tr = P[0] + P[4] + P[8];
  const cos = Math.max(-1, Math.min(1, (tr - 1) / 2));
  const ang = Math.acos(cos);
  const n = ang < 1e-6 ? 1 : Math.round((2 * Math.PI) / ang);
  // axis: kernel of P − 1, taken as the shortest lattice vector along it
  let uvw: V3 = [0, 0, 1];
  let best = Infinity;
  const cen = k.cen ?? [[0, 0, 0] as V3];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let l = -2; l <= 2; l++) for (const c of cen) {
    const u = add([i, j, l], c);
    const x = X.toXyz(V, u);
    const L = len(x);
    if (L < 1e-6 || len(sub(act(P, x), x)) > 1e-5 * L) continue;
    // positive direction first, so that the sense of a screw is read along +a, +b, +c
    const plus = u[2] > 1e-9 || (Math.abs(u[2]) < 1e-9 && (u[1] > 1e-9 || (Math.abs(u[1]) < 1e-9 && u[0] > 0)));
    if (plus && L < best - 1e-9) { best = L; uvw = u; }
  }
  const axis = X.toXyz(V, uvw);
  const dir = mul(axis, 1 / len(axis));
  let angle = 0;
  if (n > 1) {
    const p = len(cross(dir, [1, 0, 0])) > 0.1 ? cross(dir, [1, 0, 0]) : cross(dir, [0, 1, 0]);
    angle = (Math.atan2(dot(dir, cross(p, act(P, p))), dot(p, act(P, p))) * 180) / Math.PI;
  }
  // translation left after n steps, divided by n: along the axis, or in the plane
  const steps = d > 0 ? n : n % 2 ? 2 * n : n;
  let acc: V3 = [0, 0, 0];
  let v = w;
  for (let i = 0; i < steps; i++) { acc = add(acc, v); v = act(R, v); }
  let shift = mul(acc, 1 / steps);
  if (len(shift) < 1e-9) shift = [0, 0, 0];
  // place: solve (1 − R) x = w − shift by least squares with a small pull to the origin
  const r = sub(w, shift);
  const A = R.map((x, i) => (i % 4 === 0 ? 1 : 0) - x);
  const AT = [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
  const N = times(AT, A).map((x, i) => x + (i % 4 === 0 ? 1e-10 : 0));
  const at = act(inverse(N), act(AT, r));
  const shiftF = act(inverse(col(V)), shift);
  let symbol: string;
  if (d > 0) {
    if (n === 1) symbol = '1';
    else {
      const m = ((Math.round((dot(shift, dir) / best) * n * (Math.abs(angle) === 180 ? 1 : Math.sign(angle))) % n) + n) % n;
      symbol = `${n}${m ? SUB[m] : ''}`;
    }
  } else if (n === 2) {
    const g = shiftF.map((x) => Math.abs(x - Math.round(x)));
    const half = g.map((x) => Math.abs(x - 0.5) < 1e-6);
    if (g.every((x) => x < 1e-6)) symbol = 'm';
    else if (g.some((x) => Math.abs(x - 0.25) < 1e-6)) symbol = 'd';
    else symbol = half.filter(Boolean).length > 1 ? 'n' : 'abc'[half.indexOf(true)] ?? '?';
  } else symbol = `-${n}`;
  return { symbol, det: d, n, dir, uvw, angle, shift, shiftF, at, R, w };
}
export const applyOp = (o: Operation, p: V3): V3 => add(act(o.R, p), o.w);

const rotate = (p: V3, at: V3, u: V3, a: number): V3 => {
  const q = sub(p, at);
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return add(at, add(add(mul(q, c), mul(cross(u, q), s)), mul(u, dot(u, q) * (1 - c))));
};
/** the operation carried out to the fraction f: first the rotation, reflection or inversion, then the translation */
export function partway(o: Operation, p: V3, f: number): V3 {
  const has = len(o.shift) > 1e-6;
  const a = has ? Math.min(1, 2 * f) : f;
  const b = has ? Math.max(0, 2 * f - 1) : 0;
  let q: V3;
  if (o.det > 0) q = rotate(p, o.at, o.dir, (a * o.angle * Math.PI) / 180);
  else if (o.n === 2) q = sub(p, mul(o.dir, 2 * a * dot(o.dir, sub(p, o.at))));
  else {
    // rotoinversion: turn, then pass through the point
    const g = o.n === 1 ? 1 : Math.min(1, 2 * a);
    const i = o.n === 1 ? a : Math.max(0, 2 * a - 1);
    q = rotate(p, o.at, o.dir, (g * o.angle * Math.PI) / 180);
    q = add(o.at, mul(sub(q, o.at), 1 - 2 * i));
  }
  return add(q, mul(o.shift, b));
}

/** how well moved atoms fall on atoms of the same element anywhere in the crystal: number that fit, largest gap (Å) */
export function landing(k: X.Crystal, base: X.Site[], at: { el: string; p: V3 }[]): { fit: number; worst: number } {
  const V = X.vectors(k.cell);
  const inv = inverse(col(V));
  let fit = 0;
  let worst = 0;
  for (const m of at) {
    const f = act(inv, m.p);
    let d = Infinity;
    for (const s of base) {
      if (s.el !== m.el) continue;
      const g = f.map((x, i) => { const y = x - s.at[i]; return y - Math.round(y); }) as V3;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) d = Math.min(d, len(X.toXyz(V, add(g, [i, j, 0]))));
    }
    if (d < 0.02) fit++;
    worst = Math.max(worst, d);
  }
  return { fit, worst };
}

/* ---------- data of the item ---------- */
export interface SymbolPart {
  /** the piece as written, e.g. "4₂" */
  sym: string;
  /** direction it belongs to (axis direction, or normal of the plane) in cell fractions */
  along: V3;
  /** one operation of this element */
  op: string;
  note: string;
}
export interface SpaceGroupExample { id: string; label: string; symbol: string; letter: 'P' | 'C' | 'F'; group: string; parts: SymbolPart[]; note: string }
export interface SymmetryData { mode: 'symmetry'; examples: SpaceGroupExample[]; lattices: Record<string, string> }

/* ---------- point groups ---------- */
/** Schoenflies symbol → crystallographic symbol and crystal system (Cotton, table 11.3) */
export const POINT_GROUPS: Record<string, [string, string]> = {
  C1: ['1', 'triclinic'], Ci: ['-1', 'triclinic'], Cs: ['m', 'monoclinic'], C2: ['2', 'monoclinic'], C2h: ['2/m', 'monoclinic'],
  C2v: ['mm2', 'orthorhombic'], D2: ['222', 'orthorhombic'], D2h: ['mmm', 'orthorhombic'],
  C4: ['4', 'tetragonal'], S4: ['-4', 'tetragonal'], C4h: ['4/m', 'tetragonal'], C4v: ['4mm', 'tetragonal'], D2d: ['-42m', 'tetragonal'], D4: ['422', 'tetragonal'], D4h: ['4/mmm', 'tetragonal'],
  C3: ['3', 'trigonal'], S6: ['-3', 'trigonal'], C3v: ['3m', 'trigonal'], D3: ['32', 'trigonal'], D3d: ['-3m', 'trigonal'],
  C3h: ['-6', 'hexagonal'], C6: ['6', 'hexagonal'], C6h: ['6/m', 'hexagonal'], D3h: ['-6m2', 'hexagonal'], C6v: ['6mm', 'hexagonal'], D6: ['622', 'hexagonal'], D6h: ['6/mmm', 'hexagonal'],
  T: ['23', 'cubic'], Th: ['m-3', 'cubic'], Td: ['-43m', 'cubic'], O: ['432', 'cubic'], Oh: ['m-3m', 'cubic'],
};
/** groups of the general list that can belong to a crystal: every operation has a whole-number trace */
export const crystallographic = () => REFERENCE_NAMES.filter((n) => referenceGroup(n)!.every((m) => { const x = m[0] + m[4] + m[8]; return Math.abs(x - Math.round(x)) < 1e-6; }));
/** "-4" with a bar over the figure (HTML); plain text keeps the hyphen, because fonts misplace a combining bar */
export const barHtml = (s: string) => s.replace(/-(\d)/g, '<span style="text-decoration:overline">$1</span>');
export const pointGroup = (name: string) => {
  const ms = referenceGroup(name)!;
  return { ms, order: ms.length, inversion: ms.some((m) => Math.abs(m[0] + m[4] + m[8] + 3) < 1e-6), chiral: ms.every((m) => det(m) > 0) };
};
/** one general direction and its images */
export const GENERAL: V3 = ((v: V3) => mul(v, 1 / len(v)))([0.83, 0.33, 0.45]);
export const orbit = (name: string) => pointGroup(name).ms.map((m) => ({ p: act(m, GENERAL), proper: det(m) > 0 }));
/** rotation axes (highest order of each) and mirror planes of a point group */
export function groupElements(name: string): { axes: { dir: V3; n: number }[]; planes: V3[] } {
  const axes: { dir: V3; n: number }[] = [];
  const planes: V3[] = [];
  for (const m of pointGroup(name).ms) {
    const d = Math.round(det(m));
    const P = m.map((x) => x * d);
    const c = (P[0] + P[4] + P[8] - 1) / 2;
    if (c > 1 - 1e-6) continue;
    // axis from P + Pᵀ − (tr P − 1)·1 = 2(1 − cos) u uᵀ
    const S = P.map((x, i) => x + P[(i % 3) * 3 + Math.floor(i / 3)] - (i % 4 === 0 ? 2 * c : 0));
    const row = [0, 1, 2].map((i): V3 => [S[3 * i], S[3 * i + 1], S[3 * i + 2]]).sort((a, b) => len(b) - len(a))[0];
    const u = mul(row, 1 / len(row));
    const same = (v: V3) => Math.abs(Math.abs(dot(u, v)) - 1) < 1e-6;
    if (d < 0) { if (Math.abs(c + 1) < 1e-6 && !planes.some(same)) planes.push(u); continue; }
    const n = Math.round((2 * Math.PI) / Math.acos(Math.max(-1, c)));
    const a = axes.find((x) => same(x.dir));
    if (a) a.n = Math.max(a.n, n);
    else axes.push({ dir: u, n });
  }
  return { axes, planes };
}

/** checks for scripts/checks/crystal-cell.ts */
export function checkSymmetry(path: string, d: SymmetryData): string[] {
  const out: string[] = [];
  const say = (s: string) => out.push(`${path}: ${s}`);
  // restriction: allowed exactly for 1, 2, 3, 4, 6, and then the new distance is a whole number
  for (let n = 1; n <= 12; n++) {
    if (allowedFold(n) !== [1, 2, 3, 4, 6].includes(n)) say(`${n} 重轴的判断不对`);
    if (allowedFold(n) !== Math.abs(newDistance(n) - Math.round(newDistance(n))) < 1e-9) say(`${n} 重轴：迹与距离两种判断不一致`);
  }
  const keys = new Set<string>();
  for (const l of LATTICES) {
    const f = latticeFacts(l);
    if (Math.abs(f.volume / f.primitive - f.points) > 1e-9) say(`${l.id} 的原胞体积与点数不符`);
    if (f.group !== l.holo) say(`${l.id} 的点阵对称性算出 ${f.group}，应为 ${l.holo}`);
    if (!d.lattices[l.id]) say(`${l.id} 缺少说明`);
    if (!l.same) keys.add(l.id);
  }
  if (keys.size !== 14) say(`点阵有 ${keys.size} 种，应为 14 种`);
  const names = crystallographic();
  if (names.length !== 32 || names.some((n) => !POINT_GROUPS[n])) say(`晶体学点群有 ${names.length} 个，应为 32 个`);
  for (const n of names) {
    const o = orbit(n);
    if (o.some((a, i) => o.some((b, j) => j < i && X.dist(a.p, b.p) < 0.05))) say(`${n} 的一般位置有重合的点`);
  }
  for (const e of d.examples) {
    const k = X.crystal(e.id);
    const base = X.expand(k);
    const V = X.vectors(k.cell);
    const all = base.map((s) => ({ el: s.el, p: X.toXyz(V, s.at) }));
    if (e.symbol.replace(/[-/]/g, '') !== (e.letter + e.parts.map((p) => p.sym.replace('-', '')).join(''))) say(`${e.id} 的空间群符号 ${e.symbol} 与各部分不符`);
    // lattice letter: the centring vectors are translations of the structure, and there are no others among the usual ones
    for (const [l, c] of Object.entries(CENTRING)) {
      if (l === 'P' || l === 'R') continue;
      const fits = c.every((v) => landing(k, base, all.map((a) => ({ el: a.el, p: add(a.p, X.toXyz(V, v)) }))).fit === all.length);
      if (fits !== (l === e.letter || (e.letter === 'F' && ['A', 'C'].includes(l)))) say(`${e.id} 的点阵不是 ${e.letter}（检查 ${l}）`);
    }
    // without the translations the named elements generate the point group
    const pg = identify(closure(e.parts.map((p) => operation(k, p.op).R)));
    if (pg !== e.group) say(`${e.id} 的点群算出 ${pg}，标注为 ${e.group}`);
    for (const p of e.parts) {
      const o = operation(k, p.op);
      if (o.symbol !== p.sym) say(`${e.id} 的 ${p.op} 是 ${o.symbol}，标注为 ${p.sym}`);
      const u = X.toXyz(V, p.along);
      if (p.sym !== '1' && len(cross(u, o.dir)) > 1e-6 * len(u)) say(`${e.id} 的 ${p.op} 方向与标注不符`);
      const end = landing(k, base, all.map((a) => ({ el: a.el, p: partway(o, a.p, 1) })));
      if (end.fit !== all.length) say(`${e.id} 的 ${p.sym} 不是结构的对称操作：${end.fit}/${all.length}`);
      if (all.some((a) => X.dist(partway(o, a.p, 1), applyOp(o, a.p)) > 1e-6)) say(`${e.id} 的 ${p.sym} 分步执行与整体不同`);
      if (len(o.shift) > 1e-6 && landing(k, base, all.map((a) => ({ el: a.el, p: partway(o, a.p, 0.5) }))).fit === all.length) say(`${e.id} 的 ${p.sym} 不平移也能重合`);
    }
  }
  return out;
}
