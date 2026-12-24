// Coordinates of common fragments for the "fragments" mode of mo-diagram (Å). Metal at the origin, the ligand of
// interest on the positive z axis.
import type { Atom, V3 } from './eht.ts';

const RAD = Math.PI / 180;
/** unit vector from the polar angle (from +z) and the azimuth (from +x), degrees */
export const dir = (theta: number, phi = 0): V3 => [Math.sin(theta * RAD) * Math.cos(phi * RAD), Math.sin(theta * RAD) * Math.sin(phi * RAD), Math.cos(theta * RAD)];
export const along = (u: V3, r: number, from: V3 = [0, 0, 0]): V3 => [from[0] + u[0] * r, from[1] + u[1] * r, from[2] + u[2] * r];
export const spin = (p: V3, deg: number): V3 => { const c = Math.cos(deg * RAD); const s = Math.sin(deg * RAD); return [c * p[0] - s * p[1], s * p[0] + c * p[1], p[2]]; };

export class Mol {
  atoms: Atom[] = [];
  sticks: [number, number][] = [];
  add(el: string, at: V3, to?: number): number {
    this.atoms.push({ el, at });
    if (to !== undefined) this.sticks.push([to, this.atoms.length - 1]);
    return this.atoms.length - 1;
  }
  /** linear M–C–O along a direction */
  co(u: V3, mc: number, co: number, metal = 0): number {
    const c = this.add('C', along(u, mc), metal);
    this.add('O', along(u, mc + co), c);
    return c;
  }
}

export const OCTAHEDRON: V3[] = [dir(0), dir(180), dir(90, 0), dir(90, 90), dir(90, 180), dir(90, 270)];

/** ethylene side-on above the metal, midpoint at height z; C=C along y for rot = 0; `back` = bending of the CH₂ groups away from the metal (°) */
export function ethylene(m: Mol, z: number, rot: number, cc: number, back = 15, metal = 0): number {
  const end = (s: number) => {
    const c = m.add('C', spin([0, (s * cc) / 2, z], rot), metal);
    for (const h of [-1, 1]) m.add('H', spin([h * 0.927, s * (cc / 2 + 0.56 * Math.cos(back * RAD)), z + 0.56 * Math.sin(back * RAD)], rot), c);
    return c;
  };
  const a = end(1);
  const b = end(-1);
  m.sticks.push([a, b]);
  return a;
}
/** PH₃ along a direction: P–H 1.42 Å, M–P–H 115°; `phi` turns the hydrogens about the M–P axis */
export function phosphine(m: Mol, theta: number, phi: number, mp: number, turn = 0, metal = 0): void {
  const u = dir(theta, phi);
  const p = m.add('P', along(u, mp), metal);
  const e1 = dir(theta + 90, phi);
  const e2: V3 = [u[1] * e1[2] - u[2] * e1[1], u[2] * e1[0] - u[0] * e1[2], u[0] * e1[1] - u[1] * e1[0]];
  for (const k of [0, 120, 240]) {
    const c = Math.cos((k + turn) * RAD) * Math.sin(65 * RAD);
    const s = Math.sin((k + turn) * RAD) * Math.sin(65 * RAD);
    m.add('H', along([u[0] * Math.cos(65 * RAD) + c * e1[0] + s * e2[0], u[1] * Math.cos(65 * RAD) + c * e1[1] + s * e2[1], u[2] * Math.cos(65 * RAD) + c * e1[2] + s * e2[2]], 1.42, along(u, mp)), p);
  }
}
/** three CO ligands below the metal, 90° apart, the first one at azimuth `at` */
export function tricarbonyl(m: Mol, mc: number, co: number, at: number): void {
  for (const k of [0, 120, 240]) m.co(dir(180 - 54.7356, at + k), mc, co);
}
