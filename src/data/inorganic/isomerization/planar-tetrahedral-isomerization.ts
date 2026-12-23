import type { AtomDef, BondDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, lerp, vfrom, vnorm } from '../../../engine/geom.ts';
import { d4, type Pos } from '../helpers.ts';

/*
 * trans-[NiBr2(PR3)2]: square-planar (S = 0) ⇌ tetrahedral (S = 1). R is drawn as H.
 * Square plane = xz plane (Br on ±x, P on ±z). The two Br bend up (+y) and the two P bend down (−y), which is the twist
 * through 90° of the planes Br–Ni–Br and P–Ni–P. The pale CH2Cl2 on −y also fixes the axis used to name the d orbitals:
 * local z = the C2 axis, local x towards Br, so x²−y² stays the same orbital from one geometry to the other.
 * Typical lengths (Å): planar Ni–Br 2.30, Ni–P 2.26; tetrahedral 2.36, 2.31. Tetrahedral angles Br–Ni–Br 118°, P–Ni–P 108°.
 */
function f(w: number): Pos {
  const b = lerp(0, 31, w) * D2R;
  const p = lerp(0, 36, w) * D2R;
  const rb = lerp(2.3, 2.36, w);
  const rp = lerp(2.26, 2.31, w);
  const out: Pos = { Ni: [0, 0, 0] };
  ([1, -1] as const).forEach((s, i) => {
    out[`Br${i + 1}`] = [s * rb * Math.cos(b), rb * Math.sin(b), 0];
    const u: Vec3 = [0, -Math.sin(p), s * Math.cos(p)];
    const P: Vec3 = [0, u[1] * rp, u[2] * rp];
    out[`P${i + 1}`] = P;
    // three P–H at 65° from the outward Ni–P direction
    const v: Vec3 = [0, s * u[2], -s * u[1]]; // in the yz plane, across u, pointing up
    [90, 210, 330].forEach((a, k) => {
      const c = Math.cos(65 * D2R), q = Math.sin(65 * D2R), x = Math.cos(a * D2R), y = Math.sin(a * D2R);
      out[`P${i + 1}${'abc'[k]}`] = vfrom(P, [q * x, c * u[1] + q * y * v[1], c * u[2] + q * y * v[2]], 1.42);
    });
  });
  const S: Vec3 = [0, -4.7, 0];
  return {
    ...out, S, Sa: vfrom(S, vnorm([0.82, -0.57, 0]), 1.77), Sb: vfrom(S, vnorm([-0.82, -0.57, 0]), 1.77), Sc: vfrom(S, vnorm([0, 0.57, 0.82]), 1.09), Sd: vfrom(S, vnorm([0, 0.57, -0.82]), 1.09),
  };
}
const F = [f(0), f(0.52), f(1)];
const sp: MetalState = { ox: 2, d: 8, ve: 16, unpaired: 0, why: '平面四方形的 d⁸：最高的 d 轨道是强反键的，空着，16 电子就稳定' };
const td: MetalState = { ox: 2, d: 8, ve: 16, unpaired: 2, why: '四面体配合物只有 4 个配体，d 轨道的反键作用弱，不受 18 电子规则约束' };
const q = { Ni: '2+', Br1: '−', Br2: '−' };
const PS = ['P1', 'P2'];
const SOLV = ['S', 'Sa', 'Sb', 'Sc', 'Sd'];
const atoms: AtomDef[] = [
  { id: 'Ni', el: 'Ni' }, { id: 'Br1', el: 'Br' }, { id: 'Br2', el: 'Br' }, ...PS.flatMap((p) => [{ id: p, el: 'P' }, ...['a', 'b', 'c'].map((k) => ({ id: p + k, el: 'H' }))]),
  { id: 'S', el: 'C' }, { id: 'Sa', el: 'Cl' }, { id: 'Sb', el: 'Cl' }, { id: 'Sc', el: 'H' }, { id: 'Sd', el: 'H' },
];
const bonds: BondDef[] = [
  { a: 'Ni', b: 'Br1', o: 1, dative: 'Br1' }, { a: 'Ni', b: 'Br2', o: 1, dative: 'Br2' },
  ...PS.flatMap((p) => [{ a: 'Ni', b: p, o: 1, dative: p }, ...['a', 'b', 'c'].map((k) => ({ a: p, b: p + k, o: 1 }))]),
  ...['Sa', 'Sb', 'Sc', 'Sd'].map((k) => ({ a: 'S', b: k, o: 1 })),
];

