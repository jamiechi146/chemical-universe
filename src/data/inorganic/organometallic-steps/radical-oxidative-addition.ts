import type { AtomDef, BondDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vfrom } from '../../../engine/geom.ts';
import { crown, dz2, hal3, halSpec, type Pos } from '../helpers.ts';

/*
 * 2 [Co(CN)5]3− + CH3I → [Co(CN)5I]3− + [Co(CN)5(CH3)]3−. Everything reacts along the x axis: Co1 – I – CH3 – Co2.
 *   1  the odd electron of Co1 (in d(z²), pointing at the empty site) takes an iodine atom from CH3I (rate-determining)
 *   2  the free, planar CH3• meets the second Co(II)
 * Ionic counting: CN−, I− and CH3− keep their pair; C–I itself is an ordinary covalent bond.
 * Lengths (Å): Co–CN 1.89 (basal) and 2.0 (apical, Co(II)), C–N 1.15, Co–I 2.60, C–I 2.14, Co–CH3 2.02.
 */
const X: Vec3 = [1, 0, 0];
const MX: Vec3 = [-1, 0, 0];
const s = Math.SQRT1_2;
const BAS: [number, number][] = [[s, s], [-s, s], [-s, -s], [s, -s]];
/** Co(CN)5 with its free (or sixth) site along g·x; the basal ligands lean towards it by `lean`° (apical–Co–basal > 90°) ; ax = apical Co–C */
function cocn(k: string, x: number, g: 1 | -1, lean: number, ax: number): Pos {
  const M: Vec3 = [x, 0, 0];
  const o: Pos = { [`Co${k}`]: M };
  const set = (n: number, d: Vec3, r: number) => Object.assign(o, { [`C${k}${n}`]: vfrom(M, d, r), [`N${k}${n}`]: vfrom(M, d, r + 1.15) });
  BAS.forEach(([y, z], i) => set(i + 1, [g * Math.sin(lean * D2R), y * Math.cos(lean * D2R), z * Math.cos(lean * D2R)], 1.89));
  set(5, g > 0 ? MX : X, ax);
  return o;
}
/** CH3 at x; its hydrogens make the angle th with +x (70.5 = bound on the left, 90 = planar, 109.5 = bound on the right) */
const me = (x: number, th: number): Pos => {
  const C: Vec3 = [x, 0, 0];
  return { C, ...Object.fromEntries(crown(3, th, 90).map((d, i) => [`H${i + 1}`, vfrom(C, d, 1.09)])) };
};
const f = (c1: number, i: number, c: number, th: number, c2: number, l: [number, number], a: [number, number]): Pos => ({
  ...cocn('1', c1, 1, l[0], a[0]), ...cocn('2', c2, -1, l[1], a[1]), I: [i, 0, 0], ...me(c, th),
});
const F: Pos[] = [
  f(-4.6, -0.7, 1.44, 70.5, 6.2, [8, 8], [2.0, 2.0]),
  f(-4.2, -1.25, 1.25, 77, 6.0, [5, 8], [1.98, 2.0]),
  f(-4.3, -1.7, 2.0, 90, 5.75, [1, 8], [1.92, 2.0]),
  f(-4.5, -1.9, 2.45, 98, 5.35, [1, 5], [1.92, 1.98]),
  f(-4.8, -2.2, 2.8, 108, 4.82, [1, 1], [1.92, 1.96]),
];

