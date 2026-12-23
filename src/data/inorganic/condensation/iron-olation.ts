import type { AtomDef, BondDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vadd, vnorm } from '../../../engine/geom.ts';
import { bound, dz2, ligAtoms, ligBonds, ligIds, ligand, type Pos } from '../helpers.ts';

/*
 * 2 [Fe(H2O)5(OH)]2+ → [(H2O)4Fe(μ-OH)2Fe(H2O)4]4+ + 2 H2O. FeA left, FeB right, the Fe2O2 ring lies in the xy plane.
 *   1  hydroxide O1 (on A) takes the place of water V on B   → single hydroxo bridge
 *   2  hydroxide O2 (on B) takes the place of water U on A   → double bridge
 * Ionic counting: Fe 3+, every Fe–O bond dative. Typical lengths (Å): Fe–OH2 2.05, Fe–OH 1.86 (terminal), 1.98 (bridge); Fe···Fe 3.1.
 * Waters: a1, a2 in the plane on A, a3, a4 along ±z; b1–b4 the same on B.
 */
const polar = (deg: number, s: 1 | -1): Vec3 => [s * Math.cos(deg * D2R), Math.sin(deg * D2R), 0];
interface G { x: number; up: number; dn: number; o1: Vec3; h1: Vec3; o2: Vec3; h2: Vec3; v: Pos; u: Pos }
function frame(g: G): Pos {
  const p: Pos = { FeA: [-g.x, 0, 0], FeB: [g.x, 0, 0], O1: g.o1, H1: vadd(g.o1, vnorm(g.h1)), O2: g.o2, H2: vadd(g.o2, vnorm(g.h2)), ...g.v, ...g.u };
  for (const [k, s] of [['a', 1], ['b', -1]] as ['a' | 'b', 1 | -1][]) {
    const Fe = s === 1 ? p.FeA : p.FeB;
    Object.assign(p, bound(k + '1', 'H2O', Fe, polar(g.dn + 180, s), 2.05, 60), bound(k + '2', 'H2O', Fe, polar(g.up + 180, s), 2.05, 60));
    Object.assign(p, bound(k + '3', 'H2O', Fe, [0, 0, 1], 2.05, 30), bound(k + '4', 'H2O', Fe, [0, 0, -1], 2.05, 30));
  }
  return p;
}
const at = (x: number, deg: number, s: 1 | -1, r: number): Vec3 => vadd([-s * x, 0, 0], polar(deg, s).map((c) => c * r) as Vec3);
const wat = (id: string, O: Vec3, d: Vec3, roll = 0): Pos => ligand(id, 'H2O', O, vnorm(d), roll);
const onB = (x: number, deg: number, r: number) => wat('V', at(x, deg, -1, r), polar(deg, -1), 60);
const onA = (x: number, deg: number, r: number) => wat('U', at(x, deg, 1, r), polar(deg, 1), 60);
const F: Pos[] = [
  frame({ x: 3.7, up: 20, dn: -70, o1: at(3.7, 20, 1, 1.86), h1: [0.35, 0.9, 0.25], o2: at(3.7, -70, -1, 1.86), h2: [-0.75, -0.6, 0.25], v: onB(3.7, 20, 2.05), u: onA(3.7, -70, 2.05) }),
  frame({ x: 2.2, up: 16, dn: -74, o1: at(2.2, 14, 1, 1.89), h1: [-0.25, 0.95, 0.1], o2: at(2.2, -74, -1, 1.86), h2: [-0.6, -0.75, 0.3], v: wat('V', [1.05, 2.1, 1.1], [-0.1, 0.9, 0.5]), u: onA(2.2, -74, 2.05) }),
  frame({ x: 1.9, up: 15, dn: -75, o1: [0, 0.52, 0], h1: [0, 1, 0], o2: at(1.9, -75, -1, 1.88), h2: [0.35, -0.85, 0.4], v: wat('V', [0.7, 3.7, 1.0], [0.2, 0.9, 0.3]), u: onA(1.9, -75, 2.05) }),
  frame({ x: 1.68, up: 31, dn: -48, o1: [0, 0.99, 0], h1: [0, 1, 0], o2: at(1.68, -45, -1, 1.9), h2: [0.25, -0.95, 0.1], v: wat('V', [0.8, 3.9, 1.0], [0.2, 0.9, 0.3]), u: wat('U', [-1.15, -2.25, 1.25], [0.1, -0.9, 0.5]) }),
  frame({ x: 1.55, up: 39, dn: -39, o1: [0, 1.24, 0], h1: [0, 1, 0], o2: [0, -1.24, 0], h2: [0, -1, 0], v: wat('V', [0.8, 4.0, 1.0], [0.2, 0.9, 0.3]), u: wat('U', [-0.8, -4.0, 1.0], [-0.2, -0.9, 0.3]) }),
];

