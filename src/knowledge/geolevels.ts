// Curves for the "levels" mode of the correlation-diagram type (pure functions, no DOM): orbital levels of a molecule
// along one geometrical parameter, with the geometry and the shape of an orbital at every point.
//   ah2, ah3   Walsh diagrams of AH₂ and AH₃ against the angle H–A–H (extended Hückel, parameters of eht-params.ts)
//   ml4        square-planar → tetrahedral ML₄ along the D2d path (spreading), model ligand H (extended Hückel)
//   ml4no      square-pyramidal ML₄(NO) against the angle M–N–O, model ligand H (extended Hückel)
//   oct        tetragonal distortion of an octahedron: angular overlap model (src/engine/dlevels.ts), units e_σ
// Extended Hückel levels are computed per irreducible representation of the group that is kept along the whole path, so
// curves are followed by symmetry; the names at the two ends come from overlap with the orbitals of the higher group.
import { aomMatrix } from '../engine/dlevels.ts';
import type { Vec3 } from '../engine/types.ts';
import { fillSets, type CurveSet, type Shape } from './correlation.ts';
import { aos, type Ao, type Atom, type Shell } from './eht.ts';
import { VALENCE } from './eht-params.ts';
import { PARTS } from './orbital-names.ts';
import { solveSym, type GroupId, type SymResult } from './symmetry-mo.ts';

/**
 * Extended Hückel parameters of metals as listed in the parameter file of the program YAeHMOP (eht_parms.dat,
 * github.com/greglandrum/yaehmop); energies in eV. The file does not name the original papers.
 */
export const METAL: Record<string, Shell[]> = {
  Ni: [{ n: 4, l: 0, H: -10.95, z: 2.1 }, { n: 4, l: 1, H: -6.27, z: 2.1 }, { n: 3, l: 2, H: -14.2, z: 5.75, z2: 2.3, c1: 0.5683, c2: 0.6292 }],
  Ir: [{ n: 6, l: 0, H: -11.36, z: 2.5 }, { n: 6, l: 1, H: -4.5, z: 2.2 }, { n: 5, l: 2, H: -12.17, z: 5.796, z2: 2.557, c1: 0.6698, c2: 0.586 }],
};
const PAR: Record<string, Shell[]> = { ...VALENCE, ...METAL };

export type Build =
  | { kind: 'ah2' | 'ah3'; el: string; r: number }
  | { kind: 'ml4'; el: string; L: string; r: number }
  /** tilt: angle N–M–L; rN = M–N, rO = N–O */
  | { kind: 'ml4no'; el: string; L: string; r: number; rN: number; rO: number; tilt: number }
  /** r = distance of the undistorted octahedron */
  | { kind: 'oct'; el: string; L: string; r: number };
export interface GeoOptions { /** e_π / e_σ */ ep: number; /** κ = e_ds / e_σ: admixture of the metal s orbital into z² */ ds: number }

/* ---------- geometry ---------- */
const rad = Math.PI / 180;
const ring = (el: string, rho: number, z: number): Atom[] => [90, 210, 330].map((a) => ({ el, at: [rho * Math.cos(a * rad), rho * Math.sin(a * rad), z] }));
/**
 * Tetragonal octahedron with the ratio q = r(axial)/r(equatorial). e_σ falls off as r⁻⁵; the sum of e_σ over the six
 * ligands is kept constant (as the bond valence sum is), so what the axial bonds lose the equatorial ones gain.
 * a, e: e_σ of an axial and an equatorial ligand relative to the regular octahedron; ax, eq: their distances.
 */
export function tetragonal(q: number, r = 1) { const e = 3 / (2 + q ** -5), a = e * q ** -5; return { a, e, ax: r * a ** -0.2, eq: r * e ** -0.2 }; }

