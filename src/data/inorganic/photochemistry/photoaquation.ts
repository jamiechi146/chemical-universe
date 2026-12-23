import type { Keyframe, LpDef, MetalState, ProfilePoint, Reaction, Vec3 } from '../../../engine/types.ts';
import { vmul } from '../../../engine/geom.ts';
import { bound, d4, dz2, ligAtoms, ligBonds, ligIds, ligand, type Pos } from '../helpers.ts';

/*
 * [Cr(NH3)6]3+ + H2O + light → [Cr(NH3)5(H2O)]3+ + NH3.
 * The t2g → eg electron of the 4T2g state goes from d(xy) to d(x2−y2): the four ligands of ONE PLANE are weakened, the two on the
 * axis perpendicular to it are not (Doclo et al., Inorg. Chem. 1998, 37, 3842: axial compression, equatorial elongation).
 * Cr at the origin. That plane contains NL (+x, leaves), NT (−x) and N1, N3 at ±U; N2, N4 at ±V are the axial pair.
 * Water W enters above, NH3 leaves below, both in the xy plane between two ligands.
 * Lengths (Å): Cr–N 2.07 (ground), 2.17 / 2.04 in 4T2g (illustrative), Cr–OH2 2.00.
 */
const h = Math.SQRT1_2;
const X: Vec3 = [1, 0, 0];
const U: Vec3 = [0, h, h];
const V: Vec3 = [0, h, -h];
const O: Vec3 = [0, 0, 0];
/** eq, ax: lengths in the weakened plane and on the axis; l, dl: leaving NH3; w, dw: water */
const f = (eq: number, ax: number, l: Vec3, dl: Vec3, w: Vec3, dw: Vec3): Pos => ({
  Cr: O, ...ligand('NL', 'NH3', l, dl), ...bound('NT', 'NH3', O, [-1, 0, 0], eq),
  ...bound('N1', 'NH3', O, U, eq, 0), ...bound('N3', 'NH3', O, vmul(U, -1), eq, 60), ...bound('N2', 'NH3', O, V, ax, 30), ...bound('N4', 'NH3', O, vmul(V, -1), ax, 90),
  ...ligand('W', 'H2O', w, dw, 90),
});
const Wfar: Vec3 = [2.7, 3.5, 0];
const dW: Vec3 = [0.4, 0.92, 0];
const F: Pos[] = [
  f(2.07, 2.07, [2.07, 0, 0], X, Wfar, dW),
  f(2.17, 2.04, [2.2, 0, 0], X, [2.6, 3.3, 0], dW),
  f(2.12, 2.06, [3.0, -1.05, 0], [0.9, -0.42, 0], [2.2, 1.85, 0], [0.72, 0.69, 0]),
  f(2.07, 2.07, [3.3, -2.5, 0], [0.5, -0.87, 0], [2.0, 0, 0], X),
  f(2.07, 2.07, [3.7, -3.5, 0], [0.5, -0.87, 0], [2.0, 0, 0], X),
];
// doublet: only the spins change, so the shape stays that of the ground state until the attack
const D2 = f(2.07, 2.07, [2.07, 0, 0], X, [2.45, 2.95, 0], [0.5, 0.86, 0]);
const Dts = f(2.08, 2.07, [2.75, -1.1, 0], [0.9, -0.43, 0], [2.05, 1.6, 0], [0.78, 0.63, 0]);

