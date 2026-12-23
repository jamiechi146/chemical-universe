import type { LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vfrom } from '../../../engine/geom.ts';
import { d4, protonArrows, protonOrbs, type Pos } from '../helpers.ts';

/*
 * [Fe(CN)5(NO)]2− + 2 OH− → [Fe(CN)5(NO2)]4− + H2O.
 *   1  HO−(O2) adds to N of the coordinated NO+    → [Fe(CN)5(NO2H)]3−
 *   2  HO−(O3) takes the proton (H2)               → [Fe(CN)5(NO2)]4− + H2O
 * Fe at the origin, NO on +x, everything that reacts in the xy plane; the four equatorial cyanides are staggered to it.
 * Lengths (Å): Fe–C 1.93, C≡N 1.16, Fe–NO 1.66 (NO+), 2.02 (NO2−), N–O 1.13 → 1.25; Fe–N–O 178° → 121°.
 */
const xy = (deg: number): Vec3 => [Math.cos(deg * D2R), Math.sin(deg * D2R), 0];
const q = Math.SQRT1_2;
const CN: Vec3[] = [[0, q, q], [0, q, -q], [0, -q, -q], [0, -q, q], [-1, 0, 0]];
const O: Vec3 = [0, 0, 0];
const shell: Pos = { Fe: O, ...Object.fromEntries(CN.flatMap((d, i) => [[`C${i + 1}`, vfrom(O, d, 1.93)], [`N${i + 1}`, vfrom(O, d, 3.09)]])) };

/** fn: Fe–N; no, a1: N–O1 and its direction; o2, a2: distance and direction of the attacking O; ah: direction O2–H2 */
interface G { fn: number; no: number; a1: number; o2: number; a2: number; ah: number; oh?: number; h2?: Vec3; o3: Vec3; ah3: number }
const f = (g: G): Pos => {
  const N: Vec3 = [g.fn, 0, 0];
  const O2 = vfrom(N, xy(g.a2), g.o2);
  return { ...shell, N, O1: vfrom(N, xy(g.a1), g.no), O2, H2: g.h2 ?? vfrom(O2, xy(g.ah), g.oh ?? 0.97), O3: g.o3, H3: vfrom(g.o3, xy(g.ah3), 0.97) };
};
/* geometry of the proton transfer: O2 at 62° from N, H2 on the side of O1, O3 beyond it */
const AH = 347;
const n2: Vec3 = [1.92, 0, 0];
const o2b = vfrom(n2, xy(62), 1.42);
const o2c = vfrom([1.97, 0, 0], xy(61), 1.33);
const at = (o: Vec3, r: number) => vfrom(o, xy(AH), r);
const F: Pos[] = [
  f({ fn: 1.66, no: 1.13, a1: -1, o2: 3.0, a2: 78, ah: 20, o3: [6.2, 1.4, 0], ah3: 40 }),
  f({ fn: 1.74, no: 1.16, a1: -28, o2: 1.95, a2: 72, ah: 5, o3: [6.0, 1.2, 0], ah3: 40 }),
  f({ fn: 1.92, no: 1.22, a1: -55, o2: 1.42, a2: 62, ah: AH, o3: at(o2b, 2.75), ah3: 55 }),
  f({ fn: 1.97, no: 1.24, a1: -57, o2: 1.33, a2: 61, ah: AH, oh: 1.2, o3: at(o2c, 2.42), ah3: 55 }),
  f({ fn: 2.02, no: 1.25, a1: -59, o2: 1.25, a2: 59, ah: AH, h2: at([4.15, 0.75, 0], 1.0), o3: at([4.15, 0.75, 0], 1.97), ah3: 62 }),
];

