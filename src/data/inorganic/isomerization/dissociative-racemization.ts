import type { AtomDef, BondDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vadd, vmul, vnorm } from '../../../engine/geom.ts';
import { ligAtoms, ligBonds, ligand, type Pos } from '../helpers.ts';

/*
 * Δ-[Ni(phen)3]2+ → [Ni(phen)2(OH2)2]2+ + phen → Λ. Phenanthroline is cut down to its chelating part HN=CH–CH=NH.
 * Ligand 1 stays on −x/+y. Ligand 2 holds −y with N2a and swings N2b about the y axis: −z → +x → +z.
 * Ligand 3 leaves from +x/+z and comes back on +x/−z. The xy plane is the mirror plane between start and end; with ligands 1 and 2
 * both in it (trans-diaqua) the complex is achiral. W1 and W2 stand for any water molecules.
 * Lengths (Å): Ni–N 2.09, Ni–O 2.08, N···N 2.70, C=N 1.29, C–C 1.47.
 */
const NI: Vec3 = [0, 0, 0];
/** rigid diimine: `a` and `b` are the directions of its two N atoms seen from its own origin o (= Ni when chelated) */
function diimine(k: string, o: Vec3, a: Vec3, b: Vec3): Pos {
  const u = vnorm(vadd(a, b));
  const t = vnorm(vadd(a, vmul(b, -1)));
  const P = (x: number, y: number): Vec3 => vadd(o, vadd(vmul(u, x), vmul(t, y)));
  return {
    [`N${k}a`]: P(1.595, 1.35), [`N${k}b`]: P(1.595, -1.35), [`C${k}a`]: P(2.729, 0.735), [`C${k}b`]: P(2.729, -0.735),
    [`K${k}a`]: P(1.49, 2.36), [`K${k}b`]: P(1.49, -2.36), [`J${k}a`]: P(3.66, 1.29), [`J${k}b`]: P(3.66, -1.29),
  };
}
const rot = (v: Vec3, axis: Vec3, deg: number): Vec3 => {
  const [x, y, z] = v;
  const [a, b, c] = vnorm(axis);
  const s = Math.sin(deg * D2R);
  const co = Math.cos(deg * D2R);
  const d = (a * x + b * y + c * z) * (1 - co);
  return [x * co + (b * z - c * y) * s + a * d, y * co + (c * x - a * z) * s + b * d, z * co + (a * y - b * x) * s + c * d];
};
/** turn a set of atoms about a pivot atom */
const turn = (p: Pos, pivot: string, axis: Vec3, deg: number): Pos =>
  Object.fromEntries(Object.entries(p).map(([k, v]) => [k, vadd(p[pivot], rot(vadd(v, vmul(p[pivot], -1)), axis, deg))]));
const move = (p: Pos, d: Vec3): Pos => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, vadd(v, d)]));
/** direction in the xz plane, measured from +x towards +z */
const xz = (deg: number): Vec3 => [Math.cos(deg * D2R), 0, Math.sin(deg * D2R)];
const L1 = diimine('1', NI, [-1, 0, 0], [0, 1, 0]);
const L2 = (deg: number) => diimine('2', NI, [0, -1, 0], xz(deg));
/** ligand 3 with its bisector at `deg` in the xz plane, origin shifted by o; N3a is the end that starts on +x */
const L3 = (deg: number, o: Vec3 = NI) => diimine('3', o, xz(deg + 45), xz(deg - 45));
const wat = (p: string, O: Vec3, roll = 90): Pos => ligand(p, 'H2O', O, vnorm(O), roll);
/** the frames are written for the Λ start and mirrored (z → −z), which gives Δ → Λ */
const f = (l2: number, l3: Pos, w1: Vec3, w2: Vec3): Pos =>
  Object.fromEntries(Object.entries({ Ni: NI, ...L1, ...L2(l2), ...l3, ...wat('W', w1, 0), ...wat('V', w2, 0) }).map(([k, v]) => [k, [v[0], v[1], -v[2]] as Vec3]));
