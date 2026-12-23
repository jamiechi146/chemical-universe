import type { AtomDef, BondDef, LinkDef, MetalState, OrbitalDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, coneDir, fill1, vadd, vfrom, vlerp, vmul, vnorm } from '../../../engine/geom.ts';
import { d4, dz2, type Pos } from '../helpers.ts';

/*
 * [CpCo(PR3)2] + 2 HC≡CH → [CpCo(PR3)(C4H4)] + PR3 (PR3 drawn as PH3, alkynes as ethyne).
 * Co at the origin, Cp centroid on +y, the two other places in the xy plane (left and right, below). P2 (right) is replaced by alkyne A,
 * P1 (left) by alkyne B; P1 later adds to the metallacycle from the back (−z).
 * A1, B1 become the α carbons (bound to Co), A2 and B2 the β carbons (joined to each other).
 * Electron count (ionic): Co(I) d8 + Cp− 6 + two 2-electron ligands 4 = 18; metallacycle Co(III) d6 + 6 + 4 = 16; + PR3 = 18.
 * Lengths (Å): Co–centroid 1.72, Co–P 2.20, Co–alkyne midpoint 1.88, C≡C 1.25 (bound), Co–Cα 1.92, Cα=Cβ 1.36, Cβ–Cβ 1.45.
 */
const O: Vec3 = [0, 0, 0];
const N5 = [1, 2, 3, 4, 5];
const nx = (k: number) => (k % 5) + 1;
const REST: Pos = { Co: O };
N5.forEach((k) => {
  const t = (72 * k + 18) * D2R;
  REST[`Q${k}`] = [1.205 * Math.cos(t), 1.72, 1.205 * Math.sin(t)];
  REST[`R${k}`] = [2.285 * Math.cos(t), 1.72, 2.285 * Math.sin(t)];
});
/** direction t° away from −y towards +x (s = 1) or −x (s = −1) */
const low = (s: number, t: number): Vec3 => [s * Math.sin(t * D2R), -Math.cos(t * D2R), 0];
const ph3 = (p: string, P: Vec3, d: Vec3 = P): Pos => ({ [p]: P, ...Object.fromEntries([0, 1, 2].map((i) => [p + 'abc'[i], vfrom(P, coneDir(d, [0, 1, 0], 62, 120 * i), 1.42)])) });
/** alkyne k with its midpoint at r along low(s, t); phi = 0: C≡C parallel to z, 90: in the xy plane with carbon 1 on top; h = bending of the hydrogens away from Co */
function yne(k: string, s: number, t: number, r: number, phi: number, cc: number, h: number, shift: Vec3 = O): Pos {
  const n = low(s, t);
  const up = vnorm(vadd([0, 1, 0], vmul(n, Math.cos(t * D2R))));
  const T = vadd(vmul([0, 0, 1], Math.cos(phi * D2R)), vmul(up, Math.sin(phi * D2R)));
  const M = vadd(vmul(n, r), shift);
  const o: Pos = {};
  ([1, -1] as const).forEach((g, i) => {
    const C = vfrom(M, T, (g * cc) / 2);
    o[`${k}${i + 1}`] = C;
    o[`${k}${i + 1}h`] = vfrom(C, vadd(vmul(T, g * Math.cos(h * D2R)), vmul(n, Math.sin(h * D2R))), 1.075);
  });
  return o;
}
/** metallacycle in its own plane (xy), turned about x by `tilt` (bottom towards the viewer) */
function cycle(tilt: number): Pos {
  const pl = (x: number, y: number): Vec3 => [x, y * Math.cos(tilt * D2R), -y * Math.sin(tilt * D2R)];
  const p: Pos = { A1: pl(1.285, -1.427), A2: pl(0.725, -2.666), B2: pl(-0.725, -2.666), B1: pl(-1.285, -1.427) };
  const h = (a: string, b: Vec3, c: Vec3) => (p[a + 'h'] = vfrom(p[a], fill1(p[a], b, c), 1.085));
  h('A1', O, p.A2); h('A2', p.A1, p.B2); h('B2', p.A2, p.B1); h('B1', p.B2, O);
  return p;
}
const mixp = (a: Pos, b: Pos, t: number): Pos => Object.fromEntries(Object.keys(a).map((k) => [k, vlerp(a[k], b[k], t)]));

