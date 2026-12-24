// Thermochemical cycles (pure functions, no DOM). "steps": a chain of enthalpy steps whose sum equals the direct
// step (Hess's law); exactly one step is the unknown and is obtained by closing the cycle. "pairs": two complexes of
// the same metal compared through ΔH, −TΔS and ΔG (chelate and macrocyclic effect).

export const R = 8.314462618e-3; // kJ/(mol·K)
/** moles of water per litre at 25 °C (0.997 kg/L ÷ 0.018015 kg/mol) */
export const C_WATER = 55.34;

export interface Step {
  id: string;
  /** content label, e.g. "Li(s) → Li(g)：升华" */
  label: string;
  /** state after the step (plain text) */
  state: string;
  /** kJ/mol; leave out for the step solved from the cycle */
  dH?: number;
  source: string;
  why: string;
  /** scales with 1/distance: lattice enthalpy */
  lattice?: boolean;
  /** supplementary or assumed value, shown as such */
  flag?: 'assumed' | 'tbd';
}
export interface Cycle {
  id: string;
  label: string;
  kind: 'formation' | 'solution';
  start: string;
  steps: Step[];
  /** direct step (from start to the last state); leave out dH when it is the unknown */
  direct: { label: string; dH?: number; source: string };
  /** point-charge model of the lattice: Madelung constant (reduced by z₊z₋), charges product, r₀ in pm */
  model?: { M: number; zz: number; r: number; source: string };
  /** lattice enthalpy printed in another book, to compare with the cycle (kJ/mol, negative) */
  printed?: { dH: number; source: string }[];
  hypothetical?: string;
}
export interface Pair {
  id: string;
  label: string;
  effect: 'chelate' | 'macrocycle';
  /** open (monodentate / acyclic) and closed (chelate / macrocyclic) complex; k = ligands bound per metal */
  open: { label: string; k: number; dH: number; dS: number };
  closed: { label: string; k: number; dH: number; dS: number };
  /** lg K printed in the source, to check ΔH and ΔS against */
  lgK: [number, number];
  source: string;
  why: string;
  /** moles of solvent per litre, for mole fractions; default water */
  csolv?: number;
}
export type CycleData = { mode: 'steps'; cycles: Cycle[] } | { mode: 'pairs'; pairs: Pair[] };

export interface Solved { dH: number[]; unknown: number | 'direct'; direct: number; residual: number }
/** complete the cycle at the real distance, then rescale the lattice steps by 1/(1 + dr) and let the direct step follow */
export function solve(c: Cycle, dr = 0): Solved {
  const k = c.steps.findIndex((s) => s.dH === undefined);
  const known = c.steps.reduce((s, x) => s + (x.dH ?? 0), 0);
  const base = c.steps.map((s) => s.dH ?? c.direct.dH! - known);
  const dH = base.map((h, i) => (c.steps[i].lattice ? h / (1 + dr) : h));
  const sum = dH.reduce((a, b) => a + b, 0);
  const direct = dr === 0 && c.direct.dH !== undefined ? c.direct.dH : sum;
  return { dH, unknown: k < 0 ? 'direct' : k, direct, residual: sum - direct };
}
/** Born–Mayer lattice energy (kJ/mol, negative; ρ = 30 pm, Miessler 5e, 7.2.1) */
export function bornMayer(m: { M: number; zz: number; r: number }): number {
  const k = (6.02214076e23 * 2.307077552e-28) / 1e-12 / 1000; // N·e²/4πε₀ in kJ·pm/mol
  return ((-k * m.M * m.zz) / m.r) * (1 - 30 / m.r);
}
export interface PairResult { open: { dH: number; mTS: number; dG: number; lgK: number }; closed: { dH: number; mTS: number; dG: number; lgK: number }; ddH: number; dmTS: number; ddG: number }
/**
 * ΔH and ΔS taken as constant. With mole fractions instead of mol/L as concentration unit, K of M + kL → MLₖ is
 * multiplied by (moles of solvent per litre)ᵏ (the solvent itself has x ≈ 1): ΔG changes by −kRT ln C, all of it in the entropy term.
 */
export function pair(p: Pair, T: number, moleFraction: boolean): PairResult {
  const f = (s: Pair['open']) => {
    const mTS = (-T * s.dS) / 1000 - (moleFraction ? s.k * R * T * Math.log(p.csolv ?? C_WATER) : 0);
    const dG = s.dH + mTS;
    return { dH: s.dH, mTS, dG, lgK: -dG / (R * T * Math.LN10) };
  };
  const open = f(p.open), closed = f(p.closed);
  return { open, closed, ddH: closed.dH - open.dH, dmTS: closed.mTS - open.mTS, ddG: closed.dG - open.dG };
}
export function checkCycleData(d: unknown): string[] {
  const x = d as CycleData | undefined;
  if (x?.mode === 'pairs') return x.pairs.length ? x.pairs.filter((p) => !p.source).map((p) => `energy-cycle: ${p.id} 缺少出处`) : ['energy-cycle: pairs 不能为空'];
  if (x?.mode !== 'steps' || !x.cycles.length) return ['energy-cycle: data.mode 必须是 steps 或 pairs，且不能为空'];
  const out: string[] = [];
  for (const c of x.cycles) {
    const unknown = c.steps.filter((s) => s.dH === undefined).length + (c.direct.dH === undefined ? 1 : 0);
    if (unknown > 1) out.push(`energy-cycle: ${c.id} 有 ${unknown} 个未知步骤，无法闭合`);
    if (!c.direct.source || c.steps.some((s) => !s.source)) out.push(`energy-cycle: ${c.id} 有数值缺少出处`);
    if (!c.steps.some((s) => s.lattice)) out.push(`energy-cycle: ${c.id} 没有晶格这一步`);
  }
  return out;
}
