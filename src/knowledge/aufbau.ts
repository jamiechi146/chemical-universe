// Ground-state electron configurations: building-up rule, exceptions, ions (pure functions, no DOM; used by the
// viewer types "electron-filling", "atomic-orbital" (radial mode) and "property-plot" and by scripts/checks).
//   order of filling: increasing n + l, then increasing n (Klechkowsky's rule)
//   exceptions of neutral atoms: where the configuration in the site's periodic table (NIST ASD) differs from the rule
//   cations: electrons leave the valence subshells in the order np, ns, (n-1)d, (n-2)f
//   exceptions of cations: where NIST ASD gives another ground state for the free gaseous ion

import { aufbau, occupation, period } from '../tables/elements.ts';

export interface Sub { n: number; l: number; k: number }
export const L_NAME = 'spdf';
export const cap = (l: number) => 2 * (2 * l + 1);
export const name = (n: number, l: number) => `${n}${L_NAME[l]}`;

/** subshells in the order of filling: 1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d 6p 7s 5f 6d 7p */
export const ORDER: { n: number; l: number }[] = [];
for (let s = 1; s <= 8; s++) for (let n = 1; n <= 7; n++) { const l = s - n; if (l >= 0 && l < n && l <= 3) ORDER.push({ n, l }); }

export type Conf = Record<string, number>;

/** configuration predicted by the rule alone (same order as in the periodic table page) */
export const ruleConf = (N: number): Conf => Object.fromEntries(aufbau(N));

/** neutral atoms whose configuration in the periodic table (data table T01, NIST ASD) differs from the rule: the subshells that differ */
export const EXCEPTIONS: Record<number, Conf> = {
  24: { '4s': 1, '3d': 5 }, // Cr
  29: { '4s': 1, '3d': 10 }, // Cu
  41: { '5s': 1, '4d': 4 }, // Nb
  42: { '5s': 1, '4d': 5 }, // Mo
  44: { '5s': 1, '4d': 7 }, // Ru
  45: { '5s': 1, '4d': 8 }, // Rh
  46: { '5s': 0, '4d': 10 }, // Pd
  47: { '5s': 1, '4d': 10 }, // Ag
  57: { '4f': 0, '5d': 1 }, // La
  58: { '4f': 1, '5d': 1 }, // Ce
  64: { '4f': 7, '5d': 1 }, // Gd
  78: { '6s': 1, '5d': 9 }, // Pt
  79: { '6s': 1, '5d': 10 }, // Au
  89: { '5f': 0, '6d': 1 }, // Ac
  90: { '5f': 0, '6d': 2 }, // Th
  91: { '5f': 2, '6d': 1 }, // Pa
  92: { '5f': 3, '6d': 1 }, // U
  93: { '5f': 4, '6d': 1 }, // Np
  96: { '5f': 7, '6d': 1 }, // Cm
  103: { '6d': 0, '7p': 1 }, // Lr
};

