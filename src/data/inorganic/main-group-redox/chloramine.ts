import type { Reaction, Vec3 } from '../../../engine/types.ts';
import { vfrom, vnorm } from '../../../engine/geom.ts';
import { ammonia, hal3, halSpec, protonArrows, protonOrbs, sigmaStar, type Pos } from '../helpers.ts';

/*
 * NH3 + HOCl → NH2Cl + H2O. N attacks Cl along x; the hydroxide set free moves round and takes a proton from N.
 * Lengths (Å): Cl–O 1.69, N–Cl 1.77 ([NH3Cl]+) → 1.75. The hydrogen that is given up (Na) points up and back.
 */
const UP: Vec3 = vnorm([-0.334, 0.943, 0]);
function f(n: number, O: Vec3, h: Vec3, ha?: number): Pos {
  const N: Vec3 = [-n, 0, 0];
  const p: Pos = { Cl: [0, 0, 0], ...ammonia('N', N, [1, 0, 0], 0, [0, 1, 0]), O, H: vfrom(O, vnorm(h), 0.97) };
  if (ha) p.Na = vfrom(N, UP, ha);
  return p;
}
const at = (n: number, r: number): Vec3 => vfrom([-n, 0, 0], UP, r);
const F: Pos[] = [
  f(3.3, [1.69, 0, 0], [0.22, -0.97, 0]),
  f(2.25, [2.02, 0, 0], [0.25, -0.97, 0]),
  f(1.77, [1.7, 3.2, 0], [0.95, -0.15, 0.27]),
  f(1.77, at(1.77, 2.75), [0.5, 0.75, 0.43], 1.05),
  f(1.76, at(1.76, 2.48), [0.5, 0.75, 0.43], 1.24),
  f(1.75, at(1.75, 2.85), [0.5, 0.75, 0.43], 1.88),
];