/* one end free: turned open in its own plane about N3b, then about the Ni–N3b bond */
const open = (tilt: number, roll: number) => turn(turn(L3(-45), 'N3b', [0, 1, 0], tilt), 'N3b', [0, 0, 1], roll);
const F: Pos[] = [
  f(90, L3(-45), [3.3, 2.4, 1.9], [-2.6, -2.3, -3.2]),
  f(90, open(18, 20), [2.75, 1.2, 1.15], [-2.4, -2.1, -3.2]),
  f(90, open(36, 42), [2.08, 0, 0], [-2.0, -1.8, -3.0]),
  f(90, move(open(36, 42), [0.75, 0.45, -0.95]), [2.08, 0, 0], [-1.45, -1.3, -2.6]),
  f(90, L3(-45, [3.9, 0.6, -2.0]), [2.08, 0, 0], [0, 0, -2.08]),
  f(45, L3(-20, [4.2, 0.6, -1.2]), [2.2, 2.5, 2.4], [0, 0, -2.08]),
  f(0, L3(10, [4.2, 0.3, 0.6]), [0, 0, 2.08], [0, 0, -2.08]),
  f(-50, L3(37, [1.0, 0, 0.55]), [-1.5, -1.3, 2.6], [-1.7, 1.1, -2.8]),
  f(-90, L3(45), [-2.7, -2.4, 3.2], [-2.8, 1.9, -3.3]),
];

const LK = ['1', '2', '3'];
const part = (k: string) => ['N', 'C', 'K', 'J'].flatMap((s) => [`${s}${k}a`, `${s}${k}b`]);
const el: Record<string, string> = { N: 'N', C: 'C', K: 'H', J: 'H' };
const atoms: AtomDef[] = [{ id: 'Ni', el: 'Ni' }, ...LK.flatMap((k) => part(k).map((id) => ({ id, el: el[id[0]] }))), ...ligAtoms('W', 'H2O'), ...ligAtoms('V', 'H2O')];
const bonds: BondDef[] = [
  ...LK.flatMap((k) => ['a', 'b'].flatMap((s) => [{ a: 'Ni', b: `N${k}${s}`, o: 1, dative: `N${k}${s}` }, { a: `N${k}${s}`, b: `C${k}${s}`, o: 2 }, { a: `N${k}${s}`, b: `K${k}${s}`, o: 1 }, { a: `C${k}${s}`, b: `J${k}${s}`, o: 1 }])),
  ...LK.map((k) => ({ a: `C${k}a`, b: `C${k}b`, o: 1 })),
  { a: 'Ni', b: 'W', o: 0, dative: 'W' }, { a: 'Ni', b: 'V', o: 0, dative: 'V' }, ...ligBonds('W', 'H2O'), ...ligBonds('V', 'H2O'),
];
const lps: LpDef[] = [
  { id: 'na', atom: 'N3a', opp: ['C3a', 'K3a'], on: 0 }, { id: 'nb', atom: 'N3b', opp: ['C3b', 'K3b'], on: 0 },
  { id: 'w', atom: 'W', toward: 'Ni' }, { id: 'w2', atom: 'W', opp: ['Wa', 'Wb', 'Ni'] }, { id: 'v', atom: 'V', toward: 'Ni' }, { id: 'v2', atom: 'V', opp: ['Va', 'Vb', 'Ni'] },
];
const ni: MetalState = { ox: 2, d: 8, ve: 20, unpaired: 2, why: '八面体 d⁸：t₂g 填满后，还有 2 个电子在反键的 e_g 轨道，所以多于 18 电子' };
const q = { Ni: '2+' };
const eg = (d: Vec3, len = 1.3): { at: string; dir: Vec3; len: number; w: number; ph: 1 | -1; shape?: 'ring' }[] => [
  { at: 'Ni', dir: d, len, w: 0.8, ph: 1 }, { at: 'Ni', dir: vmul(d, -1), len, w: 0.8, ph: 1 }, { at: 'Ni', dir: d, len: 0.68, w: 0.38, ph: -1, shape: 'ring' },
];

