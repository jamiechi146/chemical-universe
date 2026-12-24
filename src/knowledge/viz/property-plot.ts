// Visualization type "property-plot" (2D canvas): sourced or computed values against atomic number, group, period,
// list position or a second property. Data model, gaps and checks: src/knowledge/property.ts. The side panel holds
// the same values as a table with their sources. A click or tap on a point selects it (same as the select control).
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { bottomMargin, checkPropertyData, legendRight, notesFor, plotOf, ticks, titleBottom, xValue, yOptions, type Plot, type PlotKey, type PlotPoint, type PropertyData, type Quantity } from '../property.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const T = dict({
  zh: {
    set: '显示范围', y: '纵坐标', x: '横坐标', element: '高亮元素', ion: '高亮离子', ligand: '高亮配体', complex: '高亮配合物', species: '高亮物种',
    z: '原子序数 Z', group: '族', period: '周期', order: '次序',
    legSel: '选中的点', legFlag: '空心：理论值、估计值或待核实', legGap: '缺少数据处断开，不插值',
    aria: '{q}随{x}变化的图：{s}', value: '{n}：{q} {v}。', noValue: '{n}在这张图中没有数值。', noWhy: '{n}在这张图中没有数值：{r}。',
    trend: '{s}：从 {a} 到 {b}，由 {va} 变为 {vb}。', up: '比前一个（{a}）大 {d}', down: '比前一个（{a}）小 {d}', same: '与前一个（{a}）相同',
    missing: '没有数值：{l}。', missingWhy: '没有数值：{l}（{r}）。', src: '来源：', calc: '本站按公式计算：', none: '—', sep: '、', comma: '，', stop: '。',
  },
  en: {
    set: 'Range', y: 'Vertical axis', x: 'Horizontal axis', element: 'Highlight element', ion: 'Highlight ion', ligand: 'Highlight ligand', complex: 'Highlight complex', species: 'Highlight species',
    z: 'Atomic number Z', group: 'Group', period: 'Period', order: 'Position',
    legSel: 'selected point', legFlag: 'hollow: theoretical, estimated or to be verified', legGap: 'line interrupted where data are missing',
    aria: 'Plot of {q} against {x}: {s}', value: '{n}: {q} {v}.', noValue: '{n} has no value in this plot.', noWhy: '{n} has no value in this plot: {r}.',
    trend: '{s}: from {a} to {b} the value goes from {va} to {vb}.', up: '{d} more than the one before ({a})', down: '{d} less than the one before ({a})', same: 'equal to the one before ({a})',
    missing: 'No value: {l}.', missingWhy: 'No value: {l} ({r}).', src: 'Source: ', calc: 'Calculated on this site: ', none: '—', sep: ', ', comma: ', ', stop: '. ',
  },
  ja: {
    set: '表示範囲', y: '縦軸', x: '横軸', element: '強調する元素', ion: '強調するイオン', ligand: '強調する配位子', complex: '強調する錯体', species: '強調する化学種',
    z: '原子番号 Z', group: '族', period: '周期', order: '順序',
    legSel: '選択した点', legFlag: '白抜き：理論値、推定値、または要確認', legGap: 'データがない所で線を切る（補間しない）',
    aria: '{x}に対する{q}の図：{s}', value: '{n}：{q} {v}。', noValue: '{n}はこの図に値がありません。', noWhy: '{n}はこの図に値がありません：{r}。',
    trend: '{s}：{a} から {b} まで、{va} から {vb} に変わります。', up: '前（{a}）より {d} 大きい', down: '前（{a}）より {d} 小さい', same: '前（{a}）と同じ',
    missing: '値なし：{l}。', missingWhy: '値なし：{l}（{r}）。', src: '出典：', calc: 'このサイトで計算：', none: '—', sep: '、', comma: '，', stop: '。',
  },
  fi: {
    set: 'Alue', y: 'Pystyakseli', x: 'Vaaka-akseli', element: 'Korosta alkuaine', ion: 'Korosta ioni', ligand: 'Korosta ligandi', complex: 'Korosta kompleksi', species: 'Korosta hiukkanen',
    z: 'Järjestysluku Z', group: 'Ryhmä', period: 'Jakso', order: 'Järjestys',
    legSel: 'valittu piste', legFlag: 'ontto: teoreettinen, arvioitu tai tarkistettava', legGap: 'viiva katkeaa, kun tieto puuttuu',
    aria: 'Kuvaaja: {q}, vaaka-akselina {x}: {s}', value: '{n}: {q} {v}.', noValue: '{n}: ei arvoa tässä kuvaajassa.', noWhy: '{n}: ei arvoa tässä kuvaajassa: {r}.',
    trend: '{s}: välillä {a}–{b} arvo muuttuu {va} → {vb}.', up: '{d} suurempi kuin edellinen ({a})', down: '{d} pienempi kuin edellinen ({a})', same: 'sama kuin edellinen ({a})',
    missing: 'Ei arvoa: {l}.', missingWhy: 'Ei arvoa: {l} ({r}).', src: 'Lähde: ', calc: 'Laskettu tällä sivustolla: ', none: '—', sep: ', ', comma: ', ', stop: '. ',
  },
});

