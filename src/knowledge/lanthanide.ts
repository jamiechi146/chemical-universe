// "lanthanide" mode of uv-vis-spectrum (pure functions, no DOM): f–f bands of the Ln³⁺ aqua ions, ground terms of fⁿ
// from Hund's rules, magnetic moments of the free ions.
//   ground term   found by enumerating all determinants of fⁿ: largest M_S = S, among these largest M_L = L; J = |L − S|
//                 for n < 7 and L + S for n > 7
//   g_J           1 + [J(J+1) + S(S+1) − L(L+1)] / 2J(J+1)   (g_S = 2)
//   multiplet     E(J) = λ[J(J+1) − J₀(J₀+1)]/2 with λ = ±ζ/2S, or measured energies where they are given
//   moment        van Vleck: μ² = Σ (2J+1) e^(−E/kT) [g_J² J(J+1) + 3kT α_J] / Σ (2J+1) e^(−E/kT),
//                 α_J = [F(J+1)/(E_{J+1} − E_J) − F(J)/(E_J − E_{J−1})] / 6(2J+1),
//                 F(J) = [(S+L+1)² − J²][J² − (S−L)²]/J
import { epsAt, nmOf, type Band } from './uvvis.ts';
import { K_CM } from './magnetism.ts';

export interface LnBand {
  /** position (nm) and molar absorption coefficient, as printed in the source */
  nm: number;
  eps: number;
  /** upper level(s) */
  to: string;
  /** broad 4f → 5d band */
  fd?: boolean;
  /** starts from the thermally populated first excited level */
  hot?: boolean;
}
export interface LnIon {
  id: string;
  el: string;
  n: number;
  /** one-electron spin–orbit constant ζ(4f), cm⁻¹ */
  zeta: number;
  /** measured moment at 295 K (μ_B): range; null = no value for the 3+ ion */
  mu: [number, number] | null;
  /** measured energies of the ground multiplet, lowest first (cm⁻¹) */
  levels?: number[];
  bands: LnBand[];
  src: string;
  note: string;
}
export interface LanthanideData {
  mode: 'lanthanide';
  ions: LnIon[];
  /** a d–d band to compare with */
  dd: Band;
  muSrc: string;
  levelSrc: string;
}
export const W_FD = 4000;

export interface Ground { S: number; L: number; J: number; /** occupation in order of filling: m_l and spin */ fill: { ml: number; up: boolean }[]; term: string; g: number; mu: number }
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const SUBD = '₀₁₂₃₄₅₆₇₈₉';
const LL = 'SPDFGHIK';
export const half = (x: number) => (Number.isInteger(x) ? String(x) : `${2 * x}/2`);
export const termText = (S: number, L: number, J?: number) => `${SUP[2 * S + 1]}${LL[L]}${J === undefined ? '' : half(J).replace(/\d/g, (d) => SUBD[+d])}`;

export function lande(S: number, L: number, J: number): number {
  // J = 0: limit of the formula, only needed inside the second-order term
  return J === 0 ? L + 2 : 1 + (J * (J + 1) + S * (S + 1) - L * (L + 1)) / (2 * J * (J + 1));
}
const cache = new Map<number, Ground>();
export function ground(n: number): Ground {
  const hit = cache.get(n);
  if (hit) return hit;
  let S2 = -1;
  let L = -1;
  let best = 0;
  // determinants of 14 spin orbitals: bits 0–6 spin up with m_l = 3 … −3, bits 7–13 spin down
  for (let d = 0; d < 1 << 14; d++) {
    let c = 0;
    let ms = 0;
    let ml = 0;
    for (let i = 0; i < 14; i++) if (d & (1 << i)) { c++; ms += i < 7 ? 1 : -1; ml += 3 - (i % 7); }
    if (c === n && (ms > S2 || (ms === S2 && ml > L))) { S2 = ms; L = ml; best = d; }
  }
  const S = S2 / 2;
  const J = n < 7 ? Math.abs(L - S) : L + S;
  const fill = Array.from({ length: 14 }, (_, i) => i).filter((i) => best & (1 << i)).map((i) => ({ ml: 3 - (i % 7), up: i < 7 }));
  const g = lande(S, L, J);
  const out = { S, L, J, fill, term: termText(S, L, J), g, mu: g * Math.sqrt(J * (J + 1)) };
  cache.set(n, out);
  return out;
}

