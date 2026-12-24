// Molecular orbitals of small main-group molecules for the "main-group" mode of mo-diagram (pure functions, also run
// by scripts/checks/mo-diagram.ts): extended Hückel orbitals sorted by symmetry, fragment orbitals of the two
// sides of the diagram, shares, electrons, bond order. The energies are qualitative.
import { aos, overlaps, type Ao, type Atom, type Shell } from './eht.ts';
import { VALENCE } from './eht-params.ts';
import { solveSym, type GroupId, type SymLevel } from './symmetry-mo.ts';

export interface LevelSpec {
  /** number (valence orbitals only) and irreducible representation, e.g. "2σg", "1a2''" */
  id: string;
  /** textbook character: 1 bonding, 0 non-bonding, −1 antibonding */
  b: 1 | 0 | -1;
  /** other common name, e.g. "σg(2p)" */
  alias?: string;
}
export interface MgMolecule {
  id: string;
  name: string;
  group: GroupId;
  /** equilibrium geometry in Å */
  atoms: Atom[];
  /** where the geometry comes from */
  geometry: string;
  /** valence electrons */
  electrons: number;
  /** atoms of the left and of the right fragment, and their names */
  left: number[];
  right: number[];
  cols: [string, string];
  /** sticks to draw */
  sticks: [number, number][];
  /** orbitals from low to high in the order of the textbook / of experiment */
  levels: LevelSpec[];
  /** number of equal bonds over which the net bonding pairs are spread (bond order per bond); 0 = not one kind of bond */
  bonds: number;
  /** levels the calculation puts in the wrong order: their energies are exchanged so that the listed order holds */
  reorder?: { ids: string[]; why: string };
  /** s–p mixing at the start (items with the mixing control) */
  mix?: number;
  /** optional d shell of one element: illustrative parameters */
  d?: { el: string; n: number; z: number; H: [number, number, number] };
  /** orbital shown first */
  first: string;
  /** what this molecule shows */
  note: string;
}
export interface MainGroupData {
  mode: 'main-group';
  molecules: MgMolecule[];
  /** control "s–p mixing" (diatomics): scales the s(A)–p(B) overlap and resonance integrals */
  mixing?: boolean;
  /** electrons added to the neutral (or given) species: range */
  dq?: [number, number];
  /** bond length factor: range */
  scale: [number, number];
}

/** electrons that may be added or removed: at least one electron stays, and there must be room for all */
export function dqRange(d: MainGroupData, m: MgMolecule): [number, number] {
  const [a, b] = d.dq ?? [0, 0];
  const room = m.atoms.reduce((s, x) => s + VALENCE[x.el].reduce((q, h) => q + 2 * (2 * h.l + 1), 0), 0);
  return [Math.max(a, 1 - m.electrons), Math.min(b, room - m.electrons)];
}

export interface FragOrb { side: 0 | 1; label: string; E: number; deg: number; /** partner functions (full basis) */ fns: number[][] }
export interface MgLevel extends SymLevel {
  spec: LevelSpec;
  /** energy used in the diagram (differs from E only for re-ordered levels) */
  shown: number;
  occ: number;
  /** share of the left fragment */
  left: number;
  /** left–right overlap population per electron */
  op: number;
  /** share of every fragment orbital */
  from: number[];
  /** share of the optional d shell */
  dShare: number;
}
export interface MgResult { atoms: Atom[]; bas: Ao[]; S: number[][]; levels: MgLevel[]; frags: FragOrb[]; electrons: number; order: number; unpaired: number; moved: boolean; /** electrons in the optional d shell */ dPop: number }
export interface MgState { s: number; mix: number; dq: number; d3: boolean; Hd: number }

const dot = (a: number[], S: number[][], b: number[]) => a.reduce((s, x, i) => (x ? s + x * b.reduce((q, y, j) => q + S[i][j] * y, 0) : s), 0);
/** orbitals that the list of the molecule lacks (d shell added): character from the overlap population */
const unknown = (id: string, op: number): LevelSpec => ({ id, b: op < -0.05 ? -1 : op > 0.05 ? 1 : 0 });

const cacheS = new Map<string, number[][]>();
const baseOverlaps = (k: string, atoms: Atom[], bas: Ao[]) => {
  let S = cacheS.get(k);
  if (!S) {
    if (cacheS.size > 40) cacheS.clear();
    cacheS.set(k, (S = overlaps(atoms, bas)));
  }
  return S;
};

