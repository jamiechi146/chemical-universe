import type { ArrowDef, AtomDef, BondDef, Keyframe, LpDef, MetalState, OrbitalDef, ProfilePoint, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, vfrom, vnorm } from '../../../engine/geom.ts';
import { dz2, ligAtoms, ligBonds, ligIds, type Pos } from '../helpers.ts';

/*
 * [M(H2O)6]n+ + H2*O → [M(H2O)5(*OH2)]n+ + H2O; the substituted site lies on +x.
 * M at the origin; O1–O4 in the yz plane at 45° to the axes, O5 on −x (spectators); L leaves below, E enters above the x axis (xy plane),
 * so that both pass between two of the four waters.
 *   default  I_d, Ni2+: one transition state, both bonds long        d  limiting D: five-coordinate intermediate
 *   a        limiting A, Ti3+: seven-coordinate intermediate
 * Ionic counting: every M–O bond dative. Typical lengths (Å): Ni–O 2.06, Ti–O 2.03; outer sphere 4.3.
 */
const S = Math.SQRT1_2;
/** water with O at p, its hydrogens spread around the direction d in the plane that contains `side` (⊥ d) */
export const wat = (id: string, p: Vec3, d: Vec3, side: Vec3): Pos => {
  const u = vnorm(d);
  const k = u[0] * side[0] + u[1] * side[1] + u[2] * side[2];
  const s = vnorm([side[0] - k * u[0], side[1] - k * u[1], side[2] - k * u[2]]);
  const h = (g: number): Vec3 => [0, 1, 2].map((i) => u[i] * Math.cos(52.3 * D2R) + g * s[i] * Math.sin(52.3 * D2R)) as Vec3;
  return { [id]: p, [id + 'a']: vfrom(p, h(1), 0.97), [id + 'b']: vfrom(p, h(-1), 0.97) };
};
export const CORE = ['O1', 'O2', 'O3', 'O4', 'O5'];
const EQ: [string, number, number][] = [['O1', 1, 1], ['O2', 1, -1], ['O3', -1, -1], ['O4', -1, 1]];
/** the five waters that stay, M–O = r; `back` (degrees) bends the four of them away from the entering side */
export const core = (r: number, back = 0): Pos => {
  const c = Math.cos(back * D2R);
  const x = -Math.sin(back * D2R);
  const p: Pos = {};
  for (const [id, y, z] of EQ) {
    const d: Vec3 = [x, y * S * c, z * S * c];
    Object.assign(p, wat(id, vfrom([0, 0, 0], d, r), d, [1, 0, 0]));
  }
  return Object.assign(p, wat('O5', [-r, 0, 0], [-1, 0, 0], [0, 0, 1]));
};
/** direction in the xy plane at `deg` from +x */
export const dir = (deg: number): Vec3 => [Math.cos(deg * D2R), Math.sin(deg * D2R), 0];
const Z: Vec3 = [0, 0, 1];
export const site = (id: string, deg: number, r: number): Pos => wat(id, vfrom([0, 0, 0], dir(deg), r), dir(deg), Z);

const frame = (r: number, back: number, l: [number, number], e: [number, number]): Pos => ({ M: [0, 0, 0], ...core(r, back), ...site('L', l[0], l[1]), ...site('E', e[0], e[1]) });

const atoms = (el: string): AtomDef[] => [
  { id: 'M', el }, ...CORE.flatMap((o) => ligAtoms(o, 'H2O')), ...ligAtoms('L', 'H2O'), { id: 'E', el: 'O', lab: '¹⁷O' }, { id: 'Ea', el: 'H' }, { id: 'Eb', el: 'H' },
];
const bonds: BondDef[] = [
  ...CORE.map((o) => ({ a: 'M', b: o, o: 1, dative: o })), { a: 'M', b: 'L', o: 1, dative: 'L' }, { a: 'M', b: 'E', o: 0, dative: 'E' },
  ...[...CORE, 'L', 'E'].flatMap((o) => ligBonds(o, 'H2O')),
];
const lps: LpDef[] = [
  { id: 'e', atom: 'E', toward: 'M' }, { id: 'e2', atom: 'E', opp: ['Ea', 'Eb', 'M'] }, { id: 'l', atom: 'L', toward: 'M', on: 0 }, { id: 'l2', atom: 'L', opp: ['La', 'Lb', 'M'] },
  ...CORE.map((o) => ({ id: 'p' + o, atom: o, opp: [o + 'a', o + 'b', 'M'] })),
];
const donor = (id: string, d: Vec3): OrbitalDef => ({ id, lobes: [{ at: 'E', toward: 'M', len: 1.2, w: 0.75, ph: 1 }, { at: 'E', away: 'M', len: 0.55, w: 0.42, ph: -1 }, ...dz2('M', d, 1, 1.2, 0.72)] });
const arrows: ArrowDef[] = [
  { id: 'in', from: { lp: 'e' }, to: { atom: 'M' }, side: [-1, 1, 0] }, { id: 'out', from: { bond: ['M', 'L'] }, to: { atom: 'L' }, side: [-1, -1, 0] },
];
const spectators = CORE.flatMap((o) => ligIds(o, 'H2O'));
const field = (r0: number) => [{ metal: 'M', z: 'O5', x: 'O1', ligands: [...CORE, 'L', 'E'].map((a) => ({ a, s: 0.8, p: 0.12, r0 })) }];

