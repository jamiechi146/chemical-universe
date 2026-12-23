import type { LpMode, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vfrom, vnorm } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * NO + O3 → NO2 + O2. Oa is the oxygen that moves, Ob the middle one, Oc the far one; On belongs to NO.
 * N approaches Oa from outside the plane of ozone (that plane contains Oa→Ob and the z axis), N–Oa–Ob ≈ 110°.
 * Lengths (Å): O–O 1.28 (O3), 1.21 (O2); N–O 1.15 (NO), 1.20 (NO2). Angles: O3 117°, NO2 134°.
 */
const U: Vec3 = vnorm([0.34, -0.94, 0]);
const a = 116.8 * D2R;
const V: Vec3 = [-Math.cos(a) * U[0], -Math.cos(a) * U[1], Math.sin(a)];
/** nx: x of N; th: angle On–N–Oa; oo: Oa–Ob; bc: Ob–Oc */
const f = (nx: number, th: number, no: number, oo: number, bc: number): Pos => {
  const Ob = vfrom([0, 0, 0], U, oo);
  return { N: [nx, 0, 0], On: vfrom([nx, 0, 0], [Math.cos(th * D2R), Math.sin(th * D2R), 0], no), Oa: [0, 0, 0], Ob, Oc: vfrom(Ob, V, bc) };
};
const F: Pos[] = [f(-2.9, 112, 1.15, 1.28, 1.28), f(-1.85, 116, 1.16, 1.42, 1.25), f(-1.2, 134, 1.2, 2.9, 1.21)];
const X: Vec3 = [1, 0, 0];
const sp2 = (id: string, from: string, hint: Vec3): Record<string, LpMode> => ({ [id + '1']: { away: from, ang: 60, az: 0, hint }, [id + '2']: { away: from, ang: 60, az: 180, hint } });

