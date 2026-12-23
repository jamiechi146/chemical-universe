import type { AtomDef, BondDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, tet3, vadd, vfrom, vmul } from '../../../engine/geom.ts';
import { d4, type Pos } from '../helpers.ts';

/*
 * [(η5-C9H7)Rh(CO)2] + PR3 → [(η5-C9H7)Rh(CO)(PR3)] + CO, associative with ring slip η5 → η3 → η5.
 * Rh is fixed at the origin; the indenyl lies above it with its long axis along x (C2 on the left, benzo ring on the right).
 * The ring folds about the C1···C3 line (parallel to z). All positions of the ring follow from the hinge point and two directions.
 * Electron count (ionic): Rh(I) d8; indenyl− gives 3 pairs as η5 and 2 pairs as η3; CO and PR3 one pair each = 18 in every minimum.
 * Lengths (Å): Rh–C(η5) 2.20–2.30, Rh–C(η3) 2.10–2.25 with Rh···C3a/C7a 2.95 and a fold of 30°, Rh–CO 1.87, Rh–P 2.30.
 */
const RH: Vec3 = [0, 0, 0];
/* flat indenyl: [distance from the hinge line along the long axis, z] */
const R5 = 1.205;
const HX = R5 * Math.cos(108 * D2R);
const flat: Record<string, [number, number]> = {};
[['C2', 180], ['C1', 108], ['C3', 252], ['C7a', 36], ['C3a', 324]].forEach(([id, t]) => {
  const a = (t as number) * D2R;
  flat[id as string] = [R5 * Math.cos(a) - HX, R5 * Math.sin(a)];
  if (['C1', 'C2', 'C3'].includes(id as string)) flat['H' + (id as string)[1]] = [(R5 + 1.085) * Math.cos(a) - HX, (R5 + 1.085) * Math.sin(a)];
});
const CX = R5 * Math.cos(36 * D2R) + 1.416 * Math.cos(30 * D2R);
[['C7', 90], ['C6', 30], ['C5', 330], ['C4', 270]].forEach(([id, t]) => {
  const a = (t as number) * D2R;
  flat[id as string] = [CX + 1.416 * Math.cos(a) - HX, 1.416 * Math.sin(a)];
  flat['H' + (id as string)[1]] = [CX + 2.501 * Math.cos(a) - HX, 2.501 * Math.sin(a)];
});
/** hinge point, elevation (°) of the benzo side and of the C2 side above the horizontal */
function indenyl(hx: number, hy: number, right: number, left: number): Pos {
  const r: Vec3 = [Math.cos(right * D2R), Math.sin(right * D2R), 0];
  const l: Vec3 = [Math.cos(left * D2R), -Math.sin(left * D2R), 0];
  return Object.fromEntries(Object.entries(flat).map(([id, [s, z]]) => [id, vadd([hx, hy, z], vmul(s >= 0 ? r : l, s))]));
}
/** leg direction: th from +y, az round y (0 = +x, 90 = towards the viewer) */
const leg = (th: number, az: number): Vec3 => [Math.sin(th * D2R) * Math.cos(az * D2R), Math.cos(th * D2R), Math.sin(th * D2R) * Math.sin(az * D2R)];
const co = (k: string, r: number, th: number, az: number): Pos => ({ [`C${k}`]: vmul(leg(th, az), r), [`O${k}`]: vmul(leg(th, az), r + 1.14) });
const ph3 = (r: number, th: number, az: number): Pos => {
  const u = leg(th, az);
  const P = vmul(u, r);
  return { P, ...Object.fromEntries(tet3(u, [0, 1, 0]).map((d, i) => [`P${'abc'[i]}`, vfrom(P, d, 1.42)])) };
};
const F: Pos[] = [
  { Rh: RH, ...indenyl(HX + 0.1, 1.9, 0, 0), ...co('A', 1.87, 134, -110), ...co('B', 1.87, 134, 70), ...ph3(4.7, 104, 184) },
  { Rh: RH, ...indenyl(-0.02, 1.93, 11, 3), ...co('A', 1.87, 128, -80), ...co('B', 1.87, 128, 67), ...ph3(3.05, 113, 184) },
  { Rh: RH, ...indenyl(0.236, 1.922, 23.4, 6.4), ...co('A', 1.88, 121, -57), ...co('B', 1.87, 121, 63), ...ph3(2.31, 120, 183) },
  { Rh: RH, ...indenyl(-0.02, 1.93, 11, 3), ...co('A', 2.7, 116, -44), ...co('B', 1.86, 126, 48), ...ph3(2.29, 127, 194) },
  { Rh: RH, ...indenyl(HX + 0.1, 1.9, 0, 0), ...co('A', 4.9, 116, -26), ...co('B', 1.85, 134, 28), ...ph3(2.26, 134, 208) },
];

