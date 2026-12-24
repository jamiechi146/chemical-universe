// Pages of the data tables for organic chemistry (T07-T15). Each page is a chart with one lane per class and the
// full table below; both come from one description, so a table only needs its rows, columns and lanes.
import type { SectionMeta, TableMeta, TableSource } from '../data/tables/types.ts';
import { C_CLASSES, C_SHIFTS, H_CLASSES, H_SHIFTS, type Shift } from '../data/tables/spectroscopy/shifts.ts';
import { COUPLINGS, FRAGMENTS, IR_BANDS, IR_CLASSES, J_CLASSES, type Intensity } from '../data/tables/spectroscopy/bands.ts';
import { BOND_CLASSES, HF, LENGTHS, LENGTH_CLASSES } from '../data/tables/structure/bonds.ts';
import { A_CLASSES, A_VALUES, SIGMA } from '../data/tables/substituents/values.ts';
import { SRC } from '../data/tables/organic-sources.ts';
import { KCAL, bondEnergies } from '../tables/organic.ts';
import { esc } from '../dom.ts';
import type { UiKey } from '../i18n/index.ts';
import { reportLink, sourcesHtml } from './data.ts';
import { folded, head, page, table, type Col } from './data-tables.ts';

interface Mark {
  id: string;
  /** a point or a range */
  x: number | [number, number];
  label: string;
  hollow?: boolean;
}
export interface ChartSpec {
  min: number;
  max: number;
  step: number;
  /** axis runs from high to low, as in spectra */
  reverse?: boolean;
  title: string;
  lanes: { name: string; marks: Mark[] }[];
}

/** lanes with points and ranges; marks closer than their width are moved to another row of the lane */
export function chart(c: ChartSpec): string {
  const W = 1100;
  const L = 232;
  const R = 24;
  const x = (v: number) => {
    const f = (v - c.min) / (c.max - c.min);
    return L + (c.reverse ? 1 - f : f) * (W - L - R);
  };
  let y = 8;
  let body = '';
  for (const lane of c.lanes) {
    const rows: number[] = [];
    const items = lane.marks
      .map((m) => {
        const [a, b] = Array.isArray(m.x) ? [x(m.x[0]), x(m.x[1])] : [x(m.x), x(m.x)];
        return { m, a: Math.min(a, b), b: Math.max(a, b) };
      })
      .sort((p, q) => p.a - q.a);
    const top = y;
    let marks = '';
    for (const { m, a, b } of items) {
      const wide = b - a > 10;
      const [from, to] = wide ? [a, b] : [(a + b) / 2 - 5.5, (a + b) / 2 + 5.5];
      let k = rows.findIndex((end) => from - end >= 1.5);
      if (k < 0) k = rows.push(0) - 1;
      rows[k] = to;
      const cy = top + 14 + k * 14;
      const attr = `data-id="${esc(m.id)}" class="${m.hollow ? 'unc' : ''}"`;
      marks += wide ? `<rect x="${from.toFixed(1)}" y="${cy - 5}" width="${(to - from).toFixed(1)}" height="10" rx="4" ${attr}><title>${esc(m.label)}</title></rect>` : `<circle cx="${((a + b) / 2).toFixed(1)}" cy="${cy}" r="5" ${attr}><title>${esc(m.label)}</title></circle>`;
    }
    const h = Math.max(30, 28 + (rows.length - 1) * 14);
    body += `<text class="lane" x="0" y="${top + h / 2 + 4}">${esc(lane.name)}</text>${marks}<line class="gr" x1="${L}" x2="${W - R}" y1="${top + h}" y2="${top + h}"/>`;
    y += h;
  }
  const ticks = [];
  for (let v = Math.ceil(c.min / c.step) * c.step; v <= c.max + 1e-9; v += c.step) ticks.push(+v.toFixed(6));
  const H = y + 38;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${c.title}；全部数值见下面的表`)}">${ticks.map((v) => `<line class="gr" x1="${x(v)}" x2="${x(v)}" y1="8" y2="${y}"/><text x="${x(v)}" y="${y + 16}" text-anchor="middle">${String(v).replace('-', '−')}</text>`).join('')}${body}<text x="${(W + L) / 2}" y="${H - 4}" text-anchor="middle">${esc(c.title)}</text></svg>`;
}

