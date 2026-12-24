// Data model of the visualization type "property-plot" (no DOM): sourced or computed values of keys (elements,
// ions, ligands, complexes ...), drawn as line or scatter plots. A missing value stays missing: it interrupts the
// line and is listed with its reason, never interpolated.

/** one thing that has properties */
export interface PlotKey {
  id: string;
  /** label at the point: 'Fe', 'La³⁺', 'NH₃' */
  label: string;
  /** name for the text; default: label */
  name?: string;
  z?: number;
  group?: number;
  period?: number;
}

/** one property */
export interface Quantity {
  id: string;
  label: string;
  /** '' = dimensionless */
  unit: string;
  digits: number;
  values: Record<string, number>;
  /** id in `sources` that holds for all values ... */
  src: string;
  /** ... except these */
  srcOf?: Record<string, string>;
  /** values calculated on this site from a stated formula (src then names the formula) */
  calc?: boolean;
  /** why a value is missing */
  missing?: Record<string, string>;
  /** less certain values (theoretical, estimated, 待核实): hollow marker and this remark */
  flag?: Record<string, string>;
  /** remark on conditions or definition, shown under the table */
  condition?: string;
  /** logarithmic axis (positive values only) */
  log?: boolean;
}

/** 'z' | 'group' | 'period' of the keys, 'order' = position in the list, otherwise the id of a quantity */
export type XAxis = string;

export interface PlotSeries {
  id: string;
  label: string;
  keys: string[];
  /** this series always shows the quantity q (several quantities with the same unit in one plot) */
  q?: string;
  /** false: points only */
  line?: boolean;
}

export interface PlotSet {
  id: string;
  label: string;
  /** first entry = default */
  x: XAxis[];
  series: PlotSeries[];
  /** quantities offered on the y axis; default: every quantity with at least two values here. Ignored if all series carry q */
  y?: string[];
  /** y-axis title when the series carry their own quantities */
  yLabel?: string;
}

/** explanation; shown when all given fields match. The most specific remark on a key and on a plot are shown */
export interface PlotNote { key?: string; set?: string; q?: string; text: string }

export interface PropertyData {
  sources: Record<string, string>;
  keys: PlotKey[];
  quantities: Quantity[];
  sets: PlotSet[];
  notes: PlotNote[];
  /** label of the key selector in the interface: element, ion, ligand, complex or species (ions and molecules mixed) */
  keyKind: 'element' | 'ion' | 'ligand' | 'complex' | 'species';
}

export interface PlotPoint { key: PlotKey; x: number; y: number; flag?: string }
export interface PlotLine {
  id: string;
  label: string;
  q: Quantity;
  line: boolean;
  /** runs of neighbouring keys that have values; a gap separates two runs */
  runs: PlotPoint[][];
  missing: { key: PlotKey; reason?: string }[];
}
export interface Plot { set: PlotSet; x: XAxis; y: string; lines: PlotLine[]; unit: string; log: boolean }

const own = (s: PlotSet) => s.series.every((r) => r.q);
const quantity = (d: PropertyData, id: string) => d.quantities.find((q) => q.id === id);

/** quantities offered for a set ([] when the series carry their own) */
export function yOptions(d: PropertyData, s: PlotSet): Quantity[] {
  if (own(s)) return [];
  const has = (q: Quantity) => s.series.reduce((a, r) => a + r.keys.filter((k) => k in q.values).length, 0) >= 2;
  return (s.y ? s.y.map((id) => quantity(d, id)!) : d.quantities).filter((q) => q && has(q));
}

export function xValue(d: PropertyData, x: XAxis, k: PlotKey, i: number): number | undefined {
  if (x === 'order') return i + 1;
  if (x === 'z' || x === 'group' || x === 'period') return k[x];
  return quantity(d, x)?.values[k.id];
}

export function plotOf(d: PropertyData, setId: string, yId: string, x: XAxis): Plot {
  const set = d.sets.find((s) => s.id === setId) ?? d.sets[0];
  const lines = set.series.map((r): PlotLine => {
    const q = quantity(d, r.q ?? yId)!;
    const runs: PlotPoint[][] = [[]];
    const missing: PlotLine['missing'] = [];
    r.keys.forEach((id, i) => {
      const key = d.keys.find((k) => k.id === id)!;
      const xv = xValue(d, x, key, i);
      const y = q.values[id];
      if (y === undefined || xv === undefined) {
        missing.push({ key, reason: q.missing?.[id] });
        if (runs[runs.length - 1].length) runs.push([]);
      } else runs[runs.length - 1].push({ key, x: xv, y, flag: q.flag?.[id] });
    });
    return { id: r.id, label: r.label, q, line: r.line !== false, runs: runs.filter((a) => a.length), missing };
  });
  return { set, x, y: own(set) ? '' : yId, lines, unit: lines[0].q.unit, log: lines.every((l) => !!l.q.log) };
}

/** remarks for the current plot: the most specific one on the key, then the most specific one on the plot */
export function notesFor(d: PropertyData, setId: string, q: string, key: string): string[] {
  const ok = d.notes.filter((n) => (!n.set || n.set === setId) && (!n.q || n.q === q) && (!n.key || n.key === key));
  const best = (a: PlotNote[]) => a.map((n) => ({ n, w: (n.set ? 1 : 0) + (n.q ? 1 : 0) })).sort((p, r) => r.w - p.w)[0]?.n.text;
  return [best(ok.filter((n) => n.key)), best(ok.filter((n) => !n.key))].filter((t): t is string => !!t);
}