const WA = ['a1', 'a2', 'a3', 'a4'];
const WB = ['b1', 'b2', 'b3', 'b4'];
const ALL = [...WA, ...WB, 'U', 'V'];
const why = '高自旋 d⁵，配体是弱场的 H₂O 和 OH⁻；经典配合物不受 18 电子规则约束';
const fe: MetalState = { ox: 3, d: 5, ve: 17, unpaired: 5, spin: 'high', why };
const both = { FeA: fe, FeB: fe };
const atoms: AtomDef[] = [
  { id: 'FeA', el: 'Fe' }, { id: 'FeB', el: 'Fe' }, { id: 'O1', el: 'O' }, { id: 'H1', el: 'H' }, { id: 'O2', el: 'O' }, { id: 'H2', el: 'H' }, ...ALL.flatMap((w) => ligAtoms(w, 'H2O')),
];
const bonds: BondDef[] = [
  { a: 'FeA', b: 'O1', o: 1, dative: 'O1' }, { a: 'FeB', b: 'O1', o: 0, dative: 'O1' }, { a: 'O1', b: 'H1', o: 1 },
  { a: 'FeB', b: 'O2', o: 1, dative: 'O2' }, { a: 'FeA', b: 'O2', o: 0, dative: 'O2' }, { a: 'O2', b: 'H2', o: 1 },
  ...[...WA, 'U'].map((w) => ({ a: 'FeA', b: w, o: 1, dative: w })), ...[...WB, 'V'].map((w) => ({ a: 'FeB', b: w, o: 1, dative: w })), ...ALL.flatMap((w) => ligBonds(w, 'H2O')),
];
const lps: LpDef[] = [
  { id: 'p1', atom: 'O1', toward: 'FeB' }, { id: 'f1', atom: 'O1', opp: ['FeA', 'H1', 'FeB'] }, { id: 'p2', atom: 'O2', toward: 'FeA' }, { id: 'f2', atom: 'O2', opp: ['FeB', 'H2', 'FeA'] },
  { id: 'vm', atom: 'V', tet: ['Va', 'Vb'], k: 0, on: 0 }, { id: 'um', atom: 'U', tet: ['Ua', 'Ub'], k: 0, on: 0 },
  ...ALL.map((w) => ({ id: 'l' + w, atom: w, tet: [w + 'a', w + 'b'] as [string, string], k: 1 as const })),
];
const q = { FeA: '3+', FeB: '3+', O1: '−', O2: '−' };
const lig = (ws: string[]) => [...ws.map((a) => ({ a, s: 0.8, p: 0.12, r0: 2.0 })), { a: 'O1', s: 0.85, p: 0.2, r0: 2.0 }, { a: 'O2', s: 0.85, p: 0.2, r0: 2.0 }];

