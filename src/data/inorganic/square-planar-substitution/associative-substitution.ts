import type { AtomDef, BondDef, FieldDef, Keyframe, Lobe, LpDef, MetalState, NodePlane, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, fill1, fill2, vadd, vfrom, vmul } from '../../../engine/geom.ts';
import { ammonia, water, type Pos } from '../helpers.ts';

/* ---------- shared by the reactions of this module: associative substitution at square-planar Pt(II) ---------- */

/*
 * Pt sits at the origin, the complex lies in the xz plane. One substitution happens in the plane spanned by e (from Pt
 * to the leaving group X) and +y: the entering ligand Y comes down the normal (90°), becomes equatorial (60°) while X
 * bends away (−60°) and T, trans to X, stays at 180°: these three form the trigonal plane, the other two ligands are
 * axial. X then leaves downwards and Y takes its place, so the configuration is retained.
 */
export const PT: Vec3 = [0, 0, 0];
/** position in the plane of a substitution: angle from e towards +y, distance from Pt */
export const pol = (e: Vec3, deg: number, r: number): Vec3 => vadd(vmul(e, r * Math.cos(deg * D2R)), [0, r * Math.sin(deg * D2R), 0]);
/** stages: 0 far, 1 first transition state, 2 five-coordinate, 3 second transition state, 4 done; ry, rx = bond lengths */
export const entering = (e: Vec3, s: number, ry: number): Vec3 => [pol(e, 90, 3.6), pol(e, 80, ry + 0.6), pol(e, 60, ry + 0.08), pol(e, 14, ry + 0.02), pol(e, 0, ry)][s];
export const leaving = (e: Vec3, s: number, rx: number): Vec3 => [pol(e, 0, rx), pol(e, -14, rx + 0.02), pol(e, -60, rx + 0.12), pol(e, -74, rx + 0.65), pol(e, -42, 5.0)][s];
/** solvent water below the plane, pushed down while X leaves */
export const below = (s: number): Pos => water('W', [0, [-3.7, -3.8, -5.0, -5.6, -3.8][s], 0], [0.3, 1, 0.2], 40, [1, 0, 0]);
/** NH₃ with its lone pair towards Pt; h: hint perpendicular to the plane of its motion */
export const nh3 = (id: string, N: Vec3, h: Vec3): Pos => ammonia(id, N, vmul(N, -1), 0, h);
/** the three lone pairs of a halide that do not point at Pt; h: as above */
export const hal = (id: string, h: Vec3): LpDef[] => [0, 120, 240].map((az, i) => ({ id: `${id}${i}`, atom: id, away: 'Pt', ang: 70.5, az, hint: h }));
/** the pair used (or taken back) in the bond to Pt */
export const donor = (id: string, on: number): LpDef => ({ id: `${id}p`, atom: id, toward: 'Pt', on });
export const waterAtoms = (p: string): AtomDef[] => [{ id: p, el: 'O' }, { id: `${p}a`, el: 'H' }, { id: `${p}b`, el: 'H' }];
export const waterBonds = (p: string): BondDef[] => [{ a: p, b: `${p}a`, o: 1 }, { a: p, b: `${p}b`, o: 1 }];
export const freeWaterLps = (p: string): LpDef[] => [0, 1].map((k) => ({ id: `${p}${k + 1}`, atom: p, tet: [`${p}a`, `${p}b`] as [string, string], k: k as 0 | 1 }));

export const planar: MetalState = { ox: 2, d: 8, ve: 16, unpaired: 0, why: '平面四方形 d⁸：垂直于平面的 6p 轨道空着，所以能再接受一个配体' };
export const five: MetalState = { ox: 2, d: 8, ve: 18, unpaired: 0 };

