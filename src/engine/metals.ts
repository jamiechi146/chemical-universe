// "Metal and d orbitals" panel of the mechanism page: one level diagram per metal centre. Levels come from the
// current positions (angular overlap model, src/engine/dlevels.ts), so they move with the animation; oxidation
// state, d count, valence electrons and spin come from the keyframe. Qualitative.
import type { Compiled, FrameState } from './compile.ts';
import { levelsAt, occupy, type DName } from './dlevels.ts';
import type { Keyframe, MetalState, Vec3 } from './types.ts';
import { esc } from '../dom.ts';
import { t } from '../i18n/index.ts';

const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number) => [...String(n)].map((c) => SUP[+c]).join('');
/** "Co(III)" */
export const oxName = (el: string, ox: number) => `${el}(${ox < 0 ? '−' : ''}${ROMAN[Math.abs(ox)]})`;
/** "Co(III) · d⁶ · 18 e⁻ · low spin" */
export const metalLine = (el: string, m: MetalState) =>
  [oxName(el, m.ox), `d${sup(m.d)}`, `${m.ve} e⁻`, ...(m.spin ? [t(m.spin === 'high' ? 'spinHigh' : 'spinLow')] : [])].join(' · ');

/** fixed horizontal slot of each orbital, so that levels only move up and down */
const SLOT: Record<DName, number> = { 'z²': 0.3, 'x²−y²': 0.7, xz: 0.18, yz: 0.5, xy: 0.82 };
const W = 168;
const H = 176;
const TOP = 48;
const BOT = 152;

export class MetalView {
  private host: HTMLElement;
  private C: Compiled | null = null;
  private max = 1;
  private last = '';
  constructor(host: HTMLElement) {
    this.host = host;
  }

  load(C: Compiled) {
    this.C = C.rx.fields?.length ? C : null;
    this.last = '';
    this.host.innerHTML = '';
    if (!this.C) return;
    this.max = 0.1;
    for (const k of C.K) for (const F of C.rx.fields!) for (const l of levelsAt(F, (id) => k.pos[C.idx[id]])) this.max = Math.max(this.max, l.E);
  }

  /** state of a metal in the nearest keyframe; a transition state keeps the state before it */
  static stateOf(C: Compiled, st: FrameState, metal: string): MetalState | undefined {
    return MetalView.frameOf(C, st, metal)?.metals![metal];
  }
  private static frameOf(C: Compiled, st: FrameState, metal: string): Keyframe | undefined {
    for (let i = st.near; i >= 0; i--) if (C.K[i].src.metals?.[metal]) return C.K[i].src;
    return undefined;
  }

  draw(st: FrameState) {
    const C = this.C;
    if (!C) return;
    const P = (id: string): Vec3 => st.pos[C.idx[id]];
    const F = C.rx.fields!;
    const Y = (E: number) => Math.round((BOT - (E / this.max) * (BOT - TOP)) * 10) / 10;
    const body = F.map((f, k) => {
      const m = MetalView.stateOf(C, st, f.metal);
      if (!m) return '';
      const el = C.rx.atoms[C.idx[f.metal]].el;
      const x0 = k * W;
      const ex0 = MetalView.frameOf(C, st, f.metal)!.excited;
      const ex = ex0?.atoms && !ex0.atoms.includes(f.metal) ? undefined : ex0;
      // an excited state does not fill the levels from below: the data say where the electrons are
      const occ = ex ? (m.occ ?? []) : occupy(m.d, m.unpaired);
      // of the singly occupied levels the highest ones hold spin-down electrons where the multiplicity asks for it
      let flip = ex ? Math.max(0, Math.floor((m.unpaired - (ex.mult - 1)) / 2)) : 0;
      const down = new Set<number>();
      for (let i = 4; i >= 0 && flip; i--) if (occ[i] === 1) down.add(i), flip--;
      const lv = levelsAt(f, P)
        .map((l, i) => {
          const x = x0 + 14 + SLOT[l.name] * (W - 28);
          const y = Y(l.E);
          const e = (dx: number, up: boolean) => `<path class="${up ? 'eu' : 'ed'}" d="M${x + dx} ${y + (up ? 7 : -7)}v${up ? -12 : 12}m-2.6 ${up ? 4 : -4}l2.6 ${up ? -4 : 4}l2.6 ${up ? 4 : -4}"/>`;
          const n = occ[i];
          return `<line class="lv" x1="${x - 15}" x2="${x + 15}" y1="${y}" y2="${y}"/>${n ? e(n === 2 ? -4 : 0, !down.has(i)) : ''}${n === 2 ? e(4, false) : ''}<text class="ln" x="${x}" y="${y + 17}" text-anchor="middle">${l.name}</text>`;
        })
        .join('');
      return `<g data-metal="${esc(f.metal)}"><text class="mt" x="${x0 + W / 2}" y="13" text-anchor="middle">${esc(`${oxName(el, m.ox)} · d${sup(m.d)}`)}</text><text class="ms" x="${x0 + W / 2}" y="27" text-anchor="middle">${esc([`${m.ve} e⁻`, ...(ex ? [ex.term] : []), ...(m.spin ? [t(m.spin === 'high' ? 'spinHigh' : 'spinLow')] : []), t('unpairedN', { n: m.unpaired })].join(' · '))}</text>${lv}</g>`;
    }).join('');
    if (body === this.last) return;
    this.last = body;
    const aria = F.map((f) => {
      const m = MetalView.stateOf(C, st, f.metal);
      return m ? metalLine(C.rx.atoms[C.idx[f.metal]].el, m) : '';
    }).join('; ');
    this.host.innerHTML = `<svg viewBox="0 0 ${W * F.length} ${H}" role="img" aria-label="${esc(aria)}" style="max-width:${W * F.length * 1.25}px"><defs></defs>${body}<line class="ax" x1="4" y1="${BOT + 8}" x2="4" y2="${TOP - 10}"/><path class="ax" d="M1 ${TOP - 5}l3 -6l3 6" fill="none"/></svg>`;
  }
}