interface Spec<R> {
  chart?: ChartSpec;
  /** paragraphs of HTML (content) */
  notes: string[];
  rows: R[];
  cols: Col<R>[];
  id: (r: R) => string;
  text: (r: R) => string;
  group?: { label: UiKey; options: Record<string, string>; of: (r: R) => string };
  sources: TableSource[];
}

function build<R>(root: HTMLElement, sec: SectionMeta, tab: TableMeta, q: string, o: Spec<R>) {
  const s = page(root, sec, tab);
  s.wrap.innerHTML = `${head(sec, tab)}${o.chart ? `<div class="dscroll"><div class="dtrend ladder">${chart(o.chart)}</div></div><p class="dtip">点图上的标记，在下面的表里找到对应的一行。</p>` : ''}${o.notes.map((n) => `<p class="dnote">${n}</p>`).join('')}${folded(o.rows.length, !o.chart)}${sourcesHtml(o.sources)}${reportLink()}`;
  const go = table<R>(s.wrap.querySelector('.grid')!, { rows: o.rows, cols: o.cols, id: o.id, text: o.text, group: o.group }, q);
  s.wrap.querySelector('.ladder')?.addEventListener('click', (e) => {
    const id = (e.target as Element).closest('[data-id]')?.getAttribute('data-id');
    if (id) go(id);
  });
  return s;
}

export const lanesOf = <R>(classes: Partial<Record<string, string>>, rows: R[], cls: (r: R) => string, mark: (r: R, i: number) => Mark) =>
  Object.entries(classes).map(([k, name]) => ({ name: name!, marks: rows.map((r, i) => ({ r, i })).filter((o) => cls(o.r) === k).map((o) => mark(o.r, o.i)) }));
export const minus = (x: number | string) => String(x).replace('-', '−');
const span = (r: [number, number]) => (r[0] === r[1] ? minus(r[0]) : `${minus(r[0])} – ${minus(r[1])}`);
export const link = (href: string, name: string) => `<a href="${href}">${name}</a>`;
type Page = (root: HTMLElement, sec: SectionMeta, tab: TableMeta, q: string) => ReturnType<typeof page>;

