// Glossary (#/glossary[?q=<term id or text>]): search, filter by subject, sorted in the interface language.
// Each entry shows the current language plus English (English interface: English plus Chinese), the
// one-sentence definition, synonyms, related items and the source of each Japanese / Finnish rendering.
import { SUBJECTS } from '../registry.ts';
import { TERMS, pairHtml, relatedHtml, termPair } from '../glossary.ts';
import type { Term } from '../data/glossary/types.ts';
import { esc } from '../dom.ts';
import { lang, subjectNames, t } from '../i18n/index.ts';
import { norm } from '../search.ts';
import { footer, topbar } from './chrome.ts';
import type { Page } from '../router.ts';

const LOCALE: Record<string, string> = { zh: 'zh-CN', en: 'en', ja: 'ja', fi: 'fi' };

function entry(term: Term): string {
  const subj = SUBJECTS.find((s) => s.id === term.subject);
  const sources = (['ja', 'fi'] as const)
    .map((l) => `<li>${l.toUpperCase()}：${esc(term[l].text)} — ${esc(term[l].source)}${term[l].verified ? '' : ` <span class="tbd">${esc(t('tbd'))}</span>`}</li>`)
    .join('');
  const related = relatedHtml(term);
  return `<li class="gterm" id="term-${esc(term.id)}" data-term="${esc(term.id)}" data-subject="${esc(term.subject)}">
    <div class="gname">${pairHtml(term)}<span class="gsubj">${esc(subj ? subjectNames(subj.id, subj)[0] : term.subject)}</span></div>
    <p class="gdef">${esc(term.def)}</p>
    ${term.synonyms.length ? `<p class="gmeta"><b>${esc(t('termSynonyms'))}</b> ${term.synonyms.map(esc).join('，')}</p>` : ''}
    ${related ? `<p class="gmeta"><b>${esc(t('termRelated'))}</b> ${related}</p>` : ''}
    <details class="gsrc"><summary>${esc(t('termSources'))}</summary><ul>${sources}</ul></details>
  </li>`;
}

/** a term belongs to a subject when it is defined there or links to one of its items (terms shared by subjects) */
const inSubject = (x: Term, id: string) => x.subject === id || x.related.some((r) => r.startsWith(`${id}/`));

export function glossaryPage(root: HTMLElement, query: URLSearchParams): Page {
  const bar = topbar(undefined, { href: '#/glossary', label: t('glossary') });
  const page = document.createElement('div');
  page.className = 'page';
  page.appendChild(bar.el);
  const wrap = document.createElement('div');
  wrap.className = 'wrap glossary';
  const subjects = SUBJECTS.filter((s) => TERMS.some((x) => inSubject(x, s.id)));
  wrap.innerHTML = `<h1>${esc(t('glossary'))}</h1><p class="lead">${esc(t('glossaryLead'))}</p>
    <div class="gtools"><input type="search" id="gq" placeholder="${esc(t('glossarySearch'))}" aria-label="${esc(t('glossarySearch'))}">
    <label>${esc(t('subjectsAria'))} <select id="gsubj"><option value="">${esc(t('allSubjects'))}</option>${subjects.map((s) => `<option value="${s.id}">${esc(subjectNames(s.id, s)[0])}</option>`).join('')}</select></label>
    <span id="gcount" class="gcount"></span></div>
    <ul class="glist"></ul><p class="building" id="gnone" hidden>${esc(t('glossaryEmpty'))}</p>`;
  page.appendChild(wrap);
  page.appendChild(footer());
  root.appendChild(page);
  document.title = `${t('glossary')} · CHEMICAL UNIVERSE`;

  // sorted by the main form in the interface language
  const locale = LOCALE[lang()];
  const sorted = [...TERMS].sort((a, b) => termPair(a)[0].text.localeCompare(termPair(b)[0].text, locale));
  const list = wrap.querySelector<HTMLUListElement>('.glist')!;
  list.innerHTML = sorted.map(entry).join('');
  const input = wrap.querySelector<HTMLInputElement>('#gq')!;
  const subjSel = wrap.querySelector<HTMLSelectElement>('#gsubj')!;

  const apply = () => {
    const n = norm(input.value);
    let shown = 0;
    list.querySelectorAll<HTMLElement>('.gterm').forEach((li) => {
      const term = TERMS.find((x) => x.id === li.dataset.term)!;
      const hay = [term.id, term.zh, term.en, term.ja.text, term.fi.text, ...term.synonyms].map(norm).join(' ');
      const ok = (!n || hay.includes(n)) && (!subjSel.value || inSubject(term, subjSel.value));
      li.hidden = !ok;
      if (ok) shown++;
    });
    wrap.querySelector<HTMLElement>('#gnone')!.hidden = shown > 0;
    wrap.querySelector('#gcount')!.textContent = t('glossaryCount', { n: shown });
  };
  input.addEventListener('input', apply);
  subjSel.addEventListener('change', apply);

  const focusQuery = (q: URLSearchParams) => {
    const v = q.get('q');
    list.querySelectorAll('.gterm.hit').forEach((x) => x.classList.remove('hit'));
    if (!v) return apply();
    const byId = list.querySelector<HTMLElement>(`#term-${CSS.escape(v)}`);
    if (byId) {
      input.value = '';
      apply();
      byId.classList.add('hit');
      byId.scrollIntoView({ block: 'center' });
    } else {
      input.value = v;
      apply();
    }
  };
  focusQuery(query);

  return {
    kind: 'glossary',
    update(_p, q) {
      focusQuery(q);
    },
    destroy() {
      bar.destroy();
      page.remove();
    },
  };
}
