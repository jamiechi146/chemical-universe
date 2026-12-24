// Electron counting of cluster compounds and the polyhedra that go with it (type "cluster-count"; no DOM).
//   counts     Wade–Mingos: a closed deltahedron with N vertices has N + 1 skeletal bonding orbitals, and a fragment
//              with some vertices missing keeps them: p pairs → parent N = p − 1, n occupied vertices, N − n missing.
//              Each main-group vertex uses one pair outside the cage, each metal vertex six pairs.
//              EAN (18-electron) rule: electrons = 18 n − 2 × (number of metal–metal bonds).
//   polyhedra  the convex deltahedra with 5–12 vertices: points on a sphere → convex hull → all edges brought to the
//              same length. Nothing but the ring pattern of the starting points is typed in.
//   structures measured coordinates (cluster-structures.ts) are compared with the predicted fragment by matching the
//              two graphs of short contacts and superposing them.
// Sources of the rules: Miessler 5th ed. ch. 15.4; Albright 2nd ed. ch. 22; Crabtree 7th ed. eq. 13.7.
import { eigh } from '../chem/linalg.ts';
import { solve } from './eht.ts';
import { VALENCE } from './eht-params.ts';
import { STRUCTURES } from './cluster-structures.ts';

export type V3 = [number, number, number];
export type Edge = [number, number];
export interface Cage { pts: V3[]; edges: Edge[]; faces: [number, number, number][] }

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const dist = (a: V3, b: V3) => len(sub(a, b));
const unit = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const centre = (p: V3[]): V3 => p.reduce((s, x) => add(s, x, 1 / p.length), [0, 0, 0] as V3);

/* ---------- polyhedra ---------- */
/** triangular faces of the convex hull (points in general position), outward orientation */
export function hull(p: V3[]): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let i = 0; i < p.length; i++)
    for (let j = i + 1; j < p.length; j++)
      for (let k = j + 1; k < p.length; k++) {
        const n = cross(sub(p[j], p[i]), sub(p[k], p[i]));
        let pos = 0;
        let neg = 0;
        p.forEach((q, m) => {
          if (m === i || m === j || m === k) return;
          const s = dot(n, sub(q, p[i]));
          if (s > 1e-7) pos++;
          else if (s < -1e-7) neg++;
          else { pos++; neg++; } // coplanar: not a proper triangle
        });
        if (!pos) out.push([i, j, k]);
        else if (!neg) out.push([i, k, j]);
      }
  return out;
}
const edgesOf = (f: [number, number, number][]): Edge[] => {
  const s = new Map<string, Edge>();
  for (const [a, b, c] of f) for (const [x, y] of [[a, b], [b, c], [c, a]]) s.set(`${Math.min(x, y)}-${Math.max(x, y)}`, [Math.min(x, y), Math.max(x, y)]);
  return [...s.values()].sort((u, v) => u[0] - v[0] || u[1] - v[1]);
};

/** ring of k points at height z, first one at the azimuth a (degrees), all on the unit sphere */
const ring = (k: number, z: number, a = 0): V3[] => Array.from({ length: k }, (_, i) => {
  const t = ((a + (360 * i) / k) * Math.PI) / 180;
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(t), r * Math.sin(t), z];
});
const SEEDS: Record<number, () => V3[]> = {
  5: () => [...ring(1, 1), ...ring(3, 0), ...ring(1, -1)],
  6: () => [...ring(1, 1), ...ring(4, 0), ...ring(1, -1)],
  7: () => [...ring(1, 1), ...ring(5, 0), ...ring(1, -1)],
  8: () => [...ring(2, 0.85), ...ring(2, 0.2, 90), ...ring(2, -0.2), ...ring(2, -0.85, 90)],
  9: () => [...ring(3, 0.65), ...ring(3, 0, 60), ...ring(3, -0.65)],
  10: () => [...ring(1, 1), ...ring(4, 0.4), ...ring(4, -0.4, 45), ...ring(1, -1)],
  // the vertex with six neighbours on top, then rings that follow the twofold axis
  11: () => [...ring(1, 1), ...ring(6, 0.35).map((p, i): V3 => (i % 3 === 0 ? unit([p[0], p[1], 0.05]) : p)), ...ring(4, -0.6, 45).map((p): V3 => unit([p[0] * 1.15, p[1] * 0.75, p[2]]))],
  12: () => [...ring(1, 1), ...ring(5, 0.447), ...ring(5, -0.447, 36), ...ring(1, -1)],
};

