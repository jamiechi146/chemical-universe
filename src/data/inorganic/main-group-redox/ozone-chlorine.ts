import type { CycleDef, LpDef, LpMode, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vfrom, vnorm } from '../../../engine/geom.ts';
import { halSpec, type Pos } from '../helpers.ts';

/*
 * Cl• + O3 → ClO• + O2;  ClO• + O → Cl• + O2 (net O3 + O → 2 O2).
 * Oa moves from ozone to Cl, then to the oxygen atom Od; Ob, Oc leave as the first O2.
 * Cl approaches Oa from outside the plane of ozone, as N does in ozone-no.
 * Lengths (Å): O–O 1.28 (O3), 1.21 (O2); Cl–O 1.57 (ClO).
 */
const U: Vec3 = vnorm([0.34, -0.94, 0]);
const a = 116.8 * D2R;
const V: Vec3 = [-Math.cos(a) * U[0], -Math.cos(a) * U[1], Math.sin(a)];
const W: Vec3 = vnorm([0.42, 0.91, 0]);
/* direction in which the first O2 drifts away, clear of the legend */
const AWAY: Vec3 = vnorm([-0.35, -0.94, 0]);
const f = (cl: number, oo: number, bc: number, d: number): Pos => {
  const Ob = vfrom([0, 0, 0], oo > 2 ? AWAY : U, oo);
  return { Cl: [cl, 0, 0], Oa: [0, 0, 0], Ob, Oc: vfrom(Ob, V, bc), Od: vfrom([0, 0, 0], W, d) };
};
const F: Pos[] = [f(-3.1, 1.28, 1.28, 3.3), f(-2.05, 1.4, 1.25, 3.3), f(-1.57, 2.6, 1.21, 3.0), f(-1.72, 2.7, 1.21, 1.85), f(-3.1, 2.8, 1.21, 1.21)];
const X: Vec3 = [1, 0, 0];
const Z: Vec3 = [0, 0, 1];
const pair = (id: string, from: string, hint: Vec3): Record<string, LpMode> => ({ [id + '1']: { away: from, ang: 60, az: 0, hint }, [id + '2']: { away: from, ang: 60, az: 180, hint } });
const lpd = (atom: string, m: Record<string, LpMode>): LpDef[] => Object.entries(m).map(([id, s]) => ({ id, atom, ...s }) as LpDef);
const piStar = (at: string, s: 1 | -1) => [{ at, dir: [-0.94, -0.34, 0] as Vec3, len: 1.05, w: 0.72, ph: s }, { at, dir: [0.94, 0.34, 0] as Vec3, len: 1.05, w: 0.72, ph: -s as 1 | -1 }];

const cycle: CycleDef = {
  title: '催化循环',
  nodes: [{ id: 'cl', label: 'Cl•', ox: 'Cl(0)', ep: 0 }, { id: 'clo', label: 'ClO•', ox: 'Cl(+2)', ep: 0.5 }],
  steps: ['+ O₃，放出 O₂', '+ O，放出 O₂'],
};