const N = ['NL', 'NT', 'N1', 'N2', 'N3', 'N4'];
const q = { Cr: '3+' };
const why = 't₂g 只有三个电子，e_g 空着；经典配合物不受 18 电子规则约束';
const g: MetalState = { ox: 3, d: 3, ve: 15, unpaired: 3, why };
const quartet: MetalState = { ox: 3, d: 3, ve: 15, unpaired: 3, occ: [0, 1, 1, 1, 0], why: '激发态：t₂g²e_g¹' };
const doublet: MetalState = { ox: 3, d: 3, ve: 15, unpaired: 1, occ: [2, 1, 0, 0, 0], why: '激发态：三个电子都在 t₂g，但有两个自旋相反' };
const lps: LpDef[] = [{ id: 'nl', atom: 'NL', toward: 'Cr', on: 0 }, { id: 'wm', atom: 'W', toward: 'Cr' }, { id: 'wf', atom: 'W', tet: ['Wa', 'Wb'], k: 1 }];
const T2 = { term: '⁴T₂g', mult: 4 as const, text: '⁴T₂g：一个电子从 t₂g 到 e_g*，自旋不变' };
const E2 = { term: '²Eg', mult: 2 as const, text: '²Eg：电子仍在 t₂g，一个自旋翻转' };

const start: Keyframe[] = [
  {
    title: '反应物：[Cr(NH₃)₆]³⁺，水在外层', ep: 0, pos: F[0], q, metals: { Cr: g }, photo: 'hν：t₂g → e_g*，⁴A₂g → ⁴T₂g',
    text: 'Cr(III) 是 d³，三个电子自旋相同，各占一个 t₂g 轨道，基态记作 ⁴A₂g。在暗处，它与水交换配体非常慢。图中只画出将要进来的那个水。',
  },
  {
    title: '吸收光子：⁴T₂g', ep: 0.1, q, metals: { Cr: quartet }, orbs: ['x2'], excited: T2,
    text: '一个电子从 d(xy) 跳到 d(x²−y²)，自旋方向不变。原子核来不及移动，六个 Cr–N 键仍一样长。',
    orb: 'd(x²−y²) 的四个瓣正对同一平面上的四个 NH₃，是这四个 Cr–N 键的反键轨道。原来的 d(xy) 在配体之间，几乎不影响成键。所以这一跳直接削弱了四个键。',
  },
];
const last = (title: string, text: string): Keyframe[] => [
  { title, ep: 0.8, pos: F[3], q, metals: { Cr: g }, bonds: { 'Cr-NL': 0, 'Cr-W': 1 }, lp: { nl: 1, wm: 0 }, orbs: ['sg'], text, orb: '水的一对孤对电子与 Cr 空的 e_g 轨道同相重叠，形成新的 σ 键。' },
  {
    title: '产物：[Cr(NH₃)₅(H₂O)]³⁺ 与 NH₃', ep: 1, pos: F[4], q, metals: { Cr: g },
    text: 'Cr 始终是 +3 价。放出的 NH₃ 在酸性溶液中变成 NH₄⁺（没有画出），不会再配位回去。回到基态后，产物同样惰性，要再换一个 NH₃，还需要再吸收光子。',
  },
];
const quartetFrames: Keyframe[] = [
  ...start,
  {
    title: '变形：一个平面上的四个键伸长', ep: 0.1, pos: F[1], q, metals: { Cr: quartet }, orbs: ['x2'], arrows: ['lv'], excited: T2,
    text: '激发态有自己的形状：平面上的四个 Cr–N 键变长，与平面垂直的两个稍微变短。变长的键很容易断开。能量图中，这段变形并入同一个激发态，没有另画。',
    orb: '反键电子在 d(x²−y²) 中，键伸长后它的能量降低，所以变形会自动发生。',
  },
  {
    title: '过渡态：NH₃ 离开，水进入', ts: true, ep: 0.45, pos: F[2], q, arrows: ['lv', 'en'], orbs: ['en'], bonds: { 'Cr-NL': 0.3, 'Cr-W': 0.25 }, lp: { nl: 0.7, wm: 0.75 },
    text: '平面上的一个 NH₃ 带着孤对电子离开，旁边的水补上来。大约在这时，那个电子落回 t₂g，配合物回到基态；到底在哪一刻，还不清楚。',
    orb: 'NH₃ 离开后，e_g 轨道朝空位的一瓣能量降低，水的孤对电子与它同相重叠。',
  },
  ...last('水占据空位，回到基态', '电子回到 t₂g，新的 Cr–O 键已经形成。只要激发态没有先失去能量，一个光子就能换掉一个配体。'),
];
const doubletFrames: Keyframe[] = [
  ...start,
  {
    title: '系间窜越：到达 ²Eg', ep: 0.26, pos: D2, q, metals: { Cr: doublet }, orbs: ['t2'], arrows: ['en'], excited: E2,
    text: '电子回到 t₂g，但一个电子的自旋翻转了。没有电子在 e_g*，所以键长几乎与基态相同。回到基态要再翻转一次自旋，因此这个态的寿命长得多。',
    orb: '两个电子可以挤进同一个 t₂g 轨道，空出另一个。空的 t₂g 轨道朝向配体之间，水的孤对电子正好从那里进来（定性示意）。',
  },
  {
    title: '过渡态：水先进来', ts: true, ep: 0.52, pos: Dts, q, arrows: ['en', 'lv'], orbs: ['en'], bonds: { 'Cr-NL': 0.4, 'Cr-W': 0.4 }, lp: { nl: 0.6, wm: 0.6 },
    text: '这里画的是二重态自己反应：水靠近时，NH₃ 同时离开。另一种看法是，²Eg 先吸热回到 ⁴T₂g，再从那里断键。两种情况都需要一些热能。',
    orb: '水的孤对电子流进 Cr 的空轨道，NH₃ 的一对电子随它离开。',
  },
  ...last('水占据空位，回到基态', '水进入配位层。三个电子的自旋又变回相同方向，这是第二次系间窜越，配合物回到基态；它与换配体谁先谁后，图中没有区分。'),
];
const P0: ProfilePoint[] = [{ id: 'R', x: 0, E: 0.12, type: 'R', label: '⁴A₂g', term: '⁴A₂g' }, { id: 'X1', x: 0.1, E: 0.86, type: 'X', via: 'hv', term: '⁴T₂g', label: '⁴T₂g' }];
const P9: ProfilePoint = { id: 'P', x: 1, E: 0.2, type: 'P', label: '[Cr(NH₃)₅(H₂O)]³⁺' };

