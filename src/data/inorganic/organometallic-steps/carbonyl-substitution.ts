import type { AtomDef, BondDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { coneDir, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { d4, type Pos } from '../helpers.ts';

/*
 * Ni(CO)4 + PR3 → Ni(CO)3(PR3) + CO, dissociative (D). The axis is x: CO4 leaves towards +x, the phosphine (drawn as PH3)
 * enters from −x; the three other CO pass through the plane of Ni(CO)3.
 * Lengths (Å): Ni–C 1.84 (1.79 in Ni(CO)3), C–O 1.14, Ni–P 2.22, P–H 1.42.
 */
const O: Vec3 = [0, 0, 0];
const X: Vec3 = [1, 0, 0];
const MX: Vec3 = [-1, 0, 0];
const Y: Vec3 = [0, 1, 0];
/** th: angle between +x and the three remaining CO; r4: Ni–C of the leaving CO (or its place when free); p: Ni–P */
function f(th: number, r: number, c4: number | Vec3, p: number | Vec3): Pos {
  const o: Pos = { Ni: O };
  [90, 210, 330].forEach((az, i) => {
    const d = coneDir(X, [0, 0, 1], th, az);
    o[`C${i + 1}`] = vmul(d, r);
    o[`O${i + 1}`] = vmul(d, r + 1.14);
  });
  const C: Vec3 = typeof c4 === 'number' ? [c4, 0, 0] : c4;
  o.C4 = C;
  o.O4 = vfrom(C, C, 1.14);
  const P: Vec3 = typeof p === 'number' ? [-p, 0, 0] : p;
  o.P = P;
  [30, 150, 270].forEach((az, i) => (o['P' + 'abc'[i]] = vfrom(P, coneDir(vnorm(P), [0, 0, 1], 62, az), 1.42)));
  return o;
}
const F = [
  f(109.47, 1.84, 1.84, [-4.7, 0.9, 0]),
  f(99, 1.81, 2.65, [-4.6, 0.7, 0]),
  f(90, 1.79, [4.4, 0.8, 0], [-4.3, 0.4, 0]),
  f(82, 1.8, [4.5, 1.0, 0], 2.9),
  f(70.5, 1.81, [4.6, 1.2, 0], 2.22),
];
const N4 = [1, 2, 3, 4];
const atoms: AtomDef[] = [{ id: 'Ni', el: 'Ni' }, ...N4.flatMap((k) => [{ id: `C${k}`, el: 'C' }, { id: `O${k}`, el: 'O' }]), { id: 'P', el: 'P' }, ...['a', 'b', 'c'].map((s) => ({ id: 'P' + s, el: 'H' }))];
const bonds: BondDef[] = [
  ...N4.map((k) => ({ a: 'Ni', b: `C${k}`, o: 1, dative: `C${k}` })), ...N4.map((k) => ({ a: `C${k}`, b: `O${k}`, o: 3 })), { a: 'Ni', b: 'P', o: 0, dative: 'P' }, ...['a', 'b', 'c'].map((s) => ({ a: 'P', b: 'P' + s, o: 1 })),
];
const lps: LpDef[] = [{ id: 'c4', atom: 'C4', toward: 'Ni', on: 0 }, { id: 'p', atom: 'P', toward: 'Ni' }, ...N4.map((k) => ({ id: `o${k}`, atom: `O${k}`, away: `C${k}` }))];
const q = Object.fromEntries(N4.flatMap((k) => [[`C${k}`, '−'], [`O${k}`, '+']]));
const e18: MetalState = { ox: 0, d: 10, ve: 18, unpaired: 0 };
const e16: MetalState = { ox: 0, d: 10, ve: 16, unpaired: 0, why: '失去一个 CO，也就少了一对电子，Ni 空出一个轨道' };

const rx: Reaction = {
  id: 'carbonyl-substitution',
  module: 'organometallic-steps',
  equation: 'Ni(CO)₄ + PPh₃ → Ni(CO)₃(PPh₃) + CO',
  netCharge: 0,
  view: { target: [0, 0.2, 0], dir: [0.45, 0.15, 1], dist: 14 },
  atoms, bonds, lps,
  simplified: 'PPh₃ 的三个苯基都画成 H。',
  truncated: { P: '三个苯基' },
  orbitals: [
    {
      id: 'back', nodes: [{ between: ['C4', 'O4'], r: 0.6 }],
      lobes: [
        ...d4('Ni', vnorm([1, 1, 0]), vnorm([1, -1, 0]), 1, 1.25, 0.65),
        { at: 'C4', dir: Y, len: 1.0, w: 0.7, ph: 1 }, { at: 'C4', dir: [0, -1, 0], len: 1.0, w: 0.7, ph: -1 }, { at: 'O4', dir: Y, len: 0.72, w: 0.52, ph: -1 }, { at: 'O4', dir: [0, -1, 0], len: 0.72, w: 0.52, ph: 1 },
      ],
    },
    { id: 'out', lobes: [{ at: 'C4', toward: 'Ni', len: 1.4, w: 0.9, ph: 1 }, { at: 'Ni', dir: X, len: 0.9, w: 0.7, ph: 1 }] },
    { id: 'in', lobes: [{ at: 'P', toward: 'Ni', len: 1.5, w: 1.0, ph: 1 }, { at: 'Ni', dir: MX, len: 1.45, w: 0.95, ph: 1 }, { at: 'Ni', dir: X, len: 1.45, w: 0.95, ph: -1 }] },
  ],
  arrows: [
    { id: 'l', from: { bond: ['Ni', 'C4'] }, to: { atom: 'C4' }, side: [0, -1, 0] },
    { id: 'a', from: { lp: 'p' }, to: { atom: 'Ni' }, side: Y },
  ],
  keyframes: [
    {
      title: '反应物：Ni(CO)₄ 与膦', ep: 0, pos: F[0], q, metals: { Ni: e18 }, arrows: ['l'], orbs: ['back'],
      text: 'Ni(CO)₄ 是四面体，Ni(0) 是 d¹⁰，正好 18 电子。没有能量低的空轨道留给膦，所以膦在旁边等着，不能直接加上去。',
      orb: 'Ni 的满 d 轨道把电子反馈给 CO 的 π*，两者同相重叠，这是 Ni–C 键的一部分。Ni 上的反馈要由四个 CO 分享，每根 Ni–C 键都不算强。',
    },
    {
      title: '过渡态 1：Ni–C 键断开（决速步）', ts: true, ep: 0.28, pos: F[1], q, arrows: ['l'], orbs: ['out'], bonds: { 'Ni-C4': 0.5 }, lp: { c4: 0.5 },
      text: '一个 CO 带着碳上的孤对电子离开，其余三个 CO 向平面展开。膦没有参加，所以速率只与 Ni(CO)₄ 的浓度有关。',
      orb: 'Ni–C 键的电子对收回到 C 上。重叠越来越小，能量因此升高。',
    },
    {
      title: '中间体：Ni(CO)₃ 与 CO', ep: 0.54, pos: F[2], q, metals: { Ni: e16 }, arrows: ['a'], orbs: ['in'], bonds: { 'Ni-C4': 0 }, lp: { c4: 1 },
      text: 'Ni(CO)₃ 是平面三角形，只有 16 电子，寿命很短。它可以重新结合 CO，也可以结合膦。平面的两侧完全等同，膦从哪一侧来都一样。',
      orb: 'Ni 有一个空的 4p 轨道，垂直于平面，两瓣相位相反。膦的孤对电子与朝向它的一瓣同相重叠。',
    },
    {
      title: '过渡态 2：膦结合到 Ni 上', ts: true, ep: 0.72, pos: F[3], q, arrows: ['a'], orbs: ['in'], bonds: { 'Ni-P': 0.5 }, lp: { p: 0.5 },
      text: '几乎每次靠近都能成功，能垒很低。三个 CO 向另一侧弯，重新变成伞形。', orb: 'P 的孤对电子进入 Ni 的空轨道，形成 Ni–P 键。',
    },
    {
      title: '产物：Ni(CO)₃(PR₃)', ep: 1, pos: F[4], q, metals: { Ni: e18 }, bonds: { 'Ni-P': 1 }, lp: { p: 0 },
      text: 'Ni 又回到四面体和 18 电子，氧化态始终是 0。膦给电子比 CO 强，接受反馈比 CO 弱，留下的三个 CO 得到更多反馈，与 Ni 结合得更紧，所以继续取代会越来越难。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.4, type: 'R', label: 'Ni(CO)₄ + PR₃' }, { id: 'TS1', x: 0.28, E: 0.9, type: 'TS', label: 'CO 离开‡' }, { id: 'I', x: 0.54, E: 0.72, type: 'I', label: 'Ni(CO)₃' },
      { id: 'TS2', x: 0.72, E: 0.78, type: 'TS', label: '膦进入‡' }, { id: 'P', x: 1, E: 0.24, type: 'P', label: '产物 + CO' },
    ],
  },
  factors: [
    {
      id: 'e', label: '金属的价电子数',
      options: [
        { label: '18 电子（本反应）', text: '先加膦会得到 20 电子的物种，很不利；先失去 CO 只需经过 16 电子的中间体，能量更低。因此走解离机理，相当于有机化学中的 SN1。' },
        { label: '17 电子', dE: { TS1: -0.28, I: -0.16, TS2: -0.2 }, jump: 'seventeen-electron', text: '例如 V(CO)₆。膦可以先加上去，走缔合机理，快得多。图中降低的能垒只表示“更快”，这时的机理与动画不同。' },
      ],
    },
    {
      id: 'co', label: '游离的 CO',
      options: [
        { label: '很少', text: '中间体几乎都被膦捕获，速率 = k₁[Ni(CO)₄]，与膦的浓度无关，换用别的膦也差不多快。' },
        { label: '大量通入', dE: { TS2: 0.1, P: 0.08 }, text: 'CO 与膦争夺 Ni(CO)₃，反应变慢，这时增加膦的浓度才会加快反应。' },
      ],
    },
    {
      id: 'pr', label: '膦的大小',
      options: [
        { label: 'PPh₃（锥角 145°）', text: '三个 CO 都很小，PPh₃ 放得下。' },
        { label: 'P(t-Bu)₃（锥角 182°）', dE: { TS2: 0.03, P: 0.14 }, text: '取代基伸向 CO，产物拥挤，Ni–P 键较弱，也更容易再断开。决速步中没有膦，第一步的能垒不受影响。' },
      ],
    },
  ],
  caveats: [
    '教材把 Ni(CO)₄ 当作解离机理的典型例子。对 Mo(CO)₆ 等较大的金属，遇到亲核性强的膦时，速率式中还有一项与膦的浓度有关，说明缔合途径可以同时存在。',
    '溶剂分子可能短暂占据 Ni(CO)₃ 的空位，图中没有画出（待核实）。',
    'Ni(CO)₄ 剧毒，易挥发。实际工作中常用其他 Ni(0) 配合物代替。',
    '配位的 CO 中，C 标“−”、O 标“+”是 Lewis 结构的形式电荷。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
