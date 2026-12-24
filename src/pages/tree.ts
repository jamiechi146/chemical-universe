// Finding items inside one subject: the directory (part › module › item) with a search field and level buttons.
// The subject overview uses the filter helpers; item pages mount sideTree() as their left column.
// The chosen level and the unfolded modules live in memory only; recently opened items are kept in localStorage.
import { PARTS, isEmptyPart, isImplemented, partOfModule, reactionHref, reviewOf, type PartId, type Subject } from '../registry.ts';
import { LEVELS, type CatalogEntry, type Level, type ModuleMeta } from '../data/organic/catalog-types.ts';
import { REVIEW } from '../data/review.ts';
import { esc } from '../dom.ts';
import { norm } from '../search.ts';
import { allReactionNames, moduleName, reactionName, t, type UiKey } from '../i18n/index.ts';
import { NAMES } from '../i18n/names.ts';
import { dict } from '../i18n/local.ts';

export const tt = dict({
  zh: { dir: '目录', find: '在本学科里查找（按 / 键）', findAria: '在本学科里查找', menu: '切换模块', recent: '最近看过', clear: '清除', found: '找到 {n} 个条目', none: '没有找到。换个词，或把学段改成“全部”。', near: '上一条和下一条', prev: '上一条', next: '下一条' },
  en: { dir: 'Contents', find: 'Find in this subject (press /)', findAria: 'Find in this subject', menu: 'Change module', recent: 'Recently viewed', clear: 'Clear', found: '{n} items found', none: 'Nothing found. Try another word, or set the level to “All”.', near: 'Previous and next item', prev: 'Previous item', next: 'Next item' },
  ja: { dir: '目次', find: 'この科目内を検索（/ キー）', findAria: 'この科目内を検索', menu: 'モジュールを切り替え', recent: '最近見た項目', clear: '消去', found: '{n} 件見つかりました', none: '見つかりません。別の語を試すか、学習段階を「すべて」にしてください。', near: '前後の項目', prev: '前の項目', next: '次の項目' },
  fi: { dir: 'Sisällys', find: 'Hae tästä oppiaineesta (/-näppäin)', findAria: 'Hae tästä oppiaineesta', menu: 'Vaihda moduulia', recent: 'Viimeksi katsotut', clear: 'Tyhjennä', found: '{n} kohdetta löytyi', none: 'Ei tuloksia. Kokeile toista sanaa tai valitse opintotasoksi ”Kaikki”.', near: 'Edellinen ja seuraava kohde', prev: 'Edellinen kohde', next: 'Seuraava kohde' },
});

export const LEVEL_KEY: Record<Level, UiKey> = { 'high-school': 'levelHS', undergraduate: 'levelUG', graduate: 'levelGR', doctoral: 'levelDR' };
export const PART_SHORT: Record<PartId, UiKey> = { reactions: 'partShortReactions', knowledge: 'partShortKnowledge' };

/* ---------- filter ---------- */
type Status = (typeof REVIEW)[string]['status'];
export interface Filter { q: string; level: Level | 'all'; review: Status | 'all' }
/** level and review status stay chosen while the site is open; the search text belongs to one page */
export const chosen: { level: Filter['level']; review: Filter['review'] } = { level: 'all', review: 'all' };

export const searching = (q: string) => !!norm(q);

/** items of a module that pass the filter; the text may match an item (any language, id, code, substrate) or its module */
export function itemsOf(s: Subject, part: PartId, m: ModuleMeta, f: Filter): CatalogEntry[] {
  const whole = norm(f.q);
  const words = f.q.split(/\s+/).map(norm).filter(Boolean);
  const mod = [m.zh, moduleName(m), NAMES.en.modules[m.id] ?? ''];
  return s[part].catalog.filter((e) => {
    if (e.module !== m.id) return false;
    if (f.level !== 'all' && e.level !== f.level) return false;
    if (f.review !== 'all' && reviewOf(s, e.module, e.id).status !== f.review) return false;
    if (!whole) return true;
    const text = [...allReactionNames(e), e.id, e.code, e.substrate, ...mod].map(norm);
    return text.some((x) => x.includes(whole)) || words.every((w) => text.some((x) => x.includes(w)));
  });
}

/** name with the search text marked; like the search itself this ignores case, spaces, hyphens and brackets */
export function marked(name: string, q: string): string {
  const k = norm(q);
  if (!k) return esc(name);
  // position in the name of every character that counts
  const at: number[] = [];
  let text = '';
  for (let i = 0; i < name.length; i++) {
    const c = norm(name[i]);
    for (let j = 0; j < c.length; j++) at.push(i);
    text += c;
  }
  const i = text.indexOf(k);
  if (i < 0) return esc(name);
  const from = at[i];
  const to = at[i + k.length - 1] + 1;
  return `${esc(name.slice(0, from))}<mark>${esc(name.slice(from, to))}</mark>${esc(name.slice(to))}`;
}

