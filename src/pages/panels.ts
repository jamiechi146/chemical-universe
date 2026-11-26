// Resizable / collapsible side panels shared by mechanism pages and knowledge pages (layout kept in
// localStorage). Moved unchanged from reaction.ts.
import { t } from '../i18n/index.ts';

/* ---------- resizable / collapsible side panels ---------- */
const LAYOUT_KEY = 'cu.layout';
const FOLDED = 38; // width of a collapsed side panel (px)
const MIN_SIDE = { left: 160, right: 260 };
const MIN_STAGE = 320;
interface LayoutState { lw?: number; rw?: number; lc?: boolean; rc?: boolean }

export function panelLayout(grid: HTMLElement, left: HTMLElement, right: HTMLElement, gutL: HTMLElement, gutR: HTMLElement, foldL: HTMLElement, foldR: HTMLElement) {
  let st: LayoutState = {};
  try {
    st = JSON.parse(localStorage.getItem(LAYOUT_KEY) || '{}') as LayoutState;
  } catch {
    st = {};
  }
  const save = () => {
    try {
      localStorage.setItem(LAYOUT_KEY, JSON.stringify(st));
    } catch {
      /* storage unavailable: the layout simply is not remembered */
    }
  };
  const apply = () => {
    // an empty value removes the inline override, so the CSS default (and its media queries) applies
    grid.style.setProperty('--lw', st.lc ? FOLDED + 'px' : st.lw ? st.lw + 'px' : '');
    grid.style.setProperty('--rw', st.rc ? FOLDED + 'px' : st.rw ? st.rw + 'px' : '');
    left.classList.toggle('collapsed', !!st.lc);
    right.classList.toggle('collapsed', !!st.rc);
    foldL.setAttribute('aria-expanded', String(!st.lc));
    foldR.setAttribute('aria-expanded', String(!st.rc));
    foldL.title = st.lc ? t('unfoldL') : t('foldL');
    foldR.title = st.rc ? t('unfoldR') : t('foldR');
  };
  /* the widest a side panel may get while the 3D stage keeps MIN_STAGE */
  const maxFor = (side: 'left' | 'right') => {
    const cs = getComputedStyle(grid);
    const inner = grid.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - gutL.offsetWidth - gutR.offsetWidth;
    const other = side === 'left' ? right.offsetWidth : left.offsetWidth;
    return Math.max(MIN_SIDE[side], inner - other - MIN_STAGE);
  };
  const setWidth = (side: 'left' | 'right', w: number) => {
    const v = Math.round(Math.min(Math.max(w, MIN_SIDE[side]), maxFor(side)));
    if (side === 'left') {
      st.lw = v;
      st.lc = false;
    } else {
      st.rw = v;
      st.rc = false;
    }
    apply();
  };
  const toggle = (side: 'left' | 'right') => {
    if (side === 'left') st.lc = !st.lc;
    else st.rc = !st.rc;
    apply();
    save();
  };
  const offs: (() => void)[] = [];
  const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement, ev: K, fn: (e: HTMLElementEventMap[K]) => void) => {
    el.addEventListener(ev, fn);
    offs.push(() => el.removeEventListener(ev, fn));
  };
  on(foldL, 'click', () => toggle('left'));
  on(foldR, 'click', () => toggle('right'));
  for (const [gut, side, panel] of [[gutL, 'left', left], [gutR, 'right', right]] as const) {
    let x0 = 0;
    let w0 = 0;
    const sign = side === 'left' ? 1 : -1;
    on(gut, 'pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      x0 = e.clientX;
      // dragging a collapsed panel opens it from its folded width
      w0 = panel.classList.contains('collapsed') ? MIN_SIDE[side] : panel.offsetWidth;
      gut.setPointerCapture(e.pointerId);
      gut.classList.add('drag');
      document.body.classList.add('resizing');
    });
    on(gut, 'pointermove', (e) => {
      if (!gut.hasPointerCapture(e.pointerId)) return;
      setWidth(side, w0 + sign * (e.clientX - x0));
    });
    const end = (e: PointerEvent) => {
      if (!gut.hasPointerCapture(e.pointerId)) return;
      gut.releasePointerCapture(e.pointerId);
      gut.classList.remove('drag');
      document.body.classList.remove('resizing');
      save();
    };
    on(gut, 'pointerup', end);
    on(gut, 'pointercancel', end);
    on(gut, 'dblclick', () => {
      if (side === 'left') {
        delete st.lw;
        st.lc = false;
      } else {
        delete st.rw;
        st.rc = false;
      }
      apply();
      save();
    });
    on(gut, 'keydown', (e) => {
      const step = e.shiftKey ? 48 : 16;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const cur = panel.classList.contains('collapsed') ? MIN_SIDE[side] : panel.offsetWidth;
      setWidth(side, cur + sign * (e.key === 'ArrowRight' ? step : -step));
      save();
    });
  }
  apply();
  return {
    destroy() {
      offs.forEach((f) => f());
      document.body.classList.remove('resizing');
    },
  };
}