const cages = new Map<number, Cage>();
/** the closed deltahedron with N vertices (5 … 12), mean edge 1, centre at the origin */
export function deltahedron(N: number): Cage {
  const have = cages.get(N);
  if (have) return have;
  let pts = SEEDS[N]();
  // 1. spread the points on the sphere (Coulomb repulsion), except where that gives square faces (N = 8)
  if (N !== 8)
    for (let it = 0; it < 4000; it++) {
      const f = pts.map((p, i) => pts.reduce((s, q, j) => { if (i === j) return s; const d = sub(p, q); return add(s, d, 1 / len(d) ** 3); }, [0, 0, 0] as V3));
      pts = pts.map((p, i) => unit(add(p, f[i], 0.02)));
    }
  const faces = hull(pts);
  const edges = edgesOf(faces);
  // 2. all edges as equal as possible: springs along the edges
  let l0 = edges.reduce((s, [a, b]) => s + dist(pts[a], pts[b]), 0) / edges.length;
  pts = pts.map((p) => [p[0] / l0, p[1] / l0, p[2] / l0]);
  for (let it = 0; it < 20000; it++) {
    const f = pts.map((): V3 => [0, 0, 0]);
    let max = 0;
    for (const [a, b] of edges) {
      const d = sub(pts[b], pts[a]);
      const l = len(d);
      const g = (l - 1) / l;
      f[a] = add(f[a], d, g);
      f[b] = add(f[b], d, -g);
    }
    pts = pts.map((p, i) => { max = Math.max(max, len(f[i])); return add(p, f[i], 0.15); });
    if (max < 1e-12) break;
  }
  l0 = edges.reduce((s, [a, b]) => s + dist(pts[a], pts[b]), 0) / edges.length;
  const c = centre(pts);
  const cage = { pts: pts.map((p): V3 => { const q = sub(p, c); return [q[0] / l0, q[1] / l0, q[2] / l0]; }), edges, faces };
  cages.set(N, cage);
  return cage;
}
export const degrees = (n: number, edges: Edge[]) => { const d = new Array<number>(n).fill(0); for (const [a, b] of edges) { d[a]++; d[b]++; } return d; };
const nbrs = (n: number, edges: Edge[]) => { const d = Array.from({ length: n }, () => [] as number[]); for (const [a, b] of edges) { d[a].push(b); d[b].push(a); } return d; };

/**
 * One way to remove k vertices. The rules do not say which ones go; this is what the known compounds of the item do:
 * the vertex with most neighbours first (largest open face), then the neighbour of the hole with most neighbours.
 * Exceptions: the apex of the trigonal bipyramid (tetrahedron) and the caps of the bicapped square antiprism.
 */
export function vacancies(N: number, k: number): number[] {
  if (k <= 0) return [];
  const { edges } = deltahedron(N);
  const d = degrees(N, edges);
  if (N === 5) return [d.indexOf(3), d.lastIndexOf(3), d.indexOf(4)].slice(0, k);
  if (N === 10 && k <= 2) return [d.indexOf(4), d.lastIndexOf(4)].slice(0, k);
  const nb = nbrs(N, edges);
  const out = [d.indexOf(Math.max(...d))];
  while (out.length < k) {
    // next to the last hole, not next to an earlier one if possible, so that the opening stays in one piece
    const cand = nb[out[out.length - 1]].filter((v) => !out.includes(v));
    const near = (v: number) => out.slice(0, -1).filter((o) => nb[v].includes(o)).length;
    cand.sort((a, b) => near(a) - near(b) || d[b] - d[a] || a - b);
    out.push(cand[0]);
  }
  return out;
}

