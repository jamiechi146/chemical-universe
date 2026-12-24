// Coordination compounds (pure functions), used by the four "coord-" modes of the visualization type "molecule-3d":
//   polyhedra  vertex directions of the usual coordination polyhedra, CN 2-9. The symmetry fixes the kind of
//              polyhedron; what it leaves free is set so that the repulsion sum 1/r^6 of the donor atoms is least
//   isomers    placements of ligands on the vertices, compared by trying every rotation of the polyhedron
//   handedness of two skew lines (chelate rings: delta / lambda; en ring: N-N and C-C lines) from coordinates
//   chelate    five-membered ring M-N-C-C-N of given torsion angle; lel / ob from the direction of the C-C bond
import { apply, cross, det, dot, findMatrices, norm, unit, type Mat, type SymAtom, type Vec } from './symmetry.ts';
import { energy } from './vsepr.ts';

const D = Math.PI / 180;
export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const times = (a: Vec, s: number): Vec => [a[0] * s, a[1] * s, a[2] * s];
export const angleOf = (a: Vec, b: Vec) => Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b))))) / D;

/* ---------- polyhedra ---------- */
const dir = (th: number, ph: number): Vec => [Math.sin(th * D) * Math.cos(ph * D), Math.sin(th * D) * Math.sin(ph * D), Math.cos(th * D)];
const ring = (n: number, th: number, ph0 = 0): Vec[] => Array.from({ length: n }, (_, i) => dir(th, ph0 + (360 * i) / n));
const UP: Vec = [0, 0, 1];
const DOWN: Vec = [0, 0, -1];

export const SHAPES = ['line', 'triangle', 'tetrahedron', 'square', 'tbp', 'spy', 'octahedron', 'prism', 'pbp', 'coct', 'ctp', 'sap', 'dodecahedron', 'cube', 'ttp', 'csap'] as const;
export type Shape = (typeof SHAPES)[number];
interface ShapeDef { cn: number; group: string; start: number[]; make: (p: number[]) => Vec[] }
const DEF: Record<Shape, ShapeDef> = {
  line: { cn: 2, group: 'D∞h', start: [], make: () => [UP, DOWN] },
  triangle: { cn: 3, group: 'D3h', start: [], make: () => ring(3, 90, 90) },
  tetrahedron: { cn: 4, group: 'Td', start: [], make: () => [UP, ...ring(3, Math.acos(-1 / 3) / D)] },
  square: { cn: 4, group: 'D4h', start: [], make: () => ring(4, 90) },
  tbp: { cn: 5, group: 'D3h', start: [], make: () => [UP, DOWN, ...ring(3, 90)] },
  spy: { cn: 5, group: 'C4v', start: [104], make: ([a]) => [UP, ...ring(4, a)] },
  octahedron: { cn: 6, group: 'Oh', start: [], make: () => [UP, DOWN, ...ring(4, 90)] },
  prism: { cn: 6, group: 'D3h', start: [50], make: ([a]) => [...ring(3, a), ...ring(3, 180 - a)] },
  pbp: { cn: 7, group: 'D5h', start: [], make: () => [UP, DOWN, ...ring(5, 90)] },
  coct: { cn: 7, group: 'C3v', start: [75, 130], make: ([a, b]) => [UP, ...ring(3, a), ...ring(3, b, 60)] },
  ctp: { cn: 7, group: 'C2v', start: [79, 48, 145], make: ([a, f, b]) => [UP, dir(a, f), dir(a, 180 - f), dir(a, 180 + f), dir(a, -f), dir(b, 0), dir(b, 180)] },
  sap: { cn: 8, group: 'D4d', start: [57], make: ([a]) => [...ring(4, a), ...ring(4, 180 - a, 45)] },
  dodecahedron: { cn: 8, group: 'D2d', start: [37, 70], make: ([a, b]) => [dir(a, 0), dir(a, 180), dir(180 - b, 0), dir(180 - b, 180), dir(180 - a, 90), dir(180 - a, 270), dir(b, 90), dir(b, 270)] },
  cube: { cn: 8, group: 'Oh', start: [], make: () => [1, -1].flatMap((x) => [1, -1].flatMap((y) => [1, -1].map((z) => unit([x, y, z])))) },
  ttp: { cn: 9, group: 'D3h', start: [45], make: ([a]) => [...ring(3, a), ...ring(3, 180 - a), ...ring(3, 90, 60)] },
  csap: { cn: 9, group: 'C4v', start: [70, 127], make: ([a, b]) => [UP, ...ring(4, a), ...ring(4, b, 45)] },
};
export const groupOf = (s: Shape) => DEF[s].group;
export const cnOf = (s: Shape) => DEF[s].cn;
export const shapesFor = (cn: number): Shape[] => SHAPES.filter((s) => DEF[s].cn === cn);
/** repulsion sum of equal points on the unit sphere */
export const repulsion = (v: Vec[]) => energy(v, v.map(() => 1));

