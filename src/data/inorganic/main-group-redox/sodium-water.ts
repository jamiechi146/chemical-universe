import type { AtomDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { vfrom, vnorm } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * 2 Na + 2 H2O → 2 Na+ + 2 OH− + H2 on a small piece of metal. Na1 and Na2 are surface atoms that give their 3s electron;
 * Na3–Na8 are the metal below (spectators, their electrons are not drawn). Na–Na 3.71 Å as in the metal, Na–O 2.4 Å.
 *   1  e−(Na1) + H1–O1H → H1• + O1H−         2  e−(Na2) + H2–O2H + H1• → H1–H2 + O2H−
 */
const S: Pos = {
  Na3: [0, -2.6, 1.9], Na4: [0, -2.6, -1.9], Na5: [-3.71, -2.6, 1.9], Na6: [-3.71, -2.6, -1.9], Na7: [3.71, -2.6, 1.9], Na8: [3.71, -2.6, -1.9],
};
const SP = Object.keys(S);
interface G { n1: Vec3; n2: Vec3; o1: Vec3; o2: Vec3; h1: Vec3; h2: Vec3 }
const f = (g: G): Pos => ({ ...S, Na1: g.n1, Na2: g.n2, O1: g.o1, O2: g.o2, H1: g.h1, H2: g.h2, Ha: vfrom(g.o1, vnorm([-0.75, 0.55, 0.37]), 0.97), Hb: vfrom(g.o2, vnorm([0.75, 0.55, 0.37]), 0.97) });
const F: Pos[] = [
  f({ n1: [-1.86, 0, 0], n2: [1.86, 0, 0], o1: [-1.95, 2.4, 0], o2: [1.95, 2.5, 0], h1: [-1.0, 2.6, 0], h2: [1.0, 2.7, 0] }),
  f({ n1: [-1.9, 0.1, 0], n2: [1.86, 0, 0], o1: [-2.05, 2.4, 0], o2: [1.95, 2.5, 0], h1: [-0.72, 2.45, 0], h2: [1.0, 2.7, 0] }),
  f({ n1: [-2.1, 0.45, 0], n2: [1.86, 0, 0], o1: [-2.7, 2.65, 0], o2: [1.95, 2.5, 0], h1: [-0.35, 2.05, 0], h2: [1.0, 2.65, 0] }),
  f({ n1: [-2.4, 0.7, 0], n2: [1.9, 0.1, 0], o1: [-3.0, 2.85, 0], o2: [1.95, 2.45, 0], h1: [-0.12, 2.5, 0], h2: [0.75, 2.6, 0] }),
  f({ n1: [-3.1, 1.3, 0], n2: [2.9, 1.2, 0], o1: [-3.6, 3.45, 0], o2: [3.4, 3.35, 0], h1: [-0.37, 3.9, 0], h2: [0.37, 3.9, 0] }),
];
const na = (id: string): AtomDef => ({ id, el: 'Na', lab: 'Na' });
const Y: Vec3 = [0, 1, 0];

const rx: Reaction = {
  id: 'sodium-water',
  module: 'main-group-redox',
  equation: '2Na + 2H₂O → 2Na⁺ + 2OH⁻ + H₂',
  netCharge: 0,
  view: { target: [0, 0.6, 0], dir: [0.15, 0.35, 1], dist: 14 },
  atoms: [na('Na1'), na('Na2'), ...SP.map(na), { id: 'O1', el: 'O' }, { id: 'H1', el: 'H' }, { id: 'Ha', el: 'H' }, { id: 'O2', el: 'O' }, { id: 'H2', el: 'H' }, { id: 'Hb', el: 'H' }],
  bonds: [
    { a: 'O1', b: 'H1', o: 1 }, { a: 'O1', b: 'Ha', o: 1 }, { a: 'O2', b: 'H2', o: 1 }, { a: 'O2', b: 'Hb', o: 1 }, { a: 'H1', b: 'H2', o: 0 },
  ],
  lps: [
    { id: 's1', atom: 'Na1', dir: [0.5, 0.86, 0], e: 1 }, { id: 's2', atom: 'Na2', dir: [-0.5, 0.86, 0], e: 1 }, { id: 'r', atom: 'H1', dir: [0.2, -0.98, 0], e: 1, on: 0 },
    { id: 'a1', atom: 'O1', toward: 'Na1' }, { id: 'a2', atom: 'O1', opp: ['H1', 'Ha', 'Na1'] }, { id: 'a3', atom: 'O1', toward: 'H1', on: 0 },
    { id: 'b1', atom: 'O2', toward: 'Na2' }, { id: 'b2', atom: 'O2', opp: ['H2', 'Hb', 'Na2'] }, { id: 'b3', atom: 'O2', toward: 'H2', on: 0 },
  ],
  spectators: SP,
  simplified: '金属钠只取 8 个原子的小原子簇：上面 2 个参加反应，下面 6 个淡色原子代表其余的金属，它们的价电子没有画出。水层只画两个水分子。',
  orbitals: [
    {
      id: 'e1', lobes: [
        { at: 'Na1', shape: 's', w: 2.2, ph: 1 }, { at: 'H1', away: 'O1', len: 0.95, w: 0.8, ph: 1 }, { at: 'O1', toward: 'H1', len: 0.6, w: 0.45, ph: -1 }, { at: 'O1', away: 'H1', len: 0.8, w: 0.55, ph: 1 },
      ],
    },
    {
      id: 'e2', lobes: [
        { at: 'Na2', shape: 's', w: 2.2, ph: 1 }, { at: 'H2', away: 'O2', len: 0.9, w: 0.75, ph: 1 }, { at: 'O2', toward: 'H2', len: 0.6, w: 0.45, ph: -1 }, { at: 'O2', away: 'H2', len: 0.8, w: 0.55, ph: 1 }, { at: 'H1', shape: 's', w: 0.95, ph: 1 },
      ],
    },
  ],
  arrows: [
    { id: 'e1', from: { lp: 's1' }, to: { atom: 'O1' }, side: [-1, 0, 0], half: true }, { id: 'h1o', from: { bond: ['O1', 'H1'] }, to: { atom: 'O1' }, side: Y, half: true }, { id: 'h1h', from: { bond: ['O1', 'H1'] }, to: { atom: 'H1' }, side: [0, -1, 0], half: true },
    { id: 'e2', from: { lp: 's2' }, to: { atom: 'O2' }, side: [1, 0, 0], half: true }, { id: 'h2o', from: { bond: ['O2', 'H2'] }, to: { atom: 'O2' }, side: Y, half: true },
    { id: 'h2h', from: { bond: ['O2', 'H2'] }, to: { bond: ['H1', 'H2'] }, side: Y, half: true }, { id: 'rr', from: { lp: 'r' }, to: { bond: ['H1', 'H2'] }, side: [0, -1, 0], half: true },
  ],
  keyframes: [
    {
      title: '反应物：钠的表面与水', ep: 0, pos: F[0], radicals: ['Na1', 'Na2'], arrows: ['e1', 'h1o', 'h1h'], orbs: ['e1'],
      text: 'Na 只有一个价电子，在 3s 轨道里，束缚得很松。水用氧上的孤对电子靠近金属表面。',
      orb: 'Na 的 3s 电子（SOMO）能量高，可以进入水的 O–H σ*（LUMO）。σ* 里多一个电子，O–H 键就被削弱。',
    },
    {
      title: '过渡态 1：第一个电子转移', ts: true, ep: 0.18, pos: F[1], q: { Na1: 'δ+', O1: 'δ−' }, arrows: ['e1', 'h1o', 'h1h'], orbs: ['e1'], bonds: { 'O1-H1': 0.5 }, lp: { s1: 0.5, a3: 0.5, r: 0.5 },
      text: '电子从金属流向水，O–H 键断开。每个鱼钩箭头表示一个电子。', orb: 'σ* 得到电子，O–H 键变长。',
    },
    {
      title: 'Na⁺、OH⁻ 与 H 原子', ep: 0.42, pos: F[2], q: { Na1: '+', O1: '−', H1: '•' }, radicals: ['H1', 'Na2'], exceptions: { H1: 'radical' }, arrows: ['e2', 'h2o', 'h2h', 'rr'], orbs: ['e2'], bonds: { 'O1-H1': 0 }, lp: { s1: 0, a3: 1, r: 1 },
      text: '生成 Na⁺、OH⁻ 和一个 H 原子。H 原子有一个未成对电子，非常活泼，会立刻去找另一个电子配对。',
      orb: '第二个 Na 的 3s 电子进入另一个水分子的 σ*，H 原子的 1s 轨道同时与正在离开的 H 重叠。',
    },
    {
      title: '过渡态 2：形成 H–H 键', ts: true, ep: 0.62, pos: F[3], q: { Na1: '+', O1: '−', Na2: 'δ+', O2: 'δ−' }, arrows: ['e2', 'h2o', 'h2h', 'rr'], orbs: ['e2'], bonds: { 'O2-H2': 0.5, 'H1-H2': 0.5 }, lp: { s2: 0.5, b3: 0.5, r: 0.5 },
      text: '第二个电子转移，O–H 键断开的同时，两个 H 结合。', orb: 'H–H 的成键轨道填入两个电子。',
    },
    {
      title: '产物：Na⁺、OH⁻ 与 H₂', ep: 1, pos: F[4], q: { Na1: '+', O1: '−', Na2: '+', O2: '−' }, bonds: { 'O2-H2': 0, 'H1-H2': 1 }, lp: { s2: 0, b3: 1, r: 0 },
      text: '放出 H₂，Na⁺ 和 OH⁻ 进入溶液，溶液变成碱性。Na⁺ 的水合和 H–H 键的形成放出大量的热，足以把钠熔成小球。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.85, type: 'R', label: '2Na + 2H₂O' }, { id: 'TS1', x: 0.18, E: 0.93, type: 'TS', label: '电子转移‡' }, { id: 'I', x: 0.42, E: 0.68, type: 'I', label: 'Na⁺ + OH⁻ + H•' },
      { id: 'TS2', x: 0.62, E: 0.74, type: 'TS', label: 'H–H 形成‡' }, { id: 'P', x: 1, E: 0.08, type: 'P', label: 'Na⁺ + OH⁻ + H₂' },
    ],
  },
  factors: [
    {
      id: 'm', label: '碱金属',
      options: [
        { label: 'Na', text: '熔成小球在水面游动，嘶嘶作响，一般不燃烧。' },
        { label: 'Li', dE: { TS1: 0.05, TS2: 0.03 }, text: 'Li 与水反应最平稳：熔点高、不熔化，接触面积小，电子转移也较慢。注意它放出的总能量并不比 Na 少，因为 Li⁺ 的水合特别强。' },
        { label: 'K', dE: { TS1: -0.05, TS2: -0.02 }, text: 'K 的价电子束缚更松，熔点更低，反应更快，放出的热足以点燃氢气。' },
      ],
    },
    {
      id: 's', label: '溶剂',
      options: [
        { label: '水', text: '电子立刻使 O–H 键断开，放出 H₂。' },
        { label: '液氨', jump: 'solvated-electron', text: 'NH₃ 的酸性弱得多，电子可以在其中长时间存在，形成蓝色溶液。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：电子是直接进入水分子的 O–H 键，还是先成为水中的溶剂化电子、再两两结合放出 H₂，看法不一；真实的表面反应涉及许多原子。图中按最简单的两步画出。',
    '高速摄影与计算研究表明，反应开始时大量电子迅速离开金属，留下的正电荷互相排斥，使金属表面瞬间炸出尖刺，这是爆炸的重要原因（所引论文只读到题录，待核实）。',
    '原子间距取典型值，能量图为定性示意。',
  ],
};
export default rx;
