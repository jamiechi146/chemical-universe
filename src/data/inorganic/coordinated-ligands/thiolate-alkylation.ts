import type { AtomDef, BondDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { basis, fill2, vadd, vfrom, vmul } from '../../../engine/geom.ts';
import { hal3, sigmaStar, type Pos } from '../helpers.ts';

/*
 * [Ni(SCH2CH2NH2)2] + 2 CH3I → [Ni(CH3SCH2CH2NH2)2]2+ + 2 I−, two SN2 reactions at CH3I with coordinated sulfur as nucleophile.
 * The square plane is the xz plane; ligand 1 has S on +x and N on −z, ligand 2 is ligand 1 turned by 180° about y (trans-NiN2S2).
 * Both methyl groups come from above (+y), along the direction of the upper lone pair of each sulfur.
 * Lengths (Å): Ni–S 2.18, Ni–N 1.93, S–C 1.82, C–I 2.14; S···C···I 2.4 / 2.6 in the transition states.
 */
const Ni: Vec3 = [0, 0, 0];
const S: Vec3 = [2.18, 0, 0];
const N: Vec3 = [0.03, 0, -1.93];
const Cs: Vec3 = [2.43, -0.1, -1.79];
const Cn: Vec3 = [1.22, -0.74, -2.41];
const ring1 = ((): Pos => {
  const [h1, h2] = fill2(N, Ni, Cn);
  const [s1, s2] = fill2(Cs, S, Cn);
  const [n1, n2] = fill2(Cn, N, Cs);
  return { S, N, Cs, Cn, Na: vfrom(N, h1, 1.02), Nb: vfrom(N, h2, 1.02), Sa: vfrom(Cs, s1, 1.09), Sb: vfrom(Cs, s2, 1.09), Ca: vfrom(Cn, n1, 1.09), Cb: vfrom(Cn, n2, 1.09) };
})();
const turn = (v: Vec3): Vec3 => [-v[0], v[1], -v[2]];
/** direction in which the methyl group comes in */
const UP = fill2(S, Ni, Cs).sort((a, b) => b[1] - a[1])[0];

/** CH3–I on the line S + UP: r = S···C, i = S···I, c = component of the C–H bonds along UP (−1/3 before, +1/3 after inversion) */
function mei(r: number, i: number, c: number): Pos {
  const [u, v, w] = basis(UP, [0, 0, 1]);
  const M = vadd(S, vmul(u, r));
  const s = Math.sqrt(1 - c * c);
  const h = [90, 210, 330].map((d) => vadd(vmul(u, c), vadd(vmul(v, s * Math.cos((d * Math.PI) / 180)), vmul(w, s * Math.sin((d * Math.PI) / 180)))));
  return { M, I: vadd(S, vmul(u, i)), Ma: vfrom(M, h[0], 1.09), Mb: vfrom(M, h[1], 1.09), Mc: vfrom(M, h[2], 1.09) };
}
type M = [number, number, number];
const f = (a: M, b: M): Pos => ({
  Ni,
  ...Object.fromEntries(Object.entries({ ...ring1, ...mei(...a) }).map(([k, v]) => [k + '1', v])),
  ...Object.fromEntries(Object.entries({ ...ring1, ...mei(...b) }).map(([k, v]) => [k + '2', turn(v)])),
});
const far: M = [3.5, 5.64, -0.333];
const near: M = [3.2, 5.34, -0.333];
const ts: M = [2.4, 5.0, 0.02];
const done: M = [1.82, 5.2, 0.333];
const F: Pos[] = [f(near, far), f(ts, far), f(done, near), f(done, ts), f(done, done)];

const LIG = ['S', 'N', 'Cs', 'Cn', 'Na', 'Nb', 'Sa', 'Sb', 'Ca', 'Cb'];
const el = (id: string) => (id === 'Cs' || id === 'Cn' ? 'C' : id === 'S' || id === 'N' ? id : 'H');
const atoms = (k: string): AtomDef[] => [...LIG.map((id) => ({ id: id + k, el: el(id) })), { id: 'M' + k, el: 'C' }, ...['Ma', 'Mb', 'Mc'].map((id) => ({ id: id + k, el: 'H' })), { id: 'I' + k, el: 'I' }];
const bonds = (k: string): BondDef[] => [
  { a: 'Ni', b: 'S' + k, o: 1, dative: 'S' + k }, { a: 'Ni', b: 'N' + k, o: 1, dative: 'N' + k },
  ...[['S', 'Cs'], ['Cs', 'Cn'], ['Cn', 'N'], ['N', 'Na'], ['N', 'Nb'], ['Cs', 'Sa'], ['Cs', 'Sb'], ['Cn', 'Ca'], ['Cn', 'Cb'], ['M', 'Ma'], ['M', 'Mb'], ['M', 'Mc'], ['M', 'I']].map(([a, b]) => ({ a: a + k, b: b + k, o: 1 })),
  { a: 'S' + k, b: 'M' + k, o: 0 },
];
const lp = (k: string): LpDef[] => [
  { id: 's' + k, atom: 'S' + k, toward: 'M' + k }, { id: 't' + k, atom: 'S' + k, opp: ['Ni', 'Cs' + k, 'M' + k] }, ...hal3('I' + k, 'M' + k), { id: 'x' + k, atom: 'I' + k, toward: 'M' + k, on: 0 },
];
const ni: MetalState = { ox: 2, d: 8, ve: 16, unpaired: 0, why: '平面四方形 d⁸：指向四个配体的 d 轨道能量很高，空着更稳定，所以是 16 电子' };
const L: Vec3 = [-1, 0, 0];
const R: Vec3 = [1, 0, 0];

const rx: Reaction = {
  id: 'thiolate-alkylation',
  module: 'coordinated-ligands',
  equation: '[Ni(SCH₂CH₂NH₂)₂] + 2CH₃I → [Ni(CH₃SCH₂CH₂NH₂)₂]²⁺ + 2I⁻',
  netCharge: 0,
  view: { target: [0, 1.6, 0], dir: [0.05, 0.3, 1], dist: 15 },
  atoms: [{ id: 'Ni', el: 'Ni' }, ...atoms('1'), ...atoms('2')],
  bonds: [...bonds('1'), ...bonds('2')],
  lps: [...lp('1'), ...lp('2')],
  spectators: ['1', '2'].flatMap((k) => LIG.filter((id) => id !== 'S').map((id) => id + k)),
  orbitals: [sigmaStar('s1', 'S1', 'M1', 'I1'), sigmaStar('s2', 'S2', 'M2', 'I2')],
  arrows: [
    { id: 'a1', from: { lp: 's1' }, to: { atom: 'M1' }, side: L }, { id: 'l1', from: { bond: ['M1', 'I1'] }, to: { atom: 'I1' }, side: L },
    { id: 'a2', from: { lp: 's2' }, to: { atom: 'M2' }, side: R }, { id: 'l2', from: { bond: ['M2', 'I2'] }, to: { atom: 'I2' }, side: R },
  ],
  keyframes: [
    {
      title: '反应物：硫醇根配合物与两个 CH₃I', ep: 0, pos: F[0], q: { Ni: '2+', S1: '−', S2: '−' }, metals: { Ni: ni }, arrows: ['a1', 'l1'], orbs: ['s1'],
      text: '硫醇根的 S 用一对孤对电子配位，另外还有两对，分别在配位平面的上方和下方。配位以后它仍然是亲核试剂。NH₂ 的孤对电子已经给了 Ni，不能再进攻，所以只有 S 反应。',
      orb: 'S 的孤对电子（HOMO）沿 C–I 键的延长线，与 C–I 的 σ*（LUMO）在 C 的背面同相重叠。平面四方形 Ni 的填满的 d 轨道与 S 的孤对电子互相排斥，把它的能量抬高。',
    },
    {
      title: '过渡态 1：第一次 SN2', ts: true, ep: 0.22, pos: F[1], q: { Ni: '2+', S1: 'δ−', S2: '−', I1: 'δ−' }, arrows: ['a1', 'l1'], orbs: ['s1'], bonds: { 'S1-M1': 0.5, 'M1-I1': 0.5 }, lp: { s1: 0.5, x1: 0.5 },
      text: 'S、C、I 在一条直线上，甲基的三个 H 与 C 接近同一平面。Ni–S 键没有断开。速率与配合物和 CH₃I 的浓度各成正比。', orb: '电子流进 C–I 的 σ*，C–I 键断开。',
    },
    {
      title: '单甲基化的配合物与 I⁻', ep: 0.48, pos: F[2], q: { Ni: '2+', S2: '−', I1: '−' }, metals: { Ni: ni }, arrows: ['a2', 'l2'], orbs: ['s2'], bonds: { 'S1-M1': 1, 'M1-I1': 0 }, lp: { s1: 0, x1: 1 },
      text: '硫醇根变成了硫醚。S 仍配位在原来的位置，螯合环保持不变，构型也没有变。硫醚不带负电荷，配位能力比硫醇根弱。', orb: '另一个硫醇根 S 的孤对电子与第二个 CH₃I 的 σ* 同相重叠。',
    },
    {
      title: '过渡态 2：第二次 SN2', ts: true, ep: 0.72, pos: F[3], q: { Ni: '2+', S2: 'δ−', I2: 'δ−', I1: '−' }, arrows: ['a2', 'l2'], orbs: ['s2'], bonds: { 'S2-M2': 0.5, 'M2-I2': 0.5 }, lp: { s2: 0.5, x2: 0.5 },
      text: '配合物已经带一个正电荷，剩下的硫醇根电子密度降低，亲核性下降，这一步因此画得比第一步难。', orb: '电子流进第二个 C–I 的 σ*。',
    },
    {
      title: '产物：双硫醚配合物与两个 I⁻', ep: 1, pos: F[4], q: { Ni: '2+', I1: '−', I2: '−' }, metals: { Ni: ni }, bonds: { 'S2-M2': 1, 'M2-I2': 0 }, lp: { s2: 0, x2: 1 },
      text: '反应全程 Ni 都是 +2 价，d⁸，变化只发生在配体上。硫醚的配体场比硫醇根弱，I⁻ 可以再从平面上下两侧配位，变成有两个未成对电子的六配位配合物，图中没有画出。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.6, type: 'R', label: '反应物' }, { id: 'TS1', x: 0.22, E: 0.86, type: 'TS', label: '第一次 SN2‡' }, { id: 'I', x: 0.48, E: 0.4, type: 'I', label: '单甲基化' },
      { id: 'TS2', x: 0.72, E: 0.74, type: 'TS', label: '第二次 SN2‡' }, { id: 'P', x: 1, E: 0.2, type: 'P', label: '双硫醚' },
    ],
  },
  factors: [
    {
      id: 'free', label: '硫醇根是否配位',
      options: [
        { label: '配位在 Ni(II) 上', text: '一对孤对电子和一部分负电荷给了 Ni，亲核性比游离的硫醇根弱，但仍足以与 CH₃I 反应。产物直接就是配合物，两个配体的位置由金属固定。' },
        { label: '游离的 RS⁻', dE: { TS1: -0.12, TS2: -0.22, I: -0.05, P: -0.05 }, jump: 'organic/sn2', text: '亲核性更强，反应更快，机理同样是 SN2。但游离的氨基也有孤对电子，也可能被烷基化；配位正好把它保护起来。' },
      ],
    },
    {
      id: 'rx', label: '卤代烷',
      options: [
        { label: 'CH₃I', text: '甲基没有位阻，I⁻ 是好的离去基团，最快。' },
        { label: 'C₂H₅I', dE: { TS1: 0.08, TS2: 0.08 }, text: 'C 上多一个甲基，挡住背面进攻，明显变慢。这是 SN2 的特征。' },
        { label: 'CH₃Cl', dE: { TS1: 0.1, TS2: 0.1, I: 0.04, P: 0.08 }, text: 'C–Cl 键比 C–I 键强，σ* 能量也更高，反应慢得多。' },
        { label: '两端都有卤素的卤代烷', text: '一个分子的两端分别与两个处于顺位的 S 反应，就把两个配体连成环。这是早期合成大环配体的办法之一，金属起模板的作用。' },
      ],
    },
  ],
  caveats: [
    '反应物画成两个 S 处于反位的平面结构，两个甲基画在平面的同一侧。实际得到的异构体比例没有对照原始文献（待核实）。',
    '产物中 I⁻ 是否配位、第二步是否比第一步慢，按一般规律写，所引资料只读到题录（待核实）。',
    '真实溶液中，硫醇根的 S 还可能去桥连另一个 Ni，生成多核配合物，图中没有画出。',
    '键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
