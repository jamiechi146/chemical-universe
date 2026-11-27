// CIP sequence rules (rule 1a: atomic number, explored along the hierarchical digraph) and the R/S
// descriptor of tetrahedral stereocentres from 3D coordinates. Pure functions for the "molecule-3d"
// visualization type and the validation script.
//
// Scope: rule 1a with duplicate atoms for multiple bonds and ring closures (duplicates carry phantom
// substituents of atomic number 0). Isotopes (rule 1b) and rules 2–5 are not implemented; a centre whose
// substituents cannot be ranked by rule 1a is reported as "not ranked" rather than guessed.

export interface MolAtom {
  el: string;
  x: number;
  y: number;
  z: number;
}
export interface Mol {
  atoms: MolAtom[];
  /** [atom a, atom b, bond order] */
  bonds: [number, number, number][];
}

export const ATOMIC_NUMBER: Record<string, number> = { H: 1, C: 6, N: 7, O: 8, F: 9, Si: 14, P: 15, S: 16, Cl: 17, Br: 35, I: 53 };
const SYMBOL: Record<number, string> = Object.fromEntries(Object.entries(ATOMIC_NUMBER).map(([k, v]) => [v, k]));

const MAX_SPHERE = 14;

interface Node {
  z: number;
  atom: number;
  /** duplicate atom (or phantom when z = 0): no further real substituents */
  dup: boolean;
  parent: number;
  path: Set<number>;
  kids?: Node[];
}

export function neighbours(mol: Mol): { atom: number; order: number }[][] {
  const nb = mol.atoms.map(() => [] as { atom: number; order: number }[]);
  for (const [a, b, o] of mol.bonds) {
    nb[a].push({ atom: b, order: o });
    nb[b].push({ atom: a, order: o });
  }
  return nb;
}

function makeKids(mol: Mol, nb: ReturnType<typeof neighbours>, n: Node): Node[] {
  if (n.kids) return n.kids;
  const kids: Node[] = [];
  const zOf = (a: number) => ATOMIC_NUMBER[mol.atoms[a].el] ?? 0;
  if (n.dup) {
    // a duplicate atom carries phantom atoms up to valence (only their atomic number 0 matters)
    if (n.z > 1) for (let i = 0; i < 3; i++) kids.push({ z: 0, atom: -1, dup: true, parent: n.atom, path: n.path });
  } else {
    for (const { atom, order } of nb[n.atom]) {
      const dup = (a: number) => ({ z: zOf(a), atom: a, dup: true, parent: n.atom, path: n.path });
      if (atom === n.parent) {
        for (let i = 1; i < order; i++) kids.push(dup(atom));
        continue;
      }
      if (n.path.has(atom)) kids.push(dup(atom)); // ring closure
      else kids.push({ z: zOf(atom), atom, dup: false, parent: n.atom, path: new Set([...n.path, atom]) });
      for (let i = 1; i < order; i++) kids.push(dup(atom));
    }
  }
  n.kids = sortSet(mol, nb, kids);
  return n.kids;
}

/** order the members of one set: atomic number first, ties by deeper exploration */
function sortSet(mol: Mol, nb: ReturnType<typeof neighbours>, set: Node[]): Node[] {
  return set.sort((a, b) => -compareNodes(mol, nb, a, b).cmp);
}

/**
 * Compare two branches (rule 1a, breadth first along the hierarchical digraph).
 * cmp > 0: a has priority over b; sphere: the sphere at which they first differ (1 = the attached atoms).
 */
export function compareNodes(mol: Mol, nb: ReturnType<typeof neighbours>, a: Node, b: Node): { cmp: number; sphere: number } {
  if (a.z !== b.z) return { cmp: Math.sign(a.z - b.z), sphere: 1 };
  let la: Node[][] = [[a]];
  let lb: Node[][] = [[b]];
  for (let sphere = 2; sphere <= MAX_SPHERE; sphere++) {
    const na: Node[][] = [];
    const nbb: Node[][] = [];
    for (const set of la) for (const n of set) na.push(makeKids(mol, nb, n));
    for (const set of lb) for (const n of set) nbb.push(makeKids(mol, nb, n));
    // compare set by set (sets in order of their parents' rank), members in descending order
    for (let i = 0; i < Math.max(na.length, nbb.length); i++) {
      const sa = na[i] ?? [];
      const sb = nbb[i] ?? [];
      for (let j = 0; j < Math.max(sa.length, sb.length); j++) {
        const za = sa[j]?.z ?? 0;
        const zb = sb[j]?.z ?? 0;
        if (za !== zb) return { cmp: Math.sign(za - zb), sphere };
      }
    }
    if (!na.some((s) => s.length) && !nbb.some((s) => s.length)) break;
    la = na;
    lb = nbb;
  }
  return { cmp: 0, sphere: MAX_SPHERE };
}

export interface Branch {
  /** first atom of the branch */
  atom: number;
  /** 1 = highest priority */
  rank: number;
  /** atomic numbers of the substituents on the first atom (the set at sphere 2, descending) */
  set: number[];
}

export interface Centre {
  atom: number;
  branches: Branch[];
  /** sphere at which rank i and rank i+1 were decided (three entries) */
  decidedAt: number[];
  descriptor: 'R' | 'S';
}

