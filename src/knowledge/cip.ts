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
  /**
   * 'cip' (default): priorities and R/S, mirror image, exchange of substituents 3 and 4, view from opposite 4;
   * 'isomers': invert single stereocentres, relation to the starting isomer (identical / enantiomer /
   * diastereomer), meso forms; 'projections': wedge-and-dash, Newman and Fischer drawings of the same molecule;
   * 'prochiral': Re / Si faces of trigonal carbons, pro-R / pro-S hydrogens, hydride addition to either face
   */
  mode?: 'cip' | 'isomers' | 'projections' | 'prochiral';
}

export function checkMolecule3dData(d: unknown, known: string[]): string[] {
  const x = d as Partial<Molecule3dData> | undefined;
  if (!x || !Array.isArray(x.molecules) || !x.molecules.length) return ['molecule-3d: data.molecules 不能为空'];
  return x.molecules.filter((m) => !known.includes(m)).map((m) => `molecule-3d: 分子 ${m} 不在分子库中`);
}

/* ---------- several stereocentres, projections ---------- */

/**
 * Invert one stereocentre by exchanging two of its substituents: the two smallest branches that contain no
 * other stereocentre (so that no other centre is mirrored with them). Returns null if no such pair exists.
 */
export function invertCentre(mol: Mol, centre: number, others: number[]): Mol | null {
  const nb = neighbours(mol);
  const branches = nb[centre]
    .map(({ atom }) => ({ atom, set: branchAtoms(mol, centre, atom) }))
    .filter((b): b is { atom: number; set: number[] } => !!b.set && !b.set.some((a) => others.includes(a)))
    .sort((a, b) => a.set.length - b.set.length);
  if (branches.length < 2) return null;
  const [a, b] = branches;
  const keep = nb[centre].map((x) => x.atom).filter((x) => x !== a.atom && x !== b.atom) as [number, number];
  return swapBranches(mol, centre, a.atom, b.atom, keep);
}

/** atom tokens of a SMILES string in atom order (bracket atoms and organic-subset atoms) */
export function smilesAtoms(smiles: string): { start: number; end: number }[] {
  const out: { start: number; end: number }[] = [];
  const re = /\[[^\]]+\]|Br|Cl|[BCNOPSFI]|[bcnops]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(smiles))) out.push({ start: m.index, end: m.index + m[0].length });
  return out;
}

/** invert the given atoms (heavy-atom indices in SMILES order) by toggling @ and @@ in their bracket atoms */
export function invertSmiles(smiles: string, atoms: number[]): string {
  const toks = smilesAtoms(smiles);
  let out = smiles;
  for (const i of [...atoms].sort((a, b) => b - a)) {
    const tk = toks[i];
    if (!tk) continue;
    const s = out.slice(tk.start, tk.end);
    if (!s.includes('@')) continue;
    const flipped = s.includes('@@') ? s.replace('@@', '@') : s.replace('@', '@@');
    out = out.slice(0, tk.start) + flipped + out.slice(tk.end);
  }
  return out;
}

/** condensed label of the substituent that starts at `first` (seen from `from`), e.g. OH, CH₃, CHO, COOH */
export function groupLabel(mol: Mol, from: number, first: number): string {
  const set = branchAtoms(mol, from, first);
  if (!set) return mol.atoms[first].el;
  const count: Record<string, number> = {};
  for (const a of set) count[mol.atoms[a].el] = (count[mol.atoms[a].el] ?? 0) + 1;
  const key = Object.keys(count)
    .sort()
    .map((e) => `${e}${count[e]}`)
    .join('');
  if (key === 'C1H3O1' && mol.atoms[first].el === 'O') return 'OCH₃';
  const known: Record<string, string> = {
    H1: 'H', F1: 'F', Cl1: 'Cl', Br1: 'Br', I1: 'I', H1O1: 'OH', H2N1: 'NH₂', C1H3: 'CH₃', C2H5: 'CH₂CH₃',
    C1H1O1: 'CHO', C1H1O2: 'COOH', C1H3O1: 'CH₂OH',
  };
  const SUBSCRIPT = '₀₁₂₃₄₅₆₇₈₉';
  return known[key] ?? key.replace(/1(?=[A-Z]|$)/g, '').replace(/\d/g, (d) => SUBSCRIPT[Number(d)]);
}

/**
 * Fischer projection of a chain (atom indices, top to bottom): for every inner atom, which of its two other
 * substituents is drawn on the left. Convention: vertical bonds point away from the viewer, horizontal bonds
 * towards the viewer; with U, D the vectors to the atoms above and below, the left substituent L satisfies
 * U · (D × L) > 0 (checked against the ideal geometry U = (0, 1, −1), D = (0, −1, −1), L = (−1, 0, 1)).
 */