const rx: Reaction = {
  id: 'iron-olation',
  module: 'condensation',
  equation: '2[Fe(H₂O)₅(OH)]²⁺ → [(H₂O)₄Fe(μ-OH)₂Fe(H₂O)₄]⁴⁺ + 2H₂O',
  netCharge: 4,
  view: { target: [0, 0, 0], dir: [0.15, 0.25, 1], dist: 15 },
  atoms, bonds, lps,
  spectators: [...WA, ...WB].flatMap((w) => ligIds(w, 'H2O')),
  fields: [
    { metal: 'FeA', z: 'a3', x: 'O1', ligands: lig([...WA, 'U']) },
    { metal: 'FeB', z: 'b3', x: 'O2', ligands: lig([...WB, 'V']) },
  ],
  orbitals: [
    { id: 'n1', lobes: [{ at: 'O1', toward: 'FeB', len: 1.25, w: 0.8, ph: 1 }, { at: 'O1', away: 'FeB', len: 0.6, w: 0.45, ph: -1 }, ...dz2('FeB', vnorm([-0.98, 0.2, 0]), 1)] },
    { id: 'n2', lobes: [{ at: 'O2', toward: 'FeA', len: 1.15, w: 0.75, ph: 1 }, { at: 'O2', away: 'FeA', len: 0.6, w: 0.45, ph: -1 }, ...dz2('FeA', vnorm([0.8, -0.6, 0]), 1)] },
  ],
  arrows: [
    { id: 'a1', from: { lp: 'p1' }, to: { atom: 'FeB' }, side: [0, -1, 0] }, { id: 'l1', from: { bond: ['FeB', 'V'] }, to: { atom: 'V' }, side: [1, 0.4, 0] },
    { id: 'a2', from: { lp: 'p2' }, to: { atom: 'FeA' }, side: [0, 1, 0] }, { id: 'l2', from: { bond: ['FeA', 'U'] }, to: { atom: 'U' }, side: [-1, -0.4, 0] },
  ],
  keyframes: [
    {
      title: '反应物：两个 [Fe(H₂O)₅(OH)]²⁺', ep: 0, pos: F[0], q, metals: both, arrows: ['a1', 'l1'], orbs: ['n1'],
      text: '[Fe(H₂O)₆]³⁺ 失去一个质子后，铁上就有了一个 OH⁻。它的氧还有孤对电子，可以再去配位另一个铁。水没有这样的能力，所以必须先水解，才能缩合。',
      orb: 'OH⁻ 的孤对电子指向另一个 Fe 的 e_g 型轨道（图中为 d(z²)），两者同相重叠，形成新的 Fe–O σ 键。',
    },
    {
      title: '过渡态 1：OH⁻ 进来，水离开', ts: true, ep: 0.25, pos: F[1], q, arrows: ['a1', 'l1'], orbs: ['n1'], bonds: { 'FeB-O1': 0.4, 'FeB-V': 0.4 }, lp: { p1: 0.6, vm: 0.5 },
      text: 'OH⁻ 靠近的同时，一个配位水离开。Fe³⁺ 是高自旋 d⁵，没有晶体场稳定化能，换水较快，所以缩合也快。', orb: 'e_g 轨道对金属–配体键是反键的，新键形成时，对应方向上原来的 Fe–OH₂ 键变弱。',
    },
    {
      title: '单羟桥中间体', ep: 0.48, pos: F[2], q, metals: both, arrows: ['a2', 'l2'], orbs: ['n2'], bonds: { 'FeB-O1': 1, 'FeB-V': 0 }, lp: { p1: 0, vm: 1 },
      text: '一个 OH⁻ 同时连着两个铁，放出第一个水。另一个铁上的 OH⁻ 这时正好对着邻近铁上的水，位置很有利。',
      orb: '第二个 OH⁻ 的孤对电子指向另一个 Fe 的 e_g 型轨道。',
    },
    {
      title: '过渡态 2：关环', ts: true, ep: 0.7, pos: F[3], q, arrows: ['a2', 'l2'], orbs: ['n2'], bonds: { 'FeA-O2': 0.4, 'FeA-U': 0.4 }, lp: { p2: 0.6, um: 0.5 },
      text: '第二个 OH⁻ 在同一个分子内进攻，不需要再碰撞一次，因此比第一步容易。', orb: '第二条 Fe–O σ 键形成，第二个水离开。',
    },
    {
      title: '产物：双羟桥二聚体与 2H₂O', ep: 1, pos: F[4], q, metals: both, bonds: { 'FeA-O2': 1, 'FeA-U': 0 }, lp: { p2: 0, um: 1 },
      text: '两个铁和两个羟基氧组成平面四元环，相当于两个八面体共用一条棱。铁的氧化态没有变，这不是氧化还原反应。继续水解、继续以羟基相连，链和层不断长大，最后沉淀出氢氧化铁。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.55, type: 'R', label: '2[Fe(OH)]²⁺' }, { id: 'TS1', x: 0.25, E: 0.85, type: 'TS', label: '搭第一条桥‡' }, { id: 'I', x: 0.48, E: 0.58, type: 'I', label: '单羟桥' },
      { id: 'TS2', x: 0.7, E: 0.76, type: 'TS', label: '关环‡' }, { id: 'P', x: 1, E: 0.3, type: 'P', label: '双羟桥' },
    ],
  },
  factors: [
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: 'pH 约 2–3', text: '一部分铁以 [Fe(OH)]²⁺ 存在，能两两结合成二聚体。' },
        { label: '强酸', dE: { P: 0.32, I: 0.18, TS1: 0.12, TS2: 0.18 }, jump: 'aqua-hydrolysis', text: '几乎全是 [Fe(H₂O)₆]³⁺，没有能搭桥的 OH⁻；已有的羟桥也会被质子化而断开。' },
        { label: '继续加碱', dE: { P: -0.2 }, text: '水解更完全，桥越来越多，最后沉淀出氢氧化铁。加热后，部分羟桥再脱水成为氧桥（氧桥化，oxolation）。' },
      ],
    },
    {
      id: 'm', label: '金属离子',
      options: [
        { label: 'Fe³⁺', text: '高自旋 d⁵，换水较快，缩合在室温下就能进行。' },
        { label: 'Cr³⁺', dE: { TS1: 0.14, TS2: 0.16 }, text: 'd³，三个电子都在 t₂g，配位水极难离开。同样能生成羟桥二聚体，但慢得多。' },
        { label: 'Al³⁺', jump: 'aluminium-amphoterism', text: '也会缩合成多核羟桥离子；碱过量时又溶解成 [Al(OH)₄]⁻。' },
      ],
    },
  ],
  caveats: [
    '两条桥是分两步形成，还是几乎同时形成，没有对照原始动力学文献，单羟桥中间体的寿命不清楚（待核实）。',
    '溶液中铁(III) 二聚体也可能以单氧桥（Fe–O–Fe）的形式存在，两种结构的归属有过不同看法（待核实）。',
    '桥连后两个铁的单电子之间有弱的反铁磁耦合；图中的 d 轨道图把每个铁单独处理，不表示这种耦合。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
