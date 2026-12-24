// "Rules" view of the pka-ladder type: oxoacids against Pauling's rules, successive ionization, and binary hydrides
// across a period or down a group. Calculation: src/knowledge/oxoacid.ts.
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { checkRules, pauling, pk, view, type RulesData } from '../oxoacid.ts';
import type { ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { ACCENT, GRID, INK, MUTED, RED, num, plotCanvas, richFill, spread, tickValues } from './plot2d.ts';

const T = dict({
  zh: {
    view: '画面', vR: '含氧酸：端基 O 的数目', vS: '含氧酸：逐级电离', vH: '氢化物', acid: '酸', k: '第几级电离', real: '按真实的结构和形态', dir: '比较方向', period: '同一周期', group: '同一族',
    xR: '端基 O 的数目 n（不带 H 的 O）', xS: '第几级电离', xH: '族', y: 'pKa（上强下弱）', rule: 'Pauling 规则', cN: 'n', cE: '实测', cR: '规则', cD: '差值', cA: '酸', src: '出处',
    main: '{a} 有 {n} 个端基 O，规则预测第 {k} 级 pKa ≈ {r}，实测 {p}，相差 {d}。', good: '符合得较好。', bad: '偏差较大。', inc: '从第 1 级到第 {k} 级，pKa 平均每级增加 {s}，规则是 5。', single: '它只有一个可电离的质子。',
    hyd: '{a} 的 pKa 为 {p}。', cmp: '{a} 的 Ka 是 {b} 的 {f} 倍。', leg1: '虚线：规则', leg2: '点：实测值', leg3: '红：选中的酸', legH: '连线：{d}', aria: '{v}，选中 {a}，pKa {p}', per: '第 {p} 周期', grp: '第 {g} 族',
  },
  en: {
    view: 'View', vR: 'oxoacids: number of terminal O', vS: 'oxoacids: successive ionization', vH: 'hydrides', acid: 'Acid', k: 'Ionization step', real: 'Real structure and species', dir: 'Compare', period: 'same period', group: 'same group',
    xR: 'Number n of terminal O (without H)', xS: 'Ionization step', xH: 'Group', y: 'pKa (strong at the top)', rule: 'Pauling rule', cN: 'n', cE: 'Measured', cR: 'Rule', cD: 'Difference', cA: 'Acid', src: 'Source',
    main: '{a} has {n} terminal O; the rule gives pKa ≈ {r} for step {k}, measured {p}, difference {d}.', good: 'Good agreement.', bad: 'A large deviation.', inc: 'From step 1 to step {k} the pKa rises by {s} per step on average; the rule says 5.', single: 'It has only one proton that ionizes.',
    hyd: 'The pKa of {a} is {p}.', cmp: 'Ka of {a} is {f} times that of {b}.', leg1: 'Dashed line: rule', leg2: 'Dots: measured', leg3: 'Red: chosen acid', legH: 'Lines: {d}', aria: '{v}, chosen {a}, pKa {p}', per: 'Period {p}', grp: 'Group {g}',
  },
  ja: {
    view: '表示', vR: 'オキソ酸：末端 O の数', vS: 'オキソ酸：逐次電離', vH: '水素化物', acid: '酸', k: '第何段の電離', real: '実際の構造と化学種を使う', dir: '比較の向き', period: '同じ周期', group: '同じ族',
    xR: '末端 O の数 n（H をもたない O）', xS: '電離の段', xH: '族', y: 'pKa（上ほど強い）', rule: 'Pauling 則', cN: 'n', cE: '実測', cR: '規則', cD: '差', cA: '酸', src: '出典',
    main: '{a} の末端 O は {n} 個。規則では第 {k} 段の pKa ≈ {r}、実測は {p}、差は {d}。', good: 'よく一致する。', bad: 'ずれが大きい。', inc: '第 1 段から第 {k} 段まで pKa は 1 段あたり平均 {s} 増える。規則では 5。', single: '電離するプロトンは 1 個だけである。',
    hyd: '{a} の pKa は {p}。', cmp: '{a} の Ka は {b} の {f} 倍。', leg1: '破線：規則', leg2: '点：実測値', leg3: '赤：選んだ酸', legH: '線：{d}', aria: '{v}、選択 {a}、pKa {p}', per: '第 {p} 周期', grp: '第 {g} 族',
  },
  fi: {
    view: 'Näkymä', vR: 'oksohapot: pääteasemaisten O-atomien määrä', vS: 'oksohapot: vaiheittainen ionisoituminen', vH: 'hydridit', acid: 'Happo', k: 'Ionisoitumisvaihe', real: 'Todellinen rakenne ja muoto', dir: 'Vertailu', period: 'sama jakso', group: 'sama ryhmä',
    xR: 'Pääteasemaisten O-atomien määrä n (ilman H:ta)', xS: 'Ionisoitumisvaihe', xH: 'Ryhmä', y: 'pKa (vahvat ylhäällä)', rule: 'Paulingin sääntö', cN: 'n', cE: 'Mitattu', cR: 'Sääntö', cD: 'Ero', cA: 'Happo', src: 'Lähde',
    main: 'Hapossa {a} on {n} pääteasemaista O-atomia; sääntö antaa vaiheelle {k} pKa ≈ {r}, mitattu {p}, ero {d}.', good: 'Sopii hyvin.', bad: 'Poikkeama on suuri.', inc: 'Vaiheesta 1 vaiheeseen {k} pKa kasvaa keskimäärin {s} vaihetta kohti; säännön mukaan 5.', single: 'Siinä on vain yksi ionisoituva protoni.',
    hyd: 'Hapon {a} pKa on {p}.', cmp: 'Hapon {a} Ka on {f}-kertainen happoon {b} verrattuna.', leg1: 'Katkoviiva: sääntö', leg2: 'Pisteet: mitattu', leg3: 'Punainen: valittu happo', legH: 'Viivat: {d}', aria: '{v}, valittu {a}, pKa {p}', per: 'Jakso {p}', grp: 'Ryhmä {g}',
  },
});
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const SUP = (n: number) => String(n).replace(/./g, (c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]));
const factor = (d: number) => (Math.abs(d) >= 3 ? `10${SUP(Math.round(d))}` : (10 ** d).toPrecision(2).replace(/e\+(\d+)$/, (_, e: string) => ` × 10${SUP(+e)}`));

