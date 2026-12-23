import type { AtomDef, BondDef, LpDef, LpMode, MetalState, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, vadd, vfrom, vlen, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { protonArrows, protonOrbs, type Pos } from '../helpers.ts';

/*
 * [Fe(CO)5] + OH− → [Fe(CO)4(COOH)]− → [HFe(CO)4]− + CO2 (then CO2 + 2 OH− → CO3^2− + H2O, text only).
 *   default: OH− adds to the carbon of a carbonyl; H then passes from O to Fe while CO2 leaves (four-membered ring)
 *   variant 'base': a second OH− takes the proton; [Fe(CO)4(CO2)]2− loses CO2; [Fe(CO)4]2− takes a proton from water, OH− returns
 * Fe at the origin, reacting carbonyl C1 on +x (axial), C2 on −x, the other three around x; everything that reacts lies in the xy plane.
 * Ionic counting: CO, COOH− and H− each give one pair to Fe(0), d8 → 18.
 * Lengths (Å): Fe–C 1.81, Fe–COOH 1.98, Fe–H 1.55, C=O 1.22, C–O 1.38, O–H 0.97.
 */
const O: Vec3 = [0, 0, 0];
const Y: Vec3 = [0, 1, 0];
const xy = (t: number): Vec3 => [Math.cos(t * D2R), Math.sin(t * D2R), 0];
function tri(A: Vec3, ra: number, B: Vec3, rb: number): Vec3 {
  const d = vlen(vsub(B, A));
  const u = vnorm(vsub(B, A));
  const x = (d * d + ra * ra - rb * rb) / (2 * d);
  return vadd(vadd(A, vmul(u, x)), vmul([-u[1], u[0], 0], Math.sqrt(Math.max(0, ra * ra - x * x))));
}
/** axial C2 and the three carbonyls at eq° from +x */
const shell = (eq: number): Pos => ({
  Fe: O, C2: [-1.8, 0, 0], O2: [-2.95, 0, 0],
  ...Object.fromEntries([180, 60, -60].flatMap((az, i) => {
    const d: Vec3 = [Math.cos(eq * D2R), Math.sin(eq * D2R) * Math.cos(az * D2R), Math.sin(eq * D2R) * Math.sin(az * D2R)];
    return [[`C${i + 3}`, vfrom(O, d, 1.79)], [`O${i + 3}`, vfrom(O, d, 2.94)]];
  })),
});
/** c: C1; o1, oh: [direction, length] of its two C–O bonds */
const cooh = (c: Vec3, o1: [number, number], oh: [number, number]): Pos => ({ C1: c, O1: vfrom(c, xy(o1[0]), o1[1]), Oh: vfrom(c, xy(oh[0]), oh[1]) });
const R = cooh([1.81, 0, 0], [0, 1.15], [76, 3.2]);
const T1 = cooh([1.86, 0, 0], [-28, 1.17], [70, 1.98]);
const I1 = cooh([1.98, 0, 0], [-58, 1.22], [62, 1.38]);
const T2 = cooh([2.26, -0.12, 0], [-68, 1.19], [74, 1.27]);
const h = (o: Vec3, a: number, r = 0.97): Vec3 => vfrom(o, xy(a), r);
const F: Pos[] = [
  { ...shell(90), ...R, Hh: h(R.Oh, 100) },
  { ...shell(90), ...T1, Hh: h(T1.Oh, 118) },
  { ...shell(90), ...I1, Hh: h(I1.Oh, 137) },
  { ...shell(88), ...T2, Hh: tri(O, 1.72, T2.Oh, 1.35) },
  { ...shell(83), ...cooh([4.4, 0.3, 0], [-90, 1.16], [90, 1.16]), Hh: [1.55, 0, 0] },
];
/* variant: Ow is the oxygen of the second OH− / of the water */
const AH = 349;
const on = (o: Vec3, r: number) => vfrom(o, xy(AH), r);
const I2 = cooh([2.03, 0, 0], [-58, 1.25], [61, 1.26]);
const T3 = cooh([2.75, -0.35, 0], [-72, 1.19], [68, 1.19]);
const I3 = cooh([4.3, -3.0, 0], [-115, 1.16], [65, 1.16]);
const w = (o: Vec3, hh: Vec3, a: number): Pos => ({ Ow: o, Hh: hh, Hw: h(o, a) });
const w2 = on(I2.Oh, 2.75), w3: Vec3 = [5.3, 2.7, 0];
const B: Pos[] = [
  { ...shell(90), ...R, Hh: h(R.Oh, 45), Ow: [6.4, 1.6, 0], Hw: h([6.4, 1.6, 0], 40) },
  { ...shell(90), ...T1, Hh: h(T1.Oh, 15), Ow: [6.1, 1.2, 0], Hw: h([6.1, 1.2, 0], 45) },
  { ...shell(90), ...I1, ...w(on(I1.Oh, 2.7), on(I1.Oh, 0.98), 55) },
  { ...shell(90), ...cooh([2.0, 0, 0], [-58, 1.23], [61, 1.32]), ...w(on(vfrom([2.0, 0, 0], xy(61), 1.32), 2.42), on(vfrom([2.0, 0, 0], xy(61), 1.32), 1.2), 57) },
  { ...shell(90), ...I2, ...w(w2, on(I2.Oh, 1.78), 62) },
  { ...shell(80), ...T3, ...w(w3, h(w3, 205), 80) },
  { ...shell(71), ...I3, ...w(vfrom(O, xy(17), 3.45), vfrom(O, xy(17), 2.47), 90) },
  { ...shell(76), ...I3, ...w(vfrom(O, xy(12), 2.95), vfrom(O, xy(12), 1.72), 92) },
  { ...shell(83), ...I3, Ow: vfrom(O, xy(14), 4.6), Hh: [1.55, 0, 0], Hw: h(vfrom(O, xy(14), 4.6), 80) },
];

const N = [1, 2, 3, 4, 5];
const atoms: AtomDef[] = [{ id: 'Fe', el: 'Fe' }, ...N.flatMap((k) => [{ id: `C${k}`, el: 'C' }, { id: `O${k}`, el: 'O' }]), { id: 'Oh', el: 'O' }, { id: 'Hh', el: 'H' }];
const bonds: BondDef[] = [
  ...N.flatMap((k) => [{ a: 'Fe', b: `C${k}`, o: 1, dative: `C${k}` }, { a: `C${k}`, b: `O${k}`, o: 3 }]),
  { a: 'C1', b: 'Oh', o: 0 }, { a: 'Oh', b: 'Hh', o: 1 }, { a: 'Fe', b: 'Hh', o: 0, dative: 'Hh' },
];
const lps: LpDef[] = [
  ...N.map((k) => ({ id: `o${k}`, atom: `O${k}`, away: `C${k}` }) as LpDef), { id: 'n1', atom: 'O1', away: 'C1', ang: 60, az: 180, hint: Y, on: 0 },
  { id: 'h1', atom: 'Oh', toward: 'C1' }, { id: 'h2', atom: 'Oh', tet: ['C1', 'Hh'], k: 0 }, { id: 'h3', atom: 'Oh', tet: ['C1', 'Hh'], k: 1 },
];
const X0: Vec3 = [1, 0, 0];
const bent = (id: string, atom: string, ax: Vec3): Record<string, LpMode> => ({ [id]: { away: 'C1', ang: 60, az: 0, hint: ax }, [atom]: { away: 'C1', ang: 60, az: 180, hint: ax } });
const bentO = bent('o1', 'n1', Y);
const co = (ks: number[]) => Object.fromEntries(ks.flatMap((k) => [[`C${k}`, '−'], [`O${k}`, '+']]));
const qR = { ...co(N), Oh: '−' };
const q4 = co([2, 3, 4, 5]);
const fe: MetalState = { ox: 0, d: 8, ve: 18, unpaired: 0 };
const orbs: Reaction['orbitals'] = [
  {
    id: 'add', nodes: [{ between: ['C1', 'O1'], r: 0.65 }],
    lobes: [
      { at: 'Oh', toward: 'C1', len: 1.3, w: 0.85, ph: 1 }, { at: 'C1', dir: Y, len: 1.2, w: 0.8, ph: 1 }, { at: 'C1', dir: [0, -1, 0], len: 1.2, w: 0.8, ph: -1 }, { at: 'O1', dir: Y, len: 0.85, w: 0.6, ph: -1 }, { at: 'O1', dir: [0, -1, 0], len: 0.85, w: 0.6, ph: 1 },
    ],
  },
  {
    id: 'four', nodes: [{ between: ['Oh', 'Hh'], r: 0.5 }],
    lobes: [
      { at: 'C1', toward: 'Fe', len: 1.0, w: 0.7, ph: 1 }, { at: 'Fe', dir: vnorm([1, 0.35, 0]), len: 1.35, w: 0.95, ph: 1 }, { at: 'Hh', shape: 's', w: 0.85, ph: 1 }, { at: 'Oh', toward: 'Hh', len: 0.7, w: 0.5, ph: -1 }, { at: 'Oh', away: 'Hh', len: 0.7, w: 0.5, ph: 1 },
    ],
  },
  { id: 'pt', lobes: protonOrbs('Oh', 'Hh', 'Ow', 0.9), nodes: [{ between: ['Oh', 'Hh'], r: 0.5 }] },
  { id: 'fp', nodes: [{ between: ['Ow', 'Hh'], r: 0.5 }], lobes: [{ at: 'Fe', toward: 'Hh', len: 1.5, w: 0.95, ph: 1 }, { at: 'Fe', away: 'Hh', len: 0.8, w: 0.6, ph: -1 }, { at: 'Hh', toward: 'Fe', len: 0.7, w: 0.6, ph: 1 }, { at: 'Ow', toward: 'Hh', len: 0.75, w: 0.5, ph: -1 }, { at: 'Ow', away: 'Hh', len: 0.65, w: 0.45, ph: 1 }] },
];
const inBase = new Set(['pt', 'fp']);
const add: Reaction['arrows'] = [{ id: 'a', from: { lp: 'h1' }, to: { atom: 'C1' }, side: [-1, 0, 0] }, { id: 'p', from: { bond: ['C1', 'O1'] }, to: { atom: 'O1' }, side: [0, -1, 0] }];
const k0 = {
  text: 'OH⁻ 没有去碰 Fe：Fe 已经有 18 个价电子，接不下新配体。它进攻的是羰基碳。CO 配位以后把电子给了金属，碳变得缺电子；游离的 CO 与 OH⁻ 反应要难得多。',
  orb: 'OH⁻ 的孤对电子与 CO 的 π* 轨道在 C 上同相重叠。π* 在 C 上的瓣比在 O 上大，所以进攻碳。',
};
const k1 = { text: '新的 C–O 键形成，原来 C≡O 的一对 π 电子退回到 O 上，Fe–C–O 从直线变弯。', orb: '电子流进 π*，C≡O 键变弱。' };

const base: Partial<ReactionBody> = {
  equation: '[Fe(CO)₅] + OH⁻ → [HFe(CO)₄]⁻ + CO₂（第二个 OH⁻ 接力传递 H⁺）',
  netCharge: -2,
  view: { target: [1.6, 0, 0], dir: [0.1, 0.22, 0.97], dist: 15 },
  atoms: [...atoms, { id: 'Ow', el: 'O' }, { id: 'Hw', el: 'H' }],
  bonds: [...bonds, { a: 'Ow', b: 'Hh', o: 0 }, { a: 'Ow', b: 'Hw', o: 1 }],
  lps: [
    ...lps, { id: 'h4', atom: 'Oh', toward: 'Hh', on: 0 }, { id: 'w1', atom: 'Ow', toward: 'Hh' }, { id: 'w2', atom: 'Ow', tet: ['Hh', 'Hw'], k: 0 }, { id: 'w3', atom: 'Ow', tet: ['Hh', 'Hw'], k: 1 },
    { id: 'fe', atom: 'Fe', dir: X0, on: 0 },
  ],
  orbitals: orbs.filter((o) => o.id !== 'four'),
  arrows: [
    ...add, ...protonArrows('Oh', 'Hh', 'Ow', 'w1', Y),
    { id: 'n', from: { lp: 'h4' }, to: { bond: ['C1', 'Oh'] }, side: Y }, { id: 'k', from: { bond: ['Fe', 'C1'] }, to: { atom: 'Fe' }, side: [0, -1, 0] },
    { id: 'f', from: { lp: 'fe' }, to: { atom: 'Hh' }, side: [0, -1, 0] }, { id: 'g', from: { bond: ['Ow', 'Hh'] }, to: { atom: 'Ow' }, side: Y },
  ],
  keyframes: [
    { title: '反应物：[Fe(CO)₅] 与两个 OH⁻', ep: 0, pos: B[0], q: { ...qR, Ow: '−' }, metals: { Fe: fe }, arrows: ['a', 'p'], orbs: ['add'], ...k0 },
    { title: '过渡态 1：OH⁻ 进攻羰基碳', ts: true, ep: 0.14, pos: B[1], q: { Ow: '−' }, arrows: ['a', 'p'], orbs: ['add'], bonds: { 'C1-Oh': 0.5, 'C1-O1': 2.5 }, lp: { h1: 0.5, n1: 0.5 }, lpSpec: bentO, ...k1 },
    {
      title: '中间体 1：金属羧酸', ep: 0.28, pos: B[2], q: { ...q4, C1: '−', Ow: '−' }, metals: { Fe: fe }, arrows: ['OwHh', 'OhHh'], orbs: ['pt'], bonds: { 'C1-Oh': 1, 'C1-O1': 2 }, lp: { h1: 0, n1: 1 },
      text: '[Fe(CO)₄(COOH)]⁻ 像一个羧酸，只是 R 换成了 Fe(CO)₄。溶液里还有 OH⁻，它拿走羧基上的 H⁺。', orb: '第二个 OH⁻ 的孤对电子与 O–H 的 σ* 同相重叠。',
    },
    { title: '过渡态 2：质子转移', ts: true, ep: 0.38, pos: B[3], q: { C1: 'δ−', Ow: 'δ−', Oh: 'δ−' }, arrows: ['OwHh', 'OhHh'], orbs: ['pt'], bonds: { 'Oh-Hh': 0.5, 'Ow-Hh': 0.5 }, lp: { w1: 0.5, h4: 0.5 }, text: '酸碱反应，很快。', orb: 'O–H 的电子对留在 O 上。' },
    {
      title: '中间体 2：失去质子的羧基', ep: 0.48, pos: B[4], q: { ...q4, C1: '−', Oh: '−' }, metals: { Fe: fe }, arrows: ['n', 'k'], bonds: { 'Oh-Hh': 0, 'Ow-Hh': 1 }, lp: { w1: 0, h4: 1 },
      lpSpec: { h2: { away: 'C1', ang: 60, az: 180, hint: Y }, h4: { away: 'C1', ang: 60, az: 0, hint: Y }, h3: { away: 'C1', ang: 80, az: 90, hint: Y } },
      text: '[Fe(CO)₄(CO₂)]²⁻ 带两个负电荷。O 上多出的电子推向 C，把 Fe–C 键的电子推给 Fe。两条 C–O 键其实等长，图中只画一个共振式。',
    },
    { title: '过渡态 3：放出 CO₂', ts: true, ep: 0.6, pos: B[5], q: { Fe: 'δ−', Oh: 'δ−' }, arrows: ['n', 'k'], bonds: { 'Fe-C1': 0.5, 'C1-Oh': 1.5 }, lp: { h4: 0.5, fe: 0.5 }, text: 'Fe–C 键断开，O–C–O 逐渐拉直。' },
    {
      title: '中间体 3：[Fe(CO)₄]²⁻ 与 CO₂', ep: 0.72, pos: B[6], q: { ...q4, Fe: '2−' }, metals: { Fe: { ox: -2, d: 10, ve: 18, unpaired: 0 } }, arrows: ['f', 'g'], orbs: ['fp'], bonds: { 'Fe-C1': 0, 'C1-Oh': 2 }, lp: { h4: 0, fe: 1 },
      lpSpec: { h3: { away: 'C1', ang: 60, az: 0, hint: Y } },
      text: 'CO₂ 离开时没有带走成键电子，Fe 成了 −2 价，d¹⁰，四面体形。这个负离子碱性很强，能从水中夺取 H⁺。', orb: 'Fe 的一对 d 电子与水的 O–H σ* 同相重叠。',
    },
    { title: '过渡态 4：Fe 得到质子', ts: true, ep: 0.84, pos: B[7], q: { Fe: 'δ−', Ow: 'δ−' }, arrows: ['f', 'g'], orbs: ['fp'], bonds: { 'Ow-Hh': 0.5, 'Fe-Hh': 0.6 }, lp: { fe: 0.5, w1: 0.5 }, text: 'H⁺ 从水转到 Fe 上。', orb: 'Fe 的电子对形成 Fe–H 键。' },
    {
      title: '产物：[HFe(CO)₄]⁻、CO₂ 与 OH⁻', ep: 1, pos: B[8], q: { ...q4, Hh: '−', Ow: '−' }, metals: { Fe: fe }, bonds: { 'Ow-Hh': 0, 'Fe-Hh': 1 }, lp: { fe: 0, w1: 1 }, lpSpec: { w1: { opp: ['Hw'] }, w2: { away: 'Hw', ang: 70.5, az: 90 }, w3: { away: 'Hw', ang: 70.5, az: 270 } },
      text: '第二个 OH⁻ 又回来了，所以它只起传递质子的作用。H 以 H⁺ 的形式来，与 Fe 的一对电子成键，按离子法改记为 H⁻ 和 Fe(0)。CO₂ 随后被 OH⁻ 吸收，变成 CO₃²⁻。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.46, type: 'R', label: '反应物' }, { id: 'TS1', x: 0.14, E: 0.75, type: 'TS', label: '进攻 C‡' }, { id: 'I1', x: 0.28, E: 0.38, type: 'I', label: '金属羧酸' }, { id: 'TS2', x: 0.38, E: 0.44, type: 'TS', label: '去质子‡' }, { id: 'I2', x: 0.48, E: 0.35, type: 'I', label: '去质子后' },
      { id: 'TS3', x: 0.6, E: 0.6, type: 'TS', label: '失 CO₂‡' }, { id: 'I3', x: 0.72, E: 0.47, type: 'I', label: 'Fe(CO)₄²⁻' }, { id: 'TS4', x: 0.84, E: 0.54, type: 'TS', label: '质子化‡' }, { id: 'P', x: 1, E: 0.2, type: 'P', label: '氢化物 + CO₂' },
    ],
  },
};

const rx: Reaction = {
  id: 'hieber-base',
  module: 'organometallic-steps',
  equation: '[Fe(CO)₅] + OH⁻ → [HFe(CO)₄]⁻ + CO₂；CO₂ + 2OH⁻ → CO₃²⁻ + H₂O',
  netCharge: -1,
  view: { target: [1.0, 0.1, 0], dir: [0.1, 0.22, 0.97], dist: 13 },
  atoms, bonds, lps,
  spectators: [2, 3, 4, 5].flatMap((k) => [`C${k}`, `O${k}`]),
  orbitals: orbs.filter((o) => !inBase.has(o.id)),
  arrows: [...add, { id: 'c', from: { bond: ['Fe', 'C1'] }, to: { atom: 'Hh' }, side: [0, -1, 0] }, { id: 'o', from: { bond: ['Oh', 'Hh'] }, to: { bond: ['C1', 'Oh'] }, side: Y }],
  keyframes: [
    { title: '反应物：[Fe(CO)₅] 与 OH⁻', ep: 0, pos: F[0], q: qR, metals: { Fe: fe }, arrows: ['a', 'p'], orbs: ['add'], ...k0 },
    { title: '过渡态 1：OH⁻ 进攻羰基碳', ts: true, ep: 0.24, pos: F[1], q: { Oh: 'δ−', O1: 'δ−' }, arrows: ['a', 'p'], orbs: ['add'], bonds: { 'C1-Oh': 0.5, 'C1-O1': 2.5 }, lp: { h1: 0.5, n1: 0.5 }, lpSpec: bentO, ...k1 },
    {
      title: '中间体：金属羧酸 [Fe(CO)₄(COOH)]⁻', ep: 0.5, pos: F[2], q: { ...q4, C1: '−' }, metals: { Fe: fe }, arrows: ['c', 'o'], orbs: ['four'], bonds: { 'C1-Oh': 1, 'C1-O1': 2 }, lp: { h1: 0, n1: 1 },
      text: '羰基变成了羧基，Fe 仍是 0 价，18 电子。羧基能转动，O–H 可以转到朝向 Fe 的一侧。它不稳定，容易放出 CO₂。', orb: 'Fe–C 键的电子对向旁边的 H 靠拢，与 O–H 的 σ* 同相重叠。',
    },
    {
      title: '过渡态 2：H 转到 Fe 上，CO₂ 离开', ts: true, ep: 0.76, pos: F[3], q: { C1: 'δ−', Hh: 'δ−' }, arrows: ['c', 'o'], orbs: ['four'], bonds: { 'Fe-C1': 0.5, 'Oh-Hh': 0.5, 'C1-Oh': 1.5, 'Fe-Hh': 0.5 },
      text: 'Fe、C、O、H 组成四元环，与 β-氢消除相似：H 从 β 位的 O 转到金属上，剩下的部分成为 CO₂。', orb: 'Fe–C 键的电子转给 H，O–H 键的电子变成 C=O 的 π 电子。',
    },
    {
      title: '产物：[HFe(CO)₄]⁻ 与 CO₂', ep: 1, pos: F[4], q: { ...q4, Hh: '−' }, metals: { Fe: fe }, bonds: { 'Fe-C1': 0, 'Oh-Hh': 0, 'C1-Oh': 2, 'Fe-Hh': 1 },
      lpSpec: { ...bentO, h2: { away: 'C1', ang: 60, az: 0, hint: X0 }, h3: { away: 'C1', ang: 60, az: 180, hint: X0 }, o1: { away: 'C1', ang: 60, az: 0, hint: X0 }, n1: { away: 'C1', ang: 60, az: 180, hint: X0 } },
      text: '一个 CO 被氧化成 CO₂，换来一个 Fe–H 键。CO₂ 在碱中不会停留，再与两个 OH⁻ 反应成 CO₃²⁻ 和水。所以总共要用三个 OH⁻，这也是反应能进行到底的原因之一。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.46, type: 'R', label: '反应物' }, { id: 'TS1', x: 0.24, E: 0.75, type: 'TS', label: '进攻 C‡' }, { id: 'I1', x: 0.5, E: 0.38, type: 'I', label: '金属羧酸' }, { id: 'TS2', x: 0.76, E: 0.8, type: 'TS', label: '失 CO₂‡' }, { id: 'P', x: 1, E: 0.2, type: 'P', label: '氢化物 + CO₂' },
    ],
  },
  variantFactor: 'way',
  variants: { base },
  factors: [
    {
      id: 'way', label: '怎样放出 CO₂',
      options: [
        { label: 'H 直接转到 Fe', text: '一步完成，不需要别的分子。气相实验中，单独的 [Fe(CO)₄(COOH)]⁻ 能这样放出 CO₂，但能垒较高，与失去 CO 竞争。' },
        { label: '第二个 OH⁻ 传递 H⁺', variant: 'base', text: '强碱溶液中更可能走这条路：先失去 H⁺，再放出 CO₂，最后 Fe 从水中得到 H⁺。每一步的能垒都不高。' },
      ],
    },
    {
      id: 'nu', label: '亲核试剂',
      options: [
        { label: 'OH⁻', text: '加成产物有 O–H，能继续放出 CO₂。' },
        { label: 'CH₃O⁻', text: '同样加到羰基碳上，得到金属酯 [Fe(CO)₄(CO₂CH₃)]⁻。O 上没有 H，不能放出 CO₂，反应停在加成这一步。能量图不适用于后半段。' },
        { label: 'CH₃Li', jump: 'fischer-carbene-synthesis', text: '碳负离子也加到羰基碳上，得到酰基负离子，再甲基化就是 Fischer 卡宾。' },
      ],
    },
    {
      id: 'm', label: '配合物的电荷',
      options: [
        { label: '中性，如 [Fe(CO)₅]', text: '反馈使羰基碳不太缺电子，需要 OH⁻ 这样的强亲核试剂。' },
        { label: '正离子，如 [Mn(CO)₆]⁺', dE: { TS1: -0.16, I1: -0.12 }, text: '正电荷减弱了金属的反馈，羰基碳更缺电子，连水都能进攻。' },
      ],
    },
    {
      id: 'next', label: 'CO₂ 与氢化物的去向',
      options: [
        { label: '碱过量', dE: { P: -0.1 }, text: 'CO₂ 变成 CO₃²⁻，反应不可逆。酸化后得到 H₂Fe(CO)₄。' },
        { label: '加热并通入 CO', jump: 'water-gas-shift', text: '氢化物放出 H₂，再结合 CO 变回 [Fe(CO)₅]，就成了水煤气变换的催化循环。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：溶液中放出 CO₂ 的细节没有定论，H 是直接转到 Fe，还是经过去质子、再质子化，取决于酸碱性和溶剂。两条路都画出来供比较，能量高低只是示意（待核实）。',
    'OH⁻ 进攻轴向还是赤道向的 CO，图中只取轴向；[Fe(CO)₅] 的五个 CO 本来就在快速互换。',
    '按离子法，H 计为 H⁻，羧基计为 COOH⁻，Fe 在 [HFe(CO)₄]⁻ 中是 0 价。这只是计数约定：它的酸化产物 H₂Fe(CO)₄ 其实是酸。',
    '生成 CO₃²⁻ 的两步没有画。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