const why = '弱场的水配合物，成键以 σ 给予为主，不受 18 电子规则约束';
const ni6: MetalState = { ox: 2, d: 8, ve: 20, unpaired: 2, why };
const ni5: MetalState = { ox: 2, d: 8, ve: 18, unpaired: 2 };
const ti = (ve: number): MetalState => ({ ox: 3, d: 1, ve, unpaired: 1, why });
const pt = (id: string, x: number, E: number, type: ProfilePoint['type'], label: string): ProfilePoint => ({ id, x, E, type, label });

const NI = 2.06;
const TI = 2.03;
const q = { M: '2+' };
const q3 = { M: '3+' };

const last = (metals: Record<string, MetalState>, charge: Record<string, string>, pos: Pos): Keyframe => ({
  title: '产物：¹⁷O 水进入内层', ep: 1, pos, q: charge, metals, bonds: { 'M-E': 1, 'M-L': 0 }, lp: { e: 0, l: 1 },
  text: '反应物和产物在化学上完全相同，只有同位素标记不同，所以反应的能量变化为零，平衡常数约等于 1。用 ¹⁷O 核磁共振可以测出交换的快慢。',
});

const D: Partial<ReactionBody> = {
  equation: '[Ni(H₂O)₆]²⁺ + H₂¹⁷O → [Ni(H₂O)₅(¹⁷OH₂)]²⁺ + H₂O（D 极限的画法）',
  arrows, orbitals: [donor('fill', dir(10)), { id: 'vac', lobes: dz2('M', [1, 0, 0], 1, 1.3, 0.8) }],
  keyframes: [
    {
      title: '反应物：六水合离子', ep: 0, pos: frame(NI, 0, [0, NI], [50, 5.0]), q, metals: { M: ni6 }, arrows: ['out'],
      text: '解离机理（D）的极限：先断键，后成键。外面的水还没有参加进来。',
    },
    {
      title: '过渡态 1：一个水离开', ts: true, ep: 0.28, pos: frame(NI - 0.02, 0, [-14, 3.1], [48, 4.9]), q, arrows: ['out'], bonds: { 'M-L': 0.4 }, lp: { l: 0.5 },
      text: 'M–O 键几乎断开，新的水还没有结合。粒子的总体积变大，所以活化体积为正。',
    },
    {
      title: '五配位中间体（四方锥）', ep: 0.5, pos: frame(NI - 0.04, 0, [-50, 4.6], [44, 4.6]), q, metals: { M: ni5 }, arrows: ['in'], orbs: ['vac'], bonds: { 'M-L': 0 }, lp: { l: 1 },
      text: '金属少了一个配体，留下一个空位。D 机理的标志，就是这个中间体有一定的寿命，能在几种配体之间挑选。',
      orb: '失去 x 方向的配体后，沿这个方向的 d(z²) 型轨道反键作用减弱，能量降低，正好对着空位，准备接受新的孤对电子。',
    },
    {
      title: '过渡态 2：新的水进入', ts: true, ep: 0.72, pos: frame(NI - 0.02, 0, [-50, 4.9], [14, 3.1]), q, arrows: ['in'], orbs: ['fill'], bonds: { 'M-E': 0.4 }, lp: { e: 0.6 },
      text: '微观可逆性：进来的水走的路，正是离开的水走的路反过来，两个过渡态一样高。', orb: '水的孤对电子与金属的 d(z²) 型轨道同相重叠。',
    },
    last({ M: ni6 }, q, frame(NI, 0, [-50, 5.0], [0, NI])),
  ],
  profile: { points: [pt('R', 0, 0.35, 'R', '反应物'), pt('TS', 0.28, 0.86, 'TS', '断键‡'), pt('I', 0.5, 0.74, 'I', '五配位'), pt('TS2', 0.72, 0.86, 'TS', '成键‡'), pt('P', 1, 0.35, 'P', '产物')] },
};

