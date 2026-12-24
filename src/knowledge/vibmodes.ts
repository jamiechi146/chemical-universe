// Normal modes of small molecules for the symmetry mode of "ir-spectrum" (pure functions, no DOM).
// The observed wavenumbers are data (item file). The displacements are computed: a harmonic valence force field
// (stretches, bends, out-of-plane and torsion terms) is transformed to mass-weighted Cartesian coordinates and
// diagonalised separately for every irreducible representation, so each mode has its species by construction.
// The force constants were fitted to the observed wavenumbers; they serve to draw the displacements only.
import { eigh } from '../chem/linalg.ts';
import { activity, charGroup, charMol, LINEAR_NAME, repAtoms, salcs, vibrations, type CharGroup, type CharMol } from './characters.ts';
import type { Vec } from './symmetry.ts';

export interface Fundamental {
  /** species in the markup of viz/plot2d.ts; for linear molecules the name in D∞h */
  s: string;
  /** observed wavenumber, cm⁻¹ */
  nu: number;
  /** approximate description (content) */
  type: string;
}
export interface VibMol {
  /** molecule of shape-molecules.ts */
  mol: string;
  source: string;
  /** fundamentals in the usual numbering */
  modes: Fundamental[];
  /** fitted force constants: stretches in mdyn/Å, angles in mdyn·Å/rad² (see TERMS) */
  k: Record<string, number>;
}
export interface SymmetryIrData {
  mode: 'symmetry';
  molecules: VibMol[];
}
export const isSymmetryIr = (d: unknown): d is SymmetryIrData => (d as { mode?: string } | undefined)?.mode === 'symmetry';

/** atomic weights (B, S: main isotope) */
export const WEIGHT: Record<string, number> = { H: 1.008, B: 11.009, C: 12.011, N: 14.007, O: 15.999, F: 18.998, S: 31.972, Cl: 35.45, Xe: 131.29 };
/** ν̃ = 1302.79·√λ with λ in mdyn/(Å·u) */
export const WAVE = 1302.79;

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: Vec) => Math.sqrt(dot(a, a));
interface Internal {
  /** name of the force constant */
  k: string;
  q: (p: Vec[]) => number;
  /** bonds only: the two atoms, for the stretch-stretch terms */
  bond?: [number, number];
  /** bends only: centre and the two arms */
  bend?: [number, number, number];
}

