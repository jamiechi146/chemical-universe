// Visualization type "energy-cycle" (2D canvas): thermochemical cycles as level diagrams. Mode "steps": Born–Haber
// and dissolution cycles; mode "pairs": two complexes compared through ΔH and −TΔS. Numbers: src/knowledge/energy-cycle.ts.
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { bornMayer, checkCycleData, pair, solve, type Cycle, type CycleData } from '../energy-cycle.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { ACCENT, INK, LINE, MUTED, RED, num, plotCanvas, richFill, tickValues } from './plot2d.ts';

const T = dict({
  zh: {
    prt: '书中另列的晶格焓',
    cyc: '循环', step: '看第几步', dr: '把离子间距改变（%，假想）', formation: '生成', solution: '溶解', H: '焓（kJ/mol）', cName: '步骤', cVal: 'ΔH / kJ·mol⁻¹', cSrc: '出处', solved: '由循环求得', assumed: '假设', sum: '循环残差', model: 'Born–Mayer 模型的晶格能',
    aria: '{s} 的能量循环，共 {n} 步', up: '红：吸热', down: '蓝：放热', direct: '虚线：直接一步',
    c1: '第 {i} 步：{l}，ΔH = {h} kJ/mol。', cDir: '{s} 直接一步的 ΔH = {h} kJ/mol，等于各步之和。', cLat: '晶格这一步是 {h} kJ/mol，由循环求得。', cEA: '第 {i} 步由循环反推得到。', cMod: '只看静电作用的 Born–Mayer 模型给出 {h} kJ/mol，相差 {p}%。', cDr: '离子间距改变 {d}%，晶格焓变成 {l} kJ/mol，总的 ΔH 变成 {h} kJ/mol（假想，其他各步不变）。', cHyp: '这是假想的化合物。',
    sys: '体系', T: '温度（K）', x: '浓度用摩尔分数', open: '开链或单齿', closed: '螯合或大环', G: '能量（kJ/mol）', dd: '{e}：ΔΔG° = {g}', chelate: '螯合效应', macrocycle: '大环效应', dif: '差值', pAria: '{a} 与 {b} 的 ΔH、−TΔS 和 ΔG 比较',
    p1: '{T} K 时，{b} 比 {a} 稳定 {g} kJ/mol（K 大 {f} 倍）。', pn: '{T} K 时，按这种浓度单位，{b} 并不比 {a} 更稳定（ΔΔG° = {g} kJ/mol）。', p2: '焓贡献 {h} kJ/mol，熵项 −TΔS 贡献 {s} kJ/mol。', pHs: '主要来自熵。', pHh: '主要来自焓。', pHb: '两项都有贡献。', pSame: '两边结合的配体数相同，换浓度单位不影响差值。', pDiff: '两边结合的配体数不同，差值里有一部分取决于浓度单位。', pRed: '红：ΔH', pBlue: '蓝：−TΔS',
  },
  en: {
    prt: 'Lattice enthalpy printed elsewhere',
    cyc: 'Cycle', step: 'Look at step', dr: 'Change the ion distance (%, hypothetical)', formation: 'formation', solution: 'dissolution', H: 'Enthalpy (kJ/mol)', cName: 'Step', cVal: 'ΔH / kJ·mol⁻¹', cSrc: 'Source', solved: 'from the cycle', assumed: 'assumed', sum: 'Closure error', model: 'Lattice energy from the Born–Mayer model',
    aria: 'Energy cycle of {s} with {n} steps', up: 'Red: endothermic', down: 'Blue: exothermic', direct: 'Dashed: direct step',
    c1: 'Step {i}: {l}, ΔH = {h} kJ/mol.', cDir: 'The direct step for {s} has ΔH = {h} kJ/mol, the sum of all steps.', cLat: 'The lattice step is {h} kJ/mol, obtained from the cycle.', cEA: 'Step {i} is obtained from the cycle.', cMod: 'The purely electrostatic Born–Mayer model gives {h} kJ/mol, {p}% off.', cDr: 'With the ion distance changed by {d}% the lattice enthalpy becomes {l} kJ/mol and the total ΔH {h} kJ/mol (hypothetical, other steps kept).', cHyp: 'This compound is hypothetical.',
    sys: 'System', T: 'Temperature (K)', x: 'Mole fractions as concentration', open: 'open or monodentate', closed: 'chelate or macrocycle', G: 'Energy (kJ/mol)', dd: '{e}: ΔΔG° = {g}', chelate: 'chelate effect', macrocycle: 'macrocyclic effect', dif: 'Difference', pAria: 'ΔH, −TΔS and ΔG of {a} and {b}',
    p1: 'At {T} K {b} is more stable than {a} by {g} kJ/mol (K larger by a factor of {f}).', pn: 'At {T} K and with this concentration unit {b} is not more stable than {a} (ΔΔG° = {g} kJ/mol).', p2: 'Enthalpy contributes {h} kJ/mol, the entropy term −TΔS {s} kJ/mol.', pHs: 'The effect is mainly entropic.', pHh: 'The effect is mainly enthalpic.', pHb: 'Both terms contribute.', pSame: 'Both sides bind the same number of ligands, so the unit does not change the difference.', pDiff: 'The two sides bind different numbers of ligands, so part of the difference depends on the unit.', pRed: 'Red: ΔH', pBlue: 'Blue: −TΔS',
  },
  ja: {
    prt: '他書の格子エンタルピー',
    cyc: 'サイクル', step: '見る段階', dr: 'イオン間距離を変える（%、仮想）', formation: '生成', solution: '溶解', H: 'エンタルピー（kJ/mol）', cName: '段階', cVal: 'ΔH / kJ·mol⁻¹', cSrc: '出典', solved: 'サイクルから計算', assumed: '仮定', sum: '閉合誤差', model: 'Born–Mayer モデルの格子エネルギー',
    aria: '{s} のエネルギーサイクル、{n} 段階', up: '赤：吸熱', down: '青：発熱', direct: '破線：直接の 1 段階',
    c1: '第 {i} 段階：{l}、ΔH = {h} kJ/mol。', cDir: '{s} の直接の段階は ΔH = {h} kJ/mol で、各段階の和に等しい。', cLat: '格子の段階は {h} kJ/mol で、サイクルから求めた。', cEA: '第 {i} 段階はサイクルから逆算した。', cMod: '静電作用だけの Born–Mayer モデルでは {h} kJ/mol で、差は {p}%。', cDr: 'イオン間距離を {d}% 変えると、格子エンタルピーは {l} kJ/mol、全体の ΔH は {h} kJ/mol になる（仮想、他の段階は同じ）。', cHyp: 'これは仮想の化合物である。',
    sys: '系', T: '温度（K）', x: '濃度をモル分率で表す', open: '鎖状または単座', closed: 'キレートまたは大環状', G: 'エネルギー（kJ/mol）', dd: '{e}：ΔΔG° = {g}', chelate: 'キレート効果', macrocycle: '大環状効果', dif: '差', pAria: '{a} と {b} の ΔH、−TΔS、ΔG の比較',
    p1: '{T} K で {b} は {a} より {g} kJ/mol 安定（K は {f} 倍）。', pn: '{T} K、この濃度単位では {b} は {a} より安定ではない（ΔΔG° = {g} kJ/mol）。', p2: 'エンタルピーの寄与は {h} kJ/mol、エントロピー項 −TΔS は {s} kJ/mol。', pHs: '主にエントロピーによる。', pHh: '主にエンタルピーによる。', pHb: '両方が寄与する。', pSame: '結合する配位子の数が同じなので、単位を変えても差は変わらない。', pDiff: '結合する配位子の数が違うので、差の一部は濃度単位に依存する。', pRed: '赤：ΔH', pBlue: '青：−TΔS',
  },
  fi: {
    prt: 'Hilaentalpia muualla',
    cyc: 'Kierto', step: 'Katso vaihetta', dr: 'Muuta ionien etäisyyttä (%, kuvitteellinen)', formation: 'muodostuminen', solution: 'liukeneminen', H: 'Entalpia (kJ/mol)', cName: 'Vaihe', cVal: 'ΔH / kJ·mol⁻¹', cSrc: 'Lähde', solved: 'kierrosta', assumed: 'oletus', sum: 'Sulkeutumisvirhe', model: 'Hilaenergia Born–Mayerin mallista',
    aria: 'Energiakierto: {s}, {n} vaihetta', up: 'Punainen: endoterminen', down: 'Sininen: eksoterminen', direct: 'Katkoviiva: suora vaihe',
    c1: 'Vaihe {i}: {l}, ΔH = {h} kJ/mol.', cDir: 'Suora vaihe ({s}): ΔH = {h} kJ/mol eli vaiheiden summa.', cLat: 'Hilavaihe on {h} kJ/mol, laskettu kierrosta.', cEA: 'Vaihe {i} on laskettu kierrosta.', cMod: 'Pelkkä sähköstaattinen Born–Mayerin malli antaa {h} kJ/mol, ero {p} %.', cDr: 'Kun ionien etäisyys muuttuu {d} %, hilaentalpia on {l} kJ/mol ja koko ΔH {h} kJ/mol (kuvitteellinen, muut vaiheet ennallaan).', cHyp: 'Tämä yhdiste on kuvitteellinen.',
    sys: 'Systeemi', T: 'Lämpötila (K)', x: 'Pitoisuus mooliosuuksina', open: 'avoin tai yksihampainen', closed: 'kelaatti tai makrosykli', G: 'Energia (kJ/mol)', dd: '{e}: ΔΔG° = {g}', chelate: 'kelaattivaikutus', macrocycle: 'makrosyklinen vaikutus', dif: 'Ero', pAria: 'ΔH, −TΔS ja ΔG: {a} ja {b}',
    p1: 'Lämpötilassa {T} K {b} on {g} kJ/mol pysyvämpi kuin {a} (K on {f}-kertainen).', pn: 'Lämpötilassa {T} K ja tällä pitoisuusyksiköllä {b} ei ole pysyvämpi kuin {a} (ΔΔG° = {g} kJ/mol).', p2: 'Entalpian osuus on {h} kJ/mol, entropiatermin −TΔS {s} kJ/mol.', pHs: 'Vaikutus on pääosin entropiaa.', pHh: 'Vaikutus on pääosin entalpiaa.', pHb: 'Molemmat vaikuttavat.', pSame: 'Molemmissa sitoutuu yhtä monta ligandia, joten yksikkö ei muuta eroa.', pDiff: 'Sitoutuneiden ligandien määrä on eri, joten osa erosta riippuu yksiköstä.', pRed: 'Punainen: ΔH', pBlue: 'Sininen: −TΔS',
  },
});
const BLUE = '#1f5fc4';
const val = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const colour = (h: number) => (h > 0 ? RED : BLUE);

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as CycleData;
  const problems = checkCycleData(data);
  if (problems.length) throw new Error(problems.join('; '));
  return data.mode === 'steps' ? stepsView(host, side, data.cycles) : pairsView(host, side, data.pairs);
}
type Ctx = CanvasRenderingContext2D;
function arrow(ctx: Ctx, x: number, y0: number, y1: number, color: string, w: number, dash: number[] = []) {
  const s = Math.sign(y1 - y0) || 1;
  const head = Math.min(9, Math.abs(y1 - y0) * 0.6);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = w;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.lineTo(x, y1 - s * head * 0.8);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x, y1);
  ctx.lineTo(x - head * 0.55, y1 - s * head);
  ctx.lineTo(x + head * 0.55, y1 - s * head);
  ctx.fill();
}
function yAxis(ctx: Ctx, x0: number, x1: number, ticks: number[], Y: (v: number) => number, label: string, y0: number, y1: number) {
  ctx.lineWidth = 1;
  for (const t of ticks) {
    ctx.strokeStyle = t === 0 ? '#9aa6b2' : LINE;
    ctx.beginPath();
    ctx.moveTo(x0, Y(t));
    ctx.lineTo(x1, Y(t));
    ctx.stroke();
    richFill(ctx, num(t), x0 - 7, Y(t), 12, { align: 'right', color: MUTED });
  }
  ctx.save();
  ctx.translate(16, (y0 + y1) / 2);
  ctx.rotate(-Math.PI / 2);
  richFill(ctx, label, 0, 0, 12, { align: 'center', color: INK });
  ctx.restore();
}

