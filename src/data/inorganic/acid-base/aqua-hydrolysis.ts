import type { LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { vadd, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { bound, ligAtoms, ligBonds, ligIds, protonArrows, protonOrbs, water, type Pos } from '../helpers.ts';

/*
 * [Fe(H2O)6]3+ + H2O → [Fe(H2O)5(OH)]2+ + H3O+. The reacting ligand O6 lies on +x; its acidic hydrogen H points along `U`
 * to the solvent water W. Fe–OH2 2.00 Å, Fe–OH 1.85 Å (shorter: more charge on oxygen).
 */
const U: Vec3 = vnorm([0.62, 0.78, 0]);
const V: Vec3 = vnorm([0.55, -0.62, 0.55]);
const DIR: Record<string, Vec3> = { O1: [-1, 0, 0], O2: [0, 1, 0], O3: [0, -1, 0], O4: [0, 0, 1], O5: [0, 0, -1] };
const AQ = Object.keys(DIR);
function frame(r6: number, oh: number, ow: number, r: number): Pos {
  const O6: Vec3 = [r6, 0, 0];
  const p: Pos = { Fe: [0, 0, 0], O6, H6: vfrom(O6, V, 0.97), H: vfrom(O6, U, oh) };
  AQ.forEach((o, i) => Object.assign(p, bound(o, 'H2O', [0, 0, 0], DIR[o], r, 45 * i)));
  Object.assign(p, water('W', vfrom(O6, U, ow), vmul(U, -1), 20, [0, 0, 1]));
  const c: Vec3 = vmul(vadd([0, 0, 0], p.W), 0.35);
  for (const k in p) p[k] = vsub(p[k], c);
  return p;
}
const F = [frame(2.0, 1.0, 2.6, 2.0), frame(1.92, 1.22, 2.42, 2.01), frame(1.85, 1.62, 2.62, 2.05)];

const m: MetalState = { ox: 3, d: 5, ve: 17, unpaired: 5, spin: 'high', why: '高自旋的水配合物，t₂g 与 e_g 各轨道都是单电子；经典配合物不受 18 电子规则约束' };
const lps: LpDef[] = [
  ...AQ.map((o) => ({ id: 'l' + o, atom: o, tet: [o + 'a', o + 'b'] as [string, string], k: 1 as const })),
  { id: 'l6', atom: 'O6', opp: ['H6', 'H', 'Fe'] }, { id: 'l6h', atom: 'O6', toward: 'H', on: 0 },
  { id: 'w1', atom: 'W', toward: 'H' }, { id: 'w2', atom: 'W', opp: ['Wa', 'Wb', 'H'] },
];

const rx: Reaction = {
  id: 'aqua-hydrolysis',
  module: 'acid-base',
  equation: '[Fe(H₂O)₆]³⁺ + H₂O ⇌ [Fe(H₂O)₅(OH)]²⁺ + H₃O⁺',
  netCharge: 3,
  view: { target: [0, 0, 0], dir: [0.25, 0.3, 1], dist: 12 },
  atoms: [{ id: 'Fe', el: 'Fe' }, { id: 'O6', el: 'O' }, { id: 'H6', el: 'H' }, { id: 'H', el: 'H' }, ...ligAtoms('W', 'H2O'), ...AQ.flatMap((o) => ligAtoms(o, 'H2O'))],
  bonds: [
    { a: 'Fe', b: 'O6', o: 1, dative: 'O6' }, { a: 'O6', b: 'H6', o: 1 }, { a: 'O6', b: 'H', o: 1 }, { a: 'W', b: 'H', o: 0 }, ...ligBonds('W', 'H2O'),
    ...AQ.flatMap((o) => [{ a: 'Fe', b: o, o: 1, dative: o }, ...ligBonds(o, 'H2O')]),
  ],
  lps,
  spectators: AQ.flatMap((o) => ligIds(o, 'H2O')),
  simplified: '溶剂水只画出接受质子的那一个。',
  fields: [{ metal: 'Fe', z: 'O6', x: 'O2', ligands: [...AQ.map((a) => ({ a, s: 0.8, p: 0.12, r0: 2.0 })), { a: 'O6', s: 0.85, p: 0.2, r0: 2.0 }] }],
  orbitals: [{ id: 'pt', lobes: protonOrbs('O6', 'H', 'W', 0.85), nodes: [{ between: ['O6', 'H'], r: 0.5 }] }],
  arrows: protonArrows('O6', 'H', 'W', 'w1', [-0.78, 0.62, 0]),
  keyframes: [
    {
      title: '反应物：[Fe(H₂O)₆]³⁺ 与溶剂水', ep: 0, pos: F[0], q: { Fe: '3+' }, arrows: ['WH', 'O6H'], orbs: ['pt'], metals: { Fe: m },
      text: 'Fe³⁺ 电荷高、半径小，强烈吸引配位水中氧的电子。氧又从 O–H 键拉走电子，使 H 带更多正电荷，更容易离去。',
      orb: '溶剂水的孤对电子与配位水 O–H 的 σ* 同相重叠。Fe³⁺ 的吸引降低了这个 σ* 的能量，重叠带来的稳定化更大。',
    },
    {
      title: '过渡态：质子转移', ts: true, ep: 0.5, pos: F[1], q: { Fe: '3+', O6: 'δ−', W: 'δ+' }, arrows: ['WH', 'O6H'], orbs: ['pt'],
      bonds: { 'O6-H': 0.5, 'W-H': 0.5 }, lp: { l6h: 0.5, w1: 0.5 },
      text: '质子从配位水移到溶剂水。Fe–O 键没有断，反而缩短。这一步很快。',
      orb: 'O–H 的电子对留在配位的氧上，溶剂水的孤对电子变成新的 O–H 键。',
    },
    {
      title: '产物：[Fe(H₂O)₅(OH)]²⁺ 与 H₃O⁺', ep: 1, pos: F[2], q: { Fe: '3+', O6: '−', W: '+' }, metals: { Fe: m },
      bonds: { 'O6-H': 0, 'W-H': 1 }, lp: { l6h: 1, w1: 0 },
      text: '一个配位水变成 OH⁻，配离子的总电荷从 +3 降到 +2。铁的氧化态和 d 电子数都没有变，这是酸碱反应，不是氧化还原。溶液因此显酸性，并带黄棕色。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.25, type: 'R', label: '[Fe(H₂O)₆]³⁺' },
      { id: 'TS', x: 0.5, E: 0.52, type: 'TS', label: '‡' },
      { id: 'P', x: 1, E: 0.38, type: 'P', label: '[Fe(OH)]²⁺ + H₃O⁺' },
    ],
  },
  factors: [
    {
      id: 'ion', label: '金属离子',
      options: [
        { label: 'Fe³⁺', text: '25 °C 时 Kₐ ≈ 6.7 × 10⁻³（Miessler 表 6.8），酸性比醋酸还强。' },
        { label: 'Al³⁺', dE: { P: 0.13, TS: 0.05 }, text: 'Kₐ ≈ 1.1 × 10⁻⁵，与醋酸相近。' },
        { label: 'Fe²⁺', dE: { P: 0.35, TS: 0.22 }, text: 'Kₐ ≈ 5 × 10⁻⁹。电荷低、半径大，对氧的吸引弱得多，几乎不显酸性。' },
      ],
    },
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: '中性附近', text: '水接受质子，平衡建立很快。' },
        { label: '加强酸', dE: { P: 0.22 }, text: 'H₃O⁺ 增多，平衡左移。所以配制 Fe³⁺ 溶液时要加酸，防止水解。' },
        { label: '加碱', dE: { P: -0.3, TS: -0.1 }, jump: 'iron-olation', text: '质子不断被拿走，继续水解；两个 [Fe(OH)]²⁺ 单元以羟基相连，最后沉淀出氢氧化铁。' },
      ],
    },
  ],
  caveats: [
    '画面上的“3+”“−”按离子法标在各原子上；整个配离子的电荷是它们的和。',
    'Fe–O 键长取典型值；能量图只示意相对高低。',
  ],
};
export default rx;