/** internal coordinates found from the bonds: every bond, bent angle, linear angle (two directions), planar centre, C=C twist */
export function internals(m: CharMol): Internal[] {
  const p0 = m.atoms.map((a): Vec => [a.x, a.y, a.z]);
  const el = (i: number) => m.atoms[i].el;
  const nb = m.atoms.map((_, i) => m.bonds.filter((b) => b[0] === i || b[1] === i).map((b) => (b[0] === i ? b[1] : b[0])));
  const out: Internal[] = m.bonds.map(([i, j]) => ({ k: [el(i), el(j)].sort().join(''), q: (p) => len(sub(p[i], p[j])), bond: [i, j] }));
  m.atoms.forEach((_, c) => {
    nb[c].forEach((i, a) => nb[c].slice(a + 1).forEach((j) => {
      const [u, v] = [sub(p0[i], p0[c]), sub(p0[j], p0[c])];
      const cos = dot(u, v) / len(u) / len(v);
      if (cos > -0.999) out.push({ k: `${[el(i), el(j)].sort().join('')}@${el(c)}`, bend: [c, i, j], q: (p) => { const [s, t] = [sub(p[i], p[c]), sub(p[j], p[c])]; return Math.acos(Math.max(-1, Math.min(1, dot(s, t) / len(s) / len(t)))); } });
      else {
        // linear angle: bending in two perpendicular directions
        const e = [1, 0, 0].map((x, q) => (Math.abs(u[0]) > 0.9 * len(u) ? [0, 1, 0][q] : x)) as Vec;
        const f = cross(u, e).map((x) => x / len(u)) as Vec;
        for (const d of [e, f]) out.push({ k: `lin${Math.abs(d[2]) > 0.9 && nb[c].length === 4 ? 'z' : ''}`, q: (p) => dot(sub(p[i], p[c]), d) / len(u) + dot(sub(p[j], p[c]), d) / len(v) });
      }
    }));
    if (nb[c].length === 3) {
      const n = cross(sub(p0[nb[c][1]], p0[nb[c][0]]), sub(p0[nb[c][2]], p0[nb[c][0]]));
      const h = dot(sub(p0[c], p0[nb[c][0]]), n) / len(n);
      if (Math.abs(h) < 0.02) out.push({ k: 'oop', q: (p) => { const [a, b, d] = nb[c].map((i) => p[i]); const w = cross(sub(b, a), sub(d, a)); return dot(sub(p[c], a), w) / len(w); } });
    }
  });
  for (const [i, j, o] of m.bonds) if (o === 2 && nb[i].length === 3 && nb[j].length === 3) {
    // twist about the C=C bond: mean of the four dihedral angles (each measured from its value in the planar molecule)
    const ends = nb[i].filter((x) => x !== j).flatMap((a) => nb[j].filter((x) => x !== i).map((b) => [a, b]));
    const dihedral = (p: Vec[], a: number, b: number) => { const ax = sub(p[j], p[i]); const n1 = cross(sub(p[a], p[i]), ax), n2 = cross(sub(p[b], p[j]), ax); const t = Math.atan2(dot(cross(n1, n2), ax) / len(ax), dot(n1, n2)); return t - Math.PI * Math.round(t / Math.PI); };
    out.push({ k: 'tors', q: (p) => ends.reduce((t, [a, b]) => t + dihedral(p, a, b) / 4, 0) });
  }
  return out;
}

/** mass-weighted force-constant matrix; missing constants count as zero */
export function hessian(m: CharMol, k: Record<string, number>): number[][] {
  const q = internals(m);
  const p0 = m.atoms.map((a): Vec => [a.x, a.y, a.z]);
  const n = 3 * p0.length;
  const w = m.atoms.map((a) => 1 / Math.sqrt(WEIGHT[a.el]));
  const h = 1e-4;
  const B = q.map((c) => Array.from({ length: n }, (_, i) => {
    const p = p0.map((v) => [...v] as Vec);
    p[Math.floor(i / 3)][i % 3] += h; const a = c.q(p);
    p[Math.floor(i / 3)][i % 3] -= 2 * h; const b = c.q(p);
    return ((a - b) / (2 * h)) * w[Math.floor(i / 3)];
  }));
  const F = q.map((a, i) => q.map((b, j) => {
    if (i === j) return k[a.k] ?? 0;
    // neighbouring bends that share an arm, and the two planar carbon atoms of a C=C bond
    if (a.bend && b.bend && a.k === b.k && a.bend[0] === b.bend[0] && a.bend.slice(1).some((x) => b.bend!.slice(1).includes(x))) return k.bb ?? 0;
    const [st, be] = a.bond ? [a, b] : [b, a];
    if (st.bond && be.bend) return st.bond.includes(be.bend[0]) && be.bend.slice(1).some((x) => st.bond!.includes(x)) ? k.rb ?? 0 : 0;
    if (a.k === 'oop' && b.k === 'oop') return k.oo ?? 0;
    // twist with out-of-plane bends: the sign of an out-of-plane coordinate depends on the order of the atoms, so the
    // combination with the species of the twist is picked by the sign of the kinetic coupling
    if ((a.k === 'tors' && b.k === 'oop') || (a.k === 'oop' && b.k === 'tors')) return (k.ot ?? 0) * Math.sign(B[i].reduce((t, x, n) => t + x * B[j][n], 0));
    if (!a.bond || !b.bond || a.k !== b.k) return 0;
    // stretch-stretch interaction of equal bonds at one centre: "rr" (angle < 180°), "rrt" (opposite bonds)
    const c = a.bond.find((x) => b.bond!.includes(x));
    if (c === undefined) return 0;
    const [u, v] = [a.bond, b.bond].map((d) => sub(p0[d[0] === c ? d[1] : d[0]], p0[c]));
    return dot(u, v) / len(u) / len(v) < -0.999 ? k.rrt ?? 0 : k.rr ?? 0;
  }));
  const FB = F.map((r) => Array.from({ length: n }, (_, j) => r.reduce((s, x, i) => (x ? s + x * B[i][j] : s), 0)));
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_x, j) => B.reduce((s, r, a) => s + r[i] * FB[a][j], 0)));
}

