// Visualization type "ms-fragmentation" (2D canvas): an EI mass spectrum as a bar chart. m/z of every fragment is
// computed from its formula; isotope clusters are computed from natural abundances; the relative intensities of
// the fragments are illustrative (item data). The selected peak shows its formula, neutral loss and how it forms.
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import { checkMsData, isotopePattern, monoMass, nominalMass, parseFormula, type MsData } from '../ms.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const INK = '#17202a';
const MUTED = '#5a6673';
const RED = '#c8372d';

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const sub = (f: string) => f.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]);

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as MsData;
  const problems = checkMsData(data);
  if (problems.length) throw new Error(problems.join('; '));
  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  let v = { mol: data.molecules[0].id, pick: 1, iso: true };
  const mol = () => data.molecules.find((m) => m.id === v.mol) ?? data.molecules[0];
  const constrain = (p: ParamValues): ParamValues => {
    const m = data.molecules.find((x) => x.id === p.mol) ?? data.molecules[0];
    return { mol: m.id, pick: Math.min(m.fragments.length, Math.max(1, Math.round(num(p.pick, 1)))), iso: p.iso !== false };
  };
  const params = (p: ParamValues): ParamSpec[] => [
    { id: 'mol', label: t('m3Mol'), type: 'select', options: data.molecules.map((m) => ({ value: m.id, label: m.name })) },
    { id: 'pick', label: t('msPick'), type: 'int', min: 1, max: (data.molecules.find((m) => m.id === constrain(p).mol) ?? data.molecules[0]).fragments.length, step: 1 },
    { id: 'iso', label: t('msIso'), type: 'toggle' },
  ];
  /** all bars: (m/z, intensity, fragment index) */
  const bars = () =>
    mol().fragments.flatMap((f, i) => {
      const fm = parseFormula(f.ion);
      const m0 = nominalMass(fm);
      if (!v.iso) return [{ mz: m0, I: f.rel, i }];
      const pat = isotopePattern(fm);
      return pat.map((x, k) => ({ mz: m0 + k, I: (f.rel * x) / pat[0], i })).filter((b) => b.I > 0.3);
    });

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
    const bs = bars();
    const maxMz = Math.max(...bs.map((b) => b.mz)) + 10;
    const imax = Math.max(100, ...bs.map((b) => b.I));
    const x0 = 60;
    const x1 = W - 30;
    const y0 = 120;
    const y1 = H - 100;
    const X = (mz: number) => x0 + (mz / maxMz) * (x1 - x0);
    const Y = (I: number) => y1 - (I / imax) * (y1 - y0);
    ctx.strokeStyle = '#d4dbe3';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0, y1);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    for (const b of bs) {
      ctx.strokeStyle = b.i + 1 === v.pick ? RED : INK;
      ctx.lineWidth = b.i + 1 === v.pick ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(X(b.mz), y1);
      ctx.lineTo(X(b.mz), Y(b.I));
      ctx.stroke();
    }
    const labelled = new Set<number>();
    mol().fragments.forEach((f, i) => {
      const m0 = nominalMass(parseFormula(f.ion));
      if (labelled.has(m0)) return;
      labelled.add(m0);
      ctx.fillStyle = i + 1 === v.pick ? RED : MUTED;
      ctx.fillText(String(m0), X(m0), Y(f.rel) - 12);
    });
    ctx.fillStyle = MUTED;
    for (let m = 0; m <= maxMz; m += maxMz > 150 ? 20 : 10) ctx.fillText(String(m), X(m), y1 + 16);
    ctx.fillText('m/z', (x0 + x1) / 2, y1 + 36);
    ctx.save();
    ctx.translate(x0 - 36, (y0 + y1) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(t('msRel'), 0, 0);
    ctx.restore();
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  return {
    params,
    constrain,
    set: async (p: ParamValues) => {
      v = constrain(p) as typeof v;
      draw();
      const M = parseFormula(mol().formula);
      side.innerHTML = `<table class="ktab"><thead><tr><th>m/z</th><th>${esc(t('msIon'))}</th><th>${esc(t('msLoss'))}</th></tr></thead><tbody>${mol()
        .fragments.map((f, i) => `<tr${i + 1 === v.pick ? ' class="cur"' : ''}><td>${nominalMass(parseFormula(f.ion))}</td><td>${esc(sub(f.ion))}⁺${f.loss ? '' : '•'}</td><td>${f.loss ? esc(sub(f.loss)) : '—'}</td></tr>`)
        .join('')}</tbody></table><p class="kfig">${esc(t('msMono', { f: sub(mol().formula), m: monoMass(M).toFixed(4) }))}</p>`;
      cv.setAttribute('aria-label', t('msAria', { name: mol().name }));
    },
    conclusion: () => {
      const f = mol().fragments[v.pick - 1];
      const fm = parseFormula(f.ion);
      const pat = isotopePattern(fm);
      const parts = [t('msLine', { mz: nominalMass(fm), ion: sub(f.ion), loss: f.loss ? sub(f.loss) : t('msNone') }), f.process];
      const r2 = (pat[2] ?? 0) / pat[0];
      if (r2 > 0.2) parts.push(t('msM2', { r: r2.toFixed(2) }));
      else if ((pat[1] ?? 0) / pat[0] > 0.02) parts.push(t('msM1', { r: (((pat[1] ?? 0) / pat[0]) * 100).toFixed(1), c: fm.C ?? 0 }));
      return parts.join(' ');
    },
    hint: () => '',
    legend: () => `<div>${t('msLegend')}</div>`,
    canvas: () => cv,
    debug: () => {
      const f = mol().fragments[v.pick - 1];
      const fm = parseFormula(f.ion);
      const pat = isotopePattern(fm);
      return { mol: v.mol, mz: nominalMass(fm), m1: (pat[1] ?? 0) / pat[0], m2: (pat[2] ?? 0) / pat[0], bars: bars().length };
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
