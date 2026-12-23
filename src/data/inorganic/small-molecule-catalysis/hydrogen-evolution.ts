import type { AtomDef, BondDef, CycleDef, LpDef, MetalState, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, fill1, fill2, tet3, vadd, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { dz2, protonOrbs, type Pos } from '../helpers.ts';

/*
 * 2 [Co(I)]− + 2 H3O+ → 2 [Co(II)] + H2 + 2 H2O, [Co] = Co(dmgBF2)2 with the methyl groups cut to H. Both paths use the same atoms:
 *   default: Co1 is protonated, Co2 gives it one electron, the Co(II) hydride is protonated (one metal carries the hydride)
 *   variant 'bi': both cobalts are protonated, two Co(III) hydrides meet and release H2
 * The reacting axis is x; each macrocycle is perpendicular to it. The electrons come from the second Co(I) complex, so every species is drawn.
 * Lengths (Å): Co–N 1.88, C=N 1.29, N–O 1.36, B–O 1.48, B–F 1.39, Co–H 1.47, O–H 0.98, H–H 0.74.
 */
const X: Vec3 = [1, 0, 0];
const mX: Vec3 = [-1, 0, 0];
const rad = (t: number): Vec3 => [0, Math.cos(t * D2R), Math.sin(t * D2R)];
/** macrocycle s ('a' on Co1, 'b' on Co2) around M, turned by `turn` about x */
function ring(s: string, M: Vec3, turn: number): Pos {
  const u = rad(turn), v = rad(turn + 90);
  const at = (a: number, b: number): Vec3 => vadd(M, vadd(vmul(u, a), vmul(v, b)));
  const o: Pos = { [s === 'a' ? 'Co1' : 'Co2']: M };
  for (const [i, su, sv] of [[1, 1, 1], [2, -1, 1], [3, -1, -1], [4, 1, -1]] as const) {
    o[`${s}N${i}`] = at(1.22 * su, 1.43 * sv); o[`${s}C${i}`] = at(0.735 * su, 2.62 * sv); o[`${s}O${i}`] = at(2.56 * su, 1.22 * sv);
  }
  for (const [i, j] of [[1, 2], [2, 1], [3, 4], [4, 3]]) o[`${s}H${i}`] = vfrom(o[`${s}C${i}`], fill1(o[`${s}C${i}`], o[`${s}N${i}`], o[`${s}C${j}`]), 1.08);
  for (const [b, k, i, j] of [['B1', 1, 1, 4], ['B2', -1, 2, 3]] as const) {
    const B = (o[s + b] = at(3.4 * k, 0));
    fill2(B, o[`${s}O${i}`], o[`${s}O${j}`]).forEach((d, n) => (o[`${s}${b}F${n}`] = vfrom(B, d, 1.39)));
  }
  return o;
}
/** water or H3O+ number n: O, the proton A at distance h along d (bound or not), two more H */
function wat(n: 1 | 2, Ow: Vec3, A: Vec3, roll = 75, d?: Vec3): Pos {
  const t = tet3(vmul(vnorm(d ?? vsub(A, Ow)), -1), [0, 0, 1], roll);
  return { [`Ow${n}`]: Ow, [`A${n}`]: A, [`h${n}a`]: vfrom(Ow, t[0], 0.98), [`h${n}b`]: vfrom(Ow, t[1], 0.98) };
}
const x = (v: number, y = 0, z = 0): Vec3 => [v, y, z];
const HH = vnorm([-0.75, -0.6, 0]);
const wait: Vec3 = [5.0, 3.6, 0];
const M: Pos[] = [
  { ...ring('a', x(0), 20), ...ring('b', x(-7.4), 20), ...wat(1, x(3.7), x(2.72)), ...wat(2, wait, vfrom(wait, HH, 0.98)) },
  { ...ring('a', x(0), 20), ...ring('b', x(-7.3), 20), ...wat(1, x(3.0), x(1.75)), ...wat(2, wait, vfrom(wait, HH, 0.98)) },
  { ...ring('a', x(0), 20), ...ring('b', x(-6.9), 20), ...wat(1, x(4.4, -3.0), x(1.47), 75, mX), ...wat(2, wait, vfrom(wait, HH, 0.98)) },
  { ...ring('a', x(0), 20), ...ring('b', x(-6.2), 20), ...wat(1, x(4.6, -3.3), x(1.5), 75, mX), ...wat(2, wait, vfrom(wait, HH, 0.98)) },
  { ...ring('a', x(0), 20), ...ring('b', x(-6.8), 20), ...wat(1, x(4.6, -3.5), x(1.53), 75, mX), ...wat(2, x(4.2, 1.2), vfrom(x(4.2, 1.2), [-0.93, -0.36, 0], 0.98)) },
  { ...ring('a', x(0), 20), ...ring('b', x(-7.3), 20), ...wat(1, x(4.6, -3.5), x(1.62), 75, mX), ...wat(2, x(3.85), x(2.58)) },
  { ...ring('a', x(0), 20), ...ring('b', x(-7.4), 20), ...wat(1, x(4.6, -3.5), x(2.75, 1.55), 75, mX), ...wat(2, x(4.9, 0.4), x(3.32, 2.02), 75, mX) },
];
const B0 = 5.6;
const up: Vec3 = [-0.6, 4.6, 0], dn: Vec3 = [0.6, -4.6, 0];
const B: Pos[] = [
  { ...ring('a', x(-B0), 45), ...ring('b', x(B0), 135), ...wat(1, x(-1.85), x(-2.83)), ...wat(2, x(1.85), x(2.83)) },
  { ...ring('a', x(-B0 + 0.4), 45), ...ring('b', x(B0), 135), ...wat(1, x(-2.2), x(-3.45)), ...wat(2, x(1.9), x(2.88)) },
  { ...ring('a', x(-5), 45), ...ring('b', x(B0), 135), ...wat(1, up, x(-3.53), 75, mX), ...wat(2, x(1.85), x(2.83)) },
  { ...ring('a', x(-5), 45), ...ring('b', x(B0 - 0.4), 135), ...wat(1, up, x(-3.53), 75, mX), ...wat(2, x(2.2), x(3.45)) },
  { ...ring('a', x(-4.4), 45), ...ring('b', x(4.4), 135), ...wat(1, up, x(-2.93), 75, mX), ...wat(2, dn, x(2.93), 75, X) },
  { ...ring('a', x(-2.05), 45), ...ring('b', x(2.05), 135), ...wat(1, up, x(-0.5), 75, mX), ...wat(2, dn, x(0.5), 75, X) },
  { ...ring('a', x(-4.0), 45), ...ring('b', x(4.0), 135), ...wat(1, up, x(-0.37), 75, mX), ...wat(2, dn, x(0.37), 75, X) },
];

const IX = [1, 2, 3, 4];
const mac = (s: string): AtomDef[] => [...['N', 'C', 'O', 'H'].flatMap((el) => IX.map((i) => ({ id: `${s}${el}${i}`, el }))), ...['B1', 'B2'].flatMap((b) => [{ id: s + b, el: 'B' }, { id: `${s}${b}F0`, el: 'F' }, { id: `${s}${b}F1`, el: 'F' }])];
const one = (a: string, b: string): BondDef => ({ a, b, o: 1 });
const macB = (s: string, m: string): BondDef[] => [
  ...IX.flatMap((i) => [{ a: m, b: `${s}N${i}`, o: 1, dative: `${s}N${i}` }, { a: `${s}N${i}`, b: `${s}C${i}`, o: 2 }, one(`${s}N${i}`, `${s}O${i}`), one(`${s}C${i}`, `${s}H${i}`)]),
  one(`${s}C1`, `${s}C2`), one(`${s}C3`, `${s}C4`), one(`${s}O1`, `${s}B1`), one(`${s}O4`, `${s}B1`), one(`${s}O2`, `${s}B2`), one(`${s}O3`, `${s}B2`), ...['B1', 'B2'].flatMap((b) => [one(s + b, `${s}${b}F0`), one(s + b, `${s}${b}F1`)]),
];
/** lone pairs of the ligand atoms: needed for the electron count, not shown (spectators) */
const macL = (s: string): LpDef[] => [
  ...IX.flatMap((i) => [0, 1].map((k) => ({ id: `${s}o${i}${k}`, atom: `${s}O${i}`, tet: [`${s}N${i}`, `${s}B${i === 1 || i === 4 ? 1 : 2}`], k }) as LpDef)),
  ...['B1', 'B2'].flatMap((b) => ['F0', 'F1'].flatMap((f) => [0, 120, 240].map((az) => ({ id: `${s}${b}${f}${az}`, atom: `${s}${b}${f}`, away: s + b, ang: 70.5, az }) as LpDef))),
];
const spect = [...mac('a'), ...mac('b')].map((a) => a.id);
const w = (n: number): AtomDef[] => [{ id: `Ow${n}`, el: 'O' }, { id: `A${n}`, el: 'H' }, { id: `h${n}a`, el: 'H' }, { id: `h${n}b`, el: 'H' }];
const wB = (n: number): BondDef[] => [one(`Ow${n}`, `A${n}`), one(`Ow${n}`, `h${n}a`), one(`Ow${n}`, `h${n}b`)];
/** direction of the d(z2) electrons of Co2 (towards its partner), and of the electrons left on Co1 */
const mkL = (d2: Vec3, r1: Vec3): LpDef[] => [
  { id: 'd1', atom: 'Co1', dir: X }, { id: 'r1', atom: 'Co1', dir: r1, e: 1, on: 0 }, { id: 'd2', atom: 'Co2', dir: d2 }, { id: 'r2', atom: 'Co2', dir: d2, e: 1, on: 0 },
  ...[1, 2].flatMap((n) => [{ id: `w${n}`, atom: `Ow${n}`, opp: [`h${n}a`, `h${n}b`, `A${n}`] }, { id: `x${n}`, atom: `Ow${n}`, dir: n === 1 || d2[0] > 0 ? mX : X, on: 0 }] as LpDef[]), ...macL('a'), ...macL('b'),
];

const co1: MetalState = { ox: 1, d: 8, ve: 16, unpaired: 0, why: '平面四方形 d⁸；最高的满轨道是垂直于环的 d(z²)，那一对电子就是进攻 H⁺ 的电子' };
const h3: MetalState = { ox: 3, d: 6, ve: 16, unpaired: 0, spin: 'low', why: '五配位；H 对面通常还有一个溶剂分子（例如乙腈），补成 18 电子，图中没有画' };
const h2: MetalState = { ox: 2, d: 7, ve: 17, unpaired: 1, spin: 'low', why: 'Co(III)–H 得到一个电子，这个电子在 Co–H 的反键轨道里' };
const co2: MetalState = { ox: 2, d: 7, ve: 15, unpaired: 1, spin: 'low', why: '平面四方形的低自旋 d⁷，未成对电子在 d(z²) 上；溶液中轴向还有溶剂分子' };
const bb = { aB1: '−', aB2: '−', bB1: '−', bB2: '−' };
const q0 = { ...bb, Co1: '+', Co2: '+', Ow1: '+', Ow2: '+' };
const cycle: CycleDef = {
  title: '催化循环（单金属路径）',
  nodes: [
    { id: 'c2', label: '[Co(dmgBF₂)₂]', ox: 'Co(II)', e: 15, ep: 1 }, { id: 'c1', label: '[Co(dmgBF₂)₂]⁻', ox: 'Co(I)', e: 16, ep: 0 }, { id: 'h3', label: 'Co–H', ox: 'Co(III)', e: 16, ep: 0.32 }, { id: 'h2', label: '[Co–H]⁻', ox: 'Co(II)', e: 17, ep: 0.64 },
  ],
  steps: ['+ e⁻', '+ H⁺', '+ e⁻', '+ H⁺，放出 H₂'],
};
const orbitals: Reaction['orbitals'] = [
  { id: 'p1', nodes: [{ between: ['Ow1', 'A1'], r: 0.5 }], lobes: [...dz2('Co1', X, 1, 1.6, 0.9), ...protonOrbs('Ow1', 'A1', 'Co1', 0.9).slice(1)] },
  { id: 'p2', nodes: [{ between: ['Ow2', 'A2'], r: 0.5 }], lobes: [...dz2('Co2', X, 1, 1.6, 0.9), ...protonOrbs('Ow2', 'A2', 'Co2', 0.9).slice(1)] },
  { id: 'et', lobes: [...dz2('Co2', X, 1, 1.9, 0.95), { at: 'Co1', dir: mX, len: 1.7, w: 0.95, ph: 1 }, { at: 'Co1', dir: X, len: 0.9, w: 0.6, ph: 1 }, { at: 'A1', shape: 's', w: 0.85, ph: -1 }] },
  { id: 'hh', nodes: [{ between: ['Ow2', 'A2'], r: 0.5 }], lobes: [{ at: 'Co1', dir: X, len: 1.1, w: 0.75, ph: 1 }, { at: 'A1', shape: 's', w: 1.0, ph: 1 }, { at: 'A2', shape: 's', w: 0.8, ph: 1 }, { at: 'Ow2', toward: 'A2', len: 0.75, w: 0.5, ph: -1 }, { at: 'Ow2', away: 'A2', len: 0.65, w: 0.45, ph: 1 }] },
  { id: 'cc', lobes: [{ at: 'Co1', dir: X, len: 1.1, w: 0.75, ph: 1 }, { at: 'A1', shape: 's', w: 1.0, ph: 1 }, { at: 'A2', shape: 's', w: 1.0, ph: 1 }, { at: 'Co2', dir: mX, len: 1.1, w: 0.75, ph: 1 }] },
];
const Y: Vec3 = [0, 1, 0], mY: Vec3 = [0, -1, 0];
const arrows: Reaction['arrows'] = [
  { id: 'a1', from: { lp: 'd1' }, to: { atom: 'A1' }, side: Y }, { id: 'b1', from: { bond: ['Ow1', 'A1'] }, to: { atom: 'Ow1' }, side: Y },
  { id: 'a2', from: { lp: 'd2' }, to: { atom: 'A2' }, side: Y }, { id: 'b2', from: { bond: ['Ow2', 'A2'] }, to: { atom: 'Ow2' }, side: Y },
  { id: 'e', from: { lp: 'd2' }, to: { atom: 'Co1' }, side: Y, half: true, bend: 0.8 },
  { id: 'h', from: { bond: ['Co1', 'A1'] }, to: { atom: 'A2' }, side: Y },
  { id: 'c1', from: { bond: ['Co1', 'A1'] }, to: { bond: ['A1', 'A2'] }, side: Y, half: true }, { id: 'c2', from: { bond: ['Co2', 'A2'] }, to: { bond: ['A1', 'A2'] }, side: mY, half: true },
  { id: 'c3', from: { bond: ['Co1', 'A1'] }, to: { atom: 'Co1' }, side: mY, half: true }, { id: 'c4', from: { bond: ['Co2', 'A2'] }, to: { atom: 'Co2' }, side: Y, half: true },
];
const mono = new Set(['a1', 'b1', 'e', 'h', 'b2']);
const orbP = 'Co(I) 的满 d(z²) 轨道垂直于配体平面，正对着 H⁺；它与 O–H 的 σ* 在 H 上同相重叠。';

const bi: Partial<ReactionBody> = {
  equation: '2[Co(dmgBF₂)₂]⁻ + 2H₃O⁺ → 2 H–Co(III) + 2H₂O → 2[Co(dmgBF₂)₂] + H₂ + 2H₂O（双金属路径）',
  view: { target: [0, 0, 0], dir: [0.18, 0.3, 0.93], dist: 21 },
  lps: mkL(mX, X),
  arrows: arrows.filter((a) => !['e', 'h'].includes(a.id)),
  orbitals: orbitals.filter((o) => ['p1', 'p2', 'cc'].includes(o.id)),
  cycle: {
    title: '催化循环（双金属路径）',
    nodes: [{ id: 'c2', label: '[Co(dmgBF₂)₂]', ox: 'Co(II)', e: 15, ep: 1 }, { id: 'c1', label: '[Co(dmgBF₂)₂]⁻', ox: 'Co(I)', e: 16, ep: 0 }, { id: 'h3', label: 'Co–H（两个）', ox: 'Co(III)', e: 16, ep: 0.64 }],
    steps: ['+ e⁻', '+ H⁺', '两个 Co–H 相遇，放出 H₂'],
  },
  keyframes: [
    { title: '反应物：两个 Co(I) 与两个 H₃O⁺', ep: 0, pos: B[0], q: q0, metals: { Co1: co1, Co2: co1 }, arrows: ['a1', 'b1'], orbs: ['p1'], text: '起点与单金属路径完全相同，只是两个配合物面对面放置。', orb: orbP },
    {
      title: '过渡态 1：第一个 Co 接受 H⁺', ts: true, ep: 0.16, pos: B[1], q: { ...bb, Co1: 'δ+', Co2: '+', Ow1: 'δ+', Ow2: '+' }, arrows: ['a1', 'b1'], orbs: ['p1'], bonds: { 'Ow1-A1': 0.5, 'Co1-A1': 0.5 }, lp: { d1: 0.5, x1: 0.5 }, text: 'Co(I) 用一对 d 电子接住 H⁺。', orb: '一对电子变成 Co–H 键。',
    },
    { title: '第一个 Co(III)–H', ep: 0.32, pos: B[2], q: { ...bb, Co1: '3+', A1: '−', Co2: '+', Ow2: '+' }, metals: { Co1: h3, Co2: co1 }, arrows: ['a2', 'b2'], orbs: ['p2'], bonds: { 'Ow1-A1': 0, 'Co1-A1': 1 }, lp: { d1: 0, x1: 1 }, text: 'H⁺ 得到两个电子，按离子法记作 H⁻，Co 从 +1 升到 +3。', orb: orbP },
    {
      title: '过渡态 2：第二个 Co 接受 H⁺', ts: true, ep: 0.48, pos: B[3], q: { ...bb, Co1: '3+', A1: '−', Co2: 'δ+', Ow2: 'δ+' }, arrows: ['a2', 'b2'], orbs: ['p2'], bonds: { 'Ow2-A2': 0.5, 'Co2-A2': 0.5 }, lp: { d2: 0.5, x2: 0.5 }, text: '与第一次相同。', orb: '同样是 d(z²) 的一对电子变成 Co–H 键。',
    },
    { title: '两个 Co(III)–H', ep: 0.64, pos: B[4], q: { ...bb, Co1: '3+', A1: '−', Co2: '3+', A2: '−' }, metals: { Co1: h3, Co2: h3 }, arrows: ['c1', 'c2', 'c3', 'c4'], orbs: ['cc'], bonds: { 'Ow2-A2': 0, 'Co2-A2': 1 }, lp: { d2: 0, x2: 1 }, text: '两个氢化物要正面相遇，所以这条路径的速率与 Co–H 浓度的平方有关。', orb: '两根 Co–H 的 σ 轨道在 H 与 H 之间同相重叠。' },
    {
      title: '过渡态 3：两个 H 结合', ts: true, ep: 0.82, pos: B[5], q: { ...bb, Co1: 'δ+', Co2: 'δ+' }, arrows: ['c1', 'c2', 'c3', 'c4'], orbs: ['cc'], bonds: { 'Co1-A1': 0.5, 'Co2-A2': 0.5, 'A1-A2': 0.5 }, lp: { r1: 0.5, r2: 0.5 },
      text: '每根 Co–H 键的两个电子分开走：一个去形成 H–H 键，另一个留在 Co 上。这叫均裂，用鱼钩箭头表示。', orb: '两个 H 各出一个电子，配成 H–H 键。',
    },
    { title: '产物：H₂ 与两个 Co(II)', ep: 1, pos: B[6], q: { ...bb, Co1: '2+', Co2: '2+' }, metals: { Co1: co2, Co2: co2 }, radicals: ['Co1', 'Co2'], bonds: { 'Co1-A1': 0, 'Co2-A2': 0, 'A1-A2': 1 }, lp: { r1: 1, r2: 1 }, text: '每个 Co 从 +3 降到 +2，各带一个未成对电子。电极或还原剂再给每个 Co 一个电子，回到 Co(I)。' },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: '2Co(I) + 2H₃O⁺' }, { id: 'TS1', x: 0.16, E: 0.82, type: 'TS', label: '生成 Co–H‡' }, { id: 'I1', x: 0.32, E: 0.48, type: 'I', label: 'Co(III)–H' }, { id: 'TS2', x: 0.48, E: 0.7, type: 'TS', label: '第二个 Co–H‡' }, { id: 'I2', x: 0.64, E: 0.36, type: 'I', label: '2Co(III)–H' }, { id: 'TS3', x: 0.82, E: 0.56, type: 'TS', label: 'H–H 成键‡' }, { id: 'P', x: 1, E: 0.12, type: 'P', label: '2Co(II) + H₂' },
    ],
  },
};

