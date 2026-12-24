// Checks of the "radial-compare" mode of "atomic-orbital" (the 3D mode is checked in scripts/validate.ts, section 2g):
// radial functions normalized, number of maxima n − l, finite values over the whole range, and the order of
// penetration s > p > d > f when all orbitals have the same effective charge.
import type { Knowledge } from '../../src/knowledge/types.ts';
import { RSETS, compute, inside, zStar } from '../../src/knowledge/radial-compare.ts';

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  const radial = items.filter(([, k]) => (k.data as { mode?: string } | undefined)?.mode === 'radial-compare');
  for (const [id, k] of items) if (k.data && !radial.some(([r]) => r === id)) out.push(`${id}: 未知的模式`);
  if (!radial.length) return out;
  for (const [id, k] of radial) {
    const s = RSETS.find((r) => r.id === k.defaults?.set);
    if (!s || Number(k.defaults?.Z) < s.Z[0] || Number(k.defaults?.Z) > s.Z[1]) out.push(`${id}: 默认参数超出范围`);
  }
  for (const s of RSETS) for (const Z of [s.Z[0], Math.round((s.Z[0] + s.Z[1]) / 2), s.Z[1]]) for (const model of ['same', 'own'] as const) {
    const w = `radial ${s.id} Z=${Z} ${model}`;
    const x = compute(s.id, Z, model);
    if (!(x.rc > 0 && x.rc < x.rEnd && x.nCore > 0)) out.push(`${w}: 内层半径不合理`);
    for (const c of x.curves) {
      if (![...c.P, c.gain, c.mean, c.rMax, c.Zs].every(Number.isFinite)) out.push(`${w}: ${c.label} 有非有限值`);
      const total = c.cum[c.cum.length - 1];
      if (Math.abs(total - 1) > 0.02) out.push(`${w}: ${c.label} 未归一化（${total.toFixed(4)}）`);
      let peaks = 0;
      for (let i = 1; i < c.P.length - 1; i++) if (c.P[i] > c.P[i - 1] && c.P[i] >= c.P[i + 1]) peaks++;
      if (peaks !== c.n - c.l) out.push(`${w}: ${c.label} 有 ${peaks} 个峰，应为 ${c.n - c.l}`);
      for (const f of [0.1, 0.8, 1.5]) { const p = inside(x, c, f * x.rc); if (!(p >= 0 && p <= 1.001)) out.push(`${w}: ${c.label} 的概率超出 0 到 1`); }
    }
    if (model === 'same') for (let i = 1; i < x.curves.length; i++) {
      const [a, b] = [x.curves[i - 1], x.curves[i]];
      if (!(a.gain > b.gain)) out.push(`${w}: 钻穿的稳定化应为 ${a.label} > ${b.label}`);
      if (!(inside(x, a, 0.25 * x.rc) > inside(x, b, 0.25 * x.rc))) out.push(`${w}: 靠近核的概率应为 ${a.label} > ${b.label}`);
    }
  }
  if (Math.abs(zStar(28, 3, 2) - 7.55) > 1e-9) out.push('radial: Ni 3d 的 Z* 应为 7.55');
  const f = compute('f', 64, 'own');
  if (!(f.curves.find((c) => c.l === 3)!.rMax < f.rc)) out.push('radial: Gd 的 4f 应在内层半径以内');
  return out;
}
