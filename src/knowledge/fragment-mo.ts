// "fragments" mode of mo-diagram (pure functions, no DOM): a complex is built from two fragments, usually a metal
// fragment (left) and a ligand (right). Extended Hückel orbitals of both fragments and of the complex, sorted by
// symmetry; shares of the fragment orbitals in every molecular orbital, populations of the fragment orbitals.
//   level shift      H' = H + δ S|φ⟩⟨φ|S          moves one fragment orbital φ by δ, resonance integrals unchanged
//   switched off     couplings (H and S) between φ and the other fragment are set to zero
// All energies are qualitative.
//
// DATA TYPE (stable): an item gives FragmentData = { mode: 'fragments', systems: FragSystem[] }. A system is
// self-contained: coordinates as a function of the geometry controls, symmetry group, electrons, the fragment orbitals
// to draw, the interactions to report. Nothing here is specific to one item; add systems in item data files.
import { aos, hamiltonian, overlaps, type Ao, type Atom, type Shell, type V3 } from './eht.ts';
import { aoMatrix, GROUPS, operations as symOperations } from './symmetry-mo.ts';
import { eighGeneral } from '../chem/linalg.ts';
import { COMPLEX_PAR } from './eht-metals.ts';

/* ---------- data type ---------- */
/** geometry controls: M–L distance (Å), rotation of the ligand about the M–L axis (°), torsion of two halves (°),
 *  bending angle (°), distance inside the ligand (Å), 0 = side-on … 90 = end-on (°) */
export type GeoId = 'd' | 'rot' | 'twist' | 'bend' | 'inner' | 'tilt';
export const GEO_IDS: GeoId[] = ['d', 'rot', 'twist', 'bend', 'inner', 'tilt'];
export type Geo = Record<GeoId, number>;
/** [minimum, maximum, start value, step] */
export type Range4 = [number, number, number, number];
export type FragGroup = 'C1' | 'Cs' | 'C2' | 'C3' | 'C4' | 'C5' | 'C2v' | 'C3v' | 'C4v' | 'C5v' | 'D2' | 'D3' | 'D4' | 'D5' | 'D4h' | 'D5h' | 'D5d' | 'Oh';

export interface FoSpec {
  /** short label drawn in the diagram, unique in the system, e.g. "2π*", "d(xz)" */
  id: string;
  side: 0 | 1;
  /** irreducible representation in `fragGroup` and number (from 1, all valence orbitals of the fragment counted) */
  irrep: string;
  n: number;
  /** checked: the orbital has at least `min` of its population on functions with this l (and these m, order of
   *  L_LABELS in eht.ts) of the elements `el` */
  is: { el: string[]; l: number; m?: number[]; min: number };
}
export interface LinkSpec {
  /** 'sigma' donation to the metal, 'back' back-donation to the ligand, 'pidon' π donation to the metal,
   *  'cov' covalent bond between two half-filled orbitals */
  kind: 'sigma' | 'back' | 'pidon' | 'cov';
  /** ids of the fragment orbitals (one side) whose population tells how far the interaction goes; these are the
   *  orbitals that the control "interaction" switches off */
  fo: string[];
}
export interface ShiftSpec { kind: 'acceptor' | 'donor' | 'metal'; fo: string[]; range: Range4 }
export interface FragSystem {
  id: string;
  /** name of the complex and of the two fragments */
  name: string;
  cols: [string, string];
  /** coordinates in Å: the first `split` atoms are the left fragment; sticks = index pairs. z is drawn upwards. */
  geo: (g: Geo) => { atoms: Atom[]; split: number; sticks: [number, number][] };
  controls: Partial<Record<GeoId, Range4>>;
  /** the two fragments are halves of a dimer: the control d is the metal–metal distance */
  dimer?: boolean;
  /** an orbital counts as bonding / antibonding above this overlap population (default 0.03) */
  weak?: number;
  /** textbook character (1, 0, −1) of orbitals for which the small overlap population would mislead */
  character?: Record<string, 1 | 0 | -1>;
  /** where the start geometry comes from */
  geometry: string;
  /** symmetry kept over the whole range of the controls. Principal axis z; Cnv: xz is a mirror plane; Dn: x is a C2
   *  axis; Cs: mirror plane xz */
  group: FragGroup;
  /** symmetry of the separate fragments, if `group` exchanges them (default: `group`) */
  fragGroup?: FragGroup;
  /** valence electrons of the left and right fragment, and how they were counted */
  electrons: [number, number];
  counting: string;
  /** control: electrons added to the left fragment, [min, max] */
  dn?: [number, number];
  /** from high to low; of equal levels of a free metal, the later one is filled first */
  fo: FoSpec[];
  links: LinkSpec[];
  shifts?: ShiftSpec[];
  /** bonds inside a fragment (atom indices) whose overlap population is compared with that in the free fragment */
  bonds?: { a: number; b: number; label: string }[];
  /** energy gap to report: between the molecular orbitals with the largest share of two fragment orbitals */
  gap?: { label: string; lower: string; upper: string };
  /** report the sum of orbital energies relative to the start geometry */
  energy?: boolean;
  /** molecular orbitals are drawn if the fragment orbitals in `fo` make up at least this share (default 0.5) */
  minShare?: number;
  /** molecular orbitals above this energy (eV) are not drawn (default 0) */
  top?: number;
  /** orbital shown first: "2t2g" (complex) or "L:id" / "R:id" (fragment orbital) */
  first: string;
  /** direction of view and distance (optional) */
  view?: { dir: V3; dist: number };
  /** textbook order of frontier orbitals at the start geometry, checked. `homo` / `lumo` are ids of the complex;
   *  `order` lists ids from low to high. A known deviation is stated instead of hidden. */
  expect: { homo?: string; lumo?: string; order?: string[]; source: string; deviation?: string };
  /** what this system shows (Chinese, shown in the conclusion) */
  note: string;
  /** observed occupation of open-shell complexes (id of the molecular orbital -> electrons), used while dn = 0; the
   *  other electrons fill the remaining levels from below */
  config?: Record<string, number>;
  /** extra Chinese sentence for the conclusion that depends on the state (bond order, δ overlap, ...) */
  report?: (r: FragResult, g: Geo) => string;
}
export interface FragmentData {
  mode: 'fragments';
  systems: FragSystem[];
  /** extra or replaced extended Hückel parameters */
  par?: Record<string, Shell[]>;
}