const rx: Reaction = {
  id: 'ozone-chlorine',
  module: 'main-group-redox',
  equation: 'Cl• + O₃ → ClO• + O₂；ClO• + O → Cl• + O₂（总：O₃ + O → 2O₂）',
  netCharge: 0,
  view: { target: [-0.5, 0.2, 0.3], dir: [0.4, 0.2, 1], dist: 11 },
  atoms: [{ id: 'Cl', el: 'Cl' }, { id: 'Oa', el: 'O' }, { id: 'Ob', el: 'O' }, { id: 'Oc', el: 'O' }, { id: 'Od', el: 'O' }],
  bonds: [{ a: 'Oa', b: 'Ob', o: 1 }, { a: 'Ob', b: 'Oc', o: 2 }, { a: 'Cl', b: 'Oa', o: 0 }, { a: 'Oa', b: 'Od', o: 0 }],
  lps: [
    ...lpd('Cl', halSpec('Cl', 'Oa', 90)), { id: 'r', atom: 'Cl', toward: 'Oa', e: 1 },
    { id: 'a1', atom: 'Oa', away: 'Ob', ang: 70.5, az: 60, hint: [-1, 0, 0] }, { id: 'a2', atom: 'Oa', away: 'Ob', ang: 70.5, az: 180, hint: [-1, 0, 0] }, { id: 'a3', atom: 'Oa', away: 'Ob', ang: 70.5, az: 300, hint: [-1, 0, 0] },
    { id: 'ar', atom: 'Oa', toward: 'Od', e: 1, on: 0 },
    { id: 'b1', atom: 'Ob', opp: ['Oa', 'Oc'] }, { id: 'b2', atom: 'Ob', toward: 'Oa', on: 0 }, ...lpd('Oc', pair('Oc', 'Ob', X)),
    { id: 'd1', atom: 'Od', toward: 'Oa', e: 1 }, { id: 'd2', atom: 'Od', dir: [0.91, -0.42, 0], e: 1 }, { id: 'd3', atom: 'Od', dir: Z }, { id: 'd4', atom: 'Od', away: 'Oa' },
  ],
  orbitals: [
    {
      id: 's1', nodes: [{ between: ['Oa', 'Ob'], r: 0.7 }, { between: ['Ob', 'Oc'], r: 0.7 }],
      lobes: [{ at: 'Cl', toward: 'Oa', len: 1.35, w: 0.9, ph: 1 }, { at: 'Cl', away: 'Oa', len: 1.35, w: 0.9, ph: -1 }, ...piStar('Oa', 1), ...piStar('Ob', -1), ...piStar('Oc', 1)],
    },
    {
      id: 's2',
      lobes: [{ at: 'Od', toward: 'Oa', len: 1.25, w: 0.8, ph: 1 }, { at: 'Od', away: 'Oa', len: 1.1, w: 0.7, ph: -1 }, { at: 'Oa', toward: 'Od', len: 1.25, w: 0.8, ph: 1 }, { at: 'Oa', away: 'Od', len: 1.0, w: 0.65, ph: -1 }],
    },
  ],
  arrows: [
    { id: 'h1', from: { lp: 'r' }, to: { bond: ['Cl', 'Oa'] }, side: [0, 1, 0], half: true }, { id: 'h2', from: { lp: 'a3' }, to: { bond: ['Cl', 'Oa'] }, side: [0, -1, 0], half: true }, { id: 'lv', from: { bond: ['Oa', 'Ob'] }, to: { atom: 'Ob' }, side: X },
    { id: 'c1', from: { lp: 'ar' }, to: { bond: ['Oa', 'Od'] }, side: [-1, 0.4, 0], half: true }, { id: 'c2', from: { lp: 'd1' }, to: { bond: ['Oa', 'Od'] }, side: X, half: true },
    { id: 'c3', from: { bond: ['Cl', 'Oa'] }, to: { atom: 'Cl' }, side: [0, 1, 0], half: true }, { id: 'c4', from: { bond: ['Cl', 'Oa'] }, to: { bond: ['Oa', 'Od'] }, side: [-1, 1, 0], half: true }, { id: 'c5', from: { lp: 'd2' }, to: { bond: ['Oa', 'Od'] }, side: X, half: true },
  ],
  keyframes: [
    {
      title: '反应物：Cl 原子、O₃ 与 O 原子', ep: 0, pos: F[0], q: { Oa: '−', Ob: '+' }, radicals: ['Cl', 'Od'], exceptions: { Od: 'electron-deficient' }, arrows: ['h1', 'h2', 'lv'], orbs: ['s1'],
      text: '平流层中，紫外线使氟氯烃（CFC）的 C–Cl 键断开，放出 Cl 原子。O 原子来自 O₂ 或 O₃ 的光分解，它有两个未成对电子。',
      orb: 'Cl 的 3p 单电子轨道（SOMO）与 O₃ 空的 π*（LUMO）在末端 O 上同相重叠。这个 LUMO 在相邻的 O 之间反相，电子进去会削弱 O–O 键。',
    },
    {
      title: '过渡态 1：Cl 夺取 O', ts: true, ep: 0.22, pos: F[1], q: { Oa: 'δ−', Ob: 'δ+' }, radicals: ['Od'], arrows: ['h1', 'h2', 'lv'], orbs: ['s1'], bonds: { 'Cl-Oa': 0.5, 'Oa-Ob': 0.5 }, lp: { r: 0.5, a3: 0.5, ar: 0.5, b2: 0.5 },
      text: 'Cl–O 键形成，O–O 键同时断开。能垒极低，在平流层的低温下也很快。', orb: '电子流进 O₃ 的 π*，O–O 键变长。',
    },
    {
      title: 'ClO• 与第一个 O₂', ep: 0.5, pos: F[2], radicals: ['Oa', 'Od'], exceptions: { Oa: 'radical', Od: 'electron-deficient' }, arrows: ['c1', 'c2', 'c3', 'c4', 'c5'], orbs: ['s2'], bonds: { 'Cl-Oa': 1, 'Oa-Ob': 0 }, lp: { r: 0, a3: 0, ar: 1, b2: 1 },
      lpSpec: { ...halSpec('Cl', 'Oa'), a1: { away: 'Cl', ang: 80, az: 90, hint: W }, a2: { away: 'Cl', ang: 80, az: 210, hint: W }, b1: { away: 'Oc', ang: 60, az: 0, hint: X }, b2: { away: 'Oc', ang: 60, az: 180, hint: X } },
      text: 'O₃ 变成 O₂。ClO• 仍是自由基，它遇到一个 O 原子。', orb: 'ClO• 在 O 上的单电子与 O 原子的单电子轨道同相重叠，形成 O–O 键。',
    },
    {
      title: '过渡态 2：O 原子取走 O', ts: true, ep: 0.68, pos: F[3], arrows: ['c1', 'c2', 'c3', 'c4', 'c5'], orbs: ['s2'], bonds: { 'Cl-Oa': 0.5, 'Oa-Od': 1 }, lp: { r: 0.5, ar: 0.5, d1: 0.5, d2: 0.5 },
      text: 'O–O 键形成，Cl–O 键断开。两个自由基相遇，几乎没有能垒，图中的小峰只是示意。', orb: '单电子两两配对，O–O 之间最终形成双键。',
    },
    {
      title: '产物：第二个 O₂，Cl 原子复原', ep: 1, pos: F[4], radicals: ['Cl'], bonds: { 'Cl-Oa': 0, 'Oa-Od': 2 }, lp: { r: 1, ar: 0, d1: 0, d2: 0 },
      lpSpec: { ...halSpec('Cl', 'Oa', 90), a1: { away: 'Od', ang: 60, az: 0, hint: Z }, a2: { away: 'Od', ang: 60, az: 180, hint: Z }, d3: { away: 'Oa', ang: 60, az: 0, hint: Z }, d4: { away: 'Oa', ang: 60, az: 180, hint: Z } },
      text: 'Cl 原子没有消耗，又去破坏下一个 O₃ 分子，所以它是催化剂。总反应是 O₃ + O → 2O₂。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.88, type: 'R', label: 'Cl• + O₃ + O' }, { id: 'TS1', x: 0.22, E: 0.92, type: 'TS', label: '夺取 O‡' }, { id: 'I', x: 0.5, E: 0.54, type: 'I', label: 'ClO• + O₂ + O' },
      { id: 'TS2', x: 0.68, E: 0.56, type: 'TS', label: 'O + ClO‡' }, { id: 'P', x: 1, E: 0.08, type: 'P', label: 'Cl• + 2O₂' },
    ],
  },
  cycle,
  factors: [
    {
      id: 'cat', label: '催化剂',
      options: [
        { label: 'Cl', text: '两步的能垒都很低，Cl 反复使用。' },
        { label: '没有催化剂', dE: { TS1: 0.08 }, text: 'O + O₃ → 2O₂ 也能直接发生，但能垒明显更高，在低温的平流层里很慢。图中抬高的第一个峰代表这个直接反应。' },
        { label: 'NO', jump: 'ozone-no', text: 'NO 走同样的循环：NO + O₃ → NO₂ + O₂，NO₂ + O → NO + O₂。' },
      ],
    },
    {
      id: 'place', label: '在哪里发生',
      options: [
        { label: '平流层上部', text: 'O 原子较多，图中的循环是主要途径之一。' },
        { label: '南极春季的平流层下部', text: 'O 原子很少，第二步走不通。这时 ClO 浓度很高，两个 ClO 先结合成 Cl₂O₂，再被阳光分解，放出 Cl 原子和 O₂。臭氧洞主要由这类循环造成。' },
      ],
    },
    {
      id: 'stop', label: '循环怎样停止',
      options: [
        { label: '没有其他物质', text: 'Cl 与 ClO 一直循环下去。' },
        { label: '遇到 CH₄ 或 NO₂', text: 'Cl 夺取 CH₄ 的 H 变成 HCl，ClO 与 NO₂ 结合成 ClONO₂。两者都不与 O₃ 反应，是氯的“储库”。冬季在极地云的表面，它们又转变成 Cl₂，春天见光放出 Cl 原子。' },
      ],
    },
  ],
  caveats: [
    '过渡态中 Cl 相对 O₃ 平面的朝向是按轨道重叠示意画出的，没有对照计算结果（待核实）。',
    'O₂ 画成电子全部成对的 Lewis 结构；基态 O₂ 有两个未成对电子（三重态）。ClO 的单电子图中画在 O 上，实际离域在 Cl 与 O 之间。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
