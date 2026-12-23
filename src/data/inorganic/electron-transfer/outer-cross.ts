import type { LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { vfrom } from '../../../engine/geom.ts';
import { dz2, halSpec, type Pos } from '../helpers.ts';
import { MX, OCT, X, lengths, six } from './outer-self-exchange.ts';

/*
 * [Fe(CN)6]4− + [IrCl6]2− → [Fe(CN)6]3− + [IrCl6]3−, outer sphere, both low spin (t2g only).
 * Typical lengths (Å): Fe(II)–C 1.92, Fe(III)–C 1.94, C–N 1.15, Ir(IV)–Cl 2.33, Ir(III)–Cl 2.36.
 */
const f = (xf: number, fc: number, xi: number, ir: number): Pos => {
  const Fe: Vec3 = [xf, 0, 0];
  const Ir: Vec3 = [xi, 0, 0];
  const p: Pos = { Fe, Ir };
  OCT.forEach((d, i) => {
    p[`C${i + 1}`] = vfrom(Fe, d, fc);
    p[`N${i + 1}`] = vfrom(Fe, d, fc + 1.15);
    p[`L${i + 1}`] = vfrom(Ir, d, ir);
  });
  return p;
};
const F: Pos[] = [f(-4.6, 1.92, 4.6, 2.33), f(-3.2, 1.92, 3.2, 2.33), f(-3.15, 1.93, 3.15, 2.345), f(-3.2, 1.94, 3.2, 2.36), f(-4.9, 1.94, 4.9, 2.36)];
const CS = six('C');
const NS = six('N');
const LS = six('L');
const minus = Object.fromEntries([...CS, ...LS].map((a) => [a, '−']));

const fe2: MetalState = { ox: 2, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const fe3: MetalState = { ox: 3, d: 5, ve: 17, unpaired: 1, spin: 'low', why: 't₂g 上少一个电子；配位饱和、场很强，仍很稳定' };
const ir4: MetalState = { ox: 4, d: 5, ve: 17, unpaired: 1, spin: 'low', why: 't₂g 上缺一个电子，所以是单电子氧化剂' };
const ir3: MetalState = { ox: 3, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const R = lengths('Fe', 'Fe–C 1.92 Å', 'Ir', 'Ir–Cl 2.33 Å');
const P = lengths('Fe', 'Fe–C 1.94 Å', 'Ir', 'Ir–Cl 2.36 Å');
const done = { pFe: 0, rFe: 1, rIr: 0, pIr: 1 };

const rx: Reaction = {
  id: 'outer-cross',
  module: 'electron-transfer',
  equation: '[Fe(CN)₆]⁴⁻ + [IrCl₆]²⁻ → [Fe(CN)₆]³⁻ + [IrCl₆]³⁻',
  netCharge: -6,
  view: { target: [0, 0, 0], dir: [0.12, 0.25, 1], dist: 17 },
  atoms: [{ id: 'Fe', el: 'Fe' }, { id: 'Ir', el: 'Ir' }, ...CS.map((id) => ({ id, el: 'C' })), ...NS.map((id) => ({ id, el: 'N' })), ...LS.map((id) => ({ id, el: 'Cl' }))],
  bonds: [
    ...CS.flatMap((a, i) => [{ a: 'Fe', b: a, o: 1, dative: a }, { a, b: NS[i], o: 3 }]), ...LS.map((a) => ({ a: 'Ir', b: a, o: 1, dative: a })),
  ],
  lps: [
    ...NS.map((a, i) => ({ id: `l${a}`, atom: a, away: CS[i] }) as LpDef),
    ...LS.flatMap((a) => Object.entries(halSpec(a, 'Ir', 80)).map(([k, m]) => ({ id: `k${k}`, atom: a, ...m }) as LpDef)),
    // the t2g orbital that takes part: a pair on Fe(II), one electron on Ir(IV); afterwards the other way round
    { id: 'pFe', atom: 'Fe', toward: 'Ir' }, { id: 'rFe', atom: 'Fe', toward: 'Ir', e: 1, on: 0 },
    { id: 'rIr', atom: 'Ir', toward: 'Fe', e: 1 }, { id: 'pIr', atom: 'Ir', toward: 'Fe', on: 0 },
  ],
  spectators: [...CS, ...NS, ...LS],
  simplified: '溶剂水和溶液中的阳离子（例如 K⁺）没有画出。黑点只表示参与转移的那个 t₂g 轨道里的电子，全部 d 电子见“金属与 d 轨道”图。',
  fields: [
    { metal: 'Fe', z: 'C1', x: 'C2', ligands: CS.map((a) => ({ a, s: 1.3, p: -0.15, r0: 1.94 })) },
    { metal: 'Ir', z: 'L1', x: 'L2', ligands: LS.map((a) => ({ a, s: 1.25, p: 0.15, r0: 2.36 })) },
  ],
  orbitals: [{ id: 't2', lobes: [...dz2('Fe', X, 1, 1.6, 0.85), ...dz2('Ir', MX, 1, 1.75, 0.95)] }],
  arrows: [{ id: 'et', from: { lp: 'pFe' }, to: { atom: 'Ir' }, half: true, side: [0, 1, 0], bend: 0.8 }],
  keyframes: [
    {
      title: '反应物：[Fe(CN)₆]⁴⁻ 与 [IrCl₆]²⁻', ep: 0, pos: F[0], q: { ...minus, Fe: '2+', Ir: '4+' }, radicals: ['Ir'], metals: { Fe: fe2, Ir: ir4 }, notes: R,
      text: 'Fe(II) 是低自旋 d⁶，t₂g 全满；Ir(IV) 是低自旋 d⁵，t₂g 缺一个电子。两个配合物都很惰性，配体换得极慢，而电子转移快得多，所以只能是外层机理：反应时没有任何键断开。',
    },
    {
      title: '相遇：配位层互相接触', ep: 0.3, pos: F[1], q: { ...minus, Fe: '2+', Ir: '4+' }, radicals: ['Ir'], metals: { Fe: fe2, Ir: ir4 }, arrows: ['et'], orbs: ['t2'], notes: R,
      text: '两个都是负离子，靠近时互相排斥；溶液里的阳离子夹在中间，可以减小排斥。',
      orb: 'Fe 填满的 t₂g 轨道与 Ir 半满的 t₂g 轨道同相，有微弱的重叠。CN⁻ 的 π* 轨道还能把 Fe 的 t₂g 电子带到配合物外缘的 N 上，使重叠变大。',
    },
    {
      title: '过渡态：电子转移', ts: true, ep: 0.45, pos: F[2], q: { ...minus, Fe: 'δ+', Ir: 'δ+' }, arrows: ['et'], orbs: ['t2'], lp: { pFe: 0.5, rFe: 0.5, rIr: 0.5, pIr: 0.5 }, notes: lengths('Fe', 'Fe–C 约 1.93 Å', 'Ir', 'Ir–Cl 约 2.35 Å'),
      text: '电子转移前，键长和周围的溶剂要先调整到两边能量相等。得失的都是 t₂g 电子，键长只需改变约 0.02–0.03 Å，几乎不费力；主要的能量用在溶剂的重新取向上。', orb: '两个 t₂g 轨道能量相等时，电子从 Fe 到 Ir。',
    },
    {
      title: '电子已经转移', ep: 0.68, pos: F[3], q: { ...minus, Fe: '3+', Ir: '3+' }, radicals: ['Fe'], metals: { Fe: fe3, Ir: ir3 }, lp: done, notes: P,
      text: 'Ir(III) 是低自旋 d⁶，t₂g 全满。Fe(III) 的 t₂g 缺一个电子，Fe–C 键反而略长：给 CN⁻ 的反馈 π 电子少了，抵消了电荷升高的影响。',
    },
    {
      title: '产物：[Fe(CN)₆]³⁻ 与 [IrCl₆]³⁻', ep: 1, pos: F[4], q: { ...minus, Fe: '3+', Ir: '3+' }, radicals: ['Fe'], metals: { Fe: fe3, Ir: ir3 }, lp: done, notes: P,
      text: '六个 CN⁻ 仍在 Fe 上，六个 Cl⁻ 仍在 Ir 上，只有一个电子换了地方。与自交换不同，这个反应有推动力：[IrCl₆]²⁻ 的氧化性比 [Fe(CN)₆]³⁻ 强，产物能量更低。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.6, type: 'R', label: 'Fe(II) + Ir(IV)' }, { id: 'TS', x: 0.45, E: 0.76, type: 'TS', label: '电子转移‡' }, { id: 'P', x: 1, E: 0.2, type: 'P', label: 'Fe(III) + Ir(III)' }] },
  factors: [
    {
      id: 'dg', label: '推动力（两个电对的电势差）',
      options: [
        { label: '大：[IrCl₆]²⁻ 作氧化剂', text: '产物比反应物稳定得多，过渡态随之降低，出现得也更早。' },
        { label: '零：与自身交换', dE: { TS: 0.08, P: 0.4 }, jump: 'outer-self-exchange', text: '[Fe(CN)₆]⁴⁻ 与 [Fe(CN)₆]³⁻ 之间的自交换没有推动力，能垒更高、更慢。' },
      ],
    },
    {
      id: 'mc', label: '两个反应物各自的自交换',
      options: [
        { label: '都快', text: 'Marcus 交叉关系：k₁₂ ≈ (k₁₁k₂₂K₁₂f)^½。两边的自交换都快，平衡常数又大，交叉反应就快。知道两个自交换速率和平衡常数，就能估算交叉反应的速率；与实测接近，是外层机理的重要证据。' },
        { label: '有一边很慢：[Co(NH₃)₆]³⁺ 作氧化剂', dE: { TS: 0.18, P: 0.22 }, jump: 'cobalt-ammine-exchange', text: 'Co(III)/Co(II) 的键长变化大，自交换极慢，它参加的外层反应也都慢。' },
      ],
    },
    {
      id: 'salt', label: '溶液中的阳离子',
      options: [
        { label: '很少', text: '两个负离子互相排斥，相遇的机会小。' },
        { label: '加入 K⁺', dE: { TS: -0.05 }, text: 'K⁺ 与负离子结成离子对，减小排斥，反应加快。所以比较速率时要固定离子强度。' },
      ],
    },
  ],
  caveats: [
    '图中左边的黑点是一对电子：转移的是 Fe 的 t₂g 轨道中已经成对的两个电子之一，剩下的一个成为未成对电子。',
    '过渡态中 Fe、Ir 的 δ+ 只表示氧化态正在改变。两个八面体面对面、Fe–Ir 约 6.3 Å，是示意的排列。',
    'Marcus 交叉关系中的 f 是与推动力有关的修正，推动力不太大时接近 1。交叉关系没有计入两个离子电荷不同带来的差别。',
    '键长取典型值（待核实），能量图、d 轨道能级和轨道形状都是定性示意。',
  ],
};
export default rx;
