import type { AtomDef, BondDef, Keyframe, LpDef, Reaction, ReactionBody, Vec3 } from '../../../engine/types.ts';
import { D2R, tet3, vadd, vfrom, vmul, vnorm } from '../../../engine/geom.ts';
import { crown, protonArrows, protonOrbs, water, waterLps, type Pos } from '../helpers.ts';

/*
 * 2 H2PO4− → H2P2O7(2−) + H2O, acid-catalysed (H3O+ = W in, V–H out).
 * PB at the origin: B1 (=O), B2 (O−), B3 (OH), leaving oxygen L (OH, on −x). X (O−) of PA enters along +x and becomes the bridge.
 * PA carries A1 (=O), A2 (OH, gives its proton Ha to V at the end), A3 (OH).
 *   default: concerted in-line displacement (loose or tight transition state)     meta: water leaves first → metaphosphate HPO3
 * Lengths (Å): P=O 1.48, P–O− 1.50, P–OH 1.58, P–O(bridge) 1.61.
 */
const oh = (k: string, O: Vec3, d: Vec3, side: Vec3): Pos => ({ [k]: O, [k + 'h']: vfrom(O, vadd(vmul(vnorm(d), 0.4), vmul(vnorm(side), 0.92)), 0.97) });
const LU: Vec3 = vnorm([-0.45, 0.89, 0]);
/** th: angle of B1–B3 from +x; l: P–L; hl, w: L–HL, L–W; x: P–X; ang: direction X→PA from +x; ra: X–PA; ha, v: A2–Ha, A2–V */
interface G { th: number; l: number; hl: number; w: number; x: number; ang: number; ra: number; ha: number; v: number }
function frame(g: G): Pos {
  const X: Vec3 = [g.x, 0, 0];
  const u: Vec3 = [Math.cos(g.ang * D2R), Math.sin(g.ang * D2R), 0];
  const PA = vfrom(X, u, g.ra);
  const t = tet3(u, [Math.sin(g.ang * D2R), -Math.cos(g.ang * D2R), 0], 0);
  const b = crown(3, g.th, 0);
  const L: Vec3 = [-g.l, 0, 0];
  const A2 = vfrom(PA, t[0], 1.58);
  const VU: Vec3 = vnorm(vadd(vmul(t[0], 0.4), vmul([-0.6, -0.8, 0], 0.92)));
  return {
    PB: [0, 0, 0], X, PA, B1: vmul(b[0], 1.48), B2: vmul(b[1], 1.5), ...oh('B3', vmul(b[2], 1.57), b[2], [-0.5, -0.3, -0.8]),
    ...oh('L', L, [-1, 0, 0], [-0.1, -0.7, 0.7]), HL: vfrom(L, LU, g.hl), ...water('W', vfrom(L, LU, g.w), vmul(LU, -1), 20, [0, 0, 1]),
    A2, Ha: vfrom(A2, VU, g.ha), ...water('V', vfrom(A2, VU, g.v), vmul(VU, -1), 40, [0, 0, 1]), A1: vfrom(PA, t[1], 1.48), ...oh('A3', vfrom(PA, t[2], 1.58), t[2], [0.3, 0.9, 0.2]),
  };
}
const F: Pos[] = [
  frame({ th: 70.5, l: 1.6, hl: 1.6, w: 2.6, x: 3.5, ang: 40, ra: 1.5, ha: 0.97, v: 2.8 }),
  frame({ th: 71, l: 1.66, hl: 1.21, w: 2.42, x: 3.5, ang: 40, ra: 1.5, ha: 0.97, v: 2.8 }),
  frame({ th: 74, l: 1.78, hl: 1.0, w: 2.7, x: 3.2, ang: 42, ra: 1.5, ha: 0.97, v: 2.8 }),
  frame({ th: 89, l: 2.15, hl: 0.98, w: 2.8, x: 2.1, ang: 46, ra: 1.55, ha: 0.98, v: 2.7 }),
  frame({ th: 109, l: 3.4, hl: 0.97, w: 2.9, x: 1.61, ang: 48, ra: 1.63, ha: 1.0, v: 2.62 }),
  frame({ th: 109, l: 3.5, hl: 0.97, w: 2.9, x: 1.61, ang: 48, ra: 1.62, ha: 1.21, v: 2.42 }),
  frame({ th: 109.5, l: 3.6, hl: 0.97, w: 2.9, x: 1.61, ang: 48, ra: 1.61, ha: 1.65, v: 2.64 }),
];
/* dissociative path: L leaves before X arrives */
const M: Pos[] = [
  F[0], F[1],
  frame({ th: 73, l: 1.8, hl: 1.0, w: 2.7, x: 3.6, ang: 40, ra: 1.5, ha: 0.97, v: 2.8 }),
  frame({ th: 82, l: 2.4, hl: 0.98, w: 2.8, x: 3.5, ang: 41, ra: 1.5, ha: 0.97, v: 2.8 }),
  frame({ th: 90, l: 3.4, hl: 0.97, w: 2.9, x: 3.3, ang: 42, ra: 1.5, ha: 0.97, v: 2.8 }),
  frame({ th: 98, l: 3.5, hl: 0.97, w: 2.9, x: 2.3, ang: 45, ra: 1.54, ha: 0.98, v: 2.7 }),
  F[4], F[5], F[6],
];

