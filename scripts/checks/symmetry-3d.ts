// Checks for the visualization type "symmetry-3d" (and for src/knowledge/symmetry.ts it is built on).
import type { Knowledge } from '../../src/knowledge/types.ts';
import * as S from '../../src/knowledge/symmetry.ts';
import { shapeById, SHAPES } from '../../src/knowledge/shape-molecules.ts';

const ORDER: Record<string, number> = { C1: 1, Cs: 2, Ci: 2, S4: 4, S6: 6, S8: 8, T: 12, Td: 24, Th: 24, O: 24, Oh: 48, I: 60, Ih: 120 };
const orderOf = (n: string) => {
  if (n in ORDER) return ORDER[n];
  const m = n.match(/^([CD])(\d)([vhd]?)$/)!;
  return Number(m[2]) * (m[1] === 'D' ? 2 : 1) * (m[3] ? 2 : 1);
};
/** numbers of conjugacy classes of some groups (heads of the character tables) */
const CLASSES: Record<string, number> = { C2v: 4, C3v: 3, C4v: 5, C2h: 4, C3h: 6, D3h: 6, D4h: 10, D5h: 8, D6h: 12, D2d: 5, D3d: 6, D5d: 8, S4: 4, Td: 5, Oh: 10, Ih: 10 };

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  // reference groups: right order, and operation counts that tell all of them apart
  const sig = new Map<string, string>();
  for (const n of S.REFERENCE_NAMES) {
    const g = S.referenceGroup(n)!;
    if (g.length !== orderOf(n)) out.push(`symmetry: 标准群 ${n} 的阶是 ${g.length}，应为 ${orderOf(n)}`);
    const s = S.signature(g);
    if (sig.has(s)) out.push(`symmetry: ${n} 与 ${sig.get(s)} 的操作计数相同`);
    sig.set(s, n);
  }
  // every molecule of the library: group = label, two independent routes agree, order, closure, inverses, permutations
  for (const m of SHAPES) {
    const w = `symmetry: ${m.id}`;
    if (!m.atoms.every((a) => [a.x, a.y, a.z].every(Number.isFinite))) out.push(`${w} 坐标不是有限值`);
    if (!m.geo) out.push(`${w} 没有写明键长、键角的来源`);
    const g = S.analyse(m.atoms);
    if (g.name !== m.group) out.push(`${w} 程序判定为 ${g.name}，标注为 ${m.group}`);
    for (const o of g.ops) if (!o.perm || new Set(o.perm).size !== m.atoms.length) out.push(`${w} ${S.opLabel(o)} 不是原子的置换`);
    if (g.linear) continue;
    const id = S.identify(g.ops.map((o) => o.m));
    if (id !== m.group) out.push(`${w} 按操作计数判定为 ${id}，标注为 ${m.group}`);
    if (g.order !== orderOf(m.group)) out.push(`${w} 有 ${g.order} 个操作，群的阶是 ${orderOf(m.group)}`);
    if (g.table.some((r) => new Set(r).size !== g.order || r.includes(-1))) out.push(`${w} 的操作对乘法不封闭`);
    // permutations multiply like the matrices
    g.table.forEach((r, a) => r.forEach((c, b) => {
      if (c >= 0 && g.ops[b].perm.some((j, i) => g.ops[a].perm[j] !== g.ops[c].perm[i])) out.push(`${w} 置换与矩阵的乘积不一致`);
    }));
    if (CLASSES[m.group] && g.classes.length !== CLASSES[m.group]) out.push(`${w} 有 ${g.classes.length} 个共轭类，应为 ${CLASSES[m.group]}`);
    if (g.classes.some((c) => new Set(c.map((i) => g.ops[i].kind + g.ops[i].n)).size > 1)) out.push(`${w} 同一类中有不同种类的操作`);
    if (g.elements.reduce((s, e) => s + e.ops.length, 1) !== g.order) out.push(`${w} 有操作没有归到对称元素`);
    for (const o of g.ops) {
      // the matrix is rebuilt from its axis and angle
      if (o.axis && !S.same(o.m, S.axisMatrix(o.axis, o.angle, o.kind !== 'C'), 1e-3)) out.push(`${w} ${S.opLabel(o)} 的轴或角度不对`);
      // the k-th power of C_n / S_n gives back the operation
      if (o.kind === 'C' || o.kind === 'S') {
        const b = S.axisMatrix(o.axis!, (2 * Math.PI) / o.n, o.kind === 'S');
        let p = b;
        for (let i = 1; i < o.k; i++) p = S.mul(b, p);
        if (!S.same(p, o.m, 1e-3)) out.push(`${w} ${S.opLabel(o)} 不等于 ${o.kind}${o.n} 的 ${o.k} 次幂`);
      }
    }
    // the result does not depend on how the molecule is turned
    const R = S.mul(S.axisMatrix(S.unit([1, 2, 3]), 0.7), S.axisMatrix([0, 1, 0], 1.1));
    const turned = m.atoms.map((a) => {
      const [x, y, z] = S.apply(R, [a.x, a.y, a.z]);
      return { el: a.el, x: x + 1.3, y: y - 0.4, z };
    });
    if (S.analyse(turned).name !== m.group) out.push(`${w} 转动分子后判定的点群改变`);
  }
  for (const [w, k] of items) {
    const d = k.data as { mode?: string; molecules?: string[] };
    if (d?.mode !== 'operations' && d?.mode !== 'flow') out.push(`${w}: data.mode 应为 operations 或 flow`);
    if (!d?.molecules?.length) out.push(`${w}: data.molecules 不能为空`);
    for (const id of d?.molecules ?? []) if (!shapeById(id)) out.push(`${w}: 分子 ${id} 不存在`);
  }
  return out;
}
