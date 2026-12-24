// Knowledge page: left = item list, centre = the item's visualization (2D / 3D, lazily loaded type),
// right = conclusion, derivation points, key formulas with conditions and conventions, steps, links,
// prerequisites and sources; bottom = parameters and PNG export. Panels fold and resize like the
// mechanism page (shared layout). Formulas are typeset with KaTeX.
import 'katex/dist/katex.min.css';
import katex from 'katex';
import { esc, richText } from '../dom.ts';
import { reactionName, t } from '../i18n/index.ts';
import { VIZ, type Knowledge, type ParamSpec, type ParamValues, type VizInstance } from '../knowledge/types.ts';
import { panelLayout } from './panels.ts';
import { topbar } from './chrome.ts';
import { reviewBadge } from './review-badge.ts';
import { entryByPath, isImplemented, reactionHref, subjectById, type Subject } from '../registry.ts';
import { reportHref } from '../site.ts';
import { markTerms } from '../glossary.ts';
import { mountPathBox } from './paths.ts';
import { sideTree, tt } from './tree.ts';
import type { Page } from '../router.ts';

export interface KnowledgeContext {
  /** breadcrumb section and the list in the left panel of pages outside a subject; items without href are pending */
  section: { href: string; label: string };
  items: { id: string; title: string; href?: string }[];
  item: Knowledge;
  /** review badge HTML (status of this item) */
  review?: string;
  /** subject and module of a catalogued item (breadcrumb: library / subject / module / item; left panel: directory) */
  subject?: Subject;
  module?: string;
}

/** label and link of a cross-link / prerequisite "<subject>/<module>/<item>" (no link while pending) */
function linkInfo(path: string): { label: string; href?: string } {
  const [sid, mod, id] = path.split('/');
  const s = subjectById(sid);
  const e = s && mod && id ? entryByPath(s, mod, id) : undefined;
  if (!s || !e) return { label: path };
  return isImplemented(s, e) ? { label: reactionName(e), href: reactionHref(s, e) } : { label: `${reactionName(e)}（${t('pending')}）` };
}
const linkHtml = (path: string) => {
  const l = linkInfo(path);
  return l.href ? `<a href="${esc(l.href)}">${esc(l.label)}</a>` : `<span class="na">${esc(l.label)}</span>`;
};

declare global {
  interface Window {
    __KN__?: { ready: boolean; id: string; values: ParamValues; viz: () => Record<string, unknown> };
  }
}

const tex = (s: string) => {
  try {
    return katex.renderToString(s, { displayMode: true, throwOnError: true, output: 'htmlAndMathml' });
  } catch (e) {
    return `<code class="tex-error">${esc(s)} — ${esc((e as Error).message)}</code>`;
  }
};

