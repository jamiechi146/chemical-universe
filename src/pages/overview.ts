// Subject overview (#/<subject>): a permanent directory of the modules on the left (reactions and knowledge) and the
// items of one module on the right. Typing in the search field lists every matching item of the subject instead.
// #/<subject>?m=<module> shows that module, ?q=<text> the results of a search.
import { PARTS, isEmptyPart, isEmptySubject, isImplemented, reactionHref, reviewOf, type PartId, type Subject } from '../registry.ts';
import { esc } from '../dom.ts';
import { footer, topbar } from './chrome.ts';
import type { Page } from '../router.ts';
import { moduleName, reactionName, subjectNames, t } from '../i18n/index.ts';
import type { CatalogEntry, ModuleMeta } from '../data/organic/catalog-types.ts';
import { LEVEL_KEY, PART_SHORT, chosen, clearRecent, itemsOf, levelChips, marked, recentItems, searching, slashKey, tt, wireChips, type Filter } from './tree.ts';

const PART_TITLE: Record<PartId, 'partReactions' | 'partKnowledge'> = { reactions: 'partReactions', knowledge: 'partKnowledge' };
const STATUS = ['all', 'unreviewed', 'reviewed', 'questioned'] as const;

/** a subject without any catalogue yet: both parts are announced as under construction */
function emptyOverview(wrap: HTMLElement, name: string) {
  wrap.className = 'wrap';
  wrap.innerHTML =
    `<h1>${esc(name)}</h1><p class="lead">${esc(t('subjectBuilding'))}</p>` +
    PARTS.map((id) => `<section class="part" id="part-${id}" data-part="${id}"><h2 class="parth">${esc(t(PART_TITLE[id]))}</h2><p class="building">${esc(t('partBuilding'))}</p></section>`).join('');
}

