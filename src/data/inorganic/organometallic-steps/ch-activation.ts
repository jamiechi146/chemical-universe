import type { AtomDef, BondDef, LinkDef, MetalState, OrbitalDef, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, basis, coneDir, vadd, vfrom, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { dz2, type Pos } from '../helpers.ts';

/*
 * [Cp*Ir(PMe3)H2] –hν→ [Cp*Ir(PMe3)] + H2; + C6H12 → [Cp*Ir(PMe3)(H)(C6H11)]. Cp* drawn as Cp, PMe3 as PH3, cyclohexane complete.
 * Ir at the origin, Cp centroid on +y, three legs below: P at −x, the two reacting positions at +x (azimuth ±, z = front/back).
 * H1 (front) and H2 (back) leave as H2; the C–H bond C1–H then takes the same two places (H front, C1 back) and is cut.
 * Electron count (ionic): Ir(III) d6 + Cp− 6 + PR3 2 + 2 H− 4 = 18; Ir(I) d8 + 6 + 2 = 16; +2 from the C–H bond = 18.
 * Lengths (Å): Ir–centroid 1.90, Ir–P 2.26, Ir–H 1.60, Ir–C 2.14, C–C 1.53, C–H 1.09; σ complex Ir···H 1.85, C–H 1.14.
 */
const O: Vec3 = [0, 0, 0];
const N5 = [1, 2, 3, 4, 5];
const N6 = [1, 2, 3, 4, 5, 6];
const nx = (k: number) => (k % 5) + 1;
const cp = (): Pos => {
  const o: Pos = {};
  N5.forEach((k) => {
    const t = (72 * k + 36) * D2R;
    o[`P${k}`] = [1.205 * Math.cos(t), 1.9, 1.205 * Math.sin(t)];
    o[`Q${k}`] = [2.285 * Math.cos(t), 1.9, 2.285 * Math.sin(t)];
  });
  return o;
};
/** leg of the piano stool: angle th from +y, azimuth az from +x towards +z, distance r */
const leg = (th: number, az: number, r: number): Vec3 => [r * Math.sin(th * D2R) * Math.cos(az * D2R), r * Math.cos(th * D2R), r * Math.sin(th * D2R) * Math.sin(az * D2R)];
const ph3 = (th: number): Pos => {
  const P = leg(th, 180, 2.26);
  return { P, ...Object.fromEntries([0, 1, 2].map((i) => [`P${'abc'[i]}`, vfrom(P, coneDir(P, [0, 1, 0], 62, 120 * i + 60), 1.42)])) };
};
/** chair cyclohexane with C1 at C and its equatorial C1–H direction along u; t turns it about u. H (the reacting one) is placed separately */
function chair(C: Vec3, u: Vec3, t: number): Pos {
  const a = 1.53 * Math.sqrt(8 / 9), h = 1.53 / 6;
  const eq = (k: number): Vec3 => [0.943 * Math.cos(60 * k * D2R), 0.943 * Math.sin(60 * k * D2R), k % 2 ? 0.333 : -0.333];
  const loc: Pos = {};
  N6.forEach((n) => {
    const k = n - 1, s = k % 2 ? -1 : 1;
    const c: Vec3 = [a * Math.cos(60 * k * D2R), a * Math.sin(60 * k * D2R), s * h];
    loc['C' + n] = c;
    loc[`X${n}a`] = vadd(c, [0, 0, 1.09 * s]);
    loc[`X${n}e`] = vadd(c, vmul(eq(k), 1.09));
  });
  // local frame at C1: e = equatorial direction, f = perpendicular to it in the mirror plane of the ring, y = third axis
  const e = eq(0), f: Vec3 = [0.333, 0, 0.943];
  const [U, V0, W0] = basis(u, [0, 1, 0]);
  const V = vadd(vmul(V0, Math.cos(t * D2R)), vmul(W0, Math.sin(t * D2R)));
  const W = vadd(vmul(W0, Math.cos(t * D2R)), vmul(V0, -Math.sin(t * D2R)));
  const o: Pos = {};
  for (const id in loc) {
    if (id === 'X1e') continue;
    const d = vsub(loc[id], loc.C1);
    const x = d[0] * e[0] + d[2] * e[2], y = d[0] * f[0] + d[2] * f[2];
    // (e, f, −y) is right-handed
    o[id] = vadd(C, vadd(vadd(vmul(U, x), vmul(V, y)), vmul(W, -d[1])));
  }
  return o;
}
const TURN = 60;
const away: Vec3 = [4.9, -2.1, -2.0];
const uo = vnorm([-0.6, 0.35, 0.72]);
const far: Pos = { ...chair(away, uo, TURN), H: vfrom(away, uo, 1.09) };
const nearC: Vec3 = [3.5, -1.75, -1.3];
const near: Pos = { ...chair(nearC, uo, TURN), H: vfrom(nearC, uo, 1.1) };
/** C1 and H at their places, ring oriented by the direction u of the fourth substituent */
const ring = (C: Vec3, H: Vec3, u: Vec3): Pos => ({ ...chair(C, u, TURN), H });
const sC = leg(125, -14, 2.62);
const sH = leg(123, 14, 1.85);
const tC = leg(125, -23, 2.32);
const tH = leg(123, 25, 1.66);
const pC = leg(125, -46, 2.14);
const pH = leg(121, 44, 1.6);
const blend = vnorm(vadd(vnorm(vsub(tH, tC)), vnorm(vmul(tC, -1))));
const h2 = (a: Vec3, b: Vec3): Pos => ({ H1: a, H2: b });
const gone = h2([-0.6, -4.6, 1.9], [-0.05, -4.6, 1.41]);
const base: Pos = { Ir: O, ...cp() };
const F: Pos[] = [
  { ...base, ...ph3(127), ...h2(leg(121, 42, 1.6), leg(121, -42, 1.6)), ...far },
  { ...base, ...ph3(127), ...h2(leg(125, 22, 1.7), leg(125, -22, 1.7)), ...far },
  { ...base, ...ph3(134), ...h2([0.2, -3.7, 1.3], [0.75, -3.7, 0.8]), ...far },
  { ...base, ...ph3(131), ...gone, ...near },
  { ...base, ...ph3(128), ...gone, ...ring(sC, sH, vsub(sH, sC)) },
  { ...base, ...ph3(127), ...gone, ...ring(tC, tH, blend) },
  { ...base, ...ph3(127), ...gone, ...ring(pC, pH, vmul(pC, -1)) },
];

const atoms: AtomDef[] = [
  { id: 'Ir', el: 'Ir' }, { id: 'H1', el: 'H' }, { id: 'H2', el: 'H' }, { id: 'P', el: 'P' }, ...['a', 'b', 'c'].map((s) => ({ id: 'P' + s, el: 'H', lab: '' })), ...N6.map((n) => ({ id: 'C' + n, el: 'C', ...(n > 1 ? { lab: '' } : {}) })), { id: 'H', el: 'H' },
  ...N6.flatMap((n) => [...(n > 1 ? [{ id: `X${n}e`, el: 'H', lab: '' }] : []), { id: `X${n}a`, el: 'H', lab: '' }]), ...N5.flatMap((k) => [{ id: `P${k}`, el: 'C', lab: '' }, { id: `Q${k}`, el: 'H', lab: '' }]),
];
const one = (a: string, b: string, o = 1): BondDef => ({ a, b, o });
const bonds: BondDef[] = [
  { a: 'Ir', b: 'H1', o: 1, dative: 'H1' }, { a: 'Ir', b: 'H2', o: 1, dative: 'H2' }, one('H1', 'H2', 0), { a: 'Ir', b: 'P', o: 1, dative: 'P' }, { a: 'Ir', b: 'C1', o: 0, dative: 'C1' }, { a: 'Ir', b: 'H', o: 0, dative: 'H' },
  one('C1', 'H'), ...['a', 'b', 'c'].map((s) => one('P', 'P' + s)), ...N6.flatMap((n) => [one('C' + n, 'C' + ((n % 6) + 1)), ...(n > 1 ? [one('C' + n, `X${n}e`)] : []), one('C' + n, `X${n}a`)]),
  ...N5.flatMap((k) => [{ a: `P${k}`, b: `P${nx(k)}`, o: 1.5, ref: '@cp' }, one(`P${k}`, `Q${k}`)]),
];
const links: LinkDef[] = [{ id: 'cp', kind: 'eta', metal: 'Ir', atoms: N5.map((k) => `P${k}`), pairs: 3 }, { id: 's', kind: 'sigma', metal: 'Ir', atoms: ['H', 'C1'], pairs: 1, on: 0 }];
const ir3: MetalState = { ox: 3, d: 6, ve: 18, unpaired: 0 };
const ir16: MetalState = { ox: 1, d: 8, ve: 16, unpaired: 0, why: 'H₂ 带走一对电子后，空出一个配位位置，差 2 个电子' };
const ir18: MetalState = { ox: 1, d: 8, ve: 18, unpaired: 0 };
const qd = { Ir: '3+', '@cp': '−', H1: '−', H2: '−' };
const q1 = { Ir: '+', '@cp': '−' };
const S = vnorm(vadd(vnorm(sC), vnorm(sH)));
const orbitals: OrbitalDef[] = [
  { id: 'give', lobes: [{ between: ['C1', 'H'], w: 0.9, ph: 1 }, { at: 'Ir', dir: S, len: 1.55, w: 1.0, ph: 1 }, { at: 'Ir', dir: vmul(S, -1), len: 0.8, w: 0.6, ph: -1 }] },
  { id: 'empty', lobes: dz2('Ir', S, 1, 1.5, 0.95) },
  {
    // filled d orbital of the Ir–C1–H plane: one lobe towards H, the next (opposite phase) towards C1; sigma* of C1–H has the same change of phase
    id: 'back', nodes: [{ between: ['C1', 'H'], r: 0.7 }],
    lobes: [
      { at: 'Ir', toward: 'H', len: 1.25, w: 0.7, ph: 1 }, { at: 'Ir', away: 'H', len: 1.25, w: 0.7, ph: 1 }, { at: 'Ir', toward: 'C1', len: 1.35, w: 0.75, ph: -1 }, { at: 'Ir', away: 'C1', len: 1.35, w: 0.75, ph: -1 },
      { at: 'H', shape: 's', dir: [1, 0, 0], w: 0.8, ph: 1 }, { at: 'C1', toward: 'Ir', len: 1.0, w: 0.7, ph: -1 }, { at: 'C1', away: 'Ir', len: 0.5, w: 0.4, ph: 1 },
    ],
  },
];

const rx: Reaction = {
  id: 'ch-activation',
  module: 'organometallic-steps',
  equation: '[Cp*Ir(PMe₃)H₂] —hν→ [Cp*Ir(PMe₃)] + H₂；再 + C₆H₁₂ → [Cp*Ir(PMe₃)(H)(C₆H₁₁)]',
  netCharge: 0,
  view: { target: [2.5, -1.2, -0.6], dir: [0.4, 0.3, 0.87], dist: 17.5 },
  atoms, bonds, links, orbitals,
  centers: { cp: N5.map((k) => `P${k}`) },
  lps: [{ id: 'd', atom: 'Ir', dir: vnorm([0.3, -0.75, 0.6]), on: 0 }],
  spectators: ['P', 'Pa', 'Pb', 'Pc', ...N5.flatMap((k) => [`P${k}`, `Q${k}`])],
  simplified: 'Cp*（C₅Me₅）画成 Cp（C₅H₅），PMe₃ 画成 PH₃。环己烷完整画出。',
  truncated: { P: 'PMe₃ 的三个甲基', ...Object.fromEntries(N5.map((k) => [`Q${k}`, 'Cp* 上的甲基'])) },
  arrows: [
    { id: 'e1', from: { bond: ['Ir', 'H1'] }, to: { atom: 'H2' }, side: [1, -0.3, 0.4], bend: 0.8 },
    { id: 'e2', from: { bond: ['Ir', 'H2'] }, to: { atom: 'Ir' }, side: [0, 1, -0.4], bend: 0.8 },
    { id: 'c1', from: { bond: ['C1', 'H'] }, to: { atom: 'Ir' }, side: [0, 1, 0], bend: 0.6 },
    { id: 'o1', from: { lp: 'd' }, to: { atom: 'C1' }, side: [0, -1, 0], bend: 0.6 },
    { id: 'o2', from: { bond: ['C1', 'H'] }, to: { bond: ['Ir', 'H'] }, side: [0.6, 1, 0], bend: 0.8 },
  ],
  keyframes: [
    {
      title: '起点：二氢化物，用紫外光照射', ep: 0, pos: F[0], q: qd, metals: { Ir: ir3 }, arrows: ['e1', 'e2'], photo: 'hν：电子从 Ir 的 d 轨道跃迁到 Ir–H 的 σ*，Ir–H 键变弱',
      text: '这是稳定的 18 电子 Ir(III) 配合物，加热也很难放出 H₂，因为两根 Ir–H 键很强。光把电子送进 Ir–H 的反键轨道，两个 H 才容易一起离开。环己烷就是溶剂。',
    },
    {
      title: '过渡态 1：两个 H 结合成 H₂', ts: true, ep: 0.16, pos: F[1], q: { Ir: 'δ+', '@cp': '−', H1: 'δ−', H2: 'δ−' }, arrows: ['e1', 'e2'], bonds: { 'Ir-H1': 0.5, 'Ir-H2': 0.5, 'H1-H2': 0.5 }, lp: { d: 0.5 },
      text: '两个 H 互相靠近，H–H 键形成，Ir–H 键断开。这是还原消除，电子还给 Ir。',
    },
    {
      title: '16 电子的 [Cp*Ir(PMe₃)]', ep: 0.33, pos: F[2], q: q1, metals: { Ir: ir16 }, bonds: { 'Ir-H1': 0, 'Ir-H2': 0, 'H1-H2': 1 }, lp: { d: 1 }, orbs: ['empty'],
      text: 'H₂ 离开后，Ir 是 +1 价、d⁸，空出一个位置。它非常活泼，连惰性的烷烃溶剂也会反应，所以不能分离出来。',
      orb: 'Ir 朝向空位的轨道是空的，可以接受电子；同时它还有能量较高的满 d 轨道，可以给出电子。一收一放，正好能对付 C–H 键的 σ 和 σ*。',
    },
    {
      title: '过渡态 2：环己烷靠近', ts: true, ep: 0.45, pos: F[3], q: q1, arrows: ['c1'], link: { s: 0.25 },
      text: '一根 C–H 键伸向空位。这一步的能垒很低，主要是分子靠拢和取向的代价。',
    },
    {
      title: 'σ 配合物：C–H 键侧着配位', ep: 0.6, pos: F[4], q: q1, metals: { Ir: ir18 }, link: { s: 1 }, arrows: ['c1'], orbs: ['give'],
      text: 'C–H 键还没断，它的一对电子给了 Ir，H 离 Ir 比 C 更近。Ir 暂时达到 18 电子。对这个中间体能存在多久，看法不一：它太不稳定，只能由同位素实验、低温光谱和计算间接推断。',
      orb: 'C–H 的 σ 电子给入 Ir 的空轨道，同相重叠。',
    },
    {
      title: '过渡态 3：C–H 键断开', ts: true, ep: 0.78, pos: F[5], q: { Ir: 'δ+', '@cp': '−', C1: 'δ−', H: 'δ−' }, link: { s: 0.4 }, bonds: { 'C1-H': 0.5, 'Ir-C1': 0.5, 'Ir-H': 0.5 }, lp: { d: 0.5 }, arrows: ['o1', 'o2'], orbs: ['back'],
      text: 'Ir、C、H 成为三角形。C–H 键断开，Ir–H 和 Ir–C 键同时形成。',
      orb: 'Ir 的满 d 轨道与 C–H 的 σ* 同相重叠：朝 H 的瓣对 H，朝 C 的瓣对 C，相位都一致。电子流进反键轨道，把 C–H 键拆开。d⁰ 金属没有这种电子，只能走 σ 键复分解。',
    },
    {
      title: '产物：环己基氢化物', ep: 1, pos: F[6], q: { Ir: '3+', '@cp': '−', C1: '−', H: '−' }, metals: { Ir: ir3 }, link: { s: 0 }, bonds: { 'C1-H': 0, 'Ir-C1': 1, 'Ir-H': 1 }, lp: { d: 0 },
      text: 'Ir 回到 +3 价、18 电子。未经活化的烷烃 C–H 键就这样在溶液里被一个金属中心切断。Ir–H 与 Ir–C 两根键加起来，补偿了断开的 C–H 键。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.12, type: 'R', label: '二氢化物' }, { id: 'TS1', x: 0.16, E: 0.94, type: 'TS', label: 'hν / ‡' }, { id: 'I1', x: 0.33, E: 0.7, type: 'I', label: '16 e⁻ + H₂' }, { id: 'TS2', x: 0.45, E: 0.76, type: 'TS', label: '靠近‡' },
      { id: 'I2', x: 0.6, E: 0.56, type: 'I', label: 'σ 配合物' }, { id: 'TS3', x: 0.78, E: 0.68, type: 'TS', label: '断 C–H‡' }, { id: 'P', x: 1, E: 0.26, type: 'P', label: '烷基氢化物' },
    ],
  },
  factors: [
    {
      id: 'h', label: '怎样放出 H₂',
      options: [
        { label: '紫外光照射', text: '光子提供能量，室温或更低的温度就能进行。能量图中第一个峰由光来越过，不靠加热。' },
        { label: '只加热', dE: { TS1: 0.08 }, text: 'Ir–H 键很强，放出 H₂ 又是吸热的，需要很高的温度；在那样的温度下，产物也会再消除环己烷。' },
      ],
    },
    {
      id: 's', label: '哪种 C–H 键',
      options: [
        { label: '环己烷（仲 C–H）', text: '12 根 C–H 键都等价，产物只有一种。' },
        { label: '烷烃的伯 C–H', dE: { TS3: -0.03, P: -0.06 }, text: '末端的 CH₃ 位阻小，生成的 Ir–C 键也更强，所以优先反应。这与自由基反应正好相反，自由基偏爱叔 C–H。' },
        { label: '苯的 C–H', dE: { TS3: -0.04, P: -0.16 }, text: '苯的 C–H 键虽然更强，但 Ir–苯基键强得更多，产物更稳定。把环己基氢化物放在苯里加热，会放出环己烷，生成苯基氢化物。' },
      ],
    },
    {
      id: 'm', label: '金属',
      options: [
        { label: 'Ir', text: '5d 轨道伸得远，给电子能力强，Ir–C 和 Ir–H 键都强，产物在室温下稳定。' },
        { label: 'Rh', dE: { I2: 0.02, TS3: 0.04, P: 0.22 }, text: '同样的反应也能发生，但 Rh–C 和 Rh–H 键较弱，烷基氢化物要在低温下才能保存，升温就放出烷烃。' },
        { label: 'd⁰ 金属（Lu、Sc）', jump: 'sigma-metathesis', text: '没有 d 电子，不能做氧化加成。C–H 键改由四中心的 σ 键复分解断开，请看对应条目。' },
      ],
    },
    {
      id: 'i', label: 'σ 配合物的寿命（存在争议）',
      options: [
        { label: '真正的中间体', text: '有自己的能量低谷。支持的证据有：在还原消除之前，烷基与氢化物上的 H 和 D 会先互换位置。这说明 C–H 键可以重新形成，而烷烃还没有离开。' },
        { label: '几乎没有低谷', dE: { I2: 0.1, TS3: -0.02 }, text: '如果这个低谷很浅，它就只是路上的一个弱结合状态，C–H 键几乎一接触就断开。不同的烷烃和金属可能情况不同。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：烷烃 σ 配合物是否为寿命可测的中间体，取决于金属、配体和烷烃；这里按多数教科书的写法画成一个浅的中间体。',
    '绿色的线表示 η⁵-Cp 环，以及 C–H 键侧着与 Ir 的结合。Ir–H 和 Ir–C 键按离子法记账，H 和 C 标“−”；Cp 环的一个负电荷由五个碳平分，标在环的中心。',
    '放出 H₂ 的激发态细节（是否经过三重态、两个 H 是否完全同时离开）没有表示；过渡态 1 只是示意，不是热反应的过渡态（待核实）。',
    '键长取典型值，σ 配合物和过渡态的结构为估计值（待核实）。能量图和轨道为定性示意。',
  ],
};
export default rx;
