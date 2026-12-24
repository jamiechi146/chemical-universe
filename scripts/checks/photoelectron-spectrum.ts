// Checks of the visualization type photoelectron-spectrum: one band per occupied orbital (several only for open
// shells), Franck–Condon factors, finite values over the whole range, order of the orbitals as in the mo-diagram items.
import type { Knowledge } from '../../src/knowledge/types.ts';
import { LAMPS, character, checkPesSpectrum, franckCondon, intensity, lines, poisson, shift, vertical, type PesSpectrumData } from '../../src/knowledge/pes-spectrum.ts';
import type { MainGroupData, MgMolecule } from '../../src/knowledge/maingroup.ts';
import homonuclear from '../../src/data/inorganic/molecular-orbitals/homonuclear-mo.ts';
import heteronuclear from '../../src/data/inorganic/molecular-orbitals/heteronuclear-mo.ts';
import polyatomic from '../../src/data/inorganic/molecular-orbitals/polyatomic-mo.ts';

const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  // equal wavenumbers: the overlap integrals must give the Poisson distribution, S = d²μω/2ħ
  const len = 5.80649 / Math.sqrt(7 * 2000);
  const P = poisson(0.1 ** 2 / (2 * len * len));
  franckCondon(2000, 2000, 0.1, 7).forEach((x, i) => { if (Math.abs(x - P[i]) > 1e-6) out.push(`Franck–Condon 因子 v′ = ${i} 为 ${x}，Poisson 分布为 ${P[i]}`); });
  const mos: MgMolecule[] = [homonuclear, heteronuclear, polyatomic].flatMap((k) => (k.data as MainGroupData).molecules);
  for (const [path, k] of items) {
    const D = k.data as PesSpectrumData;
    out.push(...checkPesSpectrum(D).map((p) => `${path}: ${p}`));
    for (const m of D.molecules) {
      const w = `${path} ${m.name}`;
      const ref = mos.find((x) => x.id === m.id);
      if (!ref) { out.push(`${w}: 没有对应的分子轨道条目`); continue; }
      const occ: { id: string; n: number }[] = [];
      let e = ref.electrons;
      for (const l of ref.levels) { if (e <= 0) break; const n = Math.min(e, /π|e/.test(l.id) ? 4 : 2); occ.unshift({ id: l.id, n }); e -= n; }
      if (JSON.stringify(occ) !== JSON.stringify(m.orbitals)) out.push(`${w}: 占据轨道与分子轨道条目不一致：${occ.map((o) => o.id).join('、')}`);
      if (sum(m.orbitals.map((o) => o.n)) !== ref.electrons) out.push(`${w}: 电子数不对`);
      for (const o of m.orbitals) {
        const b = m.bands.filter((x) => x.orbital === o.id);
        const miss = m.missing?.some((x) => x.orbital === o.id);
        if (miss ? b.length : m.openShell ? !b.length : b.length !== 1) out.push(`${w}: 轨道 ${o.id} 对应 ${b.length} 条谱带`);
        if (b.length > 1 && Math.abs(sum(b.map((x) => x.part ?? 1)) - 1) > 1e-9) out.push(`${w}: 轨道 ${o.id} 的各谱带份额之和不是 1`);
      }
      // the deeper the orbital, the larger the ionization energy
      const first = m.orbitals.map((o) => Math.min(...m.bands.filter((x) => x.orbital === o.id).map((x) => x.ie))).filter(Number.isFinite);
      if (!first.every((x, i) => i === 0 || x > first[i - 1])) out.push(`${w}: 谱带次序与轨道次序不符`);
      for (const b of m.bands) {
        const l = lines(m, b);
        const s = sum(l.map((x) => x.I));
        if (!(s > 0.995 && s < 1.0001)) out.push(`${w} ${b.id}: Franck–Condon 因子之和为 ${s}`);
        if (!(vertical(l) >= b.ie - 1e-9)) out.push(`${w} ${b.id}: 垂直电离能低于绝热电离能`);
        for (const f of [D.fwhm[0], D.fwhm[2], D.fwhm[1]]) for (const hv of Object.values(LAMPS)) for (let q = 10; q <= 42; q += 0.37) if (!Number.isFinite(intensity(m, f, hv, q))) out.push(`${w}: ${q} eV 处强度不是有限值`);
      }
    }
    // text against numbers: N2 πu bonding, 2σg / 1σu nearly non-bonding; O2 πg antibonding
    const kind = (mol: string, id: string) => { const m = D.molecules.find((x) => x.id === mol)!; return character(shift(m, m.bands.find((b) => b.id === id)!)!); };
    if (kind('N2', 'A') !== 'b' || kind('N2', 'X') !== 'n' || kind('N2', 'B') !== 'n' || kind('O2', 'X') !== 'a' || kind('CO', 'X') !== 'n' || kind('CO', 'A') !== 'b') out.push(`${path}: 由振动波数判断的成键性质与文字不符`);
  }
  return out;
}
