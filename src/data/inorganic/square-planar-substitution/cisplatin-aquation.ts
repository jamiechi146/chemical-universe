import type { LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { bound, hal3, ligAtoms, ligBonds, ligand, water, type Pos } from '../helpers.ts';

/*
 * cis-[PtCl2(NH3)2] + H2O ⇌ cis-[PtCl(H2O)(NH3)2]+ + Cl−, associative interchange.
 * The square plane of the complex is the xz plane; its normal is y. The entering water W comes along +y, and the
 * three ligands that share the equatorial plane of the trigonal bipyramid (N1 trans, Cl1 leaving, W entering) stay in
 * the xy plane; N2 and Cl2 are axial (±z). V is a solvent water below the plane that takes over the chloride; it also
 * stays close to the normal, so it serves as the z axis that names the d orbitals.
 * Lengths (Å): Pt–N 2.05, Pt–Cl 2.32, Pt–O 2.08.
 */
const O: Vec3 = [0, 0, 0];
const at = (deg: number): Vec3 => [Math.cos(deg * D2R), Math.sin(deg * D2R), 0];
interface G { y: [number, number]; x: [number, number]; v: Vec3 }
const f = ({ y, x, v }: G): Pos => {
  const W = vfrom(O, at(y[0]), y[1]);
  const Cl1 = vfrom(O, at(x[0]), x[1]);
  return {
    Pt: O, Cl1, Cl2: [0, 0, -2.32], ...bound('N1', 'NH3', O, [-1, 0, 0], 2.05, 90), ...bound('N2', 'NH3', O, [0, 0, 1], 2.05, 30),
    ...ligand('W', 'H2O', W, vnorm([at(y[0])[0], at(y[0])[1], 0.35]), 90), ...water('V', v, [0.75, -0.6, 0.2], 0),
  };
};
/* the solvent water points one O–H at the place where chloride ends up */
const V0: Vec3 = [-1.05, -3.6, 0];
const point = (p: Pos): Pos => ({ ...p, Va: vfrom(V0, [1, -0.06, 0], 0.97), Vb: vfrom(V0, vnorm([-0.3, -0.75, 0.59]), 0.97) });
const F: Pos[] = [
  f({ y: [90, 4.2], x: [0, 2.32], v: V0 }),
  f({ y: [84, 3.3], x: [0, 2.33], v: V0 }),
  f({ y: [45, 2.4], x: [-28, 2.8], v: V0 }),
  f({ y: [2, 2.08], x: [-58, 3.75], v: V0 }),
  f({ y: [0, 2.08], x: [-61, 4.2], v: V0 }),
].map(point);

const sp: MetalState = { ox: 2, d: 8, ve: 16, unpaired: 0, why: '平面四方形 d⁸：指向四个配体的 d(x²−y²) 能量很高，空着更稳定，所以是 16 电子' };
const why = { Pt: sp };
const q = { Pt: '2+', Cl1: '−', Cl2: '−' };
const lps: LpDef[] = [
  ...hal3('Cl1', 'Pt'), { id: 'x', atom: 'Cl1', toward: 'Pt', on: 0 }, ...hal3('Cl2', 'Pt'),
  { id: 'wm', atom: 'W', toward: 'Pt' }, { id: 'wf', atom: 'W', opp: ['Wa', 'Wb', 'Pt'] },
  { id: 'v1', atom: 'V', tet: ['Va', 'Vb'], k: 0 }, { id: 'v2', atom: 'V', tet: ['Va', 'Vb'], k: 1 },
];
const Y: Vec3 = [0, 1, 0];

const rx: Reaction = {
  id: 'cisplatin-aquation',
  module: 'square-planar-substitution',
  equation: 'cis-[PtCl₂(NH₃)₂] + H₂O ⇌ cis-[PtCl(H₂O)(NH₃)₂]⁺ + Cl⁻',
  netCharge: 0,
  view: { target: [0, -0.2, 0], dir: [-0.4, 0.31, 0.87], dist: 12.5 },
  atoms: [{ id: 'Pt', el: 'Pt' }, { id: 'Cl1', el: 'Cl' }, { id: 'Cl2', el: 'Cl' }, ...ligAtoms('N1', 'NH3'), ...ligAtoms('N2', 'NH3'), ...ligAtoms('W', 'H2O'), ...ligAtoms('V', 'H2O')],
  bonds: [
    { a: 'Pt', b: 'Cl1', o: 1, dative: 'Cl1' }, { a: 'Pt', b: 'Cl2', o: 1, dative: 'Cl2' }, { a: 'Pt', b: 'N1', o: 1, dative: 'N1' }, { a: 'Pt', b: 'N2', o: 1, dative: 'N2' }, { a: 'Pt', b: 'W', o: 0, dative: 'W' },
    ...ligBonds('N1', 'NH3'), ...ligBonds('N2', 'NH3'), ...ligBonds('W', 'H2O'), ...ligBonds('V', 'H2O'),
  ],
  lps,
  simplified: '溶剂水只画两个：上方的一个进攻 Pt，下方的一个用氢键接住离开的 Cl⁻。',
  fields: [
    {
      metal: 'Pt', z: 'V', x: 'N2',
      ligands: [{ a: 'N1', s: 1, r0: 2.05 }, { a: 'N2', s: 1, r0: 2.05 }, { a: 'Cl1', s: 0.7, p: 0.12, r0: 2.32 }, { a: 'Cl2', s: 0.7, p: 0.12, r0: 2.32 }, { a: 'W', s: 0.8, p: 0.12, r0: 2.08 }],
    },
  ],
  orbitals: [
    {
      id: 'in',
      lobes: [
        { at: 'W', toward: 'Pt', len: 1.25, w: 0.8, ph: 1 },
        { at: 'Pt', dir: Y, len: 1.5, w: 1.0, ph: 1 }, { at: 'Pt', dir: vmul(Y, -1), len: 1.5, w: 1.0, ph: -1 },
      ],
    },
  ],
  arrows: [
    { id: 'in', from: { lp: 'wm' }, to: { atom: 'Pt' }, side: [-1, 0, 0] },
    { id: 'out', from: { bond: ['Pt', 'Cl1'] }, to: { atom: 'Cl1' }, side: [0.3, -1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：顺铂与水', ep: 0, pos: F[0], q, metals: why, arrows: ['in', 'out'],
      text: 'Pt(II) 是 d⁸，四个配体在同一平面上，平面的上方和下方都空着。要离开的 Cl⁻ 与一个 NH₃ 处于反位。',
    },
    {
      title: '水从平面上方靠近', ep: 0.25, pos: F[1], q, metals: why, arrows: ['in', 'out'], orbs: ['in'],
      text: '水沿垂直于平面的方向靠近。这个方向没有配体阻挡，还有一个空的轨道可以接受电子对。',
      orb: '水的孤对电子与 Pt 空的 6p 轨道（垂直于平面）同相重叠。同方向上已填满的 d(z²) 会排斥它，所以弱的亲核试剂（例如水）反应慢。',
    },
    {
      title: '过渡态：五配位的三角双锥', ts: true, ep: 0.5, pos: F[2], q: { Pt: '2+', Cl1: '−', Cl2: '−', W: 'δ+' }, arrows: ['in', 'out'], orbs: ['in'], bonds: { 'Pt-W': 0.5, 'Pt-Cl1': 0.5 }, lp: { wm: 0.5, x: 0.5 },
      text: '进入的水、离开的 Cl⁻ 和反位的 NH₃ 共用三角平面；另外两个配体在轴向，位置几乎不动。五个配体同时在 Pt 周围，这就是缔合机理。', orb: 'Pt–O 键形成的同时，Pt–Cl 键的电子对回到 Cl⁻。',
    },
    {
      title: '水进入平面，Cl⁻ 离开', ep: 0.78, pos: F[3], q, metals: why, bonds: { 'Pt-W': 1, 'Pt-Cl1': 0 }, lp: { wm: 0, x: 1 },
      text: '水占据 Cl⁻ 原来的位置，两个 NH₃ 仍处于顺位：平面四方形的缔合取代保持构型。Cl⁻ 被溶剂水的氢键接住。',
    },
    {
      title: '产物：[PtCl(H₂O)(NH₃)₂]⁺ 与 Cl⁻', ep: 1, pos: F[4], q, metals: why,
      text: '水是比 Cl⁻ 好得多的离去基团，所以水合后的顺铂才容易与 DNA 上鸟嘌呤的 N7 结合。另一个 Cl⁻ 也可以用同样的方式被水取代。Pt 上的水酸性增强，在中性溶液中会部分失去质子变成 OH⁻。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.28, type: 'R', label: '顺铂 + H₂O' }, { id: 'TS', x: 0.5, E: 0.84, type: 'TS', label: '三角双锥‡' }, { id: 'P', x: 1, E: 0.42, type: 'P', label: '水合物 + Cl⁻' }] },
  factors: [
    {
      id: 'cl', label: 'Cl⁻ 的浓度',
      options: [
        { label: '低：细胞内', text: '细胞内 Cl⁻ 少，平衡向水合物移动，顺铂被“激活”。' },
        { label: '高：血液中', dE: { P: 0.12 }, text: '血液中 Cl⁻ 的浓度高得多，抑制水合，顺铂大多保持原样，因此能随血液到达细胞。图中抬高的产物表示平衡偏向顺铂。' },
      ],
    },
    {
      id: 'trans', label: '离去 Cl⁻ 的反位配体',
      options: [
        { label: 'NH₃（顺铂）', text: 'NH₃ 的反位效应弱，Cl⁻ 离开得慢，37 °C 时需要几个小时。' },
        { label: 'Cl⁻（反铂）', dE: { TS: -0.07 }, jump: 'transplatin-synthesis', text: 'Cl⁻ 的反位效应比 NH₃ 强，第一个 Cl⁻ 被水取代得更快。' },
      ],
    },
    {
      id: 'nu', label: '进攻试剂',
      options: [
        { label: '水', text: '水的亲核性弱，但它是溶剂，浓度最大。' },
        { label: '含硫的硫醇、硫醚', dE: { TS: -0.12, P: -0.3 }, text: 'S 是软的配位原子，与软的 Pt(II) 结合又快又牢。体内的谷胱甘肽因此会消耗顺铂。' },
        { label: 'I⁻', dE: { TS: -0.1 }, jump: 'associative-substitution', text: 'I⁻ 也是好的亲核试剂，可以不经过水、直接取代，速率与它的浓度有关。' },
      ],
    },
  ],
  caveats: [
    '五配位的三角双锥在这里画成过渡态。计算研究支持这种描述，但所引论文只读到题录，没有读全文（待核实）。',
    'Cl⁻ 浓度和反应快慢只写定性的比较，没有对照原始数据（待核实）。',
    'd 轨道的名称以平面四方形的法线为 z 轴；三角双锥的过渡态中，各轨道已经混合，名称只表示主要成分。',
    '键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
