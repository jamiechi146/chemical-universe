// Visualization type "lfer-plot" (2D canvas): Hammett plot log(k_X/k_H) against σ for one reaction. The points
// are the ideal values ρσ computed from literature σ and ρ (not experimental rates); the selected substituent is
// highlighted and its rate (or equilibrium) ratio given.
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import { checkLferData, hammett, sigmaOf, type LferData } from '../lfer.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const INK = '#17202a';
const MUTED = '#5a6673';
const ACCENT = '#155e7a';
const RED = '#c8372d';

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as LferData;
  const problems = checkLferData(data);
  if (problems.length) throw new Error(problems.join('; '));
  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  let v = { rx: data.reactions[0].id, pos: 'para', sub: data.substituents[1]?.id ?? 'H' };
  const rx = () => data.reactions.find((r) => r.id === v.rx) ?? data.reactions[0];
  const sub = () => data.substituents.find((s) => s.id === v.sub) ?? data.substituents[0];

  const constrain = (p: ParamValues): ParamValues => ({
    rx: data.reactions.some((r) => r.id === p.rx) ? p.rx : data.reactions[0].id,
    pos: p.pos === 'meta' ? 'meta' : 'para',
    sub: data.substituents.some((s) => s.id === p.sub) ? p.sub : data.substituents[0].id,
  });
  const params = (): ParamSpec[] => [
    { id: 'rx', label: t('lfReaction'), type: 'select', options: data.reactions.map((r) => ({ value: r.id, label: r.label })) },
    { id: 'pos', label: t('lfPos'), type: 'select', options: [{ value: 'para', label: t('lfPara') }, { value: 'meta', label: t('lfMeta') }] },
    { id: 'sub', label: t('lfSub'), type: 'select', options: data.substituents.map((s) => ({ value: s.id, label: s.label })) },
  ];
  const points = () => data.substituents.map((s) => ({ s, x: sigmaOf(s, v.pos as 'meta' | 'para', rx()) })).map((q) => ({ ...q, y: hammett(rx().rho, q.x).log }));

  const draw = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(320, host.clientWidth || 640);
    const H = Math.max(320, host.clientHeight || 480);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    cv.style.width = '100%';
    cv.style.height = '100%';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#f7f9fb';
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'middle';
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    const pts = points();
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const xr = [Math.min(-0.4, ...xs) - 0.1, Math.max(0.9, ...xs) + 0.1];
    const ymax = Math.max(1, ...ys.map(Math.abs)) * 1.15;
    const yr = [-ymax, ymax];
    const x0 = 80;
    const x1 = W - 40;
    const y0 = 100;
    const y1 = H - 90;
    const X = (x: number) => x0 + ((x - xr[0]) / (xr[1] - xr[0])) * (x1 - x0);
    const Y = (y: number) => y1 - ((y - yr[0]) / (yr[1] - yr[0])) * (y1 - y0);
    // axes through zero
    ctx.strokeStyle = '#d4dbe3';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, Y(0));
    ctx.lineTo(x1, Y(0));
    ctx.moveTo(X(0), y0);
    ctx.lineTo(X(0), y1);
    ctx.stroke();
    ctx.fillStyle = MUTED;
    ctx.textAlign = 'center';
    for (let s = Math.ceil(xr[0] * 5) / 5; s <= xr[1]; s += 0.2) ctx.fillText(s.toFixed(1), X(s), y1 + 14);
    ctx.textAlign = 'right';
    const step = ymax > 4 ? 1 : 0.5;
    for (let s = Math.ceil(yr[0] / step) * step; s <= yr[1]; s += step) ctx.fillText(s.toFixed(1), x0 - 8, Y(s));
    ctx.textAlign = 'center';
    ctx.fillText(rx().scale === 'sigma+' && v.pos === 'para' ? 'σp⁺' : v.pos === 'meta' ? 'σm' : 'σp', (x0 + x1) / 2, y1 + 32);
    ctx.save();
    ctx.translate(x0 - 50, (y0 + y1) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(rx().kind === 'K' ? 'log(K_X / K_H)' : 'log(k_X / k_H)', 0, 0);
    ctx.restore();
    // the line log = ρσ
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(X(xr[0]), Y(rx().rho * xr[0]));
    ctx.lineTo(X(xr[1]), Y(rx().rho * xr[1]));
    ctx.stroke();
    // points
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    for (const p of pts) {
      const on = p.s.id === v.sub;
      ctx.fillStyle = on ? RED : ACCENT;
      ctx.beginPath();
      ctx.arc(X(p.x), Y(p.y), on ? 6.5 : 4.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = on ? INK : MUTED;
      ctx.textAlign = 'left';
      ctx.fillText(p.s.label, X(p.x) + 8, Y(p.y) - 10);
    }
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(`ρ = ${rx().rho > 0 ? '+' : ''}${rx().rho.toFixed(2)}`, x0 + 10, y0 - 20);
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    draw();
    side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(t('lfSub'))}</th><th>σm</th><th>σp</th><th>σp⁺</th></tr></thead><tbody>${data.substituents
      .map((s) => `<tr${s.id === v.sub ? ' class="cur"' : ''}><td>${esc(s.label)}${s.tbd ? ` <span class="tbd">${esc(t('pkTbd'))}</span>` : ''}</td><td>${s.sm.toFixed(2)}</td><td>${s.sp.toFixed(2)}</td><td>${s.spPlus?.toFixed(2) ?? '—'}</td></tr>`)
      .join('')}</tbody></table><p class="kfig">${esc(t('lfIdeal'))}</p>`;
    cv.setAttribute('aria-label', t('lfAria', { r: rx().label }));
  };
  const conclusion = () => {
    const s = sub();
    const sg = sigmaOf(s, v.pos as 'meta' | 'para', rx());
    const h = hammett(rx().rho, sg);
    const parts = [t('lfLine', { r: rx().label, rho: `${rx().rho > 0 ? '+' : ''}${rx().rho.toFixed(2)}` })];
    if (s.id !== 'H') parts.push(t(h.ratio >= 1 ? 'lfFaster' : 'lfSlower', { s: `${t(v.pos === 'meta' ? 'lfMeta' : 'lfPara')} ${s.label}`, sg: sg.toFixed(2), r: (h.ratio >= 1 ? h.ratio : 1 / h.ratio).toPrecision(3), kind: t(rx().kind === 'K' ? 'lfKindK' : 'lfKindk') }));
    parts.push(rx().note);
    return parts.join(' ');
  };
  return {
    params,
    constrain,
    set,
    conclusion,
    hint: () => '',
    legend: () => `<div><span class="sw" style="background:${RED}"></span>${t('lfLegendSel')}</div><div>${t('lfLegendLine')}</div>`,
    canvas: () => cv,
    debug: () => {
      const s = sub();
      const sg = sigmaOf(s, v.pos as 'meta' | 'para', rx());
      return { rx: v.rx, pos: v.pos, sub: v.sub, rho: rx().rho, sigma: sg, log: hammett(rx().rho, sg).log };
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
