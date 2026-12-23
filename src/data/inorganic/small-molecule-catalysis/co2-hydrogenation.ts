import type { AtomDef, BondDef, CycleDef, LinkDef, LpDef, MetalState, Reaction, Vec3 } from '../../../engine/types.ts';
import { D2R, fill2, vfrom } from '../../../engine/geom.ts';
import type { Pos } from '../helpers.ts';

/*
 * CO2 + H2 + OH− → HCO2− + H2O on [IrH3(PNP)], outer-sphere path (Crabtree 7e, Fig. 12.6 and Eq. (12.23)):
 *   1  Ir–H gives H− to the carbon of free CO2      2  formate leaves (16 e)
 *   3  H2 fills the site (η2-H2, 18 e)               4  OH− takes one H as H+, Ir keeps the other as H−
 * Ir at the origin. The active hydride on +y, trans to another hydride (−y); P on ±x, pyridine N on −z (behind), third hydride on +z.
 * PNP = 2,6-(R2PCH2)2C5H3N with R = isopropyl, drawn with PH2.
 * Lengths (Å): Ir–H 1.65 (trans to H), 1.60; Ir–P 2.28, Ir–N 2.10; CO2 1.16, HCO2− 1.25, C–H 1.12; H–H 0.74 → 0.85.
 */
const O: Vec3 = [0, 0, 0];
const xy = (t: number): Vec3 => [Math.cos(t * D2R), Math.sin(t * D2R), 0];
const PNP: Pos = (() => {
  const p: Pos = { Np: [0, 0, -2.1], C4: [0, 0, -4.87] };
  for (const [s, k] of [['l', -1], ['r', 1]] as const) {
    p['Ca' + s] = [1.16 * k, 0, -2.78]; p['Cb' + s] = [1.2 * k, 0, -4.17]; p['Cc' + s] = [2.46 * k, 0, -2.03]; p['P' + s] = [2.27 * k, 0, -0.2];
    fill2(p['Cc' + s], p['Ca' + s], p['P' + s]).forEach((d, i) => (p[`Hc${s}${i}`] = vfrom(p['Cc' + s], d, 1.09)));
    fill2(p['P' + s], O, p['Cc' + s]).forEach((d, i) => (p[`Hp${s}${i}`] = vfrom(p['P' + s], d, 1.41)));
    p['Hb' + s] = [2.14 * k, 0, -4.71];
  }
  p.H4 = [0, 0, -5.95];
  return p;
})();
/** OCO unit: carbon, half of the O–C–O angle, C–O length, turn of its axis from +y */
const oco = (C: Vec3, half: number, r: number, turn = 0): Pos => ({ C, O1: vfrom(C, xy(90 + turn + half), r), O2: vfrom(C, xy(90 + turn - half), r) });
const h2 = (m: Vec3, d: number, a: number): Pos => ({ He: vfrom(m, xy(a + 180), d / 2), Hd: vfrom(m, xy(a), d / 2) });
const oh = (Oh: Vec3, a: number): Pos => ({ Oh, Hh: vfrom(Oh, xy(a), 0.97) });
const base: Pos = { Ir: O, ...PNP, Hm: [0, -1.65, 0], Hz: [0, 0, 1.6] };
const fo = (C: Vec3, turn: number): Pos => ({ ...oco(C, 64, 1.25, turn), H1: vfrom(C, xy(270 + turn), 1.12) });
const wat = (Oh: Vec3, hd: number, hh: number): Pos => ({ ...oh(Oh, hh), Hd: vfrom(Oh, xy(hd), 0.97) });
const F: Pos[] = [
  { ...base, H1: [0, 1.66, 0], ...oco([0, 4.5, 0], 90, 1.16), ...h2([4.0, 3.9, 0], 0.74, 60), ...oh([4.6, 0.9, 0], -15) },
  { ...base, H1: [0, 1.76, 0], ...oco([0, 3.23, 0], 71, 1.2), ...h2([4.0, 3.9, 0], 0.74, 60), ...oh([4.6, 0.9, 0], -15) },
  { ...base, H1: [0, 1.95, 0], ...oco([0, 3.13, 0], 64, 1.24), ...h2([4.0, 3.7, 0], 0.74, 60), ...oh([4.6, 0.9, 0], -15) },
  { ...base, ...fo([-1.0, 3.75, 0], 14), ...h2([3.6, 3.4, 0], 0.74, 40), ...oh([4.6, 0.9, 0], -15) },
  { ...base, ...fo([-3.0, 4.0, 0], 30), ...h2([2.9, 2.9, 0], 0.74, 20), ...oh([4.7, 0.9, 0], -15) },
  { ...base, ...fo([-3.9, 3.9, 0], 40), ...h2([1.0, 2.45, 0], 0.76, 0), ...oh([4.7, 1.3, 0], 20) },
  { ...base, ...fo([-4.2, 3.8, 0], 45), ...h2([0, 1.73, 0], 0.86, 0), ...oh([3.3, 2.75, 0], 60) },
  { ...base, ...fo([-4.2, 3.8, 0], 45), He: [-0.12, 1.67, 0], Hd: [0.92, 1.98, 0], ...oh([2.12, 2.42, 0], 85) },
  { ...base, ...fo([-4.2, 3.8, 0], 45), He: [0, 1.66, 0], ...wat([3.6, 3.2, 0], 205, 100) },
];

