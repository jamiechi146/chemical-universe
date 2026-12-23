import type { AtomDef, BondDef, LpDef, LpMode, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, tet3, vfrom, vlerp, vnorm, vsub } from '../../../engine/geom.ts';
import { d4, type Pos } from '../helpers.ts';

/*
 * W(CO)6 + CH3− (from CH3Li) → [(CO)5W–C(=O)CH3]−; then Me3O+ methylates the oxygen → (CO)5W=C(OCH3)CH3 + Me2O.
 * W at the origin, C1 on +x; the plane of the carbene (W, C1, O1, Ck, Cn) is the xy plane; the four cis carbonyls are staggered to it.
 * Bookkeeping: the carbene is a neutral two-electron ligand (W(0), d6, 18 e). Its C=W line of order 2 is one dative pair of C plus back
 * donation from W, which is not counted for C; C1 therefore has 6 electrons of its own ('carbene') and is stabilised by O and W.
 * Lengths (Å): W–CO 2.05, W–C(acyl) 2.22, W=C 2.17, C–O 1.23 → 1.32, C–C 1.51, O–CH3 1.45.
 */
const O: Vec3 = [0, 0, 0];
const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];
const s2 = Math.SQRT1_2;
const xy = (t: number): Vec3 => [Math.cos(t * D2R), Math.sin(t * D2R), 0];
const REST: Vec3[] = [[-1, 0, 0], [0, s2, s2], [0, s2, -s2], [0, -s2, s2], [0, -s2, -s2]];
const shell: Pos = { W: O, ...Object.fromEntries(REST.flatMap((d, i) => [[`C${i + 2}`, vfrom(O, d, 2.05)], [`O${i + 2}`, vfrom(O, d, 3.2)]])) };
/** a methyl carbon with its three H around u */
const me = (id: string, C: Vec3, u: Vec3, hint: Vec3, roll = 0): Pos => ({ [id]: C, ...Object.fromEntries(tet3(u, hint, roll).map((d, i) => [id + 'abc'[i], vfrom(C, d, 1.09)])) });
/** attacked methyl: H at angle ang from the +x axis (between O1 and Oe) */
const flat = (C: Vec3, ang: number): Pos => ({
  Cn: C, ...Object.fromEntries([180, 60, -60].map((az, i) => ['Cn' + 'abc'[i], vfrom(C, [Math.cos(ang * D2R), Math.sin(ang * D2R) * Math.cos(az * D2R), Math.sin(ang * D2R) * Math.sin(az * D2R)], 1.09)])),
});
/** Me2O part of the oxonium ion: Oe on the +x side of Cn; p = 1 pyramidal (Me3O+), smaller = the two methyls spread as in Me2O */
function ether(Oe: Vec3): Pos {
  const u: Vec3 = vnorm([0.46, 0.3, 0.84]);
  const v: Vec3 = vnorm([0.46, 0.3, -0.84]);
  return { Oe, ...me('E1', vfrom(Oe, u, 1.45), u, X), ...me('E2', vfrom(Oe, v, 1.45), v, X) };
}
interface G { c: number; o: [number, number]; k: Vec3; ku: Vec3; n: Vec3; ang: number; e: number }
const f = ({ c, o, k, ku, n, ang, e }: G): Pos => {
  const C1: Vec3 = [c, 0, 0];
  return { ...shell, C1, O1: vfrom(C1, xy(o[0]), o[1]), ...me('Ck', k, ku, Z), ...flat(n, ang), ...ether(vfrom(n, X, e)) };
};
const kEnd = vfrom([2.2, 0, 0], xy(-61), 1.52);
const o1 = vfrom([2.21, 0, 0], xy(59), 1.25);
const o2 = vfrom([2.17, 0, 0], xy(58), 1.32);
const kP = vfrom([2.17, 0, 0], xy(-61), 1.51);
const away = (C: Vec3, from: Vec3) => vnorm(vsub(C, from));
const F: Pos[] = [
  f({ c: 2.05, o: [0, 1.15], k: vfrom([2.05, 0, 0], xy(-78), 3.6), ku: xy(-78), n: [7.2, 1.5, 0], ang: 109.5, e: 1.48 }),
  f({ c: 2.1, o: [26, 1.18], k: vfrom([2.1, 0, 0], xy(-70), 2.2), ku: xy(-70), n: [7.0, 1.4, 0], ang: 109.5, e: 1.48 }),
  f({ c: 2.21, o: [59, 1.25], k: kEnd, ku: away(kEnd, [2.21, 0, 0]), n: [o1[0] + 3.1, o1[1], 0], ang: 109.5, e: 1.48 }),
  f({ c: 2.19, o: [58, 1.28], k: vlerp(kEnd, kP, 0.5), ku: away(kEnd, [2.21, 0, 0]), n: [vfrom([2.19, 0, 0], xy(58), 1.28)[0] + 1.95, vfrom([2.19, 0, 0], xy(58), 1.28)[1], 0], ang: 90, e: 1.9 }),
  f({ c: 2.17, o: [58, 1.32], k: kP, ku: away(kP, [2.17, 0, 0]), n: [o2[0] + 1.43, o2[1], 0], ang: 70.5, e: 3.4 }),
];

