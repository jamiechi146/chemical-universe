import type { MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vfrom, vnorm, vsub } from '../../../engine/geom.ts';
import { ammonia, dz2, ligAtoms, ligBonds, ligIds, type Pos } from '../helpers.ts';
import { CORE, core, dir, wat } from './water-exchange.ts';

/*
 * [Ni(H2O)6]2+ + NH3 → [Ni(H2O)5(NH3)]2+ + H2O.
 *   1  encounter: NH3 becomes hydrogen-bonded to a coordinated water (outer-sphere complex), fast equilibrium K_OS
 *   2  interchange (I_d) of NH3 and water L, rate-determining, k
 * Same geometry as water-exchange: site on +x, L leaves below, N enters above. Typical lengths (Å): Ni–O 2.06, Ni–N 2.10.
 */
const NI = 2.06;
const Z: Vec3 = [0, 0, 1];
const O0: Vec3 = [0, 0, 0];
const L = (deg: number, r: number, side: Vec3) => wat('L', vfrom(O0, dir(deg), r), dir(deg), side);
/** outer-sphere NH3 on the extension of L–H, `h` from the hydrogen */
const bondedL = L(0, NI, [0, 1, 0]);
const UH = vnorm(vsub(bondedL.La, bondedL.L));
const outer = (h: number): Pos => ammonia('N', vfrom(bondedL.La, UH, h), [-UH[0], -UH[1], 0], 0, Z);
const f = (r: number, l: Pos, n: Pos): Pos => ({ M: [0, 0, 0], ...core(r), ...l, ...n });
const inner = (deg: number, r: number) => ammonia('N', vfrom(O0, dir(deg), r), [-Math.cos(deg * D2R), -Math.sin(deg * D2R), 0], 0, Z);
const F: Pos[] = [f(NI, bondedL, outer(4.3)), f(NI, bondedL, outer(3.1)), f(NI, bondedL, outer(1.95)), f(NI - 0.03, L(-28, 2.95, Z), inner(27, 2.95)), f(NI + 0.01, L(-48, 4.4, Z), inner(0, 2.1))];

const why = '弱场配合物，成键以 σ 给予为主，不受 18 电子规则约束';
const ni: MetalState = { ox: 2, d: 8, ve: 20, unpaired: 2, why };
const q = { M: '2+' };

