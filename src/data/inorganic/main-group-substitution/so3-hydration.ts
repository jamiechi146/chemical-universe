import type { Keyframe, OrbitalDef, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { crown, type Pos } from '../helpers.ts';

/*
 * SO3 + 2 H2O → H2SO4 + H2O through a six-membered ring S–O–H···O–H···O (default); one water only (variant): four-membered
 * ring. S at the origin, the attacking water on +x, the accepting oxygen Oa above (+y), Ob/Oc behind.
 * Lengths (Å): S=O 1.42, S–OH 1.57.
 */
const mix = (A: Vec3, B: Vec3, d: number) => vfrom(A, vadd(B, vmul(A, -1)), d);
const core = (th: number, ra: number, ox: number): Pos => {
  const [a, b, c] = crown(3, th, 0);
  return { S: [0, 0, 0], Oa: vmul(a, ra), Ob: vmul(b, 1.42), Oc: vmul(c, 1.42), O: [ox, 0, 0], H: vfrom([ox, 0, 0], vnorm([0.55, -0.55, 0.63]), 0.97) };
};
function relay(th: number, ra: number, ox: number, hp: number, w: Vec3, hq: number): Pos {
  const p: Pos = { ...core(th, ra, ox), W: w };
  p.Hp = mix(p.O, w, hp);
  p.Hq = mix(w, p.Oa, hq);
  p.Wh = vfrom(w, vnorm([0.45, 0.6, -0.66]), 0.97);
  return p;
}
const F: Pos[] = [relay(92, 1.42, 2.6, 0.98, [2.15, 2.75, 0], 0.98), relay(99, 1.48, 1.85, 1.18, [1.7, 2.4, 0], 1.2), relay(107, 1.57, 1.57, 1.72, [1.9, 2.65, 0], 1.68)];
const direct = (th: number, ra: number, ox: number, h: Vec3): Pos => ({ ...core(th, ra, ox), Hp: h });
const G: Pos[] = [direct(92, 1.42, 2.6, [2.35, 0.94, 0]), direct(98, 1.5, 1.8, [1.05, 1.12, 0]), direct(107, 1.57, 1.57, vfrom(vmul(crown(1, 107, 0)[0], 1.57), vnorm([0.75, 0.66, 0]), 0.97))];

const pi: OrbitalDef = {
  id: 'pi',
  lobes: [
    { at: 'O', toward: 'S', len: 1.3, w: 0.85, ph: 1 }, { at: 'S', dir: [1, 0, 0], len: 1.25, w: 0.95, ph: 1 }, { at: 'S', dir: [-1, 0, 0], len: 1.15, w: 0.9, ph: -1 },
    ...['Oa', 'Ob', 'Oc'].flatMap((a) => [{ at: a, dir: [1, 0, 0] as Vec3, len: 0.6, w: 0.5, ph: -1 as const }, { at: a, dir: [-1, 0, 0] as Vec3, len: 0.6, w: 0.5, ph: 1 as const }]),
  ],
};
const so = ['Ob', 'Oc'].flatMap((o) => [{ id: `${o}1`, atom: o, away: 'S', ang: 60, az: 0, ref: 'O' }, { id: `${o}2`, atom: o, away: 'S', ang: 60, az: 180, ref: 'O' }]);

const one: Partial<ReactionBody> = {
  equation: 'SO₃ + H₂O → H₂SO₄（只有一个水分子参与）',
  atoms: [{ id: 'S', el: 'S' }, ...['Oa', 'Ob', 'Oc', 'O'].map((id) => ({ id, el: 'O' })), { id: 'H', el: 'H' }, { id: 'Hp', el: 'H' }],
  bonds: [{ a: 'S', b: 'Oa', o: 2 }, { a: 'S', b: 'Ob', o: 2 }, { a: 'S', b: 'Oc', o: 2 }, { a: 'S', b: 'O', o: 0 }, { a: 'O', b: 'H', o: 1 }, { a: 'O', b: 'Hp', o: 1 }, { a: 'Oa', b: 'Hp', o: 0 }],
  lps: [
    { id: 'o1', atom: 'O', toward: 'S' }, { id: 'o2', atom: 'O', opp: ['H', 'Hp', 'S'] }, { id: 'o3', atom: 'O', toward: 'Hp', on: 0 },
    { id: 'a1', atom: 'Oa', away: 'S', ang: 65, az: 120, ref: 'Hp' }, { id: 'a2', atom: 'Oa', away: 'S', ang: 65, az: 240, ref: 'Hp' }, ...so,
  ],
  orbitals: [pi],
  arrows: [
    { id: 'att', from: { lp: 'o1' }, to: { atom: 'S' }, side: [0, -1, 0] },
    { id: 'pi', from: { bond: ['S', 'Oa'] }, to: { atom: 'Hp' }, side: [0, 1, 0], bend: 0.6 },
    { id: 'p', from: { bond: ['O', 'Hp'] }, to: { atom: 'O' }, side: [1, 0.5, 0] },
  ],
  keyframes: [
    { title: '反应物：SO₃ 与一个水分子', ep: 0, pos: G[0], q: { S: 'δ+' }, arrows: ['att', 'pi', 'p'], orbs: ['pi'], text: '水的氧要接近 S，它的一个质子又要同时跳到旁边的氧上。', orb: '水的孤对电子与 SO₃ 的 π*（S 上系数最大）同相重叠。' },
    {
      title: '过渡态：绷紧的四元环', ts: true, ep: 0.5, pos: G[1], q: { O: 'δ+', Oa: 'δ−' }, arrows: ['att', 'pi', 'p'], orbs: ['pi'],
      bonds: { 'S-O': 0.5, 'S-Oa': 1.5, 'O-Hp': 0.5, 'Oa-Hp': 0.5 }, lp: { o1: 0.5, o3: 0.5 },
      text: 'S、O、H、O 四个原子挤成环，O–H–O 的角度很小，质子得不到好的重叠，能垒很高。', orb: '质子转移最喜欢 O–H–O 接近直线，四元环做不到。',
    },
    { title: '产物：H₂SO₄', ep: 1, pos: G[2], bonds: { 'S-O': 1, 'S-Oa': 1, 'O-Hp': 0, 'Oa-Hp': 1 }, lp: { o1: 0, o3: 1 }, text: '产物相同，但这条路太慢，实际上走不通。' },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.55, type: 'R', label: 'SO₃ + H₂O' }, { id: 'TS', x: 0.5, E: 0.95, type: 'TS', label: '四元环‡' }, { id: 'P', x: 1, E: 0.12, type: 'P', label: 'H₂SO₄' }] },
};

