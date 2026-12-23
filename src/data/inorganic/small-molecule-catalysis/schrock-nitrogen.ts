import type { AtomDef, BondDef, CycleDef, Keyframe, LinkDef, LpDef, MetalState, ProfilePoint, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, coneDir, tet3, vadd, vdot, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { d4, protonOrbs, type Pos } from '../helpers.ts';

/*
 * Reduction of N2 at one Mo centre (Schrock's [(HIPTN)3N]Mo). Only closed pieces of the cycle are drawn; the rest is told by the cycle diagram.
 *   default:         [Mo–N2]− + 2 pyH+ → [Mo≡N–NH2]+ + 2 py           (distal N takes both protons)
 *   variant 'cleave': Mo=N–NH2 + pyH+ + CrCp2 → Mo≡N + NH3 + py + CrCp2+ (N–N bond breaks)
 *   variant 'alt':    [Mo–N2]− + 2 pyH+ → [Mo(HN=NH)]+ + 2 py          (second proton on the other N, alternating path)
 * Ligand cut down to NH3 (axial) + 3 NH2−; 2,6-lutidinium to pyridinium; CrCp*2 to CrCp2.
 * Mo at the origin, axial amine on −y, N2 on +y; N1 = Nα, N2 = Nβ; the acids come in the xy plane.
 * Bookkeeping: Mo–Nα is covalent (it ends as Mo≡N), amides and amine are dative.
 * Lengths (Å): Mo–N(amide) 1.99, Mo–N(amine) 2.2, Mo–Nα 1.93 (N2−), 1.80 (NNH), 1.74 (NNH2), 1.66 (nitride); N–N 1.15, 1.22, 1.30, 1.42.
 */
const O: Vec3 = [0, 0, 0];
const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const MY: Vec3 = [0, -1, 0];
const xy = (t: number): Vec3 => [Math.cos(t * D2R), Math.sin(t * D2R), 0];
const K3 = [1, 2, 3];
/** the ligand: amides at angle th from +y */
const lig = (th: number): Pos => {
  const X0: Vec3 = [0, -2.2, 0];
  const p: Pos = { Mo: O, Lx: X0, ...Object.fromEntries(tet3(MY, [-1, 0, 0]).map((d, i) => ['Lx' + 'abc'[i], vfrom(X0, d, 1.02)])) };
  for (const k of K3) {
    const d = coneDir(Y, X, th, 120 * (k - 1));
    const w = vnorm(vsub(Y, vmul(d, vdot(Y, d))));
    const N = vfrom(O, d, 1.99);
    p[`L${k}`] = N;
    p[`L${k}a`] = vfrom(N, vadd(vmul(d, 0.5), vmul(w, 0.866)), 1.01);
    p[`L${k}b`] = vfrom(N, vadd(vmul(d, 0.5), vmul(w, -0.866)), 1.01);
  }
  return p;
};
/** pyridine ring n in the xy plane: N at c, the ring on the side −d (d = direction of N–H); H at h (default on N) */
const py = (n: string, c: Vec3, a: number, h?: Vec3 | number): Pos => {
  const d = xy(a);
  const m = vfrom(c, d, -1.38);
  const p: Pos = { [`Q${n}`]: c };
  [60, 120, 180, 240, 300].forEach((t, i) => {
    p[`${n}c${i + 1}`] = vfrom(m, xy(a + t), 1.39);
    p[`${n}h${i + 1}`] = vfrom(m, xy(a + t), 2.47);
  });
  p[`H${n}`] = Array.isArray(h) ? h : vfrom(c, d, h ?? 1.02);
  return p;
};
/** base n next to the point p it has just served: N at distance r along direction a from p */
const by = (n: string, p: Vec3, a: number, r: number, h?: Vec3 | number): Pos => py(n, vfrom(p, xy(a), r), a + 180, h);
const nn = (m: number, r: number): Pos => ({ N1: [0, m, 0], N2: [0, m + r, 0] });
const nb = (m: number, r: number): Vec3 => [0, m + r, 0];

/* default: both protons to Nβ */
const b0 = nb(1.93, 1.15), b1 = nb(1.86, 1.19), b2 = nb(1.8, 1.22), b3 = nb(1.77, 1.26), b4 = nb(1.74, 1.3);
const HA = 32, HB = 148;
const start: Pos = { ...lig(99), ...nn(1.93, 1.15), ...by('a', b0, HA, 3.3), ...by('b', [0, 3.4, 0], 152, 5.3) };
const ts1: Pos = { ...lig(99), ...nn(1.86, 1.19), ...by('a', b1, HA, 2.58, vfrom(b1, xy(HA), 1.3)), ...by('b', [0, 3.4, 0], 152, 5.1) };
const F: Pos[] = [
  start, ts1,
  { ...lig(100), ...nn(1.8, 1.22), ...by('a', b2, HA, 4.0, vfrom(b2, xy(HA), 1.03)), ...by('b', b2, HB, 3.35) },
  { ...lig(100), ...nn(1.77, 1.26), ...by('a', b3, HA, 4.2, vfrom(b3, xy(HA), 1.02)), ...by('b', b3, HB, 2.58, vfrom(b3, xy(HB), 1.3)) },
  { ...lig(101), ...nn(1.74, 1.3), ...by('a', b4, HA, 4.4, vfrom(b4, xy(HA), 1.02)), ...by('b', b4, HB, 4.2, vfrom(b4, xy(HB), 1.02)) },
];
/* alternating: the second proton goes to Nα, Mo–N–N bends */
const ALT = (m: number, r: number, t: number, hb: number, far: number, b: Pos, base: number): Pos => {
  const N1: Vec3 = [0, m, 0];
  const N2 = vfrom(N1, xy(t), r);
  const Ha = vfrom(N2, xy(hb), 1.03);
  return { ...lig(100), N1, N2, ...by('a', Ha, base, far, Ha), ...b };
};
const n1a: Vec3 = [0, 1.95, 0], n1b: Vec3 = [0, 2.08, 0];
const A: Pos[] = [
  { ...start, ...by('b', [0, 2.4, 0], 160, 5.4) }, { ...ts1, ...by('b', [0, 2.4, 0], 160, 5.2) },
  { ...lig(100), ...nn(1.8, 1.22), ...by('a', b2, HA, 4.0, vfrom(b2, xy(HA), 1.03)), ...by('b', [0, 1.8, 0], 157, 3.7) },
  ALT(1.95, 1.23, 65, 5, 2.8, by('b', n1a, 155, 2.6, vfrom(n1a, xy(155), 1.31)), 15),
  ALT(2.08, 1.24, 42, -22, 2.9, by('b', n1b, 160, 4.1, vfrom(n1b, xy(160), 1.03)), 5),
];
/* N–N cleavage: Hc, Hd already on Nβ, Ha comes from the acid, the electron from CrCp2 on the left */
const N5 = [1, 2, 3, 4, 5];
const CR: Vec3 = [-6.3, 2.0, 0];
const cr = (r: number): Pos => {
  const p: Pos = { Cr: CR };
  for (const [c, h, s] of [['P', 'U', 1], ['R', 'V', -1]] as const)
    for (const k of N5) {
      const u: Vec3 = [Math.cos((72 * k + 18) * D2R), 0, Math.sin((72 * k + 18) * D2R)];
      const m: Vec3 = [CR[0], CR[1] + s * r, 0];
      p[c + k] = vfrom(m, u, 1.21);
      p[h + k] = vfrom(m, u, 2.29);
    }
  return p;
};
/** NH3-like group: Nβ at c, away from Nα along +y; new H on the right in the plane */
const nh = (c: Vec3, ha?: number): Pos => {
  const [a, b, d] = tet3(Y, X);
  return { N2: c, Hc: vfrom(c, b, 1.02), Hd: vfrom(c, d, 1.02), ...(ha ? { Ha: vfrom(c, a, ha) } : {}) };
};
const HD = 19.5;
const clv = (m: number, r: number, ha: number, d: number, c: number): Pos => {
  const b = nb(m, r);
  const H = vfrom(b, xy(HD), ha);
  return { ...lig(100), N1: [0, m, 0], ...by('a', b, HD, d, H), ...nh(b), Ha: H, ...cr(c) };
};
const C: Pos[] = [clv(1.79, 1.36, 2.3, 3.32, 1.8), clv(1.79, 1.4, 1.3, 2.58, 1.8), clv(1.77, 1.44, 1.03, 3.6, 1.8), clv(1.7, 1.9, 1.02, 4.0, 1.81), clv(1.66, 3.2, 1.02, 3.6, 1.82)];
C[4] = { ...C[4], ...by('a', [2.2, 3.6, 0], 12, 2.6, C[4].Ha) };

/* ---------- atoms, bonds, lone pairs ---------- */
const LN = ['L1', 'L2', 'L3'];
const base: AtomDef[] = [
  { id: 'Mo', el: 'Mo' }, { id: 'N1', el: 'N', lab: 'Nα' }, { id: 'N2', el: 'N', lab: 'Nβ' }, { id: 'Lx', el: 'N' }, ...['a', 'b', 'c'].map((h) => ({ id: 'Lx' + h, el: 'H' })), ...LN.flatMap((n) => [{ id: n, el: 'N' }, { id: n + 'a', el: 'H' }, { id: n + 'b', el: 'H' }]),
];
const ring = (n: string): AtomDef[] => [{ id: `Q${n}`, el: 'N', lab: 'N(py)' }, { id: `H${n}`, el: 'H' }, ...N5.flatMap((k) => [{ id: `${n}c${k}`, el: 'C' }, { id: `${n}h${k}`, el: 'H' }])];
const baseB: BondDef[] = [
  { a: 'Mo', b: 'Lx', o: 1, dative: 'Lx' }, ...['a', 'b', 'c'].map((h) => ({ a: 'Lx', b: 'Lx' + h, o: 1 })), ...LN.flatMap((n) => [{ a: 'Mo', b: n, o: 1, dative: n }, { a: n, b: n + 'a', o: 1 }, { a: n, b: n + 'b', o: 1 }]),
];
const ringB = (n: string): BondDef[] => {
  const c = [`Q${n}`, ...N5.map((k) => `${n}c${k}`)];
  return [{ a: `Q${n}`, b: `H${n}`, o: 1 }, ...c.map((a, i) => ({ a, b: c[(i + 1) % 6], o: i % 2 ? 1 : 2, ref: `@r${n}` })), ...N5.map((k) => ({ a: `${n}c${k}`, b: `${n}h${k}`, o: 1 }))];
};
const ringC = (n: string) => ({ [`r${n}`]: [`Q${n}`, ...N5.map((k) => `${n}c${k}`)] });
const amLp: LpDef[] = LN.map((n) => ({ id: `p${n}`, atom: n, perp: [n + 'a', n + 'b'] }) as LpDef);
const qLp = (n: string): LpDef => ({ id: `q${n}`, atom: `Q${n}`, toward: `H${n}`, on: 0 });
const spect = ['Lx', 'Lxa', 'Lxb', 'Lxc', ...LN.flatMap((n) => [n, n + 'a', n + 'b'])];
const ringS = (n: string) => N5.flatMap((k) => [`${n}c${k}`, `${n}h${k}`]);
const am = { L1: '−', L2: '−', L3: '−' };

const BIG = '配体的三个大芳基把 Mo 围成一个口袋，只容得下 N₂ 这样的小分子；酰胺 N 上另一对电子的 π 给予没有计入';
const mo2: MetalState = { ox: 2, d: 4, ve: 14, unpaired: 0, spin: 'low', why: BIG };
const mo4: MetalState = { ox: 4, d: 2, ve: 14, unpaired: 0, why: BIG };
const mo6: MetalState = { ox: 6, d: 0, ve: 14, unpaired: 0, why: BIG };
const mo4z: MetalState = { ox: 4, d: 2, ve: 12, unpaired: 0, why: BIG };
const mo5: MetalState = { ox: 5, d: 1, ve: 13, unpaired: 1, why: BIG };

/* ---------- orbitals ---------- */
const dx = (s: 1 | -1) => d4('Mo', xy(45), xy(135), s, 1.35, 0.68);
const pp = (at: string, s: 1 | -1, len = 1.0, w = 0.7) => [{ at, dir: X, len, w, ph: s }, { at, dir: vmul(X, -1), len, w, ph: -s as 1 | -1 }];
const back: Reaction['orbitals'][number] = { id: 'back', nodes: [{ between: ['N1', 'N2'], r: 0.65 }], lobes: [...dx(1), ...pp('N1', 1, 0.9, 0.62), ...pp('N2', -1, 1.1, 0.75)] };
const acid = (id: string, n: string, at: string): Reaction['orbitals'][number] => ({ id, nodes: [{ between: [`Q${n}`, `H${n}`], r: 0.5 }], lobes: protonOrbs(`Q${n}`, `H${n}`, at, 0.9) });

/* ---------- the two paths that start from [Mo–N2]− ---------- */
const lpsD: LpDef[] = [...amLp, qLp('a'), qLp('b'), { id: 'n2', atom: 'N2', away: 'N1' }, { id: 'd1', atom: 'Mo', dir: xy(20) }, { id: 'd2', atom: 'Mo', dir: xy(160) }];
const q0 = { ...am, Mo: '+', N1: '+', Qa: '+', Qb: '+' };
const q1 = { ...am, Mo: '2+', N1: '+', Qb: '+' };
const bonds2: BondDef[] = [...baseB, { a: 'Mo', b: 'N1', o: 1 }, { a: 'N1', b: 'N2', o: 3 }, { a: 'N2', b: 'Ha', o: 0 }, { a: 'N2', b: 'Hb', o: 0 }, { a: 'N1', b: 'Hb', o: 0 }, ...ringB('a'), ...ringB('b')];
const arr2: Reaction['arrows'] = [
  { id: 'm1', from: { lp: 'd1' }, to: { bond: ['Mo', 'N1'] }, side: X }, { id: 'h1', from: { bond: ['N1', 'N2'] }, to: { atom: 'Ha' }, side: Y }, { id: 'x1', from: { bond: ['Qa', 'Ha'] }, to: { atom: 'Qa' }, side: Y },
  { id: 'm2', from: { lp: 'd2' }, to: { bond: ['Mo', 'N1'] }, side: [-1, 0, 0] }, { id: 'h2', from: { bond: ['N1', 'N2'] }, to: { atom: 'Hb' }, side: Y }, { id: 'x2', from: { bond: ['Qb', 'Hb'] }, to: { atom: 'Qb' }, side: Y },
  { id: 'h3', from: { bond: ['Mo', 'N1'] }, to: { atom: 'Hb' }, side: MY },
];
const first = (P: Pos[]): Keyframe[] => [
  {
    title: '起点：[Mo–N₂]⁻ 与两个酸', ep: 0, pos: P[0], q: q0, metals: { Mo: mo2 }, arrows: ['m1', 'h1', 'x1'], orbs: ['back'],
    text: 'Mo(III)–N₂ 先从还原剂 Cr(Cp*)₂ 得到一个电子，成为图中的负离子。N₂ 用一端与 Mo 结合，直直地伸向外面。质子来自二甲基吡啶鎓，图中画成吡啶鎓。',
    orb: 'Mo 的满 d 轨道与 N₂ 的 π* 同相重叠，把电子推给 N₂。π* 在外端 Nβ 上的瓣伸在外面，所以 H⁺ 去 Nβ。',
  },
  { title: '过渡态 1：H⁺ 到 Nβ', ts: true, ep: 0.26, pos: P[1], q: { ...am, Mo: 'δ+', N1: 'δ+', Qa: 'δ+', Qb: '+' }, arrows: ['m1', 'h1', 'x1'], orbs: ['ac1'], bonds: { 'Qa-Ha': 0.5, 'N2-Ha': 0.5, 'N1-N2': 2.5, 'Mo-N1': 1.5 }, lp: { qa: 0.5, d1: 0.5 }, text: 'Mo 把一对 d 电子推给 N₂，N≡N 的一对 π 电子与 H⁺ 成键。', orb: 'Nβ 上的电子对与酸的 N–H σ* 同相重叠。' },
];
const pD = (e: number[], l: string[]): ProfilePoint[] => ([['R', 0, 'R'], ['TS1', 0.26, 'TS'], ['I1', 0.5, 'I'], ['TS2', 0.76, 'TS'], ['P', 1, 'P']] as const).map(([id, x, type], i) => ({ id, x, type, E: e[i], label: l[i] }));

/* the cycle: the node reached at the end of the drawn part comes first (the diagram marks the first node when the animation ends) */
const N = {
  n2: { id: 'n2', label: 'Mo–N₂', ox: 'Mo(III)' }, n2m: { id: 'n2m', label: '[Mo–N₂]⁻', ox: 'Mo(II)' }, nnh: { id: 'nnh', label: 'Mo–N=NH', ox: 'Mo(IV)' }, nnh2p: { id: 'nnh2p', label: '[MoNNH₂]⁺', ox: 'Mo(VI)' }, nnh2: { id: 'nnh2', label: 'Mo=N–NH₂', ox: 'Mo(V)' },
  nit: { id: 'nit', label: 'Mo≡N', ox: 'Mo(VI)' }, nh2: { id: 'nh2', label: 'Mo–NH₂', ox: 'Mo(IV)' }, nh3: { id: 'nh3', label: 'Mo–NH₃', ox: 'Mo(III)' },
  dia: { id: 'dia', label: '[Mo(HN=NH)]⁺', ox: 'Mo(IV)' }, hz: { id: 'hz', label: 'Mo–NH–NH₂', ox: 'Mo(IV)' }, hh: { id: 'hh', label: 'Mo–NH₂NH₂', ox: 'Mo(III)' },
};
const at = (n: { id: string; label: string; ox: string }, ep: number) => ({ ...n, ep });
const cycD: CycleDef = {
  title: '远端路径',
  nodes: [at(N.nnh2p, 1), at(N.nit, 1), at(N.nh2, 1), at(N.nh3, 1), at(N.n2, 0), at(N.n2m, 0), at(N.nnh, 0.5)],
  steps: ['+H⁺ +2e⁻，−NH₃', '+2H⁺ +2e⁻', '+H⁺ +e⁻', '+N₂，−NH₃', '+e⁻', '+H⁺', '+H⁺'],
};
const cycC: CycleDef = {
  title: '远端路径',
  nodes: [at(N.nit, 1), at(N.nh2, 1), at(N.nh3, 1), at(N.n2, 0), at(N.nnh, 0), at(N.nnh2p, 0), at(N.nnh2, 0)],
  steps: ['+2H⁺ +2e⁻', '+H⁺ +e⁻', '+N₂，−NH₃', '+H⁺ +e⁻', '+H⁺', '+e⁻', '+H⁺ +e⁻，−NH₃'],
};
const cycA: CycleDef = {
  title: '交替路径',
  nodes: [at(N.dia, 1), at(N.hz, 1), at(N.hh, 1), at(N.nh3, 1), at(N.n2, 0), at(N.n2m, 0), at(N.nnh, 0.5)],
  steps: ['+H⁺ +e⁻', '+H⁺ +e⁻', '+2H⁺ +2e⁻，−NH₃', '+N₂，−NH₃', '+e⁻', '+H⁺', '+H⁺'],
};

const alt: Partial<ReactionBody> = {
  equation: '[Mo–N₂]⁻ + 2 pyH⁺ → [Mo(HN=NH)]⁺ + 2 py（交替路径的前两步）',
  cycle: cycA,
  orbitals: [back, acid('ac1', 'a', 'N2'), acid('ac3', 'b', 'N1')],
  profile: { points: pD([0.5, 0.64, 0.4, 0.8, 0.46], ['[Mo–N₂]⁻', 'H⁺ 到 Nβ‡', 'Mo–N=NH', 'H⁺ 到 Nα‡', 'Mo(HN=NH)⁺']) },
  keyframes: [
    ...first(A),
    {
      title: 'Mo–N=NH：第二个 H⁺ 从侧面来', ep: 0.5, pos: A[2], q: q1, metals: { Mo: mo4 }, arrows: ['h3', 'x2'], orbs: ['ac3'], bonds: { 'Qa-Ha': 0, 'N2-Ha': 1, 'N1-N2': 2, 'Mo-N1': 2 }, lp: { qa: 1, d1: 0 }, lpSpec: { n2: { opp: ['N1', 'Ha'] } },
      text: '前半段与远端路径相同。这次第二个 H⁺ 不去 Nβ，而去靠近 Mo 的 Nα。Nα 被大配体挡住，不容易接近。', orb: 'Mo–Nα 的 π 电子与酸的 N–H σ* 同相重叠。',
    },
    { title: '过渡态 2：H⁺ 到 Nα', ts: true, ep: 0.76, pos: A[3], q: { ...am, Mo: 'δ+', N1: 'δ+', Qb: 'δ+' }, arrows: ['h3', 'x2'], orbs: ['ac3'], bonds: { 'Qb-Hb': 0.5, 'N1-Hb': 0.5, 'Mo-N1': 1.5 }, lp: { qb: 0.5 }, text: 'Mo–N–N 从直线变弯，Mo–N 的 π 键被拆掉。', orb: 'Mo–N 的 π 电子变成 N–H 键。' },
    {
      title: '[Mo(HN=NH)]⁺：二氮烯配合物', ep: 1, pos: A[4], q: { ...am, Mo: '3+', N1: '+' }, metals: { Mo: mo4z }, bonds: { 'Qb-Hb': 0, 'N1-Hb': 1, 'Mo-N1': 1 }, lp: { qb: 1 },
      text: '两个 N 各带一个 H。接着两个 N 轮流加 H，经过 N₂H₄ 配合物，到最后才断开 N–N，所以两个 NH₃ 都在循环的末尾放出。固氮酶可能走类似的路。但在这个 Mo 体系中没有检出肼，所以一般认为它走远端路径。',
    },
  ],
};

/* ---------- N–N cleavage ---------- */
const CP: LinkDef[] = [{ id: 'cp1', kind: 'eta', metal: 'Cr', atoms: N5.map((k) => `P${k}`), pairs: 3 }, { id: 'cp2', kind: 'eta', metal: 'Cr', atoms: N5.map((k) => `R${k}`), pairs: 3 }];
const cr2: MetalState = { ox: 2, d: 4, ve: 16, unpaired: 2, spin: 'low', why: '二茂铬缺两个电子才到 18，有两个未成对电子；它容易再失去一个电子，是单电子还原剂' };
const cr3: MetalState = { ox: 3, d: 3, ve: 15, unpaired: 3, why: '失去一个电子后，三个 d 电子分占三个轨道' };
const qc = { ...am, '@cp1': '−', '@cp2': '−' };
const cleave: Partial<ReactionBody> = {
  equation: 'Mo=N–NH₂ + pyH⁺ + Cr(Cp)₂ → Mo≡N + NH₃ + py + [Cr(Cp)₂]⁺（断开 N–N 的一步）',
  netCharge: 1,
  view: { target: [-0.6, 2.2, 0], dir: [0.1, 0.2, 0.97], dist: 24 },
  atoms: [...base, { id: 'Hc', el: 'H' }, { id: 'Hd', el: 'H' }, ...ring('a'), { id: 'Cr', el: 'Cr' }, ...([['P', 'U'], ['R', 'V']] as const).flatMap(([c, h]) => N5.flatMap((k) => [{ id: c + k, el: 'C', lab: '' }, { id: h + k, el: 'H', lab: '' }]))],
  bonds: [
    ...baseB, { a: 'Mo', b: 'N1', o: 2 }, { a: 'N1', b: 'N2', o: 1 }, { a: 'N2', b: 'Hc', o: 1 }, { a: 'N2', b: 'Hd', o: 1 }, { a: 'N2', b: 'Ha', o: 0 }, ...ringB('a'),
    ...([['P', 'U', '@cp1'], ['R', 'V', '@cp2']] as const).flatMap(([c, h, ref]) => N5.flatMap((k) => [{ a: c + k, b: c + ((k % 5) + 1), o: 1.5, ref }, { a: c + k, b: h + k, o: 1 }])),
  ],
  centers: { ...ringC('a'), cp1: N5.map((k) => `P${k}`), cp2: N5.map((k) => `R${k}`) },
  links: CP,
  lps: [
    ...amLp, qLp('a'), { id: 'n1', atom: 'N1', dir: [-1, 0.2, 0] }, { id: 'n2', atom: 'N2', toward: 'Ha' }, { id: 'n3', atom: 'N2', away: 'N1', on: 0 }, { id: 'e', atom: 'Mo', e: 1, dir: xy(28) },
    { id: 'cp', atom: 'Cr', dir: X }, { id: 'c1', atom: 'Cr', e: 1, dir: [-0.5, 0, 0.87] }, { id: 'c2', atom: 'Cr', e: 1, dir: [-0.5, 0, -0.87] }, { id: 'c3', atom: 'Cr', e: 1, dir: X, on: 0 },
  ],
  spectators: [...spect, ...ringS('a'), ...(['P', 'U', 'R', 'V'] as const).flatMap((c) => N5.map((k) => c + k))],
  orbitals: [
    acid('ac1', 'a', 'N2'),
    {
      id: 'sig', nodes: [{ between: ['N1', 'N2'], r: 0.6 }],
      lobes: [...pp('N1', -1, 0.7, 0.5), ...dx(1), { at: 'N1', toward: 'N2', len: 0.8, w: 0.6, ph: 1 }, { at: 'N2', toward: 'N1', len: 0.8, w: 0.6, ph: -1 }, { at: 'N2', away: 'N1', len: 0.9, w: 0.65, ph: 1 }],
    },
  ],
  arrows: [
    { id: 'l', from: { lp: 'n2' }, to: { atom: 'Ha' }, side: Y }, { id: 'x', from: { bond: ['Qa', 'Ha'] }, to: { atom: 'Qa' }, side: Y },
    { id: 'f1', from: { lp: 'cp' }, to: { bond: ['Mo', 'N1'] }, side: Y, half: true }, { id: 'f2', from: { lp: 'e' }, to: { bond: ['Mo', 'N1'] }, side: X, half: true }, { id: 's', from: { bond: ['N1', 'N2'] }, to: { atom: 'N2' }, side: X },
  ],
  cycle: cycC,
  profile: { points: pD([0.6, 0.7, 0.5, 0.66, 0.06], ['Mo=N–NH₂', 'H⁺ 到 Nβ‡', 'Mo=N–NH₃⁺', 'N–N 断开‡', 'Mo≡N + NH₃']) },
  keyframes: [
    {
      title: '起点：Mo=N–NH₂、酸和还原剂', ep: 0, pos: C[0], q: { ...qc, Mo: '3+', Qa: '+', Cr: '2+' }, radicals: ['Mo', 'Cr'], metals: { Mo: mo5, Cr: cr2 }, arrows: ['l', 'x'], orbs: ['ac1'],
      text: '[MoNNH₂]⁺ 先得到一个电子，成为 Mo(V)，d¹。这个电子进入 Mo–N 的 π* 轨道，Mo–N 键变弱，Nβ 上留下一对孤对电子，碱性变强。左边是还原剂，图中画成 Cr(Cp)₂。',
      orb: 'Nβ 的孤对电子与酸的 N–H σ* 同相重叠。',
    },
    { title: '过渡态 1：第三个 H⁺ 到 Nβ', ts: true, ep: 0.26, pos: C[1], q: { ...qc, Mo: '3+', Qa: 'δ+', N2: 'δ+', Cr: '2+' }, arrows: ['l', 'x'], orbs: ['ac1'], bonds: { 'Qa-Ha': 0.5, 'N2-Ha': 0.5 }, lp: { qa: 0.5, n2: 0.5 }, text: '质子从吡啶鎓转到 Nβ。', orb: 'N–H 键的电子对留给吡啶。' },
    {
      title: '[Mo=N–NH₃]⁺：NH₃ 即将离开', ep: 0.5, pos: C[2], q: { ...qc, Mo: '3+', N2: '+', Cr: '2+' }, radicals: ['Mo', 'Cr'], metals: { Mo: mo5, Cr: cr2 }, arrows: ['f1', 'f2', 's'], orbs: ['sig'], bonds: { 'Qa-Ha': 0, 'N2-Ha': 1 }, lp: { qa: 1, n2: 0 },
      text: 'Nβ 上已有三个 H，成了很好的离去基团。只差一个电子：Mo 自己有一个，还原剂再给一个，凑成一对。',
      orb: 'Mo–N 之间的 d 电子可以流进 N–N 的 σ*，把 N–N 键断开。',
    },
    { title: '过渡态 2：得到电子，N–N 断开', ts: true, ep: 0.76, pos: C[3], q: { ...qc, Mo: '3+', N2: 'δ+', Cr: 'δ+' }, arrows: ['f1', 'f2', 's'], orbs: ['sig'], bonds: { 'N1-N2': 0.5, 'Mo-N1': 2.5 }, lp: { cp: 0.5, e: 0.5, c3: 0.5, n3: 0.5 }, text: 'N–N 键的电子对随 NH₃ 离开。两个单电子配对，变成第三根 Mo–N 键。', orb: 'N–N 键变弱，Mo–N 键同时变强。' },
    {
      title: 'Mo≡N 氮化物，放出第一个 NH₃', ep: 1, pos: C[4], q: { ...qc, Mo: '3+', Cr: '3+' }, radicals: ['Cr'], metals: { Mo: mo6, Cr: cr3 }, bonds: { 'N1-N2': 0, 'Mo-N1': 3 }, lp: { cp: 0, e: 0, c3: 1, n3: 1 }, lpSpec: { n1: { away: 'Mo' }, n3: { opp: ['Ha', 'Hc', 'Hd'] } },
      text: 'Mo 到了 +6 价，没有 d 电子。Mo≡N 很稳定，这一步放能最多。以后再加 3 个 H⁺ 和 3 个 e⁻，依次经过 Mo=NH、Mo–NH₂、Mo–NH₃，Mo 从 +6 回到 +3。最后 N₂ 换下 NH₃，一圈完成。',
    },
  ],
};

const rx: Reaction = {
  id: 'schrock-nitrogen',
  module: 'small-molecule-catalysis',
  equation: 'N₂ + 6H⁺ + 6e⁻ → 2NH₃（[Mo] 催化，图中画关键步骤）',
  netCharge: 1,
  view: { target: [0.1, 2.7, 0], dir: [0.08, 0.18, 0.98], dist: 21 },
  atoms: [...base, ...ring('a'), ...ring('b')], bonds: bonds2, lps: lpsD,
  centers: { ...ringC('a'), ...ringC('b') },
  spectators: [...spect, ...ringS('a'), ...ringS('b')],
  simplified: '整个循环要加 6 个 H⁺ 和 6 个 e⁻，中间体很多。三维图只画三段：前两次加 H⁺、断开 N–N、交替路径的对应步骤；其余步骤看循环图。配体 [(HIPTNCH₂CH₂)₃N]³⁻ 画成三个 NH₂⁻ 和一个 NH₃，二甲基吡啶鎓画成吡啶鎓，Cr(Cp*)₂ 画成 Cr(Cp)₂。',
  truncated: { Lx: '三条 CH₂CH₂ 臂，连到三个酰胺 N（图中换成 H）', L1: 'CH₂ 臂和大芳基 HIPT（图中换成 H）', L2: 'CH₂ 臂和大芳基 HIPT（图中换成 H）', L3: 'CH₂ 臂和大芳基 HIPT（图中换成 H）' },
  orbitals: [back, acid('ac1', 'a', 'N2'), acid('ac2', 'b', 'N2')],
  arrows: arr2,
  cycle: cycD,
  keyframes: [
    ...first(F),
    {
      title: 'Mo–N=NH：二氮烯基配合物', ep: 0.5, pos: F[2], q: q1, metals: { Mo: mo4 }, arrows: ['m2', 'h2', 'x2'], orbs: ['ac2'], bonds: { 'Qa-Ha': 0, 'N2-Ha': 1, 'N1-N2': 2, 'Mo-N1': 2 }, lp: { qa: 1, d1: 0 }, lpSpec: { n2: { opp: ['N1', 'Ha'] } },
      text: 'Mo 交出一对 d 电子，从 +2 变成 +4，还剩一对。Mo–N–N 仍是直线，Nβ 处弯折。第二个 H⁺ 再去 Nβ：它在最外面，最容易接近。', orb: 'N=N 的 π 电子主要在 Nβ 上，与第二个酸的 N–H σ* 同相重叠。',
    },
    { title: '过渡态 2：第二个 H⁺ 也到 Nβ', ts: true, ep: 0.76, pos: F[3], q: { ...am, Mo: 'δ+', N1: '+', Qb: 'δ+' }, arrows: ['m2', 'h2', 'x2'], orbs: ['ac2'], bonds: { 'Qb-Hb': 0.5, 'N2-Hb': 0.5, 'N1-N2': 1.5, 'Mo-N1': 2.5 }, lp: { qb: 0.5, d2: 0.5 }, text: 'Mo 再推出最后一对 d 电子，N–N 键级继续下降。', orb: 'N–N 的 π 键变成 N–H 键，Mo–N 之间补上一根 π 键。' },
    {
      title: '[Mo≡N–NH₂]⁺：肼基配合物', ep: 1, pos: F[4], q: { ...am, Mo: '3+', N1: '+' }, metals: { Mo: mo6 }, bonds: { 'Qb-Hb': 0, 'N2-Hb': 1, 'N1-N2': 1, 'Mo-N1': 3 }, lp: { qb: 1, d2: 0 }, lpSpec: { n2: { dir: [0, 0, 1] } },
      text: 'Mo 到了 +6 价，d 电子用完了。N≡N 三键变成 N–N 单键，Mo–N 则从单键变成三键。两个 H 都在外端的 N 上，这就是“远端路径”。接着要由外面的还原剂供给电子，才能断开 N–N。',
    },
  ],
  profile: { points: pD([0.5, 0.64, 0.4, 0.52, 0.2], ['[Mo–N₂]⁻', 'H⁺ 到 Nβ‡', 'Mo–N=NH', 'H⁺ 到 Nβ‡', '[MoNNH₂]⁺']) },
  variantFactor: 'part',
  variants: { cleave, alt },
  factors: [
    {
      id: 'part', label: '看哪一段（两条路径有争议）',
      options: [
        { label: '远端路径：前两次加 H⁺', text: '两个 H⁺ 都加到外端的 Nβ。Mo 用自己的 d 电子把 N≡N 一步步拆开。' },
        { label: '远端路径：断开 N–N', variant: 'cleave', text: '第三个 H⁺ 仍加到 Nβ，再由还原剂供给电子，N–N 断开，放出第一个 NH₃，留下 Mo≡N。' },
        { label: '交替路径：对应的步骤', variant: 'alt', text: '两个 N 轮流加 H⁺，要经过 HN=NH 和 H₂N–NH₂ 配合物，最后才断开 N–N。教材认为，单个金属端基结合的 N₂ 适用远端路径，固氮酶可能走交替路径。' },
      ],
    },
    {
      id: 'acid', label: '酸和还原剂',
      options: [
        { label: '二甲基吡啶鎓，慢慢加入', text: '酸性适中，体积大，在烃类溶剂中溶解度小，与还原剂直接反应的机会少。原始工作中氨的产率（按还原剂计）为 63–65%。' },
        { label: '更弱的酸', dE: { TS1: 0.14 }, text: '第一个 N–H 键难以生成，反应停在 Mo–N₂。' },
        { label: '酸和还原剂一下子全加入', text: 'H⁺ 与还原剂直接生成 H₂，电子被浪费，氨的产率下降。' },
      ],
    },
    {
      id: 'lig', label: '配体的大小',
      options: [
        { label: 'HIPT（很大）', text: '大芳基围成口袋，两个 Mo 不能靠近，中间体可以逐个分离出来。' },
        { label: '较小的芳基', text: '实验中，较小的配体得不到催化。研究者认为 Mo–N=NH 会被碱催化分解。两个 Mo 还可能共用一个 N₂。' },
      ],
    },
    {
      id: 'cmp', label: '与别的断 N₂ 方法比较',
      options: [
        { label: '一个 Mo，分步加 H⁺ 和 e⁻', text: 'N–N 键不是一下子断开，而是一边加 H 一边变弱，常温常压就能进行。' },
        { label: '两个 Mo 直接断开 N₂', jump: 'n2-cleavage', text: '两个 d³ 的 Mo 一次给出 6 个电子，不需要 H⁺，得到 Mo≡N，但不能循环。' },
        { label: '铁表面（合成氨）', jump: 'haber-bosch', text: '用 H₂ 供给 H 和电子，需要高温高压，但可以大规模连续生产。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：远端路径有多个分离出来的中间体支持；计算研究认为，交替路径或两者混合也不能完全排除（待核实）。固氮酶走哪一条仍在讨论。',
    '加电子与加 H⁺ 的先后没有完全弄清：第一步可能先得电子再得 H⁺（图中画法），也可能先得 H⁺；断开 N–N 时，电子转移与断键是分步还是同时，也是示意画法（待核实）。',
    'Mo–N 键后来变成三键，所以从头按普通共价键画，Mo 旁边标的电荷不等于氧化态；氧化态见“金属状态”。酰胺按离子法计为负离子。',
    '[Mo(HN=NH)]⁺ 的自旋状态没有查到可靠数据，图中按没有未成对电子处理（待核实）。它是 d²，也可能有两个未成对电子。',
    'N₂ 换下 NH₃ 的一步对 N₂ 是一级的，说明 N₂ 先靠近，NH₃ 再离开；三维图没有画这一步。',
    '键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