const rx: Reaction = {
  id: 'eigen-wilkins',
  module: 'octahedral-substitution',
  equation: '[Ni(H₂O)₆]²⁺ + NH₃ → [Ni(H₂O)₅(NH₃)]²⁺ + H₂O',
  netCharge: 2,
  view: { target: [1, 0.5, 0], dir: [0.25, 0.2, 1], dist: 13 },
  atoms: [{ id: 'M', el: 'Ni' }, ...CORE.flatMap((o) => ligAtoms(o, 'H2O')), ...ligAtoms('L', 'H2O'), ...ligAtoms('N', 'NH3')],
  bonds: [
    ...CORE.map((o) => ({ a: 'M', b: o, o: 1, dative: o })), { a: 'M', b: 'L', o: 1, dative: 'L' }, { a: 'M', b: 'N', o: 0, dative: 'N' },
    ...[...CORE, 'L'].flatMap((o) => ligBonds(o, 'H2O')), ...ligBonds('N', 'NH3'),
  ],
  lps: [
    { id: 'n', atom: 'N', toward: 'La' }, { id: 'l', atom: 'L', toward: 'M', on: 0 }, { id: 'l2', atom: 'L', opp: ['La', 'Lb', 'M'] },
    ...CORE.map((o) => ({ id: 'p' + o, atom: o, opp: [o + 'a', o + 'b', 'M'] })),
  ],
  spectators: CORE.flatMap((o) => ligIds(o, 'H2O')),
  fields: [{ metal: 'M', z: 'O5', x: 'O1', ligands: [...[...CORE, 'L'].map((a) => ({ a, s: 0.8, p: 0.12, r0: NI })), { a: 'N', s: 1, r0: 2.1 }] }],
  orbitals: [
    { id: 'hb', lobes: [{ at: 'N', toward: 'La', len: 1.15, w: 0.75, ph: 1 }, { at: 'La', toward: 'N', len: 0.6, w: 0.5, ph: 1 }, { at: 'L', toward: 'La', len: 0.65, w: 0.45, ph: -1 }] },
    { id: 'fill', lobes: [{ at: 'N', toward: 'M', len: 1.3, w: 0.8, ph: 1 }, ...dz2('M', dir(18), 1, 1.2, 0.72)] },
  ],
  arrows: [
    { id: 'hb', from: { lp: 'n' }, to: { atom: 'La' }, side: [-1, 1, 0] },
    { id: 'in', from: { lp: 'n' }, to: { atom: 'M' }, side: [-1, 1, 0] }, { id: 'out', from: { bond: ['M', 'L'] }, to: { atom: 'L' }, side: [-1, -1, 0] },
  ],
  simplified: '溶剂水没有画出。NH₃ 靠近时，要先从外层挤走一些溶剂水。',
  keyframes: [
    {
      title: '反应物：[Ni(H₂O)₆]²⁺ 与 NH₃', ep: 0, pos: F[0], q, metals: { M: ni }, arrows: ['hb'],
      text: '两者在溶液中扩散，偶然相遇。NH₃ 还没有碰到 Ni，中间隔着配位水。',
    },
    {
      title: '过渡态 1：扩散靠拢', ts: true, ep: 0.2, pos: F[1], q, arrows: ['hb'],
      text: '这一步只需要扩散，非常快。图中的小峰只表示这是一个独立的步骤。',
    },
    {
      title: '外层配合物', ep: 0.4, pos: F[2], q, metals: { M: ni }, arrows: ['in', 'out'], orbs: ['hb'],
      text: 'NH₃ 靠氢键停在配位水旁边，第一层的六个水都还在。它与分开的反应物很快达到平衡，平衡常数记作 K_OS（OS 指外层）。',
      orb: 'NH₃ 的孤对电子与配位水 O–H 的 σ* 同相重叠，形成氢键。水配位以后 O–H 的极性增大，氢键也更强。', lpSpec: { n: { toward: 'La' } },
    },
    {
      title: '过渡态 2：NH₃ 与水交换（决速步）', ts: true, ep: 0.68, pos: F[3], q, arrows: ['in', 'out'], orbs: ['fill'], bonds: { 'M-L': 0.35, 'M-N': 0.35 }, lp: { l: 0.6, n: 0.6 }, lpSpec: { n: { toward: 'M' } },
      text: '水离开，旁边的 NH₃ 顺势补进来，速率常数记作 k。断开 Ni–O 键是主要的困难，与换水反应相同，所以 k 接近 Ni²⁺ 的换水速率常数，几乎不随进入的配体改变。',
      orb: 'NH₃ 的孤对电子与 Ni 的 e_g 型轨道（图中为 d(z²)）在空出的方向同相重叠。',
    },
    {
      title: '产物：[Ni(H₂O)₅(NH₃)]²⁺ 与 H₂O', ep: 1, pos: F[4], q, metals: { M: ni }, bonds: { 'M-L': 0, 'M-N': 1 }, lp: { l: 1, n: 0 }, lpSpec: { n: { toward: 'M' } },
      text: '速率 = k·K_OS[Ni][NH₃] / (1 + K_OS[NH₃])。NH₃ 过量时，其余的水可以逐个换掉，溶液由绿色变成蓝紫色，最后得到 [Ni(NH₃)₆]²⁺。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.42, type: 'R', label: '反应物' }, { id: 'TS1', x: 0.2, E: 0.48, type: 'TS', label: '扩散‡' }, { id: 'I', x: 0.4, E: 0.4, type: 'I', label: '外层配合物' },
      { id: 'TS2', x: 0.68, E: 0.82, type: 'TS', label: '交换‡' }, { id: 'P', x: 1, E: 0.22, type: 'P', label: '[Ni(NH₃)]²⁺' },
    ],
  },
  factors: [
    {
      id: 'y', label: '进入的配体',
      options: [
        { label: '中性：NH₃、吡啶', text: '与正离子之间没有静电吸引，K_OS 较小；不同的中性配体，生成速率相差不大。' },
        { label: '负离子：F⁻、SCN⁻、SO₄²⁻', dE: { I: -0.08, TS2: -0.08 }, text: '异号电荷互相吸引，外层离子对更多，K_OS 更大，测得的总速率因此更快。但扣除 K_OS 以后，k 仍然差不多，这说明进入的配体没有明显帮助断键。' },
      ],
    },
    {
      id: 'c', label: '配体的浓度',
      options: [
        { label: '低', text: 'K_OS[Y] ≪ 1，速率 = k·K_OS[Ni][Y]，对配体是一级。看上去像双分子反应，其实决速步仍以断键为主。' },
        { label: '很高', text: 'K_OS[Y] ≫ 1，几乎所有的 Ni 都已形成外层配合物，速率趋于 k[Ni]，不再随配体浓度增加（饱和）。D 机理也有这种现象，所以单凭饱和不能区分两者。' },
      ],
    },
    {
      id: 'm', label: '金属离子',
      options: [
        { label: 'Ni²⁺', text: '换水速率常数 3.2 × 10⁴ s⁻¹，快慢适中，便于用快速混合的方法测量。' },
        { label: 'Cu²⁺', dE: { TS2: -0.26 }, jump: 'copper-ammine', text: '4.4 × 10⁹ s⁻¹，姜–泰勒畸变使两个水结合得很松。' },
        { label: 'Cr³⁺', dE: { TS2: 0.16 }, jump: 'associative-chromium', text: '2.4 × 10⁻⁶ s⁻¹，惰性；而且进入的配体对速率有影响，机理偏向 I_a。' },
      ],
    },
  ],
  caveats: [
    'K_OS 一般很难直接测量，常用静电模型估算；由它算出的 k 也带有同样的不确定性。',
    '速率常数取自 Miessler 表 12.1；“不同配体的 k 接近换水速率”是这个机理的通常说法，没有逐个对照原始数据（待核实）。',
    '外层配合物中 NH₃ 的位置是示意，实际有许多种取向。键长取典型值，能量图、d 轨道能级和轨道形状为定性示意。',
  ],
};
export default rx;