const all = ['att', 'pi', 'q', 'w', 'p'];
const keyframes: Keyframe[] = [
  {
    title: '反应物：SO₃ 与两个水分子', ep: 0, pos: F[0], q: { S: 'δ+' }, arrows: all, orbs: ['pi'],
    text: 'SO₃ 是平面三角形，三个氧都从 S 拉走电子，S 缺电子。两个水分子与它靠氢键连成环：一个准备进攻，另一个准备传递质子。',
    orb: '水的孤对电子（HOMO）垂直于 SO₃ 平面，与它的 π*（LUMO，S 上系数最大）同相重叠。',
  },
  {
    title: '过渡态：六元环中的质子接力', ts: true, ep: 0.45, pos: F[1], q: { O: 'δ+', Oa: 'δ−' }, arrows: all, orbs: ['pi'],
    bonds: { 'S-O': 0.5, 'S-Oa': 1.5, 'O-Hp': 0.5, 'W-Hp': 0.5, 'W-Hq': 0.5, 'Oa-Hq': 0.5 }, lp: { o1: 0.5, o3: 0.5, w1: 0.5, w3: 0.5 },
    text: 'S–O 键形成的同时，两个质子沿环各移动一步。六元环里 O–H–O 可以接近直线，几乎没有张力，所以能垒很低。',
    orb: '六个原子连成环，电子依次移动一位，没有哪个原子需要承担很大的电荷。',
  },
  {
    title: '产物：H₂SO₄ 与 H₂O', ep: 1, pos: F[2], bonds: { 'S-O': 1, 'S-Oa': 1, 'O-Hp': 0, 'W-Hp': 1, 'W-Hq': 0, 'Oa-Hq': 1 }, lp: { o1: 0, o3: 1, w1: 0, w3: 1 },
    text: '生成硫酸，传递质子的水复原，它相当于催化剂。S 变成四面体，反应放出大量的热。',
  },
];

