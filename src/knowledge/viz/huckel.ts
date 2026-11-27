// Visualization type "huckel": Hückel π molecular orbitals of a planar ring (mode "monocycle") or a linear
// conjugated chain (mode "chain").
//   Left: the π skeleton seen from above, one circle per atom for the selected orbital (area grows with the
//         coefficient, colour = phase of the upper lobe, same colours as everywhere on the site), with the
//         nodes as dashed lines; optionally π charges and π bond orders instead of the coefficients.
//   Right: the energy levels E = α + xβ (β < 0, so bonding levels are drawn lower) with their electrons;
//         optionally the Frost circle (ring: n-gon inscribed vertex-down in a circle of radius 2|β|; chain:
//         the (2n+2)-gon, whose vertices on one side give the chain levels) and, for rings, the levels of the
//         open chain with the same number of atoms and electrons.
// Everything is computed in src/knowledge/huckel.ts; nothing is drawn by hand.
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import { HETERO, chainNodes, chainSystem, checkHuckelData, heteroMatrix, heteroSystem, monocycle, polyeneMatrix, populations, residual, ringNodalPlanes, type HuckelData, type Mo } from '../huckel.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { mountWh } from './huckel-wh.ts';

const PH_A = '#2f6fde';
const PH_B = '#e0812a';
const INK = '#17202a';
const MUTED = '#5a6673';
const LINE = '#b9c3cd';
const ACCENT = '#155e7a';

const int = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : d);
const fmt = (x: number) => (Math.abs(x) < 5e-4 ? '0' : x.toFixed(3).replace(/\.?0+$/, ''));
const signed = (x: number) => (Math.abs(x) < 5e-3 ? '0' : `${x > 0 ? '+' : '−'}${Math.abs(x).toFixed(2)}`);
/** "α + 1.618β" */
export const energyLabel = (x: number) =>
  Math.abs(x) < 5e-4 ? 'α' : `α ${x > 0 ? '+' : '−'} ${Math.abs(Math.abs(x) - 1) < 5e-4 ? '' : fmt(Math.abs(x))}β`;

