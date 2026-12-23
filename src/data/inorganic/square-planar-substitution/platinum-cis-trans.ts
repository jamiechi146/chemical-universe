import type { AtomDef, BondDef, LpDef, MetalState, OrbitalDef, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, coneDir, vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { hal3, type Pos } from '../helpers.ts';

/*
 * cis-[PtCl2(PR3)2] ⇌ trans-[PtCl2(PR3)2], catalysed by free PR3 (drawn as PH3).
 *   default: consecutive displacement. P3 displaces Cl1 (trans to P1) → [PtCl(PR3)3]+ Cl−; Cl1 then displaces P2 (trans to Cl2).
 *   variant 'berry': P3 adds → trigonal bipyramid; Berry pseudorotation about Cl1; P2 leaves.
 * Start: P1 −x, Cl1 +x, Cl2 +z, P2 −z; the normal of the square plane is y. Both paths release P2, not P3.
 * Lengths (Å): Pt–P 2.26–2.35, Pt–Cl 2.32–2.45, P–H 1.42.
 */
type L = [Vec3, number];
const O: Vec3 = [0, 0, 0];
const PS = ['P1', 'P2', 'P3'] as const;
const HINT: Record<string, Vec3> = { P1: [0, 1, 0], P2: [1, 0, 0], P3: [0, 0, 1] };
function f(g: Record<'Cl1' | 'Cl2' | 'P1' | 'P2' | 'P3', L>): Pos {
  const p: Pos = { Pt: O, Cl1: vfrom(O, g.Cl1[0], g.Cl1[1]), Cl2: vfrom(O, g.Cl2[0], g.Cl2[1]) };
  for (const k of PS) {
    const [d, r] = g[k];
    p[k] = vfrom(O, d, r);
    'abc'.split('').forEach((s, i) => (p[k + s] = vfrom(p[k], coneDir(vnorm(d), HINT[k], 62, 120 * i), 1.42)));
  }
  return p;
}
const xy = (t: number): Vec3 => [Math.cos(t * D2R), Math.sin(t * D2R), 0];
/** direction in the yz plane, measured from −z towards +y */
const yz = (t: number): Vec3 => [0, Math.sin(t * D2R), -Math.cos(t * D2R)];
const NX: Vec3 = [-1, 0, 0];
const Z: Vec3 = [0, 0, 1];
const MZ: Vec3 = [0, 0, -1];
const F: Pos[] = [
  f({ P1: [NX, 2.26], Cl1: [xy(0), 2.36], Cl2: [Z, 2.36], P2: [MZ, 2.26], P3: [xy(90), 4.3] }),
  f({ P1: [NX, 2.27], Cl1: [xy(-40), 2.8], Cl2: [Z, 2.36], P2: [MZ, 2.28], P3: [xy(52), 2.65] }),
  f({ P1: [NX, 2.33], Cl1: [xy(-90), 4.0], Cl2: [Z, 2.36], P2: [MZ, 2.26], P3: [xy(0), 2.33] }),
  f({ P1: [NX, 2.33], Cl1: [yz(-50), 2.7], Cl2: [Z, 2.36], P2: [yz(40), 2.75], P3: [xy(0), 2.33] }),
  f({ P1: [NX, 2.32], Cl1: [MZ, 2.32], Cl2: [Z, 2.32], P2: [yz(90), 4.3], P3: [xy(0), 2.32] }),
];
/* pseudorotation: pivot Cl1 along c; the other four ligands sit at an angle from −c, in two planes */
const c = xy(-60);
const cm = vmul(c, -1);
const p = xy(30);
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => vnorm(vadd(vmul(a, Math.cos(t * D2R)), vmul(b, Math.sin(t * D2R))));
const B: Pos[] = [
  F[0],
  f({ P1: [xy(178), 2.27], Cl1: [xy(-25), 2.4], Cl2: [Z, 2.36], P2: [MZ, 2.28], P3: [xy(75), 2.9] }),
  f({ P1: [mix(cm, p, -60), 2.35], Cl1: [c, 2.45], Cl2: [Z, 2.36], P2: [MZ, 2.3], P3: [mix(cm, p, 60), 2.35] }),
  f({ P1: [mix(cm, p, -75), 2.33], Cl1: [c, 2.5], Cl2: [mix(cm, Z, 75), 2.4], P2: [mix(cm, Z, -75), 2.33], P3: [mix(cm, p, 75), 2.33] }),
  f({ P1: [mix(cm, p, -90), 2.3], Cl1: [c, 2.45], Cl2: [mix(cm, Z, 60), 2.45], P2: [mix(cm, Z, -60), 2.35], P3: [mix(cm, p, 90), 2.3] }),
  f({ P1: [mix(cm, p, -90), 2.31], Cl1: [mix(cm, Z, 194), 2.38], Cl2: [mix(cm, Z, 46), 2.38], P2: [mix(cm, Z, -60), 2.95], P3: [mix(cm, p, 90), 2.31] }),
  f({ P1: [mix(cm, p, -90), 2.32], Cl1: [mix(cm, Z, 210), 2.32], Cl2: [mix(cm, Z, 30), 2.32], P2: [mix(cm, Z, -60), 4.3], P3: [mix(cm, p, 90), 2.32] }),
];

const sp: MetalState = { ox: 2, d: 8, ve: 16, unpaired: 0, why: '平面四方形 d⁸：指向四个配体的 d 轨道能量很高，空着更稳定，所以是 16 电子' };
const five: MetalState = { ox: 2, d: 8, ve: 18, unpaired: 0 };
const q = { Pt: '2+', Cl1: '−', Cl2: '−' };
const atoms: AtomDef[] = [{ id: 'Pt', el: 'Pt' }, { id: 'Cl1', el: 'Cl' }, { id: 'Cl2', el: 'Cl' }, ...PS.flatMap((k) => [{ id: k, el: 'P' }, ...['a', 'b', 'c'].map((s) => ({ id: k + s, el: 'H' }))])];
const bonds: BondDef[] = [
  { a: 'Pt', b: 'Cl1', o: 1, dative: 'Cl1' }, { a: 'Pt', b: 'Cl2', o: 1, dative: 'Cl2' }, { a: 'Pt', b: 'P1', o: 1, dative: 'P1' }, { a: 'Pt', b: 'P2', o: 1, dative: 'P2' }, { a: 'Pt', b: 'P3', o: 0, dative: 'P3' },
  ...PS.flatMap((k) => ['a', 'b', 'c'].map((s) => ({ a: k, b: k + s, o: 1 }))),
];
const lps: LpDef[] = [...hal3('Cl1', 'Pt'), { id: 'x1', atom: 'Cl1', toward: 'Pt', on: 0 }, ...hal3('Cl2', 'Pt'), { id: 'p3', atom: 'P3', toward: 'Pt' }, { id: 'p2', atom: 'P2', toward: 'Pt', on: 0 }];
const into = (id: string, nu: string, d: Vec3): OrbitalDef => ({
  id, lobes: [{ at: nu, toward: 'Pt', len: 1.4, w: 0.95, ph: 1 }, { at: 'Pt', dir: d, len: 1.5, w: 1.0, ph: 1 }, { at: 'Pt', dir: vmul(d, -1), len: 1.5, w: 1.0, ph: -1 }],
});
const orbitals = [into('o1', 'P3', [0, 1, 0]), into('o2', 'Cl1', [0, -1, 0])];
const arrows = [
  { id: 'a1', from: { lp: 'p3' }, to: { atom: 'Pt' }, side: [-1, 0, 0] as Vec3 }, { id: 'l1', from: { bond: ['Pt', 'Cl1'] as [string, string] }, to: { atom: 'Cl1' }, side: [0.3, -1, 0] as Vec3 },
  { id: 'a2', from: { lp: 'x1' }, to: { atom: 'Pt' }, side: [-1, 0, 0] as Vec3 }, { id: 'l2', from: { bond: ['Pt', 'P2'] as [string, string] }, to: { atom: 'P2' }, side: [0, 1, 0] as Vec3 },
];
const simplified = '膦 PR₃ 的三个取代基都画成 H（实际常用 PEt₃、PMe₂Ph 等）。';
const truncated = { P1: 'PR₃ 的取代基 R', P2: 'PR₃ 的取代基 R', P3: 'PR₃ 的取代基 R' };

const berry: Partial<ReactionBody> = {
  keyframes: [
    { title: '反应物：顺式配合物与游离的膦', ep: 0, pos: B[0], q, metals: { Pt: sp }, arrows: ['a1'], orbs: ['o1'], text: '开始与连续置换相同：膦从平面上方进攻 Pt。', orb: '膦的孤对电子与 Pt 空的 6p 轨道同相重叠。' },
    { title: '过渡态 1：膦加到 Pt 上', ts: true, ep: 0.17, pos: B[1], q, arrows: ['a1'], orbs: ['o1'], bonds: { 'Pt-P3': 0.5 }, lp: { p3: 0.5 }, text: '一个 Cl 和对面的膦向下弯，给进入的膦让出位置。没有配体离开。', orb: 'Pt–P 键形成。' },
    { title: '五配位中间体 1（三角双锥）', ep: 0.34, pos: B[2], q, metals: { Pt: five }, bonds: { 'Pt-P3': 1 }, lp: { p3: 0 }, text: '两个膦和一个 Cl 在三角平面内；另一个 Cl 与另一个膦在轴向。Pt 达到 18 电子。如果进入的膦此时离开，就回到顺式。' },
    { title: '过渡态 2：Berry 假旋转（四方锥）', ts: true, ep: 0.5, pos: B[3], q, text: '以平面内的 Cl 为支点：原来轴向的两个配体互相靠拢，原来平面内的两个膦互相张开。中途四个配体构成底面，支点 Cl 在顶上。没有键断开。' },
    { title: '五配位中间体 2（三角双锥）', ep: 0.66, pos: B[4], q, metals: { Pt: five }, arrows: ['l2'], text: '两个膦转到了轴向，互为反位；两个 Cl 和第三个膦在三角平面内。' },
    { title: '过渡态 3：膦离开', ts: true, ep: 0.83, pos: B[5], q, arrows: ['l2'], bonds: { 'Pt-P2': 0.5 }, lp: { p2: 0.5 }, text: '平面内的膦带着孤对电子离开，两个 Cl 向两边张开。' },
    { title: '产物：反式配合物', ep: 1, pos: B[6], q, metals: { Pt: sp }, bonds: { 'Pt-P2': 0 }, lp: { p2: 1 }, text: '得到反式异构体，放出一个膦。整个过程中 Pt–Cl 键没有断开，溶液里没有离子出现。' },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.5, type: 'R', label: '顺式 + PR₃' }, { id: 'TS1', x: 0.17, E: 0.74, type: 'TS', label: '加成‡' }, { id: 'I1', x: 0.34, E: 0.64, type: 'I', label: '五配位 1' }, { id: 'TSb', x: 0.5, E: 0.71, type: 'TS', label: '假旋转‡' },
      { id: 'I2', x: 0.66, E: 0.63, type: 'I', label: '五配位 2' }, { id: 'TS2', x: 0.83, E: 0.77, type: 'TS', label: '离去‡' }, { id: 'P', x: 1, E: 0.44, type: 'P', label: '反式 + PR₃' },
    ],
  },
};

