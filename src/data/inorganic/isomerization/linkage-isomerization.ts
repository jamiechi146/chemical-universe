import type { MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R } from '../../../engine/geom.ts';
import { bound, dz2, ligAtoms, ligBonds, ligIds, type Pos } from '../helpers.ts';

/*
 * [Co(NH3)5(ONO)]2+ → [Co(NH3)5(NO2)]2+, intramolecular. Co at the origin, the nitrite in the xy plane on +x.
 * Oa is bound at first; the ligand turns so that Na takes over, passing a side-on (η2) transition state. The nitrite never leaves Co.
 * Equatorial ammines at (0, ±1, ±1)/√2, N5 on −x. Lengths (Å): Co–N 1.96, Co–O 1.92, Co–NO2 1.93, N–O 1.24.
 */
const q = Math.SQRT1_2;
const EQ: Vec3[] = [[0, q, q], [0, q, -q], [0, -q, -q], [0, -q, q]];
const X: Vec3 = [1, 0, 0];
const polar = (A: Vec3, deg: number, r: number): Vec3 => [A[0] + r * Math.cos(deg * D2R), A[1] + r * Math.sin(deg * D2R), 0];
/** n: position of the nitrite N; a, b: directions (degrees) of Oa and Ob seen from it, with the lengths */
const f = (n: Vec3, a: number, ra: number, b: number, rb: number): Pos => {
  const p: Pos = { Co: [0, 0, 0], Nn: n, Oa: polar(n, a, ra), Ob: polar(n, b, rb) };
  EQ.forEach((d, i) => Object.assign(p, bound(`N${i + 1}`, 'NH3', [0, 0, 0], d, 1.96, 30 * i)));
  return Object.assign(p, bound('N5', 'NH3', [0, 0, 0], [-1, 0, 0], 1.96));
};
const F: Pos[] = [
  f([2.708, 1.009, 0], 232, 1.28, 349, 1.21),
  f([2.24, 0.62, 0], 266, 1.27, 384, 1.22),
  f([1.93, 0, 0], 300, 1.24, 420, 1.24),
];
const AM = ['N1', 'N2', 'N3', 'N4', 'N5'];
const co: MetalState = { ox: 3, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const charge = { Co: '3+', Oa: '−' };

const rx: Reaction = {
  id: 'linkage-isomerization',
  module: 'isomerization',
  equation: '[Co(NH₃)₅(ONO)]²⁺ → [Co(NH₃)₅(NO₂)]²⁺',
  netCharge: 2,
  view: { target: [0.6, 0, 0], dir: [0.2, 0.2, 1], dist: 10 },
  atoms: [{ id: 'Co', el: 'Co' }, { id: 'Nn', el: 'N' }, { id: 'Oa', el: 'O' }, { id: 'Ob', el: 'O' }, ...AM.flatMap((n) => ligAtoms(n, 'NH3'))],
  bonds: [
    { a: 'Co', b: 'Oa', o: 1, dative: 'Oa' }, { a: 'Co', b: 'Nn', o: 0, dative: 'Nn' }, { a: 'Nn', b: 'Oa', o: 1 }, { a: 'Nn', b: 'Ob', o: 2 },
    ...AM.flatMap((n) => [{ a: 'Co', b: n, o: 1, dative: n }, ...ligBonds(n, 'NH3')]),
  ],
  lps: [
    { id: 'n', atom: 'Nn', opp: ['Oa', 'Ob'] }, { id: 'a0', atom: 'Oa', toward: 'Co', on: 0 },
    { id: 'a1', atom: 'Oa', dir: [-0.1, -0.5, 0.86] }, { id: 'a2', atom: 'Oa', dir: [-0.1, -0.5, -0.86] },
    { id: 'b1', atom: 'Ob', away: 'Nn', ang: 60, az: 0, hint: [0, 1, 0] }, { id: 'b2', atom: 'Ob', away: 'Nn', ang: 60, az: 180, hint: [0, 1, 0] },
  ],
  spectators: AM.flatMap((n) => ligIds(n, 'NH3')),
  fields: [{
    metal: 'Co', z: 'N5', x: 'N1',
    ligands: [...AM.map((a) => ({ a, s: 1, r0: 1.96 })), { a: 'Oa', s: 0.8, p: 0.12, r0: 1.92 }, { a: 'Nn', s: 1.15, p: -0.08, r0: 1.93 }],
  }],
  orbitals: [{ id: 'sig', lobes: [...dz2('Co', X, 1), { at: 'Nn', toward: 'Co', len: 1.2, w: 0.8, ph: 1 }, { at: 'Nn', away: 'Co', len: 0.5, w: 0.4, ph: -1 }] }],
  arrows: [
    { id: 'at', from: { lp: 'n' }, to: { atom: 'Co' }, side: [-0.3, 1, 0], bend: 0.8 },
    { id: 'lv', from: { bond: ['Co', 'Oa'] }, to: { atom: 'Oa' }, side: [0, -1, 0] },
  ],
  keyframes: [
    {
      title: '亚硝酸根以 O 配位（nitrito）', ep: 0, pos: F[0], q: charge, metals: { Co: co }, arrows: ['at', 'lv'],
      text: 'NO₂⁻ 的 N 和 O 上都有孤对电子，都能配位，但一次只用一个，这样的配体叫两可配体。刚制得的是以 O 配位的红色配合物，它不稳定。N 的孤对电子就在旁边。',
    },
    {
      title: '过渡态：N 和 O 同时靠着 Co', ts: true, ep: 0.45, pos: F[1], q: charge, arrows: ['at', 'lv'], orbs: ['sig'], bonds: { 'Co-Oa': 0.5, 'Co-Nn': 0.5 }, lp: { n: 0.5, a0: 0.5 }, lpSpec: { n: { toward: 'Co' }, a1: { dir: [0.1, -0.5, 0.86] }, a2: { dir: [0.1, -0.5, -0.86] } },
      text: '亚硝酸根转身，侧面对着 Co。Co–N 键形成，Co–O 键同时减弱。NO₂⁻ 始终没有离开 Co，所以是分子内反应。',
      orb: 'N 的孤对电子与 Co 指向它的 e_g 型轨道（图中为 d(z²)）同相重叠。Co(III) 是低自旋 d⁶，e_g 是空的，可以接受这对电子。',
    },
    {
      title: '亚硝酸根以 N 配位（nitro）', ep: 1, pos: F[2], q: charge, metals: { Co: co }, orbs: ['sig'], bonds: { 'Co-Oa': 0, 'Co-Nn': 1 }, lp: { n: 0, a0: 1 },
      lpSpec: { a0: { away: 'Nn', ang: 70.5, az: 180, hint: [0, -1, 0] }, a1: { away: 'Nn', ang: 70.5, az: 60, hint: [0, -1, 0] }, a2: { away: 'Nn', ang: 70.5, az: 300, hint: [0, -1, 0] } },
      text: '得到黄色的硝基配合物，它更稳定。N 配位产生的配体场比 O 配位强，d 轨道分裂更大，吸收的光波长更短，所以颜色从红变黄。原来配位的那个 O 成了端基 O。',
      orb: 'N 的孤对电子进入 Co 的空 e_g 型轨道，形成较强的 σ 键。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.52, type: 'R', label: 'Co–ONO' }, { id: 'TS', x: 0.45, E: 0.86, type: 'TS', label: '侧面配位‡' }, { id: 'P', x: 1, E: 0.24, type: 'P', label: 'Co–NO₂' }] },
  factors: [
    {
      id: 'c', label: '条件',
      options: [
        { label: '放置或加热', text: '红色的 nitrito 异构体在固体和溶液中都会自动变成黄色的 nitro 异构体，溶液中较快。' },
        { label: '紫外光照固体', dE: { P: 0.34 }, text: '光把一部分 nitro 异构体变回 nitrito，黄色晶体变红。这是光提供能量推动的逆向过程，停止光照后又慢慢变黄。图中抬高的产物只表示方向相反。' },
      ],
    },
    {
      id: 'o', label: '用同位素判断机理',
      options: [
        { label: '分子内', text: '溶液里另加标记的 NO₂⁻，产物中不含标记，说明 NO₂⁻ 没有离开过 Co。这种实验最早由 Murmann 和 Taube 用 ¹⁸O 完成。' },
        { label: '如果先离开再配位', dE: { TS: 0.12 }, text: 'NO₂⁻ 先离开的话，再配位的多半是溶液里的另一个，产物会带上标记。实验没有观察到。Co(III) 是惰性的，完全解离要慢得多，图中抬高的能垒只是示意。' },
      ],
    },
    {
      id: 'l', label: '两可配体',
      options: [
        { label: 'NO₂⁻', text: 'Co(III) 与 N 结合得更牢，nitro 稳定。' },
        { label: 'SCN⁻', text: '也是两可配体：硬的金属离子一般与 N 结合，软的一般与 S 结合。溶剂也会影响用哪一端。' },
      ],
    },
  ],
  caveats: [
    '过渡态画成 N、O 同时侧面配位，这是分子内机理的通常说法；它的键长没有对照计算结果（待核实）。',
    '¹⁷O NMR 研究还表明，nitrito 异构体的两个 O 也会在分子内互换位置，图中没有画出（所引论文只读到题录，待核实）。',
    'N–O 键画成一单一双，是共振式之一；nitro 异构体中两条 N–O 键等长。',
    '键长取典型值，d 轨道能级、轨道和能量图为定性示意。',
  ],
};
export default rx;