const rx: Reaction = {
  id: 'chloramine',
  module: 'main-group-redox',
  equation: 'NH₃ + HOCl → NH₂Cl + H₂O',
  netCharge: 0,
  view: { target: [0, 0, 0], dir: [0.15, 0.25, 1], dist: 10 },
  atoms: [{ id: 'N', el: 'N' }, { id: 'Na', el: 'H' }, { id: 'Nb', el: 'H' }, { id: 'Nc', el: 'H' }, { id: 'Cl', el: 'Cl' }, { id: 'O', el: 'O' }, { id: 'H', el: 'H' }],
  bonds: [{ a: 'N', b: 'Na', o: 1 }, { a: 'N', b: 'Nb', o: 1 }, { a: 'N', b: 'Nc', o: 1 }, { a: 'N', b: 'Cl', o: 0 }, { a: 'O', b: 'Cl', o: 1 }, { a: 'O', b: 'H', o: 1 }, { a: 'O', b: 'Na', o: 0 }],
  lps: [
    { id: 'n', atom: 'N', toward: 'Cl' }, { id: 'n2', atom: 'N', toward: 'Na', on: 0 }, ...hal3('Cl', 'O'),
    { id: 'o1', atom: 'O', tet: ['Cl', 'H'], k: 0 }, { id: 'o2', atom: 'O', tet: ['Cl', 'H'], k: 1 }, { id: 'o3', atom: 'O', toward: 'Cl', on: 0 },
  ],
  orbitals: [sigmaStar('sn', 'N', 'Cl', 'O'), { id: 'pt', lobes: protonOrbs('N', 'Na', 'O', 0.85), nodes: [{ between: ['N', 'Na'], r: 0.5 }] }],
  arrows: [
    { id: 'at', from: { lp: 'n' }, to: { atom: 'Cl' }, side: [0, 1, 0] }, { id: 'lv', from: { bond: ['Cl', 'O'] }, to: { atom: 'O' }, side: [0, 1, 0] }, ...protonArrows('N', 'Na', 'O', 'o3', [1, 0.3, 0]),
  ],
  keyframes: [
    {
      title: '反应物：NH₃ 与 HOCl', ep: 0, pos: F[0], q: { Cl: 'δ+' }, arrows: ['at', 'lv'], orbs: ['sn'],
      text: 'HOCl 中的 Cl 氧化数是 +1，是亲电中心；NH₃ 的 N 有孤对电子，是亲核试剂。',
      orb: 'N 的孤对电子（HOMO）沿 O–Cl 键的延长线，与 Cl–O 的 σ*（LUMO）在 Cl 外侧同相重叠。',
    },
    {
      title: '过渡态 1：Cl 转移给 N', ts: true, ep: 0.25, pos: F[1], q: { N: 'δ+', O: 'δ−' }, arrows: ['at', 'lv'], orbs: ['sn'], bonds: { 'N-Cl': 0.5, 'O-Cl': 0.5 }, lp: { n: 0.5, o3: 0.5 }, lpSpec: halSpec('Cl', 'O', 90),
      text: 'N–Cl 键形成，Cl–O 键断开。周围的水用氢键稳定正在离开的 O，使能垒大大降低。', orb: '电子流进 σ*，Cl–O 键断开。',
    },
    {
      title: '[NH₃Cl]⁺ 与 OH⁻', ep: 0.48, pos: F[2], q: { N: '+', O: '−' }, bonds: { 'N-Cl': 1, 'O-Cl': 0 }, lp: { n: 0, o3: 1 }, lpSpec: { ...halSpec('Cl', 'N'), o3: { toward: 'Na' }, o1: { tet: ['Na', 'H'], k: 0 }, o2: { tet: ['Na', 'H'], k: 1 } },
      text: 'N 接上 Cl 以后带正电荷，N–H 的酸性很强。',
    },
    {
      title: 'OH⁻ 靠近 N–H', ep: 0.58, pos: F[3], q: { N: '+', O: '−' }, arrows: ['ONa', 'NNa'], orbs: ['pt'],
      text: '在水中，质子可以经过几个水分子传递；图中直接交给 OH⁻。', orb: 'O 的孤对电子与 N–H 的 σ* 同相重叠。',
    },
    {
      title: '过渡态 2：质子转移', ts: true, ep: 0.72, pos: F[4], q: { N: 'δ+', O: 'δ−' }, arrows: ['ONa', 'NNa'], orbs: ['pt'], bonds: { 'N-Na': 0.5, 'O-Na': 0.5 }, lp: { n2: 0.5, o3: 0.5 },
      text: '这一步非常快。', orb: 'N–H 的电子对留给 N。',
    },
    {
      title: '产物：NH₂Cl 与 H₂O', ep: 1, pos: F[5], bonds: { 'N-Na': 0, 'O-Na': 1 }, lp: { n2: 1, o3: 0 },
      text: '一氯胺的 N 仍有孤对电子，但被 Cl 拉走一部分电子，亲核性比 NH₃ 弱，所以再接第二个 Cl 要慢得多。自来水用它作长效消毒剂。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: 'NH₃ + HOCl' }, { id: 'TS1', x: 0.25, E: 0.78, type: 'TS', label: 'Cl 转移‡' }, { id: 'I', x: 0.52, E: 0.5, type: 'I', label: '[NH₃Cl]⁺' },
      { id: 'TS2', x: 0.72, E: 0.56, type: 'TS', label: '质子转移‡' }, { id: 'P', x: 1, E: 0.15, type: 'P', label: 'NH₂Cl' },
    ],
  },
  factors: [
    {
      id: 'ph', label: '溶液的 pH',
      options: [
        { label: '弱碱性（约 8–9）', text: '此时 NH₃ 和 HOCl 同时有较多的量，反应最快。' },
        { label: '强酸性', dE: { TS1: 0.16 }, text: 'NH₃ 几乎全部变成 NH₄⁺，没有孤对电子可用。' },
        { label: '强碱性', dE: { TS1: 0.16 }, text: 'HOCl 几乎全部变成 OCl⁻，Cl 的亲电性大大减弱。' },
      ],
    },
    {
      id: 'ratio', label: '氯与氨的比例',
      options: [
        { label: '氨过量', text: '停在 NH₂Cl。' },
        { label: '氯过量、偏酸性', dE: { P: 0.04 }, jump: 'ncl3-hydrolysis', text: '继续生成 NHCl₂ 和 NCl₃。所以漂白液与含氨的清洁剂不能混用：会放出有毒、刺激性的氯胺气体。' },
      ],
    },
  ],
  caveats: [
    '计算研究表明，有水分子参与时能垒明显降低；图中没有画出这些水分子。中间体 [NH₃Cl]⁺ 的寿命很短，质子转移也可能与 Cl 转移同时进行（待核实）。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
