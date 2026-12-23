import type { AtomDef, BondDef, LpDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { tet3, vadd, vcross, vfrom, vlerp, vmul, vnorm } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * Na + NH3(l) → Na+(am) + e−(am). Four NH3 around sodium (N towards Na, 2.45 Å), six NH3 around a cavity (one H each
 * towards its centre, cavity radius to H about 2 Å). The electron of the cavity is the pseudo-atom X (element 'e').
 */
const NA: Vec3 = [-3.6, 0, 0];
const CAV: Vec3 = [3.3, 0, 0];
// both shells leave the line between Na and the cavity free, so that the path of the electron can be seen
const T: Vec3[] = [[-1, 0, 0], [0.333, 0.943, 0], [0.333, -0.471, 0.816], [0.333, -0.471, -0.816]];
const O6: Vec3[] = [30, 150, 270].flatMap((a) => {
  const y = 0.816 * Math.cos((a * Math.PI) / 180);
  const z = 0.816 * Math.sin((a * Math.PI) / 180);
  return [[-0.577, y, z], [0.577, -y, -z]] as Vec3[];
});
/** NH3 with N at p; `lone` = direction of the lone pair */
function am(k: string, p: Vec3, lone: Vec3, hint: Vec3): Pos {
  const t = tet3(vmul(vnorm(lone), -1), hint);
  return { [k]: p, ...Object.fromEntries(t.map((u, i) => [k + 'abc'[i], vfrom(p, u, 1.02)])) };
}
/** NH3 with one N–H pointing along `h` */
function donor(k: string, p: Vec3, h: Vec3, hint: Vec3): Pos {
  const u = vnorm(h);
  const [a, b, c] = tet3(vmul(u, -1), hint);
  void c; // third tetrahedral position holds the lone pair
  return { [k]: p, [k + 'a']: vfrom(p, u, 1.02), [k + 'b']: vfrom(p, a, 1.02), [k + 'c']: vfrom(p, b, 1.02) };
}
/** t = 0: metal atom, cavity not yet open; t = 1: ions apart, cavity open */
function frame(t: number): Pos {
  const p: Pos = { Na: NA, X: CAV };
  T.forEach((d, i) => Object.assign(p, am(`A${i + 1}`, vadd(NA, vmul(d, 2.75 - 0.3 * t)), vmul(d, -1), [0, 1, 0.3])));
  O6.forEach((d, i) => {
    const n = vadd(CAV, vmul(d, 2.75 + 0.35 * t));
    // before the electron arrives the molecules are not orderly: some turn their N towards the cavity
    const h = vnorm(vlerp(vnorm(vadd(vmul(d, -1), vmul(vnorm(vcross(d, i % 2 ? [0.2, 0.3, 0.93] : [0.93, 0.2, 0.3])), 1.1))), vmul(d, -1), t));
    Object.assign(p, donor(`B${i + 1}`, n, h, vcross(d, [0.31, 0.52, 0.8])));
  });
  return p;
}
const F = [frame(0), frame(0.5), frame(1)];
const KS = [...T.map((_, i) => `A${i + 1}`), ...O6.map((_, i) => `B${i + 1}`)];
const atoms: AtomDef[] = [{ id: 'Na', el: 'Na' }, { id: 'X', el: 'e' }, ...KS.flatMap((k) => [{ id: k, el: 'N' }, ...'abc'.split('').map((s) => ({ id: k + s, el: 'H' }))])];
const bonds: BondDef[] = KS.flatMap((k) => 'abc'.split('').map((s) => ({ a: k, b: k + s, o: 1 })));
const lps: LpDef[] = [
  { id: 's', atom: 'Na', dir: [0.98, 0.2, 0], e: 1 }, { id: 'e', atom: 'X', dir: [0, 1, 0], e: 1, on: 0 },
  ...KS.map((k) => ({ id: 'n' + k, atom: k, opp: [k + 'a', k + 'b', k + 'c'] })),
];

const rx: Reaction = {
  id: 'solvated-electron',
  module: 'main-group-redox',
  equation: 'Na + NH₃(l) → Na⁺(am) + e⁻(am)',
  netCharge: 0,
  view: { target: [0, 0, 0], dir: [0.1, 0.3, 1], dist: 16 },
  atoms,
  bonds,
  lps,
  simplified: '液氨中的分子极多，这里只画与 Na⁺ 直接接触的 4 个 NH₃ 和围住电子的 6 个 NH₃。(am) 表示在液氨中。',
  orbitals: [{ id: 's3', lobes: [{ at: 'Na', shape: 's', w: 3.4, ph: 1 }] }],
  arrows: [{ id: 'et', from: { lp: 's' }, to: { atom: 'X' }, side: [0, 1, 0], half: true, bend: 0.5 }],
  keyframes: [
    {
      title: '钠原子进入液氨', ep: 0, pos: F[0], radicals: ['Na'], arrows: ['et'], orbs: ['s3'],
      text: 'Na 的 3s 电子束缚得很松。NH₃ 用 N 上的孤对电子包围 Na，准备稳定失去电子以后的 Na⁺。',
      orb: 'Na 的 3s 轨道又大又弥散，它的电子只需很少的能量就能离开；NH₃ 的 σ* 能量太高，不会像在水中那样立刻断开 N–H 键。',
    },
    {
      title: '过渡态：电子离开钠', ts: true, ep: 0.45, pos: F[1], q: { Na: 'δ+', X: 'δ−' }, arrows: ['et'], orbs: ['s3'], lp: { s: 0.5, e: 0.5 },
      text: '附近的 NH₃ 转动方向，把 H 朝向电子，围出一个空腔。', orb: '电子不属于任何一个分子，而是被周围许多 N–H 键的正电端共同吸引。',
    },
    {
      title: 'Na⁺ 与溶剂化电子', ep: 1, pos: F[2], q: { Na: '+', X: '−' }, radicals: ['X'], lp: { s: 0, e: 1 },
      text: '左边：四个 NH₃ 用 N 对着 Na⁺。右边：六个 NH₃ 用 H 对着电子，电子待在空腔中央，像一个最小的阴离子。它吸收红光和近红外光，所以稀溶液是深蓝色；它带一个未成对电子，所以溶液有顺磁性，也能导电。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.6, type: 'R', label: 'Na + NH₃(l)' }, { id: 'TS', x: 0.45, E: 0.68, type: 'TS', label: '‡' }, { id: 'P', x: 1, E: 0.38, type: 'P', label: 'Na⁺ + e⁻(am)' }] },
  factors: [
    {
      id: 'c', label: '钠的浓度',
      options: [
        { label: '稀溶液', text: '深蓝色，Na⁺ 和电子各自独立，导电能力比普通电解质溶液还强。' },
        { label: '浓溶液', dE: { P: -0.03 }, text: '电子靠得很近，开始像在金属中那样自由移动，溶液变成青铜色，导电能力接近液态金属。' },
      ],
    },
    {
      id: 'fate', label: '电子接下来的去向',
      options: [
        { label: '只有液氨', text: '低温下可以存在很久。有铁盐等催化剂时，慢慢变成 H₂ 和 NaNH₂：2Na + 2NH₃ → 2NaNH₂ + H₂。' },
        { label: '加入水或醇', dE: { P: 0.05 }, jump: 'sodium-water', text: 'O–H 的酸性比 N–H 强，电子很快使它断开，放出 H₂，蓝色消失。' },
        { label: '加入苯环和醇', jump: 'organic/birch', text: '电子进入苯环的 π*，生成自由基负离子，这就是 Birch 还原的第一步。' },
        { label: '加入炔烃', jump: 'organic/dissolving-metal-alkyne', text: '电子进入炔的 π*，最后得到反式烯烃。' },
      ],
    },
  ],
  caveats: [
    '蓝色的球只表示电子主要分布的区域（示意），没有清楚的边界；空腔周围有几个 NH₃、半径多大，不同研究的结果不完全一致（待核实）。',
    '浓度稍大时，一部分电子两两配对，溶液的顺磁性随浓度增大而减弱，图中没有画出。',
    '原子间距取典型值，能量图为定性示意。',
  ],
};
export default rx;
