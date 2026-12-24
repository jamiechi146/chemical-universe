// Crystal geometry for the visualization type "crystal-cell" (no DOM, used by the page, the checks and the tests).
// Everything is generated from lattice parameters, fractional coordinates and symmetry operations (crystals.ts) or
// from the stated ideal geometry (close-packed layers, regular corner-sharing tetrahedra). Lengths in Å.
import { CRYSTALS } from './crystals.ts';
import type { SymmetryData } from './crystal-symmetry.ts';

export type V3 = [number, number, number];
export interface Cell { a: number; b: number; c: number; al: number; be: number; ga: number }
export interface Site { el: string; at: V3; /** formal charge, for the charge balance */ q?: number; /** site name shown in the table (T, O, A, B ...) */ s?: string }

export interface Crystal {
  id: string;
  /** formula units per cell, and the formula in the order it is written */
  Z: number;
  formula: [string, number][];
  cell: Cell;
  sites: Site[];
  /** symmetry operations of the general position ("1/2+x,-y,z"); default: identity (all atoms listed) */
  ops?: string[];
  /** centring vectors */
  cen?: V3[];
  /** drawn bonds / counted neighbours: element pairs with the largest distance */
  bonds: [string, string, number][];
  /** molecules: whole molecules are drawn, a molecule belongs to the cell that holds its centre */
  molecular?: boolean;
  /** radii for the space-filling picture; default: half the nearest distance */
  radii?: Record<string, number>;
  /** repeat numbers of the enlarged picture */
  rep?: V3;
  /** interstitial holes of a packing of equal spheres: fractional positions, number of neighbours */
  holes?: { T?: V3[]; O?: V3[]; C?: V3[] };
  /** expected coordination numbers by element (or element + site name): checked against the coordinates */
  cn: Record<string, number>;
  source: string;
}

export const MASS: Record<string, number> = { Li: 6.94, C: 12.011, O: 15.999, F: 18.998, Na: 22.99, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974, S: 32.06, Cl: 35.45, Ca: 40.078, Ti: 47.867, Fe: 55.845, Cu: 63.546, Zn: 65.38, Sr: 87.62, Ag: 107.868, Cs: 132.905, Po: 209 };

const D = Math.PI / 180;
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const dist = (a: V3, b: V3) => len(sub(a, b));

/** cell vectors: a along x, b in the xy plane */
export function vectors(c: Cell): [V3, V3, V3] {
  const [ca, cb, cg, sg] = [Math.cos(c.al * D), Math.cos(c.be * D), Math.cos(c.ga * D), Math.sin(c.ga * D)];
  const cx = cb;
  const cy = (ca - cb * cg) / sg;
  return [[c.a, 0, 0], [c.b * cg, c.b * sg, 0], [c.c * cx, c.c * cy, c.c * Math.sqrt(Math.max(0, 1 - cx * cx - cy * cy))]];
}
export const toXyz = (v: [V3, V3, V3], f: V3): V3 => add(add(mul(v[0], f[0]), mul(v[1], f[1])), mul(v[2], f[2]));
export const volume = (v: [V3, V3, V3]) => Math.abs(dot(v[0], cross(v[1], v[2])));

/** "3/4-x,1/2+y,-z" → function on fractional coordinates */
export function parseOp(s: string): (f: V3) => V3 {
  const rows = s.replace(/\s/g, '').split(',').map((t) => {
    const r = [0, 0, 0, 0];
    for (const m of t.matchAll(/([+-]?)(?:(\d+)\/(\d+)|(\d+(?:\.\d+)?)|([xyz]))/g)) {
      const g = m[1] === '-' ? -1 : 1;
      if (m[5]) r['xyz'.indexOf(m[5])] += g;
      else r[3] += g * (m[2] ? Number(m[2]) / Number(m[3]) : Number(m[4]));
    }
    return r;
  });
  if (rows.length !== 3) throw new Error('bad symmetry operation ' + s);
  return (f) => rows.map((r) => r[0] * f[0] + r[1] * f[1] + r[2] * f[2] + r[3]) as V3;
}
const EPS = 1e-4;
const wrap = (x: number) => {
  const y = x - Math.floor(x);
  return y > 1 - EPS || y < EPS ? 0 : y;
};
/** all atoms of one cell, fractional coordinates in [0, 1) */
export function expand(k: Crystal): Site[] {
  const out: Site[] = [];
  const ops = (k.ops ?? ['x,y,z']).map(parseOp);
  for (const s of k.sites)
    for (const op of ops)
      for (const c of k.cen ?? [[0, 0, 0] as V3]) {
        const at = add(op(s.at), c).map(wrap) as V3;
        const same = (o: Site) => o.at.every((x, i) => { const d = Math.abs(x - at[i]); return Math.min(d, 1 - d) < 2e-3; });
        if (!out.some((o) => o.el === s.el && same(o))) out.push({ ...s, at });
      }
  return out;
}

export const bondMax = (k: Crystal, a: string, b: string) => k.bonds.find(([x, y]) => (x === a && y === b) || (x === b && y === a))?.[2] ?? 0;

export interface Neighbour { j: number; d: number; at: V3; f: V3 }
/** neighbours of base atom i within rmax (Å), nearest first; `at` relative to the atom */
export function neighbours(k: Crystal, base: Site[], i: number, rmax: number): Neighbour[] {
  const v = vectors(k.cell);
  const V = volume(v);
  const R = [0, 1, 2].map((q) => Math.ceil((rmax * len(cross(v[(q + 1) % 3], v[(q + 2) % 3]))) / V) + 1);
  const out: Neighbour[] = [];
  for (let j = 0; j < base.length; j++)
    for (let x = -R[0]; x <= R[0]; x++)
      for (let y = -R[1]; y <= R[1]; y++)
        for (let z = -R[2]; z <= R[2]; z++) {
          const f: V3 = [base[j].at[0] + x, base[j].at[1] + y, base[j].at[2] + z];
          const at = toXyz(v, sub(f, base[i].at));
          const d = len(at);
          if (d > 1e-3 && d <= rmax) out.push({ j, d, at, f });
        }
  return out.sort((p, q) => p.d - q.d);
}
export const bonded = (k: Crystal, base: Site[], i: number): Neighbour[] => {
  const m = Math.max(...k.bonds.map((b) => b[2]));
  return neighbours(k, base, i, m).filter((n) => n.d <= bondMax(k, base[i].el, base[n.j].el));
};
export const nearest = (k: Crystal, base = expand(k)): number => {
  for (let r = 1.5; r < 8; r += 0.5) {
    const d = Math.min(...base.map((_, i) => neighbours(k, base, i, r)[0]?.d ?? Infinity));
    if (d < Infinity) return d;
  }
  return NaN;
};