const N5 = [1, 2, 3, 4, 5];
const cnA = (k: string): AtomDef[] => N5.flatMap((n) => [{ id: `C${k}${n}`, el: 'C' }, { id: `N${k}${n}`, el: 'N' }]);
const cnB = (k: string): BondDef[] => N5.flatMap((n) => [{ a: `Co${k}`, b: `C${k}${n}`, o: 1, dative: `C${k}${n}` }, { a: `C${k}${n}`, b: `N${k}${n}`, o: 3 }]);
const cnQ = Object.fromEntries(['1', '2'].flatMap((k) => N5.map((n) => [`C${k}${n}`, '−'])));
const co2: MetalState = { ox: 2, d: 7, ve: 17, unpaired: 1, spin: 'low', why: 'CN⁻ 场很强，第 7 个 d 电子的能量很高；再接第六个配体，它就要进反键轨道，所以停在五配位、17 电子' };
const co3: MetalState = { ox: 3, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const lps: LpDef[] = [
  { id: 'e1', atom: 'Co1', e: 1, dir: X }, { id: 'e2', atom: 'Co2', e: 1, dir: MX }, { id: 'r', atom: 'C', e: 1, toward: 'Co2', on: 0 }, ...hal3('i', 'C').map((l) => ({ ...l, atom: 'I' })),
  ...['1', '2'].flatMap((k) => N5.map((n) => ({ id: `n${k}${n}`, atom: `N${k}${n}`, away: `C${k}${n}` }))),
];
const field = (k: string, sixth: { a: string; s: number; r0: number }) => ({
  metal: `Co${k}`, z: `C${k}5`, x: `C${k}1`, ligands: [...N5.map((n) => ({ a: `C${k}${n}`, s: 1, p: -0.06, r0: 1.9 })), sixth],
});
const UP: Vec3 = [0, 1, 0];
const DN: Vec3 = [0, -1, 0];

const rx: Reaction = {
  id: 'radical-oxidative-addition',
  module: 'organometallic-steps',
  equation: '2[Co(CN)₅]³⁻ + CH₃I → [Co(CN)₅I]³⁻ + [Co(CN)₅(CH₃)]³⁻',
  netCharge: -6,
  view: { target: [0.4, 0, 0], dir: [-0.42, 0.12, 0.9], dist: 20 },
  atoms: [{ id: 'Co1', el: 'Co', lab: 'Co¹' }, { id: 'Co2', el: 'Co', lab: 'Co²' }, { id: 'I', el: 'I' }, { id: 'C', el: 'C' }, ...[1, 2, 3].map((k) => ({ id: `H${k}`, el: 'H' })), ...cnA('1'), ...cnA('2')],
  bonds: [
    { a: 'C', b: 'I', o: 1 }, { a: 'Co1', b: 'I', o: 0, dative: 'I' }, { a: 'Co2', b: 'C', o: 0, dative: 'C' }, ...[1, 2, 3].map((k) => ({ a: 'C', b: `H${k}`, o: 1 })), ...cnB('1'), ...cnB('2'),
  ],
  lps,
  spectators: ['1', '2'].flatMap((k) => N5.flatMap((n) => [`C${k}${n}`, `N${k}${n}`])),
  fields: [field('1', { a: 'I', s: 0.65, r0: 2.6 }), field('2', { a: 'C', s: 1.1, r0: 2.02 })],
  orbitals: [
    {
      id: 'abs', nodes: [{ between: ['I', 'C'], r: 0.75 }],
      lobes: [
        ...dz2('Co1', X, 1, 1.4, 0.85), { at: 'I', toward: 'Co1', len: 1.25, w: 0.9, ph: 1 }, { at: 'I', toward: 'C', len: 0.75, w: 0.6, ph: -1 }, { at: 'C', toward: 'I', len: 0.8, w: 0.6, ph: 1 }, { at: 'C', away: 'I', len: 1.05, w: 0.75, ph: -1 },
      ],
    },
    { id: 'rec', lobes: [...dz2('Co2', MX, 1, 1.4, 0.85), { at: 'C', toward: 'Co2', len: 1.25, w: 0.85, ph: 1 }, { at: 'C', away: 'Co2', len: 1.1, w: 0.75, ph: -1 }] },
  ],
  arrows: [
    { id: 'a1', from: { lp: 'e1' }, to: { bond: ['Co1', 'I'] }, half: true, side: UP },
    { id: 'a2', from: { bond: ['C', 'I'] }, to: { bond: ['Co1', 'I'] }, half: true, side: UP },
    { id: 'a3', from: { bond: ['C', 'I'] }, to: { atom: 'C' }, half: true, side: DN },
    { id: 'b1', from: { lp: 'r' }, to: { bond: ['C', 'Co2'] }, half: true, side: UP },
    { id: 'b2', from: { lp: 'e2' }, to: { bond: ['C', 'Co2'] }, half: true, side: UP },
  ],
  keyframes: [
    {
      title: '反应物：两个 [Co(CN)₅]³⁻ 与 CH₃I', ep: 0, pos: F[0], q: { ...cnQ, Co1: '2+', Co2: '2+' }, radicals: ['Co1', 'Co2'], metals: { Co1: co2, Co2: co2 }, arrows: ['a1', 'a2', 'a3'],
      text: '每个 Co(II) 是低自旋 d⁷，17 电子，四方锥形，有一个空的配位位置。它唯一的未成对电子正好指着这个空位，所以这个配合物像一个自由基。它只缺一个电子就到 18，因此每个 Co 只想要“一个电子的配体”。',
    },
    {
      title: '过渡态 1：Co 夺取碘原子（决速步）', ts: true, ep: 0.3, pos: F[1], q: { ...cnQ, Co1: 'δ+', Co2: '2+', I: 'δ−', C: 'δ•' }, arrows: ['a1', 'a2', 'a3'], orbs: ['abs'],
      bonds: { 'C-I': 0.5, 'Co1-I': 0.5 }, lp: { e1: 0.5, r: 0.5 }, lpSpec: halSpec('i', 'C', 90),
      text: 'Co 从 I 的一端进攻，Co、I、C 排成一条直线。C–I 键均裂：一个电子留在碳上，另一个与 Co 的单电子配对。注意被进攻的是碘，不是碳。',
      orb: 'Co 的单电子在 d(z²) 型轨道里，与 C–I 的 σ* 轨道同相重叠。电子进入 σ*，C–I 键就断开。C–I 键弱、σ* 低，所以碘代烷最快。',
    },
    {
      title: '中间体：[Co(CN)₅I]³⁻ 与自由的 CH₃•', ep: 0.52, pos: F[2], q: { ...cnQ, Co1: '3+', Co2: '2+', I: '−', C: '•' }, radicals: ['Co2', 'C'], exceptions: { C: 'radical' }, metals: { Co1: co3, Co2: co2 }, arrows: ['b1', 'b2'],
      bonds: { 'C-I': 0, 'Co1-I': 1 }, lp: { e1: 0, r: 1 }, lpSpec: halSpec('i', 'Co1'),
      text: '第一个 Co 变成 Co(III)，d⁶、18 电子，已经稳定。CH₃• 是平面形的自由基，两面都一样，所以如果碳原来是手性的，构型会丢失。',
    },
    {
      title: '过渡态 2：CH₃• 遇到第二个 Co(II)', ts: true, ep: 0.68, pos: F[3], q: { ...cnQ, Co1: '3+', Co2: 'δ+', I: '−', C: 'δ•' }, arrows: ['b1', 'b2'], orbs: ['rec'],
      bonds: { 'Co2-C': 0.4 }, lp: { r: 0.6, e2: 0.6 },
      text: '两个自由基相遇就结合，能垒几乎为零，快慢由扩散决定。',
      orb: '两个各有一个电子的轨道同相重叠，两个电子都进入成键轨道，没有电子进反键轨道。',
    },
    {
      title: '产物：[Co(CN)₅I]³⁻ 与 [Co(CN)₅(CH₃)]³⁻', ep: 1, pos: F[4], q: { ...cnQ, Co1: '3+', Co2: '3+', I: '−', C: '−' }, metals: { Co1: co3, Co2: co3 },
      bonds: { 'Co2-C': 1 }, lp: { r: 0, e2: 0 },
      text: 'CH₃ 和 I 分别装在两个金属上。每个 Co 的氧化态只升高 1，电子数从 17 变成 18；两个合起来，等于一次普通的二电子氧化加成。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.42, type: 'R', label: '2Co(II) + CH₃I' }, { id: 'TS1', x: 0.3, E: 0.82, type: 'TS', label: '夺取 I‡' }, { id: 'I', x: 0.52, E: 0.5, type: 'I', label: 'CH₃•' },
      { id: 'TS2', x: 0.68, E: 0.56, type: 'TS', label: '结合‡' }, { id: 'P', x: 1, E: 0.1, type: 'P', label: '2Co(III)' },
    ],
  },
  factors: [
    {
      id: 'x', label: '卤素',
      options: [
        { label: 'CH₃I', text: 'C–I 键最弱，σ* 最低，反应最快。' },
        { label: '溴代烷', dE: { TS1: 0.09, I: 0.06 }, text: 'C–Br 键比 C–I 键强，决速步变慢。' },
        { label: '氯代烷', dE: { TS1: 0.17, I: 0.12 }, text: 'C–Cl 键更强，简单的氯代烷很难反应。顺序是 RI > RBr > RCl。' },
      ],
    },
    {
      id: 'r', label: '烷基',
      options: [
        { label: '甲基', text: 'CH₃• 没有取代基稳定，在各种烷基中反应较慢；但它没有 β-氢，产物干净。' },
        { label: '苄基', dE: { TS1: -0.14, I: -0.16, TS2: -0.14 }, text: '苄基自由基被苯环稳定，C–X 键更弱，快得多。这与 SN2 的规律不同：SN2 看的是位阻，这里看的是自由基的稳定性。' },
        { label: '叔烷基', dE: { TS1: -0.09, I: -0.1, TS2: -0.06 }, text: '夺取碘很快，这一点与 SN2 正好相反。但烷基自由基有 β-氢时，第二个 Co(II) 常常夺走这个 H，得到烯烃和 [HCo(CN)₅]³⁻，而不是 Co–C 键。' },
      ],
    },
    {
      id: 'way', label: '与二电子的氧化加成对比',
      options: [
        { label: 'Co(II)，d⁷，17 电子', text: '每个金属只能给出一个电子，所以要两个金属分担，中间经过自由基。' },
        { label: 'Ir(I)，d⁸，16 电子', jump: 'vaska-methyl-iodide', text: 'Vaska 配合物有一对电子和空位，一个金属就能接收 CH₃ 和 I：它从碳的背面进攻，走 SN2，手性碳的构型翻转。' },
      ],
    },
  ],
  caveats: [
    '按离子法记账，键合后的 I 标“−”、CH₃ 的碳标“−”，电子对归配体，所以 Co 是 +3 价。C–I 键断裂前按普通共价键画。',
    '图中 CH₃• 从背着原来 I 的一面与 Co 结合，只是为了画面清楚；实际上它会自由翻转、扩散，两面机会相等。',
    '[Co(CN)₅]³⁻ 在水中的空位上可能有一个结合得很弱的水分子，图中没有画。钾离子等反离子和溶剂也省略。',
    '过渡态 2 只表示两个自由基靠拢，高度是示意；实际上几乎没有化学能垒。',
    '关于不同卤代烷快慢和 β-氢的说法，教材中有一般性规律；所引论文只核对了题录，没有读全文（待核实）。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
