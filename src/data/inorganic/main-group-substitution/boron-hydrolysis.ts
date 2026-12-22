import type { Reaction, Vec3 } from '../../../engine/types.ts';
import { vlerp, vmul, vnorm } from '../../../engine/geom.ts';
import { lp3 } from '../../organic/helpers.ts';
import { attack, attackAtoms, attackBonds, attackLps, crown, protonArrows, protonOrbs, type Pos } from '../helpers.ts';

/*
 * BCl3 + 2 H2O → Cl2B–OH + H3O+ + Cl− (first of three equal rounds). B at the origin, water along +x, the second water
 * (W) below takes the proton, Cl1 leaves upwards. After Cl1 has gone, O, Cl2 and Cl3 lie in one plane with B.
 * Lengths (Å): B–Cl 1.74 → 1.84 (four-coordinate), B–O 1.62 (adduct) → 1.36 (planar product).
 */
interface G { ox: number; h: number; w: number; th: number; r: number; c1: number; flat?: number }
function frame(g: G): Pos {
  const [u1, u2, u3] = crown(3, g.th, 0);
  const f = g.flat ?? 0;
  const s = Math.sqrt(3) / 2;
  return {
    B: [0, 0, 0], ...attack(g.ox, g.h, g.w), Cl1: vmul(vnorm(vlerp(u1, [0, 1, 0], f)), g.c1),
    Cl2: vmul(vnorm(vlerp(u2, [-0.5, 0, s], f)), g.r), Cl3: vmul(vnorm(vlerp(u3, [-0.5, 0, -s], f)), g.r),
  };
}
const F: Pos[] = [
  frame({ ox: 3.0, h: 0.97, w: 2.8, th: 90, r: 1.74, c1: 1.74 }),
  frame({ ox: 2.2, h: 0.98, w: 2.75, th: 97, r: 1.77, c1: 1.77 }),
  frame({ ox: 1.62, h: 1.01, w: 2.62, th: 106, r: 1.84, c1: 1.84 }),
  frame({ ox: 1.55, h: 1.21, w: 2.42, th: 107, r: 1.86, c1: 1.87 }),
  frame({ ox: 1.46, h: 1.68, w: 2.67, th: 109, r: 1.87, c1: 1.9 }),
  frame({ ox: 1.41, h: 1.75, w: 2.74, th: 109, r: 1.8, c1: 2.55, flat: 0.55 }),
  frame({ ox: 1.36, h: 1.85, w: 2.83, th: 109, r: 1.75, c1: 3.7, flat: 1 }),
];
const Y: Vec3 = [0, 1, 0];

