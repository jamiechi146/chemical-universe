// About (#/about): purpose, licences, AI-generated content, privacy, error reports and contributing.
import { esc } from '../dom.ts';
import { lang, t, type UiKey } from '../i18n/index.ts';
import { footer, topbar } from './chrome.ts';
import { REPO } from '../site.ts';
import openData from 'virtual:open-data';
import errataMd from '../../docs/ERRATA.md?raw';
import type { Page } from '../router.ts';

const SECTIONS: [UiKey, UiKey, string][] = [
  ['aboutPurposeH', 'aboutPurpose', 'purpose'],
  ['aboutLicenseH', 'aboutLicense', 'license'],
  ['aboutDataH', 'aboutData', 'data'],
  ['aboutAiH', 'aboutAi', 'ai'],
  ['aboutPrivacyH', 'aboutPrivacy', 'privacy'],
  ['aboutReportH', 'aboutReport', 'report'],
];

/** download links: the two packages, and each dataset as JSON and CSV where the build has separate files */
function dataHtml(): string {
  const kb = (n: number) => `${Math.max(1, Math.round(n / 1024))} KB`;
  const [main, nc] = openData.packages;
  const pack = (p: typeof main, label: UiKey) => `<li><a class="btn" href="open-data/${p.name}" download="${p.name}" data-pack="${p.name}">${esc(t(label))}</a> <span>ZIP · ${kb(p.size)} · ${esc(p.licence)}</span></li>`;
  const row = (d: (typeof openData.sets)[number]) => {
    const f = (ext: string) => `<a href="open-data/${d.id}.${ext}" download="${d.id}.${ext}">${ext.toUpperCase()}</a>`;
    return `<tr><td>${esc(lang() === 'zh' ? d.zh : d.en)}</td><td class="num">${d.rows}</td><td>${esc(d.licence)}</td>${openData.separate ? `<td>${f('json')} · ${f('csv')}</td>` : ''}</tr>`;
  };
  return `<ul class="packs">${pack(main, 'dataAll')}${pack(nc, 'dataPka')}</ul><p class="dnc">${esc(t('dataNc'))}</p>
    <details class="dall"><summary>${esc(t('dataList'))} <small>${openData.sets.length}</small></summary><div class="dscroll"><table class="dtable"><thead><tr><th scope="col">${esc(t('dtName'))}</th><th scope="col" class="num">${esc(t('dataRowsH'))}</th><th scope="col">${esc(t('aboutLicenseH'))}</th>${openData.separate ? `<th scope="col">${esc(t('dataFiles'))}</th>` : ''}</tr></thead><tbody>${openData.sets.map(row).join('')}</tbody></table></div></details>
    <p class="links"><a href="${REPO}/blob/main/README.md" target="_blank" rel="noopener">${esc(t('dataFormat', { v: openData.format }))}</a></p>`;
}

export function aboutPage(root: HTMLElement): Page {
  const bar = topbar(undefined, { href: '#/about', label: t('about') });
  const page = document.createElement('div');
  page.className = 'page';
  page.appendChild(bar.el);
  const wrap = document.createElement('div');
  wrap.className = 'wrap about';
  const links: Record<string, string> = {
    license: `<p class="links"><a href="${REPO}/blob/main/LICENSE" target="_blank" rel="noopener">LICENSE (MIT)</a> · <a href="${REPO}/blob/main/LICENSE-CONTENT" target="_blank" rel="noopener">LICENSE-CONTENT (CC BY 4.0)</a> · <a href="${REPO}/blob/main/THIRD_PARTY_LICENSES.md" target="_blank" rel="noopener">THIRD_PARTY_LICENSES</a></p>`,
    data: dataHtml(),
    report: `<p class="links"><a href="${REPO}/issues/new/choose" target="_blank" rel="noopener">${esc(t('issuesLink'))}</a> · <a href="${REPO}/blob/main/CONTRIBUTING.md" target="_blank" rel="noopener">${esc(t('contributingLink'))}</a> · <a href="${REPO}" target="_blank" rel="noopener">${esc(t('repoLink'))}</a> · <a href="#/errata">${esc(t('errata'))}</a></p>`,
  };
  wrap.innerHTML = `<h1>${esc(t('aboutTitle'))}</h1>` + SECTIONS.map(([h, p, id]) => `<section id="about-${id}"><h2>${esc(t(h))}</h2><p>${esc(t(p))}</p>${links[id] ?? ''}</section>`).join('');
  // the single-file build has no files beside it: the packages are inside the page
  const urls: string[] = [];
  for (const p of openData.packages) {
    if (!p.base64) continue;
    const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(p.base64), (c) => c.charCodeAt(0))], { type: 'application/zip' }));
    urls.push(url);
    wrap.querySelector<HTMLAnchorElement>(`[data-pack="${p.name}"]`)!.href = url;
  }
  page.appendChild(wrap);
  page.appendChild(footer());
  root.appendChild(page);
  document.title = `${t('about')} · CHEMICAL UNIVERSE`;
  return {
    kind: 'about',
    destroy() {
      urls.forEach((u) => URL.revokeObjectURL(u));
      bar.destroy();
      page.remove();
    },
  };
}

/** placeholder for a reserved site section that is not built yet (books, paths, practice, ...) */
export function buildingPage(root: HTMLElement): Page {
  const bar = topbar(undefined, { href: '#/', label: t('building') });
  const page = document.createElement('div');
  page.className = 'page';
  page.appendChild(bar.el);
  const wrap = document.createElement('div');
  wrap.className = 'wrap';
  wrap.innerHTML = `<div class="notyet"><h2>${esc(t('building'))}</h2><p>${esc(t('sectionBuilding'))}</p><p><a href="#/">${esc(t('backHome'))}</a></p></div>`;
  page.appendChild(wrap);
  page.appendChild(footer());
  root.appendChild(page);
  return {
    kind: 'building',
    destroy() {
      bar.destroy();
      page.remove();
    },
  };
}

/** rows of the table in docs/ERRATA.md (date, item, original error, correction); newest first */
export function errataRows(md: string): string[][] {
  return md
    .split('\n')
    .filter((l) => l.trim().startsWith('|'))
    .map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()))
    .filter((cells, i) => i > 1 && cells.length >= 4 && cells.some(Boolean));
}

/** errata (#/errata): corrected errors, read from docs/ERRATA.md at build time */
export function errataPage(root: HTMLElement): Page {
  const bar = topbar(undefined, { href: '#/errata', label: t('errata') });
  const page = document.createElement('div');
  page.className = 'page';
  page.appendChild(bar.el);
  const wrap = document.createElement('div');
  wrap.className = 'wrap about';
  const rows = errataRows(errataMd);
  const table = rows.length
    ? `<table class="errata"><thead><tr><th>${esc(t('errataDate'))}</th><th>${esc(t('errataItem'))}</th><th>${esc(t('errataWrong'))}</th><th>${esc(t('errataFix'))}</th></tr></thead><tbody>${rows
        .map((r) => `<tr>${r.slice(0, 4).map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`)
        .join('')}</tbody></table>`
    : `<p class="building">${esc(t('errataEmpty'))}</p>`;
  wrap.innerHTML = `<h1>${esc(t('errata'))}</h1><p class="lead">${esc(t('errataLead'))}</p>${table}`;
  page.appendChild(wrap);
  page.appendChild(footer());
  root.appendChild(page);
  document.title = `${t('errata')} · CHEMICAL UNIVERSE`;
  return {
    kind: 'errata',
    destroy() {
      bar.destroy();
      page.remove();
    },
  };
}
