// "pmo" mode of mo-diagram (pure functions, no DOM): a molecule built from two fragments, exact extended Hückel
// orbitals next to the perturbation series of Albright, Burdett, Whangbo (2nd ed., ch. 3).
//   fragment orbitals φ with energies e⁰;  S̃_ij = ⟨φ_i|φ_j⟩, H̃_ij = ⟨φ_i|H|φ_j⟩ between the fragments
//   equal levels (eq. 3.31–3.33)     ψ± = (φ_a ± φ_b)/√(2 ± 2S̃),  e⁽¹⁾ = ±(H̃ − e⁰S̃),  e⁽²⁾ = −S̃(H̃ − e⁰S̃)
//   nearly equal levels (|Δe| < NEAR, control `near`): the two-level problem is solved exactly first
//   other levels (eq. 3.13–3.19)     t_ji⁽¹⁾ = (H̃_ij − e_i S̃_ij)/(e_i − e_j),  e_i⁽²⁾ = Σ_j (H̃_ij − e_i S̃_ij)²/(e_i − e_j)
//                                    t_ki⁽²⁾ = Σ_j (H̃_ij − e_i S̃_ij)(H̃_jk − e_i S̃_jk)/[(e_i − e_k)(e_i − e_j)]
// Two controls act on the calculation: `lam` scales all S̃ and H̃ (switches the interaction on), `dE` moves all levels of
// the right fragment (and changes H̃ by K·S̃·dE/2 as the Wolfsberg–Helmholz formula asks for). Energies are qualitative.
import { aos, hamiltonian, overlaps, type Ao, type Atom, type Shell } from './eht.ts';
import { VALENCE } from './eht-params.ts';
import { aoMatrix, solveSym, type GroupId } from './symmetry-mo.ts';
import { eighGeneral } from '../chem/linalg.ts';

/** parameters of eht-params.ts plus the heavier halogens from the same two charts (Albright, charts 2.9 and 1.3) */
export const PMO_PAR: Record<string, Shell[]> = {
  ...VALENCE,
  Br: [{ n: 4, l: 0, H: -24.4, z: 2.64 }, { n: 4, l: 1, H: -12.5, z: 2.26 }],
  I: [{ n: 5, l: 0, H: -20.9, z: 2.68 }, { n: 5, l: 1, H: -11.2, z: 2.32 }],
};

export interface PmoSystem {
  id: string;
  name: string;
  /** names of the left and right fragment */
  cols: [string, string];
  /** symmetry kept by both fragments and by the molecule (axis z) */
  group: GroupId;
  /** coordinates (Å) of the two fragments at the distance d */
  geo: (d: number) => { a: Atom[]; b: Atom[] };
  /** distance control [min, max, start]; label in the item language */
  d: [number, number, number];
  dLabel: string;
  sticks: [number, number][];
  /** the right fragment is the inversion image of the left one: levels are labelled g / u while dE = 0 */
  twin?: boolean;
  geometry: string;
  /** valence electrons of the fragments */
  electrons: [number, number];
  /** names of the fragment orbitals: 'A:1a1' → 'σ(CH)' */
  names: Record<string, string>;
  /** fragment orbital whose level is shown first */
  first: string;
  note: string;
  /** checked: ids of the occupied molecular orbitals from low to high, and where this order is printed; `swap`: words of the note that admit a different computed order */
  expect?: { order: string[]; src: string; swap?: string };
  /** donor–acceptor adducts: donor orbital, acceptor orbital, local (visible) excitation starts from `local` */
  adduct?: { donor: string; acceptor: string; local: string; axis: 'z' };
}
export interface PmoData {
  mode: 'pmo';
  systems: PmoSystem[];
  /** adduct pages: measured spectra and computed shares from the literature */
  adducts?: {
    spectra: { base: string; vis: number; ct?: number }[];
    spectraSrc: string;
    shifts: { base: string; dnu: number }[];
    shiftsSrc: string;
    views: { title: string; text: string; src: string }[];
  };
}

