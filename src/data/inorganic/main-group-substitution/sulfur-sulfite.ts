import type { LpDef, LpMode, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, coneDir, vadd, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { relax, type DistC } from '../../organic/helpers.ts';
import type { Pos } from '../helpers.ts';

/*
 * S8 + 2 SO3(2−): the first sulfite (sulfur N) opens the crown at S1, the second one (sulfur M) attacks S2 and sets free
 * thiosulfate S1–SO3(2−). Crown (D4d): S–S 2.06 Å, S–S–S 108°. S–O 1.50 Å.
 * Sulfite is drawn with one S=O and two S–O−; when the lone pair of S is used, one O− forms a second S=O.
 */
const RING = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `S${i}`);
const crownS: Pos = Object.fromEntries(RING.map((id, i) => {
  const a = 45 * i * D2R;
  return [id, [2.357 * Math.cos(a), 2.357 * Math.sin(a), i % 2 ? -0.497 : 0.497] as Vec3];
}));
/** SO3 group: sulfur q at c, its lone pair (or new bond) along d */
const so3 = (q: string, c: Vec3, d: Vec3): Pos => ({ [q]: c, ...Object.fromEntries([0, 120, 240].map((az, i) => [`${q}${i + 1}`, vfrom(c, coneDir(vmul(d, -1), [0, 0, 1], 72, az), 1.5)])) });
const dirOf = (p: Pos, a: string, b: string) => vnorm(vsub(p[b], p[a]));
/** direction from which `at` is attacked: opposite to `lv`, bent a little away from `nb` */
const back = (p: Pos, at: string, lv: string, nb: string): Vec3 => vnorm(vsub(dirOf(p, lv, at), vmul(dirOf(p, at, nb), 0.3)));
const chain = (skip: string[]): DistC[] => RING.map((s, i) => [s, RING[(i + 1) % 8], 2.06] as DistC).filter(([a, b]) => !skip.includes(a + b));
const oxo = (q: string): DistC[] => [1, 2, 3].map((k) => [q, `${q}${k}`, 1.5]);
const ang = Object.fromEntries([...RING, 'N', 'M'].map((s) => [s, 108]));

const dN = back(crownS, 'S1', 'S8', 'S2');
const dM = back(crownS, 'S2', 'S1', 'S3');
const place = (q: string, p: Pos, at: string, d: Vec3, r: number) => so3(q, vfrom(p[at], d, r), vmul(d, -1));
const f0: Pos = { ...crownS, ...place('N', crownS, 'S1', dN, 3.6), ...place('M', crownS, 'S2', dM, 5.6) };
const f1 = relax({ ...f0, ...place('N', crownS, 'S1', dN, 2.6) }, [...chain(['S8S1']), ...oxo('N'), ...oxo('M')], { ang, extra: [['N', 'S1', 2.6], ['S1', 'S8', 2.45], ['M', 'S2', 5.4]], iters: 400 });
/* chain: the two ends drift apart */
const push = (p: Pos, d: Record<string, Vec3>): Pos => ({ ...p, ...Object.fromEntries(Object.entries(d).map(([k, v]) => [k, vadd(p[k], v)])) });
const f2 = relax(push({ ...f1, ...place('N', f1, 'S1', back(f1, 'S1', 'S8', 'S2'), 2.12) }, { S8: [-0.6, -1.4, -0.6], S7: [-0.5, -0.6, -0.2] }),
  [...chain(['S8S1']), ['N', 'S1', 2.12], ...oxo('N'), ...oxo('M')], { ang, extra: [['S1', 'S8', 4.6], ['M', 'S2', 4.6]], iters: 600 });
const f3 = relax({ ...f2, ...place('M', f2, 'S2', back(f2, 'S2', 'S1', 'S3'), 2.6) }, [...chain(['S8S1', 'S1S2']), ['N', 'S1', 2.08], ...oxo('N'), ...oxo('M')],
  { ang, extra: [['S1', 'S2', 2.5], ['M', 'S2', 2.6], ['S1', 'S8', 5]], iters: 500 });
const away = dirOf(f3, 'S2', 'S1');
const f4 = relax(push({ ...f3, ...place('M', f3, 'S2', back(f3, 'S2', 'S1', 'S3'), 2.12) }, Object.fromEntries(['S1', 'N', 'N1', 'N2', 'N3'].map((k) => [k, vmul(away, 2.2)]))),
  [...chain(['S8S1', 'S1S2']), ['N', 'S1', 2.02], ['M', 'S2', 2.12], ...oxo('N'), ...oxo('M')], { ang, extra: [['S1', 'S2', 4.7]], iters: 600 });

