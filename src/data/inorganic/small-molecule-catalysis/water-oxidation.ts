import type { AtomDef, BondDef, CycleDef, LpDef, LpMode, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, coneDir, fill1, tet3, vadd, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { d4, protonOrbs, type Pos } from '../helpers.ts';

/*
 * [Ru(V)(tpy)(bpm)(O)]3+ + 4 H2O + Ce4+ → [Ru(II)(tpy)(bpm)(OH2)]2+ + O2 + 2 H3O+ + Ce3+ (second half of the water oxidation cycle):
 *   1  water attacks the oxo ligand, a second water takes the proton  → Ru(III)–OOH
 *   2  Ce4+ takes one electron, a third water takes the proton         → Ru(IV)–OO (peroxide bound through one O)
 *   3  O2 leaves, a fourth water takes its place                       → Ru(II)–OH2
 * Ru at the origin, Ru–O on +x; O–O and the moving protons in the xy plane. tpy in the yz plane (central N on −y), bpm on −x and +y.
 * Lengths (Å): Ru=O 1.72, Ru–OOH 1.98, Ru–OH2 2.13, Ru–N 2.00–2.07, O–O 1.46 (OOH), 1.38, 1.21 (O2), O–H 0.97.
 */
const O: Vec3 = [0, 0, 0];
const xy = (t: number): Vec3 => [Math.cos(t * D2R), Math.sin(t * D2R), 0];
const LIG: Pos = (() => {
  const p: Pos = { Nc: [0, -2.0, 0], T4: [0, -4.77, 0], hT4: [0, -5.85, 0] };
  for (const [s, k] of [['l', -1], ['r', 1]] as const) {
    p['T2' + s] = [0, -2.68, 1.17 * k]; p['T3' + s] = [0, -4.07, 1.2 * k]; p['T7' + s] = [0, -1.68, 2.24 * k]; p['Nt' + s] = [0, -0.42, 2.03 * k];
    p['hT3' + s] = vfrom(p['T3' + s], fill1(p['T3' + s], p['T2' + s], p.T4), 1.08); p['hT7' + s] = vfrom(p['T7' + s], fill1(p['T7' + s], p['T2' + s], p['Nt' + s]), 1.09);
    p['hNt' + s] = vfrom(p['Nt' + s], fill1(p['Nt' + s], O, p['T7' + s]), 1.01);
  }
  // bpm cut to HN=CH–CH=NH, bisector (−1, 1, 0)
  const u = vnorm([-1, 1, 0]), v = vnorm([1, 1, 0]);
  const at = (a: number, b: number) => vadd(vmul(u, a), vmul(v, b));
  p.N1 = at(1.6, 1.3); p.N2 = at(1.6, -1.3); p.M1 = at(2.76, 0.73); p.M2 = at(2.76, -0.73);
  p.hN1 = vfrom(p.N1, fill1(p.N1, O, p.M1), 1.01); p.hN2 = vfrom(p.N2, fill1(p.N2, O, p.M2), 1.01); p.hM1 = vfrom(p.M1, fill1(p.M1, p.N1, p.M2), 1.08); p.hM2 = vfrom(p.M2, fill1(p.M2, p.N2, p.M1), 1.08);
  return p;
})();
/** water k with its free direction d (towards the proton it will take) */
const wat = (k: string, W: Vec3, d: Vec3, roll = 0): Pos => {
  const t = tet3(vmul(vnorm(d), -1), [0, 0, 1], roll);
  return { ['O' + k]: W, [k + '1']: vfrom(W, t[0], 0.97), [k + '2']: vfrom(W, t[1], 0.97) };
};
/** O–O unit: r = Ru–O1, oo = O1–O2, a = direction of O1 → O2 */
const oo = (r: number, d: number, a: number): Pos => ({ O1: [r, 0, 0], O2: vfrom([r, 0, 0], xy(a), d) });
/** direction of an O–H on O2, az from the xy plane (0 = to the right, in the plane) */
const oh = (p: Pos, a: number, az: number): Vec3 => coneDir(vsub(p.O1, p.O2), xy(a - 90), 104, az);
const base: Pos = { Ru: O, ...LIG };
const f = (g: Pos, a: number, ht: number | null, hs: number, azS: number, rest: Pos): Pos => ({
  ...base, ...g, ...(ht === null ? {} : { Ht: vfrom(g.O2, oh(g, a, 0), ht) }), Hs: vfrom(g.O2, oh(g, a, azS), hs), ...rest,
});
const g0 = oo(1.72, 3.0, 60), g1 = oo(1.82, 1.78, 60), g2 = oo(1.98, 1.46, 60), g3 = oo(1.98, 1.46, 60), g4 = oo(1.97, 1.41, 60), g5 = oo(1.96, 1.36, 58);
const to = (g: Pos, a: number, r: number): Vec3 => vfrom(g.O2, oh(g, a, 0), r);
const neg = (v: Vec3): Vec3 => vmul(v, -1);
const d0 = oh(g0, 60, 0), d1 = oh(g1, 60, 0), d2 = oh(g2, 60, 0), d4_ = oh(g4, 60, 0);
const cFar: Vec3 = [2.9, -2.5, 0], cIn: Vec3 = [3.1, -1.75, 0];
const bFar: Vec3 = [3.2, 5.6, 0];
const aOff: Vec3 = [7.6, -2.3, 0];
const aHt = (W: Vec3, d: Vec3): Pos => ({ Ht: vfrom(W, d, 0.98) });
const bOff: Vec3 = [7.3, 2.6, 0];
const bHs = (W: Vec3, d: Vec3): Pos => ({ Hs: vfrom(W, d, 0.98) });
const L: Vec3 = [-1, 0, 0];
const free: Pos = { O1: [2.9, 3.2, 0], O2: vfrom([2.9, 3.2, 0], xy(35), 1.21) };
const F: Pos[] = [
  f(g0, 60, 0.97, 0.97, 115, { ...wat('a', to(g0, 60, 2.8), neg(d0)), ...wat('b', bFar, xy(-115)), ...wat('c', cFar, xy(130)), Ce: [4.9, -5.0, 0] }),
  f(g1, 60, 1.18, 0.97, 118, { ...wat('a', to(g1, 60, 2.45), neg(d1)), ...wat('b', bFar, xy(-115)), ...wat('c', cFar, xy(130)), Ce: [4.9, -5.0, 0] }),
  f(g2, 60, null, 0.97, 60, { ...wat('a', to(g2, 60, 3.1), neg(d2)), ...aHt(to(g2, 60, 3.1), neg(d2)), ...wat('b', [4.2, 4.6, 0], xy(-150)), ...wat('c', cFar, xy(130)), Ce: [4.8, -4.8, 0] }),
  f(g3, 60, null, 0.98, 0, { ...wat('a', aOff, L), ...aHt(aOff, L), ...wat('b', to(g3, 60, 2.75), neg(d2)), ...wat('c', cFar, xy(130)), Ce: [4.7, -4.4, 0] }),
  f(g4, 60, null, 1.2, 0, { ...wat('a', aOff, L), ...aHt(aOff, L), ...wat('b', to(g4, 60, 2.45), neg(d4_)), ...wat('c', cFar, xy(130)), Ce: [4.7, -4.3, 0] }),
  f(g5, 58, null, 0.98, 0, { ...wat('a', aOff, L), ...aHt(aOff, L), ...wat('b', bOff, L), ...bHs(bOff, L), ...wat('c', [3.0, -2.2, 0], xy(140)), Ce: [4.8, -4.7, 0] }),
  { ...base, O1: [2.5, 0.95, 0], O2: vfrom([2.5, 0.95, 0], xy(50), 1.27), ...wat('a', aOff, L), ...aHt(aOff, L), ...wat('b', bOff, L), ...bHs(bOff, L), ...wat('c', vfrom(O, cIn, 2.75), neg(cIn)), Ce: [4.9, -5.0, 0] },
  { ...base, ...free, ...wat('a', aOff, L), ...aHt(aOff, L), ...wat('b', bOff, L), ...bHs(bOff, L), ...wat('c', [2.13, 0, 0], L), Ce: [4.9, -5.0, 0] },
];

const S = ['l', 'r'];
const ligA: AtomDef[] = [
  ...['Nc', 'N1', 'N2', 'Ntl', 'Ntr'].map((id) => ({ id, el: 'N' })), ...['T4', 'M1', 'M2', ...S.flatMap((s) => ['T2' + s, 'T3' + s, 'T7' + s])].map((id) => ({ id, el: 'C' })),
  ...['hT4', 'hN1', 'hN2', 'hM1', 'hM2', ...S.flatMap((s) => ['hT3' + s, 'hT7' + s, 'hNt' + s])].map((id) => ({ id, el: 'H' })),
];
const one = (a: string, b: string, o = 1): BondDef => ({ a, b, o });
const dat = (id: string, o = 1): BondDef => ({ a: 'Ru', b: id, o, dative: id });
const atoms: AtomDef[] = [
  { id: 'Ru', el: 'Ru' }, { id: 'O1', el: 'O' }, { id: 'O2', el: 'O' }, { id: 'Ht', el: 'H' }, { id: 'Hs', el: 'H' }, { id: 'Ce', el: 'Ce' }, ...['a', 'b', 'c'].flatMap((k) => [{ id: 'O' + k, el: 'O' }, { id: k + '1', el: 'H' }, { id: k + '2', el: 'H' }]), ...ligA,
];
const bonds: BondDef[] = [
  dat('O1', 2), dat('Oc', 0), one('O1', 'O2', 0), one('O2', 'Ht'), one('O2', 'Hs'), one('Oa', 'Ht', 0), one('Ob', 'Hs', 0), ...['a', 'b', 'c'].flatMap((k) => [one('O' + k, k + '1'), one('O' + k, k + '2')]),
  ...['Nc', 'N1', 'N2', 'Ntl', 'Ntr'].map((n) => dat(n)),
  { a: 'Nc', b: 'T2l', o: 2, ref: '@py' }, one('T2l', 'T3l'), { a: 'T3l', b: 'T4', o: 2, ref: '@py' }, one('T4', 'T3r'), { a: 'T3r', b: 'T2r', o: 2, ref: '@py' }, one('T2r', 'Nc'), one('T4', 'hT4'),
  ...S.flatMap((s) => [one('T2' + s, 'T7' + s), one('T7' + s, 'Nt' + s, 2), one('T3' + s, 'hT3' + s), one('T7' + s, 'hT7' + s), one('Nt' + s, 'hNt' + s)]),
  one('N1', 'M1', 2), one('N2', 'M2', 2), one('M1', 'M2'), one('N1', 'hN1'), one('N2', 'hN2'), one('M1', 'hM1'), one('M2', 'hM2'),
];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];
const lps: LpDef[] = [
  { id: 'p1', atom: 'O1', away: 'Ru', ang: 68, az: 120, hint: Y }, { id: 'p2', atom: 'O1', away: 'Ru', ang: 68, az: 240, hint: Y }, { id: 'pi', atom: 'O1', dir: [0.1, -1, 0], on: 0.6 }, { id: 's1', atom: 'O1', toward: 'Ru', e: 1, on: 0 },
  { id: 'w', atom: 'O2', toward: 'O1' }, { id: 'v1', atom: 'O2', opp: ['O1', 'Ht', 'Hs'] }, { id: 'v2', atom: 'O2', tet: ['O1', 'Hs'], k: 1, on: 0 }, { id: 'v3', atom: 'O2', toward: 'Ob', on: 0 }, { id: 's2', atom: 'O2', away: 'O1', ang: 70.5, az: 240, hint: Z, e: 1, on: 0 },
  { id: 'a', atom: 'Oa', toward: 'Ht' }, { id: 'a0', atom: 'Oa', opp: ['a1', 'a2', 'Ht'] }, { id: 'b', atom: 'Ob', toward: 'Hs' }, { id: 'b0', atom: 'Ob', opp: ['b1', 'b2', 'Hs'] }, { id: 'c', atom: 'Oc', toward: 'Ru' }, { id: 'c0', atom: 'Oc', opp: ['c1', 'c2', 'Ru'] },
  { id: 'd', atom: 'Ru', dir: xy(-52), on: 0 }, { id: 'd1', atom: 'Ru', dir: xy(-52), e: 1, on: 0 }, { id: 'f', atom: 'Ce', dir: xy(100), e: 1, on: 0 },
];
const end = (id: string, az: number): Record<string, LpMode> => ({ [id]: { away: 'O1', ang: 70.5, az, hint: Z } });
const tail3 = { ...end('v1', 0), ...end('v2', 120), ...end('v3', 240) };

