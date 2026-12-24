// Learning paths: #/paths (all paths, filter by level and subject) · #/paths/<path id>, and the box on item pages
// (prerequisites, the path the item is on, previous and next item, "learnt").
import { PATHS } from '../data/paths/index.ts';
import type { LearningPath } from '../data/paths/types.ts';
import { LEVELS, type CatalogEntry, type Level } from '../data/organic/catalog-types.ts';
import { REVIEW } from '../data/review.ts';
import { SUBJECTS, isImplemented, reactionHref, subjectById, type Subject } from '../registry.ts';
import { graphOf, isLearnt, ordered, outside, sequence, setLearnt, usedBy, type Graph } from '../paths.ts';
import { esc } from '../dom.ts';
import { lang, reactionName, subjectNames, t, type UiKey } from '../i18n/index.ts';
import { footer, topbar } from './chrome.ts';
import { statusBadge } from './review-badge.ts';
import { reportHref } from '../site.ts';
import { SECTIONS } from '../data/tables/registry.ts';
import { TABLES_OF_ITEM } from '../data/tables/item-links.ts';
import type { Page } from '../router.ts';

const LEVEL_KEY: Record<Level, UiKey> = { 'high-school': 'levelHS', undergraduate: 'levelUG', graduate: 'levelGR', doctoral: 'levelDR' };
const pathName = (p: LearningPath) => (lang() === 'zh' ? `${p.zh}（${p.en}）` : `${p.en} (${p.zh})`);
// one graph over every subject: prerequisites may lie in another subject
const GRAPH: Graph = graphOf(...SUBJECTS.flatMap((s) => [s.reactions.catalog, s.knowledge.catalog]));
const OWNER = new Map(SUBJECTS.flatMap((s) => [...s.reactions.catalog, ...s.knowledge.catalog].map((e) => [e.code, s] as const)));
const link = (e: CatalogEntry, s = OWNER.get(e.code)!) =>
  !isImplemented(s, e)
    ? `<span class="na">${esc(reactionName(e))}（${esc(t('pending'))}）</span>`
    : `<a href="${reactionHref(s, e)}"${isLearnt(s.id, e.code) ? ' class="known"' : ''}>${esc(reactionName(e))}</a>`;
const links = (codes: string[]) => codes.map((c) => link(GRAPH.get(c)!)).join(lang() === 'zh' || lang() === 'ja' ? '、' : ', ');
const mark = (s: Subject, e: CatalogEntry) => `<label class="learnt"><input type="checkbox" data-code="${e.code}"${isLearnt(s.id, e.code) ? ' checked' : ''} aria-label="${esc(`${t('pathDone')}: ${reactionName(e)}`)}"><span>${esc(t('pathDone'))}</span></label>`;
const done = (s: Subject, codes: string[]) => codes.filter((c) => isLearnt(s.id, c)).length;

function shell(root: HTMLElement, trail: { href?: string; label: string }[], title: string) {
  const bar = topbar(undefined, { href: '#/paths', label: t('paths') }, trail);
  const page = document.createElement('div');
  page.className = 'page';
  const wrap = document.createElement('div');
  wrap.className = 'wrap lpath';
  page.append(bar.el, wrap, footer());
  root.appendChild(page);
  document.title = `${title} · CHEMICAL UNIVERSE`;
  return { wrap, destroy: () => page.remove() };
}

