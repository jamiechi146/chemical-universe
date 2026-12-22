import type { Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { lp3 } from '../../organic/helpers.ts';
import { attack, attackAtoms, attackBonds, attackLps, crown, protonArrows, protonOrbs, type Pos } from '../helpers.ts';

/*
 * PCl3 + 2 H2O → Cl2P–OH + H3O+ + Cl− (default) and the tautomerism P(OH)3 → HPO(OH)2 relayed by one water (variant).
 * Default: P at the origin, water along +x, Cl1 leaves along −x; Cl2/Cl3 below, lone pair above.
 * Lengths (Å): P–Cl 2.04, P–O 1.63 (P–OH), P=O 1.48, P–H 1.40.
 */
interface G { ox: number; h: number; w: number; th: number; c1: number }
function frame(g: G): Pos {
  const D = [crown(1, g.th, 129)[0], crown(1, g.th, 231)[0]];
  return { P: [0, 0, 0], ...attack(g.ox, g.h, g.w), Cl1: [-g.c1, 0, 0], Cl2: vmul(D[0], 2.04), Cl3: vmul(D[1], 2.04) };
}
const F: Pos[] = [
  frame({ ox: 3.4, h: 0.97, w: 2.8, th: 80, c1: 2.04 }),
  frame({ ox: 2.25, h: 0.99, w: 2.72, th: 90, c1: 2.5 }),
  frame({ ox: 1.78, h: 1.02, w: 2.6, th: 99, c1: 3.5 }),
  frame({ ox: 1.71, h: 1.21, w: 2.42, th: 99, c1: 3.7 }),
  frame({ ox: 1.63, h: 1.8, w: 2.79, th: 100, c1: 3.9 }),
];
const Y: Vec3 = [0, 1, 0];

/* ---------- tautomerism ---------- */
function taut(o1: number, w: Vec3, hp: number, hq: number, ph: number | null, ang: number): Pos {
  const P: Vec3 = [0, 0, 0];
  const O1: Vec3 = [o1, 0, 0];
  const p: Pos = { P, O1, W: w };
  const D = [crown(1, ang, 129)[0], crown(1, ang, 231)[0]];
  p.O2 = vmul(D[0], 1.61);
  p.O3 = vmul(D[1], 1.61);
  p.H2 = vfrom(p.O2, vnorm([0.75, -0.6, 0.25]), 0.97);
  p.H3 = vfrom(p.O3, vnorm([-0.75, -0.6, -0.25]), 0.97);
  p.Hp = vfrom(O1, [w[0] - o1, w[1], 0], hp);
  p.Hq = ph === null ? vfrom(w, vmul(w, -1), hq) : vmul(vnorm([-0.27, 0.96, 0]), ph);
  p.Wh = vfrom(w, vnorm([0.35, 0.55, 0.76]), 0.97);
  return p;
}
const T: Pos[] = [taut(1.63, [1.25, 2.72, 0], 0.98, 0.98, null, 99), taut(1.56, [1.0, 2.35, 0], 1.2, 1.22, null, 103), taut(1.48, [1.45, 3.15, 0], 2.2, 0, 1.4, 114)];
const tautomer: Partial<ReactionBody> = {
  equation: 'P(OH)₃ → HP(=O)(OH)₂（一个水分子传递质子）',
  netCharge: 0,
  view: { target: [0.5, 0.7, 0], dir: [0.12, 0.2, 1], dist: 9.5 },
  atoms: [{ id: 'P', el: 'P' }, { id: 'O1', el: 'O' }, { id: 'O2', el: 'O' }, { id: 'O3', el: 'O' }, { id: 'H2', el: 'H' }, { id: 'H3', el: 'H' }, { id: 'Hp', el: 'H' }, { id: 'W', el: 'O' }, { id: 'Hq', el: 'H' }, { id: 'Wh', el: 'H' }],
  bonds: [
    { a: 'P', b: 'O1', o: 1 }, { a: 'P', b: 'O2', o: 1 }, { a: 'P', b: 'O3', o: 1 }, { a: 'O2', b: 'H2', o: 1 }, { a: 'O3', b: 'H3', o: 1 },
    { a: 'O1', b: 'Hp', o: 1 }, { a: 'W', b: 'Hp', o: 0 }, { a: 'W', b: 'Hq', o: 1 }, { a: 'W', b: 'Wh', o: 1 }, { a: 'P', b: 'Hq', o: 0 },
  ],
  lps: [
    { id: 'p', atom: 'P', toward: 'Hq' },
    { id: 'a1', atom: 'O1', away: 'P', ang: 65, az: 120, ref: 'Hp' }, { id: 'a2', atom: 'O1', away: 'P', ang: 65, az: 240, ref: 'Hp' },
    ...['2', '3'].flatMap((k) => [{ id: `b${k}`, atom: `O${k}`, tet: ['P', `H${k}`] as [string, string], k: 0 as const }, { id: `c${k}`, atom: `O${k}`, tet: ['P', `H${k}`] as [string, string], k: 1 as const }]),
    { id: 'w1', atom: 'W', toward: 'Hp' }, { id: 'w2', atom: 'W', opp: ['Hp', 'Hq', 'Wh'] }, { id: 'w3', atom: 'W', toward: 'Hq', on: 0 },
  ],
  orbitals: [{ id: 'pl', lobes: protonOrbs('W', 'Hq', 'P', 1), nodes: [{ between: ['W', 'Hq'], r: 0.5 }] }],
  arrows: [
    { id: 'pl', from: { lp: 'p' }, to: { atom: 'Hq' }, side: [-1, 0, 0] },
    { id: 'q', from: { bond: ['W', 'Hq'] }, to: { atom: 'W' }, side: [-1, 0, 0] },
    { id: 'w', from: { lp: 'w1' }, to: { atom: 'Hp' }, side: [1, 0, 0] },
    { id: 'o', from: { bond: ['O1', 'Hp'] }, to: { bond: ['P', 'O1'] }, side: [-1, 0.2, 0], bend: 0.6 },
  ],
  keyframes: [
    {
      title: '亚磷酸的三羟基形式 P(OH)₃', ep: 0, pos: T[0], arrows: ['pl', 'q', 'w', 'o'], orbs: ['pl'],
      text: '三个 Cl 都换成 OH 以后，P 上还有一对孤对电子，可以接受质子。水分子把 O–H 上的质子传给 P。',
      orb: 'P 的孤对电子（HOMO）与水的 O–H σ* 同相重叠。',
    },
    {
      title: '过渡态：质子经水传给 P', ts: true, ep: 0.45, pos: T[1], q: { O1: 'δ−', P: 'δ+' }, arrows: ['pl', 'q', 'w', 'o'], orbs: ['pl'],
      bonds: { 'P-O1': 1.5, 'O1-Hp': 0.5, 'W-Hp': 0.5, 'W-Hq': 0.5, 'P-Hq': 0.5 }, lp: { p: 0.5, w1: 0.5, w3: 0.5 },
      text: '五个原子连成环：一个质子离开 O，另一个质子到达 P，P–O 键同时变短。', orb: 'P 的孤对电子变成 P–H 键。',
    },
    {
      title: '亚磷酸 HP(=O)(OH)₂', ep: 1, pos: T[2], bonds: { 'P-O1': 2, 'O1-Hp': 0, 'W-Hp': 1, 'W-Hq': 0, 'P-Hq': 1 }, lp: { p: 0, w1: 0, w3: 1 },
      text: 'P=O 键特别强，所以平衡几乎完全偏向这一边。连在 P 上的 H 极性很小，不能电离；能电离的只有两个 O–H，所以亚磷酸虽有三个 H，却是二元酸。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.55, type: 'R', label: 'P(OH)₃' }, { id: 'TS1', x: 0.45, E: 0.8, type: 'TS', label: '‡' }, { id: 'P', x: 1, E: 0.18, type: 'P', label: 'HPO(OH)₂' }] },
  caveats: [
    '图中用一个水分子传递质子；溶液中参与的水分子可能更多，也可能由 H₃O⁺ 和 H₂O 分两步完成（待核实）。',
    'P=O 按常用写法画成双键，也可写成 P⁺–O⁻。',
    '键长取典型值，能量图为定性示意。',
  ],
};

const rx: Reaction = {
  id: 'pcl3-hydrolysis',
  module: 'main-group-substitution',
  equation: 'PCl₃ + 2H₂O → Cl₂P–OH + H₃O⁺ + Cl⁻（再重复两次，得到 P(OH)₃）',
  netCharge: 0,
  view: { target: [0.5, -0.4, 0], dir: [0.3, 0.25, 1], dist: 12 },
  atoms: [{ id: 'P', el: 'P' }, ...['Cl1', 'Cl2', 'Cl3'].map((id) => ({ id, el: 'Cl' })), ...attackAtoms],
  bonds: [...['Cl1', 'Cl2', 'Cl3'].map((c) => ({ a: 'P', b: c, o: 1 })), ...attackBonds('P')],
  lps: [
    { id: 'p', atom: 'P', dir: [0.38, 0.92, 0] },
    ...['Cl1', 'Cl2', 'Cl3'].flatMap((c) => lp3(c, 'P', Y)), { id: 'c1', atom: 'Cl1', toward: 'P', on: 0 }, ...attackLps('P'),
  ],
  orbitals: [
    {
      id: 'sn', lobes: [
        { at: 'O', toward: 'P', len: 1.35, w: 0.85, ph: 1 },
        { at: 'P', dir: [1, 0, 0], len: 1.35, w: 0.95, ph: 1 }, { at: 'P', dir: [-1, 0, 0], len: 0.7, w: 0.55, ph: -1 },
        { at: 'Cl1', toward: 'P', len: 0.8, w: 0.55, ph: 1 }, { at: 'Cl1', away: 'P', len: 1.0, w: 0.65, ph: -1 },
      ], nodes: [{ between: ['P', 'Cl1'], r: 0.7 }],
    },
    { id: 'pt', lobes: protonOrbs('O', 'A', 'W', 0.85), nodes: [{ between: ['O', 'A'], r: 0.5 }] },
  ],
  arrows: [
    { id: 'add', from: { lp: 'o1' }, to: { atom: 'P' }, side: Y, bend: 0.8 },
    { id: 'lv', from: { bond: ['P', 'Cl1'] }, to: { atom: 'Cl1' }, side: Y },
    ...protonArrows('O', 'A', 'W', 'W1', [1, 0.4, 0]),
  ],
  keyframes: [
    {
      title: '反应物：PCl₃ 与水', ep: 0, pos: F[0], q: { P: 'δ+' }, arrows: ['add', 'lv'], orbs: ['sn'],
      text: 'PCl₃ 是三角锥形，P 上有一对孤对电子。Cl 的电负性比 P 大，P 带部分正电荷，所以水的氧进攻 P。',
      orb: '水的孤对电子（HOMO）从 Cl 的背面与 P–Cl 的 σ*（LUMO）同相重叠。σ* 在 P 一侧的瓣最大，进攻点因此是 P，不是 Cl。',
    },
    {
      title: '过渡态 1：Cl 被水取代', ts: true, ep: 0.2, pos: F[1], q: { O: 'δ+', Cl1: 'δ−' }, arrows: ['add', 'lv'], orbs: ['sn'], bonds: { 'P-O': 0.5, 'P-Cl1': 0.5 }, lp: { o1: 0.5, c1: 0.5 },
      lpSpec: { p: { dir: [0, 1, 0] } },
      text: '新的 P–O 键形成，对面的 P–Cl 键同时断裂。P 周围暂时有四个原子和一对孤对电子。', orb: '电子流进 σ*，P–Cl 键被削弱。',
    },
    {
      title: '[Cl₂P–OH₂]⁺ 与 Cl⁻', ep: 0.45, pos: F[2], q: { O: '+', Cl1: '−' }, arrows: ['WA', 'OA'], orbs: ['pt'], bonds: { 'P-O': 1, 'P-Cl1': 0 }, lp: { o1: 0, c1: 1 },
      lpSpec: { p: { dir: [-0.38, 0.92, 0] } },
      text: 'O 带正电荷，O–H 酸性很强。', orb: '另一个水分子的孤对电子与 O–H 的 σ* 同相重叠。',
    },
    {
      title: '过渡态 2：质子转移', ts: true, ep: 0.65, pos: F[3], q: { O: 'δ+', W: 'δ+', Cl1: '−' }, arrows: ['WA', 'OA'], orbs: ['pt'], bonds: { 'O-A': 0.5, 'W-A': 0.5 }, lp: { o3: 0.5, W1: 0.5 },
      text: '第二个水分子接走质子。', orb: 'O–H 的电子对留给 O。',
    },
    {
      title: '产物：Cl₂P–OH、H₃O⁺ 与 Cl⁻', ep: 1, pos: F[4], q: { W: '+', Cl1: '−' }, bonds: { 'O-A': 0, 'W-A': 1 }, lp: { o3: 1, W1: 0 },
      text: '再重复两次，三个 Cl 都换成 OH，得到 P(OH)₃。它并不稳定，会立刻变成另一种结构：在“看哪一段”里切换查看。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.66, type: 'R', label: 'PCl₃ + H₂O' }, { id: 'TS1', x: 0.2, E: 0.84, type: 'TS', label: '取代‡' },
      { id: 'I1', x: 0.45, E: 0.52, type: 'I', label: '[Cl₂POH₂]⁺' }, { id: 'TS2', x: 0.65, E: 0.58, type: 'TS', label: '质子转移‡' }, { id: 'P', x: 1, E: 0.15, type: 'P', label: 'Cl₂POH' },
    ],
  },
  variantFactor: 'stage',
  variants: { tautomer },
  factors: [
    {
      id: 'stage', label: '看哪一段',
      options: [
        { label: '第一个 Cl 被取代', text: 'P–Cl 换成 P–O，一共重复三次。' },
        { label: 'P(OH)₃ 变成亚磷酸', variant: 'tautomer', text: 'H 从 O 移到 P 上，P–O 单键变成更强的 P=O。这叫互变异构。' },
      ],
    },
    {
      id: 'c', label: '换成 NCl₃',
      options: [
        { label: 'PCl₃', text: 'P 比 Cl 更缺电子，水进攻 P，产物是亚磷酸和 HCl。' },
        { label: 'NCl₃', jump: 'ncl3-hydrolysis', text: 'N 的电负性与 Cl 接近，N 上电子反而较多，N 又小、不能扩展配位。进攻点变成 Cl，产物变成 NH₃ 和 HOCl。' },
      ],
    },
  ],
  caveats: [
    '第一步画成一步完成的取代；四配位的中间状态是过渡态还是寿命很短的中间体，随条件而变（待核实）。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