/* ---------- symmetry ---------- */
type M3 = number[][];
const rotZ = (deg: number): M3 => { const a = (deg * Math.PI) / 180; return [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]]; };
const dg = (x: number, y: number, z: number): M3 => [[x, 0, 0], [0, y, 0], [0, 0, z]];
const neg = (m: M3): M3 => m.map((r) => r.map((x) => -x));
const flipZ = (m: M3): M3 => [m[0], m[1], m[2].map((x) => -x)];
type Rep = { name: string; dim: number; chi: (m: M3) => number };

/** in-plane part of an operation: rotation by φ, or reflection in the line at angle φ */
const plane = (m: M3): { mirror: boolean; phi: number } => {
  const a = Math.atan2(m[1][0], m[0][0]);
  return m[0][0] * m[1][1] - m[0][1] * m[1][0] > 0 ? { mirror: false, phi: a } : { mirror: true, phi: a / 2 };
};
/** representations of Cn, Cnv and Dn from their formulas; `two` = has mirror planes or C2' axes */
function axial(n: number, two: boolean): Rep[] {
  const r = (name: string, dim: number, rot: (p: number) => number, mir: (p: number) => number): Rep => ({ name, dim, chi: (m) => { const q = plane(m); return Math.round((q.mirror ? mir(q.phi) : rot(q.phi)) * 1e9) / 1e9; } });
  const one = () => 1;
  const out: Rep[] = two ? [r('a1', 1, one, one), r('a2', 1, one, () => -1)] : [r('a', 1, one, one)];
  if (n % 2 === 0) {
    const b = (p: number) => Math.cos((n * p) / 2);
    if (two) out.push(r('b1', 1, b, (p) => Math.cos(n * p)), r('b2', 1, b, (p) => -Math.cos(n * p)));
    else out.push(r('b', 1, b, one));
  }
  const k = Math.ceil(n / 2) - 1;
  for (let i = 1; i <= k; i++) out.push(r(k > 1 ? `e${i}` : 'e', 2, (p) => 2 * Math.cos(i * p), () => 0));
  return out;
}
const times = (reps: Rep[], base: (m: M3) => M3, improper: (m: M3) => boolean, tag: [string, string]): Rep[] =>
  [1, -1].flatMap((s, q) => reps.map((r) => ({ name: r.name + tag[q], dim: r.dim, chi: (m: M3) => (improper(m) ? s * r.chi(base(m)) : r.chi(m)) })));
const det = (m: M3) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);