export function mainGroup(m: MgMolecule, o: MgState): MgResult {
  const useD = !!m.d && o.d3;
  const par: Record<string, Shell[]> = { ...VALENCE };
  if (useD) par[m.d!.el] = [...VALENCE[m.d!.el], { n: m.d!.n, l: 2, H: o.Hd, z: m.d!.z }];
  const atoms = m.atoms.map((a) => ({ el: a.el, at: a.at.map((x) => x * o.s) as Atom['at'] }));
  const bas = aos(atoms, par);
  const couple = o.mix === 1 ? undefined : (a: Ao, b: Ao) => (a.atom !== b.atom && a.l + b.l === 1 ? o.mix : 1);
  const r = solveSym(atoms, bas, m.group, couple, baseOverlaps(`${m.id}|${o.s}|${useD}`, atoms, bas));
  const side = bas.map((a) => (m.left.includes(a.atom) ? 0 : 1));

  // fragment orbitals: shells of a single atom, symmetry-adapted group orbitals of several atoms
  const frags: FragOrb[] = [];
  ([m.left, m.right] as const).forEach((set, sd) => {
    const idx = bas.map((_, i) => i).filter((i) => set.includes(bas[i].atom));
    const put = (c: number[]) => { const v = bas.map(() => 0); c.forEach((x, k) => (v[idx[k]] = x)); return v; };
    if (set.length === 1) {
      for (const i of idx) if (bas[i].m === 0) frags.push({ side: sd as 0 | 1, label: `${bas[i].n}${'spd'[bas[i].l]}`, E: bas[i].H, deg: 2 * bas[i].l + 1, fns: Array.from({ length: 2 * bas[i].l + 1 }, (_, k) => bas.map((_x, j) => (j === i + k ? 1 : 0))) });
    } else {
      const at = set.map((i) => atoms[i]);
      const fb = idx.map((i) => ({ ...bas[i], atom: set.indexOf(bas[i].atom) }));
      const f = solveSym(at, fb, m.group, undefined, idx.map((i) => idx.map((j) => r.S[i][j])));
      for (const L of f.levels) frags.push({ side: sd as 0 | 1, label: L.irrep, E: L.E, deg: L.deg, fns: L.mos.map(put) });
    }
  });

  const levels: MgLevel[] = r.levels.map((L) => {
    const c = L.mos[0];
    const Sc = r.S.map((q) => q.reduce((s, x, j) => s + x * c[j], 0));
    let op = 0;
    c.forEach((x, i) => { if (side[i] === 0) c.forEach((y, j) => { if (side[j] === 1) op += 2 * x * y * r.S[i][j]; }); });
    const from = frags.map((f) => f.fns.reduce((s, v) => {
      // expansion coefficient of the fragment part of the orbital (metric of the fragment itself)
      const a = v.reduce((q, x, i) => (x ? q + x * c.reduce((p, y, j) => (side[j] === f.side ? p + r.S[i][j] * y : p), 0) : q), 0);
      return s + a * v.reduce((q, x, i) => q + x * Sc[i], 0);
    }, 0));
    return {
      ...L,
      spec: m.levels.find((x) => x.id === L.id) ?? unknown(L.id, op),
      shown: L.E,
      occ: 0,
      left: c.reduce((s, x, i) => (side[i] === 0 ? s + x * Sc[i] : s), 0),
      op,
      from,
      dShare: c.reduce((s, x, i) => (bas[i].l === 2 ? s + x * Sc[i] : s), 0),
    };
  });

  let moved = false;
  if (m.reorder) {
    const set = m.reorder.ids.map((id) => levels.find((l) => l.id === id)!);
    const E = set.map((l) => l.E).sort((a, b) => a - b);
    set.forEach((l, i) => { if (l.E !== E[i]) moved = true; l.shown = E[i]; });
    levels.sort((a, b) => a.shown - b.shown);
  }
  const electrons = m.electrons + o.dq;
  let left = electrons;
  let unpaired = 0;
  for (const l of levels) {
    l.occ = Math.min(left, 2 * l.deg);
    left -= l.occ;
    unpaired += l.occ <= l.deg ? l.occ : 2 * l.deg - l.occ;
  }
  const order = levels.reduce((s, l) => s + l.occ * l.spec.b, 0) / 2 / (m.bonds || 1);
  return { atoms, bas, S: r.S, levels, frags, electrons, order, unpaired, moved, dPop: levels.reduce((s, l) => s + l.occ * l.dShare, 0) };
}

/** orbitals of one level are normalised and orthogonal to all others (largest deviation) */
export function orthonormality(r: MgResult): number {
  const all = r.levels.flatMap((l) => l.mos);
  let w = 0;
  all.forEach((a, i) => { for (let j = 0; j <= i; j++) w = Math.max(w, Math.abs(dot(a, r.S, all[j]) - (i === j ? 1 : 0))); });
  return w;
}

/** order of the computed energies agrees with the order listed for the molecule (occupied levels) */
export function orderAgrees(m: MgMolecule, r: MgResult): boolean {
  let e = m.electrons;
  const want: string[] = [];
  for (const s of m.levels) { if (e <= 0) break; want.push(s.id); e -= 2 * (r.levels.find((l) => l.id === s.id)?.deg ?? 1); }
  const got = r.levels.map((l) => l.id).filter((id) => want.includes(id));
  return got.join() === want.join() && r.levels.slice(0, want.length).every((l) => want.includes(l.id));
}

export function checkMainGroup(d: unknown): string[] {
  const x = d as Partial<MainGroupData>;
  if (!x.molecules?.length || !x.scale || !(x.scale[0] <= 1 && x.scale[1] >= 1)) return ['mo-diagram: main-group 模式缺少分子或键长范围'];
  const out: string[] = [];
  for (const m of x.molecules) {
    const w = `mo-diagram: ${m.name}`;
    const both = [...m.left, ...m.right].sort((a, b) => a - b).join();
    if (both !== m.atoms.map((_, i) => i).join()) out.push(`${w} 的左右两组原子没有恰好覆盖整个分子`);
    if (m.atoms.some((a) => !VALENCE[a.el])) out.push(`${w} 含有没有参数的元素`);
    if (!m.geometry || !m.note) out.push(`${w} 缺少几何构型的出处或说明`);
    if (!m.levels.some((l) => l.id === m.first)) out.push(`${w} 的起始轨道 ${m.first} 不在轨道表中`);
    if (m.reorder && (!m.reorder.why || m.reorder.ids.some((i) => !m.levels.some((l) => l.id === i)))) out.push(`${w} 的能级调整缺少理由或轨道`);
  }
  return out;
}