export function atomsAt(b: Build, x: number): Atom[] {
  if (b.kind === 'ah2') { const s = b.r * Math.sin((x / 2) * rad), c = b.r * Math.cos((x / 2) * rad); return [{ el: b.el, at: [0, 0, 0] }, { el: 'H', at: [s, 0, -c] }, { el: 'H', at: [-s, 0, -c] }]; }
  if (b.kind === 'ah3') { const rho = (2 * b.r * Math.sin((x / 2) * rad)) / Math.sqrt(3); return [{ el: b.el, at: [0, 0, 0] }, ...ring('H', rho, -Math.sqrt(Math.max(0, b.r ** 2 - rho ** 2)))]; }
  if (b.kind === 'ml4') { const s = b.r * Math.sin((x / 2) * rad), c = b.r * Math.cos((x / 2) * rad); return [{ el: b.el, at: [0, 0, 0] }, { el: b.L, at: [s, 0, c] }, { el: b.L, at: [-s, 0, c] }, { el: b.L, at: [0, s, -c] }, { el: b.L, at: [0, -s, -c] }]; }
  if (b.kind === 'ml4no') {
    const s = b.r * Math.sin(b.tilt * rad), c = b.r * Math.cos(b.tilt * rad), t = (180 - x) * rad;
    return [{ el: b.el, at: [0, 0, 0] }, { el: b.L, at: [s, 0, c] }, { el: b.L, at: [-s, 0, c] }, { el: b.L, at: [0, s, c] }, { el: b.L, at: [0, -s, c] }, { el: 'N', at: [0, 0, b.rN] }, { el: 'O', at: [b.rO * Math.sin(t), 0, b.rN + b.rO * Math.cos(t)] }];
  }
  if (b.kind !== 'oct') throw new Error('unknown model');
  const { ax, eq } = tetragonal(x, b.r);
  return [{ el: b.el, at: [0, 0, 0] }, ...([[eq, 0, 0], [-eq, 0, 0], [0, eq, 0], [0, -eq, 0], [0, 0, ax], [0, 0, -ax]] as Atom['at'][]).map((at) => ({ el: b.L, at }))];
}
export const sticksOf = (b: Build): [number, number][] => (b.kind === 'ml4no' ? [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [5, 6]] : Array.from({ length: { ah2: 2, ah3: 3, ml4: 4, oct: 6 }[b.kind] }, (_, i) => [0, i + 1] as [number, number]));

/* ---------- symmetry along the path and at its ends ---------- */
export const TETRAHEDRAL = 2 * Math.acos(1 / Math.sqrt(3)) / rad;
/** AH₂ is linear along x: labels of D∞h from those of the subgroup D2h */
const LINEAR_X: Record<string, string> = { ag: 'σg', b3u: 'σu', b1u: 'πu', b2u: 'πu', b1g: 'πg', b2g: 'πg' };
interface End { x: number; group: GroupId; label: string; map?: Record<string, string> }
export const PATH: Record<Exclude<Build['kind'], 'oct'>, { group: GroupId; label: string; ends: End[] }> = {
  ah2: { group: 'C2v', label: 'C₂ᵥ', ends: [{ x: 180, group: 'D2h', label: 'D∞ₕ', map: LINEAR_X }] },
  ah3: { group: 'C3v', label: 'C₃ᵥ', ends: [{ x: 120, group: 'D3h', label: 'D₃ₕ' }] },
  ml4: { group: 'D2d', label: 'D₂d', ends: [{ x: TETRAHEDRAL, group: 'Td', label: 'T_d' }, { x: 180, group: 'D4h', label: 'D₄ₕ' }] },
  ml4no: { group: 'Cs', label: 'Cₛ', ends: [{ x: 180, group: 'C4v', label: 'C₄ᵥ' }] },
};

/* ---------- levels ---------- */
export interface GeoLine { id: string; irrep: string; deg: number; y: number[]; /** names at the two ends of the range */ ends: [string, string] }
export interface GeoCurves { x: number[]; lines: GeoLine[]; groups: [string, string] }

export const solveAt = (b: Build, x: number, g?: GroupId): SymResult => {
  if (b.kind === 'oct') throw new Error('no extended Hückel calculation for this model');
  const at = atomsAt(b, x);
  return solveSym(at, aos(at, PAR), g ?? PATH[b.kind].group);
};
const dot = (a: number[], S: number[][], b: number[]) => a.reduce((s, x, i) => (x ? s + x * S[i].reduce((q, v, j) => q + v * b[j], 0) : s), 0);

/** names of the orbitals of the path group in a group of higher symmetry (same geometry) */
export function endNames(b: Build, end: End): Record<string, string> {
  const low = solveAt(b, end.x), high = solveAt(b, end.x, end.group);
  const out: Record<string, string> = {};
  for (const l of low.levels) {
    let best = 0;
    for (const h of high.levels) {
      const w = l.mos.reduce((s, a) => s + h.mos.reduce((q, c) => q + dot(a, low.S, c) ** 2, 0), 0) / l.deg;
      if (w > best) { best = w; const m = h.id.match(/^(\d+)(.*)$/)!; out[l.id] = m[1] + (end.map?.[m[2]] ?? m[2]); }
    }
    if (best < 0.98) throw new Error(`${l.id} has no counterpart in ${end.group} (${best.toFixed(3)})`);
  }
  return out;
}

