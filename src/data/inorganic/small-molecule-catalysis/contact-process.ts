import type { AtomDef, BondDef, CycleDef, Keyframe, LpDef, LpMode, MetalState, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, tet3, vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { d4, sigmaStar, type Pos } from '../helpers.ts';

/*
 * 2 SO2 + O2 → 2 SO3 on a V–O–V unit, O=V(OH)2–O–V(OH)2=O (each OH stands for an O of sulfate in the pyrosulfate melt).
 *   default: SO2 takes the bridging O → 2 V(IV); O2 binds to one V(IV) (superoxo), then to both (peroxo, 2 V(V)); a second SO2 takes one O.
 *   variant 'sulfite': SO2 is held as a bridging sulfite, V stays +5; O2 displaces SO3 and leaves the same peroxo complex.
 * V–O bonds are counted as shared bonds (V neutral on paper), so the oxidation state is the number of V–O bonds.
 * Lengths (Å): V=O 1.58, V–OH 1.77, V–O(bridge) 1.79, V–O(peroxo) 1.86, O–O 1.21 / 1.32 / 1.45, S–O 1.43.
 */
const X: Vec3 = [1, 0, 0];
const MX: Vec3 = [-1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];

/** the V2 unit: both V at ±x; th = angle of the inner V–O bond above the V···V line */
function unit(x: number, th: number): Pos {
  const p: Pos = {};
  ([[1, -1], [2, 1]] as const).forEach(([k, s]) => {
    const V: Vec3 = [s * x, 0, 0];
    const d: Vec3 = [-s * Math.cos(th * D2R), Math.sin(th * D2R), 0];
    const t = tet3(vmul(d, -1), [s * 0.4, 1, 0]);
    p[`V${k}`] = V;
    p[`T${k}`] = vfrom(V, t[0], 1.58);
    [t[1], t[2]].forEach((u, i) => {
      const o = vfrom(V, u, 1.77);
      p[`P${k}${'ab'[i]}`] = o;
      p[`H${k}${'ab'[i]}`] = vfrom(o, vadd(vmul(u, 0.55), [s * 0.75, -0.25, 0]), 0.97);
    });
  });
  return p;
}
/** SO2 number k with S at `S`, lone pair (or third O) along u, the two O spread along ±v */
function so2(k: 1 | 2, S: Vec3, u: Vec3, v: Vec3, h = 59.75, r = 1.43): Pos {
  const [U, W] = [vnorm(u), vnorm(v)];
  const o = (s: number) => vfrom(S, vadd(vmul(U, -Math.cos(h * D2R)), vmul(W, s * Math.sin(h * D2R))), r);
  return { [`S${k}`]: S, [`O${k}a`]: o(1), [`O${k}b`]: o(-1) };
}
const third = (S: Vec3, u: Vec3): Vec3 => vfrom(S, u, 1.42);
const D: Vec3 = [0, -1, 0];
const OB: Vec3 = [0, 0.76, 0];
/* waiting and leaving places */
const W2: Vec3 = [4.1, 3.7, -0.3];
const w2 = so2(2, W2, [-0.8, -0.6, 0], [0.6, -0.8, 0]);
const o2w: Pos = { Ox: [-4.3, 2.95, 0], Oy: [-3.3, 3.63, 0] };
const o2v: Pos = { Ox: [-4.0, 2.7, -2.2], Oy: [-2.87, 3.13, -2.2] };
const G1: Vec3 = [-0.6, 5.7, 0];
const so3a: Pos = { ...so2(1, G1, D, X, 60, 1.42), Ob: third(G1, D) };
const G2: Vec3 = [3.6, 3.9, -0.4];
const U2: Vec3 = vnorm([-0.75, -0.65, 0.1]);
/* the peroxo ligand and the second SO2 */
const PX: Vec3 = [-0.635, 1.22, 0.35];
const PY: Vec3 = [0.635, 1.22, -0.35];
const A2: Vec3 = vnorm([0.62, 0.78, -0.16]);

const S1a: Vec3 = [0, 3.7, 0];
const F: Pos[] = [
  { ...unit(1.62, 25), Ob: OB, ...so2(1, S1a, D, X), ...w2, ...o2w },
  { ...unit(1.78, 30), Ob: [0, 1.05, 0], ...so2(1, [0, 2.85, 0], D, X, 60, 1.43), ...w2, ...o2w },
  { ...unit(1.95, 34), ...so3a, ...w2, ...o2w },
  { ...unit(1.98, 36), ...so3a, ...w2, Ox: [-0.95, 1.75, 0.15], Oy: [0.1, 2.44, 0] },
  { ...unit(2.0, 40), ...so3a, ...w2, Ox: [-0.72, 1.33, 0.2], Oy: [0.42, 1.98, 0] },
  { ...unit(2.0, 40), ...so3a, ...w2, Ox: [-0.68, 1.27, 0.28], Oy: [0.6, 1.62, -0.15] },
  { ...unit(2.0, 41), ...so3a, ...w2, Ox: PX, Oy: PY },
  { ...unit(1.86, 32), ...so3a, Ox: [-0.3, 1.0, 0.2], Oy: [0.95, 1.65, -0.35], ...so2(2, vfrom([0.95, 1.65, -0.35], A2, 1.8), vmul(A2, -1), [0.5, -0.4, 0.8]) },
  { ...unit(1.62, 25), ...so3a, Ox: OB, Oy: third(G2, U2), ...so2(2, G2, U2, [0.65, -0.75, 0], 60, 1.42) },
];
/* variant: bridging sulfite V1–Ob–S1–O1a–V2 */
const SF: Vec3 = [0.05, 2.1, 0.1];
const sulf = (S: Vec3, ob: Vec3, o1: Vec3, o3: Vec3): Pos => ({ S1: S, Ob: ob, O1a: o1, O1b: o3 });
const V1: Pos[] = [
  { ...F[0], ...o2v },
  { ...unit(1.8, 34), ...w2, ...o2v, ...sulf([0.12, 2.5, 0.05], [-0.4, 0.98, 0.05], [1.4, 1.95, 0], [-0.62, 3.6, 0.35]) },
  { ...unit(2.15, 40), ...w2, ...o2v, ...sulf(SF, [-0.98, 1.27, 0.35], [1.12, 1.24, 0.3], [0.0, 3.42, 0.62]) },
  { ...unit(2.1, 42), ...w2, Ox: [-0.66, 1.3, -0.8], Oy: [0.66, 1.3, -0.85], ...sulf([-0.2, 3.35, 0.8], [-1.15, 2.3, 0.65], [1.0, 2.6, 0.75], [-0.45, 4.68, 1.15]) },
  F[6], F[7], F[8],
];

const PO = [1, 2].flatMap((k) => ['a', 'b'].map((s) => `${k}${s}`));
const atoms: AtomDef[] = [
  { id: 'V1', el: 'V' }, { id: 'V2', el: 'V' }, { id: 'Ob', el: 'O' }, { id: 'T1', el: 'O' }, { id: 'T2', el: 'O' },
  ...[1, 2].flatMap((k) => [{ id: `S${k}`, el: 'S' }, { id: `O${k}a`, el: 'O' }, { id: `O${k}b`, el: 'O' }]), { id: 'Ox', el: 'O' }, { id: 'Oy', el: 'O' },
  ...PO.flatMap((s) => [{ id: `P${s}`, el: 'O' }, { id: `H${s}`, el: 'H' }]),
];
const bonds: BondDef[] = [
  { a: 'V1', b: 'Ob', o: 1 }, { a: 'V2', b: 'Ob', o: 1 }, { a: 'V1', b: 'T1', o: 2 }, { a: 'V2', b: 'T2', o: 2 }, { a: 'S1', b: 'Ob', o: 0 }, { a: 'V2', b: 'O1a', o: 0 },
  ...[1, 2].flatMap((k) => [{ a: `S${k}`, b: `O${k}a`, o: 2 }, { a: `S${k}`, b: `O${k}b`, o: 2 }]),
  { a: 'Ox', b: 'Oy', o: 2 }, { a: 'V1', b: 'Ox', o: 0 }, { a: 'V2', b: 'Oy', o: 0 }, { a: 'V2', b: 'Ox', o: 0 }, { a: 'S2', b: 'Oy', o: 0 },
  ...PO.flatMap((s) => [{ a: `V${s[0]}`, b: `P${s}`, o: 1 }, { a: `P${s}`, b: `H${s}`, o: 1 }]),
];
/** the two lone pairs of an oxygen: end of a bond to `x`, or between two neighbours */
const end = (id: string, x: string, hint: Vec3 = Z): Record<string, LpMode> => ({ [`${id}1`]: { away: x, ang: 60, az: 0, hint }, [`${id}2`]: { away: x, ang: 60, az: 180, hint } });
const two = (id: string, x: string, y: string): Record<string, LpMode> => ({ [`${id}1`]: { tet: [x, y], k: 0 }, [`${id}2`]: { tet: [x, y], k: 1 } });
const defs = (atom: string, m: Record<string, LpMode>): LpDef[] => Object.entries(m).map(([id, s]) => ({ id, atom, ...s }) as LpDef);
const lps: LpDef[] = [
  ...defs('Ob', two('Ob', 'V1', 'V2')), ...defs('T1', end('T1', 'V1')), ...defs('T2', end('T2', 'V2')),
  ...['1a', '1b'].flatMap((s) => defs(`O${s}`, end(`O${s}`, 'S1', X))), ...['2a', '2b'].flatMap((s) => defs(`O${s}`, end(`O${s}`, 'S2', X))),
  ...defs('Ox', end('Ox', 'Oy', Y)), ...defs('Oy', end('Oy', 'Ox', Y)), ...PO.flatMap((s) => defs(`P${s}`, two(`P${s}`, `V${s[0]}`, `H${s}`))),
  { id: 's1', atom: 'S1', opp: ['O1a', 'O1b'] }, { id: 's2', atom: 'S2', opp: ['O2a', 'O2b'] },
  { id: 'e1', atom: 'V1', dir: [0.72, 0.69, 0], e: 1, on: 0 }, { id: 'e2', atom: 'V2', dir: [-0.72, 0.69, 0], e: 1, on: 0 }, { id: 'r', atom: 'Oy', toward: 'V2', e: 1, on: 0 },
];
const v5: MetalState = { ox: 5, d: 0, ve: 10, unpaired: 0, why: 'V(V) 没有 d 电子，靠很强的 V–O 键稳定，不遵守 18 电子规则' };
const v4: MetalState = { ox: 4, d: 1, ve: 9, unpaired: 1, why: 'V(IV) 是 d¹，与氧配体成键，不遵守 18 电子规则；图中还空着一个位置，可以结合 O₂' };
const both5 = { V1: v5, V2: v5 };

/* peroxo complex + second SO2 → V–O–V + SO3, shared by both paths */
const tail = (e: number): Keyframe[] => [
  {
    title: `过渡态 ${e}：第二个 SO₂ 取走过氧的一个 O`, ts: true, ep: 0.86, pos: F[7], arrows: ['q1', 'q2', 'q3'], orbs: ['per'], bonds: { 'Ox-Oy': 0.5, 'S2-Oy': 0.6, 'V2-Oy': 0.5, 'V2-Ox': 0.5 }, lp: { s2: 0.5 },
    text: 'S 的孤对电子进攻一个 O，较弱的 O–O 键同时断开。', orb: '电子进入 O–O 的 σ*，O–O 键断开，S–O 键形成。',
  },
  {
    title: '第二个 SO₃，V–O–V 复原', ep: 1, pos: F[8], metals: both5, bonds: { 'Ox-Oy': 0, 'S2-Oy': 2, 'V2-Oy': 0, 'V2-Ox': 1 }, lp: { s2: 0 }, lpSpec: { ...two('Ox', 'V1', 'V2'), ...end('Oy', 'S2', X) },
    text: '留下的那个 O 正好补上桥的位置，催化剂复原。一个循环消耗两个 SO₂ 和一个 O₂，生成两个 SO₃。',
  },
];

const cyc = (nodes: [string, string, string, number][], steps: string[]): CycleDef => ({ title: '催化循环', nodes: nodes.map(([id, label, ox, ep]) => ({ id, label, ox, ep })), steps });

const sulfite: Partial<ReactionBody> = {
  keyframes: [
    { title: '起点：V(V)–O–V(V) 与 SO₂', ep: 0, pos: V1[0], metals: both5, arrows: ['k1', 'k2', 'k3'], orbs: ['la'], text: '这条路径中，SO₂ 不取走 O，而是插进 V–O–V，变成桥连的亚硫酸根。', orb: '桥 O 的孤对电子与 SO₂ 的 LUMO（π*，在 S 上最大）同相重叠。这里 SO₂ 是 Lewis 酸。' },
    { title: '过渡态 1：SO₂ 插入', ts: true, ep: 0.14, pos: V1[1], arrows: ['k1', 'k2', 'k3'], orbs: ['la'], bonds: { 'S1-Ob': 0.5, 'V2-Ob': 0.5, 'V2-O1a': 0.5, 'S1-O1a': 1.5 }, text: 'S–O 键形成。SO₂ 的一个 O 接到右边的 V 上，原来的 V–O 键断开。', orb: '电子从桥 O 流向 S。' },
    {
      title: '亚硫酸根配合物：V 仍是 +5', ep: 0.28, pos: V1[2], metals: both5, arrows: ['m1', 'm2', 'm3', 'm4'], bonds: { 'S1-Ob': 1, 'V2-Ob': 0, 'V2-O1a': 1, 'S1-O1a': 1 },
      lpSpec: { ...two('Ob', 'V1', 'S1'), ...two('O1a', 'S1', 'V2'), s1: { opp: ['O1a', 'O1b', 'Ob'] } }, text: '亚硫酸根桥连两个 V。S 还带着一对孤对电子，V 的氧化态没有变。',
    },
    {
      title: '过渡态 2：O₂ 进入，SO₃ 离开', ts: true, ep: 0.5, pos: V1[3], arrows: ['m1', 'm2', 'm3', 'm4'], bonds: { 'V1-Ob': 0.5, 'V2-O1a': 0.5, 'S1-Ob': 1.5, 'S1-O1a': 1.5, 'Ox-Oy': 1.5, 'V1-Ox': 0.5, 'V2-Oy': 0.5 }, lp: { s1: 0.5 },
      text: '亚硫酸根失去两个电子，变成 SO₃；O₂ 得到两个电子，变成过氧根。电子经过 V 转移，图中合并成一步。',
    },
    {
      title: '过氧配合物与第一个 SO₃', ep: 0.72, pos: V1[4], metals: both5, arrows: ['q1', 'q2', 'q3'], orbs: ['per'], bonds: { 'V1-Ob': 0, 'V2-O1a': 0, 'S1-Ob': 2, 'S1-O1a': 2, 'Ox-Oy': 1, 'V1-Ox': 1, 'V2-Oy': 1 }, lp: { s1: 0 },
      lpSpec: { ...end('Ob', 'S1', X), ...end('O1a', 'S1', X), ...two('Ox', 'V1', 'Oy'), ...two('Oy', 'V2', 'Ox') }, text: '得到与另一条路径相同的过氧配合物。整个过程中 V 一直是 +5。', orb: '第二个 SO₂ 的孤对电子与 O–O 的 σ* 同相重叠。',
    },
    ...tail(3),
  ],
  profile: {
    points: [
      { id: 'ox', x: 0, E: 0.6, type: 'R', label: 'V(V)–O–V(V)' }, { id: 'T1', x: 0.14, E: 0.74, type: 'TS', label: 'SO₂ 插入‡' }, { id: 'sul', x: 0.28, E: 0.52, type: 'I', label: '亚硫酸根' }, { id: 'T2', x: 0.5, E: 0.92, type: 'TS', label: 'O₂ 进入‡' },
      { id: 'per', x: 0.72, E: 0.36, type: 'I', label: '过氧' }, { id: 'T4', x: 0.86, E: 0.58, type: 'TS', label: '第二次转移‡' }, { id: 'P', x: 1, E: 0.2, type: 'P', label: 'V–O–V + 2SO₃' },
    ],
  },
  cycle: cyc([['a', 'V–O–V', 'V(V)', 0], ['b', '亚硫酸根桥', 'V(V)', 0.28], ['c', '过氧桥', 'V(V)', 0.72]], ['+ SO₂', '+ O₂，放出 SO₃', '+ SO₂，放出 SO₃']),
};

const rx: Reaction = {
  id: 'contact-process',
  module: 'small-molecule-catalysis',
  equation: '2SO₂ + O₂ ⇌ 2SO₃（V₂O₅ / K₂S₂O₇ 熔体）',
  netCharge: 0,
  view: { target: [0, 2.3, 0], dir: [0.1, 0.16, 1], dist: 16 },
  atoms, bonds, lps,
  spectators: PO.flatMap((s) => [`P${s}`, `H${s}`]),
  truncated: Object.fromEntries(PO.map((s) => [`P${s}`, '硫酸根（用 OH 代替）'])),
  simplified: '催化剂只画出一个含两个 V 的单元。熔体中 V 周围的硫酸根用 OH 代替，V 的配位数也比实际少；K⁺ 和 SiO₂ 载体没有画出。',
  orbitals: [
    {
      id: 'ox', nodes: [{ between: ['V1', 'Ob'], r: 0.55 }, { between: ['V2', 'Ob'], r: 0.55 }],
      lobes: [
        { at: 'S1', toward: 'Ob', len: 1.35, w: 0.9, ph: 1 }, { at: 'Ob', toward: 'S1', len: 1.0, w: 0.7, ph: 1 }, { at: 'Ob', away: 'S1', len: 0.9, w: 0.65, ph: -1 },
        ...d4('V1', [0.89, 0.45, 0], [-0.45, 0.89, 0], 1, 1.05, 0.6), ...d4('V2', [-0.89, 0.45, 0], [0.45, 0.89, 0], 1, 1.05, 0.6),
      ],
    },
    {
      id: 'o2', nodes: [{ between: ['Ox', 'Oy'], r: 0.55 }],
      lobes: [
        ...d4('V1', [0.62, 0.78, 0], [-0.78, 0.62, 0], 1, 1.2, 0.65), { at: 'Ox', toward: 'V1', len: 1.05, w: 0.7, ph: 1 }, { at: 'Ox', away: 'V1', len: 1.0, w: 0.68, ph: -1 },
        { at: 'Oy', dir: [0.5, -0.87, 0], len: 1.0, w: 0.68, ph: -1 }, { at: 'Oy', dir: [-0.5, 0.87, 0], len: 1.0, w: 0.68, ph: 1 },
      ],
    },
    sigmaStar('per', 'S2', 'Oy', 'Ox', 0.85),
    { id: 'la', lobes: [{ at: 'Ob', toward: 'S1', len: 1.2, w: 0.8, ph: 1 }, { at: 'S1', toward: 'Ob', len: 1.25, w: 0.85, ph: 1 }, { at: 'S1', away: 'Ob', len: 1.0, w: 0.7, ph: -1 }] },
  ],
  arrows: [
    { id: 'a1', from: { lp: 's1' }, to: { atom: 'Ob' }, side: X }, { id: 'a2', from: { bond: ['V1', 'Ob'] }, to: { atom: 'V1' }, side: Y, half: true }, { id: 'a3', from: { bond: ['V2', 'Ob'] }, to: { atom: 'V2' }, side: Y, half: true },
    { id: 'b1', from: { lp: 'e1' }, to: { bond: ['V1', 'Ox'] }, side: MX, half: true }, { id: 'b2', from: { bond: ['Ox', 'Oy'] }, to: { bond: ['V1', 'Ox'] }, side: [-0.6, 0.8, 0], half: true }, { id: 'b3', from: { bond: ['Ox', 'Oy'] }, to: { atom: 'Oy' }, side: Y, half: true },
    { id: 'c1', from: { lp: 'e2' }, to: { bond: ['V2', 'Oy'] }, side: X, half: true }, { id: 'c2', from: { lp: 'r' }, to: { bond: ['V2', 'Oy'] }, side: Y, half: true },
    { id: 'q1', from: { lp: 's2' }, to: { atom: 'Oy' }, side: Y }, { id: 'q2', from: { bond: ['Ox', 'Oy'] }, to: { bond: ['Ox', 'V2'] }, side: D }, { id: 'q3', from: { bond: ['V2', 'Oy'] }, to: { bond: ['S2', 'Oy'] }, side: X },
    { id: 'k1', from: { lp: 'Ob1' }, to: { atom: 'S1' }, side: MX }, { id: 'k2', from: { bond: ['S1', 'O1a'] }, to: { atom: 'V2' }, side: X }, { id: 'k3', from: { bond: ['V2', 'Ob'] }, to: { atom: 'Ob' }, side: D },
    { id: 'm1', from: { bond: ['V1', 'Ob'] }, to: { bond: ['S1', 'Ob'] }, side: MX }, { id: 'm2', from: { bond: ['V2', 'O1a'] }, to: { bond: ['S1', 'O1a'] }, side: X }, { id: 'm3', from: { lp: 's1' }, to: { atom: 'V2' }, side: X, bend: 0.6 }, { id: 'm4', from: { bond: ['Ox', 'Oy'] }, to: { atom: 'V1' }, side: Y },
  ],
  keyframes: [
    {
      title: '起点：V(V)–O–V(V) 与 SO₂', ep: 0, pos: F[0], metals: both5, arrows: ['a1', 'a2', 'a3'], orbs: ['ox'],
      text: '工作温度下，V₂O₅ 溶在焦硫酸钾的熔体里，形成含 V–O–V 桥的配合物。图中只画这个核心。V 是 +5 价，没有 d 电子，是氧化剂。',
      orb: 'S 的孤对电子（HOMO）与 V–O 的反键空轨道在桥 O 处同相重叠。这个空轨道主要在 V 上，所以电子最后留在 V 上。',
    },
    {
      title: '过渡态 1：SO₂ 取走桥 O', ts: true, ep: 0.12, pos: F[1], arrows: ['a1', 'a2', 'a3'], orbs: ['ox'], bonds: { 'S1-Ob': 0.8, 'V1-Ob': 0.5, 'V2-Ob': 0.5 }, lp: { s1: 0.5, e1: 0.5, e2: 0.5 },
      text: 'S–O 键形成，两根 V–O 键断开。每根 V–O 键的两个电子中，一个留给 V，另一个用于 S=O 键。图中只画出留给 V 的那个。', orb: '电子进入反键轨道，V–O 键变弱。',
    },
    {
      title: '两个 V(IV) 与第一个 SO₃', ep: 0.26, pos: F[2], metals: { V1: v4, V2: v4 }, radicals: ['V1', 'V2'], arrows: ['b1', 'b2', 'b3'], orbs: ['o2'], bonds: { 'S1-Ob': 2, 'V1-Ob': 0, 'V2-Ob': 0 }, lp: { s1: 0, e1: 1, e2: 1 }, lpSpec: end('Ob', 'S1', X),
      text: 'S 从 +4 变成 +6，两个 V 各从 +5 变成 +4，各有一个 d 电子。催化剂被还原，需要 O₂ 把它氧化回去。', orb: 'V(IV) 的 d 单电子轨道与 O₂ 的 π* 同相重叠。',
    },
    {
      title: '过渡态 2：O₂ 与一个 V(IV) 结合', ts: true, ep: 0.4, pos: F[3], radicals: ['V2'], arrows: ['b1', 'b2', 'b3'], orbs: ['o2'], bonds: { 'V1-Ox': 0.5, 'Ox-Oy': 1.5 }, lp: { e1: 0.5, r: 0.5 },
      text: '按氧化还原机理，V(IV) 被 O₂ 氧化是慢的一步。实际上哪一步最慢还没有定论。', orb: '电子从 V 流进 O₂ 的 π*，O–O 键变弱。',
    },
    {
      title: '超氧中间体', ep: 0.52, pos: F[4], metals: { V1: v5, V2: v4 }, radicals: ['Oy', 'V2'], exceptions: { Oy: 'radical' }, arrows: ['c1', 'c2'], bonds: { 'V1-Ox': 1, 'Ox-Oy': 1 }, lp: { e1: 0, r: 1 }, lpSpec: { ...two('Ox', 'V1', 'Oy'), ...end('Oy', 'Ox', Z) },
      text: '左边的 V 给出一个电子，回到 +5。O₂ 变成超氧，末端的 O 还有一个单电子。',
    },
    { title: '过渡态 3：另一端与第二个 V 成键', ts: true, ep: 0.62, pos: F[5], arrows: ['c1', 'c2'], bonds: { 'V2-Oy': 0.5 }, lp: { e2: 0.5, r: 0.5 }, text: '两个单电子配对，形成第二根 V–O 键。' },
    {
      title: '过氧配合物：两个 V 都回到 +5', ep: 0.74, pos: F[6], metals: both5, arrows: ['q1', 'q2', 'q3'], orbs: ['per'], bonds: { 'V2-Oy': 1 }, lp: { e2: 0, r: 0 }, lpSpec: two('Oy', 'V2', 'Ox'),
      text: 'O₂ 一共得到两个电子，成为桥连的过氧根。O–O 键弱，容易把一个 O 交给还原剂。', orb: '第二个 SO₂ 的孤对电子与 O–O 的 σ* 同相重叠。',
    },
    ...tail(4),
  ],
  profile: {
    points: [
      { id: 'ox', x: 0, E: 0.6, type: 'R', label: 'V(V)–O–V(V)' }, { id: 'T1', x: 0.12, E: 0.82, type: 'TS', label: '取走 O‡' }, { id: 'red', x: 0.26, E: 0.5, type: 'I', label: '2V(IV)' }, { id: 'T2', x: 0.4, E: 0.92, type: 'TS', label: '结合 O₂‡' }, { id: 'so', x: 0.52, E: 0.6, type: 'I', label: '超氧' },
      { id: 'T3', x: 0.62, E: 0.68, type: 'TS', label: '成桥‡' }, { id: 'per', x: 0.74, E: 0.36, type: 'I', label: '过氧' }, { id: 'T4', x: 0.86, E: 0.58, type: 'TS', label: '第二次转移‡' }, { id: 'P', x: 1, E: 0.2, type: 'P', label: 'V–O–V + 2SO₃' },
    ],
  },
  cycle: cyc([['a', 'V–O–V', 'V(V)', 0], ['b', '两个分开的 V', 'V(IV)', 0.26], ['c', '超氧', 'V(V) / V(IV)', 0.52], ['d', '过氧桥', 'V(V)', 0.74]], ['+ SO₂，放出 SO₃', '+ O₂', '成桥', '+ SO₂，放出 SO₃']),
  variantFactor: 'path',
  variants: { sulfite },
  factors: [
    {
      id: 'path', label: '两种机理',
      options: [
        { label: 'V(V) / V(IV) 氧化还原', text: 'SO₂ 把 V(V) 还原成 V(IV)，O₂ 再把它氧化回来。450 °C 下的光谱数据符合这样的平衡：一个双核 V(V) 配合物与 SO₂ 生成两个 V(IV) 配合物和 SO₃。' },
        { label: '只有 V(V)：亚硫酸根与过氧', variant: 'sulfite', text: '依据 NMR 和动力学提出的机理。循环中只有三种双核 V(V) 配合物：氧桥、亚硫酸根桥和过氧桥。V(IV) 不在主循环中。' },
      ],
    },
    {
      id: 'K', label: '钾盐',
      options: [
        { label: '有：K₂SO₄ 助剂', text: '钾盐吸收 SO₃ 变成 K₂S₂O₇，在反应温度下是熔体。钒配合物溶在里面，气体也能溶入，反应较快。' },
        { label: '没有：纯 V₂O₅ 固体', dE: { T1: 0.1, T2: 0.16, T4: 0.1 }, text: '只能用固体表面的晶格氧，活性低得多。' },
      ],
    },
    {
      id: 'T', label: '温度',
      options: [
        { label: '适中', text: '速率和平衡都可以接受。工业上分几段反应，段间冷却，使转化率更高。' },
        { label: '太低', dE: { T1: 0.05, T2: 0.2, T4: 0.05 }, text: '各步变慢。V(IV) 还会以硫酸盐的形式从熔体中析出，可用的钒减少，活性突然下降。' },
        { label: '太高', dE: { P: 0.3, per: 0.12, T4: 0.12 }, text: '反应放热，气体分子数减少。升温使平衡退回 SO₂ 和 O₂，转化率下降。' },
      ],
    },
    {
      id: 'next', label: 'SO₃ 的去向',
      options: [
        { label: '用浓硫酸吸收', text: '直接通入水会形成很难收集的硫酸雾。工业上用 98% 的硫酸吸收 SO₃，得到 H₂S₂O₇，再加水变成硫酸。' },
        { label: '与水反应的机理', jump: 'so3-hydration', text: 'SO₃ 与水分子怎样变成 H₂SO₄，见另一个条目。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：活性钒物种和价态。一种看法是 V(V) 与 V(IV) 交替变化；另一种看法是主循环中只有双核的 V(V) 配合物，V(IV) 只是旁支，还会使催化剂失活。两条路径都可以在“两种机理”中切换。',
    '**存在争议**：最慢的一步。常见的说法是 O₂ 氧化 V(IV)（待核实），也有研究认为是 SO₃ 从熔体中逸出。图中把与 O₂ 有关的一步画得最高，只作示意。',
    'O₂ 分两步与 V 结合（先超氧，后过氧）是按一般规律画出的，没有找到直接的实验证据（待核实）。亚硫酸根路径中，O₂ 进入与 SO₃ 离开合并成了一步。',
    'O₂ 画成电子全部成对的 Lewis 结构；基态 O₂ 有两个未成对电子（三重态）。',
    'V–O 键按共用电子对计数，所以 V 上不标电荷。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