const rx: Reaction = {
  id: 'dissociative-racemization',
  module: 'isomerization',
  equation: 'Δ-[Ni(phen)₃]²⁺ ⇌ [Ni(phen)₂(H₂O)₂]²⁺ + phen ⇌ Λ-[Ni(phen)₃]²⁺',
  netCharge: 2,
  view: { target: [1, 0, 0], dir: [0.35, 0.5, 1], dist: 16 },
  atoms,
  bonds,
  lps,
  spectators: part('1'),
  simplified: '邻菲咯啉（phen）只画出配位的部分 HN=CH–CH=NH，芳香环全部省略。水只画两个，代表溶剂中的任意水分子。',
  truncated: { C1a: '邻菲咯啉的芳香环', C1b: '邻菲咯啉的芳香环', C2a: '邻菲咯啉的芳香环', C2b: '邻菲咯啉的芳香环', C3a: '邻菲咯啉的芳香环', C3b: '邻菲咯啉的芳香环' },
  fields: [{
    metal: 'Ni', z: 'N1b', x: 'N1a',
    ligands: [...LK.flatMap((k) => ['a', 'b'].map((s) => ({ a: `N${k}${s}`, s: 1, r0: 2.09 }))), { a: 'W', s: 0.8, p: 0.12, r0: 2.08 }, { a: 'V', s: 0.8, p: 0.12, r0: 2.08 }],
  }],
  orbitals: [
    { id: 'anti', lobes: [...eg([1, 0, 0]), { at: 'N3a', toward: 'Ni', len: 1.05, w: 0.7, ph: -1 }], nodes: [{ between: ['Ni', 'N3a'], r: 0.6 }] },
    { id: 'nb', lobes: [...eg([0, 0, 1]), { at: 'N3b', toward: 'Ni', len: 1.05, w: 0.7, ph: -1 }], nodes: [{ between: ['Ni', 'N3b'], r: 0.6 }] },
  ],
  arrows: [
    { id: 'l1', from: { bond: ['Ni', 'N3a'] }, to: { atom: 'N3a' }, side: [0, 0, 1] }, { id: 'e1', from: { lp: 'w' }, to: { atom: 'Ni' }, side: [0, 1, 0] },
    { id: 'l2', from: { bond: ['Ni', 'N3b'] }, to: { atom: 'N3b' }, side: [1, 0, 0] }, { id: 'e2', from: { lp: 'v' }, to: { atom: 'Ni' }, side: [-1, 0, 0] },
    { id: 'l3', from: { bond: ['Ni', 'W'] }, to: { atom: 'W' }, side: [0, 1, 0] }, { id: 'l4', from: { bond: ['Ni', 'V'] }, to: { atom: 'V' }, side: [-1, 0, 0] },
    { id: 'ra', from: { lp: 'na' }, to: { atom: 'Ni' }, side: [0, 1, 0] }, { id: 'rb', from: { lp: 'nb' }, to: { atom: 'Ni' }, side: [0, -1, 0] },
  ],
  keyframes: [
    {
      title: 'Δ-[Ni(phen)₃]²⁺', ep: 0, pos: F[0], q, metals: { Ni: ni }, arrows: ['l1', 'e1'], orbs: ['anti'],
      text: '三个双齿配体排成螺旋桨形，这一种手性叫 Δ。它在水中会慢慢失去旋光性。要变成镜像 Λ，一个办法是先放走一个配体。',
      orb: 'Ni²⁺ 的 e_g 轨道里有 2 个电子。e_g 与 N 的孤对电子反相，是反键的，所以 Ni–N 键不算牢，可以自己断开。',
    },
    {
      title: '过渡态 1：配体的一端松开', ts: true, ep: 0.14, pos: F[1], q, arrows: ['l1', 'e1'], bonds: { 'Ni-N3a': 0.4, 'Ni-W': 0.3 }, lp: { na: 0.6, w: 0.7 },
      text: '以断键为主，水补进空出来的位置。',
    },
    {
      title: '单齿配位的中间体', ep: 0.26, pos: F[2], q, metals: { Ni: ni }, arrows: ['l2', 'e2'], orbs: ['nb'], bonds: { 'Ni-N3a': 0, 'Ni-W': 1 }, lp: { na: 1, w: 0 },
      text: '松开的一端还在附近，多半会很快重新接上，回到原来的 Δ。只有少数时候，另一端在它接上之前也断开。邻菲咯啉的环是刚性的，一端松开后很难转远，实际上这个中间体的寿命很短。',
      orb: '另一端的 Ni–N 键同样受到 e_g 电子的反键作用。',
    },
    {
      title: '过渡态 2：配体离开', ts: true, ep: 0.38, pos: F[3], q, arrows: ['l2', 'e2'], bonds: { 'Ni-N3b': 0.4, 'Ni-V': 0.3 }, lp: { nb: 0.6, v: 0.7 },
      text: '第二条 Ni–N 键断开，整个配体离开，第二个水进来。放走一个配体总共要断两条键，这是决定速率的一段。',
    },
    {
      title: '顺式 [Ni(phen)₂(H₂O)₂]²⁺ 与 phen', ep: 0.5, pos: F[4], q, metals: { Ni: ni }, arrows: ['l3'], bonds: { 'Ni-N3b': 0, 'Ni-V': 1 }, lp: { nb: 1, v: 0 },
      text: '剩下的两个配体这时仍保持着原来的手性。但配位水换得很快，水一离开，配位就松动了。',
    },
    {
      title: '过渡态 3：水离开，配体换位', ts: true, ep: 0.62, pos: F[5], q, arrows: ['l3', 'e1'], bonds: { 'Ni-W': 0 }, lp: { w: 1 },
      text: '五配位时，一个配体的一端很容易移到相邻的位置。没有一条 Ni–N 键需要断开。',
    },
    {
      title: '反式的二水合物：没有手性', ep: 0.74, pos: F[6], q, metals: { Ni: ni }, arrows: ['ra', 'rb', 'l3', 'l4'], bonds: { 'Ni-W': 1 }, lp: { w: 0 },
      text: '两个配体到了同一平面，这个平面是镜面，手性消失。从这里回到 Δ 还是走向 Λ，机会相等。',
    },
    {
      title: '过渡态 4：配体重新配位', ts: true, ep: 0.87, pos: F[7], q, arrows: ['ra', 'rb', 'l3', 'l4'], bonds: { 'Ni-W': 0.3, 'Ni-V': 0.3, 'Ni-N3a': 0.4, 'Ni-N3b': 0.4 }, lp: { w: 0.7, v: 0.7, na: 0.6, nb: 0.6 },
      text: '配体从另一侧回来，两个水离开。这一段其实是前面几步倒过来走，图中合画成一步。',
    },
    {
      title: 'Λ-[Ni(phen)₃]²⁺', ep: 1, pos: F[8], q, metals: { Ni: ni }, bonds: { 'Ni-W': 0, 'Ni-V': 0, 'Ni-N3a': 1, 'Ni-N3b': 1 }, lp: { w: 1, v: 1, na: 0, nb: 0 },
      text: '得到镜像。一半的机会得到 Λ，一半回到 Δ，最后是外消旋混合物。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.2, type: 'R', label: 'Δ' }, { id: 'TS1', x: 0.14, E: 0.72, type: 'TS', label: '一端松开‡' }, { id: 'I1', x: 0.26, E: 0.64, type: 'I', label: '单齿' }, { id: 'TS2', x: 0.38, E: 0.9, type: 'TS', label: '离开‡' },
      { id: 'I2', x: 0.5, E: 0.44, type: 'I', label: '顺式二水' }, { id: 'TS3', x: 0.62, E: 0.66, type: 'TS', label: '换位‡' }, { id: 'I3', x: 0.74, E: 0.52, type: 'I', label: '反式二水' }, { id: 'TS4', x: 0.87, E: 0.9, type: 'TS', label: '重新配位‡' }, { id: 'P', x: 1, E: 0.2, type: 'P', label: 'Λ' },
    ],
  },
  factors: [
    {
      id: 'm', label: '金属',
      options: [
        { label: 'Ni²⁺', text: '实验测得外消旋化的速率与配体离开的速率相同，说明每外消旋化一次，都要先放走一个配体。' },
        { label: 'Fe²⁺', dE: { TS1: 0.1, TS2: 0.12 }, text: '低自旋 d⁶，e_g 是空的，Fe–N 键较牢。[Fe(phen)₃]²⁺ 的外消旋化比配体离开快，说明它主要走不断键的扭转途径。图中抬高的能垒只针对解离这条路。' },
      ],
    },
    {
      id: 'free', label: '加入过量的游离 phen',
      options: [
        { label: '不加', text: '一部分 [Ni(phen)₂(H₂O)₂]²⁺ 留在溶液里。' },
        { label: '过量', dE: { I2: 0.1, I3: 0.1, TS3: 0.1 }, text: '放走的配体很快被补上，溶液里几乎只有三螯合物。外消旋化的速率基本不变，因为决速步是配体离开，与游离 phen 的浓度无关。' },
      ],
    },
    {
      id: 'way', label: '外消旋化的途径',
      options: [
        { label: '解离', text: '先断键再接上，适合金属–配体键较弱、换配体较快的金属。' },
        { label: '扭转', jump: 'trigonal-twist', text: '不断键，八面体经过三棱柱变成镜像。适合咬合角小、没有配体场偏好的配合物。' },
      ],
    },
  ],
  caveats: [
    '“速率相同，所以是解离机理”的结论来自所引论文，只读到题录和检索摘要，没有读全文（待核实）；Fe²⁺ 的比较也是如此。',
    '二水合物怎样失去手性（经过反式二水合物、五配位中间体，还是别的途径）没有对照文献，图中取最容易看懂的一种（待核实）。',
    '水参与断键的程度没有表示；重新配位实际上分几步进行。',
    '键长取典型值，d 轨道能级、轨道和能量图为定性示意。',
  ],
};
export default rx;
