// "isolobal" mode of mo-diagram (pure functions, no DOM): two fragments side by side. The orbitals come from
// fragment-mo.ts: every fragment is a system of its own, split into the central atom and its ligands. Here only the
// frontier orbitals of both fragments are compared: number, symmetry, occupation, energy, share on the central atom.
import { checkFragments, fragments, verifyFragments, type FragmentData, type FragMo, type FragResult, type FragSystem } from './fragment-mo.ts';
import type { Ao, Atom, Shell } from './eht.ts';

export interface IsoFragment {
  system: FragSystem;
  /** plain name, e.g. "CH₃", and valence electrons of the neutral fragment (textbook count) */
  name: string;
  electrons: number;
  /** electrons of the saturated parent, and its name */
  full: number;
  parent: string;
  /** ids of the frontier orbitals from low to high, and other levels to draw with a short label */
  frontier: string[];
  others: { id: string; label: string }[];
}
export interface IsoPair {
  id: string;
  left: IsoFragment;
  right: IsoFragment;
  /** what one compares: a label and the orbital of each side */
  orbitals: { id: string; label: string; l: string; r: string }[];
  /** same charge on both sides: a neutral fragment with the same frontier occupation as the charged metal fragment */
  charged: Record<'-1' | '1', string>;
  note: string;
}
export interface IsolobalData { mode: 'isolobal'; pairs: IsoPair[]; par?: Record<string, Shell[]> }

const asData = (D: IsolobalData): FragmentData => ({ mode: 'fragments', systems: D.pairs.flatMap((p) => [p.left.system, p.right.system]), par: D.par });

export interface IsoLevel { mo: FragMo; frontier: boolean; label: string; occ: number }
export interface IsoSide { f: IsoFragment; r: FragResult; levels: IsoLevel[]; /** electrons in the frontier orbitals */ n: number; holes: number }
/** one fragment with dq electrons added; the frontier orbitals are filled from below, equal levels singly first */
export function isoSide(D: IsolobalData, f: IsoFragment, dq: number): IsoSide {
  const r = fragments(asData(D), f.system, {});
  const all = f.frontier.map((id) => r.mos.find((m) => m.id === id)!);
  const n = all.reduce((s, m) => s + m.occ, 0) + dq;
  let left = n;
  const levels: IsoLevel[] = all.sort((a, b) => a.E - b.E).map((mo) => { const occ = Math.min(left, 2 * mo.deg); left -= occ; return { mo, frontier: true, label: mo.id, occ }; });
  for (const o of f.others) { const mo = r.mos.find((m) => m.id === o.id)!; levels.push({ mo, frontier: false, label: o.label, occ: mo.occ }); }
  return { f, r, levels, n, holes: 2 * all.reduce((s, m) => s + m.deg, 0) - n };
}
/** member k (1 …) of an orbital; members of an e set are turned so that member 1 contains p(x), member 2 p(y) of the central atom */
export function member(s: IsoSide, id: string, k: number): number[] {
  const m = s.r.mos.find((x) => x.id === id)!;
  const p = (a: number) => s.r.bas.findIndex((b) => b.atom === 0 && b.l === 1 && b.m === a);
  if (m.deg === 1) {
    // sign: the large lobe points to the vacancy (+z), or to +x for the orbital of the b₁ type
    const c = m.mos[0];
    const w = Math.abs(c[p(2)]) > 1e-6 ? c[p(2)] : c[p(0)];
    return w < 0 ? c.map((x) => -x) : c;
  }
  const w = m.mos.map((c) => c[p(k - 1)]);
  const l = Math.hypot(...w);
  return m.mos[0].map((_, i) => m.mos.reduce((q, c, j) => q + (w[j] / l) * c[i], 0));
}
/** both fragments in one coordinate system, shifted along x */
export function together(a: IsoSide, b: IsoSide, ca: number[], cb: number[], xa: number, xb: number): { atoms: Atom[]; bas: Ao[]; c: number[]; sticks: [number, number][] } {
  const na = a.r.atoms.length;
  const move = (r: FragResult, x: number): Atom[] => r.atoms.map((q) => ({ el: q.el, at: [q.at[0] + x, q.at[1], q.at[2]] }));
  return {
    atoms: [...move(a.r, xa), ...move(b.r, xb)],
    bas: [...a.r.bas, ...b.r.bas.map((q) => ({ ...q, atom: q.atom + na }))],
    c: [...ca, ...cb],
    sticks: [...a.r.sticks, ...b.r.sticks.map(([i, j]): [number, number] => [i + na, j + na])],
  };
}
/** irreducible representation without its number: "8a1" → "a1" */
export const irrepOf = (id: string): string => id.replace(/^\d+/, '');

export function checkIsolobal(d: unknown): string[] {
  const D = d as IsolobalData;
  if (!D.pairs?.length) return ['mo-diagram: isolobal 模式缺少 pairs'];
  const out = checkFragments(asData(D));
  for (const p of D.pairs) for (const o of p.orbitals) if (!p.left.frontier.includes(o.l) || !p.right.frontier.includes(o.r)) out.push(`mo-diagram: isolobal ${p.id} 的轨道 ${o.label} 不是前线轨道`);
  return out;
}
/** the isolobal criteria that are absolute (Albright, section 21.1): number, symmetry, occupation */
export function verifyIsolobal(D: IsolobalData): string[] {
  const out = [...checkIsolobal(D), ...verifyFragments(asData(D))];
  if (out.length) return out;
  for (const p of D.pairs) {
    for (const dq of [-1, 0, 1]) {
      const [a, b] = [isoSide(D, p.left, dq), isoSide(D, p.right, dq)];
      const sym = (s: IsoSide) => s.levels.filter((l) => l.frontier).map((l) => irrepOf(l.mo.id)).sort().join();
      if (sym(a) !== sym(b)) out.push(`${p.id}: 前线轨道的对称性不同：${sym(a)} 与 ${sym(b)}`);
      if (a.n !== b.n || a.holes !== b.holes) out.push(`${p.id}: 前线轨道的电子数不同：${a.n} 与 ${b.n}`);
      if (!dq && (p.left.full - p.left.electrons !== a.holes || p.right.full - p.right.electrons !== b.holes)) out.push(`${p.id}: 空位数与“差几个电子满壳层”不符`);
    }
    for (const f of [p.left, p.right]) {
      const s = isoSide(D, f, 0);
      // every frontier orbital lies above the filled levels of the fragment
      const low = Math.min(...s.levels.filter((l) => l.frontier).map((l) => l.mo.E));
      const others = s.levels.filter((l) => !l.frontier);
      if (others.some((l) => l.mo.E > low || l.mo.occ !== 2 * l.mo.deg)) out.push(`${f.name}: 有非前线轨道高于前线轨道，或没有填满`);
      if (f.system.electrons[0] + f.system.electrons[1] !== s.r.electrons) out.push(`${f.name}: 电子数不对`);
      for (const id of f.frontier) for (let k = 1; k <= s.r.mos.find((m) => m.id === id)!.deg; k++) {
        const c = member(s, id, k);
        const n = c.reduce((q, x, i) => q + x * c.reduce((z, y, j) => z + s.r.S[i][j] * y, 0), 0);
        if (Math.abs(n - 1) > 1e-6) out.push(`${f.name} ${id}: 轨道没有归一化（${n}）`);
      }
    }
  }
  return out;
}
