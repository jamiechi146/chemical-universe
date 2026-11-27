// Visualization type "electron-count" (2D canvas): the valence electron count of a complex as a stacked bar (metal,
// then each ligand), built up ligand by ligand, by the covalent or the ionic method; the 18-electron line, oxidation
// state and dⁿ. Everything is computed in src/knowledge/ecount.ts from the ligand classes.
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import { checkEcountData, count, type EcountData } from '../ecount.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const INK = '#17202a';
const MUTED = '#5a6673';
const COLORS = ['#2f6fde', '#e0812a', '#2e8b57', '#8a5a00', '#7b4fd1', '#c8372d'];
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const sup = (n: number) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]);
const roman = (n: number): string => (n === 0 ? '0' : n < 0 ? `−${roman(-n)}` : ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][n] ?? String(n));

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as EcountData;
  const problems = checkEcountData(data);
  if (problems.length) throw new Error(problems.join('; '));
  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  let v = { cx: data.complexes[0].id, method: 'covalent', step: data.complexes[0].ligands.length, drop: false };
  const cx = () => data.complexes.find((c) => c.id === v.cx) ?? data.complexes[0];
  const constrain = (p: ParamValues): ParamValues => {
    const c = data.complexes.find((x) => x.id === p.cx) ?? data.complexes[0];
    return { cx: c.id, method: p.method === 'ionic' ? 'ionic' : 'covalent', step: Math.min(c.ligands.length, Math.max(0, Math.round(num(p.step, c.ligands.length)))), drop: p.drop === true };
  };
  const params = (p: ParamValues): ParamSpec[] => [
    { id: 'cx', label: t('ecComplex'), type: 'select', options: data.complexes.map((c) => ({ value: c.id, label: c.name })) },
    { id: 'method', label: t('ecMethod'), type: 'select', options: [{ value: 'covalent', label: t('ecCovalent') }, { value: 'ionic', label: t('ecIonic') }] },
    { id: 'step', label: t('ecStep'), type: 'int', min: 0, max: (data.complexes.find((c) => c.id === constrain(p).cx) ?? data.complexes[0]).ligands.length, step: 1 },
    { id: 'drop', label: t('ecDrop'), type: 'toggle' },
  ];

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
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    const c = cx();
    const r = count(c, v.step, v.drop);
    const ionic = v.method === 'ionic';
    const segs: { label: string; e: number }[] = [
      { label: ionic ? `${c.metal}(${roman(r.ox)})  d${sup(r.dn)}` : `${c.metal}（${t('ecGroup', { g: c.group })}）`, e: ionic ? r.dn : c.group },
      ...r.ligands.filter((l) => l.count > 0).map((l) => ({ label: `${l.count} × ${l.label}`, e: (ionic ? 2 * l.L + 2 * l.X : 2 * l.L + l.X) * l.count })),
    ];
    if (!ionic && c.charge) segs.push({ label: t('ecCharge', { q: c.charge > 0 ? `+${c.charge}` : String(c.charge) }), e: -c.charge });
    const total = ionic ? r.ionic : r.covalent;
    const x0 = Math.max(160, W * 0.32);
    const bw = Math.min(120, W * 0.16);
    const top = 110;
    const bottom = H - 90;
    const unit = (bottom - top) / 20;
    const Y = (e: number) => bottom - e * unit;
    let acc = 0;
    segs.forEach((s, i) => {
      const y1 = Y(acc);
      const y2 = Y(acc + s.e);
      ctx.fillStyle = s.e < 0 ? '#c3ccd5' : COLORS[i % COLORS.length];
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x0, Math.min(y1, y2), bw, Math.abs(y2 - y1));
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#f7f9fb';
      ctx.strokeRect(x0, Math.min(y1, y2), bw, Math.abs(y2 - y1));
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.fillText(`${s.label}：${s.e > 0 ? '+' : ''}${s.e} e`, x0 + bw + 14, (y1 + y2) / 2);
      acc += s.e;
    });
    // 18-electron line
    ctx.strokeStyle = '#c8372d';
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(x0 - 40, Y(18));
    ctx.lineTo(x0 + bw + 40, Y(18));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#c8372d';
    ctx.textAlign = 'left';
    ctx.fillText('18 e', x0 + bw + 46, Y(18));
    ctx.fillStyle = MUTED;
    for (let e = 0; e <= 20; e += 2) ctx.fillText(String(e), x0 - 8, Y(e));
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(t('ecTotal', { n: total }), x0 + bw / 2, Y(Math.max(total, 0)) - 18);
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  return {
    params,
    constrain,
    set: async (p: ParamValues) => {
      v = constrain(p) as typeof v;
      draw();
      const c = cx();
      const r = count(c);
      side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(t('ecLigand'))}</th><th>${esc(t('ecClass'))}</th><th>${esc(t('ecCovalentShort'))}</th><th>${esc(t('ecIonicShort'))}</th></tr></thead><tbody>${c.ligands
        .map((l) => `<tr><td>${l.count} × ${esc(l.label)}</td><td>${l.L ? `L${l.L > 1 ? l.L : ''}` : ''}${l.X ? `X${l.X > 1 ? l.X : ''}` : ''}</td><td>${(2 * l.L + l.X) * l.count}</td><td>${(2 * l.L + 2 * l.X) * l.count}</td></tr>`)
        .join('')}</tbody></table><p class="kfig">${esc(t('ecSummary', { ox: roman(r.ox), dn: sup(r.dn), n: r.covalent, cn: r.cn }))}</p>`;
      cv.setAttribute('aria-label', t('ecAria', { name: c.name }));
    },
    conclusion: () => {
      const c = cx();
      const full = count(c);
      const r = count(c, v.step, v.drop);
      const parts = [t('ecLine', { name: c.name, ox: roman(full.ox), dn: sup(full.dn), n: full.covalent })];
      parts.push(t(full.covalent === 18 ? 'ec18' : full.covalent === 16 ? 'ec16' : 'ecOther'));
      if (v.drop) parts.push(t('ecDropLine', { n: r.covalent }));
      if (v.step < c.ligands.length) parts.push(t('ecPartial', { n: v.method === 'ionic' ? r.ionic : r.covalent }));
      parts.push(c.note);
      return parts.join(' ');
    },
    hint: () => '',
    legend: () => `<div>${t('ecLegend')}</div>`,
    canvas: () => cv,
    debug: () => {
      const c = cx();
      const r = count(c, v.step, v.drop);
      return { cx: v.cx, method: v.method, step: v.step, drop: v.drop, ox: r.ox, dn: r.dn, covalent: r.covalent, ionic: r.ionic };
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