const SHELL = (k: KnowledgeContext) => `
<div class="viewer knowledge">
  <div class="topbar-slot"></div>
  <div class="vgrid">
    <aside id="left" class="panel" aria-label="${k.subject ? esc(tt('dir')) : t('listAria')}">
      <div class="search"><input id="q" type="search" placeholder="${k.subject ? esc(tt('find')) : t('searchModule')}" aria-label="${k.subject ? esc(tt('findAria')) : t('searchModule')}"><button class="fold" id="foldL" aria-controls="left" aria-expanded="true" title="${t('foldL')}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 2.5 5 8l5.5 5.5-1.4 1.4L2.2 8l6.9-6.9z"/></svg></button></div>
      <div class="flabel" aria-hidden="true">${k.subject ? esc(tt('dir')) : t('listLabel')}</div>
      <nav id="list" aria-label="${k.subject ? esc(tt('dir')) : t('listAria')}">${k.items.map((x) => (x.href ? `<a class="item" href="${esc(x.href)}"${x.id === k.item.id ? ' aria-current="page"' : ''}><span class="nm">${esc(x.title)}</span></a>` : `<span class="item na"><span class="nm">${esc(x.title)}</span><span class="badge">${t('pending')}</span></span>`)).join('')}</nav>
    </aside>
    <div class="gut" id="gutL" role="separator" aria-orientation="vertical" aria-label="${t('gutL')}" tabindex="0"></div>
    <main id="stage" class="panel">
      <div id="gl"></div>
      <div class="ov" id="ovTitle"><h2>${esc(k.item.title)} <span class="badge">${esc(k.item.qualitative ? t('knQualitative') : t(k.item.sourced ? 'knSourced' : 'knComputed'))}</span>${k.review ?? ''}</h2></div>
      <div class="ov" id="ovLegend">
        <div><span class="sw" style="background:var(--ph-a)"></span>${t('knPhasePlus')}　<span class="sw" style="background:var(--ph-b)"></span>${t('knPhaseMinus')}</div>
        <div><span class="sw" style="background:var(--faint);opacity:.5"></span>${t('legNode')}</div>
        <div>${t('knAxes')}</div>
      </div>
      <div class="ov" id="ovHint">${t('hint')}</div>
      <div class="ov" id="ovBusy" hidden>${t('knComputing')}</div>
      <div id="err" hidden><div id="errmsg"></div></div>
    </main>
    <div class="gut" id="gutR" role="separator" aria-orientation="vertical" aria-label="${t('gutR')}" tabindex="0"></div>
    <aside id="right" class="panel" aria-label="${t('rightAria')}">
      <div class="rhead"><button class="fold" id="foldR" aria-controls="right" aria-expanded="true" title="${t('foldR')}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 2.5 11 8l-5.5 5.5 1.4 1.4L13.8 8 6.9 1.1z"/></svg></button><span>${t('knRhead')}</span></div>
      <div class="flabel" aria-hidden="true">${t('rightLabel')}</div>
      <section class="sec"><h3>${t('conclusion').replace(/[:：]\s*$/, '')}</h3><p id="kconcl" aria-live="polite"></p><div id="kside" class="svgbox"></div></section>
      <section class="sec"><h3>${t('knFormulas')}</h3><ol class="kformulas">${k.item.formulas.map((f) => `<li>${tex(f.tex)}<p class="note">${richText(f.note)}</p></li>`).join('')}</ol></section>
      <section class="sec"><h3>${t('knConventions')}</h3><ul class="kconv">${k.item.conventions.map((c) => `<li>${richText(c)}</li>`).join('')}</ul></section>
      <section class="sec"><h3>${t('stepsH')}</h3><ol class="ksteps">${k.item.steps.map((s) => `<li><b>${esc(s.title)}</b> ${richText(s.text)}</li>`).join('')}</ol></section>
      <section class="sec"><h3>${t('knLinks')}</h3>
        <p><b>${t('termRelated')}</b> ${k.item.crossLinks.map(linkHtml).join(' · ') || '—'}</p>
        <p><b>${t('knPrereq')}</b> ${k.item.prerequisites.map(linkHtml).join(' · ') || '—'}</p>
        <div id="pathbox" class="pathbox"></div>
        <p><b>${t('knSources')}</b> ${k.item.sources.length ? k.item.sources.map(esc).join('；') : `<span class="tbd">${t('knSourcePending')}</span>`}</p>
      </section>
    </aside>
    <footer id="ctrl" class="panel">
      <div class="kparams" role="group" aria-label="${t('knParams')}"></div>
      <button class="btn" id="bPng"><svg viewBox="0 0 16 16"><path d="M7 1h2v7l2.5-2.5L13 7l-5 5-5-5 1.5-1.5L7 8zM2 13h12v2H2z"/></svg>${t('exportPng')}</button>
      <a class="ctlfoot" id="bReport" href="${esc(reportHref('chemistry-error', location.hash))}" target="_blank" rel="noopener" title="${t('reportErrorTitle')}">${t('reportError')}</a>
      <a class="ctlfoot" href="#/about">${t('about')}</a>
    </footer>
  </div>
</div>`;