const sp = '每个配体只按一对电子计数';
const ru5: MetalState = { ox: 5, d: 3, ve: 15, unpaired: 1, spin: 'low', why: `${sp}；O²⁻ 还向 Ru 作 π 给予，没有计入。电子很少，所以这个 O 缺电子` };
const ru3: MetalState = { ox: 3, d: 5, ve: 17, unpaired: 1, spin: 'low', why: '低自旋 d⁵，t₂g 上缺一个电子；六配位的 Ru(III) 配合物仍然稳定' };
const ru4: MetalState = { ox: 4, d: 4, ve: 16, unpaired: 2, spin: 'low', why: `${sp}；t₂g 上有两个未成对电子` };
const ru2: MetalState = { ox: 2, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const cycle: CycleDef = {
  title: '催化循环',
  nodes: [
    { id: 'n2', label: 'Ru–OH₂', ox: 'Ru(II)', e: 18, ep: 1 }, { id: 'n4', label: 'Ru=O', ox: 'Ru(IV)', e: 16, ep: 0 }, { id: 'n5', label: 'Ru=O', ox: 'Ru(V)', e: 15, ep: 0 }, { id: 'n3', label: 'Ru–OOH', ox: 'Ru(III)', e: 17, ep: 0.3 }, { id: 'np', label: 'Ru–OO', ox: 'Ru(IV)', e: 16, ep: 0.68 },
  ],
  steps: ['− 2e⁻，− 2H⁺', '− e⁻', '+ H₂O，− H⁺（O–O 成键）', '− e⁻，− H⁺', '+ H₂O，放出 O₂'],
};

const rx: Reaction = {
  id: 'water-oxidation',
  module: 'small-molecule-catalysis',
  equation: '[Ru(tpy)(bpm)(O)]³⁺ + 4H₂O + Ce⁴⁺ → [Ru(tpy)(bpm)(OH₂)]²⁺ + O₂ + 2H₃O⁺ + Ce³⁺（总：2H₂O → O₂ + 4H⁺ + 4e⁻）',
  netCharge: 7,
  view: { target: [2.2, 0, 0], dir: [0.2, 0.2, 0.96], dist: 19 },
  atoms, bonds, lps, cycle,
  centers: { py: ['Nc', 'T2l', 'T3l', 'T4', 'T3r', 'T2r'], oxo: ['O1'] },
  spectators: ligA.map((a) => a.id),
  simplified: 'tpy（三联吡啶）保留中间的吡啶环，两端画成 CH=NH；bpm（2,2′-联嘧啶）只画 HN=CH–CH=NH。Ce⁴⁺ 和 Ce³⁺ 周围的水没有画。动画从 Ru(V)=O 开始；之前从 Ru(II)–OH₂ 失去 3 个电子和 2 个 H⁺ 的步骤，只写在循环图里。',
  orbitals: [
    {
      id: 'at', nodes: [{ between: ['Ru', 'O1'], r: 0.75 }],
      lobes: [{ at: 'O2', toward: 'O1', len: 1.3, w: 0.85, ph: 1 }, { at: 'O1', dir: xy(75), len: 1.2, w: 0.8, ph: 1 }, { at: 'O1', dir: xy(-105), len: 1.1, w: 0.75, ph: -1 }, ...d4('Ru', xy(45), xy(-45), -1, 1.3, 0.75)],
    },
    { id: 'pt', nodes: [{ between: ['O2', 'Hs'], r: 0.5 }], lobes: protonOrbs('O2', 'Hs', 'Ob', 0.9) },
    {
      id: 'rel', nodes: [{ between: ['O1', 'O2'], r: 0.65 }],
      lobes: [...d4('Ru', xy(45), xy(-45), 1, 1.3, 0.75), { at: 'O1', dir: xy(148), len: 1.0, w: 0.7, ph: 1 }, { at: 'O1', dir: xy(-32), len: 1.0, w: 0.7, ph: -1 }, { at: 'O2', dir: xy(148), len: 1.0, w: 0.7, ph: -1 }, { at: 'O2', dir: xy(-32), len: 1.0, w: 0.7, ph: 1 }],
    },
  ],
  arrows: [
    { id: 'n', from: { lp: 'w' }, to: { atom: 'O1' }, side: [-1, 1, 0] }, { id: 'r', from: { bond: ['Ru', 'O1'] }, to: { atom: 'Ru' }, side: [0, 1, 0] },
    { id: 'h', from: { lp: 'a' }, to: { atom: 'Ht' }, side: [0, 1, 0] }, { id: 'k', from: { bond: ['O2', 'Ht'] }, to: { atom: 'O2' }, side: [0, 1, 0] },
    { id: 'e', from: { lp: 'd' }, to: { atom: 'Ce' }, side: [-1, 0, 0], half: true }, { id: 'h2', from: { lp: 'b' }, to: { atom: 'Hs' }, side: [0, 1, 0] }, { id: 'k2', from: { bond: ['O2', 'Hs'] }, to: { atom: 'O2' }, side: [0, 1, 0] },
    { id: 'l1', from: { bond: ['Ru', 'O1'] }, to: { atom: 'Ru' }, side: [0, 1, 0], half: true }, { id: 'l2', from: { lp: 'v3' }, to: { bond: ['O1', 'Ru'] }, side: [-1, 1, 0], half: true }, { id: 'c', from: { lp: 'c' }, to: { atom: 'Ru' }, side: [0, -1, 0] },
  ],
  keyframes: [
    {
      title: '起点：Ru(V)=O 与水', ep: 0, pos: F[0], q: { Ru: '5+', O1: '2−', Ce: '4+' }, metals: { Ru: ru5 }, arrows: ['n', 'r', 'h', 'k'], orbs: ['at'],
      text: 'Ce⁴⁺ 已经从 Ru(II)–OH₂ 拿走 3 个电子，同时失去 2 个 H⁺，得到 Ru(V)=O。高价的 Ru 把电子从 O 上拉走，所以这个 O 不像普通的 O²⁻ 那样给电子，反而能接受电子。',
      orb: '水的孤对电子与 Ru=O 的 π* 在 O 上同相重叠。π* 是空的或半空的，电子进去以后，Ru=O 双键就减弱。',
    },
    {
      title: '过渡态 1：水进攻氧，O–O 键形成', ts: true, ep: 0.15, pos: F[1], q: { Ru: 'δ+', O1: 'δ−', O2: 'δ+', Oa: 'δ+', Ce: '4+' }, arrows: ['n', 'r', 'h', 'k'], orbs: ['at'], bonds: { 'Ru-O1': 1.5, 'O1-O2': 0.5, 'O2-Ht': 0.5, 'Oa-Ht': 0.5 }, lp: { pi: 0.3, w: 0.5, a: 0.5, v2: 0.5 },
      text: '进攻的水一边成键，一边变得很酸，它的一个 H⁺ 由旁边的另一个水接走。两件事一起发生，避免生成带很多正电荷的中间体。', orb: '电子流进 π*，并落到 Ru 上：Ru 从 +5 降到 +3。',
    },
    {
      title: 'Ru(III)–OOH', ep: 0.3, pos: F[2], q: { Ru: '3+', O1: '−', Oa: '+', Ce: '4+' }, metals: { Ru: ru3 }, bonds: { 'Ru-O1': 1, 'O1-O2': 1, 'O2-Ht': 0, 'Oa-Ht': 1 }, lp: { pi: 0, w: 0, a: 0, v2: 1 }, lpSpec: { v1: { tet: ['O1', 'Hs'], k: 0 } },
      text: '最难的一步完成了：O–O 单键已经形成。每个 O 都从 −2 价升到 −1 价，两个电子交给了 Ru。',
    },
    {
      title: '第三个水和 Ce⁴⁺ 靠近', ep: 0.42, pos: F[3], q: { Ru: '3+', O1: '−', Oa: '+', Ce: '4+' }, metals: { Ru: ru3 }, lp: { d: 1 }, arrows: ['e', 'h2', 'k2'], orbs: ['pt'],
      text: 'OOH 要变成 O₂，还得再失去电子。Ce⁴⁺ 是强的单电子氧化剂，它从 Ru 上拿一个电子；OOH 上的 H⁺ 交给水。', orb: '水的孤对电子与 O–H 的 σ* 在 H 上同相重叠。',
    },
    {
      title: '过渡态 2：失去一个电子和一个 H⁺', ts: true, ep: 0.54, pos: F[4], q: { Ru: 'δ+', O1: '−', O2: 'δ−', Oa: '+', Ob: 'δ+', Ce: 'δ+' }, arrows: ['e', 'h2', 'k2'], orbs: ['pt'], bonds: { 'O2-Hs': 0.5, 'Ob-Hs': 0.5 }, lp: { d: 0.5, d1: 0.5, f: 0.5, b: 0.5, v3: 0.5 },
      text: '电子和质子去了不同的地方。一起失去它们，就不会生成电荷特别高的物种，这叫质子耦合电子转移。', orb: 'O–H 的一对电子留给 O。',
    },
    {
      title: 'Ru(IV)–OO：端基配位的过氧根', ep: 0.68, pos: F[5], q: { Ru: '4+', O1: '−', O2: '−', Oa: '+', Ob: '+', Ce: '3+' }, metals: { Ru: ru4 }, radicals: ['Ru', 'Ce'], arrows: ['l1', 'l2', 'c'], orbs: ['rel'], bonds: { 'O2-Hs': 0, 'Ob-Hs': 1 }, lp: { d: 0, d1: 1, f: 1, b: 0, v3: 1 }, lpSpec: tail3,
      text: 'Ru(IV) 是 d⁴，t₂g 上有两个自旋平行的未成对电子。O₂²⁻ 要变成 O₂，还要把两个电子交给 Ru。',
      orb: '过氧根的满 π* 轨道与 Ru 只填了一半的 d 轨道重叠，电子经过这里回到 Ru。',
    },
    {
      title: '过渡态 3：O₂ 离开，水进来', ts: true, ep: 0.84, pos: F[6], q: { Ru: 'δ+', O1: 'δ−', O2: 'δ−', Oa: '+', Ob: '+', Ce: '3+' }, arrows: ['l1', 'l2', 'c'], bonds: { 'Ru-O1': 0.5, 'Ru-Oc': 0.4 }, lp: { d1: 0.5, v3: 0.5, s1: 0.5, s2: 0.5, c: 0.6 },
      text: '过氧根交给 Ru 的两个电子，自旋必须与 Ru 上原有的两个电子相反，才能配对。留在 O₂ 上的两个电子于是自旋平行，正好是 O₂ 的三重态基态。整个过程总自旋不变，没有自旋禁阻。',
    },
    {
      title: '产物：O₂ 与 Ru(II)–OH₂', ep: 1, pos: F[7], q: { Ru: '2+', Oa: '+', Ob: '+', Ce: '3+' }, metals: { Ru: ru2 }, radicals: ['O1', 'O2', 'Ce'], exceptions: { O1: 'radical', O2: 'radical' }, bonds: { 'Ru-O1': 0, 'Ru-Oc': 1 }, lp: { d1: 0, v3: 0, s1: 1, s2: 1, c: 0 }, lpSpec: { p1: { away: 'O2', ang: 70.5, az: 0, hint: Z }, p2: { away: 'O2', ang: 70.5, az: 120, hint: Z }, s1: { away: 'O2', ang: 70.5, az: 240, hint: Z } },
      text: 'Ru 回到 +2 价，18 电子，又带上一个水，可以开始下一轮氧化。O₂ 画成 •O–O•，是为了标出它的两个未成对电子；它的实际键级是 2。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.54, type: 'R', label: 'Ru(V)=O' }, { id: 'TS1', x: 0.15, E: 0.86, type: 'TS', label: 'O–O 成键‡' }, { id: 'I1', x: 0.36, E: 0.44, type: 'I', label: 'Ru(III)–OOH' }, { id: 'TS2', x: 0.54, E: 0.6, type: 'TS', label: '失去 e⁻、H⁺‡' }, { id: 'I2', x: 0.68, E: 0.32, type: 'I', label: 'Ru(IV)–OO' }, { id: 'TS3', x: 0.84, E: 0.66, type: 'TS', label: '放出 O₂‡' }, { id: 'P', x: 1, E: 0.12, type: 'P', label: 'Ru(II)–OH₂ + O₂' },
    ],
  },
  factors: [
    {
      id: 'way', label: 'O–O 键怎样形成',
      options: [
        { label: '水进攻 Ru=O（单核）', text: '一个 Ru 就够了。对 [Ru(tpy)(bpm)(OH₂)]²⁺ 的研究用混合和停流光谱看到了三种含过氧的中间体，支持这条路径。' },
        { label: '两个 Ru–O 偶联（双核）', text: '另一种方式：两个带自由基性质的 Ru–O 面对面，各出一个电子，形成 Ru–O–O–Ru。它不需要水来进攻，但要求两个配合物能靠近，速率与催化剂浓度的平方有关。[Ru(bda)(isoq)₂] 通常被认为走这条路（待核实），它的速率达到每秒 300 次以上，接近光系统 II。' },
      ],
    },
    {
      id: 'ox', label: '氧化态',
      options: [
        { label: 'Ru(V)=O', text: 'Ru 很缺电子，把 O 变成亲电的，水才能进攻。' },
        { label: 'Ru(IV)=O', dE: { TS1: 0.12, I1: 0.24 }, text: 'Ru(IV) 拉电子的能力不够，水进攻后要变成 Ru(II)–OOH，很不利。所以必须再氧化一次。' },
      ],
    },
    {
      id: 'b', label: '接走 H⁺ 的碱',
      options: [
        { label: '水', text: '水是弱碱，在酸性溶液中只能靠它。' },
        { label: '更强的碱（例如磷酸氢根）', dE: { TS1: -0.12 }, text: '碱越强，进攻的水失去 H⁺ 越容易，O–O 成键的能垒越低。光系统 II 也在活性中心附近安排了接受质子的基团。' },
      ],
    },
    {
      id: 's', label: 'O₂ 的自旋',
      options: [
        { label: 'Ru(IV) 有两个未成对电子（三重态）', text: '总自旋守恒，可以直接放出三重态 O₂。图中按这种情形画。' },
        { label: 'Ru(IV) 的电子全部成对（单重态）', dE: { I2: -0.04, TS3: 0.06 }, text: '如果过氧根用两个 O 侧着配位，电子可能全部成对。这时要在途中改变自旋，才能放出三重态 O₂。Ru 是重原子，自旋–轨道耦合强，这种改变并不难。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：O–O 键是由水进攻形成，还是由两个 Ru–O 偶联形成，取决于配体和条件。所引论文只读到摘要（待核实）。',
    'Ru(IV)–OO 是端基还是侧基配位、有几个未成对电子，计算结果并不完全确定；图中取端基、三重态（待核实）。它也可能先再失去一个电子，再放出 O₂。',
    '哪一步最慢与酸度和配体有关。图中把 O–O 成键画得最高，O₂ 的释放也不快。',
    'Ce⁴⁺ 只表示一个单电子氧化剂，它与配合物的距离和位置是示意。Ru 上的黑点只画出参加电子转移的那个电子。',
    '氧化态按离子法计算，Ru=O 中的 O 记作 O²⁻；实际电荷远没有这么大。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
