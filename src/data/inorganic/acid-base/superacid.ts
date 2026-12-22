import type { Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vfrom, vnorm } from '../../../engine/geom.ts';
import { lp3 } from '../../organic/helpers.ts';
import { protonOrbs, type Pos } from '../helpers.ts';

/*
 * 2 HF + SbF5 → [SbF6]− + [H2F]+. Sb at the left; the first HF (F1–H1) binds to Sb along +x, the second (F2–H2) takes H1.
 * SbF5 opens from a trigonal bipyramid (drawn with the vacant side towards +x) to a square pyramid and then the octahedron.
 * Lengths (Å): Sb–F 1.85 → 1.88, H–F 0.92, H2F+ 0.96.
 */
const EQ = ['Fa', 'Fb', 'Fc', 'Fd'];
const U: Vec3 = vnorm([0.62, 0.78, 0]);
interface G { f1: number; lean: number; r: number; h: number; f2: number }
function frame(g: G): Pos {
  const p: Pos = { Sb: [0, 0, 0], Fe: [-g.r, 0, 0], F1: [g.f1, 0, 0] };
  // Fa/Fc (±y) stay axial, Fb/Fd (±z) fold back from the equatorial plane of the bipyramid
  const dir: Vec3[] = [[0, 1, 0], [Math.sin(g.lean * D2R), 0, Math.cos(g.lean * D2R)], [0, -1, 0], [Math.sin(g.lean * D2R), 0, -Math.cos(g.lean * D2R)]];
  EQ.forEach((k, i) => (p[k] = vfrom([0, 0, 0], dir[i], g.r)));
  p.H1 = vfrom(p.F1, U, g.h);
  p.F2 = vfrom(p.F1, U, g.f2);
  p.H2 = vfrom(p.F2, vnorm([0.75, -0.35, 0.56]), 0.94);
  return p;
}
const F: Pos[] = [
  frame({ f1: 3.3, lean: 30, r: 1.85, h: 0.93, f2: 2.7 }),
  frame({ f1: 2.6, lean: 18, r: 1.86, h: 0.94, f2: 2.6 }),
  frame({ f1: 2.1, lean: 5, r: 1.87, h: 1.0, f2: 2.42 }),
  frame({ f1: 1.99, lean: 2, r: 1.88, h: 1.16, f2: 2.3 }),
  frame({ f1: 1.89, lean: 0, r: 1.88, h: 1.75, f2: 2.71 }),
];
const FS = ['Fe', ...EQ];

