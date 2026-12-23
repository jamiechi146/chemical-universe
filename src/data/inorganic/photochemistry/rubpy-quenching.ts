import type { AtomDef, BondDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vadd, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { d4, type Pos } from '../helpers.ts';

/*
 * [Ru(bpy)3]2+ + light → *[Ru(bpy)3]2+ (1MLCT → 3MLCT);  * + MV2+ → [Ru(bpy)3]3+ + MV•+ (outer sphere).
 * Ru on the left with one whole bpy (atoms ending in p / q for its two rings) in the xy plane pointing to +x; the other two bpy are
 * cut to HN=CH–CH=NH. MV2+ (rings r / s, long axis along y) lies in the same plane on the right.
 * Bookkeeping of the added electron in one resonance form: bpy•−: N1p⁻ and C2p•; MV•+: N1r with a lone pair and C4r•.
 * Lengths (Å): Ru–N 2.06, ring C–C and C–N 1.38, C–C between the rings 1.47, N–CH3 1.48.
 */
const RU: Vec3 = [-5.6, 0, 0];
const h = Math.SQRT1_2;
const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];
const at = (deg: number): Vec3 => [Math.cos(deg * D2R), Math.sin(deg * D2R), 0];
const NAMES = ['N1', 'C2', 'C3', 'C4', 'C5', 'C6'];
const S = 1.38;
/** hexagon in the xy plane: centre c, direction (deg) of N1 seen from the centre, sense of numbering; H on every atom not in `bare` */
function ring(k: string, c: Vec3, a0: number, sense: 1 | -1, bare: string[]): Pos {
  const o: Pos = {};
  NAMES.forEach((n, i) => {
    const u = at(a0 + sense * 60 * i);
    o[n + k] = vadd(c, vmul(u, S));
    if (!bare.includes(n)) o['H' + n[1] + k] = vadd(c, vmul(u, S + 1.08));
  });
  return o;
}
/** bpy with N1p, N1q at distance r from Ru and mirror plane y = 0 */
function bpy(r: number): Pos {
  // centre of the upper ring so that C2p sits at y = 0.735 and points straight down, N1p at the distance r
  const cy = 0.735 + S;
  const ny = cy - S / 2; // N1p is the neighbour of C2p on the metal side
  const cx = RU[0] + Math.sqrt(r * r - ny * ny) + S * Math.cos(30 * D2R);
  return { ...ring('p', [cx, cy, 0], 210, 1, ['N1', 'C2']), ...ring('q', [cx, -cy, 0], 150, -1, ['N1', 'C2']) };
}
/** HN=CH–CH=NH on two cis sites u, v */
function dim(k: string, u: Vec3, v: Vec3, r: number): Pos {
  const m = vnorm(vadd(u, v));
  const w = vnorm(vsub(u, v));
  const p = (a: number, b: number): Vec3 => vadd(RU, vadd(vmul(m, a), vmul(w, b)));
  const a = r * Math.cos(39.5 * D2R);
  const b = r * Math.sin(39.5 * D2R);
  const c = a + Math.sqrt(1.29 ** 2 - (b - 0.735) ** 2);
  const o: Pos = { ['Na' + k]: p(a, b), ['Nb' + k]: p(a, -b), ['Ca' + k]: p(c, 0.735), ['Cb' + k]: p(c, -0.735) };
  o['HNa' + k] = p(a + 0.35, b + 0.95);
  o['HNb' + k] = p(a + 0.35, -b - 0.95);
  o['HCa' + k] = p(c + 0.92, 1.3);
  o['HCb' + k] = p(c + 0.92, -1.3);
  return o;
}
const complex = (r: number): Pos => ({ Ru: RU, ...bpy(r), ...dim('1', [-h, h, 0], Z, 2.06), ...dim('2', [-h, -h, 0], [0, 0, -1], 2.06) });
/** N-methyl groups: n = direction N → CH3 */
const methyl = (k: string, N: Vec3, n: Vec3): Pos => {
  const C = vfrom(N, n, 1.48);
  const o: Pos = { ['Cm' + k]: C };
  [0, 120, 240].forEach((t, i) => {
    const s = vadd(vmul(X, Math.cos(t * D2R)), vmul(Z, Math.sin(t * D2R)));
    o['Hm' + k + 'abc'[i]] = vfrom(C, vadd(vmul(n, 0.34), vmul(s, 0.94)), 1.09);
  });
  return o;
};
/** MV with its midpoint at c; cc = bond between the rings */
function mv(c: Vec3, cc: number): Pos {
  const d = cc / 2 + S;
  const up = vadd(c, [0, d, 0]);
  const dn = vadd(c, [0, -d, 0]);
  return {
    ...ring('r', up, 90, 1, ['N1', 'C4']), ...ring('s', dn, -90, 1, ['N1', 'C4']), ...methyl('r', vadd(up, [0, S, 0]), Y), ...methyl('s', vadd(dn, [0, -S, 0]), [0, -1, 0]),
  };
}
const F: Pos[] = [
  { ...complex(2.06), ...mv([6.4, 0, 0], 1.48) },
  { ...complex(2.05), ...mv([6.2, 0, 0], 1.48) },
  mv([4.35, 0, 0], 1.48),
  { ...complex(2.05), ...mv([4.2, 0, 0], 1.46) },
  { ...complex(2.05), ...mv([4.6, 0, 0], 1.43) },
  mv([6.4, 0, 0], 1.43),
];

