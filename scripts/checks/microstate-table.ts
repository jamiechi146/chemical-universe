// Checks of the visualization type "microstate-table": number of microstates, terms against Miessler table 11.5,
// term energies against the closed formulas in B and C, eigenfunctions normalized and orthogonal.
import { cellKey, hundTerm, shell, termInCell } from '../../src/knowledge/dn.ts';
import type { Knowledge } from '../../src/knowledge/types.ts';
import { checkMicrostateData, type MicrostateData } from '../../src/knowledge/microstates.ts';

const binom = (a: number, b: number): number => (b === 0 ? 1 : (binom(a - 1, b - 1) * a) / b);
const D3 = '²D ⁴P ⁴F ²P ²D ²F ²G ²H', D4 = '⁵D ¹S ¹D ¹G ³P ³F ³P ³D ³F ³G ³H ¹S ¹D ¹F ¹G ¹I';
const TERMS: Record<string, string> = {
  '1,2': '³P ¹D ¹S', '1,3': '⁴S ²D ²P', '1,4': '³P ¹D ¹S', '2,1': '²D', '2,2': '¹S ¹D ¹G ³P ³F', '2,3': D3, '2,4': D4,
  '2,5': '²D ⁴P ⁴F ²P ²D ²F ²G ²H ²S ²D ²F ²G ²I ⁴D ⁴G ⁶S', '2,6': D4, '2,7': D3, '2,8': '¹S ¹D ¹G ³P ³F', '2,9': '²D',
};
const GROUND: Record<string, string> = { '1,2': '³P', '1,3': '⁴S', '2,1': '²D', '2,2': '³F', '2,3': '⁴F', '2,4': '⁵D', '2,5': '⁶S', '2,6': '⁵D', '2,7': '⁴F', '2,8': '³F', '2,9': '²D' };
const sorted = (s: string[]) => [...s].sort().join(' ');

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  for (const [id, k] of items) {
    const d = k.data as MicrostateData;
    const bad = checkMicrostateData(d);
    out.push(...bad.map((b) => `${id}: ${b}`));
    if (bad.length) continue;
    for (const [l, n] of d.configs) {
      const at = `${id}: ${l === 1 ? 'p' : 'd'}${n}`;
      const s = shell(l, n, d.ratio);
      if (s.micro.length !== Math.round(binom(2 * (2 * l + 1), n))) out.push(`${at} 微态总数 ${s.micro.length} 不等于组合数`);
      if (s.terms.reduce((t, x) => t + x.count, 0) !== s.micro.length) out.push(`${at} 各谱项的微态数之和不等于总数`);
      const want = TERMS[`${l},${n}`];
      if (want && sorted(s.terms.map((t) => t.label)) !== sorted(want.split(' '))) out.push(`${at} 谱项 ${s.terms.map((t) => t.label).join(' ')} 与教材不符`);
      const g = GROUND[`${l},${n}`];
      if (g && hundTerm(s).label !== g) out.push(`${at} Hund 规则给出 ${hundTerm(s).label}，应为 ${g}`);
      const low = s.terms.reduce((a, b) => (b.E < a.E ? b : a));
      if (low !== hundTerm(s)) out.push(`${at} 能量最低的谱项 ${low.label} 不是 Hund 规则的基态`);
      if (s.terms.some((t) => !Number.isFinite(t.E))) out.push(`${at} 能量不是有限值`);
      // eigenfunctions of every term in one cell are orthonormal and fill the cell (both ends and the middle of the table)
      for (const c of [s.cells.get(cellKey(0, s.micro[0].MS % 1 ? 0.5 : 0))!, s.cells.get(cellKey(s.terms[0].L, s.terms[0].S))!, s.cells.get(cellKey(-s.terms[0].L, -s.terms[0].S))!]) {
        const v = s.terms.map((t) => termInCell(s, t, c.ML, c.MS, d.ratio)).filter((x) => x !== null);
        if (v.length !== c.micro.length) out.push(`${at} 格子 ${c.ML},${c.MS}：${c.micro.length} 个微态，却有 ${v.length} 个谱项分量`);
        v.forEach((a, i) => v.forEach((b, j) => { if (Math.abs(a.reduce((q, x, m) => q + x * b[m], 0) - (i === j ? 1 : 0)) > 1e-7) out.push(`${at} 格子 ${c.ML},${c.MS}：波函数不正交归一`); }));
      }
    }
  }
  // free-ion energies of d² in B and C (A left out), and of p² in F₂
  for (const r of [3.5, 4.5, 5.5]) {
    const E: Record<string, number> = { '³F': -8, '³P': 7, '¹G': 4 + 2 * r, '¹D': -3 + 2 * r, '¹S': 14 + 7 * r };
    for (const t of shell(2, 2, r).terms) if (Math.abs(t.E - E[t.label]) > 1e-8) out.push(`d² ${t.label}：能量 ${t.E} B，公式给出 ${E[t.label]} B（C/B = ${r}）`);
    const d5 = shell(2, 5, r).terms;
    for (const [L, e] of [['⁶S', -35], ['⁴G', -25 + 5 * r], ['⁴P', -28 + 7 * r], ['⁴F', -13 + 7 * r]] as const) if (Math.abs(d5.find((t) => t.label === L)!.E - e) > 1e-8) out.push(`d⁵ ${L} 的能量不符`);
  }
  for (const t of shell(1, 2).terms) if (Math.abs(t.E - { '³P': -5, '¹D': 1, '¹S': 10 }[t.label as '³P']) > 1e-8) out.push(`p² ${t.label} 的能量不符`);
  return out;
}