/** cations whose ground state in NIST ASD differs from the removal rule: "Z+q" */
export const ION_EXCEPTIONS: Record<string, Conf> = {
  '23+1': { '4s': 0, '3d': 4 }, // V II [Ar].3d4
  '27+1': { '4s': 0, '3d': 8 }, // Co II [Ar].3d8
  '28+1': { '4s': 0, '3d': 9 }, // Ni II [Ar].3d9
  '39+1': { '5s': 2, '4d': 0 }, // Y II [Kr].5s2
  '57+1': { '6s': 0, '5d': 2 }, // La II [Xe].5d2
  '58+1': { '6s': 0, '5d': 2 }, // Ce II [Xe].4f.5d2
  '58+2': { '4f': 2, '5d': 0 }, // Ce III [Xe].4f2
  '71+1': { '6s': 2, '5d': 0 }, // Lu II [Xe].4f14.6s2
  '71+2': { '5d': 0, '6s': 1 }, // Lu III [Xe].4f14.6s
  '72+1': { '6s': 2, '5d': 1 }, // Hf II [Xe].4f14.5d.6s2
  '89+1': { '7s': 2, '6d': 0 }, // Ac II [Rn].7s2
  '89+2': { '6d': 0, '7s': 1 }, // Ac III [Rn].7s
  '90+1': { '7s': 2, '6d': 1 }, // Th II [Rn].6d.7s2
  '90+2': { '6d': 1, '5f': 1 }, // Th III [Rn].5f.6d
  '90+3': { '6d': 0, '5f': 1 }, // Th IV [Rn].5f
  '91+1': { '7s': 2, '6d': 0 }, // Pa II [Rn].5f2.7s2
  '92+1': { '7s': 2, '6d': 0 }, // U II [Rn].5f3.7s2
  '92+2': { '5f': 4, '6d': 0 }, // U III [Rn].5f4
  '93+2': { '5f': 5, '6d': 0 }, // Np III [Rn].5f5
  '96+1': { '7s': 2, '6d': 0 }, // Cm II [Rn].5f7.7s2
  '96+2': { '5f': 8, '6d': 0 }, // Cm III [Rn].5f8
  '104+1': { '7s': 2, '6d': 1 }, // Rf II [Rn].5f14.6d.7s2
  '104+2': { '6d': 0, '7s': 2 }, // Rf III [Rn].5f14.7s2
  '104+3': { '6d': 0, '7s': 1 }, // Rf IV [Rn].5f14.7s
  '105+1': { '7s': 2, '6d': 2 }, // Db II [Rn].5f14.6d2.7s2
  '105+2': { '6d': 2, '7s': 1 }, // Db III [Rn].5f14.6d2.7s
  '106+1': { '7s': 2, '6d': 3 }, // Sg II [Rn].5f14.6d3.7s2
  '106+2': { '6d': 3, '7s': 1 }, // Sg III [Rn].5f14.6d3.7s
  '107+1': { '7s': 2, '6d': 4 }, // Bh II [Rn].5f14.6d4.7s2
  '107+2': { '6d': 4, '7s': 1 }, // Bh III [Rn].5f14.6d4.7s
  '108+1': { '7s': 2, '6d': 5 }, // Hs II [Rn].5f14.6d5.7s2
  '108+2': { '6d': 5, '7s': 1 }, // Hs III [Rn].5f14.6d5.7s
  '108+3': { '6d': 4, '7s': 1 }, // Hs IV [Rn].5f14.6d4.7s
};

/** NIST ASD (read 2026-12-23) gives ground states up to this atomic number only; beyond it the rule alone is shown */
export const LAST_WITH_DATA = 108;

/** closed cores for the shorthand, largest first */
const CORES: [string, number][] = [['Rn', 86], ['Xe', 54], ['Kr', 36], ['Ar', 18], ['Ne', 10], ['He', 2]];

const clean = (c: Conf): Conf => Object.fromEntries(Object.entries(c).filter(([, k]) => k > 0));

export const electrons = (c: Conf) => Object.values(c).reduce((a, b) => a + b, 0);

/** neutral atom: rule, then the exception */
export function atomConf(Z: number, exceptions = true): Conf {
  const c = ruleConf(Z);
  if (exceptions && EXCEPTIONS[Z]) Object.assign(c, EXCEPTIONS[Z]);
  return clean(c);
}

/** cation by the removal rule: np, ns, (n-1)d, (n-2)f of the neutral atom, then the next shell inwards */
export function cationByRule(Z: number, q: number, exceptions = true): Conf {
  const c = { ...atomConf(Z, exceptions) };
  let left = q;
  for (let n = period(Z); left > 0 && n > 0; n--) {
    for (const s of [name(n, 1), name(n, 0), `${n - 1}d`, `${n - 2}f`]) {
      const k = Math.min(left, c[s] ?? 0);
      if (k > 0) { c[s] -= k; left -= k; }
    }
  }
  return clean(c);
}

/** atom or ion; anions fill the next places in the order of the rule */
export function conf(Z: number, q = 0, exceptions = true): Conf {
  if (q === 0) return atomConf(Z, exceptions);
  if (q > 0) {
    const c = cationByRule(Z, q, exceptions);
    return clean(exceptions && ION_EXCEPTIONS[`${Z}+${q}`] ? { ...c, ...ION_EXCEPTIONS[`${Z}+${q}`] } : c);
  }
  const c = { ...atomConf(Z, exceptions) };
  let add = -q;
  for (const { n, l } of ORDER) {
    const s = name(n, l);
    const k = Math.min(add, cap(l) - (c[s] ?? 0));
    if (k > 0) { c[s] = (c[s] ?? 0) + k; add -= k; }
  }
  return c;
}

/** subshells of a configuration in the order of filling */
export const inOrder = (c: Conf): Sub[] => ORDER.filter(({ n, l }) => c[name(n, l)]).map(({ n, l }) => ({ n, l, k: c[name(n, l)] }));

