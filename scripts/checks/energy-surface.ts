// Checks of the electron-transfer modes of the energy-surface type (the LEPS mode is checked in validate.ts).
import type { Knowledge } from '../../src/knowledge/types.ts';
import * as M from '../../src/knowledge/marcus.ts';
import { checkPesData } from '../../src/knowledge/pes.ts';

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  const near = (a: number, b: number, t = 1e-6) => Math.abs(a - b) <= t;
  for (const [id, k] of items) {
    const mode = (k.data as { mode?: string }).mode;
    const bad = (s: string) => out.push(`${id}: ${s}`);
    if (mode === 'marcus' || mode === 'mixed-valence') checkPesData(k.data).forEach(bad);
    if (mode === 'marcus') {
      for (const l of [0.3, 1, 2]) {
        if (!near(M.barrier(l, 0), l / 4)) bad('自交换的活化自由能应为 λ/4');
        if (!near(M.barrier(l, -l), 0) || M.region(l, -l) !== 'activationless') bad('ΔG° = −λ 时应无能垒');
        for (const g of [-2.5, -1, 0, 0.5]) {
          const q = M.crossing(l, g);
          if (!near(M.g1(l, q), M.g2(l, g, q)) || !near(M.g1(l, q), M.barrier(l, g))) bad(`λ=${l}、ΔG°=${g} 的交点不自洽`);
          for (const h of [0.001, 0.2]) { const [a, b] = M.adiabatic(l, g, h, q); if (!near(b - a, 2 * h)) bad('交点处的分裂应为 2Hab'); }
          for (const T of [200, 400]) for (const h of [0.001, 0.2]) if (!Number.isFinite(M.rateNA(l, g, h, T)) || !Number.isFinite(M.lgRel(l, g, T))) bad('速率不是有限值');
          // microscopic reversibility: k(f)/k(b) = exp(−ΔG°/kT)
          if (!near(Math.log(M.rateNA(l, g, 0.01, 298) / M.rateNA(l, -g, 0.01, 298)), -g / (M.KB * 298), 1e-6)) bad('正逆速率之比与平衡常数不符');
        }
        const r = [0.5, 0.8, 1, 1.2, 1.5].map((x) => M.lgRel(l, -x * l, 298));
        if (!(r[0] < r[1] && r[1] < r[2] && r[2] > r[3] && r[3] > r[4])) bad('速率应在 −ΔG° = λ 处最大');
      }
    }
    if (mode === 'mixed-valence') {
      for (const l of [0.3, 0.8, 2]) for (const r of [0, 0.4, 0.9, 1, 1.2, 1.6]) for (const e of [0, 0.3, 0.6]) {
        const s = M.mvState(l, r, e);
        if (!s.min.length || !s.min.every((m) => [m.q, m.E, m.share, m.gap].every(Number.isFinite)) || !Number.isFinite(s.barrier)) { bad(`λ=${l}、2Hab/λ=${r}、ΔE=${e} 没有有效的极小值`); continue; }
        if (!s.min.every((m) => near(m.q, 1 - m.share, 1e-6))) bad('极小值的坐标应等于电子在 B 上的份额');
        if (e === 0) {
          const root = Math.sqrt(Math.max(0, 1 - r * r));
          if (s.min.length !== (r < 1 ? 2 : 1)) bad(`2Hab/λ=${r} 时极小值个数为 ${s.min.length}`);
          if (!near(s.min[0].q, (1 - root) / 2, 1e-5)) bad(`2Hab/λ=${r} 的极小值位置与解析式不符`);
          if (!near(s.barrier, r < 1 ? (l * (1 - r) ** 2) / 4 : 0, 1e-6)) bad(`2Hab/λ=${r} 的能垒与解析式不符`);
          if (!near(s.min[0].gap, r < 1 ? l : r * l, 1e-5)) bad(`2Hab/λ=${r} 的竖直激发能不符`);
        } else if (!(s.min[0].share > 0.5)) bad('电子应偏向能量较低的一端');
      }
      // width of the weak-coupling band: Hush's √(16 ln2 · kT · λ)
      const n = 600, eMax = 3, sp = M.mvSpectrum(1, 0.05, 0, 298, eMax, n);
      const on = sp.map((y, i) => ({ y, i })).filter((p) => p.y >= 0.5);
      const w = ((on[on.length - 1].i - on[0].i + 1) * eMax) / n, hush = Math.sqrt(16 * Math.LN2 * M.KB * 298);
      if (Math.abs(w - hush) > 0.03) bad(`弱耦合谱带的半高宽 ${w.toFixed(3)} eV，Hush 公式为 ${hush.toFixed(3)} eV`);
      if (M.mvSpectrum(1, 0.8, 0, 298, eMax, n).slice(0, Math.floor((0.79 / eMax) * n)).some((y) => y > 0)) bad('谱带不应低于 2Hab');
    }
  }
  return out;
}