/** level buttons: "all" and the levels that occur in the subject */
export function levelChips(s: Subject): string {
  const has = new Set(PARTS.flatMap((p) => s[p].catalog.map((e) => e.level)));
  const chip = (v: Filter['level'], label: string) => `<button type="button" data-l="${v}" aria-pressed="${chosen.level === v}">${esc(label)}</button>`;
  return chip('all', t('reviewAll')) + LEVELS.filter((v) => has.has(v)).map((v) => chip(v, t(LEVEL_KEY[v]))).join('');
}
export function wireChips(box: HTMLElement, changed: () => void) {
  box.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-l]');
    if (!b) return;
    chosen.level = b.dataset.l as Filter['level'];
    box.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    changed();
  });
}

/** "/" puts the cursor into the search field, unless something is being typed; returns the remover */
export function slashKey(input: HTMLInputElement, before?: () => void): () => void {
  const key = (e: KeyboardEvent) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const a = document.activeElement as HTMLElement | null;
    if (a && (/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) || a.isContentEditable)) return;
    e.preventDefault();
    before?.();
    input.focus();
    input.select();
  };
  document.addEventListener('keydown', key);
  return () => document.removeEventListener('keydown', key);
}

/* ---------- recently opened items (this browser only) ---------- */
const RECENT_KEY = 'cu.recent';
const RECENT_MAX = 5;
function readRecent(): Record<string, string[]> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, string[]>) : {};
  } catch {
    return {};
  }
}
function writeRecent(subject: string, list: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify({ ...readRecent(), [subject]: list }));
  } catch {
    /* storage unavailable: not remembered */
  }
}
const recentPaths = (s: Subject): string[] => {
  const v = readRecent()[s.id];
  return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
};
export const recentItems = (s: Subject): CatalogEntry[] =>
  recentPaths(s)
    .map((p) => PARTS.flatMap((x) => s[x].catalog).find((e) => `${e.module}/${e.id}` === p))
    .filter((e): e is CatalogEntry => !!e && isImplemented(s, e))
    .slice(0, RECENT_MAX);
export const clearRecent = (s: Subject) => writeRecent(s.id, []);
function addRecent(s: Subject, e: CatalogEntry) {
  const p = `${e.module}/${e.id}`;
  writeRecent(s.id, [p, ...recentPaths(s).filter((x) => x !== p)].slice(0, RECENT_MAX));
}

/* ---------- left column of an item page ---------- */
// kept between item pages of one subject: a knowledge page is mounted anew for every item
const mem = { subject: '', q: '', scroll: 0, open: new Set<string>(), closed: new Set<PartId>() };