const Y: Vec3 = [0, 1, 0];
const oLps = (o: string, q: string, n3: number): LpDef[] => [0, 1, 2].map((k) => ({ id: `${o}${'abc'[k]}`, atom: o, away: q, ang: 70, az: 120 * k, ...(k === 2 ? { on: n3 } : {}) }));
const so3Lps = (q: string, at: string): LpDef[] => [{ id: `l${q}`, atom: q, toward: at }, ...oLps(`${q}1`, q, 0), ...oLps(`${q}2`, q, 1), ...oLps(`${q}3`, q, 1)];
const tet = (a: string, b: string, k: 0 | 1): LpMode => ({ tet: [a, b], k });
const sn = (nu: string, at: string, lv: string) => ({
  id: `sn${at}`,
  lobes: [
    { at: nu, toward: at, len: 1.5, w: 0.9, ph: 1 as const }, { at, toward: nu, len: 1.3, w: 0.9, ph: 1 as const }, { at, toward: lv, len: 0.65, w: 0.5, ph: -1 as const },
    { at: lv, toward: at, len: 0.7, w: 0.5, ph: 1 as const }, { at: lv, away: at, len: 1.1, w: 0.75, ph: -1 as const },
  ],
  nodes: [{ between: [at, lv] as [string, string], r: 0.7 }],
});

