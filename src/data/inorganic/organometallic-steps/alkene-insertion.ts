import type { AtomDef, BondDef, Keyframe, LinkDef, LpDef, MetalState, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, basis, fill2, tet3, vadd, vcross, vdot, vfrom, vlen, vmul, vnorm, vsub } from '../../../engine/geom.ts';
import { hal3, type Pos } from '../helpers.ts';

/*
 * [Cp2ZrHCl] + CH3CH=CH2 → [Cp2Zr(CH2CH2CH3)Cl]: 1,2-insertion (hydrozirconation), syn, metal at the end of the chain.
 *   1  the alkene slips into the open side of the bent metallocene (weak complex, no back donation: Zr(IV) is d0)
 *   2  Zr–H adds across C=C through a planar four-membered ring Zr–H–Cb–Ca
 * variant 'mark': the methyl group sits on Ca, so that Zr ends up on the secondary carbon.
 * Zr at the origin, the open side of the metallocene on +x, the two Cp above and below (±z); H, Cl, Ca, Cb lie in the xy plane.
 * Lengths (Å): Zr–Cp centroid 2.21, Zr–H 1.87, Zr–Cl 2.45, Zr–alkene 2.8, Zr–C 2.27, C=C 1.34 → 1.53.
 */
const O: Vec3 = [0, 0, 0];
const xy = (t: number): Vec3 => [Math.cos(t * D2R), Math.sin(t * D2R), 0];
const N5 = [1, 2, 3, 4, 5];
const nx = (k: number) => (k % 5) + 1;
const RINGS = [['P', 'Q', 1], ['R', 'S', -1]] as const;
/** the two rings; ph = turn of the lower one about its axis */
const cps = (ph: number): Pos => {
  const o: Pos = {};
  for (const [p, h, s] of RINGS) {
    const [u, a, b] = basis([-0.44, 0, 0.898 * s], [1, 0, 0]);
    const c = vfrom(O, u, 2.21);
    for (const k of N5) {
      const e = vadd(vmul(a, Math.cos((72 * k + 36 + (s < 0 ? ph : 0)) * D2R)), vmul(b, Math.sin((72 * k + 36 + (s < 0 ? ph : 0)) * D2R)));
      o[p + k] = vfrom(c, e, 1.21);
      o[h + k] = vfrom(c, e, 2.29);
    }
  }
  return o;
};
/** point in the xy plane at ra from A and rb from B; side = ±1 chooses the solution left/right of A → B */
function tri(A: Vec3, ra: number, B: Vec3, rb: number, side: number): Vec3 {
  const d = vlen(vsub(B, A));
  const u = vnorm(vsub(B, A));
  const x = (d * d + ra * ra - rb * rb) / (2 * d);
  return vadd(vadd(A, vmul(u, x)), vmul([-u[1], u[0], 0], side * Math.sqrt(Math.max(0, ra * ra - x * x))));
}
const rot = (v: Vec3, k: Vec3, deg: number): Vec3 => {
  const c = Math.cos(deg * D2R), n = Math.sin(deg * D2R);
  return vadd(vadd(vmul(v, c), vmul(vcross(k, v), n)), vmul(k, vdot(k, v) * (1 - c)));
};
interface G {
  h: Vec3; cl: [number, number]; ca: Vec3; cb: Vec3;
  /** alkene: bending of the substituents away from Zr (0 = flat); 'sp3' = saturated product, turned about Ca–Cb by the second number */
  bend: number | ['sp3', number];
}
/** the substituents: Af, Ab on Ca and Bf, Bb on Cb (f: towards the viewer, b: behind); the methyl group is one of the two behind */
function f({ h, cl, ca, cb, bend }: G, mark: boolean): Pos {
  const t = vnorm(vsub(ca, cb));
  const out0: Vec3 = [-t[1], t[0], 0];
  const mid = vmul(vadd(ca, cb), 0.5);
  const out = vdot(out0, mid) > 0 ? out0 : vmul(out0, -1);
  let da: Vec3[], db: Vec3[];
  if (typeof bend === 'number') {
    const s = (T: Vec3, z: number) => vnorm(vadd(vadd(vmul(T, 0.5), [0, 0, 0.866 * z]), vmul(out, bend)));
    da = [s(t, 1), s(t, -1)];
    db = [s(vmul(t, -1), 1), s(vmul(t, -1), -1)];
  } else {
    const byZ = (d: Vec3[]) => [...d].sort((a, b) => b[2] - a[2]);
    da = byZ(fill2(ca, O, cb));
    db = byZ(fill2(cb, ca, h)).map((d) => rot(d, t, bend[1]));
    h = vadd(cb, rot(vsub(h, cb), t, bend[1]));
  }
  const at = (C: Vec3, d: Vec3) => vfrom(C, d, 1.09);
  const [Me, H1]: [[Vec3, Vec3], [Vec3, Vec3]] = mark ? [[ca, da[1]], [cb, db[1]]] : [[cb, db[1]], [ca, da[1]]];
  const Cm = vfrom(Me[0], Me[1], 1.51);
  return {
    Zr: O, ...cps(mark ? 18 : 0), H: h, Cl: vfrom(O, xy(cl[0]), cl[1]), Ca: ca, Cb: cb, Af: at(ca, da[0]), Bf: at(cb, db[0]), X: at(...H1), Cm,
    ...Object.fromEntries(tet3(Me[1], out, mark ? 8 : 20).map((d, i) => ['M' + 'abc'[i], vfrom(Cm, d, 1.09)])),
  };
}
const far = (r: number, ang: number, w: number): [Vec3, Vec3] => {
  const m = vfrom(O, xy(ang), r);
  const s = xy(ang + w);
  return [vfrom(m, s, 0.67), vfrom(m, s, -0.67)];
};
const [a0, b0] = far(4.9, 62, 90);
const [a1, b1] = far(3.7, 66, 90);
const a2 = vfrom(O, xy(83), 2.78);
const a3 = vfrom(O, xy(74), 2.38);
const b3 = tri(O, 2.55, a3, 1.42, -1);
const a4 = vfrom(O, xy(44), 2.27);
const b4 = vfrom(a4, xy(-18), 1.53);
/** H on Cb, on the same side as Zr, in the plane Zr–Ca–Cb */
const h4 = vfrom(b4, xy(180 - 18 + 109.5), 1.09);
const geo = (mark: boolean): Pos[] => [
  f({ h: vfrom(O, xy(48), 1.87), cl: [-48, 2.45], ca: a0, cb: b0, bend: 0 }, mark),
  f({ h: vfrom(O, xy(28), 1.87), cl: [-56, 2.46], ca: a1, cb: b1, bend: 0 }, mark),
  f({ h: vfrom(O, xy(8), 1.88), cl: [-66, 2.48], ca: a2, cb: tri(O, 2.86, a2, 1.36, -1), bend: 0.08 }, mark),
  f({ h: tri(O, 1.98, b3, 1.55, -1), cl: [-64, 2.48], ca: a3, cb: b3, bend: 0.32 }, mark),
  f({ h: h4, cl: [-52, 2.45], ca: a4, cb: b4, bend: ['sp3', 0] }, mark),
  f({ h: h4, cl: [-50, 2.45], ca: a4, cb: b4, bend: ['sp3', 60] }, mark),
];
const F = geo(false);
/* the bulkier alkyl leans away from the lower ring: everything in the plane is turned a little */
const M = geo(true).map((p) => ({ ...p, ...Object.fromEntries(['H', 'Cl', 'Ca', 'Cb', 'Af', 'Bf', 'X', 'Cm', 'Ma', 'Mb', 'Mc'].map((id) => [id, rot(p[id], [0, 0, 1], -20)])) }));

