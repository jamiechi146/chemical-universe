import type { Keyframe, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vfrom } from '../../../engine/geom.ts';
import { ammonia, d4, dz2, ligAtoms, ligBonds, ligIds, type Pos } from '../helpers.ts';
import { wat } from './water-exchange.ts';

/*
 * [Cu(H2O)6]2+ + 4 NH3 → [Cu(NH3)4(H2O)2]2+ + 4 H2O. The final plane is xz, the final long axis is y (waters A, B).
 * Sites 1–4 in the plane at azimuths 15°, 195°, 105°, 285°; ammonia Nk enters from above, water Wk leaves below.
 *   1  N1 replaces W1 on the long (Jahn–Teller) axis, which is the axis of sites 1 and 2 at the start
 *   2  the long axis switches from sites 1/2 to y        3–5  N2, N3, N4 in one step each (simplified)
 * Typical lengths (Å): Cu–O 1.97 (short), 2.38 (long), Cu–N 2.02.
 */
const AZ = [15, 195, 105, 285];
const O0: Vec3 = [0, 0, 0];
/** direction of site k, raised by `el` degrees above the plane */
const u = (k: number, el = 0): Vec3 => [Math.cos(AZ[k] * D2R) * Math.cos(el * D2R), Math.sin(el * D2R), Math.sin(AZ[k] * D2R) * Math.cos(el * D2R)];
const tan = (k: number): Vec3 => [-Math.sin(AZ[k] * D2R), 0, Math.cos(AZ[k] * D2R)];
const neg = (v: Vec3): Vec3 => [-v[0], -v[1], -v[2]];
type P2 = [number, number]; // elevation, distance
const OUT: P2 = [42, 4.5];
const GONE: P2 = [-42, 4.5];
function frame(ax: number, n: P2[], w: P2[]): Pos {
  const p: Pos = { Cu: O0, ...wat('A', [0, ax, 0], [0, 1, 0], [0.8, 0, 0.6]), ...wat('B', [0, -ax, 0], [0, -1, 0], [0.6, 0, -0.8]) };
  for (let k = 0; k < 4; k++) {
    const dn = u(k, n[k][0]);
    const dw = u(k, w[k][0]);
    Object.assign(p, ammonia(`N${k + 1}`, vfrom(O0, dn, n[k][1]), neg(dn), 0, tan(k)), wat(`W${k + 1}`, vfrom(O0, dw, w[k][1]), dw, tan(k)));
  }
  return p;
}
const S = 1.97;
const N = 2.02;
const L = 2.38;
const iN: P2 = [0, N];
const iW: P2 = [0, S];
const tN: P2 = [28, 2.9];
const tW: P2 = [-28, 2.9];
const F: Pos[] = [
  frame(S, [OUT, OUT, OUT, OUT], [[0, L], [0, L], iW, iW]),
  frame(S, [[27, 2.95], OUT, OUT, OUT], [[-27, 3.0], [0, 2.32], iW, iW]),
  frame(S, [[0, 2.3], OUT, OUT, OUT], [GONE, [0, L], iW, iW]),
  frame(2.12, [[0, 2.14], OUT, OUT, OUT], [GONE, [0, 2.14], iW, iW]),
  frame(L, [iN, OUT, OUT, OUT], [GONE, iW, iW, iW]),
  frame(L, [iN, tN, OUT, OUT], [GONE, tW, iW, iW]),
  frame(L, [iN, iN, OUT, OUT], [GONE, GONE, iW, iW]),
  frame(L, [iN, iN, tN, OUT], [GONE, GONE, tW, iW]),
  frame(L, [iN, iN, iN, OUT], [GONE, GONE, GONE, iW]),
  frame(L, [iN, iN, iN, tN], [GONE, GONE, GONE, tW]),
  frame(L, [iN, iN, iN, iN], [GONE, GONE, GONE, GONE]),
];

const WS = ['W1', 'W2', 'W3', 'W4'];
const NS = ['N1', 'N2', 'N3', 'N4'];
const cu: MetalState = { ox: 2, d: 9, ve: 21, unpaired: 1, why: 'd⁹，反键的 e_g 轨道中有 3 个电子；经典配合物，不受 18 电子规则约束' };
const q = { Cu: '2+' };
const st = { q, metals: { Cu: cu } };
const swap = (k: number) => ({ arrows: [`n${k}`, `w${k}`], bonds: { [`Cu-N${k}`]: 0.4, [`Cu-W${k}`]: 0.35 }, lp: { [`n${k}`]: 0.6, [`w${k}`]: 0.6 } });
const done = (k: number) => ({ bonds: { [`Cu-N${k}`]: 1, [`Cu-W${k}`]: 0 }, lp: { [`n${k}`]: 0, [`w${k}`]: 1 } });

