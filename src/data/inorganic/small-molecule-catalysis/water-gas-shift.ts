import type { AtomDef, BondDef, CycleDef, Keyframe, LpDef, LpMode, MetalState, ProfilePoint, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, vadd, vfrom, vlen, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * CO + H2O → CO2 + H2 with [Fe(CO)5] / OH−, one full turn:
 *   1 OH− adds to a carbonyl   2 H goes to Fe, CO2 leaves   3 water protonates [HFe(CO)4]−   4 H2 leaves   5 CO binds
 *   default: step 3 puts the proton on Fe (dihydride H2Fe(CO)4), step 4 is a reductive elimination
 *   variant 'direct': step 3 puts the proton on the hydride (η²-H2 complex), step 4 is the loss of H2
 * Steps 1 and 2 are those of organometallic-steps/hieber-base.ts (concerted version); the details are told there.
 * Fe at the origin; C1 on +x, C2 on −x, C3 on −y, C4/C5 in front and behind; everything that reacts lies in the xy plane.
 * Ionic counting: CO, H−, COOH− and H2 each give one pair.
 * Lengths (Å): Fe–C 1.79–1.81, Fe–H 1.55, H–H 0.74 (0.84 bound), C=O 1.22, O–H 0.97.
 */
const O: Vec3 = [0, 0, 0];
const Y: Vec3 = [0, 1, 0];
const MY: Vec3 = [0, -1, 0];
const X: Vec3 = [1, 0, 0];
const xy = (t: number): Vec3 => [Math.cos(t * D2R), Math.sin(t * D2R), 0];
function tri(A: Vec3, ra: number, B: Vec3, rb: number): Vec3 {
  const d = vlen(vsub(B, A));
  const u = vnorm(vsub(B, A));
  const x = (d * d + ra * ra - rb * rb) / (2 * d);
  return vadd(vadd(A, vmul(u, x)), vmul([-u[1], u[0], 0], Math.sqrt(Math.max(0, ra * ra - x * x))));
}
/** a carbonyl (k) bound to Fe along d */
const co = (k: number, d: Vec3, r = 1.8): Pos => ({ [`C${k}`]: vfrom(O, d, r), [`O${k}`]: vfrom(O, d, r + 1.15) });
/** a free CO: carbon at c, oxygen along d */
const free = (k: number, c: Vec3, d: Vec3): Pos => ({ [`C${k}`]: c, [`O${k}`]: vfrom(c, d, 1.13) });
/** axial C2 on −x, the other three at eq° from +x; w = azimuth of C4/C5 from +y (60 trigonal, 90 octahedral) */
const shell = (eq: number, w = 60): Pos => ({
  Fe: O, ...co(2, [-1, 0, 0]),
  ...[180, w, -w].reduce<Pos>((p, az, i) => ({ ...p, ...co(i + 3, [Math.cos(eq * D2R), Math.sin(eq * D2R) * Math.cos(az * D2R), Math.sin(eq * D2R) * Math.sin(az * D2R)]) }), {}),
});
const cooh = (c: Vec3, o1: [number, number], oh: [number, number]): Pos => ({ C1: c, O1: vfrom(c, xy(o1[0]), o1[1]), Oh: vfrom(c, xy(oh[0]), oh[1]) });
const h = (o: Vec3, a: number, r = 0.97): Vec3 => vfrom(o, xy(a), r);
/** water: O at o, transferred H (Hw) and spare H (Hx) */
const wat = (o: Vec3, a: number, b: number, r = 0.97): Pos => ({ Ow: o, Hw: h(o, a, r), Hx: h(o, b) });
const R0 = cooh([1.81, 0, 0], [0, 1.15], [72, 3.0]);
const T1 = cooh([1.86, 0, 0], [-28, 1.17], [70, 1.98]);
const I1 = cooh([1.98, 0, 0], [-58, 1.22], [62, 1.38]);
const T2 = cooh([2.26, -0.12, 0], [-68, 1.19], [74, 1.27]);
const CO2: Pos = { C1: [4.7, -1.1, 0], O1: [4.95, -2.23, 0], Oh: [4.45, 0.03, 0] };
const CO2f: Pos = { C1: [5.5, -2.1, 0], O1: [6.0, -3.13, 0], Oh: [5.0, -1.07, 0] };
const CO2g: Pos = { C1: [5.6, -3.2, 0], O1: [6.1, -4.23, 0], Oh: [5.1, -2.17, 0] };
const W0 = wat([-3.1, 3.7, 0], -40, 70);
const G6 = free(6, [5.6, 4.0, 0], xy(40));
const H1: Vec3 = [1.55, 0, 0];

const first: Pos[] = [
  { ...shell(90), ...R0, Hh: h(R0.Oh, 100), ...W0, ...G6 },
  { ...shell(90), ...T1, Hh: h(T1.Oh, 118), ...W0, ...G6 },
  { ...shell(90), ...I1, Hh: h(I1.Oh, 137), ...W0, ...G6 },
  { ...shell(88), ...T2, Hh: tri(O, 1.72, T2.Oh, 1.35), ...W0, ...G6 },
];
const pair = (a: number, b: number, r: number): Pos => ({ Hh: vmul(xy(a), r), Hw: vmul(xy(b), r) });
/** Fe(CO)4 with C2 and C3 at the given angles in the plane, C4 and C5 leaning by t towards 45° */
const four = (a2: number, a3: number, t: number): Pos => ({ Fe: O, ...co(2, xy(a2)), ...co(3, xy(a3)), ...co(4, vadd([0, 0, 1], vmul(xy(45), t))), ...co(5, vadd([0, 0, -1], vmul(xy(45), t))) });
const F: Pos[] = [
  ...first,
  { ...shell(83), ...CO2, Hh: H1, ...wat([0.5, 3.75, 0], 262, 10), ...G6 },
  { ...shell(86, 76), ...CO2f, Hh: H1, Ow: [0.35, 3.0, 0], Hw: [0.12, 1.74, 0], Hx: h([0.35, 3.0, 0], 20), ...G6 },
  { ...four(180, 270, 0.16), ...CO2f, ...pair(3, 87, 1.55), Ow: [-2.3, 4.0, 0], Hx: h([-2.3, 4.0, 0], 60), ...G6 },
  { ...four(180, 270, 0.1), ...CO2f, ...pair(27, 63, 1.62), Ow: [-2.5, 4.1, 0], Hx: h([-2.5, 4.1, 0], 60), ...G6 },
  { ...four(170, 280, 0.12), ...CO2f, Hh: [2.0, 4.2, 0], Hw: [1.5, 4.75, 0], Ow: [-2.7, 4.2, 0], Hx: h([-2.7, 4.2, 0], 60), ...G6 },
  { ...four(168, 282, 0.04), ...CO2f, Hh: [1.4, 4.6, 0], Hw: [0.9, 5.15, 0], Ow: [-2.7, 4.2, 0], Hx: h([-2.7, 4.2, 0], 60), ...co(6, xy(45), 2.6) },
  { ...four(165, 285, 0), ...CO2f, Hh: [1.1, 4.8, 0], Hw: [0.6, 5.35, 0], Ow: [-2.7, 4.2, 0], Hx: h([-2.7, 4.2, 0], 60), ...co(6, xy(45), 1.8) },
];
const OW: Pos = { Ow: [0.2, 4.6, 0], Hx: h([0.2, 4.6, 0], 60) };
const D: Pos[] = [
  ...first,
  { ...shell(83), ...CO2, Hh: H1, ...wat([2.9, 2.75, 0], 238, 350), ...G6 },
  { ...shell(86), ...CO2f, Hh: [1.6, -0.1, 0], Hw: [1.93, 0.82, 0], Ow: [2.55, 1.98, 0], Hx: h([2.55, 1.98, 0], 5), ...G6 },
  { ...shell(90), ...CO2f, Hh: [1.6, -0.42, 0], Hw: [1.6, 0.42, 0], Ow: [2.0, 4.0, 0], Hx: h([2.0, 4.0, 0], 60), ...G6 },
  { ...shell(90), ...CO2f, Hh: [2.3, -0.39, 0], Hw: [2.3, 0.39, 0], Ow: [1.2, 4.4, 0], Hx: h([1.2, 4.4, 0], 60), ...G6 },
  { ...shell(92), ...CO2g, Hh: [2.5, -3.3, 0], Hw: [2.95, -2.7, 0], ...OW, ...free(6, [4.8, 2.4, 0], xy(30)) },
  { ...shell(91), ...CO2g, Hh: [2.3, -3.9, 0], Hw: [2.75, -3.3, 0], ...OW, ...co(6, X, 2.6) },
  { ...shell(90), ...CO2g, Hh: [2.2, -4.1, 0], Hw: [2.65, -3.5, 0], ...OW, ...co(6, X, 1.81) },
];

const N = [1, 2, 3, 4, 5, 6];
const atoms: AtomDef[] = [
  { id: 'Fe', el: 'Fe' }, ...N.flatMap((k) => [{ id: `C${k}`, el: 'C' }, { id: `O${k}`, el: 'O' }]), { id: 'Oh', el: 'O' }, { id: 'Hh', el: 'H' }, { id: 'Ow', el: 'O' }, { id: 'Hw', el: 'H' }, { id: 'Hx', el: 'H' },
];
const bonds: BondDef[] = [
  ...N.flatMap((k) => [{ a: 'Fe', b: `C${k}`, o: k < 6 ? 1 : 0, dative: `C${k}` }, { a: `C${k}`, b: `O${k}`, o: 3 }]),
  { a: 'C1', b: 'Oh', o: 0 }, { a: 'Oh', b: 'Hh', o: 1 }, { a: 'Fe', b: 'Hh', o: 0, dative: 'Hh' }, { a: 'Fe', b: 'Hw', o: 0, dative: 'Hw' }, { a: 'Hh', b: 'Hw', o: 0 }, { a: 'Ow', b: 'Hw', o: 1 }, { a: 'Ow', b: 'Hx', o: 1 },
];
const lps: LpDef[] = [
  ...N.map((k) => ({ id: `o${k}`, atom: `O${k}`, away: `C${k}` }) as LpDef), { id: 'n1', atom: 'O1', away: 'C1', ang: 60, az: 180, hint: Y, on: 0 },
  { id: 'h1', atom: 'Oh', toward: 'C1' }, { id: 'h2', atom: 'Oh', tet: ['C1', 'Hh'], k: 0 }, { id: 'h3', atom: 'Oh', tet: ['C1', 'Hh'], k: 1 },
  { id: 'c6', atom: 'C6', away: 'O6' }, { id: 'w1', atom: 'Ow', tet: ['Hw', 'Hx'], k: 0 }, { id: 'w2', atom: 'Ow', tet: ['Hw', 'Hx'], k: 1 }, { id: 'w3', atom: 'Ow', toward: 'Hw', on: 0 },
  { id: 'd', atom: 'Fe', dir: Y, on: 0 },
];
const bent = (id: string, az: number, ax: Vec3): Record<string, LpMode> => ({ [id]: { away: 'C1', ang: 60, az, hint: ax } });
const bentO = { ...bent('o1', 0, Y), ...bent('n1', 180, Y) };
const co2lp = { ...bent('h2', 0, X), ...bent('h3', 180, X), ...bent('o1', 0, X), ...bent('n1', 180, X) };
const oh3: Record<string, LpMode> = { w1: { away: 'Hx', ang: 70.5, az: 90 }, w2: { away: 'Hx', ang: 70.5, az: 210 }, w3: { away: 'Hx', ang: 70.5, az: 330 } };
const cq = (ks: number[]) => Object.fromEntries(ks.flatMap((k) => [[`C${k}`, '−'], [`O${k}`, '+']]));
const q4 = cq([2, 3, 4, 5, 6]);
const fe: MetalState = { ox: 0, d: 8, ve: 18, unpaired: 0 };
const fe2: MetalState = { ox: 2, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const fe16: MetalState = { ox: 0, d: 8, ve: 16, unpaired: 0, why: '少一个配体，很快会接上 CO。图中画的是刚生成时的单重态；孤立的 Fe(CO)₄ 基态是三重态，有两个未成对电子' };

const orbitals: Reaction['orbitals'] = [
  {
    id: 'add', nodes: [{ between: ['C1', 'O1'], r: 0.65 }],
    lobes: [
      { at: 'Oh', toward: 'C1', len: 1.3, w: 0.85, ph: 1 }, { at: 'C1', dir: Y, len: 1.2, w: 0.8, ph: 1 }, { at: 'C1', dir: MY, len: 1.2, w: 0.8, ph: -1 }, { at: 'O1', dir: Y, len: 0.85, w: 0.6, ph: -1 }, { at: 'O1', dir: MY, len: 0.85, w: 0.6, ph: 1 },
    ],
  },
  {
    id: 'pro', nodes: [{ between: ['Ow', 'Hw'], r: 0.5 }],
    lobes: [{ at: 'Fe', dir: Y, len: 1.5, w: 0.95, ph: 1 }, { at: 'Hw', toward: 'Fe', len: 0.7, w: 0.6, ph: 1 }, { at: 'Ow', toward: 'Hw', len: 0.75, w: 0.5, ph: -1 }, { at: 'Ow', away: 'Hw', len: 0.65, w: 0.45, ph: 1 }],
  },
  {
    id: 'prh', nodes: [{ between: ['Ow', 'Hw'], r: 0.5 }],
    lobes: [{ at: 'Fe', toward: 'Hh', len: 1.0, w: 0.75, ph: 1 }, { at: 'Hh', shape: 's', w: 0.95, ph: 1 }, { at: 'Hw', toward: 'Hh', len: 0.65, w: 0.55, ph: 1 }, { at: 'Ow', toward: 'Hw', len: 0.75, w: 0.5, ph: -1 }, { at: 'Ow', away: 'Hw', len: 0.65, w: 0.45, ph: 1 }],
  },
  { id: 're', lobes: [{ at: 'Hh', shape: 's', w: 0.95, ph: 1 }, { at: 'Hw', shape: 's', w: 0.95, ph: 1 }, { at: 'Fe', dir: xy(45), len: 1.3, w: 0.95, ph: 1 }, { at: 'Fe', dir: xy(225), len: 0.6, w: 0.5, ph: -1 }] },
  { id: 'h2', lobes: [{ at: 'Hh', shape: 's', w: 0.95, ph: 1 }, { at: 'Hw', shape: 's', w: 0.95, ph: 1 }, { at: 'Fe', dir: X, len: 1.3, w: 0.95, ph: 1 }, { at: 'Fe', dir: [-1, 0, 0], len: 0.6, w: 0.5, ph: -1 }] },
  { id: 'co', lobes: [{ at: 'C6', toward: 'Fe', len: 1.3, w: 0.85, ph: 1 }, { at: 'Fe', toward: 'C6', len: 1.35, w: 0.95, ph: 1 }] },
];
const arrows: Reaction['arrows'] = [
  { id: 'a', from: { lp: 'h1' }, to: { atom: 'C1' }, side: [-1, 0, 0] }, { id: 'p', from: { bond: ['C1', 'O1'] }, to: { atom: 'O1' }, side: MY },
  { id: 'c', from: { bond: ['Fe', 'C1'] }, to: { atom: 'Hh' }, side: MY }, { id: 'o', from: { bond: ['Oh', 'Hh'] }, to: { bond: ['C1', 'Oh'] }, side: Y },
  { id: 'f', from: { lp: 'd' }, to: { atom: 'Hw' }, side: [-1, 0, 0] }, { id: 'g', from: { bond: ['Ow', 'Hw'] }, to: { atom: 'Ow' }, side: X },
  { id: 'hh', from: { bond: ['Fe', 'Hh'] }, to: { atom: 'Hw' }, side: X }, { id: 'hf', from: { bond: ['Fe', 'Hw'] }, to: { atom: 'Fe' }, side: [-1, 0, 0] },
  { id: 'in', from: { lp: 'c6' }, to: { atom: 'Fe' }, side: MY },
];

const start: Keyframe[] = [
  {
    title: '起点：[Fe(CO)₅]、OH⁻、H₂O 与 CO', ep: 0, pos: first[0], q: { ...cq(N), Oh: '−' }, metals: { Fe: fe }, arrows: ['a', 'p'], orbs: ['add'],
    text: 'Fe(0) 已有 18 个价电子。OH⁻ 不进攻 Fe，而是进攻羰基碳：CO 与 Fe 结合后，碳变得缺电子。水和另一个 CO 在旁边等着。',
    orb: 'OH⁻ 的孤对电子与 CO 的 π* 轨道在 C 上同相重叠。',
  },
  { title: '过渡态 1：OH⁻ 进攻羰基碳', ts: true, ep: 0.1, pos: first[1], q: { ...q4, Oh: 'δ−', O1: 'δ−' }, arrows: ['a', 'p'], orbs: ['add'], bonds: { 'C1-Oh': 0.5, 'C1-O1': 2.5 }, lp: { h1: 0.5, n1: 0.5 }, lpSpec: bentO, text: 'C–O 键形成，Fe–C–O 从直线变弯。', orb: '电子流进 π*，C≡O 键变弱。' },
  {
    title: '金属羧酸 [Fe(CO)₄(COOH)]⁻', ep: 0.2, pos: first[2], q: { ...q4, C1: '−' }, metals: { Fe: fe }, arrows: ['c', 'o'], bonds: { 'C1-Oh': 1, 'C1-O1': 2 }, lp: { h1: 0, n1: 1 },
    text: '羰基变成了羧基。羧基转动后，O–H 可以朝向 Fe。这两步的细节见“羰基上的亲核加成（Hieber 碱反应）”。',
  },
  { title: '过渡态 2：放出 CO₂，H 转到 Fe', ts: true, ep: 0.3, pos: first[3], q: { ...q4, C1: 'δ−', Hh: 'δ−' }, arrows: ['c', 'o'], bonds: { 'Fe-C1': 0.5, 'Oh-Hh': 0.5, 'C1-Oh': 1.5, 'Fe-Hh': 0.5 }, text: 'Fe、C、O、H 组成四元环。H 转到 Fe 上，剩下的部分成为 CO₂。强碱中也可以先失去 H⁺，再放出 CO₂。' },
];
const b4 = { 'Fe-C1': 0, 'Oh-Hh': 0, 'C1-Oh': 2, 'Fe-Hh': 1 };
const q5 = { ...q4, Hh: '−' };
const last = (P: Pos[], pos5: { ts: string; end: string }): Keyframe[] => [
  { title: '过渡态 5：CO 补上空位', ts: true, ep: 0.92, pos: P[9], q: { ...q4, Ow: '−' }, arrows: ['in'], orbs: ['co'], bonds: { 'Fe-C6': 0.5 }, lp: { c6: 0.5 }, text: pos5.ts, orb: 'CO 碳上的孤对电子与 Fe 朝外的空轨道同相重叠。' },
  { title: '[Fe(CO)₅] 再生，一圈完成', ep: 1, pos: P[10], q: { ...q4, Ow: '−' }, metals: { Fe: fe }, bonds: { 'Fe-C6': 1 }, lp: { c6: 0 }, text: pos5.end },
];
const cycle: CycleDef = {
  title: '水煤气变换循环',
  nodes: [
    { id: 'a', label: '[Fe(CO)₅]', ox: 'Fe(0)', e: 18, ep: 0 }, { id: 'b', label: '[Fe(CO)₄(COOH)]⁻', ox: 'Fe(0)', e: 18, ep: 0.2 }, { id: 'c', label: '[HFe(CO)₄]⁻', ox: 'Fe(0)', e: 18, ep: 0.42 },
    { id: 'd', label: 'H₂Fe(CO)₄', ox: 'Fe(II)', e: 18, ep: 0.62 }, { id: 'e', label: 'Fe(CO)₄', ox: 'Fe(0)', e: 16, ep: 0.84 },
  ],
  steps: ['+OH⁻', '−CO₂', '+H₂O，−OH⁻', '−H₂', '+CO'],
};
const E = (p: [number, number, number, number]): ProfilePoint[] => [
  { id: 'R', x: 0, E: 0.52, type: 'R', label: 'Fe(CO)₅' }, { id: 'TS1', x: 0.1, E: 0.68, type: 'TS', label: '进攻 C‡' }, { id: 'I1', x: 0.2, E: 0.4, type: 'I', label: '金属羧酸' }, { id: 'TS2', x: 0.3, E: 0.66, type: 'TS', label: '失 CO₂‡' },
  { id: 'I2', x: 0.42, E: 0.2, type: 'I', label: 'HFe(CO)₄⁻' }, { id: 'TS3', x: 0.52, E: p[0], type: 'TS', label: '质子化‡' }, { id: 'I3', x: 0.62, E: p[1], type: 'I', label: p[3] ? 'Fe(H₂)(CO)₄' : 'H₂Fe(CO)₄' }, { id: 'TS4', x: 0.74, E: p[2], type: 'TS', label: '放出 H₂‡' },
  { id: 'I4', x: 0.84, E: 0.54, type: 'I', label: 'Fe(CO)₄' }, { id: 'TS5', x: 0.92, E: 0.6, type: 'TS', label: '+CO‡' }, { id: 'P', x: 1, E: 0.38, type: 'P', label: 'Fe(CO)₅ + H₂' },
];

const direct: Partial<ReactionBody> = {
  links: [{ id: 'hh', kind: 'sigma', metal: 'Fe', atoms: ['Hh', 'Hw'], pairs: 1, on: 0 }],
  cycle: { ...cycle, nodes: cycle.nodes.map((n) => (n.id === 'd' ? { ...n, label: '[Fe(CO)₄(H₂)]', ox: 'Fe(0)' } : n)) },
  profile: { points: E([0.76, 0.6, 0.67, 1]) },
  keyframes: [
    ...start,
    {
      title: '[HFe(CO)₄]⁻ 与 CO₂：水靠近 Fe–H', ep: 0.42, pos: D[4], q: q5, metals: { Fe: fe }, arrows: ['hh', 'g'], orbs: ['prh'], bonds: b4, lpSpec: co2lp,
      text: '这个负离子最稳定，在溶液中含量最多。Fe–H 的 H 带一些负电，可以与水的 O–H 靠近。', orb: 'Fe–H 键的电子对与水的 O–H σ* 同相重叠。',
    },
    { title: '过渡态 3：H⁺ 直接加到 H 上', ts: true, ep: 0.52, pos: D[5], q: { ...q4, Hh: 'δ−', Ow: 'δ−' }, arrows: ['hh', 'g'], orbs: ['prh'], bonds: { 'Fe-Hh': 0.5, 'Hh-Hw': 0.5, 'Ow-Hw': 0.5 }, lp: { w3: 0.5 }, text: '水的 H⁺ 与 Fe 上的 H⁻ 结合，H–H 键开始形成。', orb: 'Fe–H 的一对电子变成 H–H 的一对电子。' },
    {
      title: 'H₂ 配合物 [Fe(CO)₄(H₂)]', ep: 0.62, pos: D[6], q: { ...q4, Ow: '−' }, metals: { Fe: fe }, orbs: ['h2'], bonds: { 'Fe-Hh': 0, 'Hh-Hw': 1, 'Ow-Hw': 0 }, link: { hh: 1 }, lp: { w3: 1 }, lpSpec: oh3,
      text: 'H–H 键已经形成，整根键侧着与 Fe 结合。Fe 始终是 0 价，不经过 +2 价。OH⁻ 在这一步还了回来。', orb: 'H–H 的 σ 电子对给 Fe 的空轨道，三个原子共用这一对电子，所以结合很弱。',
    },
    { title: '过渡态 4：H₂ 离开', ts: true, ep: 0.74, pos: D[7], q: { ...q4, Ow: '−' }, orbs: ['h2'], link: { hh: 0.4 }, text: 'H₂ 带着自己的电子对离开，H–H 键不断，所以没有画弯箭头。', orb: 'Fe 与 H₂ 的重叠减小。' },
    { title: 'Fe(CO)₄ 与 H₂', ep: 0.84, pos: D[8], q: { ...q4, Ow: '−' }, metals: { Fe: fe16 }, link: { hh: 0 }, arrows: ['in'], text: '16 电子的 Fe(CO)₄ 很活泼，马上去找 CO。' },
    ...last(D, { ts: 'CO 从空位进来。', end: '总结果是 CO + H₂O → CO₂ + H₂。[Fe(CO)₅] 和 OH⁻ 都回来了，两者都是催化剂。' }),
  ],
};

const rx: Reaction = {
  id: 'water-gas-shift',
  module: 'small-molecule-catalysis',
  equation: 'CO + H₂O → CO₂ + H₂（[Fe(CO)₅] / OH⁻）',
  netCharge: -1,
  view: { target: [1.2, 0.7, 0], dir: [0.12, 0.24, 0.96], dist: 16.5 },
  atoms, bonds, lps, orbitals, arrows, cycle,
  spectators: [2, 3, 4, 5].flatMap((k) => [`C${k}`, `O${k}`]),
  simplified: '溶剂分子和反离子没有画。CO₂ 在碱中还会变成 HCO₃⁻ 或 CO₃²⁻，图中只画到 CO₂。',
  keyframes: [
    ...start,
    {
      title: '[HFe(CO)₄]⁻ 与 CO₂：水靠近 Fe', ep: 0.42, pos: F[4], q: q5, metals: { Fe: fe }, arrows: ['f', 'g'], orbs: ['pro'], bonds: b4, lp: { d: 1 }, lpSpec: co2lp,
      text: '一个 CO 被氧化成 CO₂，电子留在 Fe–H 键里。这个负离子最稳定，在溶液中含量最多。Fe 还有 d 电子，可以再接一个 H⁺。', orb: 'Fe 的一对 d 电子与水的 O–H σ* 同相重叠。',
    },
    { title: '过渡态 3：Fe 从水中得到 H⁺', ts: true, ep: 0.52, pos: F[5], q: { ...q5, Fe: 'δ+', Ow: 'δ−' }, arrows: ['f', 'g'], orbs: ['pro'], bonds: { 'Fe-Hw': 0.5, 'Ow-Hw': 0.5 }, lp: { d: 0.5, w3: 0.5 }, text: 'O–H 键断开，Fe–H 键形成。', orb: 'Fe 的 d 电子对变成第二根 Fe–H 键。' },
    {
      title: 'H₂Fe(CO)₄ 与 OH⁻', ep: 0.62, pos: F[6], q: { ...q5, Fe: '2+', Hw: '−', Ow: '−' }, metals: { Fe: fe2 }, arrows: ['hh', 'hf'], bonds: { 'Fe-Hw': 1, 'Ow-Hw': 0 }, lp: { d: 0, w3: 1 }, lpSpec: oh3,
      text: '两个 H 相邻，六配位。按离子法，两个 H 都算 H⁻，所以 Fe 记为 +2 价。OH⁻ 在这一步还了回来。H₂Fe(CO)₄ 其实是酸，水又是很弱的酸，所以它只占很小一部分。',
    },
    { title: '过渡态 4：两个 H 靠拢（决速步）', ts: true, ep: 0.74, pos: F[7], q: { ...q4, Fe: 'δ+', Hh: 'δ−', Hw: 'δ−', Ow: '−' }, arrows: ['hh', 'hf'], orbs: ['re'], bonds: { 'Fe-Hh': 0.5, 'Fe-Hw': 0.5, 'Hh-Hw': 0.5 }, text: '这是还原消除：两根 Fe–H 键变成一根 H–H 键。', orb: '两个 H 同相靠拢，变成 H–H 的成键轨道，Fe 的空轨道也与它同相。两对 Fe–H 电子，一对变成 H–H 键，另一对还给 Fe。' },
    { title: 'Fe(CO)₄ 与 H₂', ep: 0.84, pos: F[8], q: { ...q4, Ow: '−' }, metals: { Fe: fe16 }, arrows: ['in'], bonds: { 'Fe-Hh': 0, 'Fe-Hw': 0, 'Hh-Hw': 1 }, text: 'Fe 回到 0 价，只剩 16 电子，还空着一个位置。H₂ 是气体，离开后很难回来。' },
    ...last(F, { ts: 'CO 从空位进来，几乎没有能垒。', end: '总结果是 CO + H₂O → CO₂ + H₂。[Fe(CO)₅] 和 OH⁻ 都回来了，两者都是催化剂。H₂ 的两个 H，一个来自 OH⁻，一个来自水。' }),
  ],
  profile: { points: E([0.64, 0.56, 0.86, 0]) },
  variantFactor: 'rel',
  variants: { direct },
  factors: [
    {
      id: 'rel', label: '怎样放出 H₂（有争议）',
      options: [
        { label: '先生成 H₂Fe(CO)₄', text: 'H⁺ 加到 Fe 上，再由两个相邻的 H 还原消除。Fe 的价态按 0 → +2 → 0 变化。' },
        { label: 'H⁺ 直接加到 Fe–H 上', variant: 'direct', text: 'H⁺ 与 Fe–H 的 H 直接结合成 H₂，Fe 一直是 0 价，经过侧向结合的 H₂ 配合物。两条路的总反应相同，光看产物分不出来。' },
      ],
    },
    {
      id: 'pH', label: '溶液的酸碱性',
      options: [
        { label: '中等碱性', text: '第一步需要 OH⁻，后面的步骤需要 H⁺，所以酸碱性要取折中。实验中，在一定范围内改变碱的用量，速率变化不大。' },
        { label: '碱性更强', jump: 'hieber-base', dE: { R: 0.06, TS3: 0.1, I3: 0.1, TS4: 0.08 }, text: 'OH⁻ 多，羰基更容易受进攻；但 [HFe(CO)₄]⁻ 更难得到 H⁺，大量 Fe 停在这个负离子上。OH⁻ 还会被 CO₂ 消耗掉。这时反应基本停在 Hieber 碱反应这一段。' },
        { label: '加酸', dE: { TS1: 0.2, TS3: -0.14, I3: -0.22, TS4: -0.2 }, text: '[HFe(CO)₄]⁻ 很快变成 H₂Fe(CO)₄ 并放出 H₂；但没有 OH⁻，循环的第一步做不下去，反应只能走一次。' },
      ],
    },
    {
      id: 'cat', label: '催化剂',
      options: [
        { label: '[Fe(CO)₅] / OH⁻（溶液）', text: '每一步都能研究，适合用来弄清机理，但效率不够工业使用。' },
        { label: '[Ru(bpy)₂(CO)Cl]⁺（溶液）', dE: { TS1: -0.06, I2: 0.06, TS4: -0.14 }, text: '道理相同：正离子上的 CO 更缺电子，更容易受 OH⁻ 进攻；随后同样放出 CO₂，得到 Ru–H，再与 H⁺ 作用放出 H₂。' },
        { label: 'Fe–Cr 或 Zn–Cu 氧化物（工业）', text: '工业上用固体催化剂，教材给出的温度约 400 °C。反应在表面上进行，机理与图中不同。' },
      ],
    },
    {
      id: 'eq', label: '怎样推动平衡',
      options: [
        { label: '不移走产物', text: '反应物与产物的自由能相差不大，反应可以向两个方向进行。教材给出 400 °C 时 ΔG° = −14.0 kJ/mol。' },
        { label: '移走 CO₂', dE: { P: -0.16 }, text: '用碱吸收 CO₂，平衡向右移，得到很纯的 H₂。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：H₂ 怎样放出没有定论。除了图中的两条路，还有人提出先由 CO 或水帮忙，或经过两个 Fe 的物种（待核实）。教材只写“质子化后放出 H₂”，没有给出细节。',
    '放出 CO₂ 时，H 是直接转到 Fe，还是先去质子再从水中得到 H⁺，也取决于碱性；图中只画前一种。',
    '图中把放出 H₂ 画成决速步，这只是一种画法（待核实）。实验摘要报告：在甲醇–水中，速率对 [Fe(CO)₅] 是一级，与 CO 压力无关，也几乎与碱的用量无关，活化能约 22 kcal/mol（92 kJ/mol）。如果慢步骤之前先可逆地放出 OH⁻，碱多时应该变慢；不过碱会被 CO 和 CO₂ 消耗，真实的 OH⁻ 浓度不等于加入的量，所以这个结果不能直接选出一条路。',
    '配位的 CO 中，C 标“−”、O 标“+”是 Lewis 结构的形式电荷。氧化态按离子法计数。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
