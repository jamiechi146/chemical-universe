import type { AtomDef, BondDef, LpDef, MetalState, NoteDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R } from '../../../engine/geom.ts';
import { bound, dz2, ligAtoms, ligBonds, ligIds, type Kind, type Pos } from '../helpers.ts';

/*
 * [Fe(H2O)6]2+ + [*Fe(H2O)6]3+ → exchange of one electron, outer sphere (no bond is made or broken).
 * The metals lie on the x axis; each octahedron turns a triangular face to the other (its C3 axis is x), the two faces staggered.
 * Along C3 one of the t2g orbitals looks like d(z²): its big lobes leave the metal through the middle of the face.
 * Typical lengths (Å): Fe(II)–O 2.12, Fe(III)–O 2.00.
 * The helpers below are shared with outer-cross and cobalt-ammine-exchange.
 */
export const X: Vec3 = [1, 0, 0];
export const MX: Vec3 = [-1, 0, 0];
const c = 1 / Math.sqrt(3);
const s = Math.sqrt(2 / 3);
const tri = (sg: number): Vec3[] => [90, 210, 330].map((a) => [sg * c, sg * s * Math.cos(a * D2R), sg * s * Math.sin(a * D2R)]);
/** six octahedral directions with C3 along x; k and k + 3 are opposite, 0–2 point to +x */
export const OCT: Vec3[] = [...tri(1), ...tri(-1)];
export const six = (p: string) => [1, 2, 3, 4, 5, 6].map((i) => p + i);
/** complex with six NH3 or H2O (named p1…p6) around the metal at x */
export function octa(m: string, p: string, kind: Kind, x: number, r: number): Pos {
  const M: Vec3 = [x, 0, 0];
  return { [m]: M, ...Object.assign({}, ...OCT.map((d, i) => bound(p + (i + 1), kind, M, d, r, kind === 'H2O' ? 90 : 30))) };
}
export const octAtoms = (p: string, kind: Kind): AtomDef[] => six(p).flatMap((o) => ligAtoms(o, kind));
export const octBonds = (m: string, p: string, kind: Kind): BondDef[] => six(p).flatMap((o) => [{ a: m, b: o, o: 1, dative: o }, ...ligBonds(o, kind)]);
export const octIds = (p: string, kind: Kind) => six(p).flatMap((o) => ligIds(o, kind));
/** the lone pair that a coordinated water keeps */
export const aquaLps = (p: string): LpDef[] => six(p).map((o) => ({ id: `l${o}`, atom: o, tet: [`${o}a`, `${o}b`] as [string, string], k: 1 as const }));
/** bond lengths written under the two complexes */
export const lengths = (a: string, ta: string, b: string, tb: string): NoteDef[] => [{ id: 'na', at: a, off: [0, -3.3, 0], text: ta }, { id: 'nb', at: b, off: [0, -3.3, 0], text: tb }];

const f = (xa: number, ra: number, xb: number, rb: number): Pos => ({ ...octa('A', 'P', 'H2O', xa, ra), ...octa('B', 'Q', 'H2O', xb, rb) });
const F: Pos[] = [f(-4.3, 2.12, 4.3, 2.0), f(-3.05, 2.12, 3.05, 2.0), f(-3.0, 2.06, 3.0, 2.06), f(-3.05, 2.0, 3.05, 2.12), f(-4.3, 2.0, 4.3, 2.12)];

const fe2: MetalState = { ox: 2, d: 6, ve: 18, unpaired: 4, spin: 'high' };
const fe3: MetalState = { ox: 3, d: 5, ve: 17, unpaired: 5, spin: 'high', why: '弱场的水配合物，成键以 σ 给予为主，不受 18 电子规则约束' };
const L2 = 'Fe–O 2.12 Å';
const L3 = 'Fe–O 2.00 Å';
const before = { q: { A: '2+', B: '3+' }, radicals: ['A'] };
const after = { q: { A: '3+', B: '2+' }, radicals: ['B'] };

