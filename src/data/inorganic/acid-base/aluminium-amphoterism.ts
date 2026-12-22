import type { AtomDef, BondDef, Keyframe, LpDef, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { bound, ligand, protonArrows, protonOrbs, water, type Pos } from '../helpers.ts';

/*
 * Amphoterism, one [Al(H2O)3(OH)3] unit. Ionic counting: Al 3+, every Al–O bond dative, hydroxide oxygens −1.
 *   base (default): OH− takes a proton from the coordinated water W1 → [Al(H2O)2(OH)4]−, then W2 and W3 leave one after
 *                   the other (6 → 5 → 4 coordinate) → [Al(OH)4]− + 3 H2O
 *   acid (variant): H3O+ protonates the hydroxide A → [Al(H2O)4(OH)2]+ (first of three equal steps)
 * Octahedral positions: W1 +x, A −x, B +y, C −z, W2 −y, W3 +z. Al–O 1.90 Å (6-coordinate), 1.76 Å (4-coordinate).
 */
const s2 = Math.SQRT1_2;
const X: Vec3 = [1, 0, 0];
const oh = (p: string, O: Vec3, d: Vec3, side: Vec3): Pos => ({ [p]: O, [p + 'h']: vfrom(O, vadd(vmul(vnorm(d), 0.45), vmul(vnorm(side), 0.9)), 0.96) });
/** directions of the six sites and of the four that remain, for coordination number 6, 5 and 4 */
const SITES: Record<4 | 5 | 6, Record<'W1' | 'A' | 'B' | 'C', Vec3>> = {
  6: { W1: X, A: [-1, 0, 0], B: [0, 1, 0], C: [0, 0, -1] },
  5: { W1: X, A: [-1, 0, 0], B: [0, 0.87, 0.5].map((v, i) => (i === 2 ? -0.1 : i === 1 ? 0.99 : v)) as Vec3, C: [0, -0.42, -0.91] },
  4: {
    W1: [0.816, -0.577 * s2, 0.577 * s2], A: [-0.816, -0.577 * s2, 0.577 * s2],
    B: vnorm([0, 0.577 * s2 + 0.816 * s2, -0.577 * s2 + 0.816 * s2]), C: vnorm([0, 0.577 * s2 - 0.816 * s2, -0.577 * s2 - 0.816 * s2]),
  },
};
const HU: Vec3 = vnorm([0.75, 0.66, 0]); // direction of the acidic O–H of W1
interface G { cn: 4 | 5 | 6; r: number; oh: number; base: Vec3 | number; w2: Vec3; w3: Vec3 }
function frame(g: G): Pos {
  const D = SITES[g.cn];
  const at = (k: 'W1' | 'A' | 'B' | 'C'): Vec3 => vmul(D[k], g.r);
  const O = at('W1');
  const p: Pos = { Al: [0, 0, 0], W1: O, W1a: vfrom(O, vnorm([0.45, -0.75, 0.5]), 0.97), H: vfrom(O, HU, g.oh) };
  Object.assign(p, oh('A', at('A'), D.A, [0, -0.6, 0.8]), oh('B', at('B'), D.B, [-0.8, 0, -0.6]), oh('C', at('C'), D.C, [0.5, 0.8, 0]));
  Object.assign(p, ligand('W2', 'H2O', g.w2, vnorm(g.w2), 20), ligand('W3', 'H2O', g.w3, vnorm(g.w3), 60));
  const Q: Vec3 = typeof g.base === 'number' ? vfrom(O, HU, g.base) : g.base;
  p.Q = Q;
  p.Qh = vfrom(Q, vnorm([-0.2, 0.75, 0.62]), 0.96);
  return p;
}
const w = (d: Vec3, r: number) => vmul(vnorm(d), r);
const F: Pos[] = [
  frame({ cn: 6, r: 1.9, oh: 1.0, base: 2.65, w2: w([0, -1, 0], 1.95), w3: w([0, 0, 1], 1.95) }),
  frame({ cn: 6, r: 1.9, oh: 1.2, base: 2.42, w2: w([0, -1, 0], 1.96), w3: w([0, 0, 1], 1.96) }),
  frame({ cn: 6, r: 1.88, oh: 1.8, base: 2.78, w2: w([0, -1, 0], 2.02), w3: w([0, 0, 1], 2.02) }),
  frame({ cn: 6, r: 1.86, oh: 2.5, base: 3.5, w2: w([0, -1, 0.1], 2.55), w3: w([0, 0, 1], 1.98) }),
  frame({ cn: 5, r: 1.81, oh: 3.0, base: 4.0, w2: w([-0.25, -1, 0.35], 3.7), w3: w([0, -0.45, 0.89], 1.97) }),
  frame({ cn: 5, r: 1.79, oh: 3.1, base: 4.1, w2: w([-0.3, -1, 0.35], 3.8), w3: w([0, -0.45, 0.89], 2.6) }),
  frame({ cn: 4, r: 1.76, oh: 3.2, base: 4.2, w2: w([-0.35, -1, 0.3], 3.9), w3: w([0.75, -0.95, 0.8], 3.9) }),
];

const HYD = ['A', 'B', 'C'];
const baseAtoms: AtomDef[] = [
  { id: 'Al', el: 'Al' }, { id: 'W1', el: 'O' }, { id: 'W1a', el: 'H' }, { id: 'H', el: 'H' },
  ...HYD.flatMap((k) => [{ id: k, el: 'O' }, { id: k + 'h', el: 'H' }]),
  ...['W2', 'W3'].flatMap((k) => [{ id: k, el: 'O' }, { id: k + 'a', el: 'H' }, { id: k + 'b', el: 'H' }]),
];
const baseBonds: BondDef[] = [
  { a: 'Al', b: 'W1', o: 1, dative: 'W1' }, { a: 'W1', b: 'W1a', o: 1 }, { a: 'W1', b: 'H', o: 1 },
  ...HYD.flatMap((k) => [{ a: 'Al', b: k, o: 1, dative: k }, { a: k, b: k + 'h', o: 1 }]),
  ...['W2', 'W3'].flatMap((k) => [{ a: 'Al', b: k, o: 1, dative: k }, { a: k, b: k + 'a', o: 1 }, { a: k, b: k + 'b', o: 1 }]),
];
const hydLps = (ks: string[]): LpDef[] => ks.flatMap((k) => [{ id: k + '1', atom: k, tet: ['Al', k + 'h'] as [string, string], k: 0 as const }, { id: k + '2', atom: k, tet: ['Al', k + 'h'] as [string, string], k: 1 as const }]);
const watLps = (ks: string[]): LpDef[] => ks.flatMap((k) => [{ id: k + 'm', atom: k, toward: 'Al', on: 0 }, { id: k + 'f', atom: k, opp: ['Al', k + 'a', k + 'b'] }]);
const Q0 = { Al: '3+', A: '−', B: '−', C: '−' };

/* ---------- acid branch: H3O+ (Q) protonates hydroxide A on −x ---------- */
const AU: Vec3 = vnorm([-0.7, 0.72, 0]);
function acidFrame(rA: number, ohA: number, q: number): Pos {
  const O: Vec3 = [-rA, 0, 0];
  const p: Pos = { Al: [0, 0, 0], A: O, Ah: vfrom(O, vnorm([-0.45, -0.7, 0.55]), 0.97), H: vfrom(O, AU, ohA) };
  Object.assign(p, oh('B', [0, 1.88, 0], [0, 1, 0], [0.8, 0, -0.6]), oh('C', [0, 0, -1.88], [0, 0, -1], [0.5, 0.8, 0]));
  Object.assign(p, bound('W1', 'H2O', [0, 0, 0], X, 1.95, 20), bound('W2', 'H2O', [0, 0, 0], [0, -1, 0], 1.95, 20), bound('W3', 'H2O', [0, 0, 0], [0, 0, 1], 1.95, 60));
  Object.assign(p, water('Q', vfrom(O, AU, q), vmul(AU, -1), 20, [0, 0, 1]));
  return p;
}
const G: Pos[] = [acidFrame(1.86, 1.62, 2.62), acidFrame(1.9, 1.22, 2.42), acidFrame(1.95, 1.0, 2.68)];
const acid: Partial<ReactionBody> = {
  equation: '[Al(H₂O)₃(OH)₃] + H₃O⁺ → [Al(H₂O)₄(OH)₂]⁺ + H₂O（共进行三次，最后得到 [Al(H₂O)₆]³⁺）',
  netCharge: 1,
  atoms: [
    { id: 'Al', el: 'Al' }, { id: 'A', el: 'O' }, { id: 'Ah', el: 'H' }, { id: 'H', el: 'H' }, { id: 'Q', el: 'O' }, { id: 'Qa', el: 'H' }, { id: 'Qb', el: 'H' },
    ...['B', 'C'].flatMap((k) => [{ id: k, el: 'O' }, { id: k + 'h', el: 'H' }]), ...['W1', 'W2', 'W3'].flatMap((k) => [{ id: k, el: 'O' }, { id: k + 'a', el: 'H' }, { id: k + 'b', el: 'H' }]),
  ],
  bonds: [
    { a: 'Al', b: 'A', o: 1, dative: 'A' }, { a: 'A', b: 'Ah', o: 1 }, { a: 'A', b: 'H', o: 0 }, { a: 'Q', b: 'H', o: 1 }, { a: 'Q', b: 'Qa', o: 1 }, { a: 'Q', b: 'Qb', o: 1 },
    ...['B', 'C'].flatMap((k) => [{ a: 'Al', b: k, o: 1, dative: k }, { a: k, b: k + 'h', o: 1 }]),
    ...['W1', 'W2', 'W3'].flatMap((k) => [{ a: 'Al', b: k, o: 1, dative: k }, { a: k, b: k + 'a', o: 1 }, { a: k, b: k + 'b', o: 1 }]),
  ],
  lps: [
    { id: 'A1', atom: 'A', toward: 'H' }, { id: 'A2', atom: 'A', opp: ['Al', 'Ah', 'H'] }, { id: 'Q1', atom: 'Q', toward: 'H', on: 0 }, { id: 'Q2', atom: 'Q', opp: ['Qa', 'Qb', 'H'] },
    ...hydLps(['B', 'C']), ...watLps(['W1', 'W2', 'W3']).filter((l) => l.id.endsWith('f')),
  ],
  spectators: [...['B', 'C'].flatMap((k) => [k, k + 'h']), ...['W1', 'W2', 'W3'].flatMap((k) => [k, k + 'a', k + 'b'])],
  orbitals: [{ id: 'pt', lobes: protonOrbs('Q', 'H', 'A', 0.85), nodes: [{ between: ['Q', 'H'], r: 0.5 }] }],
  arrows: protonArrows('Q', 'H', 'A', 'A1', [0.72, 0.7, 0]),
  keyframes: [
    {
      title: '反应物：[Al(H₂O)₃(OH)₃] 与 H₃O⁺', ep: 0, pos: G[0], q: { ...Q0, Q: '+' }, arrows: ['AH', 'QH'], orbs: ['pt'],
      text: '遇到酸时，配位的 OH⁻ 是碱：它的氧还有孤对电子，可以接受质子。',
      orb: 'OH⁻ 上氧的孤对电子与 H₃O⁺ 的 O–H σ* 同相重叠。',
    },
    { title: '过渡态：质子转移', ts: true, ep: 0.45, pos: G[1], q: { ...Q0, A: 'δ−', Q: 'δ+' }, arrows: ['AH', 'QH'], orbs: ['pt'], bonds: { 'A-H': 0.5, 'Q-H': 0.5 }, lp: { A1: 0.5, Q1: 0.5 }, text: '质子移到配位的 OH⁻ 上，Al–O 键没有断。', orb: '孤对电子变成新的 O–H 键。' },
    {
      title: '产物：[Al(H₂O)₄(OH)₂]⁺ 与 H₂O', ep: 1, pos: G[2], q: { Al: '3+', B: '−', C: '−' }, bonds: { 'A-H': 1, 'Q-H': 0 }, lp: { A1: 0, Q1: 1 },
      text: '一个 OH⁻ 变成了配位水，整个单元带上正电荷。再重复两次，得到 [Al(H₂O)₆]³⁺。离子带电以后被水包围，固体就溶解了。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.6, type: 'R', label: 'Al(OH)₃ + H₃O⁺' }, { id: 'TS1', x: 0.45, E: 0.68, type: 'TS', label: '‡' }, { id: 'P', x: 1, E: 0.15, type: 'P', label: '[Al(OH)₂]⁺' }] },
};

/* ---------- base (default) ---------- */
const keyframes: Keyframe[] = [
  {
    title: '反应物：[Al(H₂O)₃(OH)₃] 与 OH⁻', ep: 0, pos: F[0], q: { ...Q0, Q: '−' }, arrows: ['QH', 'W1H'], orbs: ['pt'],
    text: '固体 Al(OH)₃ 不带电，所以不溶于水。Al³⁺ 吸引配位水的电子，使它的 O–H 带更多正电荷。遇到强碱时，配位水是酸。',
    orb: 'OH⁻ 的孤对电子与配位水 O–H 的 σ* 同相重叠。',
  },
  {
    title: '过渡态 1：OH⁻ 夺走质子', ts: true, ep: 0.12, pos: F[1], q: { ...Q0, Q: 'δ−', W1: 'δ−' }, arrows: ['QH', 'W1H'], orbs: ['pt'],
    bonds: { 'W1-H': 0.5, 'Q-H': 0.5 }, lp: { w1h: 0.5, q1: 0.5 },
    text: '质子从配位水转到 OH⁻。Al–O 键没有断：碱拿走的是质子，不是直接去配位 Al。', orb: 'OH⁻ 的孤对电子变成新的 O–H 键。',
  },
  {
    title: '[Al(H₂O)₂(OH)₄]⁻', ep: 0.28, pos: F[2], q: { ...Q0, W1: '−' }, arrows: ['l2'],
    bonds: { 'W1-H': 0, 'Q-H': 1 }, lp: { w1h: 1, q1: 0 },
    text: '现在有四个 OH⁻，整个单元带负电荷，可以溶解了。OH⁻ 给电子的能力比 H₂O 强，剩下的两个水因此结合得更松。',
  },
  { title: '过渡态 2：第一个水离开', ts: true, ep: 0.42, pos: F[3], q: { ...Q0, W1: '−' }, arrows: ['l2'], bonds: { 'Al-W2': 0.4 }, lp: { W2m: 0.5 }, text: '一个配位水带着它的电子对离开。' },
  { title: '五配位中间体', ep: 0.56, pos: F[4], q: { ...Q0, W1: '−' }, arrows: ['l3'], bonds: { 'Al-W2': 0 }, lp: { W2m: 1 }, text: '剩下的五个配体重新排成近似三角双锥。' },
  { title: '过渡态 3：第二个水离开', ts: true, ep: 0.72, pos: F[5], q: { ...Q0, W1: '−' }, arrows: ['l3'], bonds: { 'Al-W3': 0.4 }, lp: { W3m: 0.5 }, text: '最后一个水离开，四个 OH⁻ 向四面体张开。' },
  {
    title: '产物：[Al(OH)₄]⁻', ep: 1, pos: F[6], q: { ...Q0, W1: '−' }, bonds: { 'Al-W3': 0 }, lp: { W3m: 1 },
    text: 'Al 从六配位变成四配位的四面体。四个带负电的 OH⁻ 互相排斥，配位数降低后更宽松，Al–O 键也更短更强。',
  },
];

const rx: Reaction = {
  id: 'aluminium-amphoterism',
  module: 'acid-base',
  equation: '[Al(H₂O)₃(OH)₃] + OH⁻ → [Al(OH)₄]⁻ + 3H₂O',
  netCharge: -1,
  view: { target: [0, 0, 0], dir: [0.45, 0.3, 1], dist: 12 },
  atoms: [...baseAtoms, { id: 'Q', el: 'O' }, { id: 'Qh', el: 'H' }],
  bonds: [...baseBonds, { a: 'Q', b: 'H', o: 0 }, { a: 'Q', b: 'Qh', o: 1 }],
  lps: [
    { id: 'w1f', atom: 'W1', opp: ['Al', 'W1a', 'H'] }, { id: 'w1h', atom: 'W1', toward: 'H', on: 0 },
    ...hydLps(HYD), ...watLps(['W2', 'W3']),
    { id: 'q1', atom: 'Q', toward: 'H' }, { id: 'q2', atom: 'Q', tet: ['H', 'Qh'], k: 0 }, { id: 'q3', atom: 'Q', tet: ['H', 'Qh'], k: 1 },
  ],
  ionic: ['Al'],
  simplified: '固体氢氧化铝是 OH⁻ 桥连的层状结构，这里只取一个 [Al(H₂O)₃(OH)₃] 单元代表它。',
  orbitals: [{ id: 'pt', lobes: protonOrbs('W1', 'H', 'Q', 0.85), nodes: [{ between: ['W1', 'H'], r: 0.5 }] }],
  arrows: [
    ...protonArrows('W1', 'H', 'Q', 'q1', [-0.66, 0.75, 0]),
    { id: 'l2', from: { bond: ['Al', 'W2'] }, to: { atom: 'W2' }, side: [1, 0, 0] },
    { id: 'l3', from: { bond: ['Al', 'W3'] }, to: { atom: 'W3' }, side: [1, 0, 0] },
  ],
  keyframes,
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.62, type: 'R', label: 'Al(OH)₃ + OH⁻' },
      { id: 'TS1', x: 0.12, E: 0.7, type: 'TS', label: '质子转移‡' },
      { id: 'I1', x: 0.28, E: 0.36, type: 'I', label: '六配位' },
      { id: 'TS2', x: 0.42, E: 0.6, type: 'TS', label: '失水‡' },
      { id: 'I2', x: 0.56, E: 0.38, type: 'I', label: '五配位' },
      { id: 'TS3', x: 0.72, E: 0.54, type: 'TS', label: '失水‡' },
      { id: 'P', x: 1, E: 0.15, type: 'P', label: '[Al(OH)₄]⁻' },
    ],
  },
  variantFactor: 'reagent',
  variants: { acid },
  factors: [
    {
      id: 'reagent', label: '加入的试剂',
      options: [
        { label: '强碱（OH⁻）', text: '配位水作酸，给出质子，生成 [Al(OH)₄]⁻，固体溶解。' },
        { label: '强酸（H₃O⁺）', variant: 'acid', text: '配位的 OH⁻ 作碱，接受质子，最后生成 [Al(H₂O)₆]³⁺，固体也溶解。同一种物质既能作酸又能作碱，这就是两性。' },
      ],
    },
    {
      id: 'metal', label: '换成其他金属的氢氧化物',
      options: [
        { label: 'Al(OH)₃', text: 'Al³⁺ 半径小、电荷高，能把配位水的 O–H 极化到可以被 OH⁻ 夺走质子。Cr(OH)₃、Zn(OH)₂ 也有两性。' },
        { label: 'Fe(OH)₃', dE: { P: 0.5, TS1: 0.15 }, text: 'Fe(OH)₃ 能溶于酸，但不溶于过量的碱。工业上就利用这个差别：用浓碱溶解铝土矿中的铝，把铁留在固体里。' },
      ],
    },
  ],
  caveats: [
    '溶液中的铝物种随 pH 变化，除 [Al(OH)₄]⁻ 外还有多核物种；失水的先后和配位数变化的细节是示意（待核实）。',
    '画面上的“3+”“−”按离子法标在各原子上，真实的 Al–O 键有相当的共价成分。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
