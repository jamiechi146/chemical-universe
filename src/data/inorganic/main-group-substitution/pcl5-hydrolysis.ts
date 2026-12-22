import type { Reaction, Vec3 } from '../../../engine/types.ts';
import { vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { lp3, lp3Spec } from '../../organic/helpers.ts';
import { crown, OA, protonOrbs, type Pos } from '../helpers.ts';

/*
 * PCl5 + H2O → O=PCl3 + 2 HCl. P at the origin, axis of the bipyramid = x.
 *   Clb (+x) ionises → PCl4+ ; water enters from +x (Cla trans, −x) ; the chloride Clb takes proton A → Cl4P–OH ;
 *   Cl2 (equatorial, +z side) leaves together with proton Hb → O=PCl3. Cla then moves into the place of Cl2.
 * Lengths (Å): P–Cl axial 2.14, equatorial 2.02, PCl4+ 1.95, P–O 1.62 (P–OH), P=O 1.45, H–Cl 1.28.
 */
interface G { th: number; eq: number; ax: number; O: Vec3; a: Vec3; h: number; hb: Vec3; b: Vec3 }
function frame(g: G): Pos {
  const [c1, c2, c3] = crown(3, g.th, 0);
  return {
    P: [0, 0, 0], Cla: [-g.ax, 0, 0], Clb: g.b, Cl1: vmul(c1, g.eq), Cl2: vmul(c2, g.eq), Cl3: vmul(c3, g.eq),
    O: g.O, A: vfrom(g.O, g.a, g.h), Hb: vfrom(g.O, g.hb, 0.97),
  };
}
const B1: Vec3 = vnorm([0.38, 0.45, 0.81]);
const B2: Vec3 = vnorm([-0.05, -0.36, 0.93]);
const at = (O: Vec3, d: number) => vadd(O, vmul(OA, d));
const x = (r: number): Vec3 => [r, 0, 0];
const F: Pos[] = [
  frame({ th: 90, eq: 2.02, ax: 2.14, b: [2.14, 0, 0], O: [4.2, 1.35, 0], a: OA, h: 0.97, hb: B1 }),
  frame({ th: 80, eq: 1.98, ax: 2.02, b: [2.75, -1.0, 0], O: [4.0, 1.1, 0], a: OA, h: 0.97, hb: B1 }),
  frame({ th: 70.5, eq: 1.95, ax: 1.95, b: [3.5, -2.35, 0], O: [3.55, 0.75, 0], a: OA, h: 0.98, hb: B1 }),
  frame({ th: 81, eq: 1.97, ax: 2.02, b: [3.55, -2.75, 0], O: x(2.35), a: OA, h: 0.99, hb: B1 }),
  frame({ th: 89, eq: 2.02, ax: 2.12, b: at(x(1.82), 3.0), O: x(1.82), a: OA, h: 1.03, hb: B1 }),
  frame({ th: 90, eq: 2.03, ax: 2.15, b: at(x(1.73), 2.85), O: x(1.73), a: OA, h: 1.32, hb: B1 }),
  frame({ th: 90, eq: 2.04, ax: 2.18, b: at(x(1.64), 3.5), O: x(1.64), a: OA, h: 2.22, hb: B2 }),
];
/* last two frames: Cl2 leaves with Hb while Cla swings into its place */
function off(o: number, t: number, cl2: Vec3, h: number, r: number, b: Vec3): Pos {
  const O = x(o);
  const swing = (d0: Vec3, th: number, az: number): Vec3 => vmul(vnorm(vadd(vmul(d0, 1 - t), vmul(crown(1, th, az)[0], t))), r);
  const d = vadd(cl2, vmul(O, -1));
  return {
    P: [0, 0, 0], O, Cla: swing([-1, 0, 0], 113, 120), Cl1: swing([0, 1, 0], 113, 0), Cl3: swing(crown(1, 90, 240)[0], 113, 240), Cl2: cl2, Hb: vfrom(O, d, h),
    Clb: b, A: vfrom(b, vadd(O, vmul(b, -1)), 1.28),
  };
}
F.push(off(1.54, 0.45, [0.85, -1.05, 2.35], 1.2, 2.04, [3.4, -3.5, -0.4]), off(1.45, 1, [2.7, -1.5, 3.1], 2.32, 1.99, [4.0, -3.6, -0.9]));
const EQ = ['Cl1', 'Cl2', 'Cl3'];
const Y: Vec3 = [0, 1, 0];

const rx: Reaction = {
  id: 'pcl5-hydrolysis',
  module: 'main-group-substitution',
  equation: 'PCl₅ + H₂O → O=PCl₃ + 2HCl（水不足时停在这里）',
  netCharge: 0,
  view: { target: [1.2, -0.4, 0.3], dir: [0.25, 0.3, 1], dist: 13 },
  atoms: [{ id: 'P', el: 'P' }, ...['Cla', 'Clb', ...EQ].map((id) => ({ id, el: 'Cl' })), { id: 'O', el: 'O' }, { id: 'A', el: 'H' }, { id: 'Hb', el: 'H' }],
  bonds: [
    ...['Cla', 'Clb', ...EQ].map((c) => ({ a: 'P', b: c, o: 1 })), { a: 'P', b: 'O', o: 0 }, { a: 'O', b: 'A', o: 1 }, { a: 'O', b: 'Hb', o: 1 }, { a: 'Clb', b: 'A', o: 0 }, { a: 'Cl2', b: 'Hb', o: 0 },
  ],
  lps: [
    ...['Cla', 'Clb', ...EQ].flatMap((c) => lp3(c, 'P', Y)), { id: 'b1', atom: 'Clb', toward: 'P', on: 0 },
    { id: 'o1', atom: 'O', toward: 'P' }, { id: 'o2', atom: 'O', opp: ['A', 'Hb', 'P'] }, { id: 'o3', atom: 'O', toward: 'A', on: 0 },
  ],
  special: [{ kind: '3c4e', atoms: ['Cla', 'P', 'Clb'] }, { kind: '3c4e', atoms: ['O', 'P', 'Cla'] }],
  orbitals: [
    {
      id: 'sn', lobes: [
        { at: 'O', toward: 'P', len: 1.3, w: 0.85, ph: 1 }, { at: 'P', toward: 'O', len: 1.35, w: 0.95, ph: 1 }, { at: 'P', dir: [-1, 0, 0], len: 0.7, w: 0.55, ph: -1 },
        { at: 'Cla', toward: 'P', len: 0.8, w: 0.55, ph: 1 }, { at: 'Cla', away: 'P', len: 1.0, w: 0.65, ph: -1 },
      ], nodes: [{ between: ['P', 'Cla'], r: 0.7 }],
    },
    { id: 'pt', lobes: protonOrbs('O', 'A', 'Clb', 1), nodes: [{ between: ['O', 'A'], r: 0.5 }] },
  ],
  arrows: [
    { id: 'ion', from: { bond: ['P', 'Clb'] }, to: { atom: 'Clb' }, side: Y },
    { id: 'att', from: { lp: 'o1' }, to: { atom: 'P' }, side: Y, bend: 0.8 },
    { id: 'ba', from: { lp: 'b1' }, to: { atom: 'A' }, side: [1, 0.4, 0] }, { id: 'oa', from: { bond: ['O', 'A'] }, to: { atom: 'O' }, side: [1, 0.4, 0] },
    { id: 'ch', from: { bond: ['P', 'Cl2'] }, to: { atom: 'Hb' }, side: [-1, 0, 0.5], bend: 0.6 }, { id: 'po', from: { bond: ['O', 'Hb'] }, to: { bond: ['P', 'O'] }, side: [0.4, 1, 0], bend: 0.7 },
  ],
  keyframes: [
    {
      title: '反应物：三角双锥的 PCl₅', ep: 0, pos: F[0], arrows: ['ion'],
      text: '两个轴向的 Cl 比三个赤道的 Cl 离 P 更远，键更弱：轴向的 Cl–P–Cl 是三中心四电子键，三个原子共用两对成键电子。',
    },
    {
      title: '过渡态 1：一个轴向 Cl 离开', ts: true, ep: 0.08, pos: F[1], q: { P: 'δ+', Clb: 'δ−' }, arrows: ['ion'], bonds: { 'P-Clb': 0.4 }, lp: { b1: 0.6 },
      text: '较弱的轴向键先断，电子对随 Cl⁻ 离开。',
    },
    {
      title: '[PCl₄]⁺ 与 Cl⁻', ep: 0.2, pos: F[2], q: { P: '+', Clb: '−' }, arrows: ['att'], orbs: ['sn'], bonds: { 'P-Clb': 0 }, lp: { b1: 1 },
      text: '[PCl₄]⁺ 是正四面体，P 带正电荷，是很强的亲电中心。固体五氯化磷本身就由 [PCl₄]⁺ 和 [PCl₆]⁻ 组成。',
      orb: '水的孤对电子（HOMO）从一个 Cl 的背面与 P–Cl 的 σ*（LUMO）同相重叠。',
    },
    {
      title: '过渡态 2：水进攻 P', ts: true, ep: 0.3, pos: F[3], q: { P: 'δ+', O: 'δ+', Clb: '−' }, arrows: ['att'], orbs: ['sn'], bonds: { 'P-O': 0.4 }, lp: { o1: 0.6 },
      text: '水从背面靠近，另外三个 Cl 向后翻开。', orb: '电子从 O 流进 P–Cl 的 σ*。',
    },
    {
      title: '[Cl₄P–OH₂]⁺', ep: 0.42, pos: F[4], q: { O: '+', Clb: '−' }, arrows: ['ba', 'oa'], orbs: ['pt'], bonds: { 'P-O': 1 }, lp: { o1: 0 },
      text: '又成了三角双锥，O 和一个 Cl 在轴向。O 带正电荷，O–H 酸性很强。', orb: 'Cl⁻ 的孤对电子与 O–H 的 σ* 同相重叠。',
    },
    {
      title: '过渡态 3：Cl⁻ 接走质子', ts: true, ep: 0.52, pos: F[5], q: { O: 'δ+', Clb: 'δ−' }, arrows: ['ba', 'oa'], orbs: ['pt'], bonds: { 'O-A': 0.5, 'Clb-A': 0.5 }, lp: { o3: 0.5, b1: 0.5 },
      text: '先前离开的 Cl⁻ 接受质子，变成第一个 HCl。', orb: 'O–H 的电子对留给 O。',
    },
    {
      title: 'Cl₄P–OH 与第一个 HCl', ep: 0.65, pos: F[6], arrows: ['ch', 'po'], bonds: { 'O-A': 0, 'Clb-A': 1 }, lp: { o3: 1, b1: 0 }, lpSpec: lp3Spec('Clb', 'A', Y),
      text: 'O 上还剩一个 H，旁边就是 P–Cl 键。',
    },
    {
      title: '过渡态 4：失去第二个 HCl', ts: true, ep: 0.8, pos: F[7], q: { Cl2: 'δ−' }, arrows: ['ch', 'po'], bonds: { 'P-Cl2': 0.5, 'O-Hb': 0.5, 'Cl2-Hb': 0.5, 'P-O': 1.5 },
      text: 'Cl 带着电子对离开并接走质子，O–H 的电子对转而加强 P–O 键。',
    },
    {
      title: '产物：O=PCl₃ 与 2 个 HCl', ep: 1, pos: F[8], bonds: { 'P-Cl2': 0, 'O-Hb': 0, 'Cl2-Hb': 1, 'P-O': 2 }, lpSpec: lp3Spec('Cl2', 'Hb', Y),
      text: 'P=O 键很强，是整个反应的推动力。水不足时停在三氯氧磷；水过量时，剩下的三个 P–Cl 继续水解，最后得到 H₃PO₄。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.66, type: 'R', label: 'PCl₅ + H₂O' }, { id: 'TS1', x: 0.08, E: 0.78, type: 'TS', label: '电离‡' }, { id: 'I1', x: 0.2, E: 0.68, type: 'I', label: '[PCl₄]⁺' },
      { id: 'TS2', x: 0.3, E: 0.8, type: 'TS', label: '进攻‡' }, { id: 'I2', x: 0.42, E: 0.56, type: 'I', label: '[Cl₄POH₂]⁺' }, { id: 'TS3', x: 0.52, E: 0.62, type: 'TS', label: '质子转移‡' },
      { id: 'I3', x: 0.65, E: 0.4, type: 'I', label: 'Cl₄POH' }, { id: 'TS4', x: 0.8, E: 0.54, type: 'TS', label: '失 HCl‡' }, { id: 'P', x: 1, E: 0.1, type: 'P', label: 'POCl₃' },
    ],
  },
  factors: [
    {
      id: 'w', label: '水的用量',
      options: [
        { label: '水不足（1 份）', text: '停在三氯氧磷 POCl₃。' },
        { label: '水过量', dE: { P: -0.06 }, text: 'POCl₃ 继续水解：PCl₅ + 4H₂O → H₃PO₄ + 5HCl。' },
      ],
    },
    {
      id: 'form', label: 'PCl₅ 以什么形式参加反应',
      options: [
        { label: '先电离成 [PCl₄]⁺', text: '固体和极性溶剂中，PCl₅ 容易以离子形式存在，图中按这种情况画。' },
        { label: '以 PCl₅ 分子参加', dE: { TS1: 0.12, I1: 0.12, TS2: 0.02 }, text: '气相和非极性溶剂中，PCl₅ 是分子，不易电离，水可能直接进攻中性的 PCl₅。两种途径的产物相同。' },
      ],
    },
    {
      id: 'c', label: '换成 PCl₃',
      options: [
        { label: 'PCl₅', text: 'P(V) 没有孤对电子，产物带 P=O 键。' },
        { label: 'PCl₃', jump: 'pcl3-hydrolysis', text: 'P(III) 有一对孤对电子，先逐个换掉 Cl，再把 H 移到 P 上，才形成 P=O 键。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：分子型与离子型 PCl₅ 各占多少，随溶剂和状态而变；失去第二个 HCl 是一步完成还是分两步，也没有定论，图中画成一步（待核实）。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
