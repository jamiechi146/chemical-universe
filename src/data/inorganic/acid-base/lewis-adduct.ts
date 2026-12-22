import type { Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vfrom } from '../../../engine/geom.ts';
import { lp3 } from '../../organic/helpers.ts';
import { ammonia, type Pos } from '../helpers.ts';

/*
 * BF3 + NH3 → H3N–BF3. B on the x axis (left), N on the right with its lone pair towards B. The B–F bonds bend away from
 * N as it approaches: angle N–B–F 90° → 105°. Lengths (Å): B–F 1.31 → 1.38, B–N 1.60 in the product.
 */
const FS = ['F1', 'F2', 'F3'];
function frame(b: number, n: number, bf: number, ang: number): Pos {
  const B: Vec3 = [b, 0, 0];
  const p: Pos = { B, ...ammonia('N', [n, 0, 0], [-1, 0, 0], 60, [0, 1, 0]) };
  FS.forEach((f, i) => {
    const t = (90 + 120 * i) * D2R;
    p[f] = vfrom(B, [Math.cos(ang * D2R), Math.sin(ang * D2R) * Math.sin(t), Math.sin(ang * D2R) * Math.cos(t)], bf);
  });
  return p;
}
const F = [frame(-1.6, 1.9, 1.31, 90), frame(-1.15, 1.3, 1.33, 95), frame(-0.8, 0.8, 1.38, 105)];

const rx: Reaction = {
  id: 'lewis-adduct',
  module: 'acid-base',
  equation: 'BF₃ + NH₃ → H₃N–BF₃',
  netCharge: 0,
  view: { target: [0, 0, 0], dir: [0.3, 0.35, 1], dist: 9 },
  atoms: [{ id: 'B', el: 'B' }, ...FS.map((id) => ({ id, el: 'F' })), { id: 'N', el: 'N' }, ...['Na', 'Nb', 'Nc'].map((id) => ({ id, el: 'H' }))],
  bonds: [...FS.map((f) => ({ a: 'B', b: f, o: 1 })), { a: 'B', b: 'N', o: 0 }, ...['Na', 'Nb', 'Nc'].map((h) => ({ a: 'N', b: h, o: 1 }))],
  lps: [...FS.flatMap((f) => lp3(f, 'B', [1, 0, 0])), { id: 'n', atom: 'N', toward: 'B' }],
  orbitals: [
    {
      id: 'da',
      lobes: [
        { at: 'N', toward: 'B', len: 1.5, w: 1.0, ph: 1 },
        { at: 'B', dir: [1, 0, 0], len: 1.25, w: 0.95, ph: 1 },
        { at: 'B', dir: [-1, 0, 0], len: 1.25, w: 0.95, ph: -1 },
      ],
    },
  ],
  arrows: [{ id: 'a', from: { lp: 'n' }, to: { atom: 'B' }, side: [0, 1, 0], bend: 0.9 }],
  keyframes: [
    {
      title: '反应物：平面的 BF₃ 与 NH₃', ep: 0, pos: F[0], q: { B: 'δ+' }, arrows: ['a'], orbs: ['da'], exceptions: { B: 'electron-deficient' },
      text: 'BF₃ 是平面三角形，B 周围只有 6 个价电子，垂直于分子平面有一个空的 2p 轨道，是 Lewis 酸。NH₃ 有一对孤对电子，是 Lewis 碱。',
      orb: 'N 的孤对电子（HOMO）沿着垂直于 BF₃ 平面的方向，与 B 的空 2p 轨道（LUMO）同相重叠。从侧面靠近时重叠很小，而且会撞上 F。',
    },
    {
      title: '过渡态：B–N 开始成键', ts: true, ep: 0.4, pos: F[1], q: { N: 'δ+', B: 'δ−' }, arrows: ['a'], orbs: ['da'],
      bonds: { 'B-N': 0.4 }, lp: { n: 0.6 },
      text: '孤对电子流向 B，三个 B–F 键开始向后弯。没有旧键要断，所以几乎没有能垒，两种气体一接触就反应。',
      orb: '重叠越大，两个电子的能量降得越低，这就是反应的推动力。',
    },
    {
      title: '产物：加合物 H₃N–BF₃', ep: 1, pos: F[2], q: { N: '+', B: '−' },
      bonds: { 'B-N': 1 }, lp: { n: 0 },
      text: 'B 变成近似四面体，满足八隅体。B–N 键的两个电子都来自 N，叫配位键；形成以后，它与普通的单键没有区别。N 上的“+”和 B 上的“−”是形式电荷。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.7, type: 'R', label: 'BF₃ + NH₃' },
      { id: 'TS', x: 0.4, E: 0.75, type: 'TS', label: '‡' },
      { id: 'P', x: 1, E: 0.12, type: 'P', label: 'H₃N–BF₃' },
    ],
  },
  factors: [
    {
      id: 'acid', label: 'Lewis 酸',
      options: [
        { label: 'BF₃', text: 'F 的孤对电子部分填入 B 的空 p 轨道（π 作用），成键时要先失去这部分稳定化。' },
        { label: 'BCl₃', dE: { P: -0.05 }, text: '虽然 F 的电负性更大，BCl₃ 的酸性却更强。常见解释是 Cl 与 B 的 π 作用较弱；这个解释**存在争议**，另一种说法强调 F 更小、配体之间挤得更紧。' },
        { label: 'BBr₃', dE: { P: -0.08 }, text: '三者中酸性最强，次序为 BF₃ < BCl₃ < BBr₃。' },
      ],
    },
    {
      id: 'size', label: '取代基的大小',
      options: [
        { label: '小（NH₃、BF₃）', text: 'N 可以一直靠近到成键距离。' },
        { label: '很大（例如 t-Bu₃P 与 B(C₆F₅)₃）', dE: { TS: 0.15, P: 0.75 }, jump: 'flp-hydrogen', text: '取代基互相顶住，孤对电子够不到 B，不能形成加合物。这样的“受阻”酸碱对却可以合力拆开 H₂。' },
      ],
    },
  ],
  caveats: ['BCl₃ 与 BBr₃ 的能量差只示意次序，不代表数值。', '键长取典型值；轨道形状为定性示意。'],
};
export default rx;
