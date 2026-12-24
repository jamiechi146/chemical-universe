// Checks for the visualization type "crystal-cell": atoms per cell, formula, coordination numbers, distances,
// packing fractions, holes, charge balance with defects, sources, finite pictures over the whole parameter range.
import type { Knowledge } from '../../src/knowledge/types.ts';
import { checkSymmetry } from '../../src/knowledge/crystal-symmetry.ts';
import * as X from '../../src/knowledge/crystal.ts';
import { CRYSTALS } from '../../src/knowledge/crystals.ts';

const near = (a: number, b: number, e: number) => Math.abs(a - b) <= e;
const LOOK: X.Look = { color: () => 0, small: () => 0.4 };
const finite = (p: X.Picture) => p.balls.length > 0 && p.balls.every((b) => [...b.p, b.r].every(Number.isFinite) && b.r > 0) && [...p.sticks, ...p.lines].every((s) => [...s.a, ...s.b].every(Number.isFinite)) && p.polys.every((q) => q.pts.length > 3 && q.pts.flat().every(Number.isFinite));
/** filled space of touching equal spheres (hcp is left out: the real axis ratio of Mg is not the ideal one) */
const PACK: Record<string, number> = { po: Math.PI / 6, fe: (Math.PI * Math.sqrt(3)) / 8, cu: Math.PI / (3 * Math.SQRT2), diamond: (Math.PI * Math.sqrt(3)) / 16 };
/** densities (g/cm³) of Miessler 5e, table 8.8: an independent test of cell and contents */
const DENSITY: Record<string, number> = { diamond: 3.513, graphite: 2.26 };
const HOLES: Record<string, [number, number]> = { 'po:C': [8, 0.732], 'fe:T': [4, 0.291], 'cu:T': [4, 0.225], 'cu:O': [6, 0.414], 'mg:O': [6, 0.414] };

