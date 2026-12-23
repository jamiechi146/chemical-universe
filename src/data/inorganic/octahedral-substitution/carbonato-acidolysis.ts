import type { LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { bound, ligAtoms, ligBonds, ligIds, protonArrows, protonOrbs, type Pos } from '../helpers.ts';

/*
 * [Co(NH3)5(OCO2)]+ + 2 H3O+ → [Co(NH3)5(OH2)]3+ + CO2 + 2 H2O. The Co–O1 bond is never broken.
 *   1  H3O+ (A) gives H to O2              → bicarbonato complex
 *   2  O1–C breaks while H moves O2 → O1   → hydroxo complex + CO2
 *   3  H3O+ (B) gives K to O1              → aqua complex
 * Co at the origin, O1 on +x, carbonate in the xy plane; four NH3 at (0, ±1, ±1)/√2, the fifth on −x.
 * Typical lengths (Å): Co–O 1.93, C–O 1.29 (to Co), 1.27; C=O 1.16 (CO2).
 */
const C0: Vec3 = [0, 0, 0];
const xy = (deg: number): Vec3 => [Math.cos(deg * D2R), Math.sin(deg * D2R), 0];
const s2 = Math.SQRT1_2;
const EQ: Vec3[] = [[0, s2, s2], [0, s2, -s2], [0, -s2, -s2], [0, -s2, s2]];
const NH: Pos = Object.assign({}, ...EQ.map((d, i) => bound(`N${i + 1}`, 'NH3', C0, d, 1.96, 60)), bound('N5', 'NH3', C0, [-1, 0, 0], 1.96, 0));
const co: Pos = { Co: C0, ...NH };
const O1: Vec3 = [1.93, 0, 0];

/** water or hydronium with oxygen at O; `d` points to its partner; `h` = distance of the acidic proton from O along d */
const wat = (o: string, h: string, O: Vec3, d: Vec3, dh: number, up: Vec3): Pos => {
  const u = vnorm(d);
  const v = vnorm([up[0] - u[0] * (up[0] * u[0] + up[1] * u[1] + up[2] * u[2]), up[1] - u[1] * (up[0] * u[0] + up[1] * u[1] + up[2] * u[2]), up[2] - u[2] * (up[0] * u[0] + up[1] * u[1] + up[2] * u[2])]);
  const w: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const leg = (s: number): Vec3 => [0, 1, 2].map((k) => -0.36 * u[k] + 0.47 * v[k] + 0.81 * s * w[k]) as Vec3;
  return { [o]: O, [h]: vfrom(O, u, dh), [o + 'a']: vfrom(O, leg(1), 0.98), [o + 'b']: vfrom(O, leg(-1), 0.98) };
};
/* carbonate: C from O1 at 52°, O2 (to be protonated) towards +x, O3 upwards */
const carb = (r1: number, a2: number, a3: number, r2: number, r3: number): Pos => {
  const C = vfrom(O1, xy(52), r1);
  return { O1, C, O2: vfrom(C, xy(a2), r2), O3: vfrom(C, xy(a3), r3) };
};
const D: Vec3 = xy(-82); // O2 → H
const c0 = carb(1.29, -8, 112, 1.27, 1.26);
const c1 = carb(1.27, -8, 112, 1.31, 1.24);
const B0 = wat('OB', 'K', [2.0, 4.9, 0.6], [0.3, -0.95, 0], 1.02, [0, 0, 1]);
const B1 = wat('OB', 'K', [2.3, 5.0, 0.9], [0.3, -0.95, 0], 1.02, [0, 0, 1]);
const from = (O: Vec3, d: Vec3, r: number, h: number) => wat('OA', 'H', vfrom(O, d, r), vmul(d, -1), h, [1, 0, 0]);
const c2 = carb(1.8, -32, 118, 1.22, 1.2);
/* O1–H and the direction in which its lone pair meets the second hydronium */
const P: Vec3 = vnorm([0.5, 0.72, 0.48]);
const HO: Vec3 = vnorm([0.45, -0.85, 0.27]);
const C3: Vec3 = [5.4, 1.7, -0.3];
const L: Vec3 = vnorm([0.62, -0.78, 0]);
const co2 = (C: Vec3): Pos => ({ O1, C, O2: vfrom(C, L, 1.16), O3: vfrom(C, vmul(L, -1), 1.16) });
const A2: Pos = (() => {
  const p = wat('OA', 'H', [4.5, -2.7, 0], [-0.1, 0.99, 0], 1, [1, 0, 0]);
  delete p.H;
  return p;
})();
const B = (r: number, k: number) => wat('OB', 'K', vfrom(O1, P, r), vmul(P, -1), k, [-0.6, 0.6, 0.3]);
const F: Pos[] = [
  { ...co, ...c0, ...from(c0.O2, D, 2.65, 1.03), ...B0 },
  { ...co, ...c0, ...from(c0.O2, D, 2.46, 1.23), ...B0 },
  { ...co, ...c1, ...from(c1.O2, D, 2.75, 1), H: vfrom(c1.O2, D, 0.98), ...B0 },
  { ...co, ...c2, ...A2, H: [3.19, -0.2, 0], ...B1 },
  { ...co, ...co2(C3), ...A2, H: vfrom(O1, HO, 0.97), ...B(2.95, 1.02) },
  { ...co, ...co2([5.7, 1.9, -0.4]), ...A2, H: vfrom(O1, HO, 0.97), ...B(2.45, 1.22) },
  { ...co, ...co2([6.0, 1.9, -0.4]), ...A2, H: vfrom(O1, HO, 0.97), ...B(2.75, 1.77), K: vfrom(O1, P, 0.98) },
];
const N = ['N1', 'N2', 'N3', 'N4', 'N5'];
const co3: MetalState = { ox: 3, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const M = { Co: co3 };
const lps: LpDef[] = [
  { id: 'e1', atom: 'O1', opp: ['Co', 'C'] }, { id: 'e2', atom: 'O1', dir: [0, 0, -1] },
  { id: 'c', atom: 'O2', toward: 'H' }, { id: 'c1', atom: 'O2', away: 'C', ang: 70, az: 0, hint: [0, 1, 0.4] }, { id: 'c2', atom: 'O2', away: 'C', ang: 70, az: 120, hint: [0, 1, 0.4] },
  { id: 'd1', atom: 'O3', away: 'C', ang: 60, az: 0, hint: [1, 0, 0] }, { id: 'd2', atom: 'O3', away: 'C', ang: 60, az: 180, hint: [1, 0, 0] },
  { id: 'wa', atom: 'OA', toward: 'H', on: 0 }, { id: 'wa2', atom: 'OA', opp: ['OAa', 'OAb', 'H'] }, { id: 'wb', atom: 'OB', toward: 'K', on: 0 }, { id: 'wb2', atom: 'OB', opp: ['OBa', 'OBb', 'K'] },
];

const rx: Reaction = {
  id: 'carbonato-acidolysis',
  module: 'octahedral-substitution',
  equation: '[Co(NH₃)₅(CO₃)]⁺ + 2H₃O⁺ → [Co(NH₃)₅(H₂O)]³⁺ + CO₂ + 2H₂O',
  netCharge: 3,
  view: { target: [2, 0.5, 0], dir: [0.1, 0.2, 1], dist: 14 },
  atoms: [
    { id: 'Co', el: 'Co' }, { id: 'O1', el: 'O' }, { id: 'C', el: 'C' }, { id: 'O2', el: 'O' }, { id: 'O3', el: 'O' }, { id: 'H', el: 'H' }, { id: 'K', el: 'H' },
    ...['OA', 'OB'].flatMap((o) => [{ id: o, el: 'O' }, { id: o + 'a', el: 'H' }, { id: o + 'b', el: 'H' }]), ...N.flatMap((n) => ligAtoms(n, 'NH3')),
  ],
  bonds: [
    { a: 'Co', b: 'O1', o: 1, dative: 'O1' }, { a: 'O1', b: 'C', o: 1 }, { a: 'C', b: 'O2', o: 1 }, { a: 'C', b: 'O3', o: 2 }, { a: 'O2', b: 'H', o: 0 }, { a: 'O1', b: 'H', o: 0 }, { a: 'OA', b: 'H', o: 1 },
    { a: 'OB', b: 'K', o: 1 }, { a: 'O1', b: 'K', o: 0 }, ...['OA', 'OB'].flatMap((o) => [{ a: o, b: o + 'a', o: 1 }, { a: o, b: o + 'b', o: 1 }]),
    ...N.flatMap((n) => [{ a: 'Co', b: n, o: 1, dative: n }, ...ligBonds(n, 'NH3')]),
  ],
  lps,
  spectators: N.flatMap((n) => ligIds(n, 'NH3')),
  fields: [{ metal: 'Co', z: 'O1', x: 'N1', ligands: [...N.map((a) => ({ a, s: 1, r0: 1.96 })), { a: 'O1', s: 0.8, p: 0.15, r0: 1.93 }] }],
  orbitals: [
    { id: 's1', lobes: protonOrbs('OA', 'H', 'O2', 0.85), nodes: [{ between: ['OA', 'H'], r: 0.45 }] },
    {
      id: 's2', nodes: [{ between: ['O2', 'H'], r: 0.45 }],
      lobes: [{ at: 'O1', toward: 'C', len: 1.0, w: 0.65, ph: 1 }, { at: 'C', toward: 'O1', len: 0.85, w: 0.6, ph: 1 }, { at: 'H', toward: 'O1', len: 0.65, w: 0.55, ph: 1 }, { at: 'O2', toward: 'H', len: 0.65, w: 0.45, ph: -1 }],
    },
    { id: 's3', lobes: protonOrbs('OB', 'K', 'O1', 0.85), nodes: [{ between: ['OB', 'K'], r: 0.45 }] },
  ],
  arrows: [
    ...protonArrows('OA', 'H', 'O2', 'c', [1, 0, 0]),
    { id: 'co', from: { bond: ['O1', 'C'] }, to: { atom: 'H' }, side: [0.3, -1, 0], bend: 0.5 }, { id: 'pi', from: { bond: ['O2', 'H'] }, to: { bond: ['C', 'O2'] }, side: [1, 0.3, 0] },
    ...protonArrows('OB', 'K', 'O1', 'e1', [1, 0, 0]),
  ],
  keyframes: [
    {
      title: '反应物：碳酸根配合物与 H₃O⁺', ep: 0, pos: F[0], q: { Co: '3+', O1: '−', O2: '−', OA: '+', OB: '+' }, metals: M, arrows: ['O2H', 'OAH'], orbs: ['s1'],
      text: 'CO₃²⁻ 只用一个 O 与 Co 相连，另外两个 O 露在外面。负电荷由它们分担，图中只画一个共振式。酸先把质子给外面的 O。', orb: 'O 的孤对电子与 H₃O⁺ 的 O–H σ* 同相重叠。',
    },
    {
      title: '过渡态 1：碳酸根得到质子', ts: true, ep: 0.14, pos: F[1], q: { Co: '3+', O1: '−', O2: 'δ−', OA: 'δ+', OB: '+' }, arrows: ['O2H', 'OAH'], orbs: ['s1'], bonds: { 'OA-H': 0.5, 'O2-H': 0.5 }, lp: { c: 0.5, wa: 0.5 }, text: '质子转移很快，可逆。', orb: 'O–H 的电子对留在水上。',
    },
    {
      title: '碳酸氢根配合物', ep: 0.3, pos: F[2], q: { Co: '3+', O1: '−', OB: '+' }, metals: M, arrows: ['co', 'pi'], orbs: ['s2'], bonds: { 'OA-H': 0, 'O2-H': 1 }, lp: { c: 0, wa: 1 },
      lpSpec: { c1: { tet: ['C', 'H'], k: 0 }, c2: { tet: ['C', 'H'], k: 1 } },
      text: '[Co(NH₃)₅(OCO₂H)]²⁺。O–H 转到靠近配位 O 的一侧，准备把质子交给它。', orb: 'O–C 的 σ 成键电子与 O–H 的 σ* 同相重叠，电子对改去与 H 成键。',
    },
    {
      title: '过渡态 2：C–O 键断开（决速步）', ts: true, ep: 0.52, pos: F[3], q: { Co: '3+', O1: '−', OB: '+' }, arrows: ['co', 'pi'], orbs: ['s2'], bonds: { 'O1-C': 0.5, 'O2-H': 0.5, 'O1-H': 0.5, 'C-O2': 1.5 },
      text: '断开的是 C–O 键，不是 Co–O 键。质子从外面的 O 转到配位的 O 上，C 与外面的 O 之间形成第二条键，CO₂ 逐渐变直。', orb: 'O–C 的电子对转给 O–H 键。',
    },
    {
      title: '羟基配合物与 CO₂', ep: 0.7, pos: F[4], q: { Co: '3+', O1: '−', OB: '+' }, metals: M, arrows: ['O1K', 'OBK'], orbs: ['s3'], bonds: { 'O1-C': 0, 'O2-H': 0, 'O1-H': 1, 'C-O2': 2 },
      lpSpec: { e1: { toward: 'K' }, e2: { opp: ['Co', 'H', 'K'] }, c1: { away: 'C', ang: 60, az: 0, hint: [0, 0, 1] }, c2: { away: 'C', ang: 60, az: 180, hint: [0, 0, 1] }, d1: { away: 'C', ang: 60, az: 0, hint: [1, 0, 0] } },
      text: '放出 CO₂，Co 上留下 OH⁻，原来的 O 仍然连着 Co。第二个 H₃O⁺ 靠近。', orb: '配位 OH⁻ 的孤对电子与 H₃O⁺ 的 O–H σ* 同相重叠。',
    },
    {
      title: '过渡态 3：OH⁻ 得到质子', ts: true, ep: 0.84, pos: F[5], q: { Co: '3+', O1: 'δ−', OB: 'δ+' }, arrows: ['O1K', 'OBK'], orbs: ['s3'], bonds: { 'OB-K': 0.5, 'O1-K': 0.5 }, lp: { e1: 0.5, wb: 0.5 }, text: '又一次快速的质子转移。', orb: 'O–H 的电子对留在水上。',
    },
    {
      title: '产物：[Co(NH₃)₅(H₂O)]³⁺ 与 CO₂', ep: 1, pos: F[6], q: { Co: '3+' }, metals: M, bonds: { 'OB-K': 0, 'O1-K': 1 }, lp: { e1: 0, wb: 1 },
      text: '看起来像水取代了 CO₃²⁻，其实 Co–O 键从头到尾没有断，水里的 O 就是原来碳酸根的 O。所以反应比同类配合物的真正取代快得多：不必打断惰性的 Co(III)–配体键。在 ¹⁸O 标记的水中做实验，可以区分这两种情况。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: '碳酸根配合物' }, { id: 'TS1', x: 0.14, E: 0.66, type: 'TS', label: '质子化‡' }, { id: 'I1', x: 0.3, E: 0.5, type: 'I', label: '碳酸氢根' },
      { id: 'TS2', x: 0.52, E: 0.84, type: 'TS', label: 'C–O 断裂‡' }, { id: 'I2', x: 0.7, E: 0.42, type: 'I', label: 'Co–OH + CO₂' }, { id: 'TS3', x: 0.84, E: 0.46, type: 'TS', label: '质子化‡' }, { id: 'P', x: 1, E: 0.18, type: 'P', label: 'Co–OH₂ + CO₂' },
    ],
  },
  factors: [
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: '酸性', text: '碳酸根大部分变成碳酸氢根，反应快，放出 CO₂ 气泡。' },
        { label: '碱性', dE: { TS1: 0.14, I1: 0.24, TS2: 0.12, I2: 0.2, TS3: 0.2, P: 0.42 }, jump: 'co2-hydration', text: '没有质子可用，碳酸根配合物很稳定。反过来，配位的 OH⁻ 能与 CO₂ 加成，重新生成碳酸根配合物，这正是制备它的方法，也与碳酸酐酶中锌上的 OH⁻ 相似。' },
      ],
    },
    {
      id: 'lig', label: '离去的配体',
      options: [
        { label: 'CO₃²⁻', text: '断开的是配体内部的 C–O 键，Co–O 键保留。' },
        { label: 'Cl⁻', dE: { TS1: -0.02, TS2: 0.12 }, jump: 'aquation', text: 'Cl⁻ 内部没有别的键可断，只能断开 Co–Cl 键，慢得多，产物中水的 O 来自溶剂。' },
      ],
    },
    {
      id: 'bite', label: '碳酸根的配位方式',
      options: [
        { label: '单齿', text: '外面有两个 O 可以直接接受质子。' },
        { label: '双齿（[Co(NH₃)₄(CO₃)]⁺）', text: 'CO₃²⁻ 占两个位置，要先开环：一条 Co–O 键断开、水进入，变成单齿以后再按图中的方式放出 CO₂。开环这一步断开的是 Co–O 键。' },
      ],
    },
  ],
  caveats: [
    '“Co–O 键保留”是文献和教学中的通常结论；这里引用的动力学论文只读到题录，标记实验的原文没有找到（待核实）。',
    '第二步画成质子在分子内直接转移（四元环），也可能由溶剂水传递，或质子直接加到配位的 O 上（待核实）。',
    '水与配合物的 O 交换很慢，所以标记不会在实验中混掉。',
    'CO₂ 与羟基配合物的反应可逆，图中只画正方向。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
