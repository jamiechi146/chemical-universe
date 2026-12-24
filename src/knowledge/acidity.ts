// "acidity" mode of mo-diagram (pure functions, no DOM): the boron trihalides as Lewis acids. Extended Hückel orbitals
// of BX₃ (pmo.ts parameters) at any degree of pyramidalization, with or without the interaction of B 2p(z) with the
// halogens, and published bond energies / strain energies to compare the competing explanations.
import { aos, overlaps, type Ao, type Atom } from './eht.ts';
import { PMO_PAR } from './pmo.ts';
import { solveSym, type SymLevel } from './symmetry-mo.ts';

export interface Halide {
  id: 'F' | 'Cl' | 'Br';
  /** B–X distance in the free molecule (Å) */
  r: number;
  /** computed with density functional theory, kcal/mol: bond energy to NH₃, interaction, strain (at the same B–N distance) */
  dE: number; dInt: number; dStrain: number;
}
export interface AcidityData {
  mode: 'acidity';
  halides: Halide[];
  rSrc: string;
  dftSrc: string;
  /** the explanations: what the chart shows, text, sources */
  views: { id: 'pi' | 'lumo' | 'strain' | 'lcp'; title: string; text: string; con: string; src: string }[];
}
export interface AcidState { x: Halide['id']; /** angle between the B–X bonds and the plane, degrees */ tilt: number; pi: boolean; lcp: boolean }
export interface AcidResult {
  atoms: Atom[]; bas: Ao[]; S: number[][];
  levels: (SymLevel & { occ: number })[];
  lumo: SymLevel; /** the filled π orbital (share of B 2p(z) below one half) */ pi: SymLevel;
  /** energy of B 2p(z) alone */
  p: number;
  /** share of B 2p(z) in the LUMO, electrons in B 2p(z) */
  share: number; back: number;
  /** ⟨2p(z), B | (φ₁ + φ₂ + φ₃)/√3⟩ in the planar molecule */
  Spi: number;
  /** B–X and X···X distances (Å) */
  r: number; xx: number;
  /** sum of the orbital energies (eV) */
  E: number;
}
const KCAL = 4.184;
export const kJ = (kcal: number) => kcal * KCAL;
export const TILT = [0, 20, 1] as const;

const cache = new Map<string, AcidResult>();
export function bx3(d: AcidityData, st: AcidState): AcidResult {
  const key = JSON.stringify(st);
  const hit = cache.get(key);
  if (hit) return hit;
  const h = d.halides.find((q) => q.id === st.x)!;
  const w = (st.tilt * Math.PI) / 180;
  // ligand close packing: the distance X···X stays, so the B–X bonds have to stretch
  const r = st.lcp ? h.r / Math.cos(w) : h.r;
  const rho = r * Math.cos(w);
  const atoms: Atom[] = [{ el: 'B', at: [0, 0, 0] }, ...[90, 210, 330].map((a): Atom => ({ el: st.x, at: [rho * Math.cos((a * Math.PI) / 180), rho * Math.sin((a * Math.PI) / 180), -r * Math.sin(w)] }))];
  const bas = aos(atoms, PMO_PAR);
  const pz = bas.findIndex((a) => a.atom === 0 && a.l === 1 && a.m === 2);
  const isPz = (a: Ao) => a.atom === 0 && a.l === 1 && a.m === 2;
  const S0 = overlaps(atoms, bas);
  const q = solveSym(atoms, bas, 'C3v', st.pi ? undefined : (a, b) => (isPz(a) !== isPz(b) ? 0 : 1), S0);
  let e = 24;
  const levels = q.levels.map((l) => { const occ = Math.min(e, 2 * l.deg); e -= occ; return { ...l, occ }; });
  const pop = (c: number[]) => c[pz] * q.S[pz].reduce((s, x, j) => s + x * c[j], 0);
  const lumo = levels.find((l) => l.occ === 0)!;
  const a1 = levels.filter((l) => l.occ && l.irrep === 'a1');
  // filled orbital with the largest share of B 2p(z); without interaction: the pure halogen combination
  const pzX = bas.map((a) => (a.atom > 0 && a.l === 1 && a.m === 2 ? 1 / Math.sqrt(3) : 0));
  const onX = (c: number[]) => Math.abs(pzX.reduce((s, x, i) => (x ? s + x * q.S[i].reduce((t, y, j) => t + y * c[j], 0) : s), 0));
  const pi = a1.reduce((a, b) => (onX(b.mos[0]) > onX(a.mos[0]) ? b : a));
  const out: AcidResult = {
    atoms, bas, S: q.S, levels, lumo, pi, p: bas[pz].H, share: pop(lumo.mos[0]),
    back: levels.reduce((s, l) => s + (l.occ / l.deg) * l.mos.reduce((t, c) => t + pop(c), 0), 0),
    Spi: Math.abs(pzX.reduce((s, x, i) => s + x * S0[pz][i], 0)), r, xx: rho * Math.sqrt(3),
    E: levels.reduce((s, l) => s + l.occ * l.E, 0),
  };
  if (cache.size > 200) cache.clear();
  cache.set(key, out);
  return out;
}

