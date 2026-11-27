// Visualization type "conformer-energy" (2D canvas):
//   mode "torsion": Newman projection at the dihedral φ, linked to the torsional energy curve V(φ) (a cosine
//     series through literature energies) and Boltzmann populations at temperature T;
//   mode "ring-flip": chair cyclohexane with an axial or equatorial substituent, the ring-flip energy path
//     (chair → half-chair → twist-boat → boat → … → chair), and the axial/equatorial equilibrium from A values;
//   mode "strain": planar n-gon with its Baeyer angle deviation, and strain energies of C₃–C₈ rings from heats
//     of combustion.
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import { baeyerDeviation, chair, checkConformerData, equatorialFraction, fitTorsion, strainEnergy, torsionPopulations, torsionV, type ConformerData, type TorsionMolecule } from '../conformer.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const INK = '#17202a';
const MUTED = '#5a6673';
const LINE = '#d4dbe3';
const ACCENT = '#155e7a';
const RED = '#c8372d';
const SUB = '#2f6fde';

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const pct = (x: number) => `${(100 * x).toFixed(x > 0.999 ? 2 : 1)}%`;

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as ConformerData;
  const problems = checkConformerData(data);
  if (problems.length) throw new Error(problems.join('; '));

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
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    return { W, H, top: 84, bottom: H - 84, narrow: W < 620 };
  };
  const txt = (s: string, x: number, y: number, color = INK, align: CanvasTextAlign = 'center') => {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(s, x, y);
  };
  /** axes and a polyline for a plot area */
  const plot = (x0: number, x1: number, y0: number, y1: number, xs: number[], ys: number[], xr: [number, number], yr: [number, number], color = ACCENT) => {
    const X = (x: number) => x0 + ((x - xr[0]) / (xr[1] - xr[0])) * (x1 - x0);
    const Y = (y: number) => y1 - ((y - yr[0]) / (yr[1] - yr[0])) * (y1 - y0);
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0, y1);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    xs.forEach((x, i) => (i ? ctx.lineTo(X(x), Y(ys[i])) : ctx.moveTo(X(x), Y(ys[i]))));
    ctx.stroke();
    return { X, Y };
  };

  const inst =
    data.mode === 'torsion' ? torsion(data.molecules) : data.mode === 'ring-flip' ? ringFlip(data.levels, data.substituents) : strain(data.rings, data.reference);
  const ro = new ResizeObserver(() => inst.redraw());
  ro.observe(host);
  return {
    ...inst,
    hint: () => '',
    canvas: () => cv,
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };

  /* =========================== torsion =========================== */
  function torsion(mols: TorsionMolecule[]) {
    let v = { mol: mols[0].id, phi: 180, T: 298 };
    const mol = () => mols.find((m) => m.id === v.mol) ?? mols[0];
    const coef = () => fitTorsion(...mol().e);
    const constrain = (p: ParamValues): ParamValues => ({
      mol: mols.some((m) => m.id === p.mol) ? p.mol : mols[0].id,
      phi: Math.min(360, Math.max(0, num(p.phi, 180))),
      T: Math.min(600, Math.max(100, num(p.T, 298))),
    });
    const params = (): ParamSpec[] => [
      { id: 'mol', label: t('m3Mol'), type: 'select', options: mols.map((m) => ({ value: m.id, label: m.name })) },
      { id: 'phi', label: t('ceDihedral'), type: 'range', min: 0, max: 360, step: 5 },
      { id: 'T', label: t('ceTemp'), type: 'range', min: 100, max: 600, step: 10 },
    ];
    const nameAt = (phi: number) => {
      const m = mol();
      const d = (a: number, b: number) => Math.min(Math.abs(a - b) % 360, 360 - (Math.abs(a - b) % 360));
      const best = [...m.names].sort((a, b) => d(a.at, phi) - d(b.at, phi))[0];
      return best && d(best.at, phi) <= 15 ? best.label : t('m3Conf_between');
    };
    const draw = () => {
      const { W, H, top, bottom, narrow } = prep();
      const m = mol();
      // Newman projection
      const cx = narrow ? W / 2 : W * 0.26;
      const cy = narrow ? top + (bottom - top) * 0.25 : (top + bottom) / 2;
      const R = Math.min(70, Math.min(W, H) * 0.11);
      const L = R * 1.8;
      const dir = (deg: number) => [Math.sin((deg * Math.PI) / 180), -Math.cos((deg * Math.PI) / 180)];
      ctx.lineWidth = 2;
      ctx.strokeStyle = MUTED;
      m.back.forEach((g, i) => {
        const [sx, sy] = dir(v.phi + 120 * i);
        ctx.beginPath();
        ctx.moveTo(cx + sx * R, cy + sy * R);
        ctx.lineTo(cx + sx * L, cy + sy * L);
        ctx.stroke();
        txt(g, cx + sx * (L + 18), cy + sy * (L + 14), i === 0 && g !== 'H' ? SUB : MUTED);
      });
      ctx.fillStyle = '#f7f9fb';
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      m.front.forEach((g, i) => {
        const [sx, sy] = dir(120 * i);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + sx * L * 0.9, cy + sy * L * 0.9);
        ctx.stroke();
        txt(g, cx + sx * (L * 0.9 + 18), cy + sy * (L * 0.9 + 14), i === 0 && g !== 'H' ? SUB : INK);
      });
      txt(`φ = ${v.phi.toFixed(0)}°　${nameAt(v.phi)}`, cx, cy + L + 46);
      // energy curve
      const a = coef();
      const xs = Array.from({ length: 361 }, (_, i) => i);
      const ys = xs.map((x) => torsionV(a, x));
      const yMax = Math.max(...ys) * 1.15;
      const x0 = narrow ? 60 : W * 0.52;
      const x1 = W - 30;
      const y0 = narrow ? top + (bottom - top) * 0.58 : top + 20;
      const { X, Y } = plot(x0, x1, y0, bottom - 20, xs, ys, [0, 360], [0, yMax]);
      // conformation ranges shaded
      ctx.globalAlpha = 0.08;
      m.ranges.forEach((r, i) => {
        ctx.fillStyle = i % 2 ? '#8a5a00' : ACCENT;
        ctx.fillRect(X(r.from), y0, X(r.to) - X(r.from), bottom - 20 - y0);
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = RED;
      ctx.beginPath();
      ctx.arc(X(v.phi), Y(torsionV(a, v.phi)), 5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.font = '12px "Segoe UI", system-ui, sans-serif';
      for (const d of [0, 60, 120, 180, 240, 300, 360]) txt(String(d), X(d), bottom - 6, MUTED);
      txt(t('ceAxisE'), x0, y0 - 12, MUTED, 'left');
      txt('φ / °', x1, bottom - 6 - 16, MUTED, 'right');
    };
    const sideHtml = () => {
      const pops = torsionPopulations(coef(), v.T, mol().ranges);
      const ids = [...new Set(mol().ranges.map((r) => r.id))];
      side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(t('ceColConf'))}</th><th>${esc(t('ceColPop', { T: v.T.toFixed(0) }))}</th></tr></thead><tbody>${ids
        .map((id) => `<tr><td>${esc(mol().ranges.find((r) => r.id === id)!.label)}</td><td>${pct(pops[id])}</td></tr>`)
        .join('')}</tbody></table>`;
    };
    return {
      params,
      constrain,
      set: async (p: ParamValues) => {
        v = constrain(p) as typeof v;
        draw();
        sideHtml();
        cv.setAttribute('aria-label', t('ceAriaTorsion', { name: mol().name, phi: v.phi.toFixed(0) }));
      },
      conclusion: () => {
        const a = coef();
        const pops = torsionPopulations(a, v.T, mol().ranges);
        const main = [...mol().ranges].sort((p, q) => pops[q.id] - pops[p.id])[0];
        return [
          t('ceTorsionLine', { name: mol().name, phi: v.phi.toFixed(0), conf: nameAt(v.phi), e: (Math.abs(torsionV(a, v.phi)) < 0.05 ? 0 : torsionV(a, v.phi)).toFixed(1) }),
          t('ceTorsionPop', { T: v.T.toFixed(0), conf: main.label, p: pct(pops[main.id]) }),
          t('ceTorsionWhy'),
        ].join(' ');
      },
      legend: () => `<div>${t('ceLegendTorsion')}</div>`,
      debug: () => {
        const a = coef();
        return { mol: v.mol, phi: v.phi, T: v.T, E: torsionV(a, v.phi), pops: torsionPopulations(a, v.T, mol().ranges) };
      },
      redraw: () => draw(),
    };
  }

  /* =========================== ring flip =========================== */
  function ringFlip(levels: { id: string; label: string; e: number }[], subs: { id: string; label: string; A: number; approx?: boolean; tbd?: boolean }[]) {
    let v = { sub: subs[0].id, flip: false, T: 298 };
    const sub = () => subs.find((s) => s.id === v.sub) ?? subs[0];
    const constrain = (p: ParamValues): ParamValues => ({
      sub: subs.some((s) => s.id === p.sub) ? p.sub : subs[0].id,
      flip: p.flip === true,
      T: Math.min(600, Math.max(100, num(p.T, 298))),
    });
    const params = (): ParamSpec[] => [
      { id: 'sub', label: t('ceSub'), type: 'select', options: subs.map((s) => ({ value: s.id, label: s.label })) },
      { id: 'flip', label: t('ceFlip'), type: 'action' },
      { id: 'T', label: t('ceTemp'), type: 'range', min: 100, max: 600, step: 10 },
    ];
    const action = (id: string, p: ParamValues) => {
      const c = constrain(p);
      return id === 'flip' ? { ...c, flip: !c.flip } : c;
    };
    const lv = (id: string) => levels.find((l) => l.id === id)!.e;
    const draw = () => {
      const { W, top, bottom, narrow } = prep();
      // chair: idealized geometry, oblique orthographic view
      const ch = chair(v.flip);
      const cx = narrow ? W / 2 : W * 0.27;
      const cy = narrow ? top + (bottom - top) * 0.22 : (top + bottom) / 2;
      const S = Math.min(95, W * 0.08);
      const P = (p: { x: number; y: number; z: number }) => {
        // side view tilted 25° from above: C1 and C4 are the "head" and "foot" of the chair
        const tilt = (25 * Math.PI) / 180;
        return [cx + p.x * S, cy - p.z * S * Math.cos(tilt) * 1.25 + p.y * S * Math.sin(tilt)] as const;
      };
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ch.atoms.forEach((p, k) => {
        const [x, y] = P(p);
        if (k) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
      ctx.closePath();
      ctx.stroke();
      // axial hydrogens (faint) and the substituent on C1
      const c1 = 0;
      ch.atoms.forEach((p, k) => {
        const ax = ch.axial[k];
        const [x0, y0] = P(p);
        const [x1, y1] = P({ x: p.x + ax[0] * 0.7, y: p.y + ax[1] * 0.7, z: p.z + ax[2] * 0.7 });
        ctx.strokeStyle = '#a7b1bb';
        ctx.lineWidth = 1.4;
        if (k !== c1) {
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
      });
      const p1 = ch.atoms[c1];
      const d = v.flip ? ch.axial[c1] : ch.equatorial[c1];
      const [xa, ya] = P(p1);
      const [xb, yb] = P({ x: p1.x + d[0] * 1.1, y: p1.y + d[1] * 1.1, z: p1.z + d[2] * 1.1 });
      ctx.strokeStyle = SUB;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(xa, ya);
      ctx.lineTo(xb, yb);
      ctx.stroke();
      txt(sub().label, xb + (xb - xa) * 0.25, yb + (yb - ya) * 0.25, SUB);
      txt(t(v.flip ? 'ceAxial' : 'ceEquatorial'), cx, cy + S * 2.6);
      // ring-flip path: chair → half-chair → twist-boat → boat → twist-boat → half-chair → chair (substituent
      // equatorial on the left, axial on the right); path coordinate is schematic
      const pts = [
        { x: 0, e: lv('chair') },
        { x: 1, e: lv('half-chair') },
        { x: 2, e: lv('twist-boat') },
        { x: 3, e: lv('boat') },
        { x: 4, e: lv('twist-boat') },
        { x: 5, e: lv('half-chair') },
        { x: 6, e: lv('chair') + sub().A },
      ];
      const xs: number[] = [];
      const ys: number[] = [];
      for (let i = 0; i < pts.length - 1; i++)
        for (let k = 0; k <= 20; k++) {
          const f = k / 20;
          const s = (1 - Math.cos(Math.PI * f)) / 2;
          xs.push(pts[i].x + f);
          ys.push(pts[i].e + (pts[i + 1].e - pts[i].e) * s);
        }
      const x0 = narrow ? 50 : W * 0.52;
      const x1 = W - 30;
      const y0 = narrow ? top + (bottom - top) * 0.5 : top + 24;
      const yMax = Math.max(...ys) * 1.15;
      const { X, Y } = plot(x0, x1, y0, bottom - 34, xs, ys, [0, 6], [0, yMax]);
      ctx.font = '12px "Segoe UI", system-ui, sans-serif';
      for (const [i, id] of ['chair', 'half-chair', 'twist-boat', 'boat', 'twist-boat', 'half-chair', 'chair'].entries()) {
        const l = levels.find((q) => q.id === id)!;
        txt(l.label, X(i), bottom - 20, MUTED);
        txt(`${(i === 6 ? l.e + sub().A : l.e).toFixed(1)}`, X(i), Y(pts[i].e) - 12, INK);
      }
      ctx.fillStyle = RED;
      ctx.beginPath();
      ctx.arc(X(v.flip ? 6 : 0), Y(v.flip ? lv('chair') + sub().A : lv('chair')), 5.5, 0, 2 * Math.PI);
      ctx.fill();
      txt(t('ceAxisE'), x0, y0 - 14, MUTED, 'left');
      txt(t('cePathNote'), (x0 + x1) / 2, bottom - 4, MUTED);
    };
    const sideHtml = () => {
      side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(t('ceSub'))}</th><th>A（kJ/mol）</th><th>${esc(t('ceColEq', { T: v.T.toFixed(0) }))}</th></tr></thead><tbody>${subs
        .map((s) => `<tr${s.id === v.sub ? ' class="cur"' : ''}><td>${esc(s.label)}${s.tbd ? ` <span class="tbd">${esc(t('pkTbd'))}</span>` : ''}</td><td>${s.approx ? '≈' : ''}${s.A.toFixed(1)}</td><td>${pct(equatorialFraction(s.A, v.T))}</td></tr>`)
        .join('')}</tbody></table>`;
    };
    return {
      params,
      constrain,
      action,
      set: async (p: ParamValues) => {
        v = constrain(p) as typeof v;
        draw();
        sideHtml();
        cv.setAttribute('aria-label', t('ceAriaFlip', { s: sub().label }));
      },
      conclusion: () =>
        [
          t('ceFlipLine', { s: sub().label, pos: t(v.flip ? 'ceAxial' : 'ceEquatorial'), A: sub().A.toFixed(1), T: v.T.toFixed(0), p: pct(equatorialFraction(sub().A, v.T)) }),
          t('ceFlipBarrier', { e: lv('half-chair').toFixed(0) }),
          t('ceFlipWhy'),
        ].join(' '),
      legend: () => `<div><span class="sw" style="background:${SUB}"></span>${t('ceLegendSub')}</div><div>${t('ceLegendFlip')}</div>`,
      debug: () => ({ sub: v.sub, flip: v.flip, T: v.T, A: sub().A, eq: equatorialFraction(sub().A, v.T), barrier: lv('half-chair') }),
      redraw: () => draw(),
    };
  }

  /* =========================== ring strain =========================== */
  function strain(rings: { n: number; name: string; perCH2: number; tbd?: boolean }[], ref: number) {
    let v = { n: 3, per: false };
    const ring = () => rings.find((r) => r.n === v.n) ?? rings[0];
    const ns = rings.map((r) => r.n);
    const constrain = (p: ParamValues): ParamValues => ({
      n: Math.min(Math.max(...ns), Math.max(Math.min(...ns), Math.round(num(p.n, ns[0])))),
      per: p.per === true,
    });
    const params = (): ParamSpec[] => [
      { id: 'n', label: t('ceRingN'), type: 'int', min: Math.min(...ns), max: Math.max(...ns), step: 1 },
      { id: 'per', label: t('cePerCH2'), type: 'toggle' },
    ];
    const value = (r: { n: number; perCH2: number }) => (v.per ? r.perCH2 - ref : strainEnergy(r.n, r.perCH2, ref));
    const draw = () => {
      const { W, top, bottom, narrow } = prep();
      // planar n-gon with its internal angle
      const cx = narrow ? W / 2 : W * 0.25;
      const cy = narrow ? top + (bottom - top) * 0.22 : (top + bottom) / 2;
      const R = Math.min(90, W * 0.09);
      const pt = (k: number) => [cx + R * Math.sin((2 * Math.PI * k) / v.n), cy - R * Math.cos((2 * Math.PI * k) / v.n)] as const;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let k = 0; k <= v.n; k++) {
        const [x, y] = pt(k % v.n);
        if (k) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
      const inner = (180 * (v.n - 2)) / v.n;
      txt(t('ceAngle', { a: inner.toFixed(1), d: baeyerDeviation(v.n).toFixed(1) }), cx, cy + R + 34);
      // bar chart of strain energies
      const x0 = narrow ? 50 : W * 0.5;
      const x1 = W - 30;
      const y0 = narrow ? top + (bottom - top) * 0.5 : top + 24;
      const vals = rings.map(value);
      const vMax = Math.max(...vals) * 1.15;
      const bw = ((x1 - x0) / rings.length) * 0.62;
      ctx.strokeStyle = LINE;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0, bottom - 24);
      ctx.lineTo(x1, bottom - 24);
      ctx.stroke();
      ctx.font = '12px "Segoe UI", system-ui, sans-serif';
      rings.forEach((r, i) => {
        const x = x0 + ((i + 0.5) * (x1 - x0)) / rings.length;
        const h = (Math.max(0, vals[i]) / vMax) * (bottom - 24 - y0);
        ctx.fillStyle = r.n === v.n ? ACCENT : '#c9d4de';
        ctx.fillRect(x - bw / 2, bottom - 24 - h, bw, h);
        txt(`C${r.n}`, x, bottom - 10, MUTED);
        txt(vals[i].toFixed(1), x, bottom - 24 - h - 10, INK);
      });
      txt(t(v.per ? 'ceAxisStrainPer' : 'ceAxisStrain'), x0, y0 - 12, MUTED, 'left');
    };
    return {
      params,
      constrain,
      set: async (p: ParamValues) => {
        v = constrain(p) as typeof v;
        draw();
        side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(t('ceRing'))}</th><th>${esc(t('ceColComb'))}</th><th>${esc(t('ceColStrain'))}</th></tr></thead><tbody>${rings
          .map((r) => `<tr${r.n === v.n ? ' class="cur"' : ''}><td>${esc(r.name)}${r.tbd ? ` <span class="tbd">${esc(t('pkTbd'))}</span>` : ''}</td><td>${r.perCH2.toFixed(1)}</td><td>${strainEnergy(r.n, r.perCH2, ref).toFixed(0)}</td></tr>`)
          .join('')}</tbody></table><p class="kfig">${esc(t('ceRef', { r: ref.toFixed(1) }))}</p>`;
        cv.setAttribute('aria-label', t('ceAriaStrain', { n: v.n }));
      },
      conclusion: () => {
        const r = ring();
        const parts = [t('ceStrainLine', { name: r.name, s: strainEnergy(r.n, r.perCH2, ref).toFixed(0), p: (r.perCH2 - ref).toFixed(1), d: baeyerDeviation(r.n).toFixed(1) })];
        parts.push(t(r.n <= 4 ? 'ceStrainSmall' : r.n === 6 ? 'ceStrainSix' : 'ceStrainMid'));
        return parts.join(' ');
      },
      legend: () => `<div>${t('ceLegendStrain')}</div>`,
      debug: () => {
        const r = ring();
        return { n: v.n, per: v.per, strain: strainEnergy(r.n, r.perCH2, ref), baeyer: baeyerDeviation(r.n) };
      },
      redraw: () => draw(),
    };
  }
}
