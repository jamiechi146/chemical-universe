// Site-wide search over every registered subject's catalog (Chinese name, English name,
// named reactions, id, code, substrate).
import { PARTS, SUBJECTS, isImplemented, reactionHref, type PartId, type Subject } from './registry.ts';
import type { CatalogEntry } from './data/organic/catalog-types.ts';
import { esc } from './dom.ts';
import { allReactionNames, lang, moduleName, reactionName, subjectNames, t } from './i18n/index.ts';
import { TERMS, termPair } from './glossary.ts';
import { SECTIONS } from './data/tables/registry.ts';
import { PATHS } from './data/paths/index.ts';
import { CONST_PICKS } from './data/tables/constants/picks.ts';
import { PKA_PICKS } from './data/tables/equilibria/pka-picks.ts';
import { KSP_PICKS } from './data/tables/equilibria/ksp-picks.ts';
import { AQUA_PICKS } from './data/tables/equilibria/aqua-picks.ts';
import { LIGANDS } from './data/tables/equilibria/stability-picks.ts';
import { COUPLE_PICKS } from './data/tables/electrochemistry/couple-picks.ts';
import { CRYSTAL_PICKS, ION_PICKS } from './data/tables/structure/lattice-picks.ts';
import { coupleName, plain } from './tables/half-reactions.ts';
import { ELEMENT_NAMES } from './data/tables/elements/names.generated.ts';

