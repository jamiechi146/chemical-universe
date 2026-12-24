// Checks of the visualization type "property-plot": every value has a source and is finite, every offered combination
// of set, y axis and x axis can be drawn, gaps are never bridged, values taken from the site's own tables agree with
// them, and Slater charges reproduce the worked examples of Miessler.
import type { Knowledge } from '../../src/knowledge/types.ts';
import { checkPropertyData, plotOf, yOptions, type PropertyData } from '../../src/knowledge/property.ts';
import { checkIonItems } from '../../src/knowledge/property-ions.ts';
import { atomConf, slater } from '../../src/knowledge/aufbau.ts';
import { ELEMENTS } from '../../src/data/tables/elements/elements.generated.ts';
import { EV_KJ } from '../../src/tables/elements.ts';

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  for (const [id, k] of items) {
    const d = k.data as PropertyData | undefined;
    if (!d?.quantities) { out.push(`${id}: 没有 data`); continue; }
    const problems = checkPropertyData(d);
    out.push(...problems.map((p) => `${id}: ${p}`));
    if (problems.length) continue;
    // controls: at least two choices besides a single set
    if (d.sets.length < 2) out.push(`${id}: 至少需要两个显示范围`);
    const v = k.defaults ?? {};
    const s0 = d.sets.find((s) => s.id === v.set);
    if (!s0) out.push(`${id}: 默认显示范围 ${v.set} 不存在`);
    else {
      if (!s0.x.includes(String(v.x))) out.push(`${id}: 默认横坐标 ${v.x} 不在显示范围中`);
      const ys = yOptions(d, s0);
      if (ys.length && !ys.some((q) => q.id === v.y)) out.push(`${id}: 默认纵坐标 ${v.y} 不可用`);
      if (!s0.series.some((r) => r.keys.includes(String(v.key)))) out.push(`${id}: 默认高亮 ${v.key} 不在显示范围中`);
    }
    // a gap is a break: each run holds neighbours of the key list only, and points + missing = keys
    for (const s of d.sets) for (const y of s.series[0].q ? [''] : yOptions(d, s).map((q) => q.id)) for (const x of s.x) {
      const p = plotOf(d, s.id, y, x);
      p.lines.forEach((l, i) => {
        const keys = s.series[i].keys;
        if (l.runs.flat().length + l.missing.length !== keys.length) out.push(`${id}/${s.id}/${y}: 点数与缺失数之和不等于元素数`);
        for (const r of l.runs) if (r.some((q, j) => j > 0 && keys.indexOf(q.key.id) !== keys.indexOf(r[j - 1].key.id) + 1)) out.push(`${id}/${s.id}/${y}: 折线跨过了缺失的数据`);
      });
    }
    // values of the site's own table
    for (const q of d.quantities) if (q.src === 'nist' && q.id === 'ie') for (const [s, val] of Object.entries(q.values)) {
      const e = ELEMENTS.find((r) => r.sym === s);
      if (!e?.ie || Math.abs(val - +e.ie * EV_KJ) > 1e-6) out.push(`${id}: ${s} 的电离能与周期表不一致`);
    }
    // text that quotes a computed value of another plot would go stale silently: the Slater sums are generated
    if (id.endsWith('effective-charge')) for (const [s, e] of [['O', 4.55], ['Ne', 5.85], ['Ni', 4.05], ['Sn', 5.65]] as const) if (Math.abs((d.quantities.find((q) => q.id === 'val')!.values[s] ?? 0) - e) > 1e-9) out.push(`${id}: ${s} 的 Z* 应为 ${e}`);
    if (id.endsWith('relativistic-lanthanide')) {
      const q = (n: string) => d.quantities.find((r) => r.id === n)!.values;
      const ln = Object.values(q('ln'));
      if (ln.length !== 15 || ln.some((r, i) => i > 0 && r > ln[i - 1])) out.push(`${id}: Ln³⁺ 半径应有 15 个并且不增大`);
      if (!Object.values(q('sS')).every((e) => e < 0) || !Object.values(q('dS')).every((e) => e > 0)) out.push(`${id}: 6s 应下移，5d 应上移`);
      if (Math.abs(q('sS').Au + 1.62) > 0.01 || Math.abs(q('sS').Cs + 0.08) > 0.01 || Math.abs(q('dS').Au - 1.15) > 0.01) out.push(`${id}: 文字中引用的位移与数据不符`);
      if (Math.abs(q('ratio').Au - 0.88) > 0.005) out.push(`${id}: Au 的 1s 收缩应约为 12%`);
    }
  }
  out.push(...checkIonItems(items)); // items on ions, bonds and ligands: src/knowledge/property-ions.ts
  // Slater's rules: worked examples and exercises of Miessler 5e, 2.2.4 (O 2p; Ni 3d, 4s; Sn 5s, 4d; U 7s, 5f, 6d)
  for (const [Z, n, l, want] of [[8, 2, 1, 4.55], [28, 3, 2, 7.55], [28, 4, 0, 4.05], [50, 5, 0, 5.65], [50, 4, 2, 10.85], [92, 7, 0, 3], [92, 5, 3, 13.3], [92, 6, 2, 3]]) {
    const z = slater(Z, atomConf(Z), n, l).Zeff;
    if (Math.abs(z - want) > 1e-9) out.push(`Slater: Z = ${Z}, n = ${n}, l = ${l} 得 ${z.toFixed(2)}，应为 ${want}`);
  }
  return out;
}
