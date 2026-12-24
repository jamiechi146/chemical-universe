// Visualization type "pka-ladder": a vertical pKa scale (logarithmic in Ka) with the acids of one structural
// factor highlighted, and the selected acid's conjugate base drawn by OpenChemLib. pKa values are literature
// data from the item's data file; only the Ka ratios are computed.
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import { loadOCL } from '../../chem/structure.ts';
import { checkPkaData, kaRatio, type PkaData } from '../pka.ts';
import type { LevelingData } from '../leveling.ts';
import type { RulesData } from '../oxoacid.ts';
import { levelingView } from './leveling-view.ts';
import { rulesView } from './oxoacid-view.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const INK = '#17202a';
const MUTED = '#5a6673';
const FAINT = '#c3ccd5';
const ACCENT = '#155e7a';
const RED = '#c8372d';

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const pkaText = (p: number, approx?: boolean) => `${approx ? '≈' : ''}${p.toFixed(Math.abs(p) >= 20 || Number.isInteger(p) ? 0 : 2)}`;
/** "10^3.2" style ratio text */
const ratioText = (r: number) => (r >= 1000 || r <= 1e-3 ? `10^${Math.log10(r).toFixed(1)}` : r >= 10 || r <= 0.1 ? r.toPrecision(2) : r.toFixed(2));

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  // inorganic items: separate views on the same pKa scale
  const mode = (item.data as { mode?: string } | undefined)?.mode;
  if (mode === 'leveling') return levelingView(host, side, item.data as LevelingData);
  if (mode === 'rules') return rulesView(host, side, item.data as RulesData);
  const data = item.data as PkaData;
  const problems = checkPkaData(data);
  if (problems.length) throw new Error(problems.join('; '));
  const acid = (id: string) => data.acids.find((a) => a.id === id)!;

  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;

  let v = { factor: data.factors[0].id, pick: 1, base: true };
  let img: HTMLImageElement | null = null;
  let imgKey = '';
  const factor = () => data.factors.find((f) => f.id === v.factor) ?? data.factors[0];

  const constrain = (p: ParamValues): ParamValues => {
    const f = data.factors.find((x) => x.id === p.factor) ?? data.factors[0];
    return { factor: f.id, pick: Math.min(f.members.length, Math.max(1, Math.round(num(p.pick, 1)))), base: p.base !== false };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p);
    const f = data.factors.find((x) => x.id === c.factor)!;
    return [
      { id: 'factor', label: t('pkFactor'), type: 'select', options: data.factors.map((x) => ({ value: x.id, label: x.label })) },
      { id: 'pick', label: t('pkPick'), type: 'int', min: 1, max: f.members.length, step: 1 },
      { id: 'base', label: t('pkBase'), type: 'toggle' },
    ];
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
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    const f = factor();
    const sel = acid(f.members[v.pick - 1]);
    const top = 84;
    const bottom = H - 80;
    // the scale spans the factor's acids with a margin (so that small differences stay visible)
    const ps = f.members.map((m) => acid(m).pKa);
    const lo = Math.floor(Math.min(...ps) - 1.5);
    const hi = Math.ceil(Math.max(...ps) + 1.5);
    const Y = (p: number) => top + ((p - lo) / (hi - lo)) * (bottom - top); // strong acids at the top
    const ax = Math.max(90, W * 0.12);
    ctx.strokeStyle = MUTED;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ax, top);
    ctx.lineTo(ax, bottom);
    ctx.stroke();
    const step = hi - lo > 30 ? 10 : hi - lo > 12 ? 2 : 1;
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'right';
    for (let p = Math.ceil(lo / step) * step; p <= hi; p += step) {
      ctx.fillStyle = MUTED;
      ctx.fillText(String(p), ax - 10, Y(p));
      ctx.strokeStyle = FAINT;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ax - 5, Y(p));
      ctx.lineTo(ax, Y(p));
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(ax - 52, (top + bottom) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.fillText(t('pkAxis'), 0, 0);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.fillStyle = MUTED;
    ctx.fillText(t('pkStronger'), ax + 8, top - 18);
    ctx.fillText(t('pkWeaker'), ax + 8, bottom + 18);
    // acids of the factor: labels, avoiding overlaps by pushing them apart
    const labels = f.members.map((m) => ({ a: acid(m), y: Y(acid(m).pKa) })).sort((p, q) => p.y - q.y);
    for (let i = 1; i < labels.length; i++) if (labels[i].y - labels[i - 1].y < 22) labels[i].y = labels[i - 1].y + 22;
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    for (const l of labels) {
      const on = l.a.id === sel.id;
      const yTrue = Y(l.a.pKa);
      ctx.fillStyle = on ? RED : ACCENT;
      ctx.beginPath();
      ctx.arc(ax, yTrue, on ? 6 : 4.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = FAINT;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ax + 6, yTrue);
      ctx.lineTo(ax + 30, l.y);
      ctx.stroke();
      ctx.fillStyle = on ? INK : MUTED;
      ctx.font = `${on ? 'bold ' : ''}13px "Segoe UI", system-ui, sans-serif`;
      ctx.fillText(`${l.a.name}  pKa ${pkaText(l.a.pKa, l.a.approx)}${l.a.tbd ? `（${t('pkTbd')}）` : ''}`, ax + 34, l.y);
    }
    // conjugate base of the selected acid
    if (v.base && img && W >= 620) {
      const bw = Math.min(300, W * 0.32);
      const bh = (bw * img.height) / Math.max(1, img.width);
      const bx = W - bw - 28;
      const by = (top + bottom) / 2 - bh / 2;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 10, by - 34, bw + 20, bh + 44);
      ctx.strokeStyle = '#d4dbe3';
      ctx.strokeRect(bx - 10, by - 34, bw + 20, bh + 44);
      ctx.drawImage(img, bx, by, bw, bh);
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.font = '13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(t('pkBaseTitle'), bx + bw / 2, by - 18);
    }
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  /** conjugate-base depiction (OpenChemLib SVG rasterized for the canvas) */
  const loadBase = async (smiles: string) => {
    if (imgKey === smiles) return;
    imgKey = smiles;
    const OCL = await loadOCL();
    const mol = OCL.Molecule.fromSmiles(smiles);
    mol.inventCoordinates();
    const svg = mol.toSVG(300, 200, undefined, { autoCrop: true, autoCropMargin: 14, suppressChiralText: true });
    const im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await im.decode().catch(() => undefined);
    if (imgKey === smiles) img = im;
  };

  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    const f = factor();
    const sel = acid(f.members[v.pick - 1]);
    if (v.base) await loadBase(sel.base);
    draw();
    const ref = acid(f.members[0]);
    side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(t('pkColAcid'))}</th><th>pKa</th><th>${esc(t('pkColRatio', { ref: ref.name }))}</th></tr></thead><tbody>${f.members
      .map((m) => {
        const a = acid(m);
        return `<tr${a.id === sel.id ? ' class="cur"' : ''}><td>${esc(a.name)}${a.tbd ? ` <span class="tbd">${esc(t('pkTbd'))}</span>` : ''}</td><td>${esc(pkaText(a.pKa, a.approx))}</td><td>${esc(ratioText(kaRatio(a.pKa, ref.pKa)))}</td></tr>`;
      })
      .join('')}</tbody></table><p class="kfig">${esc(t('pkSolvent'))}</p>`;
    cv.setAttribute('aria-label', t('pkAria', { f: f.label }));
  };

  const conclusion = () => {
    const f = factor();
    const sel = acid(f.members[v.pick - 1]);
    const ref = acid(f.members[0]);
    const parts = [t('pkSummary', { name: sel.name, p: pkaText(sel.pKa, sel.approx) })];
    if (sel.id !== ref.id) {
      const r = kaRatio(sel.pKa, ref.pKa);
      parts.push(t(r >= 1 ? 'pkStrongerThan' : 'pkWeakerThan', { ref: ref.name, r: ratioText(r >= 1 ? r : 1 / r) }));
    }
    parts.push(f.why);
    return parts.join(' ');
  };

  return {
    params,
    constrain,
    set,
    conclusion,
    hint: () => '',
    legend: () => `<div><span class="sw" style="background:${RED}"></span>${t('pkLegendSel')}</div><div>${t('pkLegendScale')}</div>`,
    canvas: () => cv,
    debug: () => {
      const f = factor();
      const sel = acid(f.members[v.pick - 1]);
      return { factor: f.id, acid: sel.id, pKa: sel.pKa, ratio: kaRatio(sel.pKa, acid(f.members[0]).pKa), image: !!img };
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