/** rank the substituents of a tetrahedral atom; null when it has not four neighbours or two tie under rule 1a */
export function rankCentre(mol: Mol, centre: number): Omit<Centre, 'descriptor'> | null {
  const nb = neighbours(mol);
  if (nb[centre].length !== 4 || nb[centre].some((x) => x.order !== 1)) return null;
  const path = new Set([centre]);
  const nodes: Node[] = nb[centre].map(({ atom }) => ({
    z: ATOMIC_NUMBER[mol.atoms[atom].el] ?? 0,
    atom,
    dup: false,
    parent: centre,
    path: new Set([...path, atom]),
  }));
  const sorted = [...nodes].sort((a, b) => -compareNodes(mol, nb, a, b).cmp);
  const decidedAt: number[] = [];
  for (let i = 0; i < 3; i++) {
    const c = compareNodes(mol, nb, sorted[i], sorted[i + 1]);
    if (c.cmp === 0) return null;
    decidedAt.push(c.sphere);
  }
  return {
    atom: centre,
    branches: sorted.map((n, i) => ({ atom: n.atom, rank: i + 1, set: makeKids(mol, nb, n).map((k) => k.z) })),
    decidedAt,
  };
}

/**
 * R/S from coordinates: with v1, v2, v3 the vectors from the centre to the substituents of priority 1–3,
 * the triple product v1 · (v2 × v3) is negative when 1 → 2 → 3 runs clockwise seen from the side opposite
 * priority 4 (R) and positive when it runs anticlockwise (S).
 */
export function descriptor(mol: Mol, centre: number, ranked: number[]): 'R' | 'S' {
  const p = mol.atoms[centre];
  const v = ranked.slice(0, 3).map((a) => [mol.atoms[a].x - p.x, mol.atoms[a].y - p.y, mol.atoms[a].z - p.z]);
  const [a, b, c] = v;
  const triple = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  return triple < 0 ? 'R' : 'S';
}

/** all tetrahedral stereocentres that rule 1a can rank, with their descriptors */
export function stereocentres(mol: Mol): Centre[] {
  const out: Centre[] = [];
  for (let i = 0; i < mol.atoms.length; i++) {
    if (mol.atoms[i].el === 'H') continue;
    const r = rankCentre(mol, i);
    if (r) out.push({ ...r, descriptor: descriptor(mol, i, r.branches.map((b) => b.atom)) });
  }
  return out;
}

/** "C (O, O, H)" — the first atom of a branch and its substituent set; duplicate atoms are not marked */
export const branchLabel = (mol: Mol, b: Branch) =>
  `${mol.atoms[b.atom].el}${b.set.length ? ` (${b.set.map((z) => (z ? SYMBOL[z] ?? z : '0')).join(', ')})` : ''}`;

/** mirror image (x → −x) */
export const mirror = (mol: Mol): Mol => ({ ...mol, atoms: mol.atoms.map((a) => ({ ...a, x: -a.x })) });

/** atoms of the branch that starts at `first` (not crossing the centre); null if it reaches `other` (same ring) */
export function branchAtoms(mol: Mol, centre: number, first: number, other?: number): number[] | null {
  const nb = neighbours(mol);
  const seen = new Set([centre, first]);
  const stack = [first];
  while (stack.length) {
    const a = stack.pop()!;
    for (const { atom } of nb[a]) {
      if (seen.has(atom)) continue;
      if (atom === other) return null;
      seen.add(atom);
      stack.push(atom);
    }
  }
  seen.delete(centre);
  return [...seen];
}

/**
 * Exchange two substituents of a stereocentre: both branches are reflected through the plane that contains
 * the centre and the first atoms of the other two substituents (for a tetrahedral centre this plane maps
 * one branch position onto the other). Returns null if the two branches belong to the same ring.
 */
export function swapBranches(mol: Mol, centre: number, a: number, b: number, keep: [number, number]): Mol | null {
  const ba = branchAtoms(mol, centre, a, b);
  const bb = branchAtoms(mol, centre, b, a);
  if (!ba || !bb) return null;
  const P = mol.atoms[centre];
  const u = [mol.atoms[keep[0]].x - P.x, mol.atoms[keep[0]].y - P.y, mol.atoms[keep[0]].z - P.z];
  const w = [mol.atoms[keep[1]].x - P.x, mol.atoms[keep[1]].y - P.y, mol.atoms[keep[1]].z - P.z];
  let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const len = Math.hypot(n[0], n[1], n[2]);
  n = n.map((x) => x / len);
  const move = new Set([...ba, ...bb]);
  return {
    ...mol,
    atoms: mol.atoms.map((at, i) => {
      if (!move.has(i)) return at;
      const d = (at.x - P.x) * n[0] + (at.y - P.y) * n[1] + (at.z - P.z) * n[2];
      return { ...at, x: at.x - 2 * d * n[0], y: at.y - 2 * d * n[1], z: at.z - 2 * d * n[2] };
    }),
  };
}

/* ---------- data of the "molecule-3d" visualization type ---------- */

export interface Molecule3dData {
  /** molecule ids from src/knowledge/molecules/list.ts, offered in this order */
  molecules: string[];
}

export function checkMolecule3dData(d: unknown, known: string[]): string[] {
  const x = d as Partial<Molecule3dData> | undefined;
  if (!x || !Array.isArray(x.molecules) || !x.molecules.length) return ['molecule-3d: data.molecules 不能为空'];
  return x.molecules.filter((m) => !known.includes(m)).map((m) => `molecule-3d: 分子 ${m} 不在分子库中`);
}
