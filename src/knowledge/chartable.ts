// Data, bases and derived results of the visualization type "character-table" (pure functions, no DOM).
import {
  charGroup, charMol, characters, basisFunctions, D_POLY, evalPoly, gaussMoment, genericFunctions, GROUP_NAMES, LINEAR_NAME, mulPoly, product, QUAD, reduce, repAtoms, repPoly, repXyz, rotatePoly, salcs, traceOf, tripleIntegral,
  type AtomFn, type CharGroup, type CharMol, type M, type Poly,
} from './characters.ts';
import type { Lobe } from './viz/mol2d.ts';
import type { Vec } from './symmetry.ts';

/**
 * xyz: x, y, z at the centre · d: the five d orbitals of the central atom · all: x, y, z on every atom (3N)
 * s: one s or sigma function on every outer atom · sH: the same, hydrogen only · pz: p orbitals along z ·
 * pt: p orbitals in the xy plane, perpendicular to the bond · pi: both p orbitals perpendicular to the bond
 */
export type BasisId = 'xyz' | 'd' | 'all' | 's' | 'sH' | 'pz' | 'pt' | 'pi';
export interface MolBasis { mol: string; bases: BasisId[] }
export type CharData = { mode: 'reduce'; molecules: MolBasis[] } | { mode: 'salc'; molecules: MolBasis[] } | { mode: 'product'; molecules: string[] };