const lps: LpDef[] = [
  ...NS.map((n, i) => ({ id: `n${i + 1}`, atom: n, toward: 'Cu' })), ...WS.map((w, i) => ({ id: `w${i + 1}`, atom: w, toward: 'Cu', on: 0 })),
  ...[...WS, 'A', 'B'].map((w) => ({ id: 'p' + w, atom: w, opp: [w + 'a', w + 'b', 'Cu'] })),
];
const keyframes: Keyframe[] = [
  {
    title: '反应物：[Cu(H₂O)₆]²⁺ 与 4 个 NH₃', ep: 0, pos: F[0], ...st, arrows: ['n1', 'w1'], orbs: ['jt'],
    text: 'Cu²⁺ 是 d⁹，八面体被拉长（姜–泰勒畸变）：一条轴上的两个水离得远、结合松，另外四个水结合较牢。所以 Cu²⁺ 换水极快。',
    orb: '两个 e_g 轨道里共有 3 个电子。沿长轴伸展的这一个（图中所示）有 2 个，对长轴上的 Cu–O 键是反键的，这两条键因此又长又弱；另一个指向四条短键，只有 1 个。',
  },
  {
    title: '过渡态 1：NH₃ 换掉长轴上的水', ts: true, ep: 0.1, pos: F[1], q, ...swap(1),
    text: 'NH₃ 从最容易离开的水那里进入，能垒很低。',
  },
  {
    title: 'NH₃ 先结合在长轴上', ep: 0.2, pos: F[2], ...st, ...done(1),
    text: 'NH₃ 是比水更强的 σ 给体，但在长轴上，它面对的是填了 2 个电子的 e_g 轨道，键还不够强。',
  },
  {
    title: '过渡态 2：长轴换方向', ts: true, ep: 0.3, pos: F[3], q,
    text: '原来的长轴缩短，另一条轴拉长。只要键长稍微改变就能完成，非常快。中途各条键差不多长。',
  },
  {
    title: '[Cu(NH₃)(H₂O)₅]²⁺', ep: 0.4, pos: F[4], ...st, arrows: ['n2', 'w2'], orbs: ['eq'],
    text: 'NH₃ 转到了短键的平面里，结合得更牢。上下两个水成了长轴上的弱配体。溶液颜色开始变深。',
    orb: '长轴现在是上下方向。NH₃ 的孤对电子正对着 d(x²−y²) 的瓣，同相重叠。这个轨道只有 1 个电子，反键作用小，所以平面内的键强。',
  },
  {
    title: '过渡态 3：第二个 NH₃ 进入', ts: true, ep: 0.5, pos: F[5], q, ...swap(2),
    text: '后三次取代与第一次相同，也是先换长轴上的水、再换轴；图中合并成一步来画。',
  },
  { title: '[Cu(NH₃)₂(H₂O)₄]²⁺', ep: 0.6, pos: F[6], ...st, ...done(2), arrows: ['n3', 'w3'], text: '两个 NH₃ 可以相对，也可以相邻，图中画相对的一种。' },
  { title: '过渡态 4：第三个 NH₃ 进入', ts: true, ep: 0.7, pos: F[7], q, ...swap(3), text: '每一步都是一个 NH₃ 换掉一个 H₂O。' },
  { title: '[Cu(NH₃)₃(H₂O)₃]²⁺', ep: 0.8, pos: F[8], ...st, ...done(3), arrows: ['n4', 'w4'], text: '逐级稳定常数一步比一步小：剩下能换的水越来越少，已结合的 NH₃ 离开的机会越来越多。' },
  { title: '过渡态 5：第四个 NH₃ 进入', ts: true, ep: 0.9, pos: F[9], q, ...swap(4), text: '平面内最后一个水离开。' },
  {
    title: '产物：[Cu(NH₃)₄(H₂O)₂]²⁺ 与 4H₂O', ep: 1, pos: F[10], ...st, ...done(4),
    text: '四个 NH₃ 在一个平面内，上下各有一个离得较远的水，溶液呈深蓝色。NH₃ 的配体场比水强，d 轨道分裂变大，吸收移向短波，颜色由浅蓝变成深蓝。',
  },
];