const rx: Reaction = {
  id: 'sulfur-sulfite',
  module: 'main-group-substitution',
  equation: 'S₈ + 2SO₃²⁻ → S₂O₃²⁻ + ⁻S–S₆–SO₃⁻（继续下去：S₈ + 8SO₃²⁻ → 8S₂O₃²⁻）',
  netCharge: -4,
  view: { target: [1.0, 1.2, 0], dir: [-0.13, 0.31, 0.94], dist: 16 },
  atoms: [...RING.map((id) => ({ id, el: 'S' })), ...['N', 'M'].flatMap((q) => [{ id: q, el: 'S', lab: 'S' }, ...[1, 2, 3].map((k) => ({ id: `${q}${k}`, el: 'O', lab: 'O' }))])],
  bonds: [
    ...RING.map((s, i) => ({ a: s, b: RING[(i + 1) % 8], o: 1 })), { a: 'N', b: 'S1', o: 0 }, { a: 'M', b: 'S2', o: 0 },
    ...['N', 'M'].flatMap((q) => [{ a: q, b: `${q}1`, o: 2 }, { a: q, b: `${q}2`, o: 1 }, { a: q, b: `${q}3`, o: 1 }]),
  ],
  lps: [
    ...RING.flatMap((s, i) => [0, 1].map((k) => ({ id: `${s}${'ab'[k]}`, atom: s, tet: [RING[(i + 7) % 8], RING[(i + 1) % 8]] as [string, string], k: k as 0 | 1 }))),
    { id: 'S8c', atom: 'S8', toward: 'S1', on: 0 }, { id: 'S1c', atom: 'S1', toward: 'S2', on: 0 }, ...so3Lps('N', 'S1'), ...so3Lps('M', 'S2'),
  ],
  orbitals: [sn('N', 'S1', 'S8'), sn('M', 'S2', 'S1')],
  arrows: [
    { id: 'a1', from: { lp: 'lN' }, to: { atom: 'S1' }, side: [-1, 0.4, 0] }, { id: 'b1', from: { bond: ['S1', 'S8'] }, to: { atom: 'S8' }, side: [1, 0, 0] }, { id: 'c1', from: { lp: 'N3c' }, to: { bond: ['N', 'N3'] }, side: Y, bend: 0.8 },
    { id: 'a2', from: { lp: 'lM' }, to: { atom: 'S2' }, side: Y }, { id: 'b2', from: { bond: ['S2', 'S1'] }, to: { atom: 'S1' }, side: Y }, { id: 'c2', from: { lp: 'M3c' }, to: { bond: ['M', 'M3'] }, side: Y, bend: 0.8 },
  ],
  keyframes: [
    {
      title: '反应物：S₈ 环与两个 SO₃²⁻', ep: 0, pos: f0, q: { N2: '−', N3: '−', M2: '−', M3: '−' }, arrows: ['a1', 'b1', 'c1'], orbs: ['snS1'],
      text: 'S₈ 是皇冠形的八元环，由较弱的 S–S 单键连成。亚硫酸根的 S 上有一对孤对电子，体积大、易极化，是软的亲核试剂；S–S 键正好是软的亲电中心。',
      orb: '亚硫酸根 S 的孤对电子（HOMO）沿 S–S 键的延长线，与 S–S 的 σ*（LUMO）同相重叠。S–S 键弱，σ* 能量低，容易接受电子。',
    },
    {
      title: '过渡态 1：开环', ts: true, ep: 0.2, pos: f1, q: { N2: '−', N3: 'δ−', S8: 'δ−', M2: '−', M3: '−' }, arrows: ['a1', 'b1', 'c1'], orbs: ['snS1'], bonds: { 'N-S1': 0.5, 'S8-S1': 0.5, 'N-N3': 1.5 }, lp: { lN: 0.5, S8c: 0.5, N3c: 0.5 },
      lpSpec: { S1a: tet('N', 'S2', 0), S1b: tet('N', 'S2', 1) },
      text: '像碳上的 SN2 一样，进攻和断键同时发生，进攻的 S 和离去的 S 在被进攻的 S 两侧，接近一条直线。', orb: '电子流进 S–S 的 σ*，这条 S–S 键随之断开。',
    },
    {
      title: '开链的多硫物种', ep: 0.45, pos: f2, q: { N2: '−', S8: '−', M2: '−', M3: '−' }, arrows: ['a2', 'b2', 'c2'], orbs: ['snS2'], bonds: { 'N-S1': 1, 'S8-S1': 0, 'N-N3': 2 }, lp: { lN: 0, S8c: 1, N3c: 0 },
      lpSpec: { S8a: { away: 'S7', ang: 70.5, az: 0 }, S8b: { away: 'S7', ang: 70.5, az: 120 }, S8c: { away: 'S7', ang: 70.5, az: 240 } },
      text: '环打开成一条链：一端是 –SO₃⁻，另一端是带负电的 S。链上的 S–S 键比环上的更容易被进攻，所以开环以后反应会一路进行下去。',
      orb: '第二个亚硫酸根进攻紧挨着 S–SO₃ 的那个 S，与下一条 S–S 键的 σ* 重叠。',
    },
    {
      title: '过渡态 2：切下一个硫代硫酸根', ts: true, ep: 0.7, pos: f3, q: { N2: '−', S8: '−', S1: 'δ−', M2: '−', M3: 'δ−' }, arrows: ['a2', 'b2', 'c2'], orbs: ['snS2'], bonds: { 'M-S2': 0.5, 'S1-S2': 0.5, 'M-M3': 1.5 }, lp: { lM: 0.5, S1c: 0.5, M3c: 0.5 },
      lpSpec: { S2a: tet('M', 'S3', 0), S2b: tet('M', 'S3', 1) },
      text: '离去的是 S₂O₃²⁻。它的负电荷分散在 S 和三个 O 上，很稳定，是好的离去基团。', orb: '又一次从背面进攻 S–S 的 σ*。',
    },
    {
      title: '产物：S₂O₃²⁻ 与缩短的链', ep: 1, pos: f4, q: { N2: '−', S1: '−', S8: '−', M2: '−' }, bonds: { 'M-S2': 1, 'S1-S2': 0, 'M-M3': 2 }, lp: { lM: 0, S1c: 1, M3c: 0 },
      lpSpec: { S1a: { away: 'N', ang: 70.5, az: 0 }, S1b: { away: 'N', ang: 70.5, az: 120 }, S1c: { away: 'N', ang: 70.5, az: 240 } },
      text: '得到第一个硫代硫酸根，链短了一个 S，末端又是 –SO₃⁻，和上一步的结构一样，所以可以重复，直到 8 个 S 全部变成 S₂O₃²⁻。中心的 S 原来在亚硫酸根里，外侧的 S 来自单质硫。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: 'S₈ + SO₃²⁻' }, { id: 'TS1', x: 0.2, E: 0.92, type: 'TS', label: '开环‡' }, { id: 'I', x: 0.45, E: 0.55, type: 'I', label: '开链' },
      { id: 'TS2', x: 0.7, E: 0.76, type: 'TS', label: '断链‡' }, { id: 'P', x: 1, E: 0.25, type: 'P', label: 'S₂O₃²⁻' },
    ],
  },
  factors: [
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: '碱性', text: '亚硫酸根以 SO₃²⁻ 存在，亲核性强；加热煮沸时反应顺利进行。' },
        { label: '酸性', dE: { TS1: 0.12, TS2: 0.12, I: 0.12, P: 0.45 }, text: 'SO₃²⁻ 变成 HSO₃⁻ 和 SO₂，亲核性下降；产物 S₂O₃²⁻ 在酸中又会分解成 S 和 SO₂，反应反过来进行。' },
      ],
    },
    {
      id: 'nu', label: '亲核试剂',
      options: [
        { label: 'SO₃²⁻', text: '得到 S₂O₃²⁻。' },
        { label: 'CN⁻', dE: { P: -0.05 }, text: '同样的机理：CN⁻ 打开 S₈ 环，再逐个切下 S，得到 SCN⁻。' },
      ],
    },
  ],
  caveats: [
    '只画出开环和第一次断链；后面的断链相同，不再重复。',
    'S–O 键画成一个双键、两个单键，是共振式之一；实际上亚硫酸根的三条 S–O 键等长。',
    '开链后的构象很多，图中只取一种。键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