export interface Mode {
  species: string;
  /** index of the irrep in the group used for the calculation */
  irrep: number;
  deg: number;
  /** wavenumber of the force field */
  calc: number;
  /** displacement of every atom for each partner, largest one = 1 */
  d: Vec[][];
}
const speciesOf = (m: CharMol, g: CharGroup, i: number) => (m.linear ? LINEAR_NAME[g.irreps[i].name] : g.irreps[i].name);

/** all vibrations, by irrep and increasing wavenumber */
export function normalModes(m: CharMol, k: Record<string, number>): Mode[] {
  const g = charGroup(m.group);
  const H = hessian(m, k);
  const D = repAtoms(g, m.atoms, m.atoms.flatMap((_, atom) => ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Vec[]).map((v) => ({ atom, v }))));
  const quad = (a: number[], b: number[]) => a.reduce((s, x, i) => (x ? s + x * H[i].reduce((t, y, j) => t + y * b[j], 0) : s), 0);
  const out: Mode[] = [];
  g.irreps.forEach((ir, irrep) => {
    const S = salcs(g, D, irrep);
    if (!S.length) return;
    const r = eigh(S.map((a) => S.map((b) => quad(a[0], b[0]))));
    r.values.forEach((lam, e) => {
      if (lam < 1e-5) return; // translations and rotations
      const d = ir.f.map((_, p) => {
        const v = S[0][0].map((_x, i) => S.reduce((s, c, a) => s + r.vectors[e][a] * c[p][i], 0) / Math.sqrt(WEIGHT[m.atoms[Math.floor(i / 3)].el]));
        return m.atoms.map((_x, i): Vec => [v[3 * i], v[3 * i + 1], v[3 * i + 2]]);
      });
      const big = Math.max(...d.flat().map(len));
      out.push({ species: speciesOf(m, g, irrep), irrep, deg: ir.dim, calc: WAVE * Math.sqrt(lam), d: d.map((p) => p.map((v) => v.map((x) => x / big) as Vec)) });
    });
  });
  if (!m.linear) return out.map((x) => x).sort((a, b) => a.irrep - b.irrep || a.calc - b.calc);
  // linear molecule in the subgroup D2h: the x and y members of a Π pair are one doubly degenerate mode
  const merged: Mode[] = [];
  for (const x of out) {
    const y = merged.find((z) => z.species === x.species && z.species.startsWith('Π') && Math.abs(z.calc - x.calc) < 1e-3 && z.deg === 1);
    if (y) { y.deg = 2; y.d.push(...x.d); } else merged.push(x);
  }
  return merged;
}

export interface VibRow extends Fundamental {
  deg: number;
  calc: number;
  d: Vec[][];
  ir: boolean;
  raman: boolean;
}
export interface VibResult {
  mol: CharMol;
  g: CharGroup;
  rows: VibRow[];
}
const cache = new Map<string, VibResult>();
/** observed fundamentals joined with the computed modes: within a species, both in the order of the wavenumber */
export function vibResult(v: VibMol): VibResult {
  const hit = cache.get(v.mol);
  if (hit) return hit;
  const mol = charMol(v.mol);
  const g = charGroup(mol.group);
  const act = activity(g);
  const modes = normalModes(mol, v.k);
  const rows = v.modes.map((f): VibRow => {
    const same = v.modes.filter((x) => x.s === f.s).sort((a, b) => a.nu - b.nu);
    const c = modes.filter((x) => x.species === f.s).sort((a, b) => a.calc - b.calc)[same.indexOf(f)];
    if (!c) throw new Error(`${v.mol}: no computed mode for ${f.s} ${f.nu}`);
    return { ...f, deg: c.deg, calc: c.calc, d: c.d, ir: act[c.irrep].ir, raman: act[c.irrep].raman };
  });
  const r = { mol, g, rows };
  cache.set(v.mol, r);
  return r;
}
/** species of the vibrations as text; Σ, Π names for linear molecules */
export function vibSpecies(mol: CharMol, n: number[], g: CharGroup): string {
  const c = new Map<string, number>();
  n.forEach((k, i) => { if (k) { const s = speciesOf(mol, g, i); c.set(s, Math.max(c.get(s) ?? 0, k)); } });
  // Σ species are single, a Π pair takes one species of each of the two partners
  return [...c].map(([s, k]) => `${k === 1 ? '' : k}${s}`).join(' + ') || '0';
}

