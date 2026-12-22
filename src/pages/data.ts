// Data tables: #/data (sections) · #/data/<section> · #/data/<section>/<table> · #/data/elements/<symbol>.
// Loaded as its own chunk. A path under "elements" is first read as an element symbol (case-sensitive).
import { SECTIONS, sectionById } from '../data/tables/registry.ts';
import type { ElementRow, SectionMeta, TableMeta, TableSource } from '../data/tables/types.ts';
import { ELEMENTS } from '../data/tables/elements/elements.generated.ts';
import { SOURCES } from '../data/tables/elements/sources.ts';
import { ELEMENT_LINKS } from '../data/tables/elements/links.ts';
import { EV_KJ, PROPS, block, cell, confHtml, group, isIrregular, period, regularText, type PropId } from '../tables/elements.ts';
import { REVIEW } from '../data/review.ts';
import { SUBJECTS, isImplemented, reactionHref } from '../registry.ts';
import { statusBadge } from './review-badge.ts';
import { reportHref } from '../site.ts';
import { esc } from '../dom.ts';
import { lang, reactionName, subjectNames, t, type UiKey } from '../i18n/index.ts';
import { norm } from '../search.ts';
import { footer, topbar } from './chrome.ts';
import type { Page } from '../router.ts';

const REVIEW_KEY = 'data/elements/periodic-table';
/** Chinese interface: 中文（English）; other languages: English (中文) */
const pair = (x: { zh: string; en: string }) => (lang() === 'zh' ? `${x.zh}（${x.en}）` : `${x.en} (${x.zh})`);
const main = (x: { zh: string; en: string }) => (lang() === 'zh' ? x.zh : x.en);

type Crumb = { href?: string; label: string };

function shell(root: HTMLElement, crumbs: Crumb[], title: string) {
  const bar = topbar(undefined, { href: '#/data', label: t('dataTables') }, crumbs);
  const page = document.createElement('div');
  page.className = 'page';
  page.appendChild(bar.el);
  const wrap = document.createElement('div');
  wrap.className = 'wrap dtab';
  page.appendChild(wrap);
  page.appendChild(footer());
  root.appendChild(page);
  document.title = `${title} · CHEMICAL UNIVERSE`;
  return { wrap, destroy: () => page.remove() };
}

const tableLi = (s: SectionMeta, x: TableMeta) =>
  x.ready
    ? `<li><a href="#/data/${s.id}/${x.id}"><b>${esc(pair(x))}</b><span>${esc(x.desc)}</span></a></li>`
    : `<li class="na"><b>${esc(pair(x))}</b><span>${esc(x.desc)}</span><small>${esc(t('building'))}</small></li>`;

function home(root: HTMLElement) {
  const s = shell(root, [], t('dataTables'));
  s.wrap.innerHTML =
    `<h1>${esc(t('dataTables'))}</h1><p class="lead">${esc(t('dtLead'))}</p><div class="dsecs">` +
    SECTIONS.map((x) => {
      const subj = x.subjects.length ? x.subjects.map((id) => subjectNames(id, SUBJECTS.find((q) => q.id === id)!)[0]).join(' · ') : t('allSubjects');
      return `<section class="dsec" id="sec-${x.id}"><h2><a href="#/data/${x.id}">${esc(main(x))}</a></h2><p class="dsubj">${esc(subj)}</p><p>${esc(x.desc)}</p>${
        x.tables.length ? `<ul>${x.tables.map((y) => tableLi(x, y)).join('')}</ul>` : `<p class="building">${esc(t('building'))}</p>`
      }</section>`;
    }).join('') +
    '</div>';
  return s;
}

function sectionPage(root: HTMLElement, x: SectionMeta) {
  const s = shell(root, [{ label: main(x) }], main(x));
  s.wrap.innerHTML = `<h1>${esc(pair(x))}</h1><p class="lead">${esc(x.desc)}</p><section class="dsec">${
    x.tables.length ? `<ul>${x.tables.map((y) => tableLi(x, y)).join('')}</ul>` : `<p class="building">${esc(t('sectionBuilding'))}</p>`
  }</section>`;
  return s;
}