/** lower edge of the page title that lies over the drawing area (it may wrap into several lines) */
export function titleBottom(host: HTMLElement): number {
  const el = host.parentElement?.querySelector<HTMLElement>('#ovTitle');
  return el ? el.offsetTop + el.offsetHeight : 0;
}

/** height to keep free at the bottom: `min`, or more where the legend box sits there (narrow pages) */
/** right limit of the series legend on the canvas: it must not run under the page's own legend box */
export function legendRight(host: HTMLElement, y: number, right: number): number {
  const el = host.parentElement?.querySelector<HTMLElement>('#ovLegend');
  return el && el.offsetTop < y + 8 && el.offsetTop + el.offsetHeight > y - 8 ? Math.min(right, el.offsetLeft - 6) : right;
}
export function bottomMargin(host: HTMLElement, height: number, min: number): number {
  const el = host.parentElement?.querySelector<HTMLElement>('#ovLegend');
  return el && el.offsetTop > height / 2 ? Math.max(min, height - el.offsetTop + 50) : min;
}

/** round tick positions */
export function ticks(lo: number, hi: number, count: number): number[] {
  const raw = (hi - lo) / Math.max(1, count);
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw * 0.999)!;
  const out: number[] = [];
  for (let i = Math.ceil(lo / step - 1e-9); i * step <= hi + 1e-9 * step; i++) out.push(i * step);
  return out;
}

export function checkPropertyData(d: PropertyData): string[] {
  const out: string[] = [];
  const dup = (what: string, ids: string[]) => { for (const i of new Set(ids.filter((x, j) => ids.indexOf(x) !== j))) out.push(`${what} 重复：${i}`); };
  dup('key', d.keys.map((k) => k.id));
  dup('quantity', d.quantities.map((q) => q.id));
  dup('set', d.sets.map((s) => s.id));
  const keys = new Set(d.keys.map((k) => k.id));
  for (const [id, t] of Object.entries(d.sources)) if (!t.trim()) out.push(`来源 ${id} 为空`);
  for (const q of d.quantities) {
    if (!d.sources[q.src]) out.push(`${q.id}：没有来源`);
    for (const [k, s] of Object.entries(q.srcOf ?? {})) if (!d.sources[s] || !(k in q.values)) out.push(`${q.id}/${k}：单独的来源不存在`);
    if (!Object.keys(q.values).length) out.push(`${q.id}：没有数值`);
    for (const [k, v] of Object.entries(q.values)) {
      if (!keys.has(k)) out.push(`${q.id}：没有 key ${k}`);
      if (!Number.isFinite(v)) out.push(`${q.id}/${k}：不是有限值`);
      if (q.log && !(v > 0)) out.push(`${q.id}/${k}：对数坐标要求正值`);
      if (q.missing?.[k]) out.push(`${q.id}/${k}：既有数值又标为缺失`);
    }
    for (const k of [...Object.keys(q.missing ?? {}), ...Object.keys(q.flag ?? {})]) if (!keys.has(k)) out.push(`${q.id}：没有 key ${k}`);
    for (const k of Object.keys(q.flag ?? {})) if (!(k in q.values)) out.push(`${q.id}/${k}：有标注但没有数值`);
  }
  for (const s of d.sets) {
    if (!s.x.length || !s.series.length) out.push(`${s.id}：没有横坐标或系列`);
    const carried = s.series.filter((r) => r.q).length;
    if (carried && carried < s.series.length) out.push(`${s.id}：各系列要么都指定性质，要么都不指定`);
    for (const r of s.series) {
      dup(`${s.id}/${r.id} 的 key`, r.keys);
      for (const k of r.keys) if (!keys.has(k)) out.push(`${s.id}/${r.id}：没有 key ${k}`);
      if (r.q && !quantity(d, r.q)) out.push(`${s.id}/${r.id}：没有性质 ${r.q}`);
    }
    for (const y of s.y ?? []) if (!quantity(d, y)) out.push(`${s.id}：没有性质 ${y}`);
    for (const x of s.x) if (!['z', 'group', 'period', 'order'].includes(x) && !quantity(d, x)) out.push(`${s.id}：没有横坐标 ${x}`);
    if (out.length) continue;
    const ys = yOptions(d, s).map((q) => q.id);
    if (!carried && !ys.length) out.push(`${s.id}：没有可画的性质`);
    for (const x of s.x) for (const y of carried ? [''] : ys) {
      const p = plotOf(d, s.id, y, x);
      if (new Set(p.lines.map((l) => l.q.unit)).size > 1) out.push(`${s.id}：同一张图里的单位不同`);
      if (p.lines.reduce((a, l) => a + l.runs.flat().length, 0) < 2) out.push(`${s.id}/${y}/${x}：少于两个点`);
      if (!p.lines.flatMap((l) => l.runs.flat()).every((q) => Number.isFinite(q.x) && Number.isFinite(q.y))) out.push(`${s.id}/${y}/${x}：有非有限值`);
    }
  }
  for (const n of d.notes) {
    if (!n.text.trim()) out.push('有空的说明');
    if ((n.key && !keys.has(n.key)) || (n.set && !d.sets.some((s) => s.id === n.set)) || (n.q && !quantity(d, n.q))) out.push(`说明指向不存在的条目：${n.text.slice(0, 20)}`);
  }
  return out;
}
