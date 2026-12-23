import type { AtomDef, BondDef, CycleDef, Keyframe, LpDef, LpMode, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { vfrom, vlen, vsub } from '../../../engine/geom.ts';
import { ammonia, sigmaStar, type Pos } from '../helpers.ts';

/*
 * NH3 + O2 → NO + H2O on platinum. One Pt(111) layer of 14 atoms in the xz plane (rows A at z = 0, B in front, C behind; Pt–Pt 2.77 Å).
 * O2 lies down on A2–A3 and splits into O1 (left) and O2 (right). NH3 sits on B3; O1 takes H1 and H2 and leaves as water, O2 takes H3.
 * The N atom in the hollow A2–A3–C3 then meets
 *   default:       the older oxygen atom O3 → NO;    variant 'n2': another N atom, M → N2.  Both start in the same hollow at the back left.
 * Bonds N–Pt and O–Pt are ordinary shared bonds, except: third bond of an O atom, NH3, the second bond of NH2 and N2 (donor bonds).
 * Lengths (Å): Pt–N 1.9–2.1, Pt–O 2.05, O–O 1.21 / 1.41, N–O 1.17, N–N 1.10, N–H 1.02, O–H 0.97.
 */
const a = 2.77;
const w = (a * Math.sqrt(3)) / 2;
const SURF: Pos = {
  ...Object.fromEntries([-1.5, -0.5, 0.5, 1.5].map((k, i) => [`A${i + 1}`, [a * k, 0, 0] as Vec3])),
  ...Object.fromEntries([-2, -1, 0, 1, 2].flatMap((k, i) => [[`B${i + 1}`, [a * k, 0, w] as Vec3], [`C${i + 1}`, [a * k, 0, -w] as Vec3]])),
};
const SID = Object.keys(SURF);
const Y: Vec3 = [0, 1, 0];
const D: Vec3 = [0, -1, 0];
const X: Vec3 = [1, 0, 0];
const MX: Vec3 = [-1, 0, 0];
type Tail = 'O' | 'N';

interface G { N: Vec3; h: [Vec3, Vec3, Vec3]; O1: Vec3; O2: Vec3; K?: Vec3 }
const HK: Vec3 = [-1.5 * a, 1.28, -w + 0.8];
const at = (P: Vec3, d: Vec3, r: number): Vec3 => vfrom(P, d, r);
const am = (N: Vec3, h: Vec3): [Vec3, Vec3, Vec3] => { const p = ammonia('N', N, D, 0, h); return [p.Na, p.Nb, p.Nc]; };
const LO: Vec3 = [-a, 1.28, 0.8];
const RO: Vec3 = [a, 1.28, 0.8];
const gasN: Vec3 = [3.4, 4.6, 1.6];
const gh = am(gasN, [-1, 0, 0.3]);
const n0: Vec3 = [0, 2.1, w];
const nh3 = am(n0, [-1, 0, 0.12]);
const n1: Vec3 = [0.68, 1.55, 1.2];
const oh1: Vec3 = [-2.25, 1.78, 0.55];
const n2: Vec3 = [0, 1.45, 0.05];
const wat: Vec3 = [-3.7, 4.5, 0.9];
const oh2: Vec3 = [3.35, 1.86, 0.45];
const n3: Vec3 = [0, 1.2, -0.8];
const hw: [Vec3, Vec3] = [at(wat, [0.75, 0.55, 0.2], 0.97), at(wat, [-0.85, 0.5, 0.2], 0.97)];
const ho2 = at(oh2, [-0.3, 0.95, 0.1], 0.97);
const G0: G[] = [
  { N: gasN, h: gh, O1: [-0.6, 4.4, 0], O2: [0.6, 4.4, 0] },
  { N: gasN, h: gh, O1: [-0.64, 2.75, 0], O2: [0.64, 2.75, 0] },
  { N: gasN, h: gh, O1: [-0.705, 1.93, 0], O2: [0.705, 1.93, 0] },
  { N: gasN, h: gh, O1: [-1.02, 1.95, 0.1], O2: [1.02, 1.95, 0.1] },
  { N: gasN, h: gh, O1: LO, O2: RO },
  { N: [0.6, 3.0, 2.3], h: am([0.6, 3.0, 2.3], [-1, 0, 0]), O1: LO, O2: RO },
  { N: n0, h: nh3, O1: LO, O2: RO },
  { N: [0.15, 1.85, 1.95], h: [[-1.08, 1.72, 1.55], at([0.15, 1.85, 1.95], [0.1, 0.85, 0.5], 1.02), at([0.15, 1.85, 1.95], [0.8, 0.55, -0.3], 1.02)], O1: [-2.25, 1.55, 1.15], O2: RO },
  { N: n1, h: [at(oh1, [0.15, 0.97, 0.15], 0.97), at(n1, [-0.62, 0.55, 0.45], 1.02), at(n1, [0.7, 0.6, -0.35], 1.02)], O1: oh1, O2: RO },
  { N: [0.25, 1.6, 0.6], h: [at([-2.15, 2.05, 0.6], [-0.45, 0.88, 0.1], 0.97), [-0.97, 1.9, 0.62], at([0.25, 1.6, 0.6], [0.35, 0.93, 0], 1.02)], O1: [-2.15, 2.05, 0.6], O2: RO },
  { N: n2, h: [hw[1], hw[0], at(n2, [0.15, 1, 0], 1.02)], O1: wat, O2: RO },
  { N: [0.12, 1.42, -0.25], h: [hw[1], hw[0], [1.33, 1.98, 0.15]], O1: wat, O2: [2.45, 1.62, 0.5] },
  { N: n3, h: [hw[1], hw[0], ho2], O1: wat, O2: oh2 },
];
const TAIL: Record<Tail, G[]> = {
  O: [
    { ...G0[12], N: [-0.45, 1.55, -0.65], K: [-1.9, 1.98, -0.9] },
    { ...G0[12], N: [-1.3, 1.92, 0], K: [-2.3, 2.53, -0.1] },
    { ...G0[12], N: [-1.1, 2.75, 0.1], K: [-2.05, 3.42, 0] },
    { ...G0[12], N: [-0.5, 4.3, 0], K: [-1.45, 4.95, 0] },
  ],
  N: [
    { ...G0[12], N: [-0.35, 2.0, -0.35], K: [-1.8, 1.75, -0.6] },
    { ...G0[12], N: [-0.95, 2.93, 0], K: [-1.385, 1.9, 0] },
    { ...G0[12], N: [-0.85, 3.62, 0], K: [-1.25, 2.59, 0] },
    { ...G0[12], N: [-0.4, 5.0, 0], K: [-0.8, 3.97, 0] },
  ],
};
const pos = (g: G): Pos => ({ N: g.N, H1: g.h[0], H2: g.h[1], H3: g.h[2], O1: g.O1, O2: g.O2, K: g.K ?? HK, ...SURF });

const near = (p: Vec3, q: Vec3) => vlen(vsub(p, q)) < a * 1.02;
const pt = (n: string, o: number, ...m: string[]): BondDef[] => m.map((s) => ({ a: s, b: n, o }));
const lpd = (atom: string, m: Record<string, LpMode>, on = 1): LpDef[] => Object.entries(m).map(([id, s]) => ({ id, atom, on, ...s }) as LpDef);
const end = (id: string, x: string, hint: Vec3): Record<string, LpMode> => ({ [`${id}1`]: { away: x, ang: 62, az: 0, hint }, [`${id}2`]: { away: x, ang: 62, az: 180, hint } });
const two = (id: string, x: string, y: string): Record<string, LpMode> => ({ [`${id}1`]: { tet: [x, y], k: 0 }, [`${id}2`]: { tet: [x, y], k: 1 } });

function body(t: Tail): Pick<ReactionBody, 'equation' | 'atoms' | 'bonds' | 'lps' | 'keyframes' | 'profile' | 'cycle' | 'simplified'> {
  const O = t === 'O';
  const g = [...G0, ...TAIL[t]].map(pos);
  const atoms: AtomDef[] = [
    { id: 'N', el: 'N' }, { id: 'H1', el: 'H' }, { id: 'H2', el: 'H' }, { id: 'H3', el: 'H' }, { id: 'O1', el: 'O' }, { id: 'O2', el: 'O' }, { id: 'K', el: t }, ...SID.map((id) => ({ id, el: 'Pt', lab: '' })),
  ];
  const bonds: BondDef[] = [
    { a: 'O1', b: 'O2', o: 2 }, { a: 'N', b: 'H1', o: 1 }, { a: 'N', b: 'H2', o: 1 }, { a: 'N', b: 'H3', o: 1 }, { a: 'O1', b: 'H1', o: 0 }, { a: 'O1', b: 'H2', o: 0 }, { a: 'O2', b: 'H3', o: 0 }, { a: 'N', b: 'K', o: 0 },
    ...pt('O1', 0, 'A2', 'A1'), { a: 'B2', b: 'O1', o: 0, dative: 'O1' }, ...pt('O2', 0, 'A3', 'A4'), { a: 'B4', b: 'O2', o: 0, dative: 'O2' },
    { a: 'B3', b: 'N', o: 0, dative: 'N' }, ...pt('N', 0, 'A3', 'A2', 'C3'), ...pt('K', 1, 'A1', 'C2'), { a: 'C1', b: 'K', o: 1, ...(O ? { dative: 'K' } : {}) },
    ...(O ? [] : [{ a: 'A2', b: 'K', o: 0, dative: 'K' }]),
    ...SID.flatMap((s, i) => SID.slice(i + 1).filter((u) => near(SURF[s], SURF[u])).map((u) => ({ a: s, b: u, o: 1 }))),
  ];
  const lps: LpDef[] = [
    ...lpd('O1', end('p', 'O2', Y)), ...lpd('O2', end('q', 'O1', Y)), { id: 'n', atom: 'N', opp: ['H1', 'H2', 'H3'] }, { id: 'k1', atom: 'K', dir: Y }, ...(O ? [{ id: 'k2', atom: 'K', dir: [-0.6, 0.8, 0], on: 0 } as LpDef, { id: 'r', atom: 'N', dir: [0.87, 0, 0.5], e: 1, on: 0 } as LpDef] : []),
  ];
  const head: Keyframe[] = [
    {
      title: '起点：铂表面、NH₃ 与 O₂', ep: 0, pos: g[0], arrows: ['o1', 'o2'], orbs: ['oo'],
      text: `下面淡色的一层是铂表面，连线只表示原子相邻。左后方的 ${O ? 'O 原子来自更早解离的 O₂' : 'N 原子来自另一个已经脱去 H 的 NH₃'}。`,
      orb: 'O₂ 躺着靠近表面。Pt 的满 d 轨道与 O₂ 的 π* 同相重叠，电子进入 π*，O–O 键变弱。',
    },
    { title: '过渡态 1：O₂ 吸附', ts: true, ep: 0.06, pos: g[1], arrows: ['o1', 'o2'], orbs: ['oo'], bonds: { 'O1-O2': 1.5, 'A2-O1': 0.5, 'A3-O2': 0.5 }, text: 'O₂ 的吸附几乎没有能垒，图中的小峰只是示意。', orb: '两个 O 各对着一个 Pt。' },
    { title: '吸附的 O₂（过氧型）', ep: 0.12, pos: g[2], arrows: ['s1', 's2'], orbs: ['oo'], bonds: { 'O1-O2': 1, 'A2-O1': 1, 'A3-O2': 1 }, lpSpec: { ...two('p', 'A2', 'O2'), ...two('q', 'A3', 'O1') }, text: '两个 O 各与一个 Pt 成键，O–O 之间只剩单键，像过氧化物。', orb: '更多电子进入 O–O 的反键轨道，O–O 键接近断开。' },
    { title: '过渡态 2：O–O 键断开', ts: true, ep: 0.18, pos: g[3], arrows: ['s1', 's2'], bonds: { 'O1-O2': 0.5 }, lp: { p2: 0.6, q2: 0.6 }, text: 'O–O 键断开，两个 O 分别与更多的 Pt 结合。' },
    {
      title: '两个吸附的 O 原子', ep: 0.25, pos: g[4], arrows: ['d'], bonds: { 'O1-O2': 0, 'A1-O1': 1, 'B2-O1': 1, 'A4-O2': 1, 'B4-O2': 1 }, lp: { p2: 0, q2: 0 }, lpSpec: { p1: { dir: Y }, q1: { dir: Y } },
      text: '每个 O 落在三个 Pt 之间。它带有较多负电荷，是碱，可以夺取 NH₃ 的 H。',
    },
    { title: '过渡态 3：NH₃ 靠近', ts: true, ep: 0.31, pos: g[5], arrows: ['d'], bonds: { 'B3-N': 0.5 }, lp: { n: 0.5 }, lpSpec: { n: { toward: 'B3' } }, text: 'NH₃ 用 N 的孤对电子与 Pt 结合，几乎没有能垒。' },
    { title: '吸附的 NH₃', ep: 0.37, pos: g[6], arrows: ['x1', 'y1', 'z1'], orbs: ['ht'], bonds: { 'B3-N': 1 }, lp: { n: 0 }, text: 'NH₃ 立在一个 Pt 上，一根 N–H 键指向旁边的 O。', orb: 'O 的孤对电子与 N–H 的 σ* 同相重叠，N–H 键变弱。' },
    {
      title: '过渡态 4：O 夺取第一个 H', ts: true, ep: 0.43, pos: g[7], arrows: ['x1', 'y1', 'z1'], orbs: ['ht'], bonds: { 'N-H1': 0.5, 'O1-H1': 0.5, 'A3-N': 0.4, 'A1-O1': 0.4, 'B2-O1': 0.5 }, lp: { p1: 0.6, p2: 0.4 },
      text: '在干净的铂上，NH₃ 很难直接断开 N–H 键。有 O 帮忙时，断键的同时形成 O–H 键，能垒明显降低。', orb: 'O–H 键形成，N–H 键断开。N 上的电子对用来与 Pt 成键。',
    },
    {
      title: '吸附的 NH₂ 与 OH', ep: 0.49, pos: g[8], arrows: ['x2', 'y2', 'z2'], bonds: { 'N-H1': 0, 'O1-H1': 1, 'A3-N': 1, 'A1-O1': 0, 'B2-O1': 0, 'A2-O1': 1 }, lp: { p1: 1, p2: 1 }, lpSpec: two('p', 'A2', 'H1'),
      text: 'NH₂ 搭在两个 Pt 之间。旁边的 OH 还能再夺取一个 H。',
    },
    { title: '过渡态 5：OH 夺取第二个 H', ts: true, ep: 0.55, pos: g[9], arrows: ['x2', 'y2', 'z2'], bonds: { 'N-H2': 0.5, 'O1-H2': 0.5, 'A2-N': 0.4, 'B3-N': 0.4, 'A2-O1': 0.4 }, lp: { p1: 0.6 }, text: 'OH 变成 H₂O，与铂的结合变得很弱。' },
    {
      title: '吸附的 NH，H₂O 离开', ep: 0.61, pos: g[10], arrows: ['x3', 'y3', 'z3'], bonds: { 'N-H2': 0, 'O1-H2': 1, 'A2-N': 1, 'B3-N': 0, 'A2-O1': 0 }, lp: { p1: 1, n: 1 }, lpSpec: { ...two('p', 'H1', 'H2'), n: { dir: [-0.55, 0.35, 0.75] } },
      text: '水在高温下立刻脱附，图中把形成水和脱附合成一步。剩下的 NH 连着两个 Pt。',
    },
    { title: '过渡态 6：另一个 O 夺取第三个 H', ts: true, ep: 0.67, pos: g[11], arrows: ['x3', 'y3', 'z3'], bonds: { 'N-H3': 0.5, 'O2-H3': 0.5, 'C3-N': 0.4, 'A3-O2': 0.4, 'B4-O2': 0.5 }, lp: { q1: 0.6, q2: 0.4 }, text: '同样是 O 帮忙断开 N–H 键。' },
    {
      title: '吸附的 N 原子', ep: 0.74, pos: g[12], arrows: O ? ['j1', 'j2', 'j3'] : ['j1', 'j4', 'j5'], orbs: ['nk'], bonds: { 'N-H3': 0, 'O2-H3': 1, 'C3-N': 1, 'A3-O2': 0, 'B4-O2': 0 }, lp: { q1: 1, q2: 1 }, lpSpec: { ...two('q', 'A4', 'H3'), n: { dir: Y } },
      text: `三个 H 都脱去了，N 落在三个 Pt 之间。这里是岔路口：遇到 O 生成 NO，遇到另一个 N 生成 N₂。${O ? '表面上 O 多，' : '表面上 O 少、N 多，'}图中走${O ? '第一条' : '第二条'}。`,
      orb: `N 的轨道与${O ? ' O ' : '另一个 N '}的轨道同相重叠，形成 N–${t} 键，同时放开几个 Pt。`,
    },
  ];
  const tail: Keyframe[] = O
    ? [
        { title: '过渡态 7：N–O 键形成', ts: true, ep: 0.81, pos: g[13], arrows: ['j1', 'j2', 'j3'], orbs: ['nk'], bonds: { 'N-K': 1, 'A3-N': 0.5, 'C3-N': 0.5, 'A1-K': 0.3, 'C2-K': 0.4, 'C1-K': 0.3 }, lp: { k2: 0.4 }, text: 'N 和 O 都要先离开原来结合牢固的位置，所以能垒较高。', orb: '电子对从 N–Pt 键和 O–Pt 键移到 N 与 O 之间。' },
        { title: '吸附的 NO', ep: 0.88, pos: g[14], arrows: ['e1', 'e2'], bonds: { 'N-K': 2, 'A3-N': 0, 'C3-N': 0, 'A1-K': 0, 'C2-K': 0, 'C1-K': 0 }, lp: { k2: 1 }, lpSpec: { ...end('k', 'N', [0, 0, 1]), n: { opp: ['A2', 'K'] } }, text: 'NO 用 N 端与一个 Pt 结合，Pt–N–O 是弯的。NO 也可以立在三个 Pt 之间。' },
        { title: '过渡态 8：NO 脱附', ts: true, ep: 0.94, pos: g[15], arrows: ['e1', 'e2'], bonds: { 'A2-N': 0.5 }, lp: { r: 0.5 }, text: 'NO 与铂的结合相当强，要在高温下才容易脱附。Pt–N 键均裂，N 带走一个电子。' },
        {
          title: '产物：NO 与 H₂O', ep: 1, pos: g[16], radicals: ['N'], exceptions: { N: 'radical' }, bonds: { 'A2-N': 0 }, lp: { r: 1 }, lpSpec: { n: { away: 'K', ang: 55, az: 0, hint: D }, r: { away: 'K', ang: 55, az: 180, hint: D } },
          text: 'NO 有一个单电子。留在表面上的 OH 两两结合，变成 H₂O 和 O，O 再参加反应。四个这样的循环合起来，再用一个 O₂ 补足表面上的 O，总反应就是 4NH₃ + 5O₂ → 4NO + 6H₂O。',
        },
      ]
    : [
        { title: '过渡态 7：N–N 键形成', ts: true, ep: 0.81, pos: g[13], arrows: ['j1', 'j4', 'j5'], orbs: ['nk'], bonds: { 'N-K': 1.2, 'A2-N': 0.5, 'A3-N': 0.4, 'C3-N': 0.4, 'A1-K': 0.3, 'C2-K': 0.4, 'C1-K': 0.3 }, text: '两个 N 原子靠近。逐步断开各自的 N–Pt 键，形成 N–N 键。', orb: '电子对从 N–Pt 键移到两个 N 之间，最后形成三键。' },
        { title: '吸附的 N₂', ep: 0.88, pos: g[14], arrows: ['e3'], bonds: { 'N-K': 3, 'A2-N': 0, 'A3-N': 0, 'C3-N': 0, 'A1-K': 0, 'C2-K': 0, 'C1-K': 0, 'A2-K': 1 }, lp: { k1: 0 }, lpSpec: { n: { away: 'K' }, k1: { toward: 'A2' } }, text: 'N≡N 键非常强，能量降低很多。N₂ 与铂的结合很弱。' },
        { title: '过渡态 8：N₂ 脱附', ts: true, ep: 0.94, pos: g[15], arrows: ['e3'], bonds: { 'A2-K': 0.5 }, lp: { k1: 0.5 }, text: 'N₂ 很快离开。' },
        { title: '副产物：N₂ 与 H₂O', ep: 1, pos: g[16], bonds: { 'A2-K': 0 }, lp: { k1: 1 }, lpSpec: { k1: { away: 'N' } }, text: '这条路的总反应是 4NH₃ + 3O₂ → 2N₂ + 6H₂O。N₂ 更稳定，但不能用来制硝酸，所以工业上要避免它。' },
      ];
  const cycle: CycleDef = {
    title: 'Pt 表面',
    nodes: [
      { id: 'o', label: '吸附的 O', ox: 'Pt', ep: 0 }, { id: 'nh3', label: '吸附的 NH₃', ox: 'Pt', ep: 0.37 }, { id: 'nh2', label: '吸附的 NH₂', ox: 'Pt', ep: 0.49 }, { id: 'nh', label: '吸附的 NH', ox: 'Pt', ep: 0.61 }, { id: 'n', label: '吸附的 N', ox: 'Pt', ep: 0.74 },
      { id: 'no', label: O ? '吸附的 NO' : '吸附的 N₂', ox: 'Pt', ep: 0.88 },
    ],
    steps: ['+ NH₃', '−H（给 O）', '−H（给 OH）', '−H（给 O）', O ? '+ O' : '+ N', O ? '放出 NO，补充 O₂' : '放出 N₂，补充 O₂'],
  };
  return {
    equation: O ? '4NH₃ + 5O₂ → 4NO + 6H₂O（Pt–Rh，约 850 °C）' : '4NH₃ + 3O₂ → 2N₂ + 6H₂O（副反应）',
    atoms, bonds, lps, cycle, keyframes: [...head, ...tail],
    simplified: `铂表面只画出一层 14 个 Pt，催化剂中的 Rh 没有画出。只跟踪一个 NH₃。${O ? '生成 NO 用的 O 是更早解离的 O₂ 留下的。最后留在表面上的 OH 怎样变成水，只在文字中说明。' : '第二个 N 来自另一个 NH₃，它的脱氢步骤相同，没有画出。'}`,
    profile: {
      points: [
        { id: 'R', x: 0, E: 0.86, type: 'R', label: 'NH₃ + O₂' }, { id: 'T1', x: 0.06, E: 0.91, type: 'TS', label: '吸附‡' }, { id: 'I1', x: 0.12, E: 0.8, type: 'I', label: 'O₂' }, { id: 'T2', x: 0.18, E: 0.9, type: 'TS', label: 'O–O 断裂‡' }, { id: 'I2', x: 0.25, E: 0.64, type: 'I', label: '2O' },
        { id: 'T3', x: 0.31, E: 0.72, type: 'TS', label: '+NH₃‡' }, { id: 'I3', x: 0.37, E: 0.66, type: 'I', label: 'NH₃' }, { id: 'T4', x: 0.43, E: 0.8, type: 'TS', label: '−H‡' }, { id: 'I4', x: 0.49, E: 0.6, type: 'I', label: 'NH₂' },
        { id: 'T5', x: 0.55, E: 0.72, type: 'TS', label: '−H‡' }, { id: 'I5', x: 0.61, E: 0.48, type: 'I', label: 'NH' }, { id: 'T6', x: 0.67, E: 0.62, type: 'TS', label: '−H‡' }, { id: 'I6', x: 0.74, E: 0.36, type: 'I', label: 'N' },
        ...(O
          ? [{ id: 'T7', x: 0.81, E: 0.6, type: 'TS' as const, label: 'N–O 形成‡' }, { id: 'I7', x: 0.88, E: 0.24, type: 'I' as const, label: 'NO（吸附）' }, { id: 'T8', x: 0.94, E: 0.46, type: 'TS' as const, label: 'NO 脱附‡' }, { id: 'P', x: 1, E: 0.2, type: 'P' as const, label: 'NO + H₂O' }]
          : [{ id: 'T7', x: 0.81, E: 0.6, type: 'TS' as const, label: 'N–N 形成‡' }, { id: 'I7', x: 0.88, E: 0.06, type: 'I' as const, label: 'N₂（吸附）' }, { id: 'T8', x: 0.94, E: 0.11, type: 'TS' as const, label: '脱附‡' }, { id: 'P', x: 1, E: 0, type: 'P' as const, label: 'N₂ + H₂O' }]),
      ],
    },
  };
}
const main = body('O');
const { equation, atoms, bonds, lps, keyframes, profile, cycle, simplified } = main;

const rx: Reaction = {
  id: 'ammonia-oxidation',
  module: 'small-molecule-catalysis',
  equation, netCharge: 0,
  view: { target: [0, 1.9, 0.2], dir: [-0.06, 0.4, 1], dist: 16 },
  atoms, bonds, lps, keyframes, profile, cycle, simplified,
  spectators: SID,
  orbitals: [
    {
      id: 'oo', nodes: [{ between: ['O1', 'O2'], r: 0.7 }],
      lobes: [
        { at: 'O1', dir: D, len: 1.0, w: 0.7, ph: 1 }, { at: 'O1', dir: Y, len: 1.0, w: 0.7, ph: -1 }, { at: 'O2', dir: D, len: 1.0, w: 0.7, ph: -1 }, { at: 'O2', dir: Y, len: 1.0, w: 0.7, ph: 1 },
        { at: 'A2', toward: 'O1', len: 1.25, w: 0.75, ph: 1 }, { at: 'A3', toward: 'O2', len: 1.25, w: 0.75, ph: -1 },
      ],
    },
    sigmaStar('ht', 'O1', 'H1', 'N', 0.8),
    { id: 'nk', lobes: [{ at: 'N', toward: 'K', len: 1.2, w: 0.75, ph: 1 }, { at: 'N', away: 'K', len: 0.6, w: 0.45, ph: -1 }, { at: 'K', toward: 'N', len: 1.2, w: 0.75, ph: 1 }, { at: 'K', away: 'N', len: 0.6, w: 0.45, ph: -1 }] },
  ],
  arrows: [
    { id: 'o1', from: { bond: ['O1', 'O2'] }, to: { atom: 'O1' }, side: Y, half: true }, { id: 'o2', from: { bond: ['O1', 'O2'] }, to: { atom: 'O2' }, side: Y, half: true },
    { id: 's1', from: { bond: ['O1', 'O2'] }, to: { atom: 'O1' }, side: Y, half: true }, { id: 's2', from: { bond: ['O1', 'O2'] }, to: { atom: 'O2' }, side: Y, half: true },
    { id: 'd', from: { lp: 'n' }, to: { atom: 'B3' }, side: X },
    { id: 'x1', from: { lp: 'p1' }, to: { atom: 'H1' }, side: Y }, { id: 'y1', from: { bond: ['N', 'H1'] }, to: { bond: ['A3', 'N'] }, side: D }, { id: 'z1', from: { bond: ['A1', 'O1'] }, to: { atom: 'O1' }, side: MX },
    { id: 'x2', from: { lp: 'p1' }, to: { atom: 'H2' }, side: Y }, { id: 'y2', from: { bond: ['N', 'H2'] }, to: { bond: ['A2', 'N'] }, side: D }, { id: 'z2', from: { bond: ['B3', 'N'] }, to: { atom: 'N' }, side: X },
    { id: 'x3', from: { lp: 'q1' }, to: { atom: 'H3' }, side: Y }, { id: 'y3', from: { bond: ['N', 'H3'] }, to: { bond: ['C3', 'N'] }, side: X }, { id: 'z3', from: { bond: ['A3', 'O2'] }, to: { atom: 'O2' }, side: X },
    { id: 'j1', from: { bond: ['C3', 'N'] }, to: { bond: ['N', 'K'] }, side: Y }, { id: 'j2', from: { bond: ['C2', 'K'] }, to: { bond: ['N', 'K'] }, side: Y }, { id: 'j3', from: { bond: ['A1', 'K'] }, to: { atom: 'K' }, side: MX },
    { id: 'j4', from: { bond: ['C2', 'K'] }, to: { bond: ['N', 'K'] }, side: Y }, { id: 'j5', from: { bond: ['A1', 'K'] }, to: { bond: ['N', 'K'] }, side: Y },
    { id: 'e1', from: { bond: ['A2', 'N'] }, to: { atom: 'N' }, side: X, half: true }, { id: 'e2', from: { bond: ['A2', 'N'] }, to: { atom: 'A2' }, side: X, half: true }, { id: 'e3', from: { bond: ['A2', 'K'] }, to: { atom: 'K' }, side: X },
  ],
  variantFactor: 'who',
  variants: { n2: body('N') },
  factors: [
    {
      id: 'who', label: 'N 原子遇到谁',
      options: [
        { label: '遇到 O：生成 NO', text: 'O 多、温度高时，这条路占优。温度高，NO 脱附得快，N 也不容易在表面上积累，所以两个 N 相遇的机会少。' },
        { label: '遇到 N：生成 N₂', variant: 'n2', text: '温度较低或 O 不足时，这条路占优：NO 不易脱附，N 在表面上积累。N₂ 是热力学上更稳定的产物，NO 是靠动力学控制得到的。' },
      ],
    },
    {
      id: 'o', label: 'N–H 键由谁断开',
      options: [
        { label: 'O 或 OH 夺取 H', text: '断开 N–H 键时同时形成 O–H 键，能垒低。计算和实验都支持这种看法。' },
        { label: '只有 Pt，没有 O', dE: { T4: 0.22, T5: 0.2, T6: 0.18, I4: 0.08, I5: 0.1 }, text: '断开的 H 只能与 Pt 结合，放出的能量少，能垒高得多。NH₃ 多半在反应前就脱附了。' },
      ],
    },
    {
      id: 't', label: '接触时间',
      options: [
        { label: '很短（几层细网，气流快）', text: 'NO 一生成就被带走。约 850 °C 时反应极快，工业装置的速率主要取决于气体扩散到网面的快慢。' },
        { label: '太长', dE: { P: -0.12 }, text: 'NO 会继续与 NH₃ 反应变成 N₂，或分解成更稳定的 N₂ 和 O₂，收率下降。图中把终点降低，表示产物继续变成更稳定的 N₂。' },
      ],
    },
    {
      id: 'next', label: 'NO 的去向',
      options: [
        { label: '冷却后与 O₂ 反应', jump: 'no-oxidation', text: '2NO + O₂ → 2NO₂。温度越低，这一步越快。' },
        { label: 'NO₂ 被水吸收', jump: 'no2-water', text: 'NO₂ 与水反应，生成硝酸和 NO，NO 再回去氧化。这样就从 NH₃ 得到了硝酸。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：表面中间体。较早的看法认为反应经过 HNO 或 NH₂OH。现在的计算和表面实验支持图中的路径：NHₓ 逐步脱去 H，得到吸附的 N，再与 O 结合。也有研究认为 NH 可以直接与 O 结合（待核实）。',
    'N 与 NO 结合还会生成少量 N₂O，图中没有画出。',
    'N–H 键断开时，画成 O 夺取质子、N 的电子对转给 Pt，只是为了记账方便。金属的电子由许多原子共有，Pt 补进来的电子没有画箭头。',
    'O₂ 画成电子全部成对的 Lewis 结构；基态 O₂ 有两个未成对电子（三重态）。',
    '实际催化剂是 Pt–Rh 细网，反应中表面会重构，图中的平整表面和落点只作示意。能量图和轨道为定性示意；哪一步最慢随温度和气体组成而变（待核实）。',
  ],
};
export default rx;