export interface Fo { id: string; side: 0 | 1; irrep: string; deg: number; e: number; occ: number; name: string; /** one vector per partner, atomic-orbital basis */ fns: number[][] }
export interface Term { other: string; /** same fragment: second-order mixing through the other one */ S: number; W: number; dE: number; t: number; e2: number }
export interface PmoLevel {
  /** id of the fragment orbital this level grows out of; for equal levels the lower one takes the left name */
  home: string;
  /** label in the molecule, e.g. "2a1" */
  id: string;
  irrep: string;
  deg: number;
  occ: number;
  /** exact energy, zeroth order, first order, second order of the equal pair, second order of the rest, sum of the series */
  E: number; e0: number; e1: number; e2d: number; e2: number; pt: number;
  pair: string | null;
  terms: Term[];
  /** second-order mixing with orbitals of the same fragment */
  second: { other: string; t: number }[];
  /** largest first-order coefficient: the series is useful only while it is small */
  tMax: number;
  /** orbitals (atomic-orbital basis, one per partner): exact, zeroth order, with first order, with second order */
  exact: number[][]; o0: number[][]; o1: number[][]; o2: number[][];
  /** share of every fragment orbital in the exact orbital */
  from: number[];
  left: number;
  op: number;
}
export interface PmoResult {
  atoms: Atom[]; na: number; bas: Ao[]; S: number[][]; fo: Fo[]; levels: PmoLevel[]; twin: boolean;
  electrons: number;
  /** electrons lost by the left fragment */
  moved: number;
  /** Σ occupied exact levels − Σ occupied fragment levels */
  dEtot: number;
}
export interface PmoState { lam: number; dE: number; d: number; near?: boolean }
/** levels of the two fragments closer than this (eV) are combined first; a convention of this page */
export const NEAR = 1;

const K = 1.75;
const dot = (a: number[], b: number[]) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const apply = (M: number[][], v: number[]) => M.map((r) => dot(r, v));
const comb = (c: number[], fns: number[][]) => fns[0].map((_, i) => c.reduce((s, x, k) => (x ? s + x * fns[k][i] : s), 0));
const parity = (irrep: string, s: 1 | -1) => (irrep === 'a1' ? (s > 0 ? 'a1g' : 'a2u') : `${irrep}${s > 0 ? 'g' : 'u'}`);

const base = new Map<string, { atoms: Atom[]; na: number; bas: Ao[]; S: number[][]; H: number[][]; fo: Fo[] }>();
function setup(s: PmoSystem, d: number) {
  const key = `${s.id}|${s.name}|${d}`;
  const hit = base.get(key);
  if (hit) return hit;
  const { a, b } = s.geo(d);
  const atoms = [...a, ...b];
  const bas = aos(atoms, PMO_PAR);
  const S = overlaps(atoms, bas);
  const H = hamiltonian(bas, S);
  const na = bas.filter((x) => x.atom < a.length).length;
  const n = bas.length;
  const fo: Fo[] = [];
  ([a, b] as const).forEach((at, sd) => {
    if (sd && s.twin) {
      // same orbitals, carried over by the inversion
      const D = aoMatrix(atoms, bas, [[-1, 0, 0], [0, -1, 0], [0, 0, -1]])!;
      for (const f of fo.slice()) fo.push({ ...f, id: `B${f.id.slice(1)}`, side: 1, fns: f.fns.map((c) => apply(D, c)) });
      return;
    }
    const r = solveSym(at, aos(at, PMO_PAR), s.group);
    const off = sd ? na : 0;
    for (const l of r.levels) fo.push({ id: `${'AB'[sd]}:${l.id}`, side: sd as 0 | 1, irrep: l.irrep, deg: l.deg, e: l.E, occ: 0, name: '', fns: l.mos.map((c) => { const v = new Array<number>(n).fill(0); c.forEach((x, i) => (v[off + i] = x)); return v; }) });
  });
  for (const f of fo) f.name = s.names[f.id] ?? f.id.slice(2);
  for (const sd of [0, 1] as const) { let e = s.electrons[sd]; for (const f of fo.filter((x) => x.side === sd).sort((x, y) => x.e - y.e)) { f.occ = Math.min(e, 2 * f.deg); e -= f.occ; } }
  if (base.size > 60) base.clear();
  const out = { atoms, na: a.length, bas, S, H, fo };
  base.set(key, out);
  return out;
}

