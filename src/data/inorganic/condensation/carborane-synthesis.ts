import type { AtomDef, BondDef, LpDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { tet3, vadd, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * B10H12(SMe2)2 + HC≡CH → 1,2-C2B10H12 + 2 SMe2 + H2.
 * An icosahedron (edge 1.78 Å) without two adjacent corners is the arachno B10 basket; the six boron atoms around the opening are
 * B5–B6–B7–B8–B9–B10. The two carbon atoms take the two empty corners, so the boron positions can stay where they are.
 * B6 and B9 (±z) carry the sulfides; hydrogen bridges B7–B8 (+x) and B5–B10 (−x) are three-centre two-electron bonds.
 *
 * Cage edges: the icosahedron has 30 edges but only 13 skeletal electron pairs, so an edge is NOT a two-electron bond. EDGE is a
 * non-integer order (drawn as a full line, "these atoms are neighbours"); the cage atoms belong to the delocalised centre `cage`,
 * which exempts them from the two-centre formal-charge check. Electrons of the cage are counted with Wade's rules in the text.
 */
const EDGE = 0.98;
const A = 0.89;
const PHI = (1 + Math.sqrt(5)) / 2;
const v = (x: number, y: number, z: number): Vec3 => [x * A, y * A, z * A];
const B: Record<string, Vec3> = {
  B1: v(1, -PHI, 0), B2: v(0, -1, PHI), B3: v(-1, -PHI, 0), B4: v(0, -1, -PHI), B5: v(-PHI, 0, 1), B6: v(0, 1, PHI), B7: v(PHI, 0, 1), B8: v(PHI, 0, -1), B9: v(0, 1, -PHI), B10: v(-PHI, 0, -1),
};
const BS = Object.keys(B);
const near = (a: string, b: string) => Math.hypot(...vsub(B[a], B[b])) < 2 * A + 0.05;
const isBridge = (a: string, b: string) => (a === 'B7' && b === 'B8') || (a === 'B5' && b === 'B10');
const edges: [string, string][] = BS.flatMap((a, i) => BS.slice(i + 1).filter((b) => near(a, b)).map((b) => [a, b] as [string, string]));

/** SMe2 with S at p, bonded towards −d */
function sulfide(n: string, S: Vec3, d: Vec3, hint: Vec3): Pos {
  const t = tet3(d, hint);
  const p: Pos = { ['S' + n]: S };
  [1, 2].forEach((k) => {
    const C = vfrom(S, t[k], 1.8);
    p[`M${n}${k}`] = C;
    tet3(t[k], d).forEach((h, i) => (p[`M${n}${k}${'abc'[i]}`] = vfrom(C, h, 1.09)));
  });
  return p;
}
interface G {
  /** sulfide 1 on B6, sulfide 2 on B9: distance along the exo direction, or a free place */
  s1: number | Vec3; s2: number | Vec3;
  /** alkyne: half C–C distance, height and z of its middle; hx, hy: direction of C–H */
  cc: number; y: number; z: number; h: [number, number];
  /** H6, H9: 0 = above the opening (endo), 1 = pointing out of the cage */
  e6: number; e9: number;
  /** bridging hydrogens, positions for +x and −x (default: in the bridge) */
  hm?: [Vec3, Vec3];
}
const EXO: Vec3 = vnorm([0, 0.12, 1]);
const ENDO: Vec3 = vnorm([0, 1, 0.12]);
const flip = (p: Vec3): Vec3 => [p[0], p[1], -p[2]];
function frame(g: G): Pos {
  const p: Pos = { ...B };
  for (const b of BS) {
    if (b === 'B6' || b === 'B9') continue;
    p['H' + b.slice(1)] = vfrom(B[b], B[b], 1.19);
  }
  const hd = (e: number) => vadd(vmul(ENDO, 1 - e), vmul(vnorm(B.B6), e));
  p.H6 = vfrom(B.B6, hd(g.e6), 1.2);
  p.H9 = flip(vfrom(B.B6, hd(g.e9), 1.2));
  Object.assign(p, typeof g.s1 === 'number' ? sulfide('1', vfrom(B.B6, EXO, g.s1), EXO, [0, 1, 0]) : sulfide('1', g.s1, EXO, [0, 1, 0]));
  Object.assign(p, typeof g.s2 === 'number' ? sulfide('2', vfrom(B.B9, flip(EXO), g.s2), flip(EXO), [0, 1, 0]) : sulfide('2', g.s2, flip(EXO), [0, 1, 0]));
  p.C1 = [g.cc, g.y, g.z];
  p.C2 = [-g.cc, g.y, g.z];
  p.Hc1 = vfrom(p.C1, [g.h[0], g.h[1], 0], 1.08);
  p.Hc2 = vfrom(p.C2, [-g.h[0], g.h[1], 0], 1.08);
  [p.Hm1, p.Hm2] = g.hm ?? [[2.16, 0.98, 0], [-2.16, 0.98, 0]];
  return p;
}
const FAR1: Vec3 = [0, 2.6, 5.6];
const FAR2: Vec3 = [0, 2.6, -5.6];
const F: Pos[] = [
  frame({ s1: 1.92, s2: 1.92, cc: 0.6, y: 5.4, z: 0, h: [1, 0], e6: 0, e9: 0 }),
  frame({ s1: 2.6, s2: 1.92, cc: 0.6, y: 5.4, z: 0, h: [1, 0], e6: 0.25, e9: 0 }),
  frame({ s1: FAR1, s2: 1.92, cc: 0.6, y: 5.0, z: 0.2, h: [1, 0], e6: 0.9, e9: 0 }),
  frame({ s1: FAR1, s2: 1.92, cc: 0.61, y: 3.1, z: 0.9, h: [1, 0.12], e6: 1, e9: 0 }),
  frame({ s1: FAR1, s2: 1.92, cc: 0.63, y: 2.65, z: 0.8, h: [1, 0.25], e6: 1.05, e9: 0 }),
  frame({ s1: FAR1, s2: 2.7, cc: 0.67, y: 2.2, z: 0.35, h: [1, 0.5], e6: 1, e9: 0.45 }),
  frame({ s1: FAR1, s2: FAR2, cc: 0.74, y: 1.85, z: 0, h: [0.8, 0.8], e6: 1, e9: 1, hm: [[2.45, 0.85, 0], [-2.45, 0.85, 0]] }),
  frame({ s1: FAR1, s2: FAR2, cc: 0.79, y: 1.5, z: 0, h: [0.6, 1], e6: 1, e9: 1, hm: [[0.5, 2.95, 2.4], [-0.5, 2.95, 2.4]] }),
  frame({ s1: FAR1, s2: FAR2, cc: 0.815, y: 1.37, z: 0, h: [0.51, 0.86], e6: 1, e9: 1, hm: [[0.37, 4.9, 1.6], [-0.37, 4.9, 1.6]] }),
];
const ME = ['1', '2'].flatMap((n) => [1, 2].map((k) => `M${n}${k}`));
const atoms: AtomDef[] = [
  ...BS.map((id) => ({ id, el: 'B' })), ...BS.map((b) => ({ id: 'H' + b.slice(1), el: 'H' })), { id: 'Hm1', el: 'H' }, { id: 'Hm2', el: 'H' },
  { id: 'C1', el: 'C' }, { id: 'C2', el: 'C' }, { id: 'Hc1', el: 'H' }, { id: 'Hc2', el: 'H' }, { id: 'S1', el: 'S' }, { id: 'S2', el: 'S' },
  ...ME.flatMap((m) => [{ id: m, el: 'C' }, ...['a', 'b', 'c'].map((h) => ({ id: m + h, el: 'H' }))]),
];
/** neighbours of the carbon corners: both touch B6 and B9; C1 also B7, B8; C2 also B5, B10 */
const CB1: [string, string][] = [['C1', 'B6'], ['C2', 'B6']];
const CB2: [string, string][] = [['C1', 'B9'], ['C2', 'B9']];
const CB3: [string, string][] = [['C1', 'B7'], ['C1', 'B8'], ['C2', 'B5'], ['C2', 'B10']];
const CLOSE: [string, string][] = [['B7', 'B8'], ['B5', 'B10']];
const bonds: BondDef[] = [
  ...edges.filter(([a, b]) => !isBridge(a, b)).map(([a, b]) => ({ a, b, o: EDGE })), ...[...CLOSE, ...CB1, ...CB2, ...CB3].map(([a, b]) => ({ a, b, o: 0 })),
  ...BS.map((b) => ({ a: b, b: 'H' + b.slice(1), o: 1 })), { a: 'B7', b: 'Hm1', o: 0.5 }, { a: 'B8', b: 'Hm1', o: 0.5 }, { a: 'B5', b: 'Hm2', o: 0.5 }, { a: 'B10', b: 'Hm2', o: 0.5 }, { a: 'Hm1', b: 'Hm2', o: 0 },
  { a: 'C1', b: 'C2', o: 3 }, { a: 'C1', b: 'Hc1', o: 1 }, { a: 'C2', b: 'Hc2', o: 1 }, { a: 'B6', b: 'S1', o: 1, dative: 'S1' }, { a: 'B9', b: 'S2', o: 1, dative: 'S2' },
  ...ME.flatMap((m) => [{ a: 'S' + m[1], b: m, o: 1 }, ...['a', 'b', 'c'].map((h) => ({ a: m, b: m + h, o: 1 }))]),
];
const set = (l: [string, string][], o: number) => Object.fromEntries(l.map(([a, b]) => [`${a}-${b}`, o]));
const lps: LpDef[] = ['1', '2'].flatMap((n) => [
  { id: `s${n}`, atom: `S${n}`, opp: [n === '1' ? 'B6' : 'B9', `M${n}1`, `M${n}2`] }, { id: `d${n}`, atom: `S${n}`, toward: n === '1' ? 'B6' : 'B9', on: 0 },
]);
const piLobes = (to: string) => ['C1', 'C2'].map((at) => ({ at, toward: to, len: 1.15, w: 0.75, ph: 1 as const }));

const rx: Reaction = {
  id: 'carborane-synthesis',
  module: 'condensation',
  equation: 'B₁₀H₁₂(SMe₂)₂ + HC≡CH → 1,2-C₂B₁₀H₁₂ + 2SMe₂ + H₂',
  netCharge: 0,
  view: { target: [0, 1.5, 0], dir: [0.72, 0.5, 0.48], dist: 18 },
  atoms, bonds, lps,
  centers: { cage: [...BS, 'C1', 'C2'] },
  special: [{ kind: '3c2e', atoms: ['B7', 'Hm1', 'B8'] }, { kind: '3c2e', atoms: ['B5', 'Hm2', 'B10'] }],
  spectators: ME.flatMap((m) => [m, m + 'a', m + 'b', m + 'c']),
  simplified: '笼的棱只表示相邻的原子，不是两电子键：二十面体有 30 条棱，成键的骨架电子只有 13 对，离域在整个笼上。骨架按理想的二十面体画，B 原子的位置固定不动。',
  orbitals: [
    { id: 'pi', lobes: [...piLobes('B6'), ...['C1', 'C2'].map((at) => ({ at, away: 'B6', len: 0.95, w: 0.65, ph: -1 as const })), { at: 'B6', dir: [0, 0.95, -0.3], len: 1.25, w: 0.85, ph: 1 }, { at: 'B6', dir: [0, -0.95, 0.3], len: 0.7, w: 0.5, ph: -1 }] },
    { id: 'pi2', lobes: [...piLobes('B9'), ...['C1', 'C2'].map((at) => ({ at, away: 'B9', len: 0.95, w: 0.65, ph: -1 as const })), { at: 'B9', dir: [0, 0.8, 0.6], len: 1.25, w: 0.85, ph: 1 }, { at: 'B9', dir: [0, -0.8, -0.6], len: 0.7, w: 0.5, ph: -1 }] },
  ],
  arrows: [
    { id: 'l1', from: { bond: ['B6', 'S1'] }, to: { atom: 'S1' }, side: [0, 1, 0] }, { id: 'a1', from: { bond: ['C1', 'C2'] }, to: { atom: 'B6' }, side: [1, 0, 0] },
    { id: 'l2', from: { bond: ['B9', 'S2'] }, to: { atom: 'S2' }, side: [0, 1, 0] }, { id: 'a2', from: { bond: ['C1', 'C2'] }, to: { atom: 'B9' }, side: [1, 0, 0] },
    { id: 'h1', from: { bond: ['B7', 'Hm1'] }, to: { atom: 'Hm2' }, side: [0, 1, 0] }, { id: 'h2', from: { bond: ['B5', 'Hm2'] }, to: { bond: ['B5', 'B10'] }, side: [-1, 0, 0] },
  ],
  keyframes: [
    {
      title: '反应物：B₁₀H₁₂(SMe₂)₂ 与乙炔', ep: 0, pos: F[0], arrows: ['l1'],
      text: '十硼烷 B₁₀H₁₄ 先与二甲硫醚反应，放出 H₂，得到这个化合物。十个 B 排成一只敞口的“船”，相当于二十面体少了两个相邻的顶点（arachno 型）。紫色的是 B–H–B 三中心二电子键。',
    },
    { title: '过渡态 1：第一个 SMe₂ 离开', ts: true, ep: 0.12, pos: F[1], arrows: ['l1'], bonds: { 'B6-S1': 0.5 }, lp: { d1: 0.5 }, text: 'S 带着自己的孤对电子离开，船头的 B 空出一个轨道。' },
    {
      title: '船头的 B 有了空轨道', ep: 0.25, pos: F[2], arrows: ['a1'], orbs: ['pi'], bonds: { 'B6-S1': 0 }, lp: { d1: 1 },
      text: 'B 是缺电子的，马上去找新的电子对。乙炔的 π 键正好可以提供。', orb: '乙炔的 π 轨道（HOMO）与 B 的空轨道（LUMO）同相重叠。两个 C 的瓣同号，可以同时与 B 成键。',
    },
    {
      title: '过渡态 2：乙炔配位', ts: true, ep: 0.36, pos: F[3], arrows: ['a1'], orbs: ['pi'], bonds: { ...set(CB1, 0.25), 'C1-C2': 2.75 },
      text: '乙炔从敞口上方靠近。', orb: 'π 电子流向 B 的空轨道。',
    },
    {
      title: '乙炔用 π 键连到 B 上', ep: 0.48, pos: F[4], arrows: ['l2', 'a2'], orbs: ['pi2'], bonds: { ...set(CB1, 0.5), 'C1-C2': 2.5 },
      text: '一对 π 电子由两个 C 和一个 B 共用。乙炔正好悬在敞口上方，C–C 与缺少的那条棱平行。', orb: '乙炔的另一对 π 电子，可以在第二个 SMe₂ 离开时给船尾的 B。',
    },
    {
      title: '过渡态 3：第二个 SMe₂ 离开，C₂ 嵌入', ts: true, ep: 0.6, pos: F[5], arrows: ['l2', 'a2'], orbs: ['pi2'], bonds: { ...set(CB1, 0.75), ...set(CB2, 0.5), ...set(CB3, 0.2), 'C1-C2': 2, 'B9-S2': 0.5 }, lp: { d2: 0.5 },
      text: '两个 C 落进敞口，同时与船头、船尾的 B 成键。', orb: 'π 电子流进第二个 B 的空轨道。',
    },
    {
      title: '骨架基本合拢，还多两个 H', ep: 0.74, pos: F[6], arrows: ['h1', 'h2'], bonds: { ...set(CB1, EDGE), ...set(CB2, EDGE), ...set(CB3, 0.5), 'C1-C2': 1.5, 'B9-S2': 0 }, lp: { d2: 1 },
      text: '写成 C₂B₁₀H₁₄。按 Wade 规则数，骨架电子有 14 对，比闭合的二十面体需要的 13 对多一对，所以还合不严。两个桥氢带走一对电子，就能闭合。',
    },
    {
      title: '过渡态 4：放出 H₂', ts: true, ep: 0.86, pos: F[7], arrows: ['h1', 'h2'], bonds: { ...set(CB3, 0.75), ...set(CLOSE, 0.5), 'C1-C2': 1.25, 'B7-Hm1': 0.2, 'B8-Hm1': 0.2, 'B5-Hm2': 0.2, 'B10-Hm2': 0.2, 'Hm1-Hm2': 0.5 },
      text: '两个桥氢离开笼，结合成 H₂。它们沿什么路线相遇并不清楚，图中只是示意。',
    },
    {
      title: '产物：邻碳硼烷 1,2-C₂B₁₀H₁₂', ep: 1, pos: F[8], bonds: { ...set(CB3, EDGE), ...set(CLOSE, EDGE), 'C1-C2': EDGE, 'B7-Hm1': 0, 'B8-Hm1': 0, 'B5-Hm2': 0, 'B10-Hm2': 0, 'Hm1-Hm2': 1 },
      text: '12 个顶点的闭合二十面体（closo 型），骨架电子 26 个，即 13 对（n + 1，n = 12）。CH 比 BH 多一个电子，两个 CH 代替两个 BH⁻，所以它与 B₁₂H₁₂²⁻ 等电子，却不带电。两个 C 相邻，因为它们来自同一个乙炔分子。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: 'B₁₀H₁₂L₂ + C₂H₂' }, { id: 'TS1', x: 0.12, E: 0.84, type: 'TS', label: '失去 L‡' }, { id: 'I1', x: 0.25, E: 0.76, type: 'I', label: 'B₁₀H₁₂L' },
      { id: 'TS2', x: 0.36, E: 0.88, type: 'TS', label: '配位‡' }, { id: 'I2', x: 0.48, E: 0.68, type: 'I', label: 'π 配合物' }, { id: 'TS3', x: 0.6, E: 0.82, type: 'TS', label: '嵌入‡' },
      { id: 'I3', x: 0.74, E: 0.42, type: 'I', label: 'C₂B₁₀H₁₄' }, { id: 'TS4', x: 0.86, E: 0.56, type: 'TS', label: '放 H₂‡' }, { id: 'P', x: 1, E: 0.06, type: 'P', label: '碳硼烷 + H₂' },
    ],
  },
  factors: [
    {
      id: 'l', label: '配体 L',
      options: [
        { label: 'SMe₂', text: '与 B 结合不太强，加热就能离开，让出位置给乙炔。' },
        { label: 'CH₃CN', dE: { TS1: 0.01, R: 0.01 }, text: '早期的合成也用乙腈，作用相同：先把十硼烷变成敞口更大的 B₁₀H₁₂L₂，再被乙炔取代。' },
        { label: 'PPh₃', dE: { R: -0.2 }, text: '膦与 B 结合强，不容易离开，反应物太稳定，难以继续反应。' },
      ],
    },
    {
      id: 'r', label: '炔烃',
      options: [
        { label: 'HC≡CH', text: '得到 C 上只连 H 的邻碳硼烷。' },
        { label: 'RC≡CH', dE: { TS2: 0.03, TS3: 0.03 }, text: '端炔也能反应，R 留在笼的 C 上，这是制备取代碳硼烷的常用方法。体积大的 R 使炔烃较难靠近。' },
      ],
    },
    {
      id: 't', label: '继续加热',
      options: [
        { label: '不再加热', text: '产物是 1,2-异构体（邻位），两个 C 相邻。' },
        { label: '约 450 °C 以上', text: '笼的骨架重排，两个 C 分开，先变成更稳定的 1,7-异构体（间位）；温度更高时，再变成 1,12-异构体（对位）。两个 C 比 B 带更多的电子，离得远更稳定。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：乙炔怎样嵌入、B 骨架是否重排、H₂ 什么时候放出，没有定论。图中按“先失去一个 SMe₂，乙炔再从敞口嵌入”画出，B 原子不动，是最简单的一种可能（待核实）。',
    '图中的中间体没有直接观察到，它们的形状是示意。',
    '骨架按理想二十面体计算：B–B 1.78 Å，C–C 约 1.63 Å。真实的 B₁₀H₁₂(SMe₂)₂ 敞口更大一些。能量图为定性示意。',
  ],
};
export default rx;