/** levels of the ground multiplet, lowest first */
export function multiplet(i: LnIon, measured = true): { J: number; E: number }[] {
  const { S, L, J } = ground(i.n);
  const js = Array.from({ length: Math.round(L + S - Math.abs(L - S)) + 1 }, (_, k) => Math.abs(L - S) + k);
  if (i.n > 7) js.reverse();
  if (measured && i.levels) return js.map((j, k) => ({ J: j, E: i.levels![k] }));
  const lam = S === 0 ? 0 : ((i.n < 7 ? 1 : -1) * i.zeta) / (2 * S);
  return js.map((j) => ({ J: j, E: (lam / 2) * (j * (j + 1) - J * (J + 1)) }));
}
export function populations(m: { J: number; E: number }[], T: number): number[] {
  const w = m.map((x) => (2 * x.J + 1) * Math.exp(-x.E / (K_CM * T)));
  const z = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / z);
}
/** effective moment of the free ion with all levels of the ground multiplet and second-order terms */
export function vanVleckMoment(i: LnIon, T: number, measured = true): number {
  const { S, L } = ground(i.n);
  const m = multiplet(i, measured);
  const p = populations(m, T);
  const at = new Map(m.map((x) => [x.J, x.E]));
  const F = (J: number) => (J <= 0 ? 0 : (((S + L + 1) ** 2 - J * J) * (J * J - (S - L) ** 2)) / J);
  const mu2 = m.reduce((s, x, k) => {
    const up = at.get(x.J + 1);
    const dn = at.get(x.J - 1);
    const a = ((up === undefined ? 0 : F(x.J + 1) / (up - x.E)) - (dn === undefined ? 0 : F(x.J) / (x.E - dn))) / (6 * (2 * x.J + 1));
    const g = lande(S, L, x.J);
    return s + p[k] * ((x.J === 0 ? 0 : g * g * x.J * (x.J + 1)) + 3 * K_CM * T * a);
  }, 0);
  return Math.sqrt(Math.max(0, mu2));
}
export const spinOnlyOf = (n: number): number => { const { S } = ground(n); return 2 * Math.sqrt(S * (S + 1)); };

/** bands in the form used by uvvis.ts */
export const asBands = (i: LnIon): Band[] => i.bands.map((b) => ({ nu: 1e7 / b.nm, eps: b.eps, kind: 'spin-forbidden', label: b.to, ...(b.fd ? { w: W_FD } : {}) }));
export const absorbance = (i: LnIon, w: number, cl: number) => { const B = asBands(i); return (nm: number) => cl * epsAt(B, nmOf(nm), w); };

export function checkLanthanide(d: LanthanideData): string[] {
  const out: string[] = [];
  if (!d.ions?.length || !d.muSrc || !d.levelSrc || !d.dd) return ['lanthanide: 缺少离子或出处'];
  for (const i of d.ions) {
    if (!i.src || !i.note) out.push(`${i.id}: 缺少出处或说明`);
    if (!(i.n >= 1 && i.n <= 13) || !(i.zeta > 0)) out.push(`${i.id}: n 或 ζ 不对`);
    if (i.mu && !(i.mu[0] <= i.mu[1])) out.push(`${i.id}: 实测磁矩范围不对`);
    if (i.levels && (i.levels.length !== multiplet(i, false).length || i.levels.some((e, k) => k > 0 && e <= i.levels![k - 1]))) out.push(`${i.id}: 多重态能级的个数或次序不对`);
    for (const b of i.bands) if (!(b.nm > 200 && b.nm < 1400 && b.eps > 0 && b.to)) out.push(`${i.id}: 谱带 ${b.nm}`);
  }
  if (new Set(d.ions.map((i) => i.n)).size !== d.ions.length) out.push('fⁿ 重复');
  return out;
}