export function checkAcidity(d: AcidityData): string[] {
  const out: string[] = [];
  if (!d.halides?.length || !d.rSrc || !d.dftSrc || !d.views?.length) return ['mo-diagram: acidity 模式缺少数据或出处'];
  for (const h of d.halides) if (Math.abs(h.dInt + h.dStrain - h.dE) > 0.11) out.push(`mo-diagram: BX₃（${h.id}）的键能不等于相互作用能与形变能之和`);
  if (d.views.some((v) => !v.src || !v.text || !v.con)) out.push('mo-diagram: 某种解释缺少出处或反对意见');
  return out;
}
export function verifyAcidity(d: AcidityData): string[] {
  const out = checkAcidity(d);
  if (out.length) return out;
  const at = (x: Halide['id'], o: Partial<AcidState> = {}) => bx3(d, { x, tilt: 0, pi: true, lcp: false, ...o });
  for (const h of d.halides) {
    const r = at(h.id);
    if (r.lumo.irrep !== 'a1' || r.share < 0.6) out.push(`B${h.id}₃ 的 LUMO 应主要是 B 2p(z)，算出份额 ${r.share.toFixed(2)}`);
    if (!(r.lumo.E > r.p && r.back > 0.02)) out.push(`B${h.id}₃ 的 π 作用应抬高 LUMO 并给 B 电子`);
    const n = at(h.id, { pi: false });
    if (Math.abs(n.lumo.E - n.p) > 1e-6 || Math.abs(n.back) > 1e-9) out.push(`B${h.id}₃：关掉 π 作用后 LUMO 应等于 B 2p 能级`);
    if (!(at(h.id, { tilt: 15 }).lumo.E < r.lumo.E)) out.push(`B${h.id}₃：弯成锥形后 LUMO 应降低`);
    for (const tilt of [0, 10, 20]) for (const pi of [true, false]) for (const lcp of [true, false]) {
      const q = at(h.id, { tilt, pi, lcp });
      if (![q.E, q.lumo.E, q.share, q.back, q.Spi, q.r].every(Number.isFinite) || q.levels.reduce((s, l) => s + l.occ, 0) !== 24) out.push(`B${h.id}₃（${tilt}°）结果不合理`);
      if (lcp && Math.abs(q.xx - h.r * Math.sqrt(3)) > 1e-9) out.push('紧密堆积时 X···X 距离应不变');
    }
  }
  const E = d.halides.map((h) => h.dE);
  if (!E.every((e, i) => i === 0 || e < E[i - 1])) out.push('键能的次序应为 BF₃ < BCl₃ < BBr₃');
  // ligand close packing reproduces the B–X distances of the tetrahedral anions (Miessler, table 3.7 and exercise 3.6)
  for (const [x, want] of [['F', 1.382], ['Cl', 1.83]] as const) { const h = d.halides.find((q) => q.id === x)!; const r4 = (h.r * Math.sqrt(3)) / (2 * Math.sin((109.47 * Math.PI) / 360)); if (Math.abs(r4 - want) > 0.03) out.push(`B${x}₄⁻ 的键长预测为 ${r4.toFixed(3)}，实测 ${want}`); }
  return out;
}