const A: Partial<ReactionBody> = {
  equation: '[Ti(H₂O)₆]³⁺ + H₂¹⁷O → [Ti(H₂O)₅(¹⁷OH₂)]³⁺ + H₂O（A 极限的画法）',
  netCharge: 3, atoms: atoms('Ti'), arrows, fields: field(TI),
  orbitals: [{ id: 'fill', lobes: [{ at: 'E', toward: 'M', len: 1.2, w: 0.75, ph: 1 }, { at: 'E', away: 'M', len: 0.55, w: 0.42, ph: -1 }, ...[1, -1].flatMap((s) => [{ at: 'M', dir: [s * 0.7, s * 0.71, 0] as Vec3, len: 1.15, w: 0.68, ph: 1 as const }, { at: 'M', dir: [s * 0.7, -s * 0.71, 0] as Vec3, len: 1.15, w: 0.68, ph: -1 as const }])] }],
  keyframes: [
    {
      title: '反应物：[Ti(H₂O)₆]³⁺', ep: 0, pos: frame(TI, 0, [0, TI], [50, 4.6]), q: q3, metals: { M: ti(13) }, arrows: ['in'], orbs: ['fill'],
      text: '缔合机理（A）的极限：先成键，后断键。Ti³⁺ 只有 1 个 d 电子，三个 t₂g 轨道中有空的，可以再接受一对电子。',
      orb: '图中的 t₂g 型轨道是空的，它的瓣指向配体之间的缝隙，与进入的水的孤对电子同相重叠。如果这些轨道里有电子，就会互相排斥。',
    },
    {
      title: '过渡态 1：第七个水进入', ts: true, ep: 0.28, pos: frame(TI + 0.02, 6, [-22, 2.08], [40, 2.8]), q: q3, arrows: ['in'], orbs: ['fill'], bonds: { 'M-E': 0.4 }, lp: { e: 0.6 },
      text: '原来的六个配体互相靠拢，给新来的水让出位置，旧键还没有断。外面的水被拉进来，总体积变小，所以活化体积为负。', orb: '新的 M–O 键正在形成。',
    },
    {
      title: '七配位中间体', ep: 0.5, pos: frame(TI + 0.06, 10, [-38, 2.13], [38, 2.13]), q: q3, metals: { M: ti(15) }, arrows: ['out'], bonds: { 'M-E': 1 }, lp: { e: 0 },
      text: '两个水处在对称的位置，离开哪一个的机会相同。这时离开的是原来的那一个。',
    },
    {
      title: '过渡态 2：原来的水离开', ts: true, ep: 0.72, pos: frame(TI + 0.02, 6, [-40, 2.8], [22, 2.08]), q: q3, arrows: ['out'], bonds: { 'M-L': 0.4 }, lp: { l: 0.5 },
      text: '与第一个过渡态互为镜像，两者一样高。',
    },
    last({ M: ti(13) }, q3, frame(TI, 0, [-50, 4.6], [0, TI])),
  ],
  profile: { points: [pt('R', 0, 0.35, 'R', '反应物'), pt('TS', 0.28, 0.7, 'TS', '成键‡'), pt('I', 0.5, 0.6, 'I', '七配位'), pt('TS2', 0.72, 0.7, 'TS', '断键‡'), pt('P', 1, 0.35, 'P', '产物')] },
};

