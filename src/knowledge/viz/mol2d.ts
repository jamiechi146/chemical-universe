// Small ball-and-stick drawing on a 2D canvas (orthographic projection, turned with the mouse, a finger or the arrow
// keys), for types that show a molecule beside a table or a spectrum: "character-table" and the symmetry mode of
// "ir-spectrum". Draws atoms, bonds, displacement arrows, orbital lobes with their phase, an axis or a mirror plane.
import type { SymAtom, Vec } from '../symmetry.ts';
import { FONT, INK } from './plot2d.ts';

export const PLUS = '#2f6fde';
export const MINUS = '#e0812a';
const CPK: Record<string, [string, number]> = {
  H: ['#f3f3f3', 0.25], B: ['#ffb5b5', 0.36], C: ['#4b4f55', 0.36], N: ['#3050f8', 0.35], O: ['#ee2a24', 0.34], F: ['#90e050', 0.32], S: ['#e6cf2e', 0.44], Cl: ['#1fc01f', 0.42], Xe: ['#429eb0', 0.54],
};
export interface Lobe {
  at: Vec;
  /** null: a sphere (s orbital, sigma function); otherwise a p-type pair along v */
  v: Vec | null;
  /** coefficient; the size follows its magnitude, the colour its sign */
  c: number;
  size?: number;
  pale?: boolean;
}
export interface MolPicture {
  atoms: SymAtom[];
  bonds: [number, number, number][];
  /** displacement of the atoms (added to the positions) */
  shift?: Vec[];
  arrows?: { from: Vec; v: Vec; color: string; label?: string }[];
  lobes?: Lobe[];
  axis?: { dir: Vec; label: string };
  plane?: { n: Vec; label: string };
  labels?: { at: Vec; text: string; color?: string }[];
}
interface Box { x: number; y: number; w: number; h: number }

const FLAT = (atoms: SymAtom[]) => atoms.every((a) => Math.abs(a.z) < 0.05);

