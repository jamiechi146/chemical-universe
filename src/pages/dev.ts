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
import { describe, mountEditor, sameStructure } from '../chem/structure.ts';
import type { Page } from '../router.ts';

export const DEV_PAGES = ['markdown', 'knowledge', 'structure'] as const;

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
  } else if (name === 'structure') {
    structureDemo(wrap);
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
      cleanup.forEach((f) => f());
      cleanup.length = 0;
      bar.destroy();
      page.remove();
    },
  };
}

const cleanup: (() => void)[] = [];

/** SMILES → 2D structure, canonical form and stereocentres; structure editor; identity check */
function structureDemo(wrap: HTMLElement) {
  wrap.innerHTML = `<h1>${esc(t('devStructure'))}</h1><p class="lead">${esc(t('devPage'))}</p>
    <div class="sdemo">
      <section class="spanel"><label class="sfield">SMILES <input id="smi" value="C[C@H](O)CC" spellcheck="false" autocomplete="off"></label>
        <div id="sview" class="sview" role="img" aria-label="${esc(t('strDepiction'))}"></div>
        <dl class="sinfo"><dt>${esc(t('strFormula'))}</dt><dd id="sform"></dd><dt>${esc(t('strCanonical'))}</dt><dd id="scan"></dd><dt>${esc(t('strStereo'))}</dt><dd id="sst"></dd></dl>
        <p class="building" id="serr" hidden></p></section>
      <section class="spanel"><h2>${esc(t('strEditor'))}</h2><div id="sedit" class="sedit"></div><p class="note">${esc(t('strEditorNote'))}</p></section>
      <section class="spanel"><h2>${esc(t('strCompare'))}</h2>
        <label class="sfield">A <input id="cmpA" value="OC(C)CC" spellcheck="false"></label>
        <label class="sfield">B <input id="cmpB" value="CCC(C)O" spellcheck="false"></label>
        <p id="cmpR" aria-live="polite"></p></section>
    </div>`;
  const $ = <T extends HTMLElement>(id: string) => wrap.querySelector<T>('#' + id)!;
  let editor: Awaited<ReturnType<typeof mountEditor>> | null = null;
  let alive = true;
  cleanup.push(() => {
    alive = false;
    editor?.destroy();
  });
  const show = async (smiles: string, fromEditor = false) => {
    const d = await describe(smiles);
    if (!alive) return;
    $('serr').hidden = d.ok;
    $('serr').textContent = d.ok ? '' : t('strInvalid');
    if (!d.ok) return;
    $('sview').innerHTML = d.svg;
    $('sform').textContent = d.formula;
    $('scan').textContent = d.smiles;
    $('sst').textContent = d.stereo.length ? d.stereo.join(', ') : '—';
    if (!fromEditor) editor?.set(smiles);
  };
  const compare = async () => {
    const r = await sameStructure($<HTMLInputElement>('cmpA').value, $<HTMLInputElement>('cmpB').value);
    if (alive) $('cmpR').textContent = r === null ? t('strInvalid') : r ? t('strSame') : t('strDifferent');
  };
  $<HTMLInputElement>('smi').addEventListener('input', (e) => void show((e.target as HTMLInputElement).value));
  $<HTMLInputElement>('cmpA').addEventListener('input', () => void compare());
  $<HTMLInputElement>('cmpB').addEventListener('input', () => void compare());
  void mountEditor($('sedit'), $<HTMLInputElement>('smi').value, (smi) => {
    $<HTMLInputElement>('smi').value = smi;
    void show(smi, true);
  }).then((ed) => {
    if (alive) editor = ed;
    else ed.destroy();
  });
  void show($<HTMLInputElement>('smi').value);
  void compare();
}
