import type { AtomDef, BondDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, coneDir, vfrom } from '../../../engine/geom.ts';
import { d4, hal3, type Pos } from '../helpers.ts';

/*
 * trans-[IrCl(CO)(PR3)2] + H2 → cis,trans-[IrH2Cl(CO)(PR3)2], concerted. Ir at the origin; Cl (−x) and CO (+x) lie in the xy plane
 * with the incoming H2 (from +y, H–H parallel to x) and bend down; the two phosphines (drawn as PH3) stay on ±z.
 * One barrier only. The σ-bound H2 is shown as a point on the way up, not as an intermediate of the profile.
 * Lengths (Å): Ir–Cl 2.38–2.46, Ir–C 1.82–1.90, Ir–P 2.32, Ir–H 1.60, H–H 0.74 → 0.82 → 1.15 → broken.
 */
const O: Vec3 = [0, 0, 0];
const Y: Vec3 = [0, 1, 0];
const pol = (t: number, r: number): Vec3 => [r * Math.cos(t * D2R), r * Math.sin(t * D2R), 0];
/** y, hh: height of the H2 midpoint and H–H distance; b: how far Cl and CO bend down (degrees) */
function f(y: number, hh: number, b: number, rCl: number, rC: number): Pos {
  const o: Pos = { Ir: O, Ha: [-hh / 2, y, 0], Hb: [hh / 2, y, 0], Cl: pol(180 + b, rCl), C: pol(-b, rC), O: pol(-b, rC + 1.15) };
  ([['P1', 1], ['P2', -1]] as const).forEach(([p, s]) => {
    const P: Vec3 = [0, 0, 2.32 * s];
    o[p] = P;
    [30, 150, 270].forEach((az, i) => (o[p + 'abc'[i]] = vfrom(P, coneDir([0, 0, s], Y, 62, s * az), 1.42)));
  });
  return o;
}
const F = [f(4.2, 0.74, 0, 2.38, 1.82), f(1.88, 0.82, 22, 2.4, 1.84), f(1.56, 1.15, 32, 2.42, 1.86), f(1.131, 2.262, 45, 2.46, 1.9)];

const PH = ['P1', 'P2'].flatMap((p) => ['a', 'b', 'c'].map((s) => p + s));
const atoms: AtomDef[] = [
  { id: 'Ir', el: 'Ir' }, { id: 'Ha', el: 'H', lab: 'Hᵃ' }, { id: 'Hb', el: 'H', lab: 'Hᵇ' }, { id: 'Cl', el: 'Cl' }, { id: 'C', el: 'C' }, { id: 'O', el: 'O' }, { id: 'P1', el: 'P' }, { id: 'P2', el: 'P' }, ...PH.map((id) => ({ id, el: 'H', lab: '' })),
];
const bonds: BondDef[] = [
  { a: 'Ha', b: 'Hb', o: 1 }, { a: 'Ir', b: 'Ha', o: 0, dative: 'Ha' }, { a: 'Ir', b: 'Hb', o: 0, dative: 'Hb' },
  { a: 'Ir', b: 'Cl', o: 1, dative: 'Cl' }, { a: 'Ir', b: 'C', o: 1, dative: 'C' }, { a: 'C', b: 'O', o: 3 }, { a: 'Ir', b: 'P1', o: 1, dative: 'P1' }, { a: 'Ir', b: 'P2', o: 1, dative: 'P2' }, ...PH.map((h) => ({ a: h.slice(0, 2), b: h, o: 1 })),
];
const lps: LpDef[] = [{ id: 'd', atom: 'Ir', dir: [-1, 1, 0] }, ...hal3('Cl', 'Ir'), { id: 'o', atom: 'O', away: 'C' }];
const sp: MetalState = { ox: 1, d: 8, ve: 16, unpaired: 0, why: '平面四方形 d⁸：指向四个配体的 d 轨道能量很高，空着更稳定，所以是 16 电子' };
const q1 = { Ir: '+', Cl: '−', C: '−', O: '+' };