export function fischer(mol: Mol, chain: number[]): { atom: number; left: string; right: string; leftAtom: number; rightAtom: number }[] {
  const nb = neighbours(mol);
  const out = [];
  for (let i = 1; i < chain.length - 1; i++) {
    const c = chain[i];
    const P = mol.atoms[c];
    const vec = (a: number) => [mol.atoms[a].x - P.x, mol.atoms[a].y - P.y, mol.atoms[a].z - P.z];
    const [U, D] = [vec(chain[i - 1]), vec(chain[i + 1])];
    const side = nb[c].map((x) => x.atom).filter((a) => a !== chain[i - 1] && a !== chain[i + 1]);
    const [a, b] = side;
    const L = vec(a);
    const cross = [D[1] * L[2] - D[2] * L[1], D[2] * L[0] - D[0] * L[2], D[0] * L[1] - D[1] * L[0]];
    const s = U[0] * cross[0] + U[1] * cross[1] + U[2] * cross[2];
    const [la, ra] = s > 0 ? [a, b] : [b, a];
    out.push({ atom: c, left: groupLabel(mol, c, la), right: groupLabel(mol, c, ra), leftAtom: la, rightAtom: ra });
  }
  return out;
}

/** rotate the part of the molecule behind `back` (seen from `front`) about the front–back axis by `angle` */
export function rotateBack(mol: Mol, front: number, back: number, angle: number): Mol {
  const set = branchAtoms(mol, front, back);
  if (!set) return mol;
  const F = mol.atoms[front];
  const B = mol.atoms[back];
  const k = [B.x - F.x, B.y - F.y, B.z - F.z];
  const kl = Math.hypot(k[0], k[1], k[2]);
  const [ux, uy, uz] = k.map((v) => v / kl);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const move = new Set(set);
  return {
    ...mol,
    atoms: mol.atoms.map((a, i) => {
      if (!move.has(i) || i === back) return a;
      // Rodrigues' rotation about the axis through B
      const v = [a.x - B.x, a.y - B.y, a.z - B.z];
      const dot = ux * v[0] + uy * v[1] + uz * v[2];
      const cr = [uy * v[2] - uz * v[1], uz * v[0] - ux * v[2], ux * v[1] - uy * v[0]];
      return {
        ...a,
        x: B.x + v[0] * c + cr[0] * s + ux * dot * (1 - c),
        y: B.y + v[1] * c + cr[1] * s + uy * dot * (1 - c),
        z: B.z + v[2] * c + cr[2] * s + uz * dot * (1 - c),
      };
    }),
  };
}

/**
 * Newman projection along front → back: angles (radians, 0 = up, clockwise on the screen of a viewer looking
 * from the front atom towards the back atom) of the other substituents of both atoms, with their labels.
 */
export function newman(mol: Mol, front: number, back: number) {
  const nb = neighbours(mol);
  const F = mol.atoms[front];
  const B = mol.atoms[back];
  const k = [B.x - F.x, B.y - F.y, B.z - F.z];
  const kl = Math.hypot(k[0], k[1], k[2]);
  const u = k.map((v) => v / kl);
  const proj = (from: MolAtom, a: number) => {
    const v = [mol.atoms[a].x - from.x, mol.atoms[a].y - from.y, mol.atoms[a].z - from.z];
    const d = v[0] * u[0] + v[1] * u[1] + v[2] * u[2];
    return [v[0] - d * u[0], v[1] - d * u[1], v[2] - d * u[2]];
  };
  const fs = nb[front].map((x) => x.atom).filter((a) => a !== back);
  const bs = nb[back].map((x) => x.atom).filter((a) => a !== front);
  // screen axes: "up" = the first front substituent projected onto the plane perpendicular to u;
  // "right" = u × up (the viewer looks along u, so u points into the screen)
  const up0 = proj(F, fs[0]);
  const ul = Math.hypot(up0[0], up0[1], up0[2]);
  const up = up0.map((v) => v / ul);
  const right = [u[1] * up[2] - u[2] * up[1], u[2] * up[0] - u[0] * up[2], u[0] * up[1] - u[1] * up[0]];
  const ang = (from: MolAtom, a: number) => {
    const p = proj(from, a);
    return Math.atan2(p[0] * right[0] + p[1] * right[1] + p[2] * right[2], p[0] * up[0] + p[1] * up[1] + p[2] * up[2]);
  };
  return {
    front: fs.map((a) => ({ atom: a, angle: ang(F, a), label: groupLabel(mol, front, a) })),
    back: bs.map((a) => ({ atom: a, angle: ang(B, a), label: groupLabel(mol, back, a) })),
  };
}

/* ---------- prochirality ---------- */

type V3 = [number, number, number];
const sub3 = (a: MolAtom, b: MolAtom): V3 => [a.x - b.x, a.y - b.y, a.z - b.z];
const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** rank the given substituents of an atom by rule 1a; null if two of them tie */
function rankAround(mol: Mol, centre: number, subs: number[]): number[] | null {
  const nb = neighbours(mol);
  const nodes = subs.map((atom) => ({ z: ATOMIC_NUMBER[mol.atoms[atom].el] ?? 0, atom, dup: false, parent: centre, path: new Set([centre, atom]) }));
  const sorted = [...nodes].sort((a, b) => -compareNodes(mol, nb, a, b).cmp);
  for (let i = 0; i + 1 < sorted.length; i++) if (compareNodes(mol, nb, sorted[i], sorted[i + 1]).cmp === 0) return null;
  return sorted.map((n) => n.atom);
}

