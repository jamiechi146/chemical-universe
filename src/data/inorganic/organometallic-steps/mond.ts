import type { AtomDef, BondDef, LpDef, MetalState, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, coneDir, vadd, vfrom, vlen, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { d4, type Pos } from '../helpers.ts';

/*
 * Ni (surface) + 4 CO ⇌ Ni(CO)4. The surface is one (111) layer of 12 atoms in the xz plane; one extra Ni (id Ni) sits in the
 * threefold hollow at the origin, takes up CO step by step and leaves as Ni(CO)4.
 *   default: formation.   variant 'decomp': Ni(CO)4 loses CO in the gas, Ni(CO)3 lands on the metal and loses the other three.
 * Ni–Ni lines are nearest-neighbour contacts of the metal, not two-electron bonds; no electron count is given for surface atoms.
 * Lengths (Å): Ni–Ni 2.49, Ni–C 1.78 (surface) and 1.84 (Ni(CO)4), C–O 1.15.
 */
const A = 2.49;
const LAYER = -A * Math.sqrt(2 / 3);
const O: Vec3 = [0, 0, 0];
const X: Vec3 = [1, 0, 0];
const MX: Vec3 = [-1, 0, 0];
const Y: Vec3 = [0, 1, 0];
/** lattice points of the layer, nearest to the hollow first */
const LAT: Vec3[] = [];
for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) LAT.push([A * (i + j / 2), LAYER, A / Math.sqrt(3) + (A * Math.sqrt(3) * j) / 2]);
const BASE = LAT.filter((p) => Math.hypot(p[0], p[2]) < 3.85).sort((a, b) => Math.hypot(a[0], a[2]) - Math.hypot(b[0], b[2]));
const SURF: Pos = Object.fromEntries(BASE.map((p, i) => [`S${i + 1}`, p]));
const SID = Object.keys(SURF);

type CO = { d: Vec3; r: number } | { at: Vec3 };
/** Ni at n; each CO either along d at distance r, or free with its carbon at `at` and the oxygen pointing away from Ni */
function f(n: Vec3, ...co: CO[]): Pos {
  const p: Pos = { Ni: n, ...SURF };
  co.forEach((c, i) => {
    const C = 'at' in c ? c.at : vfrom(n, c.d, c.r);
    p[`C${i + 1}`] = C;
    p[`O${i + 1}`] = vfrom(C, 'at' in c ? vsub(C, n) : c.d, 1.15);
  });
  return p;
}
const xy = (t: number): Vec3 => [Math.cos(t * D2R), Math.sin(t * D2R), 0];
/** three CO around the axis u at angle th: CO1 on the left, CO2 at the back right, CO3 at the front right */
const three = (u: Vec3, th: number, r: number): CO[] => [0, 240, 120].map((az) => ({ d: coneDir(u, MX, th, az), r }));
const G1: CO = { at: [0, 4.3, 0] };
const G2: CO = { at: [4.4, 2.7, -1.6] };
const G3: CO = { at: [3.4, 4.6, 2.4] };
const G4: CO = { at: [5.7, 1.0, 0.4] };
const tilt = (t: number): Vec3 => xy(90 + t);
const F0 = f(O, G1, G2, G3, G4);
const F1 = f(O, { d: Y, r: 2.6 }, G2, G3, G4);
const F2 = f(O, { d: Y, r: 1.76 }, G2, G3, G4);
const F3 = f(O, { d: xy(118), r: 1.78 }, { d: vnorm([0.8, 0.6, -0.2]), r: 2.6 }, G3, G4);
const F4 = f(O, { d: xy(143), r: 1.8 }, { d: xy(37), r: 1.8 }, G3, G4);
const F5 = f([0, 0.1, 0], { d: xy(148), r: 1.81 }, { d: coneDir(Y, MX, 60, 222), r: 1.81 }, { d: coneDir(Y, MX, 56, 126), r: 2.65 }, G4);
const F6 = f([0, 0.25, 0], ...three(Y, 66, 1.82), G4);
const F7 = f([-0.3, 1.25, 0], ...three(tilt(16), 69, 1.83), { d: xy(-6), r: 2.6 });
const F8 = f([-0.4, 3.7, 0], ...three(tilt(37), 70.53, 1.84), { d: xy(-53), r: 1.84 });
// decomposition
const D1 = f([-0.4, 3.7, 0], ...three(tilt(37), 79, 1.83), { d: xy(-53), r: 2.7 });
const D2 = f([-0.3, 3.9, 0], ...three(tilt(12), 90, 1.82), G4);
const D3 = f([0, 1.3, 0], ...three(Y, 78, 1.82), G4);

