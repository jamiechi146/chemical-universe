import type { ArrowDef, AtomDef, BondDef, LpDef, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { coneDir, tet3, vfrom, vlerp, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { methylH } from '../../organic/helpers.ts';
import type { Pos } from '../helpers.ts';

/*
 * B2H6 + 2 NR3. First step (both paths): N1 binds to B2 and opens one bridge (Hb2 goes to B1) → H3B–H–BH2–NR3.
 *   symmetric (default, NMe3): N2 attacks B1, the last bridge H stays on B2 → 2 R3N·BH3
 *   unsymmetric (variant, NH3): N2 attacks B2, the last bridge H leaves with B1 → [BH2(NH3)2]+ [BH4]−
 * Lengths (Å): B–B 1.77, B–H terminal 1.19, bridge 1.33, B–N 1.62.
 */
const Y: Vec3 = [0, 1, 0];
const HB1 = (d: number, y: number): Vec3 => [d, y, 0];
/* diborane */
const D0: Pos = {
  B1: [-0.885, 0, 0], B2: [0.885, 0, 0], Hb1: [0, -0.993, 0], Hb2: [0, 0.993, 0],
  T1a: [-1.462, 0, 1.04], T1b: [-1.462, 0, -1.04], T2a: [1.462, 0, 1.04], T2b: [1.462, 0, -1.04],
};
/** three groups on boron at angle th from the axis `ax` (= opposite to the bridge); the first one near `hint` */
const trio = (c: Vec3, ax: Vec3, hint: Vec3, th: number) => [0, 120, 240].map((az) => (r: number) => vfrom(c, coneDir(ax, hint, th, az), r));
interface M { b1: Vec3; b2: Vec3; hb: Vec3; ax1: Vec3; ax2: Vec3; t1: number; t2: number; n1: number }
/** opened skeleton: Hb1 between B1 and B2, N1 on B2 */
function open(m: M): { p: Pos; n1: Vec3; d1: Vec3 } {
  const [h2, a1, b1] = trio(m.b1, m.ax1, Y, m.t1);
  const [n, b2, a2] = trio(m.b2, m.ax2, [0, -1, 0], m.t2);
  const N = n(m.n1);
  const p: Pos = { B1: m.b1, B2: m.b2, Hb1: m.hb, Hb2: h2(1.2), T1a: a1(1.2), T1b: b1(1.2), T2a: a2(1.2), T2b: b2(1.2) };
  // keep the a/b labels on their own side of the xy plane
  for (const k of ['T1', 'T2']) if (p[k + 'a'][2] < 0) [p[k + 'a'], p[k + 'b']] = [p[k + 'b'], p[k + 'a']];
  return { p, n1: N, d1: vnorm(vsub(m.b2, N)) };
}
type Base = 'NH3' | 'NMe3';
/** amine k with N at the given place and its lone pair along d */
function amine(kind: Base, k: string, N: Vec3, d: Vec3, hint: Vec3): Pos {
  const out: Pos = { [`N${k}`]: N };
  tet3(vmul(d, -1), hint, 60).forEach((u, i) => {
    const id = `${k}${'abc'[i]}`;
    if (kind === 'NH3') out[`H${id}`] = vfrom(N, u, 1.02);
    else {
      out[`C${id}`] = vfrom(N, u, 1.48);
      Object.assign(out, methylH(out[`C${id}`], u, `h${id}`, d));
    }
  });
  return out;
}
const down = (a: number): Vec3 => vnorm([Math.cos(a), Math.sin(a), 0]);
const L = Math.atan2(0.417, 0.909); // the bridge lies this much below the B···B line
const AX1: Vec3 = [-Math.cos(L), Math.sin(L), 0];
const AX2: Vec3 = [Math.cos(L), Math.sin(L), 0];
const mid = open({ b1: [-1.2, 0, 0], b2: [1.2, 0, 0], hb: HB1(0, -0.55), ax1: AX1, ax2: AX2, t1: 70.5, t2: 70.5, n1: 1.63 });
const inDir = down(-0.8); // direction B2 → N1 while it approaches
const half: Pos = Object.fromEntries(Object.keys(D0).map((k) => [k, vlerp(D0[k], mid.p[k], 0.5)]));

function path(kind: Base, sym: boolean): Pos[] {
  const far = kind === 'NMe3' ? 3.5 : 3.2;
  const A = (N: Vec3, B: Vec3) => amine(kind, '1', N, vnorm(vsub(B, N)), [0, 0, 1]);
  const E = (N: Vec3, B: Vec3) => amine(kind, '2', N, vnorm(vsub(B, N)), [0, 0, 1]);
  const ax = sym ? AX1 : AX2;
  const target = sym ? 'B1' : 'B2';
  const wait = (p: Pos, r: number): Pos => E(vfrom(p[target], ax, r), p[target]);
  const f0: Pos = { ...D0, ...A(vfrom(D0.B2, inDir, far), D0.B2), ...wait(D0, sym ? 4.4 : 4.6) };
  const f1: Pos = { ...half, ...A(vfrom(half.B2, inDir, 2.15), half.B2), ...wait(half, sym ? 4.2 : 4.3) };
  const f2: Pos = { ...mid.p, ...A(mid.n1, mid.p.B2), ...wait(mid.p, 3.7) };
  // second step: the attacked boron passes through a planar BX3 arrangement and inverts
  const s = (gap: number, th: number, r: number, left: number): Pos => {
    const o = open(
      sym
        ? { b1: [-1.2 - gap, 0.2 * gap, 0], b2: [1.2, 0, 0], hb: vfrom([1.2, 0, 0], vmul(AX2, -1), left), ax1: AX1, ax2: AX2, t1: th, t2: 70.5, n1: 1.62 }
        : { b1: [-1.2 - gap, 0.1 * gap, 0], b2: [1.2, 0, 0], hb: vfrom([-1.2 - gap, 0.1 * gap, 0], vmul(AX1, -1), left), ax1: AX1, ax2: AX2, t1: 70.5, t2: th, n1: 1.6 },
    );
    return { ...o.p, ...A(o.n1, o.p.B2), ...E(vfrom(o.p[target], ax, r), o.p[target]) };
  };
  return [f0, f1, f2, s(0.45, 88, 2.2, 1.24), s(1.7, 108, 1.62, 1.21)];
}
const HS = ['Hb1', 'Hb2', 'T1a', 'T1b', 'T2a', 'T2b'];
const parts = (kind: Base): { atoms: AtomDef[]; bonds: BondDef[] } => {
  const atoms: AtomDef[] = [{ id: 'B1', el: 'B' }, { id: 'B2', el: 'B' }, ...HS.map((id) => ({ id, el: 'H' }))];
  const bonds: BondDef[] = [
    { a: 'B1', b: 'Hb1', o: 0.5 }, { a: 'B2', b: 'Hb1', o: 0.5 }, { a: 'B1', b: 'Hb2', o: 0.5 }, { a: 'B2', b: 'Hb2', o: 0.5 },
    { a: 'B1', b: 'T1a', o: 1 }, { a: 'B1', b: 'T1b', o: 1 }, { a: 'B2', b: 'T2a', o: 1 }, { a: 'B2', b: 'T2b', o: 1 }, { a: 'B2', b: 'N1', o: 0 },
  ];
  for (const k of ['1', '2']) {
    atoms.push({ id: `N${k}`, el: 'N' });
    for (const s of 'abc') {
      if (kind === 'NH3') {
        atoms.push({ id: `H${k}${s}`, el: 'H' });
        bonds.push({ a: `N${k}`, b: `H${k}${s}`, o: 1 });
      } else {
        atoms.push({ id: `C${k}${s}`, el: 'C' });
        bonds.push({ a: `N${k}`, b: `C${k}${s}`, o: 1 });
        for (const j of [1, 2, 3]) {
          atoms.push({ id: `h${k}${s}${j}`, el: 'H', lab: '' });
          bonds.push({ a: `C${k}${s}`, b: `h${k}${s}${j}`, o: 1 });
        }
      }
    }
  }
  return { atoms, bonds };
};
const lps = (t: string): LpDef[] => [{ id: 'n1', atom: 'N1', toward: 'B2' }, { id: 'n2', atom: 'N2', toward: t }];
const special = [{ kind: '3c2e' as const, atoms: ['B1', 'Hb1', 'B2'] as [string, string, string] }, { kind: '3c2e' as const, atoms: ['B1', 'Hb2', 'B2'] as [string, string, string] }];
const orb1 = {
  id: 'a1', lobes: [
    { at: 'N1', toward: 'B2', len: 1.35, w: 0.85, ph: 1 as const }, { at: 'B2', toward: 'N1', len: 1.2, w: 0.85, ph: 1 as const },
    { at: 'B2', away: 'N1', len: 0.65, w: 0.5, ph: -1 as const }, { at: 'Hb2', toward: 'B2', len: 0.55, w: 0.6, ph: 1 as const },
  ],
};
const orb2 = (t: string) => ({
  id: 'a2', lobes: [
    { at: 'N2', toward: t, len: 1.35, w: 0.85, ph: 1 as const }, { at: t, toward: 'N2', len: 1.2, w: 0.85, ph: 1 as const },
    { at: t, away: 'N2', len: 0.6, w: 0.5, ph: -1 as const }, { at: 'Hb1', toward: t, len: 0.55, w: 0.6, ph: 1 as const },
  ],
});
const arrows = (t: string, o: string): ArrowDef[] => [
  { id: 'in1', from: { lp: 'n1' }, to: { atom: 'B2' }, side: [1, 0.6, 0] }, { id: 'op', from: { bond: ['B2', 'Hb2'] }, to: { bond: ['B1', 'Hb2'] }, side: Y },
  { id: 'in2', from: { lp: 'n2' }, to: { atom: t }, side: Y }, { id: 'cl', from: { bond: [t, 'Hb1'] }, to: { bond: [o, 'Hb1'] }, side: [0, -1, 0] },
];
const S = path('NMe3', true);
const U = path('NH3', false);
const start = {
  text: 'B₂H₆ 只有 12 个价电子，不够画 7 条普通的单键。两个 H 架在两个 B 之间，每个桥由三个原子共用一对电子，叫三中心二电子键（紫色）。',
  orb: 'N 的孤对电子（HOMO）与 B 上朝外的空轨道成分（B–H–B 的反键组合，LUMO）同相重叠。',
};

const nh3: Partial<ReactionBody> = {
  equation: 'B₂H₆ + 2NH₃ → [BH₂(NH₃)₂]⁺[BH₄]⁻',
  view: { target: [0.6, -0.2, 0], dir: [-0.42, 0.36, 0.83], dist: 11.5 },
  ...parts('NH3'),
  bonds: [...parts('NH3').bonds, { a: 'B2', b: 'N2', o: 0 }],
  lps: lps('B2'),
  orbitals: [orb1, orb2('B2')],
  arrows: arrows('B2', 'B1'),
  keyframes: [
    { title: '反应物：B₂H₆ 与两个 NH₃', ep: 0, pos: U[0], arrows: ['in1', 'op'], orbs: ['a1'], ...start },
    { title: '过渡态 1：打开第一个桥', ts: true, ep: 0.2, pos: U[1], q: { N1: 'δ+' }, arrows: ['in1', 'op'], orbs: ['a1'], bonds: { 'B2-N1': 0.5, 'B2-Hb2': 0.25, 'B1-Hb2': 0.75 }, lp: { n1: 0.5 }, text: 'NH₃ 与一个 B 成键，同时一个桥被拆开。', orb: '桥上的电子对归到另一个 B 上。' },
    {
      title: '中间体 H₃B–H–BH₂NH₃', ep: 0.45, pos: U[2], q: { N1: '+', B1: '½−', B2: '½−' }, arrows: ['in2', 'cl'], orbs: ['a2'], bonds: { 'B2-N1': 1, 'B2-Hb2': 0, 'B1-Hb2': 1 }, lp: { n1: 0 },
      text: '还剩一个桥。NH₃ 很小，第二个 NH₃ 可以继续进攻已经连着 NH₃ 的那个 B；N–H 与 B–H 之间的二氢键也把它拉向这一边。',
      orb: '第二个 NH₃ 的孤对电子从桥的背面与同一个 B 重叠，桥上的 H 连同电子对一起归 BH₃。',
    },
    { title: '过渡态 2：进攻同一个 B', ts: true, ep: 0.7, pos: U[3], q: { N1: '+', N2: 'δ+', B1: 'δ−' }, arrows: ['in2', 'cl'], orbs: ['a2'], bonds: { 'B2-N2': 0.5, 'B2-Hb1': 0.25, 'B1-Hb1': 0.75 }, lp: { n2: 0.5 }, text: '第二个 B–N 键形成，最后一个桥断开。', orb: 'H 带着一对电子归到另一个 B 上，相当于转移了一个负氢。' },
    { title: '产物：[BH₂(NH₃)₂]⁺ 与 [BH₄]⁻', ep: 1, pos: U[4], q: { N1: '+', N2: '+', B2: '−', B1: '−' }, bonds: { 'B2-N2': 1, 'B2-Hb1': 0, 'B1-Hb1': 1 }, lp: { n2: 0 }, text: '两个 NH₃ 都在同一个 B 上，另一个 B 拿走了四个 H：B₂H₆ 被不对称地拆成 BH₂⁺ 和 BH₄⁻，产物是盐。左边整体带一个负电荷，右边整体带一个正电荷。' },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.66, type: 'R', label: 'B₂H₆ + 2NH₃' }, { id: 'TS1', x: 0.2, E: 0.78, type: 'TS', label: '开第一桥‡' }, { id: 'I', x: 0.45, E: 0.5, type: 'I', label: '单桥' },
      { id: 'TS2', x: 0.7, E: 0.62, type: 'TS', label: '开第二桥‡' }, { id: 'P', x: 1, E: 0.12, type: 'P', label: '离子型产物' },
    ],
  },
};

