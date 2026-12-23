import type { AtomDef, BondDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { basis, bent, fill2, vadd, vcross, vdot, vfrom, vmul, vnorm, vsub, D2R } from '../../../engine/geom.ts';
import { bound, dz2, ligAtoms, ligBonds, ligIds, ligand, type Pos } from '../helpers.ts';

/*
 * [Ni(H2O)6]2+ + en → [Ni(en)(H2O)4]2+ + 2 H2O, two dissociative interchange steps.
 *   1  N1 takes the place of water U on +x (slow)     2  the ring closes: N2 takes the place of water V on +y (fast)
 * en is built from N1 with the torsions t1 (Ni–N1–C1–C2) and t2 (N1–C1–C2–N2), so that the backbone turns without collapsing.
 * Typical lengths (Å): Ni–O 2.06, Ni–N 2.10, N–C 1.48, C–C 1.52.
 */
const C0: Vec3 = [0, 0, 0];
const X: Vec3 = [1, 0, 0];
/** next atom of a chain a–b–c: distance r from c, angle ang at c, torsion t about b–c */
function next(a: Vec3, b: Vec3, c: Vec3, r: number, ang: number, t: number): Vec3 {
  const bc = vnorm(vsub(c, b));
  const n = vnorm(vcross(vsub(b, a), bc));
  const m = vcross(n, bc);
  const A = ang * D2R;
  const T = t * D2R;
  return vadd(c, vmul(vadd(vmul(bc, -Math.cos(A)), vmul(vadd(vmul(m, Math.cos(T)), vmul(n, Math.sin(T))), Math.sin(A))), r));
}
/** hydrogens; the lone pair of N2 points along `lp` */
function hydrogens(p: Pos, lp: Vec3): Pos {
  const out: Pos = { ...p };
  const two = (c: string, u: Vec3, v: Vec3, r: number) => fill2(p[c], u, v).forEach((d, i) => (out[c + 'ab'[i]] = vfrom(p[c], d, r)));
  two('N1', C0, p.C1, 1.02);
  two('C1', p.N1, p.C2, 1.09);
  two('C2', p.C1, p.N2, 1.09);
  two('N2', p.C2, vadd(p.N2, lp), 1.02);
  return out;
}
/** en on N1; `up` fixes the plane Ni–N1–C1 */
function chain(N1: Vec3, up: Vec3, t1: number, t2: number, ang1 = 110): Pos {
  const back = vnorm(vmul(N1, -1));
  const C1 = vfrom(N1, bent(back, up, ang1), 1.48);
  const C2 = next(C0, N1, C1, 1.52, 109, t1);
  const N2 = next(N1, C1, C2, 1.48, 109, t2);
  return hydrogens({ N1, C1, C2, N2 }, bent(vnorm(vsub(C2, N2)), vnorm(vmul(N2, -1)), 109));
}
/** closed five-membered ring with N1 on +x, N2 on +y */
function ring(r: number): Pos {
  const P: Vec3 = [r, 0, 0];
  const Q: Vec3 = [0, r, 0];
  const mid = vmul(vadd(P, Q), 0.5);
  const m = vnorm(mid);
  const a = vnorm(vsub(Q, P));
  const n: Vec3 = [0, 0, -1];
  const dx = Math.hypot(...vsub(Q, P)) / 2 - 0.685;
  const h = Math.sqrt(1.48 ** 2 - dx ** 2 - 0.33 ** 2);
  const at = (s: 1 | -1) => vadd(vadd(mid, vmul(m, h)), vadd(vmul(a, 0.685 * s), vmul(n, 0.33 * s)));
  return hydrogens({ N1: P, C1: at(-1), C2: at(1), N2: Q }, [0, -1, 0]);
}
/** torsion a–b–c–d in degrees (used while building; kept as a check of the ring) */
export function torsion(a: Vec3, b: Vec3, c: Vec3, d: Vec3): number {
  const [u] = basis(vsub(c, b));
  const p = (v: Vec3) => vnorm(vsub(v, vmul(u, vdot(v, u))));
  const s = p(vsub(a, b));
  const e = p(vsub(d, c));
  return Math.atan2(vdot(vcross(s, e), u), vdot(s, e)) / D2R;
}
const WS: [string, Vec3, number][] = [['w1', [0, 0, 1], 20], ['w2', [0, 0, -1], 155], ['w3', [-1, 0, 0], 60], ['w4', [0, -1, 0], 60]];
const aq: Pos = Object.assign({ Ni: C0 }, ...WS.map(([id, d, roll]) => bound(id, 'H2O', C0, d, 2.06, roll)));
const U = (O: Vec3, d: Vec3 = O): Pos => ligand('U', 'H2O', O, vnorm(d), 40);
const V = (O: Vec3, d: Vec3 = O): Pos => ligand('V', 'H2O', O, vnorm(d), 40);
const V0 = V([0, 2.06, 0]);
const uOut: Vec3 = [3.5, -2.9, 1.0];
const Up: Vec3 = [0, 1, 0];
export const RING = ring(2.1);
const F: Pos[] = [
  { ...aq, ...U([2.06, 0, 0]), ...V0, ...chain([4.2, 1.5, 0], Up, -178, 60) },
  { ...aq, ...U([2.25, -1.45, 0.75], [0.9, -0.4, 0.3]), ...V0, ...chain([2.66, 0.72, 0], Up, -175, 60) },
  { ...aq, ...U([3.2, -2.5, 1.0], [0.8, -0.5, 0.3]), ...V0, ...chain([2.1, 0, 0], Up, -165, 60) },
  { ...aq, ...U(uOut, [0.8, -0.5, 0.3]), ...V0, ...chain([2.1, 0, 0], Up, -105, 60) },
  { ...aq, ...U(uOut, [0.8, -0.5, 0.3]), ...V([-1.35, 2.35, 0.7], [-0.5, 0.8, 0.3]), ...chain([2.1, 0, 0], Up, -62, 58) },
  { ...aq, ...U(uOut, [0.8, -0.5, 0.3]), ...V([-2.6, 3.3, 0.9], [-0.6, 0.8, 0.2]), ...RING },
];
const W4 = WS.map((w) => w[0]);
const EN = ['N1', 'C1', 'C2', 'N2'];
const atoms: AtomDef[] = [
  { id: 'Ni', el: 'Ni' }, ...EN.map((id) => ({ id, el: id[0] })), ...EN.flatMap((id) => [{ id: id + 'a', el: 'H' }, { id: id + 'b', el: 'H' }]), ...['U', 'V', ...W4].flatMap((w) => ligAtoms(w, 'H2O')),
];
const bonds: BondDef[] = [
  { a: 'Ni', b: 'U', o: 1, dative: 'U' }, { a: 'Ni', b: 'V', o: 1, dative: 'V' }, { a: 'Ni', b: 'N1', o: 0, dative: 'N1' }, { a: 'Ni', b: 'N2', o: 0, dative: 'N2' },
  { a: 'N1', b: 'C1', o: 1 }, { a: 'C1', b: 'C2', o: 1 }, { a: 'C2', b: 'N2', o: 1 }, ...EN.flatMap((id) => [{ a: id, b: id + 'a', o: 1 }, { a: id, b: id + 'b', o: 1 }]),
  ...W4.map((w) => ({ a: 'Ni', b: w, o: 1, dative: w })), ...['U', 'V', ...W4].flatMap((w) => ligBonds(w, 'H2O')),
];
const lps: LpDef[] = [
  { id: 'n1', atom: 'N1', toward: 'Ni' }, { id: 'n2', atom: 'N2', opp: ['C2', 'N2a', 'N2b'] }, { id: 'um', atom: 'U', tet: ['Ua', 'Ub'], k: 0, on: 0 }, { id: 'vm', atom: 'V', tet: ['Va', 'Vb'], k: 0, on: 0 },
  ...['U', 'V', ...W4].map((w) => ({ id: 'l' + w, atom: w, tet: [w + 'a', w + 'b'] as [string, string], k: 1 as const })),
];
const ni: MetalState = { ox: 2, d: 8, ve: 20, unpaired: 2, why: 'd⁸ 八面体，有 2 个电子在反键的 e_g 轨道；经典配合物不受 18 电子规则约束' };
const q = { Ni: '2+' };
const nLobes = (n: string) => [{ at: n, toward: 'Ni', len: 1.2, w: 0.8, ph: 1 as const }, { at: n, away: 'Ni', len: 0.5, w: 0.4, ph: -1 as const }];

const rx: Reaction = {
  id: 'chelation',
  module: 'octahedral-substitution',
  equation: '[Ni(H₂O)₆]²⁺ + en → [Ni(en)(H₂O)₄]²⁺ + 2H₂O',
  netCharge: 2,
  view: { target: [1, 0.8, 0], dir: [0.15, 0.2, 1], dist: 14 },
  atoms, bonds, lps,
  spectators: W4.flatMap((w) => ligIds(w, 'H2O')),
  fields: [{ metal: 'Ni', z: 'w1', x: 'w3', ligands: [...['U', 'V', ...W4].map((a) => ({ a, s: 0.8, p: 0.12, r0: 2.06 })), { a: 'N1', s: 1, r0: 2.1 }, { a: 'N2', s: 1, r0: 2.1 }] }],
  orbitals: [{ id: 'o1', lobes: [...nLobes('N1'), ...dz2('Ni', X, 1)] }, { id: 'o2', lobes: [...nLobes('N2'), ...dz2('Ni', [0, 1, 0], 1)] }],
  arrows: [
    { id: 'l1', from: { bond: ['Ni', 'U'] }, to: { atom: 'U' }, side: [0, -1, 0] }, { id: 'a1', from: { lp: 'n1' }, to: { atom: 'Ni' }, side: [0, 1, 0] },
    { id: 'l2', from: { bond: ['Ni', 'V'] }, to: { atom: 'V' }, side: [-1, 0, 0] }, { id: 'a2', from: { lp: 'n2' }, to: { atom: 'Ni' }, side: [1, 0, 0] },
  ],
  keyframes: [
    {
      title: '反应物：[Ni(H₂O)₆]²⁺ 与乙二胺', ep: 0, pos: F[0], q, metals: { Ni: ni }, arrows: ['l1', 'a1'], orbs: ['o1'],
      text: '乙二胺（en）H₂N–CH₂–CH₂–NH₂ 两端各有一个 N，都能配位，像螃蟹的两只钳子，这类配体叫螯合配体。它先用一个 N 靠近 Ni。', orb: 'N 的孤对电子与 Ni 的 e_g 型轨道（图中为 d(z²)）同相重叠，形成 Ni–N σ 键。',
    },
    {
      title: '过渡态 1：水离开，第一个 N 进入（决速步）', ts: true, ep: 0.22, pos: F[1], q, arrows: ['l1', 'a1'], orbs: ['o1'], bonds: { 'Ni-U': 0.35, 'Ni-N1': 0.35 }, lp: { um: 0.6, n1: 0.65 },
      text: '主要由 Ni–OH₂ 键断开来决定快慢，进入的 N 只起很小的作用（I_d 机理），所以速率与 Ni²⁺ 自己换水的速率差不多。', orb: 'e_g 轨道对金属–配体键是反键的，配体进出时要靠它们重新分配电子。',
    },
    {
      title: '单齿中间体', ep: 0.42, pos: F[2], q, metals: { Ni: ni }, bonds: { 'Ni-U': 0, 'Ni-N1': 1 }, lp: { um: 1, n1: 0 },
      text: '一端已经连上 Ni，另一端还是自由的。它被碳链拴在 Ni 附近，跑不远。',
    },
    {
      title: '碳链转动，第二个 N 靠近', ep: 0.55, pos: F[3], q, metals: { Ni: ni }, arrows: ['l2', 'a2'], orbs: ['o2'],
      text: '绕单键转动几乎不费能量。第二个 N 在 Ni 附近的有效浓度比溶液中游离的配体大得多。', orb: '第二个 N 的孤对电子转向 Ni 的另一个 e_g 型轨道。',
    },
    {
      title: '过渡态 2：关环', ts: true, ep: 0.72, pos: F[4], q, arrows: ['l2', 'a2'], orbs: ['o2'], bonds: { 'Ni-V': 0.35, 'Ni-N2': 0.35 }, lp: { vm: 0.6, n2: 0.65 },
      text: '相邻的水离开，第二个 N 进入。这是分子内反应，通常比第一步快。', orb: '第二条 Ni–N σ 键形成。',
    },
    {
      title: '产物：[Ni(en)(H₂O)₄]²⁺ 与 2H₂O', ep: 1, pos: F[5], q, metals: { Ni: ni }, bonds: { 'Ni-V': 0, 'Ni-N2': 1 }, lp: { vm: 1, n2: 0 },
      text: '形成五元环。1 个 en 换下 2 个水，溶液中的粒子增多，熵增大，这是螯合物特别稳定的主要原因（螯合效应）。要拆开它也难：断开一端以后，这一端还在旁边，很容易重新接上。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: '[Ni(H₂O)₆]²⁺ + en' }, { id: 'TS1', x: 0.22, E: 0.9, type: 'TS', label: '第一个 N‡' }, { id: 'I', x: 0.48, E: 0.45, type: 'I', label: '单齿' },
      { id: 'TS2', x: 0.72, E: 0.66, type: 'TS', label: '关环‡' }, { id: 'P', x: 1, E: 0.15, type: 'P', label: '螯合物 + 2H₂O' },
    ],
  },
  factors: [
    {
      id: 'lig', label: '配体',
      options: [
        { label: 'en（双齿）', text: '1 个 en 换 2 个水，粒子数增加。' },
        { label: '2 个 NH₃（单齿）', dE: { TS2: 0.2, P: 0.15 }, jump: 'eigen-wilkins', text: 'Ni–N 键的强度相近，但 2 个 NH₃ 换 2 个水，粒子数不变，没有熵的好处，产物稳定性差得多。第二个 NH₃ 还要从溶液中重新找来。' },
      ],
    },
    {
      id: 'ring', label: '环的大小',
      options: [
        { label: '五元环（en）', text: '键角接近正常，环张力小，最稳定。' },
        { label: '六元环（1,3-丙二胺）', dE: { TS2: 0.05, P: 0.07 }, text: '也能形成，对多数金属离子稍不如五元环稳定。' },
        { label: '更大的环', dE: { TS2: 0.14, P: 0.2 }, text: '碳链越长，另一端离 Ni 越远，关环的机会越小，螯合效应也越弱；它可能改去连另一个金属离子。' },
      ],
    },
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: '碱性、中性偏碱', text: 'en 的两个 N 都有孤对电子。' },
        { label: '酸性', dE: { R: -0.2, TS1: 0.04 }, text: 'en 被质子化成 enH⁺ 或 enH₂²⁺，N 没有孤对电子可用，又与 Ni²⁺ 同带正电荷，反应变慢，平衡也不利。足够强的酸能把螯合物拆开。' },
      ],
    },
  ],
  caveats: [
    '第一步一般认为最慢，但已读到题录的研究指出 en 的反应比按普通交换机理预期的更快，解释之一是未配位的 N 帮助了水的离开（内共轭碱效应）；这里没有画出（待核实）。',
    '键长取典型值；能量图是定性示意，把熵的贡献一起算在产物的高低里（按吉布斯能理解）。',
    '继续加 en，还可以依次得到 [Ni(en)₂(H₂O)₂]²⁺ 和 [Ni(en)₃]²⁺。',
  ],
};
export default rx;