/* ---------- T07, T08 ---------- */
const shifts = (list: Shift[], classes: Partial<Record<string, string>>, axis: [number, number, number], nucleus: string, notes: string[]): Page => (root, sec, tab, q) => {
  const val = (s: Shift) => (Array.isArray(s.d) ? (s.d[0] + s.d[1]) / 2 : s.d);
  const digits = (s: Shift) => (Array.isArray(s.d) ? `${s.d[0].toFixed(2)}–${s.d[1].toFixed(2)}` : minus(s.d.toFixed(2)));
  const rows = list.map((s, i) => ({ ...s, i }));
  type R = (typeof rows)[number];
  return build<R>(root, sec, tab, q, {
    chart: { min: axis[0], max: axis[1], step: axis[2], reverse: true, title: `δ(${nucleus}) / ppm，CDCl₃`, lanes: lanesOf(classes, rows, (r) => r.cls, (r) => ({ id: String(r.i), x: val(r), label: `${r.zh} ${r.at} ${digits(r)}`, hollow: r.cls === 'exch' })) },
    notes: [...notes, `想看位移和裂分怎样产生，见${link(`#/organic/structure-determination/${nucleus === '¹H' ? 'proton-nmr' : 'carbon-nmr'}`, nucleus === '¹H' ? '¹H NMR' : '¹³C NMR 与 DEPT')}。`],
    rows,
    id: (r) => String(r.i),
    text: (r) => `${r.zh} ${r.en} ${r.at}`,
    group: { label: 'dtClass', options: classes as Record<string, string>, of: (r) => r.cls },
    cols: [
      { key: 'name', label: 'dtCompound', val: (r) => r.zh, html: (r) => esc(`${r.zh}（${r.en}）`) },
      { key: 'at', label: 'dtAt', val: (r) => r.at, html: (r) => esc(r.at) },
      { key: 'd', label: 'dtShift', num: true, val, html: (r) => `<b>${digits(r)}</b>` },
      ...(nucleus === '¹H' ? [{ key: 'm', label: 'dtMult' as UiKey, val: (r: R) => r.m ?? '', html: (r: R) => esc(r.m ?? '') }] : []),
      { key: 'cls', label: 'dtClass', val: (r) => r.cls, html: (r) => esc(classes[r.cls] ?? '') },
    ],
    sources: [SRC.fulmer],
  });
};
const h1 = shifts(H_SHIFTS, H_CLASSES, [0, 10.5, 1], '¹H', [
  '这里给的是具体化合物在 CDCl₃ 中的实测值，不是“范围”。同一类环境的点聚在一起，就能看出常见的范围；取代基不同时会偏离。',
  'O–H 和 N–H（空心点）的位移随浓度、温度和溶剂变化很大，表中数值只对稀溶液有参考意义。',
  '来源中没有羧酸 O–H、末端炔氢和胺 N–H 在 CDCl₃ 中的数值，所以暂缺。裂分：s 单峰，d 二重峰，t 三重峰，q 四重峰，sept 七重峰，m 多重峰，br 宽峰。',
]);
const c13 = shifts(C_SHIFTS, C_CLASSES, [-10, 220, 20], '¹³C', ['这里给的是具体化合物在 CDCl₃ 中的实测值。羰基碳可以分成两组：酯、酰胺、羧酸在 155–180，醛、酮在 190 以上，因为 O、N 的孤对电子向羰基离域，使羰基碳上的正电性减弱。']);

/* ---------- T09-T11 ---------- */
const couplings: Page = (root, sec, tab, q) => {
  const rows = COUPLINGS.map((c, i) => ({ ...c, i }));
  type R = (typeof rows)[number];
  return build<R>(root, sec, tab, q, {
    chart: { min: -20, max: 260, step: 20, title: 'J / Hz', lanes: lanesOf(J_CLASSES, rows, (r) => r.cls, (r) => ({ id: String(r.i), x: r.j, label: `${r.zh} ${r.type} ${span(r.j)} Hz` })) },
    notes: ['数值是常见范围。来源只对饱和碳的同碳偶合标了负号；仪器谱图上直接看到的是 J 的绝对值。', '烯的反式偶合比顺式大，因为两个 C–H 键反式共平面时 σ 与 σ* 重叠最好；¹J(CH) 随碳的 s 成分增加而变大：sp³ < sp² < sp。'],
    rows,
    id: (r) => String(r.i),
    text: (r) => `${r.zh} ${r.path} ${r.type}`,
    group: { label: 'dtClass', options: J_CLASSES, of: (r) => r.cls },
    cols: [
      { key: 'zh', label: 'dtEnv', val: (r) => r.zh, html: (r) => esc(r.zh) },
      { key: 'path', label: 'dtPath', val: (r) => r.path, html: (r) => esc(r.path) },
      { key: 'type', label: 'dtType', val: (r) => r.type, html: (r) => esc(r.type) },
      { key: 'j', label: 'dtJ', num: true, val: (r) => (r.j[0] + r.j[1]) / 2, html: (r) => `<b>${span(r.j)}</b>` },
    ],
    sources: [SRC.duke],
  });
};

const INT: Record<Intensity, string> = { str: '强', med: '中', wk: '弱', var: '可变', 'med-str': '中到强', 'med-wk': '中到弱' };
const ir: Page = (root, sec, tab, q) => {
  const rows = IR_BANDS.map((b, i) => ({ ...b, i }));
  type R = (typeof rows)[number];
  return build<R>(root, sec, tab, q, {
    chart: { min: 600, max: 3800, step: 400, reverse: true, title: 'ν̃ / cm⁻¹', lanes: Object.entries(IR_CLASSES).map(([k, name]) => ({ name, marks: rows.filter((r) => r.cls === k).flatMap((r) => r.at.map((x) => ({ id: String(r.i), x, label: `${r.zh} ${r.vib} ${span(x)}` }))) })) },
    notes: [`范围是官能团的常见吸收位置；圆点是单个数值或很窄的范围。频率由键的强弱和原子质量决定，见${link('#/organic/structure-determination/ir-modes', '红外光谱')}。`, 'C=O 的位置最有用：共轭使频率降低，环张力使频率升高，吸电子的 Cl、O 使频率升高，给电子的 N 使频率降低。'],
    rows,
    id: (r) => String(r.i),
    text: (r) => `${r.zh} ${r.vib}`,
    group: { label: 'dtClass', options: IR_CLASSES, of: (r) => r.cls },
    cols: [
      { key: 'zh', label: 'dtFg', val: (r) => r.zh, html: (r) => esc(r.zh) },
      { key: 'vib', label: 'dtVib', val: (r) => r.vib, html: (r) => esc(r.vib) },
      { key: 'at', label: 'dtWn', num: true, val: (r) => r.at[0][0], html: (r) => `<b>${r.at.map(span).join('，')}</b>` },
      { key: 'int', label: 'dtInt', val: (r) => r.int, html: (r) => esc(INT[r.int]) },
      { key: 'note', label: 'dtNote', val: (r) => r.note ?? '', html: (r) => esc(r.note ?? '') },
    ],
    sources: [SRC.ir],
  });
};

const sub = (f: string) => esc(f).replace(/(\d+)/g, '<sub>$1</sub>');
const ms: Page = (root, sec, tab, q) => {
  const rows = FRAGMENTS.map((f, i) => ({ ...f, i }));
  type R = (typeof rows)[number];
  const kinds = { ion: '碎片离子（m/z）', loss: '中性丢失（M − m/z）' };
  return build<R>(root, sec, tab, q, {
    notes: [`碎片离子：峰本身的 m/z；中性丢失：分子离子峰与碎片峰的质量差。同一个质量常有几种可能的组成，要结合其他谱图判断。质量数由程序按最丰同位素核对。碎裂途径见${link('#/organic/structure-determination/mass-spec', '质谱')}，同位素峰见${link('#/data/elements/isotopes', '同位素丰度')}。`],
    rows,
    id: (r) => String(r.i),
    text: (r) => `${r.m} ${r.f.join(' ')} ${r.note ?? ''}`,
    group: { label: 'dtClass', options: kinds, of: (r) => r.kind },
    cols: [
      { key: 'm', label: 'dtMass', num: true, val: (r) => r.m, html: (r) => `<b>${r.m}</b>` },
      { key: 'f', label: 'dtComp', val: (r) => r.f[0], html: (r) => r.f.map(sub).join('，') },
      { key: 'kind', label: 'dtClass', val: (r) => r.kind, html: (r) => kinds[r.kind] },
      { key: 'note', label: 'dtNote', val: (r) => r.note ?? '', html: (r) => esc(r.note ?? '') },
    ],
    sources: [SRC.ms],
  });
};

/* ---------- T12, T13 ---------- */
const bde: Page = (root, sec, tab, q) => {
  const rows = bondEnergies().map((b, i) => ({ ...b, i }));
  type R = (typeof rows)[number];
  const err = (r: R) => (r.u === null ? '' : r.u < 0.05 ? '' : ` ± ${r.u < 1 ? r.u.toFixed(1) : Math.ceil(r.u)}`);
  return build<R>(root, sec, tab, q, {
    chart: { min: 180, max: 580, step: 50, title: 'D(298 K) / kJ mol⁻¹', lanes: lanesOf(BOND_CLASSES, rows, (r) => r.cls, (r) => ({ id: String(r.i), x: r.d, label: `${r.bond}（${r.name}） ${r.d.toFixed(0)}${err(r)} kJ/mol` })) },
    notes: [
      '键解离能是气相中把 A–B 均裂成两个自由基所需的焓变：D(A–B) = Δ<sub>f</sub>H(A·) + Δ<sub>f</sub>H(B·) − Δ<sub>f</sub>H(AB)，298.15 K。这里由程序按实验生成焓计算，误差由生成焓的误差合成；来源没有给误差的不写。',
      `C–H 键：甲烷 > 伯 > 仲 > 叔 > 苄位，次序和自由基的稳定性一致，这决定了${link('#/organic/substitution/radical-halogenation', '自由基卤代')}和${link('#/organic/substitution/nbs', 'NBS 溴代')}的位置。O–O 键很弱，所以过氧化物能引发${link('#/organic/addition/radical-hbr', '自由基加成')}。`,
      '烯丙位和苯环的 C–H、C–F 键暂缺：来源中这几个物种的生成焓缺失、误差过大，或明显有误。',
    ],
    rows,
    id: (r) => String(r.i),
    text: (r) => `${r.name} ${r.bond}`,
    group: { label: 'dtClass', options: BOND_CLASSES, of: (r) => r.cls },
    cols: [
      { key: 'bond', label: 'dtBond', val: (r) => r.bond, html: (r) => `<b>${esc(r.bond)}</b>` },
      { key: 'name', label: 'dtCompound', val: (r) => r.name, html: (r) => esc(r.name) },
      { key: 'd', label: 'dtBdeKj', num: true, val: (r) => r.d, html: (r) => `<b>${r.d.toFixed(r.u !== null && r.u < 1 ? 1 : 0)}</b>${err(r)}` },
      { key: 'kcal', label: 'dtBdeKcal', num: true, val: (r) => r.d, html: (r) => (r.d / KCAL).toFixed(1) },
      { key: 'hf', label: 'dtFrom', val: (r) => r.ids.join(), html: (r) => `<span class="hf">${r.ids.slice(1).map((k) => minus(HF[k][0])).join(' + ')} − (${minus(HF[r.ids[0]][0])})；${esc([...new Set(r.ids.map((k) => HF[k][2]))].join('，'))}</span>` },
    ],
    sources: [SRC.hf],
  });
};

const lengths: Page = (root, sec, tab, q) => {
  const rows = LENGTHS.map(([cls, bond, kind, zh, en, r, ref, type], i) => ({ cls, bond, kind, zh, en, r, ref, type, i }));
  type R = (typeof rows)[number];
  return build<R>(root, sec, tab, q, {
    chart: { min: 0.9, max: 2.2, step: 0.1, title: 'r / Å', lanes: lanesOf(LENGTH_CLASSES, rows, (r) => r.cls, (r) => ({ id: String(r.i), x: r.r, label: `${r.bond} ${r.kind}（${r.zh}） ${r.r.toFixed(3)} Å` })) },
    notes: [`每个数值是一个具体分子的气相实验结果。键级越高键越短；碳的 s 成分越多，C–C 和 C–H 越短，见${link('#/organic/structure-bonding/hybrid-orbitals', '杂化')}。酰胺的 C–N（1.350 Å）明显短于胺的 C–N（1.471 Å），说明 N 的孤对电子离域到了 C=O。`, '结构类型：re 平衡结构，r0 基态平均结构，rs 取代结构，rm 质量相关结构；没写的是来源没有说明。不同类型之间可差约 0.01 Å。'],
    rows,
    id: (r) => String(r.i),
    text: (r) => `${r.zh} ${r.en} ${r.bond} ${r.kind}`,
    group: { label: 'dtClass', options: LENGTH_CLASSES, of: (r) => r.cls },
    cols: [
      { key: 'bond', label: 'dtBond', val: (r) => r.bond, html: (r) => `<b>${esc(r.bond)}</b>` },
      { key: 'kind', label: 'dtType', val: (r) => r.kind, html: (r) => esc(r.kind) },
      { key: 'zh', label: 'dtCompound', val: (r) => r.zh, html: (r) => esc(`${r.zh}（${r.en}）`) },
      { key: 'r', label: 'dtLen', num: true, val: (r) => r.r, html: (r) => `<b>${r.r.toFixed(3)}</b>` },
      { key: 'type', label: 'dtStruct', val: (r) => r.type ?? '', html: (r) => esc(r.type ?? '') },
      { key: 'ref', label: 'dtRef', val: (r) => r.ref, html: (r) => esc(r.ref) },
    ],
    sources: [SRC.geo],
  });
};

/* ---------- T14, T15 ---------- */
const sigma: Page = (root, sec, tab, q) => {
  const rows = SIGMA.map(([x, zh, sm, sp, pp, src, approx], i) => ({ x, zh, sm, sp, pp, src, approx, i }));
  type R = (typeof rows)[number];
  const f = (v: number) => (v > 0 ? '+' : '') + minus(v.toFixed(2));
  const plus = (r: R) => (r.pp === null ? '—' : r.approx ? `(${minus(r.pp)})` : f(r.pp));
  return build<R>(root, sec, tab, q, {
    chart: { min: -1.8, max: 1, step: 0.2, title: 'σ', lanes: [
      { name: 'σm（间位）', marks: rows.map((r) => ({ id: String(r.i), x: r.sm, label: `${r.x} σm ${f(r.sm)}` })) },
      { name: 'σp（对位）', marks: rows.map((r) => ({ id: String(r.i), x: r.sp, label: `${r.x} σp ${f(r.sp)}` })) },
      { name: 'σp⁺（对位，正电中心）', marks: rows.filter((r) => r.pp !== null).map((r) => ({ id: String(r.i), x: r.pp!, label: `${r.x} σp⁺ ${plus(r)}`, hollow: r.approx })) },
    ] },
    notes: [`负值表示给电子，正值表示吸电子，以 H 为 0。对位有共轭的给体（NH₂、OCH₃）σp 比 σm 更负；和正电中心直接共轭时要用 σp⁺。用法见${link('#/organic/physical-organic/hammett', 'Hammett 方程')}。`, '括号里（空心点）的 σp⁺ 是来源中标了括号的数值，可靠性较低。“—”表示来源没有给出。'],
    rows,
    id: (r) => String(r.i),
    text: (r) => `${r.zh} ${r.x}`,
    cols: [
      { key: 'x', label: 'dtSub', val: (r) => r.x, html: (r) => `<b>${esc(r.x)}</b>` },
      { key: 'zh', label: 'dtName', val: (r) => r.zh, html: (r) => esc(r.zh) },
      { key: 'sm', label: 'dtSm', num: true, val: (r) => r.sm, html: (r) => f(r.sm) },
      { key: 'sp', label: 'dtSp', num: true, val: (r) => r.sp, html: (r) => f(r.sp) },
      { key: 'pp', label: 'dtSpp', num: true, val: (r) => r.pp, html: (r) => plus(r) },
      { key: 'src', label: 'dtRef', val: (r) => r.src, html: (r) => (r.src === 'lmu' ? 'Hansch, Leo, Taft 1991' : 'Hansch, Leo 1979') },
    ],
    sources: [SRC.lmu, SRC.wired],
  });
};

const aValues: Page = (root, sec, tab, q) => {
  const rows = A_VALUES.map(([cls, x, zh, a, note], i) => ({ cls, x, zh, a, note, i }));
  type R = (typeof rows)[number];
  const show = (r: R, k: number, d: number) => (r.note === '>' ? '> ' : '') + (Array.isArray(r.a) ? r.a.map((v) => (v * k).toFixed(d)).join('–') : (r.a * k).toFixed(k === 1 ? Math.max(1, String(r.a).split('.')[1]?.length ?? 0) : d));
  return build<R>(root, sec, tab, q, {
    chart: { min: 0, max: 5, step: 0.5, title: 'A / kcal mol⁻¹', lanes: lanesOf(A_CLASSES, rows, (r) => r.cls, (r) => ({ id: String(r.i), x: r.a, label: `${r.x} ${show(r, 1, 1)} kcal/mol`, hollow: r.note === '>' })) },
    notes: [`A 值是取代基从平伏键变到直立键时自由能的增加：A = −ΔG°（直立 ⇌ 平伏）。数值越大，越倾向平伏键，见${link('#/organic/conformation/cyclohexane', '环己烷构象')}。`, 'A 值不只看基团大小：C–Br、C–I 键长，离环远，所以 A 值不比 Cl 大；C≡CH 和 CN 是直线形，A 值也很小。叔丁基几乎只在平伏键，来源只给了下限（空心点）。', 'A 值随溶剂和温度变化，不同文献可差 0.1–0.3 kcal/mol。来源没有注明温度和溶剂，只适合定性比较。'],
    rows,
    id: (r) => String(r.i),
    text: (r) => `${r.zh} ${r.x}`,
    group: { label: 'dtClass', options: A_CLASSES, of: (r) => r.cls },
    cols: [
      { key: 'x', label: 'dtSub', val: (r) => r.x, html: (r) => `<b>${esc(r.x)}</b>` },
      { key: 'zh', label: 'dtName', val: (r) => r.zh, html: (r) => esc(r.zh) },
      { key: 'a', label: 'dtAKcal', num: true, val: (r) => (Array.isArray(r.a) ? (r.a[0] + r.a[1]) / 2 : r.a), html: (r) => `<b>${show(r, 1, 1)}</b>` },
      { key: 'kj', label: 'dtAKj', num: true, val: (r) => (Array.isArray(r.a) ? (r.a[0] + r.a[1]) / 2 : r.a), html: (r) => show(r, KCAL, 1) },
      { key: 'note', label: 'dtNote', val: (r) => r.note ?? '', html: (r) => esc(r.note === '>' ? '只有下限' : (r.note ?? '')) },
    ],
    sources: [SRC.ubc],
  });
};

export const ORGANIC_PAGES: Record<string, Page> = {
  'h1-shifts': h1, 'c13-shifts': c13, 'j-couplings': couplings, 'ir-bands': ir, 'ms-fragments': ms,
  'bond-energies': bde, 'bond-lengths': lengths, 'hammett-sigma': sigma, 'a-values': aValues,
};