const atoms: AtomDef[] = [
  { id: 'PB', el: 'P' }, { id: 'PA', el: 'P' }, ...['X', 'B1', 'B2', 'B3', 'L', 'A1', 'A2', 'A3', 'W', 'V'].map((id) => ({ id, el: 'O' })), ...['B3h', 'Lh', 'HL', 'Ha', 'A3h', 'Wa', 'Wb', 'Va', 'Vb'].map((id) => ({ id, el: 'H' })),
];
const bonds: BondDef[] = [
  { a: 'PB', b: 'B1', o: 2 }, { a: 'PB', b: 'B2', o: 1 }, { a: 'PB', b: 'B3', o: 1 }, { a: 'B3', b: 'B3h', o: 1 }, { a: 'PB', b: 'L', o: 1 }, { a: 'L', b: 'Lh', o: 1 }, { a: 'L', b: 'HL', o: 0 }, { a: 'W', b: 'HL', o: 1 },
  { a: 'PB', b: 'X', o: 0 }, { a: 'PA', b: 'X', o: 1 }, { a: 'PA', b: 'A1', o: 2 }, { a: 'PA', b: 'A2', o: 1 }, { a: 'A2', b: 'Ha', o: 1 }, { a: 'V', b: 'Ha', o: 0 }, { a: 'PA', b: 'A3', o: 1 }, { a: 'A3', b: 'A3h', o: 1 },
  ...['W', 'V'].flatMap((k) => [{ a: k, b: k + 'a', o: 1 }, { a: k, b: k + 'b', o: 1 }]),
];
const term = (k: string, p: string, n: 2 | 3): LpDef[] => [0, 120, 240].map((az, i) => ({ id: k + 'l' + i, atom: k, away: p, ang: 68, az, ...(i >= n ? { on: 0 } : {}) }) as LpDef);
const hyd = (k: string, p: string, h: string): LpDef[] => [0, 1].map((i) => ({ id: k + 'l' + i, atom: k, tet: [p, h] as [string, string], k: i as 0 | 1 }));
const lps: LpDef[] = [
  ...term('B1', 'PB', 2), ...term('B2', 'PB', 3), ...hyd('B3', 'PB', 'B3h'), ...term('A1', 'PA', 2), ...hyd('A3', 'PA', 'A3h'), ...hyd('A2', 'PA', 'Ha'), { id: 'a2h', atom: 'A2', toward: 'Ha', on: 0 },
  { id: 'L1', atom: 'L', toward: 'HL' }, { id: 'L2', atom: 'L', opp: ['PB', 'Lh', 'HL'] }, { id: 'lx', atom: 'L', toward: 'PB', on: 0 },
  { id: 'x1', atom: 'X', toward: 'PB' }, { id: 'x2', atom: 'X', tet: ['PA', 'PB'], k: 0 }, { id: 'x3', atom: 'X', tet: ['PA', 'PB'], k: 1 }, ...waterLps('W', 'HL', 0), ...waterLps('V', 'Ha'),
];
const free = { lpSpec: { L1: { opp: ['HL', 'Lh', 'PB'] }, L2: { opp: ['HL', 'Lh', 'PB'] } } };