const mkAtoms = (mark: boolean): AtomDef[] => [
  { id: 'Zr', el: 'Zr' }, { id: 'H', el: 'H' }, { id: 'Cl', el: 'Cl' }, { id: 'Ca', el: 'C', lab: mark ? 'C2' : 'C1' }, { id: 'Cb', el: 'C', lab: mark ? 'C1' : 'C2' }, { id: 'Cm', el: 'C' }, ...['Af', 'Bf', 'X', 'Ma', 'Mb', 'Mc'].map((id) => ({ id, el: 'H' })),
  ...RINGS.flatMap(([p, h]) => [...N5.map((k) => ({ id: p + k, el: 'C', lab: '' })), ...N5.map((k) => ({ id: h + k, el: 'H', lab: '' }))]),
];
const mkBonds = (mark: boolean): BondDef[] => [
  { a: 'Zr', b: 'H', o: 1, dative: 'H' }, { a: 'Zr', b: 'Cl', o: 1, dative: 'Cl' }, { a: 'Zr', b: 'Ca', o: 0, dative: 'Ca' }, { a: 'H', b: 'Cb', o: 0 }, { a: 'Ca', b: 'Cb', o: 2 },
  { a: 'Ca', b: 'Af', o: 1 }, { a: 'Cb', b: 'Bf', o: 1 }, { a: mark ? 'Ca' : 'Cb', b: 'Cm', o: 1 }, { a: mark ? 'Cb' : 'Ca', b: 'X', o: 1 }, ...['Ma', 'Mb', 'Mc'].map((h) => ({ a: 'Cm', b: h, o: 1 })),
  ...RINGS.flatMap(([p, h, s]) => [...N5.map((k) => ({ a: p + k, b: p + nx(k), o: 1.5, ref: s > 0 ? '@cp1' : '@cp2' })), ...N5.map((k) => ({ a: p + k, b: h + k, o: 1 }))]),
];
const lps: LpDef[] = hal3('Cl', 'Zr');
const links: LinkDef[] = [
  { id: 'cp1', kind: 'eta', metal: 'Zr', atoms: N5.map((k) => `P${k}`), pairs: 3 }, { id: 'cp2', kind: 'eta', metal: 'Zr', atoms: N5.map((k) => `R${k}`), pairs: 3 }, { id: 'ene', kind: 'eta', metal: 'Zr', atoms: ['Ca', 'Cb'], pairs: 1, on: 0 },
];
const q0 = { Zr: '4+', Cl: '−', '@cp1': '−', '@cp2': '−' };
const zr16: MetalState = { ox: 4, d: 0, ve: 16, unpaired: 0, why: 'd⁰ 的二茂锆只用掉开口处三个轨道中的两个，还空着一个，所以是 16 电子，并且容易再接一个配体' };
const zr18: MetalState = { ox: 4, d: 0, ve: 18, unpaired: 0 };

