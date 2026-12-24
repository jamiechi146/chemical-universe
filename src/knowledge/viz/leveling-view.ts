// "Leveling" view of the pka-ladder type: windows of the solvents on the aqueous pKa scale, and Hammett acidities of
// strong acid media with an indicator base. Calculation: src/knowledge/leveling.ts.
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { checkLeveling, fate, lgRatio, protonated, windowOf, type LevelingData } from '../leveling.ts';
import type { ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { ACCENT, GRID, INK, MUTED, RED, num, plotCanvas, richFill, spread, tickValues } from './plot2d.ts';

const T = dict({
  zh: {
    view: '画面', vS: '溶剂的区分范围', vH: 'Hammett 酸度', sol: '溶剂', acid: '酸', med: '酸性介质', pk: '指示剂的 pK(BH⁺)', xS: '水中的 pKa（左强右弱）', xH: 'H₀（左强右弱）',
    lev: '完全电离，被拉平', part: '部分电离，可以区分', weak: '几乎不电离', colA: '酸', colF: '在{s}中', colM: '介质', colH: 'H₀', colP: '指示剂质子化',
    sLev: '{a}（水中 pKa {p}）在{s}中完全电离，溶液里的酸其实是 {c}。比 {c} 更强的酸在这里都一样强。', sPart: '{a}（水中 pKa {p}）在{s}中只部分电离，可以和别的酸比较强弱。', sWeak: '{a}（水中 pKa {p}）在{s}中几乎不电离，它的共轭碱会被拉平成 {n}。', sMeas: '实测电离常数 K = {k}（{src}）。', sWin: '{s}能区分的范围约为 pKa {a} 到 {b}，宽度等于 pK(离子积)= {w}。',
    hMain: '在 {m} 中 H₀ = {h}，pK(BH⁺) = {p} 的指示剂有 {f} 被质子化，lg([BH⁺]/[B]) = {r}。', hUse: '只有 H₀ 与指示剂的 pK 相差在 1 左右时，两种形式的量才接近，才量得准。', hGood: '这里两者接近，适合测量。',
    aS: '各溶剂的区分范围，选中 {s} 和 {a}', aH: '各酸性介质的 H₀，指示剂 pK {p}', legS: '横条：能区分的 pKa 范围（定性）', legS2: '红线：选中的酸', legH: '点或横条：H₀', legH2: '红线：指示剂的 pK',
  },
  en: {
    view: 'View', vS: 'windows of the solvents', vH: 'Hammett acidity', sol: 'Solvent', acid: 'Acid', med: 'Acid medium', pk: 'pK(BH⁺) of the indicator', xS: 'pKa in water (strong on the left)', xH: 'H₀ (strong on the left)',
    lev: 'fully ionized, leveled', part: 'partly ionized, can be ranked', weak: 'hardly ionized', colA: 'Acid', colF: 'In {s}', colM: 'Medium', colH: 'H₀', colP: 'Indicator protonated',
    sLev: '{a} (pKa {p} in water) is fully ionized in {s}: the acid present is really {c}. All acids stronger than {c} look equally strong.', sPart: '{a} (pKa {p} in water) is only partly ionized in {s} and can be ranked against other acids.', sWeak: '{a} (pKa {p} in water) is hardly ionized in {s}; its conjugate base is leveled to {n}.', sMeas: 'Measured ionization constant K = {k} ({src}).', sWin: '{s}: the window runs from about pKa {a} to {b}; its width is pK(ion product) = {w}.',
    hMain: 'In {m} H₀ = {h}; {f} of an indicator with pK(BH⁺) = {p} is protonated, lg([BH⁺]/[B]) = {r}.', hUse: 'The two forms have similar amounts, and can be measured well, only when H₀ is within about 1 of the indicator pK.', hGood: 'Here they are close: suitable for measurement.',
    aS: 'Windows of the solvents, selected {s} and {a}', aH: 'H₀ of acid media, indicator pK {p}', legS: 'Bars: pKa range that can be ranked (qualitative)', legS2: 'Red line: selected acid', legH: 'Points or bars: H₀', legH2: 'Red line: pK of the indicator',
  },
  ja: {
    view: '表示', vS: '溶媒の識別範囲', vH: 'Hammett 酸度', sol: '溶媒', acid: '酸', med: '酸性媒体', pk: '指示薬の pK(BH⁺)', xS: '水中の pKa（左ほど強い）', xH: 'H₀（左ほど強い）',
    lev: '完全に電離、水平化', part: '一部電離、区別できる', weak: 'ほとんど電離しない', colA: '酸', colF: '{s}中', colM: '媒体', colH: 'H₀', colP: '指示薬のプロトン化',
    sLev: '{a}（水中 pKa {p}）は{s}中で完全に電離し、実際に存在する酸は {c} である。{c} より強い酸はどれも同じ強さに見える。', sPart: '{a}（水中 pKa {p}）は{s}中で一部だけ電離し、他の酸と強さを比べられる。', sWeak: '{a}（水中 pKa {p}）は{s}中でほとんど電離せず、その共役塩基は {n} に水平化される。', sMeas: '電離定数の実測値 K = {k}（{src}）。', sWin: '{s}の識別範囲は pKa 約 {a} から {b} で、幅は pK(イオン積)= {w}。',
    hMain: '{m} では H₀ = {h}、pK(BH⁺) = {p} の指示薬は {f} がプロトン化し、lg([BH⁺]/[B]) = {r}。', hUse: 'H₀ と指示薬の pK の差が 1 程度のときだけ、二つの形の量が近く、正確に測れる。', hGood: 'ここでは両者が近く、測定に適する。',
    aS: '溶媒の識別範囲、選択中は {s} と {a}', aH: '酸性媒体の H₀、指示薬 pK {p}', legS: '帯：区別できる pKa の範囲（定性的）', legS2: '赤線：選んだ酸', legH: '点または帯：H₀', legH2: '赤線：指示薬の pK',
  },
  fi: {
    view: 'Näkymä', vS: 'liuottimien erottelualueet', vH: 'Hammettin happamuus', sol: 'Liuotin', acid: 'Happo', med: 'Hapan väliaine', pk: 'Indikaattorin pK(BH⁺)', xS: 'pKa vedessä (vahvat vasemmalla)', xH: 'H₀ (vahvat vasemmalla)',
    lev: 'täysin ionisoitunut, tasoittunut', part: 'osittain ionisoitunut, erottuu', weak: 'tuskin ionisoitunut', colA: 'Happo', colF: 'Liuottimessa {s}', colM: 'Väliaine', colH: 'H₀', colP: 'Indikaattorista protonoitunut',
    sLev: '{a} (pKa {p} vedessä) ionisoituu täysin, kun liuotin on {s}: liuoksen happo on todellisuudessa {c}. Kaikki {c}:aa vahvemmat hapot näyttävät yhtä vahvoilta.', sPart: '{a} (pKa {p} vedessä) ionisoituu vain osittain, kun liuotin on {s}, joten sitä voi verrata muihin happoihin.', sWeak: '{a} (pKa {p} vedessä) tuskin ionisoituu, kun liuotin on {s}; sen konjugaattiemäs tasoittuu muotoon {n}.', sMeas: 'Mitattu ionisoitumisvakio K = {k} ({src}).', sWin: '{s}: erottelualue on noin pKa {a} – {b}; leveys on pK(ionitulo) = {w}.',
    hMain: 'Väliaineessa {m} H₀ = {h}; indikaattorista, jonka pK(BH⁺) = {p}, on protonoitunut {f}, lg([BH⁺]/[B]) = {r}.', hUse: 'Muotoja on lähes yhtä paljon ja mittaus on tarkka vain, kun H₀ eroaa indikaattorin pK:sta noin yhden yksikön.', hGood: 'Tässä arvot ovat lähellä: sopii mittaukseen.',
    aS: 'Liuottimien erottelualueet, valittuna {s} ja {a}', aH: 'Happamien väliaineiden H₀, indikaattorin pK {p}', legS: 'Palkit: erottuva pKa-alue (kvalitatiivinen)', legS2: 'Punainen viiva: valittu happo', legH: 'Pisteet tai palkit: H₀', legH2: 'Punainen viiva: indikaattorin pK',
  },
});
const val = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const SUP: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sci = (k: number) => { const e = Math.floor(Math.log10(k)); return `${(k / 10 ** e).toFixed(1)}×10${String(e).split('').map((c) => SUP[c]).join('')}`; };
/** a share between 0 and 1 without rounding to 0% or 100% */
const pct = (f: number) => (f > 0.999 ? '>99.9%' : f < 0.001 ? '<0.1%' : `${(100 * f).toFixed(1)}%`);

export function levelingView(host: HTMLElement, side: HTMLElement, data: LevelingData): VizInstance {
  const problems = checkLeveling(data);
  if (problems.length) throw new Error(problems.join('; '));
  let v = { view: 'solvent', sol: data.solvents[0].id, acid: data.acids[0].id, med: data.media[0].id, pk: -12 };
  const S = () => data.solvents.find((s) => s.id === v.sol)!;
  const A = () => data.acids.find((a) => a.id === v.acid)!;
  const M = () => data.media.find((m) => m.id === v.med)!;
  const pick = (xs: { id: string }[], id: unknown) => (xs.some((x) => x.id === id) ? (id as string) : xs[0].id);
  const constrain = (p: ParamValues): ParamValues => ({ view: p.view === 'hammett' ? 'hammett' : 'solvent', sol: pick(data.solvents, p.sol), acid: pick(data.acids, p.acid), med: pick(data.media, p.med), pk: clamp(val(p.pk, -12), -28, 2) });
  const params = (p: ParamValues): ParamSpec[] => {
    const opt = (xs: { id: string; label: string }[]) => xs.map((x) => ({ value: x.id, label: x.label }));
    const view: ParamSpec = { id: 'view', label: T('view'), type: 'select', options: [{ value: 'solvent', label: T('vS') }, { value: 'hammett', label: T('vH') }] };
    return constrain(p).view === 'solvent'
      ? [view, { id: 'sol', label: T('sol'), type: 'select', options: opt(data.solvents) }, { id: 'acid', label: T('acid'), type: 'select', options: opt(data.acids) }]
      : [view, { id: 'med', label: T('med'), type: 'select', options: opt(data.media) }, { id: 'pk', label: T('pk'), type: 'range', min: -28, max: 2, step: 0.5 }];
  };
  const { cv, ctx, begin } = plotCanvas(host);
  const draw = () => {
    const { W, H, narrow } = begin();
    const sv = v.view === 'solvent';
    const rows = sv ? data.solvents : data.media;
    const box = { x0: narrow ? 16 : 30, x1: W - (narrow ? 16 : 30), y0: narrow ? 128 : 138, y1: H - (narrow ? 136 : 56) };
    const [lo, hi] = sv ? [-15, 38] : [-29, 3];
    const X = (x: number) => box.x0 + ((x - lo) / (hi - lo)) * (box.x1 - box.x0);
    const xs = tickValues(lo, hi, narrow ? 6 : 10);
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const x of xs) { ctx.moveTo(X(x), box.y0); ctx.lineTo(X(x), box.y1); }
    ctx.stroke();
    ctx.strokeStyle = MUTED;
    ctx.beginPath();
    ctx.moveTo(box.x0, box.y1);
    ctx.lineTo(box.x1, box.y1);
    ctx.stroke();
    for (const x of xs) richFill(ctx, num(x), X(x), box.y1 + 13, 12, { align: 'center', color: MUTED });
    richFill(ctx, T(sv ? 'xS' : 'xH'), (box.x0 + box.x1) / 2, box.y1 + 31, 12, { align: 'center', color: INK });
    const rh = (box.y1 - box.y0) / rows.length;
    const bh = Math.min(20, rh * 0.42);
    // labels go on top of the red line, which goes on top of the bars
    const later: (() => void)[] = [];
    rows.forEach((r, i) => {
      const y = box.y0 + rh * (i + 0.62);
      const on = r.id === (sv ? v.sol : v.med);
      const [a, b] = 'pKion' in r ? windowOf(r) : [r.H0[1], r.H0[0]];
      ctx.fillStyle = on ? ACCENT : '#a9bccb';
      if (b - a < 0.01) { ctx.beginPath(); ctx.arc(X(a), y, on ? 7 : 5.5, 0, 2 * Math.PI); ctx.fill(); } else ctx.fillRect(X(Math.max(a, lo)), y - bh / 2, X(Math.min(b, hi)) - X(Math.max(a, lo)), bh);
      const text = 'pKion' in r ? `${r.label}   ${r.cation} … ${r.anion}` : `${r.label}   ${r.H0[0] === r.H0[1] ? num(r.H0[0], 1) : `${num(r.H0[0])} … ${num(r.H0[1])}`}`;
      const w = (ctx.font = `${on ? 'bold ' : ''}13px "Segoe UI", system-ui, sans-serif`, ctx.measureText(text).width);
      later.push(() => richFill(ctx, text, clamp(X((a + b) / 2) - w / 2, box.x0 + 2, box.x1 - w - 2), y - bh / 2 - 11, narrow ? 12 : 13, { bold: on, color: on ? ACCENT : INK, halo: true }));
    });
    const xr = X(sv ? A().pKa : v.pk);
    ctx.strokeStyle = RED;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(xr, box.y0 - 6);
    ctx.lineTo(xr, box.y1);
    ctx.stroke();
    for (const f of later) f();
    if (sv) {
      // the acids along the top edge
      const labs = spread(data.acids.map((a) => ({ a, y: X(a.pKa) })), narrow ? 50 : 60, box.x0 + 24, box.x1 - 24);
      for (const l of labs) {
        const on = l.a.id === v.acid;
        ctx.strokeStyle = on ? RED : MUTED;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(X(l.a.pKa), box.y0 - 6);
        ctx.lineTo(l.y, box.y0 - 18);
        ctx.stroke();
        richFill(ctx, l.a.label, l.y, box.y0 - 27, narrow ? 11 : 12.5, { align: 'center', bold: on, color: on ? RED : INK, halo: true });
      }
    } else richFill(ctx, `pK(BH⁺) = ${num(v.pk, 1)}`, clamp(xr, box.x0 + 56, box.x1 - 56), box.y0 - 18, 13, { align: 'center', bold: true, color: RED, halo: true });
  };
  const ro = new ResizeObserver(draw);
  ro.observe(host);
  const legend = () => (v.view === 'solvent' ? `<div>${T('legS')}</div><div>${T('legS2')}</div>` : `<div>${T('legH')}</div><div>${T('legH2')}</div>`);
  const share = (h: [number, number]) => (h[0] === h[1] ? pct(protonated(v.pk, h[0])) : `${pct(protonated(v.pk, h[0]))} … ${pct(protonated(v.pk, h[1]))}`);
  return {
    params, constrain,
    set: async (p) => {
      v = constrain(p) as typeof v;
      draw();
      const ov = document.querySelector('#ovLegend');
      if (ov) ov.innerHTML = legend();
      if (v.view === 'solvent') {
        const s = S();
        const name = { leveled: 'lev', partial: 'part', weak: 'weak' } as const;
        side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(T('colA'))}</th><th>pKa (H₂O)</th><th>${esc(T('colF', { s: s.label }))}</th></tr></thead><tbody>${data.acids.map((a) => `<tr${a.id === v.acid ? ' class="cur"' : ''}><td>${esc(a.label)}</td><td>${a.approx ? '≈' : ''}${num(a.pKa, Number.isInteger(a.pKa) ? 0 : 1)}</td><td>${esc(T(name[fate(s, a)]))}</td></tr>`).join('')}</tbody></table><p class="kfig">${esc(s.source)}；${esc(A().source)}</p>`;
        cv.setAttribute('aria-label', T('aS', { s: s.label, a: A().label }));
      } else {
        side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(T('colM'))}</th><th>${esc(T('colH'))}</th><th>${esc(T('colP'))}</th></tr></thead><tbody>${data.media.map((m) => `<tr${m.id === v.med ? ' class="cur"' : ''}><td>${esc(m.label)}</td><td>${m.H0[0] === m.H0[1] ? num(m.H0[0], 1) : `${num(m.H0[0])} … ${num(m.H0[1])}`}</td><td>${esc(share(m.H0))}</td></tr>`).join('')}</tbody></table><p class="kfig">${esc(M().source)}</p>`;
        cv.setAttribute('aria-label', T('aH', { p: num(v.pk, 1) }));
      }
    },
    conclusion: () => {
      if (v.view === 'solvent') {
        const [s, a] = [S(), A()];
        const [lo, hi] = windowOf(s);
        const f = fate(s, a);
        const m = a.measured?.[s.id];
        return [
          T(f === 'leveled' ? 'sLev' : f === 'partial' ? 'sPart' : 'sWeak', { a: a.label, p: (a.approx ? '≈' : '') + num(a.pKa, Number.isInteger(a.pKa) ? 0 : 1), s: s.label, c: s.cation, n: s.anion }),
          ...(m ? [T('sMeas', { k: sci(m.K), src: m.source })] : []),
          ...(a.known?.[s.id] ? [a.known[s.id].source] : []),
          T('sWin', { s: s.label, a: num(lo, 1), b: num(hi, 1), w: s.pKion }),
        ].join(' ');
      }
      const m = M();
      const one = m.H0[0] === m.H0[1];
      const r = (h: number) => num(lgRatio(v.pk, h), 1);
      return [T('hMain', { m: m.label, h: one ? num(m.H0[0], 1) : `${num(m.H0[0])} … ${num(m.H0[1])}`, p: num(v.pk, 1), f: share(m.H0), r: one ? r(m.H0[0]) : `${r(m.H0[0])} … ${r(m.H0[1])}` }), T('hUse'), ...(lgRatio(v.pk, m.H0[0]) >= -1 && lgRatio(v.pk, m.H0[1]) <= 1 && one ? [T('hGood')] : [])].join(' ');
    },
    hint: () => '',
    legend,
    canvas: () => cv,
    debug: () => ({ ...v, window: windowOf(S()), fate: fate(S(), A()), fates: data.acids.map((a) => fate(S(), a)), protonated: protonated(v.pk, M().H0[0]) }),
    destroy() { ro.disconnect(); cv.remove(); side.innerHTML = ''; },
  };
}