const cache = new Map<Shape, Vec[]>();
/** unit vectors to the vertices: pattern search over the free angles */
export function vertices(s: Shape): Vec[] {
  const old = cache.get(s);
  if (old) return old;
  const { start, make } = DEF[s];
  let p = [...start];
  let e = repulsion(make(p));
  for (let h = 4; h > 1e-8 && p.length; ) {
    let better = false;
    for (let i = 0; i < p.length; i++) for (const d of [h, -h]) {
      const q = p.map((x, k) => (k === i ? x + d : x));
      const f = repulsion(make(q));
      if (f < e - 1e-15) { p = q; e = f; better = true; }
    }
    if (!better) h /= 2;
  }
  const v = make(p);
  cache.set(s, v);
  return v;
}

/** faces of the convex hull of the vertices, each as an ordered list of indices (a flat set gives one face) */
export function faces(v: Vec[]): { n: Vec; idx: number[] }[] {
  const out: { n: Vec; idx: number[] }[] = [];
  const m = v.length;
  for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) for (let k = j + 1; k < m; k++) {
    let n = cross(sub(v[j], v[i]), sub(v[k], v[i]));
    if (norm(n) < 1e-6) continue;
    n = unit(n);
    const h = v.map((p) => dot(sub(p, v[i]), n));
    if (h.some((x) => x > 1e-5)) {
      if (h.some((x) => x < -1e-5)) continue;
      n = times(n, -1);
    }
    const idx = h.flatMap((x, a) => (Math.abs(x) < 1e-5 ? [a] : []));
    if (out.some((f) => f.idx.length === idx.length && idx.every((a) => f.idx.includes(a)))) continue;
    const c = times(idx.reduce((s, a) => add(s, v[a]), [0, 0, 0] as Vec), 1 / idx.length);
    const e1 = unit(sub(v[idx[0]], c));
    const e2 = cross(n, e1);
    const az = (a: number) => Math.atan2(dot(sub(v[a], c), e2), dot(sub(v[a], c), e1));
    out.push({ n, idx: [...idx].sort((a, b) => az(a) - az(b)) });
  }
  return out;
}
export function edges(v: Vec[]): [number, number][] {
  const seen = new Set<string>();
  for (const f of faces(v)) f.idx.forEach((a, i) => { const b = f.idx[(i + 1) % f.idx.length]; seen.add(a < b ? `${a},${b}` : `${b},${a}`); });
  return [...seen].map((s) => s.split(',').map(Number) as [number, number]);
}