const sourcesHtml = (list: TableSource[]) =>
  `<section class="dsrc" id="dtSources"><h2>${esc(t('knSources'))}</h2><ul>${list
    .map(
      (x) =>
        `<li><b>${esc(x.what).replace('待核实', '<span class="tbd">待核实</span>')}</b> — ${esc(x.cite)}. <a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.url)}</a> · ${esc(t('dtAccessed', { d: x.accessed }))} · ${esc(t('dtRights'))} ${esc(x.rights)}</li>`,
    )
    .join('')}</ul></section>`;

const reportLink = () =>
  `<p class="dreport"><a href="${esc(reportHref('chemistry-error', location.hash))}" target="_blank" rel="noopener" title="${esc(t('reportErrorTitle'))}">${esc(t('reportError'))}</a></p>`;

/* ---------- periodic table ---------- */
const PROP_LABEL: Record<PropId, UiKey> = { aw: 'dtAwShort', ie: 'dtIe' };
const ieMark = (e: ElementRow, s: string) => (e.ieKind === 'theory' ? `(${s})` : e.ieKind === 'semi' ? `[${s}]` : s);

// one-hue ramp from the light surface to the site accent; text is black or white, whichever contrasts more
// (at least 4.5:1 on every shade)
const LO = [237, 244, 247];
const HI = [21, 94, 122];
const mix = (f: number) => LO.map((a, i) => Math.round(a + (HI[i] - a) * f));
const lum = (c: number[]) => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const shade = (f: number) => {
  const l = lum(mix(f));
  return `background:rgb(${mix(f).join(',')});color:${1.05 / (l + 0.05) > (l + 0.05) / 0.05 ? '#fff' : '#000'}`;
};
/** what a missing value means: no standard atomic weight is assigned, or no data */
const gap = (p: PropId) => (p === 'aw' ? '—' : t('dtNoData'));

function range(p: (typeof PROPS)[number]): [number, number] {
  const v = ELEMENTS.map(p.value).filter((x): x is number => x !== null);
  return [Math.min(...v), Math.max(...v)];
}

function grid(p: (typeof PROPS)[number]): string {
  const [lo, hi] = range(p);
  const cells = ELEMENTS.map((e) => {
    const v = p.value(e);
    const { row, col } = cell(e.z);
    const text = v === null ? '' : p.id === 'ie' ? ieMark(e, p.text(e)) : p.text(e);
    const said = v === null ? gap(p.id) : `${text}${p.unit ? ' ' + p.unit : ''}`;
    const label = `${e.z} ${e.sym} ${pair(e)}, ${t(PROP_LABEL[p.id])}: ${said}`;
    return `<a class="el${v === null ? ' none' : ''}" href="#/data/elements/${e.sym}" data-z="${e.z}" style="grid-row:${row + 1};grid-column:${col + 1};${v === null ? '' : shade((v - lo) / (hi - lo))}" aria-label="${esc(label)}" title="${esc(label)}"><i>${e.z}</i><b>${e.sym}</b><span>${esc(lang() === 'zh' ? e.zh : e.en)}</span><em>${esc(text || '—')}</em></a>`;
  }).join('');
  const heads =
    Array.from({ length: 18 }, (_, i) => `<span class="gh" style="grid-row:1;grid-column:${i + 2}">${i + 1}</span>`).join('') +
    Array.from({ length: 7 }, (_, i) => `<span class="gh" style="grid-row:${i + 2};grid-column:1">${i + 1}</span>`).join('') +
    `<span class="slot" style="grid-row:7;grid-column:4">57–71</span><span class="slot" style="grid-row:8;grid-column:4">89–103</span>`;
  return heads + cells;
}

