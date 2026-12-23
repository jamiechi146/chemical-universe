import type { AtomDef, BondDef, Lobe, LpDef, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { protonOrbs, sigmaStar, waterLps, type Pos } from '../helpers.ts';

/*
 * 2 NO2 + H2O → HNO3 + HNO2. Units: N1(O1,O2), N2(O3,O4), water W(Wa,Wb).
 *   default (nitrosyl nitrate): N1–O3 bond → O2N–O–NO; W attacks N2, nitrate N1(O1,O2,O3) leaves; Wa goes to O3
 *                               → HNO3 = N1 O1 O2 O3 Wa, HNO2 = N2 O4 W Wb
 *   variant (symmetric N2O4):   N1–N2 bond; W attacks N2, nitrite N1(O1,O2) leaves; Wa goes to O1
 *                               → HNO2 = N1 O2 O1 Wa, HNO3 = N2 O3 O4 W Wb
 * One resonance structure (integer orders) is drawn for each nitro group, so that every arrow can be counted.
 */
const rad = Math.PI / 180;
const pol = (a: number): Vec3 => [Math.cos(a * rad), Math.sin(a * rad), 0];

/* ---------- default: O3 near the origin, O3→N2→W along +x, N1 below left ---------- */
interface G { o3?: Vec3; n1: number; a1?: number; an?: number; n2: number; o4: number; w: number; w2?: Vec3; r1?: number; aw?: Vec3; bw?: Vec3 }
const HA: Vec3 = vnorm([0.25, -0.93, 0.28]);
const HB: Vec3 = vnorm([0.35, 0.55, 0.76]);
const f = (g: G): Pos => {
  const O3: Vec3 = g.o3 ?? [0, 0, 0];
  const an = g.an ?? -110; // direction from O3 to N1
  const N1 = vfrom(O3, pol(an), g.n1);
  const N2: Vec3 = [g.n2, 0, 0];
  const W: Vec3 = [g.w, 0, 0];
  const a = g.a1 ?? 67; // half of the O1–N1–O2 angle
  return { O3, N1, O1: vfrom(N1, pol(an - a), g.r1 ?? 1.19), O2: vfrom(N1, pol(an + a), g.r1 ?? 1.19), N2, O4: vfrom(N2, pol(g.o4), 1.18), W, Wa: vfrom(W, HA, 0.97), Wb: vfrom(W, HB, 0.97) };
};
/** nitrate moved under the water so that O3 can take Wa: O3 at distance q from W, Wa at distance h */
const DN: Vec3 = vnorm([0.25, -0.97, 0]);
const pt = (q: number, h: number, w: number, n2: number, nr = 1.27): Pos => {
  const W: Vec3 = [w, 0, 0];
  const O3 = vfrom(W, DN, q);
  const p = f({ o3: O3, n1: nr, a1: 60, an: -140, n2, o4: 110, w, r1: 1.23 });
  return { ...p, Wa: vfrom(W, DN, h), Wb: vfrom(W, HB, 0.97) };
};
const F: Pos[] = [
  f({ n1: 3.1, n2: 1.19, o4: 46, w: 4.9 }),
  f({ n1: 2.1, n2: 1.27, o4: 55, w: 4.7 }),
  f({ n1: 1.5, a1: 65, n2: 1.42, o4: 70, w: 4.2 }),
  f({ o3: [-0.35, -0.1, 0], n1: 1.33, a1: 61, n2: 1.55, o4: 92, w: 3.45, r1: 1.21 }),
  f({ o3: [-1.3, -1.3, 0], n1: 1.26, a1: 60, n2: 1.7, o4: 108, w: 3.3, r1: 1.24 }),
  pt(2.6, 1.0, 3.2, 1.65),
  pt(2.42, 1.21, 3.15, 1.66, 1.31),
  pt(2.75, 1.79, 3.1, 1.68, 1.4),
];

/* ---------- lone pairs ---------- */
const term = (o: string, n: string, ref: string): LpDef[] => [{ id: o + 'a', atom: o, away: n, ang: 60, az: 0, ref }, { id: o + 'b', atom: o, away: n, ang: 60, az: 180, ref }];
const third = (o: string, n: string, ref: string, on: number): LpDef => ({ id: o + 'c', atom: o, perp: [n, ref], on });
const at = (id: string, el: string): AtomDef => ({ id, el });
const O = (a: string, b: string, o: number, ref?: string): BondDef => ({ a, b, o, ref });
const RAD = { radicals: ['N1', 'N2'], exceptions: { N1: 'radical', N2: 'radical' } as const };
const base: BondDef[] = [O('N1', 'O1', 2, 'O2'), O('N1', 'O2', 1), O('N2', 'O4', 2), O('N2', 'O3', 1), O('W', 'Wa', 1), O('W', 'Wb', 1), O('N2', 'W', 0)];

/* ---------- variant: symmetric N2O4, N–N along x, molecular plane xz, water comes from +y ---------- */
const no2 = (N: Vec3, axis: Vec3, inpl: Vec3, half: number, r: number): [Vec3, Vec3] => {
  const u = vmul(vnorm(axis), -Math.cos(half * rad));
  const s = vmul(vnorm(inpl), Math.sin(half * rad));
  return [vfrom(N, vadd(u, s), r), vfrom(N, vadd(u, vmul(s, -1)), r)];
};
interface H { n1: Vec3; ax1?: Vec3; in1?: Vec3; r1?: number; h1?: number; n2: number; drop?: number; back?: number; r2?: number; w: Vec3; wa?: Vec3; hw?: number }
const Z: Vec3 = [0, 0, -1];
const BA: Vec3 = vnorm([-0.75, 0.38, 0.54]);
const BB: Vec3 = vnorm([0.79, 0.35, 0.5]);
const s = (h: H): Pos => {
  const N2: Vec3 = [h.n2, 0, 0];
  const [O1, O2] = no2(h.n1, h.ax1 ?? [1, 0, 0], h.in1 ?? Z, h.h1 ?? 67, h.r1 ?? 1.19);
  // O3, O4: symmetric about the xy plane, bent down by `drop` when water has arrived
  const dx = h.back ?? Math.cos(67 * rad);
  const dy = -(h.drop ?? 0);
  const dz = Math.sqrt(1 - dx * dx - dy * dy);
  return {
    N1: h.n1, O1, O2, N2, O3: vfrom(N2, [dx, dy, -dz], h.r2 ?? 1.19), O4: vfrom(N2, [dx, dy, dz], h.r2 ?? 1.19),
    W: h.w, Wa: vfrom(h.w, h.wa ?? BA, h.hw ?? 0.97), Wb: vfrom(h.w, BB, 0.97),
  };
};
/* nitrite turned so that O1 points at Wa */
const W4: Vec3 = [1.25, 1.5, 0];
const UA: Vec3 = vnorm([-0.8, 0.45, 0.4]);
const AX: Vec3 = [0.914, 0, 0.405];
const IN: Vec3 = [0.405, 0, -0.914];
const O1dir = vnorm(vadd(vmul(AX, -Math.cos(57.5 * rad)), vmul(IN, Math.sin(57.5 * rad))));
const turn = (q: number, h: number, r1 = 1.24): Pos => s({ n1: vfrom(vfrom(W4, UA, q), O1dir, -r1), ax1: AX, in1: IN, h1: 57.5, r1, n2: 0.95, drop: 0.42, back: 0.1, r2: 1.21, w: W4, wa: UA, hw: h });
const S: Pos[] = [
  s({ n1: [-2.1, 0, 0], n2: 1.6, w: [1.9, 3.5, 0] }),
  s({ n1: [-1.4, 0, 0], n2: 1.15, w: [1.7, 3.3, 0] }),
  s({ n1: [-0.875, 0, 0], n2: 0.875, w: [1.3, 2.9, 0] }),
  s({ n1: [-1.25, -0.1, 0], h1: 62, r1: 1.21, n2: 0.9, drop: 0.22, back: 0.28, w: [1.25, 1.95, 0] }),
  s({ n1: [-2.2, -0.1, 0], h1: 57.5, r1: 1.24, n2: 0.95, drop: 0.42, back: 0.1, r2: 1.21, w: W4 }),
  turn(2.6, 1.0),
  turn(2.42, 1.21),
  turn(2.75, 1.79, 1.3),
];
const symmetric: Partial<ReactionBody> = {
  equation: '2NO₂ + H₂O → HNO₃ + HNO₂（经对称的 N₂O₄）',
  view: { target: [0, 1.4, 0], dir: [-0.25, 0.3, 1], dist: 11 },
  bonds: [...base, O('N1', 'N2', 0), O('O1', 'Wa', 0)].map((b) => (b.a === 'N1' && b.b === 'O1' ? { ...b, o: 1, ref: undefined } : b.a === 'N1' && b.b === 'O2' ? { ...b, o: 2, ref: 'O1' } : b)),
  lps: [
    { id: 's1', atom: 'N1', toward: 'N2', e: 1 }, { id: 'n1', atom: 'N1', opp: ['O1', 'O2'], on: 0 }, { id: 's2', atom: 'N2', toward: 'N1', e: 1 },
    ...term('O1', 'N1', 'O2'), third('O1', 'N1', 'O2', 1), ...term('O2', 'N1', 'O1'), ...term('O3', 'N2', 'O4'), third('O3', 'N2', 'O4', 1), ...term('O4', 'N2', 'O3'),
    ...waterLps('W', 'N2'), { id: 'W3', atom: 'W', toward: 'Wa', on: 0 },
  ],
  orbitals: [
    { id: 'so', lobes: [...(['N1', 'N2'] as const).flatMap((n, i): Lobe[] => [{ at: n, dir: [i ? -1 : 1, 0, 0], len: 1.3, w: 0.9, ph: 1 }, { at: n, dir: [i ? 1 : -1, 0, 0], len: 0.5, w: 0.4, ph: -1 }])] },
    {
      id: 'pi', lobes: [
        { at: 'W', toward: 'N2', len: 1.2, w: 0.8, ph: 1 }, { at: 'N2', dir: [0, 1, 0], len: 1.15, w: 0.8, ph: 1 }, { at: 'N2', dir: [0, -1, 0], len: 1.1, w: 0.8, ph: -1 },
        ...(['O3', 'O4'] as const).flatMap((o): Lobe[] => [{ at: o, dir: [0, 1, 0], len: 0.75, w: 0.55, ph: -1 }, { at: o, dir: [0, -1, 0], len: 0.75, w: 0.55, ph: 1 }]),
      ],
    },
    { id: 'pt', lobes: protonOrbs('W', 'Wa', 'O1', 0.85), nodes: [{ between: ['W', 'Wa'], r: 0.5 }] },
  ],
  arrows: [
    { id: 'h1', from: { lp: 's1' }, to: { bond: ['N1', 'N2'] }, side: [0, 1, 0], half: true }, { id: 'h2', from: { lp: 's2' }, to: { bond: ['N1', 'N2'] }, side: [0, -1, 0], half: true },
    { id: 'at', from: { lp: 'W1' }, to: { atom: 'N2' }, side: [1, 0, 0] }, { id: 'lv', from: { bond: ['N1', 'N2'] }, to: { atom: 'N1' }, side: [0, 1, 0] },
    { id: 'p1', from: { lp: 'O1c' }, to: { atom: 'Wa' }, side: [0, 1, 0] }, { id: 'p2', from: { bond: ['W', 'Wa'] }, to: { atom: 'W' }, side: [0, 1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：两个 NO₂ 与水', ep: 0, pos: S[0], q: { N1: '+', O1: '−', N2: '+', O3: '−' }, ...RAD, arrows: ['h1', 'h2'], orbs: ['so'],
      text: '两个 NO₂ 用 N 对着 N 结合，这是气相中最主要的二聚方式。', orb: '两个 SOMO 都以 N 为主，头对头同相重叠。',
    },
    {
      title: '过渡态 1：N–N 键形成', ts: true, ep: 0.14, pos: S[1], q: { N1: '+', O1: '−', N2: '+', O3: '−' }, arrows: ['h1', 'h2'], orbs: ['so'], bonds: { 'N1-N2': 0.5 }, lp: { s1: 0.5, s2: 0.5 },
      text: '几乎没有能垒。', orb: '两个单电子进入 N–N 的成键轨道。',
    },
    {
      title: '对称的 N₂O₄', ep: 0.3, pos: S[2], q: { N1: '+', O1: '−', N2: '+', O3: '−' }, arrows: ['at', 'lv'], orbs: ['pi'], bonds: { 'N1-N2': 1 }, lp: { s1: 0, s2: 0 },
      text: 'N₂O₄ 是平面形分子，水从平面的上方进攻其中一个 N。两个 N 相同，电荷分布对称，都不是很强的亲电中心。', orb: '水的孤对电子与 N₂O₄ 的 π*（LUMO）在 N 上同相重叠。',
    },
    {
      title: '过渡态 2：水进攻 N（决速步）', ts: true, ep: 0.48, pos: S[3], q: { W: 'δ+', N1: 'δ−' }, arrows: ['at', 'lv'], orbs: ['pi'], bonds: { 'N2-W': 0.5, 'N1-N2': 0.5 }, lp: { W1: 0.5, n1: 0.5 }, lpSpec: { n1: { toward: 'N2' } },
      text: 'N–N 键断开，电子对归离去的 NO₂⁻；水接到留下的 NO₂⁺ 上。N 的周围较拥挤，计算给出的能垒较高。', orb: '电子流向 N，N–N 键随之断开。',
    },
    {
      title: 'H₂ONO₂⁺ 与 NO₂⁻', ep: 0.62, pos: S[4], q: { N2: '+', O3: '−', W: '+', O1: '−' }, bonds: { 'N2-W': 1, 'N1-N2': 0 }, lp: { W1: 0, n1: 1 }, lpSpec: { n1: { opp: ['O1', 'O2'] }, W2: { opp: ['N2', 'Wa', 'Wb'] } },
      text: '一个 N 得到电子，氧化数从 +4 降到 +3；另一个 N 失去电子，升到 +5。H₂ONO₂⁺ 是质子化的硝酸，酸性极强。',
    },
    {
      title: 'NO₂⁻ 转到能接质子的位置', ep: 0.72, pos: S[5], q: { N2: '+', O3: '−', W: '+', O1: '−' }, arrows: ['p1', 'p2'], orbs: ['pt'], lpSpec: { O1c: { toward: 'Wa' }, O1a: { tet: ['N1', 'Wa'], k: 0 }, O1b: { tet: ['N1', 'Wa'], k: 1 } },
      text: '溶液里周围的水也可以先把质子接走。', orb: 'NO₂⁻ 中 O 的孤对电子与 O–H 的 σ* 同相重叠。',
    },
    {
      title: '过渡态 3：质子转移', ts: true, ep: 0.84, pos: S[6], q: { N2: '+', O3: '−', W: 'δ+', O1: 'δ−' }, arrows: ['p1', 'p2'], orbs: ['pt'], bonds: { 'W-Wa': 0.5, 'O1-Wa': 0.5 }, lp: { O1c: 0.5, W3: 0.5 },
      text: '质子从 O 移到另一个 O，几乎没有能垒。', orb: 'O–H 的电子对留给原来的 O。',
    },
    {
      title: '产物：HNO₃ 与 HNO₂', ep: 1, pos: S[7], q: { N2: '+', O3: '−' }, bonds: { 'W-Wa': 0, 'O1-Wa': 1 }, lp: { O1c: 0, W3: 1 }, lpSpec: { W2: { tet: ['N2', 'Wb'], k: 0 }, W3: { tet: ['N2', 'Wb'], k: 1 } },
      text: '产物与经 ONONO₂ 的途径相同。HNO₃ 是强酸，在水中随即电离成 H₃O⁺ 和 NO₃⁻。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: '2NO₂ + H₂O' }, { id: 'TS1', x: 0.14, E: 0.62, type: 'TS', label: '‡' }, { id: 'I1', x: 0.3, E: 0.42, type: 'I', label: 'N₂O₄' }, { id: 'TS2', x: 0.48, E: 0.92, type: 'TS', label: '水进攻 N‡' },
      { id: 'I2', x: 0.67, E: 0.52, type: 'I', label: 'H₂ONO₂⁺ + NO₂⁻' }, { id: 'TS3', x: 0.84, E: 0.55, type: 'TS', label: '质子转移‡' }, { id: 'P', x: 1, E: 0.24, type: 'P', label: 'HNO₃ + HNO₂' },
    ],
  },
};

const rx: Reaction = {
  id: 'no2-water',
  module: 'main-group-redox',
  equation: '2NO₂ + H₂O → HNO₃ + HNO₂',
  netCharge: 0,
  view: { target: [1.0, -1.5, 0], dir: [0.1, 0.12, 1], dist: 12 },
  atoms: [at('N1', 'N'), at('O1', 'O'), at('O2', 'O'), at('N2', 'N'), at('O3', 'O'), at('O4', 'O'), at('W', 'O'), at('Wa', 'H'), at('Wb', 'H')],
  bonds: [...base, O('N1', 'O3', 0), O('O3', 'Wa', 0)],
  lps: [
    { id: 's1', atom: 'N1', toward: 'O3', e: 1 }, { id: 's2', atom: 'N2', opp: ['O3', 'O4'], e: 1 }, { id: 'n2', atom: 'N2', opp: ['O3', 'O4'], on: 0 },
    ...term('O1', 'N1', 'O2'), ...term('O2', 'N1', 'O1'), third('O2', 'N1', 'O1', 1), ...term('O3', 'N2', 'O4'), { id: 'O3c', atom: 'O3', toward: 'N1' }, ...term('O4', 'N2', 'O3'),
    ...waterLps('W', 'N2'), { id: 'W3', atom: 'W', toward: 'Wa', on: 0 },
  ],
  orbitals: [
    {
      id: 'so', lobes: [
        { at: 'N1', toward: 'O3', len: 1.3, w: 0.9, ph: 1 }, { at: 'N1', away: 'O3', len: 0.5, w: 0.4, ph: -1 }, { at: 'O3', toward: 'N1', len: 1.05, w: 0.75, ph: 1 }, { at: 'O3', away: 'N1', len: 0.8, w: 0.6, ph: -1 },
        { at: 'N2', dir: pol(-67), len: 1.1, w: 0.8, ph: -1 }, { at: 'N2', dir: pol(113), len: 0.5, w: 0.4, ph: 1 },
      ],
    },
    sigmaStar('sn', 'W', 'N2', 'O3', 0.95),
    { id: 'pt', lobes: protonOrbs('W', 'Wa', 'O3', 0.85), nodes: [{ between: ['W', 'Wa'], r: 0.5 }] },
  ],
  arrows: [
    { id: 'h1', from: { lp: 's1' }, to: { bond: ['N1', 'O3'] }, side: [-1, 0, 0], half: true }, { id: 'h2', from: { lp: 'O3c' }, to: { bond: ['N1', 'O3'] }, side: [1, 0, 0], half: true }, { id: 'h3', from: { lp: 'O3c' }, to: { atom: 'N2' }, side: [0, -1, 0], half: true },
    { id: 'at', from: { lp: 'W1' }, to: { atom: 'N2' }, side: [0, -1, 0] }, { id: 'lv', from: { bond: ['N2', 'O3'] }, to: { atom: 'O3' }, side: [0, 1, 0] },
    { id: 'p1', from: { lp: 'O3c' }, to: { atom: 'Wa' }, side: [-1, 0, 0] }, { id: 'p2', from: { bond: ['W', 'Wa'] }, to: { atom: 'W' }, side: [1, 0, 0] },
  ],
  keyframes: [
    {
      title: '反应物：两个 NO₂ 与水', ep: 0, pos: F[0], q: { N1: '+', O2: '−', N2: '+', O3: '−' }, ...RAD, arrows: ['h1', 'h2', 'h3'], orbs: ['so'],
      text: '两个 NO₂ 除了 N 对 N，也可以由一个的 N 对着另一个的 O 结合。NO₂ 有几个共振结构，图中各取一个，便于数清电子。', orb: 'NO₂ 的 SOMO 主要在 N 上，O 上也有一部分，所以 N 与 O 之间也能同相重叠。',
    },
    {
      title: '过渡态 1：N–O 键形成', ts: true, ep: 0.14, pos: F[1], q: { N1: '+', O2: '−', N2: 'δ+', O3: 'δ−' }, arrows: ['h1', 'h2', 'h3'], orbs: ['so'], bonds: { 'N1-O3': 0.5 }, lp: { s1: 0.5, O3c: 0.5, s2: 0.5, n2: 0.5 },
      text: '左边 N 的单电子与右边 O 的一个电子配成 N–O 键，O 的另一个电子转给右边的 N，与那里的单电子配对。', orb: '两个单电子合成一对。',
    },
    {
      title: '异构体 ONONO₂（硝酸亚硝酰）', ep: 0.3, pos: F[2], q: { N1: '+', O2: '−' }, arrows: ['at', 'lv'], orbs: ['sn'], bonds: { 'N1-O3': 1 }, lp: { s1: 0, s2: 0, O3c: 0, n2: 1 }, lpSpec: { O3a: { tet: ['N1', 'N2'], k: 0 }, O3b: { tet: ['N1', 'N2'], k: 1 } },
      text: '它比对称的 N₂O₄ 不稳定，但电荷分布不均匀，接近 NO⁺ 与 NO₃⁻ 连在一起，右边的 N 是很好的亲电中心。', orb: '水的孤对电子与 N–O 的 σ* 在 N 外侧同相重叠；NO₃⁻ 是很好的离去基团，所以这个 σ* 能量低。',
    },
    {
      title: '过渡态 2：水进攻 N（决速步）', ts: true, ep: 0.48, pos: F[3], q: { N1: '+', O2: '−', W: 'δ+', O3: 'δ−' }, arrows: ['at', 'lv'], orbs: ['sn'], bonds: { 'N2-W': 0.5, 'N2-O3': 0.5 }, lp: { W1: 0.5, O3c: 0.5 }, lpSpec: { O3c: { toward: 'N2' }, O3a: { away: 'N1', ang: 80, az: 90 }, O3b: { away: 'N1', ang: 80, az: 270 } },
      text: 'NO⁺ 从 NO₃⁻ 转给水，NO₃⁻ 带着电子对离开。', orb: '电子流进 σ*，N–O 键断开。',
    },
    {
      title: 'H₂ONO⁺ 与 NO₃⁻', ep: 0.62, pos: F[4], q: { N1: '+', O2: '−', O3: '−', W: '+' }, bonds: { 'N2-W': 1, 'N2-O3': 0 }, lp: { W1: 0, O3c: 1 },
      lpSpec: { O3a: { away: 'N1', ang: 60, az: 0, ref: 'O2' }, O3b: { away: 'N1', ang: 60, az: 180, ref: 'O2' }, O3c: { perp: ['N1', 'O2'] }, W2: { opp: ['N2', 'Wa', 'Wb'] }, n2: { opp: ['O4', 'W'] } },
      text: '歧化已经完成：NO₃⁻ 中的 N 是 +5，H₂ONO⁺ 中的 N 是 +3，原来都是 +4。H₂ONO⁺ 中的 N–OH₂ 键很弱，也可以看成水合的 NO⁺。',
    },
    {
      title: 'NO₃⁻ 移到能接质子的位置', ep: 0.72, pos: F[5], q: { N1: '+', O2: '−', O3: '−', W: '+' }, arrows: ['p1', 'p2'], orbs: ['pt'], lpSpec: { O3c: { toward: 'Wa' }, O3a: { tet: ['N1', 'Wa'], k: 0 }, O3b: { tet: ['N1', 'Wa'], k: 1 } },
      text: '溶液里接质子的主要是周围的水；图中让 NO₃⁻ 接受，以便直接看到 HNO₃。', orb: 'O 的孤对电子与 O–H 的 σ* 同相重叠。',
    },
    {
      title: '过渡态 3：质子转移', ts: true, ep: 0.84, pos: F[6], q: { N1: '+', O2: '−', O3: 'δ−', W: 'δ+' }, arrows: ['p1', 'p2'], orbs: ['pt'], bonds: { 'W-Wa': 0.5, 'O3-Wa': 0.5 }, lp: { O3c: 0.5, W3: 0.5 },
      text: '质子从 O 移到另一个 O，几乎没有能垒。', orb: 'O–H 的电子对留给原来的 O。',
    },
    {
      title: '产物：HNO₃ 与 HNO₂', ep: 1, pos: F[7], q: { N1: '+', O2: '−' }, bonds: { 'W-Wa': 0, 'O3-Wa': 1 }, lp: { O3c: 0, W3: 1 }, lpSpec: { W2: { tet: ['N2', 'Wb'], k: 0 }, W3: { tet: ['N2', 'Wb'], k: 1 } },
      text: 'HNO₃ 是强酸，在水中随即电离成 H₃O⁺ 和 NO₃⁻；HNO₂ 是弱酸，大部分以分子存在，但不稳定，会继续歧化放出 NO。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: '2NO₂ + H₂O' }, { id: 'TS1', x: 0.14, E: 0.68, type: 'TS', label: '‡' }, { id: 'I1', x: 0.3, E: 0.52, type: 'I', label: 'ONONO₂' }, { id: 'TS2', x: 0.48, E: 0.76, type: 'TS', label: '水进攻 N‡' },
      { id: 'I2', x: 0.67, E: 0.48, type: 'I', label: 'H₂ONO⁺ + NO₃⁻' }, { id: 'TS3', x: 0.84, E: 0.51, type: 'TS', label: '质子转移‡' }, { id: 'P', x: 1, E: 0.24, type: 'P', label: 'HNO₃ + HNO₂' },
    ],
  },
  variantFactor: 'iso',
  variants: { sym: symmetric },
  factors: [
    {
      id: 'iso', label: 'N₂O₄ 的哪种异构体',
      options: [
        { label: 'ONONO₂', text: '量少，但接近 NO⁺NO₃⁻，水进攻它的能垒低。' },
        { label: '对称的 O₂N–NO₂', variant: 'sym', text: '量多，但水进攻它的能垒高得多。产物相同。' },
      ],
    },
    {
      id: 'fate', label: 'HNO₂ 的去向',
      options: [
        { label: '冷的稀溶液', text: 'HNO₂ 能保留一段时间，得到 HNO₃ 与 HNO₂ 各一半。' },
        { label: '温热或浓溶液', dE: { P: -0.06 }, text: 'HNO₂ 继续歧化：3HNO₂ → HNO₃ + 2NO + H₂O。两步相加（第一步乘 3）得到课本上的总反应 3NO₂ + H₂O → 2HNO₃ + NO。' },
        { label: '通入空气', dE: { P: -0.12 }, jump: 'no-oxidation', text: '放出的 NO 被 O₂ 氧化成 NO₂，再与水反应。工业制硝酸就这样循环，使 N 几乎全部变成 HNO₃。' },
        { label: '用 NaOH 溶液吸收', dE: { P: -0.15 }, text: '两种酸都被中和，得到 NO₃⁻ 与 NO₂⁻：2NO₂ + 2OH⁻ → NO₃⁻ + NO₂⁻ + H₂O。NO₂⁻ 在碱性溶液中稳定，不再放出 NO。' },
      ],
    },
    {
      id: 'where', label: '反应的场所',
      options: [
        { label: '水中或潮湿的表面', text: '水分子稳定分开的正负离子，还能传递质子，反应容易进行。' },
        { label: '干净的气相', dE: { TS2: 0.18, I2: 0.2, TS3: 0.2 }, text: '没有足够的水来稳定离子，反应极慢。大气中的 HNO₂ 主要来自潮湿表面上的反应。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：参加反应的是 ONONO₂ 还是对称的 N₂O₄。对潮湿表面上反应的研究提出，关键中间体是 ONONO₂；它在水溶液中起多大作用，还没有定论（待核实）。',
    'NO₂ 稀时，它也可能一个一个地与水作用，图中没有画出。',
    '硝基、NO₃⁻ 的几根 N–O 键其实键级相同或相近，图中只画一个共振结构，便于核对弯箭头。',
    '真实溶液中有许多水分子参与接力传递质子；图中只画一个水分子，质子直接交给刚离开的负离子。',
    'HNO₂ 的歧化涉及 N₂O₃、NO⁺ 等几个中间体，这里只给出总反应。',
    '键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
