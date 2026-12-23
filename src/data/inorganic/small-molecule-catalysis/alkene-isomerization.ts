import type { AtomDef, BondDef, CycleDef, LpDef, MetalState, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, coneDir, fill2, tet3, vadd, vcross, vdot, vfrom, vlen, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { d4, type Pos } from '../helpers.ts';

/*
 * CH2=CH–CD2–CH3 → 2-butene; the two D on C3 show where the hydrogen goes.
 *   default (alkyl path), [RhH(CO)(PR3)2]: the alkene binds, Rh–H adds with H going to C1, the chain turns about Rh–C2, D is eliminated from C3
 *   variant 'allyl', Fe(CO)3: C3–D adds to Fe (η3-allyl hydride), the same D goes to C1
 * Rh: P on ±z; H, CO and the reacting carbons in the xy plane. The two four-membered rings are the same shape: X = the carbon that takes/gives H, Y = C2.
 * Fe: the carbon chain above the metal (+y), C1 left, C3 right, C2 behind; the migrating D passes in front (+z).
 * Lengths (Å): Rh–P 2.31, Rh–H 1.58, Rh–CO 1.85, Rh–C 2.10–2.18; Fe–C 2.05, Fe–CO 1.80, Fe–H 1.52; C=C 1.40, C–C 1.50.
 */
const O: Vec3 = [0, 0, 0];
const xy = (t: number, r = 1): Vec3 => [r * Math.cos(t * D2R), r * Math.sin(t * D2R), 0];
/** point in the xy plane at ra from A and rb from B, left of A → B */
function tri(A: Vec3, ra: number, B: Vec3, rb: number): Vec3 {
  const d = vlen(vsub(B, A));
  const u = vnorm(vsub(B, A));
  const x = (d * d + ra * ra - rb * rb) / (2 * d);
  return vadd(vadd(A, vmul(u, x)), vmul([-u[1], u[0], 0], Math.sqrt(Math.max(0, ra * ra - x * x))));
}
const mix = (a: Vec3, b: Vec3, w: number): Vec3 => vnorm(vadd(vmul(a, 1 - w), vmul(b, w)));

/* ---------- alkyl path ---------- */
const metal = (h: Vec3, D: boolean, co: number): Pos => {
  const c = xy(co, 1.86);
  const p = (id: string, s: 1 | -1): Pos => {
    const P: Vec3 = [-0.4, 0, 2.27 * s];
    return { [id]: P, ...Object.fromEntries(tet3([-0.3, 0, s], [-1, 0, 0]).map((d, i) => [id + 'abc'[i], vfrom(P, d, 1.42)])) };
  };
  return { Rh: O, [D ? 'Da' : 'H']: h, C: c, O: vfrom(c, c, 1.15), ...p('P', 1), ...p('Q', -1) };
};
/** substituents on C3: Da, then Db, then C4, always in the same sense about C2–C3; and the CH3 group C4 */
function c3group(c2: Vec3, c3: Vec3, hint: Vec3, roll: number): Pos {
  const [a, b, c] = tet3(vsub(c3, c2), hint, roll);
  return { Da: vfrom(c3, a, 1.1), Db: vfrom(c3, b, 1.1), ...me4(c2, c3, vfrom(c3, c, 1.52)) };
}
const me4 = (c2: Vec3, c3: Vec3, c4: Vec3): Pos => ({ C4: c4, ...Object.fromEntries(tet3(vsub(c4, c3), vsub(c2, c4), 60).map((d, i) => ['M' + 'abc'[i], vfrom(c4, d, 1.09)])) });
const c1group = (c2: Vec3, c1: Vec3, hint: Vec3, roll: number): Pos => {
  const [a, b, c] = tet3(vsub(c1, c2), hint, roll);
  return { H: vfrom(c1, a, 1.1), H1a: vfrom(c1, b, 1.09), H1b: vfrom(c1, c, 1.09) };
};
/** directions of the substituents of X=Y, bent away from the metal by b: [X front, X behind, Y front, Y behind] */
function sub(X: Vec3, Y: Vec3, b: number): Vec3[] {
  const t = vnorm(vsub(X, Y));
  const n: Vec3 = [-t[1], t[0], 0];
  const out = vdot(n, vadd(X, Y)) > 0 ? n : vmul(n, -1);
  const s = (T: Vec3, z: number) => vnorm(vadd(vadd(vmul(T, 0.52), [0, 0, 0.86 * z]), vmul(out, b)));
  const m = vmul(t, -1);
  return [s(t, 1), s(t, -1), s(m, 1), s(m, -1)];
}
/** 1-butene part: X = C1, Y = C2, C3 behind */
function one(X: Vec3, Y: Vec3, b: number, roll = 120): Pos {
  const [a, c, d, e] = sub(X, Y, b);
  const c3 = vfrom(Y, e, 1.51);
  return { C1: X, H1a: vfrom(X, a, 1.09), H1b: vfrom(X, c, 1.09), C2: Y, H2: vfrom(Y, d, 1.09), C3: c3, ...c3group(Y, c3, [1, 0, 0], roll) };
}
/** 2-butene part: X = C3 (C4 behind), Y = C2 (C1 in front) */
function two(X: Vec3, Y: Vec3, b: number, roll = 60): Pos {
  const [a, c, d, e] = sub(X, Y, b);
  const c1 = vfrom(Y, d, 1.51);
  return { C3: X, Db: vfrom(X, a, 1.1), ...me4(Y, X, vfrom(X, c, 1.51)), C2: Y, H2: vfrom(Y, e, 1.09), C1: c1, ...c1group(Y, c1, vsub(O, c1), roll) };
}
/** Rh–C2 alkyl at angle a; psi = turn about Rh–C2 (0: C1 up in the plane, −120: C3 up in the plane) */
function alkyl(a: number, psi: number, r1: number, r3: number): Pos {
  const c2 = xy(a, 2.1);
  const ax = vsub(O, c2);
  const dir = (az: number) => coneDir(ax, xy(a + 90), 109, az);
  const c1 = vfrom(c2, dir(psi), 1.53), c3 = vfrom(c2, dir(psi + 120), 1.53);
  return { C2: c2, C1: c1, H2: vfrom(c2, dir(psi + 240), 1.09), ...c1group(c2, c1, vsub(O, c1), r1), C3: c3, ...c3group(c2, c3, vsub(O, c3), r3) };
}
const at = (m: Vec3, a: number, l: number): [Vec3, Vec3] => [vadd(m, xy(a, l / 2)), vadd(m, xy(a, -l / 2))];
const [x0, y0] = at([4.9, 0.7, 0], 75, 1.34);
const [x1, y1] = at(xy(4, 3.0), 92, 1.35);
const X2 = xy(24, 2.16), Y2 = xy(-14, 2.16);
const Y3 = xy(-4, 2.12);
const X3 = vfrom(Y3, xy(93), 1.43);
const ring = tri(O, 1.68, X3, 1.55);
const [x9, y9] = at(xy(4, 3.2), 92, 1.35);
const [x10, y10] = at([5.0, 0.7, 0], 80, 1.34);
const F: Pos[] = [
  { ...metal(xy(90, 1.58), false, -90), ...one(x0, y0, 0) },
  { ...metal(xy(97, 1.58), false, -98), ...one(x1, y1, 0.04) },
  { ...metal(xy(108, 1.58), false, -112), ...one(X2, Y2, 0.2) },
  { ...metal(ring, false, -120), ...one(X3, Y3, 0.33) },
  { ...metal(O, false, -145), ...alkyl(14, 0, 0, -60) },
  { ...metal(O, false, -160), ...alkyl(10, -60, 30, -30) },
  { ...metal(O, false, -145), ...alkyl(14, -120, 60, 0) },
  { ...metal(ring, true, -120), ...two(X3, Y3, 0.33) },
  { ...metal(xy(108, 1.58), true, -112), ...two(X2, Y2, 0.2) },
  { ...metal(xy(97, 1.58), true, -98), ...two(x9, y9, 0.04) },
  { ...metal(xy(90, 1.58), true, -90), ...two(x10, y10, 0) },
];

const h = (ids: string[]): AtomDef[] => ids.map((id) => ({ id, el: 'H' }));
const chain: AtomDef[] = [
  ...['C1', 'C2', 'C3', 'C4'].map((id) => ({ id, el: 'C', lab: id })), { id: 'Da', el: 'D' }, { id: 'Db', el: 'D' }, ...h(['H1a', 'H1b', 'H2', 'Ma', 'Mb', 'Mc']),
];
const b1 = (a: string, b: string, o = 1): BondDef => ({ a, b, o });
const chainB: BondDef[] = [b1('C1', 'C2', 2), b1('C2', 'C3'), b1('C3', 'C4'), b1('C1', 'H1a'), b1('C1', 'H1b'), b1('C2', 'H2'), b1('C3', 'Da'), b1('C3', 'Db'), ...['Ma', 'Mb', 'Mc'].map((m) => b1('C4', m))];
const sq: MetalState = { ox: 1, d: 8, ve: 16, unpaired: 0, why: '平面四方形 d⁸，16 电子就稳定；垂直于平面的方向还能接一个配体' };
const rh18: MetalState = { ox: 1, d: 8, ve: 18, unpaired: 0 };
const co = { C: '−', O: '+' };
const qH = { ...co, Rh: '+', H: '−' };
const qA = { ...co, Rh: '+', C2: '−' };
const qD = { ...co, Rh: '+', Da: '−' };
const cycle: CycleDef = {
  title: '催化循环（烷基路径）',
  nodes: [
    { id: 'a', label: 'RhH(CO)L₂', ox: 'Rh(I)', e: 16, ep: 0 }, { id: 'b', label: 'RhH(CO)L₂(1-丁烯)', ox: 'Rh(I)', e: 18, ep: 0.2 }, { id: 'c', label: '仲丁基 Rh', ox: 'Rh(I)', e: 16, ep: 0.4 }, { id: 'd', label: 'RhH(CO)L₂(2-丁烯)', ox: 'Rh(I)', e: 18, ep: 0.8 },
  ],
  steps: ['1-丁烯配位', '插入 Rh–H 键', 'β-氢消除', '放出 2-丁烯'],
};

/* ---------- allyl path ---------- */
const E2: Vec3 = vnorm([0, 0.32, -0.95]); // in the allyl plane, from the C1···C3 line towards C2
const UP: Vec3 = vnorm(vcross(E2, [1, 0, 0])); // normal of that plane; sign fixed below
const N: Vec3 = UP[1] > 0 ? UP : vmul(UP, -1);
/** C1, C2, C3; D; w1, w3 = how far C1, C3 are bonded to D (0 planar, 1 tetrahedral) */
function fe(c1: Vec3, c2: Vec3, c3: Vec3, D: Vec3, w1: number, w3: number, cs: [Vec3, Vec3, Vec3]): Pos {
  const ends = (T: Vec3, w: number): [Vec3, Vec3] => {
    const t = vnorm(vsub(c2, T));
    const e = vnorm(vsub(E2, vmul(t, vdot(E2, t))));
    const s = vadd(vmul(t, -0.5), vmul(e, 0.866)), a = vadd(vmul(t, -0.5), vmul(e, -0.866));
    if (!w) return [vnorm(vadd(s, vmul(N, 0.12))), vnorm(vadd(a, vmul(N, 0.4)))];
    const f = [...fill2(T, c2, D)].sort((p, q) => vdot(q, E2) - vdot(p, E2));
    return [mix(s, f[0], w), mix(a, f[1], w)];
  };
  const [s1, a1] = ends(c1, w1), [s3, a3] = ends(c3, w3);
  const h2 = vnorm(vadd(vmul(vadd(vnorm(vsub(c1, c2)), vnorm(vsub(c3, c2))), -1), vmul(N, 0.12)));
  const o: Pos = { Fe: O, C1: c1, C2: c2, C3: c3, Da: D, H1a: vfrom(c1, a1, 1.09), H1b: vfrom(c1, s1, 1.09), Db: vfrom(c3, a3, 1.09), H2: vfrom(c2, h2, 1.09), ...me4(c2, c3, vfrom(c3, s3, 1.51)) };
  cs.forEach((d, i) => { o[`K${i + 1}`] = vfrom(O, d, 1.8); o[`L${i + 1}`] = vfrom(O, d, 2.95); });
  return o;
}
const mir = (v: Vec3): Vec3 => [-v[0], v[1], v[2]];
const CS: [Vec3, Vec3, Vec3] = [[0.75, -0.66, 0.05], [-0.75, -0.66, 0.05], [0, -0.05, -1]];
const CR: [Vec3, Vec3, Vec3] = [[0.86, -0.3, 0.4], [-0.72, -0.68, 0.1], [0.05, -0.15, -1]];
const CP: [Vec3, Vec3, Vec3] = [mir(CR[1]), mir(CR[0]), mir(CR[2])];
const a1: Vec3 = [-1.2, 1.66, 0], a2: Vec3 = [0, 1.92, -0.68], a3: Vec3 = mir(a1);
const r1: Vec3 = [-1.05, 1.8, 0.05], r2: Vec3 = [0.18, 1.95, -0.6], r3: Vec3 = [1.45, 2.55, -0.02];
const t1: Vec3 = [-1.17, 1.7, 0], t2: Vec3 = [0.05, 1.93, -0.66], t3: Vec3 = [1.27, 1.86, 0];
const td: Vec3 = [0.92, 0.93, 1.12];
const FE: Pos[] = [
  fe(r1, r2, r3, vfrom(r3, [0.62, -0.25, 0.75], 1.1), 0, 1, CR),
  fe(r1, r2, [1.42, 2.4, 0], vfrom([1.42, 2.4, 0], [-0.12, -0.6, 0.8], 1.12), 0, 1, CR),
  fe(t1, t2, t3, td, 0, 0.6, CS),
  fe(a1, a2, a3, [0, 0.12, 1.51], 0, 0, CS),
  fe(mir(t3), mir(t2), mir(t1), mir(td), 0.6, 0, CS),
  fe([-1.42, 2.4, 0], mir(r2), mir(r1), vfrom([-1.42, 2.4, 0], [0.12, -0.6, 0.8], 1.12), 1, 0, CP),
  fe(mir(r3), mir(r2), mir(r1), vfrom(mir(r3), [-0.62, -0.25, 0.75], 1.1), 1, 0, CP),
];
const K3 = ['1', '2', '3'];
const fe16: MetalState = { ox: 0, d: 8, ve: 16, unpaired: 0, why: '比稳定的 Fe(CO)₄(烯烃) 少一个 CO，有一个空位，寿命很短' };
const fe2: MetalState = { ox: 2, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const coF = Object.fromEntries(K3.flatMap((k) => [['K' + k, '−'], ['L' + k, '+']]));
const allyl: Partial<ReactionBody> = {
  equation: 'CH₂=CH–CD₂–CH₃ → CH₂D–CH=CD–CH₃（Fe(CO)₃，烯丙基路径）',
  view: { target: [0.2, 1.0, 0], dir: [-0.05, 0.3, 0.95], dist: 11.5 },
  atoms: [{ id: 'Fe', el: 'Fe' }, ...chain, ...K3.flatMap((k) => [{ id: 'K' + k, el: 'C' }, { id: 'L' + k, el: 'O' }])],
  bonds: [
    ...chainB, { a: 'Fe', b: 'Da', o: 0, dative: 'Da' }, b1('C1', 'Da', 0), ...K3.flatMap((k) => [{ a: 'Fe', b: 'K' + k, o: 1, dative: 'K' + k }, { a: 'K' + k, b: 'L' + k, o: 3 }]),
  ],
  centers: { al: ['C1', 'C2', 'C3'] },
  links: [{ id: 'e1', kind: 'eta', metal: 'Fe', atoms: ['C1', 'C2'], pairs: 1 }, { id: 'al', kind: 'eta', metal: 'Fe', atoms: ['C1', 'C2', 'C3'], pairs: 2, on: 0 }, { id: 'e2', kind: 'eta', metal: 'Fe', atoms: ['C2', 'C3'], pairs: 1, on: 0 }],
  lps: [{ id: 'd', atom: 'Fe', dir: [0.45, 0.35, 0.8] }, ...K3.map((k) => ({ id: 'o' + k, atom: 'L' + k, away: 'K' + k }) as LpDef)],
  spectators: K3.flatMap((k) => ['K' + k, 'L' + k]),
  simplified: '活性物种 Fe(CO)₃ 由 Fe₃(CO)₁₂ 受热产生，这一步没有画。图中从烯烃已经配位的 Fe(CO)₃(1-丁烯) 开始，到 Fe(CO)₃(2-丁烯) 为止；之后 2-丁烯被新的 1-丁烯换下来。',
  truncated: undefined,
  cycle: {
    title: '催化循环（烯丙基路径）',
    nodes: [{ id: 'a', label: 'Fe(CO)₃(1-丁烯)', ox: 'Fe(0)', e: 16, ep: 0 }, { id: 'b', label: 'HFe(CO)₃(η³-烯丙基)', ox: 'Fe(II)', e: 18, ep: 0.5 }, { id: 'c', label: 'Fe(CO)₃(2-丁烯)', ox: 'Fe(0)', e: 16, ep: 0.88 }],
    steps: ['C3–H 氧化加成', 'H 到 C1，还原消除', '1-丁烯换下 2-丁烯'],
  },
  orbitals: [
    {
      id: 'ch', nodes: [{ between: ['C3', 'Da'], r: 0.55 }],
      lobes: [
        { at: 'Fe', toward: 'Da', len: 1.25, w: 0.75, ph: 1 }, { at: 'Fe', away: 'Da', len: 0.9, w: 0.6, ph: 1 }, { at: 'Fe', dir: vnorm(vcross(td, [0.3, -0.5, 0.2])), len: 1.0, w: 0.6, ph: -1 }, { at: 'Fe', dir: vnorm(vcross([0.3, -0.5, 0.2], td)), len: 1.0, w: 0.6, ph: -1 },
        { at: 'Da', shape: 's', w: 0.85, ph: 1 }, { at: 'C3', toward: 'Da', len: 0.8, w: 0.6, ph: -1 }, { at: 'C3', away: 'Da', len: 0.95, w: 0.65, ph: 1 },
      ],
    },
    {
      id: 'al', nodes: [{ at: 'C2', normal: [1, 0, 0], r: 0.8 }],
      lobes: [
        { at: 'C1', dir: vmul(N, -1), len: 1.05, w: 0.75, ph: 1 }, { at: 'C1', dir: N, len: 1.0, w: 0.7, ph: -1 }, { at: 'C3', dir: vmul(N, -1), len: 1.05, w: 0.75, ph: -1 }, { at: 'C3', dir: N, len: 1.0, w: 0.7, ph: 1 },
        ...d4('Fe', vnorm([-1, 1, 0.25]), vnorm([1, 1, 0.25]), 1, 1.15, 0.65),
      ],
    },
  ],
  arrows: [
    { id: 'a1', from: { lp: 'd' }, to: { atom: 'Da' }, side: [1, -1, 0] }, { id: 'a2', from: { bond: ['C3', 'Da'] }, to: { bond: ['C2', 'C3'] }, side: [1, 0, 0] },
    { id: 'a3', from: { bond: ['Fe', 'Da'] }, to: { atom: 'C1' }, side: [-1, 0, 0.5] }, { id: 'a4', from: { bond: ['C1', 'C2'] }, to: { atom: 'Fe' }, side: [-1, 0, 0] },
  ],
  keyframes: [
    {
      title: '起点：1-丁烯配位在 Fe(CO)₃ 上', ep: 0, pos: FE[0], q: coF, metals: { Fe: fe16 },
      text: 'Fe(CO)₃ 上没有氢，但有两个空位：一个让 C1=C2 配位，另一个留给 C–H 键。C3 与双键相邻，它的 C–H 键叫烯丙位 C–H，比普通的 C–H 弱。图中 C3 上的两个 H 换成了 D，用来追踪去向。',
    },
    {
      title: 'C3–D 键转向 Fe', ep: 0.12, pos: FE[1], q: coF, metals: { Fe: fe16 }, arrows: ['a1', 'a2'], orbs: ['ch'],
      text: 'C2–C3 单键转动，让一根 C–D 键对准 Fe 的空位。', orb: 'Fe 的满 d 轨道与 C–D 的 σ* 在 D 上同相重叠，电子流进反键轨道，C–D 键变弱。',
    },
    {
      title: '过渡态 1：C–D 键断开', ts: true, ep: 0.28, pos: FE[2], q: { ...coF, Fe: 'δ+', Da: 'δ−', '@al': 'δ−' }, arrows: ['a1', 'a2'], orbs: ['ch'], bonds: { 'C3-Da': 0.5, 'Fe-Da': 0.5, 'C1-C2': 1.75, 'C2-C3': 1.25 }, link: { e1: 0.4, al: 0.5 }, lp: { d: 0.5 },
      text: 'D 转到 Fe 上，C3 同时靠近 Fe。C–D 键的断开由三碳的离域来补偿，所以烯丙位的 C–H 才断得开。', orb: 'C–D 的 σ 电子留在碳上，并入三个碳的 π 体系。',
    },
    {
      title: '中间体：η³-烯丙基氢化物', ep: 0.5, pos: FE[3], q: { ...coF, Fe: '2+', Da: '−', '@al': '−' }, metals: { Fe: fe2 }, arrows: ['a3', 'a4'], orbs: ['al'], bonds: { 'C3-Da': 0, 'Fe-Da': 1, 'C1-C2': 1.5, 'C2-C3': 1.5 }, link: { e1: 0, al: 1 }, lp: { d: 0 },
      text: 'Fe 从 0 价升到 +2 价，18 电子。三个碳都与 Fe 结合，C1 和 C3 的地位相同，D 正好在它们中间。它可以回到 C3，也可以去 C1。只有去 C1 才换了位置。',
      orb: '烯丙基的满轨道在 C1 和 C3 上最大，相位相反，中间的 C2 上为零。它们分别与 Fe 的 d 轨道同相重叠。',
    },
    {
      title: '过渡态 2：D 到 C1 上', ts: true, ep: 0.72, pos: FE[4], q: { ...coF, Fe: 'δ+', Da: 'δ−', '@al': 'δ−' }, arrows: ['a3', 'a4'], bonds: { 'Fe-Da': 0.5, 'C1-Da': 0.5, 'C1-C2': 1.25, 'C2-C3': 1.75 }, link: { al: 0.5, e2: 0.4 }, lp: { d: 0.5 },
      text: '这是还原消除：D 与 C1 成键，一对电子还给 Fe。它与过渡态 1 几乎是镜像。',
    },
    {
      title: '2-丁烯生成', ep: 0.88, pos: FE[5], q: coF, metals: { Fe: fe16 }, bonds: { 'Fe-Da': 0, 'C1-Da': 1, 'C1-C2': 1, 'C2-C3': 2 }, link: { al: 0, e2: 1 }, lp: { d: 1 },
      text: '双键从 C1=C2 移到 C2=C3，Fe 回到 0 价。',
    },
    {
      title: '产物：D 从 C3 移到 C1（1,3-迁移）', ep: 1, pos: FE[6], q: coF, metals: { Fe: fe16 },
      text: 'D 始终没有离开这个分子：它从 C3 出发，经过 Fe，到了 C1。这叫分子内的 1,3-迁移。甲基朝外，所以得到反式 2-丁烯。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.42, type: 'R', label: 'Fe(1-丁烯)' }, { id: 'TS2', x: 0.28, E: 0.78, type: 'TS', label: 'C–H 断裂‡' }, { id: 'I2', x: 0.5, E: 0.5, type: 'I', label: '烯丙基氢化物' }, { id: 'TS3', x: 0.72, E: 0.72, type: 'TS', label: 'H 到 C1‡' }, { id: 'P', x: 1, E: 0.24, type: 'P', label: 'Fe(2-丁烯)' },
    ],
  },
};

const rx: Reaction = {
  id: 'alkene-isomerization',
  module: 'small-molecule-catalysis',
  equation: 'CH₂=CH–CD₂–CH₃ + Rh–H → CH₃–CH=CD–CH₃ + Rh–D（烷基路径；D 只作标记）',
  netCharge: 0,
  view: { target: [1.7, 0.2, 0], dir: [0.42, 0.14, 0.9], dist: 14.5 },
  atoms: [{ id: 'Rh', el: 'Rh' }, { id: 'H', el: 'H' }, ...chain, { id: 'C', el: 'C' }, { id: 'O', el: 'O' }, ...['P', 'Q'].flatMap((p) => [{ id: p, el: 'P' }, ...['a', 'b', 'c'].map((s) => ({ id: p + s, el: 'H', lab: '' }))])],
  bonds: [
    ...chainB, { a: 'Rh', b: 'H', o: 1, dative: 'H' }, { a: 'Rh', b: 'Da', o: 0, dative: 'Da' }, { a: 'Rh', b: 'C2', o: 0, dative: 'C2' }, b1('C1', 'H', 0), { a: 'Rh', b: 'C', o: 1, dative: 'C' }, b1('C', 'O', 3),
    ...['P', 'Q'].flatMap((p) => [{ a: 'Rh', b: p, o: 1, dative: p }, ...['a', 'b', 'c'].map((s) => b1(p, p + s))]),
  ],
  links: [{ id: 'e1', kind: 'eta', metal: 'Rh', atoms: ['C1', 'C2'], pairs: 1, on: 0 }, { id: 'e2', kind: 'eta', metal: 'Rh', atoms: ['C2', 'C3'], pairs: 1, on: 0 }],
  lps: [{ id: 'o', atom: 'O', away: 'C' }],
  spectators: ['C', 'O', ...['P', 'Q'].flatMap((p) => [p, p + 'a', p + 'b', p + 'c'])],
  simplified: 'PPh₃ 画成 PH₃。加入的催化剂 RhH(CO)(PPh₃)₃ 先失去一个 PPh₃，这一步没有画。C3 上的两个 H 换成 D 是为了追踪去向，普通 1-丁烯的反应相同。',
  truncated: { P: '三个苯基', Q: '三个苯基' },
  cycle,
  orbitals: [
    {
      id: 'ins', nodes: [{ between: ['C1', 'C2'], r: 0.7 }],
      lobes: [
        { at: 'Rh', toward: 'H', len: 1.15, w: 0.75, ph: 1 }, { at: 'H', shape: 's', w: 1.0, ph: 1 }, { at: 'C1', dir: xy(172), len: 1.05, w: 0.75, ph: 1 }, { at: 'C1', dir: xy(-8), len: 0.8, w: 0.6, ph: -1 },
        { at: 'C2', dir: xy(176), len: 1.05, w: 0.75, ph: -1 }, { at: 'C2', dir: xy(-4), len: 0.8, w: 0.6, ph: 1 }, { at: 'Rh', dir: xy(-6), len: 1.15, w: 0.75, ph: -1 },
      ],
    },
    {
      id: 'el', nodes: [{ between: ['C3', 'Da'], r: 0.55 }],
      lobes: [
        { at: 'Rh', toward: 'Da', len: 1.15, w: 0.7, ph: 1 }, { at: 'Rh', away: 'Da', len: 1.0, w: 0.65, ph: 1 }, { at: 'Rh', dir: xy(-22), len: 1.1, w: 0.7, ph: -1 }, { at: 'Rh', dir: xy(158), len: 1.0, w: 0.65, ph: -1 },
        { at: 'Da', shape: 's', w: 0.85, ph: 1 }, { at: 'C3', toward: 'Da', len: 0.75, w: 0.6, ph: -1 }, { at: 'C3', away: 'Da', len: 0.9, w: 0.65, ph: 1 },
      ],
    },
  ],
  arrows: [
    { id: 'c', from: { bond: ['C1', 'C2'] }, to: { atom: 'Rh' }, side: [0, 1, 0] }, { id: 'i1', from: { bond: ['Rh', 'H'] }, to: { atom: 'C1' }, side: [0, 1, 0] }, { id: 'i2', from: { bond: ['C1', 'C2'] }, to: { bond: ['Rh', 'C2'] }, side: [0, -1, 0] },
    { id: 'e1', from: { bond: ['C3', 'Da'] }, to: { atom: 'Rh' }, side: [0, 1, 0] }, { id: 'e2', from: { bond: ['Rh', 'C2'] }, to: { bond: ['C2', 'C3'] }, side: [0, -1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：Rh–H 与 1-丁烯', ep: 0, pos: F[0], q: qH, metals: { Rh: sq }, arrows: ['c'],
      text: '这条路径需要一根 M–H 键和一个空位。Rh(I) 是平面四方形，16 电子，还能接一个烯烃。1-丁烯的 C3 上放了两个 D，用来追踪去向。',
    },
    { title: '过渡态 1：烯烃靠近', ts: true, ep: 0.1, pos: F[1], q: qH, arrows: ['c'], link: { e1: 0.4 }, text: 'π 电子开始给 Rh，H 和 CO 向后让。' },
    {
      title: '烯烃配合物', ep: 0.2, pos: F[2], q: qH, metals: { Rh: rh18 }, arrows: ['i1', 'i2'], orbs: ['ins'], link: { e1: 1 },
      text: '18 电子。C=C 与 Rh–H 在同一平面，C1 靠近 H。如果反过来是 C2 靠近 H，会得到正丁基；它的 β-氢消除只能变回 1-丁烯，等于白做。',
      orb: 'Rh–H 的 σ 电子与 C=C 的 π* 在 C1 上同相重叠，π* 的另一端 C2 与 Rh 的 d 轨道同相重叠。',
    },
    {
      title: '过渡态 2：插入，H 到 C1', ts: true, ep: 0.3, pos: F[3], q: { ...co, Rh: '+', H: 'δ−', C2: 'δ−' }, arrows: ['i1', 'i2'], orbs: ['ins'], link: { e1: 0.4 }, bonds: { 'Rh-H': 0.5, 'C1-H': 0.5, 'C1-C2': 1.5, 'Rh-C2': 0.5 },
      text: '平面四元环。Rh 上的 H 加到 C1，Rh 与 C2 成键。', orb: '四个原子首尾相接，每一处重叠都同相。',
    },
    {
      title: '仲丁基铑', ep: 0.4, pos: F[4], q: qA, metals: { Rh: sq }, link: { e1: 0 }, bonds: { 'Rh-H': 0, 'C1-H': 1, 'C1-C2': 1, 'Rh-C2': 1 },
      text: 'C1 变成了 CH₃。C2 两侧的碳上都有 β-氢：C1 上是 H，C3 上是 D。消除 C1 上的 H，就变回 1-丁烯。',
    },
    { title: '碳链绕 Rh–C2 键转动', ep: 0.5, pos: F[5], q: qA, metals: { Rh: sq }, text: '转动几乎没有能垒。C1 离开平面，C3 转进来。' },
    {
      title: 'C3–D 对准 Rh', ep: 0.58, pos: F[6], q: qA, metals: { Rh: sq }, arrows: ['e1', 'e2'], orbs: ['el'],
      text: 'Rh、C2、C3、D 到了同一平面，D 与 Rh 在同一侧（顺式共平面）。C4 朝后、C1 朝前，两个甲基在两侧，这样消除就得到反式 2-丁烯。', orb: 'Rh 的满 d 轨道与 C–D 的 σ* 在 D 上同相重叠，C–D 键变弱。',
    },
    {
      title: '过渡态 3：β-氢消除', ts: true, ep: 0.68, pos: F[7], q: { ...co, Rh: '+', Da: 'δ−', C2: 'δ−' }, arrows: ['e1', 'e2'], orbs: ['el'], link: { e2: 0.4 }, bonds: { 'C3-Da': 0.5, 'Rh-Da': 0.5, 'C2-C3': 1.5, 'Rh-C2': 0.5 },
      text: '正好是插入的逆过程，只是换了一个碳：D 从 C3 回到 Rh，双键在 C2 和 C3 之间形成。', orb: 'd 电子流进 C–D 的 σ*，C–D 键断开。',
    },
    {
      title: '2-丁烯配合物，Rh 上换成了 D', ep: 0.8, pos: F[8], q: qD, metals: { Rh: rh18 }, link: { e2: 1 }, bonds: { 'C3-Da': 0, 'Rh-Da': 1, 'C2-C3': 2, 'Rh-C2': 0 },
      text: '18 电子。标记留在了金属上，没有跟着原来的分子走。',
    },
    { title: '过渡态 4：2-丁烯离开', ts: true, ep: 0.9, pos: F[9], q: qD, link: { e2: 0.4 }, text: '二取代烯烃在 Rh 上更拥挤，结合得较弱，容易离开。' },
    {
      title: '产物：反式 2-丁烯与 Rh–D', ep: 1, pos: F[10], q: qD, metals: { Rh: sq }, link: { e2: 0 },
      text: '催化剂复原，但带着 D。下一个 1-丁烯分子会从 Rh 上得到这个 D，它可以加到 C1，也可以加到 C2。D 因此转到别的分子里，这叫交叉。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.5, type: 'R', label: 'Rh–H + 1-丁烯' }, { id: 'TS1', x: 0.1, E: 0.6, type: 'TS', label: '配位‡' }, { id: 'I1', x: 0.2, E: 0.4, type: 'I', label: '1-丁烯配合物' }, { id: 'TS2', x: 0.3, E: 0.68, type: 'TS', label: '插入‡' }, { id: 'I2', x: 0.45, E: 0.34, type: 'I', label: '仲丁基' },
      { id: 'TS3', x: 0.68, E: 0.66, type: 'TS', label: 'β-氢消除‡' }, { id: 'I3', x: 0.8, E: 0.36, type: 'I', label: '2-丁烯配合物' }, { id: 'TS4', x: 0.9, E: 0.54, type: 'TS', label: '离去‡' }, { id: 'P', x: 1, E: 0.38, type: 'P', label: 'Rh–D + 2-丁烯' },
    ],
  },
  variantFactor: 'way',
  variants: { allyl },
  factors: [
    {
      id: 'way', label: '路径',
      options: [
        { label: '烷基路径（M–H 插入 / β-氢消除）', text: '催化剂是金属氢化物，只需要一个空位，氧化态不变。' },
        { label: '烯丙基路径（η³-烯丙基）', variant: 'allyl', text: '催化剂上没有氢，需要两个空位。金属的氧化态先升 2，再降 2。' },
      ],
    },
    {
      id: 'd', label: '怎样区分两条路径：标记实验',
      options: [
        { label: 'D 留在原来的分子里', text: '说明是烯丙基路径：D 从 C3 直接到 C1，是分子内的 1,3-迁移。Fe₃(CO)₁₂ 催化时看到的就是这种结果。' },
        { label: 'D 出现在别的分子里', text: '说明是烷基路径：D 先交给金属，再由金属交给下一个分子。它还可以加到 C2 上再离开，所以 D 会散布到 C1 和 C2，表现为 1,2-迁移。把带 D 和不带 D 的两种烯烃混在一起反应，就能看出来。' },
      ],
    },
    {
      id: 'l', label: '过量的配体（PPh₃ 或 CO）',
      options: [
        { label: '没有', text: '金属上有空位，两条路径都能进行。' },
        { label: '有', dE: { TS2: 0.12, I2: 0.1, TS3: 0.12 }, text: '配体占住空位，烯烃或 C–H 键就靠不近，异构化变慢。烯丙基路径需要两个空位，受影响更大。' },
      ],
    },
    {
      id: 'p', label: '产物的构型',
      options: [
        { label: '反式 2-丁烯', text: '两个甲基离得远，最稳定。反应时间足够长，主要得到它。' },
        { label: '顺式 2-丁烯', dE: { P: 0.04 }, text: '有些催化剂开始时先给出较多的顺式产物，因为生成得更快。反应可逆，它随后慢慢变成反式。' },
      ],
    },
  ],
  caveats: [
    '两条路径用了不同的金属：烷基路径画 RhH(CO)L₂，烯丙基路径画 Fe(CO)₃，都是教材举的例子。能量图分别示意，不能互相比较高低。',
    'D 与 H 的化学性质几乎相同，只是 C–D 键断得稍慢。画两个 D 是为了追踪；原来的标记实验用的是别的烯烃。',
    'Fe(CO)₃(烯烃) 是推断的短寿命物种，图中按电子全部成对来画，实际的自旋状态和空位上有没有溶剂都没有确定（待核实）。',
    '五配位和烯丙基配合物的形状是示意。H⁻、烷基、烯丙基按离子法计为负离子。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