const rx: Reaction = {
  id: 'copper-ammine',
  module: 'octahedral-substitution',
  equation: '[Cu(H₂O)₆]²⁺ + 4NH₃ → [Cu(NH₃)₄(H₂O)₂]²⁺ + 4H₂O',
  netCharge: 2,
  view: { target: [0, 0, 0], dir: [0.1, 0.28, 1], dist: 14 },
  atoms: [{ id: 'Cu', el: 'Cu' }, ...['A', 'B', ...WS].flatMap((w) => ligAtoms(w, 'H2O')), ...NS.flatMap((n) => ligAtoms(n, 'NH3'))],
  bonds: [
    ...['A', 'B', ...WS].map((w) => ({ a: 'Cu', b: w, o: 1, dative: w })), ...NS.map((n) => ({ a: 'Cu', b: n, o: 0, dative: n })),
    ...['A', 'B', ...WS].flatMap((w) => ligBonds(w, 'H2O')), ...NS.flatMap((n) => ligBonds(n, 'NH3')),
  ],
  lps,
  spectators: [...ligIds('A', 'H2O'), ...ligIds('B', 'H2O')],
  fields: [{ metal: 'Cu', z: 'A', x: 'N1', ligands: [...['A', 'B', ...WS].map((a) => ({ a, s: 0.8, p: 0.12, r0: S })), ...NS.map((a) => ({ a, s: 1, r0: N }))] }],
  orbitals: [
    { id: 'jt', lobes: dz2('Cu', u(0), 1, 1.35, 0.8) },
    { id: 'eq', lobes: [...d4('Cu', u(0), u(2), 1, 1.2, 0.7), { at: 'N1', toward: 'Cu', len: 0.95, w: 0.65, ph: 1 }] },
  ],
  arrows: [1, 2, 3, 4].flatMap((k) => [
    { id: `n${k}`, from: { lp: `n${k}` }, to: { atom: 'Cu' }, side: [0, 1, 0] as Vec3 }, { id: `w${k}`, from: { bond: ['Cu', `W${k}`] as [string, string] }, to: { atom: `W${k}` }, side: [0, -1, 0] as Vec3 },
  ]),
  simplified: '第一次取代画出了长轴换方向的细节，后三次各合并成一步。溶剂水和氨水中的 OH⁻ 没有画出。',
  keyframes,
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.8, type: 'R', label: '反应物' }, { id: 'TS1', x: 0.1, E: 0.9, type: 'TS', label: '第 1 个 NH₃‡' }, { id: 'I1', x: 0.2, E: 0.74, type: 'I', label: '长轴上' }, { id: 'TS2', x: 0.3, E: 0.78, type: 'TS', label: '换轴‡' },
      { id: 'I2', x: 0.4, E: 0.62, type: 'I', label: '1 NH₃' }, { id: 'TS3', x: 0.5, E: 0.73, type: 'TS', label: '第 2 个‡' }, { id: 'I3', x: 0.6, E: 0.46, type: 'I', label: '2 NH₃' }, { id: 'TS4', x: 0.7, E: 0.58, type: 'TS', label: '第 3 个‡' },
      { id: 'I4', x: 0.8, E: 0.33, type: 'I', label: '3 NH₃' }, { id: 'TS5', x: 0.9, E: 0.46, type: 'TS', label: '第 4 个‡' }, { id: 'P', x: 1, E: 0.23, type: 'P', label: '4 NH₃' },
    ],
  },
  factors: [
    {
      id: 'c', label: '氨水的用量',
      options: [
        { label: '过量', text: '总的稳定常数约为 1 × 10¹³，四个 NH₃ 都结合上去，得到深蓝色溶液。' },
        { label: '少量', text: '氨水显碱性，先生成浅蓝色的 Cu(OH)₂ 沉淀。继续加氨水，NH₃ 与 Cu²⁺ 结合，沉淀溶解，变成深蓝色溶液。' },
        { label: '液氨或极浓氨水', text: '第五个 NH₃ 只能结合在长轴上，键很弱；在水溶液中得不到 [Cu(NH₃)₆]²⁺。' },
      ],
    },
    {
      id: 'h', label: '加酸',
      options: [
        { label: '不加', text: '铜氨配离子稳定存在。' },
        { label: '加强酸', dE: { P: 0.5, I4: 0.38, I3: 0.26, I2: 0.12, TS5: 0.4, TS4: 0.3, TS3: 0.14 }, text: 'H⁺ 与 NH₃ 结合成 NH₄⁺，NH₃ 被拿走，配离子逐步变回 [Cu(H₂O)₆]²⁺，颜色变浅。活泼的配合物很快就会这样变化；惰性的 [Co(NH₃)₆]³⁺ 在酸中却能保存很久。' },
      ],
    },
    {
      id: 'm', label: '金属离子',
      options: [
        { label: 'Cu²⁺（d⁹）', text: '换水速率常数 4.4 × 10⁹ s⁻¹，几乎一混合就完成。' },
        { label: 'Ni²⁺（d⁸）', dE: { TS1: 0.06, TS3: 0.14, TS4: 0.14, TS5: 0.14 }, jump: 'eigen-wilkins', text: '没有姜–泰勒畸变，换水慢约十万倍；六个水可以全部换成 NH₃。' },
      ],
    },
  ],
  caveats: [
    'd 轨道能级图的 z 轴始终取上下方向（最后的长轴）。前三帧的长轴在平面内，所以那时最高的能级与后面的名称不同，成分是混合的。',
    'NH₃ 先进入长轴、再换轴，是按姜–泰勒畸变和极快的换水速率推出的常见解释，没有对照原始动力学文献（待核实）。',
    '近年有研究认为水溶液中的 Cu²⁺ 也可能是五配位的，与六配位快速互变；图中按教材的六配位画（待核实）。',
    '稳定常数取自 Miessler 10.1.1，换水速率常数取自表 12.1。键长取典型值，能量图、d 轨道能级和轨道形状为定性示意。',
  ],
};
export default rx;