const rx: Reaction = {
  id: 'vaska-hydrogen',
  module: 'organometallic-steps',
  equation: 'trans-[IrCl(CO)(PPh₃)₂] + H₂ ⇌ [IrH₂Cl(CO)(PPh₃)₂]（两个 H 为顺式）',
  netCharge: 0,
  view: { target: [0, 0.5, 0], dir: [0.2, 0.35, 1], dist: 11.5 },
  atoms, bonds, lps,
  links: [{ id: 'h2', kind: 'sigma', metal: 'Ir', atoms: ['Ha', 'Hb'], pairs: 1, on: 0 }],
  spectators: ['P1', 'P2', ...PH],
  simplified: 'PPh₃ 的三个苯基都画成 H。',
  truncated: { P1: '三个苯基', P2: '三个苯基' },
  orbitals: [
    { id: 'give', lobes: [{ between: ['Ha', 'Hb'], w: 0.85, ph: 1 }, { at: 'Ir', dir: Y, len: 1.45, w: 0.95, ph: 1 }] },
    {
      id: 'back', nodes: [{ between: ['Ha', 'Hb'], r: 0.6 }],
      lobes: [...d4('Ir', [Math.SQRT1_2, Math.SQRT1_2, 0], [-Math.SQRT1_2, Math.SQRT1_2, 0], 1, 1.35, 0.72), { at: 'Hb', shape: 's', w: 0.8, ph: 1 }, { at: 'Ha', shape: 's', w: 0.8, ph: -1 }],
    },
  ],
  arrows: [
    { id: 'give', from: { bond: ['Ha', 'Hb'] }, to: { atom: 'Ir' }, side: [1, 0, 0] },
    { id: 'back', from: { lp: 'd' }, to: { atom: 'Ha' }, side: [-1, 0, 0] },
    { id: 'split', from: { bond: ['Ha', 'Hb'] }, to: { bond: ['Ir', 'Hb'] }, side: [1, 0.4, 0] },
  ],
  keyframes: [
    {
      title: '反应物：平面四方形的 Ir(I) 与 H₂', ep: 0, pos: F[0], q: q1, metals: { Ir: sp }, arrows: ['give'], orbs: ['give'],
      text: 'Vaska 配合物中，Cl 与 CO 互为反位，两个膦互为反位。Ir(I) 是 d⁸，16 电子，平面的上下两侧都空着，H₂ 从上方侧着靠近。',
      orb: 'H₂ 没有孤对电子，能给出的只有 H–H σ 键的电子对。它与 Ir 朝上的空轨道同相重叠。',
    },
    {
      title: '侧向结合：H₂ 还没有断开', ep: 0.32, pos: F[1], q: q1, metals: { Ir: { ox: 1, d: 8, ve: 18, unpaired: 0 } }, link: { h2: 1 }, arrows: ['back', 'split'], orbs: ['back'],
      text: '整根 H–H 键侧着与 Ir 结合，电子对由 Ir 和两个 H 三个原子共用。Cl 和 CO 向下弯。这时 Ir 仍是 +1 价。这里只是反应途中的一个位置，不是能分离出来的中间体。',
      orb: 'Ir 的满 d 轨道左右两瓣相位相反，正好与 H₂ 的 σ* 同相重叠。电子进入 σ*，H–H 键随之变弱。Cl 和 CO 向下弯，使这个 d 轨道升高，反馈更强。',
    },
    {
      title: '过渡态：H–H 断开与两根 Ir–H 形成同时进行', ts: true, ep: 0.52, pos: F[2], q: { Ir: '+', Cl: '−', C: '−', O: '+', Ha: 'δ−', Hb: 'δ−' }, link: { h2: 0.5 }, bonds: { 'Ha-Hb': 0.5, 'Ir-Ha': 0.5, 'Ir-Hb': 0.5 }, lp: { d: 0.5 }, arrows: ['back', 'split'], orbs: ['back'],
      text: 'Ir 和两个 H 组成三元环的过渡态，没有离子，也没有自由基。因此反应是二级的，活化熵为负，溶剂的极性影响很小。',
      orb: '给予抽走 H–H 的成键电子，反馈填入反键轨道。两种作用都使 H–H 变弱，使 Ir–H 变强。',
    },
    {
      title: '产物：顺式二氢配合物', ep: 1, pos: F[3], q: { Ir: '3+', Cl: '−', C: '−', O: '+', Ha: '−', Hb: '−' }, metals: { Ir: { ox: 3, d: 6, ve: 18, unpaired: 0, spin: 'low' } }, link: { h2: 0 }, bonds: { 'Ha-Hb': 0, 'Ir-Ha': 1, 'Ir-Hb': 1 }, lp: { d: 0 },
      text: '两个 H 按 H⁻ 计算，Ir 由 +1 变成 +3，d⁸ 变成 d⁶，配位数由 4 变成 6，价电子由 16 变成 18。两个 H 从同一侧一起进来，所以必定是顺式：一个对着 CO，一个对着 Cl。两个膦仍为反位。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.42, type: 'R', label: 'Ir(I) + H₂' }, { id: 'TS', x: 0.52, E: 0.84, type: 'TS', label: '三中心‡' }, { id: 'P', x: 1, E: 0.24, type: 'P', label: 'Ir(III) 二氢' }] },
  factors: [
    {
      id: 'x', label: 'Ir 上的卤素',
      options: [
        { label: 'Cl', text: 'Cl⁻ 的孤对电子向 Ir 做 π 给予，稳定了平面形的反应物，反应较慢。' },
        { label: 'I', dE: { TS: -0.16, P: -0.1 }, text: '实验中按 F、Cl、Br、I 的顺序，与 H₂ 的反应越来越快。计算认为原因是 I⁻ 的 π 给予最弱，平面形的 Ir(I) 更缺电子，更愿意接受 H₂。' },
      ],
    },
    {
      id: 'm', label: '金属',
      options: [
        { label: 'Ir', text: '第三过渡系的 M–H 键强，断开很强的 H–H 键也合算，产物稳定。减压或通入惰性气体，又能放出 H₂。' },
        { label: 'Rh（同样的配体）', dE: { TS: 0.1, P: 0.34 }, text: 'Rh–H 键较弱，Rh(I) 也较难氧化，平衡偏向反应物，看不到稳定的二氢配合物。' },
      ],
    },
    {
      id: 'ab', label: '加成的分子',
      options: [
        { label: 'H₂（非极性）', text: '协同加成，两个 H 为顺式。R₃Si–H 和 C–H 键也走这条路。' },
        { label: 'CH₃I（极性）', dE: { TS: -0.04, P: -0.06 }, jump: 'vaska-methyl-iodide', text: 'C–I 键有极性，Ir 用 d 电子对从碳的背面进攻，分两步进行，得到反式产物，极性溶剂使它加快。' },
      ],
    },
    {
      id: 'o', label: 'H₂ 的取向',
      options: [
        { label: '平行于 Cl–Ir–CO', text: 'Cl 与 CO 向下弯，CO 离开与 Cl 成直线的位置。CO 是强的 π 受体，适合留在有 H₂ 的这个平面里。实验得到的就是这种产物。' },
        { label: '平行于 P–Ir–P', dE: { TS: 0.14, P: 0.08 }, text: '这时要让两个大的膦弯到一起，变成顺式，比较拥挤。两个 H 仍是顺式，但分别对着膦。' },
      ],
    },
  ],
  caveats: [
    '侧向结合的 H₂ 用一条线连到 H–H 的中点，表示一对电子由三个原子共用。对这个配合物，还没有直接观察到这样的中间体；它是一个很浅的能谷，还是只是途中的一点，尚不能确定（待核实）。别的金属配合物中，H₂ 可以停在这个阶段，见 η²-H₂ 配合物一条。',
    '过渡态中的 H–H 与 Ir–H 距离是示意值，没有对照计算结果。',
    '产物中的 H 按离子法计为 H⁻，标“−”；实际上 Ir–H 键的极性很小，Ir 失去的电子也远少于两个。',
    '换成 Rh 后的说法是一般认识，没有逐条核对数据（待核实）。',
    '配位的 CO 中，C 标“−”、O 标“+”是 Lewis 结构的形式电荷。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
