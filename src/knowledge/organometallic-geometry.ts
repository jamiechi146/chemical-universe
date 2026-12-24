// Geometries and parameters shared by the "fragments" items on metallocenes, carbenes, isolobal fragments and
// metal–metal bonds (coordinates in Å, z upwards; no DOM).
import type { Atom, Shell } from './eht.ts';
import { Mol, along, dir, spin } from './fragment-geometry.ts';

const RAD = Math.PI / 180;
export type Built = { atoms: Atom[]; split: number; sticks: [number, number][] };
const done = (m: Mol, split: number): Built => ({ atoms: m.atoms, split, sticks: m.sticks });

/**
 * Main-group parameters that belong to the metal parameters of eht-metals.ts (same YAeHMOP file). The values of C and O
 * are printed as well in Albright, Burdett, Whangbo, 2nd ed., problems 6.1 and 6.2. With them the carbon 2p level
 * lies closer to the metal d levels than with the experimental values of eht-params.ts.
 */
export const YAEHMOP_LIGANDS: Record<string, Shell[]> = {
  H: [{ n: 1, l: 0, H: -13.6, z: 1.3 }],
  C: [{ n: 2, l: 0, H: -21.4, z: 1.625 }, { n: 2, l: 1, H: -11.4, z: 1.625 }],
  O: [{ n: 2, l: 0, H: -32.3, z: 2.275 }, { n: 2, l: 1, H: -14.8, z: 2.275 }],
  Cl: [{ n: 3, l: 0, H: -26.3, z: 2.183 }, { n: 3, l: 1, H: -14.2, z: 1.733 }],
};

/** M(C5H5)2: d = M–C distance, twist = angle between the rings (0 eclipsed, 36 staggered); fivefold axis = z */
export function sandwich(M: string, d: number, twist: number, CC = 1.43, CH = 1.09): Built {
  const m = new Mol();
  m.add(M, [0, 0, 0]);
  const r = CC / 2 / Math.sin(36 * RAD);
  const h = Math.sqrt(d * d - r * r);
  for (const s of [1, -1]) ring(m, (x, y) => [x, y, s * h], (s * twist) / 2, r, CH);
  return done(m, 1);
}
function ring(m: Mol, put: (x: number, y: number) => [number, number, number], phi: number, r: number, CH: number) {
  const c = [0, 1, 2, 3, 4].map((k) => { const u = dir(90, 72 * k + phi); return m.add('C', put(r * u[0], r * u[1]), 0); });
  c.forEach((i, k) => {
    m.sticks.push([i, c[(k + 1) % 5]]);
    const u = dir(90, 72 * k + phi);
    m.add('H', put((r + CH) * u[0], (r + CH) * u[1]), i);
  });
}
/**
 * bent M(C5H5)2 with eclipsed rings: `bend` = 180° − (centroid–M–centroid angle). Twofold axis = z, the rings lie at
 * ±x and tilt towards −z, so that the open side is up; further ligands would lie in the yz plane.
 */
export function bentSandwich(M: string, d: number, bend: number, CC = 1.43, CH = 1.09): Built {
  const m = new Mol();
  m.add(M, [0, 0, 0]);
  const r = CC / 2 / Math.sin(36 * RAD);
  const h = Math.sqrt(d * d - r * r);
  const c = Math.cos((bend / 2) * RAD);
  const q = Math.sin((bend / 2) * RAD);
  // ring normal n = (±c, 0, −q); in-plane axes y and t = (±q, 0, c); one atom of each ring points to the open side
  for (const s of [1, -1]) ring(m, (x, y) => [s * (h * c + x * q), y, -h * q + x * c], 0, r, CH);
  return done(m, 1);
}

export { Mol, along, dir, spin };

