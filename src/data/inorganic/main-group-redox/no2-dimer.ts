import type { AtomDef, BondDef, Lobe, LpDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { vfrom } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * 2 NO2 ⇌ N2O4 (planar, D2h). N–N along x, final molecular plane = xy.
 * Lengths (Å) and angles: NO2 N–O 1.19, 134°; N2O4 N–O 1.19, N–N 1.75, 135°.
 * Both N–O bonds of a nitro unit are drawn with order 1.5; the third pair of each O is the delocalised π pair, shown at half weight.
 */
const C67 = Math.cos((67 * Math.PI) / 180);
const S67 = Math.sin((67 * Math.PI) / 180);
/** nitro unit at x, unpaired electron towards the partner (s = +1: along +x); tilt = rotation of its plane about x */
const unit = (n: string, a: string, b: string, x: number, s: 1 | -1, tilt = 0): Pos => {
  const t = (tilt * Math.PI) / 180;
  const N: Vec3 = [x, 0, 0];
  const y: Vec3 = [0, Math.cos(t), Math.sin(t)];
  const d = (k: 1 | -1): Vec3 => [-s * C67, k * S67 * y[1], k * S67 * y[2]];
  return { [n]: N, [a]: vfrom(N, d(1), 1.19), [b]: vfrom(N, d(-1), 1.19) };
};
const f = (d: number, tilt = 0): Pos => ({ ...unit('N1', 'O1', 'O2', -d / 2, 1), ...unit('N2', 'O3', 'O4', d / 2, -1, tilt) });

const oLps = (o: string, n: string, other: string): LpDef[] => [
  { id: o + 'a', atom: o, away: n, ang: 60, az: 0, ref: other }, { id: o + 'b', atom: o, away: n, ang: 60, az: 180, ref: other }, { id: o + 'c', atom: o, perp: [n, other], on: 0.5 },
];
const nitro = (n: string, a: string, b: string): BondDef[] => [{ a: n, b: a, o: 1.5, ref: b }, { a: n, b, o: 1.5, ref: a }];
/** singly occupied orbital of NO2: hybrid on N pointing outwards, antibonding to the in-plane p orbitals of O */
const somo = (n: string, a: string, b: string, s: 1 | -1): Lobe[] => [
  { at: n, dir: [s, 0, 0], len: 1.35, w: 0.95, ph: 1 }, { at: n, dir: [-s, 0, 0], len: 0.55, w: 0.45, ph: -1 },
  ...[a, b].flatMap((o): Lobe[] => [{ at: o, dir: [s, 0, 0], len: 0.65, w: 0.5, ph: 1 }, { at: o, dir: [-s, 0, 0], len: 0.65, w: 0.5, ph: -1 }]),
];
const Q = { N1: '+', N2: '+', O1: '½−', O2: '½−', O3: '½−', O4: '½−' };
const RAD = { radicals: ['N1', 'N2'], exceptions: { N1: 'radical', N2: 'radical' } as const };
const at = (id: string, el: string): AtomDef => ({ id, el });

const rx: Reaction = {
  id: 'no2-dimer',
  module: 'main-group-redox',
  equation: '2NO₂ ⇌ N₂O₄',
  netCharge: 0,
  view: { target: [0, 0, 0], dir: [0.12, 0.3, 1], dist: 9.5 },
  atoms: [at('N1', 'N'), at('O1', 'O'), at('O2', 'O'), at('N2', 'N'), at('O3', 'O'), at('O4', 'O')],
  bonds: [...nitro('N1', 'O1', 'O2'), ...nitro('N2', 'O3', 'O4'), { a: 'N1', b: 'N2', o: 0 }],
  centers: { u1: ['N1', 'O1', 'O2'], u2: ['N2', 'O3', 'O4'] },
  lps: [
    { id: 's1', atom: 'N1', toward: 'N2', e: 1 }, { id: 's2', atom: 'N2', toward: 'N1', e: 1 },
    ...oLps('O1', 'N1', 'O2'), ...oLps('O2', 'N1', 'O1'), ...oLps('O3', 'N2', 'O4'), ...oLps('O4', 'N2', 'O3'),
  ],
  orbitals: [
    { id: 'so', lobes: [...somo('N1', 'O1', 'O2', 1), ...somo('N2', 'O3', 'O4', -1)] },
    { id: 'nn', lobes: [{ between: ['N1', 'N2'], w: 1.15, ph: 1 }] },
  ],
  arrows: [
    { id: 'h1', from: { lp: 's1' }, to: { bond: ['N1', 'N2'] }, side: [0, 1, 0], half: true }, { id: 'h2', from: { lp: 's2' }, to: { bond: ['N1', 'N2'] }, side: [0, -1, 0], half: true },
  ],
  keyframes: [
    {
      title: '反应物：两个 NO₂', ep: 0, pos: f(4.4, 55), q: Q, ...RAD,
      text: 'NO₂ 有 17 个价电子，是奇数，必有一个未成对电子，所以是顺磁性的。它呈红棕色，键角约 134°，比 120° 大，因为 N 上只有一个电子而不是一对，对两根 N–O 键的排斥较小。',
    },
    {
      title: 'N 对 N，转到同一平面', ep: 0.25, pos: f(3.5, 15), q: Q, ...RAD, arrows: ['h1', 'h2'], orbs: ['so'],
      text: '两个分子用 N 对着 N 靠近。每个鱼钩箭头表示一个电子。', orb: '未成对电子的轨道（SOMO）主要在 N 上，向外伸出。两个 SOMO 能量相同，头对头同相重叠，两个电子都进入成键轨道。',
    },
    {
      title: '过渡区：N–N 键开始形成', ts: true, ep: 0.5, pos: f(2.5), q: Q, arrows: ['h1', 'h2'], orbs: ['so'], bonds: { 'N1-N2': 0.5 }, lp: { s1: 0.5, s2: 0.5 },
      text: '不需要先断开任何键，所以几乎没有能垒，两个分子以合适的方向相遇就能结合。', orb: '两个 SOMO 的重叠越来越大。',
    },
    {
      title: '产物：平面形的 N₂O₄', ep: 1, pos: f(1.75), q: Q, orbs: ['nn'], bonds: { 'N1-N2': 1 }, lp: { s1: 0, s2: 0 },
      text: '电子全部成对，N₂O₄ 无色、抗磁性。N–N 键长约 1.75 Å，比肼中的 N–N 单键（约 1.45 Å）长得多，很弱，升温就断开。六个原子在同一平面上。',
      orb: '两个电子成对填入 N–N 的 σ 轨道。SOMO 有一部分分布在 O 上，N 与 N 之间的重叠因此不大；两个 N 又都带正的形式电荷，互相排斥，所以键长而弱。',
    },
  ],
  profile: {
    points: [{ id: 'R', x: 0, E: 0.7, type: 'R', label: '2NO₂' }, { id: 'TS1', x: 0.5, E: 0.72, type: 'TS', label: '几乎没有能垒' }, { id: 'P', x: 1, E: 0.3, type: 'P', label: 'N₂O₄' }],
  },
  factors: [
    {
      id: 't', label: '温度',
      options: [
        { label: '室温', text: '两种分子都大量存在，混合气体呈棕色。生成 N₂O₄ 放热（约 57 kJ/mol），但两个分子变成一个，熵减小。' },
        { label: '冷却', dE: { P: -0.1 }, text: '平衡移向放热的一侧，生成更多 N₂O₄，颜色变浅。图中产物降低，表示 N₂O₄ 在平衡中更占优势（吉布斯能更有利），键能并没有改变。' },
        { label: '加热', dE: { P: 0.3 }, text: '平衡移向 NO₂，颜色变深。温度越高，熵的作用越大，一个分子分成两个更有利。图中产物抬高，表示 N₂O₄ 在平衡中不再占优势（吉布斯能变得不利），键能并没有改变。' },
      ],
    },
    {
      id: 'p', label: '压强',
      options: [
        { label: '常压', text: 'NO₂ 与 N₂O₄ 处于动态平衡，正逆反应的速率相等。' },
        { label: '压缩体积', dE: { P: -0.06 }, text: '刚压缩时，NO₂ 的浓度变大，颜色先变深；随后平衡移向分子数少的一侧，颜色又变浅一些，但仍比压缩前深。' },
      ],
    },
    {
      id: 'mol', label: '换成 NO',
      options: [
        { label: 'NO₂', text: '未成对电子主要在 N 上，轨道向外伸出，适合形成 N–N 键。' },
        { label: 'NO', dE: { P: 0.33 }, jump: 'no-oxidation', text: 'NO 也有一个未成对电子，但在 π* 轨道上，由 N 和 O 共有；成键后 N–O 键级之和几乎没有增加。所以 NO 的二聚体弱得多，常温下几乎都是单个的 NO。' },
      ],
    },
  ],
  caveats: [
    '两个自由基结合几乎没有能垒。能量图必须在反应物与产物之间画出一个过渡态，所以把它画得只比反应物略高，不代表真有一个可以测出的能垒。',
    'N₂O₄ 保持平面的原因不止一种解释：常见的说法是 O 上的孤对电子部分进入对面 N–N 键的 σ*，以及两侧 O 与 O 之间的弱相互作用（待核实）。',
    'O 上半透明的那一对电子，表示分布在 O–N–O 上的离域 π 电子；两根 N–O 键等长，键级都是 1.5。',
    'NO₂ 也能用 O 与另一个 N 结合，得到 ONONO₂，见“二氧化氮与水反应”。',
    '气相中新生成的 N₂O₄ 带有多余的能量，要与其他分子碰撞把能量带走，才能稳定下来；图中没有画出。',
    '能量图为定性示意。',
  ],
};
export default rx;
