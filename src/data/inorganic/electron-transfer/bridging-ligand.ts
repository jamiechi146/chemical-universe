import type { BondDef, Keyframe, Lobe, MetalState, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { bound, dz2, ligAtoms, ligBonds, ligIds, ligand, type Pos } from '../helpers.ts';

/*
 * [Co(NH3)5(isonicotinamide)]3+ + [Cr(H2O)6]2+: Cr(II) attacks the far end (amide O) of the bridge.
 *   default 'chemical' mechanism: the electron stops on the ligand (radical anion), then goes on to Co
 *   variant 'res': the electron crosses the ligand in one step
 * The ligand lies in the xy plane with the pyridine N at NX on the x axis, Co to its left, Cr beyond the oxygen.
 * W leaves Cr, V is another solvent water that takes the free site on Co.
 * Typical lengths (Å): Co(III)–N 1.96, Co(II)–N 2.15, Cr(II)–O 2.07 / 2.39 (axial), Cr(III)–O 1.98.
 */
const NX = -2.6;
const at = (x: number, y: number): Vec3 => [NX + x, y, 0];
const ang = (deg: number): Vec3 => [Math.cos(deg * D2R), Math.sin(deg * D2R), 0];
const X: Vec3 = [1, 0, 0];
const MX: Vec3 = [-1, 0, 0];
const Z: Vec3 = [0, 0, 1];
const q = Math.SQRT1_2;
const EQ: Vec3[] = [[0, q, q], [0, q, -q], [0, -q, -q], [0, -q, q]];
/* O → Cr, and the direction across it in the plane of the ligand */
const A = ang(18);
const E1 = ang(108);
const CEQ: Vec3[] = [[q, q], [q, -q], [-q, -q], [-q, q]].map(([a, b]) => vadd(vmul(E1, a), vmul(Z, b)));

interface G { co: number; am: number; cr: number; eq: number; ax: number; oc?: number; w: Pos; v: Pos }
function frame(g: G): Pos {
  const oc = g.oc ?? 1.24;
  const C7 = at(2.78 + (oc > 1.28 ? 1.43 : 1.5), 0);
  const O = vfrom(C7, ang(60), oc);
  const Nm = vfrom(C7, ang(-60), 1.35);
  const Co: Vec3 = [NX - g.co, 0, 0];
  const Cr = vfrom(O, A, g.cr);
  const ring: Pos = { C2: at(0.69, 1.14), C3: at(2.07, 1.19), C5: at(2.07, -1.19), C6: at(0.69, -1.14) };
  const p: Pos = { Np: at(0, 0), ...ring, C4: at(2.78, 0), C7, O, Nm, Co, Cr, Hm1: vfrom(Nm, X, 1.01), Hm2: vfrom(Nm, ang(-120), 1.01), ...g.w, ...g.v };
  for (const k in ring) p['H' + k[1]] = vfrom(ring[k], vadd(ring[k], [-(NX + 1.39), 0, 0]), 1.08);
  EQ.forEach((d, i) => Object.assign(p, bound(`N${i + 1}`, 'NH3', Co, d, g.am, 30 * i)));
  Object.assign(p, bound('N5', 'NH3', Co, MX, g.am));
  CEQ.forEach((d, i) => Object.assign(p, bound(`O${i + 1}`, 'H2O', Cr, d, g.eq, 90)));
  Object.assign(p, bound('O5', 'H2O', Cr, A, g.ax));
  return p;
}
/* place of Cr for a given O···Cr distance, used for the water W */
const O0 = vfrom(at(4.28, 0), ang(60), 1.24);
const cr = (r: number) => vfrom(O0, A, r);
const W = (O: Vec3, d: Vec3): Pos => ligand('W', 'H2O', O, d, 90);
const V = (O: Vec3, d: Vec3): Pos => ligand('V', 'H2O', O, d, 90);
const gone = W(vadd(cr(2.1), [-1.3, 4.3, 0]), ang(108));
const wait = V([NX - 0.6, 4.1, 0], ang(70));

const FR = {
  r: frame({ co: 1.97, am: 1.96, cr: 5.3, eq: 2.07, ax: 2.39, w: W(vadd(cr(5.3), vmul(A, -2.39)), vmul(A, -1)), v: wait }),
  t1: frame({ co: 1.97, am: 1.96, cr: 2.9, eq: 2.07, ax: 2.37, w: W(vadd(cr(2.9), vmul(vnorm(vadd(vmul(A, -0.62), E1)), 2.75)), ang(120)), v: wait }),
  i1: frame({ co: 1.97, am: 1.96, cr: 2.15, eq: 2.07, ax: 2.36, w: gone, v: wait }),
  t2: frame({ co: 1.97, am: 1.96, cr: 2.05, eq: 2.02, ax: 2.1, oc: 1.28, w: gone, v: wait }),
  i2: frame({ co: 1.97, am: 1.96, cr: 1.95, eq: 1.98, ax: 1.99, oc: 1.32, w: gone, v: wait }),
  t3: frame({ co: 2.05, am: 2.03, cr: 1.96, eq: 1.98, ax: 1.99, oc: 1.28, w: gone, v: wait }),
  dir: frame({ co: 2.05, am: 2.03, cr: 2.05, eq: 2.02, ax: 2.1, w: gone, v: wait }),
  i3: frame({ co: 2.2, am: 2.05, cr: 1.98, eq: 1.98, ax: 1.99, w: gone, v: wait }),
  t4: frame({ co: 2.85, am: 2.12, cr: 1.98, eq: 1.98, ax: 1.99, w: gone, v: V([NX - 1.35, 2.35, 0], ang(60)) }),
  p: frame({ co: 5.3, am: 2.15, cr: 1.98, eq: 1.98, ax: 1.99, w: gone, v: V([NX - 5.3 + 2.17, 0, 0], X) }),
};

const AMM = ['N1', 'N2', 'N3', 'N4', 'N5'];
const AQ = ['O1', 'O2', 'O3', 'O4', 'O5'];
const co3: MetalState = { ox: 3, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const cr2: MetalState = { ox: 2, d: 4, ve: 16, unpaired: 4, spin: 'high', why: '弱场的水配合物，成键以 σ 给予为主，不受 18 电子规则约束' };
const cr3: MetalState = { ox: 3, d: 3, ve: 15, unpaired: 3, why: '3 个 d 电子都在 t₂g 轨道，配位饱和；经典配合物不受 18 电子规则约束' };
const co2ls: MetalState = { ox: 2, d: 7, ve: 19, unpaired: 1, spin: 'low', why: '第 7 个 d 电子填进反键的 e_g 轨道，配合物因此变得活泼' };
const co2hs: MetalState = { ox: 2, d: 7, ve: 19, unpaired: 3, spin: 'high', why: '2 个电子在反键的 e_g 轨道，配合物因此变得活泼' };
const S0 = { q: { Co: '3+', Cr: '2+' }, radicals: ['Cr'] };
const S2 = { q: { Co: '2+', Cr: '3+' }, radicals: ['Co'] };

const rb = (a: string, b: string, o: number): BondDef => ({ a, b, o, ref: '@ring' });
/** π* of the ligand (LUMO): coefficient w of the p orbital at atom k, drawn along ±z */
const pz = (k: string, w: number): Lobe[] => {
  const n = Math.abs(w);
  const ph = w > 0 ? 1 : -1;
  return [{ at: k, dir: Z, len: 0.65 + 0.6 * n, w: 0.45 + 0.35 * n, ph }, { at: k, dir: vmul(Z, -1), len: 0.65 + 0.6 * n, w: 0.45 + 0.35 * n, ph: ph === 1 ? -1 : 1 }];
};
const ligPi = [...pz('Np', 0.8), ...pz('C2', -0.35), ...pz('C6', -0.35), ...pz('C3', -0.35), ...pz('C5', -0.35), ...pz('C4', 0.8), ...pz('C7', 0.6), ...pz('O', -0.6)];

const k0: Keyframe = {
  title: '反应物：[Co(NH₃)₅(异烟酰胺)]³⁺ 与 [Cr(H₂O)₆]²⁺', ep: 0, pos: FR.r, ...S0, arrows: ['oc', 'lw'], metals: { Co: co3, Cr: cr2 },
  text: '异烟酰胺用吡啶环的 N 与 Co(III) 配位，N 的孤对电子已经用掉。但它的另一端还有酰胺的羰基 O，可以去配位活泼的 Cr(II)。从远离 Co 的一端进攻，叫远程进攻。',
};
const k1: Keyframe = {
  title: '过渡态 1：羰基 O 占据 Cr 的空位', ts: true, ep: 0.1, pos: FR.t1, q: S0.q, arrows: ['oc', 'lw'], bonds: { 'Cr-W': 0.4, 'Cr-O': 0.4 }, lp: { o1: 0.6, wm: 0.6 },
  text: 'Cr(II) 轴向的水结合得松，先离开，羰基 O 的孤对电子填进来。',
};
const k2 = (arrows: string[], orb: string, text: string): Keyframe => ({
  title: '前体配合物：配体连接两个金属', ep: 0.22, pos: FR.i1, ...S0, arrows, orbs: ['path'], metals: { Co: co3, Cr: cr2 }, bonds: { 'Cr-W': 0, 'Cr-O': 1 }, lp: { o1: 0, wm: 1 }, text, orb,
});
const tail = (i: number): Keyframe[] => [
  {
    title: '后继配合物：Co(II) 与 Cr(III)', ep: 0.7, pos: FR.i3, ...S2, arrows: ['bn', 'vw'], metals: { Co: co2ls, Cr: cr3 }, bonds: { 'C7-O': 2, 'Co-Np': 1, 'Cr-O': 1 }, lp: { eCr: 0, rC: 0, o3: 0, eCo: 1 },
    text: 'Co 得到的电子在反键的 e_g 轨道，Co–N 键变长变弱，容易断开；Cr(III) 是 d³，抓紧配体。',
  },
  {
    title: `过渡态 ${i}：Co–N 断裂`, ts: true, ep: 0.84, pos: FR.t4, q: S2.q, arrows: ['bn', 'vw'], bonds: { 'Co-Np': 0.4, 'Co-V': 0.35 }, lp: { np: 0.6, vm: 0.6 },
    text: '断开的是 Co 一侧，配体留在 Cr 上。Co 空出来的位置由水占据。',
  },
  {
    title: '产物：配体转移到 Cr 上', ep: 1, pos: FR.p, ...S2, metals: { Co: co2hs, Cr: cr3 }, bonds: { 'Co-Np': 0, 'Co-V': 1 }, lp: { np: 1, vm: 0 },
    text: '异烟酰胺现在用羰基 O 连在惰性的 Cr(III) 上，而不是用 N。产物的这种连接方式说明 Cr 进攻的是远端的 O，电子穿过了整个配体。Co(II) 随后很快失去氨；在酸中，游离的吡啶 N 会得到质子。',
  },
];

const direct: Partial<ReactionBody> = {
  equation: '[Co(NH₃)₅(L)]³⁺ + [Cr(H₂O)₆]²⁺ → [Co(NH₃)₅(H₂O)]²⁺ + [Cr(L)(H₂O)₅]³⁺（L = 异烟酰胺；共振传递）',
  keyframes: [
    k0,
    k1,
    k2(['et'], '电子从 Cr 经配体的 π 体系直接到 Co。配体的 π* 轨道只提供通道，电子不在上面停留。', '两个金属相距约 9 Å，由一个共轭的配体连接。'),
    {
      title: '过渡态 2：电子一步穿过配体', ts: true, ep: 0.46, pos: FR.dir, q: { Co: 'δ+', Cr: 'δ+' }, arrows: ['et'], orbs: ['path'], bonds: { 'Co-Np': 0.8, 'Cr-O': 0.9 }, lp: { eCr: 0.5, eCo: 0.5 },
      text: '两个金属周围的键长同时调整：Cr 一侧缩短，Co 一侧伸长。两边能量相等时，电子直接从 Cr 到 Co。', orb: '配体的 π* 混进两个金属的轨道，把它们连接起来。',
    },
    ...tail(3),
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.42, type: 'R', label: '反应物' }, { id: 'TS1', x: 0.1, E: 0.56, type: 'TS', label: '搭桥‡' }, { id: 'I1', x: 0.22, E: 0.48, type: 'I', label: '前体' }, { id: 'TS2', x: 0.46, E: 0.92, type: 'TS', label: '直接传递‡' },
      { id: 'I3', x: 0.7, E: 0.28, type: 'I', label: '后继' }, { id: 'TS4', x: 0.84, E: 0.4, type: 'TS', label: '断桥‡' }, { id: 'P', x: 1, E: 0.08, type: 'P', label: '产物' },
    ],
  },
};

