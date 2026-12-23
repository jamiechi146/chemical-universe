import type { AtomDef, BondDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, coneDir, fill2, tet3, vadd, vcross, vdot, vfrom, vlen, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * cis-[Pt(PR3)2(alkyl)2] → [PtH(alkyl)(PR3)(alkene)] + PR3 (β-hydride elimination).
 *   1  P1 leaves (14 electrons, vacancy cis to the reacting alkyl)
 *   2  the chain turns: Pt–Ca–Cb–Hb becomes syn-coplanar and the C–H bond fills the vacancy (agostic)
 *   3  Hb goes to Pt through a planar four-membered ring; Ca=Cb stays bound, then turns upright
 * Pt at the origin, square plane = xy: Ca +x, P2 −x (trans), Cd −y (other alkyl), P1 +y (trans to Cd).
 * Lengths (Å): Pt–C 2.10, Pt–P 2.32, agostic Pt···H 1.90, Pt–H 1.58, Pt–C(alkene) 2.18, C–C 1.53 → 1.39.
 */
const O: Vec3 = [0, 0, 0];
const X: Vec3 = [1, 0, 0];
const Z: Vec3 = [0, 0, 1];
const xy = (t: number): Vec3 => [Math.cos(t * D2R), Math.sin(t * D2R), 0];
function tri(A: Vec3, ra: number, B: Vec3, rb: number): Vec3 {
  const d = vlen(vsub(B, A));
  const u = vnorm(vsub(B, A));
  const x = (d * d + ra * ra - rb * rb) / (2 * d);
  return vadd(vadd(A, vmul(u, x)), vmul([-u[1], u[0], 0], Math.sqrt(Math.max(0, ra * ra - x * x))));
}
const rot = (v: Vec3, k: Vec3, deg: number): Vec3 => {
  const c = Math.cos(deg * D2R), n = Math.sin(deg * D2R);
  return vadd(vadd(vmul(v, c), vmul(vcross(k, v), n)), vmul(k, vdot(k, v) * (1 - c)));
};
const three = (id: string, C: Vec3, u: Vec3, r: number, hint: Vec3, roll = 0): Pos => ({ [id]: C, ...Object.fromEntries(tet3(u, hint, roll).map((d, i) => [id + 'abc'[i], vfrom(C, d, r)])) });
const rest = (p1: Vec3, u1: Vec3): Pos => ({ Pt: O, ...three('P2', [-2.32, 0, 0], [-1, 0, 0], 1.42, Z), ...three('Cd', [0, -2.1, 0], [0, -1, 0], 1.09, X), ...three('P1', p1, u1, 1.42, Z) });

/** names: Ca (A1 front, A2 behind), Cb (Hb goes to Pt, B1 stays), Cm = next carbon of the chain, behind the plane at the end */
const chain = (ca: Vec3, cb: Vec3, hb: Vec3, a: [Vec3, Vec3], b1: Vec3, cm: Vec3): Pos => {
  const Cm = vfrom(cb, cm, 1.51);
  return { Ca: ca, Cb: cb, Hb: hb, A1: vfrom(ca, a[0], 1.09), A2: vfrom(ca, a[1], 1.09), B1: vfrom(cb, b1, 1.09), ...three('Cm', Cm, cm, 1.09, vsub(cb, ca), 60) };
};
const byZ = (d: Vec3[]) => [...d].sort((p, q) => q[2] - p[2]) as [Vec3, Vec3];
/** free chain: the plane Pt–Ca–Cb turned by psi about Pt–Ca, Hb at dihedral dih (0 = syn) */
function alkyl(ang: number, psi: number, dih: number): Pos {
  const ca: Vec3 = [2.1, 0, 0];
  const cb = vfrom(ca, xy(180 - ang), 1.53);
  const t = vsub(ca, cb), h = vsub(O, cb);
  const d = (az: number) => coneDir(t, h, 109.5, az);
  const p = chain(ca, cb, vfrom(cb, d(dih), 1.1), byZ(fill2(ca, O, cb)), d(dih - 120), d(dih + 120));
  return Object.fromEntries(Object.entries(p).map(([k, v]) => [k, rot(v, X, psi)]));
}
/** Hb in the plane, the rest pushed away from Pt; bend 'sp3' or the bending of an alkene */
function planar(ca: Vec3, cb: Vec3, hb: Vec3, bend: 'sp3' | number, turn = 0): Pos {
  let a: [Vec3, Vec3], b: [Vec3, Vec3];
  if (bend === 'sp3') {
    a = byZ(fill2(ca, O, cb));
    b = byZ(fill2(cb, ca, hb));
  } else {
    const t = vnorm(vsub(ca, cb));
    const o: Vec3 = [-t[1], t[0], 0];
    const out = vdot(o, ca) > 0 ? o : vmul(o, -1);
    const s = (T: Vec3, z: number) => vnorm(vadd(vadd(vmul(T, 0.5), [0, 0, 0.866 * z]), vmul(out, bend)));
    a = [s(t, 1), s(t, -1)];
    b = [s(vmul(t, -1), 1), s(vmul(t, -1), -1)];
  }
  const p = chain(ca, cb, hb, a, b[0], b[1]);
  return Object.fromEntries(Object.entries(p).map(([k, v]) => [k, k === 'Hb' ? v : rot(v, X, turn)]));
}
const cA = vfrom(O, xy(-2), 2.07);
const bA = tri(O, 2.5, cA, 1.51);
const cT = vfrom(O, xy(-6), 2.08);
const bT = tri(O, 2.27, cT, 1.42);
const mid = (deg: number, turn: number) => planar(vfrom(O, xy(deg - 18.6), 2.18), vfrom(O, xy(deg + 18.6), 2.18), [0, 1.58, 0], 0.22, turn);
const gone: [Vec3, Vec3] = [[-1.9, 4.4, 0], [-0.4, 1, 0]];
const F: Pos[] = [
  { ...rest([0, 2.32, 0], [0, 1, 0]), ...alkyl(115, 70, 60) },
  { ...rest([-0.25, 3.05, 0], [-0.1, 1, 0]), ...alkyl(114, 65, 60) },
  { ...rest(...gone), ...alkyl(112, 55, 50) },
  { ...rest(...gone), ...alkyl(101, 28, 25) },
  { ...rest(...gone), ...planar(cA, bA, tri(O, 1.9, bA, 1.17), 'sp3') },
  { ...rest(...gone), ...planar(cT, bT, tri(O, 1.66, bT, 1.55), 0.34) },
  { ...rest(...gone), ...mid(4, 0) },
  { ...rest(...gone), ...mid(2, 45) },
  { ...rest(...gone), ...mid(0, 90) },
];

const hs = (id: string): AtomDef[] => ['a', 'b', 'c'].map((s) => ({ id: id + s, el: 'H' }));
const hb3 = (id: string): BondDef[] => ['a', 'b', 'c'].map((s) => ({ a: id, b: id + s, o: 1 }));
const lps: LpDef[] = [{ id: 'p1', atom: 'P1', toward: 'Pt', on: 0 }];
const sq = '平面四方形 d⁸：指向四个配体的 d 轨道能量很高，空着更稳定，所以是 16 电子';
const m16: MetalState = { ox: 2, d: 8, ve: 16, unpaired: 0, why: sq };
const m14: MetalState = { ox: 2, d: 8, ve: 14, unpaired: 0, why: '失去一个膦以后只有三个配体，是短寿命的 T 形中间体' };
const q0 = { Pt: '2+', Ca: '−', Cd: '−' };
const q1 = { Pt: '2+', Hb: '−', Cd: '−' };

const rx: Reaction = {
  id: 'beta-hydride',
  module: 'organometallic-steps',
  equation: 'cis-[Pt(PPh₃)₂(n-C₄H₉)₂] → [PtH(n-C₄H₉)(PPh₃)(1-丁烯)] + PPh₃（随后放出 1-丁烯和丁烷）',
  netCharge: 0,
  view: { target: [0.6, 0.9, 0], dir: [-0.42, 0.36, 0.83], dist: 14 },
  atoms: [
    { id: 'Pt', el: 'Pt' }, { id: 'Ca', el: 'C', lab: 'Cα' }, { id: 'Cb', el: 'C', lab: 'Cβ' }, { id: 'Hb', el: 'H', lab: 'Hβ' }, ...['A1', 'A2', 'B1'].map((id) => ({ id, el: 'H' })), { id: 'Cm', el: 'C' }, ...hs('Cm'),
    { id: 'Cd', el: 'C' }, ...hs('Cd'), { id: 'P1', el: 'P' }, ...hs('P1'), { id: 'P2', el: 'P' }, ...hs('P2'),
  ],
  bonds: [
    { a: 'Pt', b: 'Ca', o: 1, dative: 'Ca' }, { a: 'Pt', b: 'Cd', o: 1, dative: 'Cd' }, { a: 'Pt', b: 'P1', o: 1, dative: 'P1' }, { a: 'Pt', b: 'P2', o: 1, dative: 'P2' }, { a: 'Pt', b: 'Hb', o: 0, dative: 'Hb' },
    { a: 'Ca', b: 'Cb', o: 1 }, { a: 'Cb', b: 'Hb', o: 1 }, { a: 'Ca', b: 'A1', o: 1 }, { a: 'Ca', b: 'A2', o: 1 }, { a: 'Cb', b: 'B1', o: 1 }, { a: 'Cb', b: 'Cm', o: 1 }, ...hb3('Cm'), ...hb3('Cd'), ...hb3('P1'), ...hb3('P2'),
  ],
  links: [{ id: 'ag', kind: 'sigma', metal: 'Pt', atoms: ['Hb', 'Cb'], pairs: 1, on: 0 }, { id: 'ene', kind: 'eta', metal: 'Pt', atoms: ['Ca', 'Cb'], pairs: 1, on: 0 }],
  lps,
  spectators: ['P2', 'Cd'].flatMap((k) => [k, k + 'a', k + 'b', k + 'c']),
  simplified: 'PPh₃ 画成 PH₃。反应的丁基缩短成丙基（烯烃是丙烯，实际是 1-丁烯），另一个丁基只画出与 Pt 相连的碳。',
  truncated: { P1: '三个苯基', P2: '三个苯基', Cm: '链末端的 CH₃', Cd: '丁基的其余部分 C₃H₇' },
  orbitals: [
    {
      id: 'tr', nodes: [{ between: ['Pt', 'P1'], r: 0.8 }],
      lobes: [{ at: 'Cd', toward: 'Pt', len: 1.2, w: 0.85, ph: 1 }, { at: 'Pt', toward: 'Cd', len: 1.0, w: 0.75, ph: 1 }, { at: 'Pt', toward: 'P1', len: 0.95, w: 0.7, ph: 1 }, { at: 'P1', toward: 'Pt', len: 1.0, w: 0.75, ph: -1 }],
    },
    { id: 'ag', lobes: [{ at: 'Pt', dir: [0.12, 1, 0], len: 1.6, w: 1.0, ph: 1 }, { at: 'Pt', dir: [-0.12, -1, 0], len: 0.6, w: 0.5, ph: -1 }, { between: ['Cb', 'Hb'], w: 0.85, ph: 1 }] },
    {
      id: 'bk', nodes: [{ between: ['Cb', 'Hb'], r: 0.55 }],
      lobes: [
        { at: 'Pt', toward: 'Hb', len: 1.1, w: 0.7, ph: 1 }, { at: 'Pt', away: 'Hb', len: 1.0, w: 0.65, ph: 1 }, { at: 'Pt', dir: X, len: 1.1, w: 0.7, ph: -1 }, { at: 'Pt', dir: [-1, 0, 0], len: 1.0, w: 0.65, ph: -1 },
        { at: 'Hb', shape: 's', w: 0.85, ph: 1 }, { at: 'Cb', toward: 'Hb', len: 0.75, w: 0.6, ph: -1 }, { at: 'Cb', away: 'Hb', len: 0.9, w: 0.65, ph: 1 },
      ],
    },
  ],
  arrows: [
    { id: 'l', from: { bond: ['Pt', 'P1'] }, to: { atom: 'P1' }, side: [-1, 0, 0] }, { id: 'g', from: { bond: ['Cb', 'Hb'] }, to: { atom: 'Pt' }, side: [0, 1, 0] },
    { id: 'h', from: { bond: ['Cb', 'Hb'] }, to: { atom: 'Pt' }, side: [-0.4, 1, 0] }, { id: 'p', from: { bond: ['Pt', 'Ca'] }, to: { bond: ['Ca', 'Cb'] }, side: [0, -1, 0] },
  ],
  keyframes: [
    {
      title: '反应物：二丁基铂', ep: 0, pos: F[0], q: q0, metals: { Pt: m16 }, arrows: ['l'], orbs: ['tr'],
      text: '与 Pt 相连的碳叫 α-碳，下一个是 β-碳。β-碳上的 H 要转移到 Pt 上，Pt 旁边就得有空位。现在四个位置都占满了，所以先要走一个膦。',
      orb: '烷基是很强的 σ 给体，与反位的 P 争用 Pt 的同一组轨道，Pt–P 键因此变弱，容易断开。',
    },
    {
      title: '过渡态 1：失去一个膦（决速步）', ts: true, ep: 0.16, pos: F[1], q: q0, arrows: ['l'], orbs: ['tr'], bonds: { 'Pt-P1': 0.5 }, lp: { p1: 0.5 },
      text: '膦带着孤对电子离开。溶液里没有多余的膦时，这一步决定速率。', orb: 'Pt–P 键的电子对回到 P 上。',
    },
    {
      title: '三配位中间体（T 形）', ep: 0.32, pos: F[2], q: q0, metals: { Pt: m14 }, arrows: ['g'], bonds: { 'Pt-P1': 0 }, lp: { p1: 1 },
      text: 'Pt 只剩 14 个价电子，空位就在烷基旁边（顺位）。此时链还是舒展的，β-氢离 Pt 很远。',
    },
    {
      title: '过渡态 2：碳链转过来', ts: true, ep: 0.44, pos: F[3], q: q0, arrows: ['g'], link: { ag: 0.4 },
      text: '链绕 Pt–C 键和 C–C 键转动，让 Pt、Cα、Cβ、Hβ 走到同一平面，而且 Hβ 与 Pt 在同一侧。这叫顺式共平面。',
    },
    {
      title: '抓氢（agostic）中间体', ep: 0.56, pos: F[4], q: q0, metals: { Pt: m16 }, arrows: ['h', 'p'], orbs: ['ag'], link: { ag: 1 },
      text: 'C–H 键没有断，它的一对电子同时分给 Pt，填进空位，Pt 又有了 16 个电子。C–H 键因此变长、变弱。', orb: 'C–H 的 σ 成键电子与 Pt 在空位方向的空轨道同相重叠，三个原子共用一对电子。',
    },
    {
      title: '过渡态 3：四元环', ts: true, ep: 0.7, pos: F[5], q: { Pt: '2+', Ca: 'δ−', Hb: 'δ−', Cd: '−' }, arrows: ['h', 'p'], orbs: ['bk'],
      bonds: { 'Cb-Hb': 0.5, 'Pt-Hb': 0.5, 'Pt-Ca': 0.5, 'Ca-Cb': 1.5 }, link: { ag: 0, ene: 0.5 },
      text: 'Pt、Cα、Cβ、Hβ 组成平面四元环。H 带着一对电子转到 Pt 上，Pt–C 键的电子同时变成 C=C 的 π 电子。', orb: 'Pt 的满 d 轨道与 C–H 的 σ* 同相重叠，把电子送进反键轨道，C–H 键才断得开。没有 d 电子的金属做不到这一点。',
    },
    {
      title: '刚生成的烯烃–氢化物', ep: 0.84, pos: F[6], q: q1, metals: { Pt: m16 }, bonds: { 'Cb-Hb': 0, 'Pt-Hb': 1, 'Pt-Ca': 0, 'Ca-Cb': 2 }, link: { ene: 1 },
      text: 'H 和烯烃在 Pt 的相邻位置。Pt 仍是 +2 价：一个烷基负离子换成了一个氢负离子和一个中性的烯烃。',
    },
    { title: '烯烃转动', ep: 0.92, pos: F[7], q: q1, metals: { Pt: m16 }, text: '烯烃绕 Pt–烯烃轴转动，离开平面，减轻拥挤。' },
    {
      title: '产物：烯烃–氢化物配合物', ep: 1, pos: F[8], q: q1, metals: { Pt: m16 },
      text: 'C=C 垂直于配位平面，这是平面四方形烯烃配合物的稳定取向。之后 Pt 上的 H 与另一个丁基结合成丁烷（还原消除），再放出 1-丁烯，留下 Pt(0)。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.26, type: 'R', label: '二丁基铂' }, { id: 'TS1', x: 0.16, E: 0.84, type: 'TS', label: '失去膦‡' }, { id: 'I1', x: 0.32, E: 0.68, type: 'I', label: '14 电子' }, { id: 'TS2', x: 0.44, E: 0.73, type: 'TS', label: '转动‡' },
      { id: 'I2', x: 0.56, E: 0.6, type: 'I', label: '抓氢' }, { id: 'TS3', x: 0.7, E: 0.75, type: 'TS', label: '消除‡' }, { id: 'P', x: 1, E: 0.5, type: 'P', label: '烯烃–氢化物' },
    ],
  },
  factors: [
    {
      id: 'l', label: '外加的 PPh₃',
      options: [
        { label: '不加', text: '膦一离开，后面的步骤很快，速率由 Pt–P 断裂决定。' },
        { label: '加入', dE: { I1: 0.14, TS2: 0.14, I2: 0.14, TS3: 0.14, P: 0.14 }, text: '膦抢先占住空位，反应变慢，决速步也移到膦解离之后。这说明反应必须先空出位置。' },
      ],
    },
    {
      id: 'r', label: '烷基的结构',
      options: [
        { label: '正丁基', text: 'β-碳上有 H，链也能自由转动，容易消除。' },
        { label: '四亚甲基（金属环戊烷）', dE: { TS2: 0.16, I2: 0.18, TS3: 0.2 }, text: '也有 β-氢，但环使 Pt–C–C–H 很难转到同一平面，分解慢约 10⁴ 倍。' },
        { label: '没有 β-氢（CH₃、CH₂CMe₃）', dE: { I2: 0.2, TS3: 0.3, P: 0.3 }, text: '没有 H 可以转移，这条路走不通，所以这类烷基配合物稳定得多。能量图中的抬高只表示方向。' },
      ],
    },
    {
      id: 'd', label: '金属的 d 电子',
      options: [
        { label: 'Pt(II)，d⁸', text: '有空位接受 C–H 的电子，又有 d 电子送进 C–H 的 σ*，两个条件都满足。' },
        { label: 'd⁰ 金属', jump: 'alkene-insertion', dE: { TS3: 0.16, P: 0.2 }, text: '没有 d 电子，C–H 键不容易断，反应可能停在抓氢这一步。Zr(IV) 上占优势的反而是逆过程：烯烃插入 Zr–H 键。' },
      ],
    },
    {
      id: 'n', label: '下一步',
      options: [
        { label: '停在烯烃–氢化物', text: '每一步都可逆：烯烃可以重新插入 Pt–H 键。如果按另一个取向插入，H 就在碳链上换了位置。' },
        { label: '还原消除', jump: 'reductive-elimination', text: 'H 与另一个丁基结合，不可逆地放出丁烷，把前面的平衡拉过来。' },
      ],
    },
  ],
  caveats: [
    '反应物画成顺式，依据是 1972 年原始论文的摘要；Crabtree 第 7 版把同类配合物写成反式（待核实）。',
    '按图中的几何，产物里的 H 与另一个烷基处于反位，而还原消除要求它们相邻。三配位的中间体很容易改变形状，实际的空位和 H 可能在别的位置（待核实）。',
    '抓氢中间体是根据计算和其他配合物的结构推断的，在这个反应里没有直接观察到。',
    '抓氢和烯烃的配位都是多个原子共用一对电子，画法与普通单键不同。H、烷基按离子法计为负离子。',
    '键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
