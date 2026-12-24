// Helpers and textbook checks of the "fragments" items on metallocenes, carbenes and metal–metal bonds (no DOM).
import { fragments, type FragmentData, type FragResult } from './fragment-mo.ts';

/** size of the overlap between two fragment orbitals (averaged over a degenerate set) */
export function foOverlap(r: FragResult, a: string, b: string): number {
  const [x, y] = [a, b].map((id) => r.fo.find((f) => f.spec.id === id)!);
  let s = 0;
  for (const u of x.fns) for (const v of y.fns) s += u.reduce((q, c, i) => (c ? q + c * v.reduce((z, d, j) => (d ? z + r.S[i][j] * d : z), 0) : q), 0) ** 2;
  return Math.sqrt(s / x.deg);
}
const occ = (r: FragResult, id: string) => r.mos.find((m) => m.id === id)!.occ;
/** (electrons in the bonding − electrons in the antibonding metal–metal orbitals) / 2 */
export const bondOrder = (r: FragResult, bonding: string[], anti: string[]): number => (bonding.reduce((s, id) => s + occ(r, id), 0) - anti.reduce((s, id) => s + occ(r, id), 0)) / 2;

/** textbook values, looked up by the ids of the systems */
export function verifyOrganometallic(D: FragmentData): string[] {
  const out: string[] = [];
  const sys = (id: string) => D.systems.find((s) => s.id === id);
  const run = (id: string, st = {}) => fragments(D, sys(id)!, st);
  const say = (ok: boolean, t: string) => { if (!ok) out.push(t); };
  if (sys('FeH')) {
    // unpaired electrons: Albright, section 20.3
    for (const [id, u] of [['V', 3], ['Cr', 2], ['Mn', 5], ['FeH', 0], ['FeD', 0], ['Co', 1], ['Ni', 2]] as const) say(run(id).unpaired === u, `${id}: 未成对电子 ${run(id).unpaired}，应为 ${u}`);
    const [h, d] = [run('FeH'), run('FeD')];
    say(Math.abs(h.Etot - d.Etot) < 0.1 && Math.abs(h.homo.E - d.homo.E) < 0.02, '重叠式与交错式的能级差别过大');
    say(h.homo.left > 0.9 && h.lumo!.op < -0.2, '二茂铁的 HOMO 应接近非键，LUMO 应为反键');
    // bending: 9a1 nearly constant, 6b2 rises, 10a1 rises fastest (Albright, fig. 20.15)
    const E = [0, 20, 40, 60].map((bend) => { const r = run('bent', { geo: { bend } }); return ['9a1', '6b2', '10a1'].map((id) => r.mos.find((m) => m.id === id)!.E); });
    say(E.every((e, i) => !i || (e[1] > E[i - 1][1] && e[2] > E[i - 1][2])), '弯曲时 6b2、10a1 没有升高');
    const rise = [0, 1, 2].map((k) => E[3][k] - E[0][k]);
    say(Math.abs(rise[0]) < 0.3 && rise[0] < rise[1] && rise[1] < rise[2], `弯曲时三个前线轨道的升高顺序不对：${rise.map((x) => x.toFixed(2)).join('、')}`);
    say(Math.abs(E[0][0] - E[0][1]) < 1e-6, '平行时 9a1 与 6b2 不简并');
  }
  if (sys('fischer')) {
    const p = (id: string, st = {}) => { const r = run(id, st); const k = r.fo.findIndex((f) => f.spec.id === 'p(y)'); const top = (full: boolean) => Math.max(...r.mos.filter((m) => m.occ > 0 === full).map((m) => m.from[k])); return [top(true), top(false)]; };
    const [f, c, s] = [p('fischer'), p('ch2'), p('schrock')];
    say(f[0] < c[0] && c[0] < s[0] && f[1] > c[1] && c[1] > s[1], '碳在 π 轨道中的份额没有按 Fischer < CH2 < Schrock 增加');
    say(f[1] > 0.7 && f[0] < 0.15, 'Fischer 卡宾的 LUMO 不以碳为主');
    say(p('schrock', { shift: [1, 0] })[0] > 0.5, 'Ta 的 d 能级升高后，碳的份额没有过半');
  }
  if (sys('Re2Cl8')) {
    const S = (twist: number) => foOverlap(run('Re2Cl8', { geo: { twist } }), 'δ₁', 'δ₂');
    const s0 = S(0);
    say(s0 > 0.01 && S(45) < 1e-8, `δ 重叠：0° 时 ${s0}，45° 时 ${S(45)}，后者应为零`);
    for (const x of [10, 20, 30, 40]) say(Math.abs(S(x) / s0 - Math.cos((2 * x * Math.PI) / 180)) < 0.05, `扭转 ${x}° 时 δ 重叠不按 cos 2χ 变化`);
    const r = run('Re2Cl8');
    say(foOverlap(r, 'σ₁', 'σ₂') > foOverlap(r, 'π₁', 'π₂') && foOverlap(r, 'π₁', 'π₂') > s0, '重叠没有按 σ > π > δ 排列');
    const order = (dn: number) => bondOrder(run('Re2Cl8', { dn }), ['4a1', '9e', '5b2'], ['5b1', '5a2', '10e']);
    for (const [dn, b] of [[-2, 3], [-1, 3.5], [0, 4], [1, 3.5], [2, 3]] as const) say(order(dn) === b, `d 电子 ${8 + dn} 个时键级 ${order(dn)}，应为 ${b}`);
  }
  return out;
}
