import type { AtomDef, BondDef, LinkDef, MetalState, OrbitalDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, coneDir, vadd, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { halSpec, hal3, type Pos } from '../helpers.ts';

/*
 * [Cr(CO)3(η6-C6H5Cl)] + CH3O− → [Cr(CO)3(η6-C6H5OCH3)] + Cl−. Ring centroid at the origin, ring in the xz plane, C1 (bearing Cl) at +x,
 * Cr below (−y), the nucleophile comes from above (+y, the exo face).
 * Intermediate: C2–C6 stay in the plane (η5-cyclohexadienyl anion), C1 is folded 38° away from Cr; OCH3 is exo, Cl endo.
 * Electron count: Cr(0) d6 + 3 CO 6 + arene 6 = 18; with the cyclohexadienyl anion again 6 = 18.
 * Lengths (Å): Cr–centroid 1.72, ring C–C 1.41, Cr–CO 1.84, C–O(CO) 1.15, C–Cl 1.74 (sp2) / 1.84 (sp3), C–OCH3 1.36 / 1.43.
 */
const RC = 1.41;
const N6 = [1, 2, 3, 4, 5, 6];
const COS = ['A', 'B', 'D'];
const rad = (az: number, y = 0): Vec3 => [Math.cos(az * D2R), y, Math.sin(az * D2R)];
/** Cr(CO)3 below the ring, moved by dx along x, staggered so that Cl can leave between two CO */
function tripod(dx: number, h = 1.72): Pos {
  const M: Vec3 = [dx, -h, 0];
  const o: Pos = { Cr: M };
  COS.forEach((k, i) => {
    const d = vadd(vmul(rad(120 * i + 60), Math.sin(54 * D2R)), [0, -Math.cos(54 * D2R), 0]);
    o['C' + k] = vfrom(M, d, 1.84);
    o['O' + k] = vfrom(M, d, 2.99);
  });
  return o;
}
/** ring with C1 lifted by fold° about the line C2…C6 (s = C1–C2 length) */
function ring(fold: number, s: number): Pos {
  const o: Pos = {};
  N6.slice(1).forEach((k) => {
    o['C' + k] = vmul(rad(60 * (k - 1)), RC);
    o['H' + k] = vmul(rad(60 * (k - 1)), RC + 1.08);
  });
  const p = Math.sqrt(s * s - (RC * Math.sin(60 * D2R)) ** 2);
  o.C1 = [RC / 2 + p * Math.cos(fold * D2R), p * Math.sin(fold * D2R), 0];
  return o;
}
/** methoxy group: O at `Q`, methyl carbon along m, hydrogens pointing away from the O */
function ome(Q: Vec3, m: Vec3, r: number, roll = 0): Pos {
  const C = vfrom(Q, m, r);
  return { O: Q, Cm: C, ...Object.fromEntries([0, 1, 2].map((i) => [`M${i + 1}`, vfrom(C, coneDir(vsub(C, Q), [0, 1, 0], 70, 120 * i + roll), 1.09)])) };
}
const f0 = ring(0, RC), fT1 = ring(14, 1.44), fI = ring(38, 1.51), fT2 = ring(20, 1.46);
const on = (r: Pos, d: Vec3, l: number): Vec3 => vfrom(r.C1, d, l);
const I_O: Vec3 = vnorm([-0.05, 1, 0]);
const I_CL: Vec3 = vnorm([0.958, -0.288, 0]);
const F: Pos[] = [
  { ...tripod(0), ...f0, Cl: on(f0, [1, 0, 0], 1.74), ...ome([2.1, 3.0, 0.5], [0.35, 0.8, 0.5], 1.38) },
  { ...tripod(-0.05), ...fT1, Cl: on(fT1, [0.98, -0.12, 0], 1.77), ...ome(on(fT1, [0.12, 1, 0], 2.05), [0.45, 0.6, 0.66], 1.39) },
  { ...tripod(-0.15), ...fI, Cl: on(fI, I_CL, 1.84), ...ome(on(fI, I_O, 1.42), [0.5, 0.4, 0.77], 1.41) },
  { ...tripod(-0.07), ...fT2, Cl: on(fT2, [0.82, -0.57, 0], 2.35), ...ome(on(fT2, [0.62, 0.78, 0], 1.39), [0.5, 0.2, 0.84], 1.42) },
  { ...tripod(0), ...f0, Cl: [5.0, -2.5, 0.4], ...ome(on(f0, [1, 0, 0], 1.36), [Math.cos(63 * D2R), 0, Math.sin(63 * D2R)], 1.42) },
];

const atoms: AtomDef[] = [
  { id: 'Cr', el: 'Cr' }, ...N6.map((k) => ({ id: 'C' + k, el: 'C', ...(k === 1 ? {} : { lab: '' }) })), ...N6.slice(1).map((k) => ({ id: 'H' + k, el: 'H', lab: '' })), { id: 'Cl', el: 'Cl' }, { id: 'O', el: 'O' }, { id: 'Cm', el: 'C' }, ...[1, 2, 3].map((i) => ({ id: 'M' + i, el: 'H', lab: '' })),
  ...COS.flatMap((k) => [{ id: 'C' + k, el: 'C', lab: 'C' }, { id: 'O' + k, el: 'O', lab: 'O' }]),
];
const rb = (k: number) => `C${k}-C${(k % 6) + 1}`;
const bonds: BondDef[] = [
  ...N6.map((k) => ({ a: 'C' + k, b: 'C' + ((k % 6) + 1), o: 1.5, ref: '@ar' })), ...N6.slice(1).map((k) => ({ a: 'C' + k, b: 'H' + k, o: 1 })), { a: 'C1', b: 'Cl', o: 1 }, { a: 'C1', b: 'O', o: 0 }, { a: 'O', b: 'Cm', o: 1 },
  ...[1, 2, 3].map((i) => ({ a: 'Cm', b: 'M' + i, o: 1 })), ...COS.flatMap((k) => [{ a: 'Cr', b: 'C' + k, o: 1, dative: 'C' + k }, { a: 'C' + k, b: 'O' + k, o: 3 }]),
];
const links: LinkDef[] = [{ id: 'e6', kind: 'eta', metal: 'Cr', atoms: N6.map((k) => 'C' + k), pairs: 3 }, { id: 'e5', kind: 'eta', metal: 'Cr', atoms: N6.slice(1).map((k) => 'C' + k), pairs: 3, on: 0 }];
const cr: MetalState = { ox: 0, d: 6, ve: 18, unpaired: 0 };
const co = Object.fromEntries(COS.flatMap((k) => [['C' + k, '−'], ['O' + k, '+']]));
const UP: Vec3 = [0, 1, 0], DN: Vec3 = [0, -1, 0];
// ring part of the LUMO: benzene π* with its largest coefficients on C1 and C4
const PIS: [number, 1 | -1, number][] = [[1, 1, 1.15], [2, -1, 0.8], [3, -1, 0.8], [4, 1, 1.1], [5, -1, 0.8], [6, -1, 0.8]];
const orbitals: OrbitalDef[] = [
  {
    id: 'lumo', lobes: [
      { at: 'O', toward: 'C1', len: 1.3, w: 0.85, ph: 1 },
      ...PIS.flatMap(([k, ph, l]) => [{ at: 'C' + k, dir: UP, len: l, w: 0.55 * l, ph }, { at: 'C' + k, dir: DN, len: l * 0.8, w: 0.45 * l, ph: -ph as 1 | -1 }]),
    ],
  },
  {
    // C–Cl σ* with the dienyl orbital next to it (C2 and C6 in phase with the lobe on C1)
    id: 'out', nodes: [{ between: ['C1', 'Cl'], r: 0.7 }],
    lobes: [
      ...(['C2', 'C6'] as const).flatMap((a) => [{ at: a, dir: UP, len: 1.05, w: 0.6, ph: 1 as const }, { at: a, dir: DN, len: 0.8, w: 0.5, ph: -1 as const }]),
      { at: 'C1', away: 'Cl', len: 1.0, w: 0.65, ph: 1 }, { at: 'C1', toward: 'Cl', len: 0.6, w: 0.45, ph: -1 }, { at: 'Cl', toward: 'C1', len: 0.65, w: 0.5, ph: 1 }, { at: 'Cl', away: 'C1', len: 1.0, w: 0.65, ph: -1 },
    ],
  },
];

const rx: Reaction = {
  id: 'arene-nucleophile',
  module: 'organometallic-steps',
  equation: '[Cr(CO)₃(η⁶-C₆H₅Cl)] + CH₃O⁻ → [Cr(CO)₃(η⁶-C₆H₅OCH₃)] + Cl⁻',
  netCharge: -1,
  view: { target: [1.1, 0.4, 0], dir: [0.22, 0.24, 0.95], dist: 15 },
  atoms, bonds, links, orbitals,
  centers: { ar: N6.map((k) => 'C' + k), dn: N6.slice(1).map((k) => 'C' + k) },
  lps: [
    { id: 'o1', atom: 'O', toward: 'C1' }, { id: 'o2', atom: 'O', tet: ['C1', 'Cm'], k: 0 }, { id: 'o3', atom: 'O', tet: ['C1', 'Cm'], k: 1 }, ...hal3('k', 'C1').map((l) => ({ ...l, atom: 'Cl' })), { id: 'x', atom: 'Cl', toward: 'C1', on: 0 },
    ...COS.map((k) => ({ id: 'l' + k, atom: 'O' + k, away: 'C' + k })),
  ],
  spectators: COS.flatMap((k) => ['C' + k, 'O' + k]),
  arrows: [
    { id: 'a1', from: { lp: 'o1' }, to: { atom: 'C1' }, side: [1, 0, 0], bend: 0.5 },
    { id: 'a2', from: { bond: ['C1', 'C2'] }, to: { atom: 'C2' }, side: [0, -1, 0.6], bend: 1.1 },
    { id: 'l1', from: { bond: ['C2', 'C3'] }, to: { bond: ['C1', 'C2'] }, side: [0, 1, 0.3], bend: 0.9 },
    { id: 'l2', from: { bond: ['C1', 'Cl'] }, to: { atom: 'Cl' }, side: [0.3, -1, 0], bend: 0.9 },
  ],
  keyframes: [
    {
      title: '反应物：甲氧基负离子从金属的背面靠近', ep: 0, pos: F[0], q: { ...co, O: '−' }, metals: { Cr: cr }, arrows: ['a1', 'a2'], orbs: ['lumo'],
      text: '普通的氯苯几乎不与 CH₃O⁻ 反应。配位以后，Cr(CO)₃ 从环上拉走电子，环就变得能接受亲核试剂。Cr 占着环的下面，所以 CH₃O⁻ 只能从上面（外侧，exo）靠近。',
      orb: 'O 的孤对电子与环的空 π* 轨道同相重叠。C1 上的瓣很大，又连着吸电子的 Cl。Cr(CO)₃ 使这个 π* 能量降低，重叠才变得有效。',
    },
    {
      title: '过渡态 1：C–O 键形成', ts: true, ep: 0.26, pos: F[1], q: { ...co, O: 'δ−', '@dn': 'δ−' }, link: { e6: 0.6, e5: 0.4 }, arrows: ['a1', 'a2'], orbs: ['lumo'],
      bonds: { 'C1-O': 0.5, [rb(1)]: 1.25, [rb(6)]: 1.25 }, lp: { o1: 0.5 },
      text: 'C1 开始向上翘，离开环平面，也离开 Cr。芳香性逐渐失去。',
      orb: 'O 的电子流入环的 π*，负电荷分散到环和 Cr(CO)₃ 上。',
    },
    {
      title: '中间体：η⁵-环己二烯基配合物', ep: 0.52, pos: F[2], q: { ...co, '@dn': '−' }, metals: { Cr: cr }, link: { e6: 0, e5: 1 }, arrows: ['l1', 'l2'], orbs: ['out'],
      bonds: { 'C1-O': 1, [rb(1)]: 1, [rb(6)]: 1 }, lp: { o1: 0 },
      text: 'C1 变成 sp³ 碳，翘出平面；其余五个碳仍在一个平面内，像一片叶子扣在 Cr 上。它相当于 SNAr 中的 Meisenheimer 络合物。五个碳上有 6 个 π 电子，都给 Cr，Cr 还是 0 价、18 电子。OCH₃ 在外侧，Cl 被挤向金属一侧。',
      orb: '五个碳上的 π 电子可以推入 C–Cl 的 σ*，帮助 Cl⁻ 离去。负电荷经 Cr 反馈给三个 CO，中间体因此比没有金属时稳定得多。',
    },
    {
      title: '过渡态 2：Cl⁻ 离去', ts: true, ep: 0.76, pos: F[3], q: { ...co, Cl: 'δ−', '@dn': 'δ−' }, link: { e6: 0.5, e5: 0.5 }, arrows: ['l1', 'l2'],
      bonds: { 'C1-Cl': 0.5, [rb(1)]: 1.25, [rb(6)]: 1.25 }, lp: { x: 0.5 },
      text: 'C–Cl 键带着一对电子断开，C1 落回环平面，芳香性恢复。',
    },
    {
      title: '产物：苯甲醚配合物', ep: 1, pos: F[4], q: { ...co, Cl: '−' }, metals: { Cr: cr }, link: { e6: 1, e5: 0 }, bonds: { 'C1-Cl': 0, [rb(1)]: 1.5, [rb(6)]: 1.5 }, lp: { x: 1 },
      lpSpec: { ...halSpec('k', 'C1') },
      text: '六个碳又都与 Cr 结合。用碘等温和的氧化剂处理，Cr 就松开，得到游离的苯甲醚。金属只是暂时借给苯环吸电子的能力，不留在产物里。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.4, type: 'R', label: 'ArCl 配合物' }, { id: 'TS1', x: 0.26, E: 0.78, type: 'TS', label: '加成‡' }, { id: 'I', x: 0.52, E: 0.52, type: 'I', label: 'η⁵-中间体' },
      { id: 'TS2', x: 0.76, E: 0.7, type: 'TS', label: '离去‡' }, { id: 'P', x: 1, E: 0.12, type: 'P', label: 'ArOMe 配合物' },
    ],
  },
  factors: [
    {
      id: 'm', label: '环上有没有金属',
      options: [
        { label: '有 Cr(CO)₃', text: '三个 CO 是强的 π 受体，Cr 因此很缺电子，再从苯环拉走电子。效果大致相当于在苯环上接一个强吸电子基，温和条件下就能取代。' },
        { label: '没有（游离氯苯）', dE: { TS1: 0.16, I: 0.24, TS2: 0.14 }, jump: 'organic/snar', text: '没有东西稳定负电荷，这条路走不通。普通的 SNAr 要在邻、对位装上硝基，请看对应条目。' },
      ],
    },
    {
      id: 'f', label: '从哪一面进攻',
      options: [
        { label: '外侧（exo）', text: '这一面没有遮挡。环上如果有取代基，也按这个规则预测立体化学：亲核试剂总在金属的对面。' },
        { label: '金属一侧（endo）', dE: { TS1: 0.18 }, text: '要从 Cr(CO)₃ 与环之间挤进去，位阻很大。只有亲核试剂先与金属结合时，才可能从这一侧加上去。' },
      ],
    },
    {
      id: 'x', label: '离去基团',
      options: [
        { label: 'Cl', text: '加成是较慢的一步，之后 Cl⁻ 较快离去。' },
        { label: 'F', dE: { TS1: -0.08, I: -0.06, TS2: -0.03 }, text: 'F 的电负性更大，C1 更缺电子，加成更快。C–F 键虽强，却不在最慢的一步断开，所以氟苯配合物反应更快，与普通 SNAr 的规律相同。' },
        { label: 'H', dE: { TS2: 0.3, P: 0.3 }, text: 'H⁻ 是很差的离去基团，反应停在 η⁵-中间体。再加碘等氧化剂，才能去掉 H 和金属，得到取代的苯。' },
      ],
    },
    {
      id: 'p', label: '进攻环上哪个碳',
      options: [
        { label: '连 Cl 的碳（ipso）', text: '加成以后，Cl⁻ 可以离去，反应不能回头，最后都汇集到这条路上。' },
        { label: '间位或邻位', dE: { TS2: 0.3, P: 0.3 }, text: '用碳负离子做实验，发现亲核试剂往往先加到带 H 的碳上。但这一步可逆，加上去的试剂没有好的离去基团可以换走，只能退回来，再去进攻连 Cl 的碳。' },
      ],
    },
  ],
  caveats: [
    '绿色的线表示 η⁶ 或 η⁵ 配位，细线连到参与成键的每个碳。中间体的负电荷标在五个碳的中心，实际上有相当一部分分散到 Cr 和三个 CO 上。CO 中 C 标“−”、O 标“+”是 Lewis 结构的形式电荷。',
    '哪一步最慢取决于亲核试剂、离去基团和溶剂；图中把加成画成较慢的一步，没有对照这个反应的动力学数据（待核实）。',
    'Cl 从朝向金属的一侧离去，是由外侧进攻直接推出的；离去时环的具体变形没有对照计算结果（待核实）。',
    '三个 CO 相对于环的朝向取一种情形，它们可以绕轴转动。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
