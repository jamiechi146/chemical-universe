import type { AtomDef, BondDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, tet3, vfrom, vmul } from '../../../engine/geom.ts';
import { d4, type Pos } from '../helpers.ts';

/*
 * V(CO)6 (17 e) + PR3 → V(CO)5(PR3) + CO, associative through a seven-coordinate 19-electron species.
 * V is fixed at the origin. PR3 enters in the xy plane between CO(1) and CO(2), where a lobe of the half-filled t2g orbital points;
 * the seven-coordinate species is a pentagonal bipyramid (five ligands in the xy plane, CO(5) and CO(6) on ±z).
 * CO(1) leaves on the mirror-image path (mirror line at 9°), so entry and exit obey microscopic reversibility.
 * Lengths (Å): V–C 2.00, C–O 1.14, V–P 2.65 in the 19-electron species and 2.48 in the product.
 */
const V: Vec3 = [0, 0, 0];
const at = (t: number): Vec3 => [Math.cos(t * D2R), Math.sin(t * D2R), 0];
const co = (k: number, u: Vec3, r = 2.0): Pos => ({ [`C${k}`]: vmul(u, r), [`O${k}`]: vmul(u, r + 1.14) });
const ph3 = (t: number, r: number): Pos => {
  const P = vmul(at(t), r);
  return { P, ...Object.fromEntries(tet3(at(t), [0, 0, 1]).map((d, i) => [`P${'abc'[i]}`, vfrom(P, d, 1.42)])) };
};
/** angles of CO 1–4 and P in the plane; distances of CO(1) and P */
const f = (a: [number, number, number, number], r1: number, p: [number, number]): Pos => ({
  V, ...co(1, at(a[0]), r1), ...co(2, at(a[1])), ...co(3, at(a[2])), ...co(4, at(a[3])), ...co(5, [0, 0, 1]), ...co(6, [0, 0, -1]), ...ph3(...p),
});
const F: Pos[] = [
  f([0, 90, 180, 270], 2.0, [45, 4.8]),
  f([-15, 105, 184, 266], 2.0, [45, 3.3]),
  f([-27, 117, 189, 261], 2.06, [45, 2.65]),
  f([-27, 112, 194, 273], 2.85, [33, 2.53]),
  f([-27, 108, 198, 288], 4.8, [18, 2.48]),
];

const N6 = [1, 2, 3, 4, 5, 6];
const atoms: AtomDef[] = [
  { id: 'V', el: 'V' }, ...N6.flatMap((k) => [{ id: `C${k}`, el: 'C' }, { id: `O${k}`, el: 'O' }]), { id: 'P', el: 'P' }, ...['Pa', 'Pb', 'Pc'].map((id) => ({ id, el: 'H' })),
];
const bonds: BondDef[] = [
  ...N6.flatMap((k) => [{ a: 'V', b: `C${k}`, o: 1, dative: `C${k}` }, { a: `C${k}`, b: `O${k}`, o: 3 }]), { a: 'V', b: 'P', o: 0, dative: 'P' }, ...['Pa', 'Pb', 'Pc'].map((h) => ({ a: 'P', b: h, o: 1 })),
];
const lps: LpDef[] = [
  { id: 'e', atom: 'V', e: 1, dir: at(228) }, { id: 'p', atom: 'P', toward: 'V' }, { id: 'c1', atom: 'C1', toward: 'V', on: 0 }, ...N6.map((k) => ({ id: `o${k}`, atom: `O${k}`, away: `C${k}` })),
];
const q = Object.fromEntries(N6.flatMap((k) => [[`C${k}`, '−'], [`O${k}`, '+']]));
const e17: MetalState = { ox: 0, d: 5, ve: 17, unpaired: 1, spin: 'low', why: 'V 有 5 个价电子，是奇数，六个 CO 再给 12 个，只能到 17；V 太小，周围很挤，也不容易两个分子结合成二聚体' };
const e19: MetalState = { ox: 0, d: 5, ve: 19, unpaired: 1, spin: 'low', why: 'PR₃ 带来一对电子，17 + 2 = 19；第 19 个电子在 V–P 反键轨道里，所以寿命很短' };
const p17: MetalState = { ox: 0, d: 5, ve: 17, unpaired: 1, spin: 'low', why: 'PR₃ 与 CO 都是二电子配体，一换一，仍是 17 电子' };
const U = at(45);
const W = at(135);