export function knowledgePage(root: HTMLElement, k: KnowledgeContext): Page {
  root.innerHTML = SHELL(k);
  const entry = k.subject && k.module ? entryByPath(k.subject, k.module, k.item.id) : undefined;
  if (entry) mountPathBox(root.querySelector<HTMLElement>('#pathbox')!, k.subject!, entry, false);
  // hover / click definitions on the first occurrence of each glossary term (not in the live conclusion)
  markTerms(['.kformulas', '.kconv', '.ksteps'].map((c) => root.querySelector<HTMLElement>(c)));
  const q = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const bar = k.subject ? topbar(k.subject) : topbar(undefined, k.section);
  q('.topbar-slot').replaceWith(bar.el);
  bar.setCurrent(k.module ?? '', k.item.title);
  const layout = panelLayout(q('.vgrid'), q('#left'), q('#right'), q('#gutL'), q('#gutR'), q('#foldL'), q('#foldR'));
  document.title = `${k.item.title} · CHEMICAL UNIVERSE`;

  // formulas wider than the panel are set smaller (down to 70 %) instead of being cut off; beyond that they scroll
  const formulas = q('.kformulas');
  const fitFormulas = () =>
    formulas.querySelectorAll<HTMLElement>('.katex-display').forEach((d) => {
      d.style.fontSize = '';
      if (d.scrollWidth > d.clientWidth + 1 && d.clientWidth > 0) d.style.fontSize = `${Math.max(70, Math.floor((97 * d.clientWidth) / d.scrollWidth))}%`;
    });
  let fitWidth = 0;
  const fitObserver = new ResizeObserver(() => {
    if (formulas.clientWidth === fitWidth) return;
    fitWidth = formulas.clientWidth;
    fitFormulas();
  });
  fitObserver.observe(formulas);
  void document.fonts.ready.then(fitFormulas);

  // left column: directory of the subject, or the given list with a filter
  const tree = k.subject ? sideTree(q('#left'), k.subject) : null;
  if (tree) tree.setCurrent(k.module ?? '', k.item.id);
  else
    q<HTMLInputElement>('#q').addEventListener('input', (e) => {
      const v = (e.target as HTMLInputElement).value.trim().toLowerCase();
      root.querySelectorAll<HTMLElement>('#list .item').forEach((a) => (a.hidden = !!v && !a.textContent!.toLowerCase().includes(v)));
    });

  let viz: VizInstance | null = null;
  let values: ParamValues = { ...(k.item.defaults ?? {}) };
  let destroyed = false;
  const debug = { ready: false, id: k.item.id, values, viz: () => viz?.debug() ?? {} };
  window.__KN__ = debug;

  // A control stays in the page as long as its description does not change: a slider that is being dragged or has the
  // keyboard focus must not be replaced while the picture is updated.
  const made = new Map<string, { key: string; el: HTMLElement }>();
  const shown = (p: ParamSpec, val: ParamValues[string]) => (p.type === 'int' ? String(val) : Number(val).toFixed(2));
  const controlHtml = (p: ParamSpec): string => {
    const val = values[p.id];
    if (p.type === 'toggle') return `<label class="chip"><input type="checkbox" data-p="${p.id}"${val !== false ? ' checked' : ''}>${esc(p.label)}</label>`;
    if (p.type === 'select')
      return `<label class="kp ksel"><span>${esc(p.label)}</span><select data-p="${p.id}" aria-label="${esc(p.label)}">${(p.options ?? []).map((o) => `<option value="${esc(o.value)}"${o.value === String(val) ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select></label>`;
    if (p.type === 'action') return `<button type="button" class="btn kact" data-a="${p.id}"${p.disabled ? ' disabled' : ''}>${esc(p.label)}</button>`;
    return `<label class="kp"><span>${esc(p.label)}</span><input type="range" data-p="${p.id}" min="${p.min}" max="${p.max}" step="${p.step}" value="${val}" aria-label="${esc(p.label)}"${p.min === p.max ? ' disabled' : ''}><output>${shown(p, val)}</output></label>`;
  };
  const controls = () => {
    if (!viz) return;
    const box = q('.kparams');
    const active = box.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
    const next = viz.params(values).map((p) => {
      const id = `${p.type === 'action' ? 'a' : 'p'}="${p.id}"`;
      const key = JSON.stringify(p);
      const old = made.get(id);
      if (old?.key === key) {
        const val = values[p.id];
        const field = old.el.querySelector<HTMLInputElement | HTMLSelectElement>('[data-p]');
        if (p.type === 'toggle') (field as HTMLInputElement).checked = val !== false;
        else if (field) field.value = String(val);
        const out = old.el.querySelector('output');
        if (out) out.textContent = shown(p, val);
        return old.el;
      }
      const tpl = document.createElement('template');
      tpl.innerHTML = controlHtml(p);
      const el = tpl.content.firstElementChild as HTMLElement;
      made.set(id, { key, el });
      return el;
    });
    for (const el of [...box.children]) if (!next.includes(el as HTMLElement)) el.remove();
    next.forEach((el, i) => {
      if (box.children[i] !== el) box.insertBefore(el, box.children[i] ?? null);
    });
    // the control in use was replaced (its range, options or name changed): the new one takes the focus
    if (active && !active.isConnected) {
      const id = active.dataset.p ? `[data-p="${active.dataset.p}"]` : `[data-a="${active.dataset.a}"]`;
      box.querySelector<HTMLElement>(id)?.focus({ preventScroll: true });
    }
  };

  let timer = 0;
  const apply = async () => {
    if (!viz) return;
    values = viz.constrain(values);
    debug.values = values;
    controls();
    q('#ovBusy').hidden = false;
    debug.ready = false;
    await viz.set(values);
    if (destroyed) return;
    q('#ovBusy').hidden = true;
    q('#kconcl').textContent = viz.conclusion();
    debug.ready = true;
  };

  q('.kparams').addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    const id = el.dataset.p;
    if (!id) return;
    values = { ...values, [id]: el.tagName === 'SELECT' ? el.value : el.type === 'checkbox' ? el.checked : Number(el.value) };
    const out = el.parentElement?.querySelector('output');
    if (out) out.textContent = el.step === '1' ? el.value : Number(el.value).toFixed(2);
    clearTimeout(timer);
    debug.ready = false;
    timer = window.setTimeout(apply, 120);
  });

  q('.kparams').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-a]');
    if (!b || !viz?.action) return;
    values = viz.action(b.dataset.a!, values);
    clearTimeout(timer);
    void apply();
  });

  q('#bPng').addEventListener('click', () => {
    if (!viz) return;
    viz.canvas().toBlob((b) => {
      if (!b) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = `${k.item.id}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
  });

  VIZ[k.item.viz]()
    .then((mod) => {
      if (destroyed) return;
      try {
        viz = mod.mount(q('#gl'), q('#kside'), k.item);
        if (viz.legend) q('#ovLegend').innerHTML = viz.legend();
        if (viz.hint) {
          const h = viz.hint();
          q('#ovHint').textContent = h;
          q('#ovHint').hidden = !h;
        }
      } catch (err) {
        q('#errmsg').textContent = t('noWebgl') + String((err as Error)?.message ?? err);
        q('#err').hidden = false;
        return;
      }
      return apply();
    })
    .catch((err) => {
      q('#errmsg').textContent = t('loadFail') + ': ' + String(err);
      q('#err').hidden = false;
    });

  return {
    kind: 'knowledge:' + k.item.id,
    destroy() {
      destroyed = true;
      fitObserver.disconnect();
      clearTimeout(timer);
      viz?.destroy();
      viz = null;
      layout.destroy();
      tree?.destroy();
      bar.destroy();
      if (window.__KN__ === debug) delete window.__KN__;
    },
  };
}