const farA = yne('A', 1, 78, 5.0, 0, 1.2, 0, [0, 0, 1.6]);
const farB = yne('B', -1, 52, 5.6, 0, 1.2, 0, [0, -0.2, 1.6]);
const P2out: Vec3 = [2.2, -4.5, -1.6];
const P1out: Vec3 = [-4.5, 0.1, -2.6];
const A0 = yne('A', 1, 48, 1.88, 0, 1.25, 32), B0 = yne('B', -1, 48, 1.88, 0, 1.25, 32);
const A45 = yne('A', 1, 51, 1.88, 48, 1.26, 32), B45 = yne('B', -1, 51, 1.88, 48, 1.26, 32);
const ts = { ...yne('A', 1, 53, 1.88, 88, 1.29, 36), ...yne('B', -1, 53, 1.88, 88, 1.29, 36) };
const cyc = cycle(0);
const TSC: Pos = mixp(ts, { A1: cyc.A1, A1h: cyc.A1h, A2: cyc.A2, A2h: cyc.A2h, B1: cyc.B1, B1h: cyc.B1h, B2: cyc.B2, B2h: cyc.B2h }, 0.35);
const F: Pos[] = [
  { ...REST, ...ph3('P1', vmul(low(-1, 49), 2.2)), ...ph3('P2', vmul(low(1, 49), 2.2)), ...farA, ...farB },
  { ...REST, ...ph3('P1', vmul(low(-1, 50), 2.19)), ...ph3('P2', vfrom(O, [0.42, -0.8, -0.42], 3.2), [0.42, -0.8, -0.42]), ...yne('A', 1, 70, 3.0, 0, 1.21, 10, [0, 0, 0.9]), ...farB },
  { ...REST, ...ph3('P1', vmul(low(-1, 49), 2.19)), ...ph3('P2', P2out, [0.4, -1, -0.3]), ...A0, ...farB },
  { ...REST, ...ph3('P1', vfrom(O, [-0.85, -0.12, -0.5], 3.3), [-0.85, -0.12, -0.5]), ...ph3('P2', P2out, [0.4, -1, -0.3]), ...A0, ...yne('B', -1, 38, 3.1, 0, 1.21, 10, [0, 0, 1.0]) },
  { ...REST, ...ph3('P1', P1out, [-0.85, 0, -0.5]), ...ph3('P2', P2out, [0.4, -1, -0.3]), ...A0, ...B0 },
  { ...REST, ...ph3('P1', P1out, [-0.85, 0, -0.5]), ...ph3('P2', P2out, [0.4, -1, -0.3]), ...A45, ...B45 },
  { ...REST, ...ph3('P1', P1out, [-0.85, 0, -0.5]), ...ph3('P2', P2out, [0.4, -1, -0.3]), ...TSC },
  { ...REST, ...ph3('P1', [-1.6, -1.9, -4.2], [-0.4, -0.4, -0.8]), ...ph3('P2', P2out, [0.4, -1, -0.3]), ...cyc },
  { ...REST, ...ph3('P1', [-0.4, -1.6, -2.8], [-0.1, -0.5, -0.85]), ...ph3('P2', P2out, [0.4, -1, -0.3]), ...cycle(18) },
  { ...REST, ...ph3('P1', vfrom(O, [0, -0.55, -0.835], 2.22)), ...ph3('P2', P2out, [0.4, -1, -0.3]), ...cycle(35) },
];