/** harmonic restoring energy ½·K·(e_eq − 1)², in units of e_σ: stands for everything else (illustrative) */
export const STIFF = 27;
export const D_LINES = [
  { id: 'z2', irrep: 'a1g', deg: 1, k: [0] },
  { id: 'x2-y2', irrep: 'b1g', deg: 1, k: [1] },
  { id: 'xz/yz', irrep: 'eg', deg: 2, k: [2, 3] },
  { id: 'xy', irrep: 'b2g', deg: 1, k: [4] },
] as const;
/** d levels of the tetragonal octahedron in units of e_σ of the regular one; order of D_LINES */
export function tetragonalLevels(q: number, o: GeoOptions): number[] {
  const { a, e } = tetragonal(q);
  const L = ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as Vec3[]).map((dir) => { const f = dir[2] ? a : e; return { dir, s: f, p: o.ep * f }; });
  const M = aomMatrix(L);
  // s and z² mix through the ligands: (Σ √e_ds F_σ(z²))² = κ(2√a − 2√e)², zero in the regular octahedron
  return D_LINES.map(({ id, k }) => M[k[0]][k[0]] - (id === 'z2' ? o.ds * (2 * Math.sqrt(a) - 2 * Math.sqrt(e)) ** 2 : 0));
}
export const elastic = (q: number) => 0.5 * STIFF * (tetragonal(q).e - 1) ** 2;

export const grid = (lo: number, hi: number, n: number) => Array.from({ length: n + 1 }, (_, i) => (i === n ? hi : lo + ((hi - lo) * i) / n));
export function geoCurves(b: Build, x: number[], o: GeoOptions): GeoCurves {
  if (b.kind === 'oct') {
    const E = x.map((q) => tetragonalLevels(q, o));
    return { x, lines: D_LINES.map((l, i) => ({ id: l.id, irrep: l.irrep, deg: l.deg, y: E.map((e) => e[i]), ends: [l.irrep, l.irrep] })), groups: ['D₄ₕ', 'D₄ₕ'] };
  }
  const P = PATH[b.kind];
  const R = x.map((q) => solveAt(b, q));
  const names = [x[0], x[x.length - 1]].map((q) => { const e = P.ends.find((k) => Math.abs(k.x - q) < 1e-6); return e ? { n: endNames(b, e), g: e.label } : { n: {} as Record<string, string>, g: P.label }; });
  return { x, lines: R[0].levels.map((l) => ({ id: l.id, irrep: l.irrep, deg: l.deg, y: R.map((r) => r.levels.find((k) => k.id === l.id)!.E), ends: [names[0].n[l.id] ?? l.id, names[1].n[l.id] ?? l.id] })), groups: [names[0].g, names[1].g] };
}

/** the orbital of a level at a geometry (first member of a degenerate pair) */
export function orbitalAt(b: Build, id: string, x: number): { bas: Ao[]; atoms: Atom[]; c: number[] } {
  const atoms = atomsAt(b, x);
  if (b.kind === 'oct') { // the metal d function alone; its radial part only sets the size of the picture
    const bas = aos([{ el: 'd', at: [0, 0, 0] }], { d: [{ n: 3, l: 2, H: -1, z: 2 }] });
    const k = D_LINES.find((l) => l.id === id)!.k[0];
    return { bas, atoms, c: bas.map((_, i) => (i === k ? 1 : 0)) };
  }
  const r = solveAt(b, x);
  return { bas: r.bas, atoms, c: r.levels.find((l) => l.id === id)!.mos[0] };
}

