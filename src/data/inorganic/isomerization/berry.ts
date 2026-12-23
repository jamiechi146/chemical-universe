import type { ArrowDef, Lobe, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { lp3 } from '../../organic/helpers.ts';
import type { Pos } from '../helpers.ts';

/*
 * Berry pseudorotation of PF5. P at the origin, pivot F5 along +x. F1, F2 (axial, ±y) lie in the xy plane, F3, F4 (equatorial) in the xz plane.
 * Angles are measured from −x: F1/F2 go 90° → 75° → 60°, F3/F4 go 60° → 75° → 90°.
 * Lengths (Å): axial 1.58, equatorial 1.53; square pyramid: apical 1.52, basal 1.56.
 * The axial F–P–F unit is a three-centre four-electron bond, but it changes from F1–P–F2 to F3–P–F4. The `special` field is switched
 * by bond orders only, and all orders stay 1 here, so the three-centre bond is described in the text instead.
 */
const O: Vec3 = [0, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];
const dir = (v: Vec3, t: number): Vec3 => vnorm(vadd([-Math.cos(t * D2R), 0, 0], vmul(v, Math.sin(t * D2R))));
/** a: angle of F1/F2, b: angle of F3/F4 (from −x), with their lengths; p: length to the pivot */
const f = (a: number, ra: number, b: number, rb: number, p: number): Pos => ({
  P: O, F1: vfrom(O, dir(Y, a), ra), F2: vfrom(O, dir(Y, -a), ra), F3: vfrom(O, dir(Z, b), rb), F4: vfrom(O, dir(Z, -b), rb), F5: [p, 0, 0],
});
const F: Pos[] = [f(90, 1.58, 60, 1.53, 1.53), f(75, 1.56, 75, 1.56, 1.52), f(60, 1.53, 90, 1.58, 1.53)];
const FS = ['F1', 'F2', 'F3', 'F4', 'F5'];
const lab: Record<string, string> = { F1: 'F¹', F2: 'F²', F3: 'F³', F4: 'F⁴', F5: 'F⁵' };
const on = (ids: string[], ph: 1 | -1, s: number): Lobe[] => ids.map((at) => ({ at, toward: 'P', len: 1.1 * s, w: 0.75 * s, ph }));
const shift = (id: string, side: Vec3, into: boolean): ArrowDef =>
  into ? { id: 'i' + id, from: { lp: id + 'L1' }, to: { bond: ['P', id] }, side } : { id: 'o' + id, from: { bond: ['P', id] }, to: { atom: id }, side };

const rx: Reaction = {
  id: 'berry',
  module: 'isomerization',
  equation: 'PF₅ ⇌ PF₅（轴向 F 与赤道 F 互换）',
  netCharge: 0,
  view: { target: [0, 0, 0], dir: [0.55, 0.32, 1], dist: 8 },
  atoms: [{ id: 'P', el: 'P' }, ...FS.map((id) => ({ id, el: 'F', lab: lab[id] }))],
  bonds: FS.map((b) => ({ a: 'P', b, o: 1 })),
  lps: [...lp3('F1', 'P', Z), ...lp3('F2', 'P', Z), ...lp3('F3', 'P', Y), ...lp3('F4', 'P', Y), ...lp3('F5', 'P', Y)],
  orbitals: [
    { id: 'h0', lobes: [...on(['F1', 'F2'], 1, 1), ...on(['F3', 'F4', 'F5'], -1, 0.6)] },
    { id: 'h1', lobes: [...on(['F1', 'F2'], 1, 0.9), ...on(['F3', 'F4'], -1, 0.9)] },
    { id: 'h2', lobes: [...on(['F3', 'F4'], -1, 1), ...on(['F1', 'F2', 'F5'], 1, 0.6)] },
  ],
  arrows: [shift('F3', Y, false), shift('F4', Y, false), shift('F1', [-1, 0, 0], true), shift('F2', [-1, 0, 0], true)],
  keyframes: [
    {
      title: '三角双锥：F¹、F² 在轴向', ep: 0, pos: F[0], arrows: ['oF3', 'oF4', 'iF1', 'iF2'], orbs: ['h0'],
      text: '两个轴向的 F 与 P 在一条直线上，三个原子共用两对成键电子（三中心四电子键），所以轴向键比赤道键长。F⁵ 是这次转动的支点，它始终不动。弯箭头只表示电子的少量偏移，没有键断开。',
      orb: '最高的 σ 型轨道主要分布在两个轴向 F 上，在 P 上几乎没有成分，对成键没有贡献，轴向键因此较弱。',
    },
    {
      title: '过渡态：四方锥，F⁵ 在顶点', ts: true, ep: 0.5, pos: F[1], arrows: ['oF3', 'oF4', 'iF1', 'iF2'], orbs: ['h1'],
      text: 'F¹、F² 互相靠拢，F³、F⁴ 互相张开，四个 F 恰好组成正方形的底面，彼此完全等同。从这里可以退回去，也可以继续向前，机会相等。',
      orb: '同一个轨道现在平均分布在四个底面 F 上。它在 P 上仍然没有成分，整个过程中能量变化很小，所以能垒很低。',
    },
    {
      title: '新的三角双锥：F³、F⁴ 在轴向', ep: 1, pos: F[2], orbs: ['h2'],
      text: '原来在赤道的 F³、F⁴ 到了轴向，原来在轴向的 F¹、F² 到了赤道。整个分子看上去像转了 90°，其实没有转动，所以叫“假旋转”。换不同的 F 作支点反复进行，五个 F 就全部互换。',
      orb: '这个轨道转移到了新的轴向 F³、F⁴ 上，它们的键变长。',
    },
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.3, type: 'R', label: '三角双锥' }, { id: 'TS', x: 0.5, E: 0.42, type: 'TS', label: '四方锥‡' }, { id: 'P', x: 1, E: 0.3, type: 'P', label: '三角双锥′' }] },
  factors: [
    {
      id: 'm', label: '分子',
      options: [
        { label: 'PF₅', text: '计算的能垒约 3.7 kcal/mol（约 15 kJ/mol，Albright 14.3 节），极快。¹⁹F NMR 中五个 F 只给出一种信号，仍被 P 裂分成两重峰，说明 P–F 键没有断。' },
        { label: 'Fe(CO)₅', text: 'd⁸ 金属的五配位配合物同样是三角双锥，也按 Berry 机理快速互换。¹³C NMR 中五个 CO 只有一种信号；红外光谱快得多，仍能看出两种 CO。' },
        { label: 'CH₃PF₄', dE: { P: 0.2, TS: 0.14 }, text: '电负性小的 CH₃ 偏爱赤道位置。以 CH₃ 为支点时，它一直留在赤道，互换仍然很快；如果换别的 F 作支点，CH₃ 会被转到轴向，产物能量升高（图中画的是这一种）。' },
      ],
    },
    {
      id: 't', label: '观察的快慢',
      options: [
        { label: 'NMR：慢', text: '互换比 NMR 能分辨的时间快，看到的是轴向和赤道的平均。' },
        { label: '红外、电子衍射：快', text: '这些方法的“快门”比互换快得多，看到的是瞬间的三角双锥，轴向键与赤道键可以分开。' },
      ],
    },
    {
      id: 'mech', label: '机理的说法',
      options: [
        { label: 'Berry 假旋转', text: '一个配体作支点，两对配体同时换位，经过四方锥。一般认为 PF₅ 走这条路。' },
        { label: 'Turnstile（旋转门）', text: '把五个配体分成两个一组和三个一组，两组相对旋转。它与 Berry 假旋转得到相同的互换结果，只看产物分不清；两者是不是同一过程的两种描述，看法不一。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：turnstile 机理与 Berry 假旋转的关系（待核实）。',
    '弯箭头表示成键电子的偏移：要变成轴向的键，电子更偏向 F；要变成赤道的键，电子回到 P 与 F 之间。这不是断键和成键。',
    '轴向的三中心四电子键在转动中从 F¹–P–F² 换到 F³–P–F⁴，图中没有用紫色标出，只在文字中说明。',
    '能垒是教材引用的计算值；键长取典型值，轨道和能量图为定性示意。',
  ],
};
export default rx;