interface Start { home: string; irrep: string; deg: number; e0: number; e1: number; e2d: number; e: number; pair: string | null; /** coefficients over the fragment orbitals */ c: number[] }

export function pmo(s: PmoSystem, st: PmoState): PmoResult {
  const { atoms, na, bas, S: S0, H: H0, fo } = setup(s, st.d);
  const sideOf = bas.map((x) => (x.atom < na ? 0 : 1));
  const N = fo.length;
  const twin = !!s.twin && Math.abs(st.dE) < 1e-9;
  /** matrices over the fragment orbitals for one partner function */
  const mats = (p: number) => {
    const v = fo.map((f) => f.fns[Math.min(p, f.deg - 1)]);
    const Sv = v.map((x) => apply(S0, x));
    const Hv = v.map((x) => apply(H0, x));
    const S = fo.map((f, i) => fo.map((g, j) => (i === j ? 1 : f.side === g.side || f.irrep !== g.irrep ? 0 : st.lam * dot(v[i], Sv[j]))));
    const H = fo.map((f, i) => fo.map((g, j) => (i === j ? f.e + (f.side ? st.dE : 0) : f.side === g.side || f.irrep !== g.irrep ? 0 : st.lam * (dot(v[i], Hv[j]) + (K * st.dE * dot(v[i], Sv[j])) / 2))));
    return { v, S, H };
  };
  const unit = (i: number) => fo.map((_, k) => (k === i ? 1 : 0));
  const q2 = (M: number[][], a: number[], b: number[]) => dot(a, apply(M, b));

  const solve1 = (p: number) => {
    const { v, S, H } = mats(p);
    // step 1: equal levels of the two fragments
    const start: Start[] = [];
    const used = new Set<number>();
    fo.forEach((f, i) => {
      if (used.has(i) || p >= f.deg) return;
      const e = H[i][i];
      const mate = (tol: number) => fo.reduce((b, g, k) => (g.side === 1 && g.irrep === f.irrep && !used.has(k) && Math.abs(H[k][k] - e) < tol && (b < 0 || Math.abs(H[k][k] - e) < Math.abs(H[b][b] - e)) ? k : b), -1);
      let j = f.side ? -1 : mate(1e-7);
      if (j >= 0) {
        used.add(j);
        const sg = S[i][j] < 0 ? -1 : 1;
        const s12 = Math.abs(S[i][j]);
        const h = sg * H[i][j] - e * s12;
        for (const x of [1, -1]) {
          const nrm = Math.sqrt(2 + 2 * x * s12);
          start.push({ home: x > 0 ? f.id : fo[j].id, irrep: twin ? parity(f.irrep, (x * sg) as 1 | -1) : f.irrep, deg: f.deg, e0: e, e1: x * h, e2d: -s12 * h, e: (e + x * sg * H[i][j]) / (1 + x * s12), pair: x > 0 ? fo[j].id : f.id, c: unit(i).map((y, k) => (y + (k === j ? x * sg : 0)) / nrm) });
        }
        return;
      }
      j = f.side || st.near === false ? -1 : mate(NEAR);
      if (j >= 0 && Math.abs(H[i][j]) > 1e-9) {
        used.add(j);
        const r = eighGeneral([[e, H[i][j]], [H[i][j], H[j][j]]], [[1, S[i][j]], [S[i][j], 1]]);
        const [lo, hi] = e <= H[j][j] ? [i, j] : [j, i];
        [lo, hi].forEach((k, q) => {
          const c = r.vectors[q];
          const x = (k === i ? c[0] : c[1]) < 0 ? -1 : 1;
          start.push({ home: fo[k].id, irrep: f.irrep, deg: f.deg, e0: H[k][k], e1: r.values[q] - H[k][k], e2d: 0, e: r.values[q], pair: fo[k === i ? j : i].id, c: fo.map((_, m) => (m === i ? x * c[0] : m === j ? x * c[1] : 0)) });
        });
        return;
      }
      start.push({ home: f.id, irrep: f.irrep, deg: f.deg, e0: e, e1: 0, e2d: 0, e, pair: null, c: unit(i) });
    });
    // step 2: all others; exact solution inside every irreducible representation
    return start.map((a) => {
      const peers = start.filter((b) => b.irrep === a.irrep);
      const W = (b: Start, c: Start) => q2(H, b.c, c.c) - a.e * q2(S, b.c, c.c);
      const terms = peers.filter((b) => b !== a).map((b) => { const w = W(a, b); const dE = a.e - b.e; return { other: b.home, S: q2(S, a.c, b.c), W: w, dE, t: w / dE, e2: (w * w) / dE }; }).filter((x) => Math.abs(x.W) > 1e-9);
      const second = peers.filter((k) => k !== a && !terms.some((x) => x.other === k.home)).map((k) => ({ other: k.home, t: terms.reduce((q, x) => q + (x.W * W(peers.find((y) => y.home === x.other)!, k)) / ((a.e - k.e) * x.dE), 0) })).filter((x) => Math.abs(x.t) > 1e-9);
      const e2 = terms.reduce((q, x) => q + x.e2, 0);
      const order = [...peers].sort((x, y) => x.e - y.e || x.home.localeCompare(y.home));
      const r = eighGeneral(order.map((x) => order.map((y) => q2(H, x.c, y.c))), order.map((x) => order.map((y) => q2(S, x.c, y.c))));
      const k = order.indexOf(a);
      const vec = r.vectors[k];
      const sg = vec[k] < 0 ? -1 : 1;
      const cx = fo.map((_, i) => sg * vec.reduce((q, x, j) => q + x * order[j].c[i], 0));
      const add = (xs: { other: string; t: number }[], from: number[]) => from.map((x, i) => x + xs.reduce((q, y) => q + y.t * start.find((z) => z.home === y.other)!.c[i], 0));
      const norm = (c: number[]) => { const l = Math.sqrt(Math.max(1e-12, q2(S, c, c))); return c.map((x) => x / l); };
      const c1 = add(terms, a.c);
      const Sc = apply(S, cx);
      const from = cx.map((x, i) => x * Sc[i]);
      let op = 0;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (fo[i].side < fo[j].side) op += 2 * cx[i] * cx[j] * S[i][j];
      return { a, E: r.values[k], terms, second, e2, tMax: Math.max(0, ...terms.map((x) => Math.abs(x.t))), from, op, ex: comb(cx, v), o0: comb(norm(a.c), v), o1: comb(norm(c1), v), o2: comb(norm(add(second, c1)), v) };
    });
  };
  const parts = Array.from({ length: Math.max(...fo.map((f) => f.deg)) }, (_, p) => solve1(p));
  const levels: PmoLevel[] = parts[0].map((x) => {
    const same = parts.slice(0, x.a.deg).map((q) => q.find((y) => y.a.home === x.a.home)!);
    return { home: x.a.home, id: '', irrep: x.a.irrep, deg: x.a.deg, occ: 0, E: x.E, e0: x.a.e0, e1: x.a.e1, e2d: x.a.e2d, e2: x.e2, pt: x.a.e0 + x.a.e1 + x.a.e2d + x.e2, pair: x.a.pair, terms: x.terms, second: x.second, tMax: x.tMax, exact: same.map((y) => y.ex), o0: same.map((y) => y.o0), o1: same.map((y) => y.o1), o2: same.map((y) => y.o2), from: x.from, left: x.from.reduce((q, y, i) => (fo[i].side ? q : q + y), 0), op: x.op };
  }).sort((x, y) => x.E - y.E);
  const seen: Record<string, number> = {};
  const electrons = s.electrons[0] + s.electrons[1];
  let e = electrons;
  for (const l of levels) { l.id = `${(seen[l.irrep] = (seen[l.irrep] ?? 0) + 1)}${l.irrep}`; l.occ = Math.min(e, 2 * l.deg); e -= l.occ; }
  const S = S0.map((r, i) => r.map((x, j) => (sideOf[i] === sideOf[j] ? x : st.lam * x)));
  return {
    atoms, na, bas, S, levels, twin, electrons,
    fo: fo.map((f) => ({ ...f, e: f.e + (f.side ? st.dE : 0) })),
    moved: s.electrons[0] - levels.reduce((q, l) => q + l.occ * l.left, 0),
    dEtot: levels.reduce((q, l) => q + l.occ * l.E, 0) - fo.reduce((q, f) => q + f.occ * (f.e + (f.side ? st.dE : 0)), 0),
  };
}

