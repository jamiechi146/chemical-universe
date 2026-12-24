// Checks for the modes 'vsepr' and 'dipoles' of the visualization type "molecule-3d". The other modes (CIP,
// isomers, projections, prochirality) are checked in validate.ts.
import type { Knowledge } from '../../src/knowledge/types.ts';
import { bondVectors, CHI, length, loneDirections, total, type DipoleData } from '../../src/knowledge/dipole.ts';
import type { ComplexData } from '../../src/knowledge/complex.ts';
import { checkComplex } from '../../src/knowledge/complex-check.ts';
import { shapeById } from '../../src/knowledge/shape-molecules.ts';
import { allowsDipole, analyse, apply, type Vec } from '../../src/knowledge/symmetry.ts';
import { angle, energy, groupAngles, idealDomains, idealShape, lonePairs, measuredShape, placements, relax, shapesOf, type VseprData } from '../../src/knowledge/vsepr.ts';

const near = (a: number, b: number, t = 1e-6) => Math.abs(a - b) < t;

function vsepr(w: string, d: VseprData): string[] {
  const out: string[] = [];
  // the ideal arrangements are the least repulsion: descent from scattered starts never gets below them and reaches them
  for (let sn = 2; sn <= 6; sn++) {
    const ones = Array<number>(sn).fill(1);
    const e0 = energy(idealDomains(sn), ones);
    let best = Infinity;
    for (let s = 1; s <= 8; s++) best = Math.min(best, energy(relax(idealDomains(sn).map((v, i) => [v[0] + 0.7 * Math.sin(s * 7 + i * 3), v[1] + 0.7 * Math.sin(s * 5 + i * 11), v[2] + 0.7 * Math.sin(s * 3 + i * 17)] as Vec), ones), ones));
    if (!near(best, e0, 1e-5)) out.push(`${w}: SN ${sn} 的理想排列不是排斥最小的排列（${best} / ${e0}）`);
  }
  // textbook choice of the lone-pair positions: contacts at 90 degrees
  for (const [x, e, ll, lb, n] of [[4, 1, 0, 2, 2], [3, 2, 0, 4, 3], [2, 3, 0, 6, 3], [5, 1, 0, 4, 1], [4, 2, 0, 8, 2]]) {
    const p = placements(x + e, e);
    if (p.length !== n || p[0].lplp90 !== ll || p[0].lpbp90 !== lb) out.push(`${w}: ${x}+${e} 的孤对位置与教材不符`);
  }
  for (const [x, e] of shapesOf(d)) for (const p of placements(x + e, e)) if (!groupAngles(idealShape(x + e, p).bonds).every((a) => Number.isFinite(a.value))) out.push(`${w}: ${x}+${e} 键角不是有限值`);
  for (const m of d.examples) {
    if (lonePairs(m) !== m.e) out.push(`${w}: ${m.id} 数出 ${lonePairs(m)} 对孤对，标注为 ${m.e}`);
    if (!m.source) out.push(`${w}: ${m.id} 的键角没有出处`);
    const pl = placements(m.x + m.e, m.e)[0];
    const b = measuredShape(m.x, m.e, pl, m.angles).bonds;
    const g = groupAngles(b).map((a) => a.value);
    if (!b.every((v) => near(length(v), 1))) out.push(`${w}: ${m.id} 的方向不是单位矢量`);
    for (const a of m.angles) if (!g.some((x) => near(x, a, 0.02))) out.push(`${w}: ${m.id} 的坐标中没有 ${a}°`);
    // where symmetry leaves the angle free, a measured value must be given
    const free = ['21', '31', '22', '32', '51', '41'].includes(`${m.x}${m.e}`);
    if (free !== m.angles.length > 0) out.push(`${w}: ${m.id} 的实测键角数目不对`);
    // lone pairs only close the angles in these examples
    if (m.angles.length && m.e) {
      const i = groupAngles(idealShape(m.x + m.e, pl).bonds);
      if (Math.max(...g) > Math.max(...i.map((a) => a.value)) + 0.01) out.push(`${w}: ${m.id} 的键角大于理想值`);
    }
  }
  return out;
}

function dipoles(w: string, d: DipoleData): string[] {
  const out: string[] = [];
  for (const e of d.molecules) {
    const m = shapeById(e.id);
    if (!m) {
      out.push(`${w}: 分子 ${e.id} 不存在`);
      continue;
    }
    if (m.atoms.some((a) => !(a.el in CHI))) out.push(`${w}: ${e.id} 缺少电负性数据`);
    const g = analyse(m.atoms);
    for (const lp of [0, 1, 2]) {
      const v = total([...bondVectors(m).map((b) => b.v), ...loneDirections(m, e.lone ?? 0).map((u) => u.map((x) => x * lp) as Vec)]);
      if (!v.every(Number.isFinite)) out.push(`${w}: ${e.id} 矢量和不是有限值`);
      // Neumann's principle: every operation leaves the sum unchanged, so it vanishes in the nonpolar groups
      for (const o of g.ops) if (apply(o.m, v).some((x, i) => !near(x, v[i], 1e-3))) out.push(`${w}: ${e.id} 的矢量和在对称操作下改变`);
      if (!allowsDipole(g) && length(v) > 1e-6) out.push(`${w}: ${e.id}（${g.name}）的矢量和应为零`);
      if (allowsDipole(g) && lp === 0 && length(v) < 1e-3) out.push(`${w}: ${e.id}（${g.name}）的矢量和不应为零`);
    }
    if (e.mu !== undefined && (!e.source || !allowsDipole(g))) out.push(`${w}: ${e.id} 的偶极矩没有出处，或与对称性矛盾`);
    if (e.lone) {
      const u = loneDirections(m, e.lone);
      if (u.length !== e.lone || !u.every((x) => near(length(x), 1))) out.push(`${w}: ${e.id} 的孤对方向不对`);
      if (e.lone === 2 && !near(angle(u[0], u[1]), g.name === 'D4h' ? 180 : 109.47, 0.01)) out.push(`${w}: ${e.id} 两对孤对的夹角不对`);
    }
  }
  // the lone pair adds to the bonds in NH3 and works against them in NF3; bonds alone make NF3 the larger one
  const parts = (id: string) => {
    const m = shapeById(id)!;
    const b = total(bondVectors(m).map((x) => x.v));
    const l = loneDirections(m, 1)[0];
    return { size: length(b), along: b[0] * l[0] + b[1] * l[1] + b[2] * l[2] };
  };
  const [h, f] = [parts('nh3'), parts('nf3')];
  if (!(h.along > 0 && f.along < 0 && f.size > h.size)) out.push(`${w}: NH₃ 与 NF₃ 的偶极方向不符合教材`);
  return out;
}

export default function check(items: [string, Knowledge][]): string[] {
  return items.flatMap(([w, k]) => {
    const d = k.data as { mode?: string };
    return d?.mode === 'vsepr' ? vsepr(w, d as VseprData) : d?.mode === 'dipoles' ? dipoles(w, d as DipoleData) : d?.mode?.startsWith('coord-') ? checkComplex(w, d as ComplexData) : [];
  });
}