const alk = (k: string): AtomDef[] => ['1', '2'].flatMap((n) => [{ id: k + n, el: 'C', lab: n === '1' ? 'Cα' : 'Cβ' }, { id: `${k}${n}h`, el: 'H', lab: '' }]);
const atoms: AtomDef[] = [
  { id: 'Co', el: 'Co' }, ...alk('A'), ...alk('B'), ...['P1', 'P2'].flatMap((p) => [{ id: p, el: 'P' }, ...['a', 'b', 'c'].map((s) => ({ id: p + s, el: 'H', lab: '' }))]),
  ...N5.flatMap((k) => [{ id: `Q${k}`, el: 'C', lab: '' }, { id: `R${k}`, el: 'H', lab: '' }]),
];
const one = (a: string, b: string, o = 1): BondDef => ({ a, b, o });
const bonds: BondDef[] = [
  one('A1', 'A2', 3), one('B1', 'B2', 3), one('A2', 'B2', 0), { a: 'Co', b: 'A1', o: 0, dative: 'A1' }, { a: 'Co', b: 'B1', o: 0, dative: 'B1' }, { a: 'Co', b: 'P1', o: 1, dative: 'P1' }, { a: 'Co', b: 'P2', o: 1, dative: 'P2' },
  ...['A1', 'A2', 'B1', 'B2'].map((c) => one(c, c + 'h')), ...['P1', 'P2'].flatMap((p) => ['a', 'b', 'c'].map((s) => one(p, p + s))),
  ...N5.flatMap((k) => [{ a: `Q${k}`, b: `Q${nx(k)}`, o: 1.5, ref: '@cp' }, one(`Q${k}`, `R${k}`)]),
];
const links: LinkDef[] = [
  { id: 'cp', kind: 'eta', metal: 'Co', atoms: N5.map((k) => `Q${k}`), pairs: 3 }, { id: 'eA', kind: 'eta', metal: 'Co', atoms: ['A1', 'A2'], pairs: 1, on: 0 }, { id: 'eB', kind: 'eta', metal: 'Co', atoms: ['B1', 'B2'], pairs: 1, on: 0 },
];
const co1: MetalState = { ox: 1, d: 8, ve: 18, unpaired: 0 };
const co16: MetalState = { ox: 3, d: 6, ve: 16, unpaired: 0, why: '两个炔原来各给一对电子，共用掉 Co 的一对 d 电子后变成两根 Co–C 键，Co 的价电子总数少 2，空出一个位置' };
const co3: MetalState = { ox: 3, d: 6, ve: 18, unpaired: 0 };
const q1 = { Co: '+', '@cp': '−' };
const q3 = { Co: '3+', '@cp': '−', A1: '−', B1: '−' };
const nA = low(1, 48);
const orbitals: OrbitalDef[] = [
  { id: 'giveA', lobes: [{ at: 'Co', dir: nA, len: 1.25, w: 0.85, ph: 1 }, { at: 'A1', dir: vmul(nA, -1), len: 0.85, w: 0.65, ph: 1 }, { at: 'A2', dir: vmul(nA, -1), len: 0.85, w: 0.65, ph: 1 }, { at: 'A1', dir: nA, len: 1.0, w: 0.65, ph: -1 }, { at: 'A2', dir: nA, len: 1.0, w: 0.65, ph: -1 }] },
  {
    // filled d(x²−y²)-type orbital of Co (side lobes ph 1, lower lobe ph −1) with the in-phase sum of the two in-plane π*: the β carbons are bonding to each other
    id: 'couple', nodes: [{ between: ['A1', 'A2'], r: 0.6 }, { between: ['B1', 'B2'], r: 0.6 }],
    lobes: [
      ...d4('Co', [1, 0, 0], [0, 1, 0], 1, 1.25, 0.7), { at: 'A1', toward: 'Co', len: 0.95, w: 0.65, ph: 1 }, { at: 'B1', toward: 'Co', len: 0.95, w: 0.65, ph: 1 }, { at: 'A1', away: 'Co', len: 0.8, w: 0.55, ph: -1 }, { at: 'B1', away: 'Co', len: 0.8, w: 0.55, ph: -1 },
      { at: 'A2', toward: 'B2', len: 1.05, w: 0.7, ph: -1 }, { at: 'B2', toward: 'A2', len: 1.05, w: 0.7, ph: -1 }, { at: 'A2', away: 'B2', len: 0.8, w: 0.55, ph: 1 }, { at: 'B2', away: 'A2', len: 0.8, w: 0.55, ph: 1 },
    ],
  },
  { id: 'open', lobes: [...dz2('Co', [0, -0.55, -0.835], 1, 1.35, 0.85), { at: 'P1', toward: 'Co', len: 1.3, w: 0.85, ph: 1 }] },
];

