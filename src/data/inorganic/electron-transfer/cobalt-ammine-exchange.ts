import type { Keyframe, MetalState, Reaction, ReactionBody } from '../../../engine/types.ts';
import { dz2, type Pos } from '../helpers.ts';
import { OCT, lengths, octAtoms, octBonds, octIds, octa, six } from './outer-self-exchange.ts';

/*
 * [Co(NH3)6]2+ + [*Co(NH3)6]3+ self-exchange. Co(II) high spin t2g5 eg2, Co(III) low spin t2g6: an eg electron moves,
 * and one electron has to change its spin on each side.
 *   default: one step (stretching, electron transfer and spin change together)
 *   variant 'ls': Co(II) first becomes low spin (t2g6 eg1), then the eg electron moves, then the new Co(II) relaxes
 * Typical lengths (Å): Co(II)–N 2.17 (high spin), ~2.10 (low spin, estimated mean), Co(III)–N 1.96.
 */
const f = (xa: number, ra: number, xb: number, rb: number): Pos => ({ ...octa('A', 'P', 'NH3', xa, ra), ...octa('B', 'Q', 'NH3', xb, rb) });

const co3: MetalState = { ox: 3, d: 6, ve: 18, unpaired: 0, spin: 'low' };
const hs: MetalState = { ox: 2, d: 7, ve: 19, unpaired: 3, spin: 'high', why: '2 个电子在反键的 e_g 轨道，Co–N 键因此较长' };
const ls: MetalState = { ox: 2, d: 7, ve: 19, unpaired: 1, spin: 'low', why: '1 个电子在反键的 e_g 轨道' };
const before = { q: { A: '2+', B: '3+' }, radicals: ['A'] };
const after = { q: { A: '3+', B: '2+' }, radicals: ['B'], lp: { eA: 0, eB: 1 } };
const L2 = 'Co–N 2.17 Å';
const LL = 'Co–N 约 2.10 Å';
const L3 = 'Co–N 1.96 Å';
const eg = 'e_g 轨道的瓣正对着配体的 N，而不是对着另一个钴，所以两个 e_g 轨道之间的重叠比 t₂g 轨道之间还要小。';

const start: Keyframe = {
  title: '反应物：高自旋 Co(II) 与低自旋 Co(III)', ep: 0, pos: f(-4.4, 2.17, 4.4, 1.96), ...before, metals: { A: hs, B: co3 }, notes: lengths('A', L2, 'B', L3),
  text: 'Co(II) 是 t₂g⁵e_g²，有 3 个未成对电子；*Co(III) 是 t₂g⁶，全部成对。e_g 电子是反键的，正对着配体，所以 Co(II)–N 键长约 0.2 Å，差别比铁的水合离子大得多。',
};
const end: Keyframe = {
  title: '产物：标记换了位置', ep: 1, pos: f(-4.4, 1.96, 4.4, 2.17), ...after, metals: { A: co3, B: hs }, notes: lengths('A', L3, 'B', L2),
  text: '产物与反应物是同样的两种离子，ΔG 等于 0。这个反应在室温下极慢，是很慢的一种自交换。',
};

