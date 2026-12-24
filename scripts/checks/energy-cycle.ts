// Checks of the visualization type "energy-cycle": every cycle closes, the solved lattice enthalpy agrees with other
// books and with the Born–Mayer model, ΔH and ΔS reproduce the printed lg K, changing the concentration unit only
// touches the entropy term, finite values at both ends and the middle of every parameter.
import type { Knowledge } from '../../src/knowledge/types.ts';
import { bornMayer, checkCycleData, pair, R, solve, type CycleData } from '../../src/knowledge/energy-cycle.ts';

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  for (const [id, k] of items) {
    const p = checkCycleData(k.data);
    out.push(...p.map((x) => `${id}: ${x}`));
    if (p.length) continue;
    const d = k.data as CycleData;
    if (d.mode === 'steps') {
      if (!d.cycles.some((c) => c.id === k.defaults?.cyc)) out.push(`${id}: 默认循环不存在`);
      for (const c of d.cycles) {
        const w = `${id}: ${c.id}`;
        for (const dr of [-0.2, 0, 0.2]) {
          const r = solve(c, dr);
          if (![...r.dH, r.direct].every(Number.isFinite) || Math.abs(r.residual) > 1e-9) out.push(`${w} 的循环没有闭合（dr = ${dr}）`);
        }
        const r = solve(c);
        if (c.steps.some((s) => !s.state || !s.why || !s.label)) out.push(`${w} 有步骤缺少名称、状态或说明`);
        const L = r.dH[c.steps.findIndex((s) => s.lattice)];
        if (c.kind === 'formation' ? L >= 0 : L <= 0) out.push(`${w} 的晶格焓符号不对`);
        for (const x of c.printed ?? []) if (Math.abs(L - x.dH) > 0.03 * Math.abs(x.dH)) out.push(`${w} 的晶格焓 ${L.toFixed(0)} 与 ${x.source} 的 ${x.dH} 相差超过 3%`);
        if (c.model && Math.abs(bornMayer(c.model) / L - 1) > 0.08) out.push(`${w} 的晶格焓与 Born–Mayer 模型相差超过 8%`);
        if (c.steps.some((s) => s.flag === 'assumed') !== !!c.hypothetical) out.push(`${w}：含假设数值的循环必须标为假想`);
      }
      // Miessler 5e, table in section 7.2.2: net enthalpies of solution 0, −67, −58, +21; RbCl +15
      for (const [s, h] of [['s-lif', 0], ['s-lii', -67], ['s-csf', -58], ['s-csi', 21], ['s-rbcl', 15]] as const) {
        const c = d.cycles.find((x) => x.id === s);
        if (c && Math.abs(solve(c).direct - h) > 1e-9) out.push(`${id}: ${s} 的溶解焓应为 ${h}`);
      }
    } else {
      if (!d.pairs.some((x) => x.id === k.defaults?.sys)) out.push(`${id}: 默认体系不存在`);
      for (const x of d.pairs) {
        const w = `${id}: ${x.id}`;
        const a = pair(x, 298.15, false);
        [a.open.lgK, a.closed.lgK].forEach((g, i) => { if (Math.abs(g - x.lgK[i]) > 0.1) out.push(`${w} 由 ΔH、ΔS 得到 lg K = ${g.toFixed(2)}，原书为 ${x.lgK[i].toFixed(2)}`); });
        for (const T of [273, 323, 373]) {
          const c = pair(x, T, false), m = pair(x, T, true);
          if (Math.abs(c.ddG - c.ddH - c.dmTS) > 1e-9 || ![c.ddG, m.ddG].every(Number.isFinite)) out.push(`${w} 在 ${T} K 的 ΔG 不等于 ΔH − TΔS`);
          const want = (x.open.k - x.closed.k) * R * T * Math.log(x.csolv ?? 55.34);
          if (Math.abs(m.ddH - c.ddH) > 1e-12 || Math.abs(m.ddG - c.ddG - want) > 1e-9) out.push(`${w} 换浓度单位的结果有误`);
        }
      }
    }
  }
  return out;
}