const rx: Reaction = {
  id: 'oxidative-coupling',
  module: 'organometallic-steps',
  equation: '[CpCo(PR₃)₂] + 2 RC≡CR → [CpCo(PR₃)(C₄R₄)] + PR₃（图中炔画成乙炔）',
  netCharge: 0,
  view: { target: [0, -0.9, 0], dir: [0.3, 0.3, 0.9], dist: 15.5 },
  atoms, bonds, links, orbitals,
  centers: { cp: N5.map((k) => `Q${k}`) },
  lps: [{ id: 'p1', atom: 'P1', toward: 'Co', on: 0 }, { id: 'p2', atom: 'P2', toward: 'Co', on: 0 }, { id: 'd', atom: 'Co', dir: [0, -1, 0] }],
  spectators: N5.flatMap((k) => [`Q${k}`, `R${k}`]),
  simplified: 'PPh₃ 画成 PH₃，炔的取代基 R 都画成 H。每一次“膦换成炔”实际上分两步：膦先离开，炔再占据空位；图中合成一步画。',
  truncated: { P1: 'PPh₃ 的三个苯基', P2: 'PPh₃ 的三个苯基', A1h: '炔的取代基 R', A2h: '炔的取代基 R', B1h: '炔的取代基 R', B2h: '炔的取代基 R' },
  arrows: [
    { id: 'p2', from: { bond: ['Co', 'P2'] }, to: { atom: 'P2' }, side: [-1, -0.4, 0], bend: 0.8 },
    { id: 'gA', from: { bond: ['A1', 'A2'] }, to: { atom: 'Co' }, side: [0, 1, 0], bend: 0.6 },
    { id: 'p1', from: { bond: ['Co', 'P1'] }, to: { atom: 'P1' }, side: [0, 1, 0], bend: 0.8 },
    { id: 'gB', from: { bond: ['B1', 'B2'] }, to: { atom: 'Co' }, side: [0, -1, 0], bend: 0.6 },
    { id: 'k1', from: { lp: 'd' }, to: { atom: 'A1' }, side: [0.4, 1, 0], bend: 0.7 },
    { id: 'k2', from: { bond: ['A1', 'A2'] }, to: { bond: ['A2', 'B2'] }, side: [1, -1, 0], bend: 0.8 },
    { id: 'k3', from: { bond: ['B1', 'B2'] }, to: { bond: ['Co', 'B1'] }, side: [-1, 0, 0], bend: 0.8 },
    { id: 'p3', from: { lp: 'p1' }, to: { atom: 'Co' }, side: [-1, 0, 0], bend: 0.6 },
  ],
  keyframes: [
    {
      title: '起点：两个膦的 Co(I) 配合物', ep: 0, pos: F[0], q: q1, metals: { Co: co1 }, arrows: ['p2', 'gA'],
      text: 'Co 是 +1 价、d⁸、18 电子，没有空位。所以炔不能直接加上去，必须先有一个膦离开。',
    },
    {
      title: '过渡态 1：第一个炔换下一个膦', ts: true, ep: 0.12, pos: F[1], q: q1, arrows: ['p2', 'gA'], bonds: { 'Co-P2': 0.4 }, link: { eA: 0.3 }, lp: { p2: 0.6 },
      text: '右边的膦带着自己的电子对离开，炔随后占据空位。中间短暂出现的 16 电子 [CpCo(PR₃)] 没有单独画出。',
    },
    {
      title: '炔配合物', ep: 0.24, pos: F[2], q: q1, metals: { Co: co1 }, arrows: ['p1', 'gB'], orbs: ['giveA'], bonds: { 'Co-P2': 0 }, link: { eA: 1 }, lp: { p2: 1 },
      text: '炔侧着配位，给出一对 π 电子，Co 又是 18 电子。C≡C 伸长，两端的 H 向后弯。这种配合物有的可以分离出来。',
      orb: '炔的 π 电子给入 Co 的空轨道，同相重叠；Co 的满 d 轨道同时反馈给炔的 π*（图中没有画）。',
    },
    {
      title: '过渡态 2：第二个炔换下另一个膦', ts: true, ep: 0.36, pos: F[3], q: q1, arrows: ['p1', 'gB'], bonds: { 'Co-P1': 0.4 }, link: { eB: 0.3 }, lp: { p1: 0.6 },
      text: '同样的取代再发生一次。',
    },
    {
      title: '双炔配合物', ep: 0.48, pos: F[4], q: q1, metals: { Co: co1 }, bonds: { 'Co-P1': 0 }, link: { eB: 1 }, lp: { p1: 1 },
      text: '两个炔都与 Co 结合，仍是 Co(I)、18 电子。两个 C≡C 都大致与 Cp 环平行，彼此的碳还没有对准。',
    },
    {
      title: '两个炔转到同一平面', ep: 0.55, pos: F[5], q: q1, metals: { Co: co1 }, arrows: ['k1', 'k2', 'k3'],
      text: '两个炔像螺旋桨一样各自转动，下面的两个碳（Cβ）逐渐相对。能量开始上升，这里还不是过渡态。',
    },
    {
      title: '过渡态 3：Cβ–Cβ 键形成', ts: true, ep: 0.64, pos: F[6], q: { Co: 'δ+', '@cp': '−', A1: 'δ−', B1: 'δ−' }, arrows: ['k1', 'k2', 'k3'], orbs: ['couple'],
      bonds: { 'A1-A2': 2.5, 'B1-B2': 2.5, 'A2-B2': 0.5, 'Co-A1': 0.5, 'Co-B1': 0.5 }, link: { eA: 0.4, eB: 0.4 }, lp: { d: 0.5 },
      text: '三件事同时进行：两个 Cβ 之间成键，两个 Cα 与 Co 成 σ 键，两根 C≡C 各失去一根 π 键。',
      orb: 'Co 的满 d 轨道与两个炔 π* 的同相组合重叠：每个 Cα 都与 Co 同相，两个 Cβ 之间也同相。所以同一对电子流过去，既形成 Co–C 键，又把两个炔连在一起。Co 失去的正是这对 d 电子。',
    },
    {
      title: '16 电子的钴杂环戊二烯', ep: 0.76, pos: F[7], q: q3, metals: { Co: co16 }, arrows: ['p3'], orbs: ['open'], link: { eA: 0, eB: 0 },
      bonds: { 'A1-A2': 2, 'B1-B2': 2, 'A2-B2': 1, 'Co-A1': 1, 'Co-B1': 1 }, lp: { d: 0 },
      text: '得到五元环：一个 Co 加四个碳，环里有两根 C=C。Co 从 +1 升到 +3，价电子从 18 降到 16。“氧化”指金属的氧化态升高 2，“偶联”指两个炔连了起来。',
      orb: 'Co 空出一个朝后的位置，膦的孤对电子可以给进来。',
    },
    {
      title: '过渡态 4：膦补上空位', ts: true, ep: 0.88, pos: F[8], q: q3, arrows: ['p3'], orbs: ['open'], bonds: { 'Co-P1': 0.4 }, lp: { p1: 0.6 },
      text: '溶液里的一个膦从背面加到 Co 上，五元环向前让。如果没有膦，第三个炔也可以占据这里。',
      orb: '膦的孤对电子与 Co 的空轨道同相重叠。',
    },
    {
      title: '产物：18 电子的钴杂环戊二烯', ep: 1, pos: F[9], q: q3, metals: { Co: co3 }, bonds: { 'Co-P1': 1 }, lp: { p1: 0 },
      text: 'Co(III)、d⁶、18 电子，带有大取代基时可以分离出来。总的结果是：两个炔换下一个膦，并连成了一个含 Co 的五元环。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.52, type: 'R', label: 'CpCo(PR₃)₂' }, { id: 'TS1', x: 0.12, E: 0.86, type: 'TS', label: '取代 1‡' }, { id: 'I1', x: 0.24, E: 0.46, type: 'I', label: '炔配合物' }, { id: 'TS2', x: 0.36, E: 0.84, type: 'TS', label: '取代 2‡' },
      { id: 'I2', x: 0.48, E: 0.55, type: 'I', label: '双炔' }, { id: 'TS3', x: 0.64, E: 0.74, type: 'TS', label: '偶联‡' }, { id: 'I3', x: 0.76, E: 0.3, type: 'I', label: '16 e⁻ 环' }, { id: 'TS4', x: 0.88, E: 0.38, type: 'TS', label: '加膦‡' }, { id: 'P', x: 1, E: 0.12, type: 'P', label: '18 e⁻ 环' },
    ],
  },
  factors: [
    {
      id: 's', label: '不饱和底物',
      options: [
        { label: '两个炔', text: '炔的 π 键多一组，失去一组以后仍剩 C=C，能量上有利，偶联容易发生。' },
        { label: '两个烯', dE: { TS3: 0.14, I3: 0.14, P: 0.14 }, text: '得到饱和的金属环戊烷，比炔困难。烯烃要有吸电子基（如 C₂F₄）或环张力，才容易发生。' },
      ],
    },
    {
      id: 'p', label: '游离的膦',
      options: [
        { label: '少', text: '膦离开后，空位主要被炔占据，反应顺利进行。' },
        { label: '多', dE: { TS1: 0.06, TS2: 0.08 }, text: '膦会抢回空位，生成双炔配合物的机会减少，反应变慢。这也说明膦要先离开。' },
      ],
    },
    {
      id: 'n', label: '接下来的反应',
      options: [
        { label: '停在金属环', text: '取代基大、又有膦占住空位时，钴杂环戊二烯可以分离出来。' },
        { label: '再来一个炔', text: '第三个炔占据空位，与环里的四个碳结合，生成苯环，CpCo 则回到 Co(I)。这就是炔的 [2+2+2] 环三聚，Co 是催化剂。总结果好像丁二烯与炔做了一次 Diels–Alder 反应。' },
        { label: '来一个腈 RC≡N', text: '同样的办法可以得到吡啶环。' },
      ],
    },
    {
      id: 'r', label: '两端不同的炔',
      options: [
        { label: '对称炔', text: '只有一种连法。' },
        { label: '一端取代基大', text: '大的基团倾向于留在 Cα，也就是靠近 Co 的位置；小的一端连成 Cβ–Cβ 键，这样偶联时两个大基团不会相撞（待核实）。' },
      ],
    },
  ],
  caveats: [
    '绿色的线表示 η 配位：每个炔按给出一对电子计算，Cp⁻ 给三对。C≡C 按游离的炔画成三键，实际上给予和反馈都使它变弱、变长。',
    'Co–C 键按离子法记账，两个 Cα 标“−”，Co 是 +3 价。Cp 环的一个负电荷由五个碳平分，标在环的中心。',
    '每一次“膦换炔”合并了离开与占位两个基元步骤，能量图上也只画一个峰。',
    '双炔配合物中两个炔的朝向、偶联过渡态的结构，以及 16 电子金属环是否为单重态，都没有对照计算结果（待核实）。',
    '键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