const C2X = dg(1, -1, -1);
const SXZ = dg(1, -1, 1);
const INV = dg(-1, -1, -1);
const DEF: Record<FragGroup, () => { gens: M3[]; reps: Rep[] }> = {
  C1: () => ({ gens: [], reps: [{ name: 'a', dim: 1, chi: () => 1 }] }),
  Cs: () => ({ gens: [SXZ], reps: [{ name: "a'", dim: 1, chi: () => 1 }, { name: "a''", dim: 1, chi: (m) => (m[1][1] > 0 ? 1 : -1) }] }),
  C2: () => ({ gens: [rotZ(180)], reps: axial(2, false) }),
  C3: () => ({ gens: [rotZ(120)], reps: axial(3, false) }),
  C4: () => ({ gens: [rotZ(90)], reps: axial(4, false) }),
  C5: () => ({ gens: [rotZ(72)], reps: axial(5, false) }),
  C2v: () => ({ gens: [rotZ(180), SXZ], reps: axial(2, true) }),
  C3v: () => ({ gens: [rotZ(120), SXZ], reps: axial(3, true) }),
  C4v: () => ({ gens: [rotZ(90), SXZ], reps: axial(4, true) }),
  C5v: () => ({ gens: [rotZ(72), SXZ], reps: axial(5, true) }),
  // D2 in Mulliken's convention: a, b1 (z), b2 (y), b3 (x)
  D2: () => ({ gens: [rotZ(180), C2X], reps: ([['a', () => 1], ['b1', (m: M3) => m[2][2]], ['b2', (m: M3) => m[1][1]], ['b3', (m: M3) => m[0][0]]] as [string, (m: M3) => number][]).map(([name, chi]) => ({ name, dim: 1, chi })) }),
  D3: () => ({ gens: [rotZ(120), C2X], reps: axial(3, true) }),
  D4: () => ({ gens: [rotZ(90), C2X], reps: axial(4, true) }),
  D5: () => ({ gens: [rotZ(72), C2X], reps: axial(5, true) }),
  D4h: () => ({ gens: [rotZ(90), C2X, INV], reps: times(axial(4, true), neg, (m) => det(m) < 0, ['g', 'u']) }),
  D5d: () => ({ gens: [rotZ(72), C2X, INV], reps: times(axial(5, true), neg, (m) => det(m) < 0, ['g', 'u']) }),
  D5h: () => ({ gens: [rotZ(72), C2X, dg(1, 1, -1)], reps: times(axial(5, true), flipZ, (m) => det(m) < 0, ["'", "''"]) }),
  Oh: () => ({ gens: [], reps: GROUPS.Oh.irreps.map((r) => ({ name: r.name, dim: r.dim, chi: (m: M3) => r.chi[GROUPS.Oh.cls(m)] })) }),
};
const mul = (a: M3, b: M3): M3 => a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
const groups = new Map<FragGroup, { ops: M3[]; reps: Rep[] }>();
export function fragGroup(g: FragGroup): { ops: M3[]; reps: Rep[] } {
  const hit = groups.get(g);
  if (hit) return hit;
  const { gens, reps } = DEF[g]();
  let ops: M3[] = [dg(1, 1, 1)];
  if (g === 'Oh') ops = symOperations('Oh');
  else {
    const key = (m: M3) => m.flat().map((x) => Math.round(x * 1e4) + 0).join();
    const seen = new Set([key(ops[0])]);
    for (let i = 0; i < ops.length; i++) for (const b of gens) { const c = mul(ops[i], b); if (!seen.has(key(c))) { seen.add(key(c)); ops.push(c); } }
  }
  const out = { ops, reps };
  groups.set(g, out);
  return out;
}

/** orthonormal vectors that span each irreducible representation in the space of the atomic orbitals */
function blocks(atoms: Atom[], bas: Ao[], g: FragGroup): { name: string; dim: number; U: Float64Array[] }[] {
  const G = fragGroup(g);
  const n = bas.length;
  const D = G.ops.map((R) => { const m = aoMatrix(atoms, bas, R); if (!m) throw new Error(`fragments: the atoms do not have the symmetry ${g}`); return m; });
  return G.reps.map((r) => {
    const chi = G.ops.map(r.chi);
    const f = r.dim / chi.reduce((s, x) => s + x * x, 0); // also right for pairs of complex representations (e of C4)
    const U: Float64Array[] = [];
    for (let j = 0; j < n; j++) {
      const v = new Float64Array(n);
      G.ops.forEach((_, q) => { if (chi[q]) for (let i = 0; i < n; i++) v[i] += f * chi[q] * D[q][i][j]; });
      for (let pass = 0; pass < 2; pass++) for (const u of U) { let s = 0; for (let i = 0; i < n; i++) s += u[i] * v[i]; if (s) for (let i = 0; i < n; i++) v[i] -= s * u[i]; }
      const l = Math.hypot(...v);
      if (l > 1e-5) U.push(v.map((x) => x / l));
    }
    return { name: r.name, dim: r.dim, U };
  });
}