const frames = (P: Pos[], t: { ts2: string; p1: string; p2: string; end: string }): Keyframe[] => [
  {
    title: '反应物：[Cp₂ZrHCl] 与丙烯', ep: 0, pos: P[0], q: { ...q0, H: '−' }, metals: { Zr: zr16 }, arrows: ['co'], orbs: ['coord'],
    text: '两个 Cp 环不平行，向一侧张开。H、Cl 和进来的烯烃都在开口处的同一个平面里。Zr 是 +4 价，没有 d 电子。',
    orb: 'C=C 的 π 电子对着 Zr 在开口平面内的空轨道，同相重叠。',
  },
  {
    title: '过渡态 1：烯烃靠近', ts: true, ep: 0.2, pos: P[1], q: { ...q0, H: '−' }, arrows: ['co'], orbs: ['coord'], link: { ene: 0.4 },
    text: 'H 和 Cl 让开一些，烯烃从 H 的旁边进入开口。能垒很低。', orb: 'π 电子开始给 Zr。',
  },
  {
    title: '烯烃配合物（很弱，寿命很短）', ep: 0.38, pos: P[2], q: { ...q0, H: '−' }, metals: { Zr: zr18 }, arrows: ['h', 'pi'], orbs: ['ins'], link: { ene: 1 },
    text: '烯烃与 H 处于顺位，这是插入的前提。Zr(IV) 没有 d 电子，不能反馈给 π*，所以烯烃结合得很弱；也正因为没有反馈，烯烃的碳更缺电子，容易接受 H⁻。',
    orb: 'Zr–H 的 σ 成键电子与 C=C 的 π* 在 C 上同相重叠；π* 的另一端又与 Zr 的 d 轨道同相重叠。四个原子首尾相接，每一处都同相。',
  },
  {
    title: '过渡态 2：四元环', ts: true, ep: 0.6, pos: P[3], q: { ...q0, H: 'δ−', Ca: 'δ−' }, arrows: ['h', 'pi'], orbs: ['ins'],
    bonds: { 'Zr-H': 0.5, 'H-Cb': 0.5, 'Ca-Cb': 1.5, 'Zr-Ca': 0.5 }, link: { ene: 0.3 },
    text: t.ts2, orb: 'C–H 键和 Zr–C 键同时形成，Zr–H 键和 π 键同时减弱。',
  },
  {
    title: '刚生成：Zr 与 H 在同一侧', ep: 0.86, pos: P[4], q: { ...q0, Ca: '−' }, metals: { Zr: zr16 },
    bonds: { 'Zr-H': 0, 'H-Cb': 1, 'Ca-Cb': 1, 'Zr-Ca': 1 }, link: { ene: 0 }, text: t.p1,
  },
  { title: t.end, ep: 1, pos: P[5], q: { ...q0, Ca: '−' }, metals: { Zr: zr16 }, text: t.p2 },
];

