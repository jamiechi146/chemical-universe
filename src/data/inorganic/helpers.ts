// Geometry and orbital building blocks for coordination compounds (plain data helpers, no engine code).
import type { AtomDef, BondDef, Lobe, Vec3 } from '../../engine/types.ts';
import { D2R, basis, vadd, vfrom, vmul, vnorm } from '../../engine/geom.ts';

export type Pos = Record<string, Vec3>;

/** n directions at `ang`° from the axis d, spread evenly around it */
function cone(d: Vec3, n: number, ang: number, roll: number): Vec3[] {
  const [u, a, b] = basis(vnorm(d));
  return Array.from({ length: n }, (_, i) => {
    const t = (roll + (360 * i) / n) * D2R;
    return vadd(vmul(u, Math.cos(ang * D2R)), vmul(vadd(vmul(a, Math.cos(t)), vmul(b, Math.sin(t))), Math.sin(ang * D2R)));
  });
}

/** a ligand named p: donor atom p, hydrogens pa, pb (pc) */
export type Kind = 'NH3' | 'H2O';
export const ligAtoms = (p: string, kind: Kind): AtomDef[] => [
  { id: p, el: kind === 'NH3' ? 'N' : 'O' },
  ...(kind === 'NH3' ? ['a', 'b', 'c'] : ['a', 'b']).map((s) => ({ id: p + s, el: 'H' })),
];
export const ligBonds = (p: string, kind: Kind): BondDef[] => (kind === 'NH3' ? ['a', 'b', 'c'] : ['a', 'b']).map((s) => ({ a: p, b: p + s, o: 1 }));
export const ligIds = (p: string, kind: Kind) => ligAtoms(p, kind).map((a) => a.id);

/** NH₃ or H₂O with its donor atom at O and the hydrogens pointing away along d */
export function ligand(p: string, kind: Kind, O: Vec3, d: Vec3, roll = 0): Pos {
  const out: Pos = { [p]: O };
  const hs = kind === 'NH3' ? cone(d, 3, 70.5, roll) : cone(d, 2, 52.3, roll);
  hs.forEach((h, i) => (out[p + 'abc'[i]] = vfrom(O, h, kind === 'NH3' ? 1.02 : 0.97)));
  return out;
}

/** the same, placed at distance r from the metal M along d */
export const bound = (p: string, kind: Kind, M: Vec3, d: Vec3, r: number, roll = 0): Pos => ligand(p, kind, vfrom(M, d, r), d, roll);

/** d(z²) at a metal: two lobes along ±dir and the collar of opposite phase (qualitative) */
export const dz2 = (at: string, dir: Vec3, ph: 1 | -1, len = 1.3, w = 0.8): Lobe[] => [
  { at, dir, len, w, ph },
  { at, dir: vmul(dir, -1), len, w, ph },
  { at, dir, shape: 'ring', len: len * 0.52, w: len * 0.3, ph: -ph as 1 | -1 },
];

/** four-lobed d orbital with lobes along ±u (phase ph) and ±v (opposite phase) */
export const d4 = (at: string, u: Vec3, v: Vec3, ph: 1 | -1, len = 1.2, w = 0.7): Lobe[] => [
  { at, dir: u, len, w, ph },
  { at, dir: vmul(u, -1), len, w, ph },
  { at, dir: v, len, w, ph: -ph as 1 | -1 },
  { at, dir: vmul(v, -1), len, w, ph: -ph as 1 | -1 },
];