const N = [1, 2, 3, 4, 5, 6];
const METHYLS = ['Ck', 'Cn', 'E1', 'E2'];
const atoms: AtomDef[] = [
  { id: 'W', el: 'W' }, ...N.flatMap((k) => [{ id: `C${k}`, el: 'C' }, { id: `O${k}`, el: 'O' }]), { id: 'Oe', el: 'O' }, ...METHYLS.flatMap((m) => [{ id: m, el: 'C' }, ...['a', 'b', 'c'].map((h) => ({ id: m + h, el: 'H' }))]),
];
const bonds: BondDef[] = [
  ...N.flatMap((k) => [{ a: 'W', b: `C${k}`, o: 1, dative: `C${k}`, ...(k === 1 ? { ref: 'O1' } : {}) }, { a: `C${k}`, b: `O${k}`, o: 3, ...(k === 1 ? { ref: 'W' } : {}) }]),
  { a: 'Ck', b: 'C1', o: 0 }, { a: 'O1', b: 'Cn', o: 0 }, { a: 'Oe', b: 'Cn', o: 1 }, { a: 'Oe', b: 'E1', o: 1 }, { a: 'Oe', b: 'E2', o: 1 }, ...METHYLS.flatMap((m) => ['a', 'b', 'c'].map((h) => ({ a: m, b: m + h, o: 1 }))),
];
const lps: LpDef[] = [
  ...N.map((k) => ({ id: `o${k}`, atom: `O${k}`, away: `C${k}` }) as LpDef),
  { id: 'n1', atom: 'O1', away: 'C1', ang: 60, az: 180, hint: X, on: 0 }, { id: 'pz', atom: 'O1', dir: Z, on: 0 },
  { id: 'k', atom: 'Ck', toward: 'C1' }, { id: 'e1', atom: 'Oe', opp: ['Cn', 'E1', 'E2'] }, { id: 'e2', atom: 'Oe', toward: 'Cn', on: 0 }, { id: 'd', atom: 'W', dir: vnorm([1, 0, 1]) },
];
/** O1 lone pairs in the plane: n1 points to +x (it takes the methyl group), o1 stays */
const bentO: Record<string, LpMode> = { n1: { away: 'C1', ang: 60, az: 0, hint: X }, o1: { away: 'C1', ang: 60, az: 180, hint: X } };
const co = (ks: number[]) => Object.fromEntries(ks.flatMap((k) => [[`C${k}`, '−'], [`O${k}`, '+']]));
const q5 = co([2, 3, 4, 5, 6]);
const w0: MetalState = { ox: 0, d: 6, ve: 18, unpaired: 0, spin: 'low' };