/* ---------- calculation ---------- */
export interface FragLevel { irrep: string; n: number; deg: number; E: number; mos: number[][] }
const sandwich = (U: Float64Array[], A: number[][]): number[][] => {
  const n = A.length;
  const AU = U.map((u) => { const w = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0; const r = A[i]; for (let j = 0; j < n; j++) s += r[j] * u[j]; w[i] = s; } return w; });
  return U.map((u) => AU.map((w) => { let s = 0; for (let i = 0; i < n; i++) s += u[i] * w[i]; return s; }));
};
/** turns a degenerate set so that each member has one leading atomic orbital of its own; fixes the signs */
function align(set: number[][]): number[][] {
  let left = set;
  const out: number[][] = [];
  while (left.length) {
    const n = left[0].length;
    let b = 0;
    let best = -1;
    for (let i = 0; i < n; i++) { const w = Math.hypot(...left.map((c) => c[i])); if (w > best + 1e-6) { best = w; b = i; } }
    const w = left.map((c) => c[b] / best);
    out.push(Array.from({ length: n }, (_, i) => left.reduce((s, c, q) => s + w[q] * c[i], 0)));
    // orthogonal complement of w inside the set (Householder reflection)
    const m = left.length;
    if (m === 1) break;
    const s = w[0] < 0 ? -1 : 1;
    const u = w.map((x, i) => x + (i ? 0 : s));
    const uu = u.reduce((q, x) => q + x * x, 0);
    left = Array.from({ length: m - 1 }, (_, k) => Array.from({ length: n }, (_x, i) => left.reduce((q, c, j) => q + ((j === k + 1 ? 1 : 0) - (2 * u[k + 1] * u[j]) / uu) * c[i], 0)));
  }
  return out;
}
function levelsOf(atoms: Atom[], bas: Ao[], S: number[][], H: number[][], g: FragGroup): FragLevel[] {
  const out: FragLevel[] = [];
  for (const b of blocks(atoms, bas, g)) {
    if (!b.U.length) continue;
    const r = eighGeneral(sandwich(b.U, H), sandwich(b.U, S));
    const full = r.vectors.map((v) => Array.from({ length: bas.length }, (_, i) => v.reduce((s, x, k) => s + x * b.U[k][i], 0)));
    // equal levels of one kind (the symmetry of a fragment is higher than that of the complex): one leading orbital each
    if (b.dim === 1) for (let i = 0, j = 1; i < full.length; i = j++) { while (j < full.length && r.values[j] - r.values[i] < 1e-6) j++; if (j > i + 1) full.splice(i, j - i, ...align(full.slice(i, j))); }
    for (let i = 0, n = 1; i < full.length; i += b.dim, n++) {
      if (Math.abs(r.values[i + b.dim - 1] - r.values[i]) > 1e-5) throw new Error(`fragments: ${n}${b.name} is not degenerate`);
      out.push({ irrep: b.name, n, deg: b.dim, E: r.values[i], mos: align(full.slice(i, i + b.dim)) });
    }
  }
  return out.sort((x, y) => x.E - y.E);
}

export interface Fo { spec: FoSpec; E: number; deg: number; occ: number; /** functions in the full basis */ fns: number[][]; /** electrons in this orbital set in the complex (Mulliken) */ pop: number }
export interface FragMo {
  id: string;
  irrep: string;
  deg: number;
  E: number;
  mos: number[][];
  occ: number;
  /** share of the left fragment */
  left: number;
  /** left–right overlap population of one electron: > 0 bonding, < 0 antibonding */
  op: number;
  /** 1 bonding, 0 non-bonding, −1 antibonding between the fragments */
  kind: 1 | 0 | -1;
  /** share of every drawn fragment orbital, in the order of `fo` */
  from: number[];
  drawn: boolean;
}
export interface FragState { geo?: Partial<Geo>; /** level shifts in eV, in the order of `shifts` */ shift?: number[]; /** index of the interaction that is switched off, −1 = none */ off?: number; dn?: number }
export interface FragResult {
  atoms: Atom[]; split: number; sticks: [number, number][]; bas: Ao[]; S: number[][];
  fo: Fo[]; mos: FragMo[]; electrons: number; unpaired: number;
  homo: FragMo; lumo: FragMo | null;
  /** electrons transferred in every interaction: given by a donor set or received by an acceptor set */
  moved: number[];
  /** overlap population between the fragments */
  op: number;
  /** overlap population of every bond in `bonds`, in the complex and in the free fragment */
  bonds: { label: string; now: number; free: number }[];
  gap: number;
  /** sum of orbital energies (eV) */
  Etot: number;
  /** electrons in every level (n + irrep) of the two separate fragments */
  freeOcc: [Map<string, number>, Map<string, number>];
}

