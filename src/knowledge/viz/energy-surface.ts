// Visualization type "energy-surface" (2D canvas), mode "leps": the LEPS potential energy surface of a
// collinear atom transfer A + B–C → A–B + C as a coloured contour map over (r_AB, r_BC), the reaction path
// (valley floor) with the saddle point, and the energy profile along that path. Changing the strength of the
// new A–B bond makes the reaction exo- or endothermic and moves the transition state (Hammond postulate).
// Everything is computed from src/knowledge/pes.ts.
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import { EV_TO_KJ, checkPesData, lepsPath, lepsV, surfaceFor, tsLateness, type PesData } from '../pes.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const INK = '#17202a';
const MUTED = '#5a6673';
const RED = '#c8372d';
const R_MIN = 0.5;
const R_MAX = 3.0;

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** colour for a normalized energy 0 (low) … 1 (high): blue → white → orange */
function colour(f: number): [number, number, number] {
  const x = Math.max(0, Math.min(1, f));
  const lo = [47, 111, 222];
  const mid = [247, 249, 251];
  const hi = [224, 129, 42];
  const [a, b, k] = x < 0.5 ? [lo, mid, x / 0.5] : [mid, hi, (x - 0.5) / 0.5];
  return [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * k)) as [number, number, number];
}

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as PesData;
  const problems = checkPesData(data);
  if (problems.length) throw new Error(problems.join('; '));

  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  let v = { delta: 0, path: true };
  let res = lepsPath(surfaceFor(data, 0));

  const constrain = (p: ParamValues): ParamValues => ({ delta: Math.min(0.3, Math.max(-0.3, num(p.delta, 0))), path: p.path !== false });
  const params = (): ParamSpec[] => [
    { id: 'delta', label: t('esDelta'), type: 'range', min: -0.3, max: 0.3, step: 0.01 },
    { id: 'path', label: t('esPath'), type: 'toggle' },
  ];
  const kj = (eV: number) => eV * EV_TO_KJ;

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
    const narrow = W < 640;
    const top = 90;
    const bottom = H - 80;
    const size = Math.max(160, Math.min(narrow ? W - 90 : W * 0.48, (narrow ? (bottom - top) * 0.55 : bottom - top) - 30));
    const x0 = 64;
    const y0 = top;
    const s = surfaceFor(data, v.delta);
    const X = (r: number) => x0 + ((r - R_MIN) / (R_MAX - R_MIN)) * size;
    const Y = (r: number) => y0 + size - ((r - R_MIN) / (R_MAX - R_MIN)) * size;
    // coloured map: energies relative to the lower of the two asymptotes, clipped at the barrier region
    const N = 140;
    const base = Math.min(res.reactant.V, res.product.V);
    const span = Math.max(0.6, res.ts.V - base + 0.8);
    const img = ctx.createImageData(N, N);
    const grid: number[][] = [];
    for (let j = 0; j < N; j++) {
      grid.push([]);
      for (let i = 0; i < N; i++) {
        const r1 = R_MIN + ((i + 0.5) / N) * (R_MAX - R_MIN);
        const r2 = R_MAX - ((j + 0.5) / N) * (R_MAX - R_MIN);
        const e = lepsV(s, r1, r2);
        grid[j].push(e);
        const [r, g, b] = colour((e - base) / span);
        const k = 4 * (j * N + i);
        img.data[k] = r;
        img.data[k + 1] = g;
        img.data[k + 2] = b;
        img.data[k + 3] = 255;
      }
    }
    const off = document.createElement('canvas');
    off.width = N;
    off.height = N;
    off.getContext('2d')!.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, x0, y0, size, size);
    // contour lines (marching squares, linear interpolation) every 20 kJ/mol above the lower asymptote
    ctx.strokeStyle = 'rgba(23,32,42,0.35)';
    ctx.lineWidth = 1;
    const cell = size / N;
    for (let lev = base + 20 / EV_TO_KJ; lev < base + span; lev += 20 / EV_TO_KJ) {
      ctx.beginPath();
      for (let j = 0; j + 1 < N; j++)
        for (let i = 0; i + 1 < N; i++) {
          const c = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]];
          const pts: [number, number][] = [];
          const edge = (a: number, b: number, ax: number, ay: number, bx: number, by: number) => {
            if ((c[a] - lev) * (c[b] - lev) < 0) {
              const f = (lev - c[a]) / (c[b] - c[a]);
              pts.push([x0 + (ax + (bx - ax) * f + 0.5) * cell, y0 + (ay + (by - ay) * f + 0.5) * cell]);
            }
          };
          edge(0, 1, i, j, i + 1, j);
          edge(1, 2, i + 1, j, i + 1, j + 1);
          edge(2, 3, i + 1, j + 1, i, j + 1);
          edge(3, 0, i, j + 1, i, j);
          if (pts.length >= 2) {
            ctx.moveTo(...pts[0]);
            ctx.lineTo(...pts[1]);
          }
          if (pts.length === 4) {
            ctx.moveTo(...pts[2]);
            ctx.lineTo(...pts[3]);
          }
        }
      ctx.stroke();
    }
    ctx.strokeStyle = '#8d97a2';
    ctx.strokeRect(x0, y0, size, size);
    // reaction path and saddle point
    if (v.path) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      res.path.filter((p) => p.r1 <= R_MAX && p.r2 <= R_MAX).forEach((p, i) => (i ? ctx.lineTo(X(p.r1), Y(p.r2)) : ctx.moveTo(X(p.r1), Y(p.r2))));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.arc(X(res.ts.r1), Y(res.ts.r2), 6, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText('‡', X(res.ts.r1) + 8, Y(res.ts.r2) - 8);
    // axes
    ctx.fillStyle = MUTED;
    ctx.textAlign = 'center';
    for (const r of [0.5, 1, 1.5, 2, 2.5, 3]) {
      ctx.fillText(r.toFixed(1), X(r), y0 + size + 14);
      ctx.textAlign = 'right';
      ctx.fillText(r.toFixed(1), x0 - 6, Y(r));
      ctx.textAlign = 'center';
    }
    ctx.fillText(t('esAxisAB'), x0 + size / 2, y0 + size + 32);
    ctx.save();
    ctx.translate(x0 - 40, y0 + size / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(t('esAxisBC'), 0, 0);
    ctx.restore();
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(t('esReactants'), X(2.2), Y(0.62));
    ctx.fillText(t('esProducts'), X(0.58), Y(2.6));

    // energy profile along the path
    const px0 = narrow ? 64 : x0 + size + 70;
    const px1 = W - 30;
    const py0 = narrow ? y0 + size + 60 : top + 20;
    const py1 = bottom - 10;
    if (px1 - px0 > 80 && py1 - py0 > 60) {
      const es = res.path.map((p) => kj(p.V - res.reactant.V));
      const us = res.path.map((p) => -p.u); // reactants (u > 0) on the left
      const eMin = Math.min(...es, 0) - 10;
      const eMax = Math.max(...es) + 15;
      const PX = (u: number) => px0 + ((u - Math.min(...us)) / (Math.max(...us) - Math.min(...us))) * (px1 - px0);
      const PY = (e: number) => py1 - ((e - eMin) / (eMax - eMin)) * (py1 - py0);
      ctx.strokeStyle = '#d4dbe3';
      ctx.beginPath();
      ctx.moveTo(px0, py0);
      ctx.lineTo(px0, py1);
      ctx.lineTo(px1, py1);
      ctx.stroke();
      ctx.strokeStyle = '#155e7a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      us.forEach((u, i) => (i ? ctx.lineTo(PX(u), PY(es[i])) : ctx.moveTo(PX(u), PY(es[i]))));
      ctx.stroke();
      ctx.fillStyle = RED;
      ctx.beginPath();
      ctx.arc(PX(-res.ts.u), PY(kj(res.ts.V - res.reactant.V)), 5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = MUTED;
      ctx.textAlign = 'left';
      ctx.fillText(t('esProfile'), px0, py0 - 14);
      ctx.textAlign = 'center';
      ctx.fillText(t('esCoord'), (px0 + px1) / 2, py1 + 14);
    }
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    const s = surfaceFor(data, v.delta);
    res = lepsPath(s);
    draw();
    const Ea = kj(res.ts.V - res.reactant.V);
    const dE = kj(res.product.V - res.reactant.V);
    side.innerHTML = `<table class="ktab"><tbody>
      <tr><td>${esc(t('esEa'))}</td><td>${Ea.toFixed(1)} kJ/mol</td></tr>
      <tr><td>${esc(t('esDE'))}</td><td>${dE.toFixed(1)} kJ/mol</td></tr>
      <tr><td>r(A–B)‡</td><td>${res.ts.r1.toFixed(3)} Å</td></tr>
      <tr><td>r(B–C)‡</td><td>${res.ts.r2.toFixed(3)} Å</td></tr>
      <tr><td>${esc(t('esLate'))}</td><td>${tsLateness(s, res.ts).toFixed(2)}</td></tr>
    </tbody></table><p class="kfig">${esc(t('esUnits'))}</p>`;
    cv.setAttribute('aria-label', t('esAria', { e: Ea.toFixed(0) }));
  };

  const conclusion = () => {
    const s = surfaceFor(data, v.delta);
    const Ea = kj(res.ts.V - res.reactant.V);
    const dE = kj(res.product.V - res.reactant.V);
    const late = tsLateness(s, res.ts);
    const parts = [t('esSummary', { dE: dE.toFixed(0), Ea: Ea.toFixed(0) })];
    parts.push(t(Math.abs(dE) < 1 ? 'esSym' : dE < 0 ? 'esEarly' : 'esLateTS', { f: late.toFixed(2) }));
    parts.push(t('esHammond'));
    return parts.join(' ');
  };

  return {
    params,
    constrain,
    set,
    conclusion,
    hint: () => '',
    legend: () => `<div><span class="sw" style="background:var(--ph-a)"></span>${t('esLow')}　<span class="sw" style="background:var(--ph-b)"></span>${t('esHigh')}</div><div>${t('esLegend')}</div>`,
    canvas: () => cv,
    debug: () => {
      const s = surfaceFor(data, v.delta);
      return { delta: v.delta, Ea: kj(res.ts.V - res.reactant.V), dE: kj(res.product.V - res.reactant.V), r1: res.ts.r1, r2: res.ts.r2, late: tsLateness(s, res.ts) };
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
