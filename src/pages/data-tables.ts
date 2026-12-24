// Pages of the data tables other than the periodic table: isotopic abundances, physical constants, unit conversion
// and pKa in water. Each shows its graphic first and the full table folded below.
import type { IsotopeRow, PkaRow, SectionMeta, TableMeta } from '../data/tables/types.ts';
import { ELEMENTS } from '../data/tables/elements/elements.generated.ts';
import { ISOTOPES } from '../data/tables/elements/isotopes.generated.ts';
import { SOURCES } from '../data/tables/elements/sources.ts';
import { CONSTANTS } from '../data/tables/constants/constants.generated.ts';
import { CONST_GROUPS, CONST_PICKS } from '../data/tables/constants/picks.ts';
import { CODATA } from '../data/tables/constants/sources.ts';
import { PKA_WATER } from '../data/tables/equilibria/pka-water.generated.ts';
import { PKA_CLASSES, PKA_LINKS, PKA_PICKS, type PkaClass } from '../data/tables/equilibria/pka-picks.ts';
import { PKA_SOURCES } from '../data/tables/equilibria/sources.ts';
import { UNIT_GROUPS, numeric, show } from '../tables/units.ts';
import { abundance } from '../tables/isotopes.ts';
import { conditions } from '../tables/pka-conditions.ts';
import { REVIEW } from '../data/review.ts';
import { SUBJECTS, reactionHref } from '../registry.ts';
import { esc } from '../dom.ts';
import { reactionName, t, type UiKey } from '../i18n/index.ts';
import { norm } from '../search.ts';
import { statusBadge } from './review-badge.ts';
import { ORGANIC_PAGES } from './data-organic.ts';
import { INORGANIC_PAGES } from './data-inorganic.ts';
import { main, pair, reportLink, shell, sourcesHtml } from './data.ts';

export interface Col<R> {
  key: string;
  label: UiKey;
  num?: boolean;
  /** sort value */
  val: (r: R) => number | string | null;
  html: (r: R) => string;
}
interface GridOptions<R> {
  rows: R[];
  cols: Col<R>[];
  /** text searched by the filter box (Chinese and English) */
  text: (r: R) => string;
  /** choices of the drop-down filter */
  group?: { label: UiKey; options: Record<string, string>; of: (r: R) => string };
  /** extra row unfolded below a row */
  detail?: (r: R, box: HTMLElement) => void;
  id: (r: R) => string;
}