const spin: Partial<ReactionBody> = {
  equation: '[Co(NH₃)₆]²⁺ + [*Co(NH₃)₆]³⁺ → [Co(NH₃)₆]³⁺ + [*Co(NH₃)₆]²⁺（Co(II) 先变成低自旋）',
  keyframes: [
    start,
    {
      title: '过渡态 1：Co(II) 翻转自旋', ts: true, ep: 0.2, pos: f(-3.6, 2.13, 3.6, 1.96), q: before.q, notes: lengths('A', 'Co–N 缩短', 'B', L3),
      text: '左边的 Co–N 键先缩短，e_g 轨道升高，一个 e_g 电子落回 t₂g，自旋翻转。自旋改变本来是禁阻的，靠自旋–轨道耦合才能发生。',
    },
    {
      title: '低自旋的 Co(II)（激发态）', ep: 0.38, pos: f(-3.3, 2.1, 3.3, 1.96), ...before, metals: { A: ls, B: co3 }, arrows: ['et'], orbs: ['eg'], notes: lengths('A', LL, 'B', L3),
      text: 'Co(II) 变成 t₂g⁶e_g¹，能量比高自旋高，只有极少数离子处在这个状态。现在两边只差一个 e_g 电子，把它移过去就行，不必再改自旋。', orb: eg,
    },
    {
      title: '过渡态 2：e_g 电子转移', ts: true, ep: 0.5, pos: f(-3.25, 2.03, 3.25, 2.03), q: { A: '2.5+', B: '2.5+' }, arrows: ['et'], orbs: ['eg'], lp: { eA: 0.5, eB: 0.5 }, notes: lengths('A', 'Co–N 约 2.03 Å', 'B', 'Co–N 约 2.03 Å'),
      text: '两边键长相等时，电子转移。', orb: '两个 e_g 轨道能量相等。',
    },
    {
      title: '低自旋的 *Co(II)', ep: 0.62, pos: f(-3.3, 1.96, 3.3, 2.1), ...after, metals: { A: co3, B: ls }, notes: lengths('A', L3, 'B', LL),
      text: '左边已经是低自旋 Co(III)。右边刚得到电子，还是低自旋的 Co(II)。',
    },
    {
      title: '过渡态 3：*Co(II) 回到高自旋', ts: true, ep: 0.8, pos: f(-3.6, 1.96, 3.6, 2.13), q: after.q, notes: lengths('A', L3, 'B', 'Co–N 伸长'),
      text: '右边的键伸长，一个 t₂g 电子升到 e_g，自旋再次翻转，得到稳定的高自旋态。',
    },
    end,
  ],
  profile: {
    points: [
      { id: 'R', x: 0, E: 0.2, type: 'R', label: '高自旋 Co(II)' }, { id: 'TS1', x: 0.2, E: 0.6, type: 'TS', label: '翻转自旋‡' }, { id: 'I1', x: 0.38, E: 0.52, type: 'I', label: '低自旋 Co(II)' },
      { id: 'TS', x: 0.5, E: 0.88, type: 'TS', label: '电子转移‡' }, { id: 'I2', x: 0.62, E: 0.52, type: 'I', label: '低自旋 *Co(II)' }, { id: 'TS3', x: 0.8, E: 0.6, type: 'TS', label: '翻转自旋‡' }, { id: 'P', x: 1, E: 0.2, type: 'P', label: '高自旋 *Co(II)' },
    ],
  },
};