/** noble-gas shorthand: core symbol and the remaining subshells by shell; `whole`: a complete noble-gas configuration may be written as the core alone (ions) */
export function shorthand(c: Conf, whole = true): { core: string; subs: Sub[] } {
  for (const [sym, N] of CORES) {
    const core = ruleConf(N);
    if (electrons(c) < N || (!whole && electrons(c) === N) || !Object.entries(core).every(([s, k]) => c[s] === k)) continue;
    return { core: sym, subs: byShell(Object.fromEntries(Object.entries(c).filter(([s]) => !(s in core)))) };
  }
  return { core: '', subs: byShell(c) };
}
const byShell = (c: Conf): Sub[] => Object.entries(c).map(([s, k]) => ({ n: +s[0], l: L_NAME.indexOf(s[1]), k })).sort((a, b) => a.n - b.n || a.l - b.l);

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const sup = (k: number | string) => [...String(k)].map((d) => (d === '+' ? '⁺' : d === '-' || d === '−' ? '⁻' : SUP[+d])).join('');
/** 'full': every subshell; 'atom': core of the previous noble gas; 'ion': a noble-gas ion is written as [Ar] */
export function confText(c: Conf, style: 'full' | 'atom' | 'ion' = 'atom'): string {
  const s = style !== 'full' ? shorthand(c, style === 'ion') : { core: '', subs: byShell(c) };
  return [s.core ? `[${s.core}]` : '', ...s.subs.map((x) => `${name(x.n, x.l)}${sup(x.k)}`)].filter(Boolean).join(' ') || '—';
}

/** electrons of one subshell put into its orbitals by Hund's rule: [up, down] per orbital */
export function boxes(l: number, k: number): [boolean, boolean][] {
  const m = 2 * l + 1;
  return Array.from({ length: m }, (_, i) => [i < k, i < k - m]);
}
export const unpairedSub = (l: number, k: number) => boxes(l, k).filter(([a, b]) => a !== b).length;
/** unpaired electrons in the box diagram */
export const unpaired = (c: Conf) => Object.entries(c).reduce((a, [s, k]) => a + unpairedSub(L_NAME.indexOf(s[1]), k), 0);

/** place of the i-th electron (0-based) of a subshell: orbital index from the left and spin */
export const place = (l: number, i: number) => ({ box: i % (2 * l + 1), up: i < 2 * l + 1 });

/** the first k electrons in the order of filling, up to the given final configuration */
export function partial(c: Conf, k: number): Conf {
  const out: Conf = {};
  for (const s of inOrder(c)) {
    if (k <= 0) break;
    const m = Math.min(k, s.k);
    out[name(s.n, s.l)] = m;
    k -= m;
  }
  return out;
}

/** charges offered for an element: anions only for groups that reach the noble-gas configuration with 1 to 3 electrons */
export function chargeRange(Z: number): [number, number] {
  const next = [2, 10, 18, 36, 54, 86, 118].find((N) => N >= Z)!;
  const need = next - Z;
  return [need > 0 && need <= 3 ? -need : 0, Math.min(4, Z)];
}

/** configuration in NIST notation ("[Ar].3d5.4s") → occupations */
export const parseNist = (s: string): Conf => Object.fromEntries(occupation(s));

/** effective nuclear charge by Slater's rules (grouping as in Miessler 2.2.4) and its contributions */
export interface Slater { S: number; Zeff: number; parts: { label: string; k: number; w: number }[] }
export function slater(Z: number, c: Conf, n: number, l: number): Slater {
  const same = (s: Sub) => s.n === n && (l <= 1 ? s.l <= 1 : s.l === l);
  const parts: Slater['parts'] = [];
  const add = (label: string, k: number, w: number) => { if (k > 0) parts.push({ label, k, w }); };
  const subs = byShell(c);
  if (!c[name(n, l)]) throw new Error(`no ${name(n, l)} electron`);
  add('same', subs.filter(same).reduce((a, s) => a + s.k, 0) - 1, n === 1 ? 0.3 : 0.35);
  if (l <= 1) {
    add('n-1', subs.filter((s) => s.n === n - 1).reduce((a, s) => a + s.k, 0), 0.85);
    add('inner', subs.filter((s) => s.n < n - 1).reduce((a, s) => a + s.k, 0), 1);
  } else {
    // everything to the left in (1s)(2s,2p)(3s,3p)(3d)(4s,4p)(4d)(4f)(5s,5p)... counts 1.00
    add('left', subs.filter((s) => s.n < n || (s.n === n && s.l < l)).reduce((a, s) => a + s.k, 0), 1);
  }
  const S = parts.reduce((a, p) => a + p.k * p.w, 0);
  return { S, Zeff: Z - S, parts };
}
