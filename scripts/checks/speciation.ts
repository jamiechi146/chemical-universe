// Checks of the visualization type "speciation": fractions add up to 1 and lie in 0 … 1, both mass balances hold,
// neighbouring curves cross at lg[L] = −lg K, the statistical factor obeys its formula, finite values over all ranges.
import type { Knowledge } from '../../src/knowledge/types.ts';
import { checkSpData, fractions, freeLigand, lgBeta, meanN, statLgK, type SpData } from '../../src/knowledge/speciation.ts';

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  for (const [id, k] of items) {
    const p = checkSpData(k.data);
    out.push(...p.map((x) => `${id}: ${x}`));
    if (p.length) continue;
    const d = k.data as SpData;
    if (!d.systems.some((s) => s.id === k.defaults?.sys)) out.push(`${id}: 默认体系不存在`);
    for (const s of d.systems) {
      const w = `${id}: ${s.id}`;
      for (const step of [1, s.K.length]) for (const dl of [-4, 0, 4]) {
        const b = lgBeta(s.K, step, dl);
        for (const lgL of [-12, -5.5, 1]) {
          const a = fractions(b, lgL);
          if (a.some((x) => !(x >= 0 && x <= 1)) || Math.abs(a.reduce((x, y) => x + y, 0) - 1) > 1e-12) out.push(`${w} 的份额之和不为 1（lg[L] = ${lgL}）`);
        }
        for (const lgM of [-5, -3, -1]) for (const r of [0.1, 10, 20]) {
          const cM = 10 ** lgM, lgL = freeLigand(b, cM, r * cM), a = fractions(b, lgL);
          if (!(Math.abs(10 ** lgL + cM * meanN(a) - r * cM) < 1e-9 * r * cM)) out.push(`${w} 的配体质量守恒不成立（lg c = ${lgM}，比值 ${r}）`);
        }
        s.K.forEach((K, i) => {
          const a = fractions(b, -(Math.log10(K) + (i + 1 === step ? dl : 0)));
          if (Math.abs(a[i] - a[i + 1]) > 1e-9) out.push(`${w} 第 ${i + 1} 个交点不在 −lg K`);
        });
      }
      if (s.sites) {
        const st = statLgK(s.K[0], s.K.length, s.sites), N = s.sites;
        for (let i = 1; i < st.length; i++) if (Math.abs(10 ** (st[i] - st[i - 1]) - ((N - i) * i) / ((N - i + 1) * (i + 1))) > 1e-9) out.push(`${w} 的统计因子有误`);
      }
    }
  }
  // two equal independent sites: K₁ = 4 K₂ (Steed, section 1.4.1)
  const two = statLgK(1, 2, 2);
  if (Math.abs(10 ** (two[0] - two[1]) - 4) > 1e-9) out.push('speciation: 两个等价位置时应有 K₁ = 4K₂');
  return out;
}