/* ---------- small ligands, built outwards from the donor atom ---------- */
export interface Frag { atoms: { el: string; p: Vec }[]; bonds: [number, number, number][] }
const perp = (u: Vec, hint: Vec): Vec => {
  const h = sub(hint, times(u, dot(hint, u)));
  return norm(h) > 0.1 ? unit(h) : perp(u, Math.abs(u[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0]);
};
/** direction at `ang` degrees from the bond that comes in along u, turned by `az` round u */
const off = (u: Vec, h: Vec, ang: number, az: number): Vec => {
  const e = perp(u, h);
  const f = cross(u, e);
  const t = 180 - ang;
  return add(times(u, Math.cos(t * D)), add(times(e, Math.sin(t * D) * Math.cos(az * D)), times(f, Math.sin(t * D) * Math.sin(az * D))));
};
export const LIGANDS = ['H', 'F', 'Cl', 'Br', 'O', 'N', 'S', 'P', 'NH3', 'H2O', 'CO', 'CN', 'NO2', 'ONO', 'NO3', 'SO4'] as const;
export type LigandKind = (typeof LIGANDS)[number];
/** composition and charge of a ligand (single letters for a donor atom of a larger ligand carry no charge here) */
export const LIGAND_INFO: Record<LigandKind, { donor: string; formula: Record<string, number>; charge: number; label: string }> = {
  H: { donor: 'H', formula: { H: 1 }, charge: -1, label: 'H⁻' }, F: { donor: 'F', formula: { F: 1 }, charge: -1, label: 'F⁻' }, Cl: { donor: 'Cl', formula: { Cl: 1 }, charge: -1, label: 'Cl⁻' }, Br: { donor: 'Br', formula: { Br: 1 }, charge: -1, label: 'Br⁻' },
  O: { donor: 'O', formula: { O: 1 }, charge: -2, label: 'O' }, N: { donor: 'N', formula: { N: 1 }, charge: 0, label: 'N' }, S: { donor: 'S', formula: { S: 1 }, charge: 0, label: 'S' }, P: { donor: 'P', formula: { P: 1 }, charge: 0, label: 'P' },
  NH3: { donor: 'N', formula: { N: 1, H: 3 }, charge: 0, label: 'NH₃' }, H2O: { donor: 'O', formula: { O: 1, H: 2 }, charge: 0, label: 'H₂O' }, CO: { donor: 'C', formula: { C: 1, O: 1 }, charge: 0, label: 'CO' }, CN: { donor: 'C', formula: { C: 1, N: 1 }, charge: -1, label: 'CN⁻' },
  NO2: { donor: 'N', formula: { N: 1, O: 2 }, charge: -1, label: 'NO₂⁻' }, ONO: { donor: 'O', formula: { N: 1, O: 2 }, charge: -1, label: 'ONO⁻' }, NO3: { donor: 'O', formula: { N: 1, O: 3 }, charge: -1, label: 'NO₃⁻' }, SO4: { donor: 'O', formula: { S: 1, O: 4 }, charge: -2, label: 'SO₄²⁻' },
};
/** the ligand with its donor atom at p, bond to the metal along -u (atom 0 is the donor). Lengths in Å, schematic. */
export function ligand(kind: LigandKind, p: Vec, u: Vec, hint: Vec = [0, 0, 1]): Frag {
  const a: Frag['atoms'] = [{ el: LIGAND_INFO[kind].donor, p }];
  const b: Frag['bonds'] = [];
  const put = (el: string, from: number, d: Vec, l: number, order = 1) => { a.push({ el, p: add(a[from].p, times(d, l)) }); b.push([from, a.length - 1, order]); return a.length - 1; };
  if (kind === 'NH3') for (const az of [0, 120, 240]) put('H', 0, off(u, hint, 110, az), 1.0);
  if (kind === 'H2O') for (const az of [0, 180]) put('H', 0, off(u, hint, 125, az), 0.97);
  if (kind === 'CO') put('O', 0, u, 1.14, 3);
  if (kind === 'CN') put('N', 0, u, 1.16, 3);
  if (kind === 'NO2') for (const az of [0, 180]) put('O', 0, off(u, hint, 120, az), 1.24, 1.5);
  if (kind === 'ONO' || kind === 'NO3') {
    const d = off(u, hint, 122, 0);
    const n = put('N', 0, d, 1.3);
    const back = times(d, -1);
    const e = perp(back, u);
    const bend = (s: number): Vec => add(times(d, 0.5), times(e, (s * Math.sqrt(3)) / 2));
    put('O', n, bend(1), 1.22, kind === 'ONO' ? 2 : 1.5);
    if (kind === 'NO3') put('O', n, bend(-1), 1.22, 1.5);
  }
  if (kind === 'SO4') {
    const d = off(u, hint, 128, 0);
    const s = put('S', 0, d, 1.5);
    for (const az of [60, 180, 300]) put('O', s, off(d, u, 109.5, az), 1.46, 1.5);
  }
  return { atoms: a, bonds: b };
}

/* ---------- isomers: ligands on the vertices of a polyhedron ---------- */
export const SITES: Record<'octahedron' | 'square' | 'tetrahedron', Vec[]> = {
  octahedron: [[0, 0, 1], [1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0], [0, 0, -1]],
  square: [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0]],
  tetrahedron: DEF.tetrahedron.make([]),
};
export type SiteSet = keyof typeof SITES;
/** ligand letters: one donor 'a' or a chelate 'AA', 'ABA' whose neighbouring donors must sit on neighbouring vertices */
export interface Placement { at: string[]; links: [number, number][] }