export interface Skeleton {
  /** occupied vertices, unit edge length, centred on the parent */
  pts: V3[];
  edges: Edge[];
  faces: [number, number, number][];
  /** positions of missing vertices and the occupied vertices around each */
  holes: { at: V3; to: number[] }[];
  parent: number;
  caps: number[];
}
/** parent deltahedron N without the vertices `missing`, then `caps` faces capped */
export function skeleton(N: number, missing: number[], caps = 0): Skeleton {
  const P = deltahedron(N);
  const keep = P.pts.map((_, i) => i).filter((i) => !missing.includes(i));
  const at = new Map(keep.map((v, i) => [v, i]));
  const pts = keep.map((i) => P.pts[i]);
  const edges = P.edges.filter(([a, b]) => at.has(a) && at.has(b)).map(([a, b]): Edge => [at.get(a)!, at.get(b)!]);
  let faces = P.faces.filter((f) => f.every((v) => at.has(v))).map((f) => f.map((v) => at.get(v)!) as [number, number, number]);
  const holes = missing.map((m) => ({ at: P.pts[m], to: P.edges.flatMap(([a, b]) => (a === m ? [b] : b === m ? [a] : [])).filter((v) => at.has(v)).map((v) => at.get(v)!) }));
  const capped: number[] = [];
  for (let c = 0; c < caps; c++) {
    // regular tetrahedron on a face; the second cap goes to the face farthest from the first
    const mid = (f: number[]) => centre(f.map((v) => pts[v]));
    const f = [...faces].sort((a, b) => (capped.length ? dist(mid(b), pts[capped[0]]) - dist(mid(a), pts[capped[0]]) : 0))[0];
    const n = unit(cross(sub(pts[f[1]], pts[f[0]]), sub(pts[f[2]], pts[f[0]])));
    const v = pts.length;
    pts.push(add(mid(f), n, Math.sqrt(2 / 3)));
    for (const a of f) edges.push([a, v]);
    faces = faces.filter((g) => g !== f).concat([[f[0], f[1], v], [f[1], f[2], v], [f[2], f[0], v]]);
    capped.push(v);
  }
  return { pts, edges, faces, holes, parent: N, caps: capped };
}
/** trigonal prism (three-connected, so not a deltahedron), unit edges */
export function prism(): Skeleton {
  const pts = [...[0, 1, 2].map((i): V3 => [Math.cos((i * 2 * Math.PI) / 3) / Math.sqrt(3), Math.sin((i * 2 * Math.PI) / 3) / Math.sqrt(3), 0.5]), ...[0, 1, 2].map((i): V3 => [Math.cos((i * 2 * Math.PI) / 3) / Math.sqrt(3), Math.sin((i * 2 * Math.PI) / 3) / Math.sqrt(3), -0.5])];
  return { pts, edges: [[0, 1], [1, 2], [0, 2], [3, 4], [4, 5], [3, 5], [0, 3], [1, 4], [2, 5]], faces: [[0, 1, 2], [3, 5, 4]], holes: [], parent: 0, caps: [] };
}