const rx: Reaction = {
  id: 'so3-hydration',
  module: 'main-group-substitution',
  equation: 'SO₃ + 2H₂O → H₂SO₄ + H₂O',
  netCharge: 0,
  view: { target: [0.7, 0.7, 0], dir: [0.25, 0.25, 1], dist: 9.5 },
  atoms: [{ id: 'S', el: 'S' }, ...['Oa', 'Ob', 'Oc', 'O'].map((id) => ({ id, el: 'O' })), { id: 'H', el: 'H' }, { id: 'Hp', el: 'H' }, { id: 'W', el: 'O' }, { id: 'Hq', el: 'H' }, { id: 'Wh', el: 'H' }],
  bonds: [
    { a: 'S', b: 'Oa', o: 2 }, { a: 'S', b: 'Ob', o: 2 }, { a: 'S', b: 'Oc', o: 2 }, { a: 'S', b: 'O', o: 0 }, { a: 'O', b: 'H', o: 1 }, { a: 'O', b: 'Hp', o: 1 },
    { a: 'W', b: 'Hp', o: 0 }, { a: 'W', b: 'Hq', o: 1 }, { a: 'W', b: 'Wh', o: 1 }, { a: 'Oa', b: 'Hq', o: 0 },
  ],
  lps: [
    { id: 'o1', atom: 'O', toward: 'S' }, { id: 'o2', atom: 'O', opp: ['H', 'Hp', 'S'] }, { id: 'o3', atom: 'O', toward: 'Hp', on: 0 },
    { id: 'w1', atom: 'W', toward: 'Hp' }, { id: 'w2', atom: 'W', opp: ['Hp', 'Hq', 'Wh'] }, { id: 'w3', atom: 'W', toward: 'Hq', on: 0 },
    { id: 'a1', atom: 'Oa', away: 'S', ang: 65, az: 120, ref: 'Hq' }, { id: 'a2', atom: 'Oa', away: 'S', ang: 65, az: 240, ref: 'Hq' }, ...so,
  ],
  orbitals: [pi],
  arrows: [
    { id: 'att', from: { lp: 'o1' }, to: { atom: 'S' }, side: [0, -1, 0] },
    { id: 'pi', from: { bond: ['S', 'Oa'] }, to: { atom: 'Hq' }, side: [-0.5, 0.8, 0], bend: 0.5 },
    { id: 'q', from: { bond: ['W', 'Hq'] }, to: { atom: 'W' }, side: [0, 1, 0] },
    { id: 'w', from: { lp: 'w1' }, to: { atom: 'Hp' }, side: [1, 0, 0] },
    { id: 'p', from: { bond: ['O', 'Hp'] }, to: { atom: 'O' }, side: [1, 0, 0] },
  ],
  keyframes,
  profile: { points: [{ id: 'R', x: 0, E: 0.5, type: 'R', label: 'SO₃ + 2H₂O' }, { id: 'TS', x: 0.45, E: 0.66, type: 'TS', label: '六元环‡' }, { id: 'P', x: 1, E: 0.1, type: 'P', label: 'H₂SO₄' }] },
  variantFactor: 'n',
  variants: { one },
  factors: [
    {
      id: 'n', label: '参与的水分子数',
      options: [
        { label: '两个', text: '六元环，张力小，能垒低。实验测得气相反应的速率与水蒸气浓度的平方成正比，与两个水分子参与的机理一致。' },
        { label: '一个', variant: 'one', text: '四元环，张力大，能垒高得多。' },
      ],
    },
    {
      id: 'abs', label: '工业上用什么吸收 SO₃',
      options: [
        { label: '直接用水', text: '反应放热剧烈，生成的硫酸变成细小的酸雾，很难收集。' },
        { label: '98% 的浓硫酸', dE: { P: 0.04 }, jump: 'contact-process', text: 'SO₃ 溶进浓硫酸，生成焦硫酸 H₂S₂O₇，再加水稀释，不产生酸雾。接触法采用这种做法。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：参与反应的水分子数。气相实验支持两个；三个以上的水分子，以及云滴表面和溶液中的情况，计算研究的结论不完全一致。',
    'S=O 按常用写法画成双键，S 周围超过 8 个电子；也可以写成电荷分离的形式，三个 S–O 键完全等价。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