const rx: Reaction = {
  id: 'fischer-carbene-synthesis',
  module: 'organometallic-steps',
  equation: 'W(CO)₆ + CH₃⁻（CH₃Li）→ [(CO)₅W–C(O)CH₃]⁻；再加 (CH₃)₃O⁺ → (CO)₅W=C(OCH₃)CH₃ + (CH₃)₂O',
  netCharge: 0,
  view: { target: [3.2, 0, 0], dir: [0.14, 0.26, 0.95], dist: 18.5 },
  atoms, bonds, lps,
  spectators: [2, 3, 4, 5, 6].flatMap((k) => [`C${k}`, `O${k}`]),
  simplified: 'CH₃Li 只画出 CH₃⁻（实际是 Li⁺ 参与的聚集体），也没有画 BF₄⁻。甲基化试剂是第二步才加入的，图中从一开始就画在远处，只是为了让原子数保持不变。',
  orbitals: [
    {
      id: 'add', nodes: [{ between: ['C1', 'O1'], r: 0.65 }],
      lobes: [
        { at: 'Ck', toward: 'C1', len: 1.35, w: 0.9, ph: 1 }, { at: 'C1', dir: [0, -1, 0], len: 1.2, w: 0.8, ph: 1 }, { at: 'C1', dir: Y, len: 1.2, w: 0.8, ph: -1 }, { at: 'O1', dir: [0, -1, 0], len: 0.85, w: 0.6, ph: -1 }, { at: 'O1', dir: Y, len: 0.85, w: 0.6, ph: 1 },
      ],
    },
    {
      id: 'sn2', nodes: [{ between: ['Cn', 'Oe'], r: 0.65 }],
      lobes: [
        { at: 'O1', toward: 'Cn', len: 1.25, w: 0.8, ph: 1 }, { at: 'Cn', away: 'Oe', len: 1.15, w: 0.8, ph: 1 }, { at: 'Cn', toward: 'Oe', len: 0.6, w: 0.5, ph: -1 }, { at: 'Oe', toward: 'Cn', len: 0.7, w: 0.5, ph: 1 }, { at: 'Oe', away: 'Cn', len: 0.8, w: 0.55, ph: -1 },
      ],
    },
    {
      id: 'car',
      lobes: [
        ...d4('W', vnorm([1, 0, 1]), vnorm([1, 0, -1]), 1, 1.25, 0.65), { at: 'C1', dir: Z, len: 1.05, w: 0.75, ph: 1 }, { at: 'C1', dir: [0, 0, -1], len: 1.05, w: 0.75, ph: -1 }, { at: 'O1', dir: Z, len: 0.95, w: 0.7, ph: 1 }, { at: 'O1', dir: [0, 0, -1], len: 0.95, w: 0.7, ph: -1 },
      ],
    },
  ],
  arrows: [
    { id: 'a', from: { lp: 'k' }, to: { atom: 'C1' }, side: [-1, 0, 0] }, { id: 'p', from: { bond: ['C1', 'O1'] }, to: { atom: 'O1' }, side: Y },
    { id: 'm', from: { lp: 'n1' }, to: { atom: 'Cn' }, side: Y }, { id: 'l', from: { bond: ['Oe', 'Cn'] }, to: { atom: 'Oe' }, side: Y },
    { id: 'co', from: { bond: ['C1', 'O1'] }, to: { atom: 'O1' }, side: [-1, 0.4, 0] }, { id: 'b', from: { lp: 'd' }, to: { bond: ['W', 'C1'] }, side: Y },
  ],
  keyframes: [
    {
      title: '反应物：W(CO)₆ 与 CH₃⁻', ep: 0, pos: F[0], q: { ...co(N), Ck: '−', Oe: '+' }, metals: { W: w0 }, arrows: ['a', 'p'], orbs: ['add'],
      text: 'CH₃Li 相当于 CH₃⁻，是很强的亲核试剂。W 已经有 18 个价电子，不接受新配体，所以 CH₃⁻ 进攻的是羰基碳。右边的 (CH₃)₃O⁺ 是第二步才加入的，这时先不看它。',
      orb: 'CH₃⁻ 的孤对电子与 CO 的 π* 在 C 上同相重叠。π* 在 C 上的瓣比在 O 上大。',
    },
    {
      title: '过渡态 1：CH₃⁻ 加到羰基碳上', ts: true, ep: 0.24, pos: F[1], q: { Ck: 'δ−', O1: 'δ−', Oe: '+' }, arrows: ['a', 'p'], orbs: ['add'], bonds: { 'Ck-C1': 0.5, 'C1-O1': 2.5 }, lp: { k: 0.5, n1: 0.5 }, lpSpec: bentO,
      text: 'C–C 键形成，W–C–O 从直线变弯，C≡O 的一对 π 电子退回到 O 上。', orb: '电子流进 π*，C≡O 键变弱。',
    },
    {
      title: '中间体：酰基负离子', ep: 0.5, pos: F[2], q: { ...q5, C1: '−', Oe: '+' }, metals: { W: w0 }, arrows: ['m', 'l', 'co', 'b'], orbs: ['sn2'], bonds: { 'Ck-C1': 1, 'C1-O1': 2 }, lp: { k: 0, n1: 1 },
      text: '图中的“−”标在 C 上，实际上负电荷由 W(CO)₅、C 和 O 分担。另一个共振式是 (CO)₅W=C(O⁻)CH₃，所以 O 有明显的亲核性。现在加入 (CH₃)₃O⁺，它的甲基带着很好的离去基团 (CH₃)₂O。',
      orb: 'O 的孤对电子从背面与 C–O 的 σ* 同相重叠，与 SN2 反应相同。',
    },
    {
      title: '过渡态 2：O 上的甲基化', ts: true, ep: 0.76, pos: F[3], q: { O1: 'δ−', Oe: 'δ+' }, arrows: ['m', 'l', 'co', 'b'], orbs: ['sn2'], bonds: { 'O1-Cn': 0.5, 'Oe-Cn': 0.5, 'C1-O1': 1.5, 'W-C1': 1.5 }, lp: { n1: 0.5, e2: 0.5, pz: 0.5, d: 0.5 },
      text: '旧的 C–O 键从甲基的另一侧断开，三个 H 像伞一样翻转。同时 C=O 的 π 电子收回到 O 上，W 的 d 电子向 C 补过来。', orb: '电子对从 O 流进甲基的 σ*，(CH₃)₂O 离开。',
    },
    {
      title: '产物：Fischer 卡宾 (CO)₅W=C(OCH₃)CH₃', ep: 1, pos: F[4], q: q5, metals: { W: w0 }, exceptions: { C1: 'carbene' }, orbs: ['car'], bonds: { 'O1-Cn': 1, 'Oe-Cn': 0, 'C1-O1': 1, 'W-C1': 2 }, lp: { n1: 0, e2: 1, pz: 1, d: 0 },
      text: '卡宾碳用一对电子与 W 成 σ 键，自己还有一个空的 p 轨道。W 的 d 电子和 O 的孤对电子都来填这个空轨道，所以 W–C 和 C–O 都介于单键和双键之间，而 C–O 的成分更大。按离子法，卡宾是中性的两电子配体，W 仍是 0 价，18 电子。',
      orb: '卡宾碳的空 p 轨道垂直于平面，左边与 W 的满 d 轨道、右边与 O 的 p 型孤对电子同相重叠。O 的给电子能力强，这是它稳定的主要原因。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.62, type: 'R', label: 'W(CO)₆ + CH₃⁻' }, { id: 'TS1', x: 0.24, E: 0.78, type: 'TS', label: '进攻 C‡' }, { id: 'I', x: 0.5, E: 0.36, type: 'I', label: '酰基负离子' }, { id: 'TS2', x: 0.76, E: 0.6, type: 'TS', label: 'O-甲基化‡' }, { id: 'P', x: 1, E: 0.1, type: 'P', label: '卡宾 + Me₂O' },
    ],
  },
  factors: [
    {
      id: 'x', label: '卡宾碳上的杂原子',
      options: [
        { label: 'OCH₃', text: 'O 的孤对电子填进空 p 轨道，卡宾稳定，可以分离出来。它的碳仍然亲电。' },
        { label: 'NR₂', dE: { P: -0.08 }, text: 'N 的给电子能力更强，卡宾更稳定、亲电性更弱。用胺进攻甲氧基卡宾，就能把 OCH₃ 换成 NR₂。' },
        { label: '没有杂原子', dE: { P: 0.24 }, text: '空 p 轨道只能靠 W 反馈来填，这样的卡宾不稳定得多。能量图中的抬高只表示方向。' },
      ],
    },
    {
      id: 'e', label: '甲基化试剂',
      options: [
        { label: '(CH₃)₃O⁺', text: '离去基团是中性的 (CH₃)₂O，非常好，甲基化快。' },
        { label: 'CH₃I', dE: { TS2: 0.12, P: 0.04 }, text: '也能得到同样的卡宾，但亲电性较弱，反应较慢。' },
      ],
    },
    {
      id: 'rot', label: '绕 C–O 键的转动',
      options: [
        { label: '室温', text: 'OCH₃ 的甲基可以朝向金属，也可以背向金属，两种异构体很快互变，NMR 只出一组信号。图中只画了背向金属的一种。' },
        { label: '低温（约 −40 °C 以下）', text: '转动变慢，两种异构体各出一组信号。这直接说明 C–O 键有双键成分。能量图不随温度改变。' },
      ],
    },
    {
      id: 'type', label: '与 Schrock 卡宾比较',
      options: [
        { label: 'Fischer 型', text: '低价、中后过渡金属，配体吸电子，碳上有 O 或 N。碳亲电。算作中性的两电子配体，不改变金属的氧化态。' },
        { label: 'Schrock 型', jump: 'schrock-carbene', text: '高价的前过渡金属，碳上只有 H 或烷基。碳亲核。通常算作 CR₂²⁻，金属的氧化态按 +2 计。合成方法也完全不同。' },
      ],
    },
  ],
  caveats: [
    'W=C 的双线中，一条是卡宾碳给 W 的 σ 电子对，另一条是 W 反馈给 C 的 π 电子。只算碳自己的键和电子对，它周围是 6 个电子；空 p 轨道由 W 和 O 部分填充，另一个常用的写法是 W⁻–C(=O⁺CH₃)CH₃。',
    '第二步的四个弯箭头画成同时进行，实际上 π 电子的移动是连续的重新分配，不是单独的步骤。',
    '首次合成时，酰基负离子先酸化，再用重氮甲烷甲基化；用 (CH₃)₃O⁺ 是后来更方便的做法（待核实）。',
    '卡宾平面与四个顺位 CO 的夹角、甲氧基的朝向只画了一种。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