const start: Keyframe[] = [
  {
    title: '反应物：两个 H₂PO₄⁻ 与 H₃O⁺', ep: 0, pos: F[0], q: { X: '−', B2: '−', W: '+' }, arrows: ['LHL', 'WHL'], orbs: ['pl'],
    text: '两个离子都带负电荷，互相排斥，P 又被四个氧包围，直接反应很慢。酸先把其中一个 OH 质子化。', orb: 'OH 上氧的孤对电子与 H₃O⁺ 的 O–H σ* 同相重叠。',
  },
  { title: '过渡态 1：OH 得到质子', ts: true, ep: 0.12, pos: F[1], q: { X: '−', B2: '−', W: 'δ+', L: 'δ+' }, arrows: ['LHL', 'WHL'], orbs: ['pl'], bonds: { 'L-HL': 0.5, 'W-HL': 0.5 }, lp: { L1: 0.5, W1: 0.5 }, text: '质子转移很快。', orb: 'O–H 的电子对留在水上。' },
];
const finish = (e: [number, number]): Keyframe[] => [
  {
    title: 'H₃P₂O₇⁻ 与 H₂O', ep: e[0], pos: F[4], q: { B2: '−' }, arrows: ['VHa', 'A2Ha'], orbs: ['pv'], bonds: { 'PB-X': 1, 'PB-L': 0 }, lp: { x1: 0, lx: 1 }, ...free,
    text: '两个磷由桥氧连起来，得到 P–O–P（磷酸酐键）。', orb: '溶剂水的孤对电子与 P–O–H 的 O–H σ* 同相重叠。',
  },
  { title: '最后的过渡态：失去质子', ts: true, ep: e[1], pos: F[5], q: { B2: '−', A2: 'δ−', V: 'δ+' }, arrows: ['VHa', 'A2Ha'], orbs: ['pv'], bonds: { 'A2-Ha': 0.5, 'V-Ha': 0.5 }, lp: { a2h: 0.5, V1: 0.5 }, text: '质子交还给溶剂。', orb: 'O–H 的电子对留在氧上。' },
  {
    title: '产物：H₂P₂O₇²⁻、H₂O 与 H₃O⁺', ep: 1, pos: F[6], q: { B2: '−', A2: '−', V: '+' }, bonds: { 'A2-Ha': 0, 'V-Ha': 1 }, lp: { a2h: 1, V1: 0 },
    text: '净结果是两个 H₂PO₄⁻ 脱去一分子水，H⁺ 复原。在水溶液中产物的能量更高，所以平衡偏向磷酸根；要得到焦磷酸盐，得加热赶走水。ATP 的水解就是这个反应反过来走。',
  },
];

const meta: Partial<ReactionBody> = {
  equation: '2H₂PO₄⁻ ⇌ H₂P₂O₇²⁻ + H₂O（解离的极限：先生成偏磷酸 HPO₃）',
  keyframes: [
    ...start,
    { title: 'P–OH₂⁺ 形成', ep: 0.24, pos: M[2], q: { X: '−', B2: '−', L: '+' }, arrows: ['lv', 'pi'], bonds: { 'L-HL': 1, 'W-HL': 0 }, lp: { L1: 0, W1: 1 }, text: '离去基团变成了水。氧上的负电荷可以把水推出去。' },
    {
      title: '过渡态 2：水先离开', ts: true, ep: 0.38, pos: M[3], q: { X: '−', B2: 'δ−', L: 'δ+' }, arrows: ['lv', 'pi'], bonds: { 'PB-L': 0.4, 'PB-B2': 1.5 }, lp: { lx: 0.5, B2l2: 0.5 },
      text: 'P–O 键先断开，亲核试剂还在远处。氧的孤对电子补给 P，稳定了过渡态。',
    },
    {
      title: '偏磷酸 HPO₃', ep: 0.5, pos: M[4], q: { X: '−' }, arrows: ['at', 'ip'], orbs: ['add'], bonds: { 'PB-L': 0, 'PB-B2': 2 }, lp: { lx: 1, B2l2: 0 }, ...free,
      text: '三个氧与 P 在同一平面上，P 的正电荷很强，寿命极短，几乎一生成就被旁边的亲核试剂抓住。', orb: '亲核试剂氧的孤对电子（HOMO）与 P=O 的 π*（LUMO，在 P 上的瓣较大）同相重叠，方向垂直于分子平面。',
    },
    { title: '过渡态 3：另一个磷酸根加成', ts: true, ep: 0.62, pos: M[5], q: { X: 'δ−', B2: 'δ−' }, arrows: ['at', 'ip'], orbs: ['add'], bonds: { 'PB-X': 0.4, 'PB-B2': 1.5 }, lp: { x1: 0.6, B2l2: 0.5 }, text: '氧从平面的一侧接上去，能垒很低。', orb: '电子流进 P=O 的 π*。' },
    ...finish([0.78, 0.88]).map((k, i) => (i === 0 ? { ...k, bonds: { 'PB-X': 1, 'PB-B2': 1 }, lp: { x1: 0, B2l2: 1 } } : k)),
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.25, type: 'R', label: '2H₂PO₄⁻' }, { id: 'TS1', x: 0.12, E: 0.44, type: 'TS', label: '质子化‡' }, { id: 'I1', x: 0.24, E: 0.38, type: 'I', label: 'P–OH₂⁺' }, { id: 'TS2', x: 0.38, E: 0.9, type: 'TS', label: '失水‡' },
      { id: 'IM', x: 0.5, E: 0.76, type: 'I', label: 'HPO₃' }, { id: 'TSM', x: 0.62, E: 0.82, type: 'TS', label: '加成‡' }, { id: 'I2', x: 0.78, E: 0.42, type: 'I', label: 'H₃P₂O₇⁻' }, { id: 'TS3', x: 0.88, E: 0.47, type: 'TS', label: '失质子‡' }, { id: 'P', x: 1, E: 0.36, type: 'P', label: 'H₂P₂O₇²⁻' },
    ],
  },
};

