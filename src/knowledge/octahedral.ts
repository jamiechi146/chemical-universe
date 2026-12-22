// σ-bonded octahedral ML6 for the "molecule" mode of mo-diagram (pure functions, also run by scripts/validate.ts):
// extended Hückel orbitals of a metal with six σ-only ligands (one s-type orbital each), sorted by symmetry.
import { levelsOh, share, solve, type Atom, type Eht, type Level, type Mo, type Shell, type V3 } from './eht.ts';

export interface MoleculeData {
  mode: 'molecule';
  /** name shown for the complex */
  name: string;
  metal: string;
  ligand: string;
  /** extended Hückel parameters (eV; Slater exponents) */
  par: Record<string, Shell[]>;
  /** metal–ligand distance in Å: range and default */
  d: [number, number, number];
  /** ligand orbital energy in eV: range and default */
  HL: [number, number, number];
}

export const DIRS: V3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
/** orbital sets in the order of the usual diagram; index = first or second set of that symmetry */
export const SETS = ['1a1g', '1eg', '1t1u', '1t2g', '2eg', '2a1g', '2t1u'] as const;
export type SetId = (typeof SETS)[number];

export interface MoSet {
  id: SetId;
  irrep: string;
  deg: number;
  E: number;
  /** orbitals turned so that each contains one metal function only (x, y, z / z², x²−y² / xz, yz, xy) */
  mos: Mo[];
  /** metal function in each orbital */
  names: string[];
  /** share on the metal */
  metal: number;
  /** metal–ligand overlap population per electron: > 0 bonding, 0 non-bonding, < 0 antibonding */
  op: number;
}

export interface Ml6 { atoms: Atom[]; e: Eht; sets: MoSet[]; ligandE: Record<'a1g' | 't1u' | 'eg', number>; delta: number }

const METAL_FN: Record<string, { l: number; m: number[]; names: string[] }> = {
  a1g: { l: 0, m: [0], names: ['s'] },
  t1u: { l: 1, m: [0, 1, 2], names: ['x', 'y', 'z'] },
  eg: { l: 2, m: [0, 1], names: ['z²', 'x²−y²'] },
  t2g: { l: 2, m: [2, 3, 4], names: ['xz', 'yz', 'xy'] },
};

function align(e: Eht, L: Level): { mos: Mo[]; names: string[] } {
  const f = METAL_FN[L.irrep];
  return {
    names: f.names,
    mos: f.m.map((m) => {
      const k = e.bas.findIndex((a) => a.atom === 0 && a.l === f.l && a.m === m);
      // coefficients of the metal function within a degenerate set form a multiple of an orthogonal matrix
      const w = L.mos.map((i) => e.mos[i].c[k]);
      const n = Math.hypot(...w);
      return { E: L.E, c: e.bas.map((_, j) => L.mos.reduce((s, i, q) => s + (w[q] / n) * e.mos[i].c[j], 0)) };
    }),
  };
}

export function ml6(D: MoleculeData, d: number, HL: number): Ml6 {
  const par = { [D.metal]: D.par[D.metal], [D.ligand]: D.par[D.ligand].map((s) => ({ ...s, H: HL })) };
  const lig: Atom[] = DIRS.map((u) => ({ el: D.ligand, at: [u[0] * d, u[1] * d, u[2] * d] }));
  const atoms: Atom[] = [{ el: D.metal, at: [0, 0, 0] }, ...lig];
  const e = solve(atoms, par);
  const seen: Record<string, number> = {};
  const sets = levelsOh(e, atoms).map((L) => {
    seen[L.irrep] = (seen[L.irrep] ?? 0) + 1;
    const a = align(e, L);
    const c = a.mos[0].c;
    let op = 0;
    e.bas.forEach((x, i) => e.bas.forEach((y, j) => {
      if (x.atom === 0 && y.atom > 0) op += 2 * c[i] * c[j] * e.S[i][j];
    }));
    return { id: `${seen[L.irrep]}${L.irrep}` as SetId, irrep: L.irrep, deg: L.deg, E: L.E, ...a, metal: share(e, a.mos[0], (x) => x.atom === 0), op };
  });
  // the six ligand orbitals on their own
  const l = solve(lig, par);
  const ligandE = Object.fromEntries(levelsOh(l, lig).map((x) => [x.irrep, x.E])) as Ml6['ligandE'];
  const E = (id: SetId) => sets.find((s) => s.id === id)!.E;
  return { atoms, e, sets, ligandE, delta: E('2eg') - E('1t2g') };
}

/** electrons in each set: 12 from the ligands, then n d electrons in t2g and eg* (low spin) */
export function fillMl6(n: number): Record<SetId, number> {
  const t = Math.min(6, n);
  return { '1a1g': 2, '1eg': 4, '1t1u': 6, '1t2g': t, '2eg': n - t, '2a1g': 0, '2t1u': 0 };
}

export function checkMolecule(d: unknown): string[] {
  const x = d as Partial<MoleculeData>;
  if (!x.name || !x.metal || !x.ligand || !x.par?.[x.metal!] || !x.par?.[x.ligand!]) return ['mo-diagram: molecule 模式缺少名称、金属、配体或参数'];
  const out: string[] = [];
  for (const [k, r] of [['d', x.d], ['HL', x.HL]] as const) if (!r || !(r[0] <= r[2] && r[2] <= r[1])) out.push(`mo-diagram: molecule 的 ${k} 范围不对`);
  for (const [el, sh] of Object.entries(x.par!))
    for (const s of sh)
      if (s.z2) {
        const S = Math.pow((2 * Math.sqrt(s.z * s.z2)) / (s.z + s.z2), 2 * s.n + 1);
        const n = s.c1! ** 2 + s.c2! ** 2 + 2 * s.c1! * s.c2! * S;
        if (Math.abs(n - 1) > 2e-3) out.push(`mo-diagram: ${el} 的双 ζ 轨道没有归一化（${n.toFixed(4)}）`);
      }
  return out;
}