const rx: Reaction = {
  id: 'platinum-cis-trans',
  module: 'square-planar-substitution',
  equation: 'cis-[PtCl₂(PR₃)₂] ⇌ trans-[PtCl₂(PR₃)₂]（游离 PR₃ 催化）',
  netCharge: 0,
  view: { target: O, dir: [-0.6, 0.42, 0.7], dist: 13 },
  atoms, bonds, lps, orbitals, arrows, simplified, truncated,
  keyframes: [
    {
      title: '反应物：顺式配合物与游离的膦', ep: 0, pos: F[0], q, metals: { Pt: sp }, arrows: ['a1', 'l1'], orbs: ['o1'],
      text: '没有游离的膦时，顺式配合物在溶液中可以长时间不变；加入少量膦，异构化就明显加快。膦从平面上方进攻 Pt。',
      orb: '膦的孤对电子与 Pt 空的 6p 轨道（垂直于平面）同相重叠。膦是软的强亲核试剂，与软的 Pt(II) 结合得好。',
    },
    {
      title: '过渡态 1：膦取代 Cl⁻', ts: true, ep: 0.25, pos: F[1], q, arrows: ['a1', 'l1'], orbs: ['o1'], bonds: { 'Pt-P3': 0.5, 'Pt-Cl1': 0.5 }, lp: { p3: 0.5, x1: 0.5 },
      text: '进入的膦、离开的 Cl⁻ 和它反位的膦共用三角平面。膦的反位效应强，所以离开的是处于膦反位的 Cl⁻。', orb: 'Pt–P 键形成，Pt–Cl 键的电子对回到 Cl⁻。',
    },
    {
      title: '离子对：[PtCl(PR₃)₃]⁺ 与 Cl⁻', ep: 0.5, pos: F[2], q, metals: { Pt: sp }, arrows: ['a2', 'l2'], orbs: ['o2'], bonds: { 'Pt-P3': 1, 'Pt-Cl1': 0 }, lp: { p3: 0, x1: 1 },
      text: '新进入的膦与原来的一个膦互为反位。Cl⁻ 再从平面的另一侧进攻。如果它换掉互为反位的两个膦之一，就回到顺式；如果换掉 Cl 反位的那个膦，就得到反式。',
      orb: 'Cl⁻ 的孤对电子与 Pt 的 6p 轨道在平面下方同相重叠。',
    },
    {
      title: '过渡态 2：Cl⁻ 取代膦', ts: true, ep: 0.75, pos: F[3], q, arrows: ['a2', 'l2'], orbs: ['o2'], bonds: { 'Pt-Cl1': 0.5, 'Pt-P2': 0.5 }, lp: { x1: 0.5, p2: 0.5 },
      text: '这次三角平面由两个 Cl 和离开的膦组成。Cl 的反位效应比膦弱，这一步因此比回到顺式的那条路慢。', orb: '电子对从 Pt–P 键回到膦上。',
    },
    {
      title: '产物：反式配合物，膦复原', ep: 1, pos: F[4], q, metals: { Pt: sp }, bonds: { 'Pt-Cl1': 1, 'Pt-P2': 0 }, lp: { x1: 0, p2: 1 },
      text: '两个 Cl 互为反位，两个膦互为反位。放出的膦不是加进去的那一个，但数量没有减少，所以膦是催化剂。每一次取代都保持构型，两次取代换的是不同的位置，结果就改变了几何异构。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.5, type: 'R', label: '顺式 + PR₃' }, { id: 'TS1', x: 0.25, E: 0.74, type: 'TS', label: '取代 Cl⁻‡' }, { id: 'I', x: 0.5, E: 0.56, type: 'I', label: '离子对' },
      { id: 'TS2', x: 0.75, E: 0.84, type: 'TS', label: '取代膦‡' }, { id: 'P', x: 1, E: 0.44, type: 'P', label: '反式 + PR₃' },
    ],
  },
  variantFactor: 'way',
  variants: { berry },
  factors: [
    {
      id: 'way', label: '异构化的途径',
      options: [
        { label: '连续置换', text: '两次普通的缔合取代，经过离子型的 [PtCl(PR₃)₃]⁺。' },
        { label: '五配位假旋转', variant: 'berry', text: '膦加上去以后，五配位的中间体自己变形，再放出一个膦。不经过离子。' },
      ],
    },
    {
      id: 'cat', label: '游离的膦',
      options: [
        { label: '有（催化量）', text: '异构化较快，速率随膦的浓度增加。' },
        { label: '没有', dE: { TS1: 0.16, TS2: 0.1 }, text: '要直接从平面扭成四面体再到反式。对 d⁸ 的单重态，这条路是对称性禁阻的，能量很高，Pt(II) 尤其如此。图中抬高的能垒只是示意。' },
      ],
    },
    {
      id: 'solv', label: '溶剂的极性',
      options: [
        { label: '极性溶剂', text: '有利于生成离子，连续置换的可能性大。' },
        { label: '非极性溶剂', dE: { P: -0.05 }, text: '离子对很不稳定，连续置换变得困难（能量图中没有表示），假旋转的说法更受支持。反式配合物的偶极矩接近零，在非极性溶剂中相对更稳定。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：连续置换与五配位假旋转都有人主张，实际途径随膦、卤素和溶剂而变；这里没有对照原始论文（待核实）。',
    'PR₃ 截断成 PH₃，空间位阻的影响没有表示。',
    '顺式与反式谁更稳定，取决于膦和溶剂，图中只取一种情形。',
    '键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
