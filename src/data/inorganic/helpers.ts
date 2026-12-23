// Geometry and orbital building blocks for coordination compounds (plain data helpers, no engine code).
import type { ArrowDef, AtomDef, BondDef, Lobe, LpDef, LpMode, OrbitalDef, Vec3 } from '../../engine/types.ts';
import { D2R, basis, tet3, vadd, vfrom, vmul, vnorm } from '../../engine/geom.ts';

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

/* ---------- free molecules and proton transfer ---------- */

/** H₂O (atoms p, pa, pb) whose third tetrahedral direction d is free for a partner; the fourth holds a lone pair */
export function water(p: string, O: Vec3, d: Vec3, roll = 0, hint?: Vec3): Pos {
  const t = tet3(vmul(vnorm(d), -1), hint, roll);
  return { [p]: O, [p + 'a']: vfrom(O, t[0], 0.97), [p + 'b']: vfrom(O, t[1], 0.97) };
}
/** NH₃ (p, pa, pb, pc) with its lone pair along d */
export function ammonia(p: string, N: Vec3, d: Vec3, roll = 0, hint?: Vec3): Pos {
  const t = tet3(vmul(vnorm(d), -1), hint, roll);
  return { [p]: N, ...Object.fromEntries(t.map((u, i) => [p + 'abc'[i], vfrom(N, u, 1.02)])) };
}
/** lone pairs of a water: `p1` towards the partner, `p2` in the last tetrahedral direction */
export const waterLps = (p: string, partner: string, on1 = 1): LpDef[] => [
  { id: p + '1', atom: p, toward: partner, on: on1 },
  { id: p + '2', atom: p, opp: [p + 'a', p + 'b', partner] },
];

/* ---------- water attacking a main-group centre X at the origin along +x (O at ox, or anywhere) ---------- */

/** direction of the O–H that will be given away, and of the O–H that stays */
export const OA: Vec3 = vnorm([0.4, -0.92, 0]);
export const OB: Vec3 = vnorm([0.38, 0.45, 0.81]);
/** H₂O (O, A = acidic H at distance h, Hb) with an optional second water W at distance w along O–A that takes A */
export function attack(ox: number | Vec3, h: number, w?: number): Pos {
  const O: Vec3 = typeof ox === 'number' ? [ox, 0, 0] : ox;
  return { O, A: vfrom(O, OA, h), Hb: vfrom(O, OB, 0.97), ...(w ? water('W', vfrom(O, OA, w), vmul(OA, -1), 30, [0, 0, 1]) : {}) };
}
export const attackAtoms: AtomDef[] = [{ id: 'O', el: 'O' }, { id: 'A', el: 'H' }, { id: 'Hb', el: 'H' }, { id: 'W', el: 'O' }, { id: 'Wa', el: 'H' }, { id: 'Wb', el: 'H' }];
export const attackBonds = (X: string): BondDef[] => [
  { a: X, b: 'O', o: 0 }, { a: 'O', b: 'A', o: 1 }, { a: 'O', b: 'Hb', o: 1 }, { a: 'W', b: 'A', o: 0 }, { a: 'W', b: 'Wa', o: 1 }, { a: 'W', b: 'Wb', o: 1 },
];
/** o1: pair used on X; o2: stays on O; o3: pair left behind by A; W1/W2 on the second water */
export const attackLps = (X: string): LpDef[] => [
  { id: 'o1', atom: 'O', toward: X }, { id: 'o2', atom: 'O', opp: ['A', 'Hb', X] }, { id: 'o3', atom: 'O', toward: 'A', on: 0 }, ...waterLps('W', 'A'),
];
/** n directions at angle th from +x, first one at azimuth `az` measured from +y */
export const crown = (n: number, th: number, az = 90): Vec3[] =>
  Array.from({ length: n }, (_, i) => {
    const f = (az + (360 * i) / n) * D2R;
    return [Math.cos(th * D2R), Math.sin(th * D2R) * Math.cos(f), Math.sin(th * D2R) * Math.sin(f)];
  });

/* ---------- halogen transfer along the x axis ---------- */

/** the three lone pairs of a halogen (ids k0…k2); ang 70.5 = terminal, 90 = in the plane across a three-centre bond */
export const halSpec = (id: string, from: string, ang = 70.5): Record<string, LpMode> =>
  Object.fromEntries([0, 120, 240].map((az, i) => [`${id}${i}`, { away: from, ang, az, hint: [0, 1, 0] as Vec3 }]));
export const hal3 = (id: string, from: string): LpDef[] => Object.entries(halSpec(id, from)).map(([k, m]) => ({ id: k, atom: id, ...m }) as LpDef);
/** nucleophile Nu, attacked atom X, leaving group L: lone pair of Nu with σ* of X–L */
export const sigmaStar = (id: string, Nu: string, X: string, L: string, s = 1): OrbitalDef => ({
  id,
  lobes: [
    { at: Nu, toward: X, len: 1.3 * s, w: 0.85 * s, ph: 1 }, { at: X, away: L, len: 1.3 * s, w: 0.9 * s, ph: 1 }, { at: X, toward: L, len: 0.65 * s, w: 0.5 * s, ph: -1 },
    { at: L, toward: X, len: 0.7 * s, w: 0.5 * s, ph: 1 }, { at: L, away: X, len: 1.0 * s, w: 0.65 * s, ph: -1 },
  ],
  nodes: [{ between: [X, L], r: 0.7 * s }],
});

/** orbitals of a proton transfer D–H···A: lone pair of A with σ* of D–H (in phase between A and H) */
export const protonOrbs = (D: string, H: string, A: string, scale = 1): Lobe[] => [
  { at: A, toward: H, len: 1.15 * scale, w: 0.8 * scale, ph: 1 },
  { at: H, toward: A, len: 0.7 * scale, w: 0.6 * scale, ph: 1 },
  { at: D, toward: H, len: 0.75 * scale, w: 0.5 * scale, ph: -1 },
  { at: D, away: H, len: 0.65 * scale, w: 0.45 * scale, ph: 1 },
];
/** the two arrows of a proton transfer */
export const protonArrows = (D: string, H: string, A: string, lp: string, side: Vec3 = [0, 1, 0]): ArrowDef[] => [
  { id: `${A}${H}`, from: { lp }, to: { atom: H }, side },
  { id: `${D}${H}`, from: { bond: [D, H] }, to: { atom: D }, side },
];
