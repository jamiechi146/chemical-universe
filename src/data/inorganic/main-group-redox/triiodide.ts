import type { Reaction } from '../../../engine/types.ts';
import { hal3, halSpec, sigmaStar, type Pos } from '../helpers.ts';

/* I2 + I− ⇌ I3− on the x axis: I3 (iodide, left) attacks I1; I1–I2 is the iodine molecule. I–I 2.67 Å (I2), 2.92 Å (I3−). */
const f = (l: number, r: number): Pos => ({ I3: [-l, 0, 0], I1: [0, 0, 0], I2: [r, 0, 0] });
const F = [f(4.4, 2.67), f(3.5, 2.74), f(2.92, 2.92)];

const rx: Reaction = {
  id: 'triiodide',
  module: 'main-group-redox',
  equation: 'I₂ + I⁻ ⇌ I₃⁻',
  netCharge: -1,
  view: { target: [0, 0, 0], dir: [0.15, 0.35, 1], dist: 10 },
  atoms: ['I1', 'I2', 'I3'].map((id) => ({ id, el: 'I' })),
  bonds: [{ a: 'I1', b: 'I2', o: 1 }, { a: 'I3', b: 'I1', o: 0 }],
  lps: [...hal3('I1', 'I2').map((l) => ({ ...l, id: 'a' + l.id })), ...hal3('I2', 'I1').map((l) => ({ ...l, id: 'b' + l.id })), ...hal3('I3', 'I1').map((l) => ({ ...l, id: 'c' + l.id })), { id: 'd', atom: 'I3', toward: 'I1' }],
  special: [{ kind: '3c4e', atoms: ['I3', 'I1', 'I2'] }],
  orbitals: [
    sigmaStar('sn', 'I3', 'I1', 'I2', 1.1),
    {
      id: 'nb', lobes: [
        { at: 'I3', dir: [-1, 0, 0], len: 0.88, w: 0.8, ph: 1 }, { at: 'I3', dir: [1, 0, 0], len: 0.85, w: 0.75, ph: -1 },
        { at: 'I2', dir: [1, 0, 0], len: 0.88, w: 0.8, ph: 1 }, { at: 'I2', dir: [-1, 0, 0], len: 0.85, w: 0.75, ph: -1 },
      ],
    },
  ],
  arrows: [{ id: 'a', from: { lp: 'd' }, to: { atom: 'I1' }, side: [0, 1, 0] }],
  keyframes: [
    {
      title: '反应物：I₂ 与 I⁻', ep: 0, pos: F[0], q: { I3: '−' }, arrows: ['a'], orbs: ['sn'],
      text: 'I₂ 在水中溶解很少。I⁻ 是 Lewis 碱，I₂ 是 Lewis 酸：它没有空的 p 轨道，接受电子的是能量很低的 σ* 轨道。',
      orb: 'I⁻ 的孤对电子（HOMO）沿 I–I 键的延长线，与 I₂ 的 σ*（LUMO）同相重叠。σ* 的大瓣朝向键轴外侧，所以产物是直线形。',
    },
    {
      title: '过渡态：I⁻ 靠近', ts: true, ep: 0.45, pos: F[1], q: { I3: 'δ−', I2: 'δ−' }, arrows: ['a'], orbs: ['sn'], bonds: { 'I3-I1': 0.4 }, lp: { d: 0.6 },
      lpSpec: Object.fromEntries(Object.entries(halSpec('I1', 'I2', 80)).map(([k, v]) => ['a' + k, v])),
      text: '没有键需要断开，几乎没有能垒，两个粒子一相遇就结合。', orb: '电子流进 σ*，原来的 I–I 键被削弱、变长。',
    },
    {
      title: '产物：直线形的 I₃⁻', ep: 1, pos: F[2], q: { I1: '−' }, orbs: ['nb'], bonds: { 'I3-I1': 1 }, lp: { d: 0 },
      lpSpec: Object.fromEntries(Object.entries(halSpec('I1', 'I2', 90)).map(([k, v]) => ['a' + k, v])),
      text: '两条 I–I 键变得一样长，都比 I₂ 中的长：三个原子共用两对电子，每条键只有约半对的强度。中间的 I 还有三对孤对电子，占据赤道面。形式电荷“−”标在中间，实际上负电荷主要在两端。',
      orb: '第二对电子填在非键轨道里，它只分布在两端的 I 上，中间的 I 是节面。这就是负电荷集中在两端的原因。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.55, type: 'R', label: 'I₂ + I⁻' }, { id: 'TS', x: 0.45, E: 0.6, type: 'TS', label: '‡' }, { id: 'P', x: 1, E: 0.3, type: 'P', label: 'I₃⁻' }] },
  factors: [
    {
      id: 'x', label: '卤离子',
      options: [
        { label: 'I⁻', text: 'I⁻ 体积大、容易极化，HOMO 能量最高，结合最强，所以 I₂ 易溶于 KI 溶液，呈棕色。' },
        { label: 'Br⁻', dE: { P: 0.12 }, text: '也能生成 [I–I–Br]⁻，但结合较弱。' },
        { label: 'F⁻', dE: { P: 0.32 }, text: 'F⁻ 在水中被水分子紧紧包围，孤对电子能量又低，基本不与 I₂ 结合。' },
      ],
    },
    {
      id: 'use', label: '向平衡中加入别的物质',
      options: [
        { label: '不加', text: '平衡混合物中，I₂、I⁻、I₃⁻ 同时存在。' },
        { label: '硫代硫酸钠', dE: { P: 0.05 }, jump: 'iodine-thiosulfate', text: 'S₂O₃²⁻ 消耗 I₂，平衡向左移动，I₃⁻ 不断放出 I₂，直到棕色褪去。所以滴定时 I₃⁻ 与 I₂ 的作用相同。' },
      ],
    },
  ],
  caveats: [
    '“三中心四电子键”不需要 5d 轨道参与；早期教材写成 sp³d 杂化。',
    '在晶体中，I₃⁻ 的两条键受阳离子影响，不一定等长。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
