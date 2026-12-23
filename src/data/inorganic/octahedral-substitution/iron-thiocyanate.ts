import type { ArrowDef, AtomDef, BondDef, LpDef, MetalState, OrbitalDef, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { dz2, ligAtoms, ligBonds, ligIds, type Pos } from '../helpers.ts';
import { CORE, core, dir, wat } from './water-exchange.ts';

/*
 * [Fe(H2O)6]3+ + SCN− → [Fe(NCS)(H2O)5]2+ + H2O.
 *   1  ion pair (outer sphere)      2  interchange, NCS− enters through N while water L leaves
 *   variant oh: the same with [Fe(H2O)5(OH)]2+; the hydroxide sits trans to the exchanged site (O5 without its second H)
 * Same geometry as water-exchange. Typical lengths (Å): Fe–OH2 2.00, Fe–N 1.97, Fe–OH 1.85, N–C 1.16, C–S 1.65.
 */
const FE = 2.0;
const Z: Vec3 = [0, 0, 1];
const O0: Vec3 = [0, 0, 0];
const scn = (p: Vec3, d: Vec3): Pos => {
  const u = vnorm(d);
  return { N: p, C: vadd(p, vmul(u, 1.16)), S: vadd(p, vmul(u, 2.81)) };
};
const water = (deg: number, r: number) => wat('L', vfrom(O0, dir(deg), r), dir(deg), Z);
const f = (l: [number, number], n: [number, number], tilt: number, oh: boolean): Pos => {
  const p: Pos = { Fe: O0, ...core(FE), ...water(l[0], l[1]), ...scn(vfrom(O0, dir(n[0]), n[1]), dir(tilt)) };
  if (oh) {
    delete p.O5b;
    p.O5 = [-1.85, 0, 0];
    p.O5a = vfrom(p.O5, vnorm([-0.45, 0.6, 0.66]), 0.97);
  }
  return p;
};
const path = (oh: boolean): Pos[] => [
  f([0, FE], [48, 6.6], 62, oh), f([0, FE], [48, 5.4], 62, oh), f([0, FE], [46, 4.15], 60, oh),
  oh ? f([-28, 2.95], [27, 2.9], 36, true) : f([-30, 2.6], [32, 2.5], 38, false), f([-48, 4.3], [0, 1.97], 0, oh),
];
const F = path(false);
const G = path(true);

const why = '高自旋 d⁵ 的弱场配合物，不受 18 电子规则约束';
const fe: MetalState = { ox: 3, d: 5, ve: 17, unpaired: 5, spin: 'high', why };
const m = { metals: { Fe: fe } };
const mk = (oh: boolean) => {
  const water5 = oh ? CORE.slice(0, 4) : CORE;
  const atoms: AtomDef[] = [
    { id: 'Fe', el: 'Fe' }, ...water5.flatMap((o) => ligAtoms(o, 'H2O')), ...(oh ? [{ id: 'O5', el: 'O' }, { id: 'O5a', el: 'H' }] : []), ...ligAtoms('L', 'H2O'), { id: 'N', el: 'N' }, { id: 'C', el: 'C' }, { id: 'S', el: 'S' },
  ];
  const bonds: BondDef[] = [
    ...CORE.map((o) => ({ a: 'Fe', b: o, o: 1, dative: o })), { a: 'Fe', b: 'L', o: 1, dative: 'L' }, { a: 'Fe', b: 'N', o: 0, dative: 'N' },
    ...[...water5, 'L'].flatMap((o) => ligBonds(o, 'H2O')), ...(oh ? [{ a: 'O5', b: 'O5a', o: 1 }] : []), { a: 'N', b: 'C', o: 3 }, { a: 'C', b: 'S', o: 1 },
  ];
  const lps: LpDef[] = [
    { id: 'n', atom: 'N', away: 'C' }, ...[0, 120, 240].map((az, i) => ({ id: 's' + i, atom: 'S', away: 'C', ang: 70.5, az, hint: Z })),
    { id: 'l', atom: 'L', toward: 'Fe', on: 0 }, { id: 'l2', atom: 'L', opp: ['La', 'Lb', 'Fe'] }, ...water5.map((o) => ({ id: 'p' + o, atom: o, opp: [o + 'a', o + 'b', 'Fe'] })),
    ...(oh ? [{ id: 'h1', atom: 'O5', tet: ['Fe', 'O5a'] as [string, string], k: 0 as const }, { id: 'h2', atom: 'O5', tet: ['Fe', 'O5a'] as [string, string], k: 1 as const }] : []),
  ];
  return {
    atoms, bonds, lps, spectators: water5.flatMap((o) => ligIds(o, 'H2O')),
    fields: [{ metal: 'Fe', z: 'O5', x: 'O1', ligands: [...water5, 'L'].map((a) => ({ a, s: 0.8, p: 0.12, r0: FE })).concat([{ a: 'N', s: 0.75, p: 0.1, r0: 1.97 }], oh ? [{ a: 'O5', s: 0.85, p: 0.2, r0: 1.85 }] : []) }],
  };
};
const orbitals: OrbitalDef[] = [
  { id: 'fill', lobes: [{ at: 'N', away: 'C', len: 1.25, w: 0.8, ph: 1 }, { at: 'N', toward: 'C', len: 0.45, w: 0.4, ph: -1 }, ...dz2('Fe', dir(22), 1, 1.2, 0.72)] },
];
const arrows: ArrowDef[] = [
  { id: 'in', from: { lp: 'n' }, to: { atom: 'Fe' }, side: [-1, 1, 0] }, { id: 'out', from: { bond: ['Fe', 'L'] }, to: { atom: 'L' }, side: [-1, -1, 0] },
];
const q = { Fe: '3+', S: '−' };
const qh = { Fe: '3+', S: '−', O5: '−' };

const OH: Partial<ReactionBody> = {
  equation: '[Fe(H₂O)₅(OH)]²⁺ + SCN⁻ → [Fe(NCS)(OH)(H₂O)₄]⁺ + H₂O',
  netCharge: 1, ...mk(true), orbitals, arrows,
  keyframes: [
    {
      title: '反应物：[Fe(H₂O)₅(OH)]²⁺ 与 SCN⁻', ep: 0, pos: G[0], q: qh, ...m,
      text: '[Fe(H₂O)₆]³⁺ 是较强的酸，有一小部分失去质子，变成 [Fe(H₂O)₅(OH)]²⁺。它的量虽少，反应却快得多，常常贡献了相当一部分的总速率。',
    },
    { title: '过渡态 1：靠拢', ts: true, ep: 0.2, pos: G[1], q: qh, text: '异号离子靠静电吸引走到一起，很快。' },
    {
      title: '离子对', ep: 0.38, pos: G[2], q: qh, ...m, arrows: ['in', 'out'], orbs: ['fill'],
      text: 'OH⁻ 是比水强得多的给体，向 Fe 送出更多电子，其余的 Fe–OH₂ 键因此变弱，水更容易离开。',
      orb: 'SCN⁻ 中 N 的孤对电子与 Fe 的 e_g 型轨道（图中为 d(z²)）同相重叠。',
    },
    {
      title: '过渡态 2：交换（决速步）', ts: true, ep: 0.66, pos: G[3], q: qh, arrows: ['in', 'out'], orbs: ['fill'], bonds: { 'Fe-L': 0.3, 'Fe-N': 0.3 }, lp: { l: 0.6, n: 0.7 },
      text: '两条键都很长：断键领先，机理偏向解离型交换（I_d）。', orb: '新键与旧键共用同一个 e_g 型轨道。',
    },
    {
      title: '产物：[Fe(NCS)(OH)(H₂O)₄]⁺ 与 H₂O', ep: 1, pos: G[4], q: qh, ...m, bonds: { 'Fe-L': 0, 'Fe-N': 1 }, lp: { l: 1, n: 0 },
      text: '在酸性溶液中，OH⁻ 马上得到质子变回水，最后得到同样的血红色 [Fe(NCS)(H₂O)₅]²⁺。这一步质子转移很快，没有画出。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.55, type: 'R', label: 'FeOH²⁺ + SCN⁻' }, { id: 'TS1', x: 0.2, E: 0.59, type: 'TS', label: '靠拢‡' }, { id: 'I', x: 0.38, E: 0.48, type: 'I', label: '离子对' },
      { id: 'TS2', x: 0.66, E: 0.72, type: 'TS', label: '交换‡' }, { id: 'P', x: 1, E: 0.34, type: 'P', label: '产物' },
    ],
  },
};

const rx: Reaction = {
  id: 'iron-thiocyanate',
  module: 'octahedral-substitution',
  equation: '[Fe(H₂O)₆]³⁺ + SCN⁻ ⇌ [Fe(NCS)(H₂O)₅]²⁺ + H₂O',
  netCharge: 2,
  view: { target: [1.2, 1, 0], dir: [0.25, 0.2, 1], dist: 14 },
  ...mk(false), orbitals, arrows,
  simplified: '溶剂水没有画出。',
  keyframes: [
    {
      title: '反应物：[Fe(H₂O)₆]³⁺ 与 SCN⁻', ep: 0, pos: F[0], q, ...m,
      text: 'Fe³⁺ 是高自旋 d⁵，溶液颜色很浅。SCN⁻ 是两可配体，N 和 S 都能配位；负电荷分布在 S 和 N 上，图中只画了一个共振式。',
    },
    { title: '过渡态 1：靠拢', ts: true, ep: 0.2, pos: F[1], q, text: '+3 的阳离子与阴离子互相吸引，很快走到一起。图中的小峰只表示这是一个独立的步骤。' },
    {
      title: '离子对（外层配合物）', ep: 0.38, pos: F[2], q, ...m, arrows: ['in', 'out'], orbs: ['fill'],
      text: 'SCN⁻ 停在第二层，N 一端朝向 Fe。Fe³⁺ 是硬酸，喜欢硬的 N，不喜欢软的 S。',
      orb: 'N 的孤对电子与 Fe 的 e_g 型轨道（图中为 d(z²)）同相重叠。Fe³⁺ 的五个 d 轨道各有一个电子，还能接受配体的电子。',
    },
    {
      title: '过渡态 2：SCN⁻ 进入，水离开（决速步）', ts: true, ep: 0.66, pos: F[3], q, arrows: ['in', 'out'], orbs: ['fill'], bonds: { 'Fe-L': 0.45, 'Fe-N': 0.45 }, lp: { l: 0.5, n: 0.5 },
      text: '新键已经有相当的强度，旧键还没有完全断开，属于缔合型交换（I_a）。', orb: '新键与旧键共用同一个 e_g 型轨道。',
    },
    {
      title: '产物：[Fe(NCS)(H₂O)₅]²⁺ 与 H₂O', ep: 1, pos: F[4], q, ...m, bonds: { 'Fe-L': 0, 'Fe-N': 1 }, lp: { l: 1, n: 0 },
      text: '血红色来自电荷转移：吸收可见光时，电子从 SCN⁻ 的 π 轨道跳到 Fe³⁺ 的 d 轨道。这种跃迁不受选律限制，颜色特别深，极少量的 Fe³⁺ 也能检出。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.52, type: 'R', label: 'Fe³⁺ + SCN⁻' }, { id: 'TS1', x: 0.2, E: 0.56, type: 'TS', label: '靠拢‡' }, { id: 'I', x: 0.38, E: 0.43, type: 'I', label: '离子对' },
      { id: 'TS2', x: 0.66, E: 0.86, type: 'TS', label: '交换‡' }, { id: 'P', x: 1, E: 0.3, type: 'P', label: '[Fe(NCS)]²⁺' },
    ],
  },
  variantFactor: 'path',
  variants: { oh: OH },
  factors: [
    {
      id: 'path', label: '哪一种铁离子参加反应',
      options: [
        { label: '[Fe(H₂O)₆]³⁺', text: '酸性较强时的主要路径，进入的配体帮助断键（I_a）。' },
        { label: '共轭碱 [Fe(H₂O)₅(OH)]²⁺', variant: 'oh', text: '酸性减弱时，这条路径越来越重要。OH⁻ 使其余的水更容易离开，反应快得多。所以测得的速率随 H⁺ 浓度降低而增大。' },
      ],
    },
    {
      id: 'eq', label: '改变条件，看平衡怎样移动',
      options: [
        { label: '不改变', text: '第一级稳定常数约为 9 × 10²，溶液里同时有 Fe³⁺、SCN⁻ 和红色的配离子。' },
        { label: '加 FeCl₃ 或 KSCN', dE: { P: -0.08 }, text: '反应物浓度增大，平衡右移，红色加深。SCN⁻ 很多时，还会继续取代更多的水。' },
        { label: '加 NaF', dE: { P: 0.3 }, text: 'F⁻ 是更硬的碱，与 Fe³⁺ 结合更牢，生成无色的 [FeF(H₂O)₅]²⁺，红色褪去。分析化学中用 F⁻ 掩蔽 Fe³⁺，就是这个道理。' },
        { label: '加热', dE: { P: 0.08 }, text: '生成红色配离子是放热反应，升温使平衡左移，颜色变浅。' },
      ],
    },
    {
      id: 'atom', label: 'SCN⁻ 用哪个原子配位',
      options: [
        { label: 'N（硬酸 Fe³⁺）', text: '硬酸配硬碱。M–N–C 接近一条直线。' },
        { label: 'S（软酸，如 Hg²⁺、Pt²⁺）', jump: 'linkage-isomerization', text: '软酸喜欢软的 S，M–S–C 是弯的。同一种配体用不同的原子配位，叫键合异构；NO₂⁻ 也有这种现象。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：两条路径的速率方程在形式上可以互换（质子歧义），只看速率与酸度的关系，不能完全分清是 [Fe(H₂O)₆]³⁺ + SCN⁻，还是共轭碱 + HSCN。因为 HSCN 是强酸、浓度极低，一般采用图中的写法（待核实）。',
    'I_a 与 I_d 的归属依据换水的活化体积和通常说法，所引论文只读到题录（待核实）。共轭碱中 OH⁻ 画在交换位置的对面，只是一种可能。',
    '键长取典型值，能量图、d 轨道能级和轨道形状为定性示意。',
  ],
};
export default rx;