const ring5 = ['C1', 'C2', 'C3', 'C3a', 'C7a'];
const ring6 = ['C3a', 'C4', 'C5', 'C6', 'C7', 'C7a'];
const atoms: AtomDef[] = [
  { id: 'Rh', el: 'Rh' }, ...['C1', 'C2', 'C3', 'C3a', 'C4', 'C5', 'C6', 'C7', 'C7a'].map((id) => ({ id, el: 'C', lab: id })), ...[1, 2, 3, 4, 5, 6, 7].map((k) => ({ id: `H${k}`, el: 'H' })),
  { id: 'CA', el: 'C' }, { id: 'OA', el: 'O' }, { id: 'CB', el: 'C' }, { id: 'OB', el: 'O' }, { id: 'P', el: 'P' }, ...['Pa', 'Pb', 'Pc'].map((id) => ({ id, el: 'H' })),
];
/* bond orders of the ring in the two extreme forms and halfway */
const KEYS = ['C1-C2', 'C2-C3', 'C3-C3a', 'C3a-C7a', 'C7a-C1', 'C3a-C4', 'C4-C5', 'C5-C6', 'C6-C7', 'C7-C7a'];
const ord = (v: number[]) => Object.fromEntries(KEYS.map((k, i) => [k, v[i]]));
const ETA5 = [1.5, 1.5, 1.5, 1.5, 1.5, 1, 2, 1, 2, 1];
const ETA3 = [1.5, 1.5, 1, 1.5, 1, 1.5, 1.5, 1.5, 1.5, 1.5];
const MID = ETA5.map((v, i) => (v + ETA3[i]) / 2);
const bonds: BondDef[] = [
  ...KEYS.map((k, i) => ({ a: k.split('-')[0], b: k.split('-')[1], o: ETA5[i], ref: i < 5 ? '@cp' : '@bz' })),
  ...[1, 2, 3, 4, 5, 6, 7].map((k) => ({ a: `C${k}`, b: `H${k}`, o: 1 })),
  { a: 'Rh', b: 'CA', o: 1, dative: 'CA' }, { a: 'Rh', b: 'CB', o: 1, dative: 'CB' }, { a: 'Rh', b: 'P', o: 0, dative: 'P' }, { a: 'CA', b: 'OA', o: 3 }, { a: 'CB', b: 'OB', o: 3 },
  ...['Pa', 'Pb', 'Pc'].map((h) => ({ a: 'P', b: h, o: 1 })),
];
const lps: LpDef[] = [
  { id: 'p', atom: 'P', toward: 'Rh' }, { id: 'ca', atom: 'CA', toward: 'Rh', on: 0 }, { id: 'oa', atom: 'OA', away: 'CA' }, { id: 'ob', atom: 'OB', away: 'CB' },
];
const m: MetalState = { ox: 1, d: 8, ve: 18, unpaired: 0 };
const q0 = { Rh: '+', CA: '−', OA: '+', CB: '−', OB: '+' };
const S = Math.SQRT1_2;
const UP: Vec3 = [0, 1, 0];
const DN: Vec3 = [0, -1, 0];

