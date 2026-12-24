// Visualization type "energy-surface" (2D canvas), mode "leps": the LEPS potential energy surface of a
// collinear atom transfer A + B–C → A–B + C as a coloured contour map over (r_AB, r_BC), the reaction path
// (valley floor) with the saddle point, and the energy profile along that path. Changing the strength of the
// new A–B bond makes the reaction exo- or endothermic and moves the transition state (Hammond postulate).
// Everything is computed from src/knowledge/pes.ts.
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import { EV_TO_KJ, checkPesData, curtinHammett, kie, lepsPath, lepsV, surfaceFor, tsLateness, zpe, type PesData } from '../pes.ts';
import { marcusView, mixedValenceView } from './marcus-view.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const INK = '#17202a';
const MUTED = '#5a6673';
const RED = '#c8372d';
const ACCENT = '#155e7a';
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
  if (data.mode === 'curtin-hammett') return chView(host, side);
  if (data.mode === 'kie') return kieView(host, side);
  if (data.mode === 'marcus') return marcusView(host, side);
  if (data.mode === 'mixed-valence') return mixedValenceView(host, side);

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

/* =========================== shared 2D helpers =========================== */

function canvas2d(host: HTMLElement) {
  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  const prep = () => {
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
    ctx.textAlign = 'center';
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    return { W, H, top: 96, bottom: H - 84, narrow: W < 660 };
  };
  const text = (s: string, x: number, y: number, color = INK, align: CanvasTextAlign = 'center') => {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(s, x, y);
  };
  return { cv, ctx, prep, text };
}

/* =========================== Curtin–Hammett =========================== */

