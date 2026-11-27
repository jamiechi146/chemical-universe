// Visualization type "huckel": Hückel π molecular orbitals.
//   Left: the π skeleton seen from above, one circle per atom for the selected orbital (area grows with the
//         coefficient, colour = phase of the upper lobe, same colours as everywhere on the site), with the
//         nodal planes as dashed lines.
//   Right: the energy levels E = α + xβ (β < 0, so bonding levels are drawn lower) with their electrons;
//         optionally the Frost circle (the polygon inscribed vertex-down in a circle of radius 2|β|) and the
//         levels of the open chain with the same number of atoms and electrons.
// Everything is computed in src/knowledge/huckel.ts; nothing is drawn by hand.
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import { checkHuckelData, monocycle, residual, polyeneMatrix, ringNodalPlanes, type HuckelData, type Mo } from '../huckel.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const PH_A = '#2f6fde';
const PH_B = '#e0812a';
const INK = '#17202a';
const MUTED = '#5a6673';
const LINE = '#b9c3cd';
const ACCENT = '#155e7a';

const int = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : d);
const fmt = (x: number) => (Math.abs(x) < 5e-4 ? '0' : x.toFixed(3).replace(/\.?0+$/, ''));
/** "α + 1.618β" */
export const energyLabel = (x: number) =>
  Math.abs(x) < 5e-4 ? 'α' : `α ${x > 0 ? '+' : '−'} ${Math.abs(Math.abs(x) - 1) < 5e-4 ? '' : fmt(Math.abs(x))}β`;

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as HuckelData;
  const problems = checkHuckelData(data);
  if (problems.length) throw new Error(problems.join('; '));

  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  cv.style.cursor = 'default';
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;

  let v = { n: 6, q: 0, mo: 1, frost: true, chain: false };
  let sys = monocycle(6, 0);

  const constrain = (p: ParamValues): ParamValues => {
    const n = Math.min(data.nMax, Math.max(data.nMin, int(p.n, 6)));
    const q = Math.min(2, Math.max(-2, int(p.q, 0)));
    const mo = Math.min(n, Math.max(1, int(p.mo, 1)));
    return { n, q, mo, frost: p.frost !== false, chain: p.chain === true };
  };

  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p);
    return [
      { id: 'n', label: t('hkN'), type: 'int', min: data.nMin, max: data.nMax, step: 1 },
      { id: 'q', label: t('hkCharge'), type: 'int', min: -2, max: 2, step: 1 },
      { id: 'mo', label: t('hkMo'), type: 'int', min: 1, max: c.n as number, step: 1 },
      { id: 'frost', label: t('hkFrost'), type: 'toggle' },
      { id: 'chain', label: t('hkChain'), type: 'toggle' },
    ];
  };

  /* ---------- drawing ---------- */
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
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    ctx.textBaseline = 'middle';

    const top = 70;
    const bottom = H - 90;
    const narrow = W < 560;
    // left half: the ring and the selected orbital; right half: the levels
    const leftW = narrow ? W : W * 0.46;
    const ringH = narrow ? (bottom - top) * 0.42 : bottom - top;
    const lvTop = narrow ? top + ringH + 26 : top;
    const sel = sys.ring[v.mo - 1];

    /* ring */
    const cx = leftW / 2;
    const cy = top + ringH / 2;
    const R = Math.max(30, Math.min(leftW * 0.22, ringH * 0.28));
    const pos = (j: number) => {
      // atom 0 at the top, numbered clockwise
      const a = (2 * Math.PI * j) / v.n;
      return [cx + R * Math.sin(a), cy - R * Math.cos(a)] as const;
    };
    // nodal planes
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = MUTED;
    ctx.lineWidth = 1;
    for (const a of ringNodalPlanes(sel)) {
      const dx = Math.sin(a) * R * 1.55;
      const dy = -Math.cos(a) * R * 1.55;
      ctx.beginPath();
      ctx.moveTo(cx - dx, cy - dy);
      ctx.lineTo(cx + dx, cy + dy);
      ctx.stroke();
    }
    ctx.restore();
    // bonds
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let j = 0; j <= v.n; j++) {
      const [x, y] = pos(j % v.n);
      if (j) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
    // coefficients: circle area ∝ c², i.e. radius ∝ |c|
    // the largest coefficient of a ring orbital is √(2/n): its circle then fills 40 % of a bond length
    const rMax = 0.4 * 2 * R * Math.sin(Math.PI / v.n);
    for (let j = 0; j < v.n; j++) {
      const [x, y] = pos(j);
      const c = sel.c[j];
      const r = rMax * Math.abs(c) * Math.sqrt(v.n / 2);
      if (Math.abs(c) > 1e-9) {
        ctx.fillStyle = c > 0 ? PH_A : PH_B;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(x, y, Math.min(rMax, r), 0, 2 * Math.PI);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, 2 * Math.PI);
      ctx.fill();
      // coefficient value next to the atom
      const [ox, oy] = [(x - cx) / R, (y - cy) / R];
      ctx.fillStyle = MUTED;
      ctx.textAlign = 'center';
      ctx.fillText(fmt(c), x + ox * (rMax + 16), y + oy * (rMax + 12));
    }
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.fillText(`ψ${v.mo}   E = ${energyLabel(sel.x)}`, cx, Math.min(top + ringH + 8, cy + R + rMax + 30));

    /* levels */
    const lvLeft = narrow ? 0 : leftW;
    const lvW = W - lvLeft;
    const colW = v.chain ? lvW * 0.62 : lvW;
    const lvBottom = bottom;
    // 4.4 units of x must fit vertically, and the Frost circle (diameter 4 units) horizontally
    const scale = Math.max(14, Math.min((lvBottom - lvTop - 30) / 4.4, (colW - 110) / 4.6));
    const y0 = (lvTop + lvBottom) / 2;
    const Y = (x: number) => y0 + x * scale; // x = +2 (most bonding) at the bottom
    const fx = lvLeft + 70 + (colW - 70) / 2;
    // axis labels
    ctx.textAlign = 'right';
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    for (const x of [2, 1, 0, -1, -2]) {
      ctx.fillStyle = MUTED;
      ctx.fillText(energyLabel(x), lvLeft + 64, Y(x));
      ctx.strokeStyle = '#e3e8ee';
      ctx.lineWidth = 1;
      ctx.setLineDash(x === 0 ? [4, 3] : [1, 4]);
      ctx.beginPath();
      ctx.moveTo(lvLeft + 70, Y(x));
      ctx.lineTo(lvLeft + colW - 6, Y(x));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Frost circle and polygon
    const rad = 2 * scale;
    if (v.frost) {
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(fx, y0, rad, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.strokeStyle = ACCENT;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      for (let k = 0; k <= v.n; k++) {
        const a = (2 * Math.PI * k) / v.n;
        const px = fx + rad * Math.sin(a);
        const py = y0 + rad * Math.cos(a);
        if (k) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // ring levels at the polygon vertices (degenerate pairs side by side)
    const bar = Math.max(22, Math.min(40, rad * 0.5));
    const placed: { mo: Mo; i: number; x: number; y: number }[] = [];
    sys.ring.forEach((m, i) => {
      const twin = sys.ring.findIndex((o, k) => k !== i && Math.abs(o.x - m.x) < 1e-6);
      const a = Math.acos(Math.max(-1, Math.min(1, m.x / 2)));
      const side = twin < 0 ? 0 : twin > i ? -1 : 1;
      placed.push({ mo: m, i, x: fx + side * rad * Math.sin(a), y: Y(m.x) });
    });
    const drawLevel = (x: number, y: number, m: Mo, hi: boolean) => {
      ctx.strokeStyle = hi ? ACCENT : INK;
      ctx.lineWidth = hi ? 3.5 : 2;
      ctx.beginPath();
      ctx.moveTo(x - bar / 2, y);
      ctx.lineTo(x + bar / 2, y);
      ctx.stroke();
      // electrons: up arrow, then down arrow
      const arrow = (ax: number, up: boolean) => {
        ctx.strokeStyle = '#c8372d';
        ctx.fillStyle = '#c8372d';
        ctx.lineWidth = 1.6;
        const y1 = y + (up ? 8 : -8);
        const y2 = y + (up ? -10 : 10);
        ctx.beginPath();
        ctx.moveTo(ax, y1);
        ctx.lineTo(ax, y2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ax, y2);
        ctx.lineTo(ax - 3.5, y2 + (up ? 5 : -5));
        ctx.lineTo(ax + 3.5, y2 + (up ? 5 : -5));
        ctx.closePath();
        ctx.fill();
      };
      if (m.occ >= 1) arrow(x - (m.occ === 2 ? 5 : 0), true);
      if (m.occ === 2) arrow(x + 5, false);
    };
    for (const p of placed) drawLevel(p.x, p.y, p.mo, p.i === v.mo - 1);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(t('hkRingTitle', { n: v.n }), fx, lvBottom + 14);
    // open chain
    if (v.chain) {
      const chx = lvLeft + colW + (lvW - colW) / 2;
      ctx.fillText(t('hkChainTitle', { n: v.n }), chx, lvBottom + 14);
      ctx.strokeStyle = '#e3e8ee';
      ctx.beginPath();
      ctx.moveTo(lvLeft + colW, lvTop + 18);
      ctx.lineTo(lvLeft + colW, lvBottom);
      ctx.stroke();
      for (const m of sys.chain) drawLevel(chx, Y(m.x), m, false);
    }
  };

  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  const sideTable = () => {
    const rows = sys.ring
      .map((m, i) => `<tr${i === v.mo - 1 ? ' class="cur"' : ''}><td>ψ${i + 1}</td><td>${esc(energyLabel(m.x))}</td><td>${m.occ}</td></tr>`)
      .join('');
    const d = sys.eRing - sys.eChain;
    side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(t('hkColMo'))}</th><th>${esc(t('hkColE'))}</th><th>${esc(t('hkColOcc'))}</th></tr></thead><tbody>${rows}</tbody></table>
      <p class="kfig">${esc(t('hkEpi', { ring: `${sys.electrons}α + ${fmt(sys.eRing)}β`, chain: `${sys.electrons}α + ${fmt(sys.eChain)}β`, d: fmt(d) }))}</p>`;
  };

  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    sys = monocycle(v.n, v.q);
    draw();
    sideTable();
    cv.setAttribute('aria-label', t('hkAria', { n: v.n, e: sys.electrons }));
  };

  const conclusion = () => {
    const parts = [t('hkSummary', { n: v.n, q: v.q > 0 ? `+${v.q}` : String(v.q), e: sys.electrons })];
    if (sys.cls === '4n+2') parts.push(t('hk4n2'));
    else if (sys.cls === '4n') parts.push(t('hk4n', { u: sys.unpaired }));
    else parts.push(t('hkOdd'));
    const d = sys.eRing - sys.eChain;
    parts.push(t(d >= 0 ? 'hkLower' : 'hkHigher', { n: v.n, d: fmt(Math.abs(d)) }));
    if (sys.cls === '4n' && d >= 0) parts.push(t('hkCaveat'));
    const m = sys.ring[v.mo - 1];
    parts.push(t('hkMoLine', { i: v.mo, e: energyLabel(m.x), k: ringNodalPlanes(m).length, occ: m.occ }));
    return parts.join(' ');
  };

  return {
    params,
    constrain,
    set,
    conclusion,
    hint: () => '',
    legend: () =>
      `<div><span class="sw" style="background:var(--ph-a)"></span>${t('knPhasePlus')}　<span class="sw" style="background:var(--ph-b)"></span>${t('knPhaseMinus')}</div><div>${t('hkLegendSize')}</div><div>${t('hkLegendE')}</div>`,
    canvas: () => cv,
    debug: () => {
      const M = polyeneMatrix(v.n, false);
      return {
        n: v.n,
        q: v.q,
        electrons: sys.electrons,
        cls: sys.cls,
        eRing: sys.eRing,
        eChain: sys.eChain,
        unpaired: sys.unpaired,
        moX: sys.ring[v.mo - 1].x,
        nodalPlanes: ringNodalPlanes(sys.ring[v.mo - 1]).length,
        residual: Math.max(...sys.ring.map((m) => residual(M, m))),
      };
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
