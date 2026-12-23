import type { AtomDef, BondDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, tet3, vadd, vcross, vdot, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * cis-[PtMe2(dmso)2] + N–N → [PtMe2(N–N)] + 2 dmso, dissociative.
 *   1  Pt–S1 breaks → T-shaped, three-coordinate [PtMe2(dmso)] (14 electrons)
 *   2  N1 takes the vacant site            3  N2 closes the ring and S2 leaves
 * The square plane is the xy plane: C1 −x, S1 +x (trans), C2 −y, S2 +y (trans).
 * N–N is the diimine HN=CH–CH=NH, the part of 2,2'-bipyridine or 1,10-phenanthroline that binds.
 * Lengths (Å): Pt–C 2.06, Pt–S 2.25, Pt–N 2.10, S–O 1.47, S–C 1.78, C=N 1.29, C–C 1.47.
 */
const O: Vec3 = [0, 0, 0];
const methyl = (id: string, C: Vec3, u: Vec3, hint: Vec3): Pos => ({ [id]: C, ...Object.fromEntries(tet3(u, hint).map((d, i) => [id + 'abc'[i], vfrom(C, d, 1.09)])) });
/** dmso with S at S, its fourth tetrahedral direction (lone pair or Pt) opposite to u; oxygen towards `hint` */
function dmso(k: string, S: Vec3, u: Vec3, hint: Vec3): Pos {
  const [o, a, b] = tet3(vnorm(u), hint);
  return { ['S' + k]: S, ['O' + k]: vfrom(S, o, 1.47), ...methyl('A' + k, vfrom(S, a, 1.78), a, u), ...methyl('B' + k, vfrom(S, b, 1.78), b, u) };
}
/* diimine in its chelating shape, in the xy plane */
const s = Math.SQRT1_2;
const CH: Pos = (() => {
  const p: Pos = { N1: [2.088, 0.22, 0], N2: [0.22, 2.088, 0], C3: [2.78 * s + 0.735 * s, 2.78 * s - 0.735 * s, 0], C4: [2.78 * s - 0.735 * s, 2.78 * s + 0.735 * s, 0] };
  const out = (c: string, a: string, b: string | Vec3, r: number) => vfrom(p[c], vmul(vadd(vnorm(vsub(p[a], p[c])), vnorm(vsub(typeof b === 'string' ? p[b] : b, p[c]))), -1), r);
  return { ...p, Hn1: out('N1', 'C3', O, 1.02), Hn2: out('N2', 'C4', O, 1.02), Hc3: out('C3', 'N1', 'C4', 1.09), Hc4: out('C4', 'N2', 'C3', 1.09) };
})();
const rot = (v: Vec3, k: Vec3, deg: number): Vec3 => {
  const c = Math.cos(deg * D2R), n = Math.sin(deg * D2R);
  return vadd(vadd(vmul(v, c), vmul(vcross(k, v), n)), vmul(k, vdot(k, v) * (1 - c)));
};
/** turn the diimine about the Pt–N1 axis (phi), open the Pt–N1–C angle (open), then shift it */
function diimine(phi: number, open: number, shift: Vec3): Pos {
  const ax = vnorm(CH.N1);
  const nrm = rot([0, 0, 1], ax, phi);
  return Object.fromEntries(Object.entries(CH).map(([id, v]) => {
    const w = vsub(rot(v, ax, phi), CH.N1);
    return [id, vadd(vadd(rot(w, nrm, -open), CH.N1), shift)];
  }));
}
const base: Pos = { Pt: O, ...methyl('C1', [-2.06, 0, 0], [-1, 0, 0], [0, 1, 0]), ...methyl('C2', [0, -2.06, 0], [0, -1, 0], [1, 0, 0]) };
interface G { s1: [Vec3, Vec3]; s2: [Vec3, Vec3]; n: [number, number, Vec3] }

const f = ({ s1, s2, n }: G): Pos => ({ ...base, ...dmso('1', s1[0], s1[1], [0, 0.5, 0.87]), ...dmso('2', s2[0], s2[1], [0.5, 0, -0.87]), ...diimine(...n) });
const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const S2: [Vec3, Vec3] = [[0, 2.25, 0], Y];
const gone: [Vec3, Vec3] = [[3.7, -3.0, 0], [1, -0.55, 0]];
const F: Pos[] = [
  f({ s1: [[2.25, 0, 0], X], s2: S2, n: [90, 10, [4.6, 2.2, 0.4]] }),
  f({ s1: [[3.05, -0.35, 0], [1, -0.15, 0]], s2: S2, n: [90, 10, [4.6, 2.2, 0.4]] }),
  f({ s1: gone, s2: S2, n: [90, 14, [2.4, 0.6, 0]] }),
  f({ s1: gone, s2: S2, n: [90, 16, [0.7, 0.1, 0]] }),
  f({ s1: gone, s2: S2, n: [90, 18, O] }),
  f({ s1: gone, s2: [[-0.55, 2.85, -0.75], [-0.2, 1, -0.3]], n: [45, 8, O] }),
  f({ s1: gone, s2: [[-2.7, 3.8, -1.7], [-0.6, 1, -0.4]], n: [0, 0, O] }),
];

const DM = (k: string): AtomDef[] => [{ id: 'S' + k, el: 'S' }, { id: 'O' + k, el: 'O' }, ...['A', 'B'].flatMap((m) => [{ id: m + k, el: 'C' }, ...['a', 'b', 'c'].map((h) => ({ id: m + k + h, el: 'H' }))])];
const DB = (k: string): BondDef[] => [{ a: 'S' + k, b: 'O' + k, o: 2 }, ...['A', 'B'].flatMap((m) => [{ a: 'S' + k, b: m + k, o: 1 }, ...['a', 'b', 'c'].map((h) => ({ a: m + k, b: m + k + h, o: 1 }))])];
const sp: MetalState = { ox: 2, d: 8, ve: 16, unpaired: 0, why: '平面四方形 d⁸：指向四个配体的 d 轨道能量很高，空着更稳定，所以是 16 电子' };
const t3: MetalState = { ox: 2, d: 8, ve: 14, unpaired: 0, why: '三配位的短寿命中间体，缺一个配体；两个强 σ 给体 CH₃⁻ 使它不至于太不稳定' };
const q = { Pt: '2+', C1: '−', C2: '−' };
const me = (id: string): AtomDef[] => [{ id, el: 'C' }, ...['a', 'b', 'c'].map((h) => ({ id: id + h, el: 'H' }))];
const mb = (id: string): BondDef[] => ['a', 'b', 'c'].map((h) => ({ a: id, b: id + h, o: 1 }));
const lps: LpDef[] = [
  { id: 's1', atom: 'S1', toward: 'Pt', on: 0 }, { id: 's2', atom: 'S2', toward: 'Pt', on: 0 },
  ...['1', '2'].flatMap((k) => [0, 180].map((az, i) => ({ id: `o${k}${i}`, atom: 'O' + k, away: 'S' + k, ang: 60, az }) as LpDef)),
  { id: 'n1', atom: 'N1', opp: ['C3', 'Hn1'] }, { id: 'n2', atom: 'N2', opp: ['C4', 'Hn2'] },
];

const rx: Reaction = {
  id: 'dissociative-platinum',
  module: 'square-planar-substitution',
  equation: 'cis-[PtMe₂(dmso)₂] + N–N → [PtMe₂(N–N)] + 2dmso',
  netCharge: 0,
  view: { target: [0.9, 0.3, 0], dir: [0.26, -0.29, 0.92], dist: 15 },
  atoms: [{ id: 'Pt', el: 'Pt' }, ...me('C1'), ...me('C2'), ...DM('1'), ...DM('2'), { id: 'N1', el: 'N' }, { id: 'C3', el: 'C' }, { id: 'C4', el: 'C' }, { id: 'N2', el: 'N' }, ...['Hn1', 'Hc3', 'Hc4', 'Hn2'].map((id) => ({ id, el: 'H' }))],
  bonds: [
    { a: 'Pt', b: 'C1', o: 1, dative: 'C1' }, { a: 'Pt', b: 'C2', o: 1, dative: 'C2' }, { a: 'Pt', b: 'S1', o: 1, dative: 'S1' }, { a: 'Pt', b: 'S2', o: 1, dative: 'S2' }, { a: 'Pt', b: 'N1', o: 0, dative: 'N1' }, { a: 'Pt', b: 'N2', o: 0, dative: 'N2' },
    ...mb('C1'), ...mb('C2'), ...DB('1'), ...DB('2'),
    { a: 'N1', b: 'C3', o: 2, ref: 'C4' }, { a: 'C3', b: 'C4', o: 1 }, { a: 'C4', b: 'N2', o: 2, ref: 'C3' }, { a: 'N1', b: 'Hn1', o: 1 }, { a: 'N2', b: 'Hn2', o: 1 }, { a: 'C3', b: 'Hc3', o: 1 }, { a: 'C4', b: 'Hc4', o: 1 },
  ],
  lps,
  simplified: '双齿配体 N–N 实际是 2,2′-联吡啶或 1,10-菲咯啉，图中只保留配位的部分 HN=CH–CH=NH。',
  truncated: { N1: '芳环的其余部分', C3: '芳环的其余部分', C4: '芳环的其余部分', N2: '芳环的其余部分' },
  orbitals: [
    {
      id: 'tr', nodes: [{ between: ['Pt', 'S1'], r: 0.8 }],
      lobes: [
        { at: 'C1', toward: 'Pt', len: 1.2, w: 0.85, ph: 1 }, { at: 'Pt', toward: 'C1', len: 1.0, w: 0.75, ph: 1 }, { at: 'Pt', toward: 'S1', len: 0.95, w: 0.7, ph: 1 }, { at: 'S1', toward: 'Pt', len: 1.0, w: 0.75, ph: -1 },
      ],
    },
    { id: 'va', lobes: [{ at: 'Pt', dir: [1, 0.08, 0], len: 1.6, w: 1.05, ph: 1 }, { at: 'Pt', dir: [-1, -0.08, 0], len: 0.6, w: 0.5, ph: -1 }, { at: 'N1', toward: 'Pt', len: 1.25, w: 0.8, ph: 1 }] },
  ],
  arrows: [
    { id: 'l1', from: { bond: ['Pt', 'S1'] }, to: { atom: 'S1' }, side: [0, -1, 0] }, { id: 'a1', from: { lp: 'n1' }, to: { atom: 'Pt' }, side: Y },
    { id: 'a2', from: { lp: 'n2' }, to: { atom: 'Pt' }, side: X }, { id: 'l2', from: { bond: ['Pt', 'S2'] }, to: { atom: 'S2' }, side: [-1, 0, 0] },
  ],
  keyframes: [
    {
      title: '反应物：cis-[PtMe₂(dmso)₂] 与双齿配体', ep: 0, pos: F[0], q, metals: { Pt: sp }, arrows: ['l1'], orbs: ['tr'],
      text: '两个二甲亚砜（dmso）都用 S 配位，各与一个 CH₃⁻ 处于反位。平面四方形的 Pt(II) 通常走缔合机理，这个配合物是例外。',
      orb: 'CH₃⁻ 是极强的 σ 给体，与反位的 S 争用 Pt 的同一组轨道。成键的份额被 C 占去，Pt–S 之间出现反键成分，Pt–S 键又长又弱，因此容易自己断开。',
    },
    {
      title: '过渡态 1：Pt–S 键断开（决速步）', ts: true, ep: 0.18, pos: F[1], q, arrows: ['l1'], orbs: ['tr'], bonds: { 'Pt-S1': 0.5 }, lp: { s1: 0.5 },
      text: '一个 dmso 带着 S 上的孤对电子离开，这时还没有别的配体进来。', orb: 'Pt–S 键的电子对回到 S 上。',
    },
    {
      title: '三配位中间体（T 形）与 dmso', ep: 0.36, pos: F[2], q, metals: { Pt: t3 }, arrows: ['a1'], orbs: ['va'], bonds: { 'Pt-S1': 0 }, lp: { s1: 1 },
      text: '[PtMe₂(dmso)] 只有 14 个价电子，寿命很短。它有两个去向：重新结合 dmso 回到反应物，或者被 N–N 捕获。所以加入过量的 dmso 会使反应变慢。',
      orb: 'Pt 在空位方向有一个空的 σ 型轨道，正好接受 N 的孤对电子。',
    },
    {
      title: '过渡态 2：N 占据空位', ts: true, ep: 0.48, pos: F[3], q, arrows: ['a1'], orbs: ['va'], bonds: { 'Pt-N1': 0.5 }, lp: { n1: 0.5 },
      text: '捕获很快，能垒很低。', orb: 'N 的孤对电子与空轨道同相重叠，形成 Pt–N 键。',
    },
    {
      title: '单齿配位的中间体', ep: 0.62, pos: F[4], q, metals: { Pt: sp }, arrows: ['a2', 'l2'], bonds: { 'Pt-N1': 1 }, lp: { n1: 0 },
      text: 'Pt 恢复成 16 电子。配体的另一个 N 就在旁边，局部浓度很高。',
    },
    {
      title: '过渡态 3：关环，第二个 dmso 离开', ts: true, ep: 0.8, pos: F[5], q, arrows: ['a2', 'l2'], bonds: { 'Pt-N2': 0.5, 'Pt-S2': 0.5 }, lp: { n2: 0.5, s2: 0.5 },
      text: '第二个 N 转进平面，取代第二个 dmso。关环是分子内反应，比第一步快。',
    },
    {
      title: '产物：[PtMe₂(N–N)] 与两个 dmso', ep: 1, pos: F[6], q, metals: { Pt: sp }, bonds: { 'Pt-N2': 1, 'Pt-S2': 0 }, lp: { n2: 0, s2: 1 },
      text: '生成五元螯合环。放出两个 dmso，粒子数增加，熵有利；螯合物也不容易再解离。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.45, type: 'R', label: '反应物' }, { id: 'TS1', x: 0.18, E: 0.92, type: 'TS', label: 'Pt–S 断裂‡' }, { id: 'I1', x: 0.36, E: 0.76, type: 'I', label: '三配位' }, { id: 'TS2', x: 0.48, E: 0.82, type: 'TS', label: '捕获‡' },
      { id: 'I2', x: 0.62, E: 0.36, type: 'I', label: '单齿' }, { id: 'TS3', x: 0.8, E: 0.62, type: 'TS', label: '关环‡' }, { id: 'P', x: 1, E: 0.12, type: 'P', label: '螯合物 + 2dmso' },
    ],
  },
  factors: [
    {
      id: 't', label: '反位配体',
      options: [
        { label: 'CH₃⁻', text: 'σ 给电子能力极强，既削弱反位的 Pt–S 键，又稳定三配位的中间体，走解离机理。' },
        { label: 'Cl⁻', dE: { TS1: 0.08, I1: 0.18, TS2: 0.14 }, jump: 'associative-substitution', text: 'Cl⁻ 是弱的 σ 给体，三配位中间体太不稳定，反应改走缔合机理：先接上新配体，再放走旧配体。' },
      ],
    },
    {
      id: 'free', label: '溶液中游离的 dmso',
      options: [
        { label: '很少', text: '三配位中间体几乎都被 N–N 捕获，速率由 Pt–S 断裂决定，与 N–N 的浓度无关。' },
        { label: '大量加入', dE: { TS2: 0.09 }, text: 'dmso 与 N–N 争夺中间体，反应变慢，速率也开始随 N–N 的浓度增加。这种“同离子抑制”是解离机理的重要证据。' },
      ],
    },
    {
      id: 'nu', label: '进入的配体',
      options: [
        { label: '联吡啶、菲咯啉等', text: '换用不同的双齿配体，极限速率几乎相同，说明决速步中没有它参加。' },
        { label: '缔合机理的情形', jump: 'cisplatin-aquation', text: '缔合机理中，进入的配体参加决速步，换成更强的亲核试剂会明显加快。可以与顺铂的水合对照。' },
      ],
    },
  ],
  caveats: [
    '三配位中间体是由动力学推断的，没有直接分离出来；它在溶液中可能有溶剂分子弱配位，严格说不一定是“裸”的三配位（存在争议，待核实）。',
    '动力学结论依据所引论文的题录和这一体系的通常说法，没有读全文（待核实）。',
    '第二个 dmso 离开时是先断后合还是边合边断，图中按同时进行示意。',
    'CH₃ 按离子法计为 CH₃⁻，所以 Pt 是 +2 价。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;