const near = (p: Vec3, q: Vec3) => vlen(vsub(p, q)) < A * 1.05;
const N4 = [1, 2, 3, 4];
const atoms: AtomDef[] = [{ id: 'Ni', el: 'Ni' }, ...N4.flatMap((k) => [{ id: `C${k}`, el: 'C' }, { id: `O${k}`, el: 'O' }]), ...SID.map((id) => ({ id, el: 'Ni', lab: '' }))];
const bonds: BondDef[] = [
  ...N4.map((k) => ({ a: 'Ni', b: `C${k}`, o: 0, dative: `C${k}` })), ...N4.map((k) => ({ a: `C${k}`, b: `O${k}`, o: 3 })),
  ...['S1', 'S2', 'S3'].map((s) => ({ a: 'Ni', b: s, o: 1 })),
  ...SID.flatMap((a, i) => SID.slice(i + 1).filter((b) => near(SURF[a], SURF[b])).map((b) => ({ a, b, o: 1 }))),
];
const lps: LpDef[] = [...N4.map((k) => ({ id: `c${k}`, atom: `C${k}`, toward: 'Ni' })), ...N4.map((k) => ({ id: `o${k}`, atom: `O${k}`, away: `C${k}` }))];
const q = Object.fromEntries(N4.flatMap((k) => [[`C${k}`, '−'], [`O${k}`, '+']]));
const surf = (o: number) => ({ 'Ni-S1': o, 'Ni-S2': o, 'Ni-S3': o });
const ni4: MetalState = { ox: 0, d: 10, ve: 18, unpaired: 0 };
const ni3: MetalState = { ox: 0, d: 10, ve: 16, unpaired: 0, why: '少一个 CO，还空着一个配位位置' };
const DON = 'C 上的孤对电子（CO 的 HOMO）与 Ni 朝外的空轨道同相重叠，电子由 CO 流向 Ni。';