/** overlap of the donor orbital with the acceptor orbital when the acceptor (a diatomic on the z axis) is turned about
 *  its nearer atom: 0° = donor on the extension of the bond, 90° = side-on */
const dirCache = new Map<string, number>();
export function directional(s: PmoSystem, d: number, deg: number): number {
  const key = `${s.id}|${s.name}|${d}|${deg}`;
  const hit = dirCache.get(key);
  if (hit !== undefined) return hit;
  const { atoms, na, bas, fo } = setup(s, d);
  const D = fo.find((f) => f.id === s.adduct!.donor)!;
  const A = fo.find((f) => f.id === s.adduct!.acceptor)!;
  const w = (deg * Math.PI) / 180;
  const o = atoms[na].at;
  const turned = atoms.map((a, i) => { const z = a.at[2] - o[2]; return i < na ? a : { el: a.el, at: [z * Math.sin(w), 0, o[2] + z * Math.cos(w)] as Atom['at'] }; });
  // the σ* orbital has only s and p(z) parts; p(z) turns with the bond
  const c = A.fns[0].map((x, i) => (bas[i].l === 0 ? x : 0));
  A.fns[0].forEach((x, i) => { if (bas[i].l === 1 && bas[i].m === 2) { c[i] += x * Math.cos(w); c[i - 2] += x * Math.sin(w); } });
  const out = dot(D.fns[0], apply(overlaps(turned, bas), c));
  if (dirCache.size > 2000) dirCache.clear();
  dirCache.set(key, out);
  return out;
}
/** the two excitations of an adduct (differences of orbital energies, eV) */
export function transitions(s: PmoSystem, r: PmoResult): { local: number; ct: number } {
  // the molecular orbital with the largest share of a fragment orbital
  const E = (h: string) => { const k = r.fo.findIndex((f) => f.id === h); return r.levels.reduce((x, y) => (y.from[k] > x.from[k] ? y : x)).E; };
  const a = s.adduct!;
  return { local: E(a.acceptor) - E(a.local), ct: E(a.acceptor) - E(a.donor) };
}
/** overlap population between two atoms (all occupied orbitals) */
export function bondPopulation(r: PmoResult, a: number, b: number): number {
  let q = 0;
  for (const l of r.levels) if (l.occ) for (const c of l.exact) for (let i = 0; i < c.length; i++) if (r.bas[i].atom === a) for (let j = 0; j < c.length; j++) if (r.bas[j].atom === b) q += (l.occ / l.deg) * 2 * c[i] * c[j] * r.S[i][j];
  return q;
}