/** lower-case and drop spaces / hyphens / dashes / primes so "diels alder" matches "Diels–Alder" */
export const norm = (s: string) => s.toLowerCase().replace(/[\s\-–—_·'′’()（）]/g, '');

export interface Hit { s: Subject; e: CatalogEntry; part: PartId; score: number }

export function searchAll(q: string, limit = 30): Hit[] {
  const n = norm(q);
  if (!n) return [];
  const hits: Hit[] = [];
  for (const s of SUBJECTS) for (const part of PARTS) {
    const mod = Object.fromEntries(s[part].modules.map((m) => [m.id, m.zh + ' ' + moduleName(m)]));
    for (const e of s[part].catalog) {
      // names in every language are searchable, whatever the interface language
      const names = allReactionNames(e).map(norm);
      let score = 0;
      if (norm(e.id) === n || norm(e.code) === n) score = 100;
      else if (names.some((x) => x.startsWith(n))) score = 80;
      else if (names.some((x) => x.includes(n))) score = 60;
      else if (norm(e.id).includes(n)) score = 50;
      else if (norm(e.substrate).includes(n)) score = 30;
      else if (norm(mod[e.module] ?? '').includes(n)) score = 10;
      if (score) hits.push({ s, e, part, score: score + (isImplemented(s, e) ? 5 : 0) });
    }
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** glossary terms matching the query (any language or synonym) */
export function searchTerms(q: string, limit = 8) {
  const n = norm(q);
  if (!n) return [];
  return TERMS.map((x) => {
    const forms = [x.zh, x.en, x.ja.text, x.fi.text, ...x.synonyms].map(norm);
    const score = forms.some((f) => f === n) ? 3 : forms.some((f) => f.startsWith(n)) ? 2 : forms.some((f) => f.includes(n)) ? 1 : 0;
    return { x, score };
  })
    .filter((h) => h.score)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((h) => h.x);
}

/** data tables that can be opened, and chemical elements (symbol, atomic number, English or Chinese name) */
export function searchData(q: string, limit = 6): { href: string; name: string; where: string }[] {
  const n = norm(q);
  if (!n) return [];
  const zh = lang() === 'zh';
  const pick = (x: { zh: string; en: string }) => (zh ? x.zh : x.en);
  const hits: { href: string; name: string; where: string; score: number }[] = [];
  for (const s of SECTIONS)
    for (const x of s.tables) {
      if (!x.ready) continue;
      const forms = [x.zh, x.en, x.id].map(norm);
      const score = forms.some((f) => f.startsWith(n)) ? 3 : forms.some((f) => f.includes(n)) ? 2 : 0;
      if (score) hits.push({ href: `#/data/${s.id}/${x.id}`, name: pick(x), where: `${t('dataTables')} · ${pick(s)}`, score });
    }
  ELEMENT_NAMES.forEach(([sym, en, cn], i) => {
    const score = norm(sym) === n || cn === q.trim() || en === n ? 4 : String(i + 1) === n ? 3 : n.length > 2 && en.startsWith(n) ? 1 : 0;
    if (score) hits.push({ href: `#/data/elements/${sym}`, name: `${sym} · ${zh ? `${cn}（${en}）` : `${en} (${cn})`}`, where: `${t('dataTables')} · ${pick(SECTIONS[0])}`, score });
  });
  // learning paths
  if (n.length > 1)
    for (const p of PATHS) {
      const f = [p.zh, p.en, t('paths')].map(norm);
      if (f.some((x) => x.includes(n))) hits.push({ href: `#/paths/${p.id}`, name: pick(p), where: t('paths'), score: 2.5 });
    }
  // rows of the tables: compounds with a pKa, physical constants
  const row = (name: string, en: string, path: string, sec: string, ...also: string[]) => {
    const f = [name, en, ...also].map(norm);
    const score = f.includes(n) ? 3 : f.some((x) => x.startsWith(n)) ? 2 : f.some((x) => x.includes(n)) ? 1 : 0;
    const s = SECTIONS.find((x) => x.id === sec)!;
    const tab = s.tables.find((x) => x.id === path)!;
    if (score) hits.push({ href: `#/data/${sec}/${path}?q=${encodeURIComponent(name)}`, name: name === en ? name : zh ? `${name}（${en}）` : `${en} (${name})`, where: `${t('dataTables')} · ${pick(s)} · ${pick(tab)}`, score: score - 0.5 });
  };
  if (n.length > 1) {
    for (const p of PKA_PICKS) row(p.zh, p.en, 'pka-water', 'equilibria');
    for (const p of new Map(KSP_PICKS.map((x) => [x.zh, x])).values()) row(p.zh, p.en, 'solubility-products', 'equilibria');
    for (const p of AQUA_PICKS) row(p.zh, p.en, 'aqua-ion-pka', 'equilibria');
    for (const l of Object.values(LIGANDS)) row(l.zh, l.en, 'stability-constants', 'equilibria');
    for (const c of new Set(COUPLE_PICKS.map(coupleName))) row(c, c, 'standard-potentials', 'electrochemistry', plain(c));
    for (const p of CRYSTAL_PICKS) row(p.zh, p.en, 'lattice-enthalpies', 'structure', p.solid, plain(p.solid));
    for (const p of ION_PICKS) row(p.zh, p.en, 'lattice-enthalpies', 'structure');
    for (const c of CONST_PICKS) row(c[3], c[1], 'constants', 'constants');
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** header search box with a dropdown of results; returns its root element */
export function searchBox(placeholder = t('searchPh')): HTMLElement {
  const root = document.createElement('div');
  root.className = 'gsearch';
  root.setAttribute('role', 'search');
  root.innerHTML = `<input type="search" placeholder="${esc(placeholder)}" aria-label="${t('searchAria')}" autocomplete="off"><div class="res" role="listbox" hidden></div>`;
  const input = root.querySelector('input')!;
  const res = root.querySelector<HTMLDivElement>('.res')!;
  let sel = -1;
  const render = () => {
    const hits = searchAll(input.value);
    sel = -1;
    if (!input.value.trim()) {
      res.hidden = true;
      return;
    }
    res.hidden = false;
    const terms = searchTerms(input.value);
    const data = searchData(input.value);
    if (!hits.length && !terms.length && !data.length) {
      res.innerHTML = `<div class="empty">${t('noHits')}</div>`;
      return;
    }
    const dataHtml = data
      .map((d) => `<a class="hit" role="option" href="${esc(d.href)}"><span class="code"></span><span class="nm">${esc(d.name)}</span><span class="md">${esc(d.where)}</span></a>`)
      .join('');
    const termHtml = terms
      .map((x) => {
        const [a, b] = termPair(x);
        return `<a class="hit" role="option" href="#/glossary?q=${encodeURIComponent(x.id)}"><span class="code"></span><span class="nm">${esc(a.text)} · ${esc(b.text)}</span><span class="md">${esc(t('glossary'))}</span></a>`;
      })
      .join('');
    // an exact element symbol or name goes first ("Pd", "钯"); other data hits follow the reactions
    const rest = hits
      .map(({ s, e, part }) => {
        const mm = s[part].modules.find((m) => m.id === e.module);
        // location: library · subject · part · module
        const mz = [t('library'), subjectNames(s.id, s)[0], t(part === 'reactions' ? 'partShortReactions' : 'partShortKnowledge'), mm ? moduleName(mm) : e.module].join(' · ');
        const ok = isImplemented(s, e);
        return `<a class="hit" role="option" href="${reactionHref(s, e)}"><span class="code">${esc(e.code)}</span><span class="nm">${esc(reactionName(e))}</span><span class="md">${esc(mz)}</span>${ok ? '' : `<span class="badge">${t('pending')}</span>`}</a>`;
      })
      .join('');
    const exact = ELEMENT_NAMES.some(([s, en, cn]) => [norm(s), en, cn].includes(norm(input.value)));
    res.innerHTML = exact ? dataHtml + rest + termHtml : rest + dataHtml + termHtml;
  };
  const items = () => [...res.querySelectorAll<HTMLAnchorElement>('.hit')];
  const mark = () => items().forEach((a, i) => a.setAttribute('aria-selected', String(i === sel)));
  input.addEventListener('input', render);
  input.addEventListener('focus', render);
  input.addEventListener('keydown', (e) => {
    const L = items();
    if (e.key === 'ArrowDown' && L.length) {
      e.preventDefault();
      sel = (sel + 1) % L.length;
      mark();
    } else if (e.key === 'ArrowUp' && L.length) {
      e.preventDefault();
      sel = (sel - 1 + L.length) % L.length;
      mark();
    } else if (e.key === 'Enter') {
      const a = L[sel >= 0 ? sel : 0];
      if (a) {
        location.hash = a.getAttribute('href')!;
        input.blur();
        res.hidden = true;
      }
    } else if (e.key === 'Escape') {
      res.hidden = true;
      input.blur();
    }
  });
  res.addEventListener('click', () => {
    res.hidden = true;
    input.value = '';
  });
  document.addEventListener('pointerdown', (e) => {
    if (!root.contains(e.target as Node)) res.hidden = true;
  });
  return root;
}
