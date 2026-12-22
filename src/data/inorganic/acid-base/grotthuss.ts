import type { LpDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { fill2, tet3, vadd, vfrom, vmul, vsub } from '../../../engine/geom.ts';
import { protonArrows, protonOrbs, type Pos } from '../helpers.ts';

/*
 * Proton relay along O1–O2–O3 in H9O4+ (O4 only accepts a hydrogen bond from O3). Two hops: H12 moves from O1 to O2,
 * then H23 from O2 to O3. The oxygens form a zigzag chain in the xy plane (O–O–O 110°).
 * O···O 2.55 Å next to the excess proton, 2.75 Å elsewhere, 2.42 Å while the proton is shared.
 */
const A = (35 * Math.PI) / 180;
const U: Vec3 = [Math.cos(A), Math.sin(A), 0];
const D: Vec3 = [Math.cos(A), -Math.sin(A), 0];
/** O–O distances and the fraction of each O···O line at which its proton sits (Å from the left oxygen) */
function frame(r: [number, number, number], h: [number, number, number]): Pos {
  const O1: Vec3 = [0, 0, 0];
  const O2 = vadd(O1, vmul(U, r[0]));
  const O3 = vadd(O2, vmul(D, r[1]));
  const O4 = vadd(O3, vmul(U, r[2]));
  const c = vmul(vadd(O1, O4), 0.5);
  const p: Pos = { O1, O2, O3, O4, H12: vfrom(O1, U, h[0]), H23: vfrom(O2, D, h[1]), H34: vfrom(O3, U, h[2]) };
  const t1 = tet3(vmul(U, -1), [0, 0, 1], 60);
  p.H1a = vfrom(O1, t1[0], 0.97);
  p.H1b = vfrom(O1, t1[2], 0.97);
  p.H2a = vfrom(O2, fill2(O2, O1, O3)[0], 0.97);
  p.H3a = vfrom(O3, fill2(O3, O2, O4)[1], 0.97);
  const t4 = tet3(U, [0, 0, 1], 0);
  p.H4a = vfrom(O4, t4[1], 0.97);
  p.H4b = vfrom(O4, t4[2], 0.97);
  for (const k in p) p[k] = vsub(p[k], c);
  return p;
}
const F = [
  frame([2.55, 2.7, 2.75], [1.02, 0.98, 0.97]),
  frame([2.42, 2.6, 2.75], [1.21, 1.0, 0.97]),
  frame([2.55, 2.55, 2.7], [1.53, 1.02, 0.98]),
  frame([2.6, 2.42, 2.6], [1.61, 1.21, 1.0]),
  frame([2.75, 2.55, 2.55], [1.78, 1.53, 1.02]),
];

const lps: LpDef[] = [
  { id: 'o1', atom: 'O1', toward: 'H12', on: 0 }, { id: 'o1b', atom: 'O1', opp: ['H1a', 'H1b', 'H12'] },
  { id: 'o2', atom: 'O2', toward: 'H12' }, { id: 'o2b', atom: 'O2', opp: ['H2a', 'H23', 'H12'] }, { id: 'o2c', atom: 'O2', toward: 'H23', on: 0 },
  { id: 'o3', atom: 'O3', toward: 'H23' }, { id: 'o3b', atom: 'O3', opp: ['H3a', 'H34', 'H23'] },
  { id: 'o4', atom: 'O4', toward: 'H34' }, { id: 'o4b', atom: 'O4', opp: ['H4a', 'H4b', 'H34'] },
];

const rx: Reaction = {
  id: 'grotthuss',
  module: 'acid-base',
  equation: 'H₃O⁺ + H₂O → H₂O + H₃O⁺（质子沿氢键接力，取 H₉O₄⁺ 片段）',
  netCharge: 1,
  view: { target: [0, 0, 0], dir: [0.05, 0.25, 1], dist: 11 },
  atoms: [...['O1', 'O2', 'O3', 'O4'].map((id) => ({ id, el: 'O' })), ...['H12', 'H23', 'H34', 'H1a', 'H1b', 'H2a', 'H3a', 'H4a', 'H4b'].map((id) => ({ id, el: 'H' }))],
  bonds: [
    { a: 'O1', b: 'H12', o: 1 }, { a: 'O2', b: 'H12', o: 0 }, { a: 'O2', b: 'H23', o: 1 }, { a: 'O3', b: 'H23', o: 0 }, { a: 'O3', b: 'H34', o: 1 },
    { a: 'O1', b: 'H1a', o: 1 }, { a: 'O1', b: 'H1b', o: 1 }, { a: 'O2', b: 'H2a', o: 1 }, { a: 'O3', b: 'H3a', o: 1 }, { a: 'O4', b: 'H4a', o: 1 }, { a: 'O4', b: 'H4b', o: 1 },
  ],
  lps,
  simplified: '只取四个水分子。真实液体中每个水分子还与周围的水形成氢键，这些氢键的断开和重新形成决定质子何时能跳。',
  orbitals: [
    { id: 'p1', lobes: protonOrbs('O1', 'H12', 'O2', 0.85), nodes: [{ between: ['O1', 'H12'], r: 0.5 }] },
    { id: 'p2', lobes: protonOrbs('O2', 'H23', 'O3', 0.85), nodes: [{ between: ['O2', 'H23'], r: 0.5 }] },
  ],
  arrows: [...protonArrows('O1', 'H12', 'O2', 'o2', [0.57, -0.82, 0]), ...protonArrows('O2', 'H23', 'O3', 'o3', [0.57, 0.82, 0])],
  keyframes: [
    {
      title: '多出来的质子在第一个水分子上', ep: 0, pos: F[0], q: { O1: '+' }, arrows: ['O2H12', 'O1H12'], orbs: ['p1'],
      text: '左边是 H₃O⁺。它的 O–H 指向下一个水分子的孤对电子，这条氢键比普通氢键短，质子容易移动。',
      orb: '第二个 O 的孤对电子与第一个 O–H 的 σ* 同相重叠，为质子铺好了路。',
    },
    {
      title: '质子由两个水分子共享（H₅O₂⁺）', ts: true, ep: 0.22, pos: F[1], q: { O1: 'δ+', O2: 'δ+' }, arrows: ['O2H12', 'O1H12'], orbs: ['p1'],
      bonds: { 'O1-H12': 0.5, 'O2-H12': 0.5 }, lp: { o1: 0.5, o2: 0.5 },
      text: '两个 O 靠近到约 2.4 Å 时，质子位于正中间。这个结构叫 Zundel 离子（H₅O₂⁺）。能垒非常低。',
      orb: '质子的 1s 同时与两边的孤对轨道重叠，三个原子共用一对电子（定性示意）。',
    },
    {
      title: '第二个水分子成为 H₃O⁺', ep: 0.5, pos: F[2], q: { O2: '+' }, arrows: ['O3H23', 'O2H23'], orbs: ['p2'],
      bonds: { 'O1-H12': 0, 'O2-H12': 1 }, lp: { o1: 1, o2: 0 },
      text: '第一个质子留在第二个 O 上。接着要跳的是**另一个**质子：第二个 O 上原有的 H。正电荷继续向右走，但每个质子只移动了不到 1 Å。',
      orb: '第三个 O 的孤对电子与第二个 O–H 的 σ* 重叠，重复同样的过程。',
    },
    {
      title: '第二次共享', ts: true, ep: 0.78, pos: F[3], q: { O2: 'δ+', O3: 'δ+' }, arrows: ['O3H23', 'O2H23'], orbs: ['p2'],
      bonds: { 'O2-H23': 0.5, 'O3-H23': 0.5 }, lp: { o2c: 0.5, o3: 0.5 },
      text: '第二个质子移到两个 O 的中间。',
      orb: '与第一次相同：质子同时与两个 O 成键。',
    },
    {
      title: '正电荷到了第三个水分子', ep: 1, pos: F[4], q: { O3: '+' },
      bonds: { 'O2-H23': 0, 'O3-H23': 1 }, lp: { o2c: 1, o3: 0 },
      text: '正电荷移动了约 5 Å，相当于两个 O···O 距离，而氧原子几乎没动。所以 H⁺ 在水中的迁移比其他离子快得多：别的离子要自己挤过水分子。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.25, type: 'R', label: 'H₃O⁺ 在左' },
      { id: 'TS1', x: 0.22, E: 0.34, type: 'TS', label: '共享‡' },
      { id: 'I', x: 0.5, E: 0.25, type: 'I', label: 'H₃O⁺ 居中' },
      { id: 'TS2', x: 0.78, E: 0.34, type: 'TS', label: '共享‡' },
      { id: 'P', x: 1, E: 0.25, type: 'P', label: 'H₃O⁺ 在右' },
    ],
  },
  factors: [
    {
      id: 'dist', label: 'O···O 距离',
      options: [
        { label: '短氢键（约 2.4–2.5 Å）', text: '质子几乎不用越过能垒。' },
        { label: '普通氢键（约 2.8 Å）', dE: { TS1: 0.3, TS2: 0.3 }, text: '距离越远，质子要离开一个 O 才能到达另一个 O，能垒明显升高。所以要等周围的水先把两个 O 推近，质子才会跳。' },
      ],
    },
    {
      id: 'iso', label: '同位素',
      options: [
        { label: 'H', text: '普通的水。' },
        { label: 'D（重水）', dE: { TS1: 0.03, TS2: 0.03 }, text: 'D 的质量大，零点能低，转移略慢，所以重水中 D⁺ 的导电能力比 H⁺ 弱。' },
      ],
    },
    {
      id: 'ion', label: '换成其他离子',
      options: [
        { label: 'H⁺', text: '靠化学键的重新安排来传递，离子本身不用移动。' },
        { label: 'Na⁺', dE: { TS1: 0.4, TS2: 0.4 }, text: 'Na⁺ 不能通过 O–H 键接力，只能带着水合层整体移动，所以慢得多。能量图只示意“更难”，机理完全不同。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：水中多余质子的主要结构是 H₉O₄⁺（Eigen：一个 H₃O⁺ 被三个水包围）还是 H₅O₂⁺（Zundel：两个水共享），两者很快互相转换，不同实验和计算强调的比重不同。',
    '图中把质子共享画成过渡态。O···O 很短时它也可能是能量最低点，这时就没有能垒（待核实）。',
    'O···O 距离取典型值，能量为定性示意。',
  ],
};
export default rx;
