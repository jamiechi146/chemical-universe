// Checks of the visualization type "correlation-diagram": the dⁿ calculation (free-ion limit, number of states, slopes
// at strong field, spin changes, hole relation, closed formulas for F and P terms), measured bands, and the general
// "levels" cases (grid, finite values, capacities, non-crossing).
import { checkCorrelationData, checkCurves, fill, fitOf, levelSum, loadCurves, valueAt, type CorrelationData, checkCase, type LevelCase } from '../../src/knowledge/correlation.ts';
import { DEG, dnModel, dnStates, groundState, maxSpin, parents, shell, spinCrossover } from '../../src/knowledge/dn.ts';
import { checkPhysics } from '../../src/knowledge/geolevels.ts';
import type { Knowledge } from '../../src/knowledge/types.ts';

const near = (a: number, b: number, t = 1e-6) => Math.abs(a - b) < t;
const ascending = (xs: number[]) => [...xs].sort((a, b) => a - b);

function engine(ratio: number): string[] {
  const out: string[] = [];
  for (let n = 1; n <= 9; n++) {
    const at = `d${n}`;
    const count = dnModel(n).blocks.reduce((t, b) => t + b.dim * DEG[b.sym] * (2 * b.S + 1), 0);
    const s = shell(2, n, ratio);
    if (count !== s.micro.length) out.push(`${at}: 八面体场中态的总数 ${count} 不等于 ${s.micro.length}`);
    // zero field: every state has the energy of its free-ion term (found independently from the microstate table)
    const par = parents(n, ratio);
    for (const st of dnStates(n, 0, ratio)) if (!s.terms.some((t) => t.label === par.get(st.key) && near(t.E, st.E))) out.push(`${at}: 零场时 ${st.key} 的能量不等于自由离子谱项 ${par.get(st.key)}`);
    // barycentre: the field does not move the mean energy
    const mean = (d: number) => dnStates(n, d, ratio).reduce((t, st) => t + st.E * DEG[st.sym] * (2 * st.S + 1), 0) / count;
    if (!near(mean(0), mean(25))) out.push(`${at}: 重心不守恒`);
    // strong field: slopes are 0.6 n(e) − 0.4 n(t2) with whole numbers of electrons
    const big = 4000;
    const a = dnStates(n, big, ratio), b = dnStates(n, big + 1, ratio);
    a.forEach((st, i) => {
      const e = b[i].E - st.E + 0.4 * n;
      if (!near(e, Math.round(e), 0.01)) out.push(`${at}: ${st.key} 的强场斜率不是整数个 e_g 电子（${e.toFixed(3)}）`);
      if (!near(st.eg, e, 0.02)) out.push(`${at}: ${st.key} 的斜率与 e_g 电子数不一致`);
    });
    // holes: dⁿ in one field = d¹⁰⁻ⁿ in the opposite field, up to a constant
    const p = ascending(dnStates(n, 12, ratio).map((x) => x.E)), q = ascending(dnStates(10 - n, -12, ratio).map((x) => x.E));
    if (p.some((x, i) => !near(x - p[0], q[i] - q[0], 1e-5))) out.push(`${at}: 与 d${10 - n} 的空穴关系不成立`);
  }
  // F and P terms of largest spin: closed formulas quoted on the Orgel page
  for (const [n, sg] of [[2, 1], [7, 1], [3, -1], [8, -1]] as const) for (const D of [5, 20]) {
    const st = dnStates(n, D, ratio, maxSpin(n));
    const EF = dnStates(n, 0, ratio, maxSpin(n)).reduce((m, x) => Math.min(m, x.E), Infinity);
    const get = (sym: string, i = 1) => st.find((x) => x.sym === sym && x.index === i)!.E - EF;
    const [h1, h2, v] = [-sg * 0.6 * D, 15, 0.4 * D];
    const r = Math.hypot((h1 - h2) / 2, v);
    if (!near(get('A2'), sg * 1.2 * D) || !near(get('T2'), sg * 0.2 * D) || !near(get('T1', 1), (h1 + h2) / 2 - r) || !near(get('T1', 2), (h1 + h2) / 2 + r)) out.push(`d${n}: 与 F、P 谱项的解析式不符`);
  }
  // spin changes: Miessler gives about 27 for d⁴ in the text; the others are read from figure 11.7
  for (const [n, want, tol] of [[4, 27, 1], [5, 28, 1.5], [6, 20, 2], [7, 22, 2]] as const) {
    const c = spinCrossover(n, 4.5);
    if (c === null || Math.abs(c - want) > tol) out.push(`d${n}: 自旋态改变处 ${c?.toFixed(1)}，教材约为 ${want}`);
    else if (groundState(dnStates(n, c - 0.2, 4.5)).S === groundState(dnStates(n, c + 0.2, 4.5)).S) out.push(`d${n}: 基态的自旋在 ${c.toFixed(1)} 处没有改变`);
  }
  for (const n of [2, 3, 8]) if (spinCrossover(n, 4.5) !== null) out.push(`d${n} 不应有自旋态改变`);
  // ratio ν2/ν1 of d²: Miessler figure 11.14
  for (const [x, want] of [[20, 1.73], [30, 1.46], [40, 1.34], [50, 1.26]]) {
    const s = dnStates(2, x, ratio, 1), g = s.find((k) => k.key === '3T1#1')!.E;
    const q = (s.find((k) => k.key === '3T1#2')!.E - g) / (s.find((k) => k.key === '3T2#1')!.E - g);
    if (Math.abs(q - want) > 0.011) out.push(`d²: Δ/B = ${x} 时 ν2/ν1 = ${q.toFixed(3)}，教材为 ${want}`);
  }
  return out;
}