/** an atom drawn in the block of n cells; share = part that belongs to the block (1/2 per boundary plane it lies on) */
export interface Placed { el: string; s?: string; f: V3; at: V3; share: number; planes: number; mol?: number }

export function place(k: Crystal, n: V3, base = expand(k)): Placed[] {
  const v = vectors(k.cell);
  const out: Placed[] = [];
  const images = (f: V3, cb: (t: V3, share: number, planes: number) => void) => {
    const on = f.map((x) => x < EPS || x > 1 - EPS);
    for (let x = 0; x < n[0] + (on[0] ? 1 : 0); x++)
      for (let y = 0; y < n[1] + (on[1] ? 1 : 0); y++)
        for (let z = 0; z < n[2] + (on[2] ? 1 : 0); z++) {
          const p = [x, y, z].filter((t, i) => on[i] && (t === 0 || t === n[i])).length;
          cb([x, y, z], 0.5 ** p, p);
        }
  };
  if (!k.molecular) {
    for (const b of base) images(b.at, (t, share, planes) => { const f = add(b.at, t); out.push({ el: b.el, s: b.s, f, at: toXyz(v, f), share, planes }); });
    return out;
  }
  let id = 0;
  for (const m of molecules(k, base)) {
    const c = m.reduce((s, a) => add(s, mul(a.f, 1 / m.length)), [0, 0, 0] as V3);
    const w = c.map(wrap) as V3;
    images(w, (t, share, planes) => {
      id++;
      for (const a of m) { const f = add(add(sub(a.f, c), w), t); out.push({ el: base[a.i].el, f, at: toXyz(v, f), share, planes, mol: id }); }
    });
  }
  return out;
}
/** connected molecules of one cell, unwrapped */
export function molecules(k: Crystal, base = expand(k)): { i: number; f: V3 }[][] {
  const seen = new Set<number>();
  const out: { i: number; f: V3 }[][] = [];
  base.forEach((_, s) => {
    if (seen.has(s)) return;
    const m = [{ i: s, f: base[s].at }];
    seen.add(s);
    for (let q = 0; q < m.length; q++)
      for (const n of bonded(k, base, m[q].i)) {
        if (seen.has(n.j)) continue;
        seen.add(n.j);
        m.push({ i: n.j, f: add(m[q].f, sub(n.f, base[m[q].i].at)) });
      }
    out.push(m);
  });
  return out;
}

export interface CellFacts {
  /** atoms per cell by element, from the shares of the drawn atoms */
  count: Record<string, number>;
  /** how the drawn atoms (or molecules) lie: number and share, by boundary planes 3 corner, 2 edge, 1 face, 0 inside */
  where: Record<string, [number, number, number, number]>;
  Z: number;
  formula: string;
  /** coordination number and range of distances by element (+ site name) */
  cn: Record<string, { n: number; min: number; max: number }>;
  dmin: number;
  /** filled part of space for touching equal spheres (elements only) */
  packing: number | null;
  density: number;
  volume: number;
  charge: number;
}
const SUB = '₀₁₂₃₄₅₆₇₈₉';
export const sub10 = (n: number) => String(n).replace(/\d/g, (d) => SUB[Number(d)]);
export const SUP = (q: number) => (q === 0 ? '' : `${Math.abs(q) === 1 ? '' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Math.abs(q)]}${q > 0 ? '⁺' : '⁻'}`);

const FACTS = new Map<Crystal, CellFacts>();
export function facts(k: Crystal): CellFacts {
  const hit = FACTS.get(k);
  if (hit) return hit;
  const base = expand(k);
  const v = vectors(k.cell);
  const one = place(k, [1, 1, 1], base);
  const count: Record<string, number> = {};
  const where: CellFacts['where'] = {};
  for (const a of one) {
    count[a.el] = (count[a.el] ?? 0) + a.share;
    (where[a.el] ??= [0, 0, 0, 0])[a.planes]++;
  }
  const cn: CellFacts['cn'] = {};
  base.forEach((b, i) => {
    const key = b.el + (b.s ?? '');
    const n = bonded(k, base, i);
    const o = (cn[key] ??= { n: n.length, min: Infinity, max: 0 });
    if (o.n !== n.length) o.n = NaN; // different surroundings: must be told apart by a site name
    for (const x of n) { o.min = Math.min(o.min, x.d); o.max = Math.max(o.max, x.d); }
  });
  const V = volume(v);
  const dmin = nearest(k, base);
  const single = new Set(base.map((b) => b.el)).size === 1;
  const Z = count[k.formula[0][0]] / k.formula[0][1];
  const r: CellFacts = {
    count, where, Z, cn, dmin, volume: V,
    formula: k.formula.map(([e, n]) => e + (n > 1 ? sub10(n) : '')).join(''),
    packing: single && !k.radii ? (base.length * 4 * Math.PI * (dmin / 2) ** 3) / 3 / V : null,
    density: (base.reduce((s, b) => s + MASS[b.el], 0) * 1.66053907) / V,
    charge: base.reduce((s, b) => s + (b.q ?? 0), 0),
  };
  FACTS.set(k, r);
  return r;
}
export const crystal = (id: string): Crystal => {
  const k = CRYSTALS[id];
  if (!k) throw new Error('unknown crystal ' + id);
  return k;
};

