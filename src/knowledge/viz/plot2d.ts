// Small canvas helpers shared by the 2D plot types: sizing, labels with sub- and superscripts, label spreading.
export const INK = '#17202a';
export const MUTED = '#5a6673';
export const LINE = '#d4dbe3';
export const GRID = '#e6ebf0';
export const ACCENT = '#155e7a';
export const RED = '#b0352a';
export const STAGE = '#f7f9fb';
export const FONT = '"Segoe UI", system-ui, sans-serif';

/** a focusable canvas that fills the stage */
export function plotCanvas(host: HTMLElement): { cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D; begin(): { W: number; H: number; narrow: boolean } } {
  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  return {
    cv, ctx,
    begin() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = Math.max(280, host.clientWidth || 640);
      const H = Math.max(280, host.clientHeight || 480);
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      cv.style.width = '100%';
      cv.style.height = '100%';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = STAGE;
      ctx.fillRect(0, 0, W, H);
      ctx.textBaseline = 'middle';
      ctx.setLineDash([]);
      return { W, H, narrow: W <= 640 };
    },
  };
}

type Part = { s: string; k: '' | '_' | '^' };
/** markup: "³T_{1g}", "e_{g}^{*}" */
const parts = (s: string): Part[] => {
  const out: Part[] = [];
  let i = 0;
  for (const m of s.matchAll(/([_^])\{([^}]*)\}/g)) {
    if (m.index > i) out.push({ s: s.slice(i, m.index), k: '' });
    out.push({ s: m[2], k: m[1] as '_' | '^' });
    i = m.index + m[0].length;
  }
  if (i < s.length) out.push({ s: s.slice(i), k: '' });
  return out;
};
const fontOf = (k: Part['k'], size: number, bold: boolean) => `${bold ? 'bold ' : ''}${k ? Math.round(size * 0.78) : size}px ${FONT}`;
export function richWidth(ctx: CanvasRenderingContext2D, s: string, size: number, bold = false): number {
  let w = 0;
  for (const p of parts(s)) { ctx.font = fontOf(p.k, size, bold); w += ctx.measureText(p.s).width; }
  return w;
}
export function richFill(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, opt: { align?: 'left' | 'center' | 'right'; bold?: boolean; color?: string; halo?: boolean } = {}): number {
  const w = richWidth(ctx, s, size, opt.bold);
  let px = opt.align === 'right' ? x - w : opt.align === 'center' ? x - w / 2 : x;
  ctx.textAlign = 'left';
  if (opt.color) ctx.fillStyle = opt.color;
  for (const p of parts(s)) {
    ctx.font = fontOf(p.k, size, !!opt.bold);
    const yy = y + (p.k === '_' ? size * 0.28 : p.k === '^' ? -size * 0.34 : 0);
    if (opt.halo) { ctx.strokeStyle = STAGE; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.strokeText(p.s, px, yy); }
    ctx.fillText(p.s, px, yy);
    px += ctx.measureText(p.s).width;
  }
  return w;
}
const SUBS: Record<string, string> = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉' };
/** the same label as plain text (option lists, conclusion) */
export const plain = (s: string) => parts(s).map((p) => (p.k === '_' ? p.s.replace(/\d/g, (d) => SUBS[d]) : p.s)).join('');
/** the same label as HTML; the text itself must be escaped by `esc` */
export const html = (s: string, esc: (t: string) => string) => parts(s).map((p) => (p.k === '_' ? `<sub>${esc(p.s)}</sub>` : p.k === '^' ? `<sup>${esc(p.s)}</sup>` : esc(p.s))).join('');

/** move label positions apart (minimum distance d) inside [lo, hi], keeping their order */
export function spread<T extends { y: number }>(xs: T[], d: number, lo: number, hi: number): T[] {
  const a = [...xs].sort((p, q) => p.y - q.y);
  for (let i = 0; i < a.length; i++) a[i].y = Math.max(a[i].y, i ? a[i - 1].y + d : lo);
  for (let i = a.length - 1; i >= 0; i--) a[i].y = Math.min(a[i].y, i < a.length - 1 ? a[i + 1].y - d : hi);
  return a;
}
/** round tick values covering [lo, hi] */
export function tickValues(lo: number, hi: number, want: number): number[] {
  const raw = (hi - lo) / want, p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw - 1e-12)!;
  const out: number[] = [];
  for (let k = Math.ceil(lo / step - 1e-9); k * step <= hi + 1e-9 * step; k++) out.push(Number((k * step).toPrecision(12)));
  return out;
}
/** number with a real minus sign */
export const num = (v: number, digits = 0) => (Math.abs(v) < 0.5 * 10 ** -digits ? 0 : v).toFixed(digits).replace('-', '−');
/** a change made on the picture itself goes through the control of the page */
export function setControl(id: string, value: string | number) {
  const el = document.querySelector<HTMLInputElement | HTMLSelectElement>(`.kparams [data-p="${id}"]`);
  if (!el) return;
  el.value = String(value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