const rx: Reaction = {
  id: 'photoaquation',
  module: 'photochemistry',
  equation: '[Cr(NH₃)₆]³⁺ + H₂O → [Cr(NH₃)₅(H₂O)]³⁺ + NH₃（hν）',
  netCharge: 3,
  view: { target: [0.8, 0, 0], dir: [0.35, 0.22, 1], dist: 14.5 },
  atoms: [{ id: 'Cr', el: 'Cr' }, ...N.flatMap((n) => ligAtoms(n, 'NH3')), ...ligAtoms('W', 'H2O')],
  bonds: [...N.flatMap((n) => [{ a: 'Cr', b: n, o: 1, dative: n }, ...ligBonds(n, 'NH3')]), { a: 'Cr', b: 'W', o: 0, dative: 'W' }, ...ligBonds('W', 'H2O')],
  lps,
  spectators: ['NT', 'N1', 'N2', 'N3', 'N4'].flatMap((n) => ligIds(n, 'NH3')),
  simplified: '溶剂水只画出进入的那一个；抗衡离子和接住 NH₃ 的 H₃O⁺ 没有画出。',
  fields: [{ metal: 'Cr', z: 'N2', x: 'NT', ligands: [...N.map((a) => ({ a, s: 0.9, p: 0.02, r0: 2.07 })), { a: 'W', s: 0.8, p: 0.1, r0: 2.0 }] }],
  orbitals: [
    { id: 'x2', lobes: d4('Cr', X, U, 1, 1.6, 0.85) },
    { id: 't2', lobes: [...d4('Cr', [h, 0.5, 0.5], [h, -0.5, -0.5], 1, 1.35, 0.75), { at: 'W', toward: 'Cr', len: 1.1, w: 0.75, ph: 1 }] },
    { id: 'en', lobes: [{ at: 'W', toward: 'Cr', len: 1.15, w: 0.75, ph: 1 }, ...dz2('Cr', X, 1, 1.35, 0.8)] },
    { id: 'sg', lobes: [{ at: 'W', toward: 'Cr', len: 1.05, w: 0.7, ph: 1 }, ...dz2('Cr', X, 1, 1.2, 0.75)] },
  ],
  arrows: [
    { id: 'lv', from: { bond: ['Cr', 'NL'] }, to: { atom: 'NL' }, side: [0, -1, 0] },
    { id: 'en', from: { lp: 'wm' }, to: { atom: 'Cr' }, side: [-0.6, 0.8, 0] },
  ],
  keyframes: quartetFrames,
  profile: { points: [...P0, { id: 'TS', x: 0.45, E: 0.92, type: 'TS', label: '换配体‡' }, P9] },
  variantFactor: 'st',
  variants: {
    doublet: {
      keyframes: doubletFrames,
      profile: { points: [...P0, { id: 'X2', x: 0.26, E: 0.62, type: 'X', via: 'isc', term: '²Eg', label: '²Eg' }, { id: 'TS', x: 0.52, E: 0.8, type: 'TS', label: '换配体‡' }, P9] },
    },
  },
  factors: [
    {
      id: 'st', label: '发生反应的激发态（存在争议）',
      options: [
        { label: '四重态 ⁴T₂g', text: 'e_g* 上有电子，键被削弱，断键几乎不需要再加热。这个态能解释大多数铬(III) 胺配合物失去哪一个配体。' },
        { label: '二重态 ²Eg', variant: 'doublet', text: '能量较低，寿命较长，但键没有变弱，反应要多越过一段能垒。它是自己反应，还是先回到四重态，仍有不同看法。' },
      ],
    },
    {
      id: 'q', label: '加入能猝灭 ²Eg 的物质',
      options: [
        { label: '不加', text: '两种激发态都有机会反应。' },
        { label: '加入', text: '在相近的 [Cr(en)₃]³⁺ 中，发光被猝灭时，大部分光水合也随之消失，说明 ²Eg 参与了反应；但约 30% 的产物在几纳秒内就已生成，这部分不经过长寿命的 ²Eg。[Cr(NH₃)₆]³⁺ 的情况可以类比。' },
      ],
    },
    {
      id: 'h', label: '光照还是加热',
      options: [
        { label: '光照', text: '光子提供的能量远大于热反应的能垒，室温下就能较快换掉配体。' },
        { label: '在暗处加热', jump: 'associative-chromium', text: '三个电子都留在 t₂g，没有哪个键被特别削弱，要靠进来的配体帮忙。这条路不经过图中的激发态，机理见铬(III) 的热取代。' },
      ],
    },
    {
      id: 'l', label: '把一个 NH₃ 换成 NCS⁻',
      options: [
        { label: '[Cr(NH₃)₆]³⁺', text: '六个配体相同，失去哪一个都一样。' },
        { label: '[Cr(NH₃)₅(NCS)]²⁺', dE: { X1: -0.04, TS: -0.04 }, text: '加热时离开的主要是 NCS⁻，光照时主要是 NH₃。Adamson 规则：光照时，平均配体场最弱的那条轴被活化；这条轴上场较强的配体（这里是 NH₃）优先离开。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：发生反应的是 ⁴T₂g 还是 ²Eg，各占多少，长期没有一致意见，可在影响因素中切换查看。',
    '⁴T₂g 有三种等价的变形方向，图中只取一种。变形后的键长是示意，方向（一个平面伸长、一条轴缩短）与密度泛函计算一致。',
    '²Eg 在 d 轨道图中画成“一对加一个”，这是简化；真实的 ²Eg 是几种排布的混合。',
    '过渡态中水与 NH₃ 各成键多少是示意。量子产率没有核对原文，所以不列数值（待核实）。能量图为定性示意。',
  ],
};
export default rx;