// ---------------------------------------------------------------------------------------------- pictures
export interface Ball { p: V3; r: number; c: number; /** translucent */ o?: number }
export interface Poly { pts: V3[]; c: number }
export interface Picture {
  balls: Ball[];
  sticks: { a: V3; b: V3; c?: number; r?: number }[];
  polys: Poly[];
  /** cell outline and boxes around vacancies */
  lines: { a: V3; b: V3; c?: number }[];
  tags: { p: V3; text: string }[];
  /** kept half spaces n·p ≤ d of the cut-open cell */
  clip?: { n: V3; d: number }[];
  /** colour key: colour, text */
  key: [number, string][];
}
/** CPK (Jmol) colours; the ones the engine table lacks. Ca is a darker green than Jmol's, to tell it from F and Cl */
export const EXTRA_COLOR: Record<string, number> = { Be: 0xc2ff00, Ca: 0x0f6b3c, Sr: 0x00c800, Cs: 0x57178f, Rb: 0x702eb0, Ba: 0x00c900, Po: 0xab5c00 };
const blank = (): Picture => ({ balls: [], sticks: [], polys: [], lines: [], tags: [], key: [] });
export type Look = { color: (el: string) => number; small: (el: string) => number };

const BOX: [number, number][] = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
export function boxLines(o: V3, v: [V3, V3, V3]): { a: V3; b: V3 }[] {
  const p = Array.from({ length: 8 }, (_, i) => add(o, toXyz(v, [(i >> 2) & 1, (i >> 1) & 1, i & 1])));
  return BOX.map(([i, j]) => ({ a: p[i], b: p[j] }));
}

export interface CellView { style: string; ext: boolean; cut: boolean; hole: string }
export const HOLE_COLOR: Record<string, number> = { T: 0xc8372d, O: 0x155e7a, C: 0x7a4fb5 };
export function fillRadius(k: Crystal, el: string) {
  return k.radii?.[el] ?? facts(k).dmin / 2;
}
/** unit cell or block of cells. style: ball | fill | poly:<element or element+site> */
export function cellPicture(k: Crystal, w: CellView, L: Look): Picture {
  const P = blank();
  const base = expand(k);
  const v = vectors(k.cell);
  const n: V3 = w.ext ? k.rep ?? [2, 2, 2] : [1, 1, 1];
  const atoms = place(k, n, base);
  const fill = w.style === 'fill';
  const mid = toXyz(v, mul(n, 0.5));
  const at = (p: V3) => sub(p, mid);
  const polyOf = w.style.startsWith('poly:') ? w.style.slice(5) : '';
  for (const a of atoms) P.balls.push({ p: at(a.at), r: fill ? fillRadius(k, a.el) : L.small(a.el) * (polyOf ? 0.62 : 0.9), c: L.color(a.el) });
  if (polyOf) {
    // the coordination polyhedra of the drawn atoms of this kind; corners outside the block are added
    const have = new Set(atoms.map((a) => a.at.map((x) => x.toFixed(2)).join()));
    const near = new Map<number, Neighbour[]>();
    // inside the block if there are any, else all of a small number, else the one nearest to the middle
    const kind = atoms.filter((a) => a.el + (a.s ?? '') === polyOf).sort((p, q) => dist(p.at, mid) - dist(q.at, mid));
    const inner = kind.filter((a) => a.planes === 0);
    const pick = facts(k).packing !== null ? kind.slice(0, 1) : inner.length ? inner : kind.length <= 8 ? kind : kind.slice(0, 1);
    for (const a of pick) {
      const i = base.findIndex((b) => b.el === a.el && b.at.every((x, q) => Math.abs(wrap(a.f[q]) - x) < 2e-3));
      if (!near.has(i)) near.set(i, bonded(k, base, i));
      const pts = near.get(i)!.map((x) => add(a.at, x.at));
      pts.forEach((p, q) => {
        const key = p.map((x) => x.toFixed(2)).join();
        if (have.has(key)) return;
        have.add(key);
        const el = base[near.get(i)![q].j].el;
        P.balls.push({ p: at(p), r: L.small(el) * 0.62, c: L.color(el) });
      });
      P.polys.push({ pts: pts.map(at), c: L.color(a.el) });
    }
  } else if (!fill) {
    const m = Math.max(...k.bonds.map((b) => b[2]));
    for (let i = 0; i < atoms.length; i++)
      for (let j = 0; j < i; j++) {
        if (atoms[i].mol !== atoms[j].mol) continue;
        const d = dist(atoms[i].at, atoms[j].at);
        if (d <= m && d <= bondMax(k, atoms[i].el, atoms[j].el)) P.sticks.push({ a: at(atoms[i].at), b: at(atoms[j].at) });
      }
  }
  const holes = k.holes?.[w.hole as 'T' | 'O' | 'C'];
  if (holes) {
    const r = holeRadius(k, holes[0]);
    const h: Crystal = { ...k, sites: holes.map((q) => ({ el: 'X', at: q })), ops: undefined, cen: undefined, molecular: false };
    for (const x of place(h, n)) P.balls.push({ p: at(x.at), r, c: HOLE_COLOR[w.hole] });
    P.key.push([HOLE_COLOR[w.hole], 'hole:' + w.hole]);
  }
  for (let x = 0; x < n[0]; x++) for (let y = 0; y < n[1]; y++) for (let z = 0; z < n[2]; z++) P.lines.push(...boxLines(at(toXyz(v, [x, y, z])), v));
  if (w.cut) {
    const c: V3[] = [cross(v[1], v[2]), cross(v[2], v[0]), cross(v[0], v[1])].map((q) => mul(q, 1 / len(q))) as V3[];
    P.clip = c.flatMap((q, i) => { const d = Math.abs(dot(q, v[i])) * n[i] * 0.5; const s = dot(q, v[i]) > 0 ? q : mul(q, -1); return [{ n: s, d }, { n: mul(s, -1), d }]; });
  }
  P.key.unshift(...[...new Set(base.map((b) => b.el))].map((e): [number, string] => [L.color(e), e]));
  return P;
}
/** radius of the largest sphere in a hole when the packed spheres touch (Å), and its neighbours */
export function holeRadius(k: Crystal, f: V3): number {
  return holeShell(k, f).d - facts(k).dmin / 2;
}
export function holeShell(k: Crystal, f: V3): { n: number; d: number } {
  const base = [...expand(k), { el: 'X', at: f }];
  const x = neighbours(k, base, base.length - 1, facts(k).dmin * 1.3).filter((q) => base[q.j].el !== 'X');
  return { n: x.filter((q) => q.d < x[0].d * 1.02).length, d: x[0].d };
}

