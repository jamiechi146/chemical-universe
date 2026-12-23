import type { AtomDef, BondDef, CycleDef, LpDef, ProfilePoint, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, coneDir, tet3, vfrom, vlen, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { d4, type Pos } from '../helpers.ts';

/*
 * One round of chain growth on a cobalt surface: CO* + 2 H* + CH3* → CH3CH2* + O*.
 *   default (carbide mechanism): 1 CO splits   2 C + H → CH   3 CH + H → CH2   4 CH3 moves to CH2
 *   variant 'ins' (CO insertion): 1 CH3 moves to CO → acyl   2 + H → bound acetaldehyde   3 C–O splits   4 CH3CH + H → C2H5
 * The surface is one (111) layer of 13 Co atoms in the xz plane (y = 0), row 0 along x at z = 0. Lines between Co atoms are contacts, not
 * two-electron bonds; no electron count is given for surface atoms. Adsorbates are drawn with ordinary bonds that satisfy their octets.
 * Lengths (Å): Co–Co 2.51, Co–C 1.75–2.0, Co–O 1.85–1.95, Co–H 1.6, C–O 1.17 (CO), C–C 1.53.
 */
const A = 2.51;
const Y: Vec3 = [0, 1, 0];
const MY: Vec3 = [0, -1, 0];
const X: Vec3 = [1, 0, 0];
const MX: Vec3 = [-1, 0, 0];
const W = (A * Math.sqrt(3)) / 2;
/** row 0: R1…R5 (x = −5.02 … 5.02); back row: B1…B4; front row: F1…F4 (x = −3.77 … 3.77) */
const SURF: Pos = {
  ...Object.fromEntries([1, 2, 3, 4, 5].map((i) => [`R${i}`, [A * (i - 3), 0, 0] as Vec3])),
  ...Object.fromEntries([1, 2, 3, 4].map((i) => [`B${i}`, [A * (i - 2.5), 0, -W] as Vec3])), ...Object.fromEntries([1, 2, 3, 4].map((i) => [`F${i}`, [A * (i - 2.5), 0, W] as Vec3])),
};
const SID = Object.keys(SURF);
const xy = (t: number): Vec3 => [Math.cos(t * D2R), Math.sin(t * D2R), 0];
/** methyl: carbon at c, the three H away from its partner (axis u) */
const me = (c: Vec3, u: Vec3, hint: Vec3 = MX): Pos => ({ Cm: c, ...Object.fromEntries(tet3(u, hint).map((d, i) => ['M' + 'abc'[i], vfrom(c, d, 1.09)])) });
/** two groups on C: directions at ±w° from the axis u, in the plane that contains z */
const two = (c: Vec3, u: Vec3, w = 54): [Vec3, Vec3] => [coneDir(u, [0, 0, 1], w, 0), coneDir(u, [0, 0, 1], w, 180)].map((d) => vfrom(c, d, 1.09)) as [Vec3, Vec3];
/** hollow between R2, R3 and B2 */
const HC: Vec3 = [-A / 2, 0, -W / 3];
const up = (p: Vec3, h: number): Vec3 => [p[0], h, p[2]];

const H1s: Vec3 = [-A, 1.0, (2 * W) / 3 - 0.15];
const H2s: Vec3 = [0, 1.0, (2 * W) / 3 - 0.15];
const M0 = me([-2 * A, 2.0, 0], Y);
const Oad: Vec3 = up([A / 2, 0, -W / 3], 1.15);
const Cad = up(HC, 1.1);
const c5 = up(HC, 1.25);
const c7 = [-A / 2, 1.5, -0.35] as Vec3;
/* default path */
const w7 = two(c7, Y);
const c8: Vec3 = [-A * 0.86, 1.85, -0.2];
const m8: Vec3 = [-A * 1.52, 2.35, 0];
const w8 = two(c8, vnorm([0.75, 0.65, 0]));
const c9: Vec3 = [-A, 1.98, 0];
/** ethyl on R2: C at c9, CH3 to the upper left, H at front and back */
const eth = (): Pos => {
  const [dm, da, db] = tet3(Y, MX);
  return { C: c9, ...me(vfrom(c9, dm, 1.53), dm, MY), H1: vfrom(c9, da[2] > db[2] ? da : db, 1.09), H2: vfrom(c9, da[2] > db[2] ? db : da, 1.09) };
};
const F: Pos[] = [
  { ...SURF, ...M0, C: [0, 1.75, 0], O: [0, 2.92, 0], H1: H1s, H2: H2s },
  { ...SURF, ...M0, C: [-0.85, 1.32, -0.45], O: [0.72, 1.72, -0.5], H1: H1s, H2: [0.5, 1.0, 1.35] },
  { ...SURF, ...M0, C: Cad, O: Oad, H1: H1s, H2: [0.3, 1.0, 1.35] },
  { ...SURF, ...M0, C: up(HC, 1.18), O: Oad, H1: [-1.75, 1.62, 0.38], H2: [0.2, 1.0, 1.35] },
  { ...SURF, ...M0, C: c5, O: Oad, H1: up(HC, 2.34), H2: [0.05, 1.0, 1.35] },
  { ...SURF, ...M0, C: [-A / 2, 1.38, -0.5], O: Oad, H1: [-1.5, 2.3, -1.03], H2: [-0.72, 1.75, 0.75] },
  { ...SURF, ...M0, C: c7, O: Oad, H1: w7[1], H2: w7[0] },
  { ...SURF, ...me(m8, vnorm([-0.75, 0.66, 0]), MY), C: c8, O: Oad, H1: w8[1], H2: w8[0] },
  (() => { const e = eth(); return { ...SURF, ...e, H1: e.H2, H2: e.H1, O: Oad }; })(),
];
/* CO insertion; CO sits on R2 next to CH3 on R1 */
const a3: Vec3 = [-A + 0.05, 1.93, 0];
const oAc = vfrom(a3, xy(18), 1.24);
const mAc = vfrom(a3, xy(140), 1.51);
const a5: Vec3 = [-A + 0.05, 2.02, 0];
const o5: Vec3 = vfrom(a5, xy(2), 1.4);
const m5 = vfrom(a5, vnorm([-0.62, 0.6, -0.5]), 1.52);
const a7: Vec3 = [-A / 2 - 0.35, 1.55, -0.2];
const m7 = vfrom(a7, vnorm([-0.5, 0.72, -0.48]), 1.51);
const S2: Vec3 = [0.35, 1.0, 1.35];
const G: Pos[] = [
  { ...SURF, ...M0, C: [-A, 1.75, 0], O: [-A, 2.92, 0], H1: [-A, 1.0, 1.35], H2: S2 },
  { ...SURF, ...me([-A * 1.52, 2.35, 0], vnorm([-0.62, 0.78, 0])), C: [-A + 0.05, 1.84, 0], O: vfrom([-A + 0.05, 1.84, 0], xy(52), 1.2), H1: [-A, 1.0, 1.35], H2: S2 },
  { ...SURF, ...me(mAc, xy(140)), C: a3, O: oAc, H1: [-A + 0.05, 1.0, 1.35], H2: S2 },
  { ...SURF, ...me(vfrom(a3, vnorm([-0.72, 0.62, -0.25]), 1.51), vnorm([-0.72, 0.62, -0.25])), C: [a5[0], 1.97, 0], O: vfrom([a5[0], 1.97, 0], xy(10), 1.32), H1: [-A - 0.02, 1.75, 1.42], H2: S2 },
  { ...SURF, ...me(m5, vnorm([-0.62, 0.6, -0.5])), C: a5, O: o5, H1: vfrom(a5, vnorm([-0.35, 0.45, 0.82]), 1.09), H2: S2 },
  { ...SURF, ...me(vfrom([-A + 0.4, 1.78, -0.1], vnorm([-0.55, 0.68, -0.5]), 1.51), vnorm([-0.55, 0.68, -0.5])), C: [-A + 0.4, 1.78, -0.1], O: [-0.15, 1.78, -0.35], H1: vfrom([-A + 0.4, 1.78, -0.1], vnorm([-0.2, 0.6, 0.77]), 1.09), H2: S2 },
  { ...SURF, ...me(m7, vnorm([-0.5, 0.72, -0.48])), C: a7, O: Oad, H1: vfrom(a7, vnorm([0.1, 0.62, 0.78]), 1.09), H2: S2 },
  { ...SURF, ...me(vfrom([-A + 0.45, 1.75, -0.05], vnorm([-0.7, 0.6, -0.35]), 1.52), vnorm([-0.7, 0.6, -0.35])), C: [-A + 0.45, 1.75, -0.05], O: Oad, H1: vfrom([-A + 0.45, 1.75, -0.05], vnorm([-0.1, 0.75, 0.65]), 1.09), H2: [-1.05, 1.55, 1.05] },
  F[8],
];
G[8] = { ...F[8], H1: F[8].H2, H2: F[8].H1 };

const near = (p: Vec3, q: Vec3) => vlen(vsub(p, q)) < A * 1.05;
const atoms: AtomDef[] = [
  { id: 'C', el: 'C' }, { id: 'O', el: 'O' }, { id: 'H1', el: 'H' }, { id: 'H2', el: 'H' }, { id: 'Cm', el: 'C' }, ...['Ma', 'Mb', 'Mc'].map((id) => ({ id, el: 'H' })), ...SID.map((id) => ({ id, el: 'Co', lab: '' })),
];
const mm = SID.flatMap((a, i) => SID.slice(i + 1).filter((b) => near(SURF[a], SURF[b])).map((b) => ({ a, b, o: 1 })));
const mB: BondDef[] = [{ a: 'Cm', b: 'Ma', o: 1 }, { a: 'Cm', b: 'Mb', o: 1 }, { a: 'Cm', b: 'Mc', o: 1 }];
const bondsD: BondDef[] = [
  { a: 'C', b: 'O', o: 2 }, { a: 'R3', b: 'C', o: 2 }, { a: 'R2', b: 'C', o: 0 }, { a: 'B2', b: 'C', o: 0 }, { a: 'R3', b: 'O', o: 0 }, { a: 'R4', b: 'O', o: 0 }, { a: 'B3', b: 'O', o: 0, dative: 'O' },
  { a: 'F2', b: 'H1', o: 1 }, { a: 'F3', b: 'H2', o: 1 }, { a: 'C', b: 'H1', o: 0 }, { a: 'C', b: 'H2', o: 0 }, { a: 'R1', b: 'Cm', o: 1 }, { a: 'C', b: 'Cm', o: 0 }, ...mB, ...mm,
];
const bondsI: BondDef[] = [
  { a: 'C', b: 'O', o: 2 }, { a: 'R2', b: 'C', o: 2 }, { a: 'R3', b: 'C', o: 0 }, { a: 'R3', b: 'O', o: 0 }, { a: 'R4', b: 'O', o: 0 }, { a: 'B3', b: 'O', o: 0, dative: 'O' },
  { a: 'F2', b: 'H1', o: 1 }, { a: 'F3', b: 'H2', o: 1 }, { a: 'C', b: 'H1', o: 0 }, { a: 'C', b: 'H2', o: 0 }, { a: 'R1', b: 'Cm', o: 1 }, { a: 'C', b: 'Cm', o: 0 }, ...mB, ...mm,
];
const lps: LpDef[] = [{ id: 'o1', atom: 'O', away: 'C', ang: 60, az: 0, hint: X }, { id: 'o2', atom: 'O', away: 'C', ang: 60, az: 180, hint: X }];
const oSurf = { o1: { dir: Y } };

const pi = (at: string, d: Vec3, s: 1 | -1, len = 1.0, w = 0.7) => [{ at, dir: d, len, w, ph: s }, { at, dir: vmul(d, -1), len, w, ph: -s as 1 | -1 }];
const orbD: Reaction['orbitals'] = [
  { id: 'back', nodes: [{ between: ['C', 'O'], r: 0.6 }], lobes: [...d4('R3', xy(45), xy(135), 1, 1.25, 0.65), ...pi('C', X, 1), ...pi('O', X, -1, 0.75, 0.55)] },
  { id: 'cc', lobes: [{ at: 'Cm', toward: 'R1', len: 0.9, w: 0.65, ph: 1 }, { at: 'Cm', toward: 'C', len: 1.1, w: 0.75, ph: 1 }, { at: 'C', toward: 'Cm', len: 1.1, w: 0.75, ph: 1 }, { at: 'C', away: 'Cm', len: 0.9, w: 0.65, ph: -1 }, { at: 'R3', toward: 'C', len: 1.0, w: 0.7, ph: -1 }] },
];
const orbI: Reaction['orbitals'] = [
  { id: 'mig', nodes: [{ between: ['C', 'O'], r: 0.6 }], lobes: [{ at: 'Cm', toward: 'R1', len: 0.9, w: 0.65, ph: 1 }, { at: 'Cm', toward: 'C', len: 1.1, w: 0.75, ph: 1 }, { at: 'C', dir: MX, len: 1.1, w: 0.75, ph: 1 }, { at: 'C', dir: X, len: 1.1, w: 0.75, ph: -1 }, { at: 'O', dir: MX, len: 0.8, w: 0.58, ph: -1 }, { at: 'O', dir: X, len: 0.8, w: 0.58, ph: 1 }] },
  { id: 'co', nodes: [{ between: ['C', 'O'], r: 0.6 }], lobes: [{ at: 'C', toward: 'O', len: 0.7, w: 0.55, ph: 1 }, { at: 'C', away: 'O', len: 1.0, w: 0.7, ph: -1 }, { at: 'O', toward: 'C', len: 0.7, w: 0.55, ph: -1 }, { at: 'O', away: 'C', len: 1.0, w: 0.7, ph: 1 }, { at: 'R3', dir: vnorm([-0.75, 0.66, 0]), len: 1.2, w: 0.7, ph: 1 }, { at: 'R3', dir: vnorm([0.4, 0.92, 0]), len: 1.2, w: 0.7, ph: -1 }] },
];
const pts = (e: number[], l: string[]): ProfilePoint[] =>
  ([['R', 0, 'R'], ['TS1', 0.13, 'TS'], ['I1', 0.26, 'I'], ['TS2', 0.38, 'TS'], ['I2', 0.5, 'I'], ['TS3', 0.62, 'TS'], ['I3', 0.74, 'I'], ['TS4', 0.87, 'TS'], ['P', 1, 'P']] as const).map(([id, x, type], i) => ({ id, x, type, E: e[i], label: l[i] }));
const cyc = (title: string, n: [string, number][], steps: string[]): CycleDef => ({ title, nodes: n.map(([label, ep], i) => ({ id: `n${i}`, label, ox: 'Co 表面', ep })), steps });

const ins: Partial<ReactionBody> = {
  bonds: bondsI, orbitals: orbI,
  cycle: cyc('CO 插入机理', [['R* + CO*', 0], ['RCO*', 0.26], ['RCHO*', 0.5], ['RCH* + O*', 0.74]], ['插入', '+H*', 'C–O 断开', '+H*，链长 +1']),
  arrows: [
    { id: 'a1', from: { bond: ['R1', 'Cm'] }, to: { atom: 'C' }, side: Y }, { id: 'a2', from: { bond: ['R2', 'C'] }, to: { atom: 'R2' }, side: X },
    { id: 'b1', from: { bond: ['F2', 'H1'] }, to: { atom: 'C' }, side: MX }, { id: 'b2', from: { bond: ['C', 'O'] }, to: { bond: ['R3', 'O'] }, side: Y },
    { id: 'c1', from: { bond: ['C', 'O'] }, to: { atom: 'O' }, side: Y }, { id: 'd1', from: { bond: ['F3', 'H2'] }, to: { atom: 'C' }, side: X }, { id: 'd2', from: { bond: ['R3', 'C'] }, to: { atom: 'R3' }, side: X },
  ],
  profile: { points: pts([0.5, 0.86, 0.62, 0.78, 0.58, 0.76, 0.34, 0.5, 0.2], ['CH₃ + CO + 2H', 'CO 插入‡', '酰基', '加 H‡', '乙醛（吸附）', 'C–O 断开‡', 'CH₃CH + O', '加 H‡', 'C₂H₅ + O']) },
  keyframes: [
    { title: '起点：表面上的 CH₃、CO 和 H', ep: 0, pos: G[0], arrows: ['a1', 'a2'], orbs: ['mig'], text: '起点与另一条路相同，只是 CO 挨着 CH₃。这次 CO 不先断开，而是整个接到链上。', orb: 'Co–CH₃ 键的电子对与 CO 的 π* 在 C 上同相重叠。这与溶液中的羰基插入是同一个道理。' },
    { title: '过渡态 1：CH₃ 移到 CO 的碳上', ts: true, ep: 0.13, pos: G[1], arrows: ['a1', 'a2'], orbs: ['mig'], bonds: { 'R1-Cm': 0.5, 'C-Cm': 0.5, 'R2-C': 1.5 }, text: '新的 C–C 键在这一步生成，此时 C–O 键还在。', orb: '电子流进 π*，CO 向一边倒。' },
    { title: '乙酰基 CH₃C(=O)*', ep: 0.26, pos: G[2], arrows: ['b1', 'b2'], bonds: { 'R1-Cm': 0, 'C-Cm': 1, 'R2-C': 1 }, lpSpec: { o1: { away: 'C', ang: 60, az: 0, hint: Y }, o2: { away: 'C', ang: 60, az: 180, hint: Y } }, text: '链已经多了一个碳，但还带着 O。如果它在这时加 H 离开，就得到醛或醇，这可以解释反应中的含氧副产物。' },
    { title: '过渡态 2：第一个 H 加到羰基碳', ts: true, ep: 0.38, pos: G[3], arrows: ['b1', 'b2'], bonds: { 'F2-H1': 0.5, 'C-H1': 0.5, 'C-O': 1.5, 'R3-O': 0.5 }, text: 'H 从表面移到碳上，O 同时与旁边的 Co 成键。' },
    { title: '侧着吸附的乙醛 CH₃CHO*', ep: 0.5, pos: G[4], arrows: ['c1'], orbs: ['co'], bonds: { 'F2-H1': 0, 'C-H1': 1, 'C-O': 1, 'R3-O': 1 }, text: 'C 和 O 各与一个 Co 相连，C–O 只剩单键，比 CO 分子里的三键容易断得多。', orb: '金属的 d 电子可以流进 C–O 的 σ*。' },
    { title: '过渡态 3：C–O 断开', ts: true, ep: 0.62, pos: G[5], arrows: ['c1'], orbs: ['co'], bonds: { 'C-O': 0.5, 'R3-C': 0.5, 'R4-O': 0.5, 'B3-O': 0.4 }, text: 'C 和 O 分开，各自找到更多的 Co 成键。金属供给的电子属于整个表面，不能用弯箭头表示。', orb: 'C–O 之间出现节面。' },
    { title: 'CH₃CH* 与 O*', ep: 0.74, pos: G[6], arrows: ['d1', 'd2'], bonds: { 'C-O': 0, 'R3-C': 1, 'R4-O': 1, 'B3-O': 1 }, lpSpec: { ...oSurf, o2: { toward: 'B3' } }, lp: { o2: 0 }, text: 'O 坐进三个 Co 之间的凹位。CH₃CH 架在两个 Co 之间。' },
    { title: '过渡态 4：再加一个 H', ts: true, ep: 0.87, pos: G[7], arrows: ['d1', 'd2'], bonds: { 'F3-H2': 0.5, 'C-H2': 0.5, 'R3-C': 0.5 }, text: 'H 移到碳上，碳松开其中一个 Co。' },
    { title: '乙基 C₂H₅*：链长加 1', ep: 1, pos: G[8], bonds: { 'F3-H2': 0, 'C-H2': 1, 'R3-C': 0 }, text: '终点与碳化物机理完全相同，只是先生成 C–C 键，后断开 C–O 键。乙基旁边再来一个 CO，就可以重复下一轮。' },
  ],
};

const rx: Reaction = {
  id: 'fischer-tropsch',
  module: 'small-molecule-catalysis',
  equation: 'nCO + (2n+1)H₂ → CₙH₂ₙ₊₂ + nH₂O（Co 表面；图中画一轮链增长：CH₃* + CO* + 2H* → C₂H₅* + O*）',
  netCharge: 0,
  view: { target: [-0.6, 0.9, 0], dir: [0.02, 0.42, 0.91], dist: 15.5 },
  atoms, bonds: bondsD, lps, orbitals: orbD,
  spectators: SID,
  simplified: '金属表面只画出一层 13 个 Co，没有画下面的各层，也没有画其他吸附的 CO 和 H。图中只画一轮链增长：开头的 CH₃* 由前面的步骤生成，最后的 O* 再与 H 结合成 H₂O 离开，这些都没有画。',
  arrows: [
    { id: 's', from: { bond: ['C', 'O'] }, to: { atom: 'O' }, side: Y },
    { id: 'h1', from: { bond: ['F2', 'H1'] }, to: { atom: 'C' }, side: MX }, { id: 'h2', from: { bond: ['F3', 'H2'] }, to: { atom: 'C' }, side: X }, { id: 'v', from: { bond: ['B2', 'C'] }, to: { atom: 'B2' }, side: X },
    { id: 'm', from: { bond: ['R1', 'Cm'] }, to: { atom: 'C' }, side: Y }, { id: 'n', from: { bond: ['R3', 'C'] }, to: { atom: 'R3' }, side: X },
  ],
  cycle: cyc('碳化物机理', [['R* + CO*', 0], ['R* + C* + O*', 0.26], ['R* + CH*', 0.5], ['R* + CH₂*', 0.74]], ['C–O 断开', '+H*', '+H*', 'C–C 生成，链长 +1']),
  keyframes: [
    {
      title: '起点：表面上的 CO、H 和一个 CH₃', ep: 0, pos: F[0], arrows: ['s'], orbs: ['back'],
      text: 'CO 立在一个 Co 上。H₂ 早已断成 H 原子，散在表面。左边的 CH₃ 是还很短的链。淡色的一层是金属，原子之间的连线只表示相邻。* 表示吸附在表面上。',
      orb: 'Co 的满 d 轨道与 CO 的 π* 同相重叠，把电子送进反键轨道。反馈越强，C–O 键越弱。',
    },
    { title: '过渡态 1：CO 躺下，C–O 断开（决速步）', ts: true, ep: 0.13, pos: F[1], arrows: ['s'], bonds: { 'C-O': 0.7, 'R3-C': 1.3, 'R2-C': 0.6, 'B2-C': 1, 'R3-O': 0.5, 'R4-O': 0.4 }, text: 'CO 倒下来，让 O 也碰到金属，更多 Co 一起给 π* 送电子。键能很大，所以能垒高；在台阶处能同时接触更多 Co，容易得多。金属供给的电子属于整个表面，不能用弯箭头表示。' },
    {
      title: '碳原子 C* 与氧原子 O*', ep: 0.26, pos: F[2], arrows: ['h1'], bonds: { 'C-O': 0, 'R3-C': 1, 'R2-C': 1, 'B2-C': 2, 'R3-O': 1, 'R4-O': 1, 'B3-O': 1 }, lp: { o2: 0 }, lpSpec: { ...oSurf, o2: { toward: 'B3' } },
      text: '两个原子各坐进一个三配位的凹位。C* 就是“表面碳化物”，这条路的名字由此而来。O* 以后与 H 结合成水。',
    },
    { title: '过渡态 2：第一个 H 靠近', ts: true, ep: 0.38, pos: F[3], arrows: ['h1'], bonds: { 'F2-H1': 0.5, 'C-H1': 0.5, 'B2-C': 1.5 }, text: 'H 从旁边的凹位滑过来。' },
    { title: 'CH*', ep: 0.5, pos: F[4], arrows: ['h2', 'v'], bonds: { 'F2-H1': 0, 'C-H1': 1, 'B2-C': 1 }, text: '碳有四个价键：每多一个 H，它与表面之间就少一根键。C 用三个 Co 稳定自己，H 朝上。' },
    { title: '过渡态 3：第二个 H 靠近', ts: true, ep: 0.62, pos: F[5], arrows: ['h2', 'v'], bonds: { 'F3-H2': 0.5, 'C-H2': 0.5, 'B2-C': 0.5 }, text: '碳离开凹位，移向两个 Co 之间。' },
    {
      title: 'CH₂*：链增长的单体', ep: 0.74, pos: F[6], arrows: ['m', 'n'], orbs: ['cc'], bonds: { 'F3-H2': 0, 'C-H2': 1, 'B2-C': 0 },
      text: 'CH₂ 架在两个 Co 之间，相当于桥连的卡宾。它就是这条路上的“单体”，像聚合反应中的单体一样，一个个接到链上。', orb: 'Co–CH₃ 的 σ 电子与 CH₂–Co 键的反键轨道在 C 上同相重叠，C–C 键由此形成。',
    },
    { title: '过渡态 4：CH₃ 移到 CH₂ 上', ts: true, ep: 0.87, pos: F[7], arrows: ['m', 'n'], orbs: ['cc'], bonds: { 'R1-Cm': 0.5, 'C-Cm': 0.5, 'R3-C': 0.5 }, text: '左边的 Co–CH₃ 键断开，C–C 键形成。这与溶液中烷基移到卡宾配体上的插入反应相似。', orb: '两个碳的 σ 轨道同相靠拢。' },
    {
      title: '乙基 C₂H₅*：链长加 1', ep: 1, pos: F[8], bonds: { 'R1-Cm': 0, 'C-Cm': 1, 'R3-C': 0 },
      text: 'CH₃ 变成了 CH₃CH₂。再来一个 CH₂，就变成丙基，如此重复。链也可以随时停下：加一个 H 得到烷烃，失去一个 β-氢得到末端烯烃。所以产物总是长短不一的混合物。',
    },
  ],
  profile: { points: pts([0.5, 0.94, 0.34, 0.48, 0.3, 0.46, 0.36, 0.52, 0.2], ['CO + CH₃ + 2H', 'C–O 断开‡', 'C + O', '加 H‡', 'CH', '加 H‡', 'CH₂', 'C–C 生成‡', 'C₂H₅ + O']) },
  variantFactor: 'way',
  variants: { ins },
  factors: [
    {
      id: 'way', label: '链怎样变长（存在争议）',
      options: [
        { label: '碳化物机理（CH₂ 接到链上）', text: '先断 C–O，再加 H 成 CH₂，最后接到链上。把 CH₂N₂ 通到催化剂上也能得到长链，支持 CH₂ 是单体。它不容易解释含氧副产物。' },
        { label: 'CO 插入机理', variant: 'ins', text: 'CO 先整个接到链上，再加 H、断 C–O。它能解释醛和醇，也与表面上 CO 很多的事实相符。' },
        { label: '羟基卡宾机理（只说明，未画）', text: '最早的看法之一：CO 先加 H 成 HCOH*，两个 HCOH* 脱水连成 C–C 键。它也能解释醇，但缺少直接证据，如今支持者较少。' },
      ],
    },
    {
      id: 'site', label: '表面的形状',
      options: [
        { label: '平整的表面（图中）', text: 'CO 只能碰到同一平面上的 Co，C–O 很难断。所以有人认为在平整表面上，要先给 CO 加 H，再断 C–O。' },
        { label: '台阶处', text: '台阶上的原子配位更少，向 CO 反馈的电子更多，C 和 O 又能同时接触上下两层。教材引用的计算是：在 Rh(111) 平面上断开 CO 要 1.17 eV，在台阶处只要 0.30 eV。' },
      ],
    },
    {
      id: 'm', label: '金属的种类',
      options: [
        { label: 'Co、Ru、Fe', text: '与 C、O 的结合强度适中：既能断开 CO，又能让链长大后离开。工业上用 Co 或 Fe。' },
        { label: 'Ni', text: '加氢太快，CHₓ 还来不及连成链就变成 CH₄，所以 Ni 用来做甲烷化。' },
        { label: 'Cu', text: 'd 轨道能量低，反馈弱，断不开 C–O 键，产物是甲醇一类保留 C–O 键的分子。' },
      ],
    },
    {
      id: 'len', label: 'H₂ 与温度对链长的影响',
      options: [
        { label: 'H₂ 适中、温度较低', text: '链增长的机会比终止大，得到较长的链（柴油、石蜡）。' },
        { label: 'H₂ 多或温度高', text: '链更容易加 H 离开，产物变短，甲烷增多。每一步“继续增长”的概率 α 越小，长链越少。' },
      ],
    },
  ],
  evalFactors: (sel) => {
    const o = rx.factors.map((F) => ({ F, o: F.options[sel[F.id] ?? 0] }));
    const dE: Record<string, number> = {};
    const add = (k: string, v: number) => (dE[k] = (dE[k] ?? 0) + v);
    const way = sel.way ?? 0;
    // steps and metals act on the C–O cleavage, which is TS1 on one path and TS3 on the other
    const cut = way === 1 ? 'TS3' : 'TS1';
    if (sel.site === 1) add(cut, way === 1 ? -0.1 : -0.28);
    if (sel.m === 1) { add('TS4', 0.14); if (way !== 1) { add('TS2', -0.05); add('TS3', -0.05); } }
    if (sel.m === 2) { add(cut, 0.2); if (way !== 1) add('I1', 0.24); else add('I3', 0.2); }
    if (sel.len === 1) add('TS4', way === 1 ? -0.04 : 0.06);
    return { dE, lines: o.filter((x) => x.o.text).map((x) => ({ f: x.F.label.replace(/\s*[（(].*$/, ''), t: x.o.text! })), jumps: [] };
  },
  caveats: [
    '**存在争议**：三种机理都有支持者，近年的计算对“碳化物”和“CO 插入”哪一种占主导给出了不同结论，与晶面、CO 覆盖度和计算模型有关。两条路也可能同时存在。图中只为比较，不代表定论（待核实）。',
    '哪一步决速没有定论。教材把 CO 解离写成决速步，图中的碳化物路径按它画。也有观点认为链增长或 O 的除去更慢。',
    '表面原子共用金属的电子，18 电子规则和氧化态对它没有意义，所以没有标出。C、O、H 与 Co 之间的键按“每个原子满足八隅体（H 为 2 电子）”画，只是记账方法。真实的 H 坐在三个 Co 之间的凹位，图中只画一根键。',
    '羟基卡宾机理、CH₂N₂ 实验，以及 Ni、Cu 和 H₂ 比例的影响，都按通常说法写出，所引论文没有读全文（待核实）。',
    '键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
