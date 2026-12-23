import type { AtomDef, BondDef, LpDef, LpMode, MetalState, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, basis, bent, tet3, vadd, vavg, vfrom, vlen, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { dz2, protonOrbs, type Pos } from '../helpers.ts';

/*
 * Assembly of [PMo12O40]3−, simplified. Covalent Mo–O bonds as in the usual Lewis structures (Mo=O, Mo–OH, Mo–O–Mo);
 * only the bonds from an oxygen of the phosphate to a further Mo are dative.
 *   default: H2PO4− + 2 MoO2(OH)2 → [HPO4·Mo2O5(OH)...]− fragment + 2 H2O, the motif that repeats twelve times:
 *            1 phosphate oxide Oc adds to Mo1; 2 water leaves (proton from P–OH, six-membered ring);
 *            3 Mo1–OH (N) and Oc add to Mo2, which becomes six-coordinate; 4 water leaves (proton of N) → edge-sharing Mo2O2 ring
 *   whole (variant): PO4(3−) + 4 {Mo3O9} → α-Keggin ion; a construction picture, not a reaction mechanism.
 */
type OKind = 'oxo' | 'oxide' | 'two' | 'use';
const oLps = (O: string, c = 0): LpDef[] => [{ id: O + 'a', atom: O, dir: [0, 1, 0] }, { id: O + 'b', atom: O, dir: [0, -1, 0] }, { id: O + 'c', atom: O, dir: [1, 0, 0], on: c }];
const oSpec = (O: string, kind: OKind, M: string, other?: string): Record<string, LpMode> => {
  if (kind === 'oxo') return { [O + 'a']: { away: M, ang: 60, az: 0 }, [O + 'b']: { away: M, ang: 60, az: 180 }, [O + 'c']: { away: M, ang: 5, az: 0 } };
  if (kind === 'oxide') return { [O + 'a']: { away: M, ang: 70.5, az: 0 }, [O + 'b']: { away: M, ang: 70.5, az: 120 }, [O + 'c']: { away: M, ang: 70.5, az: 240 } };
  return { [O + 'a']: { tet: [M, other!], k: 0 }, [O + 'b']: { tet: [M, other!], k: 1 }, ...(kind === 'use' ? { [O + 'c']: { toward: other! } } : {}) };
};
const withSpec = (l: LpDef[], ...s: Record<string, LpMode>[]): LpDef[] => {
  const m = Object.assign({}, ...s) as Record<string, LpMode>;
  return l.map((x) => (m[x.id] ? ({ id: x.id, atom: x.atom, on: x.on, ...m[x.id] } as LpDef) : x));
};
const WHY = 'Mo(VI) 是 d⁰；这里只数画出的 Mo–O 电子对，端基 O 的 π 给予没有计入';
const mo4: MetalState = { ox: 6, d: 0, ve: 12, unpaired: 0, why: WHY };
const mo6: MetalState = { ox: 6, d: 0, ve: 14, unpaired: 0, why: WHY };
const hyd = (M: Vec3, O: Vec3, side: Vec3): Vec3 => vfrom(O, bent(vsub(M, O), side, 115), 0.97);
const T = (v: Vec3, r: number): Vec3 => vmul(vnorm(v), r);

/* ---------- default path ---------- */
/** first stage in its own axes (Mo1 at the origin, Oc on −x, leaving hydroxyl L up); turned at the end so that Mo2 sits on +y */
const K = Math.hypot(0.333, 0.471);
const [cy, cz] = [0.333 / K, 0.471 / K];
const turn = (p: Pos): Pos => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, [v[0], cy * v[1] + cz * v[2], cz * v[1] - cy * v[2]] as Vec3]));
interface G { Oc: Vec3; L: Vec3; E: Vec3; Fo: Vec3; N: Vec3; ang: number; dl: number; dh: number; ref: Vec3 }
function first(g: G): Pos {
  const [u, a, b] = basis(vmul(g.Oc, -1), [0, 1, 0]);
  let best: { s: number; P: Vec3; t: [Vec3, Vec3, Vec3] } | null = null;
  for (let k = 0; k < 180; k++) {
    const f = 2 * k * D2R;
    const d = vadd(vmul(u, Math.cos(g.ang * D2R)), vmul(vadd(vmul(a, Math.cos(f)), vmul(b, Math.sin(f))), Math.sin(g.ang * D2R)));
    const P = vfrom(g.Oc, d, 1.56);
    const t = tet3(vsub(P, g.Oc), vsub(g.L, P));
    const s = Math.abs(vlen(vsub(vfrom(P, t[0], 1.57), g.L)) - g.dl) + 0.25 * vlen(vsub(d, vnorm(g.ref)));
    if (!best || s < best.s) best = { s, P, t };
  }
  const { P, t } = best!;
  const D = vfrom(P, t[0], 1.57);
  const B = vfrom(P, t[2], 1.58);
  return { Mo1: [0, 0, 0], P, Oc: g.Oc, L: g.L, E: g.E, F: g.Fo, N: g.N, D, C: vfrom(P, t[1], 1.5), B, H: vfrom(D, vsub(g.L, D), g.dh), Lh: hyd([0, 0, 0], g.L, [0.5, 0.2, 1]), Nh: hyd([0, 0, 0], g.N, [0, -0.6, 1]), Bh: hyd(P, B, [-1, 0.2, 0.6]) };
}
const site = (x: number, r: number[]): [Vec3, Vec3, Vec3, Vec3] => {
  const s = Math.sqrt(1 - x * x);
  return [vmul([-x, 0.87 * s, 0.5 * s], r[0]), vmul([-x, -0.87 * s, 0.5 * s], r[1]), vmul([-x, 0, -s], r[2]), [r[3], 0, 0]];
};
const s0 = site(0.33, [1.9, 1.7, 1.7, 1.9]);
const s1 = site(0.15, [1.92, 1.72, 1.71, 1.94]);
const s2 = site(0, [1.95, 1.77, 1.71, 2.0]);
/** Mo1 after the first loss of water: Oc and N at ±w° from +y in the plane of the picture (they close up as the ring forms), E and F below */
const mono = (w: number): Pos => ({
  Mo1: [0, 0, 0], Oc: [-1.95 * Math.sin(w * D2R), 1.95 * Math.cos(w * D2R), 0], N: [1.93 * Math.sin(w * D2R), 1.93 * Math.cos(w * D2R), 0], E: T([0, -0.5, -0.84], 1.7), F: T([0, -0.5, 0.84], 1.7),
});
/** Mo2 at M: tetrahedral while it waits (oct 0), octahedral once Oc and N are bound (oct 1); E2 ends trans to Oc, F2 trans to N, L2 in front */
function second(M: Vec3, oct: number, rL: number, rE: number, lean = 0): Pos {
  const tetra: Record<string, Vec3> = { E2: [0.816, 0.577, 0], F2: [-0.816, 0.577, 0], L2: [0, -0.577, 0.816], N2: [0, -0.577, -0.816] };
  const octa: Record<string, Vec3> = { E2: [0.72, 0.69, 0], F2: [-0.72, 0.69, 0], L2: [lean, 0.05 - lean, 1], N2: [-0.05, 0.15, -1] };
  const r: Record<string, number> = { E2: rE, F2: 1.71, L2: rL, N2: 1.93 };
  const p: Pos = { Mo2: M };
  for (const k of ['E2', 'F2', 'L2', 'N2']) p[k] = vfrom(M, vadd(vmul(tetra[k], 1 - oct), vmul(vnorm(octa[k]), oct)), r[k]);
  p.K2 = hyd(M, p.L2, [-0.5, 0.8, 0.3]);
  p.M2 = hyd(M, p.N2, [-0.8, 0.6, 0]);
  return p;
}
const w8 = second([0.3, 5.6, 0], 0, 1.9, 1.7);
const A4 = turn(first({ Oc: T([-0.85, 0.15, 0.5], 1.96), L: [0, 2.3, 0], E: [0, -1.73, 0], Fo: T([0, 0.15, -1], 1.7), N: T([0.85, 0.15, 0.5], 1.93), ang: 124, dl: 2.44, dh: 1.22, ref: [-0.6, 0.8, 0] }));
/** phosphate with P on −x of Oc, its oxygens turned as little as possible from where they were in A4 */
function phosphate(Oc: Vec3): Pos {
  const P = vfrom(Oc, [-0.96, 0.22, 0.15], 1.56);
  const old = ['D', 'C', 'B'].map((k) => vnorm(vsub(A4[k], A4.P)));
  let best = 1e9;
  let t: Vec3[] = [];
  for (let roll = 0; roll < 360; roll += 5) {
    const q = tet3(vsub(P, Oc), [0, 1, 0], roll);
    for (const c of [[q[0], q[1], q[2]], [q[0], q[2], q[1]]]) {
      const m = c.reduce((a, d, i) => a + vlen(vsub(d, old[i])) ** 2, 0);
      if (m < best) [best, t] = [m, c];
    }
  }
  const B = vfrom(P, t[2], 1.58);
  return { P, D: vfrom(P, t[0], 1.51), C: vfrom(P, t[1], 1.5), B, Bh: hyd(P, B, vsub(A4.Bh, A4.B)) };
}
const W1: Vec3 = [4.0, -1.6, 1.6];
const w1: Pos = { L: W1, H: vfrom(W1, vsub(A4.D, A4.L), 0.97), Lh: vfrom(W1, bent(vsub(A4.D, A4.L), vsub(A4.Lh, A4.L), 104.5), 0.97) };
/** stages with Mo1 finished; h: N–H distance, or 'half' = proton half way to L2 */
const stage2 = (w: number, m: Pos, h: number | 'half' | 'turn'): Pos => {
  const a = mono(w);
  const p: Pos = { ...a, ...phosphate(a.Oc), ...w1, ...m };
  // the proton of N swings towards L2 on the side away from Mo2
  const mid = vavg(p.N, p.L2);
  const out = vfrom(mid, vsub(mid, p.Mo2), 0.45);
  p.Nh = h === 'half' ? out : h === 'turn' ? vfrom(p.N, vadd(vnorm(vsub(A4.Nh, A4.N)), vmul(vnorm(vsub(p.L2, p.N)), 0.9)), 0.97) : vfrom(p.N, vsub(out, p.N), h);
  return p;
};
const W2: Vec3 = [3.7, 3.4, 2.0];
const M9: Vec3 = [0.14, 3.1, 0];
const F: Pos[] = [
  { ...turn(first({ Oc: [-3.4, 0, 0], L: s0[0], E: s0[1], Fo: s0[2], N: s0[3], ang: 132, dl: 3.6, dh: 0.97, ref: [-0.64, 0.77, 0] })), ...w8 },
  { ...turn(first({ Oc: [-2.4, 0, 0], L: s1[0], E: s1[1], Fo: s1[2], N: s1[3], ang: 132, dl: 2.9, dh: 0.97, ref: [-0.64, 0.77, 0] })), ...w8 },
  { ...turn(first({ Oc: [-2.05, 0, 0], L: s2[0], E: s2[1], Fo: s2[2], N: s2[3], ang: 132, dl: 2.75, dh: 0.98, ref: [-0.64, 0.77, 0] })), ...w8 },
  { ...turn(first({ Oc: T([-0.87, 0, 0.5], 1.97), L: [0, 2.05, 0], E: [0, -1.78, 0], Fo: [0, 0, -1.71], N: T([0.87, 0, 0.5], 1.94), ang: 127, dl: 2.65, dh: 1.0, ref: [-0.6, 0.8, 0] })), ...w8 },
  { ...A4, ...w8 },
  stage2(52, second([0.25, 4.9, 0], 0.1, 1.9, 1.7), 'turn'),
  stage2(46, second([0.18, 3.6, 0], 0.7, 1.92, 1.73), 0.98),
  stage2(42, second([0.16, 3.2, 0], 1, 1.97, 1.78, 0.1), 1.0),
  stage2(42, second([0.15, 3.12, 0], 1, 2.15, 1.73, 0.33), 'half'),
  (() => {
    const p = stage2(42, second(M9, 1, 1.93, 1.7), 1);
    return { ...p, L2: W2, Nh: vfrom(W2, vsub(p.N, W2), 0.97), K2: vfrom(W2, bent(vsub(p.N, W2), [-0.2, 0.9, 0.3], 104.5), 0.97) };
  })(),
];
const O1 = ['Oc', 'D', 'C', 'B', 'L', 'E', 'F', 'N', 'E2', 'F2', 'L2', 'N2'];
const atoms: AtomDef[] = [{ id: 'P', el: 'P' }, { id: 'Mo1', el: 'Mo' }, { id: 'Mo2', el: 'Mo' }, ...O1.map((id) => ({ id, el: 'O' })), ...['H', 'Bh', 'Lh', 'Nh', 'K2', 'M2'].map((id) => ({ id, el: 'H' }))];
const one = (l: [string, string][], o = 1): BondDef[] => l.map(([a, b]) => ({ a, b, o }));
const bonds: BondDef[] = [
  ...one([['P', 'Oc'], ['P', 'D'], ['P', 'B'], ['B', 'Bh'], ['D', 'H'], ['Mo1', 'L'], ['Mo1', 'N'], ['L', 'Lh'], ['N', 'Nh'], ['Mo2', 'L2'], ['Mo2', 'N2'], ['L2', 'K2'], ['N2', 'M2']]),
  ...one([['P', 'C'], ['Mo1', 'E'], ['Mo1', 'F'], ['Mo2', 'E2'], ['Mo2', 'F2']], 2), ...one([['Mo1', 'Oc'], ['L', 'H'], ['Mo2', 'N'], ['L2', 'Nh']], 0), { a: 'Mo2', b: 'Oc', o: 0, dative: 'Oc' },
];
const lps = withSpec(
  [...['Oc'].flatMap((o) => oLps(o, 1)), ...['D', 'E', 'N', 'E2'].flatMap((o) => oLps(o)), ...['C', 'B', 'L', 'F', 'F2', 'L2', 'N2'].flatMap((o) => oLps(o).slice(0, 2))],
  oSpec('Oc', 'use', 'P', 'Mo1'), oSpec('D', 'use', 'P', 'H'), oSpec('C', 'two', 'P', 'Oc'), { Ca: { away: 'P', ang: 60, az: 0 }, Cb: { away: 'P', ang: 60, az: 180 } }, oSpec('B', 'two', 'P', 'Bh'), oSpec('L', 'two', 'Mo1', 'Lh'), oSpec('E', 'oxo', 'Mo1'),
  oSpec('F', 'two', 'Mo1', 'Oc'), { Fa: { away: 'Mo1', ang: 60, az: 0 }, Fb: { away: 'Mo1', ang: 60, az: 180 } }, oSpec('N', 'use', 'Mo1', 'Nh'), oSpec('E2', 'oxo', 'Mo2'), { F2a: { away: 'Mo2', ang: 60, az: 0 }, F2b: { away: 'Mo2', ang: 60, az: 180 } }, oSpec('L2', 'two', 'Mo2', 'K2'), oSpec('N2', 'two', 'Mo2', 'M2'),
);

