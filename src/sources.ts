// Sources of reaction pages: the book register plus one lazily loaded file per subject
// (src/data/<subject>/reaction-sources.ts, optional). Formatting for the "Sources" section of a reaction page.
import { esc } from './dom.ts';
import { t } from './i18n/index.ts';
import { BOOKS } from './data/sources/books.ts';
import { isBookRef, type ReactionSources, type SourceRef } from './data/sources/types.ts';

const FILES = import.meta.glob('./data/*/reaction-sources.ts') as Record<string, () => Promise<{ SOURCES: ReactionSources }>>;

/** references of one reaction ([] when the subject has no sources file or the reaction no entry) */
export async function reactionSources(subject: string, module: string, id: string): Promise<SourceRef[]> {
  const load = FILES[`./data/${subject}/reaction-sources.ts`];
  if (!load) return [];
  const { SOURCES } = await load();
  return SOURCES[`${module}/${id}`] ?? [];
}

/** one reference as HTML (book: authors, title, edition, publisher, year, chapter; paper: with a DOI link) */
export function sourceHtml(r: SourceRef): string {
  const tbd = r.status === 'tbd' ? ` <span class="tbd">${esc(t('srcTbd'))}</span>` : '';
  if (isBookRef(r)) {
    const b = BOOKS.find((x) => x.id === r.book);
    if (!b) return `<li>${esc(r.book)}${tbd}</li>`;
    const ch = b.toc.find((c) => c.n === r.chapter);
    const chapter = r.chapter === undefined ? (r.section ?? '') : `${t('srcChapter', { n: r.chapter })}${ch ? ` ${ch.title}` : ''}${r.section ? ` — ${r.section}` : ''}`;
    return `<li>${esc(b.authors)}, <i>${esc(b.title)}</i>, ${esc(b.edition)}, ${esc(b.publisher)}, ${b.year}. ${esc(chapter)}${tbd}</li>`;
  }
  return `<li>${esc(r.authors)}, <i>${esc(r.journal)}</i> ${r.year}, ${r.volume ? `${esc(r.volume)}, ` : ''}${esc(r.pages)}. <a href="https://doi.org/${encodeURI(r.doi)}" target="_blank" rel="noopener">doi:${esc(r.doi)}</a>${tbd}</li>`;
}

export const sourcesHtml = (refs: SourceRef[]) => (refs.length ? refs.map(sourceHtml).join('') : `<li class="tbd">${esc(t('knSourcePending'))}</li>`);