/** entering lone pair (HOMO) and the empty 6p orbital normal to the plane */
export const attackLobes = (Y: string): Lobe[] => [
  { at: Y, toward: 'Pt', len: 1.35, w: 0.85, ph: 1 }, { at: 'Pt', dir: [0, 1, 0], len: 1.35, w: 0.85, ph: 1 }, { at: 'Pt', dir: [0, -1, 0], len: 1.35, w: 0.85, ph: -1 },
];
/** the p orbital of Pt along T–Pt–X, shared by the σ pairs of both ligands */
export const sharedLobes = (T: string, X: string): Lobe[] => [
  { at: 'Pt', toward: X, len: 1.1, w: 0.75, ph: 1 }, { at: 'Pt', toward: T, len: 1.1, w: 0.75, ph: -1 }, { at: X, toward: 'Pt', len: 0.95, w: 0.65, ph: 1 }, { at: T, toward: 'Pt', len: 0.95, w: 0.65, ph: -1 },
];
export const ptNode: NodePlane[] = [{ at: 'Pt', normal: [0, 1, 0], r: 0.9 }];

/* ---------- [Pt(dien)Br]+ + I− ---------- */

const E: Vec3 = [1, 0, 0];
const Z: Vec3 = [0, 0, 1];
const mir = (v: Vec3): Vec3 => [v[0], v[1], -v[2]];
// chelate ring from a penalty minimisation (Pt–N 2.02/2.04, N–C 1.49, C–C 1.51 Å, bite angle 83°); the other ring is its mirror image
const dien: Pos = (() => {
  const Na: Vec3 = [-2.02, 0, 0];
  const Nb: Vec3 = [-0.249, 0, 2.025];
  const Ca: Vec3 = [-2.531, -0.453, 1.326];
  const Cb: Vec3 = [-1.675, 0.211, 2.38];
  const p: Pos = { Na, Nb, Ca, Cb, Nc: mir(Nb), Cd: mir(Ca), Ce: mir(Cb), Ha: vfrom(Na, fill1(Na, PT, Ca, mir(Ca)), 1.02) };
  const two = (c: Vec3, n1: Vec3, n2: Vec3, ids: string[], r: number) => fill2(c, n1, n2).forEach((d, i) => {
    p[ids[i]] = vfrom(c, d, r);
    p[ids[i + 2]] = mir(p[ids[i]]);
  });
  two(Nb, PT, Cb, ['Hb1', 'Hb2', 'Hc1', 'Hc2'], 1.02);
  two(Ca, Na, Cb, ['H1', 'H2', 'H5', 'H6'], 1.09);
  two(Cb, Ca, Nb, ['H3', 'H4', 'H7', 'H8'], 1.09);
  return p;
})();
const dienAtoms: AtomDef[] = Object.keys(dien).map((id) => ({ id, el: id[0] }));
const hb = (c: string, hs: string[]): BondDef[] => hs.map((h) => ({ a: c, b: h, o: 1 }));
const dienBonds: BondDef[] = [
  ...['Na', 'Nb', 'Nc'].map((n) => ({ a: 'Pt', b: n, o: 1, dative: n })),
  ...[['Na', 'Ca'], ['Ca', 'Cb'], ['Cb', 'Nb'], ['Na', 'Cd'], ['Cd', 'Ce'], ['Ce', 'Nc']].map(([a, b]) => ({ a, b, o: 1 })),
  ...hb('Na', ['Ha']), ...hb('Nb', ['Hb1', 'Hb2']), ...hb('Nc', ['Hc1', 'Hc2']), ...hb('Ca', ['H1', 'H2']), ...hb('Cb', ['H3', 'H4']), ...hb('Cd', ['H5', 'H6']), ...hb('Ce', ['H7', 'H8']),
];
const RI = 2.6;
const RB = 2.43;
const RO = 2.05;
const direct = [0, 1, 2, 3, 4].map((s): Pos => ({ Pt: PT, ...dien, I: entering(E, s, RI), Br: leaving(E, s, RB), ...below(s) }));

