// Checks for the visualization type "lattice-sum".
import type { Knowledge } from '../../src/knowledge/types.ts';
import * as L from '../../src/knowledge/lattice.ts';

/** textbook values: Miessler, 5th ed., table 7.2 */
const BOOK = { nacl: 1.74756, cscl: 1.76267, zns: 1.63805 } as const;
const CN = { nacl: 6, cscl: 8, zns: 4 } as const;
/** first coordination shells of NaCl: number of ions and (r/r0)² */
const NACL = [[6, 1], [12, 2], [8, 3], [6, 4], [24, 5], [24, 6]];

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  const near = (a: number, b: number, t: number) => Math.abs(a - b) <= t;
  for (const s of ['nacl', 'cscl', 'zns'] as const) {
    const w = `lattice-sum: ${s}`, M = L.ewald(s), S = L.series(s, 'blocks'), P = L.series(s, 'spheres');
    if (!near(M, BOOK[s], 1e-5)) out.push(`${w} 的 Ewald 值 ${M} 与教材值 ${BOOK[s]} 不符`);
    if (!near(S.est[9], M, 1e-3)) out.push(`${w} 的方块求和没有收敛到 Ewald 值`);
    if (S.charge.some((q) => Math.abs(q) > 1e-9)) out.push(`${w} 的方块不是中性的`);
    // a single sequence is off by the surface term computed from the second moment of the cell
    if (!near(S.raw[9] - M, L.surfaceTerm(s), 5e-3)) out.push(`${w} 的表面项与二次矩公式不符`);
    if (s === 'cscl' && !near(M - S.raw[8], L.surfaceTerm(s), 2e-2)) out.push(`${w} 两种表面的偏移不是大小相等、符号相反`);
    if (S.anion && !near(M - S.anion[9], L.surfaceTerm(s), 5e-3)) out.push(`${w} 从阴离子看的偏移不是大小相等、符号相反`);
    if (L.shells(s, 1)[0].n !== CN[s] || L.shells(s, 1)[0].q !== -1 || !near(L.shells(s, 1)[0].r, 1, 1e-12)) out.push(`${w} 的最近邻数不等于配位数`);
    // spheres do not converge: the last ten sums still spread widely
    const tail = P.raw.slice(-10);
    if (Math.max(...tail) - Math.min(...tail) < 5) out.push(`${w} 的球形求和不应收敛`);
    for (const x of [...S.raw, ...P.raw, ...S.est.slice(1), ...(S.anion ?? [])]) if (!Number.isFinite(x)) out.push(`${w} 有非有限的部分和`);
  }
  L.shells('nacl', 6).forEach((h, i) => { if (h.n !== NACL[i][0] || !near(h.r * h.r, NACL[i][1], 1e-9)) out.push(`lattice-sum: NaCl 第 ${i + 1} 层应为 ${NACL[i][0]} 个离子`); });
  // Levine, 6th ed., section 23.5: −868 and −765 kJ/mol for NaCl at 0 K
  const na = L.born(BOOK.nacl, 1, 279.8, 8.4);
  if (!near(na.coulomb, -868, 1) || !near(na.U, -765, 1)) out.push('lattice-sum: NaCl 的 Born–Landé 能量与 Levine 的数值不符');
  for (const [w, k] of items) {
    const p = L.checkLatticeData(k.data);
    out.push(...p.map((x) => `${w}: ${x}`));
    if (p.length) continue;
    for (const s of (k.data as L.LatticeData).salts)
      for (const n of [5, 8.4, 12]) for (const N of [2, 6, 10]) {
        const b = L.born(L.series(s.structure, 'blocks').est[N - 1], s.z, s.r0, n);
        if (![b.coulomb, b.repulsion, b.U].every(Number.isFinite)) out.push(`${w}: ${s.id} 的能量不是有限值`);
        if (!near(b.U, b.coulomb * (1 - 1 / n), 1e-6 * Math.abs(b.U)) || b.at(s.r0 * 0.99).u <= b.U || b.at(s.r0 * 1.01).u <= b.U) out.push(`${w}: ${s.id} 的能量最低点不在 r₀`);
      }
  }
  return out;
}