// ---------------------------------------------------------------------------------- close-packed layers
export const LAYER_COLOR: Record<string, number> = { A: 0x4d86b8, B: 0xd99a3a, C: 0x5c9a68 };
export const LAYER_H = Math.sqrt(2 / 3);
/** horizontal shift of the positions A, B, C (units of the sphere distance) */
const SHIFT: Record<string, [number, number]> = { A: [0, 0], B: [0.5, Math.sqrt(3) / 6], C: [0, Math.sqrt(3) / 3] };
export const letter = (stack: string, i: number) => stack[((i % stack.length) + stack.length) % stack.length];

function layer(l: string, z: number, R: number): V3[] {
  const out: V3[] = [];
  for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) {
    const p: V3 = [i + j / 2 + SHIFT[l][0], (j * Math.sqrt(3)) / 2 + SHIFT[l][1], z];
    if (Math.hypot(p[0], p[1]) <= R) out.push(p);
  }
  return out;
}
export interface StackFacts { cn: number; packing: number; T: number; O: number; rT: number; rO: number }
/** coordination number, packing and holes of an unlimited stack, counted from coordinates */
export function stackFacts(stack: string): StackFacts {
  const big: V3[] = [];
  for (let z = -4; z <= 4; z++) big.push(...layer(letter(stack, z), z * LAYER_H, 4.2));
  const cn = big.filter((p) => { const d = len(p); return d > 0.01 && d < 1.001; }).length;
  const perAtom = (Math.sqrt(3) / 2) * LAYER_H;
  const h = stackHoles(stack, 9, 4.2, -4);
  // holes per atom: counted in one sideways cell of the lattice, over one repeat of the stack
  const inCell = (q: V3) => { const y = (q[1] * 2) / Math.sqrt(3); const x = q[0] - y / 2; return [x, y].every((g) => g > -1e-6 && g < 1 - 1e-6); };
  const per = stack.length;
  const cnt = (l: V3[]) => l.filter((q) => inCell(q) && q[2] > 0.001 && q[2] < per * LAYER_H + 0.001).length;
  const atoms = big.filter((q) => inCell(q) && q[2] > -0.001 && q[2] < per * LAYER_H - 0.001).length;
  const near = (q: V3) => Math.min(...big.map((p) => dist(p, q)));
  const c = (l: V3[]) => l.filter((q) => len(q) < 2);
  return { cn, packing: Math.PI / 6 / perAtom, T: cnt(h.T) / atoms, O: cnt(h.O) / atoms, rT: (near(c(h.T)[0]) - 0.5) / 0.5, rO: (near(c(h.O)[0]) - 0.5) / 0.5 };
}
/** holes between the layers from .. from + n - 1 inside radius R; only holes whose neighbours are all present */
export function stackHoles(stack: string, n: number, R: number, from = 0): { T: V3[]; O: V3[] } {
  const T: V3[] = [];
  const O: V3[] = [];
  const pts: V3[] = [];
  for (let i = from; i < from + n; i++) pts.push(...layer(letter(stack, i), i * LAYER_H, R));
  const ok = (q: V3, d: number, m: number) => pts.filter((p) => Math.abs(dist(p, q) - d) < 1e-3).length === m;
  for (let i = from; i < from + n - 1; i++) {
    const [p, q] = [letter(stack, i), letter(stack, i + 1)];
    const r = 'ABC'.replace(p, '').replace(q, '');
    const z = i * LAYER_H;
    for (const x of layer(q, z + LAYER_H / 4, R)) if (ok(x, Math.sqrt(6) / 4, 4)) T.push(x);
    for (const x of layer(p, z + (3 * LAYER_H) / 4, R)) if (ok(x, Math.sqrt(6) / 4, 4)) T.push(x);
    for (const x of layer(r, z + LAYER_H / 2, R)) if (ok(x, Math.SQRT1_2, 6)) O.push(x);
  }
  return { T, O };
}
/** index of the layer that holds the chosen atom: an inner layer if there is one */
function chosenLayer(n: number): number {
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(a - (n - 1) / 2) - Math.abs(b - (n - 1) / 2) || a - b);
  return order[0];
}
/** neighbours of the chosen atom: in its own layer, above, below */
export function layerNeighbours(stack: string, n: number): [number, number, number] {
  const c = chosenLayer(n);
  const o: V3 = [...SHIFT[letter(stack, c)], 0];
  return [0, 1, -1].map((s) => (c + s < 0 || c + s >= n ? 0 : layer(letter(stack, c + s), s * LAYER_H, 2.05).filter((p) => { const d = dist(p, o); return d > 0.01 && d < 1.001; }).length)) as [number, number, number];
}
export interface LayerView { stack: string; n: number; fill: boolean; hole: string; near: boolean; cell: boolean }
export function layerPicture(w: LayerView): Picture {
  const P = blank();
  const R = 2.05;
  const zc = ((w.n - 1) * LAYER_H) / 2;
  const at = (p: V3): V3 => [p[0], p[1], p[2] - zc];
  const c = chosenLayer(w.n);
  const centre: V3 = [...SHIFT[letter(w.stack, c)], c * LAYER_H];
  for (let i = 0; i < w.n; i++) {
    const l = letter(w.stack, i);
    const pts = layer(l, i * LAYER_H, R);
    for (const p of pts) {
      const d = dist(p, centre);
      const mine = d < 1.001;
      const o = w.near && !mine ? 0.16 : undefined;
      P.balls.push({ p: at(p), r: w.fill ? 0.5 : 0.17, c: w.near && d < 0.01 ? 0x8f2d56 : LAYER_COLOR[l], o });
      if (w.near && mine && d > 0.01 && !w.fill) P.sticks.push({ a: at(p), b: at(centre), r: 0.035 });
    }
    P.tags.push({ p: [Math.min(...pts.map((p) => p[0])) - 0.75, 0, i * LAYER_H - zc], text: l });
  }
  const h = w.hole === 'T' || w.hole === 'O' ? stackHoles(w.stack, w.n, R)[w.hole] : [];
  const r = w.hole === 'T' ? (Math.sqrt(6) / 2 - 1) * 0.5 : (Math.SQRT2 - 1) * 0.5;
  for (const p of h) P.balls.push({ p: at(p), r: w.fill ? r : r * 0.55, c: HOLE_COLOR[w.hole] });
  if (w.cell) {
    const s: V3 = [-2 * SHIFT.B[0], -2 * SHIFT.B[1], LAYER_H];
    const rot = (p: V3, g: number): V3 => [p[0] * Math.cos(g) - p[1] * Math.sin(g), p[0] * Math.sin(g) + p[1] * Math.cos(g), p[2]];
    if (w.stack === 'ABC' && w.n >= 4) P.lines.push(...boxLines(at([0, 0, 0]), [s, rot(s, (2 * Math.PI) / 3), rot(s, (4 * Math.PI) / 3)]));
    if (w.stack === 'AB' && w.n >= 3) P.lines.push(...boxLines(at([0, 0, 0]), [[1, 0, 0], [-0.5, Math.sqrt(3) / 2, 0], [0, 0, 2 * LAYER_H]]));
    if (w.stack === 'ABAC' && w.n >= 5) P.lines.push(...boxLines(at([0, 0, 0]), [[1, 0, 0], [-0.5, Math.sqrt(3) / 2, 0], [0, 0, 4 * LAYER_H]]));
  }
  P.key = [...new Set(w.stack.slice(0, w.n))].sort().map((l): [number, string] => [LAYER_COLOR[l], 'layer:' + l]);
  if (h.length) P.key.push([HOLE_COLOR[w.hole], 'hole:' + w.hole]);
  if (w.near) P.key.push([0x8f2d56, 'chosen']);
  return P;
}