const rx: Reaction = {
  id: 'water-exchange',
  module: 'octahedral-substitution',
  equation: '[Ni(H₂O)₆]²⁺ + H₂¹⁷O → [Ni(H₂O)₅(¹⁷OH₂)]²⁺ + H₂O',
  netCharge: 2,
  view: { target: [0.8, 0, 0], dir: [0.25, 0.2, 1], dist: 12 },
  atoms: atoms('Ni'), bonds, lps, arrows, spectators,
  fields: field(NI),
  orbitals: [donor('fill', dir(20))],
  simplified: '溶剂水只画出一个，就是进入内层的 ¹⁷O 水；第二层的其他水没有画。',
  keyframes: [
    {
      title: '反应物：[Ni(H₂O)₆]²⁺ 与外层的水', ep: 0, pos: frame(NI, 0, [0, NI], [48, 4.3]), q, metals: { M: ni6 }, arrows: ['in', 'out'], orbs: ['fill'],
      text: '进入的水用 ¹⁷O 标记。它先待在外层，靠氢键与配位水接触。交换机理（I）中没有可以检测到的中间体，断键和成键在同一步里完成。',
      orb: '进入的水的孤对电子与 Ni 的 e_g 型轨道（图中为 d(z²)）在 M–O 方向同相重叠。Ni²⁺ 的 e_g 轨道里已经有两个反键电子，所以旧键较弱。',
    },
    {
      title: '过渡态：两条键都很长', ts: true, ep: 0.5, pos: frame(NI - 0.03, 0, [-27, 2.95], [27, 2.95]), q, arrows: ['in', 'out'], orbs: ['fill'], bonds: { 'M-L': 0.35, 'M-E': 0.35 }, lp: { l: 0.6, e: 0.6 },
      text: '一个水正在离开，另一个正在进来，两条 Ni–O 键都又长又弱，接近五配位。断键比成键更重要，所以记作 I_d（解离型交换）。', orb: '新键和旧键共用同一个 e_g 型轨道。',
    },
    last({ M: ni6 }, q, frame(NI, 0, [-48, 4.3], [0, NI])),
  ],
  profile: { points: [pt('R', 0, 0.35, 'R', '反应物'), pt('TS', 0.5, 0.76, 'TS', '交换‡'), pt('P', 1, 0.35, 'P', '产物')] },
  variantFactor: 'mech',
  variants: { d: D, a: A },
  factors: [
    {
      id: 'mech', label: '机理',
      options: [
        { label: 'I_d：解离型交换', text: '断键领先，成键落后，但没有真正的五配位中间体。Ni²⁺ 是典型例子。' },
        { label: 'D：解离的极限', variant: 'd', text: '先离开一个水，生成五配位中间体，再结合新的水。水是溶剂，浓度没法改变，所以只看速率方程分不清 D 和 I_d。' },
        { label: 'A：缔合的极限', variant: 'a', text: '先结合第七个水，再离开一个。d 电子少、离子又较大时才有可能，图中以 Ti³⁺（d¹）为例。介于 A 与 I_d 之间、成键领先的叫 I_a。' },
      ],
    },
    {
      id: 'metal', label: '金属离子（25 °C 的交换速率常数）',
      options: [
        { label: 'Ni²⁺（d⁸）', text: '3.2 × 10⁴ s⁻¹，I_d。失去一个配体要损失一部分配体场稳定化能，所以在活泼的二价离子中算慢的。' },
        { label: 'Mn²⁺（高自旋 d⁵）', dE: { TS: -0.14 }, text: '没有配体场稳定化能可以损失，交换比 Ni²⁺ 快得多。t₂g 只是半满，进入的水受到的排斥小，机理偏向 I_a。' },
        { label: 'V²⁺（d³）', dE: { TS: 0.12 }, text: '8.7 × 10¹ s⁻¹。三个电子都在 t₂g，配体场稳定化能大，所以慢；机理归为 I_a。' },
        { label: 'Cr³⁺（d³）', dE: { TS: 0.24 }, text: '2.4 × 10⁻⁶ s⁻¹，半衰期约 80 小时，是惰性的代表。同样是 d³，电荷高，Cr–O 键更强；机理归为 I_a。' },
      ],
    },
    {
      id: 'dv', label: '怎样判别：活化体积',
      options: [
        { label: '常压', text: '只测速率常数，看不出机理。' },
        { label: '加高压，速率变慢', dE: { TS: 0.05 }, text: '活化体积为正：过渡态比反应物占地方，说明断键领先（D 或 I_d）。Ni²⁺ 属于这一类。' },
        { label: '加高压，速率变快', dE: { TS: -0.05 }, text: '活化体积为负：外层的水被拉进内层，说明成键领先（A 或 I_a）。从 Mn²⁺ 到 Ni²⁺，离子变小、t₂g 电子变多，活化体积由负逐渐变正。' },
      ],
    },
  ],
  // the limiting mechanisms have two equal transition states and an intermediate: they move together
  evalFactors: (sel) => {
    const pick = rx.factors.map((F) => ({ F, o: F.options[sel[F.id] ?? 0] }));
    const dE: Record<string, number> = {};
    for (const { o } of pick) for (const k in o.dE ?? {}) dE[k] = (dE[k] ?? 0) + o.dE![k];
    if (sel.mech) Object.assign(dE, { I: dE.TS ?? 0, TS2: dE.TS ?? 0 });
    return { dE, lines: pick.filter(({ o }) => o.text).map(({ F, o }) => ({ f: F.label.replace(/\s*[（(].*$/, ''), t: o.text! })), jumps: [] };
  },
  caveats: [
    '**部分争议**：I_a 与 I_d 之间没有明确的分界，是逐渐过渡的；有计算研究对某些离子（例如 V²⁺、Mn²⁺）的归属提出过不同看法（待核实）。',
    '速率常数取自 Miessler 表 12.1；Mn²⁺ 不在表中，只写了定性比较。各离子的机理归属依据所引论文的题录，没有读全文（待核实）。',
    'Ti³⁺ 接近 A 极限、七配位中间体的几何都是示意（待核实）。Ni²⁺ 一般认为走 I_d，D 的画法只用来比较。',
    '切换金属离子时只改能量图，三维图中的金属不变。键长取典型值，d 轨道能级和轨道形状为定性示意。',
  ],
};
export default rx;