const decomp: Partial<ReactionBody> = {
  equation: 'Ni(CO)₄ → Ni（沉积在金属表面）+ 4CO（约 230 °C）',
  bonds: bonds.map((b) => (b.a === 'Ni' ? { ...b, o: b.dative ? 1 : 0 } : b)),
  lps: lps.map((l) => (l.id[0] === 'c' ? { ...l, on: 0 } : l)),
  keyframes: [
    { title: '羰基镍蒸气来到热的镍表面', ep: 0, pos: F8, q, metals: { Ni: ni4 }, arrows: ['l4'], text: 'Ni(CO)₄ 是四面体分子，18 电子。把它的蒸气通到约 230 °C 的镍粒上，它就分解。' },
    { title: '过渡态 1：第一个 CO 离开（决速步）', ts: true, ep: 0.12, pos: D1, q, arrows: ['l4'], bonds: { 'Ni-C4': 0.5 }, lp: { c4: 0.5 }, text: 'CO 带着孤对电子离开。这一步不需要表面参加，与 Ni(CO)₄ 的取代反应的第一步相同。' },
    { title: 'Ni(CO)₃ 与 CO', ep: 0.26, pos: D2, q, metals: { Ni: ni3 }, bonds: { 'Ni-C4': 0 }, lp: { c4: 1 }, text: 'Ni(CO)₃ 是平面三角形，只有 16 电子，容易与别的原子结合。' },
    { title: '过渡态 2：Ni(CO)₃ 落到表面上', ts: true, ep: 0.36, pos: D3, q, bonds: surf(0.5), text: 'Ni 靠近表面的三个 Ni，开始形成金属键。' },
    { title: '表面上的 Ni(CO)₃', ep: 0.46, pos: F6, q, bonds: surf(1), arrows: ['l3'], text: '落点常在台阶和空位处。Ni 与下面三个 Ni 相连，还带着三个 CO。' },
    { title: '过渡态 3：失去一个 CO', ts: true, ep: 0.56, pos: F5, q, arrows: ['l3'], bonds: { 'Ni-C3': 0.5 }, lp: { c3: 0.5 }, text: '温度高，CO 容易脱附，熵的作用占上风。' },
    { title: '表面上的 Ni(CO)₂', ep: 0.65, pos: F4, q, bonds: { 'Ni-C3': 0 }, lp: { c3: 1 }, arrows: ['l2'], text: '还剩两个 CO。' },
    { title: '过渡态 4：再失去一个 CO', ts: true, ep: 0.74, pos: F3, q, arrows: ['l2'], bonds: { 'Ni-C2': 0.5 }, lp: { c2: 0.5 }, text: '第二个 CO 脱附。' },
    { title: '表面上的 Ni–CO', ep: 0.83, pos: F2, q, bonds: { 'Ni-C2': 0 }, lp: { c2: 1 }, arrows: ['l1'], orbs: ['back'], text: '最后一个 CO 立在 Ni 上。', orb: 'Ni 的满 d 轨道把电子反馈给 CO 的 π*，使 Ni–C 键变强。温度足够高时，这一点稳定作用留不住 CO。' },
    { title: '过渡态 5：最后一个 CO 脱附', ts: true, ep: 0.92, pos: F1, q, arrows: ['l1'], bonds: { 'Ni-C1': 0.5 }, lp: { c1: 0.5 }, text: 'CO 带着孤对电子离开。' },
    { title: '镍沉积下来，CO 循环使用', ep: 1, pos: F0, q, bonds: { 'Ni-C1': 0 }, lp: { c1: 1 }, text: '这个 Ni 成了金属的一部分，得到很纯的镍。放出的四个 CO 送回第一步再用。' },
  ],
  profile: {
    points: [
      { id: 'car', x: 0, E: 0.55, type: 'R', label: 'Ni(CO)₄' }, { id: 'tg', x: 0.12, E: 0.94, type: 'TS', label: '失去 CO‡' }, { id: 'g3', x: 0.26, E: 0.74, type: 'I', label: 'Ni(CO)₃' }, { id: 't4', x: 0.36, E: 0.79, type: 'TS', label: '落到表面‡' },
      { id: 'a3', x: 0.46, E: 0.52, type: 'I', label: '吸附的 Ni(CO)₃' }, { id: 't3', x: 0.56, E: 0.64, type: 'TS', label: '−CO‡' }, { id: 'a2', x: 0.65, E: 0.42, type: 'I', label: 'Ni(CO)₂' }, { id: 't2', x: 0.74, E: 0.55, type: 'TS', label: '−CO‡' },
      { id: 'a1', x: 0.83, E: 0.34, type: 'I', label: 'Ni–CO' }, { id: 't1', x: 0.92, E: 0.5, type: 'TS', label: '−CO‡' }, { id: 'surf', x: 1, E: 0.16, type: 'P', label: 'Ni + 4CO' },
    ],
  },
};

