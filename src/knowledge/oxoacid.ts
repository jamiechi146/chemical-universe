// Oxoacids (Pauling's rules) and binary hydrides on the aqueous pKa scale (pure functions, no DOM). The measured
// values are literature data; the rule and the deviations are computed.
export interface PK { /** acid constant as printed; pKa = −lg Ka */ Ka?: number; /** pKa as printed */ pKa?: number; /** key of RulesData.sources */ src: string; approx?: boolean }
export interface Oxo {
  id: string;
  label: string;
  /** terminal oxygens (without H) and OH groups in the real structure */
  n: number;
  q: number;
  /** successive constants */
  k: PK[];
  note: string;
  /** what the plain formula or the tabulated apparent constant suggests, when that differs */
  naive?: { n?: number; first?: PK; text: string };
}
export interface Hydride { id: string; label: string; group: number; period: number; k: PK }
export interface RulesData { mode: 'rules'; sources: Record<string, string>; oxo: Oxo[]; hydrides: Hydride[]; why: { period: string; group: string } }

export const pk = (x: PK) => x.pKa ?? -Math.log10(x.Ka!);
/** Pauling: pKa₁ ≈ 8 − 5n; every further proton + 5 */
export const pauling = (n: number, step = 1) => 8 - 5 * n + 5 * (step - 1);
/** structure and constants to use: the real ones, or those of the naive reading */
export function view(a: Oxo, real: boolean): { n: number; k: PK[] } {
  if (real || !a.naive) return { n: a.n, k: a.k };
  return { n: a.naive.n ?? a.n, k: a.naive.first ? [a.naive.first, ...a.k.slice(1)] : a.k };
}
export function checkRules(d: RulesData): string[] {
  const out: string[] = [];
  const one = (id: string, x: PK) => {
    if (!d.sources[x.src]) out.push(`pka-ladder: ${id} 缺少出处`);
    if ((x.Ka === undefined) === (x.pKa === undefined) || !Number.isFinite(pk(x)) || pk(x) < -15 || pk(x) > 60) out.push(`pka-ladder: ${id} 的 pKa 无效`);
  };
  for (const a of d.oxo) {
    if (!a.k.length || a.k.length > a.q) out.push(`pka-ladder: ${a.id} 的常数个数应在 1 与 OH 数目之间`);
    a.k.forEach((x) => one(a.id, x));
    if (a.naive?.first) one(a.id, a.naive.first);
    if (!a.note) out.push(`pka-ladder: ${a.id} 缺少说明`);
  }
  d.hydrides.forEach((h) => one(h.id, h.k));
  const ids = [...d.oxo, ...d.hydrides].map((x) => x.id);
  if (new Set(ids).size !== ids.length) out.push('pka-ladder: 酸的 id 重复');
  return out;
}
