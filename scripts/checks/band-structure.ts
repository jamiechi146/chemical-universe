// Checks for the visualization type "band-structure".
import type { Knowledge } from '../../src/knowledge/types.ts';
import { chainOrbitals } from '../../src/knowledge/huckel.ts';
import * as B from '../../src/knowledge/band.ts';

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  const near = (a: number, b: number, t = 1e-9) => Math.abs(a - b) <= t;
  const bad = (s: string) => out.push(`band-structure: ${s}`);
  const chains: B.Chain[] = [{ d: 0, D: 0 }, { d: 0, D: 0.7 }, { d: 0, D: 1.5 }, { d: 0.02, D: 0 }, { d: 0.3, D: 0 }, { d: 0.6, D: 0 }];
  // finite chain = analytic Hückel result, and its levels lie on the band curve
  for (const n of [2, 3, 8, 21, 40]) {
    const huckel = chainOrbitals(n).map((m) => -m.x).sort((a, b) => a - b);
    if (B.levels(n, chains[0]).some((e, i) => !near(e, huckel[i]))) bad(`N = ${n} 的能级与 Hückel 解析解不符`);
    for (const D of [0, 0.7, 1.5]) {
      const e = B.levels(n, { d: 0, D }), a = B.levelsAnalytic(n, D);
      if (e.some((x, i) => !near(x, a[i]) || !near(x, B.energy((i + 1) / (n + 1), { d: 0, D })))) bad(`N = ${n}、Δ = ${D} 的能级不在能带曲线上`);
    }
  }
  for (const c of chains) {
    const w = `d = ${c.d}、Δ = ${c.D}`;
    if (!near(B.gap(c), 2 * c.D + 4 * c.d)) bad(`${w} 的能隙不对`);
    if (B.gap(c) === 0 && c.d + c.D > 0) bad(`${w} 没有打开能隙`);
    // the drawn orbital is an eigenfunction: (H c)_p = e c_p on the inner atoms, and normalized per cell
    for (const x of [0, 0.2, 0.45, 0.5, 0.55, 0.8, 1]) {
      const a = B.amplitudes(x, c, 6), e = x === 0.5 ? B.energy(x, c) : B.energy(x, c);
      if (!near(a[0].re ** 2 + a[0].im ** 2 + a[1].re ** 2 + a[1].im ** 2, 1, 1e-9)) bad(`${w}、k = ${x} 的轨道没有归一化`);
      for (const p of [1, 2, 3, 4]) for (const q of ['re', 'im'] as const) {
        const right = p % 2 ? 1 - c.d : 1 + c.d, left = p % 2 ? 1 + c.d : 1 - c.d;
        if (!near((p % 2 ? c.D : -c.D) * a[p][q] - right * a[p + 1][q] - left * a[p - 1][q], e * a[p][q], 1e-8)) bad(`${w}、k = ${x} 的轨道不是本征函数`);
      }
    }
    // one orbital per atom: ∫n(E)dE = 1
    const M = 200000, L = 3;
    let s = 0;
    for (let i = 0; i < M; i++) s += (B.dos(-L + (2 * L * (i + 0.5)) / M, c) * 2 * L) / M;
    if (!near(s, 1, 0.02)) bad(`${w} 的态密度积分是 ${s.toFixed(3)}，应为 1`);
  }
  // metal at half filling only without a gap; limits of the electronic energy
  if (B.fermi(1, chains[0]).kind !== 'metal' || B.fermi(1, chains[1]).kind !== 'gap' || B.fermi(0.8, chains[1]).kind !== 'metal' || B.fermi(2, chains[0]).kind !== 'full') bad('金属与绝缘体的判定不对');
  if (!near(B.electronic(1, chains[0]), -4 / Math.PI, 1e-8) || !near(B.electronic(1, { d: 1, D: 0 }), -2, 1e-8) || !near(B.electronic(2, chains[4]), 0, 1e-9)) bad('电子能量的极限值不对');
  // Peierls: at half filling the electrons always gain, and the uniform chain is never the minimum
  for (const k of [1.5, 2, 3.5, 5]) {
    const b = B.bestDistortion(1, k);
    if (!(b > 0) || !(B.distortion(b, 1, k).total < 0)) bad(`κ = ${k} 半满时应自发畸变`);
    if (B.bestDistortion(0.6, k) > b) bad(`κ = ${k} 时偏离半满不应使畸变更大`);
  }
  for (const [w, k] of items) {
    out.push(...B.checkBandData(k.data).map((x) => `${w}: ${x}`));
    for (const f of [0, 0.6, 1, 1.4, 2]) for (const c of chains) for (const x of [0, 0.5, 1])
      if (![B.energy(x, c), B.fermi(f, c).eF, B.electronic(f, c), B.distortion(c.d, f, 5).total, ...B.amplitudes(x, c, 4).map((a) => a.re)].every(Number.isFinite)) out.push(`${w}: 参数范围内有非有限值`);
  }
  return out;
}
