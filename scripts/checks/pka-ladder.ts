// Checks of the inorganic modes of "pka-ladder" (rules, leveling). The organic mode (acids and factors) is checked in
// scripts/validate.ts.
import type { Knowledge } from '../../src/knowledge/types.ts';
import { checkLeveling, fate, protonated, windowOf, type LevelingData } from '../../src/knowledge/leveling.ts';
import { checkRules, pauling, pk, view, type RulesData } from '../../src/knowledge/oxoacid.ts';
import { PKA_PICKS } from '../../src/data/tables/equilibria/pka-picks.ts';

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  for (const [id, k] of items) {
    const mode = (k.data as { mode?: string }).mode;
    if (mode === 'rules') {
      const d = k.data as RulesData;
      out.push(...checkRules(d).map((x) => `${id}: ${x}`));
      for (const a of d.oxo) {
        const p = a.k.map(pk);
        if (p.some((x, i) => i > 0 && !(x > p[i - 1] + 3))) out.push(`${id}: ${a.id} 的 pKa 应逐级明显增大`);
        const w = view(a, true);
        if (Math.abs(pk(w.k[0]) - pauling(w.n)) > 4) out.push(`${id}: ${a.id} 与 Pauling 规则相差超过 4，请核对 n`);
        if (a.naive && Math.abs(pk(view(a, false).k[0]) - pauling(view(a, false).n)) <= Math.abs(pk(w.k[0]) - pauling(w.n))) out.push(`${id}: ${a.id} 的真实结构应比分子式更符合规则`);
      }
      // the text says: acidity increases to the right and downwards
      for (const a of d.hydrides) for (const b of d.hydrides) if ((a.period === b.period && a.group < b.group) || (a.group === b.group && a.period < b.period)) if (!(pk(a.k) > pk(b.k))) out.push(`${id}: ${a.id} 与 ${b.id} 的次序与说明不符`);
    } else if (mode === 'leveling') {
      const d = k.data as LevelingData;
      out.push(...checkLeveling(d).map((x) => `${id}: ${x}`));
      for (const s of d.solvents) { const [a, b] = windowOf(s); if (!Number.isFinite(a) || Math.abs(b - a - s.pKion) > 1e-9) out.push(`${id}: ${s.id} 的范围宽度不等于 pK(离子积)`); }
      const f = (s: string, a: string) => fate(d.solvents.find((x) => x.id === s)!, d.acids.find((x) => x.id === a)!);
      // Miessler 6.3.1: strong acids are leveled in water and ranked in acetic acid; weak acids are strong in ammonia
      for (const a of ['hclo4', 'hcl', 'hno3']) if (f('h2o', a) !== 'leveled' || f('hoac', a) !== 'partial') out.push(`${id}: ${a} 应在水中拉平、在乙酸中可区分`);
      if (f('nh3', 'hoac') !== 'leveled' || f('h2o', 'hoac') !== 'partial') out.push(`${id}: 乙酸应在液氨中拉平`);
      // values said to come from the site's own table
      for (const [a, en] of [['hoac', 'acetic acid'], ['phoh', 'phenol'], ['etoh', 'ethanol']]) if (Math.abs(+PKA_PICKS.find((x) => x.en === en)!.steps[0][1] - d.acids.find((x) => x.id === a)!.pKa) > 1e-9) out.push(`${id}: ${en} 与 pKa 数据表不一致`);
      for (const m of d.media) for (const p of [-28, -13, 2]) for (const h of m.H0) { const x = protonated(p, h); if (!(x >= 0 && x <= 1)) out.push(`${id}: ${m.id} 的质子化比例无效`); }
      if (Math.abs(protonated(-12, -12) - 0.5) > 1e-12) out.push(`${id}: H₀ = pK 时应各占一半`);
    } else if (mode) out.push(`${id}: 未知的 mode ${mode}`);
  }
  return out;
}
