// Visualization type "ir-spectrum" (2D canvas):
//   view "modes": a triatomic molecule with the displacement arrows of one normal mode (the atoms move with the
//     phase slider), its observed wavenumber, and whether it is IR active (computed from the dipole change);
//   view "groups": a schematic transmittance spectrum (4000–500 cm⁻¹) built from characteristic band ranges, with a
//     Hooke's-law estimate for the selected band and the shift on replacing H by D.
// Data with mode "carbonyl" are drawn by carbonyl-ir.ts.
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import { isCarbonyl } from '../carbonyl.ts';
import { mountCarbonyl } from './carbonyl-ir.ts';
import { checkIrData, dipoleChange, hooke, irActive, type IrData } from '../ir.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { mountSymmetry } from './ir-symmetry.ts';

const INK = '#17202a';
const MUTED = '#5a6673';
const ACCENT = '#155e7a';
const RED = '#c8372d';
const CPK: Record<string, string> = { H: '#d9dde2', C: '#4b4f55', O: '#ee2a24', N: '#3050f8' };

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  // symmetry species, IR / Raman activity and computed normal modes (inorganic/symmetry/vibrational-symmetry)
  if ((item.data as { mode?: string } | undefined)?.mode === 'symmetry') return mountSymmetry(host, side, item);
  if (isCarbonyl(item.data)) return mountCarbonyl(host, side, item);
  const data = item.data as IrData;
  const problems = checkIrData(data);
  if (problems.length) throw new Error(problems.join('; '));
  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  let v = { view: 'groups', mol: data.molecules[0].id, band: 1, deut: false, mm: data.modes[0].id, mode: 1, phase: 0.6 };
  const gm = () => data.molecules.find((m) => m.id === v.mol) ?? data.molecules[0];
  const mm = () => data.modes.find((m) => m.id === v.mm) ?? data.modes[0];

  const constrain = (p: ParamValues): ParamValues => {
    const g = data.molecules.find((m) => m.id === p.mol) ?? data.molecules[0];
    const m = data.modes.find((x) => x.id === p.mm) ?? data.modes[0];
    return {
      view: p.view === 'modes' ? 'modes' : 'groups',
      mol: g.id,
      band: Math.min(g.bands.length, Math.max(1, Math.round(num(p.band, 1)))),
      deut: p.deut === true,
      mm: m.id,
      mode: Math.min(m.modes.length, Math.max(1, Math.round(num(p.mode, 1)))),
      phase: Math.min(1, Math.max(-1, num(p.phase, 0.6))),
    };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p);
    const view: ParamSpec = { id: 'view', label: t('irView'), type: 'select', options: [{ value: 'groups', label: t('irGroups') }, { value: 'modes', label: t('irModes') }] };
    if (c.view === 'modes')
      return [
        view,
        { id: 'mm', label: t('m3Mol'), type: 'select', options: data.modes.map((m) => ({ value: m.id, label: m.name })) },
        { id: 'mode', label: t('irMode'), type: 'int', min: 1, max: (data.modes.find((m) => m.id === c.mm) ?? data.modes[0]).modes.length, step: 1 },
        { id: 'phase', label: t('irPhase'), type: 'range', min: -1, max: 1, step: 0.05 },
      ];
    return [
      view,
      { id: 'mol', label: t('m3Mol'), type: 'select', options: data.molecules.map((m) => ({ value: m.id, label: m.name })) },
      { id: 'band', label: t('irBand'), type: 'int', min: 1, max: (data.molecules.find((m) => m.id === c.mol) ?? data.molecules[0]).bands.length, step: 1 },
      { id: 'deut', label: t('irDeut'), type: 'toggle' },
    ];
  };

  /** band centre, shifted by the Hooke ratio for X–D if the toggle is on and the band is an X–H stretch */
  const centre = (b: IrData['molecules'][number]['bands'][number]) => {
    const c = (b.from + b.to) / 2;
    if (!v.deut || !b.bond || (b.bond.a !== 'H' && b.bond.b !== 'H')) return c;
    const other = b.bond.a === 'H' ? b.bond.b : b.bond.a;
    return (c * hooke(b.bond.k, other, 'D')) / hooke(b.bond.k, other, 'H');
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
    if (v.view === 'groups') {
      const g = gm();
      const x0 = 50;
      const x1 = W - 30;
      const y0 = 120;
      const y1 = H - 110;
      const X = (nu: number) => x0 + ((4000 - nu) / 3500) * (x1 - x0);
      const Y = (tr: number) => y1 - tr * (y1 - y0);
      const T = (nu: number) => {
        let a = 0;
        for (const b of g.bands) {
          const c = centre(b);
          const w = ((b.to - b.from) / 2) * (b.broad ? 1.1 : 0.55) + 8;
          a += b.strength * Math.exp(-(((nu - c) / w) ** 2));
        }
        return Math.max(0.02, 1 - Math.min(0.95, a));
      };
      ctx.strokeStyle = '#d4dbe3';
      ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= 1400; i++) {
        const nu = 4000 - (3500 * i) / 1400;
        const y = Y(T(nu));
        if (i) ctx.lineTo(X(nu), y);
        else ctx.moveTo(X(nu), y);
      }
      ctx.stroke();
      const b = g.bands[v.band - 1];
      ctx.fillStyle = 'rgba(200,55,45,0.12)';
      ctx.fillRect(X(b.to), y0, X(b.from) - X(b.to), y1 - y0);
      ctx.fillStyle = RED;
      ctx.fillText(b.label, X(centre(b)), y0 - 14);
      ctx.fillStyle = MUTED;
      for (let nu = 4000; nu >= 500; nu -= 500) ctx.fillText(String(nu), X(nu), y1 + 16);
      ctx.fillText(t('irAxis'), (x0 + x1) / 2, y1 + 36);
      ctx.save();
      ctx.translate(x0 - 30, (y0 + y1) / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(t('irTrans'), 0, 0);
      ctx.restore();
    } else {
      const m = mm();
      const md = m.modes[v.mode - 1];
      const cx = W / 2;
      const cy = H / 2;
      const S = Math.min(W, H) * 0.16;
      const amp = 0.6;
      ctx.lineWidth = 6;
      // bonds (all atoms to the first atom for these triatomics: central atom first)
      const pos = m.atoms.map((a, i) => [cx + (a.x + amp * v.phase * md.d[i][0]) * S, cy - (a.y + amp * v.phase * md.d[i][1]) * S] as const);
      ctx.strokeStyle = '#9aa4ae';
      for (let i = 1; i < pos.length; i++) {
        ctx.beginPath();
        ctx.moveTo(...pos[0]);
        ctx.lineTo(...pos[i]);
        ctx.stroke();
      }
      m.atoms.forEach((a, i) => {
        ctx.fillStyle = CPK[a.el] ?? '#999';
        ctx.beginPath();
        ctx.arc(pos[i][0], pos[i][1], a.el === 'H' ? 13 : 19, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = a.el === 'H' ? INK : '#fff';
        ctx.fillText(a.el, pos[i][0], pos[i][1]);
        // displacement arrow (equilibrium position)
        const [dx, dy] = md.d[i];
        if (Math.hypot(dx, dy) > 1e-6) {
          const sx = cx + a.x * S;
          const sy = cy - a.y * S;
          const ex = sx + dx * S * 0.9;
          const ey = sy - dy * S * 0.9;
          ctx.strokeStyle = ACCENT;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          const ang = Math.atan2(ey - sy, ex - sx);
          ctx.fillStyle = ACCENT;
          ctx.beginPath();
          ctx.moveTo(ex, ey);
          ctx.lineTo(ex - 9 * Math.cos(ang - 0.4), ey - 9 * Math.sin(ang - 0.4));
          ctx.lineTo(ex - 9 * Math.cos(ang + 0.4), ey - 9 * Math.sin(ang + 0.4));
          ctx.closePath();
          ctx.fill();
          ctx.lineWidth = 6;
        }
      });
      ctx.font = '14px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = INK;
      ctx.fillText(`${md.label}　ν̃ = ${md.nu} cm⁻¹`, cx, cy + S * 1.6);
      ctx.fillStyle = irActive(m, md) ? '#2e8b57' : RED;
      ctx.fillText(t(irActive(m, md) ? 'irActive' : 'irInactive'), cx, cy + S * 1.6 + 24);
    }
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  const sideHtml = () => {
    if (v.view === 'groups') {
      const g = gm();
      side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(t('irColBand'))}</th><th>cm⁻¹</th></tr></thead><tbody>${g.bands
        .map((b, i) => `<tr${i + 1 === v.band ? ' class="cur"' : ''}><td>${esc(b.label)}</td><td>${b.from}–${b.to}${b.broad ? `（${esc(t('irBroad'))}）` : ''}</td></tr>`)
        .join('')}</tbody></table>`;
    } else {
      const m = mm();
      const count = m.modes.reduce((s, x) => s + (x.deg ?? 1), 0);
      side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(t('irMode'))}</th><th>cm⁻¹</th><th>IR</th></tr></thead><tbody>${m.modes
        .map((x, i) => `<tr${i + 1 === v.mode ? ' class="cur"' : ''}><td>${esc(x.label)}${x.deg ? ` ×${x.deg}` : ''}</td><td>${x.nu}</td><td>${irActive(m, x) ? '✓' : '—'}</td></tr>`)
        .join('')}</tbody></table><p class="kfig">${esc(t('irCount', { n: m.atoms.length, k: count, f: m.linear ? '3N − 5' : '3N − 6' }))}</p>`;
    }
  };

  return {
    params,
    constrain,
    set: async (p: ParamValues) => {
      v = constrain(p) as typeof v;
      draw();
      sideHtml();
      cv.setAttribute('aria-label', t('irAria'));
    },
    conclusion: () => {
      if (v.view === 'modes') {
        const m = mm();
        const md = m.modes[v.mode - 1];
        return [t('irModeLine', { name: m.name, mode: md.label, nu: md.nu }), t(irActive(m, md) ? 'irWhyActive' : 'irWhyInactive'), t('irSelection')].join(' ');
      }
      const g = gm();
      const b = g.bands[v.band - 1];
      const parts = [t('irBandLine', { name: g.name, b: b.label, from: b.from, to: b.to })];
      if (b.bond) {
        const est = hooke(b.bond.k, b.bond.a, b.bond.b);
        parts.push(t('irHooke', { k: b.bond.k, nu: est.toFixed(0) }));
        if (b.bond.a === 'H' || b.bond.b === 'H') {
          const other = b.bond.a === 'H' ? b.bond.b : b.bond.a;
          parts.push(t('irDeutLine', { r: (hooke(b.bond.k, other, 'H') / hooke(b.bond.k, other, 'D')).toFixed(2) }));
        }
      }
      return parts.join(' ');
    },
    hint: () => '',
    legend: () => `<div>${t(v.view === 'modes' ? 'irLegendModes' : 'irLegendGroups')}</div>`,
    canvas: () => cv,
    debug: () => {
      if (v.view === 'modes') {
        const m = mm();
        const md = m.modes[v.mode - 1];
        return { view: v.view, mm: v.mm, mode: md.id, active: irActive(m, md), dmu: dipoleChange(m, md) };
      }
      const b = gm().bands[v.band - 1];
      return { view: v.view, mol: v.mol, band: b.id, centre: centre(b), hooke: b.bond ? hooke(b.bond.k, b.bond.a, b.bond.b) : 0 };
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
