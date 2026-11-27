// Subject overview (#/<subject>): the reaction part and the knowledge part, one card per module.
// A part whose catalogue is still empty is shown as "under construction".
import { PARTS, isEmptyPart, isEmptySubject, isImplemented, reactionHref, reviewOf, type Part, type PartId, type Subject } from '../registry.ts';
import { esc } from '../dom.ts';
import { footer, topbar } from './chrome.ts';
import type { Page } from '../router.ts';
import { moduleName, reactionName, subjectNames, t, type UiKey } from '../i18n/index.ts';
import { LEVELS, type Level } from '../data/organic/catalog-types.ts';

const LEVEL_KEY: Record<Level, UiKey> = { 'high-school': 'levelHS', undergraduate: 'levelUG', graduate: 'levelGR', doctoral: 'levelDR' };

const PART_TITLE: Record<PartId, 'partReactions' | 'partKnowledge'> = { reactions: 'partReactions', knowledge: 'partKnowledge' };

function partHtml(s: Subject, id: PartId, p: Part<unknown>): string {
  let h = `<section class="part" id="part-${id}" data-part="${id}"><h2 class="parth">${esc(t(PART_TITLE[id]))}</h2>`;
  if (isEmptyPart(p)) return h + `<p class="building">${esc(t('partBuilding'))}</p></section>`;
  h += '<div class="mods">';
  for (const m of p.modules) {
    const own = p.catalog.filter((e) => e.module === m.id);
    const xl = p.catalog.filter((e) => e.module !== m.id && e.crossLinks.includes(m.id));
    h += `<section class="mod" id="m-${esc(m.id)}" data-module="${esc(m.id)}"><h3>${esc(moduleName(m))}<small>${t(id === 'knowledge' ? 'nItems' : 'nReactions', { n: own.length })}</small></h3><ol>`;
    for (const e of own) {
      const inner = `<span class="code">${esc(e.code)}</span><span class="nm">${esc(reactionName(e))}</span>`;
      const rv = reviewOf(s, e.module, e.id).status;
      const badge = rv === 'unreviewed' ? '' : `<span class="rev rev-${rv}">${esc(t(`review_${rv}`))}</span>`;
      h += isImplemented(s, e)
        ? `<li data-review="${rv}" data-level="${e.level ?? ''}"><a href="${reactionHref(s, e)}">${inner}${badge}</a></li>`
        : `<li data-review="${rv}" data-level="${e.level ?? ''}"><span class="na">${inner}<span class="badge">${t('pending')}</span></span></li>`;
    }
    h += '</ol>';
    if (xl.length) {
      h += `<div class="xl">${t('related')}${xl
        .map((e) => (isImplemented(s, e) ? `<a href="${reactionHref(s, e)}">${esc(reactionName(e))}</a>` : `<span>${esc(reactionName(e))} (${t('pending')})</span>`))
        .join(t('listSep'))}</div>`;
    }
    h += '</section>';
  }
  return h + `</div><p class="building rnone" id="${id === 'reactions' ? 'rnone' : 'knone'}" hidden>${esc(t('noMatchFilter'))}</p></section>`;
}

export function overviewPage(root: HTMLElement, s: Subject, query: URLSearchParams): Page {
  const bar = topbar(s);
  const page = document.createElement('div');
  page.className = 'page';
  page.appendChild(bar.el);
  const wrap = document.createElement('div');
  wrap.className = 'wrap';
  page.appendChild(wrap);
  page.appendChild(footer());
  root.appendChild(page);
  const [sn, se] = subjectNames(s.id, s);
  document.title = `${sn} · CHEMICAL UNIVERSE`;

  const lead = isEmptySubject(s) ? t('subjectBuilding') : t('overviewLead', { blurb: t('blurb'), n: s.reactions.modules.length });
  const filter = isEmptySubject(s)
    ? ''
    : `<div class="ofilters"><label class="rfilter">${esc(t('levelFilter'))} <select id="lfilter"><option value="all">${esc(t('reviewAll'))}</option>${LEVELS.map((v) => `<option value="${v}">${esc(t(LEVEL_KEY[v]))}</option>`).join('')}</select></label>` +
      `<label class="rfilter">${esc(t('reviewStatus'))} <select id="rfilter">${['all', 'unreviewed', 'reviewed', 'questioned'].map((v) => `<option value="${v}">${esc(v === 'all' ? t('reviewAll') : t(`review_${v as 'unreviewed'}`))}</option>`).join('')}</select></label></div>`;
  wrap.innerHTML = `<h1>${esc(sn)}${se ? `（${esc(se)}）` : ''}</h1><p class="lead">${esc(lead)}</p>${filter}` + PARTS.map((id) => partHtml(s, id, s[id])).join('');

  // filter the item lists by level and review status
  const applyFilters = () => {
    const rv = wrap.querySelector<HTMLSelectElement>('#rfilter')?.value ?? 'all';
    const lv = wrap.querySelector<HTMLSelectElement>('#lfilter')?.value ?? 'all';
    wrap.querySelectorAll<HTMLElement>('.part').forEach((part) => {
      const mods = part.querySelectorAll<HTMLElement>('.mod');
      mods.forEach((mod) => {
        let shown = 0;
        mod.querySelectorAll<HTMLElement>('li[data-review]').forEach((li) => {
          li.hidden = (rv !== 'all' && li.dataset.review !== rv) || (lv !== 'all' && li.dataset.level !== lv);
          if (!li.hidden) shown++;
        });
        mod.hidden = shown === 0;
      });
      const none = part.querySelector<HTMLElement>('.rnone');
      if (none) none.hidden = !mods.length || [...mods].some((m) => !m.hidden);
    });
  };
  wrap.querySelector('#rfilter')?.addEventListener('change', applyFilters);
  wrap.querySelector('#lfilter')?.addEventListener('change', applyFilters);

  const focus = (q: URLSearchParams) => {
    const m = q.get('m');
    if (m) document.getElementById('m-' + m)?.scrollIntoView({ block: 'start' });
  };
  focus(query);

  return {
    kind: 'overview:' + s.id,
    update(_p, q) {
      focus(q);
    },
    destroy() {
      bar.destroy();
      page.remove();
    },
  };
}
