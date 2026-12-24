// VSEPR model (pure functions). Every electron domain is a point on a sphere round the central atom; for equal
// domains the arrangement of least repulsion (sum of 1/r^n) is the usual polyhedron, which relax() reproduces
// from any start. Lone pairs then take the positions with the fewest 90 degree contacts. How much the bond angles
// shrink is NOT computed: giving lone pairs a larger weight in the same sum closes the angles of NH3 and H2O, but
// opens the equatorial angle of SF4 above 120 degrees (measured: 101.6), so measured angles are used instead.
import type { Vec } from './symmetry.ts';

export const EXPONENT = 6;

/** starting directions: the ideal polyhedra (SN 2-6), first the two axial positions of the bipyramid / octahedron */
export function idealDomains(sn: number): Vec[] {
  const ring = (n: number, z = 0): Vec[] => Array.from({ length: n }, (_, i) => {
    const r = Math.sqrt(1 - z * z);
    return [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n), z] as Vec;
  });
  const up: Vec = [0, 0, 1];
  const down: Vec = [0, 0, -1];
  if (sn === 2) return [up, down];
  if (sn === 3) return ring(3);
  if (sn === 4) return [up, ...ring(3, -1 / 3)];
  if (sn === 5) return [up, down, ...ring(3)];
  return [up, down, ...ring(4)];
}

const dist = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export function energy(p: Vec[], w: number[]): number {
  let e = 0;
  for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) e += (w[i] * w[j]) / dist(p[i], p[j]) ** EXPONENT;
  return e;
}

/** steepest descent on the sphere with step control; `nudge` leaves saddle points (e.g. an axial lone pair) */
export function relax(start: Vec[], w: number[], nudge = 0): Vec[] {
  const rnd = (i: number, k: number) => Math.sin(12.9898 * (i + 1) + 78.233 * (k + 1)) * nudge;
  const unit = (v: Vec): Vec => {
    const l = Math.hypot(...v);
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  let p = start.map((v, i) => unit([v[0] + rnd(i, 0), v[1] + rnd(i, 1), v[2] + rnd(i, 2)]));
  let e = energy(p, w);
  let h = 0.05;
  for (let it = 0; it < 6000 && h > 1e-12; it++) {
    const g = p.map((a, i) => {
      const f: Vec = [0, 0, 0];
      p.forEach((b, j) => {
        if (i === j) return;
        const c = (EXPONENT * w[i] * w[j]) / dist(a, b) ** (EXPONENT + 2);
        for (let k = 0; k < 3; k++) f[k] += c * (a[k] - b[k]);
      });
      const r = f[0] * a[0] + f[1] * a[1] + f[2] * a[2];
      return [f[0] - r * a[0], f[1] - r * a[1], f[2] - r * a[2]] as Vec;
    });
    if (Math.max(...g.map((v) => Math.hypot(...v))) < 1e-9) break;
    const q = p.map((a, i) => unit([a[0] + h * g[i][0], a[1] + h * g[i][1], a[2] + h * g[i][2]]));
    const e2 = energy(q, w);
    if (e2 < e) {
      p = q;
      e = e2;
      h *= 1.3;
    } else h *= 0.4;
  }
  return p;
}

export const angle = (a: Vec, b: Vec) => (Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b))))) * 180) / Math.PI;

/** ways of giving e of the SN positions to lone pairs that differ by their sets of angles */
export interface Placement {
  /** positions (indices of idealDomains) taken by lone pairs */
  lone: number[];
  /** numbers of 90 degree contacts in the undistorted polyhedron */
  lplp90: number;
  lpbp90: number;
  bpbp90: number;
}
/** best first: fewest lp-lp contacts at 90 degrees, then fewest lp-bp contacts (Miessler, section 3.2.1) */
export function placements(sn: number, e: number): Placement[] {
  const p = idealDomains(sn);
  const out = new Map<string, Placement>();
  for (let mask = 0; mask < 1 << sn; mask++) {
    const lone = p.map((_, i) => i).filter((i) => mask & (1 << i));
    if (lone.length !== e) continue;
    const key: number[][] = [[], [], []];
    for (let i = 0; i < sn; i++) for (let j = 0; j < i; j++) key[Number(lone.includes(i)) + Number(lone.includes(j))].push(Math.round(angle(p[i], p[j])));
    const k = JSON.stringify(key.map((x) => x.sort((a, b) => a - b)));
    if (out.has(k)) continue;
    const n90 = (x: number[]) => x.filter((a) => a === 90).length;
    out.set(k, { lone, bpbp90: n90(key[0]), lpbp90: n90(key[1]), lplp90: n90(key[2]) });
  }
  return [...out.values()].sort((a, b) => a.lplp90 - b.lplp90 || a.lpbp90 - b.lpbp90);
}

