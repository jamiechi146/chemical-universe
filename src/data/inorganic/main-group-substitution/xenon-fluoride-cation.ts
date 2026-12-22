import type { LpMode, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, basis, vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { lp3 } from '../../organic/helpers.ts';
import type { Pos } from '../helpers.ts';

/*
 * XeF2 + SbF5 → [XeF]+[SbF6]−. Xe at the origin, F1 on −x, F2 on +x; Sb binds to F2 at an angle (Xe–F–Sb about 145°).
 * SbF5: local axis v = direction from Sb to F2 (its vacant side); Fe opposite, four F around, folded back as F2 arrives.
 * Lengths (Å): Xe–F 1.98 (XeF2), 1.84 (XeF+), contact 2.35; Sb–F 1.85–1.95.
 */
const EQ = ['Fa', 'Fb', 'Fc', 'Fd'];
const U: Vec3 = vnorm([0.82, -0.57, 0]);
function frame(f1: number, f2: number, sb: number, lean: number, r: number): Pos {
  const F2: Vec3 = [f2, 0, 0];
  const Sb = vfrom(F2, U, sb);
  const [v, a, b] = basis(vmul(U, -1), [0, 1, 0]);
  const s = Math.sin(lean * D2R);
  const c = Math.cos(lean * D2R);
  const mix = (d: Vec3, k: number): Vec3 => vadd(vmul(v, s), vmul(d, k * c));
  const p: Pos = { Xe: [0, 0, 0], F1: [-f1, 0, 0], F2, Sb, Fe: vfrom(Sb, vmul(v, -1), r) };
  [a, mix(b, 1), vmul(a, -1), mix(b, -1)].forEach((d, i) => (p[EQ[i]] = vfrom(Sb, d, r)));
  return p;
}
const F = [frame(1.98, 1.98, 3.3, 30, 1.85), frame(1.92, 2.12, 2.35, 14, 1.87), frame(1.84, 2.4, 1.93, 1, 1.87)];
const xe = (id: string, ang: number): Record<string, LpMode> => Object.fromEntries([0, 120, 240].map((az, i) => [`x${i}`, { away: id, ang, az, hint: [0, 1, 0] as Vec3 }]));
const FS = ['Fe', ...EQ];

const rx: Reaction = {
  id: 'xenon-fluoride-cation',
  module: 'main-group-substitution',
  equation: 'XeF₂ + SbF₅ → [XeF]⁺[SbF₆]⁻',
  netCharge: 0,
  view: { target: [1.6, -0.6, 0], dir: [0.15, 0.3, 1], dist: 12 },
  atoms: [{ id: 'Xe', el: 'Xe' }, { id: 'F1', el: 'F' }, { id: 'F2', el: 'F' }, { id: 'Sb', el: 'Sb' }, ...FS.map((id) => ({ id, el: 'F', lab: 'F' }))],
  bonds: [{ a: 'Xe', b: 'F1', o: 1 }, { a: 'Xe', b: 'F2', o: 1 }, { a: 'Sb', b: 'F2', o: 0 }, ...FS.map((f) => ({ a: 'Sb', b: f, o: 1 }))],
  lps: [
    ...[0, 120, 240].map((az, i) => ({ id: `x${i}`, atom: 'Xe', away: 'F1', ang: 90, az, hint: [0, 1, 0] as Vec3 })), ...lp3('F1', 'Xe', [0, 1, 0]),
    { id: 'f1', atom: 'F2', toward: 'Sb' }, { id: 'f2', atom: 'F2', tet: ['Xe', 'Sb'], k: 0 }, { id: 'f3', atom: 'F2', tet: ['Xe', 'Sb'], k: 1 }, { id: 'f4', atom: 'F2', toward: 'Xe', on: 0 },
    ...FS.flatMap((f) => lp3(f, 'Sb')),
  ],
  spectators: FS,
  special: [{ kind: '3c4e', atoms: ['F1', 'Xe', 'F2'] }],
  simplified: '按单个 SbF₅ 画。SbF₅ 过量时，阴离子主要是 [Sb₂F₁₁]⁻，得到 [XeF]⁺[Sb₂F₁₁]⁻。',
  orbitals: [
    {
      id: 'nb', lobes: [
        { at: 'F1', dir: [-1, 0, 0], len: 1.05, w: 0.8, ph: 1 }, { at: 'F1', dir: [1, 0, 0], len: 0.7, w: 0.6, ph: -1 },
        { at: 'F2', toward: 'Sb', len: 1.2, w: 0.8, ph: 1 }, { at: 'F2', away: 'Sb', len: 0.7, w: 0.6, ph: -1 },
        { at: 'Sb', toward: 'F2', len: 1.35, w: 1.0, ph: 1 }, { at: 'Sb', away: 'F2', len: 0.8, w: 0.65, ph: -1 },
      ],
    },
  ],
  arrows: [
    { id: 'co', from: { lp: 'f1' }, to: { atom: 'Sb' }, side: [0.5, 1, 0], bend: 0.8 },
    { id: 'br', from: { bond: ['Xe', 'F2'] }, to: { atom: 'F2' }, side: [0, 1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：直线形的 XeF₂ 与 SbF₅', ep: 0, pos: F[0], q: { Xe: 'δ+', F1: 'δ−', F2: 'δ−' }, arrows: ['co', 'br'], orbs: ['nb'],
      text: 'XeF₂ 是直线形。F–Xe–F 是三中心四电子键（紫色）：两条键共用两对电子，其中一对基本上属于两个 F，所以键较弱，F 带较多负电荷。Xe 的三对孤对电子在赤道面上。',
      orb: '三中心四电子键的非键轨道（HOMO 之一）集中在两个 F 上，与 SbF₅ 的空轨道（主要是 Sb–F 的 σ*）同相重叠。',
    },
    {
      title: '过渡态：F⁻ 从 Xe 移向 Sb', ts: true, ep: 0.45, pos: F[1], q: { Xe: 'δ+', Sb: 'δ−' }, arrows: ['co', 'br'], orbs: ['nb'], bonds: { 'Xe-F2': 0.5, 'Sb-F2': 0.5 }, lp: { f1: 0.5, f4: 0.5 }, lpSpec: xe('F1', 90),
      text: 'F 架在 Xe 和 Sb 之间。它靠近 Sb 的同时离开 Xe，另一条 Xe–F 键随之变短。', orb: 'SbF₅ 是极强的 Lewis 酸，拉走 F 的一对电子。',
    },
    {
      title: '产物：[XeF]⁺ 与 [SbF₆]⁻', ep: 1, pos: F[2], q: { Xe: '+', Sb: '−' }, bonds: { 'Xe-F2': 0, 'Sb-F2': 1 }, lp: { f1: 0, f4: 1 },
      notes: [{ id: 'ct', at: 'F2', off: [-1.25, -0.95, 0], text: 'Xe⋯F 接触' }],
      text: '三中心四电子键变成普通的两中心单键，剩下的 Xe–F 键更短、更强。[XeF]⁺ 在晶体中并不单独存在，总有一个阴离子的 F 靠近 Xe，图中用“Xe⋯F 接触”标出。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.6, type: 'R', label: 'XeF₂ + SbF₅' }, { id: 'TS', x: 0.45, E: 0.68, type: 'TS', label: '‡' }, { id: 'P', x: 1, E: 0.18, type: 'P', label: '[XeF]⁺[SbF₆]⁻' }] },
  factors: [
    {
      id: 'la', label: 'Lewis 酸的强弱',
      options: [
        { label: 'SbF₅', text: '极强的 Lewis 酸，能把 F⁻ 完全拉走。' },
        { label: 'BF₃', dE: { TS: 0.12, P: 0.45 }, text: '酸性不够强，拉不走 XeF₂ 的 F⁻（待核实）。' },
      ],
    },
    {
      id: 'don', label: 'F⁻ 的给体',
      options: [
        { label: 'XeF₂', text: '失去 F⁻ 后得到稳定的 [XeF]⁺，是氙的氟化物里最好的 F⁻ 给体之一。' },
        { label: 'XeF₄', dE: { TS: 0.08, P: 0.22 }, text: 'Xe(IV) 更缺电子，把 F 抓得更紧，给出 F⁻ 比 XeF₂ 难。' },
        { label: 'HF（对照）', dE: { P: 0.1 }, jump: 'superacid', text: '同样的 SbF₅ 与 HF 作用，F 被拉走，H⁺ 变得极活泼，得到超强酸。' },
      ],
    },
  ],
  caveats: [
    '过渡态的几何是示意；两种分子一接触就反应，能垒很低。',
    '“三中心四电子键”是不用 d 轨道的说法；早期教材写成 Xe 的 sp³d 杂化。',
    'Xe–F 与接触距离取文献中的典型值（待核实），能量图为定性示意。',
  ],
};
export default rx;
