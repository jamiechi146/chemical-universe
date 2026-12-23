import type { ArrowDef, AtomDef, BondDef, LpDef, LpMode, MetalState, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, basis, bent, fill1, fill2, tet3, vadd, vfrom, vlen, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { dz2, protonOrbs, type Pos } from '../helpers.ts';

/*
 * Vanadate(V) oligomers, drawn with covalent V–O bonds as in the usual Lewis structures (V=O, V–O−, V–OH);
 * oxidation state = number of V–O pairs shared (5), d0.
 *   default: 2 H2VO4− → H2V2O7 2− + H2O.  1 addition of an oxide to V2 (4 → 5 coordinate)
 *            2 (after a pseudorotation) V2–OH leaves as water, taking the proton of a V1–OH through a six-membered ring
 *   ring (variant): 2 H2V2O7 2− → V4O12 4− + 2 H2O, each condensation drawn as one step
 * V–O (Å): 1.64 (V=O), 1.68 (V–O−), 1.80 (OH, bridge), a little longer when five-coordinate.
 */
/** 'two': two bonds, two pairs; 'use': the same, with the third pair of an oxide pointing at its partner */
type OKind = 'oxo' | 'oxide' | 'two' | 'use';
/** lone pairs of an oxygen: a, b always there; c only for O− (it points to `to` when the oxide is a nucleophile) */
const oLps = (O: string, c = 0): LpDef[] => [{ id: O + 'a', atom: O, dir: [0, 1, 0] }, { id: O + 'b', atom: O, dir: [0, -1, 0] }, { id: O + 'c', atom: O, dir: [1, 0, 0], on: c }];
const oSpec = (O: string, kind: OKind, V: string, other?: string): Record<string, LpMode> => {
  if (kind === 'oxo') return { [O + 'a']: { away: V, ang: 60, az: 0 }, [O + 'b']: { away: V, ang: 60, az: 180 }, [O + 'c']: { away: V, ang: 5, az: 0 } };
  if (kind === 'oxide') return { [O + 'a']: { away: V, ang: 70.5, az: 0 }, [O + 'b']: { away: V, ang: 70.5, az: 120 }, [O + 'c']: { away: V, ang: 70.5, az: 240 } };
  return { [O + 'a']: { tet: [V, other!], k: 0 }, [O + 'b']: { tet: [V, other!], k: 1 }, ...(kind === 'use' ? { [O + 'c']: { toward: other! } } : {}) };
};
const withSpec = (l: LpDef[], ...s: Record<string, LpMode>[]): LpDef[] => {
  const m = Object.assign({}, ...s) as Record<string, LpMode>;
  return l.map((x) => (m[x.id] ? ({ id: x.id, atom: x.atom, on: x.on, ...m[x.id] } as LpDef) : x));
};
const v5: MetalState = { ox: 5, d: 0, ve: 10, unpaired: 0, why: 'V(V) 是 d⁰；这里只数画出的 V–O 共用电子对，O 的 π 给予没有计入' };
/** terminal O–H of an oxygen O bound to V */
const hyd = (V: Vec3, O: Vec3, side: Vec3): Vec3 => vfrom(O, bent(vsub(V, O), side, 115), 0.97);

/* ---------- default path: monomer + monomer ---------- */
type Four = [Vec3, Vec3, Vec3, Vec3];
interface G { Ob: Vec3; L: Vec3; E: Vec3; P: Vec3; A: Vec3; rb: number; ang: number; dl: number; dh: number | 'moved'; Lh?: Vec3; ref: Vec3; rD: number }
/** V2 at the origin; V1 is put on Ob (V2–Ob–V1 = ang) so that its hydroxyl D comes to distance dl from L, close to direction ref */
function frame(g: G): Pos {
  const V2: Vec3 = [0, 0, 0];
  const [u, a, b] = basis(vsub(V2, g.Ob), [0, 1, 0]);
  let best: { s: number; V1: Vec3; t: [Vec3, Vec3, Vec3] } | null = null;
  for (let k = 0; k < 180; k++) {
    const f = 2 * k * D2R;
    const d = vadd(vmul(u, Math.cos(g.ang * D2R)), vmul(vadd(vmul(a, Math.cos(f)), vmul(b, Math.sin(f))), Math.sin(g.ang * D2R)));
    const V1 = vfrom(g.Ob, d, g.rb);
    const t = tet3(vsub(V1, g.Ob), vsub(g.L, V1));
    const s = Math.abs(vlen(vsub(vfrom(V1, t[0], g.rD), g.L)) - g.dl) + 0.25 * vlen(vsub(d, vnorm(g.ref)));
    if (!best || s < best.s) best = { s, V1, t };
  }
  const { V1, t } = best!;
  const D = vfrom(V1, t[0], g.rD);
  const [C, B] = [vfrom(V1, t[1], 1.64), vfrom(V1, t[2], 1.8)];
  const Hb = g.dh === 'moved' ? vfrom(g.L, vsub(D, g.L), 0.98) : vfrom(D, vsub(g.L, D), g.dh);
  return { V2, V1, Ob: g.Ob, L: g.L, E: g.E, P: g.P, A: g.A, D, C, B, H: Hb, Lh: g.Lh ?? hyd(V2, g.L, [0.5, 0.2, 1]), Ah: hyd(V2, g.A, [0, -0.6, 1]), Bh: hyd(V1, B, [-1, 0.2, 0.6]) };
}
const site = (x: number, r: [number, number, number, number]): Four => {
  const s = Math.sqrt(1 - x * x);
  return [vmul([-x, 0.87 * s, 0.5 * s], r[0]), vmul([-x, -0.87 * s, 0.5 * s], r[1]), vmul([-x, 0, -s], r[2]), [r[3], 0, 0]];
};
const g0 = site(0.33, [1.8, 1.64, 1.68, 1.8]);
const g1 = site(0.15, [1.82, 1.66, 1.69, 1.84]);
const g2 = site(0, [1.85, 1.69, 1.69, 1.92]);
const T = (v: Vec3, r: number): Vec3 => vmul(vnorm(v), r);
const F: Pos[] = [
  frame({ Ob: [-3.3, 0, 0], L: g0[0], E: g0[1], P: g0[2], A: g0[3], rb: 1.68, ang: 132, dl: 3.6, dh: 0.97, ref: [-0.64, 0.77, 0], rD: 1.8 }),
  frame({ Ob: [-2.35, 0, 0], L: g1[0], E: g1[1], P: g1[2], A: g1[3], rb: 1.72, ang: 132, dl: 2.9, dh: 0.97, ref: [-0.64, 0.77, 0], rD: 1.8 }),
  frame({ Ob: [-1.95, 0, 0], L: g2[0], E: g2[1], P: g2[2], A: g2[3], rb: 1.78, ang: 132, dl: 2.75, dh: 0.98, ref: [-0.64, 0.77, 0], rD: 1.8 }),
  frame({ Ob: T([-0.87, 0, 0.5], 1.84), L: [0, 1.95, 0], E: [0, -1.71, 0], P: [0, 0, -1.68], A: T([0.87, 0, 0.5], 1.84), rb: 1.8, ang: 125, dl: 2.65, dh: 1.0, ref: [-0.6, 0.8, 0], rD: 1.8 }),
  frame({ Ob: T([-0.85, 0.15, 0.5], 1.82), L: [0, 2.2, 0], E: [0, -1.67, 0], P: T([0, 0.15, -1], 1.68), A: T([0.85, 0.15, 0.5], 1.82), rb: 1.8, ang: 122, dl: 2.44, dh: 1.22, ref: [-0.6, 0.8, 0], rD: 1.74 }),
  frame({ Ob: T([-0.816, 0.333, 0.471], 1.8), L: [0.9, 4.0, 0.5], E: [0, -1.64, 0], P: T([0, 0.333, -0.943], 1.68), A: T([0.816, 0.333, 0.471], 1.8), rb: 1.8, ang: 135, dl: 3.0, dh: 'moved', Lh: vfrom([0.9, 4.0, 0.5], [0.75, 0.5, 0.45], 0.97), ref: [-0.75, 0.66, 0], rD: 1.68 }),
];
const atoms: AtomDef[] = [
  { id: 'V1', el: 'V' }, { id: 'V2', el: 'V' }, ...['Ob', 'D', 'C', 'B', 'L', 'E', 'P', 'A'].map((id) => ({ id, el: 'O' })), ...['H', 'Bh', 'Lh', 'Ah'].map((id) => ({ id, el: 'H' })),
];
const bonds: BondDef[] = [
  { a: 'V1', b: 'Ob', o: 1 }, { a: 'V1', b: 'D', o: 1 }, { a: 'V1', b: 'C', o: 2 }, { a: 'V1', b: 'B', o: 1 }, { a: 'B', b: 'Bh', o: 1 }, { a: 'D', b: 'H', o: 1 },
  { a: 'V2', b: 'L', o: 1 }, { a: 'V2', b: 'E', o: 2 }, { a: 'V2', b: 'P', o: 1 }, { a: 'V2', b: 'A', o: 1 }, { a: 'L', b: 'Lh', o: 1 }, { a: 'A', b: 'Ah', o: 1 },
  { a: 'V2', b: 'Ob', o: 0 }, { a: 'L', b: 'H', o: 0 },
];
const lps = withSpec(
  [...oLps('Ob', 1), ...oLps('D'), ...oLps('C').slice(0, 2), ...oLps('B').slice(0, 2), ...oLps('L').slice(0, 2), ...oLps('E'), ...oLps('P', 1), ...oLps('A').slice(0, 2)],
  oSpec('Ob', 'use', 'V1', 'V2'), oSpec('D', 'use', 'V1', 'H'), oSpec('C', 'oxo', 'V1'), oSpec('B', 'two', 'V1', 'Bh'), oSpec('L', 'two', 'V2', 'Lh'), oSpec('E', 'oxo', 'V2'), oSpec('P', 'oxide', 'V2'), oSpec('A', 'two', 'V2', 'Ah'),
);
const M2 = { V1: v5, V2: v5 };

/* ---------- variant: two dimers close to the ring V4O12 ---------- */
/*
 * Upper half V1–Oa–V2, lower half V3–Oc–V4; the right edge (Ob, from V2 to V3) closes first, then the left one (Od, from V4 to V1).
 * T: V=O; M1, M3: V–O−; X2, X4: hydroxyls that give up H2, H4; L1, L3: hydroxyls that leave as water.
 * The left half of the picture is the right half turned by 180° about the z axis.
 */
const S = 1.69;
const OUT = S + 0.25;
const CORNER: Record<string, Vec3> = { V1: [-S, S, 0], V2: [S, S, 0], V3: [S, -S, 0], V4: [-S, -S, 0] };
const EDGE: Record<string, Vec3> = { Oa: [0, OUT, 0.567], Ob: [OUT, 0, -0.567], Oc: [0, -OUT, 0.567], Od: [-OUT, 0, -0.567] };
type Stage = 'before' | 'ts' | 'after';
/** oxygens and hydrogens around the donor vanadium (V2) and the attacked one (V3) of one edge, in the frame of the closed ring */
function edge(st: Stage): { X: Vec3; L: Vec3; H: Vec3; Lh: Vec3 } {
  const X = vfrom(CORNER.V2, st === 'ts' ? [0.8, 0, 0.6] : fill2(CORNER.V2, EDGE.Oa, EDGE.Ob).sort((a, b) => b[2] - a[2])[0], st === 'after' ? 1.68 : 1.79);
  const L = vfrom(CORNER.V3, st === 'ts' ? [0.72, 0.45, 0.53] : fill1(CORNER.V3, EDGE.Oc, ...fill2(CORNER.V3, EDGE.Oc, EDGE.Ob).map((d) => vadd(CORNER.V3, d))), st === 'ts' ? 2.15 : 1.8);
  return { X, L, H: st === 'ts' ? vadd(vmul(X, 0.5), vmul(L, 0.5)) : vfrom(X, [0.75, -0.25, 0.6], 0.97), Lh: vfrom(L, [0.8, 0.1, st === 'ts' ? -0.6 : 0.55], 0.97) };
}
const sphere = (use: (d: Vec3) => void) => {
  for (let el = -60; el <= 80; el += 5) for (let az = 0; az < 360; az += 5) use([Math.cos(el * D2R) * Math.cos(az * D2R), Math.cos(el * D2R) * Math.sin(az * D2R), Math.sin(el * D2R)]);
};
function ring(gap: number, tilt: number, right: Stage, left: Stage, w3: Vec3 | null, w1: Vec3 | null): Pos {
  const turn = (q: Vec3, up: boolean): Vec3 => {
    const f = (up ? -tilt : tilt) * D2R;
    const [x, y] = [q[0] - S, q[1]];
    return [S + x * Math.cos(f) - y * Math.sin(f), x * Math.sin(f) + y * Math.cos(f) + ((up ? 1 : -1) * gap) / 2, q[2]];
  };
  const c2 = (q: Vec3): Vec3 => [-q[0], -q[1], q[2]];
  const p: Pos = {};
  const put = (id: string, q: Vec3, up: boolean) => (p[id] = turn(q, up));
  for (const [V, a, b] of [['V1', 'Oa', 'Od'], ['V2', 'Oa', 'Ob'], ['V3', 'Oc', 'Ob'], ['V4', 'Oc', 'Od']]) {
    const up = V === 'V1' || V === 'V2';
    const [front, back] = fill2(CORNER[V], EDGE[a], EDGE[b]).sort((m, n) => n[2] - m[2]);
    put(V, CORNER[V], up);
    put('T' + V[1], vfrom(CORNER[V], back, 1.64), up);
    if (V === 'V1' || V === 'V3') put('M' + V[1], vfrom(CORNER[V], front, 1.68), up);
  }
  put('Oa', EDGE.Oa, true); put('Oc', EDGE.Oc, false); put('Ob', EDGE.Ob, true); put('Od', EDGE.Od, false);
  const water = (n: '1' | '3', w: Vec3) => {
    const [H, X] = n === '3' ? ['H2', p.X2] : ['H4', p.X4];
    Object.assign(p, { ['L' + n]: w, [H]: vfrom(w, vsub(X, w), 0.97), ['K' + n]: vfrom(w, bent(vsub(X, w), n === '3' ? [0.7, 0.35, 0.62] : [-0.8, -0.1, -0.6], 104.5), 0.97) });
  };
  const r = edge(right);
  put('X2', r.X, true);
  if (w3) water('3', w3);
  else { put('L3', r.L, false); put('K3', r.Lh, false); put('H2', r.H, true); }
  const l = edge(left);
  put('X4', c2(l.X), false);
  if (w1) water('1', w1);
  else { put('L1', c2(l.L), true); put('K1', c2(l.Lh), true); put('H4', c2(l.H), false); }
  // transition states: room for the leaving hydroxyl, and the donor hydroxyl 2.44 Å from it with the proton half way
  const share = (st: Stage, V: string, V2: string, X: string, L: string, M: string, H: string, br: [string, string]) => {
    if (st !== 'ts') return;
    let far = 0;
    const around = [V === 'V3' ? 'Oc' : 'Oa', br[1], L, 'T' + V[1]].map((o) => p[o]);
    sphere((d) => {
      const q = vfrom(p[V], d, 1.68);
      const m = Math.min(...around.map((o) => vlen(vsub(q, o))));
      if (m > far) [far, p[M]] = [m, q];
    });
    let best = 1e9;
    let pos = p[X];
    sphere((d) => {
      const q = vfrom(p[V2], d, 1.76);
      const near = Math.min(...['T' + V2[1], br[0], br[1]].map((o) => vlen(vsub(q, p[o]))));
      const c = Math.abs(vlen(vsub(q, p[L])) - 2.44) * 3 + 0.3 * vlen(vsub(q, p[X])) + Math.max(0, 2.6 - near) * 2;
      if (c < best) [best, pos] = [c, q];
    });
    p[X] = pos;
    p[H] = vmul(vadd(p[X], p[L]), 0.5);
  };
  share(right, 'V3', 'V2', 'X2', 'L3', 'M3', 'H2', ['Oa', 'Ob']);
  share(left, 'V1', 'V4', 'X4', 'L1', 'M1', 'H4', ['Oc', 'Od']);
  return p;
}
const W3: Vec3 = [5.4, -0.2, 1.6];
const W1: Vec3 = [-5.4, 0.2, 1.6];
const Q: Pos[] = [ring(2.6, 6, 'before', 'before', null, null), ring(0.55, 16, 'ts', 'before', null, null), ring(0.15, 18, 'after', 'before', W3, null), ring(0.05, 3.5, 'after', 'ts', vadd(W3, [0.2, 0, 0]), null), ring(0, 0, 'after', 'after', vadd(W3, [0.2, 0, 0]), W1)];
const VS = ['V1', 'V2', 'V3', 'V4'];
const m4 = Object.fromEntries(VS.map((v) => [v, v5]));
const ringBody: Partial<ReactionBody> = {
  equation: '2H₂V₂O₇²⁻ ⇌ V₄O₁₂⁴⁻ + 2H₂O',
  netCharge: -4,
  view: { target: [0, 0.2, 0], dir: [0.15, 0.2, 1], dist: 16 },
  simplified: '每次缩合的加成与失水画成同一步；V 的五配位中间体见“第一步”。溶剂水没有画出。',
  atoms: [
    ...VS.map((id) => ({ id, el: 'V' })), ...['Oa', 'Ob', 'Oc', 'Od', 'T1', 'T2', 'T3', 'T4', 'M1', 'M3', 'X2', 'X4', 'L1', 'L3'].map((id) => ({ id, el: 'O' })),
    ...['H2', 'H4', 'K1', 'K3'].map((id) => ({ id, el: 'H' })),
  ],
  bonds: [
    ...([['V1', 'Oa'], ['V2', 'Oa'], ['V3', 'Oc'], ['V4', 'Oc'], ['V2', 'Ob'], ['V4', 'Od'], ['V1', 'M1'], ['V3', 'M3'], ['V2', 'X2'], ['V4', 'X4'], ['V1', 'L1'], ['V3', 'L3'], ['X2', 'H2'], ['X4', 'H4'], ['L1', 'K1'], ['L3', 'K3']] as [string, string][]).map(([a, b]) => ({ a, b, o: 1 })),
    ...VS.map((v) => ({ a: v, b: 'T' + v[1], o: 2 })), { a: 'V3', b: 'Ob', o: 0 }, { a: 'V1', b: 'Od', o: 0 }, { a: 'L3', b: 'H2', o: 0 }, { a: 'L1', b: 'H4', o: 0 },
  ],
  lps: withSpec(
    [...['Oa', 'Oc', 'T1', 'T2', 'T3', 'T4', 'L1', 'L3'].flatMap((o) => oLps(o).slice(0, 2)), ...['Ob', 'Od', 'M1', 'M3'].flatMap((o) => oLps(o, 1)), ...['X2', 'X4'].flatMap((o) => oLps(o))],
    oSpec('Oa', 'two', 'V1', 'V2'), oSpec('Oc', 'two', 'V3', 'V4'), ...VS.map((v) => oSpec('T' + v[1], 'oxo', v)), oSpec('L1', 'two', 'V1', 'K1'), oSpec('L3', 'two', 'V3', 'K3'),
    oSpec('Ob', 'use', 'V2', 'V3'), oSpec('Od', 'use', 'V4', 'V1'), oSpec('M1', 'oxide', 'V1'), oSpec('M3', 'oxide', 'V3'), oSpec('X2', 'use', 'V2', 'H2'), oSpec('X4', 'use', 'V4', 'H4'),
  ),
  orbitals: [
    { id: 'd3', lobes: [{ at: 'Ob', toward: 'V3', len: 1.2, w: 0.75, ph: 1 }, ...dz2('V3', [0.1, 0.95, -0.3], 1, 1.2, 0.75)] },
    { id: 'd1', lobes: [{ at: 'Od', toward: 'V1', len: 1.2, w: 0.75, ph: 1 }, ...dz2('V1', [-0.1, -0.95, -0.3], 1, 1.2, 0.75)] },
  ],
  arrows: [
    { id: 'a3', from: { lp: 'Obc' }, to: { atom: 'V3' }, side: [-1, 0, 0] }, { id: 'l3', from: { bond: ['V3', 'L3'] }, to: { atom: 'L3' }, side: [1, -1, 0] },
    { id: 'p3', from: { lp: 'L3a' }, to: { atom: 'H2' }, side: [1, 0, 0] }, { id: 'x2', from: { bond: ['X2', 'H2'] }, to: { atom: 'X2' }, side: [1, 0, 0] },
    { id: 'a1', from: { lp: 'Odc' }, to: { atom: 'V1' }, side: [1, 0, 0] }, { id: 'l1', from: { bond: ['V1', 'L1'] }, to: { atom: 'L1' }, side: [-1, 1, 0] },
    { id: 'p1', from: { lp: 'L1a' }, to: { atom: 'H4' }, side: [-1, 0, 0] }, { id: 'x4', from: { bond: ['X4', 'H4'] }, to: { atom: 'X4' }, side: [-1, 0, 0] },
  ],
  keyframes: [
    {
      title: '两个二聚体 H₂V₂O₇²⁻', ep: 0, pos: Q[0], q: { Ob: '−', Od: '−', M1: '−', M3: '−' }, metals: m4, arrows: ['a3', 'l3', 'p3', 'x2'], orbs: ['d3'],
      text: '每个 V 仍是四面体。上面二聚体的一个 V–O⁻ 去接近下面二聚体的 V。', orb: 'O⁻ 的孤对电子与 V 的空 d 轨道同相重叠。V(V) 是 d⁰，有空轨道可以接受电子对。',
    },
    {
      title: '过渡态 1：形成第三个氧桥', ts: true, ep: 0.25, pos: Q[1], q: { Ob: 'δ−', X2: 'δ−', Od: '−', M1: '−', M3: '−' }, arrows: ['a3', 'l3', 'p3', 'x2'], orbs: ['d3'],
      bonds: { 'V3-Ob': 0.5, 'V3-L3': 0.5, 'X2-H2': 0.5, 'L3-H2': 0.5 }, lp: { Obc: 0.5, X2c: 0.5 },
      text: '与第一步相同：新的 V–O 键形成，一个羟基得到质子，变成水离开。', orb: '电子对进入 V 的空 d 轨道，V 暂时是五配位。',
    },
    {
      title: '链状四聚体 H₂V₄O₁₃⁴⁻', ep: 0.5, pos: Q[2], q: { X2: '−', Od: '−', M1: '−', M3: '−' }, metals: m4, arrows: ['a1', 'l1', 'p1', 'x4'], orbs: ['d1'],
      bonds: { 'V3-Ob': 1, 'V3-L3': 0, 'X2-H2': 0, 'L3-H2': 1 }, lp: { Obc: 0, X2c: 1 }, lpSpec: { ...oSpec('X2', 'oxide', 'V2'), ...oSpec('L3', 'two', 'K3', 'H2') },
      text: '四个 V 连成一条链，两端的 O⁻ 与 V 靠得很近，可以首尾相接。', orb: '链一端 O⁻ 的孤对电子与另一端 V 的空 d 轨道同相重叠。',
    },
    {
      title: '过渡态 2：关环', ts: true, ep: 0.75, pos: Q[3], q: { Od: 'δ−', X4: 'δ−', X2: '−', M1: '−', M3: '−' }, arrows: ['a1', 'l1', 'p1', 'x4'], orbs: ['d1'],
      bonds: { 'V1-Od': 0.5, 'V1-L1': 0.5, 'X4-H4': 0.5, 'L1-H4': 0.5 }, lp: { Odc: 0.5, X4c: 0.5 },
      text: '第四个氧桥形成，再放出一分子水。分子内关环不需要把两个物种聚到一起，熵上有利。', orb: '电子对进入 V 的空 d 轨道。',
    },
    {
      title: '产物：环状的 V₄O₁₂⁴⁻', ep: 1, pos: Q[4], q: { X4: '−', X2: '−', M1: '−', M3: '−' }, metals: m4,
      bonds: { 'V1-Od': 1, 'V1-L1': 0, 'X4-H4': 0, 'L1-H4': 1 }, lp: { Odc: 0, X4c: 1 }, lpSpec: { ...oSpec('X4', 'oxide', 'V4'), ...oSpec('L1', 'two', 'K1', 'H4') },
      text: '四个 VO₄ 四面体共用顶点，连成 V₄O₄ 八元环。每个 V 有两个端基 O，负电荷由它们共同分担，图中的 V=O 与 V–O⁻ 只是共振式之一。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.55, type: 'R', label: '2H₂V₂O₇²⁻' }, { id: 'TS1', x: 0.25, E: 0.82, type: 'TS', label: '成桥‡' }, { id: 'I', x: 0.5, E: 0.5, type: 'I', label: '链状四聚体' },
      { id: 'TS2', x: 0.75, E: 0.72, type: 'TS', label: '关环‡' }, { id: 'P', x: 1, E: 0.3, type: 'P', label: 'V₄O₁₂⁴⁻' },
    ],
  },
  caveats: [
    '**存在争议**：四聚体由哪些寡聚体、按什么顺序拼成，没有定论。溶液中单体、二聚体、四聚体和五聚体之间都在交换；图中按“两个二聚体相连，再关环”画出，只是一种可能。',
    '加成与失水画成同一步是简化；溶液中的质子多由水分子传递。',
    '环的形状和键长取典型值，能量图为定性示意。',
  ],
};

const arrows: ArrowDef[] = [
  { id: 'at', from: { lp: 'Obc' }, to: { atom: 'V2' }, side: [0, -1, 0] }, { id: 'op', from: { bond: ['V2', 'E'] }, to: { atom: 'E' }, side: [1, 0, 0] },
  { id: 'cl', from: { lp: 'Ec' }, to: { bond: ['V2', 'E'] }, side: [1, 0, 0] }, { id: 'lv', from: { bond: ['V2', 'L'] }, to: { atom: 'L' }, side: [1, 0, 0] },
  { id: 'ph', from: { lp: 'La' }, to: { atom: 'H' }, side: [0, 1, 0] }, { id: 'dh', from: { bond: ['D', 'H'] }, to: { atom: 'D' }, side: [0, 1, 0] },
];

const rx: Reaction = {
  id: 'vanadate-oligomers',
  module: 'condensation',
  equation: '4H₂VO₄⁻ ⇌ V₄O₁₂⁴⁻ + 4H₂O（先画第一步：2H₂VO₄⁻ ⇌ H₂V₂O₇²⁻ + H₂O）',
  netCharge: -2,
  view: { target: [-1.2, 0.6, 0], dir: [-0.34, 0.53, 0.77], dist: 12 },
  atoms, bonds, lps, arrows,
  orbitals: [
    { id: 'd', lobes: [{ at: 'Ob', toward: 'V2', len: 1.25, w: 0.8, ph: 1 }, ...dz2('V2', [-1, 0, 0], 1, 1.3, 0.8)] },
    { id: 'pt', lobes: protonOrbs('D', 'H', 'L', 0.85), nodes: [{ between: ['D', 'H'], r: 0.5 }] },
  ],
  keyframes: [
    {
      title: '反应物：两个 H₂VO₄⁻', ep: 0, pos: F[0], q: { Ob: '−', P: '−' }, metals: M2, arrows: ['at', 'op'], orbs: ['d'],
      text: '中性附近，钒酸根以 H₂VO₄⁻ 存在，V 周围是四面体。一个离子的 O⁻ 作亲核试剂，去进攻另一个离子的 V。',
      orb: 'V(V) 是 d⁰，d 轨道全空，可以接受电子对。O⁻ 的孤对电子与它的一个空 d 轨道同相重叠（定性示意）。',
    },
    {
      title: '过渡态 1：O 加到 V 上', ts: true, ep: 0.2, pos: F[1], q: { Ob: 'δ−', E: 'δ−', P: '−' }, arrows: ['at', 'op'], orbs: ['d'], bonds: { 'V2-Ob': 0.5, 'V2-E': 1.5 }, lp: { Obc: 0.5, Ec: 0.5 },
      text: 'V 比较大，周围有地方再容纳一个 O，所以先加成，不必先断开旧键。V=O 的 π 电子退到 O 上。', orb: '电子对从 O 进入 V 的空 d 轨道。',
    },
    {
      title: '五配位中间体', ep: 0.4, pos: F[2], q: { E: '−', P: '−' }, metals: M2, bonds: { 'V2-Ob': 1, 'V2-E': 1 }, lp: { Obc: 0, Ec: 1 }, lpSpec: oSpec('E', 'oxide', 'V2'),
      text: '三角双锥，新来的 O 在轴向。要离开的羟基还在赤道位置，它旁边就是另一个 V 上的 O–H。',
    },
    {
      title: '假旋转：羟基转到轴向', ep: 0.55, pos: F[3], q: { E: '−', P: '−' }, metals: M2, arrows: ['cl', 'lv', 'ph', 'dh'], orbs: ['pt'], lpSpec: oSpec('E', 'oxide', 'V2'),
      text: '五配位的 V 很容易变形：轴向与赤道向的配体互换位置，要离开的羟基转到轴向，那里的键较长、较弱。', orb: '羟基 O 的孤对电子与旁边 O–H 的 σ* 同相重叠，准备接过质子。',
    },
    {
      title: '过渡态 2：质子转移，水离开', ts: true, ep: 0.75, pos: F[4], q: { E: 'δ−', D: 'δ−', P: '−' }, arrows: ['cl', 'lv', 'ph', 'dh'], orbs: ['pt'], bonds: { 'V2-L': 0.5, 'V2-E': 1.5, 'D-H': 0.5, 'L-H': 0.5 }, lp: { Ec: 0.5, Dc: 0.5 },
      text: '经过六元环，羟基得到质子，变成好的离去基团 H₂O；同时 V=O 双键恢复。', orb: 'O–H 键的电子对留在原来的 O 上。',
    },
    {
      title: '产物：H₂V₂O₇²⁻ 与 H₂O', ep: 1, pos: F[5], q: { D: '−', P: '−' }, metals: M2, bonds: { 'V2-L': 0, 'V2-E': 2, 'D-H': 0, 'L-H': 1 }, lp: { Ec: 0, Dc: 1 }, lpSpec: { ...oSpec('E', 'oxo', 'V2'), ...oSpec('D', 'oxide', 'V1'), ...oSpec('L', 'two', 'Lh', 'H') },
      text: '两个四面体共用一个 O。氧化数没有变化，V 始终是 +5，这是缩合，不是氧化还原。继续缩合就得到环状的 V₄O₁₂⁴⁻（见右侧“看哪一段”）。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.4, type: 'R', label: '2H₂VO₄⁻' }, { id: 'TS1', x: 0.2, E: 0.68, type: 'TS', label: '加成‡' }, { id: 'I', x: 0.45, E: 0.55, type: 'I', label: '五配位' },
      { id: 'TS2', x: 0.75, E: 0.74, type: 'TS', label: '失水‡' }, { id: 'P', x: 1, E: 0.32, type: 'P', label: 'H₂V₂O₇²⁻ + H₂O' },
    ],
  },
  variantFactor: 'part',
  variants: { ring: ringBody },
  factors: [
    {
      id: 'part', label: '看哪一段',
      options: [
        { label: '第一步：二聚', text: '两个 H₂VO₄⁻ 缩合成 H₂V₂O₇²⁻，画出加成和失水的细节。' },
        { label: '二聚体拼成环', variant: 'ring', text: '两个 H₂V₂O₇²⁻ 缩合两次，得到环状的 V₄O₁₂⁴⁻。' },
      ],
    },
    {
      id: 'ph', label: '溶液的 pH',
      options: [
        { label: '接近中性', text: '主要是 H₂VO₄⁻ 和它的寡聚体，羟基可以得到质子变成水离开，缩合很快达到平衡。' },
        { label: '强碱性', dE: { TS1: 0.12, TS2: 0.1, P: 0.25, I: 0.1 }, text: '钒以 VO₄³⁻、HVO₄²⁻ 存在，负电荷多，互相排斥，又缺少能离开的羟基，所以主要是单体和少量二聚体。' },
        { label: '弱酸性', dE: { P: -0.12, TS2: -0.05 }, text: '进一步缩合成橙色的十钒酸根，例如 V₁₀O₂₈⁶⁻，其中 V 变成六配位。' },
      ],
    },
    {
      id: 'conc', label: '总钒浓度',
      options: [
        { label: '很稀', dE: { P: 0.12 }, text: '缩合使粒子数减少（不算水），稀溶液不利，单体占多数。' },
        { label: '较浓', dE: { P: -0.06 }, text: '平衡移向寡聚体，四聚体的比例增加得最快，因为它要用四个单体。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：从二聚体到四聚体的加成顺序没有定论；图中默认只画第一次缩合。',
    '失水这一步里，质子由分子内的羟基直接转移，还是由溶剂水传递，图中取前者；假旋转也没有对照到原始文献（待核实）。',
    'V–O 键按共价键画，V=O 与 V–O⁻ 只是共振式之一。键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