function chView(host: HTMLElement, side: HTMLElement): VizInstance {
  const { cv, ctx, prep, text } = canvas2d(host);
  let v = { dG: 4, barrier: 50, dTS: -3, tsA: 80 };
  const num = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? x : d);
  const constrain = (p: ParamValues): ParamValues => ({
    dG: Math.min(10, Math.max(-10, num(p.dG, 4))),
    barrier: Math.min(120, Math.max(20, num(p.barrier, 50))),
    dTS: Math.min(10, Math.max(-10, num(p.dTS, -3))),
    tsA: 80,
  });
  const params = (): ParamSpec[] => [
    { id: 'dG', label: t('chDG'), type: 'range', min: -10, max: 10, step: 0.5 },
    { id: 'barrier', label: t('chBarrier'), type: 'range', min: 20, max: 120, step: 1 },
    { id: 'dTS', label: t('chDTS'), type: 'range', min: -10, max: 10, step: 0.5 },
  ];
  const r = () => curtinHammett({ ...v, T: 298 });
  const draw = () => {
    const { W, top, bottom, narrow } = prep();
    const res = r();
    // energy diagram: A, B, TS(A⇌B), TS_A, TS_B
    const x0 = 50;
    const x1 = narrow ? W - 30 : W * 0.48;
    const yb = narrow ? top + (bottom - top) * 0.5 : bottom;
    const G = res.G;
    const all = [G.A, G.B, G.TSAB, G.TSA, G.TSB, -15];
    const lo = Math.min(...all) - 5;
    const hi = Math.max(...all) + 10;
    const Y = (g: number) => yb - ((g - lo) / (hi - lo)) * (yb - top);
    const xs = { PA: x0 + 0.02 * (x1 - x0), TSA: x0 + 0.2 * (x1 - x0), A: x0 + 0.38 * (x1 - x0), TSAB: x0 + 0.5 * (x1 - x0), B: x0 + 0.62 * (x1 - x0), TSB: x0 + 0.8 * (x1 - x0), PB: x0 + 0.98 * (x1 - x0) };
    const pts: [number, number][] = [
      [xs.PA, -15],
      [xs.TSA, G.TSA],
      [xs.A, G.A],
      [xs.TSAB, G.TSAB],
      [xs.B, G.B],
      [xs.TSB, G.TSB],
      [xs.PB, -15],
    ];
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i + 1 < pts.length; i++)
      for (let k = 0; k <= 24; k++) {
        const f = k / 24;
        const s = (1 - Math.cos(Math.PI * f)) / 2;
        const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f;
        const g = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * s;
        if (i === 0 && k === 0) ctx.moveTo(x, Y(g));
        else ctx.lineTo(x, Y(g));
      }
    ctx.stroke();
    const lab = (k: keyof typeof xs, g: number, s: string, dy = -14) => text(s, xs[k], Y(g) + dy);
    lab('A', G.A, 'A', 16);
    lab('B', G.B, 'B', 16);
    lab('TSAB', G.TSAB, '‡ A⇌B');
    lab('TSA', G.TSA, '‡A');
    lab('TSB', G.TSB, '‡B');
    lab('PA', -15, 'P_A', 16);
    lab('PB', -15, 'P_B', 16);
    // ΔΔG‡ bracket
    ctx.strokeStyle = RED;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(xs.TSA, Y(G.TSA));
    ctx.lineTo(xs.TSB, Y(G.TSA));
    ctx.stroke();
    ctx.setLineDash([]);
    text(`ΔΔG‡ = ${v.dTS.toFixed(1)}`, (xs.PA + xs.TSA) / 2, Y(G.TSA) + 18, RED);
    text(t('chEnergyNote'), (x0 + x1) / 2, yb + 18, MUTED);
    // time course (log time)
    const px0 = narrow ? 60 : W * 0.56;
    const px1 = W - 30;
    const py0 = narrow ? yb + 50 : top;
    const py1 = bottom;
    if (py1 - py0 > 60) {
      const tmin = Math.min(...res.tau) / 50;
      const tmax = Math.max(...res.tau) * 30;
      const lt = (tt: number) => px0 + ((Math.log10(tt) - Math.log10(tmin)) / (Math.log10(tmax) - Math.log10(tmin))) * (px1 - px0);
      const Yc = (c: number) => py1 - c * (py1 - py0);
      ctx.strokeStyle = '#d4dbe3';
      ctx.lineWidth = 1;
      ctx.strokeRect(px0, py0, px1 - px0, py1 - py0);
      const series: [keyof ReturnType<typeof res.at>, string][] = [
        ['A', '#2f6fde'],
        ['B', '#e0812a'],
        ['PA', '#155e7a'],
        ['PB', '#c8372d'],
      ];
      for (const [key, col] of series) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 160; i++) {
          const tt = tmin * (tmax / tmin) ** (i / 160);
          const y = Yc(Math.max(0, Math.min(1, res.at(tt)[key])));
          if (i) ctx.lineTo(lt(tt), y);
          else ctx.moveTo(lt(tt), y);
        }
        ctx.stroke();
      }
      text(t('chTimeAxis'), (px0 + px1) / 2, py1 + 16, MUTED);
      text(t('chConc'), px0, py0 - 14, MUTED, 'left');
      ctx.font = '12px "Segoe UI", system-ui, sans-serif';
      series.forEach(([key, col], i) => text(key === 'PA' ? 'P_A' : key === 'PB' ? 'P_B' : key, px0 + 14 + i * 46, py0 + 14, col, 'left'));
    }
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);
  return {
    params,
    constrain,
    set: async (p: ParamValues) => {
      v = constrain(p) as typeof v;
      draw();
      const res = r();
      side.innerHTML = `<table class="ktab"><tbody>
        <tr><td>${esc(t('chRatioSim'))}</td><td>${res.ratio.toPrecision(3)}</td></tr>
        <tr><td>${esc(t('chRatioCH'))}</td><td>${res.chLimit.toPrecision(3)}</td></tr>
        <tr><td>${esc(t('chRatioPop'))}</td><td>${res.quenchLimit.toPrecision(3)}</td></tr>
        <tr><td>k(A→B) / k(A→P_A)</td><td>${(res.k.kAB / res.k.kA).toExponential(1)}</td></tr>
      </tbody></table><p class="kfig">${esc(t('chUnits'))}</p>`;
      cv.setAttribute('aria-label', t('chAria'));
    },
    conclusion: () => {
      const res = r();
      const fast = res.k.kAB > 100 * res.k.kA && res.k.kBA > 100 * res.k.kB;
      const slow = res.k.kAB < 0.01 * res.k.kA && res.k.kBA < 0.01 * res.k.kB;
      return [t('chLine', { r: res.ratio.toPrecision(3) }), t(fast ? 'chFast' : slow ? 'chSlow' : 'chMid', { ch: res.chLimit.toPrecision(3), pop: res.quenchLimit.toPrecision(3) })].join(' ');
    },
    hint: () => '',
    legend: () => `<div>${t('chLegend')}</div>`,
    canvas: () => cv,
    debug: () => {
      const res = r();
      return { ...v, ratio: res.ratio, chLimit: res.chLimit, quenchLimit: res.quenchLimit };
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}

/* =========================== kinetic isotope effect =========================== */

function kieView(host: HTMLElement, side: HTMLElement): VizInstance {
  const { cv, ctx, prep, text } = canvas2d(host);
  let v = { nu: 3000, x: 0.5, T: 298 };
  const num = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? x : d);
  const constrain = (p: ParamValues): ParamValues => ({
    nu: Math.min(3300, Math.max(2700, num(p.nu, 3000))),
    x: Math.min(1, Math.max(0, num(p.x, 0.5))),
    T: Math.min(500, Math.max(200, num(p.T, 298))),
  });
  const params = (): ParamSpec[] => [
    { id: 'nu', label: t('kiNu'), type: 'range', min: 2700, max: 3300, step: 10 },
    { id: 'x', label: t('kiX'), type: 'range', min: 0, max: 1, step: 0.05 },
    { id: 'T', label: t('ceTemp'), type: 'range', min: 200, max: 500, step: 10 },
  ];
  const r = () => kie(v.nu, v.x, v.T);
  const draw = () => {
    const { W, top, bottom, narrow } = prep();
    const res = r();
    const zH = zpe(v.nu);
    const zD = zpe(res.nuD);
    // left: harmonic well of the C–H stretch (the same curve for C–D) with both zero-point levels
    const x0 = 60;
    const x1 = narrow ? W - 30 : W * 0.44;
    const yb = narrow ? top + (bottom - top) * 0.48 : bottom;
    const emax = zH * 3.2;
    const Y = (e: number) => yb - (e / emax) * (yb - top);
    const X = (q: number) => (x0 + x1) / 2 + q * (x1 - x0) * 0.45;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = -100; i <= 100; i++) {
      const q = i / 100;
      const e = emax * q * q;
      if (i === -100) ctx.moveTo(X(q), Y(e));
      else ctx.lineTo(X(q), Y(e));
    }
    ctx.stroke();
    for (const [e, col, lab2] of [[zH, '#2f6fde', `C–H  ½hν = ${zH.toFixed(1)}`], [zD, '#e0812a', `C–D  ½hν = ${zD.toFixed(1)}`]] as const) {
      const q = Math.sqrt(e / emax);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(X(-q), Y(e));
      ctx.lineTo(X(q), Y(e));
      ctx.stroke();
      text(lab2, X(q) + 8, Y(e), col, 'left');
    }
    text(t('kiWell'), (x0 + x1) / 2, yb + 18, MUTED);
    // right: barrier with the zero-point energies of reactant and transition state
    const px0 = narrow ? 60 : W * 0.54;
    const px1 = W - 40;
    const py0 = narrow ? yb + 50 : top;
    const py1 = bottom;
    if (py1 - py0 > 60) {
      const Ea = 60; // illustrative classical barrier
      const tsH = zH * (1 - res.f);
      const tsD = zD * (1 - res.f);
      const top2 = Ea + zH + 4;
      const Yp = (e: number) => py1 - (e / top2) * (py1 - py0) * 0.9;
      const xr = px0 + 0.15 * (px1 - px0);
      const xt = px0 + 0.6 * (px1 - px0);
      ctx.strokeStyle = MUTED;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const f = i / 60;
        const xx = px0 + f * (px1 - px0);
        const e = Ea * Math.exp(-(((xx - xt) / ((px1 - px0) * 0.18)) ** 2));
        if (i) ctx.lineTo(xx, Yp(e));
        else ctx.moveTo(xx, Yp(e));
      }
      ctx.stroke();
      const lev = (x: number, e: number, col: string) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x - 26, Yp(e));
        ctx.lineTo(x + 26, Yp(e));
        ctx.stroke();
      };
      lev(xr, zH, '#2f6fde');
      lev(xr, zD, '#e0812a');
      lev(xt, Ea + tsH, '#2f6fde');
      lev(xt, Ea + tsD, '#e0812a');
      text(`ΔE‡(H) = ${(Ea + tsH - zH).toFixed(1)}`, xt + 34, Yp(Ea + tsH) - 10, '#2f6fde', 'left');
      text(`ΔE‡(D) = ${(Ea + tsD - zD).toFixed(1)}`, xt + 34, Yp(Ea + tsD) + 12, '#e0812a', 'left');
      text(t('kiProfile'), (px0 + px1) / 2, py1 + 16, MUTED);
    }
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);
  return {
    params,
    constrain,
    set: async (p: ParamValues) => {
      v = constrain(p) as typeof v;
      draw();
      const res = r();
      side.innerHTML = `<table class="ktab"><tbody>
        <tr><td>ν(C–H)</td><td>${v.nu.toFixed(0)} cm⁻¹</td></tr>
        <tr><td>ν(C–D)</td><td>${res.nuD.toFixed(0)} cm⁻¹</td></tr>
        <tr><td>ΔZPE</td><td>${res.dZPE.toFixed(2)} kJ/mol</td></tr>
        <tr><td>${esc(t('kiLost'))}</td><td>${(100 * res.f).toFixed(0)}%</td></tr>
        <tr><td>k_H / k_D</td><td>${res.ratio.toFixed(2)}</td></tr>
      </tbody></table><p class="kfig">${esc(t('kiNote'))}</p>`;
      cv.setAttribute('aria-label', t('kiAria', { r: res.ratio.toFixed(1) }));
    },
    conclusion: () => {
      const res = r();
      return [t('kiLine', { r: res.ratio.toFixed(2), T: v.T.toFixed(0), max: res.max.toFixed(1) }), t(res.f > 0.8 ? 'kiSym' : 'kiAsym'), t('kiUse')].join(' ');
    },
    hint: () => '',
    legend: () => `<div><span class="sw" style="background:#2f6fde"></span>C–H　<span class="sw" style="background:#e0812a"></span>C–D</div><div>${t('kiLegend')}</div>`,
    canvas: () => cv,
    debug: () => {
      const res = r();
      return { ...v, ratio: res.ratio, nuD: res.nuD, f: res.f, max: res.max };
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
