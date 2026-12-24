// Visualization type "nmr-spectrum" (2D canvas):
//   mode "H": simulated ¹H spectrum (first-order multiplets or the exact AB quartet, Lorentzian lines) with
//     integral curve; the spectrometer frequency changes the spacing of multiplets in ppm (J is fixed in Hz);
//   mode "C": broadband-decoupled ¹³C spectrum and DEPT-90 / DEPT-135 edited spectra;
//   mode "exchange": line shapes under chemical exchange, drawn by exchange-nmr.ts.
// Shifts and coupling constants are literature data (item data file); the shapes are computed (src/knowledge/nmr.ts).
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import { isExchange } from '../exchange.ts';
import { mountExchange } from './exchange-nmr.ts';
import { checkNmrData, deptSign, hLines, multiplet, spectrum, type CMolecule, type HMolecule, type NmrData } from '../nmr.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const INK = '#17202a';
const MUTED = '#5a6673';
const ACCENT = '#155e7a';
const RED = '#c8372d';
const MULT = ['s', 'd', 't', 'q', 'quint', 'sext', 'sept'];

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  if (isExchange(item.data)) return mountExchange(host, side, item);
  const data = item.data as NmrData;
  const problems = checkNmrData(data);
  if (problems.length) throw new Error(problems.join('; '));
  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  const mols = data.molecules as (HMolecule | CMolecule)[];
  const isH = data.mode === 'H';
  let v = { mol: mols[0].id, mhz: 400, w: 1, pick: 1, integ: true, dept: 'bb' };
  const mol = () => mols.find((m) => m.id === v.mol) ?? mols[0];
  const nSignals = (m: HMolecule | CMolecule) => (isH ? ((m as HMolecule).ab ? 2 : (m as HMolecule).groups.length) : (m as CMolecule).carbons.length);

  const constrain = (p: ParamValues): ParamValues => {
    const m = mols.find((x) => x.id === p.mol) ?? mols[0];
    return {
      mol: m.id,
      mhz: Math.min(800, Math.max(60, num(p.mhz, 400))),
      w: Math.min(3, Math.max(0.3, num(p.w, 1))),
      pick: Math.min(nSignals(m), Math.max(1, Math.round(num(p.pick, 1)))),
      integ: p.integ !== false,
      dept: ['bb', 'dept90', 'dept135'].includes(p.dept as string) ? p.dept : 'bb',
    };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p);
    const molSel: ParamSpec = { id: 'mol', label: t('m3Mol'), type: 'select', options: mols.map((m) => ({ value: m.id, label: m.name })) };
    const pick: ParamSpec = { id: 'pick', label: t('nmPick'), type: 'int', min: 1, max: nSignals(mols.find((m) => m.id === c.mol) ?? mols[0]), step: 1 };
    if (isH)
      return [
        molSel,
        { id: 'mhz', label: t('nmField'), type: 'range', min: 60, max: 800, step: 20 },
        { id: 'w', label: t('nmWidth'), type: 'range', min: 0.3, max: 3, step: 0.1 },
        pick,
        { id: 'integ', label: t('nmInteg'), type: 'toggle' },
      ];
    return [molSel, { id: 'dept', label: t('nmDept'), type: 'select', options: ['bb', 'dept90', 'dept135'].map((x) => ({ value: x, label: t(`nm_${x}` as 'nm_bb') })) }, pick];
  };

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
    ctx.textAlign = 'center';
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    const x0 = 40;
    const x1 = W - 40;
    const top = 110;
    const base = H - 110;
    if (isH) {
      const m = mol() as HMolecule;
      const lines = hLines(m, v.mhz);
      const ppms = lines.map((l) => l.ppm);
      const span = Math.max(0.6, Math.max(...ppms) - Math.min(...ppms) + 0.8);
      const hi = m.ab ? Math.max(...ppms) + 0.25 : Math.min(12, Math.ceil((Math.max(...ppms) + 0.5) * 2) / 2);
      const lo = m.ab ? Math.min(...ppms) - 0.25 : Math.max(-0.2, hi - Math.max(span, 4.5));
      // ppm axis runs right to left
      const X = (ppm: number) => x1 - ((ppm - lo) / (hi - lo)) * (x1 - x0);
      const sp = spectrum(lines, v.mhz, v.w, lo, hi, 3000);
      const ymax = Math.max(...sp.ys) * 1.1;
      const Y = (y: number) => base - (y / ymax) * (base - top);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      sp.xs.forEach((x, i) => (i ? ctx.lineTo(X(x), Y(sp.ys[i])) : ctx.moveTo(X(x), Y(sp.ys[i]))));
      ctx.stroke();
      // selected group highlighted
      const gid = m.ab ? (v.pick === 1 ? 'A' : 'B') : m.groups[v.pick - 1].id;
      const sel = lines.filter((l) => l.group === gid);
      ctx.fillStyle = RED;
      for (const l of sel) {
        ctx.beginPath();
        ctx.arc(X(l.ppm), base + 8, 3, 0, 2 * Math.PI);
        ctx.fill();
      }
      // integral curve
      if (v.integ) {
        ctx.strokeStyle = ACCENT;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        let acc = 0;
        const total = lines.reduce((s, l) => s + l.I, 0);
        const order = [...sp.xs.keys()].reverse(); // integrate from high to low ppm (left to right)
        order.forEach((i, k) => {
          acc += sp.ys[i] * ((hi - lo) / (sp.xs.length - 1));
          const y = base - 20 - (acc / total) * (base - top) * 0.55;
          if (k) ctx.lineTo(X(sp.xs[i]), y);
          else ctx.moveTo(X(sp.xs[i]), y);
        });
        ctx.stroke();
      }
      // labels over the groups
      ctx.fillStyle = INK;
      if (!m.ab)
        for (const g of m.groups) {
          const nn = g.couplings.reduce((s, c) => s + c.n, 0);
          ctx.fillText(`${g.label} ${g.n}H ${MULT[nn] ?? 'm'}`, X(g.delta), top - 26);
        }
      // axis
      ctx.strokeStyle = MUTED;
      ctx.beginPath();
      ctx.moveTo(x0, base);
      ctx.lineTo(x1, base);
      ctx.stroke();
      ctx.fillStyle = MUTED;
      const step = hi - lo > 3 ? 1 : hi - lo > 1 ? 0.2 : 0.05;
      for (let p = Math.ceil(lo / step) * step; p <= hi + 1e-9; p += step) ctx.fillText(p.toFixed(step < 0.1 ? 2 : step < 1 ? 1 : 0), X(p), base + 22);
      ctx.fillText(t('nmAxis', { mhz: v.mhz.toFixed(0) }), (x0 + x1) / 2, base + 44);
    } else {
      const m = mol() as CMolecule;
      const hi = 220;
      const lo = 0;
      const X = (ppm: number) => x1 - ((ppm - lo) / (hi - lo)) * (x1 - x0);
      const mid = (top + base) / 2 + 40;
      const hgt = (base - top) * 0.55;
      ctx.strokeStyle = MUTED;
      ctx.beginPath();
      ctx.moveTo(x0, mid);
      ctx.lineTo(x1, mid);
      ctx.stroke();
      m.carbons.forEach((c, i) => {
        const sgn = deptSign(c.nH, v.dept as 'bb');
        // in the decoupled spectrum quaternary carbons are weaker (no NOE, slow relaxation; illustrative heights)
        const h = (v.dept === 'bb' ? (c.nH === 0 ? 0.45 : 1) * Math.min(2, c.n ?? 1) ** 0.5 : 1) * hgt * sgn;
        if (!sgn) {
          ctx.fillStyle = '#c3ccd5';
          ctx.fillText('×', X(c.delta), mid - 10);
          return;
        }
        ctx.strokeStyle = i + 1 === v.pick ? RED : INK;
        ctx.lineWidth = i + 1 === v.pick ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(X(c.delta), mid);
        ctx.lineTo(X(c.delta), mid - h);
        ctx.stroke();
        ctx.fillStyle = i + 1 === v.pick ? RED : MUTED;
        ctx.fillText(c.label, X(c.delta), mid - h + (sgn > 0 ? -12 : 12));
      });
      ctx.fillStyle = MUTED;
      for (let p = 0; p <= 220; p += 20) ctx.fillText(String(p), X(p), base + 22);
      ctx.fillText(t('nmAxisC'), (x0 + x1) / 2, base + 44);
    }
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  const sideHtml = () => {
    if (isH) {
      const m = mol() as HMolecule;
      if (m.ab) {
        side.innerHTML = `<p class="kfig">${esc(t('nmAbInfo', { dv: ((m.ab.deltaA - m.ab.deltaB) * v.mhz).toFixed(1), J: m.ab.J.toFixed(1), r: (((m.ab.deltaA - m.ab.deltaB) * v.mhz) / m.ab.J).toFixed(1) }))}</p>`;
        return;
      }
      side.innerHTML = `<table class="ktab"><thead><tr><th></th><th>δ</th><th>${esc(t('nmColN'))}</th><th>${esc(t('nmColMult'))}</th><th>J / Hz</th></tr></thead><tbody>${m.groups
        .map((g, i) => {
          const nn = g.couplings.reduce((s, c) => s + c.n, 0);
          return `<tr${i + 1 === v.pick ? ' class="cur"' : ''}><td>${esc(g.label)}</td><td>${g.delta.toFixed(2)}</td><td>${g.n}H</td><td>${MULT[nn] ?? 'm'}（${nn + 1}）</td><td>${g.couplings.map((c) => c.J.toFixed(1)).join(', ') || '—'}</td></tr>`;
        })
        .join('')}</tbody></table>${m.tbd ? `<p class="kfig">${esc(t('nmTypical'))}</p>` : ''}`;
    } else {
      const m = mol() as CMolecule;
      side.innerHTML = `<table class="ktab"><thead><tr><th></th><th>δ</th><th>${esc(t('nmColType'))}</th><th>DEPT-135</th></tr></thead><tbody>${m.carbons
        .map((c, i) => `<tr${i + 1 === v.pick ? ' class="cur"' : ''}><td>${esc(c.label)}</td><td>${c.delta.toFixed(1)}</td><td>${['C', 'CH', 'CH₂', 'CH₃'][c.nH]}</td><td>${['—', '+', '−', '+'][c.nH]}</td></tr>`)
        .join('')}</tbody></table>${m.tbd ? `<p class="kfig">${esc(t('nmTypical'))}</p>` : ''}`;
    }
  };

  return {
    params,
    constrain,
    set: async (p: ParamValues) => {
      v = constrain(p) as typeof v;
      draw();
      sideHtml();
      cv.setAttribute('aria-label', t('nmAria', { name: mol().name }));
    },
    conclusion: () => {
      if (isH) {
        const m = mol() as HMolecule;
        if (m.ab) {
          const r = ((m.ab.deltaA - m.ab.deltaB) * v.mhz) / m.ab.J;
          return [t('nmAbLine', { mhz: v.mhz.toFixed(0), r: r.toFixed(1) }), t(r < 5 ? 'nmAbStrong' : 'nmAbWeak')].join(' ');
        }
        const g = m.groups[v.pick - 1];
        const nn = g.couplings.reduce((s, c) => s + c.n, 0);
        const lines = multiplet(g, v.mhz);
        return [
          t('nmGroupLine', { name: m.name, g: g.label, d: g.delta.toFixed(2), n: g.n, mult: MULT[nn] ?? 'm', k: lines.length, nn }),
          t('nmRule'),
          t('nmField2', { mhz: v.mhz.toFixed(0) }),
        ].join(' ');
      }
      const m = mol() as CMolecule;
      const c = m.carbons[v.pick - 1];
      return [t('nmCLine', { name: m.name, c: c.label, d: c.delta.toFixed(1), type: ['C', 'CH', 'CH₂', 'CH₃'][c.nH] }), t(`nmDeptWhy_${v.dept}` as 'nmDeptWhy_bb')].join(' ');
    },
    hint: () => '',
    legend: () => `<div>${t(isH ? 'nmLegendH' : 'nmLegendC')}</div>`,
    canvas: () => cv,
    debug: () => {
      if (isH) {
        const m = mol() as HMolecule;
        const lines = hLines(m, v.mhz);
        return { mol: v.mol, mhz: v.mhz, lines: lines.length, total: lines.reduce((s, l) => s + l.I, 0) };
      }
      const m = mol() as CMolecule;
      return { mol: v.mol, dept: v.dept, shown: m.carbons.filter((c) => deptSign(c.nH, v.dept as 'bb') !== 0).length, negative: m.carbons.filter((c) => deptSign(c.nH, v.dept as 'bb') < 0).length };
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