/** (CO)₄(trans ligand)M–X skeleton of a square pyramid with the vacancy on +z; `trans` = 'CO' or a halogen at distance dt */
export function pyramid(M: string, MC: number, CO: number, trans: 'CO' | 'Cl' = 'CO', dt = MC): Mol {
  const m = new Mol();
  const k = m.add(M, [0, 0, 0]);
  for (let i = 0; i < 4; i++) m.co(dir(90, 90 * i), MC, CO, k);
  if (trans === 'CO') m.co(dir(180), dt, CO, k);
  else m.add(trans, along(dir(180), dt), k);
  return m;
}
/** three CH3 groups below the xy plane, one of them in the xz plane, M–CH3 staggered; `theta` = polar angle of M–C */
export function threeMethyls(m: Mol, metal: number, MC: number, theta: number, CH = 1.09): void {
  for (const phi of [180, 60, -60]) {
    const u = dir(theta, phi);
    const c = m.add('C', along(u, MC), metal);
    // u and two perpendicular directions; tetrahedral CH3
    const e = dir(theta - 90, phi);
    const f: [number, number, number] = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
    for (const a of [0, 120, 240]) {
      const q = [0, 1, 2].map((i) => u[i] / 3 + (Math.sqrt(8) / 3) * (Math.cos(a * RAD) * e[i] + Math.sin(a * RAD) * f[i])) as [number, number, number];
      m.add('H', along(q, CH, along(u, MC)), c);
    }
  }
}
/** [M2X8]: metals on z, one MX4 group turned by `twist` against the other (0 eclipsed, 45 staggered); x is a C2 axis */
export function dimerX8(M: string, X: string, MM: number, MX: number, angle: number, twist: number): Built {
  const m = new Mol();
  for (const s of [-1, 1]) {
    const k = m.add(M, [0, 0, (s * MM) / 2]);
    for (let i = 0; i < 4; i++) {
      const u = dir(angle, 90 * i + (s * twist) / 2);
      m.add(X, [MX * u[0], MX * u[1], s * (MM / 2 - MX * u[2])], k);
    }
  }
  m.sticks.push([0, 5]);
  return done(m, 5);
}
/** adds a carbene CH(R), R = H or OH, in the xz plane at distance d on +z of the first atom; returns the finished system */
export function carbene(m: Mol, d: number, R: 'H' | 'OH'): Built {
  const split = m.atoms.length;
  const at: [number, number, number] = [0, 0, d];
  const c = m.add('C', at, 0);
  if (R === 'OH') {
    const o = m.add('O', along(dir(60, 0), 1.33, at), c);
    m.add('H', along(dir(0), 0.96, m.atoms[o].at), o);
  } else m.add('H', along(dir(60, 0), 1.09, at), c);
  m.add('H', along(dir(60, 180), 1.09, at), c);
  return done(m, split);
}
/** AHn fragment left when 4 − n hydrogens (on the +z side) are taken from a tetrahedral molecule */
export function hydride(A: string, n: 1 | 2 | 3, AH: number): Built {
  const m = new Mol();
  m.add(A, [0, 0, 0]);
  const T = 109.4712;
  const at = n === 3 ? [dir(T, 0), dir(T, 120), dir(T, 240)] : n === 2 ? [dir(180 - T / 2, 90), dir(180 - T / 2, 270)] : [dir(180)];
  for (const u of at) m.add('H', along(u, AH), 0);
  return done(m, 1);
}
/** M(CO)n fragment left when 6 − n ligands (on the +z side) are taken from an octahedron */
export function carbonylFragment(M: string, n: 3 | 4 | 5, MC: number, CO: number): Built {
  const m = new Mol();
  m.add(M, [0, 0, 0]);
  const X = 54.7356;
  // n = 4: the vacancies lie in the xz plane at 45° from z, two CO on ±y
  const at = n === 5 ? [dir(180), dir(90, 0), dir(90, 90), dir(90, 180), dir(90, 270)] : n === 4 ? [dir(90, 90), dir(90, 270), dir(135, 0), dir(135, 180)] : [dir(180 - X, 0), dir(180 - X, 120), dir(180 - X, 240)];
  for (const u of at) m.co(u, MC, CO);
  return done(m, 1);
}