export const RANGE = { lam: [0, 1.2, 0.05], dE: [-6, 6, 0.5] } as const;
export function checkPmo(d: PmoData): string[] {
  const out: string[] = [];
  if (!d.systems?.length) return ['mo-diagram: pmo 模式缺少 systems'];
  for (const s of d.systems) {
    const w = `mo-diagram: ${s.name}`;
    if (!s.geometry || !s.note || !s.dLabel) out.push(`${w} 缺少几何构型出处或说明`);
    if (!(s.d[0] <= s.d[2] && s.d[2] <= s.d[1])) out.push(`${w} 的距离范围不对`);
  }
  if (new Set(d.systems.map((s) => s.id)).size !== d.systems.length) out.push('mo-diagram: systems 的 id 重复');
  if (d.adducts && (!d.adducts.spectraSrc || !d.adducts.shiftsSrc || d.adducts.views.some((v) => !v.src))) out.push('mo-diagram: 加合物数据缺少出处');
  return out;
}

/** numerical checks (run by scripts/checks/mo-diagram.ts) */
export function verifyPmo(d: PmoData): string[] {
  const out = checkPmo(d);
  if (out.length) return out;
  for (const s of d.systems) {
    const say = (t: string) => out.push(`${s.name}: ${t}`);
    const at = (o: Partial<PmoState>) => pmo(s, { lam: 1, dE: 0, d: s.d[2], ...o });
    const r = at({});
    // the block solution equals the direct solution of the whole molecule
    const dir = eighGeneral(hamiltonian(r.bas, r.S), r.S).values;
    const all = r.levels.flatMap((l) => Array.from({ length: l.deg }, () => l.E)).sort((a, b) => a - b);
    if (all.length !== dir.length || all.some((x, i) => Math.abs(x - dir[i]) > 1e-6)) say('精确能级与整个分子直接计算的结果不同');
    for (const f of r.fo) if (!s.names[f.id]) say(`片段轨道 ${f.id} 没有名称`);
    for (const k of Object.keys(s.names)) if (!r.fo.some((f) => f.id === k)) say(`没有片段轨道 ${k}`);
    if (!r.fo.some((f) => f.id === s.first)) say(`起始轨道 ${s.first} 不存在`);
    for (const o of [{}, { near: false }, { lam: 0 }, { lam: 0.5 }, { lam: 1.2 }, { dE: -6 }, { dE: -3 }, { dE: 6 }, { d: s.d[0] }, { d: s.d[1] }]) {
      const q = at(o);
      const t = JSON.stringify(o);
      if (q.levels.reduce((a, l) => a + l.occ, 0) !== q.electrons) say(`${t} 电子总数不对`);
      for (const l of q.levels) {
        if (![l.E, l.pt, l.e2, l.tMax, l.op, l.left, ...l.from, ...l.exact[0], ...l.o2[0]].every(Number.isFinite)) say(`${t} ${l.id} 有非有限值`);
        if (Math.abs(l.from.reduce((a, b) => a + b, 0) - 1) > 1e-6) say(`${t} ${l.id} 的份额之和不是 1`);
        l.exact.forEach((c, i) => l.exact.forEach((c2, j) => { if (Math.abs(dot(c, apply(q.S, c2)) - (i === j ? 1 : 0)) > 1e-6) say(`${t} ${l.id} 不正交归一`); }));
      }
      if (q.levels.reduce((a, l) => a + l.deg, 0) !== q.bas.length) say(`${t} 轨道数不对`);
    }
    if (at({ lam: 0 }).levels.some((l) => Math.abs(l.E - l.e0) > 1e-9)) say('没有相互作用时能级应不变');
    // the series is exact to second order: the error falls at least with the third power of λ
    for (const l of at({ lam: 0.1 }).levels) { const h = at({ lam: 0.05 }).levels.find((x) => x.home === l.home)!; const [a, b] = [Math.abs(l.pt - l.E), Math.abs(h.pt - h.E)]; if (a > 1e-7 && !(b < a / 5)) say(`${l.home} 的微扰误差没有按 λ³ 减小：${a}、${b}`); }
    const e = s.expect;
    if (e) { const got = r.levels.filter((l) => l.occ).map((l) => l.id).join('<'); const same = got === e.order.join('<'); if (same === !!e.swap) say(`占据轨道的次序是 ${got}，教材是 ${e.order.join('<')}${e.swap ? '，说明中却写着不同' : '，没有说明'}`); if (e.swap && !s.note.includes(e.swap)) say('次序与教材不同，却没有写进说明'); }
    if (s.adduct) {
      const near = at({ d: s.d[0] });
      const far = at({ d: s.d[1] });
      const [a, b] = [transitions(s, near), transitions(s, far)];
      if (!(a.local > b.local)) say('靠近时可见区跃迁应蓝移');
      if (!(near.moved > far.moved && far.moved > 0)) say('给体没有失去电子');
      if (!(Math.abs(directional(s, s.d[2], 0)) > Math.abs(directional(s, s.d[2], 90)) + 0.02)) say('重叠在直线方向上不是更大');
    }
  }
  return out;
}
