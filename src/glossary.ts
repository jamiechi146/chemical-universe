// Glossary at run time: all terms (src/data/glossary/<subject>.ts), the forms to show for the current
// interface language, and hover / click cards on the first occurrence of each term in rendered text.
import type { Term } from './data/glossary/types.ts';
import { esc } from './dom.ts';
import { lang, reactionName, t, type Lang } from './i18n/index.ts';
import { entryByPath, subjectById } from './registry.ts';

const MODS = import.meta.glob('./data/glossary/*.ts', { eager: true }) as Record<string, { TERMS?: Term[]; NOT_TERMS?: string[] }>;
export const TERMS: Term[] = Object.values(MODS).flatMap((m) => m.TERMS ?? []);
/** phrases that contain a term but mean something else ("酰亚胺" is not an imine): never marked */
const NOT_TERMS = Object.values(MODS).flatMap((m) => m.NOT_TERMS ?? []);
export const termById = (id: string) => TERMS.find((x) => x.id === id);

export interface Form {
  text: string;
  verified: boolean;
}

/** the term in a language; ja / fi carry their verification flag */
export function termIn(term: Term, l: Lang): Form {
  if (l === 'zh') return { text: term.zh, verified: true };
  if (l === 'en') return { text: term.en, verified: true };
  return { text: term[l].text, verified: term[l].verified };
}

/** forms shown together: the current language plus English (English interface: English plus Chinese) */
export function termPair(term: Term): [Form, Form] {
  const l = lang();
  return l === 'en' ? [termIn(term, 'en'), termIn(term, 'zh')] : [termIn(term, l), termIn(term, 'en')];
}

/** links to the related library items, shown by name */
export const relatedHtml = (term: Term) =>
  term.related
    .map((r) => {
      const [subj, mod, item] = r.split('/');
      const s = subjectById(subj);
      const e = s && entryByPath(s, mod, item);
      return `<a href="#/${esc(r)}">${esc(e ? reactionName(e) : r)}</a>`;
    })
    .join(' · ');

const tbd = () => `<span class="tbd">${esc(t('tbd'))}</span>`;
export const pairHtml = (term: Term) =>
  termPair(term)
    .map((f, i) => `<span class="${i ? 'tsub' : 'tmain'}">${esc(f.text)}${f.verified ? '' : ' ' + tbd()}</span>`)
    .join(' ');

/* ---------- marking the first occurrence of each term ---------- */
// matched forms: Chinese, English, the interface language and every synonym, longest first (so a longer term wins
// over a shorter one). Japanese forms are left out of other languages: some read as ordinary Chinese words.
let matcher: { lang: Lang; re: RegExp; byForm: Map<string, Term> } | null = null;
function getMatcher() {
  const l = lang();
  if (matcher?.lang === l) return matcher;
  const byForm = new Map<string, Term>();
  for (const term of TERMS) {
    for (const f of [term.zh, term.en, ...(l === 'ja' || l === 'fi' ? [term[l].text] : []), ...term.synonyms]) {
      const k = f.toLowerCase();
      // Latin forms need at least 4 characters, so symbols and formulas are not matched
      if (!f || (/^[\x00-\x7f]+$/.test(f) && f.length < 4) || byForm.has(k)) continue;
      byForm.set(k, term);
    }
  }
  const forms = [...byForm.keys(), ...NOT_TERMS.map((x) => x.toLowerCase())].sort((a, b) => b.length - a.length).map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  matcher = { lang: l, re: new RegExp(forms.join('|'), 'giu'), byForm };
  return matcher;
}

const SKIP = 'button,a,code,pre,.katex,.badge,.tbd,.disp,.rev,.term,svg,script,style';
const latinWordChar = (c: string | undefined) => !!c && /[A-Za-z0-9_-]/.test(c);