const rx: Reaction = {
  id: 'hydrogen-evolution',
  module: 'small-molecule-catalysis',
  equation: '2[Co(dmgBF₂)₂]⁻ + 2H₃O⁺ → 2[Co(dmgBF₂)₂] + H₂ + 2H₂O（总：2H⁺ + 2e⁻ → H₂）',
  netCharge: 0,
  view: { target: [-1.6, 0, 0], dir: [0.4, 0.26, 0.88], dist: 20.5 },
  atoms: [{ id: 'Co1', el: 'Co' }, { id: 'Co2', el: 'Co' }, ...w(1), ...w(2), ...mac('a'), ...mac('b')],
  bonds: [{ a: 'Co1', b: 'A1', o: 0, dative: 'A1' }, { a: 'Co2', b: 'A2', o: 0, dative: 'A2' }, { a: 'A1', b: 'A2', o: 0 }, ...wB(1), ...wB(2), ...macB('a', 'Co1'), ...macB('b', 'Co2')],
  lps: mkL(X, mX),
  spectators: spect,
  simplified: '配体上的甲基画成 H；轴向的溶剂分子没有画；质子源都写成 H₃O⁺（实验中多用有机溶剂里的酸）。电极没有画，电子由第二个 Co(I) 配合物提供。',
  orbitals: orbitals.filter((o) => ['p1', 'et', 'hh'].includes(o.id)),
  arrows: arrows.filter((a) => mono.has(a.id)),
  cycle,
  keyframes: [
    {
      title: '反应物：两个 Co(I) 与两个 H₃O⁺', ep: 0, pos: M[0], q: q0, metals: { Co1: co1, Co2: co1 }, arrows: ['a1', 'b1'], orbs: ['p1'],
      text: 'Co(II) 先从电极或还原剂得到一个电子，变成 Co(I)，图中从这里开始。生成一个 H₂ 需要两个电子和两个 H⁺。右边的 Co 负责成键，左边的 Co 负责送电子。', orb: orbP,
    },
    {
      title: '过渡态 1：Co(I) 接受 H⁺', ts: true, ep: 0.16, pos: M[1], q: { ...bb, Co1: 'δ+', Co2: '+', Ow1: 'δ+', Ow2: '+' }, arrows: ['a1', 'b1'], orbs: ['p1'], bonds: { 'Ow1-A1': 0.5, 'Co1-A1': 0.5 }, lp: { d1: 0.5, x1: 0.5 },
      text: 'Co(I) 像碱一样，用一对 d 电子接住 H⁺。', orb: 'd(z²) 的一对电子变成 Co–H 键。',
    },
    {
      title: 'Co(III)–H', ep: 0.32, pos: M[2], q: { ...bb, Co1: '3+', A1: '−', Co2: '+', Ow2: '+' }, metals: { Co1: h3, Co2: co1 }, arrows: ['e'], orbs: ['et'], bonds: { 'Ow1-A1': 0, 'Co1-A1': 1 }, lp: { d1: 0, x1: 1 },
      text: 'H⁺ 得到两个电子，按离子法记作 H⁻，Co 从 +1 升到 +3。Co(III) 很缺电子，把 H⁻ 拉得很紧，这时的 H 还不容易再接 H⁺。',
      orb: '左边 Co(I) 的满 d(z²) 与右边 Co–H 的 σ* 沿同一条轴同相重叠，电子可以过去。',
    },
    {
      title: '过渡态 2：左边的 Co(I) 送来一个电子', ts: true, ep: 0.48, pos: M[3], q: { ...bb, Co1: 'δ+', A1: '−', Co2: 'δ+', Ow2: '+' }, arrows: ['e'], orbs: ['et'], lp: { d2: 0.5, r2: 0.5, r1: 0.5 },
      text: '两个配合物之间没有键，只转移一个电子（外层电子转移），所以用鱼钩箭头。', orb: '电子进入 Co–H 的反键轨道。',
    },
    {
      title: 'Co(II)–H：H 变得更像 H⁻', ep: 0.64, pos: M[4], q: { ...bb, Co1: '2+', A1: '−', Co2: '2+', Ow2: '+' }, metals: { Co1: h2, Co2: co2 }, radicals: ['Co1', 'Co2'], arrows: ['h', 'b2'], orbs: ['hh'], lp: { d2: 0, r2: 1, r1: 1 },
      text: '多出来的电子削弱了 Co–H 键，H 上的负电荷增多，更容易与 H⁺ 结合。', orb: 'Co–H 的 σ 电子与 H₃O⁺ 中 O–H 的 σ* 在 H 上同相重叠。',
    },
    {
      title: '过渡态 3：H⁻ 与 H⁺ 结合', ts: true, ep: 0.82, pos: M[5], q: { ...bb, Co1: '2+', Co2: '2+', A1: 'δ−', Ow2: 'δ+' }, arrows: ['h', 'b2'], orbs: ['hh'], bonds: { 'Co1-A1': 0.5, 'A1-A2': 0.5, 'Ow2-A2': 0.5 }, lp: { x2: 0.5 },
      text: 'Co–H 键的一对电子整个去形成 H–H 键，这叫异裂路径。', orb: '一对电子由 Co–H 移到两个 H 之间。',
    },
    {
      title: '产物：H₂ 与两个 Co(II)', ep: 1, pos: M[6], q: { ...bb, Co1: '2+', Co2: '2+' }, metals: { Co1: co2, Co2: co2 }, radicals: ['Co1', 'Co2'], bonds: { 'Co1-A1': 0, 'A1-A2': 1, 'Ow2-A2': 0 }, lp: { x2: 1 },
      text: '两个配合物都成了 Co(II)，各带一个未成对电子。它们再各得一个电子，回到 Co(I)，循环继续。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: '2Co(I) + 2H₃O⁺' }, { id: 'TS1', x: 0.16, E: 0.82, type: 'TS', label: '生成 Co–H‡' }, { id: 'I1', x: 0.32, E: 0.48, type: 'I', label: 'Co(III)–H' }, { id: 'TS2', x: 0.48, E: 0.64, type: 'TS', label: '电子转移‡' }, { id: 'I2', x: 0.64, E: 0.44, type: 'I', label: 'Co(II)–H' }, { id: 'TS3', x: 0.82, E: 0.62, type: 'TS', label: '质子化‡' }, { id: 'P', x: 1, E: 0.12, type: 'P', label: '2Co(II) + H₂' },
    ],
  },
  variantFactor: 'way',
  variants: { bi },
  factors: [
    {
      id: 'way', label: '路径',
      options: [
        { label: '单金属（异裂）', text: 'Co(III)–H 先被还原成 Co(II)–H，再与 H⁺ 结合。2010 年用光酸产生 Co–H 的实验直接观察到了这两步：溶液中多余的 Co(I) 就是还原剂。' },
        { label: '双金属（均裂）', variant: 'bi', text: '两个 Co(III)–H 相遇，各出一个 H。2009 年的热力学分析认为，与“Co(III)–H 直接接受 H⁺”相比，这条路的能垒通常低得多，因为后者会生成能量很高的 Co(III)。' },
      ],
    },
    {
      id: 'c', label: '催化剂的浓度',
      options: [
        { label: '低，或固定在电极上', text: '两个 Co–H 很难相遇，单金属路径更有机会。' },
        { label: '高', text: '两个 Co–H 容易相遇，双金属路径加快。把催化剂固定在电极上时，如果仍想用这条路径，就要让它们靠得够近。' },
      ],
    },
    {
      id: 'ac', label: '酸的强弱',
      options: [
        { label: '强酸', text: 'H⁺ 容易给出，Co–H 生成得快。' },
        { label: '弱酸', dE: { TS1: 0.12, I1: 0.12 }, text: 'H⁺ 不容易离开，Co–H 的生成变慢，常常就是决速步。' },
      ],
    },
    {
      id: 'l', label: '配体的取代基',
      options: [
        { label: '甲基（dmgBF₂）', text: '在乙腈中，它的过电位可以低到约 40 mV。' },
        { label: '苯基（dpgBF₂）', dE: { TS1: 0.08, I1: 0.08 }, text: '苯基吸电子，Co(II) 更容易被还原，但得到的 Co(I) 碱性也更弱，接 H⁺ 更慢。实验中，Co(II)/Co(I) 电位更正的配合物，析氢活性更低。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：单金属和双金属路径都有实验和计算支持，哪一条占优势与酸、浓度和电位有关。所引论文只读到摘要（待核实）。',
    'Co(II)–H 和 Co(III)–H 都是短寿命物种。Co(II)–H 中未成对电子的分布只作示意（待核实）。',
    '每个 B 标“−”、Co 标正电荷，是 Lewis 结构的记账方式。Co 上的黑点只画出 d(z²) 方向上参加反应的电子。',
    '两个配合物之间的距离和取向是示意；键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
