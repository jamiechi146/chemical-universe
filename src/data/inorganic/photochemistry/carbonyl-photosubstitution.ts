import type { ArrowDef, AtomDef, BondDef, Keyframe, LinkDef, LpDef, MetalState, OrbitalDef, ProfilePoint, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, tet3, vadd, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { d4, dz2, type Pos } from '../helpers.ts';

/*
 * Cr(CO)6 + PR3 —hν→ Cr(CO)5(PR3) + CO, drawn on the singlet surfaces (Albright 2e, section 17.3 and Figure 17.6):
 * 1A1g → 1MLCT (vertical) → 1LF (dissociative) → Cr(CO)5 in an excited state (trigonal bipyramid) → ground state (square pyramid) → product.
 * Cr is fixed at the origin; CO(1) leaves along +x, CO(2) is trans to it. Three paths: light, light with an alkane solvent (drawn as CH4), heat.
 * Lengths (Å): Cr–C 1.91, C–O 1.14, Cr–P 2.37, Cr···H of the bound C–H 1.93.
 */
const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
/** c1: Cr–C(1) or the place of the free CO; a, b: angle of C3/C4 (xy plane) and C5/C6 (xz plane) from +x; p: place of P */
function f(c1: number | Vec3, a: number, b: number, p: Vec3 | number): Pos {
  const o: Pos = { Cr: [0, 0, 0] };
  const put = (k: number, d: Vec3, r = 1.91) => { o[`C${k}`] = vmul(d, r); o[`O${k}`] = vmul(d, r + 1.14); };
  if (typeof c1 === 'number') put(1, X, c1);
  else { o.C1 = c1; o.O1 = vfrom(c1, vnorm([1, c1[1] * 0.12, 0]), 1.13); }
  put(2, [-1, 0, 0]);
  const [ca, sa, cb, sb] = [Math.cos(a * D2R), Math.sin(a * D2R), Math.cos(b * D2R), Math.sin(b * D2R)];
  put(3, [ca, sa, 0]); put(4, [ca, -sa, 0]); put(5, [cb, 0, sb]); put(6, [cb, 0, -sb]);
  const P: Vec3 = typeof p === 'number' ? [p, 0, 0] : p;
  o.P = P;
  tet3(vnorm(P), [0, 0, 1]).forEach((d, i) => (o['P' + 'abc'[i]] = vfrom(P, d, 1.42)));
  return o;
}
/** methane: carbon at C, the C–H that can bind points to H */
function ch4(C: Vec3, H: Vec3): Pos {
  const u = vnorm(vsub(H, C));
  return { Cs: C, Hs: vfrom(C, u, 1.1), ...Object.fromEntries(tet3(vmul(u, -1), Y).map((d, i) => [`H${i + 1}`, vfrom(C, d, 1.09)])) };
}
const G = {
  oh: f(1.91, 90, 90, [4.9, 2.9, 0]),
  lf: f(2.06, 90, 90, [4.9, 2.9, 0]),
  off: f(2.65, 80, 88, [4.9, 3.1, 0]),
  tbp: f([4.4, -1.3, 0], 60, 90, [4.7, 2.7, 0]),
  sp: f([4.8, -2.5, 0], 87, 87, [4.3, 1.9, 0]),
  in: f([4.9, -2.7, 0], 88, 88, [3.05, 0.5, 0]),
  p: f([5.0, -2.9, 0], 90, 90, 2.37),
};
const M = {
  far: ch4([3.6, 0.2, 4.1], [2.9, 0.1, 3.3]),
  near: ch4([3.9, -0.1, 2.0], [3.1, 0, 1.2]),
  ts: ch4([3.3, 0, 1.15], [2.45, 0, 0.35]),
  on: ch4([2.72, 0, 0.62], [1.93, 0, -0.15]),
  leave: ch4([3.15, -0.95, 1.7], [2.55, -0.6, 0.85]),
  gone: ch4([3.7, -1.7, 3.8], [3.2, -1.3, 2.9]),
};

const N6 = [1, 2, 3, 4, 5, 6];
const ABC = ['Pa', 'Pb', 'Pc'];
const CH = ['Hs', 'H1', 'H2', 'H3'];
const atoms: AtomDef[] = [{ id: 'Cr', el: 'Cr' }, ...N6.flatMap((k) => [{ id: `C${k}`, el: 'C' }, { id: `O${k}`, el: 'O' }]), { id: 'P', el: 'P' }, ...ABC.map((id) => ({ id, el: 'H' }))];
const solvAtoms: AtomDef[] = [{ id: 'Cs', el: 'C' }, ...CH.map((id) => ({ id, el: 'H', ...(id === 'Hs' ? {} : { lab: '' }) }))];
const bonds: BondDef[] = [
  ...N6.flatMap((k) => [{ a: 'Cr', b: `C${k}`, o: 1, dative: `C${k}` }, { a: `C${k}`, b: `O${k}`, o: 3 }]), { a: 'Cr', b: 'P', o: 0, dative: 'P' }, ...ABC.map((h) => ({ a: 'P', b: h, o: 1 })),
];
const solvBonds: BondDef[] = CH.map((h) => ({ a: 'Cs', b: h, o: 1 }));
const solvLink: LinkDef[] = [{ id: 's', kind: 'sigma', metal: 'Cr', atoms: ['Hs', 'Cs'], pairs: 1, on: 0 }];
const lps: LpDef[] = [
  { id: 'c1', atom: 'C1', toward: 'Cr', on: 0 }, { id: 'r', atom: 'C1', e: 1, dir: Y, on: 0 }, { id: 'o1x', atom: 'O1', away: 'C1', ang: 60, az: 180, on: 0 }, { id: 'p', atom: 'P', toward: 'Cr' }, ...N6.map((k) => ({ id: `o${k}`, atom: `O${k}`, away: `C${k}` })),
];
const q = Object.fromEntries(N6.flatMap((k) => [[`C${k}`, '−'], [`O${k}`, '+']]));
const e18: MetalState = { ox: 0, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const e16: MetalState = { ox: 0, d: 6, ve: 16, unpaired: 0, spin: 'low', why: '失去一个 CO，也就少了一对电子，空位处有一个空轨道' };
const ct: MetalState = { ox: 1, d: 5, ve: 17, unpaired: 1, occ: [2, 2, 1, 0, 0], why: '一个 d 电子到了 CO 的 π* 轨道，Cr 只剩 5 个 d 电子' };
const lf: MetalState = { ox: 0, d: 6, ve: 18, unpaired: 2, occ: [2, 2, 1, 1, 0] };
const tb: MetalState = { ox: 0, d: 6, ve: 16, unpaired: 2, occ: [2, 2, 1, 1, 0], why: '刚失去一个 CO，还处在激发态' };

const start: Keyframe = {
  title: '基态：Cr(CO)₆ 吸收紫外光', ep: 0, pos: { ...G.oh, ...M.far }, q, metals: { Cr: e18 }, orbs: ['ho'], photo: 'hν：t₂g → CO 的 π*（MLCT）',
  text: 'Cr(CO)₆ 是 18 电子的八面体，d⁶ 电子全部成对，正好填满 t₂g，基态是 ¹A₁g。室温下它几乎不交换配体。膦在旁边，暂时没有作用。',
  orb: 'HOMO 是满的 t₂g 轨道，瓣指向配体之间。它与 CO 的 π* 同相重叠，是 Cr–C 反馈键的一部分。',
};
const mlct: Keyframe = {
  title: '激发态 1：电子转到 CO 上（¹MLCT）', ep: 0.07, q: { ...q, Cr: '+', C1: '•−', O1: '' }, metals: { Cr: ct }, radicals: ['C1'], exceptions: { C1: 'radical' }, arrows: ['mc'], orbs: ['pi'],
  excited: { term: '¹T₁ᵤ', mult: 1, text: '¹MLCT：Cr(I) 与带负电的 CO' }, bonds: { 'C1-O1': 2 }, lp: { r: 1, o1x: 1 }, lpSpec: { o1: { away: 'C1', ang: 60, az: 0 } },
  text: '一个 d 电子从 Cr 跳到 CO 的 π* 轨道，自旋不变，仍是单重态。吸收光子极快，原子核来不及移动，所以结构与基态相同。这个电子其实分布在六个 CO 上，图中只画在 C1 上。',
  orb: '接受电子的是六个 CO 的 π* 组合（t₁u）。它与 Cr 的 d 轨道没有重叠，所以这个状态本身不会让 Cr–C 键断开。这样的组合有三个，图中画出一个。',
};
const liga: Keyframe = {
  title: '激发态 2：电子进入 Cr–C 的反键轨道（¹LF）', ep: 0.2, pos: { ...G.lf }, q, metals: { Cr: lf }, arrows: ['l'], orbs: ['lf'],
  excited: { term: '¹T₂g', mult: 1, text: '¹LF（配体场态）：t₂g⁵e_g¹' }, bonds: { 'C1-O1': 3 }, lp: { r: 0, o1x: 0 }, lpSpec: { o1: { away: 'C1' } },
  text: 'Cr–C 键稍稍伸长，MLCT 态就与配体场态相遇，电子回到 Cr，落在 e_g 轨道上。这一步是内转换，自旋仍不变。t₂g 和 e_g 里各有一个单电子，两者自旋相反。',
  orb: '进入的是 d(z²) 与 C 的 σ 孤对电子的反相组合，Cr 与 C 之间有节面。t₂g 少了一个电子，反馈键也变弱。两个原因合起来，Cr–C 键变得很弱。',
};
const off: Keyframe = {
  title: '过渡态 1：CO 离开（几乎没有能垒）', ts: true, ep: 0.32, pos: { ...G.off }, q, arrows: ['l'], orbs: ['lf'], bonds: { 'Cr-C1': 0.5 }, lp: { c1: 0.5 },
  text: '沿着 Cr–C 伸长的方向，这个激发态的能量一路下降，CO 带着自己的一对电子飞出去。图上的小峰只用来标出这一步。', orb: 'Cr–C 越长，反键轨道升高得越少，留在里面的电子能量越低，这就是断键的推动力。',
};
const tbp: Keyframe = {
  title: 'Cr(CO)₅ 仍在激发态，变成三角双锥', ep: 0.45, pos: { ...G.tbp, ...M.near }, q, metals: { Cr: tb }, excited: { term: '¹E′', mult: 1, text: '三角双锥（D₃h）' },
  bonds: { 'Cr-C1': 0 }, lp: { c1: 1 },
  text: '剩下的五个 CO 重新排布。三角双锥中，两个 e′ 轨道能量相同，却只有两个电子。这样的结构不稳定，会马上变形（Jahn–Teller 效应）。',
};
const sq = (ep: number): Keyframe => ({
  title: '中间体：四方锥的 Cr(CO)₅（16 电子）', ep, pos: { ...G.sp, ...M.near }, q, metals: { Cr: e16 }, arrows: ['a'], orbs: ['in'], bonds: { 'Cr-C1': 0 }, lp: { c1: 1 },
  text: 'Cr(CO)₅ 回到基态 ¹A₁，形状像缺了一个角的八面体。电子重新成对，空出的位置正对着一个空轨道。它的亲电性很强，见到什么配体就抓什么。',
  orb: '空的 a₁ 轨道（LUMO）指向空位，膦的孤对电子（HOMO）与它同相重叠。',
});
const inn = (ep: number): Keyframe => ({
  title: '过渡态 2：膦进入空位', ts: true, ep, pos: { ...G.in }, q, arrows: ['a'], orbs: ['in'], bonds: { 'Cr-P': 0.5 }, lp: { p: 0.5 },
  text: '能垒很低。从吸收光子之后，这里才第一次需要膦。', orb: 'P 的孤对电子进入 Cr 的空轨道，形成 Cr–P 键。',
});
const end: Keyframe = {
  title: '产物：Cr(CO)₅(PR₃) 与 CO', ep: 1, pos: { ...G.p, ...M.gone }, q, metals: { Cr: e18 }, bonds: { 'Cr-P': 1 }, lp: { p: 0 },
  text: 'Cr 又是 18 电子的八面体，氧化态从头到尾没有净变化。光只用来断开一个 Cr–C 键，新键在黑暗中就能形成。',
};
/* thermal path */
const heat: Keyframe[] = [
  { ...start, title: '基态：加热 Cr(CO)₆，不照光', photo: undefined, arrows: ['l'], orbs: ['out'], text: '不照光时，电子一直留在 t₂g。Cr–C 键既有 σ 给予，又有反馈，要靠热运动把它拉断。', orb: 'C 的孤对电子与 Cr 的空轨道同相重叠，这是要断开的 σ 键。' },
  { title: '过渡态 1：Cr–C 键被热运动拉断（决速步）', ts: true, ep: 0.35, pos: { ...G.off }, q, arrows: ['l'], orbs: ['out'], bonds: { 'Cr-C1': 0.5 }, lp: { c1: 0.5 }, text: '一直在基态能量面上爬坡，能垒接近 Cr–C 键的键能，所以要加热到较高的温度。', orb: '重叠越来越小，电子对收回到 C 上。' },
  { ...sq(0.55), text: '得到的中间体与光照时相同：四方锥的 Cr(CO)₅，16 电子。所以光和热的产物也相同，差别只在怎样断开第一个 Cr–C 键。' },
  { ...inn(0.75), text: '空位很快被膦占据，能垒很低。' },
  { ...end, text: '产物与光照时相同。但温度高，产物也会继续失去 CO，常得到多取代的混合物。' },
];
/** the phosphine keeps away while the solvent binds */
const wait = f([4.8, -2.5, 0], 87, 87, [4.7, 3.1, -1]);
/* light in an alkane: the solvent takes the empty site first */
const solv: Keyframe[] = [
  { ...start, text: start.text.replace('膦在旁边', '膦和溶剂分子在旁边') }, { ...mlct, ep: 0.06 }, { ...liga, ep: 0.15 }, { ...off, ep: 0.3 }, { ...tbp, ep: 0.38 },
  { ...sq(0.46), pos: { ...wait, ...M.near }, arrows: ['s'], orbs: ['ag'], text: '溶剂分子就贴在旁边，数量又远多于膦，所以空位总是先被溶剂占据。', orb: '烷烃 C–H 键的 σ 电子对与 Cr 的空轨道同相重叠。这是很弱的给予，但有总比没有好。' },
  { title: '过渡态：溶剂靠上来（几乎没有能垒）', ts: true, ep: 0.6, pos: { ...M.ts }, q, arrows: ['s'], orbs: ['ag'], link: { s: 0.5 }, text: '溶剂几乎不用移动多远，空位很快就被填上。', orb: 'C–H 键没有断，只是分出一部分电子给 Cr。' },
  {
    title: '溶剂配合物：烷烃的 C–H 键配位', ep: 0.68, pos: { ...f([4.9, -2.7, 0], 89, 89, [4.4, 3.0, -1.2]), ...M.on }, q, metals: { Cr: e18 }, arrows: ['a'], orbs: ['ag'], link: { s: 1 },
    text: 'C–H 键的一对电子补足了 18 电子。这根键很弱，室温下溶剂很容易被换掉。若溶剂是四氢呋喃，它用 O 的孤对电子配位，结合得更牢，可以先制成 M(CO)₅(thf) 再加配体。',
    orb: 'C、H、Cr 三个原子共用一对电子。',
  },
  { title: '过渡态 2：膦换下溶剂', ts: true, ep: 0.83, pos: { ...f([5.0, -2.8, 0], 89, 89, [2.75, 2.0, -0.7]), ...M.leave }, q, arrows: ['a'], orbs: ['in'], link: { s: 0.4 }, bonds: { 'Cr-P': 0.4 }, lp: { p: 0.6 }, text: '溶剂松开，膦从旁边进来。这是光照以后最慢的热步骤，溶剂结合得越牢，它就越慢。', orb: '膦的孤对电子接替 C–H 键，进入 Cr 的空轨道。' },
  { ...end, link: { s: 0 } },
];
const bare = (L: Keyframe[]): Keyframe[] => L.map((k) => ({ ...k, ...(k.pos ? { pos: Object.fromEntries(Object.entries(k.pos).filter(([id]) => id !== 'Cs' && !CH.includes(id))) } : {}) }));

const P = (id: string, x: number, E: number, type: ProfilePoint['type'], label: string, more: Partial<ProfilePoint> = {}): ProfilePoint => ({ id, x, E, type, label, ...more });
const light = (x: number[]): ProfilePoint[] => [
  P('R', 0, 0.2, 'R', 'Cr(CO)₆'), P('X1', x[0], 1.24, 'X', 'MLCT', { via: 'hv', term: '¹T₁ᵤ' }), P('X2', x[1], 1.08, 'X', 'LF', { via: 'ic', term: '¹T₂g' }), P('TS1', x[2], 1.13, 'TS', 'CO 离开‡'),
  P('X3', x[3], 0.8, 'X', 'Cr(CO)₅*', { term: '¹E′' }), P('I', x[4], 0.52, 'I', 'Cr(CO)₅', { via: 'ic' }),
];
const last = P('P', 1, 0.1, 'P', '产物');
const arrows: ArrowDef[] = [
  { id: 'mc', from: { lp: 'r' }, to: { atom: 'Cr' }, side: Y, half: true },
  { id: 'l', from: { bond: ['Cr', 'C1'] }, to: { atom: 'C1' }, side: [0, -1, 0] },
  { id: 'a', from: { lp: 'p' }, to: { atom: 'Cr' }, side: Y },
];
const S = vnorm(vadd(vnorm([1.93, 0, -0.15]), vnorm([2.72, 0, 0.62])));
const orbitals: OrbitalDef[] = [
  { id: 'ho', lobes: d4('Cr', vnorm([1, 1, 0]), vnorm([1, -1, 0]), 1, 1.25, 0.75) },
  // t1u(y) combination of CO π*: the same phase on all four CO of the xz plane, so its overlap with every d orbital cancels
  { id: 'pi', lobes: [1, 2, 5, 6].flatMap((k) => ([1, -1] as const).flatMap((s) => [{ at: `C${k}`, dir: vmul(Y, s), len: 0.95, w: 0.6, ph: s }, { at: `O${k}`, dir: vmul(Y, s), len: 0.68, w: 0.45, ph: -s as 1 | -1 }])) },
  { id: 'lf', nodes: [{ between: ['Cr', 'C1'], r: 0.7 }, { between: ['Cr', 'C2'], r: 0.7 }], lobes: [...dz2('Cr', X, 1, 1.05, 0.75), { at: 'C1', toward: 'Cr', len: 0.85, w: 0.7, ph: -1 }, { at: 'C2', toward: 'Cr', len: 0.85, w: 0.7, ph: -1 }] },
  { id: 'out', lobes: [{ at: 'C1', toward: 'Cr', len: 1.3, w: 0.85, ph: 1 }, { at: 'Cr', dir: X, len: 0.95, w: 0.75, ph: 1 }] },
  { id: 'in', lobes: [{ at: 'P', toward: 'Cr', len: 1.5, w: 0.95, ph: 1 }, { at: 'Cr', dir: X, len: 1.55, w: 1.0, ph: 1 }, { at: 'Cr', dir: vmul(X, -1), len: 0.6, w: 0.5, ph: -1 }] },
];
const agostic: OrbitalDef = { id: 'ag', lobes: [{ between: ['Cs', 'Hs'], w: 0.9, ph: 1 }, { at: 'Cr', dir: S, len: 1.55, w: 1.0, ph: 1 }, { at: 'Cr', dir: vmul(S, -1), len: 0.6, w: 0.5, ph: -1 }] };
const heatBody: Partial<ReactionBody> = {
  equation: 'Cr(CO)₆ + PR₃ —加热→ Cr(CO)₅(PR₃) + CO', keyframes: bare(heat),
  profile: { points: [P('R', 0, 0.2, 'R', 'Cr(CO)₆'), P('TS1', 0.35, 0.64, 'TS', 'CO 离开‡'), P('I', 0.55, 0.52, 'I', 'Cr(CO)₅'), P('TS2', 0.75, 0.58, 'TS', '膦进入‡'), last] },
};
const solvBody: Partial<ReactionBody> = {
  equation: 'Cr(CO)₆ + S —hν→ Cr(CO)₅(S) + CO；再 + PR₃ → Cr(CO)₅(PR₃) + S（S：烷烃溶剂）',
  atoms: [...atoms, ...solvAtoms], bonds: [...bonds, ...solvBonds], links: solvLink, keyframes: solv,
  orbitals: [...orbitals, agostic],
  arrows: [...arrows, { id: 's', from: { bond: ['Cs', 'Hs'] }, to: { atom: 'Cr' }, side: [0, 0, -1] }],
  profile: { points: [...light([0.06, 0.15, 0.3, 0.38, 0.46]), P('TSs', 0.6, 0.57, 'TS', '溶剂‡'), P('S', 0.68, 0.34, 'I', 'Cr(CO)₅(S)'), P('TS2', 0.83, 0.54, 'TS', '换配体‡'), last] },
};

const rx: Reaction = {
  id: 'carbonyl-photosubstitution',
  module: 'photochemistry',
  equation: 'Cr(CO)₆ + PR₃ —hν→ Cr(CO)₅(PR₃) + CO',
  netCharge: 0,
  view: { target: [1.3, 0.1, 0.2], dir: [0.42, 0.38, 0.82], dist: 15.5 },
  atoms, bonds, lps,
  spectators: [2, 3, 4, 5, 6].flatMap((k) => [`C${k}`, `O${k}`]),
  simplified: '膦 PR₃ 画成 PH₃；烷烃溶剂（例如环己烷）画成 CH₄。MLCT 态的电子分布在六个 CO 上，图中只画在一个 CO 上。',
  truncated: { P: '三个有机基团 R（图中换成 H）' },
  fields: [{ metal: 'Cr', z: 'C2', x: 'C3', ligands: [...N6.map((k) => ({ a: `C${k}`, s: 1, r0: 1.91 })), { a: 'P', s: 0.8, r0: 2.37 }] }],
  orbitals,
  arrows,
  keyframes: bare([start, mlct, liga, off, tbp, sq(0.6), inn(0.78), end]),
  profile: { points: [...light([0.07, 0.2, 0.32, 0.45, 0.6]), P('TS2', 0.78, 0.58, 'TS', '膦进入‡'), last] },
  variantFactor: 'way',
  variants: { solv: solvBody, heat: heatBody },
  factors: [
    {
      id: 'way', label: '光照还是加热',
      options: [
        { label: '光照，周围没有配位的溶剂', text: '光把电子送到激发态，Cr–C 键在几十飞秒内就断开，不需要加热。裸露的 Cr(CO)₅ 直接与膦结合。' },
        { label: '光照，在烷烃溶剂中', variant: 'solv', text: '断键的过程相同，但空位先被溶剂占据，膦要再把溶剂换下来。实验室里多是这种情况。' },
        { label: '加热，不照光', variant: 'heat', jump: 'carbonyl-substitution', text: '这是热的解离机理：没有激发态，第一步的能垒接近 Cr–C 键能。中间体和产物都与光照时相同。温度高时产物还会继续失去 CO；光照在室温下进行，更容易停在单取代。' },
      ],
    },
    {
      id: 'L', label: '进入的配体',
      options: [
        { label: '膦 PR₃', text: '膦能给电子，也能接受一些反馈，产物比较稳定。' },
        { label: '吡啶', dE: { P: 0.14 }, text: '吡啶几乎不接受反馈，Cr–N 键较弱，产物的能量较高。它的场也比 CO 弱，使指向它的 d(z²) 降低。继续光照时，较长的波长把电子送进 d(z²)，失去的是吡啶；较短的波长把电子送进 d(x²−y²)，失去的是与它相邻的 CO。教材用 W(CO)₅(吡啶) 说明了这一点。' },
      ],
    },
    {
      id: 'co', label: '放出的 CO',
      options: [
        { label: '用氮气带走', text: 'CO 不断离开溶液，Cr(CO)₅ 很少再遇到它。' },
        { label: '留在溶液中', dE: { TS2: 0.08 }, text: 'CO 与膦争夺空位，一部分 Cr(CO)₅ 变回 Cr(CO)₆，等于白吸收了一个光子，得到的产物变少。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：最先到达的激发态是什么。早期的光谱归属认为最低的激发态是配体场态，电子直接进入 Cr–C 反键轨道。较新的计算认为 CO 的 π* 更低，先到 MLCT 态，Cr–C 稍伸长后才转到配体场态。图中按后一种画，这也是 Albright 教材的说法。',
    '教材引用的超快光谱结果：用 270 nm 的光激发，MLCT 态约存在 12.5 fs，解离的配体场态约 18 fs，三角双锥的 Cr(CO)₅ 约 40 fs。换一个波长，走的状态会不同。',
    '图中从头到尾都画成单重态。一般的光化学图示常说激发后先系间窜越到三重态，再发生反应；这里 CO 在几十飞秒内就离开，通常来不及翻转自旋。三重态是否也有少量贡献，图中不作判断（待核实）。',
    '“单重态”指总自旋为零。激发态中有两个单占轨道，但两个电子自旋相反，所以仍是单重态。',
    'd 轨道小图只考虑 σ 给予，没有计入反馈；三角双锥那一帧中，两个 e′ 轨道各画一个电子，是一种示意的写法。',
    '配位的 CO 中，C 标“−”、O 标“+”是 Lewis 结构的形式电荷。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