/* ---------- variant: the whole Keggin ion ---------- */
/*
 * α-Keggin, idealised T symmetry: Mo at (x, x, z) and its permutations with x = 2.514, z = 0.1025 Å, which gives Mo···Mo 3.41 Å
 * inside a triad (edge-sharing) and 3.70 Å between triads (corner-sharing). P–O 1.53, Mo–O 2.44 (centre), 1.92 (edge),
 * 1.91 (corner, mean of the alternating bonds), 1.68 (terminal).
 * Triad t has axis AX[t]; Mo ids Mt1…Mt3, edge oxygens Bt1…Bt3, terminal Tt1…Tt3, corner Ct1…Ct3 (C belongs to Mo tk before assembly).
 */
const AX: Vec3[] = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
const TR = [0, 1, 2, 3];
const KK = [1, 2, 3];
const X0 = 2.514;
const Z0 = 0.1025;
const inv = (t: number, k: number): string => `M${t}${k}`;
const MO: Record<string, Vec3> = {};
TR.forEach((t) => KK.forEach((k) => (MO[inv(t, k)] = AX[t].map((s, i) => s * (i === k - 1 ? Z0 : X0)) as Vec3)));
const OC: Record<string, Vec3> = Object.fromEntries(TR.map((t) => [`O${t}`, T(AX[t], 1.53)]));
/** corner partner: each Mo is 3.70 Å from two Mo of other triads; following the triangle they form gives every Mo one own and one received O */
const tri: Record<string, string> = {};
Object.keys(MO).forEach((m) => {
  const n = Object.keys(MO).filter((q) => q[1] !== m[1] && Math.abs(vlen(vsub(MO[q], MO[m])) - 3.7) < 0.05);
  const c = vavg(MO[m], MO[n[0]], MO[n[1]]);
  const [u, v] = [vsub(MO[m], c), vsub(MO[n[0]], c)];
  const s = c[0] * (u[1] * v[2] - u[2] * v[1]) + c[1] * (u[2] * v[0] - u[0] * v[2]) + c[2] * (u[0] * v[1] - u[1] * v[0]);
  tri[m] = s > 0 ? n[0] : n[1];
});
const arch = (a: Vec3, b: Vec3, out: Vec3, r: number): Vec3 => {
  const h = vlen(vsub(a, b)) / 2;
  return vfrom(vavg(a, b), out, Math.sqrt(r * r - h * h));
};
/** d: distance of the triads from their final places; r: own Mo–O(corner) */
function whole(d: number, join: number): Pos {
  const p: Pos = { P: [0, 0, 0], ...OC };
  TR.forEach((t) => {
    const go = (q: Vec3) => vadd(q, T(AX[t], d));
    KK.forEach((k) => {
      const m = inv(t, k);
      const m2 = inv(t, (k % 3) + 1);
      p[m] = go(MO[m]);
      const mid = vavg(MO[m], MO[m2]);
      p[`B${t}${k}`] = go(arch(MO[m], MO[m2], vsub(mid, OC[`O${t}`]), 1.92));
      p[`T${t}${k}`] = go(vfrom(MO[m], vsub(MO[m], OC[`O${t}`]), 1.68));
      const end = arch(MO[m], MO[tri[m]], vavg(MO[m], MO[tri[m]]), 1.91);
      p[`C${t}${k}`] = go(vfrom(MO[m], vsub(end, MO[m]), 1.7 + 0.21 * join));
    });
  });
  return p;
}
const all = (f: (t: number, k: number) => [string, string]) => TR.flatMap((t) => KK.map((k) => f(t, k)));
const vals = (keys: string[], v: number) => Object.fromEntries(keys.map((k) => [k, v]));
const own = all((t, k) => [inv(t, k), `C${t}${k}`]);
const got = all((t, k) => [tri[inv(t, k)], `C${t}${k}`]);
const cen = all((t, k) => [inv(t, k), `O${t}`]);
const kO = (l: [string, string][]) => l.map(([a, b]) => `${a}-${b}`);
const PQ = { P: '+', O0: '−', O1: '−', O2: '−', O3: '−' };
const wholeBody: Partial<ReactionBody> = {
  equation: 'PO₄³⁻ + 4{Mo₃O₉} → [PMo₁₂O₄₀]³⁻（拆分画法）',
  netCharge: -3,
  view: { target: [0, 0, 0], dir: [0.28, 0.4, 1], dist: 21 },
  simplified: '拆分画法：把 12 个 MoO₄²⁻ 与 24 个 H⁺ 的缩合合并成 4 个 {Mo₃O₉} 单元，四个单元同时靠拢。这样能看清结构，但不是真实的反应步骤。',
  atoms: [
    { id: 'P', el: 'P' }, ...TR.map((t) => ({ id: `O${t}`, el: 'O' })), ...all((t, k) => [inv(t, k), 'Mo']).map(([id, el]) => ({ id, el })), ...['B', 'T', 'C'].flatMap((s) => all((t, k) => [`${s}${t}${k}`, 'O']).map(([id, el]) => ({ id, el }))),
  ],
  bonds: [
    ...TR.map((t) => ({ a: 'P', b: `O${t}`, o: 1 })), ...one(all((t, k) => [inv(t, k), `B${t}${k}`])), ...one(all((t, k) => [inv(t, (k % 3) + 1), `B${t}${k}`])), ...one(all((t, k) => [inv(t, k), `T${t}${k}`]), 2), ...one(own, 2), ...one(got, 0),
    ...cen.map(([a, b]) => ({ a, b, o: 0, dative: b })),
  ],
  lps: [
    ...cen.map(([m, o]) => ({ id: `${o}${m}`, atom: o, toward: m }) as LpDef),
    ...all((t, k) => [`B${t}${k}`, '']).flatMap(([b]) => [0, 1].map((n) => ({ id: b + 'ab'[n], atom: b, tet: [inv(+b[1], +b[2]), inv(+b[1], (+b[2] % 3) + 1)], k: n }) as LpDef)),
    ...all((t, k) => [`T${t}${k}`, inv(t, k)]).flatMap(([o, m]) => [0, 180].map((az, n) => ({ id: o + 'ab'[n], atom: o, away: m, ang: 60, az }) as LpDef)),
    ...own.flatMap(([m, o]) => [0, 180].map((az, n) => ({ id: o + 'ab'[n], atom: o, away: m, ang: 60, az }) as LpDef)),
  ],
  spectators: ['B', 'T'].flatMap((s) => all((t, k) => [`${s}${t}${k}`, '']).map(([id]) => id)),
  orbitals: [{ id: 'd', lobes: [{ at: 'O0', toward: 'M03', len: 1.1, w: 0.7, ph: 1 }, ...dz2('M03', vsub(OC.O0, MO.M03), 1, 1.3, 0.8)] }],
  arrows: [
    { id: 'c', from: { lp: 'O0M03' }, to: { atom: 'M03' }, side: [0, 0, 1] }, { id: 'k', from: { lp: own[2][1] + 'a' }, to: { atom: got[2][0] }, side: [0, 0, 1] }, { id: 'r', from: { bond: own[2] }, to: { atom: own[2][1] }, side: [0, 1, 0] },
  ],
  keyframes: [
    {
      title: '拆开看：PO₄³⁻ 与四个 {Mo₃O₉}', ep: 0, pos: whole(3.4, 0), q: PQ, metals: { M03: mo4 }, arrows: ['c', 'k', 'r'], orbs: ['d'],
      text: '中心是磷酸根。每个 {Mo₃O₉} 单元对着磷酸根的一个 O，三个 Mo 之间用 O 相连，这就是“三金属簇”。P 上的正电荷与四个 O 上的负电荷是共振式的一种写法，总电荷 −3。',
      orb: '磷酸根 O 的孤对电子与 Mo 的空 d 轨道同相重叠。Mo(VI) 是 d⁰，可以接受电子对。图中只画出一处。',
    },
    {
      title: '靠拢（合并了许多步）', ts: true, ep: 0.5, pos: whole(0.8, 0.5), q: PQ, arrows: ['c', 'k', 'r'], orbs: ['d'],
      bonds: { ...vals(kO(own), 1.5), ...vals(kO(got), 0.5), ...vals(kO(cen), 0.5) }, lp: vals(cen.map(([m, o]) => `${o}${m}`), 0.5),
      text: '真实过程是一个一个 Mo 接上去，有许多中间体和过渡态，图中合并成一帧。磷酸根起模板作用，把 Mo 聚在自己周围。', orb: '电子对进入 Mo 的空 d 轨道。',
    },
    {
      title: 'Keggin 离子 [PMo₁₂O₄₀]³⁻', ep: 1, pos: whole(0, 1), q: PQ, metals: { M03: mo6 },
      bonds: { ...vals(kO(own), 1), ...vals(kO(got), 1), ...vals(kO(cen), 1) }, lp: vals(cen.map(([m, o]) => `${o}${m}`), 0),
      lpSpec: Object.fromEntries(own.flatMap(([m, o], i) => [[o + 'a', { tet: [m, got[i][0]], k: 0 } as LpMode], [o + 'b', { tet: [m, got[i][0]], k: 1 } as LpMode]])),
      text: '12 个 Mo 都是六配位：1 个端基 O、4 个桥连 O、1 个与 P 共用的 O。40 个 O 分四类：中心 4 个、三金属簇内部的桥 12 个、簇与簇之间的桥 12 个、端基 12 个。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.75, type: 'R', label: '拆开的单元' }, { id: 'TS1', x: 0.5, E: 0.85, type: 'TS', label: '合并的步骤' }, { id: 'P', x: 1, E: 0.12, type: 'P', label: '[PMo₁₂O₄₀]³⁻' }] },
  caveats: [
    '这是结构的拆分图，不是机理：{Mo₃O₉} 不是溶液中已证实的组装单元，中间的峰也不是一个真实的过渡态。',
    '**存在争议**：Mo 按什么顺序接到磷酸根上，没有定论。',
    '原子坐标按理想化的 α-Keggin 结构计算；簇间 Mo–O–Mo 的两条键实际一长一短，图中取平均值。',
  ],
};

const M12 = { Mo1: mo4, Mo2: mo4 };
const rx: Reaction = {
  id: 'keggin-assembly',
  module: 'condensation',
  equation: 'PO₄³⁻ + 12MoO₄²⁻ + 24H⁺ → [PMo₁₂O₄₀]³⁻ + 12H₂O（画出前两个 Mo：H₂PO₄⁻ + 2MoO₂(OH)₂ → 片段 + 2H₂O）',
  netCharge: -1,
  view: { target: [-0.3, 1.9, 0], dir: [0.41, -0.05, 0.91], dist: 14 },
  atoms, bonds, lps,
  simplified: '只画出 12 个 Mo 中的前两个，说明重复出现的两种步骤：Mo 接到磷酸根的 O 上，Mo 与 Mo 之间形成氧桥。溶液中的水分子和酸没有画出。',
  orbitals: [
    { id: 'd', lobes: [{ at: 'Oc', toward: 'Mo1', len: 1.25, w: 0.8, ph: 1 }, ...dz2('Mo1', [-1, 0, 0], 1, 1.3, 0.8)] },
    { id: 'd2', lobes: [{ at: 'N', toward: 'Mo2', len: 1.2, w: 0.75, ph: 1 }, ...dz2('Mo2', [0.5, -0.86, 0], 1, 1.3, 0.8)] },
    { id: 'pt', lobes: protonOrbs('D', 'H', 'L', 0.85), nodes: [{ between: ['D', 'H'], r: 0.5 }] },
  ],
  arrows: [
    { id: 'at', from: { lp: 'Occ' }, to: { atom: 'Mo1' }, side: [0, 1, 0] }, { id: 'op', from: { bond: ['Mo1', 'E'] }, to: { atom: 'E' }, side: [1, 0, 0] },
    { id: 'cl', from: { lp: 'Ec' }, to: { bond: ['Mo1', 'E'] }, side: [1, 0, 0] }, { id: 'lv', from: { bond: ['Mo1', 'L'] }, to: { atom: 'L' }, side: [1, 0, 0] },
    { id: 'ph', from: { lp: 'La' }, to: { atom: 'H' }, side: [0, 1, 0] }, { id: 'dh', from: { bond: ['D', 'H'] }, to: { atom: 'D' }, side: [0, 1, 0] },
    { id: 'n2', from: { lp: 'Na' }, to: { atom: 'Mo2' }, side: [1, 0, 0] }, { id: 'c2', from: { lp: 'Ocb' }, to: { atom: 'Mo2' }, side: [-1, 0, 0] }, { id: 'o2', from: { bond: ['Mo2', 'E2'] }, to: { atom: 'E2' }, side: [1, -1, 0] },
    { id: 'r2', from: { lp: 'E2c' }, to: { bond: ['Mo2', 'E2'] }, side: [-1, 1, 0] }, { id: 'v2', from: { bond: ['Mo2', 'L2'] }, to: { atom: 'L2' }, side: [-1, 0, 0] }, { id: 'h2', from: { lp: 'L2a' }, to: { atom: 'Nh' }, side: [1, 0, 0] }, { id: 'b2', from: { bond: ['N', 'Nh'] }, to: { atom: 'N' }, side: [1, -0.4, 0] },
  ],
  keyframes: [
    {
      title: '反应物：H₂PO₄⁻ 与两个 MoO₂(OH)₂', ep: 0, pos: F[0], q: { Oc: '−' }, metals: M12, arrows: ['at', 'op'], orbs: ['d'],
      text: '在强酸性溶液中，MoO₄²⁻ 得到质子，变成不带电的钼酸，容易缩合。磷酸根的 O⁻ 去进攻 Mo。',
      orb: 'Mo(VI) 是 d⁰，O⁻ 的孤对电子与它的一个空 d 轨道同相重叠（定性示意）。',
    },
    {
      title: '过渡态 1：磷酸根加到 Mo 上', ts: true, ep: 0.1, pos: F[1], q: { Oc: 'δ−', E: 'δ−' }, arrows: ['at', 'op'], orbs: ['d'], bonds: { 'Mo1-Oc': 0.5, 'Mo1-E': 1.5 }, lp: { Occ: 0.5, Ec: 0.5 },
      text: 'Mo 比 P 大，配位数容易增加，所以先加成。', orb: '电子对进入 Mo 的空 d 轨道。',
    },
    { title: '五配位的 Mo', ep: 0.2, pos: F[2], q: { E: '−' }, metals: M12, bonds: { 'Mo1-Oc': 1, 'Mo1-E': 1 }, lp: { Occ: 0, Ec: 1 }, lpSpec: oSpec('E', 'oxide', 'Mo1'), text: '生成 P–O–Mo 连接。旁边 P–OH 的氢正对着 Mo 上的羟基。' },
    {
      title: '羟基转到轴向', ep: 0.27, pos: F[3], q: { E: '−' }, metals: M12, arrows: ['cl', 'lv', 'ph', 'dh'], orbs: ['pt'],
      text: '五配位结构变形，要离开的羟基转到轴向，接近 P–OH 的氢。', orb: '羟基 O 的孤对电子与 P–O–H 的 O–H σ* 同相重叠。',
    },
    {
      title: '过渡态 2：放出第一个水', ts: true, ep: 0.36, pos: F[4], q: { E: 'δ−', D: 'δ−' }, arrows: ['cl', 'lv', 'ph', 'dh'], orbs: ['pt'], bonds: { 'Mo1-L': 0.5, 'Mo1-E': 1.5, 'D-H': 0.5, 'L-H': 0.5 }, lp: { Ec: 0.5, Dc: 0.5 },
      text: '羟基得到质子，以 H₂O 的形式离开。', orb: 'O–H 的电子对留给磷酸根的 O。',
    },
    {
      title: '第一个 Mo 接好，第二个 Mo 靠近', ep: 0.48, pos: F[5], q: { D: '−' }, metals: M12, arrows: ['n2', 'c2', 'o2'], orbs: ['d2'], bonds: { 'Mo1-L': 0, 'Mo1-E': 2, 'D-H': 0, 'L-H': 1 }, lp: { Ec: 0, Dc: 1 },
      lpSpec: { ...oSpec('E', 'oxo', 'Mo1'), ...oSpec('D', 'oxide', 'P'), ...oSpec('L', 'two', 'Lh', 'H'), Na: { toward: 'Mo2' }, Nb: { opp: ['Mo1', 'Nh', 'Mo2'] }, Ocb: { toward: 'Mo2' }, Oca: { opp: ['P', 'Mo1', 'Mo2'] } },
      text: '第二个 Mo 同时遇到两个 O：第一个 Mo 上的羟基，以及磷酸根上已经连着 Mo 的那个 O。', orb: '羟基 O 的孤对电子与第二个 Mo 的空 d 轨道同相重叠。',
    },
    {
      title: '过渡态 3：两个 O 一起配位', ts: true, ep: 0.6, pos: F[6], q: { D: '−', N: 'δ+', E2: 'δ−' }, arrows: ['n2', 'c2', 'o2'], orbs: ['d2'], bonds: { 'Mo2-N': 0.5, 'Mo2-Oc': 0.5, 'Mo2-E2': 1.5 }, lp: { Na: 0.5, Ocb: 0.5, E2c: 0.5 },
      text: '第二个 Mo 从四配位变成六配位。', orb: '电子对进入 Mo 的空 d 轨道。',
    },
    {
      title: '两个 Mo 共用一条棱', ep: 0.72, pos: F[7], q: { D: '−', N: '+', E2: '−' }, metals: { Mo1: mo4, Mo2: mo6 }, arrows: ['r2', 'v2', 'h2', 'b2'], bonds: { 'Mo2-N': 1, 'Mo2-Oc': 1, 'Mo2-E2': 1 }, lp: { Na: 0, Ocb: 0, E2c: 1 }, lpSpec: { ...oSpec('E2', 'oxide', 'Mo2'), Nc: { toward: 'Nh' } },
      text: '两个 Mo 与两个 O 围成四元环。磷酸根的一个 O 现在同时连着 P 和两个 Mo；在完整的 Keggin 离子里，它要连三个 Mo。',
    },
    {
      title: '过渡态 4：放出第二个水', ts: true, ep: 0.84, pos: F[8], q: { D: '−', N: 'δ+', E2: 'δ−' }, arrows: ['r2', 'v2', 'h2', 'b2'], bonds: { 'Mo2-L2': 0.5, 'Mo2-E2': 1.5, 'N-Nh': 0.5, 'L2-Nh': 0.5 }, lp: { E2c: 0.5, Nc: 0.5 },
      text: '桥上羟基的酸性增强，把质子交给旁边的羟基，水离开。溶液中的质子多由水分子传递，图中画成直接转移。',
    },
    {
      title: '片段：P–O 上连着两个 Mo，Mo–O–Mo 氧桥', ep: 1, pos: F[9], q: { D: '−' }, metals: { Mo1: mo4, Mo2: mo6 }, bonds: { 'Mo2-L2': 0, 'Mo2-E2': 2, 'N-Nh': 0, 'L2-Nh': 1 }, lp: { E2c: 0, Nc: 1 },
      lpSpec: { ...oSpec('E2', 'oxo', 'Mo2'), Nb: { tet: ['Mo1', 'Mo2'], k: 0 }, Nc: { tet: ['Mo1', 'Mo2'], k: 1 }, ...oSpec('L2', 'two', 'K2', 'Nh') },
      text: '同样的步骤重复下去：再接一个 Mo 就是一个“三金属簇”，四个这样的簇包住磷酸根，得到 Keggin 离子（右侧切换到“整个离子”）。Mo 始终是 +6，没有氧化还原。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.62, type: 'R', label: 'H₂PO₄⁻ + 2MoO₂(OH)₂' }, { id: 'TS1', x: 0.1, E: 0.8, type: 'TS', label: '‡' }, { id: 'I1', x: 0.23, E: 0.66, type: 'I', label: '五配位' }, { id: 'TS2', x: 0.36, E: 0.82, type: 'TS', label: '失水‡' },
      { id: 'I2', x: 0.48, E: 0.48, type: 'I', label: 'P–O–Mo' }, { id: 'TS3', x: 0.6, E: 0.62, type: 'TS', label: '‡' }, { id: 'I3', x: 0.72, E: 0.44, type: 'I', label: '共棱' }, { id: 'TS4', x: 0.84, E: 0.6, type: 'TS', label: '失水‡' }, { id: 'P', x: 1, E: 0.28, type: 'P', label: '片段 + 2H₂O' },
    ],
  },
  variantFactor: 'part',
  variants: { whole: wholeBody },
  factors: [
    {
      id: 'part', label: '看哪一部分',
      options: [
        { label: '前两个 Mo', text: '画出缩合的细节：加成、失水、共棱。' },
        { label: '整个离子', variant: 'whole', text: '把 [PMo₁₂O₄₀]³⁻ 拆成磷酸根和四个 {Mo₃O₉} 单元，再合起来，用来看清结构。' },
      ],
    },
    {
      id: 'ph', label: '酸度',
      options: [
        { label: '强酸性', text: '每生成一个 Keggin 离子要用掉 24 个 H⁺，酸使 O 以水的形式离开，平衡偏向产物。' },
        { label: '接近中性', dE: { TS1: 0.05, P: 0.36 }, text: '质子不够，Keggin 离子逐步水解，退回磷酸根和钼酸根。' },
      ],
    },
    {
      id: 'x', label: '中心原子',
      options: [
        { label: 'P(V)', text: '得到黄色的 [PMo₁₂O₄₀]³⁻，用铵盐沉淀可以检验磷酸根。' },
        { label: 'Si(IV)', text: '硅酸根也能作模板，得到 [SiMo₁₂O₄₀]⁴⁻。中心换了，外壳的结构相同。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：Mo 接到磷酸根上的先后顺序、溶液中有哪些中间体，都没有定论。图中只画出两种一定会重复出现的连接方式，具体步骤是示意（待核实）。',
    '酸性溶液中的钼酸可能还结合着水，是六配位；图中从四配位的 MoO₂(OH)₂ 画起。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
