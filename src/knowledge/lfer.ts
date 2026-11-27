// Linear free-energy relationships for the "lfer-plot" visualization type: Hammett equation
// log(k_X / k_H) = ρσ_X. Substituent constants and reaction constants are literature data from the item's data
// file; the code only computes ρσ, rate ratios and (for checks) the least-squares line through the points.

export interface SubstituentConst {
  id: string;
  label: string;
  /** σ_m, σ_p and (for reactions that build up positive charge in conjugation with the ring) σ_p⁺ */
  sm: number;
  sp: number;
  spPlus?: number;
  tbd?: boolean;
}

export interface LferReaction {
  id: string;
  label: string;
  /** reaction constant */
  rho: number;
  /** which para constant the reaction uses */
  scale: 'sigma' | 'sigma+';
  /** what is plotted: log(K/K₀) for equilibria, log(k/k₀) for rates */
  kind: 'K' | 'k';
  /** one or two sentences about what the sign and size of ρ mean here (content) */
  note: string;
  tbd?: boolean;
}

export interface LferData {
  substituents: SubstituentConst[];
  reactions: LferReaction[];
}

/** σ for a substituent at a position under a reaction's scale (meta always uses σ_m) */
export const sigmaOf = (s: SubstituentConst, pos: 'meta' | 'para', r: LferReaction) =>
  pos === 'meta' ? s.sm : r.scale === 'sigma+' ? s.spPlus ?? NaN : s.sp;

/** log(k/k₀) = ρσ and the ratio 10^(ρσ) */
export const hammett = (rho: number, sigma: number) => ({ log: rho * sigma, ratio: 10 ** (rho * sigma) });

/** least-squares slope and intercept */
export function fitLine(xs: number[], ys: number[]) {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  const sxy = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0);
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx };
}

export function checkLferData(d: unknown): string[] {
  const x = d as Partial<LferData> | undefined;
  if (!x?.substituents?.length || !x.reactions?.length) return ['lfer-plot: substituents 与 reactions 不能为空'];
  const out: string[] = [];
  const h = x.substituents.find((s) => s.id === 'H');
  if (!h || h.sm !== 0 || h.sp !== 0 || (h.spPlus ?? 0) !== 0) out.push('lfer-plot: H 的 σ 必须为 0（参照）');
  for (const r of x.reactions) {
    if (!Number.isFinite(r.rho) || !r.note) out.push(`lfer-plot: 反应 ${r.id} 缺少 ρ 或说明`);
    if (r.scale === 'sigma+' && x.substituents.some((s) => s.spPlus === undefined)) out.push(`lfer-plot: 反应 ${r.id} 用 σ⁺，但有取代基缺少 σp⁺`);
  }
  return out;
}
