import type { AtomDef, BondDef, LpDef, LpMode, Reaction, Vec3 } from '../../../engine/types.ts';
import { halSpec, type Pos } from '../helpers.ts';

/*
 * AgBr + light → Ag cluster + Br2, on a cut through a crystal: one layer of 6 × 3 ions in the xy plane, surface on top (+y).
 *   hv   Br− (B20) → Ag+ (A30): electron–hole pair          TS1  the new Ag atom moves to a surface trap
 *   hv   Br− (B00) → Ag+ (A10): second pair                  TS2  the electron runs to the Ag atom, Ag+ (A50) follows: Ag2
 *   TS3  the two Br atoms meet above A10 and leave as Br2
 * Ions are named by column and row: (column + row) even = Br, odd = Ag. Sticks between ions only mark neighbours; for the
 * bookkeeping each one is a dative Br− → Ag+ bond, so a Br− shows only the pairs that point to no neighbour.
 * No `metals`: Ag(0) is 4d10 5s1, which the d-electron bookkeeping of the engine does not describe.
 * Lengths (Å): Ag–Br 2.89 (half the cell edge), Ag–Ag 2.6, Br–Br 2.28.
 */
const A = 2.89;
const at = (c: number, r: number): Vec3 => [(c - 2.5) * A, -r * A, 0];
const cells = [0, 1, 2].flatMap((r) => [0, 1, 2, 3, 4, 5].map((c) => ({ c, r })));
const isBr = (c: number, r: number) => (c + r) % 2 === 0;
const nm = (c: number, r: number) => `${isBr(c, r) ? 'B' : 'A'}${c}${r}`;
const DIRS: [string, number, number, Vec3][] = [['l', -1, 0, [-1, 0, 0]], ['r', 1, 0, [1, 0, 0]], ['u', 0, -1, [0, 1, 0]], ['d', 0, 1, [0, -1, 0]]];
const inside = (c: number, r: number) => c >= 0 && c < 6 && r >= 0 && r < 3;

const atoms: AtomDef[] = cells.map(({ c, r }) => ({ id: nm(c, r), el: isBr(c, r) ? 'Br' : 'Ag' }));
const bonds: BondDef[] = cells.filter(({ c, r }) => isBr(c, r)).flatMap(({ c, r }) =>
  DIRS.filter(([, i, j]) => inside(c + i, r + j)).map(([, i, j]) => ({ a: nm(c, r), b: nm(c + i, r + j), o: 1, dative: nm(c, r) })));
bonds.push({ a: 'A30', b: 'A50', o: 0 }, { a: 'B20', b: 'B00', o: 0 });
// four lone pairs per Br−, one for each in-plane direction; hidden while a neighbour takes it
const lps: LpDef[] = cells.filter(({ c, r }) => isBr(c, r)).flatMap(({ c, r }) =>
  DIRS.map(([k, i, j, dir]) => ({ id: nm(c, r) + k, atom: nm(c, r), dir, on: inside(c + i, r + j) ? 0 : 1 }) as LpDef));
lps.push(
  { id: 'h1', atom: 'B20', dir: [0, 1, 0], e: 1, on: 0 }, { id: 'h2', atom: 'B00', dir: [0, 1, 0], e: 1, on: 0 },
  { id: 'e1', atom: 'A30', dir: [0, 1, 0], e: 1, on: 0 }, { id: 'e2', atom: 'A10', dir: [0, 1, 0], e: 1, on: 0 },
);

const R0: Pos = Object.fromEntries(cells.map(({ c, r }) => [nm(c, r), at(c, r)]));
const T1: Pos = { A30: [2.4, 1.6, 0] };
const I1: Pos = { A30: [3.1, 2.55, 0], B20: [-1.6, 0.1, 0] };
const T2: Pos = { A30: [3.05, 2.55, 0], A50: [6.5, 1.5, 0] };
const I2: Pos = { A30: [3.03, 2.45, 0], A50: [5.63, 2.45, 0] };
const T3: Pos = { B20: [-2.75, 2.15, 0], B00: [-5.95, 2.15, 0] };
const P: Pos = { B20: [-3.2, 3.9, 0], B00: [-5.48, 3.9, 0] };