const S = ['l', 'r'] as const;
const ligA: AtomDef[] = [
  { id: 'Np', el: 'N' }, { id: 'C4', el: 'C' }, { id: 'H4', el: 'H' },
  ...S.flatMap((s) => [...['Ca', 'Cb', 'Cc'].map((k) => ({ id: k + s, el: 'C' })), { id: 'P' + s, el: 'P' }, ...[`Hc${s}0`, `Hc${s}1`, `Hp${s}0`, `Hp${s}1`, 'Hb' + s].map((id) => ({ id, el: 'H', lab: '' }))]),
];
const atoms: AtomDef[] = [{ id: 'Ir', el: 'Ir' }, ...['H1', 'Hm', 'Hz', 'Hd', 'He', 'Hh'].map((id) => ({ id, el: 'H' })), { id: 'C', el: 'C' }, { id: 'O1', el: 'O' }, { id: 'O2', el: 'O' }, { id: 'Oh', el: 'O' }, ...ligA];
const one = (a: string, b: string): BondDef => ({ a, b, o: 1 });
const dat = (id: string, o = 1): BondDef => ({ a: 'Ir', b: id, o, dative: id });
const bonds: BondDef[] = [
  dat('H1'), dat('Hm'), dat('Hz'), dat('He', 0), { a: 'C', b: 'H1', o: 0 }, { a: 'C', b: 'O1', o: 2 }, { a: 'C', b: 'O2', o: 2 }, one('Hd', 'He'), one('Oh', 'Hh'), { a: 'Oh', b: 'Hd', o: 0 },
  dat('Np'), dat('Pl'), dat('Pr'),
  { a: 'Np', b: 'Cal', o: 2, ref: '@py' }, one('Cal', 'Cbl'), { a: 'Cbl', b: 'C4', o: 2, ref: '@py' }, one('C4', 'Cbr'), { a: 'Cbr', b: 'Car', o: 2, ref: '@py' }, one('Car', 'Np'), one('C4', 'H4'),
  ...S.flatMap((s) => [one('Cb' + s, 'Hb' + s), one('Ca' + s, 'Cc' + s), one('Cc' + s, 'P' + s), ...[0, 1].flatMap((i) => [one('Cc' + s, `Hc${s}${i}`), one('P' + s, `Hp${s}${i}`)])]),
];
const links: LinkDef[] = [{ id: 'ch', kind: 'sigma', metal: 'Ir', atoms: ['H1', 'C'], pairs: 1, on: 0 }, { id: 'h2', kind: 'sigma', metal: 'Ir', atoms: ['Hd', 'He'], pairs: 1, on: 0 }];
const Y: Vec3 = [0, 1, 0];
const lps: LpDef[] = [
  ...['O1', 'O2'].flatMap((o) => [0, 180].map((az, i) => ({ id: `${o}${'ab'[i]}`, atom: o, away: 'C', ang: 60, az, hint: Y }) as LpDef)), { id: 'O2c', atom: 'O2', away: 'C', ang: 90, az: 90, hint: Y, on: 0 },
  { id: 'w1', atom: 'Oh', toward: 'Hd' }, { id: 'w2', atom: 'Oh', tet: ['Hh', 'Hd'], k: 0 }, { id: 'w3', atom: 'Oh', tet: ['Hh', 'Hd'], k: 1 },
];
const d6 = { ox: 3, d: 6, unpaired: 0, spin: 'low' as const };
const s18: MetalState = { ...d6, ve: 18 };
const s16: MetalState = { ...d6, ve: 16, why: '一个 H⁻ 带着电子对离开后，空出一个位置，正等着 H₂' };
const hy = { Ir: '3+', Hm: '−', Hz: '−' };
const q0 = { ...hy, H1: '−', Oh: '−' };
const q1 = { ...hy, O2: '−', Oh: '−' };
const cycle: CycleDef = {
  title: '催化循环',
  nodes: [
    { id: 'a', label: '[IrH₃(PNP)]', ox: 'Ir(III)', e: 18, ep: 0 }, { id: 'b', label: '[IrH₂(PNP)]⁺·HCO₂⁻', ox: 'Ir(III)', e: 18, ep: 0.28 }, { id: 'c', label: '[IrH₂(PNP)]⁺', ox: 'Ir(III)', e: 16, ep: 0.5 }, { id: 'd', label: '[IrH₂(η²-H₂)(PNP)]⁺', ox: 'Ir(III)', e: 18, ep: 0.74 },
  ],
  steps: ['H⁻ 转移给 CO₂', 'HCO₂⁻ 离开', 'H₂ 配位', 'OH⁻ 夺走 H⁺'],
};

