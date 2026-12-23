import type { AtomDef, Lobe, LpDef, LpMode, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { vadd, vfrom, vmul } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * 2 NO + O2 → 2 NO2. Units: N1–O1, N2–O2 (nitric oxide), O3–O4 (dioxygen).
 *   default:  2 NO ⇌ cis-ONNO, then ONNO + O2 → 2 NO2 (four-centre transition state)
 *   variant:  NO + O2 ⇌ OONO, OONO + NO → ONOONO, ONOONO → 2 NO2
 * Lengths (Å): NO 1.15, O2 1.21, N–N of ONNO 2.26, NO2 1.19 and 134°.
 * O2 is drawn as O=O (paired bookkeeping); its real ground state is a triplet, see the caveats.
 */
const rad = Math.PI / 180;
const pol = (a: number): Vec3 => [Math.cos(a * rad), Math.sin(a * rad), 0];
interface G { n: number; y?: number; a1: number; r1: number; o3: Vec3 }
/** mirror-symmetric frame: N1 at (−n, y), O1 at angle a1 (deg) from +x, O3 given; N2, O2, O4 by reflection */
const sym = (g: G): Pos => {
  const N1: Vec3 = [-g.n, g.y ?? 0, 0];
  const O1 = vfrom(N1, pol(g.a1), g.r1);
  const m = (v: Vec3): Vec3 => [-v[0], v[1], v[2]];
  return { N1, O1, O3: g.o3, N2: m(N1), O2: m(O1), O4: m(g.o3) };
};
const NP: Vec3 = [-2.2, -0.3, 0];
const F: Pos[] = [
  sym({ n: 2.3, a1: 97, r1: 1.15, o3: [-0.605, -3.3, 0] }),
  sym({ n: 1.55, a1: 97, r1: 1.15, o3: [-0.605, -3.2, 0] }),
  sym({ n: 1.13, a1: 98, r1: 1.16, o3: [-0.605, -2.9, 0] }),
  sym({ n: 1.4, a1: 135, r1: 1.17, o3: [-0.75, -1.6, 0] }),
  sym({ n: 2.2, y: -0.3, a1: 151, r1: 1.19, o3: vfrom(NP, pol(-75), 1.19) }),
];

/* ---- shared electrons: n = lone pair of N, s = unpaired electron of N, a/b = pairs of O in the plane, c = third (π) pair, r4 = unpaired electron of O4 ---- */
const term = (o: string, n: string, hint: Vec3, ref?: string): Record<string, LpMode> => ({
  [o + 'a']: { away: n, ang: 60, az: 0, ...(ref ? { ref } : { hint }) }, [o + 'b']: { away: n, ang: 60, az: 180, ...(ref ? { ref } : { hint }) },
});
const defs = (o: string, spec: Record<string, LpMode>): LpDef[] => Object.entries(spec).map(([id, m]) => ({ id, atom: o, ...m }) as LpDef);
const X: Vec3 = [1, 0, 0];
const lps: LpDef[] = [
  { id: 'n1', atom: 'N1', dir: [-0.6, -0.8, 0] }, { id: 's1', atom: 'N1', toward: 'N2', e: 1 }, { id: 'n2', atom: 'N2', dir: [0.6, -0.8, 0] }, { id: 's2', atom: 'N2', toward: 'N1', e: 1 },
  ...defs('O1', term('O1', 'N1', X)), ...defs('O2', term('O2', 'N2', X)), ...defs('O3', term('O3', 'O4', [0, 1, 0])), ...defs('O4', term('O4', 'O3', [0, 1, 0])),
  { id: 'O1c', atom: 'O1', perp: ['N1', 'O3'], on: 0 }, { id: 'O2c', atom: 'O2', perp: ['N2', 'O4'], on: 0 }, { id: 'O3c', atom: 'O3', away: 'O4', on: 0 }, { id: 'O4c', atom: 'O4', away: 'O3', on: 0 },
];
/** electrons of the two NO2 molecules */
const no2Spec: Record<string, LpMode> = {
  s1: { opp: ['O1', 'O3'] }, s2: { opp: ['O2', 'O4'] }, ...term('O1', 'N1', X, 'O3'), ...term('O3', 'N1', X, 'O1'), ...term('O2', 'N2', X, 'O4'), ...term('O4', 'N2', X, 'O2'),
  O3c: { perp: ['N1', 'O1'] }, O4c: { perp: ['N2', 'O2'] },
};
const no2Bonds = { 'N1-O1': 1.5, 'N1-O3': 1.5, 'N2-O2': 1.5, 'N2-O4': 1.5, 'O3-O4': 0 };
const no2Q = { N1: '+', N2: '+', O1: '½−', O2: '½−', O3: '½−', O4: '½−' };
const no2Lp = { n1: 0, n2: 0, s1: 1, s2: 1, O1c: 0.5, O2c: 0.5, O3c: 0.5, O4c: 0.5 };
const RAD = { radicals: ['N1', 'N2'], exceptions: { N1: 'radical', N2: 'radical' } as const };

/** π* orbital of NO in the plane of the drawing; the lobe of N along `d` has phase 1 */
const pistar = (n: string, o: string, d: Vec3): Lobe[] => [
  { at: n, dir: d, len: 1.2, w: 0.85, ph: 1 }, { at: n, dir: vmul(d, -1), len: 1.0, w: 0.75, ph: -1 }, { at: o, dir: d, len: 0.7, w: 0.55, ph: -1 }, { at: o, dir: vmul(d, -1), len: 0.7, w: 0.55, ph: 1 },
];

/* ---------- variant: O2 takes up the two NO one after the other ---------- */
const U: Vec3 = [0, 0.63, 0.777];
const pl = (a: number): Vec3 => vadd([Math.cos(a * rad), 0, 0], vmul(U, Math.sin(a * rad)));
interface H { oo: number; no: number; x1?: number; r1?: number; o4N: number; n1?: Vec3; n2?: Vec3; b1?: number; b2?: number }
/** O3–O4 on the x axis; N1 below on the left at angle 252°, N2 on the right in the plane (x, U) at 72° */
const v = (h: H): Pos => {
  const O3: Vec3 = [-h.oo / 2, 0, 0];
  const O4: Vec3 = [h.oo / 2, 0, 0];
  const N1 = h.n1 ?? vfrom(O3, pol(252), h.no);
  const N2 = h.n2 ?? vfrom(O4, pl(72), h.o4N);
  return { O3, O4, N1, N2, O1: vfrom(N1, pol(h.b1 ?? 184), h.r1 ?? 1.16), O2: vfrom(N2, pl(h.b2 ?? 4), h.r1 ?? 1.16) };
};
const P1: Vec3 = [-2.1, -1.3, 0];
const P2: Vec3 = vadd([2.1, 0, 0], vmul(U, 1.3));
const V: Pos[] = [
  v({ oo: 1.21, no: 3.1, o4N: 3.6 }),
  v({ oo: 1.25, no: 2.0, o4N: 3.4 }),
  v({ oo: 1.32, no: 1.48, o4N: 3.1 }),
  v({ oo: 1.36, no: 1.46, o4N: 2.1 }),
  v({ oo: 1.42, no: 1.44, o4N: 1.44 }),
  v({ oo: 1.95, no: 1.3, o4N: 1.3, r1: 1.18 }),
  {
    N1: P1, O3: vfrom(P1, pol(62), 1.19), O1: vfrom(P1, pol(196), 1.19),
    N2: P2, O4: vfrom(P2, pl(242), 1.19), O2: vfrom(P2, pl(16), 1.19),
  },
];
const tetO = (o: string, a: string, b: string): Record<string, LpMode> => ({ [o + 'a']: { tet: [a, b], k: 0 }, [o + 'b']: { tet: [a, b], k: 1 } });
const viaNO3: Partial<ReactionBody> = {
  equation: '2NO + O₂ → 2NO₂（经 OONO）',
  view: { target: [0, 0, 0], dir: [0.1, 0.15, 1], dist: 10.5 },
  lps: [
    { id: 'n1', atom: 'N1', opp: ['O1', 'O3'] }, { id: 's1', atom: 'N1', toward: 'O3', e: 1 }, { id: 'n2', atom: 'N2', opp: ['O2', 'O4'] }, { id: 's2', atom: 'N2', toward: 'O4', e: 1 }, { id: 'r4', atom: 'O4', toward: 'N2', e: 1, on: 0 },
    ...defs('O1', term('O1', 'N1', X, 'O3')), ...defs('O2', term('O2', 'N2', X, 'O4')), ...defs('O3', term('O3', 'O4', [0, 0, 1])), ...defs('O4', term('O4', 'O3', [0, 0, 1])),
    { id: 'O1c', atom: 'O1', perp: ['N1', 'O3'], on: 0 }, { id: 'O2c', atom: 'O2', perp: ['N2', 'O4'], on: 0 }, { id: 'O3c', atom: 'O3', away: 'O4', on: 0 }, { id: 'O4c', atom: 'O4', away: 'O3', on: 0 },
  ],
  orbitals: [
    {
      id: 'o1', lobes: [
        { at: 'N1', toward: 'O3', len: 1.2, w: 0.85, ph: 1 }, { at: 'N1', away: 'O3', len: 0.9, w: 0.7, ph: -1 },
        { at: 'O3', toward: 'N1', len: 1.0, w: 0.75, ph: 1 }, { at: 'O3', away: 'N1', len: 1.0, w: 0.75, ph: -1 }, { at: 'O4', dir: pol(252), len: 1.0, w: 0.75, ph: -1 }, { at: 'O4', dir: pol(72), len: 1.0, w: 0.75, ph: 1 },
      ],
    },
    { id: 'o2', lobes: [{ at: 'N2', toward: 'O4', len: 1.2, w: 0.85, ph: 1 }, { at: 'N2', away: 'O4', len: 0.9, w: 0.7, ph: -1 }, { at: 'O4', toward: 'N2', len: 1.1, w: 0.8, ph: 1 }, { at: 'O4', away: 'N2', len: 0.9, w: 0.7, ph: -1 }] },
  ],
  arrows: [
    { id: 'a1', from: { lp: 's1' }, to: { bond: ['N1', 'O3'] }, side: [-1, 0, 0], half: true }, { id: 'a2', from: { bond: ['O3', 'O4'] }, to: { bond: ['N1', 'O3'] }, side: [1, -0.5, 0], half: true }, { id: 'a3', from: { bond: ['O3', 'O4'] }, to: { atom: 'O4' }, side: [0, 1, 0], half: true },
    { id: 'b1', from: { lp: 's2' }, to: { bond: ['O4', 'N2'] }, side: [1, 0, 0], half: true }, { id: 'b2', from: { lp: 'r4' }, to: { bond: ['O4', 'N2'] }, side: [-1, 0, 0], half: true },
    { id: 'c1', from: { bond: ['O3', 'O4'] }, to: { atom: 'O3' }, side: [0, 1, 0], half: true }, { id: 'c2', from: { bond: ['O3', 'O4'] }, to: { atom: 'O4' }, side: [0, -1, 0], half: true },
    { id: 'c3', from: { lp: 'n1' }, to: { atom: 'O3' }, side: [1, 0, 0], half: true }, { id: 'c4', from: { lp: 'n2' }, to: { atom: 'O4' }, side: [-1, 0, 0], half: true },
  ],
  keyframes: [
    {
      title: '反应物：NO、O₂ 与另一个 NO', ep: 0, pos: V[0], ...RAD, arrows: ['a1', 'a2', 'a3'], orbs: ['o1'],
      text: '另一种写法：O₂ 先与一个 NO 结合。O₂ 本来就有两个未成对电子，NO 有一个，配成一对后还剩一个。', orb: 'NO 的 SOMO 与 O₂ 的 π* 都是半满的，在 N 与 O 之间同相重叠。',
    },
    {
      title: '过渡态 1：N–O 键开始形成', ts: true, ep: 0.15, pos: V[1], arrows: ['a1', 'a2', 'a3'], orbs: ['o1'], bonds: { 'N1-O3': 0.5, 'O3-O4': 1.5 }, lp: { s1: 0.5, r4: 0.5 },
      text: 'N–O 键形成的同时，O–O 之间减少一根键。', orb: '两个半满的轨道配成一对电子。',
    },
    {
      title: '中间体 OONO', ep: 0.32, pos: V[2], radicals: ['O4', 'N2'], exceptions: { O4: 'radical', N2: 'radical' }, arrows: ['b1', 'b2'], orbs: ['o2'], bonds: { 'N1-O3': 1, 'O3-O4': 1 }, lp: { s1: 0, r4: 1 }, lpSpec: { ...tetO('O3', 'N1', 'O4') },
      text: '结合很弱，很快又分解，所以浓度极低。旧教材把这个组成为 NO₃ 的中间体统称 NO₃；它的稳定异构体是三个 O 都连在 N 上的硝酸根自由基。', orb: '末端 O 上的单电子与第二个 NO 的 SOMO 同相重叠。',
    },
    {
      title: '过渡态 2：第二个 NO 结合', ts: true, ep: 0.46, pos: V[3], arrows: ['b1', 'b2'], orbs: ['o2'], bonds: { 'O4-N2': 0.5 }, lp: { s2: 0.5, r4: 0.5 },
      text: '两个自由基配对。速率由 OONO 的浓度和 NO 的浓度决定，合起来仍然是 [NO]²[O₂]。', orb: '两个单电子进入新的 N–O 键。',
    },
    {
      title: '中间体 ONOONO', ep: 0.62, pos: V[4], arrows: ['c1', 'c2', 'c3', 'c4'], bonds: { 'O4-N2': 1 }, lp: { s2: 0, r4: 0 }, lpSpec: { ...tetO('O4', 'N2', 'O3') },
      text: '两个 NO 由一根弱的 O–O 键连在一起，所有电子都已成对。',
    },
    {
      title: '过渡态 3：O–O 键均裂', ts: true, ep: 0.78, pos: V[5], arrows: ['c1', 'c2', 'c3', 'c4'], bonds: { 'O3-O4': 0.5, 'N1-O3': 1.25, 'N2-O4': 1.25, 'N1-O1': 1.75, 'N2-O2': 1.75 }, lp: { n1: 0.5, n2: 0.5, s1: 0.5, s2: 0.5, O3c: 0.5, O4c: 0.5 },
      lpSpec: { s1: { opp: ['O1', 'O3'] }, s2: { opp: ['O2', 'O4'] } },
      text: 'O–O 键断开，每个 O 得到一个电子，同时 N 上的一个电子离域到 O 上。',
    },
    {
      title: '产物：两个 NO₂', ep: 1, pos: V[6], q: no2Q, ...RAD, bonds: no2Bonds, lp: no2Lp, lpSpec: no2Spec,
      text: '产物与经 N₂O₂ 的途径完全相同，总的速率方程也相同，所以只凭速率方程分不清走的是哪条路。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: '2NO + O₂' }, { id: 'TS1', x: 0.15, E: 0.63, type: 'TS', label: '‡' }, { id: 'I', x: 0.32, E: 0.55, type: 'I', label: 'OONO + NO' }, { id: 'TS2', x: 0.46, E: 0.59, type: 'TS', label: '第二个 NO 结合‡' },
      { id: 'I2', x: 0.62, E: 0.4, type: 'I', label: 'ONOONO' }, { id: 'TS3', x: 0.78, E: 0.47, type: 'TS', label: 'O–O 断开‡' }, { id: 'P', x: 1, E: 0.12, type: 'P', label: '2NO₂' },
    ],
  },
};

const at = (id: string): AtomDef => ({ id, el: id[0] });
const rx: Reaction = {
  id: 'no-oxidation',
  module: 'main-group-redox',
  equation: '2NO + O₂ → 2NO₂',
  netCharge: 0,
  view: { target: [0, -0.9, 0], dir: [0.12, 0.15, 1], dist: 10.5 },
  atoms: ['N1', 'O1', 'N2', 'O2', 'O3', 'O4'].map(at),
  bonds: [
    { a: 'N1', b: 'O1', o: 2 }, { a: 'N2', b: 'O2', o: 2 }, { a: 'O3', b: 'O4', o: 2 }, { a: 'N1', b: 'N2', o: 0 }, { a: 'N1', b: 'O3', o: 0 }, { a: 'N2', b: 'O4', o: 0 },
  ],
  centers: { u1: ['N1', 'O1', 'O3'], u2: ['N2', 'O2', 'O4'] },
  lps,
  orbitals: [
    { id: 'pp', lobes: [...pistar('N1', 'O1', [1, 0, 0]), ...pistar('N2', 'O2', [-1, 0, 0])] },
    {
      id: 'cy', lobes: [
        { at: 'N1', toward: 'O3', len: 1.15, w: 0.8, ph: 1 }, { at: 'N2', toward: 'O4', len: 1.15, w: 0.8, ph: -1 },
        { at: 'O3', dir: [-0.25, 0.97, 0], len: 1.05, w: 0.75, ph: 1 }, { at: 'O3', dir: [0.25, -0.97, 0], len: 1.05, w: 0.75, ph: -1 }, { at: 'O4', dir: [0.25, 0.97, 0], len: 1.05, w: 0.75, ph: -1 }, { at: 'O4', dir: [-0.25, -0.97, 0], len: 1.05, w: 0.75, ph: 1 },
      ],
      nodes: [{ between: ['O3', 'O4'], r: 0.7 }],
    },
  ],
  arrows: [
    { id: 'h1', from: { lp: 's1' }, to: { bond: ['N1', 'N2'] }, side: [0, 1, 0], half: true }, { id: 'h2', from: { lp: 's2' }, to: { bond: ['N1', 'N2'] }, side: [0, -1, 0], half: true },
    { id: 'd1', from: { lp: 'n1' }, to: { atom: 'O3' }, side: [-1, 0, 0] }, { id: 'd2', from: { lp: 'n2' }, to: { atom: 'O4' }, side: [1, 0, 0] },
    { id: 'e1', from: { bond: ['O3', 'O4'], off: [0, 0.2, 0] }, to: { atom: 'O3' }, side: [0, -1, 0] }, { id: 'e2', from: { bond: ['O3', 'O4'] }, to: { atom: 'O4' }, side: [0, -1, 0] },
    { id: 'g1', from: { bond: ['N1', 'N2'] }, to: { atom: 'N1' }, side: [0, 1, 0], half: true }, { id: 'g2', from: { bond: ['N1', 'N2'] }, to: { atom: 'N2' }, side: [0, 1, 0], half: true },
  ],
  keyframes: [
    {
      title: '反应物：两个 NO 与 O₂', ep: 0, pos: F[0], ...RAD, arrows: ['h1', 'h2'], orbs: ['pp'],
      text: 'NO 无色，有 11 个价电子，其中一个未成对。两个 NO 先互相靠近，O₂ 在旁边。', orb: 'NO 的未成对电子在 π* 轨道（SOMO）上，N 一端的瓣较大。两个 SOMO 在 N 与 N 之间同相重叠。',
    },
    {
      title: '过渡态 1：两个 NO 结合', ts: true, ep: 0.18, pos: F[1], arrows: ['h1', 'h2'], orbs: ['pp'], bonds: { 'N1-N2': 0.5 }, lp: { s1: 0.5, s2: 0.5 },
      text: '两个单电子配对，几乎没有能垒。', orb: '两个电子进入 N–N 之间的成键组合。',
    },
    {
      title: '中间体 N₂O₂：快速平衡', ep: 0.4, pos: F[2], arrows: ['d1', 'd2', 'e1', 'e2', 'g1', 'g2'], orbs: ['cy'], bonds: { 'N1-N2': 1 }, lp: { s1: 0, s2: 0 }, lpSpec: { n1: { toward: 'O3' }, n2: { toward: 'O4' } },
      text: 'N–N 键很长，约 2.3 Å，结合极弱，大多数 N₂O₂ 立刻又分解成两个 NO。只有少数在分解之前遇到 O₂。', orb: '两个 N 上孤对电子的反相组合，与 O₂ 的 π* 对称性相同，左右两处同时同相重叠。',
    },
    {
      title: '过渡态 2：O₂ 接到两个 N 上（决速步）', ts: true, ep: 0.62, pos: F[3], arrows: ['d1', 'd2', 'e1', 'e2', 'g1', 'g2'], orbs: ['cy'],
      bonds: { 'N1-N2': 0.5, 'O3-O4': 1, 'N1-O3': 0.5, 'N2-O4': 0.5 }, lp: { n1: 0.5, n2: 0.5, s1: 0.5, s2: 0.5, O3c: 0.5, O4c: 0.5 },
      text: '两根 N–O 键形成，O–O 键和 N–N 键断开。速率 = k[N₂O₂][O₂]，而 [N₂O₂] 与 [NO]² 成正比，所以总的速率方程是 k[NO]²[O₂]，三级反应。', orb: '电子流进 O₂ 的 π*，O–O 键减弱。',
    },
    {
      title: '产物：两个 NO₂', ep: 1, pos: F[4], q: no2Q, ...RAD, bonds: { ...no2Bonds, 'N1-N2': 0 }, lp: no2Lp, lpSpec: no2Spec,
      text: '生成红棕色的 NO₂。N 的氧化数从 +2 升到 +4，O₂ 中的 O 从 0 降到 −2。NO₂ 的两根 N–O 键等长，未成对电子主要在 N 上。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: '2NO + O₂' }, { id: 'TS1', x: 0.18, E: 0.62, type: 'TS', label: '‡' }, { id: 'I', x: 0.4, E: 0.51, type: 'I', label: 'N₂O₂ + O₂' }, { id: 'TS2', x: 0.62, E: 0.58, type: 'TS', label: '决速步‡' }, { id: 'P', x: 1, E: 0.12, type: 'P', label: '2NO₂' },
    ],
  },
  variantFactor: 'way',
  variants: { no3: viaNO3 },
  factors: [
    {
      id: 'way', label: '先与谁结合',
      options: [
        { label: '经 N₂O₂', text: '两个 NO 先快速结合成 N₂O₂，再与 O₂ 反应。教材中常见的写法。' },
        { label: '经 OONO（NO₃）', variant: 'no3', text: 'O₂ 先与一个 NO 快速、可逆地结合，再与第二个 NO 反应。得到的速率方程同样是 k[NO]²[O₂]。' },
      ],
    },
    {
      id: 't', label: '温度',
      options: [
        { label: '室温', text: '决速步的过渡态画得比反应物还略低：反应慢，不是因为能垒高，而是因为要三个分子先后凑到一起，机会很少。' },
        { label: '升温', text: '反应反而变慢，这在化学反应中很少见。第一步放热，升温使平衡移回 NO，N₂O₂ 更少；减少的影响超过了第二步加快的影响。能量图按能量画，不随温度改变。工业上氧化 NO 时因此要先冷却气体。' },
      ],
    },
    {
      id: 'c', label: 'NO 的浓度',
      options: [
        { label: '高浓度（工业上）', text: '速率与 [NO]² 成正比，NO 浓时几秒到几分钟就变成棕色。' },
        { label: '很低（大气中）', jump: 'ozone-no', text: 'NO 稀释一百倍，速率降到一万分之一。空气中痕量的 NO 与 O₂ 反应极慢，主要靠 O₃ 等氧化剂变成 NO₂。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：中间体是 N₂O₂ 还是 OONO（NO₃）。两种途径给出相同的速率方程，都能解释升温变慢，也有人把它当作三个分子一次碰撞的反应。实际上可能两者都有贡献（待核实）。',
    'O₂ 的基态有两个自旋平行的未成对电子（三重态），图中为了记清电子对，写成 O=O。两个 NO 各有一个未成对电子，两个 NO₂ 也各有一个，产物的总自旋可以与反应物一致，所以不需要中途翻转自旋。',
    '第二步画成两根 N–O 键同时形成，是简化；真实过程可能先接上一端（待核实）。',
    'N₂O₂ 的 N–N 距离取气相的大致数值（待核实）。NO₂ 中 O 上半透明的一对电子表示离域的 π 电子。',
    '能量图为定性示意。',
  ],
};
export default rx;
