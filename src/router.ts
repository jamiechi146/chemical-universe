// Hash router: #/  ·  #/library  ·  #/about  ·  #/data/...  ·  #/paths/...  ·  #/<subject>[?m=<module>]  ·  #/<subject>/<module>/<item>
// Reserved section words (RESERVED) are matched before subjects; sections not built yet show a placeholder.
import { RESERVED, partOfModule, subjectById } from './registry.ts';
import { homePage } from './pages/home.ts';
import { libraryPage } from './pages/library.ts';
import { aboutPage, buildingPage, errataPage } from './pages/about.ts';
import { glossaryPage } from './pages/glossary.ts';
import { pathsPage } from './pages/paths.ts';
import { wireTermCards } from './glossary.ts';
import { overviewPage } from './pages/overview.ts';
import { esc } from './dom.ts';
import { LANG_EVENT, t } from './i18n/index.ts';

export interface Page {
  /** pages of the same kind are updated in place instead of re-mounted */
  kind: string;
  update?(params: string[], query: URLSearchParams): void;
  destroy(): void;
}

export function parseHash(h: string): { parts: string[]; query: URLSearchParams } {
  const raw = h.replace(/^#\/?/, '');
  const [path, qs] = raw.split('?');
  const parts = path
    .split('/')
    .filter(Boolean)
    .map((p) => decodeURIComponent(p));
  return { parts, query: new URLSearchParams(qs ?? '') };
}

export function startRouter(root: HTMLElement) {
  wireTermCards();
  let page: Page | null = null;
  let nav = 0;
  const render = (force = false) => {
    const token = ++nav;
    const { parts, query } = parseHash(location.hash);
    const reserved = parts[0] && RESERVED.includes(parts[0]);
    const subj = parts[0] && !reserved ? subjectById(parts[0]) : undefined;
    let kind = 'home';
    let params: string[] = [];
    if (parts.length === 0) kind = 'home';
    else if (reserved) {
      // built sections are single pages for now; every other section word shows the placeholder
      if (['library', 'about', 'errata', 'glossary'].includes(parts[0])) kind = parts.length === 1 ? parts[0] : 'missing';
      else if (parts[0] === 'paths') kind = `paths:${parts.slice(1).join('/')}`;
      else if (parts[0] === 'data') kind = `data:${parts.slice(1).join('/')}?${query}`;
      else if (parts[0] === 'dev') kind = parts.length === 2 ? 'dev:' + parts[1] : 'missing';
      else kind = 'building';
    }
    else if (!subj) kind = 'missing';
    else if (parts.length === 1) kind = 'overview:' + subj.id;
    else if (parts.length === 3 && partOfModule(subj, parts[1]) !== 'knowledge') {
      // reaction modules (and unknown modules, which the reaction page reports as not found)
      kind = 'reaction:' + subj.id;
      params = [parts[1], parts[2]];
    } else if (parts.length === 3) {
      kind = 'knowledge:' + subj.id;
      params = [parts[1], parts[2]];
    } else kind = 'missing';

    if (!force && page && page.kind === kind && page.update) {
      page.update(params, query);
      return;
    }
    page?.destroy();
    page = null;
    root.innerHTML = '';
    window.scrollTo(0, 0);
    document.title = 'CHEMICAL UNIVERSE';
    if (kind === 'home') page = homePage(root);
    else if (kind === 'library') page = libraryPage(root);
    else if (kind === 'about') page = aboutPage(root);
    else if (kind === 'errata') page = errataPage(root);
    else if (kind === 'glossary') page = glossaryPage(root, query);
    else if (kind.startsWith('paths:')) page = pathsPage(root, parts.slice(1));
    else if (kind === 'building') page = buildingPage(root);
    else if (kind.startsWith('data:')) {
      // the data tables (element data, periodic table) are a separate chunk
      root.innerHTML = `<div class="notyet">${t('loading')}</div>`;
      page = { kind: 'loading', destroy() {} };
      import('./pages/data.ts').then(
        (m) => {
          if (token !== nav) return;
          root.innerHTML = '';
          page = m.dataPage(root, parts.slice(1), query);
        },
        (err) => {
          if (token === nav) root.innerHTML = `<div class="notyet"><h2>${t('loadFail')}</h2><p>${esc(String(err))}</p></div>`;
        },
      );
    }
    else if (kind.startsWith('dev:')) {
      // example pages load their own chunk (KaTeX styles, renderers, ...)
      page = { kind: 'loading', destroy() {} };
      import('./pages/dev.ts').then(
        (m) => {
          if (token !== nav) return;
          root.innerHTML = '';
          page = m.devPage(root, kind.slice(4));
        },
        (err) => {
          if (token === nav) root.innerHTML = `<div class="notyet"><h2>${t('loadFail')}</h2><p>${esc(String(err))}</p></div>`;
        },
      );
    }
    else if (kind.startsWith('overview:')) page = overviewPage(root, subj!, query);
    else if (kind.startsWith('reaction:')) {
      // the viewer (and three.js) is a separate chunk, loaded only when a reaction is opened
      root.innerHTML = `<div class="notyet">${t('loading')}</div>`;
      page = { kind: 'loading', destroy() {} };
      import('./pages/reaction.ts').then(
        (m) => {
          if (token !== nav) return;
          root.innerHTML = '';
          page = m.reactionPage(root, subj!, params[0], params[1]);
        },
        (err) => {
          if (token === nav) root.innerHTML = `<div class="notyet"><h2>${t('loadFail')}</h2><p>${esc(String(err))}</p></div>`;
        },
      );
    } else if (kind.startsWith('knowledge:')) {
      // knowledge pages (KaTeX, the visualization type) are separate chunks too
      root.innerHTML = `<div class="notyet">${t('loading')}</div>`;
      page = { kind: 'loading', destroy() {} };
      import('./pages/knowledge.ts').then(
        (m) => {
          if (token !== nav) return;
          root.innerHTML = '';
          page = m.knowledgeItemPage(root, subj!, params[0], params[1]);
        },
        (err) => {
          if (token === nav) root.innerHTML = `<div class="notyet"><h2>${t('loadFail')}</h2><p>${esc(String(err))}</p></div>`;
        },
      );
    } else {
      root.innerHTML = `<div class="notyet"><h2>${t('notFound')}</h2><p>${t('notFoundBody', { h: `<code>${esc(location.hash)}</code>` })}</p><p><a href="#/">${t('backHome')}</a></p></div>`;
      page = { kind: 'missing', destroy() {} };
    }
  };
  window.addEventListener('hashchange', () => render());
  // a language change re-mounts the current page in the new language
  window.addEventListener(LANG_EVENT, () => render(true));
  render();
}
