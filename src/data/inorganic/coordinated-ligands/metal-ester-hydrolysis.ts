import type { AtomDef, BondDef, LpDef, LpMode, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, bent, fill1, fill2, tet3, vadd, vcross, vfrom, vlen, vlerp, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * [Co(en)2(H2NCH2CO2CH3)]3+ + OH− → [Co(en)2(H2NCH2CO2)]2+ + CH3OH, external OH− on the chelated ester.
 *   1  OH− adds to Cc from above the chelate ring   2  the tetrahedral intermediate expels CH3O−   3  CH3O− takes the proton
 * Built with the chelate ring in the xy plane (Ok on +x, Ng near −y; the two en ligands on +y/+z and −x/−z), then turned.
 */
const O0: Vec3 = [0, 0, 0];
const Z: Vec3 = [0, 0, 1];
const at = (deg: number, r: number): Vec3 => [r * Math.cos(deg * D2R), r * Math.sin(deg * D2R), 0];
/** en between the directions d1 and d2: atoms p1, p2 (N), p3, p4 (C) and their hydrogens a, b */
function en(p: string, d1: Vec3, d2: Vec3): Pos {
  const m = vnorm(vadd(d1, d2));
  const t = vnorm(vsub(d1, d2));
  const n = vcross(d1, d2);
  const P = (a: number, b: number, c: number) => vadd(vadd(vmul(m, a), vmul(t, b)), vmul(n, c));
  const N1 = P(1.433, 1.337, 0), N2 = P(1.433, -1.337, 0), C1 = P(2.75, 0.7, 0.28), C2 = P(2.75, -0.7, -0.28);
  const o: Pos = { [p + 1]: N1, [p + 2]: N2, [p + 3]: C1, [p + 4]: C2 };
  const hs = (k: string, c: Vec3, a: Vec3, b: Vec3, r: number) => fill2(c, a, b).forEach((u, i) => (o[k + 'ab'[i]] = vfrom(c, u, r)));
  hs(p + 1, N1, O0, C1, 1.02); hs(p + 2, N2, O0, C2, 1.02); hs(p + 3, C1, N1, C2, 1.09); hs(p + 4, C2, N2, C1, 1.09);
  return o;
}
const enAtoms = (p: string): AtomDef[] => [1, 2, 3, 4].flatMap((i) => [{ id: `${p}${i}`, el: i < 3 ? 'N' : 'C' }, { id: `${p}${i}a`, el: 'H' }, { id: `${p}${i}b`, el: 'H' }]);
const enBonds = (p: string): BondDef[] => [
  { a: 'Co', b: `${p}1`, o: 1, dative: `${p}1` }, { a: 'Co', b: `${p}2`, o: 1, dative: `${p}2` }, { a: `${p}1`, b: `${p}3`, o: 1 }, { a: `${p}2`, b: `${p}4`, o: 1 }, { a: `${p}3`, b: `${p}4`, o: 1 },
  ...[1, 2, 3, 4].flatMap((i) => ['a', 'b'].map((h) => ({ a: `${p}${i}`, b: `${p}${i}${h}`, o: 1 }))),
];
const EN: Pos = { ...en('P', [0, 1, 0], Z), ...en('Q', [-1, 0, 0], [0, 0, -1]) };

/** chelate ring: distances Co–Ok, Ok–Cc and the angle Co–Ok–Cc; Ca closes the ring (Cc–Ca 1.51, Ca–N 1.48) */
function ring(co: number, ok: number, ang: number): Pos {
  const Ok: Vec3 = [co, 0, 0];
  const Ng = at(-85, 1.95);
  const Cc = vadd(Ok, at(180 + ang, ok));
  const d = vsub(Ng, Cc);
  const L = vlen(d);
  const x = (1.51 ** 2 - 1.48 ** 2 + L * L) / (2 * L);
  const u = vnorm(d);
  const Ca = vadd(vadd(Cc, vmul(u, x)), vmul([-u[1], u[0], 0], Math.sqrt(1.51 ** 2 - x * x)));
  const p: Pos = { Co: O0, Ok, Ng, Cc, Ca, ...EN };
  fill2(Ng, O0, Ca).forEach((h, i) => (p['Hn' + 'ab'[i]] = vfrom(Ng, h, 1.02)));
  fill2(Ca, Ng, Cc).forEach((h, i) => (p['Hc' + 'ab'[i]] = vfrom(Ca, h, 1.09)));
  return p;
}
const out = (r: Pos) => fill1(r.Cc, r.Ok, r.Ca);
/** the two tetrahedral directions at Cc: [above, below] the ring */
const faces = (r: Pos): [Vec3, Vec3] => {
  const [a, b] = fill2(r.Cc, r.Ok, r.Ca);
  return a[2] > b[2] ? [a, b] : [b, a];
};
/** OCH3 with O at Oe and the C–O bond along d */
function ome(Oe: Vec3, d: Vec3): Pos {
  const Ce = vfrom(Oe, d, 1.43);
  const p: Pos = { Oe, Ce };
  tet3(d, Z, 0).forEach((h, i) => (p[`He${i + 1}`] = vfrom(Ce, h, 1.09)));
  return p;
}
const oh = (O: Vec3, d: Vec3, r = 0.97): Pos => ({ Oh: O, Hh: vfrom(O, vnorm(d), r) });
const back = (r: Pos, O: Vec3) => vnorm(vsub(r.Cc, O));

const r0 = ring(1.93, 1.24, 115);
const r1 = ring(1.92, 1.28, 114);
const r2 = ring(1.9, 1.36, 112);
const r3 = ring(1.91, 1.3, 113);
const r4 = ring(1.93, 1.25, 115);
const r6 = ring(1.9, 1.29, 115);
const HO: Vec3 = [0.55, 0.35, 0.76];
/* ester oxygen: in the ring plane, then below it */
const e0 = vfrom(r0.Cc, out(r0), 1.31);
const e1 = vfrom(r1.Cc, vlerp(out(r1), faces(r1)[1], 0.45), 1.34);
const e2 = vfrom(r2.Cc, faces(r2)[1], 1.43);
const e3 = vfrom(r3.Cc, faces(r3)[1], 2.0);
const mid = (r: Pos, O: Vec3, k: number) => bent(back(r, O), vlerp(vsub(r.Ok, r.Cc), out(r), k), 116);
/* acid: OH in the plane, its proton pointing down to the methoxide */
const o4 = vfrom(r4.Cc, out(r4), 1.31);
const w = vnorm(vadd(vmul(out(r4), 0.36), vmul(Z, -0.93)));
const o6 = vfrom(r6.Cc, out(r6), 1.23);
const dC = vnorm(vadd(vmul(out(r4), 0.93), vmul(Z, -0.36)));
/** the ring is built in the xy plane and then turned so that its normal points up (y): attack comes from above */
const turn = (p: Pos): Pos => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, [v[0], v[2], -v[1]] as Vec3]));
const YY: Vec3 = [0, 1, 0];
const DOWN: Vec3 = [0, -1, 0];
/* O–H turned sideways while OCH3 leaves, so that it does not meet the methyl group */
const side3: Vec3 = vnorm([0.6 * out(r3)[0] - 0.8 * out(r3)[1], 0.6 * out(r3)[1] + 0.8 * out(r3)[0], 0.25]);
const F: Pos[] = [
  { ...r0, ...ome(e0, mid(r0, e0, 0)), ...oh(vfrom(r0.Cc, [0.12, -0.05, 1], 3.1), HO) },
  { ...r1, ...ome(e1, mid(r1, e1, 0.2)), ...oh(vfrom(r1.Cc, vlerp(Z, faces(r1)[0], 0.4), 2.0), HO) },
  { ...r2, ...ome(e2, mid(r2, e2, 0.6)), ...oh(vfrom(r2.Cc, faces(r2)[0], 1.42), HO) },
  { ...r3, ...ome(e3, mid(r3, e3, 0.9)), ...oh(vfrom(r3.Cc, vlerp(faces(r3)[0], out(r3), 0.5), 1.36), side3) },
  { ...r4, ...ome(vfrom(o4, w, 2.75), dC), ...oh(o4, w, 0.99) },
  { ...r4, ...ome(vfrom(o4, w, 2.45), dC), ...oh(o4, w, 1.22) },
  { ...r6, ...ome(vfrom(o6, w, 3.0), dC), Oh: o6, Hh: vfrom(o6, w, 2.03) },
].map(turn);