/* ---------- perturbation theory from the symmetric geometry (Albright, eqs. 7.1–7.5) ---------- */
export interface Perturb { /** gap to each partner level at the reference */ gap: number[]; e1: number; e2: number[]; exact: number; /** first-order mixing coefficients */ t: number[] }
export function perturb(b: Build, id: string, partners: string[], ref: number, x: number): Perturb {
  const a = solveAt(b, ref), r = solveAt(b, x);
  const L = (k: string) => a.levels.find((l) => l.id === k)!;
  const me = L(id), c0 = me.mos[0];
  const dH = r.H.map((row, i) => row.map((v, j) => v - a.H[i][j])), dS = r.S.map((row, i) => row.map((v, j) => v - a.S[i][j]));
  const q = partners.map((p) => { const o = L(p), v = dot(c0, dH, o.mos[0]) - me.E * dot(c0, dS, o.mos[0]); return { gap: o.E - me.E, t: v / (me.E - o.E), e2: v ** 2 / (me.E - o.E) }; });
  return { gap: q.map((p) => p.gap), e1: dot(c0, dH, c0) - me.E * dot(c0, dS, c0), e2: q.map((p) => p.e2), t: q.map((p) => p.t), exact: r.levels.find((l) => l.id === id)!.E - me.E };
}

/* ---------- cases for the item files ---------- */
/** "2b1g" → "2b_{1g}", "1a2''" → "1a_{2}″" */
export const markup = (id: string): string => {
  const m = id.match(PARTS);
  return m ? `${m[1]}${m[2]}${m[3] || m[4] ? `_{${m[3]}${m[4]}}` : ''}${['', '′', '″'][m[5].length]}` : id;
};
export interface GeoSpec {
  build: Build;
  range: [number, number];
  steps: number;
  /** lines drawn, from low to high; filled lines below them count in the sum but are not drawn */
  show: string[];
  /** common names and one sentence about each line */
  about: Record<string, { alias?: string; note: string }>;
}
/** curves of a case; `v` holds the extra controls of the octahedral model */
export function geoSource(g: GeoSpec): (v: Record<string, number>) => CurveSet {
  return (v) => {
    const c = geoCurves(g.build, grid(g.range[0], g.range[1], g.steps), { ep: v.ep ?? 0, ds: v.ds ?? 0 });
    const line = (id: string) => c.lines.find((l) => l.id === id)!;
    const core = c.lines.filter((l) => !g.show.includes(l.id) && l.y[0] < line(g.show[0]).y[0]);
    return {
      x: c.x,
      base: c.x.map((q, i) => core.reduce((s, l) => s + 2 * l.deg * l.y[i], 0) + (g.build.kind === 'oct' ? elastic(q) : 0)),
      curves: g.show.map((id) => { const l = line(id), a = g.about[id]; const own = g.build.kind === 'oct' ? a.alias! : markup(id); return { id, label: own, alias: g.build.kind === 'oct' ? undefined : a.alias, ends: [g.build.kind === 'oct' ? own : markup(l.ends[0]), markup(l.ends[1])], y: l.y, cap: 2 * l.deg, sym: g.build.kind === 'oct' ? id : l.irrep, note: a.note }; }),
    };
  };
}
export const geoShape = (b: Build): Shape => ({ atoms: (x) => atomsAt(b, x), sticks: sticksOf(b), orbital: (id, x) => orbitalAt(b, id, x) });

/** strength of the first-order Jahn–Teller effect of dⁿ in an octahedron, from the slope of the energy at q = 1 */
export function jtStrength(n: number, high: boolean, ep = 0.15): 'none' | 'weak' | 'strong' {
  const h = 1e-4, f = (q: number) => { const E = tetragonalLevels(q, { ep, ds: 0 }); return fillSets(E, [2, 2, 4, 2], n, high ? [0, 0, 0, 0] : [0, 0, 1, 1]).reduce((s, o, i) => s + o * E[i], 0); };
  // energy released per unit of distortion on the better side (the energy has a kink at q = 1)
  const s = -Math.min(f(1 + h) - f(1), f(1 - h) - f(1)) / h;
  return s < 1e-2 ? 'none' : s < 2.5 ? 'weak' : 'strong';
}

