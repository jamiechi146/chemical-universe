import type { Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, fill2, tet3, vadd, vdot, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { protonArrows, protonOrbs, type Pos } from '../helpers.ts';

/*
 * HNO2 + NH4+ → N2 + H2O + H3O+. Atoms: H1–O1–N1=O2 (nitrous acid), N2 with Ha, Hb, Hc, Hd (ammonium).
 * O1 leaves as water after the nitrosation and then carries every proton; in solution any water molecule can do this.
 *   1  N2–Hd → O1                  NH3 + H2O–NO+
 *   2  N2 → N1, O1 leaves          H3N–NO+ + H2O
 *   3  N2–Hc → O1                  H2N–N=O + H3O+
 *   4  O1–Hc → O2, N2–Ha → O1      HN=N–OH + H3O+
 *   5  O1–H1 → O2                  HN=N–OH2+ + H2O
 *   6  N2–Hb → O1, O2 leaves       N2 + H2O + H3O+
 * N1 stays at the origin, N2 on −x, O2 in the xy plane.
 */
const N1: Vec3 = [0, 0, 0];
const xy = (deg: number): Vec3 => [Math.cos(deg * D2R), Math.sin(deg * D2R), 0];
const U2 = xy(66); // N1 → O2
const U1: Vec3 = vnorm([0.45, -0.55, 0.7]); // N1 → O1
const at = (A: Vec3, d: Vec3, r: number) => vfrom(A, d, r);
const H = (A: Vec3, d: Vec3, r = 0.98) => vfrom(A, d, r);
/** point at r1 from A and r2 from B in the plane z = A[2], on the upper side */
function meet(A: Vec3, r1: number, B: Vec3, r2: number): Vec3 {
  const d = vsub(B, A);
  const L = Math.hypot(d[0], d[1]);
  const x = (r1 * r1 - r2 * r2 + L * L) / (2 * L);
  const y = Math.sqrt(r1 * r1 - x * x);
  const e: Vec3 = [d[0] / L, d[1] / L, 0];
  return vadd(A, vadd(vmul(e, x), vmul([e[1], -e[0], 0], y)));
}
/** three H directions on the far side of `axis`, with the roll that keeps them closest to `ref` */
function trio(axis: Vec3, ref: Vec3[]): Vec3[] {
  let best: Vec3[] = [];
  let top = -9;
  for (let r = 0; r < 360; r += 3) {
    const t = tet3(vmul(axis, -1), [0, 0.1, 1], r);
    const s = t.reduce((q, v, i) => q + vdot(v, ref[i]), 0);
    if (s > top) [top, best] = [s, t];
  }
  return best;
}

/* hydrogens of N2 in H3N–NO+: Ha up and back, Hb down, Hc up and to the front */
const T3 = tet3([-1, 0, 0], [0, 0.5, -0.87], 0).sort((p, q) => p[2] - q[2]); // back, middle, front
const [DA, DB, DC] = T3;
/* water on nitrous acid: Dd towards ammonium, D1 = O1–H1 */
const [Dd, X1, X2] = tet3(U1, [-0.6, -0.8, 0.1]);
const D1 = X1[0] > X2[0] ? X1 : X2;
const start = trio(vmul(Dd, -1), [DA, DB, DC]);
const mid = trio([1, 0.05, 0], [DA, DB, DC]);

const o1a = at(N1, U1, 1.43);
const o1b = at(N1, U1, 1.62);
const amm = (N: Vec3, d: Vec3[], r = 1.02): Pos => ({ N2: N, Ha: H(N, d[0], r), Hb: H(N, d[1], r), Hc: H(N, d[2], r) });
const nit = (no: number): Pos => ({ N1, O2: at(N1, U2, no) });

/* 0, 1: ammonium gives Hd to O1 */
const n0 = at(o1a, Dd, 2.95);
const n1 = at(at(N1, U1, 1.52), Dd, 2.55);
const f0: Pos = { ...nit(1.18), O1: o1a, H1: H(o1a, D1), ...amm(n0, start), Hd: H(n0, vmul(Dd, -1), 1.03) };
const o1t = at(N1, U1, 1.52);
const f1: Pos = { ...nit(1.16), O1: o1t, H1: H(o1t, D1), ...amm(n1, start), Hd: H(n1, vmul(Dd, -1), 1.28) };
/* 2: ammonia on the other side of N1 */
const f2: Pos = { ...nit(1.14), O1: o1b, H1: H(o1b, D1), Hd: H(o1b, Dd), ...amm([-3.0, -0.15, 0], mid) };
/* 3: attack on N1 */
const o3 = at(N1, U1, 2.25);
const f3: Pos = { ...nit(1.14), O1: o3, H1: H(o3, D1), Hd: H(o3, Dd), ...amm([-2.1, 0, 0], [DA, DB, DC]) };
/* 4, 5: water takes Hc (positions below, after 6) */
const n4: Vec3 = [-1.5, 0, 0];
/** hydrogens `ids` of O (its other partner lies opposite to `away`), turned and assigned so that they move as little as possible from `ref` */
function spin(O: Vec3, away: Vec3, ids: string[], ref: Pos): Pos {
  const old = ids.map((h) => vnorm(vsub(ref[h], ref.O1)));
  let best: Pos = {};
  let top = -9;
  for (let r = 0; r < 120; r += 3) {
    const t = tet3(away, [0, 0.1, 1], r);
    for (const [i, j] of [[0, 1], [1, 2], [2, 0], [1, 0], [2, 1], [0, 2]]) {
      const s = vdot(t[i], old[0]) + vdot(t[j], old[1]);
      if (s > top) [top, best] = [s, { [ids[0]]: H(O, t[i]), [ids[1]]: H(O, t[j]) }];
    }
  }
  return { O1: O, ...best };
}
/* 6, 7: nitrosamine and H3O+ in a six-membered ring; double proton shift */
const UA = xy(118);
const UB = xy(-119);
function ring(nn: number, no: number, r1: number, r2: number, ha: number, hc: number): Pos {
  const n: Vec3 = [-nn, 0, 0];
  const o2 = at(N1, U2, no);
  const o = meet(o2, r2, n, r1);
  const Ha = H(n, vnorm(vadd(UA, vmul(vnorm(vsub(o, n)), 0.8))), ha);
  const [p, q] = fill2(o, Ha, o2);
  const [front, back] = p[2] > q[2] ? [p, q] : [q, p];
  return { N1, O2: o2, N2: n, O1: o, Ha, Hb: H(n, UB, 1.01), Hc: H(o, vsub(o2, o), hc), H1: H(o, back), Hd: H(o, front) };
}
const f6 = ring(1.34, 1.23, 2.95, 2.75, 1.01, 1.0);
const f7 = ring(1.29, 1.3, 2.55, 2.45, 1.26, 1.22);
/* the water of 4 and 5 is turned towards its orientation in 6 */
const n5: Vec3 = [-1.42, 0, 0];
const o5 = at(n5, DC, 2.52);
const f5: Pos = { ...nit(1.2), ...spin(o5, DC, ['H1', 'Hd'], f6), ...amm(n5, [DA, DB, DC]), Hc: H(n5, DC, 1.25) };
const o4 = at(n4, DC, 3.0);
const half: Pos = { O1: [0, 0, 0], ...Object.fromEntries(['H1', 'Hd'].map((h) => [h, vadd(vnorm(vsub(f3[h], f3.O1)), vnorm(vsub(f5[h], f5.O1)))])) };
const f4: Pos = { ...nit(1.18), ...spin(o4, DC, ['H1', 'Hd'], half), ...amm(n4, [DA, DB, DC], 1.03) };
/* 8, 9: H3O+ in front of the OH group gives H1 */
const n8: Vec3 = [-1.24, 0, 0];
const diaz = (no: number, r: number, h1: number, ref: Pos): Pos => {
  const o2 = at(N1, U2, no);
  const Hc = H(o2, xy(140), 0.97);
  const [a, b] = fill2(o2, N1, Hc);
  const L = a[2] > b[2] ? a : b;
  const O = at(o2, L, r);
  return { N1, O2: o2, Hc, N2: n8, Hb: H(n8, xy(-108), 1.03), ...spin(O, L, ['Ha', 'Hd'], ref), H1: H(O, vmul(L, -1), h1) };
};
const f8 = diaz(1.38, 3.5, 1.0, f7);
const f9 = diaz(1.44, 2.45, 1.22, f8);
/* 10: HN=N–OH2+, water on its way to Hb */
const o2x = at(N1, U2, 1.6);
const HD = vnorm(vsub(f9.H1, f9.O2));
const w10: Vec3 = [-3.0, -1.8, 2.4];
const n10: Vec3 = [-1.21, 0, 0];
const hb10 = H(n10, xy(-110), 1.03);
const f10: Pos = { N1, O2: o2x, Hc: H(o2x, xy(140)), H1: H(o2x, HD), N2: n10, Hb: hb10, ...spin(w10, vnorm(vsub(w10, hb10)), ['Ha', 'Hd'], f9) };
/* 11: elimination; 12: products */
const n11: Vec3 = [-1.16, 0, 0];
const D11 = xy(-120);
const o11 = at(n11, D11, 2.5);
const o2y = at(N1, U2, 2.05);
const f11: Pos = { N1, O2: o2y, Hc: H(o2y, xy(140)), H1: H(o2y, HD), N2: n11, Hb: H(n11, D11, 1.28), ...spin(o11, D11, ['Ha', 'Hd'], f10) };
const n12: Vec3 = [-1.1, 0, 0];
const o12 = at(n12, D11, 3.4);
const o2z = at(N1, U2, 3.2);
const f12: Pos = { N1, O2: o2z, Hc: H(o2z, xy(140)), H1: H(o2z, HD), N2: n12, Hb: H(o12, vmul(D11, -1), 0.99), ...spin(o12, D11, ['Ha', 'Hd'], f11) };

const Y: Vec3 = [0, 1, 0];
const PI = xy(156); // across N1=O2, on the side of the incoming nitrogen

const rx: Reaction = {
  id: 'nitrite-ammonia',
  module: 'main-group-redox',
  equation: 'HNO₂ + NH₄⁺ → N₂ + H₂O + H₃O⁺',
  netCharge: 1,
  view: { target: [-0.6, 0.1, 0.8], dir: [-0.39, -0.29, 0.87], dist: 13 },
  atoms: [{ id: 'N1', el: 'N', lab: 'N' }, { id: 'O1', el: 'O', lab: 'O' }, { id: 'O2', el: 'O', lab: 'O' }, { id: 'H1', el: 'H', lab: 'H' }, { id: 'N2', el: 'N', lab: 'N' }, ...['Ha', 'Hb', 'Hc', 'Hd'].map((id) => ({ id, el: 'H', lab: 'H' }))],
  bonds: [
    { a: 'N1', b: 'O2', o: 2 }, { a: 'N1', b: 'O1', o: 1 }, { a: 'O1', b: 'H1', o: 1 }, ...['Ha', 'Hb', 'Hc', 'Hd'].map((b) => ({ a: 'N2', b, o: 1 })),
    { a: 'O1', b: 'Hd', o: 0 }, { a: 'N1', b: 'N2', o: 0 }, { a: 'O1', b: 'Hc', o: 0 }, { a: 'O1', b: 'Ha', o: 0 }, { a: 'O2', b: 'H1', o: 0 }, { a: 'O2', b: 'Hc', o: 0 }, { a: 'O1', b: 'Hb', o: 0 },
  ],
  lps: [
    { id: 'n1', atom: 'N1', opp: ['O1', 'O2'] }, { id: 'n2', atom: 'N2', toward: 'Hd', on: 0 },
    { id: 'w1', atom: 'O1', toward: 'Hd' }, { id: 'w2', atom: 'O1', opp: ['N1', 'H1', 'Hd'] }, { id: 'w3', atom: 'O1', toward: 'N1', on: 0 },
    { id: 'p1', atom: 'O2', away: 'N1', ang: 60, az: 0, hint: [1, 0, 0] }, { id: 'p2', atom: 'O2', away: 'N1', ang: 60, az: 180, hint: [1, 0, 0] }, { id: 'p3', atom: 'O2', toward: 'N1', on: 0 },
  ],
  orbitals: [
    { id: 'pt', lobes: protonOrbs('N2', 'Hd', 'O1', 0.85), nodes: [{ between: ['N2', 'Hd'], r: 0.5 }] },
    {
      id: 'ps', lobes: [
        { at: 'N2', toward: 'N1', len: 1.2, w: 0.8, ph: 1 }, { at: 'N1', dir: PI, len: 0.95, w: 0.65, ph: 1 }, { at: 'N1', dir: vmul(PI, -1), len: 0.95, w: 0.65, ph: -1 },
        { at: 'O2', dir: PI, len: 0.75, w: 0.5, ph: -1 }, { at: 'O2', dir: vmul(PI, -1), len: 0.75, w: 0.5, ph: 1 },
      ],
      nodes: [{ between: ['N1', 'O2'], r: 0.6 }],
    },
    {
      id: 'el', lobes: [
        { between: ['N2', 'Hb'], w: 0.6, ph: 1 }, { at: 'N1', away: 'O2', len: 0.9, w: 0.55, ph: 1 }, { at: 'N1', toward: 'O2', len: 0.6, w: 0.45, ph: -1 }, { at: 'O2', toward: 'N1', len: 0.6, w: 0.45, ph: 1 }, { at: 'O2', away: 'N1', len: 0.85, w: 0.55, ph: -1 },
      ],
      nodes: [{ between: ['N1', 'O2'], r: 0.6 }],
    },
  ],
  arrows: [
    ...protonArrows('N2', 'Hd', 'O1', 'w1', [-1, 0, 0]),
    { id: 'at', from: { lp: 'n2' }, to: { atom: 'N1' }, side: Y }, { id: 'lv', from: { bond: ['N1', 'O1'] }, to: { atom: 'O1' }, side: [1, 0.4, 0] },
    ...protonArrows('N2', 'Hc', 'O1', 'w3', [-1, 0, 0]),
    { id: 'r1', from: { lp: 'w2' }, to: { atom: 'Ha' }, side: [-1, 0, 0] }, { id: 'r2', from: { bond: ['N2', 'Ha'] }, to: { bond: ['N1', 'N2'] }, side: [-1, 0, 0.3] },
    { id: 'r3', from: { bond: ['N1', 'O2'] }, to: { atom: 'Hc' }, side: [1, 0, 0] }, { id: 'r4', from: { bond: ['O1', 'Hc'] }, to: { atom: 'O1' }, side: [1, 0.5, 0] },
    ...protonArrows('O1', 'H1', 'O2', 'p2', [1, 0, 0]),
    { id: 'e1', from: { lp: 'w3' }, to: { atom: 'Hb' }, side: [-1, 0, 0] }, { id: 'e2', from: { bond: ['N2', 'Hb'] }, to: { bond: ['N1', 'N2'] }, side: [1, -0.4, 0] }, { id: 'e3', from: { bond: ['N1', 'O2'] }, to: { atom: 'O2' }, side: [1, 0, 0] },
  ],
  keyframes: [
    {
      title: '反应物：HNO₂ 与 NH₄⁺', ep: 0, pos: f0, q: { N2: '+' }, arrows: ['O1Hd', 'N2Hd'], orbs: ['pt'],
      text: '亚硝酸盐遇酸先变成亚硝酸 HO–N=O。它的 OH 不是好的离去基团，要先得到一个质子。图中质子来自 NH₄⁺，溶液中 H₃O⁺ 更常见。',
      orb: 'OH 上 O 的孤对电子与 N–H 的 σ* 同相重叠。',
    },
    {
      title: '过渡态 1：质子转移', ts: true, ep: 0.07, pos: f1, q: { N2: 'δ+', O1: 'δ+' }, arrows: ['O1Hd', 'N2Hd'], orbs: ['pt'], bonds: { 'N2-Hd': 0.5, 'O1-Hd': 0.5 }, lp: { w1: 0.5, n2: 0.5 },
      text: 'NH₄⁺ 变成 NH₃，N 重新有了孤对电子。', orb: 'N–H 的电子对留给 N。',
    },
    {
      title: 'H₂O–NO⁺：NO⁺ 的载体', ep: 0.16, pos: f2, q: { O1: '+' }, arrows: ['at', 'lv'], orbs: ['ps'], bonds: { 'N2-Hd': 0, 'O1-Hd': 1 }, lp: { w1: 0, n2: 1 }, lpSpec: { n2: { toward: 'N1' } },
      text: 'O–N 键变得很弱，相当于一个水分子带着 NO⁺。NO⁺ 很少单独存在，总是由别的分子携带，这类物种就叫 NO⁺ 的载体。NH₃ 从另一侧进攻 N。',
      orb: 'NH₃ 的孤对电子（HOMO）与 N=O 的 π*（LUMO）同相重叠。π* 在 N 上的系数比在 O 上大，所以进攻点是 N。',
    },
    {
      title: '过渡态 2：亚硝化（决速步）', ts: true, ep: 0.26, pos: f3, q: { N2: 'δ+', O1: 'δ+' }, arrows: ['at', 'lv'], orbs: ['ps'], bonds: { 'N1-N2': 0.5, 'N1-O1': 0.5 }, lp: { n2: 0.5, w3: 0.5 }, lpSpec: { n1: { opp: ['N2', 'O2'] } },
      text: 'N–N 键形成，水同时离开。', orb: '电子流进空轨道，N–O 键断开。',
    },
    {
      title: 'H₃N–N=O⁺ 与 H₂O', ep: 0.35, pos: f4, q: { N2: '+' }, arrows: ['O1Hc', 'N2Hc'], bonds: { 'N1-N2': 1, 'N1-O1': 0 }, lp: { n2: 0, w3: 1 }, lpSpec: { w3: { toward: 'Hc' }, w2: { opp: ['H1', 'Hd', 'Hc'] } },
      text: 'N 接上 NO 以后带正电荷，N–H 的酸性很强，质子马上被水拿走。',
    },
    {
      title: '过渡态 3：失去质子', ts: true, ep: 0.41, pos: f5, q: { N2: 'δ+', O1: 'δ+' }, arrows: ['O1Hc', 'N2Hc'], bonds: { 'N2-Hc': 0.5, 'O1-Hc': 0.5 }, lp: { n2: 0.5, w3: 0.5 }, lpSpec: { n2: { toward: 'Hc' } },
      text: '这类质子转移非常快。',
    },
    {
      title: '亚硝胺 H₂N–N=O 与 H₃O⁺', ep: 0.5, pos: f6, q: { O1: '+' }, arrows: ['r1', 'r2', 'r3', 'r4'], bonds: { 'N2-Hc': 0, 'O1-Hc': 1 }, lp: { n2: 1, w3: 0 }, lpSpec: { n2: { perp: ['N1', 'Ha'] }, w2: { toward: 'Ha' } },
      text: '如果 N 上是两个烷基，没有 H，反应就停在亚硝胺这一步。这里 N 上还有 H，可以继续：H₃O⁺ 把一个质子交给 O，同时从 N 上拿走一个质子。',
    },
    {
      title: '过渡态 4：质子接力', ts: true, ep: 0.58, pos: f7, q: { O1: 'δ+' }, arrows: ['r1', 'r2', 'r3', 'r4'], bonds: { 'O1-Hc': 0.5, 'O2-Hc': 0.5, 'N2-Ha': 0.5, 'O1-Ha': 0.5, 'N1-N2': 1.5, 'N1-O2': 1.5 }, lp: { w2: 0.5, w1: 0.5 }, lpSpec: { w1: { toward: 'Hc' } },
      text: '双键从 N=O 移到 N=N。质子不能直接从 N 跳到 O，要靠水分子传递。',
    },
    {
      title: 'HN=N–OH 与 H₃O⁺', ep: 0.67, pos: f8, q: { O1: '+' }, arrows: ['O2H1', 'O1H1'], bonds: { 'O1-Hc': 0, 'O2-Hc': 1, 'N2-Ha': 0, 'O1-Ha': 1, 'N1-N2': 2, 'N1-O2': 1 }, lp: { w2: 0, w1: 1 },
      lpSpec: { n2: { opp: ['N1', 'Hb'] }, w1: { opp: ['Ha', 'H1', 'Hd'] }, p1: { opp: ['N1', 'H1', 'Hc'] }, p2: { toward: 'H1' } },
      text: '有机化学中叫重氮酸。N 与 N 之间已经是双键，只差去掉一个水分子就能变成 N₂。',
    },
    {
      title: '过渡态 5：OH 得到质子', ts: true, ep: 0.74, pos: f9, q: { O1: 'δ+', O2: 'δ+' }, arrows: ['O2H1', 'O1H1'], bonds: { 'O1-H1': 0.5, 'O2-H1': 0.5 }, lp: { p2: 0.5, w3: 0.5 }, lpSpec: { w3: { toward: 'H1' } },
      text: '又一次把 OH 变成好的离去基团 H₂O。',
    },
    {
      title: 'HN=N–OH₂⁺ 与 H₂O', ep: 0.82, pos: f10, q: { O2: '+' }, arrows: ['e1', 'e2', 'e3'], orbs: ['el'], bonds: { 'O1-H1': 0, 'O2-H1': 1 }, lp: { p2: 0, w3: 1 }, lpSpec: { w3: { toward: 'Hb' }, w1: { opp: ['Ha', 'Hd', 'Hb'] } },
      text: 'N–H 键和 N–O 键在 N=N 的两侧，方向反平行，正好可以像 E2 消除那样一起断开。',
      orb: 'N–H 的 σ 成键电子与 N–O 的 σ* 在同一侧平行，同相重叠，电子可以直接流过去，形成 N、N 之间的第三条键。',
    },
    {
      title: '过渡态 6：放出 N₂', ts: true, ep: 0.89, pos: f11, q: { O1: 'δ+', O2: 'δ+' }, arrows: ['e1', 'e2', 'e3'], orbs: ['el'], bonds: { 'N2-Hb': 0.5, 'O1-Hb': 0.5, 'N1-N2': 2.5, 'N1-O2': 0.5 }, lp: { w3: 0.5, p3: 0.5 },
      text: '水拿走 N 上最后一个质子，另一侧的水离开。', orb: 'N≡N 正在形成。',
    },
    {
      title: '产物：N₂、H₂O 与 H₃O⁺', ep: 1, pos: f12, q: { O1: '+' }, bonds: { 'N2-Hb': 0, 'O1-Hb': 1, 'N1-N2': 3, 'N1-O2': 0 }, lp: { w3: 0, p3: 1 }, lpSpec: { n1: { away: 'N2', ang: 0 }, n2: { away: 'N1', ang: 0 }, p1: { opp: ['H1', 'Hc', 'N1'] } },
      text: 'NH₄⁺ 中的 N 从 −3 升到 0，HNO₂ 中的 N 从 +3 降到 0，两者在 N₂ 中相遇，叫归中反应。N≡N 键极强，放出 N₂ 后不能回头。实验室常用加热 NH₄Cl 与 NaNO₂ 溶液的方法制取少量 N₂。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: 'HNO₂ + NH₄⁺' }, { id: 'TS1', x: 0.07, E: 0.74, type: 'TS', label: '‡' }, { id: 'I1', x: 0.16, E: 0.7, type: 'I', label: 'H₂O–NO⁺ + NH₃' },
      { id: 'TS2', x: 0.26, E: 0.95, type: 'TS', label: '亚硝化‡' }, { id: 'I2', x: 0.35, E: 0.6, type: 'I', label: 'H₃N–NO⁺' }, { id: 'TS3', x: 0.41, E: 0.64, type: 'TS', label: '‡' }, { id: 'I3', x: 0.5, E: 0.46, type: 'I', label: 'H₂N–N=O' },
      { id: 'TS4', x: 0.58, E: 0.6, type: 'TS', label: '接力‡' }, { id: 'I4', x: 0.67, E: 0.45, type: 'I', label: 'HN=N–OH' }, { id: 'TS5', x: 0.74, E: 0.55, type: 'TS', label: '‡' }, { id: 'I5', x: 0.82, E: 0.5, type: 'I', label: 'HN=N–OH₂⁺' },
      { id: 'TS6', x: 0.89, E: 0.56, type: 'TS', label: '放出 N₂‡' }, { id: 'P', x: 1, E: 0.05, type: 'P', label: 'N₂ + H₂O + H₃O⁺' },
    ],
  },
  factors: [
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: '弱酸性', text: '既有 HNO₂ 可以变成 NO⁺ 的载体，又还有少量 NH₃，反应最顺利，仍需加热。' },
        { label: '强酸性', dE: { TS2: 0.04, I1: 0.1 }, text: 'NO⁺ 的载体多了，但 NH₃ 几乎全部变成 NH₄⁺。NH₄⁺ 没有孤对电子，不能进攻。两种影响大致抵消，HNO₂ 自身又会分解放出 NO。' },
        { label: '中性、碱性', dE: { TS1: 0.24, I1: 0.26, TS2: 0.22 }, text: '亚硝酸以 NO₂⁻ 存在，它既带负电荷，又没有好的离去基团，反应几乎不发生。所以 NaNO₂ 与 NH₄Cl 的冷溶液可以共存。' },
      ],
    },
    {
      id: 'car', label: 'NO⁺ 的载体',
      options: [
        { label: 'H₂O–NO⁺', text: '亚硝酸浓度很低时的主要载体，离去的是水。' },
        { label: 'N₂O₃', dE: { TS2: -0.05 }, text: '亚硝酸较浓、酸性较弱时，两个 HNO₂ 脱水生成 N₂O₃（ON–NO₂），离去的是 NO₂⁻。这时反应速率与 HNO₂ 浓度的平方成正比。' },
        { label: 'NOCl、NOBr', dE: { TS2: -0.08 }, text: '溶液中有 Cl⁻ 或 Br⁻ 时生成少量 NOX，离去的是卤离子。所以卤离子能加快亚硝化。' },
      ],
    },
    {
      id: 'am', label: '含氮的反应物',
      options: [
        { label: 'NH₃', text: 'N 上的 H 全部失去，最后得到 N₂。' },
        { label: '芳香伯胺 ArNH₂', jump: 'organic/sandmeyer', text: '前几步相同，但最后没有 H 可失去，停在重氮盐 Ar–N≡N⁺。它是合成芳香化合物的重要中间体。' },
        { label: '仲胺 R₂NH', text: 'N 上没有第二个 H，停在亚硝胺 R₂N–N=O。许多亚硝胺是致癌物。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：亚硝化试剂的实际形式随条件变化，可能是 H₂O–NO⁺、NO⁺、N₂O₃ 或 NOX。图中画 H₂O–NO⁺，因为它最简单，也容易看出 NO⁺ 是怎样被携带的。',
    '为了原子守恒，图中由反应中放出的同一个水分子传递全部质子；溶液中由许多水分子接力完成。几次质子转移的先后和是否同时进行没有逐一核对（待核实）。',
    'H₂O–NO⁺ 中的 O–N 键实际上比图中更长，更接近 NO⁺ 与水的弱结合。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
