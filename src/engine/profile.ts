// Qualitative energy-profile SVG with a marker synced to the animation.
import type { ProfilePoint } from './types.ts';
import { Ecurve, LEVEL_W, epOfClick, profileAt, rdsOf, thermalStart } from './compile.ts';
import { clamp } from './geom.ts';
import { esc } from '../dom.ts';
import { lang, t } from '../i18n/index.ts';

const PV = { W: 340, H: 220, X0: 34, X1: 326, Y0: 34, Y1: 186, Emin: -0.2, Emax: 1.45 };
const px = (x: number) => PV.X0 + x * (PV.X1 - PV.X0);
const py = (E: number) => PV.Y1 - ((E - PV.Emin) / (PV.Emax - PV.Emin)) * (PV.Y1 - PV.Y0);

const VIA = { hv: 'viaHv', isc: 'viaIsc', ic: 'viaIc' } as const;

/** wavy line from (x1, y1) to (x2, y2) with a short straight end for the arrow head */
function wave(x1: number, y1: number, x2: number, y2: number): string {
  const L = Math.hypot(x2 - x1, y2 - y1);
  const [ux, uy] = [(x2 - x1) / L, (y2 - y1) / L];
  const n = Math.max(2, Math.round((L - 5) / 3.4));
  const st = Math.max(L - 5, L * 0.6) / n;
  const f = (v: number) => v.toFixed(1);
  let d = `M${f(x1)} ${f(y1)}`;
  for (let i = 0; i < n; i++) {
    const m = st * (i + 0.5);
    const a = i % 2 ? -3.6 : 3.6;
    d += `Q${f(x1 + ux * m - uy * a)} ${f(y1 + uy * m + ux * a)} ${f(x1 + ux * st * (i + 1))} ${f(y1 + uy * st * (i + 1))}`;
  }
  return d + `L${f(x2)} ${f(y2)}`;
}

/** the term symbol needs its own line only when it is not the label already */
const own = (p: ProfilePoint) => !!p.term && p.term !== p.label;

/** text alternative: the plain one, or for profiles with excited states the order of the states and how each is reached */
function aria(pts: ProfilePoint[]): string {
  if (!pts.some((p) => p.via || p.type === 'X')) return t('profAria');
  const colon = lang() === 'zh' || lang() === 'ja' ? '：' : ': ';
  const name = (p: ProfilePoint) => (p.type === 'X' ? `${t('exState')} ` : '') + p.label + (own(p) ? ` (${p.term})` : '');
  return t('profAria') + colon + pts.map((p, i) => (i ? (p.via ? ` → [${t(VIA[p.via])}] ` : ' → ') : '') + name(p)).join('');
}

export class ProfileView {
  private pts: ProfilePoint[] = [];
  private host: HTMLElement;
  constructor(host: HTMLElement, onSeek: (x: number, snap: boolean) => void) {
    this.host = host;
    host.addEventListener('click', (e) => {
      const g = (e.target as Element).closest<SVGGElement>('.pt');
      if (g) {
        onSeek(+g.dataset.x!, true);
        return;
      }
      const svg = host.querySelector('svg');
      if (!svg) return;
      const r = svg.getBoundingClientRect();
      const x = (((e.clientX - r.left) / r.width) * PV.W - PV.X0) / (PV.X1 - PV.X0);
      const E = PV.Emin + ((PV.Y1 - ((e.clientY - r.top) / r.height) * PV.H) / (PV.Y1 - PV.Y0)) * (PV.Emax - PV.Emin);
      onSeek(epOfClick(this.pts, clamp(x, 0, 1), E), false);
    });
  }