/** property against atomic number: one line with gaps where there is no data */
function trend(p: (typeof PROPS)[number]): string {
  const [, hi] = range(p);
  const W = 1100;
  const H = 280;
  const L = 48;
  const B = 34;
  const top = 44;
  const step = p.id === 'ie' ? 5 : 50;
  const max = Math.ceil(hi / step) * step;
  const x = (z: number) => L + ((z - 1) / 117) * (W - L - 14);
  const y = (v: number) => H - B - (v / max) * (H - B - top);
  let d = '';
  let pen = false;
  let dots = '';
  for (const e of ELEMENTS) {
    const v = p.value(e);
    if (v === null) {
      pen = false;
      continue;
    }
    d += `${pen ? 'L' : 'M'}${x(e.z).toFixed(1)} ${y(v).toFixed(1)}`;
    pen = true;
    dots += `<circle cx="${x(e.z).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3" data-z="${e.z}"/>`;
  }
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step)
    .map((v) => `<line class="gr" x1="${L}" x2="${W - 14}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`)
    .join('');
  // period ends carry the labels: noble gases, and for the ionization energy also the alkali metals
  const noble = [2, 10, 18, 36, 54, 86];
  const marks = (p.id === 'ie' ? [...noble, 3, 11, 19, 37, 55, 87] : noble)
    .map((z) => {
      const e = ELEMENTS[z - 1];
      const v = p.value(e);
      return v === null ? '' : `<text class="lb" x="${x(z)}" y="${y(v) + (noble.includes(z) ? -8 : 17)}" text-anchor="middle">${e.sym}</text>`;
    })
    .join('');
  const xt = [1, 20, 40, 60, 80, 100, 118].map((z) => `<text x="${x(z)}" y="${H - B + 16}" text-anchor="middle">${z}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${t(PROP_LABEL[p.id])}, ${t('dtTrend')}`)}" data-l="${L}" data-w="${W}">${ticks}<path d="${d}"/>${dots}${marks}${xt}<text x="${(W + L) / 2}" y="${H - 3}" text-anchor="middle">${esc(t('dtZ'))}</text><text x="${L - 40}" y="14">${esc(t(PROP_LABEL[p.id]))}${p.unit ? ` / ${p.unit}` : ''}</text><line class="cross" y1="${top}" y2="${H - B}" visibility="hidden"/></svg>`;
}

type Col = { key: string; label: UiKey; num?: boolean; val: (e: ElementRow) => number | string | null; html: (e: ElementRow) => string };
const none = () => `<span class="nodata">${esc(t('dtNoData'))}</span>`;
const COLS: Col[] = [
  { key: 'z', label: 'dtZ', num: true, val: (e) => e.z, html: (e) => String(e.z) },
  { key: 'sym', label: 'dtSymbol', val: (e) => e.sym, html: (e) => `<a href="#/data/elements/${e.sym}">${e.sym}</a>` },
  { key: 'name', label: 'dtName', val: (e) => e.en, html: (e) => esc(pair(e)) },
  { key: 'period', label: 'dtPeriod', num: true, val: (e) => period(e.z), html: (e) => String(period(e.z)) },
  { key: 'group', label: 'dtGroup', num: true, val: (e) => group(e.z), html: (e) => String(group(e.z) ?? '—') },
  { key: 'block', label: 'dtBlock', val: (e) => block(e.z), html: (e) => block(e.z) },
  { key: 'aw', label: 'dtAw', num: true, val: (e) => e.awShort, html: (e) => (e.aw ? esc(e.aw) : `<span title="${esc(t('dtNoWeight'))}">—</span>`) },
  { key: 'conf', label: 'dtConf', val: (e) => e.conf, html: (e) => (e.conf ? confHtml(e.conf) : none()) },
  { key: 'ie', label: 'dtIeEv', num: true, val: (e) => (e.ie ? +e.ie : null), html: (e) => (e.ie ? esc(ieMark(e, e.ie)) : none()) },
];

