// Checks of the redox-diagram type: slope of the Frost line = potential, disproportionation both ways, Pourbaix triple
// points and textbook potentials, Ellingham data against the tabulated ΔGf°, finite values over the parameter range.
import type { Knowledge } from '../../src/knowledge/types.ts';
import * as X from '../../src/knowledge/redox.ts';

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  for (const [id, k] of items) {
    const bad = (s: string) => out.push(`${id}: ${s}`);
    const issues = X.checkRedoxData(k.data);
    issues.forEach(bad);
    if (issues.length) continue;
    const d = k.data as X.RedoxData;
    if (d.mode === 'frost')
      for (const s of d.sets) {
        for (const pH of [s.pH[0], (s.pH[0] + s.pH[1]) / 2, s.pH[1]]) {
          const ps = X.frost(s, pH);
          if (!ps.every((p) => Number.isFinite(p.y))) bad(`${s.id} 在 pH ${pH} 有非有限值`);
          for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) for (let l = j + 1; l < ps.length; l++) {
            // above the line of its neighbours ⇔ E(right) > E(left)
            const [a, b, c] = [ps[i], ps[j], ps[l]];
            const h = X.above(b, a, c), dE = X.couple(b, c) - X.couple(a, b);
            if (Math.abs(h) > 1e-9 && Math.sign(h) !== Math.sign(dE)) bad(`${s.id} ${b.label} 的歧化判据与电势不一致`);
          }
        }
        const p0 = X.frost(s, s.pH0);
        const at = (x: string) => p0.find((p) => p.id === x)!;
        s.E.forEach((E, i) => { if (Math.abs(X.couple(p0[i], p0[i + 1]) - E) > 1e-9) bad(`${s.id} ${p0[i].label} 的斜率不等于电势`); });
        for (const c of s.check) { const e = X.couple(at(c.from), at(c.to)); if (Math.abs(e - c.E) > 0.015) bad(`${s.id} ${c.from}/${c.to} = ${e.toFixed(3)} V，${c.source} 为 ${c.E} V`); }
      }
    if (d.mode === 'pourbaix')
      for (const s of d.systems) {
        for (const c of s.check) {
          const b = X.boundary(s, c.ox, c.red, 0, X.T0);
          if (!('E0' in b) || Math.abs(b.E0 - c.E) > 0.005 || Math.abs(b.k) > 1e-12) bad(`${s.id} ${c.ox}/${c.red} 的电势与 ${c.source} 不符`);
        }
        for (const t of [s.T[0], (s.T[0] + s.T[1]) / 2, s.T[1]]) for (const lg of [-8, -6, -3, 0]) {
          const T = t + 273.15;
          const win = { pH: [0, 14] as X.Pt, E: [-1.4, 1.8] as X.Pt };
          const g = X.pourbaix(s, lg, T, win);
          let area = 0;
          for (const p of g.polys) p.pts.forEach((u, i) => { const v = p.pts[(i + 1) % p.pts.length]; area += (u[0] * v[1] - v[0] * u[1]) / 2; });
          if (Math.abs(area - 14 * 3.2) > 1e-6) bad(`${s.id} 各区没有恰好铺满（${t} °C，lg c = ${lg}）`);
          const ps = X.planes(s, lg, T);
          for (const q of g.triple) {
            const G = ps.map((p) => X.planeG(p, ...q, T)).sort((a, b) => a - b);
            if (G[2] - G[0] > 1e-6) bad(`${s.id} (${q.map((x) => x.toFixed(2))}) 处不是三相交点`);
          }
          // Euler: an interior triple point per three areas; every area is found again by the point test
          for (const p of g.polys) { const c: X.Pt = [0, 1].map((i) => p.pts.reduce((a, u) => a + u[i], 0) / p.pts.length) as X.Pt; if (X.stable(s, ...c, lg, T) !== p.id) bad(`${s.id} ${p.id} 的区域与判定不符`); }
          for (const e of g.edges) {
            const b = X.boundary(s, e.a, e.b, lg, T);
            for (const [x, y] of [e.p, e.q]) if ('pH' in b ? Math.abs(b.pH - x) > 1e-6 : Math.abs(b.E0 - b.k * x - y) > 1e-6) bad(`${s.id} ${e.a}/${e.b} 的边界不符合 Nernst 方程`);
          }
        }
        // values of the iron diagram in Bard 3e, 2.1.9 (unit activity)
        if (s.id === 'fe-hydroxide') for (const [o, pH] of [['feoh3', 1.5], ['feoh2', 6.6]] as const) { const b = X.boundary(s, o === 'feoh3' ? 'fe3' : 'fe2', o, 0, X.T0); if (!('pH' in b) || Math.abs(b.pH - pH) > 0.06) bad(`${s.id} ${o} 开始沉淀的 pH 应为 ${pH}`); }
      }
      if (d.mode === 'pourbaix' && Math.abs(X.waterE(0, X.T0)[1] - 1.229) > 0.001) bad('水的氧化电势应为 1.229 V');
    if (d.mode === 'ellingham') {
      for (const o of d.oxides) {
        const l = X.oxideLine(o);
        const g = (o.y / 2) * X.lineG(l, X.T0);
        if (Math.abs(g - o.dGf) > (o.tbd ? 5 : 1)) bad(`${o.label} 的 ΔH° − TΔS° = ${g.toFixed(1)}，表中 ΔGf° = ${o.dGf}`);
        if (!(l.dH < 0 && l.dS < 0)) bad(`${o.label} 的 ΔH° 或 ΔS° 符号不对`);
        for (const vap of [true, false]) for (const T of [X.T_MIN, 1300, X.T_MAX]) if (!Number.isFinite(X.oxideG(o, T, vap))) bad(`${o.label} 有非有限值`);
        for (const T of [X.T_MIN, 1300, X.T_MAX]) if (X.oxideG(o, T, true) < X.oxideG(o, T, false) - 1e-9) bad(`${o.label} 计入汽化后不应更低`);
        for (const r of d.reductants) for (const c of X.crossings(o, r, true)) if (Math.abs(X.lineG(r, c.T) - X.oxideG(o, c.T, true)) > 1e-6) bad(`${o.label} 与 ${r.id} 的交点计算错误`);
      }
      // carbon and CO lines meet where C + CO₂ ⇌ 2CO has ΔG° = 0; Hess: 2(C→CO₂) = (C→CO) + (CO→CO₂)
      const r = (x: string) => d.reductants.find((q) => q.id === x)!;
      if (Math.abs(2 * r('c-co2').dH - r('c-co').dH - r('co').dH) > 0.1 || Math.abs(2 * r('c-co2').dS - r('c-co').dS - r('co').dS) > 0.1) bad('碳与 CO 的三条线不满足 Hess 定律');
    }
  }
  return out;
}
