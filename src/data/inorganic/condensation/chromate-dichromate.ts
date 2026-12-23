import type { AtomDef, BondDef, LpDef, LpMode, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, tet3, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { d4, protonArrows, protonOrbs, water, type Pos } from '../helpers.ts';

/*
 * CrO4(2−) + HCrO4− + H3O+ → Cr2O7(2−) + 2 H2O.
 *   CrB carries O1, O2, O3 and OB (protonated by W, leaves as water); CrA carries X (becomes the bridge), A2, A3 and OA–HA.
 *   1  W–H + OB → OB–H        2  X attacks CrB (5-coordinate)      3  HA moves from OA to OB inside the ring, OB leaves
 * Lewis structures with covalent Cr=O and Cr–O bonds; Cr stays +6 (d0). Lengths (Å): Cr=O 1.61, Cr–O− 1.64, Cr–OH 1.78, Cr–O(bridge) 1.79.
 */
interface G { x: Vec3; b: [Vec3, Vec3, Vec3, Vec3]; r: [number, number, number, number]; ax: number; ra: number; oa: number; ha: Vec3 | null; hb: Vec3; hbr: number; w: Pos; pull?: number }
/** b, r: directions from CrB and lengths for O1, O2, O3, OB; ax: angle of X→CrA from +x; oa: turn of the CrA group about X–CrA */
function frame(g: G): Pos {
  const u: Vec3 = [Math.cos(g.ax * D2R), Math.sin(g.ax * D2R), 0];
  const CrA = vfrom(g.x, u, g.ra);
  const t = tet3(u, [-Math.sin(g.ax * D2R), Math.cos(g.ax * D2R), 0], g.oa);
  const [o1, o2, o3, ob] = g.b.map((d, i) => vfrom([0, 0, 0], d, g.r[i]));
  const OA = vfrom(CrA, t[0], 1.78);
  return {
    CrB: [0, 0, 0], O1: o1, O2: o2, O3: o3, OB: ob, X: g.x, CrA, OA, A2: vfrom(CrA, t[1], 1.61), A3: vfrom(CrA, t[2], 1.61),
    HA: g.pull ? vfrom(ob, vsub(OA, ob), g.pull) : vfrom(OA, g.ha!, 0.97), HB: vfrom(ob, g.hb, g.hbr), ...g.w,
  };
}
const c = 0.943;
const TET: [Vec3, Vec3, Vec3, Vec3] = [[-1, 0, 0], [0.333, -c / 2, 0.816], [0.333, -c / 2, -0.816], [0.333, c, 0]];
const TS: [Vec3, Vec3, Vec3, Vec3] = [[-1, 0, 0], [0.17, -0.49, 0.85], [0.17, -0.49, -0.85], [0.17, 0.98, 0]];
const TBP: [Vec3, Vec3, Vec3, Vec3] = [[-1, 0, 0], [0, -0.5, 0.866], [0, -0.5, -0.866], [0, 1, 0]];
const OUT: [Vec3, Vec3, Vec3, Vec3] = [[-0.92, 0.3, 0], [-0.05, -0.55, 0.835], [-0.05, -0.55, -0.835], [0, 1, 0]];
const END: [Vec3, Vec3, Vec3, Vec3] = [[-0.816, 0.577, 0], [0, -0.577, 0.816], [0, -0.577, -0.816], [0.05, 1, 0.1]];
const HB: Vec3 = vnorm([-0.72, 0.69, 0]);
const off = (O: Vec3): Pos => water('W', O, [0.75, -0.65, 0], 20, [0, 0, 1]);
const ob = vmul(TET[3], 1.64);
const F: Pos[] = [
  frame({ x: [3.6, -0.3, 0], b: TET, r: [1.64, 1.61, 1.61, 1.64], ax: 35, ra: 1.64, oa: 0, ha: [0.3, 0.9, 0.35], hb: HB, hbr: 1.6, w: water('W', vfrom(ob, HB, 2.6), vmul(HB, -1), 20, [0, 0, 1]) }),
  frame({ x: [3.55, -0.25, 0], b: TET, r: [1.64, 1.61, 1.61, 1.7], ax: 35, ra: 1.64, oa: 0, ha: [0.1, 0.95, 0.3], hb: HB, hbr: 1.22, w: water('W', vfrom(vmul(TET[3], 1.7), HB, 2.42), vmul(HB, -1), 20, [0, 0, 1]) }),
  frame({ x: [3.4, -0.2, 0], b: TET, r: [1.64, 1.61, 1.61, 1.78], ax: 37, ra: 1.64, oa: 0, ha: [-0.35, 0.9, 0.25], hb: HB, hbr: 0.97, w: off([-2.3, 3.6, 0]) }),
  frame({ x: [2.35, 0, 0], b: TS, r: [1.65, 1.63, 1.63, 1.8], ax: 40, ra: 1.68, oa: 0, ha: [-0.75, 0.65, 0.1], hb: HB, hbr: 0.97, w: off([-2.6, 3.7, 0]) }),
  frame({ x: [1.95, 0, 0], b: TBP, r: [1.68, 1.65, 1.65, 1.84], ax: 43, ra: 1.74, oa: 0, ha: [-0.9, -0.35, 0], hb: vnorm([-0.72, 0.65, 0.25]), hbr: 0.97, w: off([-2.8, 3.8, 0]) }),
  frame({ x: [1.86, 0.1, 0], b: OUT, r: [1.66, 1.63, 1.63, 2.15], ax: 46, ra: 1.74, oa: 0, ha: null, pull: 1.2, hb: vnorm([-0.72, 0.6, 0.35]), hbr: 0.97, w: off([-2.9, 3.9, 0]) }),
  frame({ x: vmul([0.816, 0.577, 0], 1.79), b: END, r: [1.64, 1.61, 1.61, 3.9], ax: -18, ra: 1.79, oa: 0, ha: null, pull: 0.97, hb: vnorm([-0.72, 0.5, 0.45]), hbr: 0.97, w: off([-3.0, 3.6, 0]) }),
];

const cr: MetalState = { ox: 6, d: 0, ve: 12, unpaired: 0, why: 'd⁰ 的含氧酸根：按图中的 Lewis 结构计数，Cr 与 O 共用 6 对电子，其余由 O 的孤对电子部分补充，18 电子规则不适用' };
const both = { CrA: cr, CrB: cr };
/** three lone pairs of a terminal oxygen; the third is switched off while the bond is double */
const o3 = (id: string, m: string, third: number): LpDef[] => [0, 120, 240].map((az, i) => ({ id: id + 'l' + i, atom: id, away: m, ang: 68, az, ...(i === 2 ? { on: third } : {}) }) as LpDef);
const tet = (a: string, b: string, k: 0 | 1): LpMode => ({ tet: [a, b], k });
const atoms: AtomDef[] = [
  { id: 'CrB', el: 'Cr' }, ...['O1', 'O2', 'O3', 'OB', 'X'].map((id) => ({ id, el: 'O' })), { id: 'CrA', el: 'Cr' }, ...['OA', 'A2', 'A3'].map((id) => ({ id, el: 'O' })),
  { id: 'HA', el: 'H' }, { id: 'HB', el: 'H' }, { id: 'W', el: 'O' }, { id: 'Wa', el: 'H' }, { id: 'Wb', el: 'H' },
];
const bonds: BondDef[] = [
  { a: 'CrB', b: 'O1', o: 1 }, { a: 'CrB', b: 'O2', o: 2 }, { a: 'CrB', b: 'O3', o: 2 }, { a: 'CrB', b: 'OB', o: 1 }, { a: 'CrB', b: 'X', o: 0 },
  { a: 'CrA', b: 'X', o: 1 }, { a: 'CrA', b: 'OA', o: 1 }, { a: 'CrA', b: 'A2', o: 2 }, { a: 'CrA', b: 'A3', o: 2 },
  { a: 'OA', b: 'HA', o: 1 }, { a: 'OB', b: 'HA', o: 0 }, { a: 'OB', b: 'HB', o: 0 }, { a: 'W', b: 'HB', o: 1 }, { a: 'W', b: 'Wa', o: 1 }, { a: 'W', b: 'Wb', o: 1 },
];
const D: Vec3 = [-1, 0, 0];

const rx: Reaction = {
  id: 'chromate-dichromate',
  module: 'condensation',
  equation: 'CrO₄²⁻ + HCrO₄⁻ + H₃O⁺ ⇌ Cr₂O₇²⁻ + 2H₂O（总：2CrO₄²⁻ + 2H⁺ ⇌ Cr₂O₇²⁻ + H₂O）',
  netCharge: -2,
  view: { target: [1.2, 0.9, 0], dir: [0.1, 0.2, 1], dist: 12.5 },
  atoms, bonds,
  lps: [
    ...o3('O1', 'CrB', 1), ...o3('O2', 'CrB', 0), ...o3('O3', 'CrB', 0), ...o3('A2', 'CrA', 0), ...o3('A3', 'CrA', 0),
    { id: 'b1', atom: 'OB', toward: 'HB' }, { id: 'b2', atom: 'OB', ...tet('CrB', 'HB', 0) }, { id: 'b3', atom: 'OB', ...tet('CrB', 'HB', 1) }, { id: 'b4', atom: 'OB', toward: 'CrB', on: 0 },
    { id: 'x1', atom: 'X', toward: 'CrB' }, { id: 'x2', atom: 'X', ...tet('CrA', 'CrB', 0) }, { id: 'x3', atom: 'X', ...tet('CrA', 'CrB', 1) },
    { id: 'a1', atom: 'OA', ...tet('CrA', 'HA', 0) }, { id: 'a2', atom: 'OA', ...tet('CrA', 'HA', 1) }, { id: 'a3', atom: 'OA', toward: 'HA', on: 0 },
    { id: 'w1', atom: 'W', toward: 'HB', on: 0 }, { id: 'w2', atom: 'W', opp: ['Wa', 'Wb', 'HB'] },
  ],
  orbitals: [
    { id: 'pt', lobes: protonOrbs('W', 'HB', 'OB', 0.85), nodes: [{ between: ['W', 'HB'], r: 0.5 }] },
    { id: 'ad', lobes: [{ at: 'X', toward: 'CrB', len: 1.25, w: 0.8, ph: 1 }, { at: 'X', away: 'CrB', len: 0.6, w: 0.45, ph: -1 }, ...d4('CrB', [1, 0, 0], [0, 1, 0], 1, 1.25, 0.75)] },
  ],
  arrows: [
    ...protonArrows('W', 'HB', 'OB', 'b1', [0.6, 0.8, 0]),
    { id: 'at', from: { lp: 'x1' }, to: { atom: 'CrB' }, side: [0, -1, 0] }, { id: 'up', from: { bond: ['CrB', 'O2'] }, to: { atom: 'O2' }, side: [1, -0.3, 0] },
    { id: 'p1', from: { lp: 'b2' }, to: { atom: 'HA' }, side: [0, 1, 0] }, { id: 'p2', from: { bond: ['OA', 'HA'] }, to: { atom: 'OA' }, side: [0, 1, 0] },
    { id: 'lv', from: { bond: ['CrB', 'OB'] }, to: { atom: 'OB' }, side: D }, { id: 'dn', from: { lp: 'O2l2' }, to: { bond: ['CrB', 'O2'] }, side: D },
  ],
  keyframes: [
    {
      title: '反应物：CrO₄²⁻、HCrO₄⁻ 与 H₃O⁺', ep: 0, pos: F[0], q: { O1: '−', OB: '−', X: '−', W: '+' }, metals: both, arrows: ['OBHB', 'WHB'], orbs: ['pt'],
      text: '中性或碱性溶液中铬以黄色的 CrO₄²⁻ 存在。加酸时，氧先接受质子。图中右边的离子已经是 HCrO₄⁻。CrO₄²⁻ 的四条 Cr–O 键其实一样长，图中只画了一个共振式。',
      orb: '氧的孤对电子与 H₃O⁺ 的 O–H σ* 同相重叠，质子转移过来。',
    },
    {
      title: '过渡态 1：质子转移', ts: true, ep: 0.1, pos: F[1], q: { O1: '−', OB: 'δ−', X: '−', W: 'δ+' }, arrows: ['OBHB', 'WHB'], orbs: ['pt'], bonds: { 'OB-HB': 0.5, 'W-HB': 0.5 }, lp: { b1: 0.5, w1: 0.5 },
      text: '质子从 H₃O⁺ 移到铬酸根的氧上，很快。', orb: 'O–H 的电子对留在水的氧上。',
    },
    {
      title: '两个 HCrO₄⁻', ep: 0.25, pos: F[2], q: { O1: '−', X: '−' }, metals: both, arrows: ['at', 'up'], orbs: ['ad'], bonds: { 'OB-HB': 1, 'W-HB': 0 }, lp: { b1: 0, w1: 1 },
      text: '质子化有两个作用：降低负电荷，使两个阴离子容易靠近；把难离开的 O²⁻ 变成 OH，再得到一个质子就能以水的形式离开。',
      orb: '一个 HCrO₄⁻ 上氧的孤对电子指向另一个 Cr 的空 d 轨道。Cr(VI) 是 d⁰，这些 d 轨道是空的，同时对 Cr–O 键是反键的，所以旧的 Cr–O 键会变弱。',
    },
    {
      title: '过渡态 2：氧进攻铬', ts: true, ep: 0.45, pos: F[3], q: { O1: '−', X: 'δ−', O2: 'δ−' }, arrows: ['at', 'up'], orbs: ['ad'], bonds: { 'CrB-X': 0.4, 'CrB-O2': 1.5 }, lp: { x1: 0.6, O2l2: 0.5 },
      text: '新的 Cr–O 键形成，一条 Cr=O 的 π 电子退回氧上。', orb: '电子流进 Cr 的空 d 轨道。',
    },
    {
      title: '五配位中间体', ep: 0.6, pos: F[4], q: { O1: '−', O2: '−' }, metals: both, arrows: ['p1', 'p2', 'lv', 'dn'], bonds: { 'CrB-X': 1, 'CrB-O2': 1 }, lp: { x1: 0, O2l2: 1 },
      text: '两个 Cr 已经由氧连起来。右边的 OH 正好靠近左边的 OH，可以把质子交给它。',
    },
    {
      title: '过渡态 3：质子转移，水离开', ts: true, ep: 0.78, pos: F[5], q: { O1: '−', O2: 'δ−', OA: 'δ−' }, arrows: ['p1', 'p2', 'lv', 'dn'], bonds: { 'OA-HA': 0.5, 'OB-HA': 0.5, 'CrB-OB': 0.5, 'CrB-O2': 1.5 }, lp: { b2: 0.5, a3: 0.5, b4: 0.5, O2l2: 0.5 },
      text: 'OH 得到质子变成水，水是好的离去基团。氧上的电子同时回来，恢复 Cr=O 双键。',
    },
    {
      title: '产物：Cr₂O₇²⁻ 与 H₂O', ep: 1, pos: F[6], q: { O1: '−', OA: '−' }, metals: both, bonds: { 'OA-HA': 0, 'OB-HA': 1, 'CrB-OB': 0, 'CrB-O2': 2 }, lp: { b2: 0, a3: 1, b4: 1, O2l2: 0 },
      lpSpec: { b3: { opp: ['HA', 'HB', 'CrB'] }, a3: { opp: ['CrA', 'HA'] } },
      text: '两个四面体共用一个氧，Cr–O–Cr 是弯的。溶液从黄色变成橙色。Cr 的氧化数始终是 +6，所以这是酸碱和缩合反应，不是氧化还原反应。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.62, type: 'R', label: 'CrO₄²⁻ + H₃O⁺' }, { id: 'TS1', x: 0.1, E: 0.68, type: 'TS', label: '质子转移‡' }, { id: 'I1', x: 0.25, E: 0.38, type: 'I', label: '2HCrO₄⁻' },
      { id: 'TS2', x: 0.45, E: 0.72, type: 'TS', label: '进攻‡' }, { id: 'I2', x: 0.6, E: 0.6, type: 'I', label: '五配位' }, { id: 'TS3', x: 0.78, E: 0.7, type: 'TS', label: '失水‡' }, { id: 'P', x: 1, E: 0.28, type: 'P', label: 'Cr₂O₇²⁻' },
    ],
  },
  factors: [
    {
      id: 'ph', label: '溶液的酸碱性',
      options: [
        { label: '加酸', text: 'H⁺ 增多，平衡右移，溶液变橙色。' },
        { label: '加碱', dE: { P: 0.5, I1: 0.36, TS2: 0.16, I2: 0.2, TS3: 0.18 }, text: 'OH⁻ 消耗质子，并进攻 Cr₂O₇²⁻ 中的 Cr，把 Cr–O–Cr 桥打开，溶液变回黄色。' },
        { label: '浓的强酸', dE: { P: -0.05 }, text: '缩合继续进行，经三铬酸根等更长的链，最后析出红色的 CrO₃。' },
      ],
    },
    {
      id: 'conc', label: '铬的总浓度',
      options: [
        { label: '较浓', text: '两个 HCrO₄⁻ 结合成一个 Cr₂O₇²⁻，浓度越大越有利于二聚。' },
        { label: '很稀', dE: { P: 0.16 }, text: '稀释使平衡向粒子数多的一边移动，酸性溶液中也以 HCrO₄⁻ 为主。' },
      ],
    },
    {
      id: 'ba', label: '加入 Ba²⁺',
      options: [
        { label: '不加', text: '平衡只由酸度和浓度决定。' },
        { label: '加入 Ba²⁺', dE: { P: 0.3 }, text: 'BaCrO₄ 难溶，会沉淀出来，把 CrO₄²⁻ 从溶液中带走，平衡左移。所以在 Cr₂O₇²⁻ 溶液里加 Ba²⁺，得到的也是 BaCrO₄。' },
      ],
    },
  ],
  caveats: [
    '五配位中间体、质子在分子内直接转移，都是按常见的加成–消去机理画出的；实际很可能有溶剂水参与传递质子，没有对照原始文献（待核实）。',
    '最后离开的水在溶液中与其他水分子没有区别。',
    'Cr=O 双键与 Cr–O⁻ 单键是一个共振式的写法，实际端基 Cr–O 键长相近。键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