/** numerical checks (run by scripts/checks/uv-vis-spectrum.ts) */
export function verifyLanthanide(d: LanthanideData): string[] {
  const out = checkLanthanide(d);
  if (out.length) return out;
  // printed values: H. Lueken, lecture notes 2008, table 2 (term, g_J, g_J√(J(J+1)))
  const TAB: Record<number, [string, number, number]> = { 1: ['²F₅/₂', 6 / 7, 2.535], 2: ['³H₄', 4 / 5, 3.578], 3: ['⁴I₉/₂', 8 / 11, 3.618], 4: ['⁵I₄', 3 / 5, 2.683], 5: ['⁶H₅/₂', 2 / 7, 0.845], 7: ['⁸S₇/₂', 2, 7.937], 8: ['⁷F₆', 3 / 2, 9.721], 9: ['⁶H₁₅/₂', 4 / 3, 10.646], 10: ['⁵I₈', 5 / 4, 10.607], 11: ['⁴I₁₅/₂', 6 / 5, 9.581], 12: ['³H₆', 7 / 6, 7.561], 13: ['²F₇/₂', 8 / 7, 4.536] };
  for (const [n, [t, g, mu]] of Object.entries(TAB)) {
    const q = ground(Number(n));
    if (q.term !== t || Math.abs(q.g - g) > 1e-12 || Math.abs(q.mu - mu) > 1.1e-3) out.push(`f${n}: ${q.term}，g = ${q.g}，μ = ${q.mu}；应为 ${t}、${g}、${mu}`);
  }
  if (ground(6).term !== '⁷F₀' || ground(6).mu !== 0) out.push('f6 的基态应为 ⁷F₀，磁矩为 0');
  for (const i of d.ions) {
    const m = multiplet(i, false);
    const { S, L } = ground(i.n);
    if (m.some((x) => x.E < 0)) out.push(`${i.id}: J 规则给出的能级不是最低`);
    if (m.reduce((s, x) => s + 2 * x.J + 1, 0) !== (2 * S + 1) * (2 * L + 1)) out.push(`${i.id}: 多重态的状态数不对`);
    // same formula written with λ (Landé intervals): bracket g²J(J+1) + 2(g − 1)(g − 2)kT/λ
    if (S > 0 && L > 0) for (const T of [50, 295, 1000]) {
      const lam = ((i.n < 7 ? 1 : -1) * i.zeta) / (2 * S);
      const p = populations(m, T);
      const w = Math.sqrt(m.reduce((s, x, k) => { const g = lande(S, L, x.J); return s + p[k] * ((x.J ? g * g * x.J * (x.J + 1) : 0) + (2 * (g - 1) * (g - 2) * K_CM * T) / lam); }, 0));
      if (Math.abs(w - vanVleckMoment(i, T, false)) > 1e-6) out.push(`${i.id}: ${T} K 的 van Vleck 公式两种写法不一致（${w}）`);
    }
    // at 295 K the calculated moment must lie near the measured range
    if (i.mu) { const v = vanVleckMoment(i, 295); if (v < i.mu[0] - 0.35 || v > i.mu[1] + 0.35) out.push(`${i.id}: 算出 ${v.toFixed(2)}，实测 ${i.mu.join('–')}`); }
    for (const T of [5, 295, 600]) if (!Number.isFinite(vanVleckMoment(i, T))) out.push(`${i.id}: ${T} K 时磁矩不是有限值`);
    for (const w of [100, 400, 1000]) for (const cl of [0.05, 2]) for (let l = 200; l <= 1400; l += 7) { const A = absorbance(i, w, cl)(l); if (!Number.isFinite(A) || A < 0) { out.push(`${i.id}: 吸光度不是有限值`); break; } }
    // f–f bands are weak, 4f → 5d bands are not
    for (const b of i.bands) if (!b.fd && b.eps > 20) out.push(`${i.id}: f–f 谱带 ${b.nm} nm 的 ε 过大`);
  }
  // Eu³⁺ goes to zero on cooling, Sm³⁺ to its first-order value
  const eu = d.ions.find((i) => i.n === 6);
  if (eu && !(vanVleckMoment(eu, 5) < 0.6 && vanVleckMoment(eu, 295) > 3)) out.push('Eu³⁺ 的磁矩随温度的变化不对');
  return out;
}