export function rulesView(host: HTMLElement, side: HTMLElement, data: RulesData): VizInstance {
  const problems = checkRules(data);
  if (problems.length) throw new Error(problems.join('; '));
  type V = { view: string; acid: string; k: number; real: boolean; dir: string };
  let v: V = { view: 'rule', acid: data.oxo[0].id, k: 1, real: true, dir: 'period' };
  const list = (w: string): { id: string; label: string }[] => (w === 'hydride' ? data.hydrides : w === 'steps' ? data.oxo.filter((a) => a.k.length > 1) : data.oxo);
  const O = (id = v.acid) => data.oxo.find((a) => a.id === id)!;
  const Hy = (id = v.acid) => data.hydrides.find((a) => a.id === id)!;
  const constrain = (p: ParamValues): ParamValues => {
    const w = p.view === 'steps' || p.view === 'hydride' ? p.view : 'rule';
    const xs = list(w);
    const acid = xs.some((x) => x.id === p.acid) ? (p.acid as string) : xs[0].id;
    const max = w === 'rule' ? O(acid).k.length : 3;
    return { view: w, acid, k: clamp(Math.round(typeof p.k === 'number' && Number.isFinite(p.k) ? p.k : 1), 1, max), real: p.real !== false, dir: p.dir === 'group' ? 'group' : 'period' };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p) as V;
    const out: ParamSpec[] = [
      { id: 'view', label: T('view'), type: 'select', options: [{ value: 'rule', label: T('vR') }, { value: 'steps', label: T('vS') }, { value: 'hydride', label: T('vH') }] },
      { id: 'acid', label: T('acid'), type: 'select', options: list(c.view).map((x) => ({ value: x.id, label: x.label })) },
    ];
    if (c.view === 'rule') out.push({ id: 'k', label: T('k'), type: 'int', min: 1, max: O(c.acid).k.length, step: 1 });
    if (c.view === 'hydride') out.push({ id: 'dir', label: T('dir'), type: 'select', options: [{ value: 'period', label: T('period') }, { value: 'group', label: T('group') }] });
    else out.push({ id: 'real', label: T('real'), type: 'toggle' });
    return out;
  };
  /** neighbour to compare a hydride with: the next weaker acid in the chosen direction */
  const mate = () => {
    const h = Hy();
    const same = data.hydrides.filter((x) => (v.dir === 'period' ? x.period === h.period : x.group === h.group) && x.id !== h.id);
    const key = (x: { group: number; period: number }) => (v.dir === 'period' ? x.group : x.period);
    return same.sort((a, b) => Math.abs(key(a) - key(h)) - Math.abs(key(b) - key(h)) || key(a) - key(b))[0];
  };
  const txt = (x: { pKa?: number; Ka?: number; approx?: boolean; src: string }) => `${x.approx ? '≈ ' : ''}${num(pk(x), Number.isInteger(pk(x)) ? 0 : 1)}`;

  const { cv, ctx, begin } = plotCanvas(host);
  const line = (pts: [number, number][], c: string, w: number, dash: number[] = []) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.setLineDash(dash);
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.setLineDash([]);
  };
  const dot = (x: number, y: number, on: boolean) => { ctx.fillStyle = on ? RED : ACCENT; ctx.beginPath(); ctx.arc(x, y, on ? 6 : 4.2, 0, 2 * Math.PI); ctx.fill(); };
  const draw = () => {
    const { W, H, narrow } = begin();
    const fs = narrow ? 11 : 13;
    const box = { x0: 58, x1: W - 14, y0: narrow ? 104 : 104, y1: H - (narrow ? 130 : 54) };
    const hyd = v.view === 'hydride';
    const cols = hyd ? [14, 15, 16, 17] : v.view === 'steps' ? [1, 2, 3] : [0, 1, 2, 3];
    const [lo, hi] = hyd ? [-14, 64] : [-12, 15];
    const cw = (box.x1 - box.x0) / cols.length;
    const X = (c: number) => box.x0 + cw * (cols.indexOf(c) + (narrow ? 0.2 : 0.3));
    const Y = (p: number) => box.y0 + ((p - lo) / (hi - lo)) * (box.y1 - box.y0);
    for (const t of tickValues(lo, hi, 7)) {
      line([[box.x0, Y(t)], [box.x1, Y(t)]], GRID, 1);
      richFill(ctx, num(t), box.x0 - 7, Y(t), 12, { align: 'right', color: MUTED });
    }
    ctx.strokeStyle = MUTED;
    ctx.lineWidth = 1;
    ctx.strokeRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
    for (const c of cols) richFill(ctx, String(c), X(c), box.y1 + 13, 13, { align: 'center', color: INK });
    richFill(ctx, T(hyd ? 'xH' : v.view === 'steps' ? 'xS' : 'xR'), (box.x0 + box.x1) / 2, box.y1 + 32, 12, { align: 'center', color: INK });
    ctx.save();
    ctx.translate(16, (box.y0 + box.y1) / 2);
    ctx.rotate(-Math.PI / 2);
    richFill(ctx, T('y'), 0, 0, 12, { align: 'center', color: INK });
    ctx.restore();
    /** labels of one column, moved apart, with leaders */
    const labels = (xs: { x: number; p: number; t: string; on: boolean }[]) => {
      for (const l of spread(xs.map((q) => ({ ...q, y: Y(q.p) })), narrow ? 13 : 16, box.y0 + 8, box.y1 - 8)) {
        const tx = l.x + (narrow ? 15 : 28);
        line([[l.x + 6, Y(l.p)], [tx - 2, l.y]], '#b4bfca', 1);
        richFill(ctx, l.t, tx, l.y, fs, { bold: l.on, color: l.on ? RED : INK, halo: true });
      }
    };
    if (v.view === 'rule') {
      line([0, 1, 2, 3].map((n): [number, number] => [X(n), Y(clamp(pauling(n, v.k), lo, hi))]), MUTED, 1.6, [6, 5]);
      for (const n of cols) {
        const xs = data.oxo.map((a) => ({ a, w: view(a, v.real) })).filter((q) => q.w.n === n && q.w.k[v.k - 1]);
        for (const q of [...xs].sort((p, r) => +(p.a.id === v.acid) - +(r.a.id === v.acid))) dot(X(n), Y(pk(q.w.k[v.k - 1])), q.a.id === v.acid);
        labels(xs.map((q) => ({ x: X(n), p: pk(q.w.k[v.k - 1]), t: q.a.label, on: q.a.id === v.acid })));
      }
    } else if (v.view === 'steps') {
      const xs = data.oxo.filter((a) => a.k.length > 1).sort((a, b) => +(a.id === v.acid) - +(b.id === v.acid));
      const sel = view(O(), v.real);
      line([1, 2, 3].map((k): [number, number] => [X(k), Y(clamp(pauling(sel.n, k), lo, hi))]), RED, 1.6, [6, 5]);
      for (const a of xs) line(view(a, v.real).k.map((x, i): [number, number] => [X(i + 1), Y(pk(x))]), a.id === v.acid ? RED : '#8fa5b5', a.id === v.acid ? 2.6 : 1.3);
      for (const a of xs) view(a, v.real).k.forEach((x, i) => dot(X(i + 1), Y(pk(x)), a.id === v.acid));
      for (const k of [2, 3]) labels(xs.filter((a) => a.k.length === k).map((a) => ({ x: X(k), p: pk(a.k[k - 1]), t: a.label, on: a.id === v.acid })));
    } else {
      const h = Hy();
      const by = v.dir === 'period' ? [2, 3, 4] : [16, 17];
      for (const b of by) {
        const xs = data.hydrides.filter((x) => (v.dir === 'period' ? x.period : x.group) === b).sort((p, q) => p.group - q.group || p.period - q.period);
        const on = (v.dir === 'period' ? h.period : h.group) === b;
        line(xs.map((x): [number, number] => [X(x.group), Y(pk(x.k))]), on ? RED : '#8fa5b5', on ? 2.6 : 1.3);
      }
      for (const x of data.hydrides) dot(X(x.group), Y(pk(x.k)), x.id === h.id);
      for (const g of cols) labels(data.hydrides.filter((x) => x.group === g).map((x) => ({ x: X(g), p: pk(x.k), t: `${x.label}  ${txt(x.k)}`, on: x.id === h.id })));
    }
  };
  const ro = new ResizeObserver(draw);
  ro.observe(host);
  const legend = () => `<div><span class="sw" style="background:${ACCENT}"></span>${T('leg2')}　<span class="sw" style="background:${RED}"></span>${T('leg3')}</div><div>${v.view === 'hydride' ? T('legH', { d: T(v.dir as 'period') }) : T('leg1')}</div>`;
  return {
    params, constrain,
    set: async (p) => {
      v = constrain(p) as V;
      draw();
      const ov = document.querySelector('#ovLegend');
      if (ov) ov.innerHTML = legend();
      let used: string[];
      if (v.view === 'hydride') {
        side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(T('cA'))}</th><th>pKa</th></tr></thead><tbody>${data.hydrides.map((h) => `<tr${h.id === v.acid ? ' class="cur"' : ''}><td>${esc(h.label)}</td><td>${txt(h.k)}</td></tr>`).join('')}</tbody></table>`;
        used = data.hydrides.map((h) => h.k.src);
      } else {
        const rows = v.view === 'rule'
          ? data.oxo.flatMap((a) => { const w = view(a, v.real); const x = w.k[v.k - 1]; return x ? [{ on: a.id === v.acid, t: a.label, n: w.n, x, r: pauling(w.n, v.k) }] : []; })
          : view(O(), v.real).k.map((x, i) => ({ on: false, t: `${O().label} (${i + 1})`, n: view(O(), v.real).n, x, r: pauling(view(O(), v.real).n, i + 1) }));
        side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(T('cA'))}</th><th>${T('cN')}</th><th>${esc(T('cE'))}</th><th>${esc(T('cR'))}</th><th>${esc(T('cD'))}</th></tr></thead><tbody>${rows.map((q) => `<tr${q.on ? ' class="cur"' : ''}><td>${esc(q.t)}</td><td>${q.n}</td><td>${txt(q.x)}</td><td>${num(q.r)}</td><td>${num(pk(q.x) - q.r, 1)}</td></tr>`).join('')}</tbody></table>`;
        used = rows.map((q) => q.x.src);
      }
      side.innerHTML += `<p class="kfig">${esc(T('src'))}: ${[...new Set(used)].map((s) => esc(data.sources[s])).join('；')}</p>`;
      const cur = v.view === 'hydride' ? Hy().k : view(O(), v.real).k[v.view === 'rule' ? v.k - 1 : 0];
      cv.setAttribute('aria-label', T('aria', { v: T(v.view === 'hydride' ? 'vH' : v.view === 'steps' ? 'vS' : 'vR'), a: list(v.view).find((x) => x.id === v.acid)!.label, p: txt(cur) }));
    },
    conclusion: () => {
      if (v.view === 'hydride') {
        const h = Hy(), m = mate();
        const d = m ? pk(m.k) - pk(h.k) : 0;
        return [T('hyd', { a: h.label, p: txt(h.k) }), ...(m ? [d >= 0 ? T('cmp', { a: h.label, b: m.label, f: factor(d) }) : T('cmp', { a: m.label, b: h.label, f: factor(-d) })] : []), data.why[v.dir as 'period' | 'group']].join(' ');
      }
      const a = O(), w = view(a, v.real);
      const k = v.view === 'rule' ? v.k : 1;
      const p = pk(w.k[k - 1]), r = pauling(w.n, k);
      const n = w.k.length;
      return [
        T('main', { a: a.label, n: w.n, k, r: num(r), p: txt(w.k[k - 1]), d: num(p - r, 1) }), T(Math.abs(p - r) < 1.8 ? 'good' : 'bad'),
        ...(v.view === 'steps' ? [T('inc', { k: n, s: num((pk(w.k[n - 1]) - pk(w.k[0])) / (n - 1), 1) })] : a.q === 1 ? [T('single')] : []),
        !v.real && a.naive ? a.naive.text : a.note,
      ].join(' ');
    },
    hint: () => '',
    legend,
    canvas: () => cv,
    debug: () => {
      if (v.view === 'hydride') return { ...v, pKa: pk(Hy().k), mate: mate()?.id };
      const w = view(O(), v.real);
      return { ...v, n: w.n, pKa: pk(w.k[v.view === 'rule' ? v.k - 1 : 0]), rule: pauling(w.n, v.view === 'rule' ? v.k : 1) };
    },
    destroy() { ro.disconnect(); cv.remove(); side.innerHTML = ''; },
  };
}
