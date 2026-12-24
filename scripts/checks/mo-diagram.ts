// Checks of the "main-group" mode of mo-diagram (the other modes are checked in scripts/validate.ts).
import type { Knowledge } from '../../src/knowledge/types.ts';
import { aos, character, solve, type Atom } from '../../src/knowledge/eht.ts';
import { checkMainGroup, dqRange, mainGroup, orderAgrees, orthonormality, type MainGroupData, type MgMolecule, type MgResult } from '../../src/knowledge/maingroup.ts';
import { verifyFragments, type FragmentData } from '../../src/knowledge/fragment-mo.ts';
import { verifyOrganometallic } from '../../src/knowledge/organometallic-check.ts';
import { GROUPS, operations } from '../../src/knowledge/symmetry-mo.ts';
import { VALENCE } from '../../src/knowledge/eht-params.ts';
import { verifyPmo, type PmoData } from '../../src/knowledge/pmo.ts';
import { verifyAcidity, type AcidityData } from '../../src/knowledge/acidity.ts';
import { verifyIsolobal, type IsolobalData } from '../../src/knowledge/isolobal.ts';

/** textbook values: bond order per bond and unpaired electrons (Miessler, fig. 5.7 and sections 5.3–5.4; Albright, ch. 14) */
const TEXTBOOK: Record<string, [number, number]> = {
  Li2: [1, 0], Be2: [0, 0], B2: [1, 2], C2: [2, 0], N2: [3, 0], O2: [2, 2], F2: [1, 0], Ne2: [0, 0],
  CO: [3, 0], HF: [1, 0], LiF: [1, 0], FHF: [0.5, 0], XeF2: [0.5, 0], SF6: [2 / 3, 0], H2O: [1, 0], NH3: [1, 0], BF3: [4 / 3, 0], CO2: [2, 0],
};

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  const mg = items.filter(([, k]) => (k.data as { mode?: string }).mode === 'main-group');
  for (const [path, k] of items) {
    const d = k.data as PmoData | AcidityData | IsolobalData | { mode: '' };
    out.push(...(d.mode === 'pmo' ? verifyPmo(d) : d.mode === 'acidity' ? verifyAcidity(d) : d.mode === 'isolobal' ? verifyIsolobal(d) : []).map((p) => `${path}: ${p}`));
  }
  for (const [path, k] of items) if ((k.data as { mode?: string }).mode === 'fragments') out.push(...verifyFragments(k.data as FragmentData).concat(verifyOrganometallic(k.data as FragmentData)).map((p) => `${path}: ${p}`));
  if (!mg.length) return out;

  // the program itself: orbital energies printed in Albright, problems 6.1 (C2) and 6.2 (CO)
  const par = { C: [{ n: 2, l: 0, H: -21.4, z: 1.625 }, { n: 2, l: 1, H: -11.4, z: 1.625 }], O: [{ n: 2, l: 0, H: -32.3, z: 2.275 }, { n: 2, l: 1, H: -14.8, z: 2.275 }] };
  for (const [el, d, want] of [['C', 1.24, [-26.768, -17.021, -13.459, -13.459, -10.806, -7.428, -7.428]], ['O', 1.13, [-35.097, -19.332, -15.66, -15.66, -13.294, -9.133, -9.133]]] as const) {
    const got = solve([{ el: 'C', at: [0, 0, 0] }, { el, at: [0, 0, d] }], par).mos.map((m) => m.E);
    want.forEach((w, i) => { if (Math.abs(w - got[i]) > 0.005) out.push(`eht: C${el} 的第 ${i + 1} 个能级为 ${got[i].toFixed(3)}，Albright 的结果是 ${w}`); });
  }

  for (const [path, k] of mg) {
    const D = k.data as MainGroupData;
    out.push(...checkMainGroup(D).map((p) => `${path}: ${p}`));
    for (const m of D.molecules) {
      const w = `${path} ${m.name}`;
      const mix = D.mixing ? (m.mix ?? 1) : 1;
      const run = (o: Partial<{ s: number; mix: number; dq: number; d3: boolean; Hd: number }> = {}): MgResult => mainGroup(m, { s: 1, mix, dq: 0, d3: false, Hd: -3, ...o });
      const sane = (r: MgResult, t: string) => {
        if (!(orthonormality(r) < 1e-8)) out.push(`${w}（${t}）: 轨道不正交归一（${orthonormality(r)}）`);
        const n = r.levels.reduce((s, l) => s + l.deg, 0);
        if (n !== r.bas.length) out.push(`${w}（${t}）: 分子轨道 ${n} 个，原子轨道 ${r.bas.length} 个`);
        if (r.levels.reduce((s, l) => s + l.occ, 0) !== r.electrons || r.electrons < 0) out.push(`${w}（${t}）: 电子总数不对`);
        for (const l of r.levels) {
          if (![l.E, l.shown, l.op, l.left, ...l.from].every(Number.isFinite)) out.push(`${w}（${t}）: ${l.id} 有非有限值`);
          if (Math.abs(l.from.reduce((a, b) => a + b, 0) - 1) > 1e-6) out.push(`${w}（${t}）: ${l.id} 的片段份额之和不是 1`);
        }
        if (![r.order, r.dPop].every(Number.isFinite)) out.push(`${w}（${t}）: 键级不是有限值`);
      };
      const base = run();
      sane(base, '平衡构型');
      const [q0, q1] = dqRange(D, m);
      for (const s of [D.scale[0], D.scale[1]]) for (const x of D.mixing ? [0, 0.5, 1] : [1]) sane(run({ s, mix: x, dq: s < 1 ? q0 : q1 }), `键长 × ${s}，混合 ${x}`);
      if (m.d) for (const Hd of [m.d.H[0], m.d.H[2], m.d.H[1]]) sane(run({ d3: true, Hd }), `3d ${Hd} eV`);

      // the list of the molecule and the computed set are the same orbitals
      if (base.levels.map((l) => l.id).sort().join() !== m.levels.map((l) => l.id).sort().join()) out.push(`${w}: 轨道表与计算得到的轨道不一致：${base.levels.map((l) => l.id).join('、')}`);
      if (new Set(base.levels.map((l) => l.id)).size !== base.levels.length) out.push(`${w}: 轨道名称重复`);
      symmetry(m, base).forEach((p) => out.push(`${w}: ${p}`));
      if (!orderAgrees(m, base)) out.push(`${w}: 占据轨道的次序 ${base.levels.map((l) => l.id).join('<')} 与教材不符，又没有说明`);
      if (m.reorder && !base.moved) out.push(`${w}: 不需要调整次序`);
      const t = TEXTBOOK[m.id];
      if (t && (Math.abs(base.order - t[0]) > 1e-9 || base.unpaired !== t[1])) out.push(`${w}: 键级 ${base.order}、未成对电子 ${base.unpaired}，教材为 ${t[0]}、${t[1]}`);
      // non-bonding by symmetry: no central-atom function of that kind
      for (const l of base.levels) if (l.left < 1e-9 && Math.abs(l.op) > 1e-9) out.push(`${w}: ${l.id} 没有左侧份额，却有重叠布居`);
    }
    if (D.mixing) {
      const at = (id: string, mix: number) => { const m = D.molecules.find((x) => x.id === id)!; const L = mainGroup(m, { s: 1, mix, dq: 0, d3: false, Hd: -3 }).levels; const E = (i: string) => L.find((l) => l.id === i)!.E; return E('2σg') - E('1πu'); };
      if (!(at('N2', 0) < 0 && at('N2', 1) > 0 && at('F2', 1) < 0 && at('O2', 0.5) < 0 && at('O2', 1) > 0)) out.push(`${path}: 2σg 与 1πu 的次序随混合程度的变化与条目文字不符`);
      for (const m of D.molecules) { const g = [0, 0.25, 0.5, 0.75, 1].map((x) => at(m.id, x)); if (!g.every((x, i) => i === 0 || x > g[i - 1] - 1e-9)) out.push(`${path} ${m.name}: 混合增强时 2σg 没有升高`); }
    }
    for (const m of D.molecules) for (const a of m.atoms) if (!VALENCE[a.el]) out.push(`${path}: ${a.el} 没有轨道参数`);
  }
  return out;
}

/** characters of every level under every operation, computed independently of the projectors (eht.ts) */
function symmetry(m: MgMolecule, r: MgResult): string[] {
  const out: string[] = [];
  const atoms: Atom[] = r.atoms;
  const e = { bas: aos(atoms, VALENCE), S: r.S, mos: [], smin: 0 };
  const G = GROUPS[m.group];
  for (const R of operations(m.group)) {
    for (const l of r.levels) {
      const got = l.mos.reduce((s, c) => s + character(e, atoms, { E: 0, c }, R), 0);
      const want = G.irreps.filter((x) => x.name === l.irrep).reduce((s, x) => s + x.chi[G.cls(R)], 0);
      if (!(Math.abs(got - want) < 1e-5)) { out.push(`${l.id} 在操作 ${G.cls(R)} 下的特征标为 ${got.toFixed(3)}，应为 ${want}`); return out; }
    }
  }
  return out;
}