export const startGeo = (s: FragSystem): Geo => Object.fromEntries(GEO_IDS.map((k) => [k, s.controls[k]?.[2] ?? 0])) as Geo;

/** fills levels from below; equal levels share electrons (Hund) */
function fill(l: { deg: number; occ: number }[], n: number): { left: number; unpaired: number } {
  let u = 0;
  for (const x of l) { x.occ = Math.min(n, 2 * x.deg); n -= x.occ; u += x.occ <= x.deg ? x.occ : 2 * x.deg - x.occ; }
  return { left: n, unpaired: u };
}

/** results per system object (two items may use the same system id) */
const caches = new WeakMap<FragSystem, Map<string, FragResult>>();
export function fragments(D: FragmentData, s: FragSystem, st: FragState): FragResult {
  const g = { ...startGeo(s), ...st.geo };
  const shift = s.shifts?.map((_, i) => st.shift?.[i] ?? 0) ?? [];
  const off = st.off ?? -1;
  const dn = st.dn ?? 0;
  const cache = caches.get(s) ?? new Map<string, FragResult>();
  caches.set(s, cache);
  const key = JSON.stringify([D.par, g, shift, off, dn]);
  const hit = cache.get(key);
  if (hit) return hit;

  const start = startGeo(s);
  const ref = GEO_IDS.some((k) => g[k] !== start[k]) ? fragments(D, s, { geo: {}, dn }) : null;
  const par = { ...COMPLEX_PAR, ...D.par };
  const { atoms, split, sticks } = s.geo(g);
  const bas = aos(atoms, par);
  const n = bas.length;
  const S = overlaps(atoms, bas);
  const H = hamiltonian(bas, S);
  const side = bas.map((a) => (a.atom < split ? 0 : 1));
  const cut = side.indexOf(1);

  /* fragments on their own */
  const fg = s.fragGroup ?? s.group;
  const free = ([0, 1] as const).map((sd) => {
    const [a, b] = sd ? [cut, n] : [0, cut];
    const at = sd ? atoms.slice(split) : atoms.slice(0, split);
    const fb = bas.slice(a, b).map((x) => ({ ...x, atom: x.atom - (sd ? split : 0) }));
    const sub = (M: number[][]) => M.slice(a, b).map((r) => r.slice(a, b));
    const L = levelsOf(at, fb, sub(S), sub(H), fg).map((l) => ({ ...l, occ: 0, mos: l.mos.map((c) => bas.map((_, i) => (i >= a && i < b ? c[i - a] : 0))) }));
    // the occupation belongs to the fragment, not to the geometry: levels that cross on the way keep their electrons
    if (ref) for (const l of L) l.occ = ref.freeOcc[sd].get(`${l.n}${l.irrep}`) ?? 0;
    else {
      // equal levels of a free metal: the one listed later in `fo` (drawn lower) is filled first
      const rank = (l: FragLevel) => s.fo.findIndex((f) => f.side === sd && f.irrep === l.irrep && f.n === l.n);
      fill([...L].sort((x, y) => (Math.abs(x.E - y.E) < 1e-3 ? rank(y) - rank(x) : x.E - y.E)), s.electrons[sd] + (sd ? 0 : dn));
    }
    return L;
  });
  const fo: Fo[] = s.fo.map((f) => {
    const l = free[f.side].find((x) => x.irrep === f.irrep && x.n === f.n);
    if (!l) throw new Error(`fragments: ${s.id} has no fragment orbital ${f.n}${f.irrep} (${f.id})`);
    return { spec: f, E: l.E, deg: l.deg, occ: l.occ, fns: l.mos, pop: 0 };
  });
  const dot = (a: number[], b: number[]) => { let q = 0; for (let i = 0; i < n; i++) q += a[i] * b[i]; return q; };
  const apply = (M: number[][], v: number[]) => M.map((r) => dot(r, v));
  /** S restricted to one fragment, times v (v belongs to that fragment) */
  const own = (v: number[], sd: number) => apply(S, v).map((x, i) => (side[i] === sd ? x : 0));

  /* level shifts and switched-off interactions */
  const S1 = S.map((r) => [...r]);
  const H1 = H.map((r) => [...r]);
  s.shifts?.forEach((sh, i) => {
    if (!shift[i]) return;
    for (const f of fo.filter((x) => sh.fo.includes(x.spec.id))) {
      f.E += shift[i];
      for (const v of f.fns) { const w = own(v, f.spec.side); for (let a = 0; a < n; a++) if (w[a]) for (let b = 0; b < n; b++) H1[a][b] += shift[i] * w[a] * w[b]; }
    }
  });
  if (off >= 0)
    for (const f of fo.filter((x) => s.links[off].fo.includes(x.spec.id)))
      for (const v of f.fns) {
        const w = own(v, f.spec.side);
        for (const [M, M1] of [[S, S1], [H, H1]] as const) {
          const x = apply(M, v); // coupling of φ with every function; only the other fragment is changed
          for (let a = 0; a < n; a++) if (side[a] !== f.spec.side) for (let b = 0; b < n; b++) if (w[b]) { M1[a][b] -= x[a] * w[b]; M1[b][a] -= x[a] * w[b]; }
        }
      }

  /* the complex */
  const mos: FragMo[] = levelsOf(atoms, bas, S1, H1, s.group).map((L) => {
    let left = 0;
    let op = 0;
    const from = fo.map(() => 0);
    for (const c of L.mos) {
      const Sc = apply(S1, c);
      for (let i = 0; i < cut; i++) { left += c[i] * Sc[i]; for (let j = cut; j < n; j++) op += 2 * c[i] * c[j] * S1[i][j]; }
      fo.forEach((f, k) => { for (const v of f.fns) from[k] += dot(own(v, f.spec.side), c) * dot(v, Sc); });
    }
    const sum = from.reduce((a, b) => a + b, 0) / L.deg;
    const id = `${L.n}${L.irrep}`;
    const weak = s.weak ?? 0.03;
    const kind = s.character?.[id] ?? (op / L.deg > weak ? 1 : op / L.deg < -weak ? -1 : 0);
    return { id, irrep: L.irrep, deg: L.deg, E: L.E, mos: L.mos, occ: 0, left: left / L.deg, op: op / L.deg, kind, from: from.map((x) => x / L.deg), drawn: sum >= (s.minShare ?? 0.5) && L.E < (s.top ?? 0) };
  });
  const electrons = s.electrons[0] + s.electrons[1] + dn;
  const fixed = dn === 0 && s.config ? s.config : {};
  let unpaired = 0;
  for (const m of mos) if (m.id in fixed) { m.occ = fixed[m.id]; unpaired += m.occ <= m.deg ? m.occ : 2 * m.deg - m.occ; }
  unpaired += fill(mos.filter((m) => !(m.id in fixed)), electrons - Object.values(fixed).reduce((a, b) => a + b, 0)).unpaired;
  const homo = [...mos].reverse().find((m) => m.occ > 0)!;
  const lumo = mos.find((m) => m.occ === 0) ?? null;
  fo.forEach((f, k) => (f.pop = mos.reduce((q, m) => q + m.occ * m.from[k], 0)));

  const pairOp = (L: { occ: number; deg: number; mos: number[][] }[], a: number, b: number, M: number[][]) => {
    let q = 0;
    for (const l of L) if (l.occ) for (const c of l.mos) for (let i = 0; i < n; i++) if (bas[i].atom === a) for (let j = 0; j < n; j++) if (bas[j].atom === b) q += (l.occ / l.deg) * 2 * c[i] * c[j] * M[i][j];
    return q;
  };
  const setPop = (ids: string[]) => fo.filter((f) => ids.includes(f.spec.id)).reduce((q, f) => q + f.pop, 0);
  const setOcc = (ids: string[]) => fo.filter((f) => ids.includes(f.spec.id)).reduce((q, f) => q + f.occ, 0);
  const top = (id: string) => { const k = s.fo.findIndex((f) => f.id === id); return mos.reduce((a, b) => (b.from[k] > a.from[k] ? b : a)); };
  const r: FragResult = {
    atoms, split, sticks, bas, S: S1, fo, mos, electrons, unpaired, homo, lumo,
    moved: s.links.map((l) => (l.kind === 'back' || l.kind === 'cov' ? 1 : -1) * (setPop(l.fo) - setOcc(l.fo))),
    op: mos.reduce((q, m) => q + m.occ * m.op, 0),
    bonds: (s.bonds ?? []).map((b) => ({ label: b.label, now: pairOp(mos, b.a, b.b, S1), free: pairOp(free[b.a < split ? 0 : 1], b.a, b.b, S) })),
    gap: s.gap ? top(s.gap.upper).E - top(s.gap.lower).E : 0,
    Etot: mos.reduce((q, m) => q + m.occ * m.E, 0),
    freeOcc: free.map((L) => new Map(L.map((l) => [`${l.n}${l.irrep}`, l.occ]))) as FragResult['freeOcc'],
  };
  if (cache.size > 24) cache.delete(cache.keys().next().value!);
  cache.set(key, r);
  return r;
}

