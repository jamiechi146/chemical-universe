// Data of the "pka-ladder" visualization type: acids with literature pKa values, grouped by the structural
// factor they illustrate. pKa values are data, not computed; each carries its solvent, and values that are
// estimates or not yet checked against a second source are flagged.

export interface Acid {
  id: string;
  /** name (content, Chinese with English) */
  name: string;
  /** SMILES of the acid and of its conjugate base (drawn with OpenChemLib) */
  smiles: string;
  base: string;
  pKa: number;
  solvent: 'H2O';
  /** the value is an estimate (extrapolated or only known roughly), shown with "≈" */
  approx?: boolean;
  /** not yet checked against a second source: shown as "to be verified" */
  tbd?: boolean;
}

export interface Factor {
  id: string;
  /** label (content) */
  label: string;
  /** acids in the order they are compared (the first is the reference) */
  members: string[];
  /** why the pKa changes along this series (content, one to three sentences) */
  why: string;
}

export interface PkaData {
  acids: Acid[];
  factors: Factor[];
}

/** Ka ratio between two acids: 10^(pKa_ref − pKa) (> 1: stronger than the reference) */
export const kaRatio = (pKa: number, ref: number) => 10 ** (ref - pKa);

export function checkPkaData(d: unknown): string[] {
  const x = d as Partial<PkaData> | undefined;
  if (!x?.acids?.length || !x.factors?.length) return ['pka-ladder: acids 与 factors 不能为空'];
  const out: string[] = [];
  const ids = new Set<string>();
  for (const a of x.acids) {
    if (ids.has(a.id)) out.push(`pka-ladder: 酸 ${a.id} 重复`);
    ids.add(a.id);
    if (!Number.isFinite(a.pKa) || a.pKa < -15 || a.pKa > 60) out.push(`pka-ladder: ${a.id} 的 pKa 不合理`);
    if (!a.smiles || !a.base || !a.name || a.solvent !== 'H2O') out.push(`pka-ladder: ${a.id} 缺少名称、结构或溶剂`);
  }
  for (const f of x.factors) {
    if (f.members.length < 2) out.push(`pka-ladder: 因素 ${f.id} 至少要有两个酸`);
    for (const m of f.members) if (!ids.has(m)) out.push(`pka-ladder: 因素 ${f.id} 引用了不存在的酸 ${m}`);
    if (!f.label || !f.why) out.push(`pka-ladder: 因素 ${f.id} 缺少名称或说明`);
  }
  return out;
}