const INK = '#17202a';
const MUTED = '#5a6673';
const GRID = '#e3e8ed';
const RED = '#c8372d';
/** series colours (contrast above 4.5 on the stage background); the marker shape tells them apart as well */
const COL = ['#155e7a', '#8a5200', '#6a3fa0', '#2c6e3f', '#9c2f6b', '#4b5563'];
const FONT = '"Segoe UI", system-ui, sans-serif';

const num = (v: number, digits: number) => v.toFixed(digits).replace(/^-/, '−');
/** quantities on a logarithmic axis span decades: three significant figures instead of fixed decimals */
const fmt = (v: number, q: Quantity) => (q.log ? String(Number(v.toPrecision(3))) : num(v, q.digits));
const withUnit = (v: number, q: Quantity) => fmt(v, q) + (q.unit ? ' ' + q.unit : '');

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as PropertyData;
  const problems = checkPropertyData(data);
  if (problems.length) throw new Error(problems.join('; '));
  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  cv.style.cursor = 'default';
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  let v = { set: '', y: '', x: '', key: '' };
  let plot: Plot;
  let hits: { p: PlotPoint; px: number; py: number; col: string; below: boolean }[] = [];
  let hover = '';

  const setOf = (id: unknown) => data.sets.find((s) => s.id === id) ?? data.sets[0];
  const keysOf = (id: string): PlotKey[] => {
    const s = setOf(id);
    return [...new Set(s.series.flatMap((r) => r.keys))].map((k) => data.keys.find((q) => q.id === k)!);
  };
  const constrain = (p: ParamValues): ParamValues => {
    const s = setOf(p.set);
    const ys = yOptions(data, s);
    const ks = keysOf(s.id);
    return {
      set: s.id,
      y: ys.some((q) => q.id === p.y) ? p.y : (ys[0]?.id ?? ''),
      x: s.x.includes(String(p.x)) ? p.x : s.x[0],
      key: ks.some((k) => k.id === p.key) ? p.key : ks[0].id,
    };
  };
  const xName = (x: string) => (x === 'z' || x === 'group' || x === 'period' || x === 'order' ? T(x) : data.quantities.find((q) => q.id === x)!.label);
  const xUnit = (x: string) => data.quantities.find((q) => q.id === x)?.unit ?? '';
  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p) as typeof v;
    const s = setOf(c.set);
    const ys = yOptions(data, s);
    const out: ParamSpec[] = [];
    if (data.sets.length > 1) out.push({ id: 'set', label: T('set'), type: 'select', options: data.sets.map((q) => ({ value: q.id, label: q.label })) });
    if (ys.length > 1) out.push({ id: 'y', label: T('y'), type: 'select', options: ys.map((q) => ({ value: q.id, label: q.label })) });
    if (s.x.length > 1) out.push({ id: 'x', label: T('x'), type: 'select', options: s.x.map((x) => ({ value: x, label: xName(x) })) });
    out.push({ id: 'key', label: T(data.keyKind), type: 'select', options: keysOf(s.id).map((k) => ({ value: k.id, label: k.name && k.name !== k.label ? `${k.label} ${k.name}` : k.label })) });
    return out;
  };
  const yTitle = () => (plot.y ? plot.lines[0].q.label : (plot.set.yLabel ?? plot.lines[0].q.label)) + (plot.unit ? ` / ${plot.unit}` : '');

  const marker = (i: number, x: number, y: number, r: number, hollow: boolean, col: string) => {
    ctx.beginPath();
    if (i % 3 === 1) ctx.rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76);
    else if (i % 3 === 2) { ctx.moveTo(x, y - r * 1.2); ctx.lineTo(x + r * 1.1, y + r * 0.8); ctx.lineTo(x - r * 1.1, y + r * 0.8); ctx.closePath(); }
    else ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fillStyle = hollow ? '#f7f9fb' : col;
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  };

  const draw = () => {
    if (!plot) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(280, host.clientWidth || 640);
    const H = Math.max(280, host.clientHeight || 480);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    const narrow = W <= 640;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#f7f9fb';
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'middle';
    ctx.font = `12px ${FONT}`;
    // legend of the series, wrapped into rows
    let lx = narrow ? 14 : 72;
    let ly = Math.max(narrow ? 62 : 84, titleBottom(host) + 14);
    const many = plot.lines.length > 1;
    if (many) for (const [i, l] of plot.lines.entries()) {
      const w = ctx.measureText(l.label).width + 34;
      if (lx + w > legendRight(host, ly, W - (narrow ? 8 : 24)) && lx > 80) { lx = narrow ? 14 : 72; ly += 18; }
      marker(i, lx + 6, ly, 4.5, false, COL[i % COL.length]);
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.fillText(l.label, lx + 16, ly);
      lx += w;
    }
    const pts = plot.lines.flatMap((l) => l.runs.flat());
    const f = (y: number) => (plot.log ? Math.log10(y) : y);
    const cat = plot.x === 'order' || plot.x === 'group' || plot.x === 'period';
    // groups and periods are categories: the empty groups 3-12 of a short period take no room (marked by a break)
    const all = cat ? [...new Set(plot.set.series.flatMap((r) => r.keys.map((k, i) => xValue(data, plot.x, data.keys.find((q) => q.id === k)!, i))))].filter((q): q is number => q !== undefined).sort((a, b) => a - b) : [];
    const pos = (x: number) => (cat ? all.indexOf(x) : x);
    const xs = pts.map((p) => pos(p.x));
    const ys = pts.map((p) => f(p.y));
    const span = (a: number[]) => Math.max(...a) - Math.min(...a) || 1;
    const px = cat ? 0.6 : span(xs) * 0.04;
    const py = span(ys) * 0.12;
    const xr = cat ? [-px, all.length - 1 + px] : [Math.min(...xs) - px, Math.max(...xs) + px];
    const yr = [Math.min(...ys) - py, Math.max(...ys) + py];
    if (yr[0] < 0 && Math.min(...ys) >= 0) yr[0] = 0;
    const x0 = narrow ? 54 : 72;
    const x1 = W - (narrow ? 12 : 28);
    const y0 = many ? ly + 26 : ly + 4;
    const y1 = H - bottomMargin(host, H, 62);
    const X = (x: number) => x0 + ((pos(x) - xr[0]) / (xr[1] - xr[0])) * (x1 - x0);
    const Y = (y: number) => y1 - ((f(y) - yr[0]) / (yr[1] - yr[0])) * (y1 - y0);
    // grid and axes
    const yt = plot.log ? ticks(yr[0], yr[1], 6).filter((e) => Number.isInteger(e)).map((e) => 10 ** e) : ticks(yr[0], yr[1], Math.max(3, Math.round((y1 - y0) / 55)));
    const yd = plot.log ? 0 : Math.max(0, -Math.floor(Math.log10(Math.abs((yt[1] ?? 1) - (yt[0] ?? 0)) || 1) + 1e-9));
    ctx.lineWidth = 1;
    ctx.textAlign = 'right';
    for (const t of yt) {
      ctx.strokeStyle = Math.abs(t) < 1e-12 && !plot.log ? '#9aa5b1' : GRID;
      ctx.beginPath(); ctx.moveTo(x0, Y(t)); ctx.lineTo(x1, Y(t)); ctx.stroke();
      ctx.fillStyle = MUTED;
      ctx.fillText(plot.log ? String(t) : num(t, yd), x0 - 7, Y(t));
    }
    ctx.strokeStyle = '#9aa5b1';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = MUTED;
    if (cat) {
      const every = Math.max(1, Math.ceil((all.length * 22) / (x1 - x0)));
      const lab = (q: number) => (plot.x === 'order' && !many ? data.keys.find((k) => k.id === plot.set.series[0].keys[q - 1])!.label : String(q));
      all.forEach((q, i) => {
        if (i < xr[0] || i > xr[1]) return;
        if (i % every === 0) ctx.fillText(lab(q), X(q), y1 + 14);
        if (i && plot.x === 'group' && q - all[i - 1] > 1) {
          const m = (X(q) + X(all[i - 1])) / 2;
          ctx.fillStyle = '#f7f9fb';
          ctx.fillRect(m - 4, y1 - 3, 8, 6);
          ctx.beginPath(); ctx.moveTo(m - 7, y1 + 5); ctx.lineTo(m - 1, y1 - 5); ctx.moveTo(m + 1, y1 + 5); ctx.lineTo(m + 7, y1 - 5); ctx.stroke();
          ctx.fillStyle = MUTED;
        }
      });
    } else {
      const xt = ticks(xr[0], xr[1], Math.max(3, Math.round((x1 - x0) / 70))).filter((q) => plot.x !== 'z' || Number.isInteger(q));
      const xd = Math.max(0, -Math.floor(Math.log10(Math.abs((xt[1] ?? 1) - (xt[0] ?? 0)) || 1) + 1e-9));
      for (const t of xt) ctx.fillText(num(t, xd), X(t), y1 + 14);
    }
    ctx.fillText(xName(plot.x) + (xUnit(plot.x) ? ` / ${xUnit(plot.x)}` : ''), (x0 + x1) / 2, y1 + 34);
    ctx.save();
    ctx.translate(narrow ? 11 : 20, (y0 + y1) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yTitle(), 0, 0);
    ctx.restore();
    // lines (broken at gaps), then points
    hits = [];
    plot.lines.forEach((l, i) => {
      const col = COL[i % COL.length];
      if (l.line) for (const run of l.runs) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        run.forEach((p, j) => (j ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))));
        ctx.stroke();
      }
    });
    const dense = pts.length > 60;
    plot.lines.forEach((l, i) => {
      for (const run of l.runs) for (const [j, p] of run.entries()) {
        const on = p.key.id === v.key;
        // the label goes to the side of the line that is free: below a minimum, above otherwise
        const near = [run[j - 1], run[j + 1]].filter((q) => q);
        const below = l.line && near.length > 0 && near.every((q) => q.y > p.y);
        const h = { p, px: X(p.x), py: Y(p.y), col: COL[i % COL.length], below };
        marker(i, h.px, h.py, on ? 6 : dense ? 2.8 : 4, !!p.flag, on ? RED : h.col);
        hits.push(h);
      }
    });
    // labels: the selected and hovered point first, then the others where there is room
    const boxes: [number, number, number, number][] = hits.map((h) => { const r = h.p.key.id === v.key ? 6 : 4; return [h.px - r, h.py - r, h.px + r, h.py + r]; });
    const label = (h: (typeof hits)[number], strong: boolean, text: string) => {
      ctx.font = `${strong ? '600 13px' : '11.5px'} ${FONT}`;
      const w = ctx.measureText(text).width;
      const hh = strong ? 9 : 7;
      const spots = [...(h.below ? [[0, 15], [0, -14]] : [[0, -14], [0, 15]]), [w / 2 + 9, 0], [-w / 2 - 9, 0], [w / 2 + 6, -12], [-w / 2 - 6, -12], [w / 2 + 6, 12], [-w / 2 - 6, 12]];
      if (strong) spots.push([0, -28], [0, 28], [0, -14]); // the selected point always gets its label
      for (const [i, [dx, dy]] of spots.entries()) {
        let cx = h.px + dx;
        const cy = h.py + dy;
        if (strong) cx = Math.min(x1 - w / 2, Math.max(x0 + w / 2 + 4, cx));
        const b: [number, number, number, number] = [cx - w / 2 - 1, cy - hh, cx + w / 2 + 1, cy + hh];
        const last = strong && i === spots.length - 1;
        if (!last && (b[0] < x0 || b[2] > x1 + 8 || b[1] < y0 - 12 || b[3] > y1 || boxes.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]))) continue;
        if (strong) { ctx.fillStyle = 'rgba(247,249,251,.9)'; ctx.fillRect(b[0] - 2, b[1], b[2] - b[0] + 4, b[3] - b[1]); }
        ctx.fillStyle = strong ? RED : INK;
        ctx.textAlign = 'center';
        if (!strong) { ctx.strokeStyle = 'rgba(247,249,251,.85)'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeText(text, cx, cy); }
        ctx.fillText(text, cx, cy);
        boxes.push(b);
        return;
      }
    };
    const qOf = (h: (typeof hits)[number]) => plot.lines[COL.indexOf(h.col)]?.q ?? plot.lines[0].q;
    for (const h of hits) if (h.p.key.id === v.key || h.p.key.id === hover) label(h, true, `${h.p.key.label} ${fmt(h.p.y, qOf(h))}`);
    for (const h of hits) if (h.p.key.id !== v.key && h.p.key.id !== hover) label(h, false, h.p.key.label);
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  /* ---------- pointer: hover shows the value, a click selects through the page's own control ---------- */
  const near = (e: PointerEvent | MouseEvent) => {
    const r = cv.getBoundingClientRect();
    const [x, y] = [e.clientX - r.left, e.clientY - r.top];
    let best = '';
    let d2 = 18 * 18;
    for (const h of hits) {
      const d = (h.px - x) ** 2 + (h.py - y) ** 2;
      if (d < d2) { d2 = d; best = h.p.key.id; }
    }
    return best;
  };
  const onMove = (e: PointerEvent) => {
    const k = near(e);
    if (k !== hover) { hover = k; cv.style.cursor = k ? 'pointer' : 'default'; draw(); }
  };
  const onLeave = () => { if (hover) { hover = ''; draw(); } };
  const onClick = (e: MouseEvent) => {
    const k = near(e);
    const sel = document.querySelector<HTMLSelectElement>('.kparams select[data-p="key"]');
    if (!k || !sel) return;
    sel.value = k;
    sel.dispatchEvent(new Event('input', { bubbles: true }));
  };
  cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerleave', onLeave);
  cv.addEventListener('click', onClick);

  const table = () => {
    const keys = keysOf(v.set);
    const qs = [...new Set(plot.lines.map((l) => l.q))];
    // one column per series if the series carry different quantities, otherwise one value per key
    const own = !plot.y && qs.length > 1;
    const xq = data.quantities.find((q) => q.id === plot.x);
    const cell = (q: Quantity, k: PlotKey) => (k.id in q.values ? fmt(q.values[k.id], q) + (q.flag?.[k.id] ? '*' : '') : T('none'));
    const cols: { h: string; q: Quantity }[] = [...(xq ? [{ h: xq.label + (xq.unit ? ` / ${xq.unit}` : ''), q: xq }] : []), ...(own ? plot.lines.map((l) => ({ h: l.label, q: l.q })) : [{ h: yTitle(), q: plot.lines[0].q }])];
    const flags = [...new Set(cols.flatMap((c) => keys.map((k) => c.q.flag?.[k.id]).filter((x): x is string => !!x)))];
    const srcs = [...new Set(cols.flatMap((c) => [c.q.src, ...keys.map((k) => c.q.srcOf?.[k.id]).filter((x): x is string => !!x)]))];
    const calc = new Set(cols.filter((c) => c.q.calc).map((c) => c.q.src));
    side.innerHTML = `<div class="ppt" tabindex="0"><table class="ktab"><thead><tr><th></th>${cols.map((c) => `<th>${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${keys
      .map((k) => `<tr${k.id === v.key ? ' class="cur"' : ''}><td>${esc(k.label)}</td>${cols.map((c) => `<td>${cell(c.q, k)}</td>`).join('')}</tr>`)
      .join('')}</tbody></table></div>${flags.map((f) => `<p class="kfig">* ${esc(f)}</p>`).join('')}${[...new Set(cols.map((c) => c.q.condition).filter((x): x is string => !!x))].map((c) => `<p class="kfig">${esc(c)}</p>`).join('')}${srcs.map((s) => `<p class="kfig">${esc(calc.has(s) ? T('calc') : T('src'))}${esc(data.sources[s])}</p>`).join('')}`;
    const cur = side.querySelector<HTMLElement>('tr.cur');
    const box = side.querySelector<HTMLElement>('.ppt');
    if (cur && box) box.scrollTop = cur.offsetTop - box.clientHeight / 2;
  };

  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    plot = plotOf(data, v.set, v.y, v.x);
    draw();
    table();
    cv.setAttribute('aria-label', T('aria', { q: yTitle(), x: xName(plot.x), s: plot.set.label }));
  };

  const conclusion = () => {
    const key = data.keys.find((k) => k.id === v.key)!;
    const n = key.name && key.name !== key.label ? `${key.name}（${key.label}）` : key.label;
    const parts: string[] = [];
    let found = false;
    let why: string | undefined;
    for (const l of plot.lines) {
      const at = l.runs.flat();
      const i = at.findIndex((p) => p.key.id === v.key);
      why ??= l.missing.find((m) => m.key.id === v.key)?.reason;
      if (i < 0) continue;
      found = true;
      const p = at[i];
      let s = T('value', { n, q: l.q.label, v: withUnit(p.y, l.q) });
      const run = l.runs.find((r) => r.includes(p))!;
      const j = run.indexOf(p);
      if (l.line && j > 0) {
        const d = p.y - run[j - 1].y;
        const shown = num(Math.abs(d), l.q.digits);
        s = s.replace(/[。.]$/, '') + T('comma') + T(Number(shown) === 0 ? 'same' : d > 0 ? 'up' : 'down', { a: run[j - 1].key.label, d: shown }) + T('stop').trim();
      }
      parts.push(s);
      if (p.flag) parts.push(p.flag + T('stop').trim());
    }
    if (!found) parts.push(why ? T('noWhy', { n, r: why }) : T('noValue', { n }));
    if (plot.lines.length <= 3 && plot.x !== 'z') for (const l of plot.lines) {
      const at = l.runs.flat();
      if (l.line && at.length > 2) parts.push(T('trend', { s: plot.lines.length > 1 ? l.label : plot.set.label, a: at[0].key.label, b: at[at.length - 1].key.label, va: num(at[0].y, l.q.digits), vb: num(at[at.length - 1].y, l.q.digits) }));
    }
    parts.push(...notesFor(data, v.set, plot.y, v.key));
    const lost = plot.lines.flatMap((l) => l.missing);
    const gaps = [...new Set(lost.map((m) => m.key.label))];
    const reasons = [...new Set(lost.map((m) => m.reason ?? ''))];
    if (gaps.length && gaps.length <= 12 && found) parts.push(T(reasons.length === 1 && reasons[0] ? 'missingWhy' : 'missing', { l: gaps.join(T('sep')), r: reasons[0] }));
    return parts.join(' ');
  };

  return {
    params,
    constrain,
    set,
    conclusion,
    hint: () => '',
    legend: () => `<div><span class="sw" style="background:${RED}"></span>${esc(T('legSel'))}</div>${data.quantities.some((q) => q.flag) ? `<div>${esc(T('legFlag'))}</div>` : ''}<div>${esc(T('legGap'))}</div>`,
    canvas: () => cv,
    debug: () => ({
      set: v.set, y: plot.y, x: plot.x, key: v.key,
      points: plot.lines.reduce((a, l) => a + l.runs.flat().length, 0),
      runs: plot.lines.map((l) => l.runs.length),
      values: Object.fromEntries(plot.lines.flatMap((l) => l.runs.flat().filter((p) => p.key.id === v.key).map((p) => [l.id, p.y]))),
    }),
    destroy() {
      ro.disconnect();
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerleave', onLeave);
      cv.removeEventListener('click', onClick);
      cv.remove();
      side.innerHTML = '';
    },
  };
}