const Y: Vec3 = [0, 1, 0];
const fe: MetalState = { ox: 2, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const lps: LpDef[] = [
  ...CN.map((_, i) => ({ id: `n${i + 1}`, atom: `N${i + 1}`, away: `C${i + 1}` }) as LpDef),
  { id: 'o1', atom: 'O1', away: 'N' }, { id: 'o2', atom: 'O1', away: 'N', ang: 60, az: 180, hint: Y, on: 0 },
  { id: 'h1', atom: 'O2', toward: 'N' }, { id: 'h2', atom: 'O2', tet: ['N', 'H2'], k: 0 }, { id: 'h3', atom: 'O2', tet: ['N', 'H2'], k: 1 }, { id: 'h4', atom: 'O2', toward: 'H2', on: 0 },
  { id: 'w1', atom: 'O3', toward: 'H2' }, { id: 'w2', atom: 'O3', tet: ['H2', 'H3'], k: 0 }, { id: 'w3', atom: 'O3', tet: ['H2', 'H3'], k: 1 },
];
const q0 = { Fe: '2+', ...Object.fromEntries(CN.map((_, i) => [`C${i + 1}`, '−'])) };
const bentO = { o1: { away: 'N', ang: 60, az: 0, hint: Y }, o2: { away: 'N', ang: 60, az: 180, hint: Y } };

const rx: Reaction = {
  id: 'nitroprusside-hydroxide',
  module: 'coordinated-ligands',
  equation: '[Fe(CN)₅(NO)]²⁻ + 2OH⁻ → [Fe(CN)₅(NO₂)]⁴⁻ + H₂O',
  netCharge: -4,
  view: { target: [1.5, 0, 0], dir: [0.18, 0.2, 1], dist: 13 },
  atoms: [
    { id: 'Fe', el: 'Fe' }, { id: 'N', el: 'N' }, { id: 'O1', el: 'O' }, { id: 'O2', el: 'O' }, { id: 'H2', el: 'H' }, { id: 'O3', el: 'O' }, { id: 'H3', el: 'H' },
    ...CN.flatMap((_, i) => [{ id: `C${i + 1}`, el: 'C' }, { id: `N${i + 1}`, el: 'N' }]),
  ],
  bonds: [
    { a: 'Fe', b: 'N', o: 1, dative: 'N' }, { a: 'N', b: 'O1', o: 3 }, { a: 'N', b: 'O2', o: 0 }, { a: 'O2', b: 'H2', o: 1 }, { a: 'O3', b: 'H2', o: 0 }, { a: 'O3', b: 'H3', o: 1 },
    ...CN.flatMap((_, i) => [{ a: 'Fe', b: `C${i + 1}`, o: 1, dative: `C${i + 1}` }, { a: `C${i + 1}`, b: `N${i + 1}`, o: 3 }]),
  ],
  lps,
  spectators: CN.flatMap((_, i) => [`C${i + 1}`, `N${i + 1}`]),
  orbitals: [
    {
      id: 'add', nodes: [{ between: ['N', 'O1'], r: 0.65 }],
      lobes: [
        { at: 'O2', toward: 'N', len: 1.3, w: 0.85, ph: 1 },
        { at: 'N', dir: Y, len: 1.2, w: 0.8, ph: 1 }, { at: 'N', dir: [0, -1, 0], len: 1.2, w: 0.8, ph: -1 },
        { at: 'O1', dir: Y, len: 0.9, w: 0.65, ph: -1 }, { at: 'O1', dir: [0, -1, 0], len: 0.9, w: 0.65, ph: 1 },
        ...d4('Fe', [q, q, 0], [q, -q, 0], -1, 0.85, 0.5),
      ],
    },
    { id: 'pt', lobes: protonOrbs('O2', 'H2', 'O3', 0.9), nodes: [{ between: ['O2', 'H2'], r: 0.5 }] },
  ],
  arrows: [
    { id: 'a', from: { lp: 'h1' }, to: { atom: 'N' }, side: [-1, 0, 0] }, { id: 'p', from: { bond: ['N', 'O1'] }, to: { atom: 'O1' }, side: [0, -1, 0] },
    ...protonArrows('O2', 'H2', 'O3', 'w1', Y),
  ],
  keyframes: [
    {
      title: '反应物：硝普根与两个 OH⁻', ep: 0, pos: F[0], q: { ...q0, O1: '+', O2: '−', O3: '−' }, metals: { Fe: fe }, arrows: ['a', 'p'], orbs: ['add'],
      text: '硝普根中 Fe–N–O 接近直线，NO 按 NO⁺ 计：Fe(II)，d⁶。游离的 NO 不与 OH⁻ 这样反应，配位后的 NO⁺ 却是亲电中心。图中的“+”只是形式电荷标在 O 上，真正缺电子的是 N。',
      orb: 'OH⁻ 的孤对电子（HOMO）与 N–O 的 π*（LUMO）在 N 上同相重叠。这个空轨道主要在 NO 上，N 的一端较大，还混有少量 Fe 的 d 轨道。',
    },
    {
      title: '过渡态 1：OH⁻ 进攻 N', ts: true, ep: 0.24, pos: F[1], q: { ...q0, O1: 'δ+', O2: 'δ−', O3: '−' }, arrows: ['a', 'p'], orbs: ['add'],
      bonds: { 'N-O1': 2.5, 'N-O2': 0.5 }, lp: { h1: 0.5, o2: 0.5 }, lpSpec: bentO,
      text: '新的 N–O 键形成，原来 N–O 之间的一条 π 键退回到 O 上，Fe–N–O 开始变弯。速率与 [硝普根][OH⁻] 成正比，这一步决定速率。', orb: '电子流进 N–O 的 π*，N–O 键变长。',
    },
    {
      title: '中间体：配位的亚硝酸 [Fe(CN)₅(NO₂H)]³⁻', ep: 0.5, pos: F[2], q: { ...q0, O3: '−' }, metals: { Fe: fe }, arrows: ['O3H2', 'O2H2'], orbs: ['pt'],
      bonds: { 'N-O1': 2, 'N-O2': 1 }, lp: { h1: 0, o2: 1 }, lpSpec: bentO,
      text: 'NO⁺ 加上 OH⁻ 就是 HNO₂，仍由 N 与 Fe 相连。Fe 的氧化态没有变，变化全在配体上，所以叫配位配体的反应。', orb: '第二个 OH⁻ 的孤对电子与 O–H 的 σ* 同相重叠。',
    },
    {
      title: '过渡态 2：质子转移', ts: true, ep: 0.68, pos: F[3], q: { ...q0, O3: 'δ−', O2: 'δ−' }, arrows: ['O3H2', 'O2H2'], orbs: ['pt'],
      bonds: { 'O2-H2': 0.5, 'O3-H2': 0.5 }, lp: { w1: 0.5, h4: 0.5 }, lpSpec: bentO,
      text: '第二个 OH⁻ 拿走质子，这一步很快。', orb: 'O–H 的电子对留在 O 上。',
    },
    {
      title: '产物：[Fe(CN)₅(NO₂)]⁴⁻ 与 H₂O', ep: 1, pos: F[4], q: { ...q0, O2: '−' }, metals: { Fe: fe },
      bonds: { 'O2-H2': 0, 'O3-H2': 1 }, lp: { w1: 0, h4: 1 }, lpSpec: { ...bentO, h4: { away: 'N' } },
      text: '得到以 N 配位的亚硝酸根（硝基）。两条 N–O 键其实等长，图中只画了一个共振式。加酸时反应倒过来：NO₂⁻ 得到质子，失去水，又变回 NO⁺。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.45, type: 'R', label: '硝普根 + 2OH⁻' }, { id: 'TS1', x: 0.24, E: 0.86, type: 'TS', label: '进攻 N‡' }, { id: 'I', x: 0.5, E: 0.58, type: 'I', label: '配位 HNO₂' },
      { id: 'TS2', x: 0.68, E: 0.63, type: 'TS', label: '质子转移‡' }, { id: 'P', x: 1, E: 0.27, type: 'P', label: '硝基配合物' },
    ],
  },
  factors: [
    {
      id: 'nu', label: '亲核试剂',
      options: [
        { label: 'OH⁻', text: '加到 N 上，再失去质子，得到 NO₂⁻ 配合物。' },
        { label: 'SH⁻ 或 S²⁻', dE: { TS1: -0.08 }, text: 'S 是更强的亲核试剂，同样加到 N 上，得到含 Fe–N(=O)–S 的紫色配合物。硝普钠检验硫化物用的就是这个反应。' },
        { label: '胺', text: '胺也进攻 N，相当于由金属带着 NO⁺ 做亚硝化。伯胺最终可以放出 N₂；游离亚硝酸中 NO⁺ 的转移见“亚硝化生成 N₂”。' },
      ],
    },
    {
      id: 'm', label: 'NO 的亲电性（看 N–O 伸缩频率）',
      options: [
        { label: '[Fe(CN)₅(NO)]²⁻：1939 cm⁻¹', text: 'N–O 频率高，说明 Fe(II) 反馈给 NO 的电子少，NO 接近 NO⁺，容易受亲核进攻。' },
        { label: '[Mn(CN)₅(NO)]³⁻：1725 cm⁻¹', dE: { TS1: 0.14, I: 0.2, TS2: 0.2, P: 0.22 }, text: 'Mn(I) 也是 d⁶，但核电荷少，反馈给 NO 的 π* 更多，N–O 键更弱，N 不再缺电子，OH⁻ 难以进攻。能量图中的抬高只表示方向。' },
      ],
    },
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: '强碱性', text: 'OH⁻ 多，平衡移向硝基配合物。每生成一个硝基配合物用掉两个 OH⁻，所以平衡与 [OH⁻]² 有关。' },
        { label: '中性、酸性', dE: { I: 0.18, TS2: 0.18, P: 0.36 }, text: '硝普根稳定存在；已经生成的硝基配合物会得到质子、失水，变回硝普根。' },
      ],
    },
  ],
  caveats: [
    '把 NO 算作 NO⁺、Fe 算作 +2 是计数的约定。Fe 与 NO 共用这些电子，难以严格划分，所以也常写成 {FeNO}⁶：Fe 的 d 电子与 NO 的 π* 电子合计 6 个。这个数在反应前后没有变。',
    'Fe–NO 之间除了图中的 σ 键，还有很强的 π 反馈，图中的单键没有表示出来。',
    '速率由第一步决定、第二步质子转移很快，依据所引论文的题录和这一反应的通常说法，没有读全文（待核实）。实际上接走质子的可以是任何一个 OH⁻，也可以先经过水。',
    '键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