/* solvent path: S replaces Br, then I replaces S */
const aqua = (O: Vec3): Pos => water('S', O, vmul(O, -1), 30, Z);
const wait: Vec3 = [-2.6, 3.6, -1.6];
const parkBr: Vec3 = [4.1, -2.9, -1.6];
const parkS: Vec3 = [2.4, -3.2, 2.4];
const viaS: Pos[] = [
  ...[0, 1, 2, 3].map((s): Pos => ({ Pt: PT, ...dien, S: [0, 0, 0], ...aqua(entering(E, s, RO)), Br: leaving(E, s, RB), I: wait, ...below(s) })),
  { Pt: PT, ...dien, ...aqua(entering(E, 4, RO)), Br: parkBr, I: entering(E, 0, RI), ...below(4) },
  ...[1, 2, 3].map((s): Pos => ({ Pt: PT, ...dien, ...aqua(leaving(E, s, RO)), Br: parkBr, I: entering(E, s, RI), ...below(s) })),
  { Pt: PT, ...dien, ...aqua(parkS), Br: parkBr, I: entering(E, 4, RI), ...below(4) },
];

const SPEC = [...Object.keys(dien), 'W', 'Wa', 'Wb'];
const halides = [...hal('I', Z), donor('I', 1), ...hal('Br', Z), donor('Br', 0)];
const f = (withS: boolean): FieldDef[] => [{
  metal: 'Pt', z: 'W', x: 'Nb',
  ligands: [
    ...['Na', 'Nb', 'Nc'].map((a) => ({ a, s: 1, r0: 2.04 })), { a: 'Br', s: 0.62, p: 0.1, r0: RB }, { a: 'I', s: 0.6, p: 0.08, r0: RI }, ...(withS ? [{ a: 'S', s: 0.75, p: 0.12, r0: RO }] : []),
  ],
}];
const q = { Pt: '2+', Br: '−', I: '−' };
const TRIG = 'I⁻、Br⁻ 和它们对面的 N 在同一个平面里，互成约 120°';