const ions = Object.fromEntries(cells.map(({ c, r }) => [nm(c, r), isBr(c, r) ? '−' : '+']));
const q = (o: Record<string, string>) => ({ ...ions, ...o });
const h20 = halSpec('B20', 'B00');
const h00 = halSpec('B00', 'B20');
const spec = (id: string, ks: string[], m: Record<string, LpMode>) => Object.fromEntries(ks.map((k, i) => [id + k, m[id + i]]));

const rx: Reaction = {
  id: 'silver-halide',
  module: 'photochemistry',
  equation: '2AgBr → 2Ag + Br₂（hν，每个 Ag 至少用去一个光子）',
  netCharge: 0,
  view: { target: [0, -0.8, 0], dir: [0.1, 0.22, 1], dist: 21.5 },
  atoms, bonds, lps,
  spectators: ['A01', 'B11', 'A21', 'B31', 'A41', 'B51', 'B02', 'A12', 'B22', 'A32', 'B42', 'A52'],
  simplified: '晶体只画一层、18 个离子，上边是表面。离子之间的连线只表示相邻，不是共价键。电子其实属于整块晶体，这里画在一个 Ag 上；去接电子的 Ag⁺ 多半来自晶格间隙，这里用表面的 Ag⁺ 代替。',
  orbitals: [
    {
      id: 'ct',
      lobes: [
        { at: 'B20', dir: [1, 0, 0], len: 1.35, w: 0.95, ph: 1 }, { at: 'B20', dir: [-1, 0, 0], len: 1.35, w: 0.95, ph: -1 }, { at: 'A30', shape: 's', w: 2.1, ph: 1 },
      ],
    },
    { id: 'ss', lobes: [{ at: 'A30', shape: 's', w: 2.1, ph: 1 }, { at: 'A50', shape: 's', w: 2.1, ph: 1 }] },
    {
      id: 'pp',
      lobes: [
        { at: 'B20', toward: 'B00', len: 1.45, w: 0.95, ph: 1 }, { at: 'B20', away: 'B00', len: 1.15, w: 0.8, ph: -1 }, { at: 'B00', toward: 'B20', len: 1.45, w: 0.95, ph: 1 }, { at: 'B00', away: 'B20', len: 1.15, w: 0.8, ph: -1 },
      ],
    },
  ],
  arrows: [
    { id: 'x1', from: { lp: 'B20u' }, to: { atom: 'A30' }, side: [0, 1, 0], bend: 0.8, half: true },
    { id: 'x2', from: { lp: 'B00u' }, to: { atom: 'A10' }, side: [0, 1, 0], bend: 0.8, half: true },
    { id: 'm', from: { lp: 'e2' }, to: { bond: ['A30', 'A50'] }, side: [0, 1, 0], bend: 0.5, half: true },
    { id: 'n', from: { lp: 'e1' }, to: { bond: ['A30', 'A50'] }, side: [0, 1, 0], half: true },
    { id: 'b1', from: { lp: 'h1' }, to: { bond: ['B20', 'B00'] }, side: [0, 1, 0], half: true },
    { id: 'b2', from: { lp: 'h2' }, to: { bond: ['B20', 'B00'] }, side: [0, 1, 0], half: true },
  ],
  keyframes: [
    {
      title: '起点：AgBr 晶体的表面', ep: 0, pos: R0, q: q({}), arrows: ['x1'], orbs: ['ct'], photo: 'hν：电子从 Br⁻ 的 4p 到 Ag⁺ 的 5s',
      text: 'Ag⁺ 与 Br⁻ 交替排列。在暗处，浅黄色的 AgBr 很稳定。光子的能量够大时，Br⁻ 会失去一个电子。',
      orb: 'Br⁻ 填满的 4p 与 Ag⁺ 空的 5s。晶体里许多 4p 合成价带，许多 5s 合成导带；光把电子从价带送到导带（定性示意）。',
    },
    {
      title: '电子与空穴', ep: 0.1, q: q({ B20: '•', A30: '•' }), radicals: ['A30', 'B20'], lp: { B20u: 0, h1: 1, e1: 1 }, excited: { term: 'e⁻ + h⁺', mult: 1, text: '电子在 Ag 上，空穴在 Br 上' },
      text: '吸光的瞬间离子没有移动。Br⁻ 少了一个电子，成为 Br 原子，叫作空穴；电子暂时在 Ag⁺ 上。电子跑得快，也可能马上回到 Br 上，那样就只放出热，什么也没有发生。',
    },
    {
      title: '过渡态 1：Ag 离开晶格的位置', ts: true, ep: 0.24, pos: T1, q: q({ B20: '•', A30: '•' }), bonds: { 'B20-A30': 0.5, 'B31-A30': 0.5 }, lp: { B20r: 0.5, B31u: 0.5 },
      text: '电子要停下来，需要一个陷阱，例如表面的台阶或杂质。中性的 Ag 不再受 Br⁻ 吸引，移到表面上。',
    },
    {
      title: '第一个 Ag 原子', ep: 0.38, pos: I1, q: q({ B20: '•', A30: '•' }), radicals: ['A30', 'B20'], bonds: { 'B20-A30': 0, 'B31-A30': 0 }, lp: { B20r: 1, B31u: 1 },
      arrows: ['x2'], photo: 'hν：第二个光子',
      text: '单个 Ag 原子不稳定，过一会儿就会失去电子，变回 Ag⁺。所以第二个光子要来得及时。',
    },
    {
      title: '第二对电子与空穴', ep: 0.48, q: q({ B20: '•', A30: '•', B00: '•', A10: '•' }), radicals: ['A10', 'A30', 'B00', 'B20'], lp: { B00u: 0, h2: 1, e2: 1 }, arrows: ['m', 'n'], orbs: ['ss'],
      excited: { term: 'e⁻ + h⁺', mult: 1, text: '又一对电子和空穴' },
      text: '另一个 Br⁻ 吸收光子。新的电子在晶体里到处走，走到第一个 Ag 原子那里就被留住。',
      orb: '两个 Ag 的 5s 轨道同相重叠，形成 Ag–Ag σ 键。已有的 Ag 原子就这样成为下一个电子的陷阱。',
    },
    {
      title: '过渡态 2：Ag⁺ 移过来', ts: true, ep: 0.6, pos: T2, q: q({ B20: '•', A30: '•', B00: '•', A50: 'δ+' }), arrows: ['m', 'n'], orbs: ['ss'], bonds: { 'A30-A50': 0.5, 'B51-A50': 0.5 }, lp: { e1: 0.5, e2: 0.5, B51u: 0.5 },
      text: '电子停在 Ag 原子上，使它带负电，附近的 Ag⁺ 被吸引过来。电子先到，离子后到：两种步骤轮流进行。', orb: '两个 5s 轨道逐渐重叠。',
    },
    {
      title: 'Ag₂：银簇开始长大', ep: 0.74, pos: I2, q: q({ B20: '•', B00: '•', A30: '', A50: '' }), radicals: ['B00', 'B20'], bonds: { 'A30-A50': 1, 'B51-A50': 0 }, lp: { e1: 0, e2: 0, B51u: 1 }, arrows: ['b1', 'b2'], orbs: ['pp'],
      text: '每来一个电子，就多一个 Ag 原子。长到几个原子以后，银簇就稳定了，这就是照相中的潜影。显影剂会从这里开始，把整颗晶粒还原成黑色的银。',
      orb: '两个 Br 原子的 4p 轨道各有一个电子，头碰头同相重叠，形成 Br–Br σ 键。',
    },
    {
      title: '过渡态 3：两个 Br 原子相遇', ts: true, ep: 0.86, pos: T3, q: q({ B20: '', B00: '', A30: '', A50: '' }), arrows: ['b1', 'b2'], orbs: ['pp'],
      bonds: { 'B20-B00': 0.5, 'B20-A10': 0.5, 'B20-A21': 0.5, 'B00-A10': 0.5, 'B00-A01': 0.5 }, lp: { h1: 0.5, h2: 0.5, B20l: 0.5, B20d: 0.5, B00r: 0.5, B00d: 0.5 },
      text: '空穴也会移动：旁边的 Br⁻ 把电子补给 Br，空穴就换了位置。两个空穴在表面碰到一起，才能成键。', orb: '两个 4p 轨道开始重叠。',
    },
    {
      title: '产物：银簇与 Br₂', ep: 1, pos: P, q: q({ B20: '', B00: '', A30: '', A50: '' }), bonds: { 'B20-B00': 1, 'B20-A10': 0, 'B20-A21': 0, 'B00-A10': 0, 'B00-A01': 0 }, lp: { h1: 0, h2: 0, B20l: 1, B20d: 1, B00r: 1, B00d: 1 },
      lpSpec: { ...spec('B20', ['r', 'l', 'd'], h20), ...spec('B00', ['r', 'l', 'd'], h00) },
      text: 'Br₂ 离开晶体，或者被明胶吸收，银留了下来。产物的能量比 AgBr 高，这部分能量来自光；在暗处，银与 Br₂ 又会化合成 AgBr。',
    },
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.08, type: 'R', label: 'AgBr' }, { id: 'X1', x: 0.1, E: 0.6, type: 'X', via: 'hv', term: 'e⁻ + h⁺', label: 'e⁻ + h⁺' }, { id: 'TS1', x: 0.24, E: 0.65, type: 'TS', label: 'Ag 移动‡' },
      { id: 'I1', x: 0.38, E: 0.4, type: 'I', label: 'Ag 原子' }, { id: 'X2', x: 0.48, E: 0.92, type: 'X', via: 'hv', term: 'e⁻ + h⁺', label: 'e⁻ + h⁺' }, { id: 'TS2', x: 0.6, E: 0.97, type: 'TS', label: 'Ag⁺ 移来‡' },
      { id: 'I2', x: 0.74, E: 0.58, type: 'I', label: 'Ag₂ + 2Br' }, { id: 'TS3', x: 0.86, E: 0.65, type: 'TS', label: 'Br 相遇‡' }, { id: 'P', x: 1, E: 0.3, type: 'P', label: 'Ag₂ + Br₂' },
    ],
  },
  factors: [
    {
      id: 'br', label: 'Br 原子和 Br₂ 的去向',
      options: [
        { label: '被明胶吸收', text: '空穴和 Br₂ 被带走，电子就没有机会回去，银可以留下来。底片上的 AgBr 晶粒就分散在明胶里。' },
        { label: '跑不掉：封在玻璃里', dE: { TS3: 0.08, P: 0.16 }, text: '卤素原子留在银的旁边，停止光照后又化合成卤化银，颜色褪去。变色眼镜就利用了这种可逆变化（多用 AgCl，并加少量 Cu⁺）。' },
      ],
    },
    {
      id: 'x', label: '卤素',
      options: [
        { label: 'AgBr', text: '能吸收紫外光和蓝紫光，对光很灵敏，照相材料以它为主。' },
        { label: 'AgCl', dE: { X1: 0.05, TS1: 0.05, X2: 0.05, TS2: 0.05 }, text: 'Cl⁻ 的电子更难拿走，要用能量更高的光，主要是紫光和紫外光。白色的 AgCl 沉淀见光后慢慢变成紫灰色，也是因为生成了银。' },
      ],
    },
    {
      id: 'i', label: '光的强弱',
      options: [
        { label: '够强：光子接连到来', text: '第一个 Ag 原子还没有散掉，第二个电子就到了，银簇顺利长大。' },
        { label: '很弱', dE: { TS2: 0.03, I1: 0.08 }, text: '第一个 Ag 原子常常等不到第二个电子就变回 Ag⁺。所以总光量相同时，很弱的光照很久，成像反而较淡。' },
      ],
    },
  ],
  caveats: [
    '**部分争议**：潜影怎样形成，步骤没有完全定论。图中按 Gurney 和 Mott 的说法：先抓住电子，再来 Ag⁺，轮流进行。Mitchell 提出过另一种顺序，更看重空穴先被抓住，以及带正电的银簇。',
    '最小的稳定银簇有几个原子，说法不一，常说约 4 个（待核实）；图中只画到 2 个。',
    '真实晶体中，空穴和 Br 原子怎样到达表面，图中只是示意；从吸光到 Br₂ 离开，中间不止这几步。',
    'Ag–Ag 和 Ag–Br 的距离取典型值（待核实），能量图和轨道为定性示意。图中两个光子能量相同。',
  ],
};
export default rx;