const rx: Reaction = {
  id: 'superacid',
  module: 'acid-base',
  equation: '2HF + SbF₅ → [H₂F]⁺ + [SbF₆]⁻（液态 HF 中）',
  netCharge: 0,
  view: { target: [1, 0.5, 0], dir: [0.2, 0.3, 1], dist: 11 },
  atoms: [{ id: 'Sb', el: 'Sb' }, ...FS.map((id) => ({ id, el: 'F' })), { id: 'F1', el: 'F' }, { id: 'H1', el: 'H' }, { id: 'F2', el: 'F' }, { id: 'H2', el: 'H' }],
  bonds: [...FS.map((f) => ({ a: 'Sb', b: f, o: 1 })), { a: 'Sb', b: 'F1', o: 0 }, { a: 'F1', b: 'H1', o: 1 }, { a: 'F2', b: 'H1', o: 0 }, { a: 'F2', b: 'H2', o: 1 }],
  lps: [
    ...FS.flatMap((f) => lp3(f, 'Sb')),
    { id: 'p1', atom: 'F1', toward: 'Sb' }, { id: 'p2', atom: 'F1', tet: ['Sb', 'H1'], k: 0 }, { id: 'p3', atom: 'F1', tet: ['Sb', 'H1'], k: 1 }, { id: 'p4', atom: 'F1', toward: 'H1', on: 0 },
    { id: 's1', atom: 'F2', toward: 'H1' }, { id: 's2', atom: 'F2', tet: ['H1', 'H2'], k: 0 }, { id: 's3', atom: 'F2', tet: ['H1', 'H2'], k: 1 },
  ],
  spectators: FS,
  simplified: '按单个 SbF₅ 画。实际上液态 SbF₅ 靠 F 桥相连；SbF₅ 过量时，阴离子主要是 [Sb₂F₁₁]⁻（Miessler 写作 2HF + 2SbF₅ ⇌ H₂F⁺ + Sb₂F₁₁⁻）。H₂F⁺ 还与更多 HF 以氢键相连，这里也没有画。',
  orbitals: [
    { id: 'la', lobes: [{ at: 'F1', toward: 'Sb', len: 1.2, w: 0.85, ph: 1 }, { at: 'Sb', dir: [1, 0, 0], len: 1.35, w: 1.0, ph: 1 }, { at: 'Sb', dir: [-1, 0, 0], len: 0.9, w: 0.7, ph: -1 }] },
    { id: 'pt', lobes: protonOrbs('F1', 'H1', 'F2', 0.85), nodes: [{ between: ['F1', 'H1'], r: 0.5 }] },
  ],
  arrows: [
    { id: 'co', from: { lp: 'p1' }, to: { atom: 'Sb' }, side: [0, -1, 0], bend: 0.8 },
    { id: 'pt1', from: { lp: 's1' }, to: { atom: 'H1' }, side: [-0.78, 0.62, 0] },
    { id: 'pt2', from: { bond: ['F1', 'H1'] }, to: { atom: 'F1' }, side: [-0.78, 0.62, 0] },
  ],
  keyframes: [
    {
      title: '反应物：SbF₅ 与两个 HF', ep: 0, pos: F[0], arrows: ['co'], orbs: ['la'],
      text: 'HF 本身酸性不强：H–F 键很强，F⁻ 也不够稳定。SbF₅ 是极强的 Lewis 酸：Sb 半径大、带高的部分正电荷，还能再接一个 F。',
      orb: 'HF 的孤对电子与 Sb 上空的、朝外的 σ 型轨道（主要是 Sb–F 的 σ* 组合）同相重叠。',
    },
    {
      title: '过渡态 1：HF 配位到 Sb', ts: true, ep: 0.15, pos: F[1], q: { F1: 'δ+', Sb: 'δ−' }, arrows: ['co'], orbs: ['la'],
      bonds: { 'Sb-F1': 0.45 }, lp: { p1: 0.55 },
      text: '其他的 F 向后让开，Sb 从五配位变成六配位。', orb: '电子从 F 流向 Sb。',
    },
    {
      title: '加合物 F₅Sb–FH', ep: 0.4, pos: F[2], q: { F1: '+', Sb: '−' }, arrows: ['pt1', 'pt2'], orbs: ['pt'],
      bonds: { 'Sb-F1': 1 }, lp: { p1: 0 },
      text: '配位以后，F 的电子被 Sb 拉走，H 变得极其缺电子，酸性大大增强。',
      orb: '第二个 HF 的孤对电子与 F–H 的 σ* 重叠，准备接走质子。',
    },
    {
      title: '过渡态 2：质子转移', ts: true, ep: 0.65, pos: F[3], q: { F1: 'δ+', F2: 'δ+', Sb: '−' }, arrows: ['pt1', 'pt2'], orbs: ['pt'],
      bonds: { 'F1-H1': 0.5, 'F2-H1': 0.5 }, lp: { p4: 0.5, s1: 0.5 },
      text: '质子移到第二个 HF 上。HF 是很弱的碱，只有极强的酸才能使它质子化。', orb: 'F–H 的电子对留给 [SbF₆]⁻。',
    },
    {
      title: '产物：[SbF₆]⁻ 与 [H₂F]⁺', ep: 1, pos: F[4], q: { F2: '+', Sb: '−' },
      bonds: { 'F1-H1': 0, 'F2-H1': 1 }, lp: { p4: 1, s1: 0 },
      text: '[SbF₆]⁻ 是正八面体，负电荷分散在六个 F 上，几乎没有碱性，不会把质子夺回来。溶液中的 [H₂F]⁺ 因此是极强的酸，能使烃类质子化。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: 'SbF₅ + 2HF' },
      { id: 'TS1', x: 0.15, E: 0.68, type: 'TS', label: '配位‡' },
      { id: 'I', x: 0.4, E: 0.32, type: 'I', label: 'F₅Sb–FH' },
      { id: 'TS2', x: 0.65, E: 0.42, type: 'TS', label: '质子转移‡' },
      { id: 'P', x: 1, E: 0.2, type: 'P', label: 'H₂F⁺ + SbF₆⁻' },
    ],
  },
  factors: [
    {
      id: 'la', label: '是否加入 Lewis 酸',
      options: [
        { label: 'SbF₅', text: '酸度函数 H₀ 可达 −21 到 −28（随 SbF₅ 的量变化；Miessler 表 6.3）。' },
        { label: '不加（纯 HF）', dE: { I: 0.35, TS2: 0.4, P: 0.65 }, text: 'H₀ 约 −11。HF 自身电离时生成的 F⁻ 会把质子夺回来，酸性低得多。' },
      ],
    },
    {
      id: 'base', label: '由谁接受质子',
      options: [
        { label: 'HF', text: '碱性很弱，但在这种溶液里仍被质子化。' },
        { label: '微量的 H₂O', dE: { TS2: -0.04, P: -0.15 }, text: '在超强酸里，水是强碱，会全部变成 H₃O⁺。所以这种溶液里没有游离的水分子。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：溶液中各种阴离子（[SbF₆]⁻、[Sb₂F₁₁]⁻ 等）的比例随 SbF₅ 的浓度变化，不同测量的结果不完全一致（待核实）。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
