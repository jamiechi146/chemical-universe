import type { CycleDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { hal3, halSpec, protonOrbs, sigmaStar, type Pos } from '../helpers.ts';

/*
 * 2 H2O2 → 2 H2O + O2, catalysed by iodide. Atoms: H1–O1–O2–H2 (first peroxide), H3–O3–O4–H4 (second peroxide), I.
 *   1  I− + O1–O2 (SN2 at oxygen)            → HO1–I + −O2H2
 *   2  −O2H2 + H3–O3                         → H2O (O2) + −O3–O4H4
 *   3  −O3–O4H4 + I–O1                       → I–O3–O4H4 + −O1H1
 *   4  −O1H1 + H4–O4–O3–I (elimination)      → H2O (O1) + O3=O4 + I−
 * Lengths (Å): O–O 1.47 (H2O2), 1.21 (O2); O–I 1.99.
 */
const h = (O: Vec3, d: Vec3, r = 0.96): Vec3 => vfrom(O, vnorm(d), r);
interface G { i: Vec3; o1: Vec3; h1: Vec3; o2: Vec3; h2: Vec3; o3: Vec3; o4: Vec3; h3: Vec3; h4: Vec3 }
const f = (g: G): Pos => ({ I: g.i, O1: g.o1, H1: g.h1, O2: g.o2, H2: g.h2, O3: g.o3, O4: g.o4, H3: g.h3, H4: g.h4 });
const D43: Vec3 = vnorm([-0.31, -0.95, 0]);
const E4: Vec3 = [0.3, -0.31, 0.9];
/* second peroxide while it waits above */
const W3: Vec3 = [-1.7, 4.4, 0];
const W4: Vec3 = vadd(W3, vmul(vnorm([-0.95, 0.31, 0]), 1.47));
const wait = { o3: W3, o4: W4, h3: h(W3, [0.35, -0.5, 0.79]), h4: h(W4, [-0.1, -0.75, 0.66]) };
/* hydroxide that takes H3: it approaches along the O3–H3 bond */
const A3: Vec3 = vnorm([0.62, -0.78, 0]);
const give = (hh: number, q: number) => {
  const o2 = vfrom(W3, A3, q);
  return { o2, h3: vfrom(W3, A3, hh), h2: h(o2, [0.7, 0.35, 0.62]) };
};
/* HOO− on the far side of iodine, then IOOH */
const hoo = (x: number, oo: number, hh = 0.97) => {
  const o3: Vec3 = [x, 0, 0];
  const o4 = vfrom(o3, D43, oo);
  return { o3, o4, h4: vfrom(o4, vnorm(E4), hh) };
};
const I0: Vec3 = [-2, 0, 0];
const w2 = { o2: [2.2, 3.4, 0] as Vec3, h3: h([2.2, 3.4, 0], [-0.6, 0.45, 0.66]), h2: h([2.2, 3.4, 0], [0.75, 0.3, 0.6]) };
const e = hoo(-4.4, 1.47);
const e3 = hoo(-4.05, 1.46);
const e4 = hoo(-4.05, 1.32, 1.2);
const e5 = hoo(-4.05, 1.21);
const take = (o4: Vec3, q: number) => vfrom(o4, vnorm(E4), q);
const g3 = give(1.02, 2.65);
const g4 = give(1.22, 2.42);
const F: Pos[] = [
  f({ i: [-3.5, 0, 0], o1: [0, 0, 0], h1: h([0, 0, 0], [0.1, -0.6, 0.79]), o2: [1.47, 0, 0], h2: h([1.47, 0, 0], [0.1, 0.99, 0]), ...wait }),
  f({ i: [-2.5, 0, 0], o1: [0, 0, 0], h1: h([0, 0, 0], [0, -0.6, 0.8]), o2: [1.95, 0, 0], h2: h([1.95, 0, 0], [0.15, 0.98, 0]), ...wait }),
  f({ i: I0, o1: [-0.01, 0, 0], h1: h([0, 0, 0], [0.3, -0.6, 0.74]), ...wait, ...g3 }),
  f({ i: I0, o1: [-0.01, 0, 0], h1: h([0, 0, 0], [0.3, -0.6, 0.74]), ...wait, ...g4 }),
  f({ i: I0, o1: [-0.01, 0, 0], h1: h([0, 0, 0], [0.3, -0.6, 0.74]), ...w2, o3: [-4.7, 2.7, 0], o4: vfrom([-4.7, 2.7, 0], vnorm([-0.75, -0.66, 0]), 1.47), h4: h(vfrom([-4.7, 2.7, 0], vnorm([-0.75, -0.66, 0]), 1.47), [0.3, -0.45, 0.84]) }),
  f({ i: I0, o1: [0.28, 0, 0], h1: h([0.28, 0, 0], [0.25, -0.6, 0.76]), ...w2, o3: e.o3, o4: e.o4, h4: e.h4, h3: w2.h3 }),
  f({ i: I0, o1: [-2.2, -2.6, 2.2], h1: h([-2.2, -2.6, 2.2], [0.6, -0.5, 0.62]), ...w2, o3: e3.o3, o4: e3.o4, h4: e3.h4 }),
  f({ i: [-1.65, 0, 0], o1: take(e4.o4, 2.42), h1: h(take(e4.o4, 2.42), [0.9, 0.3, 0.3]), ...w2, o3: e4.o3, o4: e4.o4, h4: e4.h4 }),
  f({ i: [0.2, 0, 0], o1: take(e5.o4, 3.1), h1: h(take(e5.o4, 3.1), [0.9, 0.3, 0.3]), ...w2, o3: e5.o3, o4: e5.o4, h4: take(e5.o4, 2.14) }),
];

const cycle: CycleDef = {
  title: '催化循环',
  nodes: [
    { id: 'i', label: 'I⁻', ox: 'I(−1)', ep: 0 },
    { id: 'hoi', label: 'HOI', ox: 'I(+1)', ep: 0.24 },
    { id: 'iooh', label: 'IOOH', ox: 'I(+1)', ep: 0.74 },
  ],
  steps: ['还原第一个 H₂O₂', '第二个 H₂O₂ 接上 I', '放出 O₂'],
};
const own = (o: string, a: string, b: string) => [0, 1].map((k) => ({ id: `${o}${'ab'[k]}`, atom: o, tet: [a, b] as [string, string], k: k as 0 | 1 }));

const rx: Reaction = {
  id: 'peroxide-iodide',
  module: 'main-group-redox',
  equation: '2H₂O₂ → 2H₂O + O₂（I⁻ 催化；第一步 H₂O₂ + I⁻ → HOI + OH⁻）',
  netCharge: -1,
  view: { target: [-1, 1, 0], dir: [0.15, 0.15, 1], dist: 14 },
  atoms: [{ id: 'I', el: 'I' }, { id: 'O1', el: 'O' }, { id: 'H1', el: 'H' }, { id: 'O2', el: 'O' }, { id: 'H2', el: 'H' }, { id: 'O3', el: 'O' }, { id: 'H3', el: 'H' }, { id: 'O4', el: 'O' }, { id: 'H4', el: 'H' }],
  bonds: [
    { a: 'O1', b: 'O2', o: 1 }, { a: 'O1', b: 'H1', o: 1 }, { a: 'O2', b: 'H2', o: 1 }, { a: 'O3', b: 'O4', o: 1 }, { a: 'O3', b: 'H3', o: 1 }, { a: 'O4', b: 'H4', o: 1 },
    { a: 'I', b: 'O1', o: 0 }, { a: 'O2', b: 'H3', o: 0 }, { a: 'I', b: 'O3', o: 0 }, { a: 'O1', b: 'H4', o: 0 },
  ],
  lps: [
    ...hal3('I', 'O1'), { id: 'i1', atom: 'I', toward: 'O1' }, ...own('O1', 'O2', 'H1'), { id: 'O1c', atom: 'O1', toward: 'I', on: 0 }, ...own('O2', 'O1', 'H2'), { id: 'O2c', atom: 'O2', toward: 'O1', on: 0 },
    ...own('O3', 'O4', 'H3'), { id: 'O3c', atom: 'O3', toward: 'H3', on: 0 }, ...own('O4', 'O3', 'H4'),
  ],
  orbitals: [
    sigmaStar('s1', 'I', 'O1', 'O2'), sigmaStar('s3', 'O3', 'I', 'O1'), { id: 'pt', lobes: protonOrbs('O3', 'H3', 'O2', 0.85), nodes: [{ between: ['O3', 'H3'], r: 0.5 }] },
  ],
  arrows: [
    { id: 'a1', from: { lp: 'i1' }, to: { atom: 'O1' }, side: [0, 1, 0] }, { id: 'l1', from: { bond: ['O1', 'O2'] }, to: { atom: 'O2' }, side: [0, -1, 0] },
    { id: 'b2', from: { lp: 'O2c' }, to: { atom: 'H3' }, side: [1, 0.5, 0] }, { id: 'l2', from: { bond: ['O3', 'H3'] }, to: { atom: 'O3' }, side: [1, 0.5, 0] },
    { id: 'a3', from: { lp: 'O3c' }, to: { atom: 'I' }, side: [0, 1, 0] }, { id: 'l3', from: { bond: ['I', 'O1'] }, to: { atom: 'O1' }, side: [0, 1, 0] },
    { id: 'b4', from: { lp: 'O1c' }, to: { atom: 'H4' }, side: [0, -1, 0] }, { id: 'p4', from: { bond: ['O4', 'H4'] }, to: { bond: ['O3', 'O4'] }, side: [-1, 0, 0.4] }, { id: 'l4', from: { bond: ['I', 'O3'] }, to: { atom: 'I' }, side: [0, 1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：I⁻ 与两个 H₂O₂', ep: 0, pos: F[0], q: { I: '−' }, arrows: ['a1', 'l1'], orbs: ['s1'],
      text: 'O–O 单键很弱，两个 O 上的孤对电子互相排斥。I⁻ 是软的强亲核试剂，可以从背面进攻其中一个 O。',
      orb: 'I⁻ 的孤对电子（HOMO）沿 O–O 键的延长线，与 O–O 的 σ*（LUMO）同相重叠。',
    },
    {
      title: '过渡态 1：O 上的 SN2（决速步）', ts: true, ep: 0.1, pos: F[1], q: { I: 'δ−', O2: 'δ−' }, arrows: ['a1', 'l1'], orbs: ['s1'], bonds: { 'I-O1': 0.5, 'O1-O2': 0.5 }, lp: { i1: 0.5, O2c: 0.5 },
      lpSpec: { O1a: { dir: [0, 0.92, 0.38] }, O1b: { dir: [0, -0.32, -0.95] } },
      text: 'I–O 键形成，O–O 键同时断开。这是最慢的一步，速率与 H₂O₂ 和 I⁻ 的浓度各成正比。', orb: '电子流进 σ*，O–O 键断开。',
    },
    {
      title: 'HOI 与 OH⁻', ep: 0.24, pos: F[2], q: { O2: '−' }, arrows: ['b2', 'l2'], orbs: ['pt'], bonds: { 'I-O1': 1, 'O1-O2': 0 }, lp: { i1: 0, O2c: 1 },
      lpSpec: { O1a: { tet: ['I', 'H1'], k: 0 }, O1b: { tet: ['I', 'H1'], k: 1 }, O2a: { tet: ['H3', 'H2'], k: 0 }, O2b: { tet: ['H3', 'H2'], k: 1 }, O2c: { toward: 'H3' } },
      text: 'I 的氧化数从 −1 升到 +1，H₂O₂ 的一半变成 OH⁻。第二个 H₂O₂ 的酸性比水强，把质子交给 OH⁻。', orb: 'OH⁻ 的孤对电子与 O–H 的 σ* 同相重叠。',
    },
    {
      title: '过渡态 2：质子转移', ts: true, ep: 0.33, pos: F[3], q: { O2: 'δ−', O3: 'δ−' }, arrows: ['b2', 'l2'], orbs: ['pt'], bonds: { 'O2-H3': 0.5, 'O3-H3': 0.5 }, lp: { O2c: 0.5, O3c: 0.5 },
      text: '生成第一个水分子和 HOO⁻。', orb: 'O–H 的电子对留给 O。',
    },
    {
      title: 'HOI、H₂O 与 HOO⁻', ep: 0.45, pos: F[4], q: { O3: '−', I: 'δ+' }, arrows: ['a3', 'l3'], orbs: ['s3'], bonds: { 'O2-H3': 1, 'O3-H3': 0 }, lp: { O2c: 0, O3c: 1 },
      lpSpec: { O3a: { tet: ['O4', 'I'], k: 0 }, O3b: { tet: ['O4', 'I'], k: 1 }, O3c: { toward: 'I' }, ...halSpec('I', 'O1') },
      text: 'HOI 中的 I 带部分正电荷，是亲电中心。HOO⁻ 移到 I 的另一侧。', orb: 'HOO⁻ 的孤对电子与 I–O 的 σ* 在 I 外侧同相重叠。',
    },
    {
      title: '过渡态 3：HOO⁻ 进攻 I', ts: true, ep: 0.58, pos: F[5], q: { O3: 'δ−', O1: 'δ−' }, arrows: ['a3', 'l3'], orbs: ['s3'], bonds: { 'I-O3': 0.5, 'I-O1': 0.5 }, lp: { O3c: 0.5, O1c: 0.5 }, lpSpec: halSpec('I', 'O1', 90),
      text: '第二个过氧化氢的 O 接到 I 上，原来的 OH⁻ 离开。', orb: '电子流进 I–O 的 σ*。',
    },
    {
      title: '中间体 IOOH 与 OH⁻', ep: 0.74, pos: F[6], q: { O1: '−' }, arrows: ['b4', 'p4', 'l4'], bonds: { 'I-O3': 1, 'I-O1': 0 }, lp: { O3c: 0, O1c: 1 },
      lpSpec: { ...halSpec('I', 'O3'), O1a: { tet: ['H4', 'H1'], k: 0 }, O1b: { tet: ['H4', 'H1'], k: 1 }, O1c: { toward: 'H4' } },
      text: '质谱实验中检测到过 IOOH 这种短寿命物种。',
    },
    {
      title: '过渡态 4：放出 O₂', ts: true, ep: 0.86, pos: F[7], q: { O1: 'δ−', I: 'δ−' }, arrows: ['b4', 'p4', 'l4'], bonds: { 'O1-H4': 0.5, 'O4-H4': 0.5, 'O3-O4': 1.5, 'I-O3': 0.5 }, lp: { O1c: 0.5, i1: 0.5 }, lpSpec: { i1: { toward: 'O3' } },
      text: '像 E2 消除：碱夺走质子，O–O 之间形成第二条键，I⁻ 带着电子对离开。',
    },
    {
      title: '产物：O₂、H₂O，I⁻ 复原', ep: 1, pos: F[8], q: { I: '−' }, bonds: { 'O1-H4': 1, 'O4-H4': 0, 'O3-O4': 2, 'I-O3': 0 }, lp: { O1c: 0, i1: 1 },
      lpSpec: { O3a: { away: 'O4', ang: 60, az: 0 }, O3b: { away: 'O4', ang: 60, az: 180 }, O4a: { away: 'O3', ang: 60, az: 0 }, O4b: { away: 'O3', ang: 60, az: 180 } },
      text: '第二个 H₂O₂ 被氧化成 O₂，I⁻ 回到原来的样子，可以开始下一轮，所以它是催化剂。一个 H₂O₂ 被还原，另一个被氧化，总的结果是 H₂O₂ 歧化。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.66, type: 'R', label: 'I⁻ + 2H₂O₂' }, { id: 'TS1', x: 0.1, E: 0.94, type: 'TS', label: 'SN2‡' }, { id: 'I1', x: 0.24, E: 0.6, type: 'I', label: 'HOI + OH⁻' },
      { id: 'TS2', x: 0.33, E: 0.65, type: 'TS', label: '‡' }, { id: 'I2', x: 0.45, E: 0.54, type: 'I', label: 'HOO⁻' }, { id: 'TS3', x: 0.58, E: 0.68, type: 'TS', label: '‡' },
      { id: 'I3', x: 0.74, E: 0.52, type: 'I', label: 'IOOH' }, { id: 'TS4', x: 0.86, E: 0.62, type: 'TS', label: '‡' }, { id: 'P', x: 1, E: 0.08, type: 'P', label: 'O₂ + 2H₂O' },
    ],
  },
  cycle,
  factors: [
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: '接近中性', text: 'HOI 主要去氧化第二个 H₂O₂，放出 O₂，I⁻ 是催化剂。' },
        { label: '酸性、I⁻ 充足', dE: { TS1: -0.05, I2: 0.12, TS3: 0.18, I3: 0.14, TS4: 0.14 }, jump: 'triiodide', text: 'HOI 更容易与 I⁻ 和 H⁺ 反应生成 I₂，再变成 I₃⁻。这时 I⁻ 被消耗，不再是催化剂：H₂O₂ + 2I⁻ + 2H⁺ → I₂ + 2H₂O。“碘钟”实验用的就是这个反应。' },
      ],
    },
    {
      id: 'cat', label: '催化剂',
      options: [
        { label: 'I⁻', text: 'I⁻ 亲核性强，第一步的能垒明显低于不催化时。' },
        { label: '不加催化剂', dE: { TS1: 0.22 }, text: 'H₂O₂ 自身分解极慢，常温下可以保存。图中抬高的能垒表示没有好的亲核试剂来打开 O–O 键。' },
        { label: 'Fe³⁺/Fe²⁺', jump: 'fenton', text: '铁离子走另一条路：单电子转移，生成羟基自由基。' },
      ],
    },
  ],
  caveats: [
    '第一步（I⁻ 进攻 O）证据充分；HOI 怎样氧化第二个 H₂O₂、是否经过 IOOH，证据较少（待核实）。',
    '按电子成对的画法，放出的应当是单重态 O₂。实验测得 I⁻ 催化时单重态 O₂ 只占约 0.4%，绝大部分是普通的三重态 O₂，所以实际过程中还有自旋的变化，图中没有表示。',
    '为了原子守恒，图中由反应中生成的 OH⁻ 来接质子；溶液中可以由任何水分子或 OH⁻ 完成。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
