import type { AtomDef, BondDef, LpDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, tet3, vfrom } from '../../../engine/geom.ts';
import { lp3 } from '../../organic/helpers.ts';
import type { Pos } from '../helpers.ts';

/*
 * Frustrated Lewis pair + H2 → phosphonium hydridoborate. P on the left, B on the right, H2 between them on the x axis.
 * tert-Butyl is drawn as CH3 and C6F5 as CF3 (`truncated`). Distances (Å): P···B 4.3; H–H 0.74 → 0.85 (early
 * transition state); P–H 1.40, B–H 1.22 in the product.
 */
const X: Vec3 = [1, 0, 0];
const K = [1, 2, 3];
function group(M: Vec3, side: 1 | -1, back: number, r: number, C: string, S: string, rs: number, roll: number): Pos {
  // three substituents leaning back by `back` degrees from the plane perpendicular to x
  const p: Pos = {};
  K.forEach((k) => {
    const t = (roll + 120 * k) * D2R;
    const d: Vec3 = [side * Math.sin(back * D2R), Math.cos(back * D2R) * Math.cos(t), Math.cos(back * D2R) * Math.sin(t)];
    p[C + k] = vfrom(M, d, r);
    tet3(d, X, 0).forEach((h, j) => (p[`${S}${k}${'abc'[j]}`] = vfrom(p[C + k], h, rs)));
  });
  return p;
}
interface G { p: number; b: number; h1: number; h2: number; y: number; bp: number; bb: number; rb: number }
const frame = (g: G): Pos => ({
  P: [g.p, 0, 0], B: [g.b, 0, 0], H1: [g.h1, g.y, 0], H2: [g.h2, g.y, 0],
  ...group([g.p, 0, 0], -1, g.bp, 1.84, 'C', 'H', 1.09, 90), ...group([g.b, 0, 0], 1, g.bb, g.rb, 'D', 'F', 1.34, 30),
});
const F: Pos[] = [
  frame({ p: -2.15, b: 2.15, h1: -0.37, h2: 0.37, y: 2.4, bp: 30, bb: 0, rb: 1.6 }),
  frame({ p: -2.1, b: 2.0, h1: -0.3, h2: 0.56, y: 0, bp: 27, bb: 8, rb: 1.61 }),
  frame({ p: -2.45, b: 2.35, h1: -1.05, h2: 1.13, y: 0, bp: 19.5, bb: 17, rb: 1.63 }),
];

const sub = (C: string, S: string, el: string): AtomDef[] => K.flatMap((k) => [{ id: C + k, el: 'C' }, ...['a', 'b', 'c'].map((j) => ({ id: `${S}${k}${j}`, el }))]);
const subB = (M: string, C: string, S: string): BondDef[] => K.flatMap((k) => [{ a: M, b: C + k, o: 1 }, ...['a', 'b', 'c'].map((j) => ({ a: C + k, b: `${S}${k}${j}`, o: 1 }))]);
const fl: LpDef[] = K.flatMap((k) => ['a', 'b', 'c'].flatMap((j) => lp3(`F${k}${j}`, `D${k}`)));
const atomsC = sub('C', 'H', 'H');
const atomsD = sub('D', 'F', 'F');