function listPage(root: HTMLElement) {
  const s = shell(root, [], t('paths'));
  s.wrap.innerHTML = `<h1>${esc(t('paths'))}</h1><p class="lead">${esc(t('pathsLead'))}</p>
    <div class="ofilters"><label class="rfilter">${esc(t('levelFilter'))} <select id="plevel"><option value="">${esc(t('reviewAll'))}</option>${LEVELS.map((v) => `<option value="${v}">${esc(t(LEVEL_KEY[v]))}</option>`).join('')}</select></label>
    <label class="rfilter">${esc(t('subjectsAria'))} <select id="psubj"><option value="">${esc(t('allSubjects'))}</option>${SUBJECTS.map((x) => `<option value="${x.id}">${esc(subjectNames(x.id, x)[0])}</option>`).join('')}</select></label></div>
    <div class="plist"></div>`;
  const lv = s.wrap.querySelector<HTMLSelectElement>('#plevel')!;
  const sj = s.wrap.querySelector<HTMLSelectElement>('#psubj')!;
  const draw = () => {
    s.wrap.querySelector('.plist')!.innerHTML = SUBJECTS.filter((x) => !sj.value || x.id === sj.value)
      .map((x) => {
        const own = PATHS.filter((p) => p.subject === x.id);
        const shown = own.filter((p) => !lv.value || p.level === lv.value);
        // an organic doctoral filter has no path: no item of the catalogue first appears at that level
        const body = shown.length
          ? shown
              .map((p) => {
                const seq = sequence(GRAPH, p);
                return `<a class="pcardl" href="#/paths/${p.id}"><b>${esc(pathName(p))}</b>${p.status === 'draft' ? `<span class="badge">${esc(t('pathDraft'))}</span>` : ''}<small>${esc(t(LEVEL_KEY[p.level]))} · ${esc(t('pathItems', { n: seq.length }))} · ${esc(t('pathCount', { n: done(x, seq), m: seq.length }))}</small><span>${esc(p.desc)}</span></a>`;
              })
              .join('')
          : `<p class="building">${esc(own.length ? t('pathNone') : t('building'))}</p>`;
        return `<section class="dsec" data-subject="${x.id}"><h2>${esc(subjectNames(x.id, x)[0])}</h2>${body}</section>`;
      })
      .join('');
  };
  lv.addEventListener('change', draw);
  sj.addEventListener('change', draw);
  draw();
  return s;
}

function pathPage(root: HTMLElement, p: LearningPath) {
  const s = subjectById(p.subject)!;
  const g = GRAPH;
  const page = shell(root, [{ label: lang() === 'zh' ? p.zh : p.en }], p.zh);
  const seq = sequence(g, p);
  // what the path needs from elsewhere, grouped by the path it is learnt on (in the order of the path list)
  const need = outside(g, p);
  const groups = [...PATHS, undefined]
    .map((x) => ({ x, codes: need.filter((c) => PATHS.find((y) => y.stages.some((st) => st.items.includes(c))) === x) }))
    .filter((o) => o.codes.length);
  let n = 0;
  const item = (c: string) => {
    const e = g.get(c)!;
    const before = e.prerequisites ?? [];
    const after = usedBy(g, p, c);
    n++;
    return `<li id="step-${c}" data-code="${c}"><span class="pn">${n}</span><div class="pi"><div class="pt">${link(e)} <small>${esc(t(/-K\d/.test(e.code) ? 'partShortKnowledge' : 'partShortReactions'))}</small></div><p class="pw"></p>${after.length ? `<p><b>${esc(t('pathUsed'))}</b> ${links(after)}</p>` : ''}${before.length ? '' : `<p>${esc(t('pathStartHere'))}</p>`}</div>${mark(s, e)}</li>`;
  };
  page.wrap.innerHTML = `<h1>${esc(pathName(p))}${p.status === 'draft' ? ` <span class="badge">${esc(t('pathDraft'))}</span>` : ''}${statusBadge(REVIEW[`paths/${p.id}`])}</h1>
    <p class="lead">${esc(p.desc)}</p><p class="pcount"><b id="pdone" aria-live="polite"></b> <button type="button" class="btn" id="preset">${esc(t('pathReset'))}</button></p><p class="dnote">${esc(t('pathLocal'))}</p>
    ${need.length ? `<details class="pneed"${need.length < 12 ? ' open' : ''}><summary>${esc(t('pathOutside'))} <small>${esc(t('pathItems', { n: need.length }))}</small></summary><ul id="pneed"></ul></details>` : ''}
    <ol class="pstages">${p.stages.map((st, i) => `<li class="pstage"><h2><span>${i + 1}</span> ${esc(st.title)}</h2><p class="pwhy">${esc(st.why)}</p><ol class="psteps">${ordered(g, st.items).map(item).join('')}</ol></li>`).join('')}</ol>
    <p class="dreport"><a href="${esc(reportHref('chemistry-error', location.hash))}" target="_blank" rel="noopener" title="${esc(t('reportErrorTitle'))}">${esc(t('reportError'))}</a></p>`;
  const refresh = () => {
    page.wrap.querySelector('#pdone')!.textContent = t('pathCount', { n: done(s, seq), m: seq.length });
    page.wrap.querySelector<HTMLButtonElement>('#preset')!.hidden = !done(s, seq);
    const box = page.wrap.querySelector('#pneed');
    if (box) box.innerHTML = groups.map(({ x, codes }) => `<li>${x ? `<a class="pfrom" href="#/paths/${x.id}">${esc(lang() === 'zh' ? x.zh : x.en)}</a> ` : ''}${links(codes)}</li>`).join('');
    page.wrap.querySelectorAll<HTMLElement>('.psteps > li').forEach((li) => {
      const c = li.dataset.code!;
      const pre = g.get(c)!.prerequisites ?? [];
      li.classList.toggle('done', isLearnt(s.id, c));
      li.querySelector('.pw')!.innerHTML = pre.length ? `<b>${esc(t('pathNeeds'))}</b> ${links(pre)}` : '';
      li.querySelector<HTMLInputElement>('input')!.checked = isLearnt(s.id, c);
    });
  };
  page.wrap.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement;
    if (!el.dataset.code) return;
    setLearnt(s.id, el.dataset.code, el.checked);
    refresh();
  });
  page.wrap.querySelector('#preset')!.addEventListener('click', () => {
    seq.forEach((c) => setLearnt(s.id, c, false));
    refresh();
  });
  refresh();
  return page;
}