const mark: Partial<ReactionBody> = {
  equation: '[Cp₂ZrHCl] + CH₃CH=CH₂ → [Cp₂Zr(CH(CH₃)₂)Cl]（不利的取向）',
  atoms: mkAtoms(true), bonds: mkBonds(true),
  keyframes: frames(M, {
    ts2: 'Zr 接到带甲基的碳（C2）上，甲基被推向庞大的 Cp 环，位阻大，能量较高。',
    p1: '加成仍然是顺式的，但 Zr 连在仲碳上。', end: '产物：异丙基锆（不稳定）',
    p2: '仲烷基锆拥挤，不稳定。它会发生 β-氢消除，再按另一个取向重新插入，最后还是变成伯烷基锆。',
  }),
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.48, type: 'R', label: '反应物' }, { id: 'TS1', x: 0.2, E: 0.57, type: 'TS', label: '配位‡' }, { id: 'I', x: 0.38, E: 0.52, type: 'I', label: '烯烃配合物' },
      { id: 'TS2', x: 0.6, E: 0.82, type: 'TS', label: '插入‡' }, { id: 'P', x: 1, E: 0.26, type: 'P', label: '仲烷基锆' },
    ],
  },
};

const rx: Reaction = {
  id: 'alkene-insertion',
  module: 'organometallic-steps',
  equation: '[Cp₂ZrHCl] + CH₃CH=CH₂ → [Cp₂Zr(CH₂CH₂CH₃)Cl]',
  netCharge: 0,
  view: { target: [1.3, 0.7, 0], dir: [0.55, 0.12, 0.83], dist: 14 },
  atoms: mkAtoms(false), bonds: mkBonds(false), lps, links,
  centers: { cp1: N5.map((k) => `P${k}`), cp2: N5.map((k) => `R${k}`) },
  spectators: RINGS.flatMap(([p, h]) => N5.flatMap((k) => [p + k, h + k])),
  simplified: 'RCH=CH₂ 取 R = CH₃（丙烯）。[Cp₂ZrHCl] 在固体中由氢桥连成聚合物，图中画成单个分子。',
  orbitals: [
    {
      id: 'coord',
      lobes: [
        { at: 'Zr', dir: xy(62), len: 1.6, w: 1.0, ph: 1 }, { at: 'Ca', toward: 'Zr', len: 1.0, w: 0.7, ph: 1 }, { at: 'Cb', toward: 'Zr', len: 1.0, w: 0.7, ph: 1 }, { at: 'Ca', away: 'Zr', len: 1.0, w: 0.7, ph: -1 }, { at: 'Cb', away: 'Zr', len: 1.0, w: 0.7, ph: -1 },
      ],
    },
    {
      id: 'ins', nodes: [{ between: ['Ca', 'Cb'], r: 0.7 }],
      lobes: [
        { at: 'Zr', toward: 'H', len: 1.1, w: 0.75, ph: 1 }, { at: 'H', shape: 's', w: 0.95, ph: 1 }, { at: 'Cb', toward: 'H', len: 1.0, w: 0.75, ph: 1 }, { at: 'Cb', away: 'H', len: 1.0, w: 0.7, ph: -1 },
        { at: 'Ca', toward: 'Zr', len: 1.0, w: 0.75, ph: -1 }, { at: 'Ca', away: 'Zr', len: 1.0, w: 0.7, ph: 1 }, { at: 'Zr', toward: 'Ca', len: 1.1, w: 0.75, ph: -1 },
      ],
    },
  ],
  arrows: [
    { id: 'co', from: { bond: ['Ca', 'Cb'] }, to: { atom: 'Zr' }, side: [-1, 0.4, 0] }, { id: 'h', from: { bond: ['Zr', 'H'] }, to: { atom: 'Cb' }, side: [1, -0.6, 0] }, { id: 'pi', from: { bond: ['Ca', 'Cb'] }, to: { atom: 'Zr' }, side: [-1, 0.6, 0] },
  ],
  keyframes: frames(F, {
    ts2: 'Zr、H 和两个碳在同一平面内，几乎同时断旧键、成新键。H 去带甲基的碳（C2），Zr 去末端的碳（C1），这样庞大的 Cp₂Zr 离甲基最远。',
    p1: 'Zr 和 H 从 C=C 的同一面加上去，这叫顺式加成。两个碳原有的取代基都被推向另一面。', end: '产物：正丙基锆',
    p2: 'C–C 单键可以转动，分子转到舒展的构象。Zr 在链的末端，H 在中间的碳上，与 HCl 加成的 Markovnikov 取向相反。Zr 又回到 16 电子，仍是 +4 价：插入不改变氧化态。',
  }),
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.48, type: 'R', label: '反应物' }, { id: 'TS1', x: 0.2, E: 0.57, type: 'TS', label: '配位‡' }, { id: 'I', x: 0.38, E: 0.52, type: 'I', label: '烯烃配合物' },
      { id: 'TS2', x: 0.6, E: 0.7, type: 'TS', label: '插入‡' }, { id: 'P', x: 1, E: 0.12, type: 'P', label: '伯烷基锆' },
    ],
  },
  variantFactor: 'reg',
  variants: { mark },
  factors: [
    {
      id: 'reg', label: '区域选择性',
      options: [
        { label: 'Zr 接末端碳', text: '位阻最小。电性也有利：H 带负电，倾向于去更能承受正电的 C2。得到伯烷基锆。' },
        { label: 'Zr 接中间碳', variant: 'mark', text: '过渡态和产物都更拥挤，这条路很少走；即使走了，产物也会异构化成伯烷基锆。' },
      ],
    },
    {
      id: 'ene', label: '底物',
      options: [
        { label: '末端烯烃', text: '直接得到伯烷基锆。' },
        { label: '内烯烃（如 2-丁烯）', dE: { TS2: 0.08 }, text: '先得到仲烷基锆，再经过反复的 β-氢消除和重新插入，Zr 沿着碳链走到末端，最后得到的也是伯烷基锆。' },
        { label: '炔烃', dE: { TS2: -0.04, P: -0.06 }, text: '同样是顺式加成，得到烯基锆，Zr 与 H 在双键的同一侧。这是看清顺式立体化学最好的例子。' },
      ],
    },
    {
      id: 'cmp', label: '与硼氢化比较',
      options: [
        { label: '锆氢化', text: '金属先用空轨道接住烯烃，再转移 H。烷基锆可以与 H⁺、Br₂、CO 等反应，换成别的基团。' },
        { label: '硼氢化', jump: 'organic/hydroboration', text: 'B–H 也是经过四元环过渡态顺式加成，硼也去位阻小的碳。两者的取向和立体化学相同。' },
      ],
    },
    {
      id: 'rev', label: '逆反应',
      options: [
        { label: 'Zr(IV)，d⁰', text: '没有 d 电子去填 C–H 的 σ*，C–H 键不容易断，所以烷基锆比较稳定，平衡在插入一侧。' },
        { label: '有 d 电子的金属', jump: 'beta-hydride', dE: { P: 0.3 }, text: '逆反应就是 β-氢消除。对简单的烯烃，有 d 电子、有空位的金属常常偏向消除一侧。' },
      ],
    },
  ],
  caveats: [
    '烯烃配合物没有被直接观察到，它是不是真正的中间体、寿命多长，没有定论；图中画出它，是为了分清“配位”和“插入”两步（存在争议，待核实）。',
    '烯烃从 H 的外侧进入开口，还是从 H 与 Cl 之间进入，这里没有对照计算文献，图中只画了一种（待核实）。',
    'Zr 与 Cp、与烯烃之间画的是多个原子共同参与的键，不是普通的单键：每个 Cp⁻ 给三对电子，C=C 给一对。Cp 的负电荷标在环的中心。',
    'H、Cl、烷基都按离子法计为负离子。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