/* ---------------------------------------- Born–Haber and dissolution ---------------------------------------- */

function stepsView(host: HTMLElement, side: HTMLElement, cycles: Cycle[]): VizInstance {
  let v = { cyc: cycles[0].id, step: 1, dr: 0 };
  const C = (id: unknown = v.cyc) => cycles.find((c) => c.id === id) ?? cycles[0];
  const constrain = (p: ParamValues): ParamValues => ({ cyc: C(p.cyc).id, step: clamp(Math.round(val(p.step, 1)), 1, C(p.cyc).steps.length), dr: clamp(Math.round(val(p.dr, 0)), -20, 20) });
  const params = (p: ParamValues): ParamSpec[] => [
    { id: 'cyc', label: T('cyc'), type: 'select', options: cycles.map((c) => ({ value: c.id, label: `${c.label}（${T(c.kind)}）` })) },
    { id: 'step', label: T('step'), type: 'int', min: 1, max: C(p.cyc).steps.length, step: 1 },
    { id: 'dr', label: T('dr'), type: 'int', min: -20, max: 20, step: 1 },
  ];
  const { cv, ctx, begin } = plotCanvas(host);
  const draw = () => {
    const { W, H, narrow } = begin();
    const c = C();
    const r = solve(c, v.dr / 100);
    const lev = [0];
    r.dH.forEach((h, i) => lev.push(lev[i] + h));
    const box = { x0: 66, x1: W - 16, y0: narrow ? 126 : 116, y1: H - (narrow ? 128 : 34) };
    const lo = Math.min(...lev), hi = Math.max(...lev);
    const pad = (hi - lo) * 0.07;
    const Y = (e: number) => box.y1 - ((e - lo + pad) / (hi - lo + 2 * pad)) * (box.y1 - box.y0);
    yAxis(ctx, box.x0, box.x1, tickValues(lo - pad, hi + pad, 7), Y, T('H'), box.y0, box.y1);
    // columns: one level per state, the arrow of a step stands between two levels
    const n = c.steps.length;
    const cw = (box.x1 - box.x0) / (n + 1);
    const xm = (i: number) => box.x0 + cw * (i + 0.5);
    lev.forEach((e, i) => {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(xm(i) - cw * (i ? 0.62 : 0.4), Y(e));
      ctx.lineTo(xm(i) + cw * 0.4, Y(e));
      ctx.stroke();
    });
    r.dH.forEach((h, i) => {
      const x = xm(i) + cw * 0.36;
      const on = i + 1 === v.step;
      arrow(ctx, x, Y(lev[i]), Y(lev[i + 1]), colour(h), on ? 5 : 2.4);
      const long = Math.abs(Y(lev[i]) - Y(lev[i + 1])) > 44;
      const y = long ? (Y(lev[i]) + Y(lev[i + 1])) / 2 : Math.min(Y(lev[i]), Y(lev[i + 1])) - 24;
      richFill(ctx, `(${i + 1})`, x + (long ? 9 : 0), y - 8, narrow ? 11 : 12, { align: long ? 'left' : 'center', bold: on, color: colour(h), halo: true });
      richFill(ctx, num(h, 0), x + (long ? 9 : 0), y + 7, narrow ? 11 : 12.5, { align: long ? 'left' : 'center', bold: on, color: colour(h), halo: true });
    });
    // direct step
    const xd = xm(0) - cw * 0.12;
    ctx.strokeStyle = MUTED;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(xd, Y(lev[n]));
    ctx.lineTo(xm(n), Y(lev[n]));
    ctx.stroke();
    ctx.setLineDash([]);
    if (Math.abs(Y(0) - Y(r.direct)) > 2) arrow(ctx, xd, Y(0), Y(r.direct), ACCENT, 2.6, [6, 4]);
    richFill(ctx, num(r.direct, 0), xd + 8, r.direct > 0 && Math.abs(Y(0) - Y(r.direct)) < 40 ? Y(0) + 14 : Math.abs(Y(0) - Y(r.direct)) < 30 ? Y(r.direct) + 14 : (Y(0) + Y(r.direct)) / 2, 13, { bold: true, color: ACCENT, halo: true });
    // states before and after the chosen step
    const st = [c.start, ...c.steps.map((s) => s.state)];
    richFill(ctx, `(${v.step})  ${st[v.step - 1]}  →  ${st[v.step]}`, 16, narrow ? 108 : 94, narrow ? 12 : 14, { bold: true, color: colour(r.dH[v.step - 1]), halo: true });
  };
  const ro = new ResizeObserver(draw);
  ro.observe(host);
  return {
    params, constrain,
    set: async (p) => {
      v = constrain(p) as typeof v;
      draw();
      const c = C();
      const r = solve(c, v.dr / 100);
      side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(T('cName'))}</th><th>${esc(T('cVal'))}</th><th>${esc(T('cSrc'))}</th></tr></thead><tbody>${c.steps
        .map((s, i) => `<tr${i + 1 === v.step ? ' class="cur"' : ''}><td>(${i + 1}) ${esc(s.label)}</td><td>${num(r.dH[i], 1)}</td><td>${esc(r.unknown === i ? T('solved') : s.source)}${s.flag === 'assumed' ? ` <span class="tbd">${esc(T('assumed'))}</span>` : ''}</td></tr>`)
        .join('')}<tr><td>${esc(c.direct.label)}</td><td>${num(r.direct, 1)}</td><td>${esc(r.unknown === 'direct' && c.direct.dH === undefined ? T('solved') : c.direct.source)}</td></tr><tr><td>${esc(T('sum'))}</td><td>${num(r.residual, 1)}</td><td></td></tr>${c.model ? `<tr><td>${esc(T('model'))}</td><td>${num(bornMayer({ ...c.model, r: c.model.r * (1 + v.dr / 100) }), 0)}</td><td>${esc(c.model.source)}</td></tr>` : ''}${(c.printed ?? []).map((x) => `<tr><td>${esc(T('prt'))}</td><td>${num(x.dH, 0)}</td><td>${esc(x.source)}</td></tr>`).join('')}</tbody></table><p class="kfig">${esc(c.steps[v.step - 1].why)}</p>${c.hypothetical ? `<p class="kfig">${esc(c.hypothetical)}</p>` : ''}`;
      cv.setAttribute('aria-label', T('aria', { s: c.label, n: c.steps.length }) + ' ' + c.steps.map((s, i) => `${s.label} ${num(r.dH[i], 0)}`).join('; '));
    },
    conclusion: () => {
      const c = C();
      const r = solve(c, v.dr / 100);
      const L = c.steps.findIndex((s) => s.lattice);
      const out = [T('c1', { i: v.step, l: c.steps[v.step - 1].label, h: num(r.dH[v.step - 1], 0) })];
      if (v.dr) out.push(T('cDr', { d: num(v.dr), l: num(r.dH[L], 0), h: num(r.direct, 0) }));
      else {
        out.push(T('cDir', { s: c.label, h: num(r.direct, 0) }));
        if (r.unknown === L) out.push(T('cLat', { h: num(r.dH[L], 0) }));
        else if (r.unknown !== 'direct') out.push(T('cEA', { i: r.unknown + 1 }));
        if (c.model) { const m = bornMayer(c.model); out.push(T('cMod', { h: num(m, 0), p: Math.abs(100 * (m / r.dH[L] - 1)).toFixed(0) })); }
      }
      if (c.hypothetical) out.push(T('cHyp'));
      return out.join(' ');
    },
    hint: () => '',
    legend: () => `<div><span class="sw" style="background:${RED}"></span>${T('up')}　<span class="sw" style="background:${BLUE}"></span>${T('down')}</div><div>${T('direct')}</div>`,
    canvas: () => cv,
    debug: () => { const r = solve(C(), v.dr / 100); return { ...v, dH: r.dH, direct: r.direct, residual: r.residual }; },
    destroy() { ro.disconnect(); cv.remove(); side.innerHTML = ''; },
  };
}

/* ---------------------------------------- chelate and macrocyclic effect ---------------------------------------- */

function pairsView(host: HTMLElement, side: HTMLElement, pairs: Extract<CycleData, { mode: 'pairs' }>['pairs']): VizInstance {
  let v = { sys: pairs[0].id, T: 298, x: false };
  const P = (id: unknown = v.sys) => pairs.find((p) => p.id === id) ?? pairs[0];
  const constrain = (p: ParamValues): ParamValues => ({ sys: P(p.sys).id, T: clamp(val(p.T, 298), 273, 373), x: p.x === true });
  const params = (): ParamSpec[] => [
    { id: 'sys', label: T('sys'), type: 'select', options: pairs.map((p) => ({ value: p.id, label: p.label })) },
    { id: 'T', label: T('T'), type: 'int', min: 273, max: 373, step: 5 },
    { id: 'x', label: T('x'), type: 'toggle' },
  ];
  const { cv, ctx, begin } = plotCanvas(host);
  const draw = () => {
    const { W, H, narrow } = begin();
    const p = P();
    const r = pair(p, v.T, v.x);
    const box = { x0: 66, x1: W - 16, y0: narrow ? 90 : 106, y1: H - (narrow ? 130 : 40) };
    const all = [0, r.open.dH, r.open.dG, r.closed.dH, r.closed.dG];
    const lo = Math.min(...all), hi = Math.max(...all);
    const pad = (hi - lo) * 0.1;
    const Y = (e: number) => box.y1 - ((e - lo + pad) / (hi - lo + 2 * pad)) * (box.y1 - box.y0);
    yAxis(ctx, box.x0, box.x1, tickValues(lo - pad, hi + pad, 6), Y, T('G'), box.y0, box.y1);
    const w = box.x1 - box.x0;
    const level = (x0: number, x1: number, e: number, c = INK, lw = 2.6) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, Y(e)); ctx.lineTo(x1, Y(e)); ctx.stroke(); };
    const X = (f: number) => box.x0 + f * w;
    ([[r.open, 0.02, p.open.label], [r.closed, 0.53, p.closed.label]] as const).forEach(([q, f, label]) => {
      level(X(f), X(f + 0.15), 0);
      level(X(f + 0.08), X(f + 0.31), q.dH);
      level(X(f + 0.24), X(f + 0.45), q.dG, ACCENT, 3.4);
      arrow(ctx, X(f + 0.115), Y(0), Y(q.dH), RED, 3.2);
      if (Math.abs(Y(q.dH) - Y(q.dG)) > 2) arrow(ctx, X(f + 0.275), Y(q.dH), Y(q.dG), BLUE, 3.2);
      richFill(ctx, `ΔH ${num(q.dH, 1)}`, X(f + 0.115) + 8, (Y(0) + Y(q.dH)) / 2, narrow ? 11 : 13, { color: RED, bold: true, halo: true });
      const long = Math.abs(Y(q.dH) - Y(q.dG)) > 34;
      if (narrow && long) {
        richFill(ctx, '−TΔS', X(f + 0.275) + 7, (Y(q.dH) + Y(q.dG)) / 2 - 7, 11, { color: BLUE, bold: true, halo: true });
        richFill(ctx, num(q.mTS, 1), X(f + 0.275) + 7, (Y(q.dH) + Y(q.dG)) / 2 + 7, 11, { color: BLUE, bold: true, halo: true });
      } else richFill(ctx, `−TΔS ${num(q.mTS, 1)}`, X(f + 0.275) + 8, long ? (Y(q.dH) + Y(q.dG)) / 2 : Math.min(Y(q.dH), Y(q.dG)) - 13, narrow ? 11 : 13, { color: BLUE, bold: true, halo: true });
      richFill(ctx, `ΔG ${num(q.dG, 1)}`, X(f + 0.345), Y(q.dG) + (q.dG > q.dH ? -14 : 15), narrow ? 11.5 : 13, { color: ACCENT, bold: true, align: 'center', halo: true });
      richFill(ctx, label, X(f + 0.01), Y(0) - 14, narrow ? 11.5 : 13, { bold: true, halo: true, color: INK });
    });
    // third side of the cycle: from one complex to the other
    ctx.strokeStyle = MUTED;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(X(0.47), Y(r.open.dG));
    ctx.lineTo(X(0.51), Y(r.open.dG));
    ctx.moveTo(X(0.48), Y(r.closed.dG));
    ctx.lineTo(X(0.77), Y(r.closed.dG));
    ctx.stroke();
    ctx.setLineDash([]);
    if (Math.abs(Y(r.open.dG) - Y(r.closed.dG)) > 2) arrow(ctx, X(0.49), Y(r.open.dG), Y(r.closed.dG), INK, 2.6);
    richFill(ctx, T('dd', { e: T(p.effect), g: num(r.ddG, 1) }), X(0.5), box.y1 + 16, 13, { align: 'center', bold: true, color: INK, halo: true });
  };
  const ro = new ResizeObserver(draw);
  ro.observe(host);
  return {
    params, constrain,
    set: async (q) => {
      v = constrain(q) as typeof v;
      draw();
      const p = P();
      const r = pair(p, v.T, v.x);
      const row = (l: string, a: number, b: number, d = 1) => `<tr><td>${l}</td><td>${num(a, d)}</td><td>${num(b, d)}</td><td>${num(b - a, d)}</td></tr>`;
      side.innerHTML = `<table class="ktab"><thead><tr><th>kJ·mol⁻¹</th><th>${esc(p.open.label)}</th><th>${esc(p.closed.label)}</th><th>${esc(T('dif'))}</th></tr></thead><tbody>${row('ΔH°', r.open.dH, r.closed.dH)}${row('−TΔS°', r.open.mTS, r.closed.mTS)}${row('ΔG°', r.open.dG, r.closed.dG)}${row('lg K', r.open.lgK, r.closed.lgK, 2)}</tbody></table><p class="kfig">${esc(p.why)}</p><p class="kfig">${esc(p.source)}</p>`;
      cv.setAttribute('aria-label', T('pAria', { a: p.open.label, b: p.closed.label }));
    },
    conclusion: () => {
      const p = P();
      const r = pair(p, v.T, v.x);
      const f = 10 ** (r.closed.lgK - r.open.lgK);
      const share = r.dmTS / r.ddG;
      const good = r.ddG < -0.5;
      return [
        good ? T('p1', { T: v.T, a: p.open.label, b: p.closed.label, g: num(-r.ddG, 1), f: f >= 1000 ? `${(f / 10 ** Math.floor(Math.log10(f))).toFixed(1)} × 10${String(Math.floor(Math.log10(f))).replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c])}` : f.toFixed(f < 10 ? 1 : 0) }) : T('pn', { T: v.T, a: p.open.label, b: p.closed.label, g: num(r.ddG, 1) }),
        T('p2', { h: num(r.ddH, 1), s: num(r.dmTS, 1) }),
        ...(good ? [T(share > 0.7 ? 'pHs' : share < 0.3 ? 'pHh' : 'pHb')] : []),
        T(p.open.k === p.closed.k ? 'pSame' : 'pDiff'),
      ].join(' ');
    },
    hint: () => '',
    legend: () => `<div><span class="sw" style="background:${RED}"></span>${T('pRed')}　<span class="sw" style="background:${BLUE}"></span>${T('pBlue')}</div>`,
    canvas: () => cv,
    debug: () => ({ ...v, ...pair(P(), v.T, v.x) }),
    destroy() { ro.disconnect(); cv.remove(); side.innerHTML = ''; },
  };
}