const rx: Reaction = {
  id: 'co2-hydrogenation',
  module: 'small-molecule-catalysis',
  equation: 'CO₂ + H₂ + OH⁻ → HCO₂⁻ + H₂O（[IrH₃(PNP)] 催化）',
  netCharge: -1,
  view: { target: [0.2, 1.1, -0.4], dir: [0.16, -0.36, 0.92], dist: 16 },
  atoms, bonds, links, lps, cycle,
  centers: { py: ['Np', 'Cal', 'Cbl', 'C4', 'Cbr', 'Car'] },
  spectators: ligA.map((a) => a.id),
  simplified: 'PNP 是 2,6-二(二异丙基膦甲基)吡啶，图中 P 上的异丙基画成 H。溶剂水和 K⁺ 没有画。',
  truncated: { Pl: '两个异丙基', Pr: '两个异丙基' },
  orbitals: [
    {
      id: 'hy', nodes: [{ between: ['C', 'O1'], r: 0.6 }, { between: ['C', 'O2'], r: 0.6 }],
      lobes: [
        { at: 'Ir', toward: 'H1', len: 1.1, w: 0.75, ph: 1 }, { at: 'H1', shape: 's', w: 1.05, ph: 1 }, { at: 'C', dir: [0, -1, 0], len: 1.25, w: 0.85, ph: 1 }, { at: 'C', dir: Y, len: 1.1, w: 0.75, ph: -1 },
        ...['O1', 'O2'].flatMap((o) => [{ at: o, dir: [0, -1, 0] as Vec3, len: 0.85, w: 0.6, ph: -1 as const }, { at: o, dir: Y, len: 0.85, w: 0.6, ph: 1 as const }]),
      ],
    },
    { id: 'gv', lobes: [{ between: ['Hd', 'He'], w: 0.95, ph: 1 }, { at: 'Ir', dir: Y, len: 1.35, w: 0.95, ph: 1 }, { at: 'Ir', dir: [0, -1, 0], len: 0.6, w: 0.5, ph: -1 }] },
    {
      id: 'dp', nodes: [{ between: ['Hd', 'He'], r: 0.55 }],
      lobes: [{ at: 'Oh', toward: 'Hd', len: 1.2, w: 0.8, ph: 1 }, { at: 'Hd', shape: 's', w: 0.85, ph: 1 }, { at: 'He', shape: 's', w: 0.85, ph: -1 }],
    },
  ],
  arrows: [
    { id: 'h', from: { bond: ['Ir', 'H1'] }, to: { atom: 'C' }, side: [-1, 0, 0] }, { id: 'o', from: { bond: ['C', 'O2'] }, to: { atom: 'O2' }, side: Y },
    { id: 'g', from: { bond: ['Hd', 'He'] }, to: { atom: 'Ir' }, side: [1, 0, 0] },
    { id: 'b', from: { lp: 'w1' }, to: { atom: 'Hd' }, side: Y }, { id: 'k', from: { bond: ['Hd', 'He'] }, to: { bond: ['Ir', 'He'] }, side: [-1, 0.4, 0] },
  ],
  keyframes: [
    {
      title: '反应物：三氢化铱、CO₂、H₂ 与 OH⁻', ep: 0, pos: F[0], q: q0, metals: { Ir: s18 }, arrows: ['h', 'o'], orbs: ['hy'],
      text: 'Ir(III) 已经有 18 个价电子，没有空位，CO₂ 不能先配位。但 CO₂ 的碳缺电子，可以直接接受 Ir 上的 H⁻。上面这个 H 最活泼，因为它正对着另一个 H：两个 H⁻ 都是强 σ 给体，争用 Ir 的同一组轨道，两根 Ir–H 键都变弱。',
      orb: 'Ir–H 的 σ 成键电子主要在 H 一侧，它与 CO₂ 的 π* 在碳上同相重叠。π* 在碳上的瓣最大，所以进攻碳，不进攻氧。',
    },
    {
      title: '过渡态 1：H⁻ 转移到碳上', ts: true, ep: 0.14, pos: F[1], q: { ...hy, H1: 'δ−', O2: 'δ−', Oh: '−' }, arrows: ['h', 'o'], orbs: ['hy'], bonds: { 'Ir-H1': 0.5, 'C-H1': 0.5, 'C-O2': 1.5 }, lp: { O2c: 0.5 }, link: { ch: 0.3 },
      text: 'CO₂ 一边接受 H⁻，一边变弯。碳始终没有碰到 Ir，这叫外层（outer-sphere）转移。', orb: '电子流进 π*，一根 C–O 的 π 键断开，电子对退到 O 上。',
    },
    {
      title: '甲酸根还挂在 H 上', ep: 0.28, pos: F[2], q: q1, metals: { Ir: s18 }, bonds: { 'Ir-H1': 0, 'C-H1': 1, 'C-O2': 1 }, lp: { O2c: 1 }, link: { ch: 1 },
      text: '甲酸根 HCO₂⁻ 已经形成。它的 C–H 键还侧着分一对电子给 Ir，结合很弱。负电荷由两个 O 平分，图中只写出一种共振式。',
    },
    { title: '过渡态 2：甲酸根离开', ts: true, ep: 0.39, pos: F[3], q: q1, link: { ch: 0.3 }, text: '水能很好地溶剂化 HCO₂⁻，帮助它离开。' },
    {
      title: '16 电子的 [IrH₂(PNP)]⁺', ep: 0.5, pos: F[4], q: q1, metals: { Ir: s16 }, link: { ch: 0 }, arrows: ['g'], orbs: ['gv'],
      text: 'Ir 仍是 +3 价，但空出一个位置。甲酸根如果用 O 配位，就得到 Ir–OCHO；这个配合物在循环之外，也能重新放出甲酸根。', orb: 'H–H 的一对 σ 电子对着 Ir 的空轨道，同相重叠。',
    },
    { title: '过渡态 3：H₂ 靠近', ts: true, ep: 0.62, pos: F[5], q: q1, link: { h2: 0.4 }, arrows: ['g'], text: 'H₂ 侧着进入空位。' },
    {
      title: 'η²-H₂ 配合物', ep: 0.74, pos: F[6], q: q1, metals: { Ir: s18 }, link: { h2: 1 }, arrows: ['b', 'k'], orbs: ['dp'],
      text: '又回到 18 电子。H₂ 把电子分给带正电的 Ir，自己变得缺电子，酸性大大增强。游离的 H₂ 几乎没有酸性，配位以后 OH⁻ 就能夺走它的 H⁺。',
      orb: 'OH⁻ 的孤对电子与 H–H 的 σ* 在外侧的 H 上同相重叠，H–H 键被推开，一对电子留给里面的 H。',
    },
    {
      title: '过渡态 4：H₂ 异裂', ts: true, ep: 0.87, pos: F[7], q: { ...hy, O2: '−', Oh: 'δ−', He: 'δ−' }, link: { h2: 0.4 }, arrows: ['b', 'k'], orbs: ['dp'], bonds: { 'Hd-He': 0.5, 'Oh-Hd': 0.5, 'Ir-He': 0.5 }, lp: { w1: 0.5 },
      text: '一个 H 以 H⁺ 的形式给 OH⁻，另一个以 H⁻ 的形式留在 Ir 上。这叫异裂，Ir 的氧化态不变。', orb: 'H–H 的一对电子整个留在 Ir 这一边。',
    },
    {
      title: '产物：HCO₂⁻ 与 H₂O，三氢化铱复原', ep: 1, pos: F[8], q: { ...hy, He: '−', O2: '−' }, metals: { Ir: s18 }, link: { h2: 0 }, bonds: { 'Hd-He': 0, 'Oh-Hd': 1, 'Ir-He': 1 }, lp: { w1: 0 },
      text: '催化剂复原，可以再进攻一个 CO₂。H₂ 拆成了 H⁻ 和 H⁺：H⁻ 到了碳上，H⁺ 变成水。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.52, type: 'R', label: 'IrH₃ + CO₂' }, { id: 'TS1', x: 0.14, E: 0.66, type: 'TS', label: 'H⁻ 转移‡' }, { id: 'I1', x: 0.28, E: 0.52, type: 'I', label: 'H 配位的甲酸根' }, { id: 'TS2', x: 0.39, E: 0.62, type: 'TS', label: '离去‡' }, { id: 'I2', x: 0.5, E: 0.56, type: 'I', label: '16 电子' },
      { id: 'TS3', x: 0.62, E: 0.64, type: 'TS', label: 'H₂ 配位‡' }, { id: 'I3', x: 0.74, E: 0.46, type: 'I', label: 'η²-H₂' }, { id: 'TS4', x: 0.87, E: 0.74, type: 'TS', label: 'H₂ 异裂‡' }, { id: 'P', x: 1, E: 0.2, type: 'P', label: 'HCO₂⁻ + H₂O' },
    ],
  },
  factors: [
    {
      id: 'way', label: 'CO₂ 怎样得到 H',
      options: [
        { label: '外层：H⁻ 直接进攻碳', text: 'Ir 有 18 电子，没有空位，这条路最顺。图中按它画。' },
        { label: '内层：先配位，再插入', dE: { TS1: 0.14 }, text: '另一种看法：CO₂ 用 O 靠近金属，再插入 M–H 键，直接得到 M–O–CHO。有空位的配合物可能走这条路；对 18 电子的 IrH₃，要先腾出位置，代价较高。两条路的产物相同，光看产物分不出来。' },
      ],
    },
    {
      id: 'tr', label: '转移哪一个 H',
      options: [
        { label: '对面是 H 的那个', text: 'H⁻ 的反位影响很强，把对面的 Ir–H 键也削弱了，所以这个 H 带的负电荷多，最容易给出 H⁻。' },
        { label: '对面是吡啶 N 的那个', dE: { TS1: 0.1, I1: 0.06 }, text: '吡啶的反位影响弱，这根 Ir–H 键更短更强，H⁻ 不容易离开。' },
      ],
    },
    {
      id: 'base', label: '碱',
      options: [
        { label: 'KOH', text: '碱夺走 H⁺，把产物变成甲酸根，整个反应变得有利。' },
        { label: '没有碱', dE: { TS4: 0.14, P: 0.4 }, text: 'CO₂ + H₂ → HCOOH 本身是上坡的，教材给出的标准自由能变约为 +8 kcal/mol（约 +33 kJ/mol）。没有碱时只能靠高压的 CO₂ 推动。' },
      ],
    },
    {
      id: 'arm', label: 'H⁺ 去了哪里',
      options: [
        { label: '直接给 OH⁻', text: '图中的画法：OH⁻ 夺走配位 H₂ 的一个 H。' },
        { label: '经过配体的 CH₂ 侧臂', text: '另一种看法：OH⁻ 先夺走 PNP 上一个 CH₂ 的 H⁺，吡啶环暂时失去芳香性。之后 H₂ 在 Ir 和这个碳之间异裂，H⁺ 回到侧臂上，环又恢复芳香性。这种途径在 PNP 类催化剂上常被提出，这里没有核对原文（待核实）。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：H⁻ 的转移是外层还是插入，以及碱作用在 H₂ 上还是配体侧臂上，都有讨论。所引论文只读到题录和摘要（待核实）。',
    '哪一步最慢与碱的浓度和 H₂ 的压力有关。图中把 H₂ 异裂画得最高，只是示意（待核实）。',
    '绿色的线表示 C–H 键或 H–H 键侧着与 Ir 结合，三个原子共用一对电子。',
    'H 按离子法计为 H⁻，所以 Ir 始终是 +3 价。键长取典型值，能量图和轨道为定性示意。',
  ],
};
export default rx;