const rx: Reaction = {
  id: 'cobalt-ammine-exchange',
  module: 'electron-transfer',
  equation: '[Co(NH₃)₆]²⁺ + [*Co(NH₃)₆]³⁺ → [Co(NH₃)₆]³⁺ + [*Co(NH₃)₆]²⁺',
  netCharge: 5,
  view: { target: [0, 0, 0], dir: [0.12, 0.25, 1], dist: 17 },
  atoms: [{ id: 'A', el: 'Co' }, { id: 'B', el: 'Co', lab: '*Co' }, ...octAtoms('P', 'NH3'), ...octAtoms('Q', 'NH3')],
  bonds: [...octBonds('A', 'P', 'NH3'), ...octBonds('B', 'Q', 'NH3')],
  lps: [{ id: 'eA', atom: 'A', e: 1, toward: 'B' }, { id: 'eB', atom: 'B', e: 1, toward: 'A', on: 0 }],
  spectators: [...octIds('P', 'NH3'), ...octIds('Q', 'NH3')],
  simplified: '溶剂和抗衡离子没有画出。黑点只表示要转移的那个 e_g 电子，全部 d 电子和自旋态见“金属与 d 轨道”图。',
  fields: [
    { metal: 'A', z: 'P1', x: 'P2', ligands: six('P').map((a) => ({ a, s: 1, r0: 1.96 })) },
    { metal: 'B', z: 'Q1', x: 'Q2', ligands: six('Q').map((a) => ({ a, s: 1, r0: 1.96 })) },
  ],
  orbitals: [{ id: 'eg', lobes: [...dz2('A', OCT[0], 1, 1.35, 0.8), ...dz2('B', OCT[3], 1, 1.35, 0.8)] }],
  arrows: [{ id: 'et', from: { lp: 'eA' }, to: { atom: 'B' }, half: true, side: [0, -1, 0], bend: 0.8 }],
  keyframes: [
    start,
    {
      title: '相遇：外层接触', ep: 0.3, pos: f(-3.3, 2.17, 3.3, 1.96), ...before, metals: { A: hs, B: co3 }, arrows: ['et'], orbs: ['eg'], notes: lengths('A', L2, 'B', L3),
      text: 'NH₃ 只有一对孤对电子，已经给了钴，不能搭桥，所以只能走外层机理。如果只是移走一个 e_g 电子，左边会剩下 t₂g⁵e_g¹，右边变成 t₂g⁶e_g¹，都不是最稳定的自旋态。电子转移必须同时伴随自旋的改变。', orb: eg,
    },
    {
      title: '过渡态：键长调整、电子转移、自旋改变', ts: true, ep: 0.5, pos: f(-3.25, 2.06, 3.25, 2.06), q: { A: '2.5+', B: '2.5+' }, arrows: ['et'], orbs: ['eg'], lp: { eA: 0.5, eB: 0.5 }, notes: lengths('A', 'Co–N 约 2.06 Å', 'B', 'Co–N 约 2.06 Å'),
      text: '十二根 Co–N 键都要先改变约 0.1 Å：左边压短，右边拉长。这需要很多能量，是反应慢的主要原因。电子转移的同时，两边各有一个电子改变自旋，这又使概率降低一些。', orb: '两个 e_g 轨道能量相等，但重叠很小。',
    },
    {
      title: '电子已经转移', ep: 0.7, pos: f(-3.3, 1.96, 3.3, 2.17), ...after, metals: { A: co3, B: hs }, notes: lengths('A', L3, 'B', L2),
      text: '左边成为低自旋 Co(III)，键缩短；右边成为高自旋 *Co(II)，键伸长。',
    },
    end,
  ],
  profile: { points: [{ id: 'R', x: 0, E: 0.2, type: 'R', label: 'Co(II) + *Co(III)' }, { id: 'TS', x: 0.5, E: 0.88, type: 'TS', label: '电子转移‡' }, { id: 'P', x: 1, E: 0.2, type: 'P', label: 'Co(III) + *Co(II)' }] },
  variantFactor: 'spin',
  variants: { ls: spin },
  factors: [
    {
      id: 'spin', label: '自旋在什么时候改变',
      options: [
        { label: '与电子转移同时', text: '一步完成。慢的主要原因是键长变化大，自旋改变只使速率再降低一些。' },
        { label: '在电子转移之前', variant: 'ls', text: '少量 Co(II) 先变成低自旋的激发态，再转移一个 e_g 电子。绕开了自旋禁阻，但要先付出激发的能量。' },
      ],
    },
    {
      id: 'dr', label: '转移的是哪种 d 电子',
      options: [
        { label: 'e_g 电子（Co）', text: '反键电子正对配体，得失一个使键长改变约 0.2 Å，能垒高。' },
        { label: 't₂g 电子（[Ru(NH₃)₆]²⁺/³⁺）', dE: { TS: -0.2 }, jump: 'outer-self-exchange', text: '配体同样是 NH₃，但钌的两种价态都是低自旋，转移的是 t₂g 电子，键长几乎不变，也不改变自旋，快很多个数量级。' },
      ],
    },
    {
      id: 'lig', label: '配体',
      options: [
        { label: 'NH₃', text: '不能搭桥，也没有 π 轨道帮助电子通过。' },
        { label: '有一个 Cl⁻', dE: { TS: -0.16 }, jump: 'inner-sphere', text: 'Cl⁻ 能同时连接两个金属，换用能让出配位点的还原剂（例如 Cr²⁺）时，反应走内层机理，快得多。' },
        { label: '联吡啶（bpy）', dE: { TS: -0.12 }, text: '场更强，低自旋的 Co(II) 更容易达到；配体的 π 体系也增加了两个配合物之间的重叠，自交换快得多。' },
      ],
    },
  ],
  caveats: [
    '**存在争议**：反应慢，有多少来自键长的变化，有多少来自自旋的改变。早期认为主要是自旋禁阻；后来的看法多认为键长变化是主因，自旋改变只使速率再降低一些（所引论文只读到题录，待核实）。',
    '低自旋 Co(II) 的平均键长 2.10 Å 是估计值。低自旋 d⁷ 有 Jahn–Teller 效应，六根键本来不一样长，图中按平均值画。',
    '过渡态中标的 2.5+ 只表示两边等同。两个八面体的相对取向是示意。',
    '键长取典型值，能量图、d 轨道能级和轨道形状都是定性示意。',
  ],
};
export default rx;