/* ---------- checks (called by the validator) ---------- */
const order = (b: Build, x: number, g: GroupId | undefined, tol = 0.02) => { const L = solveAt(b, x, g).levels; return L.map((l, i) => (i && l.E - L[i - 1].E < tol ? '=' : i ? '<' : '') + l.id).join(''); };
/** level orders and trends of the textbooks, reproduced by the program */
export function checkPhysics(): string[] {
  const out: string[] = [];
  const want = (what: string, got: string, w: string) => { if (got !== w) out.push(`${what}: ${got}, textbook ${w}`); };
  // Albright, figs. 7.5, 9.7, 16.4 and 17.11
  const S: Build = { kind: 'ah2', el: 'S', r: 1.336 };
  const nS = endNames(S, PATH.ah2.ends[0]);
  want('H2S 180°', solveAt(S, 180).levels.map((l) => nS[l.id]).join('<'), '1σg<1σu<1πu<1πu<2σg<2σu');
  want('H2S 92°', order(S, 92, undefined), '1a1<1b1<2a1<1b2<2b1<3a1');
  const P: Build = { kind: 'ah3', el: 'P', r: 1.42 };
  want('PH3 planar', order(P, 120, 'D3h'), "1a1'<1e'<1a2''<2a1'<2e'");
  want('PH3 93.4°', order(P, 93.4, undefined), '1a1<1e<2a1<2e<3a1');
  const N: Build = { kind: 'ml4', el: 'Ni', L: 'H', r: 1.5 };
  want('NiH4 planar', solveAt(N, 180, 'D4h').levels.slice(0, 7).map((l) => l.id).sort((a, b) => a.localeCompare(b)).join(), '1a1g,1b1g,1b2g,1eg,1eu,2a1g,2b1g');
  want('NiH4 tetrahedral', order(N, TETRAHEDRAL, 'Td'), '1a1<1t2<1e<2t2<3t2<2a1');
  const nt = endNames(N, PATH.ml4.ends[0]), np = endNames(N, PATH.ml4.ends[1]);
  for (const [k, p, t] of [['2b2', '2b1g', '2t2'], ['2e', '1eg', '2t2'], ['2a1', '2a1g', '1e'], ['1b1', '1b2g', '1e'], ['1e', '1eu', '1t2'], ['1b2', '1b1g', '1t2']]) want(`NiH4 ${k}`, `${np[k]} → ${nt[k]}`, `${p} → ${t}`);
  const I: Build = { kind: 'ml4no', el: 'Ir', L: 'H', r: 1.7, rN: 1.8, rO: 1.16, tilt: 100 };
  const nn = endNames(I, PATH.ml4no.ends[0]);
  want('ML4(NO) linear', solveAt(I, 180, 'C4v').levels.slice(7, 12).map((l) => l.id).join('<'), '3e<1b2<5a1<4e<2b1'); // π-bonding, xy, z² − n, π*, x²−y²
  want('ML4(NO) names', ["8a'", "3a''", "4a''", "9a'"].map((k) => nn[k]).join(), '3e,3e,1b2,5a1');
  const at = (x: number, k: string) => solveAt(I, x).levels.find((l) => l.id === k)!.E;
  if (!(at(120, "9a'") < at(180, "9a'") - 0.5 && at(120, "8a'") > at(180, "8a'") + 0.1 && Math.abs(at(120, "4a''") - at(180, "4a''")) < 0.02)) out.push('ML4(NO): bending does not lower z² − n, raise xz + π* and leave xy');
  // 2a1 falls on bending or pyramidalization; the gap to its partner is smaller, and the fall larger, for P than for N
  const p = perturb(P, '2a1', ['1a1', '3a1'], 120, 100), n = perturb({ kind: 'ah3', el: 'N', r: 1.012 }, '2a1', ['1a1', '3a1'], 120, 100);
  if (!(p.exact < n.exact && n.exact < 0 && p.gap[1] < n.gap[1] && p.gap[1] > 0)) out.push('AH3: second-order trend N / P');
  if (Math.abs(p.e1) > 1e-6 || Math.abs(n.e1) > 1e-6) out.push('AH3: the first-order term of 1a2″ must vanish');
  const s = perturb(P, '2a1', ['1a1', '3a1'], 120, 118);
  if (Math.abs((s.e2[0] + s.e2[1]) / s.exact - 1) > 0.1) out.push(`AH3: second order gives ${s.e2[0] + s.e2[1]}, exact ${s.exact}`);
  // Jahn–Teller: Miessler, table in section 10.5
  const tab: Record<string, string> = { high: 'wwnsnwwnsn', low: 'wwnwwnsnsn' };
  for (const k of ['high', 'low']) want(`Jahn–Teller, ${k} spin`, Array.from({ length: 10 }, (_, i) => jtStrength(i + 1, k === 'high')[0]).join(''), tab[k]);
  const E = tetragonalLevels(1, { ep: 0.15, ds: 0.25 });
  if (Math.abs(E[0] - 3) > 1e-9 || Math.abs(E[1] - 3) > 1e-9 || Math.abs(E[2] - 0.6) > 1e-9 || Math.abs(E[3] - 0.6) > 1e-9) out.push('octahedron: e_g = 3e_σ, t2g = 4e_π');
  return out;
}
