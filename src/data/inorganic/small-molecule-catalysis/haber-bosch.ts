import type { AtomDef, BondDef, CycleDef, LpDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { vadd, vfrom, vlen, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { ammonia, d4, type Pos } from '../helpers.ts';

/*
 * N2 + 3 H2 → 2 NH3 on iron. The surface is one Fe(110)-like layer of 13 atoms in the xz plane (rows A at z = 0, B in front, C behind;
 * spacing 2.87 along x, nearest neighbours 2.49 Å). N2 lands end-on on A4, lies down between A3 and A4, breaks; N1 (left) is followed
 * to NH3, N2 (right) stays on the surface. H1, H2 come from the H2 molecule that is drawn, H3 is left over from an earlier one.
 * Fe–Fe lines are nearest-neighbour contacts; surface atoms get no electron count. The electrons that the metal supplies are not drawn
 * as arrows, so N–Fe bonds are ordinary shared bonds, except the donor bonds of N2 (end-on), NH2 (second bond) and NH3.
 * Lengths (Å): N≡N 1.10, end-on 1.13, lying 1.25; Fe–N 1.8–2.1; Fe–H 1.65; N–H 1.02.
 */
const a = 2.87;
const w = a / Math.SQRT2;
const SURF: Pos = {
  ...Object.fromEntries([-2, -1, 0, 1, 2].map((k, i) => [`A${i + 1}`, [a * k, 0, 0] as Vec3])),
  ...Object.fromEntries([-1.5, -0.5, 0.5, 1.5].flatMap((k, i) => [[`B${i + 1}`, [a * k, 0, w] as Vec3], [`C${i + 1}`, [a * k, 0, -w] as Vec3]])),
};
const SID = Object.keys(SURF);
const Y: Vec3 = [0, 1, 0];
const X: Vec3 = [1, 0, 0];
const MX: Vec3 = [-1, 0, 0];

const f = (N1: Vec3, N2: Vec3, H1: Vec3, H2: Vec3, H3: Vec3): Pos => ({ N1, N2, H1, H2, H3, ...SURF });
const on = (s: string, d: Vec3, r = 1.65): Vec3 => vfrom(SURF[s], d, r);
/* H2 in the gas, H atoms on the surface */
const Ha: Vec3 = [-3.93, 4.0, 0];
const Hb: Vec3 = [-4.67, 4.0, 0];
const h1 = on('A2', [-0.5, 1, 0.05]);
const h2 = on('A1', [0.35, 1, 0.1]);
const h3 = on('C4', [0.25, 1, 0]);
/* N in the hollow A2–A3–B2 and in the hollow A4–A5–B4 */
const NL: Vec3 = [-a / 2, 1.14, 0.51];
const NR: Vec3 = [(3 * a) / 2, 1.14, 0.51];
const nh: Vec3 = [-0.75, 1.42, 1.0];
const nh2: Vec3 = [0.72, 1.55, 1.01];
const U = vnorm([-0.816, 0, 0.577]);
const am = (N: Vec3): Vec3[] => { const p = ammonia('N', N, [0, -1, 0], 0, [-0.8, 0, 0.6]); return [p.Na, p.Nb, p.Nc]; };
const nh3: Vec3 = [a / 2, 2.06, w];
const gas: Vec3 = [0.6, 4.7, w];
const [g1, g2, g3] = am(gas);
const [s1, s2, s3] = am(nh3);
const flat1: Vec3 = [a / 2 - 0.625, 1.8, 0];
const flat2: Vec3 = [a / 2 + 0.625, 1.8, 0];

const F: Pos[] = [
  f([a, 4.0, 0], [a, 5.1, 0], Ha, Hb, h3),
  f([a, 2.5, 0], [a, 3.61, 0], Ha, Hb, h3),
  f([a, 1.82, 0], [a, 2.95, 0], Ha, Hb, h3),
  f([1.5, 1.95, 0], [2.45, 2.62, 0], Ha, Hb, h3),
  f(flat1, flat2, Ha, Hb, h3),
  f([0.42, 1.72, 0.08], [2.38, 1.72, 0.08], Ha, Hb, h3),
  f(NL, NR, Ha, Hb, h3),
  f(NL, NR, [-3.78, 1.72, 0], [-4.83, 1.72, 0], h3),
  f(NL, NR, h1, h2, h3),
  f([-1.2, 1.3, 0.75], NR, [-2.25, 1.95, 0.55], h2, h3),
  f(nh, NR, vfrom(nh, [-0.25, 1, -0.1], 1.02), h2, h3),
  f([-0.3, 1.75, 1.05], NR, vfrom([-0.3, 1.75, 1.05], [0.35, 0.95, -0.2], 1.02), [-1.55, 2.2, 1.0], h3),
  f(nh2, NR, vfrom(nh2, vadd(vmul(U, -0.8), [0, 0.6, 0]), 1.02), vfrom(nh2, vadd(vmul(U, 0.8), [0, 0.6, 0]), 1.02), h3),
  f([1.0, 1.95, 1.6], NR, vfrom([1.0, 1.95, 1.6], [-0.05, 0.75, -0.65], 1.02), vfrom([1.0, 1.95, 1.6], [-0.75, 0.45, 0.4], 1.02), [1.95, 2.7, 1.15]),
  f(nh3, NR, s3, s1, s2),
  f([1.25, 2.9, w], NR, ...(am([1.25, 2.9, w]).map((_, i, m) => m[(i + 2) % 3]) as [Vec3, Vec3, Vec3])),
  f(gas, NR, g3, g1, g2),
];

const near = (p: Vec3, q: Vec3) => vlen(vsub(p, q)) < a * 1.01;
const cov = (n: string, ...m: string[]): BondDef[] => m.map((s) => ({ a: s, b: n, o: 0 }));
const atoms: AtomDef[] = [
  { id: 'N1', el: 'N' }, { id: 'N2', el: 'N' }, { id: 'H1', el: 'H' }, { id: 'H2', el: 'H' }, { id: 'H3', el: 'H' }, ...SID.map((id) => ({ id, el: 'Fe', lab: '' })),
];
const bonds: BondDef[] = [
  { a: 'N1', b: 'N2', o: 3 }, { a: 'H1', b: 'H2', o: 1 }, { a: 'C4', b: 'H3', o: 1 },
  { a: 'A4', b: 'N1', o: 0, dative: 'N1' }, { a: 'B3', b: 'N1', o: 0, dative: 'N1' }, ...cov('N1', 'A2', 'A3', 'B2'), ...cov('N2', 'A4', 'A5', 'B4'), ...cov('H1', 'A2'), ...cov('H2', 'A1'),
  { a: 'N1', b: 'H1', o: 0 }, { a: 'N1', b: 'H2', o: 0 }, { a: 'N1', b: 'H3', o: 0 },
  ...SID.flatMap((s, i) => SID.slice(i + 1).filter((t) => near(SURF[s], SURF[t])).map((t) => ({ a: s, b: t, o: 1 }))),
];
const lps: LpDef[] = [{ id: 'n1', atom: 'N1', away: 'N2' }, { id: 'n2', atom: 'N2', away: 'N1' }];

const cycle: CycleDef = {
  title: 'Fe 表面',
  nodes: [
    { id: 's', label: '空位', ox: 'Fe', ep: 0 }, { id: 'n2', label: '吸附的 N₂', ox: 'Fe', ep: 0.13 }, { id: 'n', label: '吸附的 N', ox: 'Fe', ep: 0.38 },
    { id: 'nh', label: '吸附的 NH', ox: 'Fe', ep: 0.63 }, { id: 'nh2', label: '吸附的 NH₂', ox: 'Fe', ep: 0.75 }, { id: 'nh3', label: '吸附的 NH₃', ox: 'Fe', ep: 0.88 },
  ],
  steps: ['+ N₂', 'N≡N 断裂（慢）', '+ H', '+ H', '+ H', '放出 NH₃'],
};

const PI = (s: 1 | -1, at: string) => [{ at, dir: Y, len: 1.0, w: 0.7, ph: -s as 1 | -1 }, { at, dir: [0, -1, 0] as Vec3, len: 1.0, w: 0.7, ph: s }];
const rx: Reaction = {
  id: 'haber-bosch',
  module: 'small-molecule-catalysis',
  equation: 'N₂ + 3H₂ ⇌ 2NH₃（Fe 催化剂，约 500 °C，200–600 atm）',
  netCharge: 0,
  view: { target: [0, 1.7, 0.3], dir: [-0.12, 0.36, 1], dist: 16 },
  atoms, bonds, lps, cycle,
  spectators: SID,
  simplified: '铁表面只画出一层 13 个 Fe。只跟踪一个 N 原子变成 NH₃。图中画出一个 H₂ 分子，第三个 H 来自更早解离的 H₂。留在表面上的另一个 N 按同样的三步加氢，所以总账是 N₂ + 3H₂ → 2NH₃。',
  orbitals: [
    { id: 'don', lobes: [{ at: 'N1', toward: 'A4', len: 1.25, w: 0.8, ph: 1 }, { at: 'A4', toward: 'N1', len: 1.3, w: 0.9, ph: 1 }] },
    {
      id: 'back', nodes: [{ between: ['N1', 'N2'], r: 0.6 }],
      lobes: [
        ...d4('A4', vnorm([1, 1, 0]), vnorm([-1, 1, 0]), 1, 1.25, 0.65),
        { at: 'N1', dir: X, len: 1.0, w: 0.7, ph: 1 }, { at: 'N1', dir: MX, len: 1.0, w: 0.7, ph: -1 }, { at: 'N2', dir: X, len: 1.0, w: 0.7, ph: -1 }, { at: 'N2', dir: MX, len: 1.0, w: 0.7, ph: 1 },
      ],
    },
    {
      id: 'flat', nodes: [{ between: ['N1', 'N2'], r: 0.7 }],
      lobes: [...PI(1, 'N1'), ...PI(-1, 'N2'), { at: 'A3', toward: 'N1', len: 1.25, w: 0.75, ph: 1 }, { at: 'A4', toward: 'N2', len: 1.25, w: 0.75, ph: -1 }],
    },
    {
      id: 'hh', nodes: [{ between: ['H1', 'H2'], r: 0.55 }],
      lobes: [{ at: 'H1', shape: 's', w: 1.0, ph: 1 }, { at: 'H2', shape: 's', w: 1.0, ph: -1 }, { at: 'A2', toward: 'H1', len: 1.25, w: 0.75, ph: 1 }, { at: 'A1', toward: 'H2', len: 1.25, w: 0.75, ph: -1 }],
    },
    { id: 'nh', lobes: [{ at: 'N1', toward: 'H1', len: 1.15, w: 0.75, ph: 1 }, { at: 'H1', shape: 's', w: 0.95, ph: 1 }, { at: 'N1', away: 'H1', len: 0.6, w: 0.45, ph: -1 }] },
  ],
  arrows: [
    { id: 'd', from: { lp: 'n1' }, to: { atom: 'A4' }, side: X },
    { id: 'p1', from: { bond: ['N1', 'N2'] }, to: { bond: ['N1', 'A3'] }, side: [0, 1, 0] },
    { id: 'p2', from: { bond: ['A4', 'N1'] }, to: { atom: 'N1' }, side: [0, -1, 0] },
    { id: 'b1', from: { bond: ['N1', 'N2'] }, to: { atom: 'N1' }, side: [0, 1, 0], half: true }, { id: 'b2', from: { bond: ['N1', 'N2'] }, to: { atom: 'N2' }, side: [0, 1, 0], half: true },
    { id: 'h1', from: { bond: ['H1', 'H2'] }, to: { atom: 'H1' }, side: [0, 1, 0], half: true }, { id: 'h2', from: { bond: ['H1', 'H2'] }, to: { atom: 'H2' }, side: [0, 1, 0], half: true },
    { id: 'x1', from: { bond: ['A2', 'N1'] }, to: { bond: ['N1', 'H1'] }, side: X }, { id: 'y1', from: { bond: ['A2', 'H1'] }, to: { atom: 'A2' }, side: MX },
    { id: 'x2', from: { bond: ['B2', 'N1'] }, to: { bond: ['N1', 'H2'] }, side: X }, { id: 'y2', from: { bond: ['A1', 'H2'] }, to: { atom: 'A1' }, side: MX },
    { id: 'x3', from: { bond: ['A3', 'N1'] }, to: { bond: ['N1', 'H3'] }, side: MX }, { id: 'y3', from: { bond: ['C4', 'H3'] }, to: { atom: 'C4' }, side: X },
    { id: 'z', from: { bond: ['B3', 'N1'] }, to: { atom: 'N1' }, side: X },
  ],
  keyframes: [
    {
      title: '起点：铁表面、N₂ 与 H₂', ep: 0, pos: F[0], arrows: ['d'], orbs: ['don'],
      text: '下面淡色的一层是铁表面，连线只表示原子相邻。表面上原来就有一个 H 原子，它来自更早解离的 H₂。N≡N 是很强的三键，在气相里直接断开要很多能量。',
      orb: 'N₂ 的孤对电子可以给 Fe，但它的能量比 CO 的孤对电子低，所以给得不多。',
    },
    { title: '过渡态 1：N₂ 靠近', ts: true, ep: 0.06, pos: F[1], arrows: ['d'], orbs: ['don'], bonds: { 'A4-N1': 0.5 }, lp: { n1: 0.5 }, text: '分子式吸附几乎没有能垒，图中的小峰只是示意。', orb: 'N 的孤对电子与 Fe 朝外的空轨道同相重叠。' },
    {
      title: '竖着吸附的 N₂', ep: 0.13, pos: F[2], arrows: ['p1', 'p2'], orbs: ['back'], bonds: { 'A4-N1': 1 }, lp: { n1: 0 },
      text: 'N₂ 用一端立在 Fe 上，结合很弱，容易脱附。', orb: 'Fe 的满 d 轨道与 N₂ 的 π* 同相重叠，把电子反馈过去。π* 在两个 N 之间有节面，所以电子进去以后 N≡N 变弱。对 N₂ 来说，反馈比给予更重要。',
    },
    { title: '过渡态 2：N₂ 倒下', ts: true, ep: 0.19, pos: F[3], arrows: ['p1', 'p2'], orbs: ['flat'], bonds: { 'A4-N1': 0.4, 'N1-N2': 2.5, 'A3-N1': 0.5, 'A4-N2': 0.5 }, lp: { n1: 0.5 }, text: '另一端的 N 也开始接触金属。', orb: '分子倒下以后，两个 N 都能与 Fe 的 d 轨道重叠。' },
    {
      title: '躺着的 N₂：解离的前体', ep: 0.25, pos: F[4], arrows: ['b1', 'b2'], orbs: ['flat'], bonds: { 'A4-N1': 0, 'N1-N2': 2, 'A3-N1': 1, 'A4-N2': 1 }, lp: { n1: 1 }, lpSpec: { n1: { opp: ['A3', 'N2'] }, n2: { opp: ['A4', 'N1'] } },
      text: '两个 N 各与一个 Fe 成键，N–N 之间约剩双键。图中按 Lewis 式画成 Fe–N=N–Fe。',
      orb: '两个 Fe 的满 d 轨道一正一负，正好与 π* 的两瓣同相。更多电子进入 π*，N–N 键继续变弱。',
    },
    {
      title: '过渡态 3：N–N 键断开（决速步）', ts: true, ep: 0.32, pos: F[5], arrows: ['b1', 'b2'], orbs: ['flat'], bonds: { 'N1-N2': 0.8, 'A2-N1': 0.3, 'B2-N1': 0.3, 'A5-N2': 0.3, 'B4-N2': 0.3 },
      text: '通常认为这一步最慢。N–N 键断开的同时，Fe–N 键在形成，所以能垒比气相低得多。图中的鱼钩箭头表示键上的电子平分给两个 N，双键有两对电子，只画出一对。', orb: 'N–N 的成键电子对被拆开，金属的电子填进反键轨道，最后形成 Fe–N 键。',
    },
    {
      title: '两个吸附的 N 原子', ep: 0.38, pos: F[6], arrows: ['h1', 'h2'], orbs: ['hh'], bonds: { 'N1-N2': 0, 'A2-N1': 1, 'B2-N1': 1, 'A5-N2': 1, 'B4-N2': 1 }, lpSpec: { n1: { dir: Y }, n2: { dir: Y } },
      text: '每个 N 落在三个 Fe 之间，成三根 Fe–N 键，结合很牢。这时 H₂ 也来到表面。', orb: 'Fe 的 d 轨道与 H₂ 的 σ* 同相重叠，电子进入 σ*，H–H 键变弱。',
    },
    { title: '过渡态 4：H₂ 解离', ts: true, ep: 0.44, pos: F[7], arrows: ['h1', 'h2'], orbs: ['hh'], bonds: { 'H1-H2': 0.5, 'A2-H1': 0.5, 'A1-H2': 0.5 }, text: 'H₂ 在铁上很容易解离，比 N₂ 快得多。', orb: 'σ* 的两瓣各对着一个 Fe。' },
    { title: 'N 与 H 都在表面上', ep: 0.5, pos: F[8], arrows: ['x1', 'y1'], orbs: ['nh'], bonds: { 'H1-H2': 0, 'A2-H1': 1, 'A1-H2': 1 }, text: 'H 原子在表面上移动很快，会来到 N 的旁边。', orb: 'N 的轨道与 H 的 1s 同相重叠，形成 N–H 键。N 同时放开一个 Fe。' },
    { title: '过渡态 5：第一个 N–H 键形成', ts: true, ep: 0.565, pos: F[9], arrows: ['x1', 'y1'], orbs: ['nh'], bonds: { 'A2-H1': 0.5, 'A2-N1': 0.5, 'N1-H1': 0.5 }, text: '断开一根 Fe–N 键和一根 Fe–H 键，换来一根 N–H 键。', orb: '电子对从 Fe–N 键移到 N 与 H 之间。' },
    { title: '吸附的 NH', ep: 0.63, pos: F[10], arrows: ['x2', 'y2'], bonds: { 'A2-H1': 0, 'A2-N1': 0, 'N1-H1': 1 }, lpSpec: { n1: { opp: ['A3', 'B2', 'H1'] } }, text: 'NH 还连着两个 Fe。以后每加一个 H，N 就少连一个 Fe。' },
    { title: '过渡态 6：第二个 N–H 键形成', ts: true, ep: 0.69, pos: F[11], arrows: ['x2', 'y2'], bonds: { 'A1-H2': 0.3, 'B2-N1': 0.4, 'N1-H2': 0.5, 'B3-N1': 0.4 }, lp: { n1: 0.5 }, text: 'H 从旁边移过来，与 NH 结合。' },
    { title: '吸附的 NH₂', ep: 0.75, pos: F[12], arrows: ['x3', 'y3'], bonds: { 'A1-H2': 0, 'B2-N1': 0, 'N1-H2': 1, 'B3-N1': 1 }, lp: { n1: 0 }, text: 'NH₂ 搭在两个 Fe 之间：一根是普通的 Fe–N 键，另一根由 N 的孤对电子给出。' },
    { title: '过渡态 7：第三个 N–H 键形成', ts: true, ep: 0.815, pos: F[13], arrows: ['x3', 'y3'], bonds: { 'C4-H3': 0.3, 'A3-N1': 0.5, 'N1-H3': 0.5 }, text: '最后一个 H 从右边移过来。' },
    { title: '吸附的 NH₃', ep: 0.88, pos: F[14], arrows: ['z'], bonds: { 'C4-H3': 0, 'A3-N1': 0, 'N1-H3': 1 }, text: 'NH₃ 只靠一对孤对电子连在 Fe 上，结合不强。' },
    { title: '过渡态 8：NH₃ 脱附', ts: true, ep: 0.94, pos: F[15], arrows: ['z'], bonds: { 'B3-N1': 0.4 }, lp: { n1: 0.6 }, lpSpec: { n1: { toward: 'B3' } }, text: '反应温度高，NH₃ 很快离开，把位置让给下一个 N₂。' },
    { title: 'NH₃ 放出', ep: 1, pos: F[16], bonds: { 'B3-N1': 0 }, lp: { n1: 1 }, text: '右边的 N 再加三个 H，得到第二个 NH₃，表面就复原了。加上第二个 N 要用的 H，一共消耗一个 N₂ 和三个 H₂。' },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.64, type: 'R', label: 'N₂ + H₂' }, { id: 'T1', x: 0.06, E: 0.7, type: 'TS', label: '吸附‡' }, { id: 'I1', x: 0.13, E: 0.64, type: 'I', label: 'N₂（竖）' }, { id: 'T2', x: 0.19, E: 0.7, type: 'TS', label: '倒下‡' },
      { id: 'I2', x: 0.25, E: 0.58, type: 'I', label: 'N₂（躺）' }, { id: 'T3', x: 0.32, E: 0.98, type: 'TS', label: 'N–N 断裂‡' }, { id: 'I3', x: 0.38, E: 0.42, type: 'I', label: '2N' }, { id: 'T4', x: 0.44, E: 0.48, type: 'TS', label: 'H₂ 解离‡' },
      { id: 'I4', x: 0.5, E: 0.36, type: 'I', label: 'N + H' }, { id: 'T5', x: 0.565, E: 0.5, type: 'TS', label: '+H‡' }, { id: 'I5', x: 0.63, E: 0.38, type: 'I', label: 'NH' }, { id: 'T6', x: 0.69, E: 0.54, type: 'TS', label: '+H‡' },
      { id: 'I6', x: 0.75, E: 0.42, type: 'I', label: 'NH₂' }, { id: 'T7', x: 0.815, E: 0.58, type: 'TS', label: '+H‡' }, { id: 'I7', x: 0.88, E: 0.46, type: 'I', label: 'NH₃（吸附）' }, { id: 'T8', x: 0.94, E: 0.56, type: 'TS', label: '脱附‡' }, { id: 'P', x: 1, E: 0.4, type: 'P', label: 'NH₃' },
    ],
  },
  factors: [
    {
      id: 'K', label: '加钾（促进剂）',
      options: [
        { label: '不加', text: '纯铁也能催化，但较慢。' },
        { label: '加 K', dE: { I1: -0.03, T2: -0.04, I2: -0.07, T3: -0.12, I7: 0.05, T8: 0.01 }, text: 'K 把电子给铁，铁更容易把电子反馈到 N₂ 的 π*，N–N 键更易断开。K 还使 NH₃ 与铁的结合变弱，NH₃ 更快离开。' },
      ],
    },
    {
      id: 'M', label: '金属的种类',
      options: [
        { label: 'Fe', text: 'Fe 与 N 的结合强弱适中：能把 N₂ 拆开，又能让 N 继续加氢。' },
        { label: '更靠左的金属（如 Mo）', dE: { T3: -0.16, I3: -0.2, T4: -0.18, I4: -0.14, T5: 0.06, T6: 0.1, T7: 0.1 }, text: '断开 N–N 更容易，但 N 结合得太牢，后面的加氢变难，表面被 N 占满。' },
        { label: '更靠右的金属（如 Cu）', dE: { I1: 0.04, T2: 0.07, I2: 0.09, T3: 0.17, I3: 0.3, T4: 0.32, I4: 0.34, T5: 0.3, I5: 0.28, T6: 0.22, I6: 0.16, T7: 0.1, I7: 0.04 }, text: 'd 轨道能量低，反馈弱，N₂ 很难拆开。' },
      ],
    },
    {
      id: 'c', label: '温度与压力',
      options: [
        { label: '高温高压（工业条件）', text: '四个气体分子变成两个，加压有利于生成 NH₃。反应放热，升温不利于平衡，但温度低时太慢。约 500 °C 是速率与平衡的折中。' },
        { label: '降低温度', dE: { I3: -0.1, T4: -0.1, I4: -0.16, T5: 0.06, I5: -0.08, T6: 0.12, I6: -0.02, T7: 0.16, P: -0.04 }, text: '平衡更偏向 NH₃，但各步都变慢。N 与 H 在表面上留得更牢。一项在反应中测量的光电子能谱研究发现，这时铁上最慢的一步从 N₂ 解离变成表面含氮物种的加氢。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：N₂ 解离前的吸附态。图中先竖着吸附，再躺下，然后断开。对 Fe(111) 的研究认为，躺着的 N₂ 是解离的直接前体，它可以由竖着的 N₂ 变来，也可以由气相直接生成。另一种看法是，工业条件下 N₂ 撞到表面就直接解离，不经过吸附的分子。',
    '决速步通常认为是 N₂ 解离。也有研究认为，在温度较低时，加氢才是最慢的一步。',
    'Fe(111) 等较开放的晶面活性更高，图中为了看得清楚，画的是平整的一层。N 与 H 在表面上的位置只作示意，H 实际多落在几个 Fe 之间（待核实）。',
    '金属的电子由许多原子共有，不能用一个弯箭头表示。所以图中只画键上和孤对的电子，Fe 补进来的电子写在说明里。',
    '能量图是定性示意。终点还有一个 N 留在表面上，所以终点与起点之差不等于总反应的能量变化。轨道为定性示意。',
  ],
};
export default rx;