export interface TrigonalCentre {
  atom: number;
  /** substituents in CIP order (1, 2, 3) */
  ranked: number[];
  /** unit normal pointing to the Re face (seen from there, 1 → 2 → 3 runs clockwise); the Si face is opposite */
  re: V3;
}

/** prochiral carbonyl-type carbons: three neighbours, a double bond to a heteroatom, ranked without a tie */
export function trigonalCentres(mol: Mol): TrigonalCentre[] {
  const nb = neighbours(mol);
  const out: TrigonalCentre[] = [];
  mol.atoms.forEach((a, i) => {
    if (a.el !== 'C' || nb[i].length !== 3 || !nb[i].some((x) => x.order === 2 && mol.atoms[x.atom].el !== 'C')) return;
    const ranked = rankAround(mol, i, nb[i].map((x) => x.atom));
    if (!ranked) return;
    const [p, q, r] = ranked.map((j) => sub3(mol.atoms[j], a));
    // N = p×q + q×r + r×p points to the side from which p → q → r runs anticlockwise (Si); Re is opposite
    const N = [0, 1, 2].map((k) => cross3(p, q)[k] + cross3(q, r)[k] + cross3(r, p)[k]) as V3;
    out.push({ atom: i, ranked, re: norm3([-N[0], -N[1], -N[2]]) });
  });
  return out;
}

export interface ProchiralCentre {
  atom: number;
  /** the two enantiotopic hydrogens */
  proR: number;
  proS: number;
}

/**
 * sp³ atoms bearing two hydrogens and two different other substituents: replacing one hydrogen by D (which
 * ranks just above H) makes a stereocentre; the hydrogen whose replacement gives R is pro-R.
 */
export function prochiralCentres(mol: Mol): ProchiralCentre[] {
  const nb = neighbours(mol);
  const out: ProchiralCentre[] = [];
  mol.atoms.forEach((a, i) => {
    if (a.el !== 'C' || nb[i].length !== 4 || nb[i].some((x) => x.order !== 1)) return;
    const hs = nb[i].filter((x) => mol.atoms[x.atom].el === 'H').map((x) => x.atom);
    if (hs.length !== 2) return;
    const others = nb[i].filter((x) => mol.atoms[x.atom].el !== 'H').map((x) => x.atom);
    const ranked = rankAround(mol, i, others);
    if (!ranked) return;
    const d = descriptor(mol, i, [ranked[0], ranked[1], hs[0]]);
    out.push({ atom: i, proR: d === 'R' ? hs[0] : hs[1], proS: d === 'R' ? hs[1] : hs[0] });
  });
  return out;
}

/**
 * Add a hydride (H) to a trigonal carbon from the Re or the Si face: the C=X double bond becomes single, X gets
 * a hydrogen (an alcohol from a ketone or aldehyde), the new C–H points along the face normal and the three
 * old substituents are pushed back so that the carbon becomes tetrahedral.
 */
export function addToFace(mol: Mol, t: TrigonalCentre, face: 'Re' | 'Si'): Mol {
  const n = face === 'Re' ? t.re : ([-t.re[0], -t.re[1], -t.re[2]] as V3);
  const C = mol.atoms[t.atom];
  const nb = neighbours(mol);
  const atoms = mol.atoms.map((a) => ({ ...a }));
  // pyramidalize: move each substituent branch 0.36 Å away from the incoming hydrogen
  for (const s of nb[t.atom]) {
    for (const k of branchAtoms(mol, t.atom, s.atom) ?? []) {
      atoms[k].x -= 0.36 * n[0];
      atoms[k].y -= 0.36 * n[1];
      atoms[k].z -= 0.36 * n[2];
    }
  }
  const bonds = mol.bonds.map((b) => [...b] as [number, number, number]);
  const dbl = bonds.find((b) => (b[0] === t.atom || b[1] === t.atom) && b[2] === 2)!;
  dbl[2] = 1;
  const X = dbl[0] === t.atom ? dbl[1] : dbl[0];
  const hC = atoms.length;
  atoms.push({ el: 'H', x: C.x + 1.09 * n[0], y: C.y + 1.09 * n[1], z: C.z + 1.09 * n[2] });
  bonds.push([t.atom, hC, 1]);
  // hydrogen on X, roughly anti to the carbon in the plane of X's neighbours
  const XA = atoms[X];
  const away = norm3([XA.x - C.x, XA.y - C.y, XA.z - C.z]);
  const hX = atoms.length;
  atoms.push({ el: 'H', x: XA.x + 0.97 * (0.5 * away[0] - 0.6 * n[0]), y: XA.y + 0.97 * (0.5 * away[1] - 0.6 * n[1]), z: XA.z + 0.97 * (0.5 * away[2] - 0.6 * n[2]) });
  bonds.push([X, hX, 1]);
  return { atoms, bonds };
}
