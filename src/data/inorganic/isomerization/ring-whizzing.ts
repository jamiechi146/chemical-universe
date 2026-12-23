import type { AtomDef, BondDef, MetalState, OrbitalDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, basis, vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * [Fe(η5-Cp)(η1-Cp)(CO)2]: the iron walks round the η1 ring by 1,2-shifts (the same as [1,5]-shifts on a five-membered ring).
 * Fe is fixed at the origin and the σ-bound ring turns under it by 72° per step: C1 → C2 → C3.
 * Electron count (ionic): Fe(II) d6; η5-Cp− gives three pairs, η1-Cp− one, each CO one = 18.
 * Bookkeeping of the η5 ring: five equal partial bonds; three of them (order 0.6) carry one electron pair each and are the ones
 * counted by the validator, the other two have order 0.5. The difference has no physical meaning.
 * Typical lengths (Å): Fe–C(σ) 2.11, Fe–centroid 1.73, Fe–CO 1.75, C–O 1.15. The η1 ring is drawn with equal sides (1.42).
 */
const FE: Vec3 = [0, 0, 0];
const R5 = 1.205;
/** η5 ring with its centroid at distance r along d */
function cp(d: Vec3, r: number): Pos {
  const [u, a, b] = basis(d, [1, 0, 0]);
  const c = vfrom(FE, u, r);
  const o: Pos = {};
  for (let k = 0; k < 5; k++) {
    const t = (72 * k + 36) * D2R;
    const e = vadd(vmul(a, Math.cos(t)), vmul(b, Math.sin(t)));
    o[`P${k + 1}`] = vfrom(c, e, R5);
    o[`Q${k + 1}`] = vfrom(c, e, R5 + 1.08);
  }
  return o;
}
const leg = (az: number): Vec3 => [Math.sin(125 * D2R) * Math.cos(az * D2R), Math.cos(125 * D2R), Math.sin(125 * D2R) * Math.sin(az * D2R)];
const S = leg(0); // towards the σ-bound carbon
/* frame of the η1 ring: IN = C(σ) → ring centre, UP = normal on the side of Fe, TT = tangent */
const A112 = 112 * D2R;
const [, PERP] = basis(vmul(S, -1), [0, -1, 0]);
const IN = vnorm(vadd(vmul(S, -Math.cos(A112)), vmul(PERP, Math.sin(A112))));
const OUT = vmul(IN, -1);
const TT: Vec3 = [0, 0, 1];
const UP: Vec3 = (() => {
  const n: Vec3 = [OUT[1], -OUT[0], 0];
  return n[0] * S[0] + n[1] * S[1] < 0 ? n : vmul(n, -1);
})();
const rad = (t: number): Vec3 => vadd(vmul(OUT, Math.cos(t * D2R)), vmul(TT, Math.sin(t * D2R)));
/** ring turned so that carbon number `at` (1 = C1, 1.5 = halfway to C2) lies under Fe; rho, h: Fe from the ring axis and plane; dip of the H at each carbon */
function ring(at: number, rho: number, h: number, dip: Record<number, number>): Pos {
  const c = vadd(vmul(OUT, -rho), vmul(UP, -h));
  const o: Pos = {};
  for (let k = 1; k <= 5; k++) {
    const e = rad((k - at) * 72);
    const C = vfrom(c, e, R5);
    const g = (dip[k] ?? 0) * D2R;
    o[`C${k}`] = C;
    o[`H${k}`] = vfrom(C, vadd(vmul(e, Math.cos(g)), vmul(UP, -Math.sin(g))), 1.085);
  }
  return o;
}
const REST: Pos = { Fe: FE, ...cp([0, 1, 0], 1.73), ...Object.fromEntries([['A', 120], ['B', 240]].flatMap(([k, az]) => [[`C${k}`, vmul(leg(az as number), 1.75)], [`O${k}`, vmul(leg(az as number), 2.9)]])) };
const RHO = R5 + 2.11 * -Math.cos(A112);
const H0 = 2.11 * Math.sin(A112);
const F: Pos[] = [ring(1, RHO, H0, { 1: 52 }), ring(1.5, 1.8, 1.98, { 1: 24, 2: 24 }), ring(2, RHO, H0, { 2: 52 }), ring(2.5, 1.8, 1.98, { 2: 24, 3: 24 }), ring(3, RHO, H0, { 3: 52 })].map((r) => ({ ...REST, ...r }));

const N5 = [1, 2, 3, 4, 5];
const nx = (k: number) => (k % 5) + 1;
const atoms: AtomDef[] = [
  { id: 'Fe', el: 'Fe' }, ...N5.map((k) => ({ id: `C${k}`, el: 'C', lab: `C${k}` })), ...N5.map((k) => ({ id: `H${k}`, el: 'H' })), ...N5.map((k) => ({ id: `P${k}`, el: 'C', lab: '' })), ...N5.map((k) => ({ id: `Q${k}`, el: 'H', lab: '' })),
  { id: 'CA', el: 'C' }, { id: 'OA', el: 'O' }, { id: 'CB', el: 'C' }, { id: 'OB', el: 'O' },
];
/** ring orders with the σ carbon at s */
const ene = (s: number): Record<string, number> => {
  const o: Record<string, number> = {};
  [1, 2, 1, 2, 1].forEach((v, i) => {
    const a = ((s - 1 + i) % 5) + 1;
    o[`C${a}-C${nx(a)}`] = v;
  });
  return o;
};
const e1 = ene(1);
const bonds: BondDef[] = [
  ...N5.map((k) => ({ a: `C${k}`, b: `C${nx(k)}`, o: e1[`C${k}-C${nx(k)}`], ref: '@r1' })), ...N5.map((k) => ({ a: `C${k}`, b: `H${k}`, o: 1 })),
  ...N5.map((k) => ({ a: `P${k}`, b: `P${nx(k)}`, o: 1.5, ref: '@cp' })), ...N5.map((k) => ({ a: `P${k}`, b: `Q${k}`, o: 1 })),
  ...N5.map((k) => ({ a: 'Fe', b: `P${k}`, o: k % 2 ? 0.6 : 0.5, dative: `P${k}` })),
  { a: 'Fe', b: 'C1', o: 1, dative: 'C1' }, { a: 'Fe', b: 'C2', o: 0, dative: 'C2' }, { a: 'Fe', b: 'C3', o: 0, dative: 'C3' },
  { a: 'Fe', b: 'CA', o: 1, dative: 'CA' }, { a: 'Fe', b: 'CB', o: 1, dative: 'CB' }, { a: 'CA', b: 'OA', o: 3 }, { a: 'CB', b: 'OB', o: 3 },
];
const fe2: MetalState = { ox: 2, d: 6, ve: 18, unpaired: 0 };
const base = { Fe: '2+', '@cp': '−', CA: '−', OA: '+', CB: '−', OB: '+' };
/** 1,2-shift from carbon a to carbon b = a + 1; c, d, e follow round the ring */
const shift = (id: string, a: number) => {
  const b = nx(a), c = nx(b), d = nx(c), e = nx(d);
  return [
    { id: id + '1', from: { bond: ['Fe', `C${a}`] as [string, string] }, to: { bond: [`C${e}`, `C${a}`] as [string, string] } },
    { id: id + '2', from: { bond: [`C${d}`, `C${e}`] as [string, string] }, to: { bond: [`C${c}`, `C${d}`] as [string, string] } },
    { id: id + '3', from: { bond: [`C${b}`, `C${c}`] as [string, string] }, to: { bond: ['Fe', `C${b}`] as [string, string] } },
  ];
};
const half = (a: number) => {
  const b = nx(a), c = nx(b), d = nx(c), e = nx(d);
  return { [`C${a}-C${b}`]: 1, [`C${b}-C${c}`]: 1.5, [`C${c}-C${d}`]: 1.5, [`C${d}-C${e}`]: 1.5, [`C${e}-C${a}`]: 1.5, [`Fe-C${a}`]: 0.5, [`Fe-C${b}`]: 0.5 };
};
const DOWN = vmul(UP, -1);
/** pentadienyl nonbonding orbital with its ends at a and b, together with the σ orbital of Fe */
const pent = (id: string, a: number, b: number, mid: number): OrbitalDef => ({
  id,
  lobes: [
    { at: 'Fe', dir: vadd(S, vmul(IN, 0.2)), len: 1.3, w: 0.85, ph: 1 },
    ...[a, b].flatMap((k) => [{ at: `C${k}`, dir: UP, len: 1.0, w: 0.62, ph: 1 as const }, { at: `C${k}`, dir: DOWN, len: 0.85, w: 0.55, ph: -1 as const }]),
    { at: `C${mid}`, dir: UP, len: 1.0, w: 0.65, ph: -1 }, { at: `C${mid}`, dir: DOWN, len: 1.0, w: 0.65, ph: 1 },
  ],
});

const rx: Reaction = {
  id: 'ring-whizzing',
  module: 'isomerization',
  equation: '[Fe(η⁵-C₅H₅)(η¹-C₅H₅)(CO)₂]：Fe 沿 η¹-环逐个碳移动（简并重排）',
  netCharge: 0,
  view: { target: [0.6, -0.6, 0], dir: [0.9, 0.15, 0.4], dist: 12 },
  atoms,
  bonds,
  centers: { cp: N5.map((k) => `P${k}`), r1: N5.map((k) => `C${k}`) },
  lps: [{ id: 'oa', atom: 'OA', away: 'CA' }, { id: 'ob', atom: 'OB', away: 'CB' }],
  spectators: [...N5.flatMap((k) => [`P${k}`, `Q${k}`]), 'CA', 'OA', 'CB', 'OB'],
  orbitals: [pent('o1', 1, 2, 4), pent('o2', 2, 3, 5)],
  arrows: [...shift('a', 1), ...shift('b', 2)],
  keyframes: [
    {
      title: '起点：Fe 连在 C1 上', ep: 0, pos: F[0], q: { ...base, C1: '−' }, metals: { Fe: fe2 }, arrows: ['a1', 'a2', 'a3'],
      text: '分子里有两个 C₅H₅ 环：上面淡色的是 η⁵，五个碳都与 Fe 结合；下面的是 η¹，只有 C1 与 Fe 相连，其余四个碳是两个普通的 C=C 双键。静止时，η¹-环上有三种不同的 H。',
    },
    {
      title: '过渡态 1：Fe 跨在 C1 与 C2 之间', ts: true, ep: 0.25, pos: F[1], q: { ...base, C1: 'δ−', C2: 'δ−' }, arrows: ['a1', 'a2', 'a3'], orbs: ['o1'], bonds: half(1),
      text: 'Fe–C1 键还没有完全断开，Fe–C2 键已经开始形成，Fe 始终没有离开环。环上的双键同时挪动一格。',
      orb: '沿着 C1–C5–C4–C3–C2 看，这是五个碳的 π 体系，两端 C1、C2 的瓣在环的同一面上相位相同，Fe 的 σ 轨道可以同时与两端同相重叠。这正是热反应允许的同面 [1,5]-迁移。',
    },
    {
      title: 'Fe 到了 C2 上', ep: 0.5, pos: F[2], q: { ...base, C2: '−' }, metals: { Fe: fe2 }, arrows: ['b1', 'b2', 'b3'], bonds: { ...ene(2), 'Fe-C1': 0, 'Fe-C2': 1 },
      text: '新的分子与原来的完全一样，只是编号换了，所以两边能量相等，叫简并重排。在五元环上，移到相邻的碳（1,2-迁移）与 [1,5]-迁移是同一回事。',
    },
    {
      title: '过渡态 2：再走一步', ts: true, ep: 0.75, pos: F[3], q: { ...base, C2: 'δ−', C3: 'δ−' }, arrows: ['b1', 'b2', 'b3'], orbs: ['o2'], bonds: half(2),
      text: '下一步完全相同。', orb: '这次两端是 C2 和 C3，仍在环的同一面同相重叠。',
    },
    {
      title: 'Fe 到了 C3 上', ep: 1, pos: F[4], q: { ...base, C3: '−' }, metals: { Fe: fe2 }, bonds: { ...ene(3), 'Fe-C2': 0, 'Fe-C3': 1 },
      text: '五步走完一圈。室温下走得很快，五个 H 在 NMR 上变成同一个信号。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.3, type: 'R', label: 'Fe–C1' }, { id: 'TS1', x: 0.25, E: 0.68, type: 'TS', label: '1,2-迁移‡' }, { id: 'I', x: 0.5, E: 0.3, type: 'I', label: 'Fe–C2' },
      { id: 'TS2', x: 0.75, E: 0.68, type: 'TS', label: '1,2-迁移‡' }, { id: 'P', x: 1, E: 0.3, type: 'P', label: 'Fe–C3' },
    ],
  },
  factors: [
    {
      id: 't', label: '温度与 ¹H NMR',
      options: [
        { label: '30 °C', text: '迁移比 NMR 能分辨的时间快，η¹-环只出一个平均的单峰（约 5.7 ppm），η⁵-环也是一个单峰（约 4.5 ppm）。' },
        { label: '−80 °C', text: '迁移变慢，η¹-环的信号分成几组：与 Fe 相连的 CH 在约 3.5 ppm，双键上的 H 在 5.9–6.4 ppm。η⁵-环的峰始终不变。能量图不随温度改变，变的是翻过能垒的快慢。' },
      ],
    },
    {
      id: 'way', label: '每次移动几格',
      options: [
        { label: '1,2-迁移', text: '降温过程中，两组烯氢变宽的快慢不同，与 1,2-迁移的预期相符：每走一步，离 Fe 近的烯氢全部换位置，离 Fe 远的只有一半换位置，所以前者先变宽。' },
        { label: '1,3-迁移', dE: { TS1: 0.2, TS2: 0.2 }, text: '如果隔一个碳跳过去，两组烯氢变宽的快慢应当反过来，与实验不符。同面的 [1,3]-迁移也是热反应禁阻的。' },
      ],
    },
    {
      id: 'g', label: '在环上移动的基团',
      options: [
        { label: 'Fe(CO)₂Cp', text: '金属的 σ 轨道大而弥散，容易同时够到两个碳，能垒低。' },
        { label: 'H', dE: { TS1: 0.25, TS2: 0.25 }, jump: 'organic/sigmatropic-15h', text: '环戊二烯本身的 H 也做同样的 [1,5]-迁移，但 C–H 键强、H 的 1s 轨道小，能垒高得多，室温下几小时才明显。' },
      ],
    },
  ],
  caveats: [
    'Fe–C1 键按离子法记账：电子对归碳，所以 C1 标“−”，Fe 是 +2 价。η⁵-环的一个负电荷由五个碳平分，标在环的中心。η⁵-环与 Fe 之间的五条虚线表示五个等同的部分键，合起来是三对电子，不是正在形成的键。',
    '配位的 CO 中，C 标“−”、O 标“+”是 Lewis 结构的形式电荷。',
    'η¹-环画成边长相等的平面五边形；实际上单键与双键长短不同，σ 键上的碳是四面体的。过渡态中 Fe 的位置按轨道重叠示意，没有对照计算结果（待核实）。',
    '为了看清楚，图中固定 Fe、让环转动，效果与 Fe 在环上走动相同。能量图和轨道为定性示意。',
  ],
};
export default rx;
