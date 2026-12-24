import type { AtomDef, BondDef, LpDef, LpMode, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { fill1, fill2, tet3, vadd, vfrom, vlerp, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { hal3, halSpec, protonOrbs, sigmaStar, type Pos } from '../helpers.ts';

/*
 * [Cr(acac)3] + Br2: electrophilic substitution at the central carbon of one chelate ring.
 *   1  Cg attacks Br1, Br2 leaves as Br−      2  Br− takes Hg, the ring gets its delocalised π system back
 * Built with the reacting ring in the xy plane on the +x side, O1/O2 at ±45.5°; the other two rings (methyls cut to H) take (−x+y)/+z and (−x−y)/−z.
 * Lengths (Å): Cr–O 1.95, C–O 1.28, ring C–C 1.39; diketone form C=O 1.23, C–C 1.51; C–Br 1.90, Br–Br 2.28, H–Br 1.41.
 */
const O0: Vec3 = [0, 0, 0];
const Z: Vec3 = [0, 0, 1];
const q = Math.SQRT1_2;
/** half of a chelate ring in the frame (m, t): O, carbonyl carbon and distance of the central carbon */
const half = (m: number) => ({ o: [1.367, 1.391], c: [2.636 - 0.046 * m, 1.227 + 0.039 * m], g: 3.29 + 0.12 * m });
/** spectator ring p between the directions d1 and d2 */
function ringS(p: string, d1: Vec3, d2: Vec3): Pos {
  const m = vnorm(vadd(d1, d2));
  const t = vnorm(vsub(d1, d2));
  const h = half(0);
  const P = (v: number[], s: number) => vadd(vmul(m, v[0]), vmul(t, v[1] * s));
  const o: Pos = { [`${p}O1`]: P(h.o, 1), [`${p}O2`]: P(h.o, -1), [`${p}C1`]: P(h.c, 1), [`${p}C2`]: P(h.c, -1), [`${p}C3`]: vmul(m, h.g) };
  o[`${p}H1`] = vfrom(o[`${p}C1`], fill1(o[`${p}C1`], o[`${p}O1`], o[`${p}C3`]), 1.09);
  o[`${p}H2`] = vfrom(o[`${p}C2`], fill1(o[`${p}C2`], o[`${p}O2`], o[`${p}C3`]), 1.09);
  o[`${p}H3`] = vfrom(o[`${p}C3`], m, 1.08);
  return o;
}
const sAtoms = (p: string): AtomDef[] => ['O1', 'C1', 'C3', 'C2', 'O2', 'H1', 'H2', 'H3'].map((k) => ({ id: p + k, el: k[0] }));
const sBonds = (p: string): BondDef[] => [
  { a: 'Cr', b: `${p}O1`, o: 1, dative: `${p}O1` }, { a: 'Cr', b: `${p}O2`, o: 1, dative: `${p}O2` }, { a: `${p}O1`, b: `${p}C1`, o: 1 }, { a: `${p}C1`, b: `${p}C3`, o: 2, ref: `${p}O1` }, { a: `${p}C3`, b: `${p}C2`, o: 1 }, { a: `${p}C2`, b: `${p}O2`, o: 2, ref: `${p}C3` },
  { a: `${p}C1`, b: `${p}H1`, o: 1 }, { a: `${p}C2`, b: `${p}H2`, o: 1 }, { a: `${p}C3`, b: `${p}H3`, o: 1 },
];
const sLps = (p: string): LpDef[] => [{ id: `${p}l1`, atom: `${p}O1`, tet: [`${p}C1`, 'Cr'], k: 0 }, { id: `${p}l2`, atom: `${p}O1`, tet: [`${p}C1`, 'Cr'], k: 1 }, { id: `${p}l3`, atom: `${p}O2`, opp: [`${p}C2`, 'Cr'] }];
const REST: Pos = { Cr: O0, ...ringS('P', [-q, q, 0], Z), ...ringS('Q', [-q, -q, 0], [0, 0, -1]) };

/** reacting ring; m = 0 delocalised enolate, 1 = coordinated diketone (sp3 carbon in the middle) */
function core(m: number): Pos {
  const h = half(m);
  const p: Pos = { O1: [h.o[0], h.o[1], 0], O2: [h.o[0], -h.o[1], 0], C1: [h.c[0], h.c[1], 0], C2: [h.c[0], -h.c[1], 0], Cg: [h.g, 0, 0] };
  for (const i of [1, 2]) {
    const d = fill1(p[`C${i}`], p[`O${i}`], p.Cg);
    p[`M${i}`] = vfrom(p[`C${i}`], d, 1.5);
    tet3(d, Z, 0).forEach((u, k) => (p[`M${i}${'abc'[k]}`] = vfrom(p[`M${i}`], u, 1.09)));
  }
  return { ...REST, ...p };
}
const X: Vec3 = [1, 0, 0];
const UP: Vec3 = (() => {
  const c = core(1);
  const [a, b] = fill2(c.Cg, c.C1, c.C2);
  return a[2] > b[2] ? a : b;
})();
const DN: Vec3 = [UP[0], UP[1], -UP[2]];
/** hd: direction of C–H, h: its length; bd: direction of Cg–Br1, b: its length */
const f = (m: number, hd: Vec3, h: number, bd: Vec3, b: number, br2: Vec3): Pos => {
  const c = core(m);
  return { ...c, Hg: vfrom(c.Cg, hd, h), Br1: vfrom(c.Cg, bd, b), Br2: br2 };
};
const cg = (m: number, d: Vec3, r: number) => vfrom(core(m).Cg, d, r);
const T: Vec3 = vlerp(Z, UP, 0.35);
/** the ring is built in the xy plane and then turned so that its normal points up (y): attack comes from above */
const turn = (p: Pos): Pos => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, [v[0], v[2], -v[1]] as Vec3]));
const YY: Vec3 = [0, 1, 0];
const DOWN: Vec3 = [0, -1, 0];
const F: Pos[] = [
  f(0, X, 1.08, Z, 3.1, cg(0, Z, 5.38)),
  f(0.45, vlerp(X, DN, 0.4), 1.08, T, 2.25, cg(0.45, T, 4.87)),
  f(1, DN, 1.1, UP, 1.95, vadd(core(1).Cg, [5.0, 0, 2.4])),
  f(1, DN, 1.1, UP, 1.95, cg(1, DN, 3.8)),
  f(0.5, DN, 1.38, vlerp(UP, X, 0.45), 1.92, cg(0.5, DN, 3.03)),
  f(0, DN, 3.5, X, 1.89, cg(0, DN, 4.91)),
].map(turn);

