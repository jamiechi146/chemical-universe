// Parts shared by the pages of the inorganic data tables: detail card, chart box, radio switch, links to items.
import type { SectionMeta, TableMeta } from '../data/tables/types.ts';
import { SUBJECTS, entryByPath, reactionHref } from '../registry.ts';
import { esc } from '../dom.ts';
import { reactionName, t, type UiKey } from '../i18n/index.ts';
import type { page } from './data-tables.ts';
import { chart, type ChartSpec } from './data-organic.ts';

export type Page = (root: HTMLElement, sec: SectionMeta, tab: TableMeta, q: string) => ReturnType<typeof page>;

export const tbd = (s: string) => esc(s).replace(/待核实|存在争议/g, '<span class="tbd">$&</span>');
export const itemLinks = (list: string[]) =>
  list
    .map((l) => {
      const [s, m, id] = l.split('/');
      const subject = SUBJECTS.find((x) => x.id === s)!;
      const e = entryByPath(subject, m, id)!;
      return `<a href="${reactionHref(subject, e)}">${esc(reactionName(e))}</a>`;
    })
    .join(' · ');
export const card = (note: string | undefined, body: string, links: string[]) =>
  `<div class="pkd nost"><div>${note ? `<p>${tbd(note)}</p>` : ''}${body}${links.length ? `<p><b>${esc(t('knLinks'))}</b> ${itemLinks(links)}</p>` : ''}</div></div>`;
export const chartBox = (c: ChartSpec, id = '') => `<div class="dscroll" tabindex="0" role="group" aria-label="${esc(c.title)}"><div class="dtrend ladder"${id ? ` id="${id}"` : ''}>${chart(c)}</div></div>`;
export const seg = (name: string, legend: UiKey, options: [string, string][], on: string) =>
  `<fieldset class="dseg"><legend>${esc(t(legend))}</legend>${options.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}"${v === on ? ' checked' : ''}><span>${esc(l)}</span></label>`).join('')}</fieldset>`;
/** a click on a mark of a chart opens the row in the table below it */
export const follow = (box: Element, go: (id: string) => void) =>
  box.addEventListener('click', (e) => {
    const id = (e.target as Element).closest('[data-id]')?.getAttribute('data-id');
    if (id) go(id);
  });
export const HINT = '<p class="dtip">点图上的标记，在下面的表里打开对应的一行。</p>';
/** small table inside a detail card */
export const mini = (heads: string[], rows: string[][]) =>
  `<table class="dtable mini"><thead><tr>${heads.map((h) => `<th scope="col"><span class="thp">${esc(h)}</span></th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
