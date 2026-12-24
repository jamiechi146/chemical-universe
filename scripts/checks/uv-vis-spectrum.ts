// Checks of the visualization type "uv-vis-spectrum": sourced bands, finite spectra and colours over the whole range of
// the controls, complementary colours (Miessler table 11.1), selection rules, band assignments that exist in dⁿ.
import type { Knowledge } from '../../src/knowledge/types.ts';
import { absorbed, checkUvVisData, cmf, colourOf, epsAt, hueName, nmOf, ruleEps, scaled, transmitted, type Band, type UvVisData } from '../../src/knowledge/uvvis.ts';
import { verifyLanthanide, type LanthanideData } from '../../src/knowledge/lanthanide.ts';

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  // colour engine
  if (colourOf(() => 1).rgb.join() !== '255,255,255') out.push('没有吸收时颜色应为白色');
  const peak = Array.from({ length: 401 }, (_, i) => 380 + i).reduce((a, l) => (cmf(l)[1] > cmf(a)[1] ? l : a));
  if (Math.abs(peak - 555) > 5) out.push(`ȳ 的最大值在 ${peak} nm，应在 555 nm 附近`);
  const one = (l: number): Band[] => [{ nu: 1e7 / l, eps: 10, kind: 'd-d', label: '' }];
  for (const [l, hues] of [[440, ['yellow', 'yellowGreen']], [470, ['orange', 'yellow']], [530, ['purple', 'pink']], [595, ['blue', 'cyan']], [680, ['cyan', 'green']]] as const) {
    const h = hueName(transmitted(scaled(one(l), 2500, 1.5).A));
    if (!(hues as readonly string[]).includes(h)) out.push(`吸收 ${l} nm 时算出 ${h}，应为 ${hues.join(' / ')}`);
  }
  // absorbed + transmitted light = white, before any scaling
  const s = scaled(one(520), 4000, 1);
  const lum = (t: (l: number) => number) => colourOf(t).L;
  if (!(lum((l) => 10 ** -s.A(l)) < 100 && hueName(absorbed(s.A)) === 'green')) out.push('吸收部分的颜色有误');
  if (Math.abs(epsAt(one(500), 20000 + 2000, 4000) - 5) > 1e-9) out.push('半高宽不对');
  // selection rules: strictly forbidden, order of magnitude
  const r = (centre: boolean, vibronic: boolean, spin: boolean, soc: boolean) => ruleEps({ centre, vibronic, spin, soc }).eps;
  if (r(true, false, true, true) !== 0 || r(true, true, false, false) !== 0) out.push('严格禁阻的跃迁强度应为零');
  if (!(r(true, true, true, true) >= 5 && r(true, true, true, true) <= 50)) out.push('八面体自旋允许的估计值应在 5–50');
  if (!(r(true, true, false, true) < 1 && r(false, false, true, false) > r(true, true, true, true))) out.push('选律估计的次序不对');

  for (const [id, k] of items) {
    const ln = k.data as LanthanideData;
    if (ln.mode === 'lanthanide') { out.push(...verifyLanthanide(ln).map((b) => `${id}: ${b}`)); continue; }
    const d = k.data as UvVisData;
    const bad = checkUvVisData(d);
    out.push(...bad.map((b) => `${id}: ${b}`));
    if (bad.length) continue;
    const sys = String(k.defaults?.sys);
    if (sys !== 'model' && !d.species.some((q) => q.id === sys)) out.push(`${id}: 默认配合物 ${sys} 不存在`);
    const sets: [string, Band[]][] = d.species.map((q) => [q.id, q.bands]);
    if (d.mode === 'colour') for (const nu of [d.model.min, (d.model.min + d.model.max) / 2, d.model.max]) sets.push([`Δ = ${nu}`, [{ nu, eps: d.model.eps, kind: 'd-d', label: '' }]]);
    for (const [name, bands] of sets) for (const w of [1500, 4000, 6000]) for (const A of [0.1, 1, 3]) {
      const q = scaled(bands, w, A);
      const t = transmitted(q.A), a = absorbed(q.A);
      const vis = Math.max(...Array.from({ length: 81 }, (_, i) => q.A(380 + 5 * i)));
      if (![...t.rgb, ...a.rgb, t.L, t.C, t.h, q.k].every(Number.isFinite) || vis > A + 1e-9) out.push(`${id}/${name}: w = ${w}，A = ${A} 时结果不合理`);
    }
    for (const q of d.species) {
      // spin-allowed d–d bands of an octahedral ion: not more than the three excited states of an F ground term
      if (q.bands.filter((b) => b.kind === 'd-d').length > 3) out.push(`${id}/${q.id}: d–d 谱带多于自旋允许的跃迁数`);
      const dd = q.bands.filter((b) => b.kind === 'd-d' && b.epsNote !== 'assumed' && b.epsNote !== 'tbd');
      if (dd.some((b) => b.eps > 50)) out.push(`${id}/${q.id}: 八面体 d–d 谱带的 ε 超出 5–50 的量级`);
      if (q.bands.some((b) => ['LMCT', 'MLCT', 'CT'].includes(b.kind) && b.eps < 1000)) out.push(`${id}/${q.id}: 电荷转移谱带的 ε 小于 1000`);
      if (q.bands.some((b) => b.kind === 'spin-forbidden' && b.eps >= 1)) out.push(`${id}/${q.id}: 自旋禁阻谱带的 ε 应小于 1`);
      if (q.bands.some((b) => !(nmOf(b.nu) > 200 && nmOf(b.nu) < 1400))) out.push(`${id}/${q.id}: 谱带在画面范围以外`);
    }
  }
  return out;
}