/* ---------- checks (used by the page and by scripts/checks) ---------- */
export function checkFragments(d: unknown): string[] {
  const x = d as Partial<FragmentData>;
  if (!x.systems?.length) return ['mo-diagram: fragments 模式缺少 systems'];
  const out: string[] = [];
  for (const s of x.systems) {
    const w = `mo-diagram: ${s.name}`;
    const ids = s.fo.map((f) => f.id);
    if (new Set(ids).size !== ids.length) out.push(`${w} 的片段轨道名称重复`);
    if (!s.geometry || !s.note || !s.counting || !s.expect?.source) out.push(`${w} 缺少几何构型出处、电子计数说明、教材次序的出处或说明`);
    for (const id of [...s.links.flatMap((l) => l.fo), ...(s.shifts ?? []).flatMap((h) => h.fo), ...(s.gap ? [s.gap.lower, s.gap.upper] : [])]) if (!ids.includes(id)) out.push(`${w} 引用了不存在的片段轨道 ${id}`);
    for (const l of [...s.links, ...(s.shifts ?? [])]) if (new Set(s.fo.filter((f) => l.fo.includes(f.id)).map((f) => f.side)).size > 1) out.push(`${w} 的一组片段轨道跨越了两个片段`);
    for (const r of [...Object.values(s.controls), ...(s.shifts ?? []).map((h) => h.range)]) if (!(r[0] <= r[2] && r[2] <= r[1] && r[3] > 0)) out.push(`${w} 的参数范围不对`);
  }
  if (new Set(x.systems.map((s) => s.id)).size !== x.systems.length) out.push('mo-diagram: systems 的 id 重复');
  return out;
}