const mapsCache = new Map<SiteSet, { m: Mat; perm: number[]; proper: boolean }[]>();
/** operations of the polyhedron: perm[i] = vertex that vertex i goes to */
export function siteMaps(s: SiteSet) {
  let out = mapsCache.get(s);
  if (!out) {
    const v = SITES[s];
    const atoms: SymAtom[] = [{ el: 'M', x: 0, y: 0, z: 0 }, ...v.map(([x, y, z]) => ({ el: 'X', x, y, z }))];
    out = findMatrices(atoms).map((m) => ({ m, proper: det(m) > 0, perm: v.map((p) => { const q = apply(m, p); return v.findIndex((w) => norm(sub(w, q)) < 1e-3); }) }));
    mapsCache.set(s, out);
  }
  return out;
}
const linkKey = (l: [number, number][]) => l.map(([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`)).sort().join(' ');
const key = (p: Placement) => `${p.at.join(',')}|${linkKey(p.links)}`;
const moved = (p: Placement, perm: number[]): Placement => {
  const at = new Array<string>(p.at.length);
  p.at.forEach((x, i) => (at[perm[i]] = x));
  return { at, links: p.links.map(([a, b]) => [perm[a], perm[b]]) };
};
export const mirrorOf = (s: SiteSet, p: Placement) => moved(p, siteMaps(s).find((o) => !o.proper)!.perm);
const canon = (s: SiteSet, p: Placement) => siteMaps(s).filter((o) => o.proper).map((o) => key(moved(p, o.perm))).sort()[0];

/** every distinct way to put the ligands on the vertices */
export function placementsOf(s: SiteSet, ligands: string[]): Placement[] {
  const v = SITES[s];
  const near = (a: number, b: number) => dot(v[a], v[b]) > -0.9;
  const seen = new Map<string, Placement>();
  const at = new Array<string>(v.length).fill('');
  const links: [number, number][] = [];
  const go = (i: number, j: number, prev: number) => {
    if (i === ligands.length) {
      const p = { at: [...at], links: links.map((l) => [...l] as [number, number]) };
      if (!seen.has(key(p))) seen.set(key(p), p);
      return;
    }
    for (let q = 0; q < v.length; q++) {
      if (at[q] || (j > 0 && !near(prev, q))) continue;
      at[q] = ligands[i][j];
      if (j > 0) links.push([prev, q]);
      if (j + 1 < ligands[i].length) go(i, j + 1, q);
      else go(i + 1, 0, -1);
      if (j > 0) links.pop();
      at[q] = '';
    }
  };
  go(0, 0, -1);
  return [...seen.values()];
}
export interface IsomerClass { canon: string; first: number; count: number; chiral: boolean; /** index of the enantiomer's class */ mirror: number }
export function isomerClasses(s: SiteSet, list: Placement[]): { cls: IsomerClass[]; of: number[] } {
  const cls: IsomerClass[] = [];
  const of = list.map((p, i) => {
    const c = canon(s, p);
    let k = cls.findIndex((x) => x.canon === c);
    if (k < 0) k = cls.push({ canon: c, first: i, count: 0, chiral: false, mirror: -1 }) - 1;
    cls[k].count++;
    return k;
  });
  for (const c of cls) {
    const m = canon(s, mirrorOf(s, list[c.first]));
    c.mirror = cls.findIndex((x) => x.canon === m);
    c.chiral = cls[c.mirror] !== c;
  }
  return { cls, of };
}
export type Relation = 'same' | 'enantiomer' | 'diastereomer';
/** compare two placements; `m` turns (or, for enantiomers, reflects) the second onto the first */
export function compare(s: SiteSet, a: Placement, b: Placement): { rel: Relation; m: Mat | null; tried: number } {
  const maps = siteMaps(s);
  const hit = (proper: boolean) => maps.find((o) => o.proper === proper && key(moved(b, o.perm)) === key(a));
  const r = hit(true);
  const tried = maps.filter((o) => o.proper).length;
  if (r) return { rel: 'same', m: r.m, tried };
  const q = hit(false);
  return q ? { rel: 'enantiomer', m: q.m, tried } : { rel: 'diastereomer', m: null, tried };
}
/** pairs of letters that stand opposite each other, e.g. aa bc bc */
export function transPairs(s: SiteSet, p: Placement): string[] {
  const v = SITES[s];
  const out: string[] = [];
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (dot(v[i], v[j]) < -0.99) out.push([p.at[i], p.at[j]].sort().join(''));
  return out.sort();
}

/* constitutional isomers: what is bound to which metal, and through which atom */
export interface Unit { metal: string; ligands: LigandKind[]; /** number of en ligands instead of single ones */ en?: number }
export interface Compound { id: string; name: string; note?: string; units: Unit[]; free: LigandKind[] }
const EN = { C: 2, H: 8, N: 2 };
export function composition(c: Compound): string {
  const n: Record<string, number> = {};
  const put = (f: Record<string, number>, k = 1) => { for (const [e, x] of Object.entries(f)) n[e] = (n[e] ?? 0) + k * x; };
  for (const u of c.units) { put({ [u.metal]: 1 }); put(EN, u.en ?? 0); u.ligands.forEach((l) => put(LIGAND_INFO[l].formula)); }
  c.free.forEach((l) => put(LIGAND_INFO[l].formula));
  return Object.entries(n).filter(([, x]) => x).sort(([a], [b]) => (a < b ? -1 : 1)).map(([e, x]) => e + x).join(' ');
}
export type Constitution = 'same' | 'linkage' | 'hydrate' | 'ionization' | 'coordination' | 'different';
/** kind of constitutional isomerism between two compounds of the same composition */
export function constitution(a: Compound, b: Compound): Constitution {
  if (composition(a) !== composition(b)) return 'different';
  const what = (l: LigandKind) => Object.entries(LIGAND_INFO[l].formula).sort().join() + LIGAND_INFO[l].charge;
  const sphere = (c: Compound, f: (l: LigandKind) => string) => c.units.map((u) => `${u.metal}:${u.en ?? 0}:${u.ligands.map(f).sort().join('/')}`).sort().join(' ; ');
  if (sphere(a, what) === sphere(b, what)) return sphere(a, (l) => l) === sphere(b, (l) => l) ? 'same' : 'linkage';
  if (a.units.length > 1) return 'coordination';
  const waters = (c: Compound) => c.units[0].ligands.filter((l) => l === 'H2O').length;
  return waters(a) !== waters(b) ? 'hydrate' : 'ionization';
}

/* ---------- handedness of two skew lines ---------- */
export interface Skew {
  /** 'D': the front line is turned clockwise from the back line (delta), 'L': counterclockwise (lambda), '0': parallel, crossing or perpendicular */
  sign: 'D' | 'L' | '0';
  /** angle between the lines, 0-90 degrees */
  angle: number;
  /** nearest points of the lines and the direction from line 2 to line 1 */
  p1: Vec; p2: Vec; axis: Vec;
}
/** lines through a1-a2 and b1-b2. The result does not depend on which of the two is called the front line */
export function skew(a1: Vec, a2: Vec, b1: Vec, b2: Vec): Skew {
  const u = unit(sub(a2, a1));
  let w = unit(sub(b2, b1));
  if (dot(u, w) < 0) w = times(w, -1);
  const c = dot(u, w);
  const r = sub(a1, b1);
  const den = 1 - c * c;
  const none = (axis: Vec): Skew => ({ sign: '0', angle: Math.acos(Math.min(1, c)) / D, p1: a1, p2: b1, axis });
  if (den < 1e-9) return none([0, 0, 1]);
  const s = (c * dot(w, r) - dot(u, r)) / den;
  const t = (dot(w, r) - c * dot(u, r)) / den;
  const p1 = add(a1, times(u, s));
  const p2 = add(b1, times(w, t));
  const gap = sub(p1, p2);
  if (norm(gap) < 1e-6 || c < 1e-6) return none([0, 0, 1]);
  // seen from line 1 (the front), a positive turn of the back direction w into u about the axis is counterclockwise
  const turn = dot(cross(w, u), gap);
  return { sign: Math.abs(turn) < 1e-9 ? '0' : turn > 0 ? 'L' : 'D', angle: Math.acos(Math.min(1, c)) / D, p1, p2, axis: unit(gap) };
}

/** chelate rings as pairs of vertices; which pairs of rings count for the descriptor, and their handedness */
export type Skip = 'shared' | 'coplanar';
export interface RingPair { i: number; j: number; skip?: Skip; skew?: Skew }
export function ringPairs(rings: [Vec, Vec][]): RingPair[] {
  const out: RingPair[] = [];
  for (let i = 0; i < rings.length; i++) for (let j = i + 1; j < rings.length; j++) {
    const [[a, b], [c, d]] = [rings[i], rings[j]];
    if ([a, b].some((p) => [c, d].some((q) => norm(sub(p, q)) < 1e-6))) { out.push({ i, j, skip: 'shared' }); continue; }
    const flat = Math.abs(dot(unit(cross(a, b)), c)) < 1e-6 && Math.abs(dot(unit(cross(a, b)), d)) < 1e-6;
    out.push(flat ? { i, j, skip: 'coplanar' } : { i, j, skew: skew(a, b, c, d) });
  }
  return out;
}

/* ---------- five-membered chelate ring ---------- */
export interface RingAtoms { D1: Vec; D2: Vec; C1: Vec; C2: Vec }
export const RING = { MD: 2.0, DC: 1.49, CC: 1.51 };
export const dihedral = (a: Vec, b: Vec, c: Vec, d: Vec): number => {
  const [u, v, w] = [sub(b, a), sub(c, b), sub(d, c)];
  const [m, n] = [cross(u, v), cross(v, w)];
  return Math.atan2(dot(cross(m, n), unit(v)), dot(m, n)) / D;
};
/** ring atoms for donors along d1 and d2 (metal at the origin), twofold axis along their bisector, torsion D-C-C-D = tau */
export function chelateRing(d1: Vec, d2: Vec, tau: number, L = RING): RingAtoms {
  const [D1, D2] = [times(unit(d1), L.MD), times(unit(d2), L.MD)];
  const u = unit(add(D1, D2));
  const t = unit(sub(D2, D1));
  const n = cross(u, t);
  const [hN, tN] = [dot(D1, u), dot(D2, t)];
  const at = (psi: number): RingAtoms => {
    const c = (L.CC / 2) * Math.cos(psi);
    const z = (L.CC / 2) * Math.sin(psi);
    const h = hN + Math.sqrt(L.DC ** 2 - (tN - c) ** 2 - z ** 2);
    const P = (s: number): Vec => add(add(times(u, h), times(t, s * c)), times(n, s * z));
    return { D1, D2, C1: P(-1), C2: P(1) };
  };
  const f = (psi: number) => { const r = at(psi); return dihedral(r.D1, r.C1, r.C2, r.D2) - tau; };
  // the torsion angle is a monotonic function of the tilt psi of the C-C bond in this range
  let [lo, hi] = [-0.8, 0.8];
  const up = f(hi) > f(lo);
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (f(m) > 0 === up) hi = m;
    else lo = m;
  }
  return at((lo + hi) / 2);
}
/** delta / lambda of a ring from its donor-donor and C-C lines ('0': planar) */
export const ringHand = (r: RingAtoms): Skew => skew(r.D1, r.D2, r.C1, r.C2);

/* octahedral complexes with chelate rings: vertices by number of SITES.octahedron */
export type Backbone = 'en' | 'ox' | 'gly';
export interface ChiralComplex { id: string; name: string; metal: string; rings: { at: [number, number]; kind: Backbone }[]; mono: { at: number; kind: LigandKind }[]; note: string; source: string }
/** the propeller with the threefold axis along [1,1,1] */
export const TRIS: [number, number][] = [[1, 4], [2, 5], [0, 3]];
export const C3: Vec = unit([1, 1, 1]);
const O6 = SITES.octahedron;
export const flip = (v: Vec): Vec => [-v[0], v[1], v[2]];
export const ringLines = (rings: [number, number][], mirror = false): [Vec, Vec][] => rings.map(([a, b]) => (mirror ? [flip(O6[a]), flip(O6[b])] : [O6[a], O6[b]]));
/** descriptor of a complex: one letter per counted pair of rings */
export const descriptor = (rings: [Vec, Vec][]): string => ringPairs(rings).filter((p) => p.skew).map((p) => p.skew!.sign).join('');
/** short form: a single letter when all pairs agree */
export const shortForm = (d: string) => (d && new Set(d).size === 1 ? d[0] : d);
/** placement of a complex for the superposition test: donors by element and ligand, rings as links */
export const placementOf = (c: ChiralComplex): Placement => {
  const at = new Array<string>(6).fill('?');
  // the two ends of en and oxalate are alike; in edta the N ends are the ones shared by several rings
  c.rings.forEach((r) => r.at.forEach((p, k) => (at[p] = r.kind === 'en' ? 'N' : r.kind === 'ox' ? 'O' : k ? 'O' : 'N')));
  c.mono.forEach((m) => (at[m.at] = m.kind));
  return { at, links: c.rings.map((r) => r.at) };
};

/* lel / ob */
export const LEL_LIMIT = 30;
export type Fold = 'lel' | 'ob';
export const foldOf = (r: RingAtoms, axis: Vec = C3): { fold: Fold; angle: number } => {
  const a = angleOf(sub(r.C2, r.C1), axis);
  const angle = Math.min(a, 180 - a);
  return { fold: angle < LEL_LIMIT ? 'lel' : 'ob', angle };
};
export const TAU = 50;
/** tris(en) with given propeller handedness and ring conformations, and its threefold axis */
export function trisEn(hand: 'D' | 'L', conf: ('d' | 'l')[]): { rings: RingAtoms[]; axis: Vec; folds: { fold: Fold; angle: number }[] } {
  const turn = descriptor(ringLines(TRIS))[0] !== hand;
  const axis = turn ? flip(C3) : C3;
  const rings = ringLines(TRIS, turn).map(([a, b], i) => {
    const r = chelateRing(a, b, TAU);
    return (ringHand(r).sign === 'D') === (conf[i] === 'd') ? r : chelateRing(a, b, -TAU);
  });
  return { rings, axis, folds: rings.map((r) => foldOf(r, axis)) };
}
const R_GAS = 8.314462618e-3;
/** shares of lel3, lel2ob, lelob2, ob3 when every ob ring costs the same energy e (kJ/mol); statistical weights 1:3:3:1 */
export function shares(e: number, T: number): number[] {
  const w = [1, 3, 3, 1].map((g, k) => g * Math.exp((-k * e) / (R_GAS * T)));
  const s = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / s);
}

/* ---------- drawing models ---------- */
export type Model = Frag;
export const L0 = 2.0;
/** append a fragment, turned by m and moved by o */
export function join(to: Model, f: Frag, m: Mat | null = null, o: Vec = [0, 0, 0]): number {
  const n = to.atoms.length;
  for (const a of f.atoms) to.atoms.push({ el: a.el, p: add(m ? apply(m, a.p) : a.p, o) });
  for (const [a, b, w] of f.bonds) to.bonds.push([a + n, b + n, w]);
  return n;
}
/** ligand on the vertex direction v of a metal that is atom `centre` of the model */
export function attach(to: Model, centre: number, kind: LigandKind, v: Vec, r = L0) {
  const n = join(to, ligand(kind, times(v, r), v));
  to.bonds.push([centre, n, 1]);
}
/** chelate backbone: en (with the given ring atoms), oxalate or one glycinate-like arm (N end first) */
export function attachRing(to: Model, centre: number, r: RingAtoms, kind: Backbone, hydrogens = false) {
  const el = kind === 'en' ? ['N', 'C', 'C', 'N'] : kind === 'ox' ? ['O', 'C', 'C', 'O'] : ['N', 'C', 'C', 'O'];
  const P = [r.D1, r.C1, r.C2, r.D2];
  // a donor shared with another ring is drawn once
  const id = P.map((p, i) => {
    const k = to.atoms.findIndex((a) => norm(sub(a.p, p)) < 1e-6);
    return k >= 0 ? k : to.atoms.push({ el: el[i], p }) - 1;
  });
  for (const e of [0, 3]) if (!to.bonds.some(([a, b]) => a === centre && b === id[e])) to.bonds.push([centre, id[e], 1]);
  for (let i = 0; i < 3; i++) to.bonds.push([id[i], id[i + 1], 1]);
  const outer = (c: Vec, a: Vec, b: Vec): Vec => unit(times(add(unit(sub(a, c)), unit(sub(b, c))), -1));
  if (kind !== 'en') for (const [i, a, b] of kind === 'ox' ? [[1, 0, 2], [2, 1, 3]] : [[2, 1, 3]]) {
    to.atoms.push({ el: 'O', p: add(P[i], times(outer(P[i], P[a], P[b]), 1.23)) });
    to.bonds.push([id[i], to.atoms.length - 1, 2]);
  }
  if (hydrogens) for (const [i, a, b, l] of [[0, -1, 1, 1.01], [1, 0, 2, 1.09], [2, 1, 3, 1.09], [3, 2, -1, 1.01]]) {
    const [A, B] = [a < 0 ? ([0, 0, 0] as Vec) : P[a], b < 0 ? ([0, 0, 0] as Vec) : P[b]];
    const w = outer(P[i], A, B);
    const n = unit(cross(sub(A, P[i]), sub(B, P[i])));
    for (const s of [1, -1]) {
      to.atoms.push({ el: 'H', p: add(P[i], times(add(times(w, 0.577), times(n, 0.816 * s)), l)) });
      to.bonds.push([id[i], to.atoms.length - 1, 1]);
    }
  }
}
/** a stereo placement as a model: monodentate ligands and en rings */
export function placementModel(f: StereoFamily, p: Placement): Model {
  const v = SITES[f.sites];
  const M: Model = { atoms: [{ el: f.metal, p: [0, 0, 0] }], bonds: [] };
  for (const [a, b] of p.links) attachRing(M, 0, chelateRing(v[a], v[b], TAU), 'en');
  p.at.forEach((x, i) => { const k = f.letters[x]; if (k !== 'en') attach(M, 0, k, v[i]); });
  return M;
}
export function unitModel(u: Unit): Model {
  const v = SITES.octahedron;
  const M: Model = { atoms: [{ el: u.metal, p: [0, 0, 0] }], bonds: [] };
  if (u.en) for (const [a, b] of TRIS) attachRing(M, 0, chelateRing(v[a], v[b], TAU), 'en');
  // the last ligand of the list goes to the bottom, so that two different ones are opposite (trans)
  u.ligands.forEach((k, i) => attach(M, 0, k, v[i]));
  return M;
}
/** ligand rings and donors of a chelate complex, `mirror` = reflected in the plane x = 0 */
export function chiralModel(c: ChiralComplex, mirror: boolean): Model {
  const M: Model = { atoms: [{ el: c.metal, p: [0, 0, 0] }], bonds: [] };
  for (const r of c.rings) attachRing(M, 0, chelateRing(O6[r.at[0]], O6[r.at[1]], r.kind === 'en' ? TAU : 0), r.kind);
  for (const m of c.mono) attach(M, 0, m.kind, O6[m.at]);
  return mirror ? { atoms: M.atoms.map((a) => ({ el: a.el, p: flip(a.p) })), bonds: M.bonds } : M;
}
/** skeleton that decides the point group when ring conformations are ignored: metal, donors, middle of each ring */
export function skeleton(c: ChiralComplex): SymAtom[] {
  const { at } = placementOf(c);
  const out: SymAtom[] = [{ el: c.metal, x: 0, y: 0, z: 0 }];
  at.forEach((el, i) => { const [x, y, z] = O6[i]; out.push({ el: `${el}*`, x, y, z }); });
  for (const r of c.rings) { const [x, y, z] = add(O6[r.at[0]], O6[r.at[1]]); out.push({ el: `ring-${r.kind}`, x, y, z }); }
  return out;
}

/* ---------- item data ---------- */
export interface PolyExample { id: string; shape: Shape; name: string; metal: string; /** one kind for all vertices, or one per vertex */ ligands: LigandKind | LigandKind[]; source: string; note?: string; /** larger ligands: only the donor atoms are drawn */ donorOnly?: boolean; /** vertices drawn at a longer distance (tetragonal elongation) */ long?: number[] }
export interface PolyData { mode: 'coord-poly'; examples: PolyExample[] }
export interface StereoFamily { type: 'stereo'; id: string; name: string; metal: string; sites: SiteSet; ligands: string[]; letters: Record<string, LigandKind | 'en'>; /** letter that decides cis / trans or fac / mer */ ct?: string; fm?: string; note: string; source: string }
export interface ListFamily { type: 'list'; id: string; name: string; compounds: Compound[]; note: string; source: string }
export interface IsoData { mode: 'coord-isomers'; families: (StereoFamily | ListFamily)[] }
export interface ChiralData { mode: 'coord-chiral'; complexes: ChiralComplex[] }
export interface ChelateData { mode: 'coord-chelate'; metal: string; /** energy difference ob3 - lel3 in kJ/mol */ gap: number; gapSource: string }
export type ComplexData = PolyData | IsoData | ChiralData | ChelateData;

/** cis / trans or fac / mer of a stereo placement */
export function geoName(f: StereoFamily, p: Placement): 'cis' | 'trans' | 'fac' | 'mer' | '' {
  const tp = transPairs(f.sites, p);
  if (f.ct) return tp.includes(f.ct + f.ct) ? 'trans' : 'cis';
  if (f.fm) return tp.includes(f.fm + f.fm) ? 'mer' : 'fac';
  return '';
}
