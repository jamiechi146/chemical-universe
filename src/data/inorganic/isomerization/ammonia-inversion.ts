import type { ArrowDef, AtomDef, BondDef, Keyframe, LpDef, OrbitalDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * Pyramidal inversion. The central atom X stays at the origin, the threefold axis is y; the hydrogens swing from below to above.
 *   default NH3: N–H 1.01 Å, H–N–H 107°;  variant PH3: P–H 1.42 Å, H–P–H 93.5°. The planar form is the transition state.
 * The lone pair is drawn as two halves: `up` above X, `dn` below X; in the planar form both are half visible (one pair in a p orbital).
 */
/** r: X–H length; hxh: angle H–X–H; s: −1 hydrogens below, +1 above, 0 planar */
const f = (r: number, hxh: number, s: -1 | 0 | 1): Pos => {
  const sin = s === 0 ? 1 : (2 / Math.sqrt(3)) * Math.sin((hxh / 2) * D2R);
  const cos = Math.sqrt(Math.max(0, 1 - sin * sin)) * s;
  const p: Pos = { X: [0, 0, 0] };
  ['H1', 'H2', 'H3'].forEach((h, i) => {
    const a = (90 + 120 * i) * D2R;
    p[h] = [r * sin * Math.sin(a), r * cos, r * sin * Math.cos(a)];
  });
  return p;
};
const atoms = (el: string): AtomDef[] => [{ id: 'X', el }, { id: 'H1', el: 'H', lab: 'H¹' }, { id: 'H2', el: 'H', lab: 'H²' }, { id: 'H3', el: 'H', lab: 'H³' }];
const bonds: BondDef[] = ['H1', 'H2', 'H3'].map((b) => ({ a: 'X', b, o: 1 }));
const U: Vec3 = [0, 1, 0];
const D: Vec3 = [0, -1, 0];
const lps: LpDef[] = [{ id: 'up', atom: 'X', dir: U }, { id: 'dn', atom: 'X', dir: D, on: 0 }];
const pair = (id: string, up: number, dn: number, k: number): OrbitalDef => ({
  id, lobes: [{ at: 'X', dir: U, len: up * k, w: 0.62 * up * k, ph: 1 }, { at: 'X', dir: D, len: dn * k, w: 0.62 * dn * k, ph: -1 }],
});
const orbs = (k: number) => [pair('o0', 1.5, 0.6, k), pair('o1', 1.3, 1.3, k), pair('o2', 0.6, 1.5, k)];
const arrow = (off: number): ArrowDef[] => [{ id: 'thr', from: { lp: 'up' }, to: { atom: 'X', off: [0, -off, 0] }, side: [1, 0, 0], bend: 1.3 }];

const n: Keyframe[] = [
  {
    title: 'NH₃：三角锥，孤对电子在上方', ep: 0, pos: f(1.01, 107, -1), arrows: ['thr'], orbs: ['o0'],
    text: 'N 有三条 N–H 键和一对孤对电子，形状是三角锥。三个 H 标了号，方便看出翻转前后的不同。弯箭头表示这对电子要穿到 N 的另一侧，不表示成键或断键。',
    orb: '三角锥形时，孤对电子的轨道混入了 N 的 2s 成分，能量较低，主要伸向一侧。',
  },
  {
    title: '过渡态：平面三角形', ts: true, ep: 0.5, pos: f(0.995, 120, 0), arrows: ['thr'], orbs: ['o1'], lp: { up: 0.5, dn: 0.5 },
    text: '三个 H 与 N 到了同一平面，键角 120°。没有任何键断开，只是键角变了。',
    orb: '平面形时，对称性不允许孤对电子的轨道再与 2s 混合，它变成纯的 2p 轨道，上下各一半，能量升高。这就是能垒的来源。',
  },
  {
    title: 'NH₃：翻转后的三角锥', ep: 1, pos: f(1.01, 107, 1), orbs: ['o2'], lp: { up: 0, dn: 1 },
    text: '像被风吹翻的伞：H 全部到了上方，孤对电子到了下方。三个 H 的排列成了原来的镜像。对 NH₃ 来说，翻转前后是同一种分子，能量相等。',
    orb: '孤对电子的轨道重新混入 2s 成分，伸向下方。',
  },
];
const p: Keyframe[] = [
  {
    title: 'PH₃：很尖的三角锥', ep: 0, pos: f(1.42, 93.5, -1), arrows: ['thr'], orbs: ['o0'],
    text: 'H–P–H 键角只有约 93.5°，三条键几乎互相垂直。',
    orb: 'P 的孤对电子轨道里 3s 成分很多，能量低，对形状的变化很敏感。',
  },
  {
    title: '过渡态：平面三角形', ts: true, ep: 0.5, pos: f(1.38, 120, 0), arrows: ['thr'], orbs: ['o1'], lp: { up: 0.5, dn: 0.5 },
    text: '要把键角从 93.5° 张开到 120°，变形比 NH₃ 大得多。',
    orb: '孤对电子被迫进入纯的 3p 轨道，失去全部 3s 成分，能量升高很多。',
  },
  {
    title: 'PH₃：翻转后的三角锥', ep: 1, pos: f(1.42, 93.5, 1), orbs: ['o2'], lp: { up: 0, dn: 1 },
    text: '产物仍是 PH₃。室温下这种翻转极慢，所以带三个不同取代基的膦可以拆分成两种对映体，用作手性配体。',
    orb: '孤对电子重新落入含 3s 成分的低能轨道。',
  },
];
const points = (ts: number, x: string) => ({
  points: [{ id: 'R', x: 0, E: 0.2, type: 'R' as const, label: x }, { id: 'TS', x: 0.5, E: ts, type: 'TS' as const, label: '平面形‡' }, { id: 'P', x: 1, E: 0.2, type: 'P' as const, label: `${x}（翻转后）` }],
});

const rx: Reaction = {
  id: 'ammonia-inversion',
  module: 'isomerization',
  equation: 'NH₃ ⇌ NH₃（伞形翻转）',
  netCharge: 0,
  view: { target: [0, 0, 0], dir: [0.25, 0.22, 1], dist: 7 },
  atoms: atoms('N'),
  bonds,
  lps,
  orbitals: orbs(1),
  arrows: arrow(0.75),
  keyframes: n,
  profile: points(0.36, 'NH₃'),
  variantFactor: 'x',
  variants: {
    ph3: { equation: 'PH₃ ⇌ PH₃（伞形翻转）', atoms: atoms('P'), orbitals: orbs(1.15), arrows: arrow(1), keyframes: p, profile: points(0.9, 'PH₃') },
  },
  factors: [
    {
      id: 'x', label: '中心原子',
      options: [
        { label: 'N：NH₃', text: '计算的能垒约 5.7 kcal/mol（约 24 kJ/mol，Albright 表 9.1），室温下每秒翻转极多次。' },
        { label: 'P：PH₃', variant: 'ph3', text: '计算的能垒约 34.7 kcal/mol（约 145 kJ/mol），是 NH₃ 的 6 倍。中心原子的电负性越小，s 与 p 的混合越强，三角锥越稳定，键角越小，能垒越高。往下到 As、Sb、Bi，能垒继续升高。' },
      ],
    },
    {
      id: 'sub', label: 'N 上连的基团',
      options: [
        { label: 'H 或烷基', text: '翻转很快。带三个不同取代基的胺因此一般拆分不出对映体。' },
        { label: 'F：NF₃', dE: { TS: 0.45 }, text: 'F 的电负性大，把成键电子拉走，N 的孤对电子留有更多 2s 成分，平面形更不利，翻转困难得多。图中升高的幅度只是示意。' },
        { label: '配位到金属上', text: '孤对电子已经给了金属，不能再穿到另一侧，翻转停止。所以配位的仲胺，N 也可以成为固定的手性中心。' },
      ],
    },
    {
      id: 'way', label: '怎样越过能垒',
      options: [
        { label: '热活化', text: '分子获得足够的能量，经过平面形翻过去。' },
        { label: '隧穿', text: 'H 很轻，能垒又低又窄，NH₃ 不必获得足够的能量也能穿过去。隧穿使基态能级分裂成很近的两条，两者之间的跃迁落在微波区（约 24 GHz）。换成较重的 D，隧穿慢得多。' },
      ],
    },
  ],
  caveats: [
    '弯箭头只表示孤对电子随着形状改变从 N 的一侧到另一侧，没有键的形成或断裂。过渡态上下各画半透明的一对点，合起来是同一对电子。',
    '两种分子的能垒取自教材中的计算值；能量图只示意相对高低。微波频率和 NF₃ 的说明没有对照原始文献（待核实）。',
    '键长、键角取典型值。',
  ],
};
export default rx;