const pMe = parts('NMe3');
const rx: Reaction = {
  id: 'diborane-cleavage',
  module: 'main-group-substitution',
  equation: 'B₂H₆ + 2NMe₃ → 2Me₃N·BH₃',
  netCharge: 0,
  view: { target: [0, -0.2, 0], dir: [0.2, 0.3, 1], dist: 14 },
  atoms: pMe.atoms,
  bonds: [...pMe.bonds, { a: 'B1', b: 'N2', o: 0 }],
  lps: lps('B1'),
  special,
  orbitals: [orb1, orb2('B1')],
  arrows: arrows('B1', 'B2'),
  keyframes: [
    { title: '反应物：B₂H₆ 与两个 NMe₃', ep: 0, pos: S[0], arrows: ['in1', 'op'], orbs: ['a1'], ...start },
    { title: '过渡态 1：打开第一个桥', ts: true, ep: 0.2, pos: S[1], q: { N1: 'δ+' }, arrows: ['in1', 'op'], orbs: ['a1'], bonds: { 'B2-N1': 0.5, 'B2-Hb2': 0.25, 'B1-Hb2': 0.75 }, lp: { n1: 0.5 }, text: '胺与一个 B 成键，同时一个桥被拆开，桥上的 H 归另一个 B。', orb: '桥上的电子对归到另一个 B 上，变成普通的 B–H 键。' },
    {
      title: '中间体 H₃B–H–BH₂NMe₃', ep: 0.45, pos: S[2], q: { N1: '+', B1: '½−', B2: '½−' }, arrows: ['in2', 'cl'], orbs: ['a2'], bonds: { 'B2-N1': 1, 'B2-Hb2': 0, 'B1-Hb2': 1 }, lp: { n1: 0 },
      text: '还剩一个桥，负电荷由两个 B 平均分担，各记作 ½−。三个甲基挡住了右边的 B，第二个 NMe₃ 只能去进攻左边的 B。',
      orb: '第二个胺的孤对电子从桥的背面与左边的 B 重叠。',
    },
    { title: '过渡态 2：打开第二个桥', ts: true, ep: 0.7, pos: S[3], q: { N1: '+', N2: 'δ+', B2: 'δ−' }, arrows: ['in2', 'cl'], orbs: ['a2'], bonds: { 'B1-N2': 0.5, 'B1-Hb1': 0.25, 'B2-Hb1': 0.75 }, lp: { n2: 0.5 }, text: '第二个 B–N 键形成，最后一个桥断开，H 留在右边的 B 上。', orb: '左边的 B 得到 N 的电子对，不再需要共用桥上的电子。' },
    { title: '产物：两个 Me₃N·BH₃', ep: 1, pos: S[4], q: { N1: '+', N2: '+', B1: '−', B2: '−' }, bonds: { 'B1-N2': 1, 'B1-Hb1': 0, 'B2-Hb1': 1 }, lp: { n2: 0 }, text: '每个 B 各得一个胺和三个 H：B₂H₆ 被对称地拆成两个 BH₃。所有的 B 都满足八隅体，电子不足的问题解决了，这是反应的推动力。' },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.66, type: 'R', label: 'B₂H₆ + 2NMe₃' }, { id: 'TS1', x: 0.2, E: 0.8, type: 'TS', label: '开第一桥‡' }, { id: 'I', x: 0.45, E: 0.52, type: 'I', label: '单桥' },
      { id: 'TS2', x: 0.7, E: 0.64, type: 'TS', label: '开第二桥‡' }, { id: 'P', x: 1, E: 0.1, type: 'P', label: '2Me₃N·BH₃' },
    ],
  },
  variantFactor: 'base',
  variants: { nh3: { ...nh3, special } },
  factors: [
    {
      id: 'base', label: '碱的大小',
      options: [
        { label: 'NMe₃（大）', text: '第二个胺进攻另一个 B，对称断裂，得到两个分子型的加合物。CO 也给出对称断裂的产物 H₃B·CO。' },
        { label: 'NH₃（小）', variant: 'nh3', text: '第二个 NH₃ 进攻同一个 B，不对称断裂，得到离子型的产物。' },
      ],
    },
    {
      id: 'sub', label: '换成不饱和烃',
      options: [
        { label: '胺', text: '胺只用孤对电子配位，B–H 键数目不变。' },
        { label: '烯烃', jump: 'organic/hydroboration', text: '烯烃的 π 电子进攻 B，接着 B–H 加到双键上，这就是硼氢化。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：第二步进攻哪个 B，受碱的大小、二氢键、溶剂和温度共同影响；在四氢呋喃中，NH₃ 往往同时给出两种产物。',
    '两步的过渡态几何是按机理示意画的，不是计算结果。',
    '画面上的“+”“−”是形式电荷；配位以后，负电荷实际上主要分散在 B 上的 H 上。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