/** wrap the first occurrence of each term in the given containers (in order) with a focusable marker */
export function markTerms(containers: (HTMLElement | null)[]) {
  if (!TERMS.length) return;
  const { re, byForm } = getMatcher();
  const seen = new Set<string>();
  for (const box of containers) {
    if (!box) continue;
    // remove earlier markers (the container may have been partly re-rendered)
    box.querySelectorAll('span.term').forEach((m) => m.replaceWith(document.createTextNode(m.textContent ?? '')));
    box.normalize();
    const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    for (const node of nodes) {
      const text = node.data;
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      let last = 0;
      const frag = document.createDocumentFragment();
      while ((m = re.exec(text))) {
        const term = byForm.get(m[0].toLowerCase());
        if (!term || seen.has(term.id)) continue;
        // Latin forms only as whole words
        if (/^[\x00-\x7f]/.test(m[0]) && (latinWordChar(text[m.index - 1]) || latinWordChar(text[m.index + m[0].length]))) continue;
        seen.add(term.id);
        frag.append(text.slice(last, m.index));
        const mark = document.createElement('span');
        mark.className = 'term';
        mark.tabIndex = 0;
        mark.dataset.term = term.id;
        mark.setAttribute('role', 'button');
        mark.setAttribute('aria-describedby', 'termcard');
        mark.textContent = m[0];
        frag.append(mark);
        last = m.index + m[0].length;
      }
      if (last) {
        frag.append(text.slice(last));
        node.replaceWith(frag);
      }
    }
  }
}

/* ---------- the card (one per document) ---------- */
let card: HTMLElement | null = null;
let hideTimer = 0;

function cardEl(): HTMLElement {
  if (card && document.body.contains(card)) return card;
  card = document.createElement('div');
  card.id = 'termcard';
  card.className = 'termcard';
  card.setAttribute('role', 'tooltip');
  card.hidden = true;
  card.addEventListener('pointerenter', () => clearTimeout(hideTimer));
  card.addEventListener('pointerleave', () => hide());
  document.body.appendChild(card);
  return card;
}

function show(mark: HTMLElement) {
  const term = termById(mark.dataset.term ?? '');
  if (!term) return;
  clearTimeout(hideTimer);
  const c = cardEl();
  const links = relatedHtml(term);
  c.innerHTML =
    `<div class="tc-name">${pairHtml(term)}</div><p class="tc-def">${esc(term.def)}</p>` +
    (links ? `<p class="tc-rel"><b>${esc(t('termRelated'))}</b> ${links}</p>` : '') +
    `<p class="tc-more"><a href="#/glossary?q=${encodeURIComponent(term.id)}">${esc(t('glossary'))}</a></p>`;
  c.hidden = false;
  const r = mark.getBoundingClientRect();
  const w = Math.min(320, window.innerWidth - 16);
  c.style.width = `${w}px`;
  c.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + window.scrollX}px`;
  const below = r.bottom + 6 + c.offsetHeight < window.innerHeight;
  c.style.top = `${(below ? r.bottom + 6 : r.top - 6 - c.offsetHeight) + window.scrollY}px`;
}

function hide(delay = 200) {
  clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => {
    if (card) card.hidden = true;
  }, delay);
}

let wired = false;
/** hover, focus and click handling for term markers anywhere in the document (installed once) */
export function wireTermCards() {
  if (wired) return;
  wired = true;
  const markOf = (e: Event) => (e.target as Element | null)?.closest?.('span.term') as HTMLElement | null;
  document.addEventListener('pointerover', (e) => {
    const m = markOf(e);
    if (m) show(m);
  });
  document.addEventListener('pointerout', (e) => {
    if (markOf(e)) hide();
  });
  document.addEventListener('focusin', (e) => {
    const m = markOf(e);
    if (m) show(m);
  });
  document.addEventListener('focusout', (e) => {
    if (markOf(e)) hide();
  });
  document.addEventListener('click', (e) => {
    const m = markOf(e);
    if (m) show(m);
    else if (card && !card.contains(e.target as Node)) card.hidden = true;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && card) card.hidden = true;
  });
  window.addEventListener('hashchange', () => {
    if (card) card.hidden = true;
  });
}