export function pathsPage(root: HTMLElement, path: string[]): Page {
  const p = PATHS.find((x) => x.id === path[0]);
  let s: { destroy(): void };
  if (!path.length) s = listPage(root);
  else if (p && path.length === 1) s = pathPage(root, p);
  else {
    const m = shell(root, [], t('notFound'));
    m.wrap.innerHTML = `<div class="notyet"><h2>${esc(t('notFound'))}</h2><p>${t('notFoundBody', { h: `<code>${esc(location.hash)}</code>` })}</p><p><a href="#/paths">${esc(t('paths'))}</a></p></div>`;
    s = m;
  }
  return { kind: `paths:${path.join('/')}`, destroy: () => s.destroy() };
}

/** box of an item page: prerequisites (unless the page lists them itself), path, neighbours and the learnt mark */
export function mountPathBox(box: HTMLElement, s: Subject, e: CatalogEntry, showPrereq: boolean) {
  const g = GRAPH;
  const p = PATHS.find((x) => x.subject === s.id && x.stages.some((st) => st.items.includes(e.code)));
  const pre = e.prerequisites ?? [];
  // items named in the catalogue's cross-link column (knowledge pages list them themselves)
  const related = (e.links ?? []).map((l) => l.split('/')[1]).filter((c) => g.has(c));
  const seq = p ? sequence(g, p) : [];
  const i = seq.indexOf(e.code);
  // data tables with rows about this item
  const tables = (TABLES_OF_ITEM[`${s.id}/${e.module}/${e.id}`] ?? []).map((x) => {
    const [sec, id] = x.split('/');
    const tab = SECTIONS.find((o) => o.id === sec)!.tables.find((o) => o.id === id)!;
    return `<a href="#/data/${x}">${esc(lang() === 'zh' ? tab.zh : tab.en)}</a>`;
  });
  const near = (c: string | undefined, k: UiKey) => (c ? `<p><b>${esc(t(k))}</b> ${link(g.get(c)!)}</p>` : '');
  box.innerHTML = `${showPrereq ? `<p><b>${esc(t('knPrereq'))}</b> ${pre.length ? links(pre) : '—'}</p>${related.length ? `<p><b>${esc(t('knLinks'))}</b> ${links(related)}</p>` : ''}` : ''}${
    p ? `<p><b>${esc(t('pathIn'))}</b> <a href="#/paths/${p.id}">${esc(lang() === 'zh' ? p.zh : p.en)}</a> ${esc(t('pathPos', { n: i + 1, m: seq.length }))}</p>${near(seq[i - 1], 'pathPrev')}${near(seq[i + 1], 'pathNext')}` : ''
  }${tables.length ? `<p class="ptabs"><b>${esc(t('dtTables'))}</b> ${tables.join(' · ')}</p>` : ''}${mark(s, e)}`;
  box.querySelector('input')!.addEventListener('change', (ev) => setLearnt(s.id, e.code, (ev.target as HTMLInputElement).checked));
}
