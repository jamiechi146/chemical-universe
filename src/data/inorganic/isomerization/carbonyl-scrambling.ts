import type { AtomDef, BondDef, Keyframe, LinkDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, basis, vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * trans-[Cp2Fe2(CO)4]: both bridges open together, giving [Cp(CO)2Fe–Fe(CO)2Cp]; the other two CO then form the new bridges.
 * The molecule keeps its centre of symmetry: everything on Fe2 is the inverse of what is on Fe1.
 * Fe1 carries M1 (bridge first) and A (terminal first); Fe2 carries M2 and B.
 * Electron count (ionic): Fe(I) d7; Cp− three pairs; terminal CO one pair; the two bridging CO together one pair per Fe; Fe–Fe one electron = 18.
 * The Fe–Fe bond and the two η5 rings are `links`; the Fe–Fe bond pairs the odd d electron of each Fe.
 * Bookkeeping: each bridging CO shares its pair between the two Fe. The pair is written on the bond of order 0.6,
 * the other bond has order 0.5, so that each Fe gets one pair in total. The difference has no physical meaning.
 * Typical lengths (Å): Fe–Fe 2.53 (bridged), Fe–C 1.92 (bridge), 1.75 (terminal), Fe–Cp centroid 1.75.
 */
const R5 = 1.205;
interface CO { th: number; az: number; r: number; w: number }
/** direction at angle th from Fe1 → Fe2, azimuth az from +y towards +z */
const dir = (th: number, az: number): Vec3 => [Math.cos(th * D2R), Math.sin(th * D2R) * Math.cos(az * D2R), Math.sin(th * D2R) * Math.sin(az * D2R)];
function frame(d: number, m: CO, a: CO, cpTh: number): Pos {
  const Fe: Vec3 = [-d / 2, 0, 0];
  const o: Pos = { Fe1: Fe };
  const put = (k: string, c: CO) => {
    const u = dir(c.th, c.az);
    const C = vfrom(Fe, u, c.r);
    o[`C${k}`] = C;
    o[`O${k}`] = vfrom(C, vadd(vmul(u, 1 - c.w), vmul(vnorm(C), c.w)), 1.16 + 0.02 * c.w); // w = 1: C–O points away from the middle of Fe–Fe
  };
  put('M1', m);
  put('A', a);
  const [u, p, q] = basis(dir(cpTh, 180), [0, 0, 1]);
  const c = vfrom(Fe, u, 1.75);
  for (let k = 0; k < 5; k++) {
    const e = vadd(vmul(p, Math.cos((72 * k + 36) * D2R)), vmul(q, Math.sin((72 * k + 36) * D2R)));
    o[`P${k + 1}`] = vfrom(c, e, R5);
    o[`Q${k + 1}`] = vfrom(c, e, R5 + 1.08);
  }
  const TWIN: Record<string, string> = { Fe1: 'Fe2', CM1: 'CM2', OM1: 'OM2', CA: 'CB', OA: 'OB' };
  for (const k of Object.keys(o)) o[TWIN[k] ?? k.replace('P', 'R').replace('Q', 'S')] = vmul(o[k], -1);
  return o;
}
const BR = (az: number): CO => ({ th: 48.8, az, r: 1.92, w: 1 });
const TT: CO = { th: 98, az: 0, r: 1.75, w: 0 };
const F: Pos[] = [
  frame(2.53, BR(90), TT, 136),
  frame(2.64, { th: 70, az: 72, r: 1.82, w: 0.4 }, { th: 95, az: -25, r: 1.75, w: 0 }, 126),
  frame(2.78, { th: 91, az: 47, r: 1.75, w: 0 }, { th: 91, az: -47, r: 1.75, w: 0 }, 118),
  frame(2.64, { th: 95, az: 25, r: 1.75, w: 0 }, { th: 70, az: -72, r: 1.82, w: 0.4 }, 126),
  frame(2.53, TT, BR(-90), 136),
];

const N5 = [1, 2, 3, 4, 5];
const nx = (k: number) => (k % 5) + 1;
const COS = ['M1', 'A', 'M2', 'B'];
const atoms: AtomDef[] = [
  { id: 'Fe1', el: 'Fe' }, { id: 'Fe2', el: 'Fe' }, ...COS.flatMap((k) => [{ id: `C${k}`, el: 'C' }, { id: `O${k}`, el: 'O' }]),
  ...['P', 'R'].flatMap((p) => N5.map((k) => ({ id: p + k, el: 'C', lab: '' }))), ...['Q', 'S'].flatMap((p) => N5.map((k) => ({ id: p + k, el: 'H', lab: '' }))),
];
const ringBonds = (p: string, h: string, c: string): BondDef[] => [
  ...N5.map((k) => ({ a: p + k, b: p + nx(k), o: 1.5, ref: c })), ...N5.map((k) => ({ a: p + k, b: h + k, o: 1 })),
];
const dat = (m: string, k: string, o: number): BondDef => ({ a: m, b: `C${k}`, o, dative: `C${k}` });
const bonds: BondDef[] = [
  dat('Fe1', 'M1', 0.6), dat('Fe2', 'M1', 0.5), dat('Fe2', 'M2', 0.6), dat('Fe1', 'M2', 0.5), dat('Fe1', 'A', 1), dat('Fe2', 'A', 0), dat('Fe2', 'B', 1), dat('Fe1', 'B', 0),
  { a: 'CM1', b: 'OM1', o: 2 }, { a: 'CM2', b: 'OM2', o: 2 }, { a: 'CA', b: 'OA', o: 3 }, { a: 'CB', b: 'OB', o: 3 },
  ...ringBonds('P', 'Q', '@cp1'), ...ringBonds('R', 'S', '@cp2'),
];
const links: LinkDef[] = [
  { id: 'ff', kind: 'mm', metal: 'Fe1', atoms: ['Fe2'], pairs: 1 },
  { id: 'c1', kind: 'eta', metal: 'Fe1', atoms: N5.map((k) => `P${k}`), pairs: 3 }, { id: 'c2', kind: 'eta', metal: 'Fe2', atoms: N5.map((k) => `R${k}`), pairs: 3 },
];
const fe1: MetalState = { ox: 1, d: 7, ve: 18, unpaired: 0 };
const metals = { Fe1: fe1, Fe2: fe1 };
const base = { Fe1: '+', Fe2: '+', '@cp1': '−', '@cp2': '−' };
const term = (...k: string[]) => ({ ...base, ...Object.fromEntries(k.flatMap((x) => [[`C${x}`, '−'], [`O${x}`, '+']])) });

/** π* of a bridging CO (in the Fe–C–Fe plane) with one d lobe of each Fe */
const bridge = (id: string, k: string) => ({
  id,
  lobes: [
    { at: 'Fe1', toward: `C${k}`, len: 1.05, w: 0.7, ph: 1 as const }, { at: 'Fe2', toward: `C${k}`, len: 1.05, w: 0.7, ph: -1 as const },
    { at: `C${k}`, dir: [-1, 0, 0] as Vec3, len: 1.0, w: 0.7, ph: 1 as const }, { at: `C${k}`, dir: [1, 0, 0] as Vec3, len: 1.0, w: 0.7, ph: -1 as const },
    { at: `O${k}`, dir: [-1, 0, 0] as Vec3, len: 0.75, w: 0.55, ph: -1 as const }, { at: `O${k}`, dir: [1, 0, 0] as Vec3, len: 0.75, w: 0.55, ph: 1 as const },
  ],
});
const keyframes: Keyframe[] = [
  {
    title: '起点：两个桥羰基，两个端羰基', ep: 0, pos: F[0], q: term('A', 'B'), metals, arrows: ['o1', 'o2'], orbs: ['b1'],
    text: '反式的 [Cp₂Fe₂(CO)₄]，两个 Cp 在 Fe–Fe 的两侧。前后两个 CO 同时连着两个 Fe，叫桥羰基；上下两个各连一个 Fe，叫端羰基。',
    orb: '桥羰基的 π* 在两个 Fe 之间的平面里，左右两个瓣相位相反，正好与两个 Fe 的 d 轨道同时同相重叠。它接受两个金属的反馈，所以 C–O 键比端羰基的更弱。',
  },
  {
    title: '过渡态 1：两个桥同时打开', ts: true, ep: 0.25, pos: F[1], q: base, arrows: ['o1', 'o2'],
    bonds: { 'Fe1-CM1': 0.8, 'Fe2-CM1': 0.25, 'Fe2-CM2': 0.8, 'Fe1-CM2': 0.25, 'CM1-OM1': 2.5, 'CM2-OM2': 2.5 }, lp: { m1: 0.5, m2: 0.5 },
    text: '一个桥羰基归左边的 Fe，另一个归右边的 Fe。两个桥要一起打开，这样每个 Fe 失去一份、又得到一份，电子数不变，始终是 18：Fe(I) 的 7 个 d 电子，加上 Cp⁻ 的 6 个、CO 的 4 个、Fe–Fe 键的 1 个。',
  },
  {
    title: '中间体：没有桥，只有 Fe–Fe 键', ep: 0.5, pos: F[2], q: term('M1', 'M2', 'A', 'B'), metals, arrows: ['c1', 'c2'],
    bonds: { 'Fe1-CM1': 1, 'Fe2-CM1': 0, 'Fe2-CM2': 1, 'Fe1-CM2': 0, 'CM1-OM1': 3, 'CM2-OM2': 3 }, lp: { m1: 0, m2: 0 },
    text: '四个 CO 都成了端羰基，每个 Fe 上有两个，它们已经完全等同，分不出谁原来是桥。两个 Fe 只靠 Fe–Fe 键连着。',
  },
  {
    title: '过渡态 2：另一对 CO 搭桥', ts: true, ep: 0.75, pos: F[3], q: base, arrows: ['c1', 'c2'],
    bonds: { 'Fe1-CA': 0.8, 'Fe2-CA': 0.25, 'Fe2-CB': 0.8, 'Fe1-CB': 0.25, 'CA-OA': 2.5, 'CB-OB': 2.5 }, lp: { a1: 0.5, b1: 0.5 },
    text: '原来的端羰基倒向另一个 Fe。反式异构体不需要绕 Fe–Fe 键转动，另一对 CO 就已经在合适的位置上。',
  },
  {
    title: '终点：桥与端互换', ep: 1, pos: F[4], q: term('M1', 'M2'), metals, orbs: ['b2'],
    bonds: { 'Fe1-CA': 0.6, 'Fe2-CA': 0.5, 'Fe2-CB': 0.6, 'Fe1-CB': 0.5, 'CA-OA': 2, 'CB-OB': 2 }, lp: { a1: 1, b1: 1 },
    text: '分子与开始时一样，但原来的桥羰基变成了端羰基，端羰基变成了桥羰基。反复进行，四个 CO 在 NMR 上就成了同一种。',
    orb: '新的桥羰基同样用 π* 接受两个 Fe 的反馈。',
  },
];

const rx: Reaction = {
  id: 'carbonyl-scrambling',
  module: 'isomerization',
  equation: 'trans-[Cp₂Fe₂(μ-CO)₂(CO)₂] ⇌ [Cp(CO)₂Fe–Fe(CO)₂Cp] ⇌ trans-[Cp₂Fe₂(μ-CO)₂(CO)₂]（桥、端 CO 互换）',
  netCharge: 0,
  view: { target: [0, 0, 0], dir: [0.5, 0.5, 0.7], dist: 13 },
  atoms,
  bonds,
  links,
  centers: { cp1: N5.map((k) => `P${k}`), cp2: N5.map((k) => `R${k}`), mu: COS.map((k) => `C${k}`) },
  lps: [
    ...COS.map((k) => ({ id: `t${k}`, atom: `O${k}`, away: `C${k}`, ang: 40, az: 0, hint: [1, 0, 0] as Vec3 })),
    { id: 'm1', atom: 'OM1', away: 'CM1', ang: 40, az: 180, hint: [1, 0, 0] }, { id: 'm2', atom: 'OM2', away: 'CM2', ang: 40, az: 180, hint: [1, 0, 0] },
    { id: 'a1', atom: 'OA', away: 'CA', ang: 40, az: 180, hint: [1, 0, 0], on: 0 }, { id: 'b1', atom: 'OB', away: 'CB', ang: 40, az: 180, hint: [1, 0, 0], on: 0 },
  ],
  spectators: ['P', 'Q', 'R', 'S'].flatMap((p) => N5.map((k) => p + k)),
  orbitals: [bridge('b1', 'M1'), bridge('b2', 'B')],
  arrows: [
    { id: 'o1', from: { bond: ['Fe2', 'CM1'] }, to: { bond: ['Fe1', 'CM1'] }, side: [0, 0, 1] }, { id: 'o2', from: { bond: ['Fe1', 'CM2'] }, to: { bond: ['Fe2', 'CM2'] }, side: [0, 0, -1] },
    { id: 'c1', from: { bond: ['Fe1', 'CA'] }, to: { atom: 'Fe2' }, side: [0, 1, 0] }, { id: 'c2', from: { bond: ['Fe2', 'CB'] }, to: { atom: 'Fe1' }, side: [0, -1, 0] },
  ],
  keyframes,
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.26, type: 'R', label: '桥连' }, { id: 'TS1', x: 0.25, E: 0.7, type: 'TS', label: '开桥‡' }, { id: 'I', x: 0.5, E: 0.58, type: 'I', label: '无桥' },
      { id: 'TS2', x: 0.75, E: 0.7, type: 'TS', label: '成桥‡' }, { id: 'P', x: 1, E: 0.26, type: 'P', label: '桥连' },
    ],
  },
  factors: [
    {
      id: 'iso', label: '顺式还是反式',
      options: [
        { label: '反式', text: '打开桥以后，不用转动就能换另一对 CO 搭桥，所以交换很快。' },
        { label: '顺式', dE: { TS1: 0.12, TS2: 0.12 }, text: '两个 Cp 在同一侧。打开桥以后，要先绕 Fe–Fe 键转动，才能轮到另一对 CO 搭桥，所以较慢。转动还会使顺式与反式互相转变，桥–端交换和顺反异构化因此同时发生。' },
      ],
    },
    {
      id: 't', label: '温度与 NMR',
      options: [
        { label: '室温', text: '顺式、反式互变很快，Cp 只出一个平均的信号。' },
        { label: '低于约 −50 °C', text: '互变变慢，顺式和反式的 Cp 各出一个信号。能量图不随温度改变，变的是翻过能垒的快慢。' },
      ],
    },
    {
      id: 'm', label: '金属',
      options: [
        { label: 'Fe', text: '桥连的形式比无桥的稳定，无桥的只是短暂的中间体。' },
        { label: 'Ru', dE: { I: -0.26, TS1: -0.1, TS2: -0.1 }, text: 'Ru 的原子大，Ru–Ru 键长而强，CO 搭桥的好处变小，溶液中无桥的形式已经占有明显的比例。' },
      ],
    },
  ],
  caveats: [
    'Fe–Fe 之间画一条单键（绿色），是按 18 电子规则数出来的写法。计算研究认为，桥连形式中两个 Fe 之间没有明显的直接成键，主要靠桥羰基结合（存在争议，待核实）。',
    '桥羰基与两个 Fe 之间的虚线，表示一对电子由三个原子共用，不是正在形成的键。Cp 与 Fe 之间的绿线表示 η⁵ 配位：粗线画到环的中心，细线连到五个碳，合起来是三对电子。',
    '端羰基的 C 标“−”、O 标“+”，是 Lewis 结构的形式电荷；Cp 的负电荷标在环的中心。',
    '两个桥是否严格同时打开、中间体和过渡态的几何，没有对照原始文献；顺式与反式快慢的比较、Ru 的情形也只读到论文题录（待核实）。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