const rx: Reaction = {
  id: 'planar-tetrahedral-isomerization',
  module: 'isomerization',
  equation: 'trans-[NiBr₂(PR₃)₂]（平面四方形，S = 0）⇌ [NiBr₂(PR₃)₂]（四面体，S = 1）',
  netCharge: 0,
  view: { target: [0, -0.6, 0], dir: [0.42, 0.24, 0.88], dist: 12 },
  atoms,
  bonds,
  lps: [
    { id: 'pr', atom: 'Ni', dir: [0.62, 0.45, 0.64] }, { id: 'u1', atom: 'Ni', dir: [0.62, 0.45, 0.64], e: 1, on: 0 }, { id: 'u2', atom: 'Ni', dir: [-0.62, 0.45, 0.64], e: 1, on: 0 },
    ...[['Br1', 'Ni'], ['Br2', 'Ni'], ['Sa', 'S'], ['Sb', 'S']].flatMap(([b, m]) => [0, 120, 240].map((az) => ({ id: `${b}${az}`, atom: b, away: m, ang: 70.5, az, hint: [0, 1, 0] as Vec3 }))),
  ],
  orbitals: [{ id: 'top', lobes: d4('Ni', [1, 0, 0], [0, 0, 1], 1, 1.45, 0.8) }],
  arrows: [{ id: 'sf', from: { lp: 'pr' }, to: { atom: 'Ni', off: [-0.62, 0.45, 0.64] }, side: [0, 1, 0], half: true }],
  spectators: SOLV,
  simplified: '膦 PR₃ 的三个取代基都画成 H；实际研究的是 PPh₂(CH₂Ph)、PPh₂Me 一类的膦。下方淡色的二氯甲烷代表溶剂，不参加反应。',
  fields: [{ metal: 'Ni', z: 'S', x: 'Br1', ligands: [{ a: 'P1', s: 1, r0: 2.28 }, { a: 'P2', s: 1, r0: 2.28 }, { a: 'Br1', s: 0.65, p: 0.12, r0: 2.33 }, { a: 'Br2', s: 0.65, p: 0.12, r0: 2.33 }] }],
  keyframes: [
    {
      title: '平面四方形：单重态', ep: 0, pos: F[0], q, metals: { Ni: sp }, arrows: ['sf'], orbs: ['top'],
      text: 'Ni(II) 有 8 个 d 电子。平面四方形中有一个 d 轨道特别高，空着；8 个电子两两成对，填满另外四个。没有未成对电子，所以是抗磁性的。',
      orb: '图中是空的 d(x²−y²)：四个瓣正对四个配体，与配体的孤对电子正面相撞，反键最强，能量最高。电子不去占它，配体就能靠得近、结合得牢。',
    },
    {
      title: '过渡态：扭转一半，自旋改变', ts: true, ep: 0.5, pos: F[1], q, arrows: ['sf'], orbs: ['top'], lp: { pr: 0.5, u1: 0.5, u2: 0.5 },
      text: '两个 Br 向上弯，两个 P 向下弯，没有键断开。配体离开 d(x²−y²) 的正前方，这个轨道迅速降低。当两种自旋状态的能量相等时，一对电子拆开，其中一个翻转自旋，进入这个轨道。',
      orb: '配体移到瓣的侧面，重叠变小，反键作用减弱。',
    },
    {
      title: '四面体：三重态', ep: 1, pos: F[2], q, radicals: ['Ni'], metals: { Ni: td }, orbs: ['top'], lp: { pr: 0, u1: 1, u2: 1 },
      text: '四面体的 d 轨道分裂很小，8 个电子中有 2 个不成对，自旋平行，配合物是顺磁性的。Ni–P 和 Ni–Br 键比平面形的略长，因为有电子进入了反键轨道。颜色也随之改变，用磁矩和 NMR 都能测出两种形式的比例。',
      orb: '同一个轨道现在从配体之间穿过，与配体的重叠很小，能量与另外两个较高的轨道相近，可以容纳单电子。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.36, type: 'R', label: '平面，S = 0' }, { id: 'TS', x: 0.5, E: 0.76, type: 'TS', label: '自旋改变‡' }, { id: 'P', x: 1, E: 0.4, type: 'P', label: '四面体，S = 1' }] },
  factors: [
    {
      id: 'pr3', label: '膦上的取代基',
      options: [
        { label: '两种都有：PPh₂(CH₂Ph)', text: '两种形式能量接近。[NiBr₂(PPh₂(CH₂Ph))₂] 的同一块晶体里同时有平面形和四面体形的分子；溶液中两者互相转变。' },
        { label: '三烷基膦：PMe₃', dE: { P: 0.24, TS: 0.1 }, text: '烷基膦的给电子能力强，d 轨道分裂大，平面形有利。[NiCl₂(PMe₃)₂] 是平面四方形。' },
        { label: '三芳基膦：PPh₃', dE: { P: -0.2, TS: -0.06 }, text: '芳基膦给电子能力较弱，体积又大，四面体中配体之间更宽松。[NiCl₂(PPh₃)₂] 是四面体。' },
      ],
    },
    {
      id: 'x', label: '卤离子',
      options: [
        { label: 'Br⁻', text: '居中。' },
        { label: 'Cl⁻', dE: { P: 0.08 }, text: 'Cl⁻ 较小，场也稍强，平面形的比例较大。' },
        { label: 'I⁻', dE: { P: -0.1 }, text: 'I⁻ 体积大，场又弱，四面体形的比例较大。' },
      ],
    },
    {
      id: 'm', label: '金属',
      options: [
        { label: 'Ni(II)', text: '3d 轨道小，与配体重叠不大，d 轨道分裂中等，两种构型才有可能共存。' },
        { label: 'Pd(II)、Pt(II)', dE: { P: 0.45, TS: 0.22 }, text: '4d、5d 轨道伸得更远，分裂大得多，几乎总是平面四方形。它们改变顺反构型要靠别的途径，例如膦的催化。', jump: 'platinum-cis-trans' },
      ],
    },
  ],
  caveats: [
    '自旋改变发生在两条能量曲线相交的地方，严格说它不是普通的过渡态；图中仍用“‡”标出能量最高处。',
    '键长、四面体的键角取典型值。卤离子影响的方向按配体场和体积推断，没有逐个对照平衡常数（待核实）。',
    'd 轨道能级按只含 σ、π 作用的角重叠模型计算，没有考虑 4s 与 3d(z²) 的混合；计入后平面形的 d(z²) 会更低。能级图中的 z 轴垂直于平面四方形。',
    '黑色圆点只画出参与自旋改变的两个 d 电子，全部 8 个见“金属与 d 轨道”图。能量图和轨道为定性示意。',
  ],
};
export default rx;