/** catalogued knowledge item #/<subject>/<module>/<item> */
export function knowledgeItemPage(root: HTMLElement, s: Subject, module: string, id: string): Page {
  const load = s.knowledge.loaders[`${module}/${id}`];
  const entry = entryByPath(s, module, id);
  if (!load || !entry) {
    root.innerHTML = `<div class="notyet"><h2>${t('notFound')}</h2><p>${t('notFoundBody', { h: `<code>${esc(location.hash)}</code>` })}</p><p><a href="#/">${t('backHome')}</a></p></div>`;
    return { kind: 'missing', destroy() {} };
  }
  root.innerHTML = `<div class="notyet">${t('loading')}</div>`;
  let inner: Page | null = null;
  let dead = false;
  load().then(
    (item) => {
      if (dead) return;
      root.innerHTML = '';
      inner = knowledgePage(root, {
        section: { href: `#/${s.id}`, label: s.zh },
        items: [],
        item,
        review: reviewBadge(s, module, id),
        subject: s,
        module,
      });
    },
    (err) => {
      if (!dead) root.innerHTML = `<div class="notyet"><h2>${t('loadFail')}</h2><p>${esc(String(err))}</p></div>`;
    },
  );
  return {
    kind: `knowledge:${s.id}/${module}/${id}`,
    destroy() {
      dead = true;
      inner?.destroy();
    },
  };
}