const solvent: Partial<ReactionBody> = {
  equation: '[Pt(dien)Br]⁺ + H₂O → [Pt(dien)(H₂O)]²⁺ + Br⁻；再与 I⁻ 反应得到 [Pt(dien)I]⁺',
  atoms: [{ id: 'Pt', el: 'Pt' }, { id: 'Br', el: 'Br' }, { id: 'I', el: 'I' }, ...waterAtoms('S'), ...dienAtoms, ...waterAtoms('W')],
  bonds: [{ a: 'Pt', b: 'Br', o: 1, dative: 'Br' }, { a: 'Pt', b: 'I', o: 0, dative: 'I' }, { a: 'Pt', b: 'S', o: 0, dative: 'S' }, ...waterBonds('S'), ...dienBonds, ...waterBonds('W')],
  lps: [...halides, donor('S', 1), { id: 'S2', atom: 'S', opp: ['Sa', 'Sb', 'Pt'] }, ...freeWaterLps('W')],
  fields: f(true),
  orbitals: [{ id: 'a1', lobes: attackLobes('S'), nodes: ptNode }, { id: 'a2', lobes: attackLobes('I'), nodes: ptNode }],
  arrows: [
    { id: 'e1', from: { lp: 'Sp' }, to: { atom: 'Pt' }, side: [1, 0, 0] }, { id: 'l1', from: { bond: ['Pt', 'Br'] }, to: { atom: 'Br' }, side: [0, -1, 0] },
    { id: 'e2', from: { lp: 'Ip' }, to: { atom: 'Pt' }, side: [1, 0, 0] }, { id: 'l2', from: { bond: ['Pt', 'S'] }, to: { atom: 'S' }, side: [0, -1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：[Pt(dien)Br]⁺ 与溶剂水', ep: 0, pos: viaS[0], q, metals: { Pt: planar }, arrows: ['e1'], orbs: ['a1'],
      text: '溶剂路径：先进攻 Pt 的不是 I⁻，而是溶剂分子（这里是 H₂O）。水是很弱的亲核试剂，但到处都是。', orb: '水的孤对电子（HOMO）与 Pt 上垂直于平面的空 6p 轨道（LUMO）同相重叠。',
    },
    { title: '过渡态 1：水接近 Pt', ts: true, ep: 0.12, pos: viaS[1], q, bonds: { 'Pt-S': 0.5 }, lp: { Sp: 0.5 }, arrows: ['e1'], orbs: ['a1'], text: '水从平面上方接近，Br⁻ 开始向下弯。这一步最慢，决定这条路径的速率。', orb: '两个轨道沿平面的法线重叠，配体平面不挡路。' },
    { title: '五配位中间体（含 H₂O）', ep: 0.25, pos: viaS[2], q, metals: { Pt: five }, bonds: { 'Pt-S': 1 }, lp: { Sp: 0 }, arrows: ['l1'], text: '三角双锥：水、Br⁻ 和对面的 N 在赤道平面上。' },
    { title: '过渡态 2：Br⁻ 离开', ts: true, ep: 0.37, pos: viaS[3], q, bonds: { 'Pt-Br': 0.5 }, lp: { Brp: 0.5 }, arrows: ['l1'], text: 'Br⁻ 带着电子对离开，水移进平面。' },
    {
      title: '水合物 [Pt(dien)(H₂O)]²⁺', ep: 0.5, pos: viaS[4], q, metals: { Pt: planar }, bonds: { 'Pt-Br': 0 }, lp: { Brp: 1 }, arrows: ['e2'], orbs: ['a2'],
      text: '水结合得弱，很容易被取代。溶液里的 I⁻ 接着进攻。这后半段很快，所以测到的速率与 I⁻ 的浓度无关。', orb: 'I⁻ 的孤对电子与 Pt 的空 6p 轨道同相重叠。I⁻ 的孤对电子能量高、弥散，重叠比水好得多。',
    },
    { title: '过渡态 3：I⁻ 接近 Pt', ts: true, ep: 0.62, pos: viaS[5], q, bonds: { 'Pt-I': 0.5 }, lp: { Ip: 0.5 }, arrows: ['e2'], orbs: ['a2'], text: '同样的缔合过程再走一次。', orb: 'I⁻ 的电子对进入 Pt 的空轨道。' },
    { title: '五配位中间体（含 I⁻）', ep: 0.74, pos: viaS[6], q, metals: { Pt: five }, bonds: { 'Pt-I': 1 }, lp: { Ip: 0 }, arrows: ['l2'], text: 'I⁻、水和对面的 N 在赤道平面上。' },
    { title: '过渡态 4：水离开', ts: true, ep: 0.86, pos: viaS[7], q, bonds: { 'Pt-S': 0.5 }, lp: { Sp: 0.5 }, arrows: ['l2'], text: '水带着电子对离开，I⁻ 移进平面。' },
    { title: '产物：[Pt(dien)I]⁺ 与 Br⁻', ep: 1, pos: viaS[8], q, metals: { Pt: planar }, bonds: { 'Pt-S': 0 }, lp: { Sp: 1 }, text: '产物与直接路径相同。两条路径同时进行，速率相加，就得到两项速率方程：速率 = (k₁ + k₂[I⁻])[配合物]。这条路径给出 k₁ 那一项。' },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.42, type: 'R', label: '反应物' }, { id: 'TS1', x: 0.12, E: 0.92, type: 'TS', label: '水进攻‡' }, { id: 'I1', x: 0.25, E: 0.78, type: 'I', label: '五配位' }, { id: 'TS2', x: 0.37, E: 0.88, type: 'TS', label: 'Br⁻ 离开‡' },
      { id: 'I2', x: 0.5, E: 0.52, type: 'I', label: '水合物' }, { id: 'TS3', x: 0.62, E: 0.74, type: 'TS', label: 'I⁻ 进攻‡' }, { id: 'I3', x: 0.74, E: 0.6, type: 'I', label: '五配位' }, { id: 'TS4', x: 0.86, E: 0.68, type: 'TS', label: '水离开‡' }, { id: 'P', x: 1, E: 0.26, type: 'P', label: '产物' },
    ],
  },
};

