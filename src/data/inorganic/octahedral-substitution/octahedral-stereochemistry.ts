import type { AtomDef, BondDef, LpDef, MetalState, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, fill2, vadd, vcross, vdot, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { d4, dz2, halSpec, ligAtoms, ligBonds, ligand, type Pos } from '../helpers.ts';

/*
 * trans-[Co(en)2Cl2]+ + H2O → trans- or cis-[Co(en)2Cl(H2O)]2+ + Cl− (Miessler, Fischer, Tarr, 5th ed., 12.5.1, Figure 12.9).
 * B = the chloride that stays (−x), X = the one that leaves (+x). en1 = N1 (+z), N2 (+y); en2 = N3 (−z), N4 (−y).
 *   default: square pyramid, water takes the empty site → trans, configuration kept
 *   tbp: N2 and N4 open towards +x → trigonal bipyramid with B in the trigonal plane (N1, N3 axial);
 *        water enters between B and N2 → cis. With this side the product is Δ (skew-line rule, checked by `helicity`); between B and N4 it would be Λ.
 * Typical lengths (Å): Co–N 1.96, Co–Cl 2.26, Co–OH2 1.95.
 */
const C0: Vec3 = [0, 0, 0];
/** direction in the xy plane at `deg` from +x */
const xy = (deg: number): Vec3 => [Math.cos(deg * D2R), Math.sin(deg * D2R), 0];

/** en chelate: nitrogens at P and Q, gauche backbone on the side away from the metal; `s` gives the ring conformation */
function chelate(ids: [string, string, string, string], P: Vec3, Q: Vec3, s: 1 | -1): Pos {
  const [na, ca, cb, nb] = ids;
  const mid = vmul(vadd(P, Q), 0.5);
  const m = vnorm(mid);
  const a = vnorm(vsub(Q, P));
  const n = vmul(vcross(m, a), s);
  const half = Math.hypot(...vsub(Q, P)) / 2;
  const dx = half - 0.685;
  const h = Math.sqrt(Math.max(0.6, 1.49 ** 2 - dx ** 2 - 0.33 ** 2));
  const A = vadd(vadd(mid, vmul(m, h)), vadd(vmul(a, -0.685), vmul(n, 0.33)));
  const B = vadd(vadd(mid, vmul(m, h)), vadd(vmul(a, 0.685), vmul(n, -0.33)));
  const out: Pos = { [na]: P, [ca]: A, [cb]: B, [nb]: Q };
  const two = (c: string, u: Vec3, v: Vec3, r: number) => fill2(out[c], u, v).forEach((d, i) => (out[c + 'ab'[i]] = vfrom(out[c], d, r)));
  two(na, C0, A, 1.02);
  two(ca, P, B, 1.09);
  two(cb, A, Q, 1.09);
  two(nb, B, C0, 1.02);
  return out;
}
interface G { b: number; n2: number; n4: number; x: Vec3; w: Vec3; wd: Vec3; roll?: number }
const frame = (g: G): Pos => ({
  Co: C0, B: vmul(xy(g.b), 2.26), X: g.x,
  ...chelate(['N1', 'C1', 'C2', 'N2'], [0, 0, 1.96], vmul(xy(g.n2), 1.96), 1), ...chelate(['N3', 'C3', 'C4', 'N4'], [0, 0, -1.96], vmul(xy(g.n4), 1.96), 1),
  ...ligand('W', 'H2O', g.w, g.wd, g.roll ?? 0),
});
/** Δ or Λ of a cis-bis(chelate): two chelate edges as skew lines, right-handed = Δ */
export function helicity(p: Pos): 'Δ' | 'Λ' {
  const d1 = vsub(p.N2, p.N1);
  let d2 = vsub(p.N4, p.N3);
  if (vdot(d1, d2) < 0) d2 = vmul(d2, -1);
  const r = vsub(vadd(p.N3, p.N4), vadd(p.N1, p.N2));
  return vdot(vcross(d1, d2), r) < 0 ? 'Δ' : 'Λ';
}

const gone: Vec3 = [4.0, -2.7, 0.3];
const F: Pos[] = [
  frame({ b: 180, n2: 90, n4: -90, x: [2.26, 0, 0], w: [4.3, 2.3, 0], wd: [0.8, 0.6, 0] }),
  frame({ b: 180, n2: 90, n4: -90, x: [3.05, -0.35, 0], w: [4.1, 2.0, 0], wd: [0.85, 0.5, 0] }),
  frame({ b: 180, n2: 90, n4: -90, x: [3.9, -2.4, 0.3], w: [3.6, 0.7, 0], wd: [0.98, 0.2, 0] }),
  frame({ b: 180, n2: 90, n4: -90, x: gone, w: [2.6, 0.2, 0], wd: [1, 0.08, 0] }),
  frame({ b: 180, n2: 90, n4: -90, x: gone, w: [1.95, 0, 0], wd: [1, 0, 0] }),
];
const off: Vec3 = [4.4, -0.7, 0];
const wat = (deg: number, r: number) => ({ w: vmul(xy(deg), r), wd: xy(deg), roll: 0 });
const T: Pos[] = [
  frame({ b: 180, n2: 90, n4: -90, x: [2.26, 0, 0], ...wat(122, 4.1) }),
  frame({ b: 180, n2: 79, n4: -79, x: [3.1, 0, 0], ...wat(121, 4.0) }),
  frame({ b: 180, n2: 61, n4: -61, x: [4.1, -0.3, 0], ...wat(120, 3.5) }),
  frame({ b: 186, n2: 45, n4: -66, x: off, ...wat(115, 2.6) }),
  frame({ b: 195, n2: 15, n4: -75, x: [4.9, -1.5, 0], ...wat(105, 1.95) }),
];
if (helicity(T[4]) !== 'Δ') throw new Error('octahedral-stereochemistry: the cis product should be Δ');

const N = ['N1', 'N2', 'N3', 'N4'];
const CC = ['C1', 'C2', 'C3', 'C4'];
const hs = (a: string) => [`${a}a`, `${a}b`];
const atoms: AtomDef[] = [
  { id: 'Co', el: 'Co' }, { id: 'B', el: 'Cl' }, { id: 'X', el: 'Cl' }, ...ligAtoms('W', 'H2O'),
  ...N.map((id) => ({ id, el: 'N' })), ...CC.map((id) => ({ id, el: 'C' })), ...[...N, ...CC].flatMap(hs).map((id) => ({ id, el: 'H' })),
];
const bonds: BondDef[] = [
  { a: 'Co', b: 'B', o: 1, dative: 'B' }, { a: 'Co', b: 'X', o: 1, dative: 'X' }, { a: 'Co', b: 'W', o: 0, dative: 'W' }, ...ligBonds('W', 'H2O'),
  ...N.map((n) => ({ a: 'Co', b: n, o: 1, dative: n })), ...[['N1', 'C1'], ['C1', 'C2'], ['C2', 'N2'], ['N3', 'C3'], ['C3', 'C4'], ['C4', 'N4']].map(([a, b]) => ({ a, b, o: 1 })),
  ...[...N, ...CC].flatMap((a) => hs(a).map((h) => ({ a, b: h, o: 1 }))),
];
const hal = (id: string) => Object.entries(halSpec(id, 'Co')).map(([k, m]) => ({ id: k, atom: id, ...m })) as LpDef[];
const lps: LpDef[] = [...hal('B'), ...hal('X'), { id: 'x', atom: 'X', toward: 'Co', on: 0 }, { id: 'wm', atom: 'W', toward: 'Co' }, { id: 'wf', atom: 'W', opp: ['Wa', 'Wb', 'Co'] }];
const q = { Co: '3+', B: '−', X: '−' };
const co3: MetalState = { ox: 3, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const co5: MetalState = { ox: 3, d: 6, ve: 16, unpaired: 0, spin: 'low', why: '失去一个 Cl⁻ 后只有五个配体，寿命很短的中间体' };
const wLobes = [{ at: 'W', toward: 'Co', len: 1.2, w: 0.8, ph: 1 as const }, { at: 'W', away: 'Co', len: 0.5, w: 0.4, ph: -1 as const }];

const tbp: Partial<ReactionBody> = {
  equation: 'trans-[Co(en)₂Cl₂]⁺ + H₂O → Δ-cis-[Co(en)₂Cl(H₂O)]²⁺ + Cl⁻（经三角双锥）',
  view: { target: [0, 0.5, 0], dir: [0.15, 0.3, 1], dist: 14 },
  orbitals: [{ id: 'in', lobes: [...wLobes, ...d4('Co', xy(120), xy(30), 1, 1.2, 0.7)] }],
  keyframes: [
    {
      title: '反应物：trans-[Co(en)₂Cl₂]⁺', ep: 0, pos: T[0], q, metals: { Co: co3 }, arrows: ['lv'],
      text: '两个 en 各占相邻的两个位置，两个 Cl⁻ 互相对着。分子有对称面，没有手性。水先等在旁边。',
    },
    {
      title: '过渡态 1：Cl⁻ 离开，两个 N 张开', ts: true, ep: 0.25, pos: T[1], q, arrows: ['lv'], bonds: { 'Co-X': 0.45 }, lp: { x: 0.55 },
      text: '一个 Cl⁻ 离开，旁边两个互相对着的 N（分别属于两个 en）向空位弯过去，各移动约 30°。',
    },
    {
      title: '三角双锥中间体', ep: 0.5, pos: T[2], q, metals: { Co: co5 }, arrows: ['add'], orbs: ['in'], bonds: { 'Co-X': 0 }, lp: { x: 1 },
      text: '留下的 Cl⁻ 与这两个 N 在三角平面里，另外两个 N 在轴向。三角形有三条边，水可以从任何一条边进入：从 Cl⁻ 对面的那条边进入，得到反式；从 Cl⁻ 旁边的两条边进入，得到顺式。',
      orb: '三角平面里有一个空的 d 轨道，它的瓣指向两个配体之间；水的孤对电子与它同相重叠。',
    },
    {
      title: '过渡态 2：水从 Cl⁻ 旁边进入', ts: true, ep: 0.72, pos: T[3], q, arrows: ['add'], orbs: ['in'], bonds: { 'Co-W': 0.45 }, lp: { wm: 0.55 },
      text: '水挤进 Cl⁻ 与一个 N 之间，平面里的其余配体向两边让开，恢复成八面体。', orb: '水的电子对进入 Co 的空轨道。',
    },
    {
      title: '产物：Δ-cis-[Co(en)₂Cl(H₂O)]²⁺', ep: 1, pos: T[4], q, metals: { Co: co3 }, bonds: { 'Co-W': 1 }, lp: { wm: 0 },
      text: '水与留下的 Cl⁻ 相邻，成为顺式。顺式异构体有手性，图中这一个是 Δ；水从另一侧进入，得到的是它的镜像 Λ。两侧机会相等，所以得到外消旋体，没有旋光性。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.35, type: 'R', label: 'trans-Cl₂' }, { id: 'TS1', x: 0.25, E: 0.86, type: 'TS', label: '失 Cl⁻‡' }, { id: 'I', x: 0.5, E: 0.7, type: 'I', label: '三角双锥' },
      { id: 'TS2', x: 0.72, E: 0.77, type: 'TS', label: '水进入‡' }, { id: 'P', x: 1, E: 0.42, type: 'P', label: 'cis（Δ + Λ）' },
    ],
  },
};

const rx: Reaction = {
  id: 'octahedral-stereochemistry',
  module: 'octahedral-substitution',
  equation: 'trans-[Co(en)₂Cl₂]⁺ + H₂O → trans-[Co(en)₂Cl(H₂O)]²⁺ + Cl⁻（经四方锥）',
  netCharge: 1,
  view: { target: [0.5, 0, 0], dir: [0.3, 0.3, 1], dist: 14 },
  atoms, bonds, lps,
  spectators: [...N, ...CC, ...[...N, ...CC].flatMap(hs)],
  simplified: '溶剂水只画出进入 Co 的那一个。',
  fields: [{ metal: 'Co', z: 'N1', x: 'B', ligands: [...N.map((a) => ({ a, s: 1, r0: 1.96 })), { a: 'B', s: 0.65, p: 0.12, r0: 2.26 }, { a: 'X', s: 0.65, p: 0.12, r0: 2.26 }, { a: 'W', s: 0.8, p: 0.12, r0: 1.95 }] }],
  orbitals: [{ id: 'in', lobes: [...wLobes, ...dz2('Co', [1, 0, 0], 1)] }],
  arrows: [{ id: 'lv', from: { bond: ['Co', 'X'] }, to: { atom: 'X' }, side: [0, -1, 0] }, { id: 'add', from: { lp: 'wm' }, to: { atom: 'Co' }, side: [0.5, 0.85, 0] }],
  keyframes: [
    {
      title: '反应物：trans-[Co(en)₂Cl₂]⁺', ep: 0, pos: F[0], q, metals: { Co: co3 }, arrows: ['lv'],
      text: '两个 en 各占相邻的两个位置，都在垂直于 Cl–Co–Cl 的平面里；两个 Cl⁻ 互相对着。分子有对称面，没有手性。',
    },
    {
      title: '过渡态 1：Cl⁻ 离开', ts: true, ep: 0.25, pos: F[1], q, arrows: ['lv'], bonds: { 'Co-X': 0.45 }, lp: { x: 0.55 },
      text: 'Co(III) 是低自旋 d⁶，反应以解离为主：Co–Cl 键先断开，水还没有真正结合。',
    },
    {
      title: '四方锥中间体', ep: 0.5, pos: F[2], q, metals: { Co: co5 }, arrows: ['add'], orbs: ['in'], bonds: { 'Co-X': 0 }, lp: { x: 1 },
      text: '其余五个配体都留在原位，形成四方锥，空位正对着留下的 Cl⁻。如果中间体来不及变形，水只能从这个空位进来。',
      orb: 'Co 空的 d(z²) 型轨道指向空位，水的孤对电子与它同相重叠。',
    },
    {
      title: '过渡态 2：水进入空位', ts: true, ep: 0.72, pos: F[3], q, arrows: ['add'], orbs: ['in'], bonds: { 'Co-W': 0.45 }, lp: { wm: 0.55 },
      text: '水占据 Cl⁻ 留下的位置。', orb: '水的电子对进入 Co 的空轨道。',
    },
    {
      title: '产物：trans-[Co(en)₂Cl(H₂O)]²⁺', ep: 1, pos: F[4], q, metals: { Co: co3 }, bonds: { 'Co-W': 1 }, lp: { wm: 0 },
      text: '水与留下的 Cl⁻ 仍然互相对着，反式保持不变。实验测得产物中约 35% 是顺式（Miessler 表 12.9），所以只有这一条路是不够的，还有一部分经过三角双锥。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.35, type: 'R', label: 'trans-Cl₂' }, { id: 'TS1', x: 0.25, E: 0.86, type: 'TS', label: '失 Cl⁻‡' }, { id: 'I', x: 0.5, E: 0.73, type: 'I', label: '四方锥' },
      { id: 'TS2', x: 0.72, E: 0.78, type: 'TS', label: '水进入‡' }, { id: 'P', x: 1, E: 0.4, type: 'P', label: 'trans' },
    ],
  },
  variantFactor: 'path',
  variants: { tbp },
  factors: [
    {
      id: 'path', label: '五配位中间体的形状',
      options: [
        { label: '四方锥', text: '其余配体不动，水进入原来的空位，构型保持：反式仍是反式，顺式仍是顺式。' },
        { label: '三角双锥', variant: 'tbp', text: '配体移动，三角平面有三条边可以进入。只按机会算，三分之二得到顺式（Δ、Λ 各半），三分之一得到反式。实测很少正好是这个比例。' },
      ],
    },
    {
      id: 'keep', label: '留在 Co 上的配体（trans-[Co(en)₂LCl]，L）',
      options: [
        { label: 'Cl⁻', text: '约 35% 变成顺式。' },
        { label: 'OH⁻', dE: { TS1: -0.12, I: -0.14, TS2: -0.12 }, text: '约 75% 变成顺式。OH⁻ 是较强的 π 给体，能使它处在三角平面里的三角双锥更稳定，配体重排更多。' },
        { label: 'Br⁻', text: '约 50% 变成顺式。保留的配体不同，比例就不同，说明两种形状的中间体都可能参与。' },
      ],
    },
    {
      id: 'from', label: '从哪种异构体出发',
      options: [
        { label: '反式', text: '得到顺式与反式的混合物。反式没有手性，生成的顺式一定是外消旋体。' },
        { label: '顺式', text: '酸性水解时产物 100% 是顺式，说明主要经过四方锥。在碱中走共轭碱机理，才会有一部分变成反式，或发生 Δ 与 Λ 的转变。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：五配位中间体究竟是四方锥还是三角双锥、寿命有多长，随配体而变，不能只由产物比例唯一确定；也有人用交换机理（I_d）来描述，没有独立的中间体。',
    '还有一种三角双锥，留下的 Cl⁻ 在轴向，配体要移动得更多，可能性较小，图中没有画。',
    'Δ、Λ 按两个螯合环的边互成右手或左手螺旋来命名。能量图没有区分两条路哪条更快。',
    '产物本身也会慢慢发生顺反异构化，测量比例时要扣除这部分影响。',
    '键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