const mid = (a: string): [string, string] => ['Ni', a];
const rx: Reaction = {
  id: 'mond',
  module: 'organometallic-steps',
  equation: 'Ni（表面）+ 4CO ⇌ Ni(CO)₄（约 50 °C 生成，约 230 °C 分解）',
  netCharge: 0,
  view: { target: [0.6, 1.3, 0], dir: [-0.25, 0.3, 1], dist: 15.5 },
  atoms, bonds, lps,
  spectators: SID,
  simplified: '金属表面只画出一层 12 个 Ni，再加一个露在外面的 Ni；没有画出下面的各层和其他吸附的 CO。',
  orbitals: [
    { id: 'don', lobes: [{ at: 'C1', toward: 'Ni', len: 1.3, w: 0.85, ph: 1 }, { at: 'Ni', toward: 'C1', len: 1.35, w: 0.95, ph: 1 }] },
    {
      id: 'back', nodes: [{ between: ['C1', 'O1'], r: 0.6 }],
      lobes: [
        ...d4('Ni', vnorm(vadd(X, Y)), vnorm(vadd(MX, Y)), 1, 1.25, 0.65),
        { at: 'C1', dir: X, len: 1.0, w: 0.7, ph: 1 }, { at: 'C1', dir: MX, len: 1.0, w: 0.7, ph: -1 }, { at: 'O1', dir: X, len: 0.72, w: 0.52, ph: -1 }, { at: 'O1', dir: MX, len: 0.72, w: 0.52, ph: 1 },
      ],
    },
    { id: 'don4', lobes: [{ at: 'C4', toward: 'Ni', len: 1.3, w: 0.85, ph: 1 }, { at: 'Ni', toward: 'C4', len: 1.35, w: 0.95, ph: 1 }] },
  ],
  arrows: [
    ...N4.map((k) => ({ id: `a${k}`, from: { lp: `c${k}` }, to: { atom: 'Ni' }, side: (k === 1 ? MX : k === 4 ? vmul(Y, -1) : Y) as Vec3 })),
    ...N4.map((k) => ({ id: `l${k}`, from: { bond: mid(`C${k}`) }, to: { atom: `C${k}` }, side: (k === 1 ? X : k === 4 ? [0.8, 0.6, 0] : Y) as Vec3 })),
  ],
  keyframes: [
    {
      title: '起点：镍表面与 CO', ep: 0, pos: F0, q, arrows: ['a1'], orbs: ['don'],
      text: '粗镍粉与约 50 °C 的 CO 接触。下面淡色的一层是金属表面，上面多出来的一个 Ni 只与三个 Ni 相连，配位最不饱和，最容易被 CO 带走。Ni 原子之间的连线表示相邻，不是双电子键。',
      orb: DON,
    },
    { title: '过渡态 1：第一个 CO 靠近', ts: true, ep: 0.12, pos: F1, q, arrows: ['a1'], orbs: ['don'], bonds: { 'Ni-C1': 0.5 }, lp: { c1: 0.5 }, text: '吸附几乎没有能垒，碳端朝向 Ni。', orb: DON },
    {
      title: '吸附的 CO', ep: 0.24, pos: F2, q, bonds: { 'Ni-C1': 1 }, lp: { c1: 0 }, arrows: ['a2'], orbs: ['back'],
      text: 'CO 立在 Ni 上。电子有两个流向：CO 给 Ni，Ni 再反馈给 CO。',
      orb: '图中是反馈：Ni 的满 d 轨道与 CO 的 π* 同相重叠。π* 中 C 与 O 之间有节面，所以反馈使 Ni–C 键变强，C–O 键变弱。',
    },
    { title: '过渡态 2：第二个 CO 靠近', ts: true, ep: 0.36, pos: F3, q, arrows: ['a2'], bonds: { 'Ni-C2': 0.5 }, lp: { c2: 0.5 }, text: '第一个 CO 向旁边倒，让出位置。' },
    { title: '表面上的 Ni(CO)₂', ep: 0.48, pos: F4, q, bonds: { 'Ni-C2': 1 }, lp: { c2: 0 }, arrows: ['a3'], text: '同一个 Ni 上有了两个 CO。每多一个 CO，这个 Ni 与金属之间的结合就弱一些。' },
    { title: '过渡态 3：第三个 CO 靠近', ts: true, ep: 0.6, pos: F5, q, arrows: ['a3'], bonds: { 'Ni-C3': 0.5 }, lp: { c3: 0.5 }, text: '三个 CO 开始排成伞形。' },
    { title: '表面上的 Ni(CO)₃', ep: 0.72, pos: F6, q, bonds: { 'Ni-C3': 1 }, lp: { c3: 0 }, arrows: ['a4'], orbs: ['don4'], text: '这个 Ni 只剩底下的三个 Ni–Ni 接触把它留在表面上。', orb: '第四个 CO 从侧面给出孤对电子，逐步顶替 Ni 与金属之间的结合。' },
    { title: '过渡态 4：第四个 CO 进入，Ni 离开表面', ts: true, ep: 0.86, pos: F7, q, arrows: ['a4'], orbs: ['don4'], bonds: { 'Ni-C4': 0.5, ...surf(0.5) }, lp: { c4: 0.5 }, text: 'Ni 被抬起，Ni–Ni 接触断开。金属键的电子是许多原子共有的，不能用一个弯箭头表示，所以这里只画 CO 的电子对。', orb: 'Ni–C 键形成。' },
    { title: 'Ni(CO)₄ 进入气相', ep: 1, pos: F8, q, metals: { Ni: ni4 }, bonds: { 'Ni-C4': 1, ...surf(0) }, lp: { c4: 0 }, text: 'Ni(CO)₄ 是四面体分子：Ni(0) 是 d¹⁰，加上四对电子共 18 电子。分子之间的作用弱，所以它易挥发，可以与固体杂质分开。它剧毒。' },
  ],
  profile: {
    points: [
      { id: 'surf', x: 0, E: 0.6, type: 'R', label: 'Ni + 4CO' }, { id: 't1', x: 0.12, E: 0.66, type: 'TS', label: '吸附‡' }, { id: 'a1', x: 0.24, E: 0.42, type: 'I', label: 'Ni–CO' }, { id: 't2', x: 0.36, E: 0.54, type: 'TS', label: '+CO‡' }, { id: 'a2', x: 0.48, E: 0.42, type: 'I', label: 'Ni(CO)₂' },
      { id: 't3', x: 0.6, E: 0.62, type: 'TS', label: '+CO‡' }, { id: 'a3', x: 0.72, E: 0.46, type: 'I', label: '吸附的 Ni(CO)₃' }, { id: 't4', x: 0.86, E: 0.8, type: 'TS', label: '离开表面‡' }, { id: 'car', x: 1, E: 0.28, type: 'P', label: 'Ni(CO)₄' },
    ],
  },
  variantFactor: 'T',
  variants: { decomp },
  factors: [
    {
      id: 'T', label: '温度决定方向',
      options: [
        { label: '约 50 °C：生成', text: '形成四根 Ni–C 键放热，但四个气体分子变成一个，熵大幅减少。温度低时，放热占上风，平衡偏向 Ni(CO)₄。' },
        { label: '约 230 °C：分解', variant: 'decomp', text: '温度高时，熵占上风，Ni(CO)₄ 分解成 Ni 和四个 CO。先低温生成、再高温分解，杂质留在原地，得到的镍很纯。' },
      ],
    },
    {
      id: 'p', label: 'CO 的压力',
      options: [
        { label: '约 1 atm', text: '在常压下反应就能进行。' },
        { label: '加压', dE: { surf: 0.16, t1: 0.14, a1: 0.12, t2: 0.1, a2: 0.08, t3: 0.06, a3: 0.04 }, text: '四个气体分子变成一个，加压使平衡偏向 Ni(CO)₄，也抑制它的分解。图中相当于把含有游离 CO 的各个状态抬高。' },
      ],
    },
    {
      id: 'm', label: '金属的种类',
      options: [
        { label: 'Ni', text: '条件温和就能生成 Ni(CO)₄，所以能把镍从混合金属里挑出来。' },
        { label: 'Fe', dE: { t4: 0.14, car: 0.16 }, text: '教材给出的条件是约 200 °C、200 atm，才由金属铁得到 Fe(CO)₅。在提取镍的条件下，铁大多留在固体里。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：表面步骤没有定论。图中的 CO 逐个加到同一个 Ni 上，另一种看法认为表面先有 Ni(CO)₂ 或 Ni(CO)₃ 这样的单元，再与气相或相邻的 CO 反应；哪一步最慢也随条件而变（待核实）。',
    '表面原子共用金属的电子，18 电子规则对它没有意义，所以只给气相的 Ni(CO)₄ 和 Ni(CO)₃ 标出电子数。',
    '分解时，气相先失去一个 CO 的说法与 Ni(CO)₄ 的取代动力学一致；在热的表面上也可能直接解离吸附（待核实）。',
    '50 °C 与 230 °C 是工业上的通常说法，没有在所列教材中找到原文（待核实）。',
    '配位的 CO 中，C 标“−”、O 标“+”是 Lewis 结构的形式电荷。能量图按自由能的相对高低示意，CO 吸附的“过渡态”实际上几乎没有能垒。轨道为定性示意。',
  ],
};
export default rx;