const rx: Reaction = {
  id: 'ring-slip',
  module: 'organometallic-steps',
  equation: '[(η⁵-C₉H₇)Rh(CO)₂] + PR₃ → [(η⁵-C₉H₇)Rh(CO)(PR₃)] + CO',
  netCharge: 0,
  view: { target: [0.2, 0.3, 0], dir: [-0.22, 0.38, 0.9], dist: 13.5 },
  atoms, bonds, lps,
  centers: { cp: ring5, al: ['C1', 'C2', 'C3'], bz: ring6 },
  links: [
    { id: 'e5', kind: 'eta', metal: 'Rh', atoms: ring5, pairs: 3 },
    { id: 'e3', kind: 'eta', metal: 'Rh', atoms: ['C1', 'C2', 'C3'], pairs: 2, on: 0 },
  ],
  spectators: ['CB', 'OB'],
  simplified: '进入的配体实际是 PPh₃，图中画成 PH₃。',
  truncated: { P: '三个苯基（图中换成 H）' },
  orbitals: [
    {
      id: 'full', nodes: [{ between: ['Rh', 'C2'], r: 0.7 }],
      lobes: [
        ...d4('Rh', [-S, S, 0], [S, S, 0], 1, 1.35, 0.75),
        { at: 'C2', dir: DN, len: 0.95, w: 0.65, ph: -1 }, { at: 'C2', dir: UP, len: 0.95, w: 0.65, ph: 1 },
        ...['C3a', 'C7a'].flatMap((a) => [{ at: a, dir: DN, len: 0.8, w: 0.55, ph: 1 as const }, { at: a, dir: UP, len: 0.8, w: 0.55, ph: -1 as const }]),
      ],
    },
    {
      id: 'in',
      lobes: [
        { at: 'P', toward: 'Rh', len: 1.45, w: 0.95, ph: 1 }, { at: 'Rh', toward: 'P', len: 1.4, w: 0.95, ph: 1 }, { at: 'Rh', away: 'P', len: 0.55, w: 0.45, ph: -1 },
      ],
    },
  ],
  arrows: [
    { id: 'in', from: { lp: 'p' }, to: { atom: 'Rh' }, side: [0, -1, 0] },
    { id: 'slip', from: { bond: ['Rh', 'C7a'] }, to: { bond: ['C3a', 'C7a'] }, side: [1, 0, 0] },
    { id: 'out', from: { bond: ['Rh', 'CA'] }, to: { atom: 'CA' }, side: [0, -1, 0] },
    { id: 'back', from: { bond: ['C3a', 'C7a'] }, to: { atom: 'Rh' }, side: [1, 0, 0] },
  ],
  keyframes: [
    {
      title: '反应物：η⁵-茚基配合物与 PR₃', ep: 0, pos: F[0], q: { ...q0, '@cp': '−' }, metals: { Rh: m }, arrows: ['in', 'slip'], orbs: ['full'],
      text: '茚基是一个五元环并上一个苯环。五元环的五个碳都与 Rh 结合，给出三对电子，Rh 已经有 18 个电子。这时右边的六元环并不是完整的苯环：它的一部分 π 电子被五元环用掉了，只剩两个普通的 C=C。',
      orb: '图中是空的 Rh–环反键轨道：Rh 的 d 轨道与环上的 p 轨道相位相反。如果 PR₃ 直接挤进来，多出的一对电子只能放进这里，能量很高。环滑开以后，C3a、C7a 不再与 Rh 重叠，这个轨道就降下来，可以接受电子。',
    },
    {
      title: '过渡态 1：PR₃ 进入，环同时滑开（决速步）', ts: true, ep: 0.28, pos: F[1], q: { ...q0, '@cp': 'δ−' }, arrows: ['in', 'slip'], orbs: ['in'],
      bonds: { ...ord(MID), 'Rh-P': 0.4 }, lp: { p: 0.6 }, link: { e5: 0.5, e3: 0.5 },
      text: 'PR₃ 的孤对电子靠近 Rh。与此同时，Rh 向 C2 一侧移动，与 C3a、C7a 的结合变弱，环开始折叠。一进一出，Rh 周围的电子数没有超过 18。',
      orb: '环收回一对电子，Rh 就空出一个 σ 型轨道，正好与 P 的孤对电子同相重叠。',
    },
    {
      title: '中间体：η³-茚基', ep: 0.5, pos: F[2], q: { ...q0, '@al': '−' }, metals: { Rh: m }, arrows: ['out', 'back'],
      bonds: { ...ord(ETA3), 'Rh-P': 1 }, lp: { p: 0 }, link: { e5: 0, e3: 1 },
      text: '现在只有 C1、C2、C3 与 Rh 结合，像一个烯丙基负离子，给出两对电子。少掉的一对由 PR₃ 补上，仍是 18 电子。环在 C1、C3 处折起，六元环离开了 Rh，恢复成完整的苯环，得到芳香性的补偿。这就是茚基比普通的 Cp 环容易滑开的原因。',
    },
    {
      title: '过渡态 2：CO 离开，环滑回来', ts: true, ep: 0.72, pos: F[3], q: { ...q0, '@cp': 'δ−' }, arrows: ['out', 'back'],
      bonds: { ...ord(MID), 'Rh-CA': 0.45 }, lp: { ca: 0.55 }, link: { e5: 0.5, e3: 0.5 },
      text: '一个 CO 带着自己的电子对离开，空出的位置由 C3a、C7a 重新填上。',
    },
    {
      title: '产物：[(η⁵-C₉H₇)Rh(CO)(PR₃)] 与 CO', ep: 1, pos: F[4], q: { ...q0, '@cp': '−' }, metals: { Rh: m },
      bonds: { ...ord(ETA5), 'Rh-CA': 0 }, lp: { ca: 1 }, link: { e5: 1, e3: 0 },
      text: '环回到 η⁵。CO 是气体，跑掉以后反应不再逆转。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.38, type: 'R', label: 'η⁵ + PR₃' }, { id: 'TS1', x: 0.28, E: 0.8, type: 'TS', label: '滑移与进入‡' }, { id: 'I', x: 0.5, E: 0.6, type: 'I', label: 'η³' },
      { id: 'TS2', x: 0.72, E: 0.72, type: 'TS', label: 'CO 离开‡' }, { id: 'P', x: 1, E: 0.2, type: 'P', label: 'η⁵ + CO' },
    ],
  },
  factors: [
    {
      id: 'ring', label: '环的种类',
      options: [
        { label: '茚基', text: '滑到 η³ 时六元环恢复成苯环，损失小，反应快。' },
        { label: '环戊二烯基（Cp）', dE: { TS1: 0.2, I: 0.26, TS2: 0.2 }, text: 'Cp 滑成 η³ 会失去整个环的芳香性，又没有苯环来补偿，慢得多。同样是 Rh(CO)₂，两者可以相差约 10⁸ 倍（待核实）。这种差别叫“茚基效应”。' },
      ],
    },
    {
      id: 'law', label: 'PR₃ 的浓度',
      options: [
        { label: '缔合机理（实际）', text: '决速步里有 PR₃，速率与配合物浓度、PR₃ 浓度都成正比；换一种 PR₃，速率也跟着变。' },
        { label: '如果先放走 CO', jump: 'carbonyl-substitution', dE: { TS1: 0.14 }, text: '解离机理的决速步里没有 PR₃，速率与它的浓度无关。18 电子的 Ni(CO)₄ 就是这样反应的，可以对照。' },
      ],
    },
    {
      id: 'life', label: 'η³ 中间体的寿命（部分争议）',
      options: [
        { label: '短寿命的中间体', text: 'η³ 处在一个浅的能量谷里，PR₃ 先结合，CO 后离开。图中按这种看法画。有些别的茚基配合物停留在 η³，能直接测出结构，说明这种结合方式确实存在。' },
        { label: '几乎不停留', dE: { I: 0.09 }, text: '另一种看法是：在这类反应中谷很浅，甚至没有谷，滑移只是过渡态附近的一种形状，不完全的滑移（介于 η⁵ 与 η³ 之间）也够用。二级速率方程分不清这两种情况。' },
      ],
    },
  ],
  caveats: [
    'η³ 中间体的寿命存在争议：这个反应中它是由动力学推断的，没有直接观察到（待核实）。环的滑移与 PR₃ 的进入是否完全同步，也只是示意。',
    '实际的 η⁵-茚基配合物本来就略微偏向 C1–C3 一侧，η⁵ 与 η³ 之间是连续变化的。',
    'PR₃ 从 C2 一侧进入、CO 从另一侧离开，是为了看清楚而选的方向，没有对照计算结果（待核实）。',
    '茚基的一个负电荷由几个碳平分：η⁵ 时标在五元环中心，η³ 时标在 C1–C2–C3 中间。配位的 CO 中，C 标“−”、O 标“+”是 Lewis 结构的形式电荷。',
    '从 Rh–C7a 出发的弯箭头表示环收回的那一对电子，它原来由 C3a、C7a 与 Rh 共用，并不只属于一根键。',
    '10⁸ 倍这个数字按通常的说法给出，所引论文只核对了题录，没有读全文（待核实）。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