function periodicPage(root: HTMLElement, sec: SectionMeta, tab: TableMeta) {
  const s = shell(root, [{ href: `#/data/${sec.id}`, label: main(sec) }, { label: main(tab) }], main(tab));
  let prop: PropId = 'aw';
  let sort = { key: 'z', dir: 1 };
  s.wrap.innerHTML = `<h1>${esc(pair(tab))}${statusBadge(REVIEW[REVIEW_KEY])}</h1><p class="lead">${esc(tab.desc)}</p>
    <fieldset class="dseg"><legend>${esc(t('dtShow'))}</legend>${PROPS.map((p) => `<label><input type="radio" name="prop" value="${p.id}"${p.id === prop ? ' checked' : ''}><span>${esc(t(PROP_LABEL[p.id]))}</span></label>`).join('')}</fieldset>
    <div class="dlegend"><span id="lgLo"></span><i aria-hidden="true"></i><span id="lgHi"></span><b class="el none" aria-hidden="true"></b><span id="lgNote"></span></div>
    <div class="dscroll" tabindex="0" role="group" aria-label="${esc(main(tab))}"><div class="ptable"></div></div>
    <p class="dnote">第 3 族<span class="disp">存在争议</span>：一种画法把 La、Ac 放在 Sc、Y 的下面，另一种把 Lu、Lr 放在那里。前者的理由是 La 的基态有一个 5d 电子，没有 4f 电子；后者的理由是这样 f 区正好 14 列，而且按原子序数连续。这里把主表的位置留空，不选边。</p>
    <h2>${esc(t('dtTrend'))}</h2>
    <div class="dscroll"><div class="dtrend"></div></div><p class="dtip" aria-live="polite"></p>
    <h2>${esc(t('dtAll'))}</h2>
    <div class="dtools"><input type="search" id="dq" placeholder="${esc(t('dtFilterPh'))}" aria-label="${esc(t('dtFilterPh'))}">
      <label>${esc(t('dtBlock'))} <select id="dblk"><option value="">${esc(t('dtAny'))}</option>${['s', 'p', 'd', 'f'].map((b) => `<option>${b}</option>`).join('')}</select></label>
      <span id="dcount" class="gcount" role="status"></span></div>
    <div class="dscroll"><table class="dtable"><thead><tr>${COLS.map((c) => `<th scope="col" data-k="${c.key}"${c.num ? ' class="num"' : ''}><button type="button">${esc(t(c.label))}<span aria-hidden="true"></span></button></th>`).join('')}</tr></thead><tbody></tbody></table></div>
    <p class="dnote">${esc(t('dtIeNote'))}</p>
    <p class="dnote">电负性和共价半径要等核对原始论文后再加入，目前暂无数据。</p>
    ${sourcesHtml(SOURCES)}${reportLink()}`;
  const $ = <T extends Element = HTMLElement>(q: string) => s.wrap.querySelector<T>(q)!;

  const drawProp = () => {
    const p = PROPS.find((x) => x.id === prop)!;
    const [lo, hi] = range(p);
    const u = p.unit ? ' ' + p.unit : '';
    $('.ptable').innerHTML = grid(p);
    $('#lgLo').textContent = `${+lo.toFixed(2)}${u}`;
    $('#lgHi').textContent = `${+hi.toFixed(2)}${u}`;
    $('#lgNote').textContent = p.id === 'aw' ? t('dtNoWeight') : t('dtNoData');
    $('.dtrend').innerHTML = trend(p);
    $('.dtip').textContent = t('dtTrendHint');
  };
  const drawRows = () => {
    const n = norm($<HTMLInputElement>('#dq').value);
    const b = $<HTMLSelectElement>('#dblk').value;
    const c = COLS.find((x) => x.key === sort.key)!;
    const rows = ELEMENTS.filter(
      (e) => (!b || block(e.z).split('/').includes(b)) && (!n || norm(e.sym) === n || String(e.z) === n || norm(e.en).includes(n) || e.zh.includes(n)),
    ).sort((x, y) => {
      const [p, q] = [c.val(x), c.val(y)];
      // missing values stay at the end in both directions
      if (p === null || q === null) return p === q ? x.z - y.z : p === null ? 1 : -1;
      return (typeof p === 'number' ? p - (q as number) : p.localeCompare(q as string, 'en')) * sort.dir || x.z - y.z;
    });
    $('tbody').innerHTML = rows.map((e) => `<tr data-sym="${e.sym}">${COLS.map((k) => `<td${k.num ? ' class="num"' : ''}>${k.html(e)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${COLS.length}">${esc(t('noHits'))}</td></tr>`;
    $('#dcount').textContent = t('dtRows', { n: rows.length });
    s.wrap.querySelectorAll<HTMLElement>('th').forEach((th) => th.setAttribute('aria-sort', th.dataset.k === sort.key ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'));
  };
  drawProp();
  drawRows();

  $('.dseg').addEventListener('change', (e) => {
    prop = (e.target as HTMLInputElement).value as PropId;
    drawProp();
  });
  $('#dq').addEventListener('input', drawRows);
  $('#dblk').addEventListener('change', drawRows);
  $('thead').addEventListener('click', (e) => {
    const k = (e.target as Element).closest<HTMLElement>('th')?.dataset.k;
    if (!k) return;
    sort = { key: k, dir: sort.key === k ? -sort.dir : 1 };
    drawRows();
  });
  $('tbody').addEventListener('click', (e) => {
    const sym = (e.target as Element).closest<HTMLElement>('tr')?.dataset.sym;
    // a click that ends a text selection is not a request to open the row
    if (sym && !(e.target as Element).closest('a') && !getSelection()?.toString()) location.hash = `#/data/elements/${sym}`;
  });
  // nearest element under the pointer, by horizontal position
  $('.dtrend').addEventListener('pointermove', (e) => {
    const svg = $<SVGSVGElement>('.dtrend svg');
    const r = svg.getBoundingClientRect();
    const [l, w] = [+svg.dataset.l!, +svg.dataset.w!];
    const z = Math.max(1, Math.min(118, Math.round((((e.clientX - r.left) / r.width) * w - l) / ((w - l - 14) / 117)) + 1));
    const el = ELEMENTS[z - 1];
    const p = PROPS.find((x) => x.id === prop)!;
    const cross = svg.querySelector('.cross')!;
    const px = String(l + ((z - 1) / 117) * (w - l - 14));
    cross.setAttribute('x1', px);
    cross.setAttribute('x2', px);
    cross.setAttribute('visibility', 'visible');
    const text = p.id === 'ie' ? ieMark(el, p.text(el)) : p.text(el);
    $('.dtip').textContent = `${z} ${el.sym} ${pair(el)}: ${p.text(el) ? `${text}${p.unit ? ' ' + p.unit : ''}` : gap(p.id)}`;
  });
  return s;
}

/* ---------- one element ---------- */
function elementPage(root: HTMLElement, sec: SectionMeta, e: ElementRow) {
  const tab = sec.tables.find((x) => x.id === 'periodic-table')!;
  const s = shell(root, [{ href: `#/data/${sec.id}`, label: main(sec) }, { href: `#/data/${sec.id}/${tab.id}`, label: main(tab) }, { label: main(e) }], `${e.sym} ${main(e)}`);
  const g = group(e.z);
  const b = block(e.z);
  const row = (k: UiKey, html: string, note = '') => `<tr><th scope="row">${esc(t(k))}</th><td>${html}${note ? `<p>${note}</p>` : ''}</td></tr>`;
  const interval = e.aw?.startsWith('[');
  const irr = e.conf && isIrregular(e.z, e.conf);
  const kinds: Record<string, UiKey> = { theory: 'dtIeTheory', semi: 'dtIeSemi' };
  const org = SUBJECTS.find((x) => x.id === 'organic')!;
  const links = (ELEMENT_LINKS[e.sym] ?? []).map((c) => org.reactions.catalog.find((r) => r.code === c)!).filter((r) => r && isImplemented(org, r));
  const [prev, next] = [ELEMENTS[e.z - 2], ELEMENTS[e.z]];
  s.wrap.innerHTML = `<div class="elhead"><div class="elbox"><i>${e.z}</i><b>${e.sym}</b></div><h1>${esc(pair(e))}${statusBadge(REVIEW[REVIEW_KEY])}</h1></div>
    <table class="dprops"><tbody>
    ${row('dtZ', String(e.z))}
    ${row('dtPeriod', String(period(e.z)))}
    ${row('dtGroup', g === null ? '—' : String(g), g === null ? `镧系和锕系在周期表中的归属<span class="disp">存在争议</span>，见<a href="#/data/${sec.id}/${tab.id}">周期表</a>下的说明。` : '')}
    ${row('dtBlock', b)}
    ${row('dtAw', e.aw ? esc(e.aw) : '—', e.aw ? (interval ? '给出的是区间：天然样品的同位素组成随来源不同，原子量也随之在这个范围内变化。' : '括号里是最后几位数字的不确定度。') : esc(t('dtNoWeight')))}
    ${e.awShortText ? row('dtAwShort', esc(e.awShortText)) : ''}
    ${row('dtConf', e.conf ? confHtml(e.conf) : none(), irr ? `和简单的填充顺序不同：按 n + l 规则会得到 ${confHtml(regularText(e.z, e.conf!))}。相邻亚层的能量很接近，实际的基态由电子间的排斥和交换一起决定。` : '')}
    ${row('dtIe', e.ie ? `${esc(ieMark(e, e.ie))} ± ${esc(e.ieUnc ?? '')} eV <span class="muted">≈ ${esc((+e.ie * EV_KJ).toFixed(+e.ieUnc! > 0.01 ? 0 : 1))} kJ/mol</span>` : none(), e.ieKind && kinds[e.ieKind] ? esc(t(kinds[e.ieKind])) : '')}
    </tbody></table>
    ${links.length ? `<section class="dsec"><h2>${esc(t('dtRelated'))}</h2><ul>${links.map((r) => `<li><a href="${reactionHref(org, r)}"><b>${esc(r.code)}</b><span>${esc(reactionName(r))}</span></a></li>`).join('')}</ul></section>` : ''}
    <nav class="elnav" aria-label="${esc(t('dtNeighbours'))}">${prev ? `<a href="#/data/elements/${prev.sym}" rel="prev">← ${prev.z} ${prev.sym} ${esc(main(prev))}</a>` : '<span></span>'}${next ? `<a href="#/data/elements/${next.sym}" rel="next">${next.z} ${next.sym} ${esc(main(next))} →</a>` : ''}</nav>
    ${sourcesHtml(SOURCES)}${reportLink()}`;
  return s;
}

function missing(root: HTMLElement) {
  const s = shell(root, [], t('notFound'));
  s.wrap.innerHTML = `<div class="notyet"><h2>${esc(t('notFound'))}</h2><p>${t('notFoundBody', { h: `<code>${esc(location.hash)}</code>` })}</p><p><a href="#/data">${esc(t('dataTables'))}</a></p></div>`;
  return s;
}

function buildingTable(root: HTMLElement, sec: SectionMeta, tab: TableMeta) {
  const s = shell(root, [{ href: `#/data/${sec.id}`, label: main(sec) }, { label: main(tab) }], main(tab));
  s.wrap.innerHTML = `<h1>${esc(pair(tab))}</h1><p class="lead">${esc(tab.desc)}</p><p class="building">${esc(t('sectionBuilding'))}</p>`;
  return s;
}

export function dataPage(root: HTMLElement, path: string[]): Page {
  const sec = path[0] ? sectionById(path[0]) : undefined;
  const el = sec?.id === 'elements' ? ELEMENTS.find((x) => x.sym === path[1]) : undefined;
  const tab = sec?.tables.find((x) => x.id === path[1]);
  const s = !path.length
    ? home(root)
    : !sec || path.length > 2
      ? missing(root)
      : path.length === 1
        ? sectionPage(root, sec)
        : el
          ? elementPage(root, sec, el)
          : !tab
            ? missing(root)
            : tab.ready
              ? periodicPage(root, sec, tab)
              : buildingTable(root, sec, tab);
  return { kind: `data:${path.join('/')}`, destroy: s.destroy };
}
