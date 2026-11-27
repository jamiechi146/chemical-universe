// "huckel" visualization, mode "wh": electrocyclic ring closure of a linear polyene (Woodward–Hoffmann in
// frontier-orbital form). Left: the polyene with the p orbitals of the frontier orbital (lobe size ∝ |c|, colour =
// phase); the terminal p orbitals turn by 90° × progress, conrotatory or disrotatory (schematic side view), and at
// the end the lobes that meet are shown as bonding (allowed) or antibonding (forbidden). Right: Hückel levels with
// their electrons (ground or first excited state) and the symmetry labels under σ and C₂.
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import { electrocyclic, terminalOverlap, type HuckelData } from '../huckel.ts';
import type { ParamSpec, ParamValues, VizInstance } from '../types.ts';

const PH_A = '#2f6fde';
const PH_B = '#e0812a';
const INK = '#17202a';
const MUTED = '#5a6673';
const ACCENT = '#155e7a';
const GOOD = '#2e8b57';
const RED = '#c8372d';

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

export function mountWh(host: HTMLElement, side: HTMLElement, data: HuckelData): VizInstance {
  const sizes = [4, 6, 8].filter((n) => n >= data.nMin && n <= data.nMax);
  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  let v = { n: sizes[0], light: 'thermal', mode: 'con', p: 0 };
  const res = () => electrocyclic(v.n, v.light === 'photo');

  const constrain = (p: ParamValues): ParamValues => ({
    n: sizes.includes(Number(p.n)) ? Number(p.n) : sizes[0],
    light: p.light === 'photo' ? 'photo' : 'thermal',
    mode: p.mode === 'dis' ? 'dis' : 'con',
    p: Math.min(1, Math.max(0, num(p.p, 0))),
  });
  const params = (): ParamSpec[] => [
    { id: 'n', label: t('whSystem'), type: 'select', options: sizes.map((n) => ({ value: String(n), label: t(`whN${n}` as 'whN4') })) },
    { id: 'light', label: t('whCond'), type: 'select', options: [{ value: 'thermal', label: t('whThermal') }, { value: 'photo', label: t('whPhoto') }] },
    { id: 'mode', label: t('whMode'), type: 'select', options: [{ value: 'con', label: t('whCon') }, { value: 'dis', label: t('whDis') }] },
    { id: 'p', label: t('whProgress'), type: 'range', min: 0, max: 1, step: 0.05 },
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
    ctx.textAlign = 'center';
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    const r = res();
    const f = r.mos[r.used];
    const narrow = W < 640;
    const top = 100;
    const bottom = H - 84;
    // polyene: atoms on a horizontal line (schematic side view), p orbitals as vertical dumbbells
    const leftW = narrow ? W : W * 0.56;
    const cy = narrow ? top + (bottom - top) * 0.3 : (top + bottom) / 2;
    const gap = Math.min(70, (leftW - 120) / (v.n - 1));
    const x0 = leftW / 2 - (gap * (v.n - 1)) / 2;
    const cmax = Math.max(...f.c.map(Math.abs));
    const lobe = (x: number, y: number, ang: number, c: number) => {
      // ang: rotation of the dumbbell (0 = upper lobe up); the upper lobe carries the sign of c
      const L = 16 + 26 * (Math.abs(c) / cmax);
      for (const [dir, sgn] of [[-1, 1], [1, -1]] as const) {
        const ux = Math.sin(ang) * -dir;
        const uy = Math.cos(ang) * dir;
        ctx.fillStyle = sgn * c >= 0 ? PH_A : PH_B;
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.ellipse(x + ux * L * 0.55, y + uy * L * 0.55, L * 0.32, L * 0.55, ang, 0, 2 * Math.PI);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    };
    ctx.strokeStyle = '#b9c3cd';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0, cy);
    ctx.lineTo(x0 + gap * (v.n - 1), cy);
    ctx.stroke();
    const rot = (Math.PI / 2) * v.p;
    for (let j = 0; j < v.n; j++) {
      const x = x0 + j * gap;
      let ang = 0;
      if (j === 0) ang = rot; // left terminus turns clockwise
      if (j === v.n - 1) ang = v.mode === 'con' ? rot : -rot;
      lobe(x, cy, ang, f.c[j]);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(x, cy, 3, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = MUTED;
      ctx.fillText(`C${j + 1}`, x, cy + 62);
    }
    // outcome at the end of the motion
    const ok = terminalOverlap(r.c1, r.cn, v.mode as 'con' | 'dis');
    if (v.p >= 0.999) {
      ctx.strokeStyle = ok ? GOOD : RED;
      ctx.lineWidth = 3;
      ctx.setLineDash(ok ? [] : [6, 5]);
      ctx.beginPath();
      ctx.moveTo(x0 + 22, cy - 2);
      ctx.quadraticCurveTo(x0 + (gap * (v.n - 1)) / 2, cy - 90, x0 + gap * (v.n - 1) - 22, cy - 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = ok ? GOOD : RED;
      ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(t(ok ? 'whBonding' : 'whAntibonding'), leftW / 2, cy - 108);
    }
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = INK;
    ctx.fillText(t('whOrbital', { k: r.used + 1, which: t(v.light === 'photo' ? 'whSomo' : 'whHomo') }), leftW / 2, cy + 92);

    // levels with electrons and symmetry labels
    const lx = narrow ? W / 2 : W * 0.78;
    const ly0 = narrow ? top + (bottom - top) * 0.6 : top + 10;
    const ly1 = bottom - 10;
    const Y = (x: number) => (ly0 + ly1) / 2 + (x / 2.2) * ((ly1 - ly0) / 2);
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    r.mos.forEach((m, i) => {
      const y = Y(m.x);
      ctx.strokeStyle = i === r.used ? ACCENT : INK;
      ctx.lineWidth = i === r.used ? 3.4 : 2;
      ctx.beginPath();
      ctx.moveTo(lx - 22, y);
      ctx.lineTo(lx + 22, y);
      ctx.stroke();
      const arrow = (ax: number, up: boolean) => {
        ctx.strokeStyle = RED;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(ax, y + (up ? 7 : -7));
        ctx.lineTo(ax, y + (up ? -9 : 9));
        ctx.stroke();
      };
      if (m.occ >= 1) arrow(lx - (m.occ === 2 ? 5 : 0), true);
      if (m.occ === 2) arrow(lx + 5, false);
      ctx.fillStyle = MUTED;
      ctx.textAlign = 'left';
      ctx.fillText(`ψ${i + 1}  σ:${r.sym[i].sigma}  C₂:${r.sym[i].c2}`, lx + 30, y);
      ctx.textAlign = 'center';
    });
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  return {
    params,
    constrain,
    set: async (p: ParamValues) => {
      v = constrain(p) as typeof v;
      draw();
      const rows = [4, 6, 8]
        .filter((n) => sizes.includes(n))
        .map((n) => `<tr${n === v.n ? ' class="cur"' : ''}><td>${n}π（${n % 4 === 0 ? '4n' : '4n+2'}）</td><td>${esc(t(electrocyclic(n, false).allowed === 'con' ? 'whCon' : 'whDis'))}</td><td>${esc(t(electrocyclic(n, true).allowed === 'con' ? 'whCon' : 'whDis'))}</td></tr>`)
        .join('');
      side.innerHTML = `<table class="ktab"><thead><tr><th></th><th>${esc(t('whThermal'))}</th><th>${esc(t('whPhoto'))}</th></tr></thead><tbody>${rows}</tbody></table><p class="kfig">${esc(t('whTableNote'))}</p>`;
      cv.setAttribute('aria-label', t('whAria', { n: v.n }));
    },
    conclusion: () => {
      const r = res();
      const ok = terminalOverlap(r.c1, r.cn, v.mode as 'con' | 'dis');
      return [
        t('whLine', { n: v.n, cond: t(v.light === 'photo' ? 'whPhoto' : 'whThermal'), k: r.used + 1, which: t(v.light === 'photo' ? 'whSomo' : 'whHomo'), rel: t(r.c1 * r.cn < 0 ? 'whOpposite' : 'whSame') }),
        t(ok ? 'whAllowed' : 'whForbidden', { mode: t(v.mode === 'con' ? 'whCon' : 'whDis') }),
        t('whRule'),
      ].join(' ');
    },
    hint: () => '',
    legend: () => `<div><span class="sw" style="background:var(--ph-a)"></span>${t('knPhasePlus')}　<span class="sw" style="background:var(--ph-b)"></span>${t('knPhaseMinus')}</div><div>${t('whLegend')}</div>`,
    canvas: () => cv,
    debug: () => {
      const r = res();
      return { ...v, used: r.used, allowed: r.allowed, bonding: terminalOverlap(r.c1, r.cn, v.mode as 'con' | 'dis') };
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