interface View {
  n: number;
  q: number;
  electrons: number;
  mos: Mo[];
  ePi: number;
  charges: number[];
  bondOrders: number[];
  unpaired: number;
}

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as HuckelData;
  const problems = checkHuckelData(data);
  if (problems.length) throw new Error(problems.join('; '));
  if (data.mode === 'wh') return mountWh(host, side, data);
  const molMode = data.mode === 'molecules';
  const ring = data.mode !== 'chain';
  const mols = data.molecules ?? [];
  const qMin = molMode ? 0 : data.qMin ?? -2;
  const qMax = molMode ? 0 : data.qMax ?? 2;
  const spec = () => mols.find((m) => m.id === v.mol) ?? mols[0];

  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  cv.style.cursor = 'default';
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;

  let v = { n: data.nMin ?? 3, q: 0, mo: 1, frost: true, chain: false, pop: false, mol: mols[0]?.id ?? '' };
  let rs = monocycle(Math.max(3, data.nMin ?? 3), 0);
  let cs = chainSystem(Math.max(2, data.nMin ?? 2), 0);
  let hs = mols.length ? heteroSystem(mols[0]) : null;
  let cur: View = cs;

  const constrain = (p: ParamValues): ParamValues => {
    if (molMode) {
      const m = mols.find((x) => x.id === p.mol) ?? mols[0];
      const nn = m.ring.length;
      return { n: nn, q: 0, mo: Math.min(nn, Math.max(1, int(p.mo, 1))), frost: false, chain: false, pop: p.pop === true, mol: m.id };
    }
    const n = Math.min(data.nMax, Math.max(data.nMin, int(p.n, data.nMin)));
    const q = Math.min(qMax, Math.max(qMin, int(p.q, 0)));
    const mo = Math.min(n, Math.max(1, int(p.mo, 1)));
    return { n, q, mo, frost: p.frost !== false, chain: ring && p.chain === true, pop: p.pop === true, mol: '' };
  };

  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p);
    const out: ParamSpec[] = [];
    if (molMode) {
      out.push({ id: 'mol', label: t('m3Mol'), type: 'select', options: mols.map((m) => ({ value: m.id, label: m.name })) });
      out.push({ id: 'mo', label: t('hkMo'), type: 'int', min: 1, max: c.n as number, step: 1 });
      out.push({ id: 'pop', label: t('hkPop'), type: 'toggle' });
      return out;
    }
    if (data.nMin < data.nMax) out.push({ id: 'n', label: t(ring ? 'hkN' : 'hkNChain'), type: 'int', min: data.nMin, max: data.nMax, step: 1 });
    if (qMin < qMax) out.push({ id: 'q', label: t('hkCharge'), type: 'int', min: qMin, max: qMax, step: 1 });
    out.push({ id: 'mo', label: t('hkMo'), type: 'int', min: 1, max: c.n as number, step: 1 });
    out.push({ id: 'frost', label: t('hkFrost'), type: 'toggle' });
    if (ring) out.push({ id: 'chain', label: t('hkChain'), type: 'toggle' });
    out.push({ id: 'pop', label: t('hkPop'), type: 'toggle' });
    return out;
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
    // left: the skeleton and the selected orbital; right: the levels
    const leftW = narrow ? W : W * 0.46;
    const skH = narrow ? (bottom - top) * 0.42 : bottom - top;
    const lvTop = narrow ? top + skH + 26 : top;
    const sel = cur.mos[v.mo - 1];
    const n = v.n;

    /* skeleton */
    const cx = leftW / 2;
    const cy = top + skH / 2;
    let pos: (j: number) => readonly [number, number];
    let bondLen: number;
    let R = 0;
    if (ring) {
      R = Math.max(30, Math.min(leftW * 0.22, skH * 0.28));
      // atom 0 at the top, numbered clockwise
      pos = (j: number) => {
        const a = (2 * Math.PI * j) / n;
        return [cx + R * Math.sin(a), cy - R * Math.cos(a)] as const;
      };
      bondLen = 2 * R * Math.sin(Math.PI / n);
    } else {
      // zigzag, 120° bond angles
      bondLen = Math.min(110, (leftW - 80) / Math.max(1, (n - 1) * 0.866));
      const dx = bondLen * 0.866;
      const dy = bondLen * 0.5;
      const x0 = cx - ((n - 1) * dx) / 2;
      pos = (j: number) => [x0 + j * dx, cy + (j % 2 ? -dy / 2 : dy / 2)] as const;
    }
    // nodes
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = MUTED;
    ctx.lineWidth = 1;
    if (ring) {
      for (const a of ringNodalPlanes(sel)) {
        const dx = Math.sin(a) * R * 1.55;
        const dy = -Math.cos(a) * R * 1.55;
        ctx.beginPath();
        ctx.moveTo(cx - dx, cy - dy);
        ctx.lineTo(cx + dx, cy + dy);
        ctx.stroke();
      }
    } else {
      for (const f of chainNodes(sel, n)) {
        const j = Math.floor(f);
        const [xa, ya] = pos(j);
        const [xb, yb] = pos(Math.min(n - 1, j + 1));
        const x = xa + (xb - xa) * (f - j);
        const y = ya + (yb - ya) * (f - j);
        ctx.beginPath();
        ctx.moveTo(x, y - bondLen * 1.1);
        ctx.lineTo(x, y + bondLen * 1.1);
        ctx.stroke();
      }
    }
    ctx.restore();
    // bonds
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    const last = ring ? n : n - 1;
    for (let j = 0; j <= last; j++) {
      const [x, y] = pos(j % n);
      if (j) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
    // bond orders on the bonds
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    if (v.pop) {
      cur.bondOrders.forEach((b, j) => {
        const [xa, ya] = pos(j);
        const [xb, yb] = pos((j + 1) % n);
        const mx = (xa + xb) / 2;
        const my = (ya + yb) / 2;
        // push the label away from the ring centre / away from the chain axis
        const ox = ring ? (mx - cx) / R : 0;
        const oy = ring ? (my - cy) / R : my > cy ? 1 : -1;
        ctx.fillStyle = ACCENT;
        ctx.textAlign = 'center';
        ctx.fillText(b.toFixed(3), mx + ox * 22, my + oy * 16);
      });
    }
    // coefficients: circle area ∝ c², i.e. radius ∝ |c|; the largest possible coefficient fills 40 % of a bond
    const cMax = ring && !molMode ? Math.sqrt(2 / n) : Math.max(...cur.mos.flatMap((m) => m.c.map(Math.abs)));
    const rMax = 0.4 * bondLen;
    for (let j = 0; j < n; j++) {
      const [x, y] = pos(j);
      const c = sel.c[j];
      if (!v.pop && Math.abs(c) > 1e-9) {
        ctx.fillStyle = c > 0 ? PH_A : PH_B;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(x, y, (rMax * Math.abs(c)) / cMax, 0, 2 * Math.PI);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      const het = molMode ? spec().ring[j] : 'C';
      if (het !== 'C') {
        // heteroatom: element symbol (NH for the pyrrole-type nitrogen)
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(x, y, 11, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = het === 'O2' ? '#c0281f' : '#2840c8';
        ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(het === 'N2' ? 'NH' : HETERO[het].el, x, y);
        ctx.font = '12px "Segoe UI", system-ui, sans-serif';
      } else {
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(x, y, 2.6, 0, 2 * Math.PI);
        ctx.fill();
      }
      // coefficient (or π charge) next to the atom
      const [ox, oy] = ring ? [(x - cx) / R, (y - cy) / R] : [0, y > cy ? 1 : -1];
      ctx.fillStyle = v.pop ? INK : MUTED;
      ctx.textAlign = 'center';
      ctx.fillText(v.pop ? signed(cur.charges[j]) : fmt(c), x + ox * (rMax + 16), y + oy * (rMax + 12));
    }
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    const caption = v.pop ? t('hkPopCaption') : `ψ${v.mo}   E = ${energyLabel(sel.x)}`;
    ctx.fillText(caption, cx, Math.min(top + skH + 8, cy + (ring ? R : bondLen) + rMax + 30));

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
    const rad = 2 * scale;
    const sides = ring ? n : 2 * n + 2;
    if (v.frost) {
      ctx.strokeStyle = LINE;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(fx, y0, rad, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.strokeStyle = ACCENT;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      for (let k = 0; k <= sides; k++) {
        const a = (2 * Math.PI * k) / sides;
        const px = fx + rad * Math.sin(a);
        const py = y0 + rad * Math.cos(a);
        if (k) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // levels at the polygon vertices: ring degenerate pairs side by side; chain levels on the right side
    const bar = Math.max(22, Math.min(40, rad * 0.5));
    const placed = cur.mos.map((m, i) => {
      const a = Math.acos(Math.max(-1, Math.min(1, m.x / 2)));
      let side = 1;
      if (ring) {
        const twin = cur.mos.findIndex((o, k) => k !== i && Math.abs(o.x - m.x) < 1e-6);
        side = twin < 0 ? 0 : twin > i ? -1 : 1;
      }
      const dx = molMode ? side * rad * 0.45 : side * rad * Math.sin(a);
      return { mo: m, i, x: fx + dx, y: Y(m.x) };
    });
    const drawLevel = (x: number, y: number, m: Mo, hi: boolean) => {
      ctx.strokeStyle = hi ? ACCENT : INK;
      ctx.lineWidth = hi ? 3.5 : 2;
      ctx.beginPath();
      ctx.moveTo(x - bar / 2, y);
      ctx.lineTo(x + bar / 2, y);
      ctx.stroke();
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
    ctx.fillText(molMode ? spec().name : t(ring ? 'hkRingTitle' : 'hkChainTitle', { n }), fx, lvBottom + 14);
    if (v.chain) {
      const chx = lvLeft + colW + (lvW - colW) / 2;
      ctx.fillText(t('hkChainTitle', { n }), chx, lvBottom + 14);
      ctx.strokeStyle = '#e3e8ee';
      ctx.beginPath();
      ctx.moveTo(lvLeft + colW, lvTop + 18);
      ctx.lineTo(lvLeft + colW, lvBottom);
      ctx.stroke();
      for (const m of rs.chain) drawLevel(chx, Y(m.x), m, false);
    }
  };

  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  const sideTable = () => {
    const rows = cur.mos
      .map((m, i) => `<tr${i === v.mo - 1 ? ' class="cur"' : ''}><td>ψ${i + 1}</td><td>${esc(energyLabel(m.x))}</td><td>${m.occ}</td></tr>`)
      .join('');
    const extra = molMode && hs
      ? t('hkEpiMol', { e: `${hs.electrons}α + ${fmt(hs.ePi)}β` })
      : ring
      ? t('hkEpi', { ring: `${rs.electrons}α + ${fmt(rs.eRing)}β`, chain: `${rs.electrons}α + ${fmt(rs.eChain)}β`, d: fmt(rs.eRing - rs.eChain) })
      : t('hkEpiChain', { e: `${cs.electrons}α + ${fmt(cs.ePi)}β`, loc: `${cs.electrons}α + ${fmt(cs.eLoc)}β`, d: fmt(cs.ePi - cs.eLoc) });
    side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(t('hkColMo'))}</th><th>${esc(t('hkColE'))}</th><th>${esc(t('hkColOcc'))}</th></tr></thead><tbody>${rows}</tbody></table><p class="kfig">${esc(extra)}</p>`;
  };

  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    if (molMode) {
      hs = heteroSystem(spec());
      cur = { n: hs.n, q: 0, electrons: hs.electrons, mos: hs.mos, ePi: hs.ePi, unpaired: hs.unpaired, charges: hs.charges, bondOrders: hs.bondOrders };
    } else if (ring) {
      rs = monocycle(v.n, v.q);
      cur = { n: v.n, q: v.q, electrons: rs.electrons, mos: rs.ring, ePi: rs.eRing, unpaired: rs.unpaired, ...populations(rs.ring, false) };
    } else {
      cs = chainSystem(v.n, v.q);
      cur = cs;
    }
    draw();
    sideTable();
    cv.setAttribute('aria-label', molMode ? t('hkAriaMol', { name: spec().name, e: cur.electrons }) : t(ring ? 'hkAria' : 'hkAriaChain', { n: v.n, e: cur.electrons }));
  };

  const conclusion = () => {
    const q = v.q > 0 ? `+${v.q}` : String(v.q);
    const parts: string[] = [];
    if (molMode && hs) {
      const m0 = spec();
      parts.push(t('hkSummaryMol', { name: m0.name, e: hs.electrons, cls: hs.cls }));
      parts.push(t(hs.cls === '4n+2' && hs.unpaired === 0 ? 'hkMolAromatic' : 'hkMolNot'));
      parts.push(t('hkMolFrontier', { h: energyLabel(hs.mos[hs.homo].x), l: hs.lumo >= 0 ? energyLabel(hs.mos[hs.lumo].x) : '—' }));
      const het = m0.ring.map((a, i) => (a !== 'C' ? `${HETERO[a].el}${i + 1} ${signed(hs!.charges[i])}` : '')).filter(Boolean);
      if (het.length) parts.push(t('hkMolCharge', { list: het.join(t('listSep')) }));
      parts.push(m0.note);
    } else if (ring) {
      parts.push(t('hkSummary', { n: v.n, q, e: rs.electrons }));
      if (rs.cls === '4n+2') parts.push(t('hk4n2'));
      else if (rs.cls === '4n') parts.push(t('hk4n', { u: rs.unpaired }));
      else parts.push(t('hkOdd'));
      const d = rs.eRing - rs.eChain;
      parts.push(t(d >= 0 ? 'hkLower' : 'hkHigher', { n: v.n, d: fmt(Math.abs(d)) }));
      if (rs.cls === '4n' && d >= 0) parts.push(t('hkCaveat'));
    } else {
      parts.push(t('hkSummaryChain', { n: v.n, q, e: cs.electrons }));
      parts.push(t('hkDeloc', { d: fmt(cs.ePi - cs.eLoc) }));
      if (cs.homo >= 0 && cs.lumo >= 0)
        parts.push(t('hkGap', { h: cs.homo + 1, l: cs.lumo + 1, g: fmt(cs.mos[cs.homo].x - cs.mos[cs.lumo].x) }));
      const ends = [cs.charges[0], cs.charges[v.n - 1]];
      if (v.n % 2 && Math.abs(ends[0]) > 0.005) parts.push(t('hkEnds', { c: signed(ends[0]) }));
    }
    const m = cur.mos[v.mo - 1];
    if (!molMode) {
      const k = ring ? ringNodalPlanes(m).length : chainNodes(m, v.n).length;
      parts.push(t('hkMoLine', { i: v.mo, e: energyLabel(m.x), k, occ: m.occ }));
    } else parts.push(t('hkMoLineMol', { i: v.mo, e: energyLabel(m.x), occ: m.occ }));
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
      const M = molMode ? heteroMatrix(spec().ring) : polyeneMatrix(v.n, !ring);
      const m = cur.mos[v.mo - 1];
      return {
        mode: data.mode,
        mol: v.mol,
        homoX: molMode && hs ? hs.mos[hs.homo].x : 0,
        lumoX: molMode && hs && hs.lumo >= 0 ? hs.mos[hs.lumo].x : 0,
        n: v.n,
        q: v.q,
        electrons: cur.electrons,
        ePi: cur.ePi,
        unpaired: cur.unpaired,
        cls: molMode && hs ? hs.cls : ring ? rs.cls : '',
        eRing: ring ? rs.eRing : 0,
        eChain: ring ? rs.eChain : 0,
        eLoc: ring ? 0 : cs.eLoc,
        gap: !ring && cs.homo >= 0 && cs.lumo >= 0 ? cs.mos[cs.homo].x - cs.mos[cs.lumo].x : 0,
        charges: cur.charges,
        bondOrders: cur.bondOrders,
        moX: m.x,
        nodalPlanes: molMode ? 0 : ring ? ringNodalPlanes(m).length : chainNodes(m, v.n).length,
        residual: Math.max(...cur.mos.map((o) => residual(M, o))),
      };
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