const cr3: MetalState = { ox: 3, d: 3, ve: 15, unpaired: 3, why: '3 个 d 电子都在 t₂g 轨道，配位饱和；经典配合物不受 18 电子规则约束' };
const mt = { Cr: cr3 };
const s0 = { Cr: '3+', PO1: '−', QO1: '−' };
const KET: Record<string, LpMode> = { o1a: { opp: ['C1', 'Cr'] } };

const rx: Reaction = {
  id: 'acac-bromination',
  module: 'coordinated-ligands',
  equation: '[Cr(acac)₃] + Br₂ → [Cr(acac)₂(3-Br-acac)] + HBr（三个环依次反应，总共用 3Br₂）',
  netCharge: 0,
  view: { target: [1.6, 0, 0.3], dir: [0, 0.5, 0.86], dist: 16 },
  atoms: [
    { id: 'Cr', el: 'Cr' }, { id: 'O1', el: 'O' }, { id: 'C1', el: 'C' }, { id: 'Cg', el: 'C' }, { id: 'C2', el: 'C' }, { id: 'O2', el: 'O' }, { id: 'Hg', el: 'H', lab: 'H' },
    ...[1, 2].flatMap((i) => [{ id: `M${i}`, el: 'C' }, ...['a', 'b', 'c'].map((k) => ({ id: `M${i}${k}`, el: 'H' }))]), { id: 'Br1', el: 'Br' }, { id: 'Br2', el: 'Br' }, ...sAtoms('P'), ...sAtoms('Q'),
  ],
  bonds: [
    { a: 'Cr', b: 'O1', o: 1, dative: 'O1' }, { a: 'Cr', b: 'O2', o: 1, dative: 'O2' }, { a: 'O1', b: 'C1', o: 1, ref: 'Cg' }, { a: 'C1', b: 'Cg', o: 2, ref: 'O1' }, { a: 'Cg', b: 'C2', o: 1 }, { a: 'C2', b: 'O2', o: 2, ref: 'Cg' },
    { a: 'Cg', b: 'Hg', o: 1 }, ...[1, 2].flatMap((i) => [{ a: `C${i}`, b: `M${i}`, o: 1 }, ...['a', 'b', 'c'].map((k) => ({ a: `M${i}`, b: `M${i}${k}`, o: 1 }))]),
    { a: 'Br1', b: 'Br2', o: 1 }, { a: 'Cg', b: 'Br1', o: 0 }, { a: 'Br2', b: 'Hg', o: 0 }, ...sBonds('P'), ...sBonds('Q'),
  ],
  lps: [
    { id: 'o1a', atom: 'O1', tet: ['C1', 'Cr'], k: 0 }, { id: 'o1b', atom: 'O1', tet: ['C1', 'Cr'], k: 1 }, { id: 'o2a', atom: 'O2', opp: ['C2', 'Cr'] },
    ...hal3('Br1', 'Br2'), ...hal3('Br2', 'Br1'), { id: 'b4', atom: 'Br2', toward: 'Br1', on: 0 }, ...sLps('P'), ...sLps('Q'),
  ],
  spectators: [...sAtoms('P'), ...sAtoms('Q')].map((a) => a.id),
  simplified: '只画一个环的反应。另外两个 acac 环不参加这一步，画得较淡，它们的甲基画成 H。',
  truncated: { PH1: 'CH₃', PH2: 'CH₃', QH1: 'CH₃', QH2: 'CH₃' },
  fields: [{ metal: 'Cr', z: 'PO2', x: 'O1', ligands: ['O1', 'O2', 'PO1', 'PO2', 'QO1', 'QO2'].map((a) => ({ a, s: 0.85, p: 0.12, r0: 1.95 })) }],
  orbitals: [
    {
      ...sigmaStar('s1', 'Cg', 'Br1', 'Br2'),
      lobes: [
        ...sigmaStar('s1', 'Cg', 'Br1', 'Br2').lobes, { at: 'Cg', away: 'Br1', len: 1.2, w: 0.8, ph: -1 },
        ...(['O1', 'O2'] as const).flatMap((o) => [{ at: o, dir: YY, len: 0.9, w: 0.62, ph: -1 as const }, { at: o, dir: DOWN, len: 0.9, w: 0.62, ph: 1 as const }]),
      ],
    },
    { id: 'pt', lobes: protonOrbs('Cg', 'Hg', 'Br2', 1), nodes: [{ between: ['Cg', 'Hg'], r: 0.55 }] },
  ],
  arrows: [
    { id: 'e1', from: { lp: 'o1b' }, to: { bond: ['O1', 'C1'] }, side: [0, 1, 0] }, { id: 'a1', from: { bond: ['C1', 'Cg'] }, to: { atom: 'Br1' }, side: [-1, 0, 0] }, { id: 'l1', from: { bond: ['Br1', 'Br2'] }, to: { atom: 'Br2' }, side: X },
    { id: 'b2', from: { lp: 'b4' }, to: { atom: 'Hg' }, side: X }, { id: 'c2', from: { bond: ['Cg', 'Hg'] }, to: { bond: ['C1', 'Cg'] }, side: [-1, -0.4, 0] }, { id: 'p2', from: { bond: ['O1', 'C1'] }, to: { atom: 'O1' }, side: [0, 1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：[Cr(acac)₃] 与 Br₂', ep: 0, pos: F[0], q: { ...s0, O1: '−' }, metals: mt, arrows: ['e1', 'a1', 'l1'], orbs: ['s1'],
      text: '每个乙酰丙酮根（acac⁻）用两个 O 与 Cr 形成平面六元环，环上有离域的 π 电子，两根 C–O 键等长；图中只画了一个共振式。两个 O 的孤对电子被 Cr 占用，亲电试剂只能进攻中间的 C。',
      orb: '环的 HOMO 在中间的 C 和两个 O 上较大，在两个羰基 C 上接近零。它与 Br–Br 的 σ*（LUMO）沿垂直于环平面的方向同相重叠。',
    },
    {
      title: '过渡态 1：C–Br 键形成（决速步）', ts: true, ep: 0.24, pos: F[1], q: { ...s0, O1: 'δ−', Br2: 'δ−' }, arrows: ['e1', 'a1', 'l1'], orbs: ['s1'], bonds: { 'Cg-Br1': 0.5, 'Br1-Br2': 0.5, 'C1-Cg': 1.5, 'O1-C1': 1.5 }, lp: { o1b: 0.5, b4: 0.5 }, lpSpec: halSpec('Br1', 'Br2', 90),
      text: 'Br₂ 从环平面的上方接近，靠近的 Br 接到 C 上，另一个带着电子对离开。与苯不同，这里不需要 FeBr₃ 帮忙，因为环上带负电荷，电子很多。', orb: '电子流进 σ*，Br–Br 键断开。',
    },
    {
      title: '中间体：配位的溴代二酮与 Br⁻', ep: 0.46, pos: F[2], q: { ...s0, Br2: '−' }, metals: mt, bonds: { 'Cg-Br1': 1, 'Br1-Br2': 0, 'C1-Cg': 1, 'O1-C1': 2 }, lp: { o1b: 0, b4: 1 }, lpSpec: { ...halSpec('Br1', 'Cg'), ...KET },
      text: '中间的 C 变成 sp³，同时连着 H 和 Br，环的离域被打断。它相当于苯溴代时的 σ 络合物。两个 O 都成了普通的 C=O，仍然抓着 Cr。',
    },
    {
      title: 'Br⁻ 移到 H 旁边', ep: 0.56, pos: F[3], q: { ...s0, Br2: '−' }, metals: mt, arrows: ['b2', 'c2', 'p2'], orbs: ['pt'], lpSpec: { b4: { toward: 'Hg' }, ...halSpec('Br2', 'Hg') },
      text: '两侧 C=O 都与 Cr³⁺ 配位，强烈吸引电子，所以这个 C–H 的酸性很强。', orb: 'Br⁻ 的孤对电子与 C–H 的 σ* 同相重叠。',
    },
    {
      title: '过渡态 2：失去 H⁺', ts: true, ep: 0.72, pos: F[4], q: { ...s0, Br2: 'δ−', O1: 'δ−' }, arrows: ['b2', 'c2', 'p2'], orbs: ['pt'], bonds: { 'Cg-Hg': 0.5, 'Br2-Hg': 0.5, 'C1-Cg': 1.5, 'O1-C1': 1.5 }, lp: { b4: 0.5, o1b: 0.5 },
      text: 'C–H 的电子对回到环上，离域体系恢复。溶液中的水、醋酸根等碱也能夺走这个质子。', orb: 'C–H 键的电子留在环上。',
    },
    {
      title: '产物：溴代的环与 HBr', ep: 1, pos: F[5], q: { ...s0, O1: '−' }, metals: mt, bonds: { 'Cg-Hg': 0, 'Br2-Hg': 1, 'C1-Cg': 2, 'O1-C1': 1 }, lp: { b4: 0, o1b: 1 }, lpSpec: { o1a: { tet: ['C1', 'Cr'], k: 0 } },
      text: '先加成后失去 H⁺，结果是取代，和芳环的亲电取代一样。Cr–O 键始终没有断，Cr 仍是 +3 价。另外两个环按同样的方式反应，最后得到 [Cr(3-Br-acac)₃]。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.52, type: 'R', label: '[Cr(acac)₃] + Br₂' }, { id: 'TS1', x: 0.24, E: 0.84, type: 'TS', label: 'C–Br 形成‡' }, { id: 'I', x: 0.5, E: 0.56, type: 'I', label: '溴代二酮 + Br⁻' },
      { id: 'TS2', x: 0.72, E: 0.64, type: 'TS', label: '失 H⁺‡' }, { id: 'P', x: 1, E: 0.12, type: 'P', label: '取代产物 + HBr' },
    ],
  },
  factors: [
    {
      id: 'ring', label: '被取代的环',
      options: [
        { label: '配位的 acac', text: '环带负电荷，HOMO 能量高，Br₂ 直接就能反应。取代后仍保持平面和离域，所以人们把它比作芳环。' },
        { label: '苯', dE: { TS1: 0.12, I: 0.24, TS2: 0.2 }, jump: 'organic/halogenation', text: '苯不带电荷，要用 FeBr₃ 先把 Br₂ 活化；而且要付出打断芳香性的代价，中间体的能量高得多。' },
      ],
    },
    {
      id: 'm', label: '金属离子',
      options: [
        { label: 'Cr³⁺、Co³⁺、Rh³⁺（惰性）', text: '配体不会脱落，可以确定反应发生在配位的环上。把配合物先拆分成光学活性的，取代以后仍保持光学活性，是配体没有离开过金属的有力证据。' },
        { label: 'Fe³⁺、Al³⁺（活泼）', text: '配体与溶液中的游离配体不断交换，酸性条件下还会脱落，分不清溴代发生在金属上还是金属外。' },
      ],
    },
    {
      id: 'e', label: '亲电试剂',
      options: [
        { label: 'Br₂', text: '反应很快，但生成的 HBr 会使一部分配合物分解，常加碱中和。' },
        { label: 'N-溴代丁二酰亚胺（NBS）', text: '同样提供“Br⁺”，副产物是中性的丁二酰亚胺，不产生 HBr，条件更温和。' },
        { label: '硝化、酰化', dE: { TS1: 0.05 }, text: 'NO₂⁺、RCO⁺ 也能进攻同一个位置。一个环上接了吸电子的 NO₂ 以后，会使其余的环也变得较不活泼。' },
      ],
    },
  ],
  caveats: [
    '教材给出亲电试剂先加到中间的 C 上、再失去 H⁺ 的“可能机理”；哪一步决定速率、中间体的寿命没有对照原始文献（待核实）。',
    '也有人提出先由金属或 O 与 Br₂ 作用、再转移到 C 上，图中没有画出（待核实）。',
    '“光学活性保持”依据所引论文的题目和题录，没有读全文（待核实）。',
    '键长取典型值，d 轨道能级和能量图为定性示意。',
  ],
};
export default rx;