const rx: Reaction = {
  id: 'outer-self-exchange',
  module: 'electron-transfer',
  equation: '[Fe(H₂O)₆]²⁺ + [*Fe(H₂O)₆]³⁺ → [Fe(H₂O)₆]³⁺ + [*Fe(H₂O)₆]²⁺',
  netCharge: 5,
  view: { target: [0, 0, 0], dir: [0.12, 0.25, 1], dist: 16 },
  atoms: [{ id: 'A', el: 'Fe' }, { id: 'B', el: 'Fe', lab: '*Fe' }, ...octAtoms('P', 'H2O'), ...octAtoms('Q', 'H2O')],
  bonds: [...octBonds('A', 'P', 'H2O'), ...octBonds('B', 'Q', 'H2O')],
  lps: [...aquaLps('P'), ...aquaLps('Q'), { id: 'eA', atom: 'A', e: 1, toward: 'B' }, { id: 'eB', atom: 'B', e: 1, toward: 'A', on: 0 }],
  spectators: [...octIds('P', 'H2O'), ...octIds('Q', 'H2O')],
  simplified: '两个离子周围的溶剂水没有画出。黑点只表示要转移的那个 t₂g 电子，全部 d 电子见“金属与 d 轨道”图。',
  fields: [
    { metal: 'A', z: 'P1', x: 'P2', ligands: six('P').map((a) => ({ a, s: 0.8, p: 0.12, r0: 2.0 })) },
    { metal: 'B', z: 'Q1', x: 'Q2', ligands: six('Q').map((a) => ({ a, s: 0.8, p: 0.12, r0: 2.0 })) },
  ],
  orbitals: [{ id: 't2', lobes: [...dz2('A', X, 1, 1.6, 0.85), ...dz2('B', MX, 1, 1.6, 0.85)] }],
  arrows: [{ id: 'et', from: { lp: 'eA' }, to: { atom: 'B' }, half: true, side: [0, 1, 0], bend: 0.8 }],
  keyframes: [
    {
      title: '反应物：两个铁离子', ep: 0, pos: F[0], ...before, metals: { A: fe2, B: fe3 }, notes: lengths('A', L2, 'B', L3),
      text: '左边是 Fe²⁺（d⁶），右边是带同位素标记的 *Fe³⁺（d⁵），都是高自旋。Fe³⁺ 电荷高，把水拉得更近，所以 Fe–O 键短约 0.12 Å。',
    },
    {
      title: '相遇：两个配位层互相接触', ep: 0.28, pos: F[1], ...before, metals: { A: fe2, B: fe3 }, arrows: ['et'], orbs: ['t2'], notes: lengths('A', L2, 'B', L3),
      text: '两个离子靠近，但各自的六个水都没有离开，也没有共用配体，所以叫外层机理。这时电子还不能过去：右边的键太短，左边的键太长，直接转移会得到两个键长都不对的高能产物。',
      orb: '要转移的电子在 t₂g 轨道里，它有一瓣从三个水之间伸向对方。两个 t₂g 轨道同相，但相距约 6 Å，重叠很小，电子靠隧穿通过。',
    },
    {
      title: '过渡态：两边键长变得一样', ts: true, ep: 0.5, pos: F[2], q: { A: '2.5+', B: '2.5+' }, arrows: ['et'], orbs: ['t2'], lp: { eA: 0.5, eB: 0.5 }, notes: lengths('A', 'Fe–O 约 2.06 Å', 'B', 'Fe–O 约 2.06 Å'),
      text: '电子转移比原子核的运动快得多，转移的一瞬间键长来不及变（Franck–Condon 原理）。所以键长必须先调整：左边缩短，右边伸长，周围的溶剂也重新取向。两边完全相同时，电子在哪一边能量都一样，转移才能发生。活化能主要花在这里。',
      orb: '两个 t₂g 轨道能量相等，电子可以从一边到另一边。',
    },
    {
      title: '电子已经转移', ep: 0.72, pos: F[3], ...after, metals: { A: fe3, B: fe2 }, lp: { eA: 0, eB: 1 }, notes: lengths('A', L3, 'B', L2),
      text: '左边变成 Fe³⁺，键缩短；右边变成 *Fe²⁺，键伸长。',
    },
    {
      title: '产物：与反应物相同，只是标记换了位置', ep: 1, pos: F[4], ...after, metals: { A: fe3, B: fe2 }, notes: lengths('A', L3, 'B', L2),
      text: '产物与反应物是同样的两种离子，反应的 ΔG 等于 0。只有用同位素标记，才能看出电子换过位置。没有推动力，能垒就只反映键长和溶剂调整的难易，所以自交换是比较各种离子电子转移快慢的基准。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.3, type: 'R', label: 'Fe²⁺ + *Fe³⁺' }, { id: 'TS', x: 0.5, E: 0.72, type: 'TS', label: '键长相等‡' }, { id: 'P', x: 1, E: 0.3, type: 'P', label: 'Fe³⁺ + *Fe²⁺' }] },
  factors: [
    {
      id: 'dr', label: '电子转移前后键长变化多少',
      options: [
        { label: 'Fe²⁺/³⁺（水）', text: 't₂g 电子不正对配体，得失一个只使键长改变约 0.12 Å，能垒中等。' },
        { label: '[Ru(NH₃)₆]²⁺/³⁺', dE: { TS: -0.14 }, text: '低自旋 d⁶/d⁵，也是 t₂g 电子，键长变化更小（约 0.04 Å，待核实），调整起来很容易，电子转移快得多。' },
        { label: '[Co(NH₃)₆]²⁺/³⁺', dE: { TS: 0.22 }, jump: 'cobalt-ammine-exchange', text: '得失的是 e_g 电子，它正对着配体，键长变化约 0.2 Å，还要改变自旋态，电子转移极慢。' },
      ],
    },
    {
      id: 'lig', label: '配体',
      options: [
        { label: 'H₂O', text: '水没有能量低的 π* 轨道，电子只能靠两个金属的 t₂g 轨道之间微弱的重叠。' },
        { label: '邻二氮菲（phen）', dE: { TS: -0.2 }, text: '[Fe(phen)₃]²⁺/³⁺ 是低自旋，键长几乎不变；t₂g 电子又部分离域到配体的 π* 上，伸到配合物的外缘，与对方重叠好。两者都使反应快很多。' },
      ],
    },
    {
      id: 'ph', label: '溶液的酸度',
      options: [
        { label: '强酸', text: '两边都是 [Fe(H₂O)₆]ⁿ⁺，按图中的外层方式进行。' },
        { label: '酸度较低', dE: { TS: -0.12 }, jump: 'inner-sphere', text: '一部分 Fe³⁺ 变成 [Fe(H₂O)₅(OH)]²⁺，它的反应明显更快。OH⁻ 可以搭桥连接两个铁，也减小了正电荷之间的排斥，所以可能走内层机理。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：水合离子之间是纯粹的外层转移，还是经过两个配位层之间的氢键（电子转移时伴随质子移动），看法不一；图中画最简单的外层情形（待核实）。',
    '两个八面体用三角形的面相对、Fe–Fe 约 6 Å，是示意的排列；实际上各种取向都有。',
    '过渡态中标的 2.5+ 只表示两边等同，不表示电荷真的平均分布；电子在转移前后总是属于某一边。',
    '键长取典型值，能量图、d 轨道能级和轨道形状都是定性示意。',
  ],
};
export default rx;