export default async function check(items: [string, Knowledge][]): Promise<string[]> {
  const out = [...engine(4.5), ...engine(3.5).filter((m) => !m.includes('教材')), ...engine(5.5).filter((m) => !m.includes('教材'))];
  // general mode: a small case with known answers
  const test: LevelCase = { id: 'test', label: 't', x: { label: 'x' }, y: { label: 'E' }, electrons: { min: 0, max: 4, start: 2 }, note: 'n', source: { x: [0, 1, 2], curves: [{ id: 'a', label: 'a', y: [0, 1, 2], cap: 2 }, { id: 'b', label: 'b', y: [2, 1, 0], cap: 2 }] } };
  const s = await loadCurves(test);
  if (checkCurves(test, s).length || valueAt(s.x, s.curves[0].y, 0.5) !== 0.5 || fill([2, 0], [2, 2], 3).join() !== '1,2' || levelSum(s, 2).join() !== '0,2,0') out.push('levels 模式的基本计算有误');
  if (!checkCurves({ ...test, noncrossing: true }, { ...s, curves: s.curves.map((c) => ({ ...c, sym: 'A' })) }).length) out.push('levels 模式没有发现同对称性能级的交叉');

  if (items.some(([, k]) => { const d = k.data as CorrelationData; return d.mode === 'levels' && d.cases.some((c) => c.shape); })) out.push(...checkPhysics());
  for (const [id, k] of items) {
    const d = k.data as CorrelationData;
    const bad = checkCorrelationData(d);
    out.push(...bad.map((b) => `${id}: ${b}`));
    if (bad.length) continue;
    if (d.mode === 'levels') {
      for (const c of d.cases) {
        const set = await loadCurves(c);
        out.push(...(await checkCase(c)).map((b) => `${id}: ${b}`));
        out.push(...checkCurves(c, set).map((b) => `${id}: ${b}`));
        for (const x of [set.x[0], (set.x[0] + set.x[set.x.length - 1]) / 2, set.x[set.x.length - 1]]) if (set.curves.some((q) => !Number.isFinite(valueAt(set.x, q.y, x)))) out.push(`${id}/${c.id}: x = ${x} 处不是有限值`);
      }
      continue;
    }
    if (!d.configs.includes(Number(k.defaults?.n))) out.push(`${id}: 默认的 d 电子数不在可选范围中`);
    // both ends and the middle of every parameter
    for (const n of d.configs) for (const x of d.mode === 'orgel' ? [-d.range, 0, d.range] : [0, d.range / 2, d.range]) for (const r of [3.5, 4.5, 5.5]) if (dnStates(n, x, r).some((q) => !Number.isFinite(q.E) || q.eg < -1e-9 || q.eg > Math.min(4, n) + 1e-9)) out.push(`${id}: d${n}，Δ/B = ${x}，C/B = ${r} 的结果不合理`);
    if (d.mode === 'tanabe') for (const c of d.complexes) {
      const f = fitOf(c);
      const states = dnStates(c.n, f.delta, 4.5, maxSpin(c.n));
      if (c.bands.some((b) => !states.some((q) => q.key === b.key))) out.push(`${id}/${c.id}: 谱带归属的态不存在`);
      if (!(f.delta > 0 && f.delta < d.range && f.B > 300 && f.B < 1200)) out.push(`${id}/${c.id}: 拟合值超出滑块范围`);
      if (f.rms > 500) out.push(`${id}/${c.id}: 拟合偏差 ${f.rms.toFixed(0)} cm⁻¹ 太大，检查归属`);
      if (c.id === 'v-aqua' && (Math.abs(f.Delta - 19000) > 300 || Math.abs(f.B - 610) > 15)) out.push(`${id}/${c.id}: 与教材例题 11.8 不符（Δo = ${f.Delta.toFixed(0)}，B = ${f.B.toFixed(0)}）`);
    }
  }
  return out;
}