const rx: Reaction = {
  id: 'bridging-ligand',
  module: 'electron-transfer',
  equation: '[Co(NH₃)₅(L)]³⁺ + [Cr(H₂O)₆]²⁺ → [Co(NH₃)₅(H₂O)]²⁺ + [Cr(L)(H₂O)₅]³⁺（L = 异烟酰胺）',
  netCharge: 5,
  view: { target: [0, 0.8, 0], dir: [0.1, 0.42, 1], dist: 20 },
  atoms: [
    { id: 'Co', el: 'Co' }, { id: 'Cr', el: 'Cr' }, { id: 'Np', el: 'N' }, ...['C2', 'C3', 'C4', 'C5', 'C6', 'C7'].map((id) => ({ id, el: 'C' })), { id: 'O', el: 'O' }, { id: 'Nm', el: 'N' },
    ...['H2', 'H3', 'H5', 'H6', 'Hm1', 'Hm2'].map((id) => ({ id, el: 'H' })), ...ligAtoms('W', 'H2O'), ...ligAtoms('V', 'H2O'), ...AMM.flatMap((n) => ligAtoms(n, 'NH3')), ...AQ.flatMap((o) => ligAtoms(o, 'H2O')),
  ],
  centers: { ring: ['Np', 'C2', 'C3', 'C4', 'C5', 'C6'] },
  bonds: [
    rb('Np', 'C2', 2), rb('C2', 'C3', 1), rb('C3', 'C4', 2), rb('C4', 'C5', 1), rb('C5', 'C6', 2), rb('C6', 'Np', 1), { a: 'C4', b: 'C7', o: 1 }, { a: 'C7', b: 'O', o: 2 }, { a: 'C7', b: 'Nm', o: 1 },
    { a: 'C2', b: 'H2', o: 1 }, { a: 'C3', b: 'H3', o: 1 }, { a: 'C5', b: 'H5', o: 1 }, { a: 'C6', b: 'H6', o: 1 }, { a: 'Nm', b: 'Hm1', o: 1 }, { a: 'Nm', b: 'Hm2', o: 1 },
    { a: 'Co', b: 'Np', o: 1, dative: 'Np' }, { a: 'Cr', b: 'O', o: 0, dative: 'O' }, { a: 'Cr', b: 'W', o: 1, dative: 'W' }, { a: 'Co', b: 'V', o: 0, dative: 'V' }, ...ligBonds('W', 'H2O'), ...ligBonds('V', 'H2O'),
    ...AMM.flatMap((n) => [{ a: 'Co', b: n, o: 1, dative: n }, ...ligBonds(n, 'NH3')]), ...AQ.flatMap((o) => [{ a: 'Cr', b: o, o: 1, dative: o }, ...ligBonds(o, 'H2O')]),
  ],
  lps: [
    { id: 'np', atom: 'Np', toward: 'Co', on: 0 }, { id: 'nm', atom: 'Nm', dir: Z }, { id: 'o1', atom: 'O', toward: 'Cr' }, { id: 'o2', atom: 'O', dir: ang(125) }, { id: 'o3', atom: 'O', dir: [0, 0.2, 1], on: 0 },
    { id: 'rC', atom: 'C7', dir: Z, e: 1, on: 0 }, { id: 'wm', atom: 'W', tet: ['Wa', 'Wb'], k: 0, on: 0 }, { id: 'wf', atom: 'W', tet: ['Wa', 'Wb'], k: 1 }, { id: 'vm', atom: 'V', tet: ['Va', 'Vb'], k: 0 }, { id: 'vf', atom: 'V', tet: ['Va', 'Vb'], k: 1 },
    ...AQ.map((o) => ({ id: `l${o}`, atom: o, tet: [`${o}a`, `${o}b`] as [string, string], k: 1 as const })),
    { id: 'eCr', atom: 'Cr', e: 1, dir: vmul(E1, -1) }, { id: 'eCo', atom: 'Co', e: 1, dir: [0.4, -0.92, 0], on: 0 },
  ],
  spectators: [...AMM.flatMap((n) => ligIds(n, 'NH3')), ...AQ.flatMap((o) => ligIds(o, 'H2O'))],
  simplified: '溶剂水只画出两个：一个从 Cr 上离开，另一个后来占据 Co 的空位，它们代表溶剂里的任意水分子。',
  fields: [
    { metal: 'Co', z: 'N5', x: 'N1', ligands: [...AMM.map((a) => ({ a, s: 1, r0: 1.96 })), { a: 'Np', s: 0.95, p: 0.05, r0: 1.97 }, { a: 'V', s: 0.8, p: 0.12, r0: 1.95 }] },
    { metal: 'Cr', z: 'O5', x: 'O1', ligands: [...AQ.map((a) => ({ a, s: 0.8, p: 0.12, r0: 1.98 })), { a: 'O', s: 0.8, p: 0.12, r0: 1.97 }, { a: 'W', s: 0.8, p: 0.12, r0: 1.98 }] },
  ],
  orbitals: [
    { id: 'path', lobes: [...ligPi, ...dz2('Cr', A, 1, 1.1, 0.7), ...dz2('Co', X, 1, 1.1, 0.7)] },
    { id: 'lig', lobes: [...ligPi, ...dz2('Co', X, 1, 1.1, 0.7)] },
  ],
  arrows: [
    { id: 'oc', from: { lp: 'o1' }, to: { atom: 'Cr' }, side: [0, -1, 0], bend: 0.8 }, { id: 'lw', from: { bond: ['Cr', 'W'] }, to: { atom: 'W' }, side: [0, 1, 0] },
    { id: 'e1', from: { lp: 'eCr' }, to: { atom: 'O' }, half: true, side: [0, -1, 0], bend: 0.9 }, { id: 'e2', from: { bond: ['C7', 'O'] }, to: { atom: 'O' }, half: true, side: [-1, 0.5, 0] }, { id: 'e3', from: { bond: ['C7', 'O'] }, to: { atom: 'C7' }, half: true, side: [-1, 0.5, 0] },
    { id: 'f1', from: { lp: 'rC' }, to: { atom: 'Co' }, half: true, side: [0, 1, 0.4], bend: 0.7 }, { id: 'f2', from: { lp: 'o3' }, to: { bond: ['C7', 'O'] }, side: X },
    { id: 'et', from: { lp: 'eCr' }, to: { atom: 'Co' }, half: true, side: [0, -1, 0], bend: 0.7 },
    { id: 'bn', from: { bond: ['Co', 'Np'] }, to: { atom: 'Np' }, side: [0, -1, 0] }, { id: 'vw', from: { lp: 'vm' }, to: { atom: 'Co' }, side: MX, bend: 0.6 },
  ],
  keyframes: [
    k0,
    k1,
    k2(
      ['e1', 'e2', 'e3'],
      '异烟酰胺的 π*（LUMO）从 O 一直延伸到吡啶的 N，能量较低，可以先接受 Cr 的电子。Cr 的电子在 e_g（σ 型）轨道，与 π* 的对称性不同，要靠分子振动和扭曲才有重叠，所以这一步不快。',
      '两个金属相距约 9 Å，由一个共轭的配体连接。电子还在 Cr 上。配体有能量较低的空轨道，容易被还原。',
    ),
    {
      title: '过渡态 2：电子从 Cr 到配体（决速步）', ts: true, ep: 0.34, pos: FR.t2, q: { Co: '3+', Cr: 'δ+', O: 'δ−' }, arrows: ['e1', 'e2', 'e3'], orbs: ['path'], bonds: { 'C7-O': 1.5 }, lp: { eCr: 0.5, rC: 0.5, o3: 0.5 },
      text: 'Cr–O 键缩短，Cr 失去电子，配体被还原。', orb: '电子进入配体的 π*。',
    },
    {
      title: '中间体：配体成为自由基负离子', ep: 0.46, pos: FR.i2, q: { Co: '3+', Cr: '3+', O: '−' }, radicals: ['C7'], exceptions: { C7: 'radical' }, arrows: ['f1', 'f2'], orbs: ['lig'], metals: { Co: co3, Cr: cr3 }, bonds: { 'C7-O': 1 }, lp: { eCr: 0, rC: 1, o3: 1 },
      text: '电子暂时停在配体上。图中把它画在羰基 C 上，实际离域在整个环上。这种先还原配体、再还原 Co 的方式叫化学机理（跳跃机理）。', orb: '电子所在的 π* 轨道在吡啶 N 上也有较大的瓣，N 直接与 Co 相连。',
    },
    {
      title: '过渡态 3：电子从配体到 Co', ts: true, ep: 0.58, pos: FR.t3, q: { Co: 'δ+', Cr: '3+', O: 'δ−' }, arrows: ['f1', 'f2'], orbs: ['lig'], bonds: { 'C7-O': 1.5, 'Co-Np': 0.8 }, lp: { rC: 0.5, o3: 0.5, eCo: 0.5 },
      text: 'Co–N 键伸长，使 Co 的 e_g 轨道降低，接受电子；配体恢复原来的双键。', orb: '电子从配体的 π* 到 Co 的 e_g 轨道。',
    },
    ...tail(4),
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.42, type: 'R', label: '反应物' }, { id: 'TS1', x: 0.1, E: 0.56, type: 'TS', label: '搭桥‡' }, { id: 'I1', x: 0.22, E: 0.48, type: 'I', label: '前体' }, { id: 'TS2', x: 0.34, E: 0.86, type: 'TS', label: 'Cr → 配体‡' },
      { id: 'I2', x: 0.46, E: 0.68, type: 'I', label: '自由基负离子' }, { id: 'TS3', x: 0.58, E: 0.76, type: 'TS', label: '配体 → Co‡' }, { id: 'I3', x: 0.7, E: 0.28, type: 'I', label: '后继' }, { id: 'TS4', x: 0.84, E: 0.4, type: 'TS', label: '断桥‡' }, { id: 'P', x: 1, E: 0.08, type: 'P', label: '产物' },
    ],
  },
  variantFactor: 'way',
  variants: { res: direct },
  factors: [
    {
      id: 'way', label: '电子怎样通过配体',
      options: [
        { label: '先停在配体上（化学机理）', text: '配体先被还原成自由基负离子，再还原金属。速率主要取决于配体多容易被还原，与氧化剂的金属关系不大。' },
        { label: '一步穿过（共振传递）', variant: 'res', text: '配体只提供通道，电子不停留。速率应当明显随氧化剂的金属变化。' },
      ],
    },
    {
      id: 'ox', label: '氧化剂中的金属（同一个异烟酰胺配体）',
      options: [
        { label: 'Co(III)', text: '与 [Cr(H₂O)₆]²⁺ 反应，k = 17.6 M⁻¹ s⁻¹（Miessler 表 12.18）。' },
        { label: 'Cr(III)', dE: { TS2: 0.03 }, text: 'k = 1.8 M⁻¹ s⁻¹，只比 Co 慢约 10 倍。换成别的桥联配体时，两者可以相差约 10⁵ 倍。差别这么小，说明慢的一步是电子从 Cr²⁺ 进入配体，支持化学机理。' },
        { label: 'Ru(III)', dE: { TS2: -0.14 }, text: 'k = 5 × 10⁵ M⁻¹ s⁻¹，快得多。低自旋 Ru(III) 的 t₂g 上缺一个电子，t₂g 与配体的 π 体系对称性相同，电子可以顺着 π 体系直接到达；Co(III)、Cr(III) 只能接收在 σ 型的 e_g 轨道里。' },
      ],
    },
    {
      id: 'br', label: '桥的种类',
      options: [
        { label: '异烟酰胺', text: '共轭，容易被还原，电子能走得很远。' },
        { label: '不易还原的苯甲酸根', dE: { TS2: 0.09 }, text: '[Co(NH₃)₅L]²⁺ 与 Cr²⁺ 反应时，L 为苯甲酸根的 k 是 0.15 M⁻¹ s⁻¹；换成结构相似但容易还原的 4-羧基-N-甲基吡啶，k 是 1.3 M⁻¹ s⁻¹。桥越容易还原，电子转移越快。' },
        { label: '单原子桥 Cl⁻', jump: 'inner-sphere', text: 'Cl⁻ 只有一个原子，两个金属靠得近，电子经 σ 轨道转移。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：电子是在配体上停留（化学机理），还是直接穿过（共振传递）。Co 与 Cr 的速率相近支持前者，但这个反应中有没有直接观察到自由基中间体，没有查到（待核实）。',
    '自由基负离子的单电子图中画在羰基 C 上，只是一个共振式。各中间体的相对能量是示意。',
    '黑点只画出要转移的那个电子；各金属的全部 d 电子见“金属与 d 轨道”图。',
    '键长取典型值，d 轨道能级和轨道形状都是定性示意。',
  ],
};
export default rx;
