// Redox diagrams (pure functions, no DOM): Latimer/Frost diagrams from standard potentials, Pourbaix (E–pH)
// predominance diagrams from formation data and the Nernst equation, Ellingham lines ΔG = ΔH − TΔS per mole of O₂.
// Every number comes from the item's data file and carries a source.

export const F = 96.485; // kJ/(mol·V)
export const R = 8.314462618e-3; // kJ/(mol·K)
export const T0 = 298.15;
const LN10 = Math.LN10;
/** Nernst slope 2.303RT/F in V per pH unit */
export const slope = (T: number) => (R * T * LN10) / F;

/* ------------------------------------------------ Latimer / Frost ------------------------------------------------ */

export interface FrostSpecies {
  id: string;
  /** plain-text formula (Unicode sub- and superscripts) */
  label: string;
  /** oxidation number of the element */
  N: number;
  /** composition: atoms of the element, oxygen atoms bound to it (0 when the element is oxygen), hydrogen atoms, charge */
  x: number; o: number; h: number; z: number;
}
export interface FrostSet {
  id: string;
  label: string;
  /** pH at which `E` is given, and the pH range in which the listed species are the real ones */
  pH0: number;
  pH: [number, number];
  /** species from the highest to the lowest oxidation number */
  species: FrostSpecies[];
  /** reduction potentials (V) between neighbours, at pH0 */
  E: number[];
  source: string;
  /** what the chart does not tell, or how a value was derived (content) */
  note?: string;
  /** potentials between non-neighbours from a table, to check the additivity of nE° */
  check: { from: string; to: string; E: number; source: string }[];
}
export interface FrostPoint extends FrostSpecies { y: number }

/** nE° (V per atom of the element, element at zero) at the given pH, 25 °C, unit activity of all other species */
export function frost(s: FrostSet, pH: number): FrostPoint[] {
  const zero = s.species.findIndex((p) => p.N === 0);
  const y: number[] = new Array(s.species.length).fill(0);
  for (let i = zero - 1; i >= 0; i--) y[i] = y[i + 1] + s.E[i] * (s.species[i].N - s.species[i + 1].N);
  for (let i = zero + 1; i < y.length; i++) y[i] = y[i - 1] - s.E[i - 1] * (s.species[i - 1].N - s.species[i].N);
  // element + water → species + (2·O − H)/x protons + N electrons: each proton is worth 0.0592 V per pH unit
  return s.species.map((p, i) => ({ ...p, y: y[i] - slope(T0) * (pH - s.pH0) * ((2 * p.o - p.h) / p.x) }));
}
/** reduction potential of a couple = slope of the line between its two points */
export const couple = (a: FrostPoint, b: FrostPoint) => (a.y - b.y) / (a.N - b.N);
/** height of a point above the line between two others (V per atom); > 0: disproportionation into them is spontaneous */
export const above = (p: FrostPoint, a: FrostPoint, b: FrostPoint) => p.y - (b.y + couple(a, b) * (p.N - b.N));
/** species lying above the line of at least one pair of outer species */
export function unstable(ps: FrostPoint[]): { p: FrostPoint; a: FrostPoint; b: FrostPoint; h: number }[] {
  const out: { p: FrostPoint; a: FrostPoint; b: FrostPoint; h: number }[] = [];
  ps.forEach((p, j) => {
    let best: (typeof out)[number] | null = null;
    for (let i = 0; i < j; i++) for (let k = j + 1; k < ps.length; k++) { const h = above(p, ps[i], ps[k]); if (h > 1e-9 && (!best || h > best.h)) best = { p, a: ps[i], b: ps[k], h }; }
    if (best) out.push(best);
  });
  return out;
}

/* ------------------------------------------------ Pourbaix ------------------------------------------------ */

export interface PbSpecies {
  id: string;
  label: string;
  phase: 's' | 'aq';
  /** composition M_a O_b H_c with charge z */
  a: number; b: number; c: number; z: number;
  /** enthalpy and Gibbs energy of formation at 25 °C (kJ/mol) */
  dHf?: number; dGf?: number;
  /** or a hydroxide by its solubility product: the ion it dissolves to and lg Ksp (25 °C only) */
  ksp?: { ion: string; lg: number };
  source: string;
}
export interface PbSystem {
  id: string;
  label: string;
  species: PbSpecies[];
  /** temperature range (°C) */
  T: [number, number];
  /** potentials from a table (V, 25 °C, unit activity) that the formation data must reproduce */
  check: { ox: string; red: string; E: number; source: string }[];
  note?: string;
}
export const WATER = { dHf: -285.83, dGf: -237.13, lgKw: -14 };
const gibbs = (dH: number, dG: number, T: number) => dH - (T * (dH - dG)) / T0;