const rx: Reaction = {
  id: 'seventeen-electron',
  module: 'organometallic-steps',
  equation: 'V(CO)₆ + PR₃ → V(CO)₅(PR₃) + CO',
  netCharge: 0,
  view: { target: [0.7, 0.3, 0], dir: [0.4, -0.5, 0.77], dist: 14 },
  atoms, bonds, lps,
  spectators: [2, 3, 4, 5, 6].flatMap((k) => [`C${k}`, `O${k}`]),
  simplified: '膦 PR₃（例如 PMe₃、PPh₃）图中画成 PH₃。',
  truncated: { P: '三个有机基团 R（图中换成 H）' },
  orbitals: [
    { id: 'in', lobes: [...d4('V', U, W, 1, 1.35, 0.8), { at: 'P', toward: 'V', len: 1.5, w: 0.95, ph: 1 }] },
    { id: 'anti', nodes: [{ between: ['V', 'P'], r: 0.8 }], lobes: [...d4('V', U, W, 1, 1.25, 0.8), { at: 'P', toward: 'V', len: 1.05, w: 0.8, ph: -1 }, { at: 'P', away: 'V', len: 0.5, w: 0.45, ph: 1 }] },
  ],
  arrows: [
    { id: 'in', from: { lp: 'p' }, to: { atom: 'V' }, side: [-1, 1, 0] },
    { id: 'out', from: { bond: ['V', 'C1'] }, to: { atom: 'C1' }, side: [0, -1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：17 电子的 V(CO)₆', ep: 0, pos: F[0], q, radicals: ['V'], metals: { V: e17 }, arrows: ['in'],
      text: 'V(CO)₆ 有一个未成对电子，是一个稳定的自由基，可以拿到手。它的六个 CO 和 Cr(CO)₆ 一样排成八面体，只是 d 电子少一个：t₂g 轨道里有一个空缺。',
    },
    {
      title: '过渡态 1：PR₃ 从两个 CO 之间进入（决速步）', ts: true, ep: 0.32, pos: F[1], q, metals: { V: e19 }, arrows: ['in'], orbs: ['in'],
      bonds: { 'V-P': 0.35 }, lp: { p: 0.65 },
      text: 'CO 还没有离开，PR₃ 就已经靠近。两个 CO 让开一些，给它腾出位置。',
      orb: 'V 的单电子轨道（t₂g）的瓣正好指向两个 CO 之间，P 的孤对电子与它同相重叠。这里一共三个电子：两个进成键轨道，一个进反键轨道，合起来还剩“半根键”。如果是 18 电子配合物，这个轨道是满的，四个电子把成键和反键都填满，什么也得不到。',
    },
    {
      title: '七配位的 19 电子中间体', ep: 0.5, pos: F[2], q, radicals: ['V'], metals: { V: e19 }, arrows: ['out'], orbs: ['anti'],
      bonds: { 'V-P': 1 }, lp: { p: 0 },
      text: '五个配体挤在一个平面里，上下各一个 CO。17 + 2 = 19，未成对电子还是一个。这个物种寿命很短。',
      orb: '未成对电子现在处在 V–P 反键轨道里（V 与 P 之间有节面）。它削弱 V 与配体的结合，只要放走一个配体，电子就能回到较低的轨道，所以 CO 很快离开。',
    },
    {
      title: '过渡态 2：CO 离开', ts: true, ep: 0.68, pos: F[3], q, metals: { V: e19 }, arrows: ['out'],
      bonds: { 'V-C1': 0.45 }, lp: { c1: 0.55 },
      text: 'CO 带着自己的一对电子离开。它走的路正好是 PR₃ 进来那条路的镜像。如果离开的是 PR₃，就回到反应物。',
    },
    {
      title: '产物：V(CO)₅(PR₃) 与 CO', ep: 1, pos: F[4], q, radicals: ['V'], metals: { V: p17 },
      bonds: { 'V-C1': 0 }, lp: { c1: 1 },
      text: '产物仍是 17 电子的自由基，八面体，有一个未成对电子。从头到尾未成对电子数都是 1，电子数按 17 → 19 → 17 变化。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.34, type: 'R', label: '17e' }, { id: 'TS1', x: 0.32, E: 0.7, type: 'TS', label: 'PR₃ 进入‡' }, { id: 'I', x: 0.5, E: 0.6, type: 'I', label: '19e' },
      { id: 'TS2', x: 0.68, E: 0.67, type: 'TS', label: 'CO 离开‡' }, { id: 'P', x: 1, E: 0.22, type: 'P', label: '17e' },
    ],
  },
  factors: [
    {
      id: 'n', label: '价电子数',
      options: [
        { label: '17 电子：V(CO)₆', text: '有一个半空的轨道可以接受进攻，走缔合机理，25 °C 就能很快交换配体。' },
        { label: '18 电子：[V(CO)₆]⁻、Cr(CO)₆', dE: { TS1: 0.3, I: 0.34, TS2: 0.3 }, jump: 'carbonyl-substitution', text: '缔合要经过 20 电子的物种，一对电子进反键轨道，太高了。[V(CO)₆]⁻ 只比 V(CO)₆ 多一个电子，在 80 °C 熔融的 PPh₃ 里也不反应。Cr(CO)₆ 要加热或光照，先断开一个 M–CO 键才行，那是解离机理。' },
      ],
    },
    {
      id: 'nu', label: '进入的配体',
      options: [
        { label: 'PMe₃（小，给电子强）', text: '决速步中有 PR₃，所以速率与它的浓度成正比，也随它的给电子能力和大小而变。' },
        { label: 'PPh₃（大，给电子弱）', dE: { TS1: 0.1, I: 0.08, TS2: 0.06 }, text: '孤对电子的能量较低，体积又大，靠近 V 更难，反应较慢。' },
      ],
    },
    {
      id: 'use', label: '怎样让 18 电子配合物也这样反应',
      options: [
        { label: '不处理', text: '18 电子配合物保持惰性。' },
        { label: '拿走一个电子', text: '用电极或少量氧化剂把 18 电子配合物氧化成 17 电子，它很快就换掉配体，再从另一个 18 电子分子那里取回一个电子，形成链反应。[CpMn(CO)₂(MeCN)] 换成 PPh₃ 时，每转移一个电子可以带来约 250 次取代。' },
      ],
    },
  ],
  caveats: [
    '图中把 19 电子的七配位物种画成很浅的中间体。它也可能只是一个过渡态，即进入与离开合成一步；二级速率方程分不清这两种情况（待核实）。',
    '七配位时的形状（五角双锥）和 PR₃ 从八面体的棱上进入，是按单电子轨道的方向推出来的，没有对照计算结果（待核实）。',
    'V 上的小点表示未成对电子，它实际分布在 V 的 d 轨道和各个 CO 上，不在一个固定方向。真实的 V(CO)₆ 的 t₂g⁵ 有 Jahn–Teller 畸变的倾向，图中画成正八面体。',
    '配位的 CO 中，C 标“−”、O 标“+”是 Lewis 结构的形式电荷；V 的氧化态是 0。',
    '所引论文只核对了题录，没有读全文；进入配体的影响按通常的说法写出（待核实）。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