// ------------------------------------------------------------------------------------------ radius ratio
const T3 = 1 / Math.sqrt(3);
const cube = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z): V3 => [x * T3, y * T3, z * T3])));
/** unit vectors to the ligand ions of each coordination polyhedron */
export const POLY: Record<number, V3[]> = {
  3: [0, 1, 2].map((i): V3 => [Math.cos((2 * Math.PI * i) / 3), Math.sin((2 * Math.PI * i) / 3), 0]),
  4: cube.filter((p) => p[0] * p[1] * p[2] > 0),
  6: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
  8: cube,
  12: [-1, 1].flatMap((a) => [-1, 1].flatMap((b): V3[] => [[a * Math.SQRT1_2, b * Math.SQRT1_2, 0], [a * Math.SQRT1_2, 0, b * Math.SQRT1_2], [0, a * Math.SQRT1_2, b * Math.SQRT1_2]])),
};
export const CNS = [3, 4, 6, 8, 12];
/** smallest ratio at which the centre still touches: the outer ions (radius 1) touch each other, so that the distance
 *  centre–vertex is 2 / (smallest edge of the unit polyhedron) */
export function ratioLimit(cn: number): number {
  const p = POLY[cn];
  let e = Infinity;
  for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) e = Math.min(e, dist(p[i], p[j]));
  return 2 / e - 1;
}
/** highest coordination number whose limit the ratio (0 … 1) reaches */
export const predictCn = (ratio: number): number => [...CNS].reverse().find((n) => ratio >= ratioLimit(n) - 1e-9) ?? 2;

export interface IonPair { id: string; cation: [string, number, number]; anion: [string, number, number]; /** real coordination number of the cation */ cn: number; structure: string }
export interface RatioData { mode: 'ratio'; pairs: IonPair[]; source: string }
/** radii in pm; `old`: traditional ionic radii = crystal radii −14 (cations), +14 (anions) */
export function pairRatio(p: IonPair, old: boolean) {
  const rc = p.cation[2] - (old ? 14 : 0);
  const ra = p.anion[2] + (old ? 14 : 0);
  const ratio = Math.min(rc, ra) / Math.max(rc, ra);
  return { rc, ra, ratio, inverted: rc > ra, predicted: predictCn(ratio) };
}
/** centre ion (radius rc) in a polyhedron of outer ions (radius ro): distance and state */
export function fit(cn: number, rc: number, ro: number) {
  const touch = ro * (1 + ratioLimit(cn));
  const d = Math.max(rc + ro, touch);
  return { d, gapCentre: d - rc - ro, gapOuter: 2 * ro * (d / touch - 1) };
}

// -------------------------------------------------------------------------------------- silicate units
export const SIO = 1.62;
export type Silicate = 'ortho' | 'pyro' | 'ring3' | 'ring6' | 'chain' | 'double' | 'sheet' | 'framework';
export const SILICATES: Silicate[] = ['ortho', 'pyro', 'ring3', 'ring6', 'chain', 'double', 'sheet', 'framework'];
export interface Units { si: V3[]; o: V3[]; /** the four O of each Si */ of: number[][]; /** shared corners of each Si in the unlimited unit */ shared: number[]; /** sublattice, for replacing Si by Al */ sub: number[] }
const EDGE = (SIO * 4) / Math.sqrt(6);

