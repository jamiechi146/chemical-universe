import type { Keyframe, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { lp3 } from '../../organic/helpers.ts';
import type { Pos } from '../helpers.ts';

/*
 * CO2 + OH− → HCO3− (default) and CO2 + 2 H2O → H2CO3 + H2O (variant: the second water relays the proton through a
 * six-membered ring C–O–H···O–H···O). Everything heavy lies in the xy plane; C at the origin, the nucleophile comes
 * along +x. O–C–O closes from 180° to 126°. C=O 1.16 (CO2) → 1.25 Å, C–OH 1.40 Å (bicarbonate).
 */
const co2 = (ang: number, r1: number, r2: number, tilt = 0): Pos => {
  const h = (ang / 2) * D2R;
  const d = (s: number): Vec3 => { const a = Math.PI + s * h + tilt * D2R; return [Math.cos(a), Math.sin(a), 0]; };
  return { C: [0, 0, 0], Oa: vfrom([0, 0, 0], d(-1), r1), Ob: vfrom([0, 0, 0], d(1), r2) };
};
const base = (ang: number, r1: number, r2: number, x: number): Pos => ({ ...co2(ang, r1, r2), O: [x, 0, 0], H: vfrom([x, 0, 0], [0.35, -0.94, 0], 0.97) });
const F: Pos[] = [base(180, 1.16, 1.16, 2.9), base(152, 1.2, 1.2, 2.05), base(128, 1.25, 1.25, 1.42)];

/* six-membered relay: C, O (attacks), Hp, Ow (relay), Hq, Oa (accepts) */
interface R { ang: number; ra: number; rb: number; o: Vec3; hp: number; ow: Vec3; hq: number }
function relay(g: R): Pos {
  const p: Pos = { ...co2(g.ang, g.ra, g.rb), O: g.o, W: g.ow };
  const mix = (A: Vec3, B: Vec3, d: number) => vfrom(A, vadd(B, vmul(A, -1)), d);
  p.Hp = mix(p.O, p.W, g.hp);
  p.Hq = mix(p.W, p.Oa, g.hq);
  p.H = vfrom(p.O, vnorm([0.6, -0.55, 0.58]), 0.97);
  p.Wh = vfrom(p.W, vnorm([0.45, 0.6, -0.66]), 0.97);
  return p;
}
const G: Pos[] = [
  relay({ ang: 178, ra: 1.17, rb: 1.16, o: [2.7, 0.1, 0], hp: 0.98, ow: [2.3, 2.85, 0], hq: 0.98 }),
  relay({ ang: 148, ra: 1.24, rb: 1.19, o: [1.62, 0.05, 0], hp: 1.2, ow: [1.75, 2.42, 0], hq: 1.22 }),
  relay({ ang: 126, ra: 1.34, rb: 1.21, o: [1.35, 0.0, 0], hp: 1.72, ow: [1.85, 2.65, 0], hq: 1.7 }),
];

const orbs = [
  {
    id: 'pi',
    lobes: [
      { at: 'O', toward: 'C', len: 1.3, w: 0.9, ph: 1 as const },
      { at: 'C', toward: 'O', len: 1.0, w: 0.8, ph: 1 as const }, { at: 'C', away: 'O', len: 0.8, w: 0.65, ph: -1 as const },
      { at: 'Oa', dir: [1, 0, 0] as Vec3, len: 0.75, w: 0.6, ph: -1 as const }, { at: 'Oa', dir: [-1, 0, 0] as Vec3, len: 0.75, w: 0.6, ph: 1 as const },
      { at: 'Ob', dir: [1, 0, 0] as Vec3, len: 0.75, w: 0.6, ph: -1 as const }, { at: 'Ob', dir: [-1, 0, 0] as Vec3, len: 0.75, w: 0.6, ph: 1 as const },
    ],
  },
];

const neutral: Partial<ReactionBody> = {
  equation: 'CO₂ + 2H₂O → H₂CO₃ + H₂O（一个水分子传递质子）',
  netCharge: 0,
  atoms: [{ id: 'C', el: 'C' }, { id: 'Oa', el: 'O' }, { id: 'Ob', el: 'O' }, { id: 'O', el: 'O' }, { id: 'H', el: 'H' }, { id: 'Hp', el: 'H' }, { id: 'W', el: 'O' }, { id: 'Hq', el: 'H' }, { id: 'Wh', el: 'H' }],
  bonds: [
    { a: 'C', b: 'Oa', o: 2, ref: 'W' }, { a: 'C', b: 'Ob', o: 2 }, { a: 'C', b: 'O', o: 0 }, { a: 'O', b: 'H', o: 1 }, { a: 'O', b: 'Hp', o: 1 },
    { a: 'W', b: 'Hp', o: 0 }, { a: 'W', b: 'Hq', o: 1 }, { a: 'W', b: 'Wh', o: 1 }, { a: 'Oa', b: 'Hq', o: 0 },
  ],
  lps: [
    { id: 'o1', atom: 'O', toward: 'C' }, { id: 'o2', atom: 'O', opp: ['H', 'Hp', 'C'] }, { id: 'o3', atom: 'O', toward: 'Hp', on: 0 },
    { id: 'w1', atom: 'W', toward: 'Hp' }, { id: 'w2', atom: 'W', opp: ['Hp', 'Hq', 'Wh'] }, { id: 'w3', atom: 'W', toward: 'Hq', on: 0 },
    { id: 'a1', atom: 'Oa', toward: 'Hq' }, { id: 'a2', atom: 'Oa', away: 'C', ang: 60, az: 180, ref: 'Hq' }, { id: 'a3', atom: 'Oa', away: 'C', ang: 65, az: 110, ref: 'Hq', on: 0 },
    { id: 'b1', atom: 'Ob', away: 'C', ang: 60, az: 0, ref: 'O' }, { id: 'b2', atom: 'Ob', away: 'C', ang: 60, az: 180, ref: 'O' },
  ],
  orbitals: orbs,
  arrows: [
    { id: 'att', from: { lp: 'o1' }, to: { atom: 'C' }, side: [0, -1, 0] },
    { id: 'pi', from: { bond: ['C', 'Oa'] }, to: { atom: 'Hq' }, side: [-0.5, 0.8, 0], bend: 0.5 },
    { id: 'q', from: { bond: ['W', 'Hq'] }, to: { atom: 'W' }, side: [0, 1, 0] },
    { id: 'w', from: { lp: 'w1' }, to: { atom: 'Hp' }, side: [1, 0, 0] },
    { id: 'p', from: { bond: ['O', 'Hp'] }, to: { atom: 'O' }, side: [1, 0, 0] },
  ],
  keyframes: [
    {
      title: '反应物：CO₂ 与两个水分子', ep: 0, pos: G[0], q: { C: 'δ+' }, arrows: ['att', 'pi', 'q', 'w', 'p'], orbs: ['pi'],
      text: '水的亲核性比 OH⁻ 弱得多。水进攻 C 时，自己的质子必须同时离开，CO₂ 的氧也需要得到质子。第二个水分子把两件事连在一起，形成六元环。',
      orb: '水的孤对电子与 CO₂ 的 π*（C 上系数最大）同相重叠。',
    },
    {
      title: '过渡态：六元环中的协同转移', ts: true, ep: 0.5, pos: G[1], q: { O: 'δ+', Oa: 'δ−' }, arrows: ['att', 'pi', 'q', 'w', 'p'], orbs: ['pi'],
      bonds: { 'C-O': 0.5, 'C-Oa': 1.5, 'O-Hp': 0.5, 'W-Hp': 0.5, 'W-Hq': 0.5, 'Oa-Hq': 0.5 }, lp: { o1: 0.5, o3: 0.5, w1: 0.5, w3: 0.5, a3: 0.2 },
      text: 'C–O 键形成的同时，两个质子沿环移动：一个从进攻的水转给中间的水，另一个从中间的水转给 CO₂ 的氧。没有电荷分离，但能垒仍然不低，所以 CO₂ 溶于水后变成碳酸很慢。',
      orb: '六个原子连成环，电子依次移动一位。',
    },
    {
      title: '产物：H₂CO₃ 与 H₂O', ep: 1, pos: G[2],
      bonds: { 'C-O': 1, 'C-Oa': 1, 'O-Hp': 0, 'W-Hp': 1, 'W-Hq': 0, 'Oa-Hq': 1 }, lp: { o1: 0, o3: 1, w1: 0, w3: 1, a3: 1, a1: 0 },
      text: '生成碳酸，传递质子的水复原。碳酸不如 CO₂ + H₂O 稳定，所以溶液中大部分仍是 CO₂ 分子。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.2, type: 'R', label: 'CO₂ + H₂O' }, { id: 'TS', x: 0.5, E: 0.92, type: 'TS', label: '‡' }, { id: 'P', x: 1, E: 0.32, type: 'P', label: 'H₂CO₃' }] },
};

const keyframes: Keyframe[] = [
  {
    title: '反应物：直线形的 CO₂ 与 OH⁻', ep: 0, pos: F[0], q: { O: '−', C: 'δ+' }, arrows: ['att', 'pi'], orbs: ['pi'],
    text: 'CO₂ 没有整体极性，但两个氧都从 C 拉走电子，C 带部分正电荷，是亲电中心。OH⁻ 是强亲核试剂。',
    orb: 'OH⁻ 的孤对电子（HOMO）与 CO₂ 的 π*（LUMO，C 上系数最大）同相重叠。',
  },
  {
    title: '过渡态：C–O 键形成，CO₂ 弯曲', ts: true, ep: 0.42, pos: F[1], q: { O: 'δ−', Ob: 'δ−' }, arrows: ['att', 'pi'], orbs: ['pi'],
    bonds: { 'C-O': 0.4, 'C-Ob': 1.6 }, lp: { o1: 0.6, b3: 0.4 },
    text: 'O–C–O 从 180° 开始弯曲。弯曲使 π* 的能量降低，更容易接受电子。',
    orb: 'π* 得到电子，C=O 的 π 键减弱，电子移到氧上。',
  },
  {
    title: '产物：碳酸氢根 HCO₃⁻', ep: 1, pos: F[2], q: { Ob: '−' },
    bonds: { 'C-O': 1, 'C-Ob': 1 }, lp: { o1: 0, b3: 1 },
    text: 'C 变成平面三角形。负电荷其实由两个不带 H 的氧平均分担，两条 C–O 键一样长；图中的单键和双键只是其中一个共振式。',
  },
];

const rx: Reaction = {
  id: 'co2-hydration',
  module: 'acid-base',
  equation: 'CO₂ + OH⁻ → HCO₃⁻',
  netCharge: -1,
  view: { target: [0.6, 0, 0], dir: [0.12, 0.25, 1], dist: 9 },
  atoms: [{ id: 'C', el: 'C' }, { id: 'Oa', el: 'O' }, { id: 'Ob', el: 'O' }, { id: 'O', el: 'O' }, { id: 'H', el: 'H' }],
  bonds: [{ a: 'C', b: 'Oa', o: 2 }, { a: 'C', b: 'Ob', o: 2 }, { a: 'C', b: 'O', o: 0 }, { a: 'O', b: 'H', o: 1 }],
  lps: [
    { id: 'o1', atom: 'O', toward: 'C' }, { id: 'o2', atom: 'O', tet: ['C', 'H'], k: 0 }, { id: 'o3', atom: 'O', tet: ['C', 'H'], k: 1 },
    { id: 'a1', atom: 'Oa', away: 'C', ang: 60, az: 0, ref: 'O' }, { id: 'a2', atom: 'Oa', away: 'C', ang: 60, az: 180, ref: 'O' },
    ...lp3('Ob', 'C', [1, 0, 0]).map((l, i) => ({ ...l, id: `b${i + 1}`, ...(i === 2 ? { on: 0 } : {}) })),
  ],
  orbitals: orbs,
  arrows: [
    { id: 'att', from: { lp: 'o1' }, to: { atom: 'C' }, side: [0, 1, 0], bend: 0.7 },
    { id: 'pi', from: { bond: ['C', 'Ob'] }, to: { atom: 'Ob' }, side: [-1, 0, 0] },
  ],
  keyframes,
  profile: { points: [{ id: 'R', x: 0, E: 0.55, type: 'R', label: 'CO₂ + OH⁻' }, { id: 'TS', x: 0.42, E: 0.82, type: 'TS', label: '‡' }, { id: 'P', x: 1, E: 0.12, type: 'P', label: 'HCO₃⁻' }] },
  variantFactor: 'nu',
  variants: { water: neutral },
  factors: [
    {
      id: 'nu', label: '亲核试剂',
      options: [
        { label: 'OH⁻（碱性溶液）', text: '亲核性强，反应快，而且生成稳定的 HCO₃⁻。碱性溶液吸收 CO₂ 就靠这条路径。' },
        { label: 'H₂O（中性、酸性溶液）', variant: 'water', text: '亲核性弱，还要同时转移质子，反应慢得多，生成的 H₂CO₃ 也不稳定。' },
      ],
    },
    {
      id: 'cat', label: '催化剂',
      options: [
        { label: '无', text: '不催化时，中性水中的反应需要几十秒的量级（待核实）。' },
        { label: '碳酸酐酶', dE: { TS: -0.3 }, text: '酶里的 Zn²⁺ 使配位水失去质子，变成 Zn–OH⁻，相当于在中性条件下提供了一个 OH⁻，反应快得多。红细胞靠它运输 CO₂。' },
      ],
    },
  ],
  caveats: [
    '水的路径中，参与传递质子的水分子可能不止一个；图中用两个水分子的模型（一个进攻、一个传递）。计算研究对最合适的数目说法不一（待核实）。',
    'HCO₃⁻ 中两个氧等价，图中只画了一个共振式。',
    '键长、键角取典型值，能量图为定性示意。',
  ],
};
export default rx;