const keyframes: Keyframe[] = [
  {
    title: '反应物：[Pt(dien)Br]⁺ 与 I⁻', ep: 0, pos: direct[0], q, metals: { Pt: planar }, arrows: ['e1'], orbs: ['a1'],
    text: 'Pt(II) 是 d⁸，四个配体在一个平面上，上下两面都空着。dien（二亚乙基三胺）用三个 N 占住三个位置，能被取代的只剩 Br⁻。I⁻ 从平面上方靠近。',
    orb: 'I⁻ 的孤对电子（HOMO）与 Pt 上垂直于平面的空 6p 轨道（LUMO）同相重叠。Pt(II) 只有 16 个价电子，正好还能接受一对。',
  },
  {
    title: '过渡态 1：I⁻ 接近，四方锥', ts: true, ep: 0.28, pos: direct[1], q, bonds: { 'Pt-I': 0.5 }, lp: { Ip: 0.5 }, arrows: ['e1'], orbs: ['a1'],
    text: 'Pt–I 键开始形成，Br⁻ 向下弯，形状接近四方锥。先成键、后断键，所以叫缔合取代，速率与 I⁻ 的浓度有关。', orb: 'I⁻ 的电子对流进 Pt 的空轨道。',
  },
  {
    title: '五配位中间体：三角双锥', ep: 0.5, pos: direct[2], q, metals: { Pt: five }, bonds: { 'Pt-I': 1 }, lp: { Ip: 0 }, arrows: ['l1'], orbs: ['sh'],
    text: `Pt 达到 18 个价电子。${TRIG}；另外两个 N 在轴向。与 Br⁻ 相对的配体也在这个平面里，所以它对速率影响最大，这就是反位效应的来源。`,
    orb: 'Br⁻ 与对面的 N 共用 Pt 的同一个 p 轨道来成键，两者互相竞争。',
  },
  { title: '过渡态 2：Br⁻ 离开', ts: true, ep: 0.72, pos: direct[3], q, bonds: { 'Pt-Br': 0.5 }, lp: { Brp: 0.5 }, arrows: ['l1'], text: 'Br⁻ 带着电子对从下方离开，I⁻ 移进平面，占据 Br⁻ 原来的位置。' },
  { title: '产物：[Pt(dien)I]⁺ 与 Br⁻', ep: 1, pos: direct[4], q, metals: { Pt: planar }, bonds: { 'Pt-Br': 0 }, lp: { Brp: 1 }, text: '其余三个配体的位置都没有变：平面四方形的取代保持构型。Pt(II) 是软酸，更喜欢软的 I⁻。' },
];

