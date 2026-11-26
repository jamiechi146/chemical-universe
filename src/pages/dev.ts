// Example pages for shared infrastructure (#/dev/<name>). Not linked from the site navigation and not part
// of any catalogue; they show that a piece of infrastructure works and are exercised by the e2e tests.
import 'katex/dist/katex.min.css';
import demoNote from '../../tests/fixtures/notes/demo.md?note';
import { esc } from '../dom.ts';
import { t } from '../i18n/index.ts';
import { footer, topbar } from './chrome.ts';
import { markTerms } from '../glossary.ts';
import { knowledgePage } from './knowledge.ts';
import demoKnowledge from '../knowledge/demo.ts';
import type { Page } from '../router.ts';

export const DEV_PAGES = ['markdown', 'knowledge'] as const;

export function devPage(root: HTMLElement, name: string): Page {
  if (name === 'knowledge') {
    // the knowledge-page framework with its first visualization type (example item, not in a catalogue)
    return knowledgePage(root, {
      section: { href: '#/dev/knowledge', label: t('devKnowledge') },
      items: [{ id: demoKnowledge.id, title: demoKnowledge.title, href: '#/dev/knowledge' }],
      item: demoKnowledge,
    });
  }
  const bar = topbar(undefined, { href: `#/dev/${name}`, label: t('devPage') });
  const page = document.createElement('div');
  page.className = 'page';
  page.appendChild(bar.el);
  const wrap = document.createElement('div');
  wrap.className = 'wrap';
  if (name === 'markdown') {
    wrap.innerHTML =
      `<h1>${esc(t('devMarkdown'))}</h1><p class="lead">${esc(t('devPage'))}</p>` +
      `<article class="note-body">${demoNote.html}</article>` +
      `<h2>${esc(t('devIssues'))}</h2><ul class="dev-issues">${demoNote.issues.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
  } else {
    wrap.innerHTML = `<div class="notyet"><h2>${esc(t('notFound'))}</h2></div>`;
  }
  markTerms([wrap.querySelector<HTMLElement>('.note-body')]);
  page.appendChild(wrap);
  page.appendChild(footer());
  root.appendChild(page);
  document.title = `${t('devPage')} · CHEMICAL UNIVERSE`;
  return {
    kind: 'dev:' + name,
    destroy() {
      bar.destroy();
      page.remove();
    },
  };
}