const rx: Reaction = {
  id: 'flp-hydrogen',
  module: 'acid-base',
  equation: 't-Bu₃P + B(C₆F₅)₃ + H₂ → [t-Bu₃PH]⁺[HB(C₆F₅)₃]⁻',
  netCharge: 0,
  view: { target: [0, 0, 0], dir: [0.1, 0.25, 1], dist: 12 },
  atoms: [{ id: 'P', el: 'P' }, { id: 'B', el: 'B' }, { id: 'H1', el: 'H', lab: 'H' }, { id: 'H2', el: 'H', lab: 'H' }, ...atomsC, ...atomsD],
  bonds: [{ a: 'H1', b: 'H2', o: 1 }, { a: 'P', b: 'H1', o: 0 }, { a: 'B', b: 'H2', o: 0 }, ...subB('P', 'C', 'H'), ...subB('B', 'D', 'F')],
  lps: [{ id: 'p', atom: 'P', dir: [1, 0, 0] }, ...fl],
  spectators: [...atomsC, ...atomsD].map((a) => a.id),
  simplified: 'P 上的叔丁基画成 CH₃，B 上的 C₆F₅ 画成 CF₃。真实的基团大得多，正是它们的体积使 P 和 B 不能直接成键。',
  truncated: { C1: '叔丁基 C(CH₃)₃，三个相同', D1: '五氟苯基 C₆F₅，三个相同' },
  orbitals: [
    { id: 'pull', lobes: [{ between: ['H1', 'H2'], w: 0.9, ph: 1 }, { at: 'B', dir: [-1, 0, 0], len: 1.35, w: 1.0, ph: 1 }, { at: 'B', dir: [1, 0, 0], len: 1.2, w: 0.9, ph: -1 }] },
    { id: 'push', lobes: [{ at: 'P', dir: [1, 0, 0], len: 1.5, w: 1.0, ph: 1 }, { at: 'H1', toward: 'P', len: 0.8, w: 0.7, ph: 1 }, { at: 'H2', toward: 'B', len: 0.8, w: 0.7, ph: -1 }], nodes: [{ between: ['H1', 'H2'], r: 0.6 }] },
  ],
  arrows: [
    { id: 'a', from: { lp: 'p' }, to: { atom: 'H1' }, side: [0, 1, 0] },
    { id: 'b', from: { bond: ['H1', 'H2'] }, to: { atom: 'B' }, side: [0, 1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：受阻酸碱对与 H₂', ep: 0, pos: F[0], q: { B: 'δ+' }, arrows: [], orbs: ['pull'], exceptions: { B: 'electron-deficient' },
      text: 'P 有孤对电子，B 有空的 p 轨道，但取代基互相顶住，两者停在约 4 Å 外，中间留出一个空腔。两边的反应性都没有被消耗掉。',
      orb: 'H₂ 的 σ 成键电子可以流进 B 的空 p 轨道，使 H₂ 极化。',
    },
    {
      title: '过渡态：H₂ 在空腔中被两边同时拉开', ts: true, ep: 0.5, pos: F[1], q: { P: 'δ+', B: 'δ−' }, arrows: ['a', 'b'], orbs: ['push'],
      bonds: { 'H1-H2': 0.6, 'P-H1': 0.35, 'B-H2': 0.4 }, lp: { p: 0.6 },
      text: 'P 的孤对电子推向靠近它的 H，B 拉走 H–H 键的电子。H–H 键不对称地断裂：一个 H 成为 H⁺，另一个成为 H⁻。这就是异裂。',
      orb: 'P 的孤对电子与 H₂ 的 σ* 同相重叠，填入反键轨道，H–H 键被削弱；同时 H₂ 的 σ 电子流向 B。这与过渡金属活化 H₂ 时“给电子 + 反馈”的道理相同。',
    },
    {
      title: '产物：[R₃PH]⁺ 与 [HBR₃]⁻', ep: 1, pos: F[2], q: { P: '+', B: '−' },
      bonds: { 'H1-H2': 0, 'P-H1': 1, 'B-H2': 1 }, lp: { p: 0 },
      text: 'P 得到质子，B 得到氢负离子，两者都成为四面体，以离子对形式存在。产物可以把 H⁺ 和 H⁻ 交给亚胺等不饱和分子，所以这类体系能不用金属催化加氢。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.5, type: 'R', label: 'FLP + H₂' }, { id: 'TS', x: 0.5, E: 0.82, type: 'TS', label: '‡' }, { id: 'P', x: 1, E: 0.15, type: 'P', label: '离子对' }] },
  factors: [
    {
      id: 'bulk', label: '取代基的大小',
      options: [
        { label: '大（受阻）', text: 'P 与 B 不能靠近，酸和碱都保持活性。' },
        { label: '小', dE: { R: -0.42, TS: 0.1 }, jump: 'lewis-adduct', text: 'P 与 B 直接形成稳定的加合物，孤对电子和空轨道都用掉了，不再与 H₂ 反应。' },
      ],
    },
    {
      id: 'acid', label: '硼的 Lewis 酸性',
      options: [
        { label: '强（C₆F₅）', text: 'F 吸电子，B 的空轨道能量低，能稳定 H⁻。' },
        { label: '弱（C₆H₅）', dE: { TS: 0.18, P: 0.4 }, text: 'B 接受 H⁻ 的能力不足，产物不稳定，不能拆开 H₂。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：过渡态中 H₂ 怎样被拆开有两种模型。电子转移模型强调 P 的孤对电子进入 σ*、σ 电子进入 B；电场模型认为 P 与 B 之间的强电场使 H₂ 极化而断裂。图中按电子转移模型画。',
    '第一个被发现的可逆体系，P 和 B 在同一个分子里，由 –C₆F₄– 相连（Miessler 6.4.8）；这里画的是分子间的类型。',
    '过渡态的键长是示意值（待核实）；能量图为定性示意。',
  ],
};
export default rx;