const rx: Reaction = {
  id: 'ozone-no',
  module: 'main-group-redox',
  equation: 'NO + O₃ → NO₂ + O₂',
  netCharge: 0,
  view: { target: [-0.6, -0.6, 0.3], dir: [0.45, 0.25, 1], dist: 9 },
  atoms: [{ id: 'N', el: 'N' }, { id: 'On', el: 'O' }, { id: 'Oa', el: 'O' }, { id: 'Ob', el: 'O' }, { id: 'Oc', el: 'O' }],
  bonds: [{ a: 'N', b: 'On', o: 2 }, { a: 'Oa', b: 'Ob', o: 1 }, { a: 'Ob', b: 'Oc', o: 2 }, { a: 'N', b: 'Oa', o: 0 }],
  lps: [
    { id: 'r', atom: 'N', toward: 'Oa', e: 1 }, { id: 'n', atom: 'N', opp: ['On', 'Oa'] },
    { id: 'On1', atom: 'On', ...sp2('On', 'N', X).On1 }, { id: 'On2', atom: 'On', ...sp2('On', 'N', X).On2 },
    { id: 'a1', atom: 'Oa', away: 'Ob', ang: 70.5, az: 60, hint: [-1, 0, 0] }, { id: 'a2', atom: 'Oa', away: 'Ob', ang: 70.5, az: 180, hint: [-1, 0, 0] }, { id: 'a3', atom: 'Oa', away: 'Ob', ang: 70.5, az: 300, hint: [-1, 0, 0] },
    { id: 'ar', atom: 'Oa', away: 'N', ang: 70.5, az: 180, hint: [0, -1, 0], e: 1, on: 0 },
    { id: 'b1', atom: 'Ob', opp: ['Oa', 'Oc'] }, { id: 'b2', atom: 'Ob', toward: 'Oa', on: 0 },
    { id: 'Oc1', atom: 'Oc', ...sp2('Oc', 'Ob', X).Oc1 }, { id: 'Oc2', atom: 'Oc', ...sp2('Oc', 'Ob', X).Oc2 },
  ],
  orbitals: [
    {
      id: 'fmo',
      lobes: [
        // half-filled π* of NO in the plane of the drawing, larger on N
        { at: 'N', dir: [0.93, 0.37, 0], len: 1.3, w: 0.85, ph: 1 }, { at: 'N', dir: [-0.93, -0.37, 0], len: 1.1, w: 0.75, ph: -1 },
        { at: 'On', dir: [0.93, 0.37, 0], len: 0.85, w: 0.6, ph: -1 }, { at: 'On', dir: [-0.93, -0.37, 0], len: 0.85, w: 0.6, ph: 1 },
        // empty π* of ozone, perpendicular to its plane
        { at: 'Oa', dir: [-0.94, -0.34, 0], len: 1.1, w: 0.75, ph: 1 }, { at: 'Oa', dir: [0.94, 0.34, 0], len: 1.0, w: 0.7, ph: -1 },
        { at: 'Ob', dir: [-0.94, -0.34, 0], len: 1.1, w: 0.75, ph: -1 }, { at: 'Ob', dir: [0.94, 0.34, 0], len: 1.1, w: 0.75, ph: 1 },
        { at: 'Oc', dir: [-0.94, -0.34, 0], len: 1.0, w: 0.7, ph: 1 }, { at: 'Oc', dir: [0.94, 0.34, 0], len: 1.0, w: 0.7, ph: -1 },
      ],
      nodes: [{ between: ['Oa', 'Ob'], r: 0.7 }, { between: ['Ob', 'Oc'], r: 0.7 }, { between: ['N', 'On'], r: 0.6 }],
    },
  ],
  arrows: [
    { id: 'h1', from: { lp: 'r' }, to: { bond: ['N', 'Oa'] }, side: [0, 1, 0], half: true },
    { id: 'h2', from: { lp: 'a3' }, to: { bond: ['N', 'Oa'] }, side: [0, -1, 0], half: true },
    { id: 'lv', from: { bond: ['Oa', 'Ob'] }, to: { atom: 'Ob' }, side: X },
  ],
  keyframes: [
    {
      title: '反应物：NO 与 O₃', ep: 0, pos: F[0], q: { Oa: '−', Ob: '+' }, radicals: ['N'], exceptions: { N: 'radical' }, arrows: ['h1', 'h2', 'lv'], orbs: ['fmo'],
      text: 'NO 有 11 个价电子，是稳定的自由基，未成对电子主要在 N 上。O₃ 弯曲，两条 O–O 键一样长；图中只画了两个共振式中的一个，中间的 O 带正电荷，末端的 O 带负电荷。',
      orb: 'NO 的单电子在 π* 轨道（SOMO）里，在 N 上的瓣较大；它与 O₃ 空的 π*（LUMO）在末端 O 上同相重叠。这个 LUMO 在相邻的 O 之间反相，电子进去会削弱 O–O 键。',
    },
    {
      title: '过渡态：氧原子转移', ts: true, ep: 0.3, pos: F[1], q: { Oa: 'δ−', Ob: 'δ+' }, arrows: ['h1', 'h2', 'lv'], orbs: ['fmo'], bonds: { 'N-Oa': 0.5, 'Oa-Ob': 0.5 }, lp: { r: 0.5, a3: 0.5, ar: 0.5, b2: 0.5 },
      text: 'N–O 键形成，O–O 键同时断开。反应放热很多，过渡态来得早，结构更像反应物，能垒很低。', orb: '电子流进 O₃ 的 π*，要断开的 O–O 键变长。',
    },
    {
      title: '产物：NO₂ 与 O₂', ep: 1, pos: F[2], radicals: ['Oa'], exceptions: { Oa: 'radical' }, bonds: { 'N-Oa': 1, 'Oa-Ob': 0 }, lp: { r: 0, a3: 0, ar: 1, b2: 1 },
      lpSpec: { a1: { away: 'N', ang: 70.5, az: 60, hint: [0, -1, 0] }, a2: { away: 'N', ang: 70.5, az: 300, hint: [0, -1, 0] }, b1: { away: 'Oc', ang: 60, az: 0, hint: X }, b2: { away: 'Oc', ang: 60, az: 180, hint: X } },
      text: '一个 O 原子从 O₃ 转到 NO 上，N 的氧化数从 +2 升到 +4。NO₂ 仍是自由基：图中把单电子画在 O 上，它其实离域在整个分子上，N 上最多，两条 N–O 键一样长。一部分 NO₂ 生成时处于激发态，回到基态时发光，NO 分析仪就是用这种光来测 NO 的。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.8, type: 'R', label: 'NO + O₃' }, { id: 'TS', x: 0.3, E: 0.88, type: 'TS', label: '氧转移‡' }, { id: 'P', x: 1, E: 0.1, type: 'P', label: 'NO₂ + O₂' }] },
  factors: [
    {
      id: 'who', label: '与 O₃ 反应的物种',
      options: [
        { label: 'NO', text: '单电子在能量较高的 π* 里，容易给出，反应很快。' },
        { label: 'NO₂', dE: { TS: 0.09 }, text: 'NO₂ + O₃ → NO₃ + O₂ 也能进行，但慢得多。NO₃ 见光又分解，所以氮氧化物可以反复消耗 O₃。' },
        { label: 'Cl 原子', dE: { TS: -0.05 }, jump: 'ozone-chlorine', text: 'Cl 原子更活泼，几乎每次方向合适的碰撞都能反应。' },
      ],
    },
    {
      id: 'light', label: '光照',
      options: [
        { label: '夜晚', text: '反应一直进行到 NO 或 O₃ 用完为止。' },
        { label: '白天', text: '阳光使 NO₂ 分解成 NO 和 O 原子，O 原子与 O₂ 结合，又得到 O₃。生成与消耗互相抵消，空气中 NO、NO₂ 和 O₃ 的浓度因此互相牵制。' },
      ],
    },
    {
      id: 'site', label: '进攻的位置',
      options: [
        { label: '末端的 O', text: '只需要断开一条 O–O 键，直接放出 O₂。' },
        { label: '中间的 O', dE: { TS: 0.12 }, text: '中间的 O 与两个 O 相连，取走它要同时打断两条键，剩下两个分开的 O 原子，能量上很不利。图中抬高的能垒只是示意。' },
      ],
    },
  ],
  caveats: [
    '过渡态中 NO 相对 O₃ 平面的朝向是按轨道重叠示意画出的，没有对照计算结果（待核实）。',
    'O₂ 画成电子全部成对的 Lewis 结构；基态 O₂ 有两个未成对电子（三重态），这个反应的总自旋允许直接生成它。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