/** plane of a species: Gibbs energy per metal atom G = c0 + m·pH·s + n·F·E for M + water → species + H⁺ + e⁻ */
export interface Plane { id: string; c0: number; /** protons released per metal atom */ m: number; /** electrons released per metal atom */ n: number }
export function planes(sys: PbSystem, lgC: number, T: number): Plane[] {
  const w = gibbs(WATER.dHf, WATER.dGf, T);
  const g = (s: PbSpecies): number => {
    if (s.ksp) {
      const ion = sys.species.find((x) => x.id === s.ksp!.ion)!;
      // M^{b+} + b H₂O → M(OH)_b + b H⁺ : lg K = b·lg Kw − lg Ksp
      return g(ion) - R * T * LN10 * (s.b * WATER.lgKw - s.ksp.lg);
    }
    return gibbs(s.dHf!, s.dGf!, T) - s.b * w;
  };
  return sys.species.map((s) => ({ id: s.id, c0: (g(s) + (s.phase === 'aq' ? R * T * LN10 * lgC : 0)) / s.a, m: (2 * s.b - s.c) / s.a, n: (2 * s.b - s.c + s.z) / s.a }));
}
export const planeG = (p: Plane, pH: number, E: number, T: number) => p.c0 - p.m * R * T * LN10 * pH - p.n * F * E;

export type Pt = [number, number];
export interface Edge { a: string; b: string; p: Pt; q: Pt }
export interface PbDiagram { polys: { id: string; pts: Pt[] }[]; edges: Edge[]; triple: Pt[] }

/** exact predominance areas: each area is the window cut by one half-plane for every other species */
export function pourbaix(sys: PbSystem, lgC: number, T: number, win: { pH: Pt; E: Pt }): PbDiagram {
  const ps = planes(sys, lgC, T);
  const polys: PbDiagram['polys'] = [];
  for (const p of ps) {
    let pts: Pt[] = [[win.pH[0], win.E[0]], [win.pH[1], win.E[0]], [win.pH[1], win.E[1]], [win.pH[0], win.E[1]]];
    for (const q of ps) {
      if (q === p || !pts.length) continue;
      const d = (x: Pt) => planeG(p, x[0], x[1], T) - planeG(q, x[0], x[1], T);
      const next: Pt[] = [];
      pts.forEach((u, i) => {
        const v = pts[(i + 1) % pts.length];
        const du = d(u), dv = d(v);
        if (du <= 1e-10) next.push(u);
        if ((du < -1e-10 && dv > 1e-10) || (du > 1e-10 && dv < -1e-10)) { const f = du / (du - dv); next.push([u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f]); }
      });
      pts = next.filter((u, i) => { const v = next[(i + 1) % next.length]; return next.length < 2 || Math.hypot(u[0] - v[0], u[1] - v[1]) > 1e-9; });
      if (pts.length < 3) pts = [];
    }
    if (pts.length) polys.push({ id: p.id, pts });
  }
  // edges between areas: a polygon side on which another species has the same Gibbs energy
  const edges: Edge[] = [];
  const P = (id: string) => ps.find((x) => x.id === id)!;
  for (const po of polys) po.pts.forEach((u, i) => {
    const v = po.pts[(i + 1) % po.pts.length];
    const mid: Pt = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
    for (const q of polys) if (q.id > po.id && Math.abs(planeG(P(po.id), ...mid, T) - planeG(P(q.id), ...mid, T)) < 1e-7) edges.push({ a: po.id, b: q.id, p: u, q: v });
  });
  const inside = (x: Pt) => x[0] > win.pH[0] + 1e-7 && x[0] < win.pH[1] - 1e-7 && x[1] > win.E[0] + 1e-7 && x[1] < win.E[1] - 1e-7;
  const triple: Pt[] = [];
  for (const po of polys) for (const u of po.pts) if (inside(u) && !triple.some((t) => Math.hypot(t[0] - u[0], t[1] - u[1]) < 1e-6)) triple.push(u);
  return { polys, edges, triple };
}
/** boundary of two species: E = E0 − k·pH (V), or a vertical line at pH */
export function boundary(sys: PbSystem, a: string, b: string, lgC: number, T: number): { E0: number; k: number } | { pH: number } {
  const ps = planes(sys, lgC, T);
  const p = ps.find((x) => x.id === a)!, q = ps.find((x) => x.id === b)!;
  const dn = p.n - q.n, dm = p.m - q.m, dc = p.c0 - q.c0;
  if (Math.abs(dn) < 1e-12) return { pH: dc / (dm * R * T * LN10) };
  return { E0: dc / (dn * F), k: (dm / dn) * slope(T) };
}
export function stable(sys: PbSystem, pH: number, E: number, lgC: number, T: number): string {
  return planes(sys, lgC, T).reduce((p, q) => (planeG(q, pH, E, T) < planeG(p, pH, E, T) ? q : p)).id;
}
/** water lines at 1 bar H₂ or O₂: [E(H⁺/H₂), E(O₂/H₂O)] */
export const waterE = (pH: number, T: number): [number, number] => [-slope(T) * pH, -gibbs(WATER.dHf, WATER.dGf, T) / (2 * F) - slope(T) * pH];