  draw(base: ProfilePoint[], cur: ProfilePoint[]) {
    this.pts = cur;
    const special = cur.some((p) => p.via || p.type === 'X');
    // the smooth curve; steps with `via` are left out, or drawn straight for the dashed default profile
    const path = (pts: ProfilePoint[], straight = false) => {
      let d = '';
      if (special) {
        for (let i = 1; i < pts.length; i++) {
          const [a, b] = [pts[i - 1], pts[i]];
          if (b.via && !straight) continue;
          const n = Math.max(8, Math.ceil(160 * (b.x - a.x)));
          for (let k = 0; k <= n; k++) {
            const q = profileAt(pts, a.x + ((b.x - a.x) * k) / n);
            d += (k ? 'L' : 'M') + px(q.x).toFixed(1) + ' ' + py(k === n ? b.E : k ? q.E : a.E).toFixed(1);
          }
        }
        return d;
      }
      for (let i = 0; i <= 160; i++) {
        const x = i / 160;
        d += (i ? 'L' : 'M') + px(x).toFixed(1) + ' ' + py(Ecurve(pts, x)).toFixed(1);
      }
      return d;
    };
    const changed = cur.some((p, i) => Math.abs(p.E - base[i].E) > 1e-6);
    const ri = rdsOf(cur);
    let s = `<svg viewBox="0 0 ${PV.W} ${PV.H}" role="img" aria-label="${esc(aria(cur))}"><defs>
    <marker id="axh" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#5a6673"/></marker>
    <marker id="dgh" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#b0352a"/></marker>${special ? '<marker id="exh" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6.5" markerHeight="6.5" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L8 4L0 8z" class="exh"/></marker>' : ''}</defs>`;
    s += `<line x1="${PV.X0}" y1="${PV.Y1 + 10}" x2="${PV.X0}" y2="${PV.Y0 - 22}" class="ax" marker-end="url(#axh)"/>`;
    s += `<line x1="${PV.X0}" y1="${PV.Y1 + 10}" x2="${PV.X1 + 8}" y2="${PV.Y1 + 10}" class="ax" marker-end="url(#axh)"/>`;
    s += `<text x="${PV.X0 + 6}" y="${PV.Y0 - 16}" class="axl">${t('axisG')}</text>`;
    s += `<text x="${PV.X1}" y="${PV.H - 4}" class="axl" text-anchor="end">${t('axisX')}</text>`;
    if (changed) s += `<path d="${path(base, true)}" class="base"/>`;
    s += `<path d="${path(cur)}" class="curve"/>`;
    if (special) s += this.links(cur);
    if (ri >= 0) {
      let mi = thermalStart(cur, ri);
      for (let j = mi; j < ri; j++) if (cur[j].E < cur[mi].E) mi = j;
      const xm = px(cur[mi].x);
      const ym = py(cur[mi].E);
      const xt = px(cur[ri].x) + 14;
      const yt = py(cur[ri].E);
      s += `<line x1="${xm}" y1="${ym}" x2="${xt + 4}" y2="${ym}" class="guide"/><line x1="${xt}" y1="${ym - 1}" x2="${xt}" y2="${yt + 5}" class="dg" marker-end="url(#dgh)"/><text x="${xt + 4}" y="${(ym + yt) / 2 + 4}" class="dgl">ΔG‡</text>`;
    }
    cur.forEach((p, i) => {
      const cx = px(p.x);
      const cy = py(p.E);
      const isTS = p.type === 'TS';
      const rds = i === ri;
      const anc = p.x < 0.05 ? 'start' : p.x > 0.95 ? 'end' : 'middle';
      const ty = isTS ? cy - 9 : cy + 16;
      if (p.type === 'X') {
        // above the level when the photon comes from below, otherwise below it, where the next step leaves room
        const up = p.via === 'hv';
        const falls = !up && !!cur[i + 1]?.via && cur[i + 1].via !== 'hv' && p.E > cur[i + 1].E; // room for the wavy arrow on the lower right
        const lw = LEVEL_W * (PV.X1 - PV.X0);
        const left = up && cx > PV.X0 + 24; // the label leaves the right side to the next step
        const lx = left ? cx + lw : up ? cx - lw : falls ? cx + 7 : cx;
        const an = left ? 'end' : up ? 'start' : falls ? 'end' : 'middle';
        const y1 = up ? Math.max(29, cy - (own(p) ? 19 : 7)) : cy + 15; // not into the axis title
        s += `<g class="pt ex" data-x="${p.x}" data-type="X"><circle cx="${cx}" cy="${cy}" r="10" class="hit"/><circle cx="${cx}" cy="${cy}" r="3.2" class="dot"/><text x="${lx}" y="${y1}" text-anchor="${an}" class="pl">${esc(p.label)}</text>`;
        if (own(p)) s += `<text x="${lx}" y="${y1 + 12}" text-anchor="${an}" class="pl term">${esc(p.term!)}</text>`;
        s += '</g>';
        return;
      }
      s += `<g class="pt${rds ? ' rds' : ''}" data-x="${p.x}" data-type="${p.type}"><circle cx="${cx}" cy="${cy}" r="10" class="hit"/><circle cx="${cx}" cy="${cy}" r="3.6" class="dot"/><text x="${cx}" y="${ty}" text-anchor="${anc}" class="pl">${esc(p.label)}</text>`;
      if (rds) s += `<text x="${cx}" y="${ty - 12}" text-anchor="${anc}" class="rdsl">${t(cur.some((o) => o.via === 'hv') ? 'rdsHv' : 'rds')}</text>`;
      if (own(p)) s += `<text x="${cx}" y="${ty + 12}" text-anchor="${anc}" class="pl term">${esc(p.term!)}</text>`;
      s += '</g>';
    });
    s += `<circle class="mark pmark" r="6" cx="${px(0)}" cy="${py(cur[0].E)}"/></svg>`;
    this.host.innerHTML = s;
  }