const rx: Reaction = {
  id: 'associative-substitution',
  module: 'square-planar-substitution',
  equation: '[Pt(dien)Br]⁺ + I⁻ → [Pt(dien)I]⁺ + Br⁻',
  netCharge: 0,
  view: { target: [0.4, -0.4, 0], dir: [0.45, 0.4, 1], dist: 14 },
  atoms: [{ id: 'Pt', el: 'Pt' }, { id: 'Br', el: 'Br' }, { id: 'I', el: 'I' }, ...dienAtoms, ...waterAtoms('W')],
  bonds: [{ a: 'Pt', b: 'Br', o: 1, dative: 'Br' }, { a: 'Pt', b: 'I', o: 0, dative: 'I' }, ...dienBonds, ...waterBonds('W')],
  lps: [...halides, ...freeWaterLps('W')],
  spectators: SPEC,
  simplified: '平面下方只画了一个水分子代表溶剂，它不参加直接路径。',
  fields: f(false),
  orbitals: [{ id: 'a1', lobes: attackLobes('I'), nodes: ptNode }, { id: 'sh', lobes: sharedLobes('Na', 'Br') }],
  arrows: [{ id: 'e1', from: { lp: 'Ip' }, to: { atom: 'Pt' }, side: [1, 0, 0] }, { id: 'l1', from: { bond: ['Pt', 'Br'] }, to: { atom: 'Br' }, side: [0, -1, 0] }],
  keyframes,
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.42, type: 'R', label: '反应物' }, { id: 'TS1', x: 0.28, E: 0.8, type: 'TS', label: 'I⁻ 进攻‡' }, { id: 'I1', x: 0.5, E: 0.62, type: 'I', label: '五配位' }, { id: 'TS2', x: 0.72, E: 0.75, type: 'TS', label: 'Br⁻ 离开‡' }, { id: 'P', x: 1, E: 0.26, type: 'P', label: '产物' },
    ],
  },
  variantFactor: 'path',
  variants: { solvent },
  factors: [
    {
      id: 'path', label: '走哪条路径',
      options: [
        { label: '直接路径（k₂）', text: 'I⁻ 直接进攻 Pt，速率 = k₂[配合物][I⁻]。I⁻ 越浓越快。' },
        { label: '溶剂路径（k₁）', variant: 'solvent', text: '溶剂先取代 Br⁻，再被 I⁻ 换掉，速率 = k₁[配合物]。把测得的速率常数对 [I⁻] 作图是一条直线：斜率是 k₂，截距是 k₁。' },
      ],
    },
    {
      id: 'y', label: '进入的配体',
      options: [
        { label: 'I⁻', text: '软的亲核试剂，与软的 Pt(II) 作用强。对 trans-[Pt(py)₂Cl₂]（甲醇，30 °C），k₂ = 0.107 M⁻¹ s⁻¹。' },
        { label: 'Br⁻', dE: { TS1: 0.05 }, text: '同一个配合物，k₂ = 3.7 × 10⁻³ M⁻¹ s⁻¹，比 I⁻ 慢约 30 倍。' },
        { label: 'Cl⁻', dE: { TS1: 0.09 }, text: 'k₂ = 4.5 × 10⁻⁴ M⁻¹ s⁻¹，比 I⁻ 慢约 240 倍。速率明显随进入的配体变化，这是缔合机理的重要证据。' },
      ],
    },
    {
      id: 'x', label: '离开的配体（[Pt(dien)X]⁺ + py）',
      options: [
        { label: 'Br⁻', text: 'k₂ = 3.5 × 10⁻³ M⁻¹ s⁻¹。' },
        { label: 'Cl⁻', dE: { TS2: -0.02, TS1: -0.02 }, text: 'k₂ = 5.3 × 10⁻³ M⁻¹ s⁻¹，比 Br⁻ 稍快：硬的 Cl⁻ 与软的 Pt(II) 结合较弱。' },
        { label: 'CN⁻', dE: { R: -0.12, TS2: 0.12, I1: 0.02, TS1: 0.04 }, text: 'k₂ = 2.8 × 10⁻⁶ M⁻¹ s⁻¹，慢约一千倍。CN⁻ 与 Pt 之间有反馈 π 键，结合很牢。' },
      ],
    },
  ],
  caveats: [
    '五配位物种是真正的中间体还是过渡态，随反应而不同；两个过渡态哪个更高也不一定。图中按有中间体来画。',
    '影响因素中的速率常数取自 Miessler 表 12.12 和 12.13，测的是相近的反应，不是图中这一个；能量图中的升降只表示快慢方向。',
    '键长取典型值，d 轨道能级和轨道形状都是定性示意。能级按只含 σ、π 作用的角重叠模型计算，没有考虑 6s 与 5d(z²) 的混合；计入后 d(z²) 会低得多。',
  ],
};
export default rx;