export interface Basis {
  id: BasisId;
  /** atom functions; empty for xyz and d */
  fns: AtomFn[];
  names: string[];
  D: M[];
}
const E3: Vec[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const cache = new Map<string, Basis>();
export function basisOf(m: CharMol, id: BasisId): Basis {
  const key = `${m.id}/${id}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const g = charGroup(m.group);
  const at = (i: number): Vec => [m.atoms[i].x, m.atoms[i].y, m.atoms[i].z];
  const outer = m.atoms.map((_, i) => i).filter((i) => (id === 'sH' ? m.atoms[i].el === 'H' : i > 0));
  let fns: AtomFn[] = [];
  let names: string[] = [];
  if (id === 'all') { fns = m.atoms.flatMap((_, atom) => E3.map((v) => ({ atom, v }))); names = m.atoms.flatMap((_, i) => ['x', 'y', 'z'].map((c) => `${c}_{${i + 1}}`)); }
  else if (id === 'xyz') names = ['x', 'y', 'z'];
  else if (id === 'd') names = D_POLY.map((d) => d[0]);
  else {
    fns = outer.flatMap((atom): AtomFn[] => {
      const [x, y, z] = at(atom);
      const r = Math.hypot(x, y, z);
      if (id === 's' || id === 'sH') return [{ atom, v: null }];
      if (id === 'pz') return [{ atom, v: [0, 0, 1] }];
      if (id === 'pt') return [{ atom, v: [-y / Math.hypot(x, y), x / Math.hypot(x, y), 0] }];
      return E3.filter((e) => Math.abs(e[0] * x + e[1] * y + e[2] * z) < 0.01 * r).map((v) => ({ atom, v }));
    });
    names = fns.map((_, i) => `φ_{${i + 1}}`);
  }
  const D = id === 'xyz' ? repXyz(g) : id === 'd' ? repPoly(g, D_POLY.map((d) => d[1])) : repAtoms(g, m.atoms, fns);
  const b = { id, fns, names, D };
  cache.set(key, b);
  return b;
}

/** combination as text: "2φ_{1} − φ_{2} − φ_{3}"; [1/√N factor, sum] when the coefficients are whole-number multiples */
export function comboText(c: number[], names: string[]): { norm: string; sum: string } {
  const nz = c.filter((x) => Math.abs(x) > 1e-7);
  if (!nz.length) return { norm: '', sum: '0' };
  const s = Math.min(...nz.map(Math.abs));
  const whole = nz.every((x) => Math.abs(x / s - Math.round(x / s)) < 1e-5);
  const out: string[] = [];
  c.forEach((x, i) => {
    if (Math.abs(x) < 1e-7) return;
    const k = whole ? Math.round(Math.abs(x) / s) : Number(Math.abs(x).toFixed(3));
    out.push(`${x < 0 ? (out.length ? ' − ' : '−') : out.length ? ' + ' : ''}${k === 1 ? '' : k}${names[i]}`);
  });
  const N = Math.round(nz.reduce((t, x) => t + (x / s) ** 2, 0));
  return { norm: whole && N > 1 ? (Number.isInteger(Math.sqrt(N)) ? `1/${Math.sqrt(N)}` : `1/√${N}`) : '', sum: out.join('') };
}
/** unnormalised combination (whole numbers or half numbers from characters) */
export function rawText(c: number[], names: string[]): string {
  const out: string[] = [];
  c.forEach((x, i) => {
    if (Math.abs(x) < 1e-7) return;
    const k = Number(Math.abs(x).toFixed(2));
    out.push(`${x < 0 ? (out.length ? ' − ' : '−') : out.length ? ' + ' : ''}${k === 1 ? '' : k}${names[i]}`);
  });
  return out.join('') || '0';
}

/* ---------- orbitals of the central atom with the symmetry of a SALC ---------- */
const S0: [string, Poly][] = [['s', [[1, 0, 0, 0]]]];
const P0: [string, Poly][] = [['p_{x}', [[1, 1, 0, 0]]], ['p_{y}', [[1, 0, 1, 0]]], ['p_{z}', [[1, 0, 0, 1]]]];
const D0: [string, Poly][] = D_POLY.map(([n, p]) => [`d_{${n.replace(/[_^{}]/g, '').replace(/2/g, '²')}}`, p]);
export interface Ao { name: string; poly: Poly }
/** s, p, d orbitals that transform like partner m of the irrep */
export function centralAos(g: CharGroup, irrep: number, m: number): Ao[] {
  const ir = g.irreps[irrep];
  return [S0, P0, D0].flatMap((set) => {
    const D = repPoly(g, set.map((x) => x[1]));
    return set.filter((_, a) => Math.abs((ir.dim / g.ops.length) * D.reduce((s, d, o) => s + ir.D[o][m][m] * d[a][a], 0) - 1) < 1e-6).map(([name, poly]) => ({ name, poly }));
  });
}
/** pictures of the central orbitals: spheres at the lobes, signs from the function itself */
export function aoLobes(ao: Ao, sign: number): Lobe[] {
  if (ao.name === 's') return [{ at: [0, 0, 0], v: null, c: sign * 0.9, size: 0.6 }];
  if (ao.name.startsWith('p')) return [{ at: [0, 0, 0], v: ao.poly[0].slice(1) as Vec, c: sign, size: 0.75 }];
  const q = Math.SQRT1_2;
  const dirs: Vec[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [q, q, 0], [q, -q, 0], [q, 0, q], [q, 0, -q], [0, q, q], [0, q, -q]].flatMap((v) => [v as Vec, v.map((x) => -x + 0) as Vec]);
  const val = dirs.map((d) => evalPoly(ao.poly, d));
  const z2 = ao.name.includes('z²');
  const top = Math.max(...val.map(Math.abs));
  // d(z2): two large lobes and the ring, shown by four small ones; the other d orbitals: the four largest lobes
  const pick = z2 ? dirs.map((_, i) => i).filter((i) => i < 6) : dirs.map((_, i) => i).filter((i) => Math.abs(val[i]) > 0.99 * top);
  return pick.map((i) => { const big = Math.abs(val[i]) > 0.99 * top; return { at: dirs[i].map((x) => x * (big ? 0.52 : 0.32)) as Vec, v: null, c: Math.sign(val[i]) * sign * (big ? 0.55 : 0.28), size: 0.55 }; });
}
/** overlap sign of the central orbital with a combination (point sampling); 0 = no net overlap */
export function overlapSign(ao: Ao, m: CharMol, b: Basis, c: number[]): number {
  const s = b.fns.reduce((t, f, i) => {
    const a = m.atoms[f.atom];
    const p: Vec = [a.x, a.y, a.z];
    if (!f.v) return t + c[i] * evalPoly(ao.poly, p);
    const at = (k: number) => evalPoly(ao.poly, p.map((x, q) => x + k * f.v![q]) as Vec);
    return t + c[i] * (at(0.4) - at(-0.4));
  }, 0);
  return Math.abs(s) < 1e-6 ? 0 : Math.sign(s);
}

/* ---------- direct products ---------- */
export type OperatorId = 'mu' | 'quad' | 'one';
const COMP: Record<OperatorId, [string, Poly][]> = { mu: [['x', [[1, 1, 0, 0]]], ['y', [[1, 0, 1, 0]]], ['z', [[1, 0, 0, 1]]]], quad: QUAD.filter(([n]) => ['x^{2}', 'y^{2}', 'z^{2}', 'xy', 'xz', 'yz'].includes(n)), one: [['1', [[1, 0, 0, 0]]]] };
export const operatorChi = (g: CharGroup, op: OperatorId) => characters(g, repPoly(g, COMP[op].map((c) => c[1])));
/** views of the integrand: right, up, line of sight */
const S2 = Math.SQRT1_2;
export const VIEWS: { u: string; v: string; m: number[] }[] = [
  { u: 'x', v: 'y', m: [1, 0, 0, 0, 1, 0, 0, 0, 1] }, { u: 'x', v: 'z', m: [1, 0, 0, 0, 0, 1, 0, -1, 0] }, { u: 'y', v: 'z', m: [0, 1, 0, 0, 0, 1, 1, 0, 0] },
  { u: '(x−y)/√2', v: 'z', m: [S2, -S2, 0, 0, 0, 1, -S2, -S2, 0] },
];
export interface Integrand {
  /** which partner functions and which component of the operator */
  a: number;
  b: number;
  comp: string;
  view: number;
  /** density(u, v) = map(u, v)·exp(−u² − v²): the integrand summed along the line of sight */
  map: Poly;
  /** exact integral over all space, normalised functions */
  I: number;
  /** integral of the positive and of the negative part of the projected picture */
  plus: number;
  minus: number;
}
/** f in the coordinates of a view (rows of m = axes), integrated along the third axis with exp(−w²) */
function along(f: Poly, m: number[]): Poly {
  // f(r) with r = u·row0 + v·row1 + w·row2
  const g = rotatePoly(f, m);
  const out = new Map<string, [number, number, number, number]>();
  for (const [c, i, j, k] of g) {
    if (k % 2) continue;
    const w = gaussMoment([[1, 0, 0, k]]) / Math.PI;
    const t = out.get(`${i},${j}`) ?? [0, i, j, 0];
    t[0] += c * w;
    out.set(`${i},${j}`, t);
  }
  return [...out.values()].filter((t) => Math.abs(t[0]) > 1e-10);
}
const halves = (p: Poly) => {
  let [plus, minus] = [0, 0];
  const h = 0.16;
  for (let u = -4; u <= 4; u += h) for (let v = -4; v <= 4; v += h) { const x = evalPoly(p, [u + 0.013, v + 0.007, 0]) * Math.exp(-u * u - v * v) * h * h; if (x > 0) plus += x; else minus += x; }
  return { plus, minus };
};
/**
 * the integrals of all partners and components. The functions of each species are only representatives; when an
 * allowed integral is zero for them by accident (extra symmetry of simple polynomials), less special functions of the same species are used.
 */
function triples(g: CharGroup, i: number, op: OperatorId, f: number, allowed: boolean) {
  const make = (A: Poly[], B: Poly[]) => A.flatMap((a, ia) => B.flatMap((b, ib) => COMP[op].map(([comp, c]) => ({ ia, ib, comp, f: mulPoly(mulPoly(a, c), b), I: tripleIntegral(a, c, b), N: Math.sqrt(gaussMoment(mulPoly(a, a)) * gaussMoment(mulPoly(b, b)) * gaussMoment(mulPoly(c, c))) }))));
  const simple = make(g.irreps[i].f, g.irreps[f].f);
  if (!allowed || simple.some((x) => Math.abs(x.I) > 1e-6)) return simple;
  return make(genericFunctions(g, i), genericFunctions(g, f));
}
/** the clearest example of the integral: a non-zero one if symmetry allows it, otherwise one whose two halves cancel visibly */
export function integrand(g: CharGroup, i: number, op: OperatorId, f: number): Integrand {
  const n = reduce(g, operatorChi(g, op).map((x, k) => x * g.irreps[i].chi[k] * g.irreps[f].chi[k]))[0].n;
  const all = triples(g, i, op, f, n > 0);
  const best = all.reduce((x, y) => (Math.abs(y.I) > Math.abs(x.I) + 1e-9 ? y : x));
  const look = (e: (typeof all)[number]) => VIEWS.map((w, view) => { const map = along(e.f, w.m).map(([c, ...r]) => [c / e.N, ...r]) as Poly; return { map, view, ...halves(map) }; }).reduce((x, y) => (y.plus - y.minus > (x.plus - x.minus) * 1.05 ? y : x));
  let pick = best;
  let seen = look(best);
  if (Math.abs(best.I) < 1e-9) for (const e of all) { const s = look(e); if (s.plus - s.minus > (seen.plus - seen.minus) * 1.05) { pick = e; seen = s; } }
  return { a: pick.ia, b: pick.ib, comp: pick.comp, view: seen.view, map: seen.map, I: Math.abs(pick.I) < 1e-10 ? 0 : pick.I, plus: seen.plus, minus: seen.minus };
}
/** components of the operator that make the integral non-zero by symmetry (each belongs to one irrep in these groups, or is taken with its full representation) */
export function allowedComponents(g: CharGroup, i: number, op: OperatorId, f: number, v?: number): { comp: string; irrep: number; n: number }[] {
  if (op !== 'mu') return [];
  const { lin } = basisFunctions(g);
  return ['x', 'y', 'z'].map((comp) => {
    const irrep = lin.findIndex((l) => l.includes(comp));
    return { comp, irrep, n: reduce(g, product(g, i, irrep, f, ...(v === undefined ? [] : [v])))[0].n };
  });
}
export const nameIn = (m: CharMol | undefined, g: CharGroup, i: number) => (m?.linear ? LINEAR_NAME[g.irreps[i].name] ?? g.irreps[i].name : g.irreps[i].name);

/* ---------- checks ---------- */
/** characters as printed in the usual tables (Miessler, Appendix C), compared with the computed ones: name, order of the group, [degree, classes ...] */
const PRINTED: Record<string, string> = {
  C2v: 'A_{1} 1 1 1 1|A_{2} 1 1 -1 -1|B_{1} 1 -1 1 -1|B_{2} 1 -1 -1 1',
  C3v: 'A_{1} 1 1 1|A_{2} 1 1 -1|E 2 -1 0',
  C2h: 'A_{g} 1 1 1 1|B_{g} 1 -1 1 -1|A_{u} 1 1 -1 -1|B_{u} 1 -1 -1 1',
  D3h: 'A_{1}′ 1 1 1 1 1 1|A_{2}′ 1 1 -1 1 1 -1|E′ 2 -1 0 2 -1 0|A_{1}″ 1 1 1 -1 -1 -1|A_{2}″ 1 1 -1 -1 -1 1|E″ 2 -1 0 -2 1 0',
  D4h: 'A_{1g} 1 1 1 1 1 1 1 1 1 1|A_{2g} 1 1 1 -1 -1 1 1 1 -1 -1|B_{1g} 1 -1 1 1 -1 1 -1 1 1 -1|B_{2g} 1 -1 1 -1 1 1 -1 1 -1 1|E_{g} 2 0 -2 0 0 2 0 -2 0 0|A_{2u} 1 1 1 -1 -1 -1 -1 -1 1 1|B_{2u} 1 -1 1 -1 1 -1 1 -1 1 -1|E_{u} 2 0 -2 0 0 -2 0 2 0 0',
  Td: 'A_{1} 1 1 1 1 1|A_{2} 1 1 1 -1 -1|E 2 -1 2 0 0|T_{1} 3 0 -1 1 -1|T_{2} 3 0 -1 -1 1',
  Oh: 'A_{1g} 1 1 1 1 1 1 1 1 1 1|A_{2g} 1 1 -1 -1 1 1 -1 1 1 -1|E_{g} 2 -1 0 0 2 2 0 -1 2 0|T_{1g} 3 0 -1 1 -1 3 1 0 -1 -1|T_{2g} 3 0 1 -1 -1 3 -1 0 -1 1|T_{1u} 3 0 -1 1 -1 -3 -1 0 1 1|T_{2u} 3 0 1 -1 -1 -3 1 0 1 -1',
};
const ORDER: Record<string, number> = { C2v: 4, C3v: 6, C4v: 8, C2h: 4, D2h: 8, D3h: 12, D4h: 16, Td: 24, Oh: 48 };

export function checkGroups(): string[] {
  const out: string[] = [];
  for (const name of GROUP_NAMES) {
    const g = charGroup(name);
    const h = g.ops.length;
    const w = `character-table ${name}`;
    if (h !== ORDER[name]) out.push(`${w}: 阶为 ${h}，应为 ${ORDER[name]}`);
    if (g.classes.reduce((s, c) => s + c.ops.length, 0) !== h || new Set(g.classes.flatMap((c) => c.ops)).size !== h) out.push(`${w}: 各类没有恰好分完全部操作`);
    if (g.irreps.length !== g.classes.length) out.push(`${w}: 不可约表示的个数不等于类的个数`);
    if (g.irreps.reduce((s, x) => s + x.dim ** 2, 0) !== h) out.push(`${w}: 维数的平方和不等于群的阶`);
    for (const x of g.irreps) {
      // homomorphism, and characters constant on classes
      for (let a = 0; a < h; a += 1 + (h > 16 ? 2 : 0)) for (let b = 0; b < h; b++) {
        const c = g.table[a][b];
        if (x.D[c].some((r, i) => r.some((v, j) => Math.abs(v - x.D[a][i].reduce((s, q, k) => s + q * x.D[b][k][j], 0)) > 1e-8))) { out.push(`${w}: ${x.name} 的矩阵不满足群的乘法`); a = h; break; }
      }
      g.classes.forEach((c, k) => { if (c.ops.some((o) => Math.abs(traceOf(x.D[o]) - x.chi[k]) > 1e-8)) out.push(`${w}: ${x.name} 的特征标在同一类中不相等`); });
      if (!x.chi.every(Number.isInteger)) out.push(`${w}: ${x.name} 的特征标不是整数`);
    }
    // great orthogonality theorem, all matrix elements
    let bad = 0;
    g.irreps.forEach((a, i) => g.irreps.forEach((b, j) => { for (let m = 0; m < a.dim; m++) for (let n = 0; n < a.dim; n++) for (let p = 0; p < b.dim; p++) for (let q = 0; q < b.dim; q++) { const s = g.ops.reduce((t, _, o) => t + a.D[o][m][n] * b.D[o][p][q], 0); if (Math.abs(s - (i === j && m === p && n === q ? h / a.dim : 0)) > 1e-7) bad++; } }));
    if (bad) out.push(`${w}: 广义正交定理有 ${bad} 处不成立`);
    for (const line of (PRINTED[name] ?? '').split('|').filter(Boolean)) { const [n, ...c] = line.split(' '); const x = g.irreps.find((y) => y.name === n); if (!x || x.chi.join(' ') !== c.join(' ')) out.push(`${w}: ${n} 与教材的特征标表不一致`); }
    // direct products of all pairs
    g.irreps.forEach((a, i) => g.irreps.forEach((b, j) => {
      const r = reduce(g, product(g, i, j));
      if (r.some((x) => !Number.isInteger(x.n) || x.n < 0) || r.reduce((s, x) => s + x.n * g.irreps[x.irrep].dim, 0) !== a.dim * b.dim) out.push(`${w}: ${a.name}×${b.name} 约化不正确`);
      if (r[0].n !== (i === j ? 1 : 0)) out.push(`${w}: ${a.name}×${b.name} 含全对称表示的次数不对`);
    }));
  }
  return out;
}
export function checkBasis(m: CharMol, b: Basis): string[] {
  const out: string[] = [];
  const g = charGroup(m.group);
  const w = `character-table ${m.id}/${b.id}`;
  const N = b.D[0].length;
  const chi = characters(g, b.D);
  const red = reduce(g, chi);
  for (const r of red) if (!Number.isInteger(r.n) || r.n < 0) out.push(`${w}: ${g.irreps[r.irrep].name} 的系数 ${r.n} 不是非负整数`);
  if (red.reduce((s, r) => s + r.n * g.irreps[r.irrep].dim, 0) !== N) out.push(`${w}: 约化前后维数不守恒`);
  g.classes.forEach((c, k) => { if (c.ops.some((o) => Math.abs(traceOf(b.D[o]) - chi[k]) > 1e-8)) out.push(`${w}: 特征标在同一类中不相等`); });
  const all: number[][] = [];
  g.irreps.forEach((ir, i) => {
    const S = salcs(g, b.D, i);
    if (S.length !== red[i].n) out.push(`${w}: ${ir.name} 投影得到 ${S.length} 组，约化系数为 ${red[i].n}`);
    for (const c of S) {
      all.push(...c);
      g.ops.forEach((_, o) => c.forEach((v, q) => { for (let k = 0; k < N; k++) { const l = b.D[o][k].reduce((s, x, j) => s + x * v[j], 0), r = c.reduce((s, u, p) => s + ir.D[o][p][q] * u[k], 0); if (Math.abs(l - r) > 1e-7) { out.push(`${w}: ${ir.name} 的 SALC 没有按该表示变换`); return; } } }));
    }
  });
  if (all.length !== N) out.push(`${w}: SALC 的个数 ${all.length} 不等于基函数个数 ${N}`);
  all.forEach((a, i) => all.forEach((c, j) => { if (j >= i && Math.abs(a.reduce((s, x, k) => s + x * c[k], 0) - (i === j ? 1 : 0)) > 1e-7) out.push(`${w}: SALC 不正交归一`); }));
  return [...new Set(out)];
}
/** the integral vanishes exactly when the product does not contain the totally symmetric species */
export function checkIntegrals(m: CharMol): string[] {
  const g = charGroup(m.group);
  const out: string[] = [];
  g.irreps.forEach((a, i) => g.irreps.forEach((b, f) => {
    const n = reduce(g, operatorChi(g, 'mu').map((x, k) => x * a.chi[k] * b.chi[k]))[0].n;
    const allowed = n > 0;
    const big = Math.max(...triples(g, i, 'mu', f, allowed).map((x) => Math.abs(x.I)));
    if (!allowed && big > 1e-9) out.push(`character-table ${m.id}: ⟨${a.name}|μ|${b.name}⟩ 按对称性应为零，算得 ${big}`);
    if (allowed && big < 1e-6) out.push(`character-table ${m.id}: ⟨${a.name}|μ|${b.name}⟩ 按对称性可以不为零，但所选函数给出零`);
  }));
  return out;
}
export function checkCharData(d: unknown): string[] {
  const x = d as CharData | undefined;
  if (!x || !['reduce', 'salc', 'product'].includes(x.mode) || !x.molecules?.length) return ['character-table: data.mode 应为 reduce、salc 或 product，并给出分子'];
  const out: string[] = [];
  if (x.mode === 'product') for (const id of x.molecules) out.push(...checkIntegrals(charMol(id)));
  else for (const { mol, bases } of x.molecules) { if (!bases.length) out.push(`character-table: ${mol} 没有给出基`); for (const b of bases) { const m = charMol(mol); out.push(...checkBasis(m, basisOf(m, b))); } }
  return out;
}