/* ---------- atoms and bonds ---------- */
const H4 = ['H3', 'H4', 'H5', 'H6'];
const dimIds = ['1', '2'].map((k) => ['Na', 'Nb', 'Ca', 'Cb', 'HNa', 'HNb', 'HCa', 'HCb'].map((a) => a + k));
const el = (id: string) => (id === 'Ru' ? 'Ru' : id[0]);
const pq = ['p', 'q'].flatMap((k) => [...NAMES, ...H4].map((a) => a + k));
const rs = ['r', 's'].flatMap((k) => [...NAMES, 'H2', 'H3', 'H5', 'H6', 'Cm', 'Hm'].flatMap((a) => (a === 'Hm' ? ['a', 'b', 'c'].map((s) => 'Hm' + k + s) : [a + k])));
const atoms: AtomDef[] = ['Ru', ...pq, ...rs, ...dimIds.flat()].map((id) => ({ id, el: el(id) }));
const ringBonds = (k: string, o: number[]): BondDef[] => NAMES.map((n, i) => ({ a: n + k, b: NAMES[(i + 1) % 6] + k, o: o[i], ref: '@g' + k }));
const bonds: BondDef[] = [
  ...['p', 'q'].flatMap((k) => [{ a: 'Ru', b: 'N1' + k, o: 1, dative: 'N1' + k }, ...ringBonds(k, [2, 1, 2, 1, 2, 1]), ...H4.map((x) => ({ a: 'C' + x[1] + k, b: x + k, o: 1 }))]), { a: 'C2p', b: 'C2q', o: 1 },
  ...['r', 's'].flatMap((k) => [...ringBonds(k, [2, 1, 2, 1, 2, 1]), ...['2', '3', '5', '6'].map((n) => ({ a: 'C' + n + k, b: 'H' + n + k, o: 1 })), { a: 'N1' + k, b: 'Cm' + k, o: 1 }, ...['a', 'b', 'c'].map((s) => ({ a: 'Cm' + k, b: 'Hm' + k + s, o: 1 }))]),
  { a: 'C4r', b: 'C4s', o: 1 },
  ...['1', '2'].flatMap((k) => [
    ...['a', 'b'].flatMap((s) => [{ a: 'Ru', b: `N${s}${k}`, o: 1, dative: `N${s}${k}` }, { a: `N${s}${k}`, b: `C${s}${k}`, o: 2 }, { a: `N${s}${k}`, b: `HN${s}${k}`, o: 1 }, { a: `C${s}${k}`, b: `HC${s}${k}`, o: 1 }]), { a: 'Ca' + k, b: 'Cb' + k, o: 1 },
  ]),
];
const TU: Vec3 = vnorm([1, 0, 1]);
const lps: LpDef[] = [
  { id: 'pRu', atom: 'Ru', dir: TU }, { id: 'rRu', atom: 'Ru', dir: TU, e: 1, on: 0 },
  { id: 'nb', atom: 'N1p', dir: Z, on: 0 }, { id: 'rb', atom: 'C2p', dir: Z, e: 1, on: 0 },
  { id: 'nm', atom: 'N1r', dir: Z, on: 0 }, { id: 'rm', atom: 'C4r', dir: Z, e: 1, on: 0 },
];
const pz = (a: string, ph: 1 | -1, s = 1) => [{ at: a, dir: Z, len: 1.15 * s, w: 0.75 * s, ph }, { at: a, dir: vmul(Z, -1), len: 1.15 * s, w: 0.75 * s, ph: -ph as 1 | -1 }];