/** corner-sharing regular tetrahedra. size = number of repeats; angle = Si–O–Si of the pair (degrees) */
export function silicate(kind: Silicate, size = 2, angle = 144): Units {
  const U: Units = { si: [], o: [], of: [], shared: [], sub: [] };
  const oAt = (p: V3) => {
    const i = U.o.findIndex((q) => dist(p, q) < 0.02);
    if (i >= 0) return i;
    U.o.push(p);
    return U.o.length - 1;
  };
  const put = (c: V3, os: V3[], shared: number, sub = 0) => { U.si.push(c); U.of.push(os.map(oAt)); U.shared.push(shared); U.sub.push(sub); };
  if (kind === 'ortho') put([0, 0, 0], POLY[4].map((u) => mul(u, SIO)), 0);
  else if (kind === 'pyro') {
    // bridging O at the origin; each tetrahedron has its axis along the Si–O(bridge) bond, bent symmetrically
    const h = ((180 - angle) / 2) * D;
    for (const s of [1, -1]) {
      const u: V3 = [s * Math.cos(h), 0, -Math.sin(h)];
      const w: V3 = [s * Math.sin(h), 0, Math.cos(h)];
      const y: V3 = [0, 1, 0];
      const c = mul(u, SIO);
      const os: V3[] = [[0, 0, 0]];
      for (let i = 0; i < 3; i++) {
        const g = (2 * Math.PI * i) / 3;
        const side = add(mul(w, Math.cos(g)), mul(y, Math.sin(g)));
        os.push(add(c, add(mul(u, SIO / 3), mul(side, (SIO * Math.sqrt(8)) / 3))));
      }
      put(c, os, 1);
    }
  } else if (kind === 'ring3' || kind === 'ring6') {
    const n = kind === 'ring3' ? 3 : 6;
    const R = EDGE / 2 / Math.sin(Math.PI / n);
    const ap = EDGE / 2 / Math.tan(Math.PI / n);
    const corner = (i: number): V3 => [R * Math.cos((2 * Math.PI * i) / n), R * Math.sin((2 * Math.PI * i) / n), 0];
    for (let i = 0; i < n; i++) {
      const g = (2 * Math.PI * (i + 0.5)) / n;
      const u: V3 = [Math.cos(g), Math.sin(g), 0];
      const t = mul(u, ap + EDGE / Math.SQRT2);
      put(mul(u, ap + EDGE / (2 * Math.SQRT2)), [corner(i), corner(i + 1), add(t, [0, 0, EDGE / 2]), add(t, [0, 0, -EDGE / 2])], 2);
    }
  } else if (kind === 'framework') {
    // ideal cubic network: Si at the places of C in diamond, O half-way (Si–O–Si = 180°)
    const a = (8 * SIO) / Math.sqrt(3);
    const n = Math.max(1, size - 1);
    const f: V3[] = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]];
    const top = n + 1e-6;
    for (let x = 0; x <= n; x++) for (let y = 0; y <= n; y++) for (let z = 0; z <= n; z++) for (const c of f) for (const s of [0, 1]) {
      const p: V3 = [c[0] + x + s / 4, c[1] + y + s / 4, c[2] + z + s / 4];
      if (p.some((q) => q > top)) continue;
      put(mul(p, a), POLY[4].map((u) => add(mul(p, a), mul(u, s ? -SIO : SIO))), 4, s);
    }
  } else {
    // honeycomb of Si: O half-way between neighbours in one plane, one apex O per tetrahedron above
    const w = (2 * EDGE) / Math.sqrt(3); // Si–Si seen from above
    const dir = [0, 1, 2].map((i): V3 => [Math.cos(D * (90 + 120 * i)), Math.sin(D * (90 + 120 * i)), 0]);
    const X = w * Math.sqrt(3);
    const rows: [number, number][] = []; // honeycomb zigzag rows: [row, sublattice]
    const nr = kind === 'chain' ? 1 : kind === 'double' ? 2 : size + 1;
    for (let r = 0; r < nr; r++) rows.push([r, 0], [r, 1]);
    const nx = kind === 'sheet' ? size + 2 : size + 1;
    for (const [r, s] of rows)
      for (let i = 0; i < nx; i++) {
        // sublattice 0 has a neighbour at +y, sublattice 1 at −y; a zigzag row joins them sideways
        const flip = r % 2 === 1;
        const x = i * X + (s ? X / 2 : 0) + (flip ? X / 2 : 0) - (flip && kind !== 'chain' && s ? X : 0);
        const y0 = r * 1.5 * w;
        const y = s ? y0 : y0 + w / 2;
        const g = s ? -1 : 1;
        const c: V3 = [x, y, 0];
        const os = dir.map((u) => add(c, [(g * u[0] * w) / 2, (g * u[1] * w) / 2, -SIO / 3]));
        os.push(add(c, [0, 0, SIO]));
        const linked = kind === 'sheet' ? 3 : kind === 'chain' ? 2 : (r === 0) === (s === 0) ? 3 : 2;
        put(c, os, linked, s);
      }
  }
  // cut away tetrahedra that hang on by fewer than two corners at the edge of a patch
  if (kind === 'framework' || kind === 'sheet')
    for (let again = true; again; ) {
      const uses = U.o.map(() => 0);
      U.of.flat().forEach((j) => uses[j]++);
      const keep = U.of.map((l) => l.filter((j) => uses[j] > 1).length > 1);
      again = keep.includes(false);
      const f = <T>(l: T[]) => l.filter((_, i) => keep[i]);
      [U.si, U.of, U.shared, U.sub] = [f(U.si), f(U.of), f(U.shared), f(U.sub)];
      const used = [...new Set(U.of.flat())];
      U.o = used.map((j) => U.o[j]);
      U.of = U.of.map((l) => l.map((j) => used.indexOf(j)));
    }
  const all = [...U.si, ...U.o];
  const mid = all.reduce((s, p) => add(s, mul(p, 1 / all.length)), [0, 0, 0] as V3);
  U.si = U.si.map((p) => sub(p, mid));
  U.o = U.o.map((p) => sub(p, mid));
  return U;
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** repeat formula of the unlimited unit: each shared O counts half. Finite units keep their full numbers */
export function silicateFormula(kind: Silicate, al = 0): { si: number; al: number; o: number; q: number; text: string } {
  const U = silicate(kind, 3);
  const finite: Partial<Record<Silicate, number>> = { ortho: 1, pyro: 2, ring3: 3, ring6: 6 };
  const oPer = U.shared.reduce((s, x) => s + 4 - x / 2, 0) / U.shared.length;
  let n = finite[kind] ?? 1;
  while (!finite[kind] && (Math.abs(oPer * n - Math.round(oPer * n)) > 1e-6 || Math.abs(al * n - Math.round(al * n)) > 1e-6)) n++;
  const a = Math.round(al * n);
  const o = Math.round(oPer * n);
  const q = 4 * (n - a) + 3 * a - 2 * o;
  const g = finite[kind] ? 1 : gcd(gcd(n - a, a), o);
  const part = (e: string, m: number) => (m ? e + (m > 1 ? sub10(m) : '') : '');
  const Q = Math.abs(q / g);
  const sup = Q ? (Q > 1 ? [...String(Q)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('') : '') + '⁻' : '';
  return { si: (n - a) / g, al: a / g, o: o / g, q: q / g, text: `${a ? '[' : Q ? '[' : ''}${part('Al', a / g)}${part('Si', (n - a) / g)}${part('O', o / g)}${Q ? ']' : a ? ']' : ''}${sup}` };
}
export interface SilicateView { unit: Silicate; size: number; angle: number; al: number; style: string }
export const AL_COLOR = 0x7d5a8c;
export const SI_COLOR = 0xb98a5e;
export function silicatePicture(w: SilicateView, L: Look): Picture {
  const P = blank();
  const U = silicate(w.unit, w.size, w.angle);
  let k = 0;
  const isAl = U.sub.map((s) => { if (!w.al || s !== 0) return false; k++; return w.al >= 0.5 || k % 2 === 0; });
  U.si.forEach((c, i) => {
    const col = isAl[i] ? AL_COLOR : SI_COLOR;
    if (w.style !== 'ball') P.polys.push({ pts: U.of[i].map((j) => U.o[j]), c: col });
    P.balls.push({ p: c, r: 0.3, c: col });
    for (const j of U.of[i]) P.sticks.push({ a: c, b: U.o[j], r: 0.07 });
  });
  const uses = U.o.map(() => 0);
  U.of.flat().forEach((j) => uses[j]++);
  U.o.forEach((p, j) => P.balls.push({ p, r: w.style === 'poly' ? 0.2 : 0.3, c: uses[j] > 1 ? 0x8a1020 : L.color('O') }));
  P.key = [[SI_COLOR, 'Si'], ...(isAl.some(Boolean) ? [[AL_COLOR, 'Al'] as [number, string]] : []), [L.color('O'), 'O'], ...(uses.some((u) => u > 1) ? [[0x8a1020, 'bridge'] as [number, string]] : [])];
  return P;
}

// --------------------------------------------------------------------------------------------- defects
export type Defect = 'none' | 'schottky' | 'frenkel' | 'antifrenkel' | 'fcentre' | 'impurity' | 'fe-vacancy' | 'fe-cluster';
export const DEFECTS: Defect[] = ['none', 'schottky', 'frenkel', 'antifrenkel', 'fcentre', 'impurity', 'fe-vacancy', 'fe-cluster'];
export const defectMax: Record<Defect, number> = { none: 0, schottky: 3, frenkel: 3, antifrenkel: 3, fcentre: 3, impurity: 3, 'fe-vacancy': 4, 'fe-cluster': 1 };
const HOST: Record<Defect, string> = { none: 'nacl', schottky: 'nacl', frenkel: 'agcl', antifrenkel: 'fluorite', fcentre: 'nacl', impurity: 'nacl', 'fe-vacancy': 'wustite', 'fe-cluster': 'wustite' };
export interface Ion { el: string; q: number; at: V3; kind?: 'interstitial' | 'foreign' | 'fe3' }
export interface Block { host: Crystal; ions: Ion[]; vacancies: { at: V3; el: string }[]; electrons: V3[]; perfect: number; edge: number }

/** electrically neutral block of 2 × 2 × 2 cells (atoms with 0 ≤ f < 2) with n defects at fixed, well separated sites */
export function defectBlock(kind: Defect, n: number): Block {
  const host = crystal(HOST[kind]);
  const a = host.cell.a;
  const ions: Ion[] = [];
  for (const b of expand(host)) for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 2; z++) ions.push({ el: b.el, q: b.q ?? 0, at: add(b.at, [x, y, z]) });
  const perfect = ions.length;
  const vac: Block['vacancies'] = [];
  const electrons: V3[] = [];
  const m = kind === 'none' ? 0 : Math.min(defectMax[kind], Math.max(0, Math.round(n)));
  const idx = (f: V3) => { const i = ions.findIndex((o) => dist(o.at, f) < 1e-3 && o.kind !== 'interstitial'); if (i < 0) throw new Error('no ion at ' + f.join()); return i; };
  const remove = (f: V3) => { const [o] = ions.splice(idx(f), 1); vac.push({ at: f, el: o.el }); return o; };
  const C: V3[] = [[1.5, 0.5, 0.5], [0.5, 1, 1], [1, 1, 1.5]]; // cation sites of the NaCl type (anion at the origin)
  const X: V3[] = [[0.5, 0.5, 1], [1.5, 1, 1.5], [1, 1.5, 0.5]]; // anion sites
  const cat = ions.find((o) => o.q > 0)!;
  for (let i = 0; i < m; i++) {
    if (kind === 'schottky') { remove(C[i]); remove(X[i]); }
    if (kind === 'frenkel') { const o = remove(C[i]); ions.push({ ...o, at: ([[0.25, 0.25, 0.25], [1.25, 1.25, 0.75], [0.75, 0.25, 1.25]] as V3[])[i], kind: 'interstitial' }); }
    if (kind === 'antifrenkel') { const o = remove(([[0.25, 0.25, 0.75], [1.25, 1.25, 0.75], [0.75, 1.25, 1.75]] as V3[])[i]); ions.push({ ...o, at: ([[1, 0.5, 1], [0.5, 0.5, 1.5], [1.5, 0.5, 0.5]] as V3[])[i], kind: 'interstitial' }); }
    if (kind === 'fcentre') { remove(X[i]); electrons.push(X[i]); }
    if (kind === 'impurity') { const j = idx(([[1.5, 1, 1], [0.5, 0.5, 0.5], [1, 0.5, 1]] as V3[])[i]); ions[j] = { el: 'Ca', q: 2, at: ions[j].at, kind: 'foreign' }; remove(C[i]); }
  }
  if (kind === 'fe-vacancy') {
    const V: V3[] = [...C, [0.5, 0, 1]];
    V.slice(0, m).forEach(remove);
    oxidise(ions, V.slice(0, m), 2);
  }
  if (kind === 'fe-cluster' && m) {
    // 4:1 cluster: one Fe³⁺ in a tetrahedral hole of the O lattice, the four nearest octahedral sites empty
    const t: V3 = [0.75, 0.75, 0.75];
    for (const u of [[-1, -1, -1], [-1, 1, 1], [1, -1, 1], [1, 1, -1]]) remove([t[0] + u[0] / 4, t[1] + u[1] / 4, t[2] + u[2] / 4]);
    ions.push({ el: cat.el, q: 3, at: t, kind: 'interstitial' });
    oxidise(ions, [t], 5);
  }
  return { host, ions: ions.map((o) => ({ ...o, at: mul(o.at, a) })), vacancies: vac.map((o) => ({ ...o, at: mul(o.at, a) })), electrons: electrons.map((o) => mul(o, a)), perfect, edge: a };
}
/** turn the k nearest remaining Fe²⁺ around each centre into Fe³⁺ (positions only for the picture) */
function oxidise(ions: Ion[], centres: V3[], k: number) {
  for (const c of centres) ions.filter((o) => o.el === 'Fe' && o.q === 2 && !o.kind).sort((p, q) => dist(p.at, c) - dist(q.at, c)).slice(0, k).forEach((o) => { o.q = 3; o.kind = 'fe3'; });
}
export interface BlockFacts { charge: number; cations: number; anions: number; ratio: number; fe3: number; densityRatio: number; vacancies: number }
export function blockFacts(b: Block): BlockFacts {
  const mass = b.ions.reduce((s, o) => s + MASS[o.el], 0);
  const full = expand(b.host).reduce((s, o) => s + MASS[o.el], 0) * 8;
  const cations = b.ions.filter((o) => o.q > 0).length;
  const anions = b.ions.filter((o) => o.q < 0).length;
  return { charge: b.ions.reduce((s, o) => s + o.q, 0) - b.electrons.length, cations, anions, ratio: cations / anions, fe3: b.ions.filter((o) => o.el === 'Fe' && o.q === 3).length, densityRatio: mass / full, vacancies: b.vacancies.length };
}
const FE3 = 0x8c2f12;
const CATION_VAC = 0x155e7a;
const ANION_VAC = 0xc8372d;
export function defectPicture(b: Block, fill: boolean, L: Look): Picture {
  const P = blank();
  const mid: V3 = [b.edge * 0.875, b.edge * 0.875, b.edge * 0.875];
  const at = (p: V3) => sub(p, mid);
  const rad = (o: { el: string }) => (b.host.radii?.[o.el] ?? 1) * (fill ? 1 : 0.42);
  const col = (o: Ion) => (o.el === 'Fe' && o.q === 3 ? FE3 : L.color(o.el));
  for (const o of b.ions) P.balls.push({ p: at(o.at), r: o.kind === 'foreign' ? 1.14 * (fill ? 1 : 0.42) : rad(o), c: col(o) });
  if (!fill) {
    const dmin = facts(b.host).dmin;
    for (let i = 0; i < b.ions.length; i++) for (let j = 0; j < i; j++) {
      const [p, q] = [b.ions[i], b.ions[j]];
      if (p.q * q.q < 0 && p.kind !== 'interstitial' && q.kind !== 'interstitial' && dist(p.at, q.at) < dmin * 1.05) P.sticks.push({ a: at(p.at), b: at(q.at), r: 0.06 });
    }
  }
  for (const o of b.ions) if (o.kind === 'interstitial') {
    // the ions around the interstitial site: nearest shell of opposite charge
    const n = b.ions.filter((x) => x.q * o.q < 0).map((x) => ({ x, d: dist(x.at, o.at) })).sort((p, q) => p.d - q.d);
    P.polys.push({ pts: n.filter((x) => x.d < n[0].d * 1.05).map((x) => at(x.x.at)), c: 0xe0a000 });
  }
  for (const x of b.vacancies) {
    const h = b.edge * 0.13;
    const c = b.host.sites.find((s) => s.el === x.el)!.q! > 0 ? CATION_VAC : ANION_VAC;
    P.lines.push(...boxLines(at(sub(x.at, [h, h, h])), [[2 * h, 0, 0], [0, 2 * h, 0], [0, 0, 2 * h]]).map((l) => ({ ...l, c })));
  }
  for (const e of b.electrons) P.balls.push({ p: at(e), r: b.edge * 0.2, c: 0x5b8def, o: 0.45 });
  const seen = new Map<string, number>();
  for (const o of b.ions) seen.set(o.el + SUP(o.q), col(o));
  P.key = [...seen].map(([k, c]): [number, string] => [c, k]);
  if (b.electrons.length) P.key.push([0x5b8def, 'e⁻']);
  if (b.vacancies.some((x) => b.host.sites.find((s) => s.el === x.el)!.q! > 0)) P.key.push([CATION_VAC, 'vc']);
  if (b.vacancies.some((x) => b.host.sites.find((s) => s.el === x.el)!.q! < 0)) P.key.push([ANION_VAC, 'va']);
  return P;
}
/** share of empty sites of one kind in thermal equilibrium for a free energy h − s·T per vacancy (h in eV, s in k_B) */
export const vacancyShare = (h: number, s: number, T: number) => Math.exp(s - h / (8.617333e-5 * T));

// ------------------------------------------------------------------------------------------ item data
export interface CellData { mode: 'cell'; structures: { id: string; label: string; note: string }[] }
export interface LayerData { mode: 'layers'; notes: Record<string, string> }
export interface SilicateData { mode: 'silicate'; units: Record<Silicate, { label: string; note: string }>; source: string }
export interface DefectData { mode: 'defect'; kinds: Partial<Record<Defect, { label: string; note: string; source: string }>>; /** free energy of one vacancy of the Schottky pair: h (eV), s (k_B), melting point (K) */ schottky: { h: number; s: number; Tmax: number; source: string } }
export type CrystalData = CellData | LayerData | RatioData | SilicateData | DefectData | SymmetryData;