function crystals(out: string[]) {
  for (const k of Object.values(CRYSTALS)) {
    const w = `crystal-cell: ${k.id}`;
    const f = X.facts(k);
    if (!k.source) out.push(`${w} 没有出处`);
    if (!near(f.Z, k.Z, 1e-6)) out.push(`${w} 每个晶胞 ${f.Z} 个化学式单位，应为 ${k.Z}`);
    for (const [e, n] of k.formula) if (!near(f.count[e], n * k.Z, 1e-6)) out.push(`${w} 晶胞中 ${e} 有 ${f.count[e]} 个，应为 ${n * k.Z}`);
    if (Object.keys(f.count).length !== k.formula.length) out.push(`${w} 的元素与化学式不符`);
    if (Object.keys(f.cn).sort().join() !== Object.keys(k.cn).sort().join()) out.push(`${w} 的位置与配位数表不符`);
    for (const [e, x] of Object.entries(f.cn)) if (x.n !== k.cn[e]) out.push(`${w} ${e} 的配位数是 ${x.n}，应为 ${k.cn[e]}`);
    if (!near(f.charge, 0, 1e-9)) out.push(`${w} 晶胞总电荷为 ${f.charge}`);
    if (!(f.density > 0.5 && f.density < 25)) out.push(`${w} 密度 ${f.density} 不合理`);
    if (!near(f.dmin, Math.min(...Object.values(f.cn).map((x) => x.min)), 1e-6)) out.push(`${w} 最短距离 ${f.dmin} 不是最近的键`);
    if (k.id in PACK && !near(f.packing ?? 0, PACK[k.id], 1e-4)) out.push(`${w} 空间占有率 ${f.packing}，应为 ${PACK[k.id]}`);
    if (k.id in DENSITY && !near(f.density, DENSITY[k.id], 0.01)) out.push(`${w} 密度 ${f.density}，表中为 ${DENSITY[k.id]}`);
    for (const [t, l] of Object.entries(k.holes ?? {})) {
      const [n, r] = HOLES[`${k.id}:${t}`] ?? [0, 0];
      for (const p of l) if (X.holeShell(k, p).n !== n || !near(X.holeRadius(k, p) / (f.dmin / 2), r, 0.004)) out.push(`${w} 的空隙 ${t}（${p.join(', ')}）几何不对`);
    }
    // the drawn block of several cells holds the right number of atoms as well
    const r = k.rep ?? [2, 2, 2];
    const total = X.place(k, r).reduce((s, a) => s + a.share, 0);
    if (!near(total, X.expand(k).length * r[0] * r[1] * r[2], 1e-6)) out.push(`${w} 扩展晶胞的原子数不对`);
    for (const style of ['ball', 'fill', ...Object.keys(k.cn).filter((e) => k.cn[e] >= 4 && !k.molecular).map((e) => 'poly:' + e)])
      for (const ext of [false, true]) {
        const p = X.cellPicture(k, { style, ext, cut: !ext, hole: 'none' }, LOOK);
        if (!finite(p)) out.push(`${w} 画法 ${style} 的坐标不是有限值`);
        if (style.startsWith('poly:') && (!p.polys.length || p.polys.some((q) => q.pts.length !== k.cn[style.slice(5)]))) out.push(`${w} ${style} 的多面体顶点数不等于配位数`);
      }
  }
}
function layers(out: string[]) {
  for (const s of ['AB', 'ABC', 'ABAC']) {
    const f = X.stackFacts(s);
    if (f.cn !== 12 || !near(f.packing, 0.74048, 1e-4) || !near(f.T, 2, 1e-9) || !near(f.O, 1, 1e-9) || !near(f.rT, 0.2247, 1e-3) || !near(f.rO, 0.4142, 1e-3)) out.push(`crystal-cell: 堆积 ${s} 的配位数、占有率或空隙不对`);
    for (let n = 1; n <= 6; n++) for (const hole of ['none', 'T', 'O']) if (!finite(X.layerPicture({ stack: s, n, fill: n % 2 > 0, hole, near: true, cell: true }))) out.push(`crystal-cell: 堆积 ${s} ${n} 层不是有限值`);
    if (X.layerNeighbours(s, 5).join() !== '6,3,3') out.push(`crystal-cell: 堆积 ${s} 的近邻不是 6 + 3 + 3`);
  }
}
function silicates(out: string[]) {
  const want: Record<X.Silicate, string> = { ortho: '1:4:-4', pyro: '2:7:-6', ring3: '3:9:-6', ring6: '6:18:-12', chain: '1:3:-2', double: '4:11:-6', sheet: '2:5:-2', framework: '1:2:0' };
  for (const u of X.SILICATES) {
    const f = X.silicateFormula(u);
    if (`${f.si}:${f.o}:${f.q || 0}` !== want[u]) out.push(`crystal-cell: 硅酸盐 ${u} 的式子是 ${f.text}`);
    for (const size of [2, 3]) for (const angle of [120, 150, 180]) {
      const U = X.silicate(u, size, angle);
      const uses = U.o.map(() => 0);
      U.of.flat().forEach((j) => uses[j]++);
      if (Math.max(...uses) > 2) out.push(`crystal-cell: 硅酸盐 ${u} 有氧连着两个以上的 Si`);
      const e = (X.SIO * 4) / Math.sqrt(6);
      if (U.of.some((l, i) => l.length !== 4 || l.some((j, a) => !near(X.dist(U.si[i], U.o[j]), X.SIO, 1e-3) || l.slice(0, a).some((m) => !near(X.dist(U.o[j], U.o[m]), e, 2e-3))))) out.push(`crystal-cell: 硅酸盐 ${u} 的四面体不是正四面体`);
      U.of.forEach((l, i) => { if (l.filter((j) => uses[j] > 1).length > U.shared[i]) out.push(`crystal-cell: 硅酸盐 ${u} 共用的顶点多于应有的数目`); });
    }
  }
}
function defects(out: string[]) {
  for (const d of X.DEFECTS) for (let n = 0; n <= X.defectMax[d]; n++) {
    const b = X.defectBlock(d, n);
    const f = X.blockFacts(b);
    if (f.charge !== 0) out.push(`crystal-cell: 缺陷 ${d} × ${n} 的总电荷是 ${f.charge}`);
    if (d.startsWith('fe-') && f.fe3 !== 2 * (32 - f.cations)) out.push(`crystal-cell: ${d} × ${n} 的 Fe³⁺ 数目不等于缺少的 Fe 的 2 倍`);
    if ((d === 'frenkel' || d === 'antifrenkel') && !near(f.densityRatio, 1, 1e-9)) out.push(`crystal-cell: ${d} 改变了密度`);
    for (let i = 0; i < b.ions.length; i++) for (let j = 0; j < i; j++) if (X.dist(b.ions[i].at, b.ions[j].at) < 0.4 * b.edge * 0.98) out.push(`crystal-cell: ${d} × ${n} 有两个离子太近`);
    if (!finite(X.defectPicture(b, n % 2 > 0, LOOK))) out.push(`crystal-cell: ${d} × ${n} 的坐标不是有限值`);
  }
}

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  crystals(out);
  layers(out);
  silicates(out);
  defects(out);
  [[3, 0.1547], [4, 0.2247], [6, 0.4142], [8, 0.7321], [12, 1]].forEach(([n, r]) => { if (!near(X.ratioLimit(n), r, 1e-3)) out.push(`crystal-cell: ${n} 配位的半径比下限是 ${X.ratioLimit(n)}`); });
  for (const [path, item] of items) {
    const d = item.data as X.CrystalData | undefined;
    if (d?.mode === 'cell') for (const s of d.structures) { if (!CRYSTALS[s.id]) out.push(`${path}: 没有晶体 ${s.id}`); if (!s.label || !s.note) out.push(`${path}: ${s.id} 缺少名称或说明`); }
    else if (d?.mode === 'ratio') {
      if (!d.source) out.push(`${path}: 半径没有出处`);
      for (const p of d.pairs) {
        for (const old of [false, true]) { const r = X.pairRatio(p, old); if (!(r.ratio > 0 && r.ratio <= 1)) out.push(`${path}: ${p.id} 的半径比不对`); }
        if (p.cation[1] <= 0 || p.anion[1] >= 0) out.push(`${path}: ${p.id} 的电荷不对`);
      }
      for (const r of [0.1, 0.55, 1]) for (const n of X.CNS) { const f = X.fit(n, r, 1); if (![f.d, f.gapCentre, f.gapOuter].every(Number.isFinite) || (r < X.ratioLimit(n) - 1e-9) !== f.gapCentre > 1e-9) out.push(`${path}: 半径比 ${r}、${n} 配位的接触判断不对`); }
    } else if (d?.mode === 'silicate') { if (!d.source) out.push(`${path}: 没有出处`); }
    else if (d?.mode === 'defect') {
      for (const [k, x] of Object.entries(d.kinds)) if (!x!.source || !x!.note) out.push(`${path}: 缺陷 ${k} 缺少出处或说明`);
      const s = [400, 700, d.schottky.Tmax].map((t) => X.vacancyShare(d.schottky.h, d.schottky.s, t));
      if (!d.schottky.source || !s.every((x, i) => x > 0 && x < 0.01 && (!i || x > s[i - 1]))) out.push(`${path}: 空位比例不随温度升高而增大，或超出合理范围`);
    } else if (d?.mode === 'symmetry') out.push(...checkSymmetry(path, d));
    else if (d?.mode !== 'layers' && !d) out.push(`${path}: 没有 data`);
  }
  return out;
}