/* ---------- comparison of skeletons ---------- */
/** all ways (at most `max`) to map graph A onto graph B, edge for edge */
export function mappings(n: number, A: Edge[], B: Edge[], max = 400): number[][] {
  if (A.length !== B.length) return [];
  const has = (E: Edge[]) => { const m = Array.from({ length: n }, () => new Array<boolean>(n).fill(false)); for (const [a, b] of E) m[a][b] = m[b][a] = true; return m; };
  const [a, b, da, db] = [has(A), has(B), degrees(n, A), degrees(n, B)];
  const out: number[][] = [];
  const map: number[] = [];
  const go = () => {
    if (out.length >= max) return;
    const i = map.length;
    if (i === n) { out.push([...map]); return; }
    for (let j = 0; j < n; j++) {
      if (map.includes(j) || da[i] !== db[j] || map.some((q, k) => a[i][k] !== b[j][q])) continue;
      map.push(j);
      go();
      map.pop();
    }
  };
  go();
  return out;
}
export interface Fit { rmsd: number; move: (p: V3) => V3 }
/** proper rotation + scale + shift that brings points P onto Q (quaternion method) */
export function superpose(P: V3[], Q: V3[]): Fit {
  const [cp, cq] = [centre(P), centre(Q)];
  const [p, q] = [P.map((x) => sub(x, cp)), Q.map((x) => sub(x, cq))];
  const S = [0, 1, 2].map((i) => [0, 1, 2].map((j) => p.reduce((s, x, k) => s + x[i] * q[k][j], 0)));
  const K = [
    [S[0][0] + S[1][1] + S[2][2], S[1][2] - S[2][1], S[2][0] - S[0][2], S[0][1] - S[1][0]],
    [0, S[0][0] - S[1][1] - S[2][2], S[0][1] + S[1][0], S[2][0] + S[0][2]],
    [0, 0, -S[0][0] + S[1][1] - S[2][2], S[1][2] + S[2][1]],
    [0, 0, 0, -S[0][0] - S[1][1] + S[2][2]],
  ];
  for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) K[i][j] = K[j][i];
  const [w, x, y, z] = eigh(K).vectors[3];
  const R = [
    [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
    [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
    [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
  ];
  const rot = (v: V3): V3 => [dot(R[0] as V3, v), dot(R[1] as V3, v), dot(R[2] as V3, v)];
  const pr = p.map(rot);
  const k = pr.reduce((s, v, i) => s + dot(v, q[i]), 0) / pr.reduce((s, v) => s + dot(v, v), 0);
  const move = (v: V3): V3 => { const r = rot(sub(v, cp)); return [cq[0] + k * r[0], cq[1] + k * r[1], cq[2] + k * r[2]]; };
  return { rmsd: Math.sqrt(P.reduce((s, v, i) => s + dist(move(v), Q[i]) ** 2, 0) / P.length), move };
}
/** best superposition of a skeleton on measured (or other) points with the edge list B; null if the graphs differ */
export function match(sk: Skeleton, pts: V3[], B: Edge[]): Fit | null {
  if (sk.pts.length !== pts.length) return null;
  let best: Fit | null = null;
  for (const m of mappings(pts.length, sk.edges, B)) {
    const f = superpose(sk.pts, m.map((j) => pts[j]));
    if (!best || f.rmsd < best.rmsd - 1e-9) best = f;
  }
  return best;
}

/* ---------- counting ---------- */
export const GROUP: Record<string, number> = { B: 3, C: 4, N: 5, P: 5, Si: 4, H: 1, Cl: 1, Fe: 8, Ru: 8, Os: 8, Co: 9, Rh: 9, Ir: 9, Ni: 10, Pd: 10, Pt: 10 };
export const isMetal = (el: string) => GROUP[el] >= 8;

/** a cluster: vertices, other atoms, charge, and what is known about its shape */
export interface Species {
  id: string;
  /** HTML-free formula with Unicode sub- and superscripts */
  name: string;
  /** cluster atoms */
  vertices: [string, number][];
  /** all H (or, for main-group cages, H and halogens that take the place of H) */
  h: number;
  co?: number;
  /** interstitial atoms */
  inner?: string;
  charge: number;
  /** known shape: parent and missing vertices or caps, or the prism */
  known: { N: number; missing?: number; caps?: number } | 'prism' | 'tetrahedron' | 'butterfly';
  /** measured coordinates in cluster-structures.ts */
  xyz?: string;
  /** vertices occupied by carbon: chosen by their distance pattern in the ideal cage */
  carbons?: 'trans' | 'adjacent' | 'meta';
  /** number of H bridging edges (main-group) */
  bridges?: number;
  /** where the known shape is described */
  source: string;
}

export interface Count {
  n: number;
  metals: boolean;
  /** contributions to the total number of valence electrons */
  parts: { what: 'vertex' | 'h' | 'co' | 'inner' | 'charge'; el?: string; k: number; each: number }[];
  total: number;
  /** electrons outside the cage: 2 per main-group vertex, 12 per metal */
  outside: number;
  skeletal: number;
  pairs: number;
  /** the same number from the contributions of the vertex fragments (Albright, chapter 22) */
  check: number;
}
export function count(s: Species, extraPairs = 0, extraVertices = 0): Count {
  const parts: Count['parts'] = s.vertices.map(([el, k]) => ({ what: 'vertex' as const, el, k, each: GROUP[el] }));
  const metals = isMetal(s.vertices[0][0]);
  const n = s.vertices.reduce((a, [, k]) => a + k, 0);
  if (s.h) parts.push({ what: 'h', k: s.h, each: 1 });
  if (s.co) parts.push({ what: 'co', k: s.co, each: 2 });
  if (s.inner) parts.push({ what: 'inner', el: s.inner, k: 1, each: GROUP[s.inner] });
  if (s.charge) parts.push({ what: 'charge', k: 1, each: -s.charge });
  const per = metals ? 12 : 2;
  const base = parts.reduce((a, p) => a + p.k * p.each, 0);
  const inner = s.inner ? GROUP[s.inner] : 0;
  const sum = s.vertices.reduce((a, [el, k]) => a + k * GROUP[el], 0);
  // fragments: BH gives 2, CH 3 …, further H 1 each; metals v − 12 + 2 per CO
  const check = (metals ? sum - 12 * n + 2 * (s.co ?? 0) + s.h + inner - s.charge : sum - n + (s.h - n) - s.charge) / 2;
  // vertices are added or removed with their outside electrons: the number of skeletal electrons stays the same
  const total = base + 2 * extraPairs + per * extraVertices;
  const m = n + extraVertices;
  return { n: m, metals, parts, total, outside: per * m, skeletal: total - per * m, pairs: (total - per * m) / 2, check: check + extraPairs };
}

export const CLASSES = ['closo', 'nido', 'arachno', 'hypho', 'klado'] as const;
export type Cls = (typeof CLASSES)[number] | 'capped' | 'none';
export interface Prediction { cls: Cls; N: number; missing: number; caps: number }
/** n vertices, p skeletal pairs → parent polyhedron and class */
export function classify(n: number, p: number): Prediction {
  const N = p - 1;
  if (!Number.isInteger(p) || N < 5 || N > 12) return { cls: 'none', N, missing: 0, caps: 0 };
  const m = N - n;
  if (m > 4 || m < -2) return { cls: 'none', N, missing: 0, caps: 0 };
  return m < 0 ? { cls: 'capped', N, missing: 0, caps: -m } : { cls: CLASSES[m], N, missing: m, caps: 0 };
}
/** one skeleton with this count */
export const predicted = (p: Prediction): Skeleton | null => (p.cls === 'none' ? null : skeleton(p.N, vacancies(p.N, p.missing), p.caps));
/** metal–metal bonds that give every metal 18 electrons (Crabtree eq. 13.7) */
export const eanBonds = (n: number, total: number) => (18 * n - total) / 2;

/** the known skeleton of a species, in units of the edge length */
export function knownSkeleton(s: Species): Skeleton {
  if (s.known === 'prism') return prism();
  if (s.known === 'tetrahedron') return skeleton(5, vacancies(5, 1));
  if (s.known === 'butterfly') return skeleton(6, vacancies(6, 2));
  return skeleton(s.known.N, vacancies(s.known.N, s.known.missing ?? 0), s.known.caps ?? 0);
}

/* ---------- atoms to draw ---------- */
export interface DrawnAtom { el: string; at: V3 }
export interface Model {
  /** cluster atoms first */
  atoms: DrawnAtom[];
  n: number;
  /** edges of the skeleton (cluster atoms) and bonds to other atoms */
  edges: Edge[];
  bonds: Edge[];
  faces: [number, number, number][];
  holes: { at: V3; to: number[] }[];
  measured: boolean;
  /** deviation of the measured skeleton from the ideal one with equal edges (Å, root mean square); null: graphs differ */
  rmsd: number | null;
}
/** drawing lengths of computed models (Å): typical values, only for the picture */
export const DRAW = { BB: 1.77, BH: 1.19, MM: 2.8, MC: 1.9, CO: 1.14 };
/** contacts counted as edges: boron up to 2.05 Å, metals up to 3.2 Å */
export const CONTACT = { B: 2.05, M: 3.2 };

export function parseXyz(id: string): DrawnAtom[] {
  return STRUCTURES[id].split('; ').map((r) => { const [el, x, y, z] = r.split(' '); return { el, at: [Number(x), Number(y), Number(z)] as V3 }; });
}
/** short contacts between the first n atoms */
export function contacts(atoms: DrawnAtom[], n: number): Edge[] {
  const cut = isMetal(atoms[0].el) ? CONTACT.M : CONTACT.B;
  const out: Edge[] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (dist(atoms[i].at, atoms[j].at) < cut) out.push([i, j]);
  return out;
}
/** triangles of a graph whose plane has all other vertices on one side */
function outerTriangles(p: V3[], edges: Edge[]): [number, number, number][] {
  const s = new Set(edges.map(([a, b]) => `${a}-${b}`));
  const has = (a: number, b: number) => s.has(`${Math.min(a, b)}-${Math.max(a, b)}`);
  const out: [number, number, number][] = [];
  const c = centre(p);
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) for (let k = j + 1; k < p.length; k++) {
    if (!has(i, j) || !has(j, k) || !has(i, k)) continue;
    const n = cross(sub(p[j], p[i]), sub(p[k], p[i]));
    const o = Math.sign(dot(n, sub(p[i], c))) || 1;
    if (p.every((q, m) => m === i || m === j || m === k || o * dot(n, sub(q, p[i])) < 0.35 * len(n))) out.push(o > 0 ? [i, j, k] : [i, k, j]);
  }
  return out;
}

/** hydrogens of a cage of BH and CH vertices: one outward on each vertex, the others on edges of the open face */
function hydrogens(sk: Skeleton, pts: V3[], els: string[], bridges: number, unitLen: number): DrawnAtom[] {
  // outward: away from the centre of the parent; the tetrahedron has its own centre
  const c: V3 = sk.parent === 5 ? centre(pts) : [0, 0, 0];
  const out: DrawnAtom[] = pts.map((p) => ({ el: 'H', at: add(p, unit(sub(p, c)), DRAW.BH) }));
  if (!bridges || !sk.holes.length) return out;
  const open = new Set(sk.holes.flatMap((h) => h.to));
  const d = degrees(pts.length, sk.edges);
  // edges of the open face: they lie in one triangle only
  const rim = sk.edges.filter(([a, b]) => open.has(a) && open.has(b) && sk.faces.filter((f) => f.includes(a) && f.includes(b)).length === 1 && els[a] === 'B' && els[b] === 'B');
  // bridges go first to edges at the vertices with fewest neighbours
  rim.sort((x, y) => Math.min(d[x[0]], d[x[1]]) - Math.min(d[y[0]], d[y[1]]) || x[0] - y[0] || x[1] - y[1]);
  for (const [a, b] of rim.slice(0, bridges)) {
    const m = centre([pts[a], pts[b]]);
    const f = sk.faces.find((g) => g.includes(a) && g.includes(b))!;
    const third = pts[f.find((v) => v !== a && v !== b)!];
    // continue away from the triangle, bent a little towards the hole
    const w = unit(sub(m, third));
    const hole = sk.holes[0].at;
    const dir = unit(add(w, unit(sub([hole[0] * unitLen, hole[1] * unitLen, hole[2] * unitLen], m)), 0.35));
    out.push({ el: 'H', at: add(m, dir, 0.95) });
  }
  return out;
}

/** model of a species at its own electron count */
export function model(s: Species): Model {
  const n = s.vertices.reduce((a, [, k]) => a + k, 0);
  const ideal = knownSkeleton(s);
  if (s.xyz) {
    const atoms = parseXyz(s.xyz);
    const edges = contacts(atoms, n);
    const fit = match(ideal, atoms.slice(0, n).map((a) => a.at), edges);
    const pts = atoms.slice(0, n).map((a) => a.at);
    // B10H14: the 1948 paper gives boron only; hydrogens are placed on the fitted cage
    if (!isMetal(atoms[0].el) && atoms.length === n && fit) {
      const m = mappings(n, ideal.edges, edges).map((q) => ({ q, f: superpose(ideal.pts, q.map((j) => pts[j])) })).sort((a, b) => a.f.rmsd - b.f.rmsd)[0];
      const k = dist(m.f.move([1, 0, 0]), m.f.move([0, 0, 0]));
      const o = m.f.move([0, 0, 0]);
      const own: Skeleton = { ...ideal, pts: m.q.map((j) => sub(pts[j], o)), holes: ideal.holes.map((h) => ({ ...h, at: ((v) => [v[0] / k, v[1] / k, v[2] / k] as V3)(sub(m.f.move(h.at), o)) })) };
      for (const h of hydrogens(own, own.pts, own.pts.map(() => 'B'), s.bridges ?? 0, k)) atoms.push({ el: h.el, at: add(h.at, o) });
    }
    return { atoms, n, edges, bonds: bonds(atoms, n), faces: outerTriangles(pts, edges), holes: fit ? holesOf(ideal, fit, pts) : [], measured: true, rmsd: fit ? fit.rmsd : null };
  }
  return build(ideal, s);
}
const holesOf = (sk: Skeleton, f: Fit, pts: V3[]) => sk.holes.map((h) => {
  const at = f.move(h.at);
  const to = h.to.map((v) => { const p = f.move(sk.pts[v]); return pts.map((q, i) => ({ i, d: dist(p, q) })).sort((a, b) => a.d - b.d)[0].i; });
  return { at, to: [...new Set(to)] };
});
/** bonds between cluster atoms and the others, and C–O; hydrogen and CO may bridge */
function bonds(atoms: DrawnAtom[], n: number): Edge[] {
  const out: Edge[] = [];
  for (let i = 0; i < atoms.length; i++) for (let j = Math.max(i + 1, n); j < atoms.length; j++) {
    const [a, b] = [atoms[i], atoms[j]];
    const d = dist(a.at, b.at);
    const m = isMetal(a.el);
    const lim = b.el === 'O' ? (a.el === 'C' && i >= n ? 1.4 : 0) : b.el === 'C' ? (m ? 2.45 : 0) : b.el === 'H' && i < n ? (m ? 2.05 : 1.55) : 0;
    if (d < lim) out.push([i, j]);
  }
  return out;
}

/** carbon positions in the ideal cage */
export function carbonSites(sk: Skeleton, how: Species['carbons'], bridges = 0): number[] {
  if (!how) return [];
  const nb = nbrs(sk.pts.length, sk.edges);
  const d = nb.map((x) => x.length);
  const open = new Set(sk.holes.flatMap((h) => h.to));
  const pairs: Edge[] = [];
  for (let i = 0; i < sk.pts.length; i++) for (let j = i + 1; j < sk.pts.length; j++) {
    if (bridges && !(open.has(i) && open.has(j))) continue;
    const near = nb[i].includes(j);
    if (how === 'adjacent' ? near : !near) pairs.push([i, j]);
  }
  // carbon prefers vertices with few neighbours (Albright, section 22.3)
  pairs.sort((x, y) => d[x[0]] + d[x[1]] - d[y[0]] - d[y[1]] || (how === 'trans' ? dist(sk.pts[y[0]], sk.pts[y[1]]) - dist(sk.pts[x[0]], sk.pts[x[1]]) : 0));
  return [...pairs[0]];
}

/** computed model of a skeleton: with the ligands of a species, or bare BH vertices / metal atoms */
export function build(sk: Skeleton, s: Species, own = true): Model {
  const metals = isMetal(s.vertices[0][0]);
  const L = metals ? DRAW.MM : DRAW.BB;
  const up = (p: V3): V3 => [p[0] * L, p[1] * L, p[2] * L];
  const pts = sk.pts.map(up);
  const n = pts.length;
  let els = pts.map(() => (metals ? s.vertices[0][0] : 'B'));
  if (own && !metals) {
    const c = carbonSites(sk, s.carbons, s.bridges);
    els = pts.map((_, i) => (c.includes(i) ? 'C' : 'B'));
  }
  const atoms: DrawnAtom[] = pts.map((at, i) => ({ el: els[i], at }));
  if (!metals) {
    const hs = hydrogens(sk, pts, els, own ? s.bridges ?? 0 : 0, L);
    const cl = own && s.id === 'b4cl4';
    hs.forEach((h, i) => atoms.push(cl ? { el: 'Cl', at: add(pts[i], unit(sub(pts[i], centre(pts))), 1.7) } : h));
  } else if (own && s.co) {
    const c = centre(pts);
    if (s.inner) atoms.push({ el: s.inner, at: c });
    atoms.push(...carbonyls(pts, s.co, c));
    // hydride: on the edges between the vertices with most neighbours (only a picture)
    const d = degrees(n, sk.edges);
    const e = [...sk.edges].sort((x, y) => d[y[0]] + d[y[1]] - d[x[0]] - d[x[1]]);
    for (let i = 0; i < s.h; i++) { const m = centre([pts[e[i][0]], pts[e[i][1]]]); atoms.push({ el: 'H', at: add(m, unit(sub(m, c)), 1.1) }); }
  }
  const b: Edge[] = metals ? bonds(atoms, n) : atoms.slice(n).flatMap((h, i): Edge[] => (i < n ? [[i, n + i]] : pts.map((p, k) => ({ k, d: dist(p, h.at) })).sort((x, y) => x.d - y.d).slice(0, 2).map((x): Edge => [x.k, n + i])));
  return { atoms, n, edges: sk.edges, bonds: b, faces: sk.faces, holes: sk.holes.map((h) => ({ at: up(h.at), to: h.to })), measured: false, rmsd: 0 };
}
/** terminal carbonyls spread over the metals (as evenly as possible) and pushed apart; only a picture */
function carbonyls(pts: V3[], co: number, c: V3): DrawnAtom[] {
  const nb = pts.map((p) => pts.filter((q) => q !== p && dist(p, q) < CONTACT.M).length);
  // metals with fewer neighbours take the additional ligands
  const order = pts.map((_, i) => i).sort((a, b) => nb[a] - nb[b] || a - b);
  const host = Array.from({ length: co }, (_, i) => order[i % pts.length]);
  const seen = new Array<number>(pts.length).fill(0);
  let u = host.map((h): V3 => {
    const o = unit(sub(pts[h], c));
    const a = unit(cross(o, Math.abs(o[2]) < 0.8 ? [0, 0, 1] : [1, 0, 0]));
    const t = (seen[h]++ * 2.4) + h;
    return unit(add(add(o, a, 0.8 * Math.cos(t)), cross(o, a), 0.8 * Math.sin(t)));
  });
  const R = DRAW.MC + DRAW.CO;
  for (let it = 0; it < 1500; it++) {
    const at = u.map((v, i) => add(pts[host[i]], v, R));
    u = u.map((v, i) => {
      let f: V3 = [0, 0, 0];
      at.forEach((q, j) => { if (j !== i) { const d = sub(at[i], q); f = add(f, d, 1 / len(d) ** 4); } });
      pts.forEach((q, j) => { if (j !== host[i]) { const d = sub(at[i], q); f = add(f, d, 2.5 / len(d) ** 4); } });
      return unit(add(v, f, 1.2));
    });
  }
  return u.flatMap((v, i) => [{ el: 'C', at: add(pts[host[i]], v, DRAW.MC) }, { el: 'O', at: add(pts[host[i]], v, R) }]);
}

/** extended Hückel orbital energies (eV) of a main-group cage; the zero of the picture is arbitrary */
export const cageLevels = (atoms: DrawnAtom[]): number[] => solve(atoms.map((a) => ({ el: a.el, at: a.at })), VALENCE).mos.map((m) => m.E);

/* ---------- state of the page ---------- */
export interface ClusterData { mode: 'main' | 'metal'; species: (Species & { note: string })[] }
export interface State {
  s: ClusterData['species'][number];
  c: Count;
  pred: Prediction;
  /** electron count of the unchanged species: shape = known structure */
  own: boolean;
  /** does the known skeleton have the graph of the predicted one? null: changed species or no prediction */
  agrees: boolean | null;
  ean: number;
}
export const sameGraph = (a: Skeleton, b: Skeleton) => a.pts.length === b.pts.length && mappings(a.pts.length, a.edges, b.edges, 1).length > 0;
export function state(d: ClusterData, id: string, de: number, dv: number): State {
  const s = d.species.find((x) => x.id === id) ?? d.species[0];
  const c = count(s, de, dv);
  const pred = classify(c.n, c.pairs);
  const own = de === 0 && dv === 0;
  const sk = own ? predicted(pred) : null;
  return { s, c, pred, own, agrees: sk ? sameGraph(sk, knownSkeleton(s)) : null, ean: eanBonds(c.n, c.total) };
}
/** can this change be drawn? */
export const allowed = (d: ClusterData, id: string, de: number, dv: number) => (de === 0 && dv === 0) || (() => { const x = state(d, id, de, dv); return x.pred.cls !== 'none' && x.pred.missing <= 3 && x.c.n >= 3; })();
/** species of the list with the same numbers of vertices and pairs whose shape follows the rule */
export const twin = (d: ClusterData, x: State) => d.species.find((y) => { const z = state(d, y.id, 0, 0); return z.c.n === x.c.n && z.c.pairs === x.c.pairs && z.agrees; });

const digits = '₀₁₂₃₄₅₆₇₈₉';
/** element numbers and charge read back from the formula with Unicode sub- and superscripts */
export function readFormula(f: string): { el: Record<string, number>; charge: number } {
  const el: Record<string, number> = {};
  const sup = f.match(/([⁰¹²³⁴⁵⁶⁷⁸⁹]*)([⁺⁻])$/);
  const charge = sup ? (sup[1] ? '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(sup[1]) : 1) * (sup[2] === '⁺' ? 1 : -1) : 0;
  const n = (t: string) => (t ? Number([...t].map((x) => digits.indexOf(x)).join('')) : 1);
  const read = (t: string, k: number) => { for (const m of t.matchAll(/([A-Z][a-z]?)([₀-₉]*)/g)) el[m[1]] = (el[m[1]] ?? 0) + k * n(m[2]); };
  const body = f.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻[\]]/g, '');
  read(body.replace(/\(([^)]*)\)([₀-₉]*)/g, (_, t: string, k: string) => { read(t, n(k)); return ''; }), 1);
  return { el, charge };
}
/** occupied orbitals of the drawn atoms: the count takes Cl like H, its three lone pairs come on top */
export const occupied = (c: Count, atoms: DrawnAtom[]) => c.total / 2 + 3 * atoms.filter((a) => a.el === 'Cl').length;