const rx: Reaction = {
  id: 'phosphate-condensation',
  module: 'condensation',
  equation: '2H₂PO₄⁻ ⇌ H₂P₂O₇²⁻ + H₂O（H⁺ 催化）',
  netCharge: -1,
  view: { target: [0.2, 0, 0], dir: [0.12, 0.2, 1], dist: 14 },
  atoms, bonds, lps,
  orbitals: [
    {
      id: 'sn', nodes: [{ between: ['PB', 'L'], r: 0.7 }],
      lobes: [
        { at: 'X', toward: 'PB', len: 1.3, w: 0.85, ph: 1 }, { at: 'PB', dir: [1, 0, 0], len: 1.3, w: 0.9, ph: 1 }, { at: 'PB', dir: [-1, 0, 0], len: 0.65, w: 0.5, ph: -1 },
        { at: 'L', toward: 'PB', len: 0.7, w: 0.5, ph: 1 }, { at: 'L', away: 'PB', len: 0.95, w: 0.65, ph: -1 },
      ],
    },
    {
      id: 'add',
      lobes: [
        { at: 'X', toward: 'PB', len: 1.3, w: 0.85, ph: 1 }, { at: 'PB', dir: [1, 0, 0], len: 1.2, w: 0.85, ph: 1 }, { at: 'PB', dir: [-1, 0, 0], len: 1.2, w: 0.85, ph: -1 },
        { at: 'B2', dir: [1, 0, 0], len: 0.75, w: 0.5, ph: -1 }, { at: 'B2', dir: [-1, 0, 0], len: 0.75, w: 0.5, ph: 1 },
      ],
    },
    { id: 'pl', lobes: protonOrbs('W', 'HL', 'L', 0.85), nodes: [{ between: ['W', 'HL'], r: 0.5 }] }, { id: 'pv', lobes: protonOrbs('A2', 'Ha', 'V', 0.85), nodes: [{ between: ['A2', 'Ha'], r: 0.5 }] },
  ],
  arrows: [
    ...protonArrows('W', 'HL', 'L', 'L1', [-0.9, -0.45, 0]), { id: 'at', from: { lp: 'x1' }, to: { atom: 'PB' }, side: [0, 1, 0] }, { id: 'lv', from: { bond: ['PB', 'L'] }, to: { atom: 'L' }, side: [0, -1, 0] },
    { id: 'pi', from: { lp: 'B2l2' }, to: { bond: ['PB', 'B2'] }, side: [1, 0, 0] }, { id: 'ip', from: { bond: ['PB', 'B2'] }, to: { atom: 'B2' }, side: [-1, 0, 0] }, ...protonArrows('A2', 'Ha', 'V', 'V1', [0.8, -0.6, 0]),
  ],
  keyframes: [
    ...start,
    {
      title: 'P–OH₂⁺ 与 H₂PO₄⁻', ep: 0.3, pos: F[2], q: { X: '−', B2: '−', L: '+' }, arrows: ['at', 'lv'], orbs: ['sn'], bonds: { 'L-HL': 1, 'W-HL': 0 }, lp: { L1: 0, W1: 1 },
      text: '离去基团从 OH⁻ 变成了水。另一个磷酸根带负电荷的氧从背面靠近 P。', orb: 'O⁻ 的孤对电子（HOMO）沿 P–OH₂⁺ 的延长线，与它的 σ*（LUMO）同相重叠。',
    },
    {
      title: '过渡态 2：进攻与离去', ts: true, ep: 0.52, pos: F[3], q: { X: 'δ−', L: 'δ+', B2: '−' }, arrows: ['at', 'lv'], orbs: ['sn'], bonds: { 'PB-X': 0.5, 'PB-L': 0.5 }, lp: { x1: 0.5, lx: 0.5 },
      text: '三角双锥形，进来的氧、P 和离开的水在一条直线上，P 的构型翻转。这一步决定速率。', orb: '电子流进 σ*，P–OH₂ 键断开。',
    },
    ...finish([0.74, 0.86]),
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.25, type: 'R', label: '2H₂PO₄⁻' }, { id: 'TS1', x: 0.12, E: 0.44, type: 'TS', label: '质子化‡' }, { id: 'I1', x: 0.3, E: 0.38, type: 'I', label: 'P–OH₂⁺' }, { id: 'TS2', x: 0.52, E: 0.88, type: 'TS', label: '取代‡' },
      { id: 'I2', x: 0.74, E: 0.42, type: 'I', label: 'H₃P₂O₇⁻' }, { id: 'TS3', x: 0.86, E: 0.47, type: 'TS', label: '失质子‡' }, { id: 'P', x: 1, E: 0.36, type: 'P', label: 'H₂P₂O₇²⁻' },
    ],
  },
  variantFactor: 'lim',
  variants: { meta },
  factors: [
    {
      id: 'lim', label: '先成键还是先断键',
      options: [
        { label: '同时进行', text: '进攻与离去在同一个过渡态里完成。真实的过渡态介于两个极限之间：新键形成得多、旧键断得少，称为偏缔合；反过来称为偏解离。' },
        { label: '解离的极限', variant: 'meta', text: '水先离开，生成偏磷酸，再被亲核试剂抓住。水溶液中一般认为没有寿命足够长的游离偏磷酸根。' },
      ],
    },
    {
      id: 'dir', label: '反应的方向',
      options: [
        { label: '在水溶液中', text: '水大量存在，水解有利。但能垒很高，中性水中 P–O–P 键可以保存很久，ATP 因此能储存在细胞里，由酶来控制何时水解。' },
        { label: '加热、除去水', dE: { P: -0.2, I2: -0.1, TS3: -0.1 }, text: '水蒸气离开体系，平衡移向缩合。加热 NaH₂PO₄ 得到焦磷酸盐，再加热得到更长的多磷酸盐。' },
      ],
    },
    {
      id: 'cat', label: '怎样降低能垒',
      options: [
        { label: '酸', text: '使离去基团变成水，并减少负电荷。' },
        { label: '不加催化剂', dE: { TS2: 0.1 }, text: '离开的是 OH⁻，两个负离子又互相排斥，反应极慢。' },
        { label: '酶与 Mg²⁺', dE: { TS2: -0.22 }, text: 'Mg²⁺ 与带负电的氧配位，抵消电荷；酶把两个反应物摆成一条直线，并给出或接受质子。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：磷酰基转移的过渡态偏缔合还是偏解离，随底物、溶剂和酶而变，实验数据有时两种解释都说得通；图中的两条路径是便于比较的画法（待核实）。',
    '生物化学教材常把磷酰基转移画成经过五配位（三角双锥）的中间体；图中把它画成过渡态，两者的几何形状相同，区别只在寿命。',
    'P 上的负电荷其实分散在几个氧上，图中只画一个共振式。',
    '水溶液中产物能量略高于反应物，图中只示意方向；键长取典型值，能量图为定性示意。',
  ],
};
export default rx;
