import type { AtomDef, BondDef, Keyframe, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vadd, vcross, vdot, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * Racemization of a tris-chelate without bond breaking: [Co(S2CNR2)3], R drawn as H. Each ligand i has S{i}a, S{i}b, C{i}, M{i} (nitrogen), H{i}a, H{i}b.
 *   default: Bailar (trigonal) twist about the real threefold axis (z) through a D3h trigonal prism.
 *   variant 'rd': Ray–Dutt twist about a pseudo-threefold axis through a C2v prism; ligand 1 keeps its place.
 * Handedness: S{i}a is nearer to the viewer (+z), S{i}b behind. Δ = clockwise from front to back, i.e. the azimuth falls from a to b.
 * Lengths (Å): Co–S 2.27 (2.32 in the prisms), S···S 2.8, C–S 1.71, C–N 1.33.
 */
const O: Vec3 = [0, 0, 0];
const az = (deg: number, rho: number, z: number): Vec3 => [rho * Math.cos(deg * D2R), rho * Math.sin(deg * D2R), z];
type Ends = [Vec3, Vec3][];
/** the rest of each dithiocarbamate, built from its two sulfur atoms */
function build(e: Ends): Pos {
  const p: Pos = { Co: O };
  e.forEach(([A, B], k) => {
    const i = k + 1;
    const m = vmul(vadd(A, B), 0.5);
    const u = vnorm(m);
    const t = vnorm(vsub(A, B));
    const half = Math.sqrt(vdot(vsub(A, B), vsub(A, B))) / 2;
    const C = vfrom(m, u, Math.sqrt(1.71 * 1.71 - half * half));
    const N = vfrom(C, u, 1.33);
    Object.assign(p, {
      [`S${i}a`]: A, [`S${i}b`]: B, [`C${i}`]: C, [`M${i}`]: N,
      [`H${i}a`]: vfrom(N, vadd(vmul(u, 0.5), vmul(t, 0.866)), 1.01), [`H${i}b`]: vfrom(N, vadd(vmul(u, 0.5), vmul(t, -0.866)), 1.01),
    });
  });
  return p;
}
/** D3 structure: twist angle phi between the front and the back triangle, S···S fixed at 2.8 Å */
function d3(phi: number, r: number): Ends {
  // (2h)² + (2ρ sin(φ/2))² = 2.8², h² + ρ² = r²
  const s2 = Math.sin((phi / 2) * D2R) ** 2;
  const h2 = (1.96 - r * r * s2) / (1 - s2);
  const h = Math.sqrt(h2);
  const rho = Math.sqrt(r * r - h2);
  return [90, 210, 330].map((t) => [az(t + phi / 2, rho, h), az(t - phi / 2, rho, -h)]);
}
const A = d3(44, 2.27);
const F: Pos[] = [build(A), build(d3(0, 2.32)), build(d3(-44, 2.27))];

/* Ray–Dutt: pseudo-axis n through the face S1a, S2a, S2b; v = its in-plane direction towards ligand 1, w = v × n */
const n = vnorm(vadd(A[0][0], vadd(A[1][0], A[1][1])));
const flat = (x: Vec3): Vec3 => vnorm(vsub(x, vmul(n, vdot(x, n))));
const v = vnorm(vadd(flat(A[0][0]), flat(A[0][1])));
const w = vcross(v, n);
const loc = (x: number, y: number, z: number): Vec3 => vadd(vadd(vmul(w, x), vmul(v, y)), vmul(n, z));
/** mirror through the plane that contains the pseudo-axis and ligand 1 in the prism */
const mir = (x: Vec3): Vec3 => vsub(x, vmul(w, 2 * vdot(x, w)));
/** ±1: which end of a ligand lies on the +w side of the start structure */
const sg = (k: number) => (vdot(A[k][0], w) > vdot(A[k][1], w) ? 1 : -1);
const up1 = vdot(A[0][0], n) > 0 ? 1 : -1;
const prism: Ends = [
  [loc(0, 1.85, 1.4 * up1), loc(0, 1.85, -1.4 * up1)],
  [loc(1.4 * sg(1), -1.08, 1.5), loc(-1.4 * sg(1), -1.08, 1.5)],
  [loc(1.4 * sg(2), -1.08, -1.5), loc(-1.4 * sg(2), -1.08, -1.5)],
];
const L: Ends = [[mir(A[0][0]), mir(A[0][1])], [mir(A[1][1]), mir(A[1][0])], [mir(A[2][1]), mir(A[2][0])]];
const G: Pos[] = [F[0], build(prism), build(L)];

const I = [1, 2, 3];
const atoms: AtomDef[] = [{ id: 'Co', el: 'Co' }, ...I.flatMap((i) => [{ id: `S${i}a`, el: 'S' }, { id: `S${i}b`, el: 'S' }, { id: `C${i}`, el: 'C' }, { id: `M${i}`, el: 'N' }, { id: `H${i}a`, el: 'H' }, { id: `H${i}b`, el: 'H' }])];
const bonds: BondDef[] = I.flatMap((i) => [
  { a: 'Co', b: `S${i}a`, o: 1, dative: `S${i}a` }, { a: 'Co', b: `S${i}b`, o: 1, dative: `S${i}b` },
  { a: `C${i}`, b: `S${i}a`, o: 1.5, ref: `@u${i}` }, { a: `C${i}`, b: `S${i}b`, o: 1.5, ref: `@u${i}` }, { a: `C${i}`, b: `M${i}`, o: 1 }, { a: `M${i}`, b: `H${i}a`, o: 1 }, { a: `M${i}`, b: `H${i}b`, o: 1 },
]);
const lps: LpDef[] = I.flatMap((i) => [{ id: `s${i}a`, atom: `S${i}a`, opp: ['Co', `C${i}`] }, { id: `s${i}b`, atom: `S${i}b`, opp: ['Co', `C${i}`] }, { id: `m${i}`, atom: `M${i}`, perp: [`C${i}`, `H${i}a`] as [string, string] }]);
const q: Record<string, string> = { Co: '3+', ...Object.fromEntries(I.flatMap((i) => [[`S${i}a`, '½−'], [`S${i}b`, '½−']])) };
const co: MetalState = { ox: 3, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const START = {
  title: 'Δ 异构体', ep: 0, pos: F[0], q, metals: { Co: co }, arrows: ['d1', 'd2'], orbs: ['don'],
  orb: 'S 的孤对电子与 Co 指向它的 e_g 型轨道（图中为 d(z²)）同相重叠。低自旋 d⁶ 的 6 个 d 电子都在 t₂g，正好避开配体，这是它偏爱八面体的原因。',
};
const kf: Keyframe[] = [
  { ...START, text: '三个双齿配体像螺旋桨的三片桨叶。沿三重轴看，从前面的三角形到后面的三角形，每个配体都是顺时针转，这种手性叫 Δ。弯箭头表示配体把电子对给 Co，转动时这些键都不断开。' },
  {
    title: '过渡态：三棱柱（D₃h）', ts: true, ep: 0.5, pos: F[1], q, arrows: ['d1', 'd2'], orbs: ['don'],
    text: '前面的三角形绕三重轴转过来，与后面的三角形对齐，八面体变成三棱柱。三个配体都沿棱柱的侧棱，分子这时有镜面，没有手性。',
    orb: 'Co–S 的重叠仍然存在，但在三棱柱中，原来不成键的几个 d 轨道有了反键成分，填在里面的电子能量升高，这是能垒的主要来源。',
  },
  { title: 'Λ 异构体', ep: 1, pos: F[2], q, metals: { Co: co }, text: '继续转同样的角度，又回到八面体，但每个配体变成逆时针转，得到镜像 Λ。两者能量相等，最后得到外消旋混合物。整个过程没有一条键断开。' },
];
const kr: Keyframe[] = [
  { ...START, text: '起点相同。这次不绕真正的三重轴转，而是让一个配体（配体 1）基本不动，另外两个转动。' },
  {
    title: '过渡态：三棱柱（C₂ᵥ）', ts: true, ep: 0.5, pos: G[1], q, arrows: ['d1', 'd2'], orbs: ['don'],
    text: '同样经过三棱柱，但配体的位置不同：只有配体 1 沿侧棱，另外两个分别在上、下两个三角形的边上，三个螯合环的平面互相平行地排列。',
    orb: 'Co–S 的重叠仍然存在。三棱柱对 d⁶ 不利的原因与 Bailar 扭转相同；另外，配体 2、3 的 S···S 距离要适合三角形的边。',
  },
  { title: 'Λ 异构体', ep: 1, pos: G[2], q, metals: { Co: co }, text: '另外两个配体继续转过去，也得到镜像 Λ。只看外消旋化分不清是哪一种扭转；如果配体两端不同，两种扭转交换位置的方式不同，用变温 NMR 可以区分。' },
];
const pts = (ts: number) => ({ points: [{ id: 'R', x: 0, E: 0.25, type: 'R' as const, label: 'Δ' }, { id: 'TS', x: 0.5, E: ts, type: 'TS' as const, label: '三棱柱‡' }, { id: 'P', x: 1, E: 0.25, type: 'P' as const, label: 'Λ' }] });

const rx: Reaction = {
  id: 'trigonal-twist',
  module: 'isomerization',
  equation: 'Δ-[Co(S₂CNR₂)₃] ⇌ Λ-[Co(S₂CNR₂)₃]',
  netCharge: 0,
  view: { target: O, dir: [0.3, 0.22, 1], dist: 13 },
  atoms,
  bonds,
  centers: Object.fromEntries(I.map((i) => [`u${i}`, [`S${i}a`, `C${i}`, `S${i}b`]])),
  lps,
  simplified: '二硫代氨基甲酸根 S₂CNR₂⁻ 的两个烷基 R 都画成 H。',
  truncated: Object.fromEntries(I.map((i) => [`M${i}`, 'NR₂ 的烷基'])),
  fields: [{ metal: 'Co', z: 'S1a', x: 'S2a', ligands: I.flatMap((i) => [{ a: `S${i}a`, s: 0.9, p: 0.1, r0: 2.27 }, { a: `S${i}b`, s: 0.9, p: 0.1, r0: 2.27 }]) }],
  orbitals: [{
    id: 'don', lobes: [
      { at: 'Co', toward: 'S1a', len: 1.25, w: 0.8, ph: 1 }, { at: 'Co', away: 'S1a', len: 1.25, w: 0.8, ph: 1 }, { at: 'Co', toward: 'S1a', shape: 'ring', len: 0.65, w: 0.36, ph: -1 },
      { at: 'S1a', toward: 'Co', len: 1.15, w: 0.75, ph: 1 },
    ],
  }],
  arrows: [
    { id: 'd1', from: { bond: ['Co', 'S1a'] }, to: { atom: 'Co' }, side: [-1, 0.3, 0] }, { id: 'd2', from: { bond: ['Co', 'S1b'] }, to: { atom: 'Co' }, side: [1, 0.3, 0] },
  ],
  keyframes: kf,
  profile: pts(0.8),
  variantFactor: 'way',
  variants: { rd: { keyframes: kr, profile: pts(0.86) } },
  factors: [
    {
      id: 'way', label: '扭转的方式',
      options: [
        { label: 'Bailar 扭转', text: '绕真正的三重轴，前后两个三角形相对转动，也叫三角扭转。配体的两个配位原子靠得近（咬合角小）时比较有利，因为三个配体都要沿着棱柱的侧棱。' },
        { label: 'Ray–Dutt 扭转', variant: 'rd', text: '一个配体不动，另外两个转动，也叫菱形扭转。咬合角较大时，它相对有利一些。两条路径的高低只是示意。' },
      ],
    },
    {
      id: 'd', label: '金属的 d 电子',
      options: [
        { label: '低自旋 d⁶（Co³⁺）', text: '八面体中的配体场稳定化能最大，变成三棱柱损失也最大，扭转较慢。' },
        { label: '高自旋 d⁵、d¹⁰、d⁰', dE: { TS: -0.3 }, text: 'd 电子均匀分布或没有 d 电子，对形状没有偏好，扭转容易得多。例如 Ga³⁺、Zn²⁺ 的三螯合物往往很快外消旋化。' },
      ],
    },
    {
      id: 'l', label: '配体',
      options: [
        { label: '二硫代氨基甲酸根', text: '四元螯合环，S···S 只有约 2.8 Å，基态本身已经朝三棱柱的方向扭了一些，扭转的路程短。' },
        { label: '邻菲咯啉、联吡啶', dE: { TS: 0.14 }, jump: 'dissociative-racemization', text: '五元环，咬合角大，三棱柱较拥挤。对 Ni²⁺，配体先离开再回来反而更容易。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：两种扭转各占多少随金属和配体而变。Miessler 指出，用实验判断具体走哪一种扭转很困难；单齿断开、重排、再接上，也是可能的途径。',
    '弯箭头只表示配体的电子对一直给向 Co，不表示断键或成键。',
    'd 轨道的名称以八面体的 Co–S 方向为轴；三棱柱中各轨道已经混合，名称只表示主要成分。',
    '三棱柱的尺寸、键长取典型值，能量图为定性示意；S 和 C 上离域的 π 电子没有逐一画出。',
  ],
};
export default rx;
