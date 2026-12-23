import type { AtomDef, BondDef, Factor, Keyframe, LpDef, MetalState, OrbitalDef, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { vadd, vfrom, vnorm } from '../../../engine/geom.ts';
import { bound, d4, ligAtoms, ligBonds, ligIds, ligand, type Pos } from '../helpers.ts';

/*
 * Fenton reaction, inner-sphere: [Fe(H2O)6]2+ + H2O2.
 *   (1) H2O2 takes the place of one water (W);  (2) one electron goes from Fe(II) into the O–O bond → Fe(III)–OH + •OH.
 *   variant 'oxo': (3) •OH takes the hydrogen of the bound OH before it can escape → Fe(IV)=O + H2O.
 * Fe at the origin; the reacting site is +x, the other waters are spectators. Peroxide: H1–Oa–Ob–H2, Oa binds to Fe.
 * Lengths (Å): Fe(II)–O 2.12, Fe(III)–OH2 2.03, Fe(III)–OH 1.85, Fe(IV)=O 1.65, O–O 1.47.
 * Ionic counting: all Fe–O bonds are dative; the oxo ligand is O2− and its π donation is shown by a second line and a pale pair.
 */
const h = Math.SQRT1_2;
const EQ: Vec3[] = [[0, h, h], [0, h, -h], [0, -h, -h], [0, -h, h]];
const M0: Vec3 = [0, 0, 0];
const OO: Vec3 = vnorm([0.45, -0.9, 0]); // Oa → Ob
const D1: Vec3 = vnorm([0.35, 0.45, 0.82]); // Oa → H1
const D2: Vec3 = vnorm([0.75, 0.2, -0.63]); // Ob → H2
interface G { r: number; rax: number; oa: Vec3; ob: Vec3; h1: Vec3; h2: Vec3; w: Pos }
const f = (g: G): Pos => {
  const p: Pos = { Fe: M0, Oa: g.oa, Ob: g.ob, H1: g.h1, H2: g.h2, ...g.w };
  EQ.forEach((d, i) => Object.assign(p, bound(`O${i + 1}`, 'H2O', M0, d, g.r, 90)));
  return Object.assign(p, bound('O5', 'H2O', M0, [-1, 0, 0], g.rax));
};
/** intact or stretched peroxide with Oa at o */
const per = (o: Vec3, oo: number) => {
  const ob = vfrom(o, OO, oo);
  return { oa: o, ob, h1: vfrom(o, D1, 0.97), h2: vfrom(ob, D2, 0.97) };
};
const W = (O: Vec3, d: Vec3): Pos => ligand('W', 'H2O', O, d, 90);
const Oh: Vec3 = [1.85, 0, 0];
const far: Vec3 = [3.6, -2.7, 0.4];
const F: Pos[] = [
  f({ r: 2.12, rax: 2.12, ...per([4.7, -1.5, 0], 1.47), w: W([2.12, 0, 0], [1, 0, 0]) }),
  f({ r: 2.1, rax: 2.1, ...per([3.0, -0.5, 0], 1.47), w: W([1.45, 2.4, 0], [0.5, 0.86, 0]) }),
  f({ r: 2.12, rax: 2.12, ...per([2.15, 0, 0], 1.47), w: W([1.9, 4.0, 0], [0.4, 0.92, 0]) }),
  f({ r: 2.07, rax: 2.08, ...per([1.98, 0, 0], 1.86), w: W([2.0, 4.0, 0], [0.4, 0.92, 0]) }),
  f({ r: 2.03, rax: 2.06, oa: Oh, h1: vfrom(Oh, D1, 0.97), ob: far, h2: vfrom(far, D2, 0.98), w: W([2.0, 4.0, 0], [0.4, 0.92, 0]) }),
];
/* oxo branch: Ob swings round to H1 */
const near: Vec3 = vadd(Oh, [2.1, -0.7, 1.9]);
const ot: Vec3 = [1.74, 0, 0];
const obT = vfrom(ot, D1, 2.46);
const ox: Vec3 = [1.65, 0, 0];
const obP = vfrom(ox, vnorm([0.6, 0.42, 0.68]), 3.3);
const G: Pos[] = [
  F[0], F[1], F[2], F[3],
  f({ r: 2.03, rax: 2.06, oa: Oh, h1: vfrom(Oh, D1, 0.97), ob: near, h2: vfrom(near, [0.9, -0.42, 0.1], 0.98), w: W([1.6, 4.4, -0.8], [0.3, 0.9, -0.3]) }),
  f({ r: 2.02, rax: 2.07, oa: ot, h1: vfrom(ot, D1, 1.18), ob: obT, h2: vfrom(obT, [0.93, -0.3, 0.1], 0.97), w: W([1.6, 4.4, -0.8], [0.3, 0.9, -0.3]) }),
  f({ r: 2.02, rax: 2.1, oa: ox, ob: obP, h1: vfrom(obP, vnorm([-0.72, -0.35, -0.6]), 0.97), h2: vfrom(obP, [0.9, -0.42, 0.1], 0.97), w: W([1.6, 4.4, -0.8], [0.3, 0.9, -0.3]) }),
];

const AQ = ['O1', 'O2', 'O3', 'O4', 'O5'];
const fe2: MetalState = { ox: 2, d: 6, ve: 18, unpaired: 4, spin: 'high' };
const fe3: MetalState = { ox: 3, d: 5, ve: 17, unpaired: 5, spin: 'high', why: '弱场的水配合物，高自旋 d⁵，不受 18 电子规则约束' };
const fe4: MetalState = { ox: 4, d: 4, ve: 16, unpaired: 4, spin: 'high', why: '每个配体只按一对电子计数；O²⁻ 另外还有 π 给予，没有计入' };

const atoms: AtomDef[] = [{ id: 'Fe', el: 'Fe' }, { id: 'Oa', el: 'O' }, { id: 'Ob', el: 'O' }, { id: 'H1', el: 'H' }, { id: 'H2', el: 'H' }, ...ligAtoms('W', 'H2O'), ...AQ.flatMap((o) => ligAtoms(o, 'H2O'))];
const bonds: BondDef[] = [
  { a: 'Fe', b: 'Oa', o: 0, dative: 'Oa' }, { a: 'Fe', b: 'W', o: 1, dative: 'W' }, { a: 'Oa', b: 'Ob', o: 1 }, { a: 'Oa', b: 'H1', o: 1 }, { a: 'Ob', b: 'H2', o: 1 }, { a: 'Ob', b: 'H1', o: 0 },
  ...ligBonds('W', 'H2O'), ...AQ.flatMap((o) => [{ a: 'Fe', b: o, o: 1, dative: o }, ...ligBonds(o, 'H2O')]),
];
const lps: LpDef[] = [
  { id: 'a1', atom: 'Oa', toward: 'Fe' }, { id: 'a2', atom: 'Oa', opp: ['Fe', 'Ob', 'H1'] }, { id: 'a3', atom: 'Oa', toward: 'Ob', on: 0 }, { id: 'a4', atom: 'Oa', toward: 'H1', on: 0 },
  { id: 'b1', atom: 'Ob', tet: ['Oa', 'H2'], k: 0 }, { id: 'b2', atom: 'Ob', tet: ['Oa', 'H2'], k: 1 }, { id: 'br', atom: 'Ob', toward: 'Oa', e: 1, on: 0 },
  { id: 'wm', atom: 'W', tet: ['Wa', 'Wb'], k: 0, on: 0 }, { id: 'wf', atom: 'W', tet: ['Wa', 'Wb'], k: 1 },
  ...AQ.map((o) => ({ id: `l${o}`, atom: o, tet: [`${o}a`, `${o}b`] as [string, string], k: 1 as const })),
  { id: 'e1', atom: 'Fe', e: 1, dir: [0.7, 0.7, 0.15] }, { id: 'e2', atom: 'Fe', e: 1, dir: [0.7, 0.7, 0.15], on: 0 },
];
const orbitals: OrbitalDef[] = [
  {
    id: 'et', nodes: [{ between: ['Oa', 'Ob'], r: 0.6 }],
    lobes: [
      ...d4('Fe', vnorm([1, 1, 0]), vnorm([1, -1, 0]), 1, 1.25, 0.7),
      { at: 'Oa', away: 'Ob', len: 1.05, w: 0.65, ph: 1 }, { at: 'Oa', toward: 'Ob', len: 0.6, w: 0.45, ph: -1 }, { at: 'Ob', toward: 'Oa', len: 0.6, w: 0.45, ph: 1 }, { at: 'Ob', away: 'Oa', len: 1.05, w: 0.65, ph: -1 },
    ],
  },
  {
    id: 'hat',
    lobes: [
      { at: 'Ob', toward: 'H1', len: 1.15, w: 0.75, ph: 1 }, { at: 'Ob', away: 'H1', len: 0.95, w: 0.65, ph: -1 }, { at: 'H1', shape: 's', w: 0.85, ph: 1 }, { at: 'Oa', toward: 'H1', len: 0.8, w: 0.55, ph: 1 },
    ],
  },
];
const arrows: Reaction['arrows'] = [
  { id: 'in', from: { lp: 'a1' }, to: { atom: 'Fe' }, side: [0, -1, 0] }, { id: 'out', from: { bond: ['Fe', 'W'] }, to: { atom: 'W' }, side: [0, 1, 0] },
  { id: 'et', from: { lp: 'e1' }, to: { atom: 'Oa' }, side: [0, 1, 0], half: true }, { id: 'h1', from: { bond: ['Oa', 'Ob'] }, to: { atom: 'Oa' }, side: [-1, 0, 0], half: true }, { id: 'h2', from: { bond: ['Oa', 'Ob'] }, to: { atom: 'Ob' }, side: [1, 0, 0], half: true },
  { id: 'r1', from: { lp: 'br' }, to: { bond: ['Ob', 'H1'] }, side: [0, 1, 0], half: true }, { id: 'r2', from: { bond: ['Oa', 'H1'] }, to: { bond: ['Ob', 'H1'] }, side: [0, 1, 0], half: true },
  { id: 'r3', from: { bond: ['Oa', 'H1'] }, to: { atom: 'Oa' }, side: [0, -1, 0], half: true }, { id: 'r4', from: { lp: 'e2' }, to: { atom: 'Oa' }, side: [0, 1, 0], half: true },
];

const start: Keyframe[] = [
  {
    title: '反应物：[Fe(H₂O)₆]²⁺ 与 H₂O₂', ep: 0, pos: F[0], q: { Fe: '2+' }, radicals: ['Fe'], metals: { Fe: fe2 }, arrows: ['in', 'out'],
    text: 'Fe(II) 是高自旋 d⁶，两个 d 电子在反键的 e_g 轨道，配位水换得很快。H₂O₂ 的 O 上有孤对电子，可以取代一个水。',
  },
  {
    title: '过渡态 1：H₂O₂ 取代一个水', ts: true, ep: 0.15, pos: F[1], q: { Fe: '2+' }, arrows: ['in', 'out'], bonds: { 'Fe-W': 0.4, 'Fe-Oa': 0.4 }, lp: { a1: 0.6, wm: 0.6 },
    text: '一个水先松开，H₂O₂ 接着占据空位。',
  },
  {
    title: '过氧化氢配合物', ep: 0.35, pos: F[2], q: { Fe: '2+' }, radicals: ['Fe'], metals: { Fe: fe2 }, arrows: ['et', 'h1', 'h2'], orbs: ['et'], bonds: { 'Fe-W': 0, 'Fe-Oa': 1 }, lp: { a1: 0, wm: 1 },
    text: '[Fe(H₂O)₅(H₂O₂)]²⁺。O 直接连着 Fe，电子不必穿过溶剂就能转移，这是内层机理。',
    orb: 'Fe(II) 的 t₂g 轨道里有一对电子，其中一个能量较高；它与 O–O 的 σ*（LUMO）在两侧都同相重叠，电子可以进入 σ*。',
  },
];
const et: Keyframe = {
  title: '过渡态 2：电子转移，O–O 键断开', ts: true, ep: 0.6, pos: F[3], q: { Fe: 'δ+', Oa: 'δ−' }, arrows: ['et', 'h1', 'h2'], orbs: ['et'], bonds: { 'Oa-Ob': 0.5 }, lp: { e1: 0.5, a3: 0.5, br: 0.5 },
  text: 'Fe 只给出一个电子，而断开的 O–O 键有两个电子，合起来三个：两个留给与 Fe 相连的 O，成为 OH⁻；一个留给远处的 O，成为羟基自由基。', orb: '电子进入 σ*，O–O 键级降低，键变长。',
};

const oxo: Partial<ReactionBody> = {
  equation: '[Fe(H₂O)₆]²⁺ + H₂O₂ → [Fe(H₂O)₅O]²⁺ + 2H₂O',
  centers: { oxo: ['Oa'] },
  keyframes: [
    ...start,
    { ...et, ep: 0.52 },
    {
      title: 'Fe(III)–OH 与还没离开的 •OH', ep: 0.65, pos: G[4], q: { Fe: '3+', Oa: '−', Ob: '•' }, radicals: ['Fe', 'Ob'], exceptions: { Ob: 'radical' }, metals: { Fe: fe3 }, arrows: ['r1', 'r2', 'r3', 'r4'], orbs: ['hat'],
      bonds: { 'Oa-Ob': 0 }, lp: { e1: 0, e2: 1, a3: 1, br: 1 }, lpSpec: { a2: { tet: ['Fe', 'H1'], k: 0 }, a3: { tet: ['Fe', 'H1'], k: 1 }, br: { toward: 'H1' } },
      text: '新生成的 •OH 被周围的溶剂分子围住，还没有走远。计算研究提出，它可以马上夺走 Fe 上 OH 的 H。', orb: '•OH 的单电子轨道（SOMO）与 O–H 的 σ 成键轨道在 H 处同相重叠。',
    },
    {
      title: '过渡态 3：•OH 夺取 H', ts: true, ep: 0.8, pos: G[5], q: { Fe: 'δ+', Oa: 'δ−' }, arrows: ['r1', 'r2', 'r3', 'r4'], orbs: ['hat'], bonds: { 'Oa-H1': 0.5, 'Ob-H1': 0.5, 'Fe-Oa': 1.5 }, lp: { br: 0.5, e2: 0.5, a4: 0.5 },
      text: 'H 原子转给 •OH，Fe 同时再给出一个电子。', orb: '电子配成新的 O–H 键。',
    },
    {
      title: '产物：Fe(IV)=O 与 H₂O', ep: 1, pos: G[6], q: { Fe: '4+', Oa: '2−' }, metals: { Fe: fe4 }, bonds: { 'Oa-H1': 0, 'Ob-H1': 1, 'Fe-Oa': 2 }, lp: { br: 0, e2: 0, a4: 0.35 },
      lpSpec: { a2: { away: 'Fe', ang: 65, az: 0, hint: [0, 1, 0] }, a3: { away: 'Fe', ang: 65, az: 180, hint: [0, 1, 0] }, a4: { away: 'Fe', ang: 10, az: 0 }, b1: { tet: ['H1', 'H2'], k: 0 }, b2: { tet: ['H1', 'H2'], k: 1 } },
      text: 'Fe 从 +2 升到 +4，溶液中没有游离的 •OH。Fe(IV)=O 也是很强的氧化剂，能夺取有机物的 H，或把 O 原子交给底物。O 上半透明的一对电子表示它还向 Fe 作 π 给予。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.55, type: 'R', label: 'Fe²⁺ + H₂O₂' }, { id: 'TS1', x: 0.15, E: 0.68, type: 'TS', label: '取代‡' }, { id: 'I1', x: 0.35, E: 0.52, type: 'I', label: 'Fe–O₂H₂' }, { id: 'TS2', x: 0.52, E: 0.8, type: 'TS', label: 'O–O 断开‡' },
      { id: 'I2', x: 0.65, E: 0.42, type: 'I', label: 'Fe–OH + •OH' }, { id: 'TS3', x: 0.8, E: 0.46, type: 'TS', label: '夺 H‡' }, { id: 'P', x: 1, E: 0.24, type: 'P', label: 'Fe=O + H₂O' },
    ],
  },
};
const factors: Factor[] = [
  {
    id: 'ox', label: '生成的氧化剂',
    options: [
      { label: '羟基自由基 •OH', text: '•OH 离开 Fe，进入溶液。它几乎能氧化所有有机物，常用来解释 Fenton 试剂的强氧化性。' },
      { label: 'Fe(IV)=O', variant: 'oxo', text: '•OH 还没离开就夺走 Fe 上 OH 的 H，生成 Fe(IV)=O。两者氧化许多底物得到的产物相同，所以很难分辨。' },
    ],
  },
  {
    id: 'ph', label: '溶液的 pH',
    options: [
      { label: '酸性（pH 约 3）', text: '铁保持溶解，反应效率最高。多数研究认为这时主要的氧化剂是 •OH。' },
      { label: '接近中性', dE: { TS2: -0.05 }, text: 'Fe(II) 部分水解成 [Fe(OH)]⁺，更容易给出电子，单步反应更快；但生成的 Fe(III) 会沉淀成氢氧化物，铁不能循环。有研究提出这时 Fe(IV) 的比例增大（待核实）。' },
    ],
  },
  {
    id: 'cyc', label: 'Fe(III) 怎样变回 Fe(II)',
    options: [
      { label: '只靠 H₂O₂', text: 'Fe³⁺ + H₂O₂ → Fe²⁺ + HO₂• + H⁺。这一步比 Fe(II) 的反应慢得多，所以加入少量铁盐以后，后期的反应速度由它决定。' },
      { label: '加抗坏血酸或光照', text: '还原剂或紫外光能很快把 Fe(III) 还原成 Fe(II)，使 •OH 不断生成。生物体内 O₂•⁻ 等还原剂也起这个作用，因此游离的铁会造成氧化损伤。' },
    ],
  },
];

const rx: Reaction = {
  id: 'fenton',
  module: 'electron-transfer',
  equation: '[Fe(H₂O)₆]²⁺ + H₂O₂ → [Fe(H₂O)₅(OH)]²⁺ + •OH + H₂O',
  netCharge: 2,
  view: { target: [1.2, 0.6, 0], dir: [0.2, 0.18, 1], dist: 13 },
  atoms, bonds, lps, orbitals, arrows,
  spectators: AQ.flatMap((o) => ligIds(o, 'H2O')),
  simplified: '溶剂水没有画出；画出的那个游离水，就是被 H₂O₂ 取代下来的水。',
  fields: [{ metal: 'Fe', z: 'O5', x: 'O1', ligands: [...AQ, 'W'].map((a) => ({ a, s: 0.8, p: 0.12, r0: 2.12 })).concat([{ a: 'Oa', s: 0.8, p: 0.14, r0: 2.12 }]) }],
  keyframes: [
    ...start,
    et,
    {
      title: '产物：[Fe(H₂O)₅(OH)]²⁺ 与 •OH', ep: 1, pos: F[4], q: { Fe: '3+', Oa: '−', Ob: '•' }, radicals: ['Ob'], exceptions: { Ob: 'radical' }, metals: { Fe: fe3 }, bonds: { 'Oa-Ob': 0 }, lp: { e1: 0, a3: 1, br: 1 },
      lpSpec: { a2: { tet: ['Fe', 'H1'], k: 0 }, a3: { tet: ['Fe', 'H1'], k: 1 } },
      text: 'Fe 从 +2 升到 +3，成为高自旋 d⁵。总反应常写成 Fe²⁺ + H₂O₂ → Fe³⁺ + OH⁻ + •OH；图中的 OH⁻ 还连在 Fe 上，酸性溶液中会再得到一个质子变成水。•OH 只有 7 个价电子，会马上去夺取别的分子的 H。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.55, type: 'R', label: 'Fe²⁺ + H₂O₂' }, { id: 'TS1', x: 0.15, E: 0.68, type: 'TS', label: '取代‡' }, { id: 'I1', x: 0.35, E: 0.52, type: 'I', label: 'Fe–O₂H₂' },
      { id: 'TS2', x: 0.6, E: 0.8, type: 'TS', label: 'O–O 断开‡' }, { id: 'P', x: 1, E: 0.38, type: 'P', label: 'Fe–OH + •OH' },
    ],
  },
  variantFactor: 'ox',
  variants: { oxo },
  factors,
  caveats: [
    '**存在争议**：Fenton 反应中起氧化作用的是游离的 •OH 还是 Fe(IV)=O，争论已久，答案与 pH、配体和底物有关。图中默认画教材中常见的 •OH。',
    'Fe 上的黑点只画出要转移的电子，全部 d 电子见“金属与 d 轨道”图。',
    '电子转移也可能经外层机理，或在 H₂O₂ 先失去质子之后进行，图中没有画（待核实）。',
    '键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