/** full numerical check of an item (slow; run by scripts/checks/mo-diagram.ts) */
export function verifyFragments(D: FragmentData): string[] {
  const out = checkFragments(D);
  if (out.length) return out;
  for (const s of D.systems) {
    const w = s.name;
    const say = (t: string) => out.push(`${w}: ${t}`);
    const sane = (r: FragResult, t: string) => {
      const all = r.mos.flatMap((m) => m.mos);
      let dev = 0;
      const Sc = all.map((c) => r.S.map((q) => q.reduce((a, x, j) => a + x * c[j], 0)));
      all.forEach((a, i) => { for (let j = 0; j <= i; j++) dev = Math.max(dev, Math.abs(a.reduce((q, x, k) => q + x * Sc[j][k], 0) - (i === j ? 1 : 0))); });
      if (!(dev < 1e-7)) say(`（${t}）轨道不正交归一（${dev}）`);
      if (all.length !== r.bas.length) say(`（${t}）分子轨道 ${all.length} 个，原子轨道 ${r.bas.length} 个`);
      if (r.mos.reduce((a, m) => a + m.occ, 0) !== r.electrons) say(`（${t}）电子总数不对`);
      if (![r.op, ...r.bonds.flatMap((b) => [b.now, b.free]), r.gap, r.Etot, ...r.moved, ...r.mos.flatMap((m) => [m.E, m.op, m.left, ...m.from]), ...r.fo.flatMap((f) => [f.E, f.pop])].every(Number.isFinite)) say(`（${t}）有非有限值`);
      for (const f of r.fo) {
        // the label of a fragment orbital must describe it at every geometry
        const { is } = f.spec;
        const p = f.fns.reduce((q, v) => q + v.reduce((a, x, i) => {
          const b = r.bas[i];
          return x && is.el.includes(r.atoms[b.atom].el) && b.l === is.l && (!is.m || is.m.includes(b.m)) ? a + x * v.reduce((z, y, j) => (y ? z + r.S[i][j] * y : z), 0) : a;
        }, 0), 0) / f.deg;
        if (p < is.min) say(`（${t}）片段轨道 ${f.spec.id}（${f.spec.n}${f.spec.irrep}）的指定成分只有 ${p.toFixed(2)}`);
      }
    };
    const base = fragments(D, s, { geo: {} });
    sane(base, '起始构型');
    if (base.electrons % 2 === 0 && base.fo.some((f) => f.occ < 0)) say('片段电子数不对');
    for (const k of GEO_IDS) {
      // electrons moved must not jump along a control (a jump = wrong occupation of a fragment)
      const r = s.controls[k];
      if (!r) continue;
      const seq = Array.from({ length: 9 }, (_, i) => fragments(D, s, { geo: { [k]: r[0] + ((r[1] - r[0]) * i) / 8 } }).moved);
      s.links.forEach((l, j) => { for (let i = 1; i < seq.length; i++) if (Math.abs(seq[i][j] - seq[i - 1][j]) > 0.8) say(`${l.kind} 的电子转移沿 ${k} 有跳变`); });
    }
    for (const k of GEO_IDS) { const r = s.controls[k]; if (r) for (const x of [r[0], (r[0] + r[1]) / 2, r[1]]) sane(fragments(D, s, { geo: { [k]: x } }), `${k} = ${x}`); }
    s.shifts?.forEach((h, i) => { for (const x of [h.range[0], (h.range[0] + h.range[1]) / 2, h.range[1]]) sane(fragments(D, s, { geo: {}, shift: s.shifts!.map((_, j) => (i === j ? x : 0)) }), `能级移动 ${h.kind} ${x}`); });
    if (s.dn) for (const q of s.dn) sane(fragments(D, s, { geo: {}, dn: q }), `电子数 ${q}`);
    s.links.forEach((l, i) => {
      const r = fragments(D, s, { geo: {}, off: i });
      sane(r, `关闭 ${l.kind}`);
      // a half-filled orbital that is cut off is filled or emptied, so its population may still change
      if (l.kind !== 'cov' && Math.abs(r.moved[i]) > 1e-6) say(`关闭 ${l.kind} 后仍转移了 ${r.moved[i].toFixed(4)} 个电子`);
      if (l.kind !== 'cov' && !(base.moved[i] > 0.02)) say(`${l.kind} 的电子转移方向不对或为零：${base.moved[i].toFixed(3)}`);
    });
    // perturbation theory: a smaller gap between donor and acceptor means more transfer
    s.shifts?.forEach((h, i) => {
      const j = s.links.findIndex((l) => (h.kind === 'metal' ? l.kind === 'back' : l.fo.some((x) => h.fo.includes(x))));
      if (j < 0) return;
      const at = (x: number) => fragments(D, s, { geo: {}, shift: s.shifts!.map((_, q) => (q === i ? x : 0)) }).moved[j];
      const up = at(h.range[1]) - at(h.range[0]);
      if (h.kind === 'acceptor' ? up > 0 : up < 0) say(`能级移动 ${h.kind} 时电子转移的变化方向与微扰理论相反（${up.toFixed(3)}）`);
    });
    const mo = (id: string) => base.mos.find((m) => m.id === id);
    const [kind, name] = s.first.includes(':') ? s.first.split(':') : ['', s.first];
    if (kind ? !s.fo.some((f) => f.id === name && f.side === (kind === 'L' ? 0 : 1)) : !mo(name)?.drawn) say(`起始轨道 ${s.first} 不在图中`);
    if (!base.homo.drawn) say(`HOMO ${base.homo.id} 没有画在图中`);
    const e = s.expect;
    if (e.homo && base.homo.id !== e.homo) say(`HOMO 是 ${base.homo.id}，应为 ${e.homo}`);
    if (e.lumo && base.lumo?.id !== e.lumo) say(`LUMO 是 ${base.lumo?.id}，应为 ${e.lumo}`);
    if (e.order) { const E = e.order.map((id) => mo(id)?.E ?? NaN); if (!E.every((x, i) => i === 0 || x >= E[i - 1] - 1e-6)) say(`次序 ${e.order.join('<')} 不成立：${E.map((x) => x.toFixed(2)).join('、')}`); }
  }
  return out;
}