export function overviewPage(root: HTMLElement, s: Subject, query: URLSearchParams): Page {
  const bar = topbar(s);
  const page = document.createElement('div');
  page.className = 'page';
  const wrap = document.createElement('div');
  page.append(bar.el, wrap);
  root.appendChild(page);
  const [sn, se] = subjectNames(s.id, s);
  const name = se ? `${sn}（${se}）` : sn;
  document.title = `${sn} · CHEMICAL UNIVERSE`;
  const kind = 'overview:' + s.id;
  const destroy = () => {
    bar.destroy();
    page.remove();
  };
  if (isEmptySubject(s)) {
    emptyOverview(wrap, name);
    page.append(footer());
    return { kind, destroy };
  }

  page.classList.add('ovpage');
  wrap.className = 'ovgrid';
  wrap.innerHTML = `<aside class="ovside" aria-label="${esc(tt('dir'))}">
      <div class="ovfind"><input id="ofind" type="search" placeholder="${esc(tt('find'))}" aria-label="${esc(tt('findAria'))}" autocomplete="off">
        <div class="lvchips" id="lchips" role="group" aria-label="${esc(t('levelFilter'))}">${levelChips(s)}</div>
        <label class="rfilter">${esc(t('reviewStatus'))} <select id="rfilter">${STATUS.map((v) => `<option value="${v}"${v === chosen.review ? ' selected' : ''}>${esc(v === 'all' ? t('reviewAll') : t(`review_${v}`))}</option>`).join('')}</select></label>
        <button type="button" class="tmenu" aria-controls="onav" aria-expanded="false"><span></span><span>${esc(tt('menu'))}</span></button></div>
      <nav id="onav" aria-label="${esc(name)}">${PARTS.map(
        (id) => `<section id="part-${id}" data-part="${id}"><h2 class="parth"><span>${esc(t(PART_SHORT[id]))}</span><small></small></h2>${
          isEmptyPart(s[id])
            ? `<p class="building">${esc(t('partBuilding'))}</p>`
            : s[id].modules.map((m) => `<a class="mod" id="m-${esc(m.id)}" data-module="${esc(m.id)}" href="#/${s.id}?m=${esc(m.id)}"><span></span><small></small></a>`).join('')
        }</section>`,
      ).join('')}</nav>
    </aside>
    <main class="ovmain"><p class="sr" role="status"></p><div id="omain"></div></main>`;
  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => wrap.querySelector<T>(sel)!;
  const main = $('.ovmain');
  main.append(footer());
  const input = $<HTMLInputElement>('#ofind');
  const menu = $<HTMLButtonElement>('.tmenu');
  const nav = $('#onav');
  const all: { part: PartId; m: ModuleMeta }[] = PARTS.flatMap((part) => s[part].modules.map((m) => ({ part, m })));
  let cur = all[0];

  const card = (e: CatalogEntry, q: string) => {
    const rv = reviewOf(s, e.module, e.id).status;
    const inner = `<span class="code">${esc(e.code)}</span><span class="nm">${marked(reactionName(e), q)}${rv === 'unreviewed' ? '' : `<span class="rev rev-${rv}">${esc(t(`review_${rv}`))}</span>`}</span><small>${esc(!isImplemented(s, e) ? t('pending') : e.level ? t(LEVEL_KEY[e.level]) : '')}</small>`;
    return `<li data-review="${rv}" data-level="${e.level ?? ''}">${isImplemented(s, e) ? `<a href="${reactionHref(s, e)}">${inner}</a>` : `<span class="na">${inner}</span>`}</li>`;
  };
  const recentHtml = () => {
    const rec = recentItems(s);
    if (!rec.length) return '';
    const short = (e: CatalogEntry) => reactionName(e).split('（')[0] || reactionName(e);
    return `<div class="recent"><span>${esc(tt('recent'))}</span>${rec.map((e) => `<a href="${reactionHref(s, e)}" title="${esc(reactionName(e))}">${esc(short(e))}</a>`).join('')}<button type="button" id="rclear">${esc(tt('clear'))}</button></div>`;
  };

  const render = () => {
    const f: Filter = { q: input.value, ...chosen };
    const on = searching(f.q);
    const hits = all.map((x) => ({ ...x, items: itemsOf(s, x.part, x.m, f) }));
    // directory: numbers of matching items; the entries stay in place so that the keyboard focus is kept
    for (const id of PARTS) {
      const n = nav.querySelector(`#part-${id} .parth small`)!;
      n.textContent = isEmptyPart(s[id]) ? '' : String(hits.filter((x) => x.part === id).reduce((a, x) => a + x.items.length, 0));
    }
    hits.forEach((x) => {
      const a = nav.querySelector<HTMLElement>(`#m-${CSS.escape(x.m.id)}`)!;
      a.querySelector('span')!.innerHTML = marked(moduleName(x.m), f.q);
      a.querySelector('small')!.textContent = String(x.items.length);
      a.classList.toggle('zero', !x.items.length);
      if (!on && x.m === cur.m) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    menu.querySelector('span')!.textContent = `${t(PART_SHORT[cur.part])} › ${moduleName(cur.m)}`;
    let status: string;
    let h = recentHtml();
    if (on) {
      const n = hits.reduce((a, x) => a + x.items.length, 0);
      status = n ? tt('found', { n }) : tt('none');
      h += `<h1>“${esc(f.q.trim())}”</h1><p class="lead">${esc(status)}</p>${hits
        .filter((x) => x.items.length)
        .map((x) => `<section class="ohit"><h2>${esc(t(PART_SHORT[x.part]))} › ${marked(moduleName(x.m), f.q)} <small>${x.items.length}</small></h2><ol class="cards">${x.items.map((e) => card(e, f.q)).join('')}</ol></section>`)
        .join('')}`;
    } else {
      const own = hits.find((x) => x.m === cur.m)!.items;
      const xl = s[cur.part].catalog.filter((e) => e.module !== cur.m.id && e.crossLinks.includes(cur.m.id));
      status = `${t(PART_SHORT[cur.part])} · ${t('nItems', { n: own.length })}`;
      h += `<h1>${esc(moduleName(cur.m))}</h1><p class="lead">${esc(status)}</p>${own.length ? `<ol class="cards">${own.map((e) => card(e, '')).join('')}</ol>` : `<p class="building" id="onone">${esc(t('noMatchFilter'))}</p>`}${
        xl.length
          ? `<p class="xl">${esc(t('related'))}${xl.map((e) => (isImplemented(s, e) ? `<a href="${reactionHref(s, e)}">${esc(reactionName(e))}</a>` : `<span>${esc(reactionName(e))} (${esc(t('pending'))})</span>`)).join(t('listSep'))}</p>`
          : ''
      }`;
      status = `${moduleName(cur.m)}: ${status}`;
    }
    $('#omain').innerHTML = h;
    main.querySelector('[role="status"]')!.textContent = status;
  };
  const openMenu = (on: boolean) => {
    nav.classList.toggle('open', on);
    menu.setAttribute('aria-expanded', String(on));
  };
  const toTop = () => {
    main.scrollTop = 0;
    window.scrollTo(0, 0);
  };
  /** module and search text given in the address */
  const show = (q: URLSearchParams) => {
    const m = all.find((x) => x.m.id === q.get('m'));
    cur = m ?? all[0];
    input.value = q.get('q') ?? '';
    render();
    toTop();
    const a = nav.querySelector<HTMLElement>('[aria-current]');
    if (a && nav.clientHeight) {
      const r = a.getBoundingClientRect();
      const b = nav.getBoundingClientRect();
      if (r.top < b.top || r.bottom > b.bottom) nav.scrollTop += r.top - b.top - b.height / 3;
    }
  };

  input.addEventListener('input', () => {
    render();
    toTop();
    // the search stays in the address, so that "back" from an item returns to the results
    const p = new URLSearchParams();
    if (cur !== all[0]) p.set('m', cur.m.id);
    if (searching(input.value)) p.set('q', input.value.trim());
    try {
      history.replaceState(history.state, '', `#/${s.id}${p.size ? `?${p}` : ''}`);
    } catch {
      /* too many changes in a short time: the address keeps the previous text */
    }
  });
  input.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' || ev.isComposing || !searching(input.value)) return;
    const a = $('#omain').querySelector<HTMLAnchorElement>('.cards a');
    if (a) location.hash = a.getAttribute('href')!;
  });
  wireChips($('#lchips'), render);
  $<HTMLSelectElement>('#rfilter').addEventListener('change', (ev) => {
    chosen.review = (ev.target as HTMLSelectElement).value as Filter['review'];
    render();
  });
  menu.addEventListener('click', () => openMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', (ev) => {
    const a = (ev.target as HTMLElement).closest<HTMLAnchorElement>('a.mod');
    if (!a) return;
    openMenu(false);
    // the address may already name this module (then no navigation follows)
    show(new URLSearchParams({ m: a.dataset.module! }));
  });
  $('#omain').addEventListener('click', (ev) => {
    if ((ev.target as HTMLElement).id !== 'rclear') return;
    clearRecent(s);
    render();
    input.focus({ preventScroll: true });
  });
  const off = slashKey(input);
  show(query);

  return {
    kind,
    update(_p, q) {
      show(q);
    },
    destroy() {
      off();
      destroy();
    },
  };
}
