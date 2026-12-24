// Checks for the visualization type "cluster-count" (src/knowledge/cluster.ts).
import type { Knowledge } from '../../src/knowledge/types.ts';
import * as C from '../../src/knowledge/cluster.ts';
import { STRUCTURE_SOURCES } from '../../src/knowledge/cluster-structures.ts';

/** clusters for which the textbooks say that the rule gives another shape or none */
const EXCEPTIONS = ['b4cl4', 'h2os6', 'hfe4', 'pt6', 'h2os3'];
/** numbers printed in Miessler (tables 15.8, 15.12, text) and Crabtree (section 13.3): total electrons, skeletal pairs */
const BOOK: Record<string, [number, number]> = { b6h6: [26, 7], b5h9: [24, 7], b4h10: [22, 7], b6h10: [28, 8], b7h7: [30, 8], b12h12: [50, 13], os3: [48, 6], rh4: [60, 6], os5: [72, 6], ru5c: [74, 7], rh6: [86, 7], ru6c: [86, 7] };

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  for (let N = 5; N <= 12; N++) {
    const c = C.deltahedron(N);
    const l = c.edges.map(([a, b]) => C.dist(c.pts[a], c.pts[b]));
    if (c.edges.length !== 3 * N - 6 || c.faces.length !== 2 * N - 4) out.push(`cluster-count: ${N} 顶点多面体的棱或面数不对`);
    if (Math.max(...l) - Math.min(...l) > 0.01) out.push(`cluster-count: ${N} 顶点多面体的棱长相差超过 1%`);
  }
  for (const [where, k] of items) {
    const d = k.data as C.ClusterData;
    for (const s of d.species) {
      const w = `${where} ${s.id}`;
      if (!s.source || !s.note) out.push(`${w} 缺少出处或说明`);
      if (s.xyz && !STRUCTURE_SOURCES[s.xyz]) out.push(`${w} 的坐标没有出处`);
      const st = C.state(d, s.id, 0, 0);
      const { c } = st;
      // the formula, the data and the drawn atoms agree
      const f = C.readFormula(s.name);
      const want: Record<string, number> = {};
      for (const [el, n] of s.vertices) want[el] = (want[el] ?? 0) + n;
      if (s.h) want[s.id === 'b4cl4' ? 'Cl' : 'H'] = s.h;
      if (s.co) { want.C = (want.C ?? 0) + s.co; want.O = s.co; }
      if (s.inner) want[s.inner] = (want[s.inner] ?? 0) + 1;
      const same = (a: Record<string, number>, b: Record<string, number>) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
      if (!same(f.el, want) || f.charge !== s.charge) out.push(`${w} 的化学式与数据不符`);
      const m = C.model(s);
      const drawn: Record<string, number> = {};
      for (const a of m.atoms) drawn[a.el] = (drawn[a.el] ?? 0) + 1;
      if (!same(drawn, want)) out.push(`${w} 画出的原子与化学式不符：${JSON.stringify(drawn)}`);
      if (m.atoms.some((a) => !a.at.every(Number.isFinite))) out.push(`${w} 坐标不是有限值`);
      // valence electrons once more, from the formula alone
      const T = Object.entries(f.el).reduce((x, [el, n]) => x + n * (el === 'O' ? 6 : C.GROUP[el]), 0) - f.charge - 8 * (s.co ?? 0);
      if (T !== c.total) out.push(`${w} 价电子总数 ${c.total}，由化学式得 ${T}`);
      if (c.check !== c.pairs) out.push(`${w} 两种计数不一致：${c.pairs} 和 ${c.check}`);
      if (BOOK[s.id] && (BOOK[s.id][0] !== c.total || BOOK[s.id][1] !== c.pairs)) out.push(`${w} 与教材的计数不符`);
      // class from the count = known structure
      if (EXCEPTIONS.includes(s.id) ? st.agrees === true : st.agrees !== true) out.push(`${w} 预测与已知结构的关系与标注不符（${st.pred.cls}）`);
      // measured skeleton = known polyhedron
      if (s.xyz && (m.rmsd === null || m.rmsd > 0.2)) out.push(`${w} 测得的骨架与已知多面体不符（${m.rmsd}）`);
      if (d.mode === 'main') {
        const E = C.cageLevels(m.atoms);
        const occ = C.occupied(c, m.atoms);
        const g = E[occ] - E[occ - 1];
        if (!E.every(Number.isFinite) || !(g > 1.5)) out.push(`${w} 填满后没有能隙：${g}`);
      }
      for (const de of [-1, 0, 1, 2]) for (const dv of [-2, -1, 0, 1]) {
        if (!C.allowed(d, s.id, de, dv) || (!de && !dv)) continue;
        const x = C.state(d, s.id, de, dv);
        const sk = C.predicted(x.pred)!;
        if (sk.pts.length !== x.c.n || !sk.pts.flat().every(Number.isFinite)) out.push(`${w} 改动 ${de}/${dv} 后顶点数不对`);
        if (x.c.total !== (x.c.metals ? 14 : 4) * x.c.n + 2 + 2 * (x.pred.missing - x.pred.caps)) out.push(`${w} 改动 ${de}/${dv} 后类型与电子数不符`);
      }
    }
  }
  return out;
}
