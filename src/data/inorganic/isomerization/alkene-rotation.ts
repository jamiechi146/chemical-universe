import type { AtomDef, BondDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, basis, vadd, vcross, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { d4, type Pos } from '../helpers.ts';

/*
 * [Rh(η5-C5H5)(C2H4)2]: one ethylene turns about the Rh–(C=C midpoint) axis. Rh at the origin, Cp centroid on +y, the two
 * ethylenes below, C=C parallel to z (parallel to the Cp plane) at rest. The right-hand ethylene (A1=A2) turns by 180°.
 * Electron count: Rh(I) d8; Cp− gives three pairs, each C=C one = 18.
 * Bookkeeping: a pair shared by several carbons is written on one of them. In each C=C the bond of order 0.6 carries the pair
 * counted by the validator, the other has order 0.5; likewise three of the five Cp bonds. The difference has no physical meaning.
 * Typical lengths (Å): Rh–C(alkene) 2.13, C=C 1.40, Rh–Cp centroid 1.88.
 */
const O: Vec3 = [0, 0, 0];
const R5 = 1.205;
function cp(r: number): Pos {
  const [u, a, b] = basis([0, 1, 0], [0, 0, 1]);
  const c = vfrom(O, u, r);
  const o: Pos = {};
  for (let k = 0; k < 5; k++) {
    const e = vadd(vmul(a, Math.cos(72 * k * D2R)), vmul(b, Math.sin(72 * k * D2R)));
    o[`P${k + 1}`] = vfrom(c, e, R5);
    o[`Q${k + 1}`] = vfrom(c, e, R5 + 1.08);
  }
  return o;
}
const Z: Vec3 = [0, 0, 1];
const NA: Vec3 = vnorm([0.77, -0.64, 0]);
const NB: Vec3 = vnorm([-0.77, -0.64, 0]);
/** direction across the C=C, pointing towards the other ethylene ("inside") */
const inside = (n: Vec3): Vec3 => {
  const s = vcross(n, Z);
  return s[1] < 0 ? s : vmul(s, -1);
};
/** ethylene k (atoms k1, k2, hydrogens k1i, k1o, k2i, k2o) along n at distance r, turned by phi° */
function ethene(k: string, n: Vec3, r: number, phi: number): Pos {
  const s = inside(n);
  const c = Math.cos(phi * D2R), q = Math.sin(phi * D2R);
  const T = vadd(vmul(Z, c), vmul(s, q));
  const W = vadd(vmul(s, c), vmul(Z, -q));
  const M = vfrom(O, n, r);
  const o: Pos = {};
  ([1, -1] as const).forEach((g, i) => {
    const C = vfrom(M, T, g * 0.7);
    o[`${k}${i + 1}`] = C;
    ([['i', 1], ['o', -1]] as const).forEach(([l, h]) => (o[`${k}${i + 1}${l}`] = vfrom(C, vadd(vadd(vmul(T, g * 0.5), vmul(W, h * 0.84)), vmul(n, 0.28)), 1.085)));
  });
  return o;
}
const f = (phi: number, r = 2.01): Pos => ({ Rh: O, ...cp(1.88), ...ethene('B', NB, 2.01, 0), ...ethene('A', NA, r, phi) });
const F = [f(0), f(45, 2.04), f(90, 2.09), f(135, 2.04), f(180)];

const N5 = [1, 2, 3, 4, 5];
const nx = (k: number) => (k % 5) + 1;
const et = (k: string, lab: boolean): AtomDef[] => [
  { id: `${k}1`, el: 'C' }, { id: `${k}2`, el: 'C' }, ...['1i', '1o', '2i', '2o'].map((h) => ({ id: k + h, el: 'H', ...(lab ? { lab: h[1] === 'i' ? 'Hᵃ' : 'Hᵇ' } : {}) })),
];
const etb = (k: string): BondDef[] => [
  { a: `${k}1`, b: `${k}2`, o: 1.5 }, { a: 'Rh', b: `${k}1`, o: 0.6, dative: `${k}1` }, { a: 'Rh', b: `${k}2`, o: 0.5, dative: `${k}2` }, ...['1i', '1o', '2i', '2o'].map((h) => ({ a: k + h[0], b: k + h, o: 1 })),
];
const rh1: MetalState = { ox: 1, d: 8, ve: 18, unpaired: 0 };
const q = { Rh: '+', '@cp': '−' };
const n45 = (a: number, b: number): Vec3 => vadd(vmul(NA, a), vmul(Z, b));

const rx: Reaction = {
  id: 'alkene-rotation',
  module: 'isomerization',
  equation: '[Rh(η⁵-C₅H₅)(C₂H₄)₂]：配位乙烯绕 Rh–烯烃轴旋转（简并）',
  netCharge: 0,
  view: { target: [0, -0.3, 0], dir: [-0.5, 0.3, 0.8], dist: 11 },
  atoms: [{ id: 'Rh', el: 'Rh' }, ...et('A', true), ...et('B', false), ...N5.map((k) => ({ id: `P${k}`, el: 'C', lab: '' })), ...N5.map((k) => ({ id: `Q${k}`, el: 'H', lab: '' }))],
  bonds: [
    ...etb('A'), ...etb('B'), ...N5.map((k) => ({ a: `P${k}`, b: `P${nx(k)}`, o: 1.5, ref: '@cp' })), ...N5.map((k) => ({ a: `P${k}`, b: `Q${k}`, o: 1 })),
    ...N5.map((k) => ({ a: 'Rh', b: `P${k}`, o: k % 2 ? 0.6 : 0.5, dative: `P${k}` })),
  ],
  centers: { cp: N5.map((k) => `P${k}`), eA: ['A1', 'A2'], eB: ['B1', 'B2'] },
  lps: [{ id: 'd', atom: 'Rh', dir: vadd(NA, [0, 0, 1.4]) }],
  spectators: N5.flatMap((k) => [`P${k}`, `Q${k}`]),
  orbitals: [
    {
      id: 'back', nodes: [{ between: ['A1', 'A2'], r: 0.7 }],
      lobes: [
        ...d4('Rh', vnorm(n45(1, 1)), vnorm(n45(1, -1)), 1, 1.25, 0.65),
        { at: 'A1', dir: vmul(NA, -1), len: 0.8, w: 0.6, ph: 1 }, { at: 'A1', dir: NA, len: 1.05, w: 0.7, ph: -1 }, { at: 'A2', dir: vmul(NA, -1), len: 0.8, w: 0.6, ph: -1 }, { at: 'A2', dir: NA, len: 1.05, w: 0.7, ph: 1 },
      ],
    },
    {
      id: 'don',
      lobes: [
        { at: 'Rh', dir: NA, len: 1.2, w: 0.85, ph: 1 }, { at: 'A1', dir: vmul(NA, -1), len: 0.85, w: 0.65, ph: 1 }, { at: 'A2', dir: vmul(NA, -1), len: 0.85, w: 0.65, ph: 1 }, { at: 'A1', dir: NA, len: 1.0, w: 0.65, ph: -1 }, { at: 'A2', dir: NA, len: 1.0, w: 0.65, ph: -1 },
      ],
    },
  ],
  arrows: [
    { id: 'give', from: { bond: ['A1', 'A2'] }, to: { atom: 'Rh' }, side: [0, -1, 0], bend: 0.7 },
    { id: 'back', from: { lp: 'd' }, to: { atom: 'A1' }, side: [0, 1, 0], bend: 0.7 },
  ],
  keyframes: [
    {
      title: '静止时：C=C 与 Cp 环平行', ep: 0, pos: F[0], q, metals: { Rh: rh1 }, arrows: ['give', 'back'], orbs: ['back'],
      text: '两个乙烯的 C=C 互相平行，也与 Cp 环的平面平行。每个乙烯有两种 H：Hᵃ 朝里，靠近另一个乙烯；Hᵇ 朝外，靠近 Cp 环。图中让右边的乙烯转动。',
      orb: '烯烃与金属之间有两部分作用：C=C 的 π 电子给 Rh，Rh 的满 d 轨道再反馈给 C=C 的 π*（图中画的是反馈）。在这个取向上，能量最高的满 d 轨道正好与 π* 同相重叠，反馈最强。',
    },
    {
      title: '转了 45°', ep: 0.25, pos: F[1], q, metals: { Rh: rh1 },
      text: '乙烯像螺旋桨一样，绕着从 Rh 到 C=C 中点的轴转动。Rh–乙烯键没有断开，乙烯自己的 C=C 也没有扭转。',
    },
    {
      title: '过渡态：转到 90°', ts: true, ep: 0.5, pos: F[2], q, orbs: ['don'],
      text: 'C=C 现在与原来的方向垂直，一端指向另一个乙烯，比较拥挤；反馈也最弱，所以能量最高。',
      orb: 'π 给予（图中所示）几乎不变：Rh 的 σ 型空轨道绕这根轴是对称的，怎么转都能重叠。改变的是反馈：这时要用另一个能量较低的 d 轨道，重叠也较差。能垒主要来自这里。',
    },
    {
      title: '转了 135°', ep: 0.75, pos: F[3], q, metals: { Rh: rh1 },
      text: '越过最高点以后，反馈重新增强。',
    },
    {
      title: '转了 180°：Hᵃ 与 Hᵇ 互换', ep: 1, pos: F[4], q, metals: { Rh: rh1 }, arrows: ['give', 'back'], orbs: ['back'],
      text: '分子看起来与开始时完全一样，但 Hᵃ 到了外侧，Hᵇ 到了内侧。所以旋转快时，NMR 分不出两种 H。',
      orb: 'π* 又与同一个 d 轨道同相重叠。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.28, type: 'R', label: '0°' }, { id: 'TS', x: 0.5, E: 0.76, type: 'TS', label: '90°‡' }, { id: 'P', x: 1, E: 0.28, type: 'P', label: '180°' }] },
  factors: [
    {
      id: 't', label: '温度与 ¹H NMR',
      options: [
        { label: '低温', text: '转动慢，朝里和朝外的 H 各出一组信号。' },
        { label: '升温', text: '两组信号先变宽，再合并成一组。由合并的温度可以算出转动的能垒。能量图不随温度改变，变的是翻过能垒的快慢。' },
      ],
    },
    {
      id: 'a', label: '烯烃的种类',
      options: [
        { label: 'C₂H₄', text: '反馈中等，能垒不高，在普通的 NMR 温度范围内就能看到转动。' },
        { label: 'C₂F₄', dE: { TS: 0.2 }, text: 'F 使 π* 降低，反馈强得多，配位方式接近三元的金属环丙烷。转动会失去更多的反馈，因此困难得多。' },
      ],
    },
    {
      id: 'm', label: '乙烯是转动还是离开',
      options: [
        { label: '转动', text: '同一个乙烯一直留在 Rh 上。加入游离的乙烯，不影响转动的快慢。' },
        { label: '解离再结合', dE: { TS: 0.22 }, text: '如果先离开再回来，也能让两种 H 互换，但要断开整个 Rh–乙烯键，还会与游离的乙烯交换，慢得多。' },
      ],
    },
  ],
  caveats: [
    'Rh 与两个乙烯、与 Cp 环之间的虚线表示几个原子共同参与的部分键，不是正在形成的键：每个 C=C 给一对电子，Cp⁻ 给三对，合计 18 电子。Cp 的一个负电荷由五个碳平分，标在环的中心。',
    '第一帧的两个弯箭头表示给予和反馈时电子的流向，不表示有键断开。',
    '过渡态中反馈轨道的能量高低、位阻与电子因素各占多少，是定性说法，没有对照计算结果；C₂F₄ 与“加入乙烯不影响转动”的说法只按所引论文的题录和一般认识写出（待核实）。',
    '键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