const rx: Reaction = {
  id: 'boron-hydrolysis',
  module: 'main-group-substitution',
  equation: 'BCl₃ + 2H₂O → Cl₂B–OH + H₃O⁺ + Cl⁻（再重复两次，得到 B(OH)₃）',
  netCharge: 0,
  view: { target: [0.9, -0.1, 0], dir: [0.3, 0.25, 1], dist: 11.5 },
  atoms: [{ id: 'B', el: 'B' }, ...['Cl1', 'Cl2', 'Cl3'].map((id) => ({ id, el: 'Cl' })), ...attackAtoms],
  bonds: [...['Cl1', 'Cl2', 'Cl3'].map((c) => ({ a: 'B', b: c, o: 1 })), ...attackBonds('B')],
  lps: [...['Cl1', 'Cl2', 'Cl3'].flatMap((c) => lp3(c, 'B', [1, 0, 0])), { id: 'c1', atom: 'Cl1', toward: 'B', on: 0 }, ...attackLps('B')],
  orbitals: [
    {
      id: 'add',
      lobes: [
        { at: 'O', toward: 'B', len: 1.35, w: 0.9, ph: 1 },
        { at: 'B', dir: [1, 0, 0], len: 1.2, w: 0.9, ph: 1 }, { at: 'B', dir: [-1, 0, 0], len: 1.2, w: 0.9, ph: -1 },
      ],
    },
    { id: 'pt', lobes: protonOrbs('O', 'A', 'W', 0.85), nodes: [{ between: ['O', 'A'], r: 0.5 }] },
    {
      id: 'back',
      lobes: [
        { at: 'O', dir: Y, len: 1.0, w: 0.75, ph: 1 }, { at: 'O', dir: [0, -1, 0], len: 1.0, w: 0.75, ph: -1 },
        { at: 'B', dir: Y, len: 1.05, w: 0.8, ph: 1 }, { at: 'B', dir: [0, -1, 0], len: 1.05, w: 0.8, ph: -1 },
      ],
    },
  ],
  arrows: [
    { id: 'add', from: { lp: 'o1' }, to: { atom: 'B' }, side: Y, bend: 0.8 },
    ...protonArrows('O', 'A', 'W', 'W1', [1, 0.4, 0]),
    { id: 'lv', from: { bond: ['B', 'Cl1'] }, to: { atom: 'Cl1' }, side: [-1, 0, 0] },
  ],
  keyframes: [
    {
      title: '反应物：平面的 BCl₃ 与水', ep: 0, pos: F[0], q: { B: 'δ+' }, arrows: ['add'], orbs: ['add'], exceptions: { B: 'electron-deficient' },
      text: 'B 只有 6 个价电子，还有一个空的 2p 轨道垂直于分子平面。水用氧上的孤对电子从平面的上方或下方靠近。',
      orb: '水的孤对电子（HOMO）与 B 的空 2p 轨道（LUMO）同相重叠。空轨道能量低，又没有取代基挡在前面，所以进攻非常容易。',
    },
    {
      title: '过渡态 1：水加到 B 上', ts: true, ep: 0.1, pos: F[1], q: { O: 'δ+', B: 'δ−' }, arrows: ['add'], orbs: ['add'], bonds: { 'B-O': 0.4 }, lp: { o1: 0.6 },
      text: '不需要先断键，B 直接接受第四对电子，三个 B–Cl 键向后弯。', orb: '电子从 O 流向 B 的空轨道。',
    },
    {
      title: '加合物 Cl₃B–OH₂', ep: 0.28, pos: F[2], q: { B: '−', O: '+' }, arrows: ['WA', 'OA'], orbs: ['pt'], bonds: { 'B-O': 1 }, lp: { o1: 0 },
      text: 'B 变成四面体，满足八隅体。O 带正电荷，它的 O–H 酸性大大增强。', orb: '第二个水分子的孤对电子与 O–H 的 σ* 同相重叠，准备接走质子。',
    },
    {
      title: '过渡态 2：质子转移', ts: true, ep: 0.42, pos: F[3], q: { B: '−', O: 'δ+', W: 'δ+' }, arrows: ['WA', 'OA'], orbs: ['pt'], bonds: { 'O-A': 0.5, 'W-A': 0.5 }, lp: { o3: 0.5, W1: 0.5 },
      text: '另一个水分子作碱，拿走质子。', orb: 'O–H 的电子对留给 O。',
    },
    {
      title: '[Cl₃B–OH]⁻', ep: 0.58, pos: F[4], q: { B: '−', W: '+' }, arrows: ['lv'], orbs: ['back'], bonds: { 'O-A': 0, 'W-A': 1 }, lp: { o3: 1, W1: 0 },
      text: '整个硼物种带负电荷，Cl 可以带着一对电子离开了。', orb: 'O 的孤对电子与 B–Cl 键平行，能填进 Cl 离开后空出来的 B 轨道，帮助把 Cl⁻ 推走。',
    },
    {
      title: '过渡态 3：Cl⁻ 离开', ts: true, ep: 0.76, pos: F[5], q: { B: 'δ−', Cl1: 'δ−', W: '+' }, arrows: ['lv'], orbs: ['back'], bonds: { 'B-Cl1': 0.4 }, lp: { c1: 0.6 },
      text: 'B–Cl 键变长，B 重新变平。', orb: 'B 的 p 轨道重新空出来，O 的孤对电子立刻填进来。',
    },
    {
      title: '产物：Cl₂B–OH、H₃O⁺ 与 Cl⁻', ep: 1, pos: F[6], q: { Cl1: '−', W: '+' }, orbs: ['back'], bonds: { 'B-Cl1': 0 }, lp: { c1: 1 }, exceptions: { B: 'electron-deficient' },
      text: '一个 Cl 换成了 OH。B 又变回平面、缺电子，所以同样的三步可以再来两次，直到得到 B(OH)₃。B–O 键比 B–Cl 键强得多，这是反应的推动力。',
      orb: 'O 的孤对电子填入 B 的空 p 轨道，形成 π 作用，B–O 键因此又短又强。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.7, type: 'R', label: 'BCl₃ + H₂O' }, { id: 'TS1', x: 0.1, E: 0.76, type: 'TS', label: '加成‡' },
      { id: 'I1', x: 0.28, E: 0.48, type: 'I', label: 'Cl₃B–OH₂' }, { id: 'TS2', x: 0.42, E: 0.56, type: 'TS', label: '质子转移‡' },
      { id: 'I2', x: 0.58, E: 0.38, type: 'I', label: '[Cl₃BOH]⁻' }, { id: 'TS3', x: 0.76, E: 0.54, type: 'TS', label: '失 Cl⁻‡' },
      { id: 'P', x: 1, E: 0.12, type: 'P', label: 'Cl₂BOH' },
    ],
  },
  factors: [
    {
      id: 'x', label: '卤素',
      options: [
        { label: 'BCl₃', text: 'B–Cl 键弱于 B–O 键，Cl⁻ 又是好的离去基团，遇水剧烈反应，放出 HCl 白雾。' },
        { label: 'BF₃', dE: { I1: -0.08, TS3: 0.22, I2: -0.02, P: 0.32 }, text: 'B–F 键特别强，F⁻ 不易离开。反应大多停在加合物 F₃B·OH₂ 或只部分水解，溶液中有 [BF₄]⁻ 和 [BF₃OH]⁻。' },
      ],
    },
    {
      id: 'c', label: '中心原子',
      options: [
        { label: 'B（有空的 2p 轨道）', text: '亲核试剂有空轨道可进，先加成再离去。' },
        { label: 'C（CCl₄）', dE: { TS1: 0.24, I1: 0.45, TS2: 0.35, I2: 0.4, TS3: 0.24 }, jump: 'silicon-hydrolysis', text: 'C 已满八隅体，没有空的价层轨道，又被四个 Cl 包住，所以 CCl₄ 不与水反应。图中抬高的能量表示这条路走不通。' },
      ],
    },
  ],
  caveats: [
    '图中由另一个水分子接走质子，再失去 Cl⁻；在气相中，质子也可能直接交给离去的 Cl，一步放出 HCl。两种画法的产物相同。',
    '产物 B(OH)₃ 是弱酸：它不是给出质子，而是再接受一个 OH⁻，生成 [B(OH)₄]⁻。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