const co3: MetalState = { ox: 3, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const m = { Co: co3 };
const TI: Record<string, LpMode> = { ok1: { tet: ['Cc', 'Co'], k: 0 }, ok2: { tet: ['Cc', 'Co'], k: 1 } };
const freeOe: Record<string, LpMode> = { oe1: { tet: ['Hh', 'Ce'], k: 0 }, oe2: { tet: ['Hh', 'Ce'], k: 1 }, oe3: { toward: 'Hh' } };
const lps: LpDef[] = [
  { id: 'ok1', atom: 'Ok', opp: ['Cc', 'Co'] }, { id: 'ok2', atom: 'Ok', tet: ['Cc', 'Co'], k: 1, on: 0 },
  { id: 'oe1', atom: 'Oe', tet: ['Cc', 'Ce'], k: 0 }, { id: 'oe2', atom: 'Oe', tet: ['Cc', 'Ce'], k: 1 }, { id: 'oe3', atom: 'Oe', toward: 'Cc', on: 0 },
  { id: 'oh1', atom: 'Oh', toward: 'Cc' }, { id: 'oh2', atom: 'Oh', tet: ['Cc', 'Hh'], k: 0 }, { id: 'oh3', atom: 'Oh', tet: ['Cc', 'Hh'], k: 1 },
];

const rx: Reaction = {
  id: 'metal-ester-hydrolysis',
  module: 'coordinated-ligands',
  equation: '[Co(en)₂(H₂NCH₂CO₂CH₃)]³⁺ + OH⁻ → [Co(en)₂(H₂NCH₂CO₂)]²⁺ + CH₃OH',
  netCharge: 2,
  view: { target: [1, -0.6, 0], dir: [0.25, 0.42, 0.87], dist: 15 },
  atoms: [
    { id: 'Co', el: 'Co' }, { id: 'Ng', el: 'N' }, { id: 'Hna', el: 'H' }, { id: 'Hnb', el: 'H' }, { id: 'Ca', el: 'C' }, { id: 'Hca', el: 'H' }, { id: 'Hcb', el: 'H' }, { id: 'Cc', el: 'C' }, { id: 'Ok', el: 'O' },
    { id: 'Oe', el: 'O' }, { id: 'Ce', el: 'C' }, { id: 'He1', el: 'H' }, { id: 'He2', el: 'H' }, { id: 'He3', el: 'H' }, { id: 'Oh', el: 'O' }, { id: 'Hh', el: 'H' }, ...enAtoms('P'), ...enAtoms('Q'),
  ],
  bonds: [
    { a: 'Co', b: 'Ng', o: 1, dative: 'Ng' }, { a: 'Co', b: 'Ok', o: 1, dative: 'Ok' }, { a: 'Ng', b: 'Hna', o: 1 }, { a: 'Ng', b: 'Hnb', o: 1 }, { a: 'Ng', b: 'Ca', o: 1 }, { a: 'Ca', b: 'Hca', o: 1 }, { a: 'Ca', b: 'Hcb', o: 1 },
    { a: 'Ca', b: 'Cc', o: 1 }, { a: 'Cc', b: 'Ok', o: 2, ref: 'Ca' }, { a: 'Cc', b: 'Oe', o: 1 }, { a: 'Oe', b: 'Ce', o: 1 }, ...[1, 2, 3].map((i) => ({ a: 'Ce', b: `He${i}`, o: 1 })),
    { a: 'Cc', b: 'Oh', o: 0, ref: 'Ca' }, { a: 'Oh', b: 'Hh', o: 1 }, { a: 'Oe', b: 'Hh', o: 0 }, ...enBonds('P'), ...enBonds('Q'),
  ],
  lps,
  spectators: [...enAtoms('P'), ...enAtoms('Q')].map((a) => a.id),
  simplified: '酯基取最小的甲酯；溶剂水没有画出。',
  fields: [{ metal: 'Co', z: 'P2', x: 'Ok', ligands: [...['P1', 'P2', 'Q1', 'Q2', 'Ng'].map((a) => ({ a, s: 1, r0: 1.96 })), { a: 'Ok', s: 0.8, p: 0.12, r0: 1.92 }] }],
  orbitals: [
    {
      id: 'add', nodes: [{ between: ['Cc', 'Ok'], r: 0.65 }],
      lobes: [
        { at: 'Oh', toward: 'Cc', len: 1.25, w: 0.8, ph: 1 }, { at: 'Cc', dir: YY, len: 1.2, w: 0.8, ph: 1 }, { at: 'Cc', dir: DOWN, len: 1.2, w: 0.8, ph: -1 },
        { at: 'Ok', dir: YY, len: 0.8, w: 0.55, ph: -1 }, { at: 'Ok', dir: DOWN, len: 0.8, w: 0.55, ph: 1 },
      ],
    },
    {
      id: 'ti', nodes: [{ between: ['Cc', 'Oe'], r: 0.6 }],
      lobes: [
        { at: 'Ok', dir: YY, len: 0.9, w: 0.55, ph: 1 }, { at: 'Cc', away: 'Oe', len: 0.95, w: 0.6, ph: 1 }, { at: 'Cc', toward: 'Oe', len: 0.5, w: 0.36, ph: -1 }, { at: 'Oe', toward: 'Cc', len: 0.5, w: 0.36, ph: 1 }, { at: 'Oe', away: 'Cc', len: 0.8, w: 0.5, ph: -1 },
      ],
    },
  ],
  arrows: [
    { id: 'a1', from: { lp: 'oh1' }, to: { atom: 'Cc' }, side: [1, 0, 0] }, { id: 'p1', from: { bond: ['Cc', 'Ok'] }, to: { atom: 'Ok' }, side: [0.6, 0.5, -0.6] },
    { id: 'c2', from: { lp: 'ok2' }, to: { bond: ['Cc', 'Ok'] }, side: [0.6, 0.5, -0.6] }, { id: 'l2', from: { bond: ['Cc', 'Oe'] }, to: { atom: 'Oe' }, side: [1, 0, 0] },
    { id: 'b3', from: { lp: 'oe3' }, to: { atom: 'Hh' }, side: [-1, 0, 0] }, { id: 'l3', from: { bond: ['Oh', 'Hh'] }, to: { bond: ['Cc', 'Oh'] }, side: [-0.4, 0, 1] }, { id: 'p3', from: { bond: ['Cc', 'Ok'] }, to: { atom: 'Ok' }, side: [0.6, 0.5, -0.6] },
  ],
  keyframes: [
    {
      title: '反应物：螯合的甘氨酸甲酯与 OH⁻', ep: 0, pos: F[0], q: { Co: '3+', Oh: '−' }, metals: m, arrows: ['a1', 'p1'], orbs: ['add'],
      text: '氨基酸酯用 N 和羰基 O 同时配位，与 Co 形成五元环。羰基 O 把孤对电子给了 Co³⁺，C=O 被强烈极化，碳上的正电荷变大。OH⁻ 从环平面的上方进攻。',
      orb: 'OH⁻ 的孤对电子（HOMO）与 C=O 的 π*（LUMO）同相重叠。π* 在 C 上的瓣较大；O 配位以后 π* 的能量降低，重叠更有效。',
    },
    {
      title: '过渡态 1：OH⁻ 加成', ts: true, ep: 0.2, pos: F[1], q: { Co: '3+', Oh: 'δ−', Ok: 'δ−' }, arrows: ['a1', 'p1'], orbs: ['add'], bonds: { 'Cc-Oh': 0.5, 'Cc-Ok': 1.5 }, lp: { oh1: 0.5, ok2: 0.5 },
      text: '新的 C–O 键形成，C=O 的 π 电子移到 O 上。OH⁻ 带负电荷，配合物带正电荷，两者互相吸引，这也有利于反应。', orb: '电子流进 π*。',
    },
    {
      title: '四面体中间体', ep: 0.4, pos: F[2], q: { Co: '3+', Ok: '−' }, metals: m, arrows: ['c2', 'l2'], orbs: ['ti'], bonds: { 'Cc-Oh': 1, 'Cc-Ok': 1 }, lp: { oh1: 0, ok2: 1 }, lpSpec: TI,
      text: '碳变成 sp³。普通酯水解时，这个 O⁻ 只能靠溶剂稳定；这里它直接连着 Co³⁺，所以中间体稳定得多。', orb: 'O⁻ 的孤对电子推回，重新形成 C=O；同时电子进入 C–OCH₃ 的 σ*，这根键断开。',
    },
    {
      title: '过渡态 2：CH₃O⁻ 离开', ts: true, ep: 0.56, pos: F[3], q: { Co: '3+', Ok: 'δ−', Oe: 'δ−' }, arrows: ['c2', 'l2'], orbs: ['ti'], bonds: { 'Cc-Oe': 0.5, 'Cc-Ok': 1.5 }, lp: { ok2: 0.5, oe3: 0.5 }, lpSpec: TI,
      text: 'C=O 重新形成，C–OCH₃ 键断开。断的是酰基与 O 之间的键，O–CH₃ 键不变。', orb: '电子流进 C–O 的 σ*。',
    },
    {
      title: '配位的羧酸与 CH₃O⁻', ep: 0.7, pos: F[4], q: { Co: '3+', Oe: '−' }, metals: m, arrows: ['b3', 'l3', 'p3'], bonds: { 'Cc-Oe': 0, 'Cc-Ok': 2 }, lp: { ok2: 0, oe3: 1 }, lpSpec: { ...freeOe, ok1: { opp: ['Cc', 'Co'] } },
      text: '羧酸配位后酸性更强，质子立刻被 CH₃O⁻（或溶液中的 OH⁻）夺走。',
    },
    {
      title: '过渡态 3：质子转移', ts: true, ep: 0.8, pos: F[5], q: { Co: '3+', Oe: 'δ−', Ok: 'δ−' }, arrows: ['b3', 'l3', 'p3'], bonds: { 'Oe-Hh': 0.5, 'Oh-Hh': 0.5, 'Cc-Oh': 1.5, 'Cc-Ok': 1.5 }, lp: { oe3: 0.5, ok2: 0.5 }, lpSpec: freeOe,
      text: '几乎没有能垒。',
    },
    {
      title: '产物：甘氨酸根螯合物与 CH₃OH', ep: 1, pos: F[6], q: { Co: '3+', Ok: '−' }, metals: m, bonds: { 'Oe-Hh': 1, 'Oh-Hh': 0, 'Cc-Oh': 2, 'Cc-Ok': 1 }, lp: { oe3: 0, ok2: 1 },
      lpSpec: { ...freeOe, ...TI, oh2: { away: 'Cc', ang: 60, az: 0, hint: [1, 0, 0] }, oh3: { away: 'Cc', ang: 60, az: 180, hint: [1, 0, 0] } },
      text: '甘氨酸根带负电荷，与 Co³⁺ 结合得很牢，留在金属上。Co(III) 惰性，产物不再离开，所以每个 Co 只能用一次，不是催化剂。Cu²⁺、Zn²⁺ 等活泼的离子能放开产物，才可能催化。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.58, type: 'R', label: '螯合酯 + OH⁻' }, { id: 'TS1', x: 0.2, E: 0.82, type: 'TS', label: '加成‡' }, { id: 'I1', x: 0.4, E: 0.5, type: 'I', label: '四面体' }, { id: 'TS2', x: 0.56, E: 0.68, type: 'TS', label: 'CH₃O⁻ 离开‡' },
      { id: 'I2', x: 0.7, E: 0.4, type: 'I', label: '配位羧酸' }, { id: 'TS3', x: 0.8, E: 0.44, type: 'TS', label: '‡' }, { id: 'P', x: 1, E: 0.08, type: 'P', label: '甘氨酸根 + CH₃OH' },
    ],
  },
  factors: [
    {
      id: 'mode', label: '酯怎样与金属结合',
      options: [
        { label: 'N 和 C=O 都配位', text: 'C=O 直接连着 Co³⁺，被活化得最强。' },
        { label: '只有 N 配位', dE: { TS1: 0.08, I1: 0.18, TS2: 0.14 }, text: '金属只能隔着几根键吸引电子，活化作用小得多。Miessler 指出，对活泼的 M²⁺ 离子，究竟是哪一种方式往往难以确定。' },
        { label: '不配位的酯', dE: { TS1: 0.14, I1: 0.3, TS2: 0.24, I2: 0.1, TS3: 0.1 }, jump: 'organic/acyl-substitution', text: '机理相同，仍是加成–消除，但没有金属稳定中间体，慢几个数量级。' },
      ],
    },
    {
      id: 'nu', label: 'OH⁻ 从哪里来',
      options: [
        { label: '溶液中的 OH⁻', text: '分子间进攻，速率与 OH⁻ 的浓度成正比。图中画的是这一种。' },
        { label: '同一个 Co 上的 OH⁻', dE: { R: 0.04, TS1: -0.04 }, text: '酯只用 N 配位，旁边（顺位）的 OH⁻ 直接进攻羰基 C，分子内反应，不必再碰撞一次。[Co(trien)(H₂O)(OH)]²⁺ 水解肽时，两条路径都有可能，各占多少随底物而变。' },
      ],
    },
    {
      id: 'lg', label: '离去基团',
      options: [
        { label: '–OCH₃（酯）', text: 'CH₃O⁻ 是可以接受的离去基团。' },
        { label: '–NHR（酰胺、肽）', dE: { R: -0.04, TS1: 0.05, TS2: 0.2 }, text: 'RNH⁻ 的碱性太强，很难直接离开，要先得到质子变成 RNH₂。离去这一步更慢，常常成为决速步。N 端第一个氨基酸就这样从肽链上切下来，并留在 Co 上。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：配位水解有两条路径——溶液中的 OH⁻ 进攻螯合的羰基，或同一金属上的 OH⁻ 分子内进攻。教材两条都列出，图中只画前一条。',
    '加成与离去哪一步更慢，随离去基团和酸碱度而变，图中只是示意；所引论文只读到题录（待核实）。',
    '质子也可以由溶液中的 OH⁻ 夺走，图中为了原子守恒由 CH₃O⁻ 完成。',
    '羧酸根的两根 C–O 键有部分双键性质，图中只画一个共振式。键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