/** numbers of IR and Raman active fundamentals expected from the usual selection rules */
const BANDS: Record<string, [number, number]> = { h2o: [3, 3], nh3: [4, 4], co2: [2, 1], bf3: [3, 3], ch4: [2, 4], xef4: [3, 3], sf6: [2, 3], c12c2h2cl2: [10, 12], t12c2h2cl2: [6, 6] };
/** consistency of the data with the group theory and of the modes with mechanics */
export function checkVib(d: SymmetryIrData): string[] {
  const out: string[] = [];
  for (const v of d.molecules) {
    const w = `ir-spectrum ${v.mol}`;
    if (!v.source) out.push(`${w}: 没有写明波数的来源`);
    const { mol, g, rows } = vibResult(v);
    const got = [rows.filter((r) => r.ir).length, rows.filter((r) => r.raman).length];
    if (BANDS[v.mol] && got.join() !== BANDS[v.mol].join()) out.push(`${w}: 红外、拉曼活性的基频数为 ${got}，应为 ${BANDS[v.mol]}`);
    const N = mol.atoms.length;
    const vib = vibrations(g, mol.atoms, mol.linear);
    const want = 3 * N - (mol.linear ? 5 : 6);
    const dim = vib.vib.reduce((s, n, i) => s + n * g.irreps[i].dim, 0);
    if (dim !== want) out.push(`${w}: Γ(振动) 的维数 ${dim}，应为 ${want}`);
    if (rows.reduce((s, r) => s + r.deg, 0) !== want) out.push(`${w}: 列出的基频共 ${rows.reduce((s, r) => s + r.deg, 0)} 个，应为 ${want}`);
    if (normalModes(mol, v.k).length !== rows.length) out.push(`${w}: 力场给出的非零频率个数与基频个数不同`);
    vib.vib.forEach((n, i) => { if (!mol.linear && rows.filter((r) => r.s === g.irreps[i].name).length !== n) out.push(`${w}: ${g.irreps[i].name} 的基频个数应为 ${n}`); });
    const inv = g.ops.some((m) => m[0] < -0.99 && m[4] < -0.99 && m[8] < -0.99);
    for (const r of rows) {
      if (inv && r.ir && r.raman) out.push(`${w}: ${r.s} 违反互斥规则`);
      if (Math.abs(r.calc - r.nu) > 0.07 * r.nu) out.push(`${w}: ${r.s} ${r.nu} 与力场的 ${r.calc.toFixed(0)} 相差过大`);
      for (const p of r.d) {
        const P: Vec = [0, 0, 0], L: Vec = [0, 0, 0];
        p.forEach((u, i) => { const a = mol.atoms[i], M = WEIGHT[a.el]; const l = cross([a.x, a.y, a.z], u); for (let q = 0; q < 3; q++) { P[q] += M * u[q]; L[q] += M * l[q]; } });
        // the coordinates start at the centroid; without net momentum the angular momentum does not depend on the origin
        if (len(P) > 1e-6) out.push(`${w}: ${r.s} ${r.nu} 的质心发生移动`);
        if (len(L) > 1e-4) out.push(`${w}: ${r.s} ${r.nu} 含有整体转动`);
      }
    }
  }
  return out;
}
