// IN-K05 有效核电荷与 Slater 规则（知识页，可视化类型 property-plot；数值全部由规则算出）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { PropertyData, Quantity, PlotNote } from '../../../knowledge/property.ts';
import { ELEMENT_SOURCES, IE, elementKeys, only, symbols } from '../../../knowledge/element-data.ts';
import { atomConf, name, ruleConf, slater } from '../../../knowledge/aufbau.ts';

const light = symbols(1, 54);
const ln = symbols(57, 71);
const syms = [...light, ...ln];
const keys = elementKeys(syms);
const Zof = (s: string) => keys.find((k) => k.id === s)!.z!;

/** outermost shell and its Slater result; undefined for Pd, which has no 5s electron */
function outer(s: string) {
  const Z = Zof(s);
  const c = atomConf(Z);
  const n = Math.max(...Object.keys(ruleConf(Z)).map((x) => +x[0]));
  const l = c[name(n, 1)] ? 1 : 0;
  return c[name(n, l)] ? { n, l, ...slater(Z, c, n, l) } : undefined;
}
const inner = (s: string, n: number, l: number) => (atomConf(Zof(s))[name(n, l)] ? slater(Zof(s), atomConf(Zof(s)), n, l) : undefined);

const collect = (ks: string[], f: (s: string) => number | undefined) => Object.fromEntries(ks.map((s) => [s, f(s)] as const).filter((x): x is [string, number] => x[1] !== undefined));
const q = (id: string, label: string, values: Record<string, number>, extra: Partial<Quantity> = {}): Quantity => ({ id, label, unit: '', digits: 2, src: 'slater', calc: true, values, ...extra });

const val = q('val', '最外层电子的有效核电荷 Z*', collect(syms, (s) => outer(s)?.Zeff), { missing: { Pd: 'Pd 没有 5s 电子（4d¹⁰）' } });
const d3 = q('d3', '3d 电子的 Z*', collect(symbols(21, 36), (s) => inner(s, 3, 2)?.Zeff));
const f4 = q('f4', '4f 电子的 Z*', collect(ln, (s) => inner(s, 4, 3)?.Zeff), { missing: { La: 'La 没有 4f 电子（5d¹ 6s²）' } });
const S = q('S', '屏蔽常数 S', collect(syms, (s) => outer(s)?.S), { missing: { Pd: 'Pd 没有 5s 电子（4d¹⁰）' } });
/** complete screening by all inner shells, none within the shell: Z minus the electrons of the shells below n */
const simple = q('simple', 'Z − 内层电子数', collect(light, (s) => { const o = outer(s); return o && Zof(s) - Object.entries(atomConf(Zof(s))).filter(([x]) => +x[0] < o.n).reduce((a, [, k]) => a + k, 0); }), { src: 'simple', digits: 0, missing: { Pd: 'Pd 没有 5s 电子（4d¹⁰）' } });
const nuc = q('Z', '核电荷 Z', collect(syms, Zof), { src: 'z', digits: 0 });

const WORD: Record<string, string> = { same: '同组其他电子', 'n-1': 'n − 1 层', inner: '更内层', left: '左侧各组' };
const spell = (s: string, what: string, r: { S: number; Zeff: number; parts: { label: string; k: number; w: number }[] }) =>
  `${s} 的 ${what} 电子：S = ${r.parts.map((p) => `${p.k} × ${p.w.toFixed(2)}（${WORD[p.label]}）`).join(' + ') || '0'} = ${r.S.toFixed(2)}，Z* = ${Zof(s)} − ${r.S.toFixed(2)} = ${r.Zeff.toFixed(2)}。`;
/** the whole sum for every element, so that each value can be followed */
const sums: PlotNote[] = syms.flatMap((s): PlotNote[] => {
  const o = outer(s);
  const out: PlotNote[] = [];
  if (o) out.push(...['val', 'S'].map((id) => ({ key: s, q: id, text: spell(s, name(o.n, o.l), o) })));
  const own = (n: number, l: number, set: string) => {
    const i = inner(s, n, l);
    if (i || o) out.push({ key: s, set, text: [i && spell(s, name(n, l), i), o && spell(s, name(o.n, o.l), o)].filter(Boolean).join(' ') });
  };
  if (Zof(s) >= 21 && Zof(s) <= 30) own(3, 2, 'd3');
  if (Zof(s) >= 57) own(4, 3, 'f4');
  return out;
});