export class Turn {
  yaw = 0.25;
  pitch = 0.42;
  private home: [number, number] = [0.25, 0.42];
  private last: [number, number] | null = null;
  private off: () => void;
  constructor(cv: HTMLCanvasElement, redraw: () => void) {
    cv.style.touchAction = 'none';
    const go = (dx: number, dy: number) => { this.yaw += dx; this.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, this.pitch + dy)); redraw(); };
    const down = (e: PointerEvent) => { this.last = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => { if (!this.last) return; go((e.clientX - this.last[0]) * 0.01, (e.clientY - this.last[1]) * 0.01); this.last = [e.clientX, e.clientY]; };
    const up = () => (this.last = null);
    const dbl = () => { [this.yaw, this.pitch] = this.home; redraw(); };
    const key = (e: KeyboardEvent) => {
      const d = ({ ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] } as Record<string, [number, number]>)[e.key];
      if (d) { go(...d); e.preventDefault(); } else if (e.key === 'Home') dbl();
    };
    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('dblclick', dbl);
    cv.addEventListener('keydown', key);
    this.off = () => { cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); cv.removeEventListener('dblclick', dbl); cv.removeEventListener('keydown', key); };
  }
  /** a view that shows the molecule well: planar molecules from above, the others from the side */
  reset(atoms: SymAtom[]) {
    this.home = FLAT(atoms) ? [-0.35, 0.95] : [0.25, 0.42];
    [this.yaw, this.pitch] = this.home;
  }
  /** right, up, towards the viewer */
  project(v: Vec): Vec {
    const [c, s] = [Math.cos(this.yaw), Math.sin(this.yaw)];
    const x = c * v[0] - s * v[1], y = s * v[0] + c * v[1];
    const [p, q] = [Math.cos(this.pitch), Math.sin(this.pitch)];
    return [x, p * v[2] + q * y, q * v[2] - p * y];
  }
  destroy() { this.off(); }

  draw(ctx: CanvasRenderingContext2D, box: Box, m: MolPicture, extra = 0.75) {
    const ext = Math.max(...m.atoms.map((a) => Math.hypot(a.x, a.y, a.z))) + extra;
    const S = Math.min(box.w, box.h) / 2 / ext;
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    const P = (v: Vec): Vec => { const q = this.project(v); return [cx + S * q[0], cy - S * q[1], q[2]]; };
    const pos = m.atoms.map((a, i): Vec => { const d = m.shift?.[i] ?? [0, 0, 0]; return [a.x + d[0], a.y + d[1], a.z + d[2]]; });
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();
    ctx.lineCap = 'butt';
    ctx.textAlign = 'center';
    const items: { z: number; f: () => void }[] = [];
    if (m.plane) {
      const n = m.plane.n;
      const e: Vec = Math.abs(n[2]) > 0.9 ? [1, 0, 0] : [-n[1], n[0], 0];
      const l = Math.hypot(...e);
      const u = e.map((x) => x / l) as Vec;
      const w: Vec = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
      const r = ext * 0.86;
      const c = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => P([0, 1, 2].map((i) => r * (a * u[i] + b * w[i])) as Vec));
      items.push({ z: -99, f: () => { ctx.fillStyle = 'rgba(21,94,122,0.12)'; ctx.strokeStyle = 'rgba(21,94,122,0.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); c.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fill(); ctx.stroke(); } });
    }
    if (m.axis) {
      const [a, b] = [1, -1].map((s) => P(m.axis!.dir.map((x) => s * x * ext * 0.93) as Vec));
      items.push({ z: -98, f: () => { ctx.strokeStyle = '#155e7a'; ctx.lineWidth = 1.6; ctx.setLineDash([7, 5]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.setLineDash([]); } });
    }
    for (const [i, j, o] of m.bonds) {
      // the bond ends at the surfaces of the atoms, so that a line never crosses an atom
      const d3 = Math.hypot(pos[j][0] - pos[i][0], pos[j][1] - pos[i][1], pos[j][2] - pos[i][2]) || 1;
      const cut = (k: number) => ((CPK[m.atoms[k].el]?.[1] ?? 0.42) * 0.85) / d3;
      const on = (t: number) => P(pos[i].map((x, q) => x + t * (pos[j][q] - x)) as Vec);
      const [a, b] = [on(cut(i)), on(1 - cut(j))];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, ny] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      const off = o >= 2 ? [-0.09, 0.09] : [0];
      items.push({ z: (a[2] + b[2]) / 2 - 0.3, f: () => { ctx.strokeStyle = '#9aa4ae'; ctx.lineWidth = Math.max(2, S * (o >= 2 ? 0.09 : 0.14)); for (const g of off) { ctx.beginPath(); ctx.moveTo(a[0] + g * S * nx, a[1] + g * S * ny); ctx.lineTo(b[0] + g * S * nx, b[1] + g * S * ny); ctx.stroke(); } } });
    }
    m.atoms.forEach((at, i) => {
      const p = P(pos[i]);
      const [color, r0] = CPK[at.el] ?? ['#9aa4ae', 0.42];
      const r = Math.max(4, r0 * S * 0.95);
      items.push({ z: p[2], f: () => {
        const g = ctx.createRadialGradient(p[0] - r * 0.35, p[1] - r * 0.35, r * 0.1, p[0], p[1], r);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, color); g.addColorStop(1, color);
        ctx.fillStyle = g; ctx.strokeStyle = 'rgba(23,32,42,0.35)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      } });
    });
    for (const q of m.lobes ?? []) {
      if (Math.abs(q.c) < 1e-6) continue;
      const k = (q.size ?? 0.62) * Math.sqrt(Math.min(1.4, Math.abs(q.c)));
      const blob = (c: Vec, dir: Vec | null, sign: number, long: number, wide: number) => {
        const p = P(c);
        const d = dir ? this.project(dir) : null;
        const flat = d ? Math.hypot(d[0], d[1]) : 0;
        items.push({ z: p[2] + 0.2, f: () => {
          ctx.save(); ctx.translate(p[0], p[1]);
          if (d && flat > 1e-3) ctx.rotate(Math.atan2(-d[1], d[0]));
          const a = S * (d ? Math.sqrt((long * flat) ** 2 + (wide * wide) * (1 - flat * flat)) : long), b = S * wide;
          ctx.globalAlpha = q.pale ? 0.45 : 0.72; ctx.fillStyle = sign > 0 ? PLUS : MINUS;
          ctx.beginPath(); ctx.ellipse(0, 0, a, b, 0, 0, 2 * Math.PI); ctx.fill();
          ctx.globalAlpha = 1; ctx.strokeStyle = sign > 0 ? '#1c4f9f' : '#9a4d0c'; ctx.lineWidth = 1; ctx.stroke();
          ctx.restore();
          if (!q.pale && b > 7) { ctx.fillStyle = '#ffffff'; ctx.strokeStyle = sign > 0 ? '#1c4f9f' : '#9a4d0c'; ctx.lineWidth = 3; ctx.font = `bold 14px ${FONT}`; ctx.strokeText(sign > 0 ? '+' : '−', p[0], p[1]); ctx.fillText(sign > 0 ? '+' : '−', p[0], p[1]); }
        } });
      };
      if (!q.v) blob(q.at, null, Math.sign(q.c), k * 0.8, k * 0.8);
      else for (const s of [1, -1]) blob(q.at.map((x, i) => x + s * q.v![i] * k * 0.75) as Vec, q.v, s * Math.sign(q.c), k * 0.75, k * 0.42);
    }
    items.sort((a, b) => a.z - b.z).forEach((x) => x.f());
    for (const a of m.arrows ?? []) {
      const [p, q] = [P(a.from), P(a.from.map((x, i) => x + a.v[i]) as Vec)];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const line = (w: number) => { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0] - Math.min(10, l * 0.5) * 0.7 * Math.cos(Math.atan2(q[1] - p[1], q[0] - p[0])), q[1] - Math.min(10, l * 0.5) * 0.7 * Math.sin(Math.atan2(q[1] - p[1], q[0] - p[0]))); ctx.stroke(); };
      // white rim: the arrow stays readable on dark atoms
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      if (l >= 3) line(5.4);
      ctx.strokeStyle = ctx.fillStyle = a.color;
      if (l < 3) { ctx.beginPath(); ctx.arc(p[0], p[1], 3, 0, 2 * Math.PI); ctx.fill(); } else {
        const an = Math.atan2(q[1] - p[1], q[0] - p[0]), h = Math.min(10, l * 0.5);
        line(2.4);
        ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0] - h * Math.cos(an - 0.42), q[1] - h * Math.sin(an - 0.42)); ctx.lineTo(q[0] - h * Math.cos(an + 0.42), q[1] - h * Math.sin(an + 0.42)); ctx.closePath(); ctx.fill();
      }
      if (a.label) text(ctx, a.label, q[0] + (q[0] - p[0]) * 0.18 + 6, q[1] + (q[1] - p[1]) * 0.18 - 6, a.color);
    }
    if (m.axis) { const a = P(m.axis.dir.map((x) => x * ext * 0.86) as Vec); text(ctx, m.axis.label, a[0] + 16, a[1], '#155e7a'); }
    for (const l of m.labels ?? []) { const p = P(l.at); text(ctx, l.text, p[0], p[1], l.color ?? INK); }
    ctx.restore();
  }
}
function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, color: string) {
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(247,249,251,0.95)';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}
