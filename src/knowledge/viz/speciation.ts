// Visualization type "speciation" (2D canvas): share of every complex MLₙ of a metal against free ligand (lg[L]) or
// total ligand per metal, from stepwise stability constants. The mass balance is solved in src/knowledge/speciation.ts.
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { checkSpData, fractions, freeLigand, lgBeta, meanN, statLgK, type SpData } from '../speciation.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { GRID, INK, MUTED, RED, num, plotCanvas, richFill, spread, tickValues } from './plot2d.ts';

const T = dict({
  zh: {
    lgL: '游离配体 lg[L]', stat: '叠加只按统计因子算的曲线', legStat: '虚线：只按统计因子（K₁ 取实测值）', colS: '只按统计', cumul: '累积常数 lg β{n} = {b}。', statC: '只按统计因子，lg K{n} 应比 lg K₁ 小 {a}；实测小 {e}。', 
    sys: '体系', axis: '横轴', free: '游离配体 lg[L]', ratio: '总配体 : 总金属', lgM: '总金属 lg c(M)', cL: '总配体 : 总金属', step: '要改的一步（第几步）', d: '把 lg K 改变',
    yax: '占金属总量的份额', xFree: 'lg [L]（mol/L，游离配体）', xRatio: 'c(L) / c(M)', col: '物种', colK: 'lg K（逐级）', colA: '份额', nbar: '平均配位数 n̄', fl: '游离配体 [L]',
    main: '总金属 {m} mol/L、配体与金属之比 {r} 时，主要物种是 {x}（{p}%），平均每个金属结合 {n} 个 {l}。', peak: '{x} 最多只能达到 {p}%。', changed: '第 {i} 步的 lg K 已改变 {d}，这是假想的数值。', only: '大部分配体没有结合，以游离形式存在。', bound: '配体几乎都结合在金属上，所以游离浓度很低。',
    aria: '{s} 的物种分布曲线，当前 {x}', legLine: '竖线：当前溶液', legSum: '各曲线之和恒为 1', est: '估计值',
  },
  en: {
    lgL: 'free ligand lg[L]', stat: 'Overlay curves from the statistical factor only', legStat: 'Dashed: statistical factor only (measured K₁)', colS: 'Statistical', cumul: 'Overall constant lg β{n} = {b}.', statC: 'Statistics alone would make lg K{n} smaller than lg K₁ by {a}; the measured difference is {e}.', 
    sys: 'System', axis: 'Horizontal axis', free: 'free ligand lg[L]', ratio: 'total ligand : total metal', lgM: 'total metal lg c(M)', cL: 'total ligand : total metal', step: 'Step to change (no.)', d: 'change lg K by',
    yax: 'Share of the total metal', xFree: 'lg [L] (mol/L, free ligand)', xRatio: 'c(L) / c(M)', col: 'Species', colK: 'lg K (stepwise)', colA: 'Share', nbar: 'Mean ligand number n̄', fl: 'Free ligand [L]',
    main: 'With total metal {m} mol/L and ligand to metal ratio {r} the main species is {x} ({p}%); on average each metal binds {n} {l}.', peak: '{x} never exceeds {p}%.', changed: 'lg K of step {i} has been changed by {d}: a hypothetical value.', only: 'Most of the ligand stays free.', bound: 'Nearly all of the ligand is bound, so its free concentration is low.',
    aria: 'Species distribution of {s}, now {x}', legLine: 'Vertical line: present solution', legSum: 'The curves always add up to 1', est: 'estimate',
  },
  ja: {
    lgL: '遊離配位子 lg[L]', stat: '統計因子だけの曲線を重ねる', legStat: '破線：統計因子のみ（K₁ は実測値）', colS: '統計のみ', cumul: '全安定度定数 lg β{n} = {b}。', statC: '統計因子だけなら lg K{n} は lg K₁ より {a} 小さいはずで、実測では {e} 小さい。', 
    sys: '系', axis: '横軸', free: '遊離配位子 lg[L]', ratio: '全配位子 : 全金属', lgM: '全金属 lg c(M)', cL: '全配位子 : 全金属', step: '変える段階（番号）', d: 'lg K の変化量',
    yax: '全金属に対する割合', xFree: 'lg [L]（mol/L、遊離配位子）', xRatio: 'c(L) / c(M)', col: '化学種', colK: 'lg K（逐次）', colA: '割合', nbar: '平均配位数 n̄', fl: '遊離配位子 [L]',
    main: '全金属 {m} mol/L、配位子と金属の比 {r} では主な種は {x}（{p}%）で、金属 1 個あたり平均 {n} 個の {l} が結合する。', peak: '{x} は最大でも {p}% にしかならない。', changed: '第 {i} 段階の lg K を {d} 変えた仮想の値である。', only: '配位子の大部分は遊離のままである。', bound: '配位子はほとんど金属に結合しているので、遊離濃度は低い。',
    aria: '{s} の化学種分布、現在は {x}', legLine: '縦線：現在の溶液', legSum: '曲線の和は常に 1', est: '推定値',
  },
  fi: {
    lgL: 'vapaa ligandi lg[L]', stat: 'Lisää pelkän tilastollisen tekijän käyrät', legStat: 'Katkoviiva: vain tilastollinen tekijä (mitattu K₁)', colS: 'Tilastollinen', cumul: 'Kokonaisvakio lg β{n} = {b}.', statC: 'Pelkän tilaston mukaan lg K{n} olisi {a} pienempi kuin lg K₁; mitattu ero on {e}.', 
    sys: 'Systeemi', axis: 'Vaaka-akseli', free: 'vapaa ligandi lg[L]', ratio: 'ligandin ja metallin kokonaismäärät', lgM: 'metallia yhteensä lg c(M)', cL: 'ligandi : metalli', step: 'Muutettava vaihe (nro)', d: 'lg K:n muutos',
    yax: 'Osuus metallin kokonaismäärästä', xFree: 'lg [L] (mol/l, vapaa ligandi)', xRatio: 'c(L) / c(M)', col: 'Laji', colK: 'lg K (vaiheittain)', colA: 'Osuus', nbar: 'Keskimääräinen ligandiluku n̄', fl: 'Vapaa ligandi [L]',
    main: 'Kun metallia on {m} mol/l ja ligandin suhde metalliin {r}, päälaji on {x} ({p} %); metallia kohti on sitoutunut keskimäärin {n} {l}.', peak: '{x} on enintään {p} %.', changed: 'Vaiheen {i} lg K:ta on muutettu {d}: kuvitteellinen arvo.', only: 'Suurin osa ligandista on vapaana.', bound: 'Lähes kaikki ligandi on sitoutunut, joten vapaa pitoisuus on pieni.',
    aria: 'Lajijakauma: {s}, nyt {x}', legLine: 'Pystyviiva: nykyinen liuos', legSum: 'Käyrien summa on aina 1', est: 'arvio',
  },
});
/** line colours in the order M, ML, ML₂ … (all at least 4.5 : 1 on the light stage) */
const COL = ['#4a5663', '#1f5fc4', '#a8470a', '#157254', '#7a3fb0', '#b0352a', '#7a5c00'];
const val = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const RMAX = 20;
const LMIN = -12, LMAX = 1;
const SUB = (n: number) => String.fromCharCode(0x2080 + n);

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as SpData;
  const problems = checkSpData(data);
  if (problems.length) throw new Error(problems.join('; '));
  const S = (id: unknown) => data.systems.find((s) => s.id === id) ?? data.systems[0];
  let v = { sys: data.systems[0].id, axis: 'free', lgL: -3, lgM: -2, ratio: 4, step: 1, d: 0, stat: false };
  const constrain = (p: ParamValues): ParamValues => {
    const s = S(p.sys);
    return { sys: s.id, axis: p.axis === 'ratio' ? 'ratio' : 'free', lgL: clamp(val(p.lgL, -3), LMIN, LMAX), stat: p.stat === true && !!s.sites, lgM: clamp(val(p.lgM, -2), -5, -1), ratio: clamp(val(p.ratio, 4), 0.1, RMAX), step: clamp(Math.round(val(p.step, 1)), 1, s.K.length), d: clamp(val(p.d, 0), -4, 4) };
  };
  const params = (p: ParamValues): ParamSpec[] => [
    { id: 'sys', label: T('sys'), type: 'select', options: data.systems.map((s) => ({ value: s.id, label: s.label })) },
    { id: 'axis', label: T('axis'), type: 'select', options: [{ value: 'free', label: T('free') }, { value: 'ratio', label: T('ratio') }] },
    p.axis === 'ratio' ? { id: 'ratio', label: T('cL'), type: 'range', min: 0.1, max: RMAX, step: 0.1 } : { id: 'lgL', label: T('lgL'), type: 'range', min: LMIN, max: LMAX, step: 0.1 },
    { id: 'lgM', label: T('lgM'), type: 'range', min: -5, max: -1, step: 0.1 },
    { id: 'step', label: T('step'), type: 'int', min: 1, max: S(p.sys).K.length, step: 1 },
    { id: 'd', label: T('d'), type: 'range', min: -4, max: 4, step: 0.1 },
    ...(S(p.sys).sites ? [{ id: 'stat', label: T('stat'), type: 'toggle' } as ParamSpec] : []),
  ];
  const now = () => {
    const s = S(v.sys);
    const b = lgBeta(s.K, v.step, v.d);
    const cM = 10 ** v.lgM;
    // either the free ligand is set and the total follows, or the other way round
    const lgL = v.axis === 'free' ? v.lgL : freeLigand(b, cM, v.ratio * cM);
    const a = fractions(b, lgL);
    return { s, b, cM, lgL, a, ratio: v.axis === 'free' ? 10 ** lgL / cM + meanN(a) : v.ratio };
  };
  /** range of lg[L] that shows every step */
  const range = (b: number[]): [number, number] => {
    const k = b.slice(1).map((x, i) => b[i] - x);
    return [Math.floor(Math.min(...k, -4) - 1.5), Math.ceil(Math.max(...k.filter((x) => x < 1), -1) + 1.5)];
  };

  const { cv, ctx, begin } = plotCanvas(host);
  const draw = () => {
    const { W, H, narrow } = begin();
    const { s, b, cM, lgL, a } = now();
    const free = v.axis === 'free';
    const box = { x0: 62, x1: W - 24, y0: narrow ? 92 : 106, y1: H - (narrow ? 140 : 56) };
    let [lo, hi] = free ? range(b) : [0, RMAX];
    if (free) { lo = Math.min(lo, Math.floor(lgL)); hi = Math.max(hi, Math.ceil(lgL)); }
    const X = (x: number) => box.x0 + ((x - lo) / (hi - lo)) * (box.x1 - box.x0);
    const Y = (y: number) => box.y1 - y * (box.y1 - box.y0);
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 1;
    const xs = tickValues(lo, hi, narrow ? 5 : 9);
    const ys = [0, 0.2, 0.4, 0.6, 0.8, 1];
    ctx.beginPath();
    for (const x of xs) { ctx.moveTo(X(x), box.y0); ctx.lineTo(X(x), box.y1); }
    for (const y of ys) { ctx.moveTo(box.x0, Y(y)); ctx.lineTo(box.x1, Y(y)); }
    ctx.stroke();
    ctx.strokeStyle = MUTED;
    ctx.strokeRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
    for (const x of xs) richFill(ctx, num(x, 0), X(x), box.y1 + 13, 12, { align: 'center', color: MUTED });
    for (const y of ys) richFill(ctx, y.toFixed(1), box.x0 - 7, Y(y), 12, { align: 'right', color: MUTED });
    richFill(ctx, T(free ? 'xFree' : 'xRatio'), (box.x0 + box.x1) / 2, box.y1 + 31, 12, { align: 'center', color: INK });
    ctx.save();
    ctx.translate(18, (box.y0 + box.y1) / 2);
    ctx.rotate(-Math.PI / 2);
    richFill(ctx, T('yax'), 0, 0, 12, { align: 'center', color: INK });
    ctx.restore();
    const N = 240;
    const grid = Array.from({ length: N + 1 }, (_, i) => lo + ((hi - lo) * i) / N);
    const curves = grid.map((x) => fractions(b, free ? x : x <= 0 ? -40 : freeLigand(b, cM, x * cM)));
    const tops: { y: number; x: number; i: number }[] = [];
    for (let i = 0; i < a.length; i++) {
      ctx.strokeStyle = COL[i % COL.length];
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      curves.forEach((c, k) => (k ? ctx.lineTo(X(grid[k]), Y(c[i])) : ctx.moveTo(X(grid[k]), Y(c[i]))));
      ctx.stroke();
      let best = 0;
      curves.forEach((c, k) => { if (c[i] > curves[best][i] + 1e-6) best = k; });
      if (curves[best][i] > 0.02) tops.push({ x: grid[best], y: Y(curves[best][i]) - 12, i });
    }
    if (v.stat && s.sites) {
      const sb = [0];
      statLgK(s.K[0], s.K.length, s.sites).forEach((k, i) => sb.push(sb[i] + k));
      const cs = grid.map((x) => fractions(sb, free ? x : x <= 0 ? -40 : freeLigand(sb, cM, x * cM)));
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      for (let i = 0; i < a.length; i++) {
        ctx.strokeStyle = COL[i % COL.length];
        ctx.beginPath();
        cs.forEach((c, k) => (k ? ctx.lineTo(X(grid[k]), Y(c[i])) : ctx.moveTo(X(grid[k]), Y(c[i]))));
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    // labels at the maxima; neighbours on the same height are moved apart
    for (const [k, l] of tops.entries()) {
      for (const m of tops.slice(0, k)) if (Math.abs(X(m.x) - X(l.x)) < (narrow ? 32 : 74) && Math.abs(m.y - l.y) < 15) l.y = m.y + (l.y >= m.y ? 16 : -16);
      const x = clamp(X(l.x), box.x0 + 26, box.x1 - 42);
      // short general names on narrow screens; the table lists the full formulas in the same colours
      richFill(ctx, narrow ? (l.i ? `ML${l.i > 1 ? SUB(l.i) : ''}` : 'M') : s.species[l.i], x, Math.max(box.y0 - 12, l.y), 13, { align: 'center', bold: true, color: COL[l.i % COL.length], halo: true });
    }
    const xn = X(free ? lgL : v.ratio);
    ctx.strokeStyle = RED;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(xn, box.y0);
    ctx.lineTo(xn, box.y1);
    ctx.stroke();
    ctx.setLineDash([]);
    a.forEach((y, i) => { ctx.fillStyle = COL[i % COL.length]; ctx.beginPath(); ctx.arc(xn, Y(y), 4.5, 0, 2 * Math.PI); ctx.fill(); });
    const right = xn < box.x1 - 60;
    for (const l of spread(a.map((y, i) => ({ y: Y(y), t: y, i })).filter((l) => !narrow && l.t > 0.05), 15, box.y0 + 8, box.y1 - 8)) richFill(ctx, `${(100 * l.t).toFixed(0)}%`, xn + (right ? 9 : -9), l.y, 12, { align: right ? 'left' : 'right', color: COL[l.i % COL.length], halo: true, bold: true });
  };
  const ro = new ResizeObserver(draw);
  ro.observe(host);
  const top = (a: number[]) => a.indexOf(Math.max(...a));
  const legend = () => `<div><span class="sw" style="background:${RED}"></span>${T('legLine')}</div><div>${T('legSum')}</div>${v.stat ? `<div>${T('legStat')}</div>` : ''}`;
  /** largest possible share of a species (any free ligand concentration) */
  const peak = (b: number[], i: number) => { let m = 0; for (let x = -25; x <= 6; x += 0.02) m = Math.max(m, fractions(b, x)[i]); return m; };

  return {
    params, constrain,
    set: async (p) => {
      v = constrain(p) as typeof v;
      draw();
      const ov = document.querySelector('#ovLegend');
      if (ov) ov.innerHTML = legend();
      const { s, b, lgL, a } = now();
      const st = v.stat && s.sites ? statLgK(s.K[0], s.K.length, s.sites) : null;
      side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(T('col'))}</th><th>${esc(T('colK'))}</th>${st ? `<th>${esc(T('colS'))}</th>` : ''}<th>${esc(T('colA'))}</th></tr></thead><tbody>${a
        .map((x, i) => `<tr${i === top(a) ? ' class="cur"' : ''}><td><span class="sw" style="background:${COL[i % COL.length]}"></span> ${esc(s.species[i])}</td><td>${i ? num(b[i] - b[i - 1], 2) + (s.approx?.includes(i - 1) ? ` (${T('est')})` : '') : '—'}</td>${st ? `<td>${i ? num(st[i - 1], 2) : '—'}</td>` : ''}<td>${(100 * x).toFixed(1)}%</td></tr>`)
        .join('')}<tr><td>${esc(T('nbar'))}</td><td></td>${st ? '<td></td>' : ''}<td>${meanN(a).toFixed(2)}</td></tr><tr><td>${esc(T('fl'))}</td><td></td>${st ? '<td></td>' : ''}<td>${(10 ** lgL).toExponential(1).replace('e', '×10').replace(/10([+-]\d+)$/, (_, e: string) => `10<sup>${num(Number(e))}</sup>`)} mol/L</td></tr></tbody></table><p class="kfig">${esc(s.note)}</p><p class="kfig">${esc(s.source)}</p>`;
      cv.setAttribute('aria-label', T('aria', { s: s.label, x: a.map((x, i) => `${s.species[i]} ${(100 * x).toFixed(0)}%`).join(', ') }));
    },
    conclusion: () => {
      const { s, b, cM, lgL, a, ratio } = now();
      const n = s.K.length;
      const i = top(a);
      const mid = a.map((_, k) => k).slice(1, -1).map((k) => ({ k, p: peak(b, k) })).sort((x, y) => x.p - y.p)[0];
      const f = 10 ** lgL / (ratio * cM);
      const st = s.sites ? statLgK(s.K[0], n, s.sites) : [];
      return [
        T('main', { m: cM.toPrecision(2), r: ratio >= 100 ? ratio.toPrecision(2).replace(/e\+?(\d+)$/, ' × 10^$1') : ratio.toFixed(ratio < 0.1 ? 4 : 1), x: s.species[i], p: (100 * a[i]).toFixed(0), n: meanN(a).toFixed(2), l: s.ligand }),
        ...(f > 0.5 ? [T('only')] : f < 0.05 ? [T('bound')] : []),
        ...(mid ? [T('peak', { x: s.species[mid.k], p: (100 * mid.p).toFixed(0) })] : []),
        T('cumul', { n: SUB(n), b: num(b[n], 2) }),
        ...(v.stat && s.sites ? [T('statC', { n: SUB(n), a: num(st[0] - st[n - 1], 2), e: num(Math.log10(s.K[0] / s.K[n - 1]), 2) })] : []),
        ...(Math.abs(v.d) > 1e-9 ? [T('changed', { i: v.step, d: num(v.d, 1) })] : []),
      ].join(' ');
    },
    hint: () => '',
    legend,
    canvas: () => cv,
    debug: () => { const { lgL, a } = now(); return { ...v, lgL, share: a, ratio: now().ratio, lgBeta: now().b, sum: a.reduce((x, y) => x + y, 0), nbar: meanN(a) }; },
    destroy() { ro.disconnect(); cv.remove(); side.innerHTML = ''; },
  };
}