/** fills #left (search field #q, list #list) with the directory of the subject */
export function sideTree(left: HTMLElement, s: Subject) {
  if (mem.subject !== s.id) Object.assign(mem, { subject: s.id, q: '', scroll: 0, open: new Set(), closed: new Set() });
  const input = left.querySelector<HTMLInputElement>('#q')!;
  const list = left.querySelector<HTMLElement>('#list')!;
  left.classList.add('tree');
  input.value = mem.q;
  const chips = document.createElement('div');
  chips.className = 'lvchips';
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', t('levelFilter'));
  chips.innerHTML = levelChips(s);
  const menu = document.createElement('button');
  menu.type = 'button';
  menu.className = 'tmenu';
  menu.setAttribute('aria-controls', 'list');
  const near = document.createElement('nav');
  near.className = 'near';
  near.setAttribute('aria-label', tt('near'));
  list.before(chips, menu);
  list.after(near);

  let cur = { module: '', id: '' };
  const showList = (on: boolean) => {
    left.classList.toggle('open', on);
    menu.setAttribute('aria-expanded', String(on));
  };

  const item = (e: CatalogEntry) => {
    const inner = `<span class="nm">${marked(reactionName(e), mem.q)}</span>`;
    if (!isImplemented(s, e)) return `<span class="item" title="${esc(t('notImpl'))}">${inner}<span class="badge">${esc(t('pending'))}</span></span>`;
    return `<a class="item" href="${reactionHref(s, e)}" title="${esc(e.code)}"${e.module === cur.module && e.id === cur.id ? ' aria-current="page"' : ''}>${inner}</a>`;
  };
  const render = () => {
    const f: Filter = { q: mem.q, level: chosen.level, review: 'all' };
    const on = searching(mem.q);
    const top = list.scrollTop;
    const focused = list.contains(document.activeElement);
    list.innerHTML =
      PARTS.map((p) => {
        let total = 0;
        const mods = s[p].modules
          .map((m) => {
            const own = itemsOf(s, p, m, f);
            total += own.length;
            const here = m.id === cur.module;
            // the open item stays listed when the level button would hide it
            const self = here && !on && !own.some((e) => e.id === cur.id) ? s[p].catalog.filter((e) => e.module === m.id && e.id === cur.id) : [];
            if (!own.length && !self.length) return '';
            const xl = here && !on ? s[p].catalog.filter((e) => e.module !== m.id && e.crossLinks.includes(m.id)) : [];
            return `<details class="tmod" data-module="${esc(m.id)}"${on || mem.open.has(m.id) ? ' open' : ''}><summary${here ? ' class="here"' : ''}><span>${marked(moduleName(m), mem.q)}</span><small>${own.length}</small></summary><div class="tsub">${[...self, ...own].map(item).join('')}${
              xl.length ? `<div class="mhd">${esc(t('relatedOther'))}</div>${xl.map(item).join('')}` : ''
            }</div></details>`;
          })
          .join('');
        if (isEmptyPart(s[p]) || !mods) return '';
        return `<details class="tpart" data-part="${p}"${on || !mem.closed.has(p) ? ' open' : ''}><summary><span>${esc(t(PART_SHORT[p]))}</span><small>${total}</small></summary>${mods}</details>`;
      }).join('') || `<p class="tnone">${esc(tt('none'))}</p>`;
    list.scrollTop = top;
    if (focused) list.querySelector<HTMLElement>('[aria-current="page"]')?.focus({ preventScroll: true });
  };
  /** scroll the open item into view, with some of its neighbours above and below */
  const reveal = () => {
    const a = list.querySelector<HTMLElement>('[aria-current="page"]');
    if (!a || !a.offsetHeight) return;
    const r = a.getBoundingClientRect();
    const b = list.getBoundingClientRect();
    if (r.top < b.top || r.bottom > b.bottom) list.scrollTop += r.top - b.top - b.height / 3;
  };
  // fold state chosen by hand; while searching everything found is unfolded and nothing is recorded
  list.addEventListener(
    'toggle',
    (ev) => {
      const d = ev.target as HTMLDetailsElement;
      if (searching(mem.q)) return;
      if (d.dataset.module) mem.open[d.open ? 'add' : 'delete'](d.dataset.module);
      else if (d.dataset.part) mem.closed[d.open ? 'delete' : 'add'](d.dataset.part as PartId);
    },
    true,
  );
  list.addEventListener('scroll', () => (mem.scroll = list.scrollTop), { passive: true });
  /** an item is being opened: the search is over, the directory shows where the item belongs */
  const opened = () => {
    showList(false);
    if (!searching(mem.q)) return;
    mem.q = input.value = '';
    setTimeout(render);
  };
  list.addEventListener('click', (ev) => {
    if ((ev.target as HTMLElement).closest('a')) opened();
  });
  input.addEventListener('input', () => {
    mem.q = input.value;
    render();
    list.scrollTop = 0;
    showList(searching(mem.q));
  });
  input.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' || ev.isComposing || !searching(mem.q)) return;
    const a = list.querySelector<HTMLAnchorElement>('a.item');
    if (!a) return;
    opened();
    location.hash = a.getAttribute('href')!;
  });
  wireChips(chips, render);
  menu.addEventListener('click', () => {
    showList(!left.classList.contains('open'));
    reveal();
  });
  const off = slashKey(input, () => {
    if (left.classList.contains('collapsed')) left.querySelector<HTMLElement>('#foldL')?.click();
  });
  showList(false);

  return {
    /** the item now shown: unfold its module, bring it into view, set the neighbours, remember it */
    setCurrent(module: string, id: string) {
      cur = { module, id };
      mem.open.add(module);
      const top = mem.scroll;
      render();
      list.scrollTop = top;
      const part = partOfModule(s, module);
      const m = part && s[part].modules.find((x) => x.id === module);
      menu.innerHTML = `<span>${esc(part ? `${t(PART_SHORT[part])} › ${m ? moduleName(m) : module}` : tt('dir'))}</span><span>${esc(tt('menu'))}</span>`;
      // neighbours in catalogue order, across the modules of the part
      const own = part ? s[part].modules.flatMap((x) => s[part].catalog.filter((e) => e.module === x.id && isImplemented(s, e))) : [];
      const i = own.findIndex((e) => e.module === module && e.id === id);
      const link = (e: CatalogEntry | undefined, rel: 'prev' | 'next') =>
        e ? `<a href="${reactionHref(s, e)}" rel="${rel}" aria-label="${esc(`${tt(rel)}: ${reactionName(e)}`)}" title="${esc(reactionName(e))}"><span>${esc(reactionName(e))}</span></a>` : '<span></span>';
      near.innerHTML = i < 0 ? '' : link(own[i - 1], 'prev') + link(own[i + 1], 'next');
      near.hidden = own.length < 2 || i < 0;
      // only now is the final height of the list known
      reveal();
      if (i >= 0) addRecent(s, own[i]);
    },
    destroy() {
      off();
    },
  };
}