export interface Domains {
  bonds: Vec[];
  lone: Vec[];
}
export const idealShape = (sn: number, pl: Placement): Domains => {
  const p = idealDomains(sn);
  return { bonds: p.filter((_, i) => !pl.lone.includes(i)), lone: pl.lone.map((i) => p[i]) };
};

const add = (a: Vec, b: Vec, s = 1): Vec => [a[0] + s * b[0], a[1] + s * b[1], a[2] + s * b[2]];
const unit = (v: Vec): Vec => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
/** direction at `deg` from the axis u, on the side of b */
const tilt = (u: Vec, b: Vec, deg: number): Vec => {
  const side = unit(add(b, u, -(b[0] * u[0] + b[1] * u[1] + b[2] * u[2])));
  const r = (deg * Math.PI) / 180;
  return [0, 1, 2].map((k) => Math.cos(r) * u[k] + Math.sin(r) * side[k]) as Vec;
};
/**
 * Bond directions with measured angles, in the frame of the ideal shape. `a` holds the independent angles:
 * bent and pyramidal [X-A-X]; seesaw [axial-A-axial, equatorial-A-equatorial]; T [axial-A-equatorial];
 * square pyramid [apical-A-basal]; other shapes are fixed by symmetry and need none.
 * Lone pairs stay at the ideal positions (their directions cannot be measured).
 */
export function measuredShape(x: number, e: number, pl: Placement, a: number[]): Domains {
  const s = idealShape(x + e, pl);
  const b = s.bonds;
  const key = `${x}${e}`;
  if (key === '21' || key === '22') {
    const u = unit(add(b[0], b[1]));
    return { ...s, bonds: b.map((v) => tilt(u, v, a[0] / 2)) };
  }
  if (key === '31') {
    const u = unit(add([0, 0, 0], s.lone[0], -1));
    const th = (Math.asin(Math.sin((a[0] * Math.PI) / 360) / Math.sin(Math.PI / 3)) * 180) / Math.PI;
    return { ...s, bonds: b.map((v) => tilt(u, v, th)) };
  }
  if (key === '41') {
    const u = unit(add([0, 0, 0], s.lone[0], -1));
    return { ...s, bonds: b.map((v) => tilt(u, v, (Math.abs(v[2]) > 0.9 ? a[0] : a[1]) / 2)) };
  }
  if (key === '32') return { ...s, bonds: b.map((v) => (Math.abs(v[2]) > 0.9 ? tilt(b[2], v, a[0]) : v)) };
  if (key === '51') return { ...s, bonds: b.map((v, i) => (i === 0 ? v : tilt(b[0], v, a[0]))) };
  return s;
}

export interface AngleGroup {
  value: number;
  count: number;
  /** the pairs of bonds that enclose this angle */
  pairs: [number, number][];
}
/** groups equal angles (within tol degrees), ascending */
export function groupAngles(b: Vec[], tol = 0.15): AngleGroup[] {
  const all = b.flatMap((u, i) => b.slice(0, i).map((v, j) => ({ value: angle(u, v), pair: [j, i] as [number, number] }))).sort((p, q) => p.value - q.value);
  const out: AngleGroup[] = [];
  for (const x of all) {
    const l = out.at(-1);
    if (l && Math.abs(l.value - x.value) < tol) {
      l.count++;
      l.pairs.push(x.pair);
    } else out.push({ value: x.value, count: 1, pairs: [x.pair] });
  }
  return out;
}

/* ---------- data of the "vsepr" mode of the type "molecule-3d" ---------- */
export interface VseprExample {
  id: string;
  name: string;
  centre: string;
  outer: string;
  x: number;
  e: number;
  /** valence electrons of the free central atom, charge of the species, order of each bond in the usual Lewis structure */
  valence: number;
  charge: number;
  order: number;
  /** electrons each outer atom needs to complete its shell (H and halogens 1, O 2) */
  need: number;
  /** measured angles (see measuredShape); empty when symmetry fixes them */
  angles: number[];
  source: string;
}
export interface VseprData {
  mode: 'vsepr';
  examples: VseprExample[];
}
/** lone pairs on the central atom from the electron count: (V - q - sum of needs) / 2 */
export const lonePairs = (m: VseprExample) => (m.valence - m.charge - m.x * m.need) / 2;
export const formalCharge = (m: VseprExample) => m.valence - 2 * m.e - m.x * m.order;
export const shapesOf = (d: VseprData) => [...new Set(d.examples.map((m) => `${m.x},${m.e}`))].map((s) => s.split(',').map(Number) as [number, number]);