const data: PropertyData = {
  keyKind: 'element',
  sources: {
    ...ELEMENT_SOURCES,
    slater: 'Slater 规则，按 G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., 2.2.4 的分组和系数；电子排布取自站内周期表（NIST）',
    simple: 'Z 减去更低主层的全部电子数（T. L. Brown 等, Chemistry: The Central Science, 12th ed., 式 7.1 的粗略估计）',
    z: '原子序数，也就是原子核中的质子数',
  },
  keys,
  quantities: [val, S, simple, nuc, d3, f4, only(IE, syms)],
  sets: [
    { id: 'p2', label: '第 2 周期', x: ['group'], y: ['val', 'S', 'simple'], series: [{ id: 'a', label: '第 2 周期', keys: symbols(3, 10) }] },
    { id: 'p23', label: '第 2、3 周期对比', x: ['group'], y: ['val', 'S', 'simple'], series: [{ id: 'a', label: '第 2 周期', keys: symbols(3, 10) }, { id: 'b', label: '第 3 周期', keys: symbols(11, 18) }] },
    { id: 'all', label: 'Z = 1 到 54', x: ['z'], y: ['val', 'S', 'simple'], series: [{ id: 'a', label: '最外层电子', keys: light }] },
    { id: 'two', label: 'Slater 规则与粗略估计', x: ['z'], yLabel: 'Z*', series: [{ id: 'a', label: 'Slater 规则', q: 'val', keys: symbols(3, 20) }, { id: 'b', label: 'Z − 内层电子数', q: 'simple', keys: symbols(3, 20) }] },
    { id: 'd3', label: '3d 与 4s（Sc 到 Zn）', x: ['z'], yLabel: 'Z*', series: [{ id: 'a', label: '4s 电子', q: 'val', keys: symbols(21, 30) }, { id: 'b', label: '3d 电子', q: 'd3', keys: symbols(21, 30) }] },
    { id: 'f4', label: '4f 与 6s（镧系）', x: ['z'], yLabel: 'Z*', series: [{ id: 'a', label: '6s 电子', q: 'val', keys: ln }, { id: 'b', label: '4f 电子', q: 'f4', keys: ln }] },
    { id: 'g1', label: '第 1 族', x: ['period'], y: ['val', 'S', 'simple'], series: [{ id: 'a', label: '第 1 族', keys: ['Li', 'Na', 'K', 'Rb'] }] },
    { id: 'ie', label: 'Z* 与第一电离能', x: ['val'], y: ['ie'], series: [{ id: 'a', label: '第 2 周期', keys: symbols(3, 10), line: false }, { id: 'b', label: '第 3 周期', keys: symbols(11, 18), line: false }] },
  ],
  notes: [
    ...sums,
    { set: 'p2', q: 'val', text: '每向右一个元素，核电荷加 1，屏蔽只加 0.35，所以 Z* 每次增加 0.65。这是同周期半径减小、电离能增大的主要原因。' },
    { set: 'p23', q: 'val', text: '两个周期的斜率相同，都是每个元素 0.65。第 3 周期整体略高，因为内层的 8 个电子每个只屏蔽 0.85。' },
    { set: 'all', q: 'val', text: '主族元素每次增加 0.65；过渡元素每次只增加约 0.15，因为新电子进入 n − 1 层，屏蔽 0.85。每个新周期开始时突然下降。' },
    { q: 'S', text: 'S 随电子数增加，但总是比 Z 增加得慢（同层电子）或几乎一样快（内层电子）。' },
    { q: 'simple', text: '这种估计假设内层完全屏蔽、同层完全不屏蔽。它给出正确的方向，但把同周期的增长估得过快。' },
    { set: 'two', text: '粗略估计每个元素增加 1，Slater 规则只增加 0.65，因为同层电子也有一些屏蔽。在 Li、Na 等元素处，Slater 值更大，因为它承认外层电子会钻穿到内层。' },
    { set: 'd3', text: '在 Sc 处两者相等（3.00），之后 3d 的 Z* 更大，差距到 Zn 越来越大。所以形成阳离子时先失去 4s 电子。' },
    { set: 'f4', text: '4f 电子的 Z* 迅速增大，说明 4f 自身在收缩。但按这套规则，4f 对 6s 的屏蔽是 1.00，6s 的 Z* 几乎不变（2.85 到 3.00），也就推不出镧系收缩。实际上 4f 屏蔽得不完全，这是 Slater 规则的一个明显缺陷。' },
    { set: 'g1', q: 'val', text: 'Na、K、Rb 都是 2.20。所以同族向下电离能减小，主要是因为 n 增大，而不是 Z* 改变。' },
    { set: 'ie', q: 'ie', text: '同一周期内，Z* 大的元素电离能也大。B、O、Al、S 偏低：Slater 规则不区分 s 与 p，也不考虑电子成对，所以看不出这几处下降。' },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'effective-charge',
  title: '有效核电荷与 Slater 规则（Effective nuclear charge and Slater’s rules）',
  viz: 'property-plot',
  data,
  defaults: { set: 'p2', y: 'val', x: 'group', key: 'O' },
  formulas: [
    {
      tex: String.raw`Z^*=Z-S`,
      note: '把其他电子的排斥看作抵消了一部分核电荷。这是中心场近似：每个电子只感受到一个球对称的平均势场。',
    },
    {
      tex: String.raw`S_{ns,\,np}=0.35\,N_{\text{同组}}+0.85\,N_{n-1}+1.00\,N_{\le n-2}`,
      note: '用于 s、p 电子。N 同组不包括电子自己；1s 电子之间用 0.30。分组为 (1s)(2s,2p)(3s,3p)(3d)(4s,4p)(4d)(4f)(5s,5p)…，右侧各组的电子不屏蔽左侧的电子。',
    },
    {
      tex: String.raw`S_{nd,\,nf}=0.35\,N_{\text{同组}}+1.00\,N_{\text{左侧各组}}`,
      note: '用于 d、f 电子。它们很少钻进内层，所以左侧的电子按完全屏蔽计。',
    },
  ],
  conventions: [
    '系数和分组按 Miessler 第 5 版 2.2.4。Slater 原文的编号方式不同，规则内容相同。',
    '电子排布用实测的基态，包括 Cr、Cu 等例外；所以曲线在这些元素处有小的转折。',
    '这些系数是半经验的，用来估计趋势。要更准确的 Z*，需用自洽场计算的结果。',
  ],
  steps: [
    { title: '算一个例子', text: '默认高亮 O 的 2p 电子：S = 5 × 0.35 + 2 × 0.85 = 3.45，Z* = 8 − 3.45 = 4.55。切换高亮的元素，结论中会写出每个元素的算式。' },
    { title: '同周期', text: '从 Li 到 Ne，Z* 从 1.30 增加到 5.85，每次增加 0.65。同层电子屏蔽得差，核电荷的增加大部分留了下来。' },
    { title: '与粗略估计对照', text: '显示范围选“Slater 规则与粗略估计”：只减去内层电子数时，斜率是 1。两条线交叉，说明同层电子的屏蔽和外层电子的钻穿都不能忽略。' },
    { title: '3d 与 4s', text: '选“3d 与 4s”，高亮 Ni：3d 的 Z* 是 7.55，4s 只有 4.05。4s 电子结合得较松，先失去。' },
    { title: '同族', text: '选“第 1 族”：Na 以后 Z* 不变。电离能的下降来自主量子数增大。' },
    { title: '规则的局限', text: '选“4f 与 6s”：规则给出几乎不变的 6s Z*，与镧系收缩不符。再选“Z* 与第一电离能”，看哪些点偏离总趋势。' },
  ],
  crossLinks: ['inorganic/atomic-structure/periodic-trends', 'inorganic/atomic-structure/relativistic-lanthanide'],
  prerequisites: ['inorganic/atomic-structure/electron-configuration', 'inorganic/atomic-structure/radial-penetration'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 2 章，2.2.4 Shielding',
    'T. L. Brown 等, Chemistry: The Central Science, 12th ed., Pearson, 2012：第 7 章，7.2 Effective Nuclear Charge',
  ],
};

export default item;