/* ---------- states ---------- */
const ru2: MetalState = { ox: 2, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const why = 't₂g 上缺一个电子；配体场很强，配合物仍然完整';
const ru3x: MetalState = { ox: 3, d: 5, ve: 17, unpaired: 1, spin: 'low', occ: [2, 2, 1, 0, 0], why };
const ru3: MetalState = { ox: 3, d: 5, ve: 17, unpaired: 1, spin: 'low', why };
const Q0 = { Ru: '2+', N1r: '+', N1s: '+' };
const QX = { Ru: '3+', N1p: '−', C2p: '•', N1r: '+', N1s: '+' };
const QP = { Ru: '3+', C4r: '•', N1s: '+' };
const ox = { radicals: ['Ru', 'C2p'], exceptions: { C2p: 'radical' as const }, metals: { Ru: ru3x } };
const X3 = { term: '³MLCT', mult: 3 as const, text: '³MLCT：Ru(III)–bpy•⁻，两个单电子自旋相同' };

const rx: Reaction = {
  id: 'rubpy-quenching',
  module: 'photochemistry',
  equation: '[Ru(bpy)₃]²⁺* + MV²⁺ → [Ru(bpy)₃]³⁺ + MV⁺·（* 由 hν 激发得到）',
  netCharge: 4,
  view: { target: [-0.2, 0, 0], dir: [0.1, 0.38, 1], dist: 25 },
  atoms, bonds, lps,
  centers: { gp: NAMES.map((n) => n + 'p'), gq: NAMES.map((n) => n + 'q'), gr: NAMES.map((n) => n + 'r'), gs: NAMES.map((n) => n + 's') },
  spectators: dimIds.flat(),
  simplified: '三个 bpy（2,2′-联吡啶）中只有一个画完整，另外两个截成 HN=CH–CH=NH，只保留与 Ru 成键的部分。溶剂和抗衡离子没有画出。MV²⁺ 的两个环画成共平面。',
  truncated: { Ca1: 'bpy 的吡啶环', Cb1: 'bpy 的吡啶环', Ca2: 'bpy 的吡啶环', Cb2: 'bpy 的吡啶环' },
  fields: [{ metal: 'Ru', z: 'Na1', x: 'N1p', ligands: ['N1p', 'N1q', 'Na1', 'Nb1', 'Na2', 'Nb2'].map((a) => ({ a, s: 1.2, p: -0.08, r0: 2.06 })) }],
  orbitals: [
    { id: 'ct', lobes: [...d4('Ru', TU, vnorm([1, 0, -1]), 1, 1.45, 0.8), ...pz('N1p', 1), ...pz('N1q', 1), ...pz('C2p', -1, 0.9), ...pz('C2q', -1, 0.9)] },
    { id: 'et', lobes: [...pz('N1p', 1, 0.9), ...pz('N1q', 1, 0.9), ...pz('C2p', -1, 1.1), ...pz('C2q', -1, 1.1), ...pz('C4r', -1, 1.1), ...pz('C4s', -1, 1.1), ...pz('N1r', -1, 0.9), ...pz('N1s', -1, 0.9)] },
  ],
  arrows: [
    { id: 'ex', from: { lp: 'pRu' }, to: { atom: 'C2p' }, side: Y, bend: 0.5, half: true },
    { id: 'et', from: { lp: 'rb' }, to: { atom: 'C4r' }, side: [0, -1, 0], bend: 0.4, half: true },
  ],
  keyframes: [
    {
      title: '反应物：[Ru(bpy)₃]²⁺ 与 MV²⁺', ep: 0, pos: F[0], q: Q0, metals: { Ru: ru2 }, arrows: ['ex'], orbs: ['ct'], photo: 'hν：Ru 的 t₂g → bpy 的 π*（MLCT）',
      text: 'Ru(II) 是低自旋 d⁶，t₂g 全满，溶液呈橙红色。MV²⁺ 是甲基紫精，容易接受一个电子。在暗处，两者混在一起也不反应。',
      orb: 'Ru 填满的 t₂g 轨道与 bpy 空的 π* 轨道（LUMO）同相重叠。蓝光把一个电子从 Ru 送到 bpy，叫作金属到配体的电荷转移（metal-to-ligand charge transfer，MLCT）。',
    },
    {
      title: '激发单重态 ¹MLCT', ep: 0.1, q: QX, ...ox, lp: { pRu: 0, rRu: 1, nb: 1, rb: 1 }, bonds: { 'N1p-C2p': 1 },
      excited: { term: '¹MLCT', mult: 1, text: '¹MLCT：Ru(III)–bpy•⁻，两个单电子自旋相反' },
      text: 'Ru 变成 +3，一个 bpy 变成自由基阴离子 bpy•⁻。电子在吸光时不改变自旋，所以先得到单重态。单电子其实分布在两个环上，图中只画一种共振式。',
    },
    {
      title: '系间窜越：到达 ³MLCT', ep: 0.24, pos: F[1], q: QX, ...ox, excited: X3,
      text: '一个电子的自旋翻转。Ru 是重原子，自旋–轨道耦合很强，这一步极快：吸光后约 300 飞秒，配合物就已到达能量最低的激发态。从三重态回到基态又要翻转自旋，所以它的寿命较长，来得及遇到别的分子。',
    },
    {
      title: '相遇：³MLCT 与 MV²⁺ 靠近', ep: 0.24, pos: F[2], q: QX, ...ox, arrows: ['et'], orbs: ['et'], excited: X3,
      text: '激发态中，电子已经在配合物外缘的 bpy 上，给出去很方便。两个离子都带正电，互相排斥，但只要靠近，不必成键。能量图没有把“靠近”单独画成一步。',
      orb: 'bpy•⁻ 半满的 π* 轨道与 MV²⁺ 空的 π* 轨道边缘同相，有微弱的重叠，足够让电子过去（定性示意）。',
    },
    {
      title: '过渡态：外层电子转移', ts: true, ep: 0.52, pos: F[3], q: { Ru: '3+', N1p: 'δ−', C2p: 'δ•', N1r: 'δ+', C4r: 'δ•', N1s: '+' }, arrows: ['et'], orbs: ['et'], bonds: { 'N1p-C2p': 1.5, 'N1r-C2r': 1.5, 'C2r-C3r': 1.5, 'C3r-C4r': 1.5 }, lp: { nb: 0.5, rb: 0.5, nm: 0.5, rm: 0.5 },
      text: '电子转移的瞬间，原子核来不及动。所以键长和周围的溶剂要先调整到两边能量相等，电子才能过去：这就是 Marcus 理论的要点。这里键长变化很小，推动力又足，能垒很低。',
      orb: '两个 π* 轨道能量相等时，电子从 bpy 到 MV。',
    },
    {
      title: '电子已经到了 MV 上', ep: 0.78, pos: F[4], q: QP, radicals: ['Ru', 'C4r'], exceptions: { C4r: 'radical' }, metals: { Ru: ru3 }, bonds: { 'N1p-C2p': 2, 'N1r-C2r': 1, 'C2r-C3r': 2, 'C3r-C4r': 1 }, lp: { nb: 0, rb: 0, nm: 1, rm: 1 },
      text: 'bpy 恢复原样，Ru 的 t₂g 缺一个电子。MV⁺· 的单电子分布在两个环上，两环之间的键变短。',
    },
    {
      title: '产物：[Ru(bpy)₃]³⁺ 与 MV⁺·', ep: 1, pos: F[5], q: QP, radicals: ['Ru', 'C4r'], exceptions: { C4r: 'radical' }, metals: { Ru: ru3 },
      text: 'MV⁺· 是深蓝色的，是较强的还原剂；[Ru(bpy)₃]³⁺ 是强氧化剂。一部分光能就存在这两种产物里。如果没有别的物质参与，它们会很快把电子还回去。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.1, type: 'R', label: '基态', term: '¹A₁' }, { id: 'X1', x: 0.1, E: 0.94, type: 'X', via: 'hv', term: '¹MLCT', label: '¹MLCT' }, { id: 'X2', x: 0.24, E: 0.76, type: 'X', via: 'isc', term: '³MLCT', label: '³MLCT' },
      { id: 'TS', x: 0.52, E: 0.83, type: 'TS', label: '电子转移‡' }, { id: 'P', x: 1, E: 0.58, type: 'P', label: 'Ru(III) + MV⁺·' },
    ],
  },
  factors: [
    {
      id: 'd', label: '猝灭的方向',
      options: [
        { label: '氧化猝灭：MV²⁺ 接受电子', text: '激发态给出 bpy 上的电子，Ru 最后是 +3。激发态比基态容易给出电子，因为电子已经在能量高的 π* 上。' },
        { label: '还原猝灭：遇到电子给体', dE: { P: -0.04 }, text: '激发态也比基态容易得到电子，因为 t₂g 上空出了一个位置。电子给体（例如某些胺）把电子交给 Ru，得到 [Ru(bpy)₃]⁺，其中 Ru 仍是 +2，多出的电子在 bpy 上。图中画的是氧化猝灭，这个选项只移动产物的能量。' },
      ],
    },
    {
      id: 'a', label: '电子受体',
      options: [
        { label: 'MV²⁺', text: '容易还原，推动力足够，猝灭很快。' },
        { label: '更难还原的受体', dE: { TS: 0.08, P: 0.14 }, text: '推动力变小，能垒升高，电子转移变慢，更多的激发态在相遇之前就发光或放热，回到基态。' },
        { label: '不靠光：基态直接反应', jump: 'outer-cross', text: '基态的 Ru(II) 还原性太弱，不能把电子交给 MV²⁺。外层电子转移的一般规律见这个条目。' },
      ],
    },
    {
      id: 'b', label: '产物的去向',
      options: [
        { label: '没有别的物质', text: 'MV⁺· 与 [Ru(bpy)₃]³⁺ 再次相遇，电子返回，光能变成热。' },
        { label: '加入牺牲还原剂和 Pt', dE: { P: -0.2 }, text: '牺牲还原剂先把 Ru(III) 还原成 Ru(II)，配合物可以再吸光；MV⁺· 在 Pt 表面把 H⁺ 还原成 H₂。这样光能就存进了 H₂。' },
      ],
    },
  ],
  caveats: [
    'bpy•⁻ 和 MV⁺· 中的单电子都是离域的，图中各取一种共振式。³MLCT 的电子一般认为停在一个 bpy 上，并能在三个 bpy 之间转移。',
    '两个离子在同一平面内边缘对边缘，是为了看清楚；实际相遇时的朝向各种各样，也可能是环面对着环面。',
    '猝灭还可以通过能量转移发生，激发态把能量整个交给别的分子；与 MV²⁺ 的反应是电子转移，因为能直接观察到 MV⁺·。',
    '键长取典型值（待核实），能量图、d 轨道能级和轨道形状为定性示意。',
  ],
};
export default rx;