/* ------------------------------------------------ Ellingham ------------------------------------------------ */

export interface Line { dH: number; dS: number } // kJ and J/K per mole of O₂
export interface Oxide {
  id: string;
  label: string;
  metal: string;
  /** M_x O_y: x metal atoms, y oxygen atoms per formula unit */
  x: number; y: number;
  dHf: number; dGf: number; S: number; Sm: number;
  /** gaseous metal (kJ/mol, J/(mol·K)); lets the line bend where the metal boils */
  gas?: { dHf: number; S: number };
  tbd?: string;
}
export interface Reductant { id: string; label: string; eq: string; dH: number; dS: number }
export const S_O2 = 205.0;
export const T_MIN = 298.15;
export const T_MAX = 2473.15;

export const oxideLine = (o: Oxide): Line => ({ dH: (2 * o.dHf) / o.y, dS: (2 * (o.S - o.x * o.Sm)) / o.y - S_O2 });
/** ΔG (kJ per mole of O₂) of 2x/y M + O₂ → 2/y M_xO_y with the more stable of solid and gaseous metal */
export function oxideG(o: Oxide, T: number, vap: boolean): number {
  const l = oxideLine(o);
  const g = l.dH - (T * l.dS) / 1000;
  if (!vap || !o.gas) return g;
  return g - ((2 * o.x) / o.y) * Math.min(0, o.gas.dHf - (T * (o.gas.S - o.Sm)) / 1000);
}
/** boiling point given by the same constant ΔH and ΔS */
export const boil = (o: Oxide) => (o.gas ? (1000 * o.gas.dHf) / (o.gas.S - o.Sm) : NaN);
export const lineG = (l: { dH: number; dS: number }, T: number) => l.dH - (T * l.dS) / 1000;
/** temperatures (K) at which the reductant line crosses the oxide line; above: true when reduction runs above it */
export function crossings(o: Oxide, r: { dH: number; dS: number }, vap: boolean): { T: number; above: boolean }[] {
  const f = (T: number) => lineG(r, T) - oxideG(o, T, vap);
  const out: { T: number; above: boolean }[] = [];
  for (let T = T_MIN; T < T_MAX; T += 5) {
    let a = T, b = T + 5;
    if (f(a) * f(b) > 0) continue;
    const up = f(b) < f(a);
    for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (f(a) * f(m) <= 0) b = m; else a = m; }
    out.push({ T: (a + b) / 2, above: up });
  }
  return out;
}

export type RedoxData =
  | { mode: 'frost'; sets: FrostSet[] }
  | { mode: 'pourbaix'; systems: PbSystem[] }
  | { mode: 'ellingham'; oxides: Oxide[]; reductants: Reductant[]; source: string };

export function checkRedoxData(d: unknown): string[] {
  const x = d as RedoxData | undefined;
  const out: string[] = [];
  if (x?.mode === 'frost') {
    if (!x.sets.length) out.push('redox-diagram: sets 不能为空');
    for (const s of x.sets) {
      if (s.E.length !== s.species.length - 1) out.push(`redox-diagram: ${s.id} 的电势个数不对`);
      if (!s.source || s.check.some((c) => !c.source)) out.push(`redox-diagram: ${s.id} 缺少出处`);
      if (!s.species.some((p) => p.N === 0)) out.push(`redox-diagram: ${s.id} 没有单质`);
      s.species.forEach((p, i) => {
        if ((p.z + 2 * p.o - p.h) / p.x !== p.N) out.push(`redox-diagram: ${s.id} ${p.label} 的氧化数与组成不符`);
        if (i && p.N >= s.species[i - 1].N) out.push(`redox-diagram: ${s.id} 应按氧化数从高到低排列`);
      });
    }
    return out;
  }
  if (x?.mode === 'pourbaix') {
    for (const s of x.systems) for (const p of s.species) {
      if (!p.source) out.push(`redox-diagram: ${s.id} ${p.id} 缺少出处`);
      if (p.ksp ? !s.species.some((q) => q.id === p.ksp!.ion) || s.T[0] !== s.T[1] : !Number.isFinite(p.dHf) || !Number.isFinite(p.dGf)) out.push(`redox-diagram: ${s.id} ${p.id} 数据不全`);
    }
    return out;
  }
  if (x?.mode === 'ellingham') return x.source && x.oxides.length && x.reductants.length ? [] : ['redox-diagram: Ellingham 数据不全'];
  return ['redox-diagram: data.mode 必须是 frost、pourbaix 或 ellingham'];
}