  /** short level lines of the states joined by light or a radiationless change, and the wavy arrows between them */
  private links(pts: ProfilePoint[]): string {
    let s = '';
    const w = LEVEL_W * (PV.X1 - PV.X0);
    pts.forEach((p, i) => {
      const next = pts[i + 1]?.via;
      if (p.type === 'TS' || (p.type !== 'X' && !p.via && !next)) return;
      // the level a photon starts from reaches under the excited level, so that the arrow is vertical
      const x2 = next === 'hv' ? px(pts[i + 1].x) + 5 : px(p.x) + (p.x < 0.98 ? w : 0);
      s += `<line x1="${px(p.x) - (i ? w : 0)}" x2="${x2}" y1="${py(p.E)}" y2="${py(p.E)}" class="${p.type === 'X' ? 'exlv' : 'gslv'}"/>`;
    });
    pts.forEach((b, i) => {
      if (!b.via) return;
      const a = pts[i - 1];
      const [ya, yb] = [py(a.E), py(b.E)];
      if (b.via === 'hv') {
        const x = px(b.x);
        s += `<path d="${wave(x, ya - 1, x, yb + 2.5)}" class="exw" data-via="hv" marker-end="url(#exh)"/><text x="${x + 7}" y="${(ya + yb) / 2 + 4}" class="exl">hν</text>`;
        return;
      }
      const h = Math.min(w, (px(b.x) - px(a.x)) * 0.3);
      const [x1, x2] = [px(a.x) + h, px(b.x) - h];
      const steep = yb - ya > 12;
      s += `<path d="${wave(x1 + 1, ya + (steep ? 1 : 0), x2 - 1, yb - (steep ? 1 : 0))}" class="exw" data-via="${b.via}" marker-end="url(#exh)"/>`;
      s += steep ? `<text x="${(x1 + x2) / 2 + 7}" y="${(ya + yb) / 2 - 1}" class="exl">${t(VIA[b.via])}</text>` : `<text x="${(x1 + x2) / 2}" y="${Math.min(ya, yb) - 8}" text-anchor="middle" class="exl">${t(VIA[b.via])}</text>`;
    });
    return s;
  }

  mark(ep: number) {
    const m = this.host.querySelector('.pmark');
    if (!m || !this.pts.length) return;
    const q = profileAt(this.pts, ep);
    m.setAttribute('cx', px(q.x).toFixed(1));
    m.setAttribute('cy', py(q.E).toFixed(1));
  }
}
