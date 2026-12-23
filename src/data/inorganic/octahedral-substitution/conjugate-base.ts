import type { LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, coneDir, vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { d4, halSpec, ligAtoms, ligBonds, ligIds, ligand, protonOrbs, type Pos } from '../helpers.ts';

/*
 * [Co(NH3)5Cl]2+ + OH− → [Co(NH3)5(OH)]2+ + Cl−, conjugate base mechanism (Miessler, Fischer, Tarr, 5th ed., 12.4.4).
 *   1  OH− takes a proton of N5 (trans to Cl)          → amido complex + H2O
 *   2  Cl− leaves (slow), N1 and N2 open towards +x    → trigonal bipyramid, amide in the trigonal plane
 *   3  water W enters trans to the amide, which takes its proton back → aqua complex + OH−
 *   4  OH− takes a proton of the coordinated water     → hydroxo complex + H2O
 * Cl, later W, on +x; N5 on −x; N1, N2 on ±y (they move); N3, N4 on ±z (axial in the bipyramid).
 * Ionic counting. Typical lengths (Å): Co–N 1.97, Co–NH2 1.85, Co–Cl 2.27, Co–OH2 1.95, Co–OH 1.90.
 */
const C0: Vec3 = [0, 0, 0];
const X: Vec3 = [1, 0, 0];
const MX: Vec3 = [-1, 0, 0];
const E5: Vec3 = vnorm([-0.334, 0.943, 0]); // N5–H that is given away (N pyramidal)
const EP: Vec3 = [0, 1, 0]; // the same direction when the amide is planar
/** NH3 on Co along d; the first hydrogen lies in the plane of d and `hint` */
const am = (p: string, d: Vec3, hint: Vec3): Pos => {
  const N = vfrom(C0, d, 1.97);
  return { [p]: N, ...Object.fromEntries([0, 120, 240].map((az, i) => [p + 'abc'[i], vfrom(N, coneDir(d, hint, 70.5, az), 1.02)])) };
};
interface G {
  /** angle N5–Co–N1 and N5–Co–N2 */
  th: number;
  n5: number;
  /** 0 = pyramidal NH3 / NH2, 1 = planar amide */
  flat: number;
  /** H5a and the oxygen of the hydroxide / first water: distance from N5 (along the N–H direction) or position */
  h: number | Vec3;
  o: number | Vec3;
  ho: Vec3;
  cl: Vec3;
  w: Vec3;
  wd: Vec3;
  /** proton Wa when it is moving */
  wa?: number;
}
const WA: Vec3 = vnorm([0.55, 0.83, 0]); // W–Ha
const WB: Vec3 = vnorm([0.5, -0.5, 0.71]);
function frame(g: G): Pos {
  const N5: Vec3 = [-g.n5, 0, 0];
  const e = vnorm(vadd(vmul(E5, 1 - g.flat), vmul(EP, g.flat)));
  const s: Vec3 = [-Math.cos(g.th * D2R), Math.sin(g.th * D2R), 0];
  const hb = (z: 1 | -1): Vec3 => vfrom(N5, vadd(vmul(vnorm([-0.334, -0.47, 0.816 * z]), 1 - g.flat), vmul(vnorm([-0.5, 0, 0.866 * z]), g.flat)), 1.02);
  const at = (v: number | Vec3) => (typeof v === 'number' ? vfrom(N5, e, v) : v);
  const O = at(g.o);
  const bondedW = g.w[1] === 0 && g.w[0] < 2.2;
  return {
    Co: C0, N5, N5a: at(g.h), N5b: hb(1), N5c: hb(-1), Cl: g.cl, O, Ho: vfrom(O, g.ho, 0.97),
    ...am('N1', s, [0, 0, 1]), ...am('N2', [s[0], -s[1], 0], [0, 0, 1]),
    ...am('N3', [0, 0, 1], [0, 1, 0]), ...am('N4', [0, 0, -1], [0, 1, 0]),
    ...(bondedW ? { W: g.w, Wa: vfrom(g.w, WA, g.wa ?? 0.98), Wb: vfrom(g.w, WB, 0.97) } : ligand('W', 'H2O', g.w, g.wd, 60)),
  };
}
const away: Vec3 = vnorm([-0.5, 0.75, 0.43]);
const cl: Vec3 = [4.0, -2.5, 0];
const wIn: Vec3 = [1.95, 0, 0];
const oIn = (r: number) => vfrom(wIn, WA, r);
const far: Vec3 = [-2.7, 4.6, 2.6];
const F: Pos[] = [
  frame({ th: 90, n5: 1.97, flat: 0, h: 1.03, o: 3.1, ho: away, cl: [2.27, 0, 0], w: [3.9, 2.9, 0], wd: [0.6, 0.75, 0.2] }),
  frame({ th: 90, n5: 1.93, flat: 0, h: 1.27, o: 2.5, ho: away, cl: [2.29, 0, 0], w: [3.9, 2.9, 0], wd: [0.6, 0.75, 0.2] }),
  frame({ th: 91, n5: 1.9, flat: 0.2, h: 1.95, o: 2.92, ho: away, cl: [2.36, 0, 0], w: [3.9, 2.8, 0], wd: [0.6, 0.75, 0.2] }),
  frame({ th: 105, n5: 1.86, flat: 0.8, h: 2.0, o: 2.97, ho: away, cl: [3.05, -0.25, 0], w: [3.9, 2.4, 0], wd: [0.7, 0.65, 0.2] }),
  frame({ th: 119, n5: 1.85, flat: 1, h: 2.0, o: 2.97, ho: away, cl: [4.0, -2.2, 0], w: [3.7, 0.7, 0], wd: [0.98, 0.18, 0] }),
  frame({ th: 105, n5: 1.9, flat: 0.5, h: 1.3, o: 2.52, ho: away, cl, w: [2.5, 0.05, 0], wd: [1, 0, 0] }),
  frame({ th: 90, n5: 1.97, flat: 0, h: 1.02, o: far, ho: [-0.3, 0.8, 0.5], cl, w: wIn, wd: X }),
  frame({ th: 90, n5: 1.97, flat: 0, h: 1.02, o: oIn(2.95), ho: [0.45, 0.8, 0.4], cl, w: wIn, wd: X }),
  frame({ th: 90, n5: 1.97, flat: 0, h: 1.02, o: oIn(2.48), ho: [0.45, 0.8, 0.4], cl, w: [1.93, 0, 0], wd: X, wa: 1.23 }),
  frame({ th: 90, n5: 1.98, flat: 0, h: 1.02, o: oIn(3.0), ho: [0.45, 0.8, 0.4], cl, w: [1.9, 0, 0], wd: X, wa: 2.03 }),
];

const AM = ['N1', 'N2', 'N3', 'N4'];
const co3: MetalState = { ox: 3, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const co5: MetalState = { ox: 3, d: 6, ve: 16, unpaired: 0, spin: 'low', why: '失去 Cl⁻ 后只有五个配体；NH₂⁻ 的第二对孤对电子以 π 给予的方式补充，图中没有计入' };
const lps: LpDef[] = [
  ...(Object.entries(halSpec('Cl', 'Co')).map(([id, m]) => ({ id, atom: 'Cl', ...m })) as LpDef[]), { id: 'cl', atom: 'Cl', toward: 'Co', on: 0 },
  { id: 'o', atom: 'O', toward: 'N5a' }, { id: 'o2', atom: 'O', tet: ['Ho', 'N5a'], k: 0 }, { id: 'o3', atom: 'O', tet: ['Ho', 'N5a'], k: 1 },
  { id: 'n', atom: 'N5', toward: 'N5a', on: 0 },
  { id: 'wm', atom: 'W', opp: ['Wa', 'Wb'] }, { id: 'wf', atom: 'W', opp: ['Wa', 'Wb', 'Co'] }, { id: 'wa', atom: 'W', toward: 'Wa', on: 0 },
];
const q0 = { Co: '3+', Cl: '−', O: '−' };
const q1 = { Co: '3+', Cl: '−', N5: '−' };

const rx: Reaction = {
  id: 'conjugate-base',
  module: 'octahedral-substitution',
  equation: '[Co(NH₃)₅Cl]²⁺ + OH⁻ → [Co(NH₃)₅(OH)]²⁺ + Cl⁻',
  netCharge: 1,
  view: { target: [0.5, 0.6, 0], dir: [0.12, 0.25, 1], dist: 13 },
  atoms: [{ id: 'Co', el: 'Co' }, { id: 'Cl', el: 'Cl' }, ...ligAtoms('N5', 'NH3'), { id: 'O', el: 'O' }, { id: 'Ho', el: 'H' }, ...ligAtoms('W', 'H2O'), ...AM.flatMap((n) => ligAtoms(n, 'NH3'))],
  bonds: [
    { a: 'Co', b: 'Cl', o: 1, dative: 'Cl' }, { a: 'Co', b: 'N5', o: 1, dative: 'N5' }, ...ligBonds('N5', 'NH3'), { a: 'O', b: 'Ho', o: 1 }, { a: 'O', b: 'N5a', o: 0 },
    { a: 'Co', b: 'W', o: 0, dative: 'W' }, ...ligBonds('W', 'H2O'), { a: 'O', b: 'Wa', o: 0 }, ...AM.flatMap((n) => [{ a: 'Co', b: n, o: 1, dative: n }, ...ligBonds(n, 'NH3')]),
  ],
  lps,
  spectators: AM.flatMap((n) => ligIds(n, 'NH3')),
  simplified: '溶剂水只画两个：一个由 OH⁻ 得到质子而生成，另一个后来占据 Co 的空位。质子实际由许多水分子接力传递。',
  fields: [{ metal: 'Co', z: 'N3', x: 'N5', ligands: [...[...AM, 'N5'].map((a) => ({ a, s: 1, r0: 1.97 })), { a: 'Cl', s: 0.65, p: 0.12, r0: 2.27 }, { a: 'W', s: 0.8, p: 0.12, r0: 1.95 }] }],
  orbitals: [
    { id: 'pt', lobes: protonOrbs('N5', 'N5a', 'O', 0.9), nodes: [{ between: ['N5', 'N5a'], r: 0.45 }] },
    { id: 'pi', lobes: [{ at: 'N5', dir: [0, 1, 0], len: 1.1, w: 0.75, ph: 1 }, { at: 'N5', dir: [0, -1, 0], len: 1.1, w: 0.75, ph: -1 }, ...d4('Co', vnorm([-0.77, 0.64, 0]), vnorm([-0.77, -0.64, 0]), 1, 1.15, 0.65)] },
    { id: 'pw', lobes: protonOrbs('W', 'Wa', 'O', 0.9), nodes: [{ between: ['W', 'Wa'], r: 0.45 }] },
  ],
  arrows: [
    { id: 'a1', from: { lp: 'o' }, to: { atom: 'N5a' }, side: MX }, { id: 'l1', from: { bond: ['N5', 'N5a'] }, to: { atom: 'N5' }, side: MX },
    { id: 'pi', from: { lp: 'n' }, to: { bond: ['Co', 'N5'] }, side: X, bend: 0.6 }, { id: 'l2', from: { bond: ['Co', 'Cl'] }, to: { atom: 'Cl' }, side: [0, -1, 0] },
    { id: 'a3', from: { lp: 'wm' }, to: { atom: 'Co' }, side: [0, -1, 0] }, { id: 'a4', from: { lp: 'n' }, to: { atom: 'N5a' }, side: MX }, { id: 'l4', from: { bond: ['O', 'N5a'] }, to: { atom: 'O' }, side: MX },
    { id: 'a5', from: { lp: 'o' }, to: { atom: 'Wa' }, side: X }, { id: 'l5', from: { bond: ['W', 'Wa'] }, to: { atom: 'W' }, side: X },
  ],
  keyframes: [
    {
      title: '反应物：[Co(NH₃)₅Cl]²⁺ 与 OH⁻', ep: 0, pos: F[0], q: q0, metals: { Co: co3 }, arrows: ['a1', 'l1'], orbs: ['pt'],
      text: '速率与配合物和 OH⁻ 的浓度各成正比，看起来像 OH⁻ 直接进攻 Co。其实 OH⁻ 先做的是碱：NH₃ 配位在 Co³⁺ 上以后，N–H 的酸性增强，可以失去质子。', orb: 'OH⁻ 的孤对电子与 N–H 的 σ* 同相重叠。',
    },
    {
      title: '过渡态 1：NH₃ 失去质子', ts: true, ep: 0.11, pos: F[1], q: { Co: '3+', Cl: '−', O: 'δ−', N5: 'δ−' }, arrows: ['a1', 'l1'], orbs: ['pt'], bonds: { 'N5-N5a': 0.5, 'O-N5a': 0.5 }, lp: { o: 0.5, n: 0.5 },
      text: '质子转移很快，而且可逆。在重水中，氨上的 H 会很快换成 D，这证明这一步确实发生。', orb: 'N–H 的电子对留给 N。',
    },
    {
      title: '共轭碱：[Co(NH₃)₄(NH₂)Cl]⁺', ep: 0.24, pos: F[2], q: q1, metals: { Co: co3 }, arrows: ['pi', 'l2'], bonds: { 'N5-N5a': 0, 'O-N5a': 1 }, lp: { o: 0, n: 1 },
      text: '得到氨基配合物，它就是原配合物的共轭碱。任一时刻它的量都很少，但它失去 Cl⁻ 比原配合物快得多：NH₂⁻ 是强的给电子配体，配合物的正电荷也少了一个。',
    },
    {
      title: '过渡态 2：Cl⁻ 离开（决速步）', ts: true, ep: 0.42, pos: F[3], q: q1, arrows: ['pi', 'l2'], orbs: ['pi'], bonds: { 'Co-Cl': 0.45 }, lp: { cl: 0.55 },
      text: 'Co–Cl 键断开，没有别的配体帮忙推。旁边两个 NH₃ 向空出来的位置张开。', orb: 'NH₂⁻ 的第二对孤对电子与 Co 空的 d 轨道同相重叠（π 给予），弥补失去 Cl⁻ 的电子对，使过渡态和中间体稳定。',
    },
    {
      title: '五配位中间体：三角双锥', ep: 0.56, pos: F[4], q: q1, metals: { Co: co5 }, arrows: ['a3', 'a4', 'l4'], orbs: ['pi'], bonds: { 'Co-Cl': 0 }, lp: { cl: 1 },
      text: 'NH₂⁻ 在三角平面里，它是平面形的。中间体存在的时间很短，谁离得近就抓住谁，几乎总是溶剂水。在含 ¹⁸O 的水中反应，产物中 ¹⁸O 与 ¹⁶O 的比例不随离去的是 Cl⁻、Br⁻ 还是 NO₃⁻ 而变，说明离去基团已经走远，水才进来。', orb: 'N 的 p 轨道与 Co 的 d(xy) 型空轨道在三角平面内同相重叠。',
    },
    {
      title: '过渡态 3：水进入，NH₂⁻ 取回质子', ts: true, ep: 0.66, pos: F[5], q: { Co: '3+', Cl: '−', N5: 'δ−', O: 'δ−' }, arrows: ['a3', 'a4', 'l4'], bonds: { 'Co-W': 0.45, 'N5-N5a': 0.5, 'O-N5a': 0.5 }, lp: { wm: 0.55, n: 0.5, o: 0.5 },
      text: '水从 NH₂⁻ 的对面进入。NH₂⁻ 碱性很强，同时从旁边的水取回一个质子。',
    },
    {
      title: '[Co(NH₃)₅(H₂O)]³⁺ 与 OH⁻', ep: 0.78, pos: F[6], q: q0, metals: { Co: co3 }, bonds: { 'Co-W': 1, 'N5-N5a': 1, 'O-N5a': 0 }, lp: { wm: 0, n: 0, o: 1 }, lpSpec: { o: { opp: ['Ho'] }, o2: { away: 'Ho', ang: 70.5, az: 60 }, o3: { away: 'Ho', ang: 70.5, az: 180 } },
      text: '五个 NH₃ 全部复原，OH⁻ 也放了出来。',
    },
    {
      title: 'OH⁻ 移到配位水旁边', ep: 0.84, pos: F[7], q: q0, metals: { Co: co3 }, arrows: ['a5', 'l5'], orbs: ['pw'], lpSpec: { o: { toward: 'Wa' }, o2: { tet: ['Ho', 'Wa'], k: 0 }, o3: { tet: ['Ho', 'Wa'], k: 1 } },
      text: '配位在 Co³⁺ 上的水是较强的酸，在碱性溶液中立刻失去质子。', orb: 'OH⁻ 的孤对电子与配位水 O–H 的 σ* 同相重叠。',
    },
    {
      title: '过渡态 4：配位水失去质子', ts: true, ep: 0.91, pos: F[8], q: { Co: '3+', Cl: '−', O: 'δ−', W: 'δ−' }, arrows: ['a5', 'l5'], orbs: ['pw'], bonds: { 'W-Wa': 0.5, 'O-Wa': 0.5 }, lp: { o: 0.5, wa: 0.5 }, text: '又一次快速的质子转移。', orb: 'O–H 的电子对留给配位的 O。',
    },
    {
      title: '产物：[Co(NH₃)₅(OH)]²⁺ 与 Cl⁻', ep: 1, pos: F[9], q: { Co: '3+', Cl: '−', W: '−' }, metals: { Co: co3 }, bonds: { 'W-Wa': 0, 'O-Wa': 1 }, lp: { o: 0, wa: 1 },
      text: '净结果是 OH⁻ 换下了 Cl⁻，但产物中的 O 来自溶剂水，不是最初的 OH⁻。这种机理记作 S_N1CB，也写作 D_cb：先生成共轭碱（cb），再解离（D）。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.42, type: 'R', label: '[Co–Cl]²⁺ + OH⁻' }, { id: 'TS1', x: 0.11, E: 0.52, type: 'TS', label: '去质子‡' }, { id: 'I1', x: 0.24, E: 0.48, type: 'I', label: '共轭碱' },
      { id: 'TS2', x: 0.42, E: 0.88, type: 'TS', label: '失 Cl⁻‡' }, { id: 'I2', x: 0.56, E: 0.66, type: 'I', label: '五配位' }, { id: 'TS3', x: 0.66, E: 0.71, type: 'TS', label: '水进入‡' },
      { id: 'I3', x: 0.81, E: 0.34, type: 'I', label: '水合物 + OH⁻' }, { id: 'TS4', x: 0.91, E: 0.38, type: 'TS', label: '去质子‡' }, { id: 'P', x: 1, E: 0.18, type: 'P', label: '[Co–OH]²⁺ + Cl⁻' },
    ],
  },
  factors: [
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: '碱性', text: '速率 = k[配合物][OH⁻]。OH⁻ 越多，共轭碱越多，反应越快。' },
        { label: '酸性', dE: { TS1: 0.26, I1: 0.24, TS2: 0.1 }, jump: 'aquation', text: '几乎没有共轭碱，只能由 Co–Cl 自己断开、水进入，慢得多。' },
      ],
    },
    {
      id: 'nh', label: '配体上有没有 N–H',
      options: [
        { label: '有（NH₃）', text: '能失去质子，走共轭碱机理。' },
        { label: '没有（叔胺、吡啶）', dE: { TS1: 0.2, I1: 0.22, TS2: 0.1 }, text: '通常不能生成共轭碱，加碱的作用小得多。例外是有的配合物会从与 N 相连的 CH₂ 上失去质子，2003 年报道过这样的“准氨基”机理。' },
      ],
    },
    {
      id: 'bulk', label: '胺的大小',
      options: [
        { label: 'NH₃', text: '配体小，六配位时不拥挤。' },
        { label: 'RNH₂', dE: { TS2: -0.07, I2: -0.07, TS3: -0.05 }, text: '反应更快。五配位中间体比六配位宽松，配体越大越有利于离开一个；如果是 OH⁻ 直接挤进来，配体大应当更慢。这是解离机理的证据。' },
      ],
    },
  ],
  caveats: [
    '失去质子的是哪一个 NH₃：图中取 Cl⁻ 对面的那个。依据是教材的一般说法和对 [Co(tren)(NH₃)Cl]²⁺ 两种异构体的比较，对 [Co(NH₃)₅Cl]²⁺ 本身没有直接的数据（待核实）。',
    '第 3 步把水的进入和 NH₂⁻ 取回质子画成同时，是简化；先后次序没有对照文献（待核实）。',
    'd 轨道能级图没有计入 NH₂⁻ 的 π 给予。五配位中间体按低自旋画，它的自旋态没有核对（待核实）。',
    '键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