/** sortable, filterable table; returns a function that opens the detail of a row */
export function table<R>(host: HTMLElement, o: GridOptions<R>, q = '') {
  let sort = { key: '', dir: 1 };
  let open = '';
  const all = o.detail ? [{ key: '', label: 'dtDetail' as UiKey }, ...o.cols] : o.cols;
  host.innerHTML = `<div class="dtools"><input type="search" class="tq" placeholder="${esc(t('dtFilterText'))}" aria-label="${esc(t('dtFilterText'))}">${
    o.group ? `<label>${esc(t(o.group.label))} <select class="tg"><option value="">${esc(t('dtAny'))}</option>${Object.entries(o.group.options).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>` : ''
  }<span class="gcount" role="status"></span></div><div class="dscroll"><table class="dtable"><thead><tr>${all
    .map((c) => (c.key ? `<th scope="col" data-k="${c.key}"${(c as Col<R>).num ? ' class="num"' : ''}><button type="button">${esc(t(c.label))}<span aria-hidden="true"></span></button></th>` : `<th scope="col"><span class="vh">${esc(t(c.label))}</span></th>`))
    .join('')}</tr></thead><tbody></tbody></table></div>`;
  const $ = <T extends Element = HTMLElement>(q: string) => host.querySelector<T>(q)!;
  const draw = () => {
    const n = norm($<HTMLInputElement>('.tq').value);
    const g = o.group ? $<HTMLSelectElement>('.tg').value : '';
    const c = o.cols.find((x) => x.key === sort.key);
    let rows = o.rows.filter((r) => (!g || o.group!.of(r) === g) && (!n || norm(o.text(r)).includes(n)));
    if (c) {
      rows = [...rows].sort((x, y) => {
        const [p, q] = [c.val(x), c.val(y)];
        if (p === null || q === null) return p === q ? 0 : p === null ? 1 : -1;
        return (typeof p === 'number' ? p - (q as number) : p.localeCompare(q as string, 'zh-CN')) * sort.dir;
      });
    }
    $('tbody').innerHTML =
      rows
        .map((r) => {
          const id = o.id(r);
          return `<tr data-id="${esc(id)}">${o.detail ? `<td><button type="button" class="rowx" aria-expanded="${id === open}" aria-label="${esc(t('dtDetail'))}"></button></td>` : ''}${o.cols.map((k) => `<td${k.num ? ' class="num"' : ''}>${k.html(r)}</td>`).join('')}</tr>${o.detail && id === open ? `<tr class="rowd"><td colspan="${all.length}"></td></tr>` : ''}`;
        })
        .join('') || `<tr><td colspan="${all.length}">${esc(t('noHits'))}</td></tr>`;
    $('.gcount').textContent = t('dtRows', { n: rows.length });
    host.querySelectorAll<HTMLElement>('th[data-k]').forEach((th) => th.setAttribute('aria-sort', th.dataset.k === sort.key ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'));
    const box = host.querySelector<HTMLElement>('.rowd td');
    const row = o.rows.find((r) => o.id(r) === open);
    if (box && row) o.detail!(row, box);
  };
  $('.tq').addEventListener('input', draw);
  if (o.group) $('.tg').addEventListener('change', draw);
  $('thead').addEventListener('click', (e) => {
    const k = (e.target as Element).closest<HTMLElement>('th[data-k]')?.dataset.k;
    if (!k) return;
    sort = { key: k, dir: sort.key === k ? -sort.dir : 1 };
    draw();
  });
  if (o.detail) {
    $('tbody').addEventListener('click', (e) => {
      const tr = (e.target as Element).closest<HTMLElement>('tr[data-id]');
      if (!tr || (e.target as Element).closest('a') || getSelection()?.toString()) return;
      const id = tr.dataset.id!;
      open = id === open ? '' : id;
      draw();
      host.querySelector<HTMLElement>(`tr[data-id="${CSS.escape(id)}"] .rowx`)?.focus({ preventScroll: true });
    });
  }
  // a search result opens the table filtered to the row
  if (q) {
    $<HTMLInputElement>('.tq').value = q;
    host.closest('details')?.setAttribute('open', '');
  }
  draw();
  return (id: string) => {
    $<HTMLInputElement>('.tq').value = '';
    if (o.group) $<HTMLSelectElement>('.tg').value = '';
    open = id;
    draw();
    host.closest('details')?.setAttribute('open', '');
    const row = host.querySelector(`tr[data-id="${CSS.escape(id)}"]`);
    row?.scrollIntoView({ block: 'center' });
    // tables without a detail row mark the row instead
    if (!o.detail) row?.classList.add('hit');
  };
}

export const folded = (n: number, open = false) => `<details class="dall"${open ? ' open' : ''}><summary>${esc(t('dtRowsAll'))} <small>${esc(t('dtRows', { n }))}</small></summary><div class="grid"></div></details>`;
export const head = (sec: SectionMeta, tab: TableMeta) => `<h1>${esc(pair(tab))}${statusBadge(REVIEW[`data/${sec.id}/${tab.id}`])}</h1><p class="lead">${esc(tab.desc)}</p>`;
export const page = (root: HTMLElement, sec: SectionMeta, tab: TableMeta) => shell(root, [{ href: `#/data/${sec.id}`, label: main(sec) }, { label: main(tab) }], main(tab));

/* ---------- isotopes ---------- */
/** bars of the natural abundances of one element; intervals as a bar to the middle with the two limits marked */
export function isotopeChart(r: IsotopeRow): string {
  const e = ELEMENTS.find((x) => x.sym === r.sym)!;
  return `<div class="isobars" role="list">${r.isos
    .map((i) => {
      const { lo, hi, mid } = abundance(i.x);
      const pct = (v: number) => (v * 100).toFixed(3);
      const span = hi - lo > 0.002 ? `<u style="left:${pct(lo)}%;width:${pct(hi - lo)}%"></u>` : '';
      return `<div role="listitem"><b><sup>${i.a}</sup>${e.sym}</b><span class="bar"><i style="width:${pct(mid)}%"></i>${span}</span><em>${esc(i.x)}</em></div>`;
    })
    .join('')}</div>`;
}

function isotopesPage(root: HTMLElement, sec: SectionMeta, tab: TableMeta, q: string) {
  const s = page(root, sec, tab);
  const rows = ISOTOPES.flatMap((r) => r.isos.map((i) => ({ e: ELEMENTS.find((x) => x.sym === r.sym)!, ...i })));
  s.wrap.innerHTML = `${head(sec, tab)}
    <div class="dtools"><label>${esc(t('dtElement'))} <select id="isoEl">${ISOTOPES.map((r) => {
      const e = ELEMENTS.find((x) => x.sym === r.sym)!;
      return `<option value="${r.sym}"${r.sym === 'Cl' ? ' selected' : ''}>${e.z} ${r.sym} ${esc(main(e))}</option>`;
    }).join('')}</select></label><a id="isoLink" class="dlink"></a></div>
    <section class="dsec" id="isoBox" aria-live="polite"></section>
    <p class="dnote">方括号是区间：不同来源的天然样品，丰度在这个范围内变化，图中的条画到区间中点，浅色段是整个区间。圆括号里是最后几位数字的不确定度。丰度是摩尔分数，同一元素各同位素之和为 1。</p>
    <p class="dnote">质谱中 Cl、Br 的 M 与 M+2 峰高度比就来自这里：³⁵Cl 与 ³⁷Cl 约 3∶1，⁷⁹Br 与 ⁸¹Br 约 1∶1，见<a href="#/organic/structure-determination/mass-spec">质谱</a>。</p>
    ${folded(rows.length)}${sourcesHtml(SOURCES.filter((x) => x.id === 'ciaaw-iso'))}${reportLink()}`;
  const sel = s.wrap.querySelector<HTMLSelectElement>('#isoEl')!;
  const draw = () => {
    s.wrap.querySelector('#isoBox')!.innerHTML = isotopeChart(ISOTOPES.find((r) => r.sym === sel.value)!);
    const a = s.wrap.querySelector<HTMLAnchorElement>('#isoLink')!;
    a.href = `#/data/elements/${sel.value}`;
    a.textContent = `${t('dtOpen')} · ${sel.value}`;
  };
  sel.addEventListener('change', draw);
  draw();
  table(s.wrap.querySelector('.grid')!, {
    rows,
    id: (r) => `${r.e.sym}-${r.a}`,
    text: (r) => `${r.e.sym} ${r.e.en} ${r.e.zh} ${r.a}${r.e.sym}`,
    cols: [
      { key: 'z', label: 'dtZ', num: true, val: (r) => r.e.z, html: (r) => String(r.e.z) },
      { key: 'el', label: 'dtElement', val: (r) => r.e.sym, html: (r) => `<a href="#/data/elements/${r.e.sym}">${r.e.sym}</a> ${esc(pair(r.e))}` },
      { key: 'a', label: 'dtMassNo', num: true, val: (r) => r.a, html: (r) => String(r.a) },
      { key: 'x', label: 'dtAbund', num: true, val: (r) => abundance(r.x).mid, html: (r) => esc(r.x) },
    ],
  }, q);
  return s;
}

/* ---------- constants ---------- */
const power = (v: string, exp: number) => esc(v.replace('-', '−')) + (exp ? ` × 10<sup>${String(exp).replace('-', '−')}</sup>` : '');
const unitHtml = (u: string) => esc(u).replace(/\^(-?\d+)/g, (_, n: string) => `<sup>${n.replace('-', '−')}</sup>`);

function constantsPage(root: HTMLElement, sec: SectionMeta, tab: TableMeta, q: string) {
  const s = page(root, sec, tab);
  const rows = CONSTANTS.map((c, i) => ({ ...c, name: { en: CONST_PICKS[i][1], zh: CONST_PICKS[i][3] }, sym: CONST_PICKS[i][2], g: CONST_PICKS[i][4] }));
  s.wrap.innerHTML = `${head(sec, tab)}<p class="dnote">“精确值”由 SI 的定义直接决定，没有不确定度；末尾的“…”表示后面还有数字。</p>${folded(rows.length, true)}${sourcesHtml([CODATA])}${reportLink()}`;
  table(s.wrap.querySelector('.grid')!, {
    rows,
    id: (r) => r.id,
    text: (r) => `${r.name.zh} ${r.name.en} ${r.id}`,
    group: { label: 'dtClass', options: CONST_GROUPS, of: (r) => r.g },
    cols: [
      { key: 'name', label: 'dtName', val: (r) => main(r.name), html: (r) => `<span class="wrapc">${esc(pair(r.name))}</span>` },
      { key: 'sym', label: 'dtSymbol', val: (r) => r.id, html: (r) => r.sym },
      { key: 'v', label: 'dtValue', val: (r) => numeric(r), html: (r) => power(r.v.replace('...', '…'), r.exp) },
      { key: 'u', label: 'dtUncert', val: (r) => (r.u === null ? 0 : numeric({ ...r, v: r.u, exp: r.uexp })), html: (r) => (r.u === null ? esc(t('dtExact')) : power(r.u, r.uexp)) },
      { key: 'unit', label: 'dtUnit', val: (r) => r.unit, html: (r) => unitHtml(r.unit) || '1' },
    ],
  }, q);
  return s;
}

/* ---------- units ---------- */
function unitsPage(root: HTMLElement, sec: SectionMeta, tab: TableMeta) {
  const s = page(root, sec, tab);
  s.wrap.innerHTML = `${head(sec, tab)}<p class="dnote">${esc(t('dtUnitsHint'))}</p><div class="dsecs units">${UNIT_GROUPS.map(
    (g) =>
      `<section class="dsec" data-g="${g.id}"><h2>${esc(pair(g))}</h2>${g.units.map((u) => `<label class="uf"><input type="text" inputmode="decimal" autocomplete="off" data-u="${u.id}" aria-label="${esc(`${main(g)}: ${u.name}`)}"><span>${u.label}</span><small>${esc(u.name)}</small></label>`).join('')}<p class="dsubj">${esc(g.note)}</p></section>`,
  ).join('')}</div>${sourcesHtml([{ ...CODATA, what: '换算用到的物理常数；其余系数由单位的定义计算' }])}${reportLink()}`;
  for (const g of UNIT_GROUPS) {
    const box = s.wrap.querySelector<HTMLElement>(`[data-g="${g.id}"]`)!;
    const input = (id: string) => box.querySelector<HTMLInputElement>(`[data-u="${id}"]`)!;
    const spread = (from: string, x: number) => {
      const base = g.units.find((u) => u.id === from)!.to(x);
      for (const u of g.units) if (u.id !== from) input(u.id).value = show(u.from(base));
    };
    input(g.units[0].id).value = String(g.start);
    spread(g.units[0].id, g.start);
    box.addEventListener('input', (e) => {
      const el = e.target as HTMLInputElement;
      // full-width digits, decimal commas and spaces are accepted
      const raw = el.value.normalize('NFKC').replace(/\s/g, '').replace(/−/g, '-').replace(',', '.');
      const x = raw === '' ? NaN : +raw;
      el.setAttribute('aria-invalid', String(raw !== '' && !Number.isFinite(x)));
      spread(el.dataset.u!, x);
    });
  }
  return s;
}

/* ---------- pKa in water ---------- */
const RATING: Record<PkaRow['rating'], UiKey> = { Reliable: 'dtReliable', Approximate: 'dtApprox', Uncertain: 'dtUncertain' };
const isBase = (r: PkaRow) => ['amine', 'aryl'].includes(PKA_PICKS[r.i].cls);
const pv = (r: PkaRow) => (r.rating === 'Uncertain' ? '≈ ' : '') + r.v.replace('-', '−');
const rid = (r: PkaRow) => `${r.i}-${r.step}`;

/** pKa scale: one lane per class of compound, a dot per ionization step */
function ladder(): string {
  const W = 1100;
  const L = 178;
  const LH = 46;
  const lanes = Object.entries(PKA_CLASSES) as [PkaClass, string][];
  const H = lanes.length * LH + 44;
  const x = (p: number) => L + ((p - 0) / 17) * (W - L - 20);
  const ticks = Array.from({ length: 18 }, (_, i) => i).map((p) => `<line class="gr" x1="${x(p)}" x2="${x(p)}" y1="8" y2="${H - 34}"/><text x="${x(p)}" y="${H - 18}" text-anchor="middle">${p}</text>`).join('');
  const body = lanes
    .map(([c, name], k) => {
      const y0 = 8 + LH * k + LH / 2;
      const items = PKA_WATER.filter((r) => PKA_PICKS[r.i].cls === c).sort((a, b) => +a.v - +b.v);
      // dots closer than their width are moved up or down in turn, so none hides another
      const last = [-99, -99, -99];
      const dots = items
        .map((r) => {
          const px = x(+r.v);
          let q = last.findIndex((v) => px - v >= 11);
          if (q < 0) q = last.indexOf(Math.min(...last));
          last[q] = px;
          const label = `${PKA_PICKS[r.i].zh}（${PKA_PICKS[r.i].en}） p${isBase(r) ? 'KaH' : 'Ka'}${PKA_PICKS[r.i].steps.length > 1 ? r.step : ''} ${pv(r)}`;
          return `<circle cx="${px.toFixed(1)}" cy="${y0 + [0, -13, 13][q]}" r="5" data-id="${rid(r)}" class="${r.rating === 'Uncertain' ? 'unc' : ''}"><title>${esc(label)}</title></circle>`;
        })
        .join('');
      return `<text class="lane" x="0" y="${y0 + 4}">${esc(name)}</text><line class="gr" x1="${L}" x2="${W - 20}" y1="${8 + LH * (k + 1)}" y2="${8 + LH * (k + 1)}"/>${dots}`;
    })
    .join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc('62 种化合物在水中的 pKa 标尺；全部数值见下面的表')}">${ticks}${body}<text x="${(W + L) / 2}" y="${H - 2}" text-anchor="middle">pKa（碱：共轭酸的 pKa）</text></svg>`;
}

function pkaPage(root: HTMLElement, sec: SectionMeta, tab: TableMeta, q: string) {
  const s = page(root, sec, tab);
  const org = SUBJECTS.find((x) => x.id === 'organic')!;
  s.wrap.innerHTML = `${head(sec, tab)}<p class="dnc">${esc(t('dtNc'))}</p>
    <div class="dscroll"><div class="dtrend ladder">${ladder()}</div></div><p class="dtip" aria-live="polite">点标尺上的圆点，或在下面的表里展开一行，查看结构、测定条件和原始文献。空心点是数据集评为“不确定”的数值。</p>
    <p class="dnote">越靠左，酸越强。胺和杂环给出的是共轭酸的 pKa（pKaH）：数值越大，碱越强。全部是 25 °C、普通水溶液中的测定值。</p>
    <p class="dnote">同一化合物常有很多测定值。这里按数据集的可靠性评级选一条，同级时优先稀溶液，不取平均；测定条件不同的数值不能直接比较，尤其是写着“I = …”的高离子强度条件。</p>
    ${folded(PKA_WATER.length)}${sourcesHtml(PKA_SOURCES)}${reportLink()}`;
  const open = table<PkaRow>(s.wrap.querySelector('.grid')!, {
    rows: PKA_WATER,
    id: rid,
    text: (r) => `${PKA_PICKS[r.i].zh} ${PKA_PICKS[r.i].en}`,
    group: { label: 'dtClass', options: PKA_CLASSES, of: (r) => PKA_PICKS[r.i].cls },
    cols: [
      { key: 'name', label: 'dtCompound', val: (r) => main(PKA_PICKS[r.i]), html: (r) => esc(pair(PKA_PICKS[r.i])) },
      { key: 'step', label: 'dtStep', num: true, val: (r) => r.step, html: (r) => (PKA_PICKS[r.i].steps.length > 1 ? `p<i>K</i><sub>a${isBase(r) ? 'H' : ''}${r.step}</sub>` : `p<i>K</i><sub>a${isBase(r) ? 'H' : ''}</sub>`) },
      { key: 'v', label: 'dtValue', num: true, val: (r) => +r.v, html: (r) => `<b>${esc(pv(r))}</b>` },
      { key: 'cond', label: 'dtCond', val: (r) => conditions(r.remark), html: (r) => esc(conditions(r.remark)) },
      { key: 'rating', label: 'dtRating', val: (r) => ['Reliable', 'Approximate', 'Uncertain'].indexOf(r.rating), html: (r) => esc(t(RATING[r.rating])) },
    ],
    detail: (r, box) => {
      const p = PKA_PICKS[r.i];
      const links = PKA_LINKS[p.cls].map((c) => [...org.reactions.catalog, ...org.knowledge.catalog].find((e) => e.code === c)!).filter(Boolean);
      box.innerHTML = `<div class="pkd"><div class="st" aria-hidden="true"></div><div>${p.note ? `<p>${esc(p.note).replace('待核实', '<span class="tbd">待核实</span>')}</p>` : ''}
        <p><b>${esc(t('dtCond'))}</b> 25 °C，水；${esc(r.remark) || '数据集没有备注'}</p>
        <p><b>${esc(t('dtOthers'))}</b> ${r.all[1] === r.all[2] ? `${r.all[0]}（${r.all[1]}）` : esc(t('dtRange', { n: r.all[0], lo: r.all[1], hi: r.all[2] }))}</p>
        <p><b>${esc(t('knSources'))}</b> ${esc(r.lit || '数据集没有给出文献')}（${esc(r.entry)}，${esc(r.ref)}）</p>
        <p>${links.map((e) => `<a href="${reactionHref(org, e)}">${esc(reactionName(e))}</a>`).join(' · ')}</p></div></div>`;
      const st = box.querySelector('.st')!;
      void import('../chem/structure.ts').then((m) => m.describe(p.smiles, { w: 200, h: 130 })).then((d) => {
        st.innerHTML = d.ok ? d.svg : '';
      });
    },
  }, q);
  s.wrap.querySelector('.ladder')!.addEventListener('click', (e) => {
    const id = (e.target as Element).closest('circle')?.getAttribute('data-id');
    if (id) open(id);
  });
  return s;
}

export function otherTable(root: HTMLElement, sec: SectionMeta, tab: TableMeta, q: string) {
  const make = { isotopes: isotopesPage, constants: constantsPage, units: unitsPage, 'pka-water': pkaPage, ...ORGANIC_PAGES, ...INORGANIC_PAGES }[tab.id];
  if (!make) throw new Error(`no page for table ${tab.id}`);
  return make(root, sec, tab, q);
}
