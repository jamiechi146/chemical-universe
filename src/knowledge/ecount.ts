// Electron counting of transition-metal complexes for the "electron-count" visualization type (pure functions, also
// used by the validation script). Ligands are classified by the covalent bond classification (L = two-electron
// neutral donor, X = one-electron ligand; Cp = L₂X, η³-allyl = LX, η⁶-arene = L₃). Both methods are computed:
//   covalent (neutral): N = group + Σ(2·nL + nX) − charge
//   ionic: oxidation state = charge + ΣnX, dⁿ = group − OS, N = dⁿ + Σ(2·nL + 2·nX)
// The two totals are identical by construction; the validation script checks this for every complex.

export interface Ligand {
  label: string;
  /** number of L and X functions per ligand */
  L: number;
  X: number;
  count: number;
}

export interface Complex {
  id: string;
  name: string;
  metal: string;
  /** group number = valence electrons of the neutral metal */
  group: number;
  charge: number;
  ligands: Ligand[];
  /** a short remark (content) */
  note: string;
}

export interface EcountData {
  complexes: Complex[];
}

/** contributions of the first `upto` ligand entries */
export function count(c: Complex, upto = c.ligands.length, drop = false) {
  const ligs = c.ligands.slice(0, upto).map((l) => ({ ...l }));
  if (drop) {
    // dissociate one pure L ligand (e.g. CO, PR₃)
    const k = ligs.findIndex((l) => l.L === 1 && l.X === 0 && l.count > 0);
    if (k >= 0) ligs[k].count -= 1;
  }
  const nX = ligs.reduce((s, l) => s + l.X * l.count, 0);
  const covalentLig = ligs.reduce((s, l) => s + (2 * l.L + l.X) * l.count, 0);
  const ionicLig = ligs.reduce((s, l) => s + (2 * l.L + 2 * l.X) * l.count, 0);
  const ox = c.charge + nX;
  const dn = c.group - ox;
  return {
    ox,
    dn,
    covalent: c.group + covalentLig - c.charge,
    ionic: dn + ionicLig,
    ligands: ligs,
    cn: ligs.reduce((s, l) => s + l.count, 0),
  };
}

export function checkEcountData(d: unknown): string[] {
  const x = d as Partial<EcountData> | undefined;
  if (!x?.complexes?.length) return ['electron-count: complexes 不能为空'];
  const out: string[] = [];
  for (const c of x.complexes) {
    const r = count(c);
    if (r.covalent !== r.ionic) out.push(`electron-count: ${c.id} 两种计数法结果不同`);
    if (r.dn < 0 || r.dn > 10) out.push(`electron-count: ${c.id} 的 d 电子数无效`);
  }
  return out;
}
