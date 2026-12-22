// Open data as files: one JSON and one CSV per dataset, an index, a licence note, and two ZIP packages: everything
// under CC BY 4.0, and the pKa table (IUPAC dataset, CC BY-NC 4.0) on its own.
import { crc32, deflateRawSync } from 'node:zlib';
import { FORMAT, datasets, type Cell, type Dataset } from './datasets.ts';

export const MAIN_ZIP = 'chemical-universe-open-data.zip';
export const NC_ZIP = 'chemical-universe-pka-water-cc-by-nc.zip';
const SITE = 'CHEMICAL UNIVERSE';
const REPO = 'https://github.com/garnettdonnie7-svg/chemical-universe';
const LIST_SEP = ' | ';

const cellText = (v: Cell): string => (v === null ? '' : Array.isArray(v) ? v.join(LIST_SEP) : String(v));
const quote = (s: string) => (/[",\r\n]/.test(s) || s !== s.trim() ? `"${s.replace(/"/g, '""')}"` : s);
/** RFC 4180, UTF-8 with a byte-order mark so that spreadsheet programs recognise the encoding */
export const toCsv = (d: Dataset): string => '\ufeff' + [d.columns.map((c) => c.key), ...d.rows.map((r) => d.columns.map((c) => cellText(r[c.key])))].map((l) => l.map(quote).join(',')).join('\r\n') + '\r\n';

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [[]];
  let f = '';
  let q = false;
  const s = text.replace(/^\ufeff/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c !== '"') f += c;
      else if (s[i + 1] === '"') f += s[i++];
      else q = false;
    } else if (c === '"') q = true;
    else if (c === ',') {
      rows.at(-1)!.push(f);
      f = '';
    } else if (c === '\r' && s[i + 1] === '\n') {
      rows.at(-1)!.push(f);
      f = '';
      i++;
      if (i + 1 < s.length) rows.push([]);
    } else f += c;
  }
  return rows;
}

const attribution = (d: Dataset) =>
  d.licence === 'CC BY 4.0'
    ? `${SITE} contributors, ${REPO}`
    : `IUPAC Digitized pKa Dataset, Copyright (c) 2026 International Union of Pure and Applied Chemistry. Reproduced by permission of International Union of Pure and Applied Chemistry. Selection: ${SITE} contributors, ${REPO}`;
const licenceUrl = (d: Dataset) => `https://creativecommons.org/licenses/${d.licence === 'CC BY 4.0' ? 'by' : 'by-nc'}/4.0/`;

export const toJson = (d: Dataset): string =>
  JSON.stringify({ format: FORMAT, id: d.id, name: { zh: d.zh, en: d.en }, licence: d.licence, licence_url: licenceUrl(d), attribution: attribution(d), sources: d.sources, columns: d.columns, rows: d.rows }, null, 1) + '\n';

const licenceText = (nc: boolean) =>
  nc
    ? `${SITE} open data, format ${FORMAT}: pKa in water

This table is NOT under CC BY 4.0. It is a selection from the IUPAC Digitized pKa Dataset v2.4a
(https://doi.org/10.5281/zenodo.7236452), Copyright (c) 2026 International Union of Pure and Applied Chemistry,
licensed under CC BY-NC 4.0 (https://creativecommons.org/licenses/by-nc/4.0/). Reproduced by permission of
International Union of Pure and Applied Chemistry. Non-commercial use only.

这张表不采用 CC BY 4.0，而是 CC BY-NC 4.0，不得商用；使用时须注明 IUPAC。
`
    : `${SITE} open data, format ${FORMAT}

Licence: CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
Credit: "${SITE} contributors", with a link to ${REPO}, and say if you changed anything.

The licence covers the work of this site: selection, arrangement, names, explanations and computed values. Measured
values quoted from other publications (files "table-*") stay subject to the terms of their sources, which are listed
with their rights in every JSON file under "sources".

The data are AI-assisted and not fully reviewed; the column "review" gives the status of each item. No warranty.

许可证：CC BY 4.0。使用时请注明“${SITE} contributors”并附上仓库链接，有改动请说明。
许可证涵盖本站的选取、编排、名称、说明和计算结果；引自其他出版物的实测值（table-* 文件）仍受原来源的条款约束，
每个 JSON 文件的 sources 里列出了来源和版权归属。内容由 AI 辅助生成，尚未全部审核，不作任何担保。
`;

export interface OpenFile {
  name: string;
  data: Uint8Array;
}

/** ZIP archive (deflate) with fixed time stamps, so the same data give the same bytes */
export function zip(files: OpenFile[]): Uint8Array {
  const parts: Buffer[] = [];
  const dir: Buffer[] = [];
  let at = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8');
    const body = deflateRawSync(f.data, { level: 9 });
    const h = Buffer.alloc(26);
    h.writeUInt16LE(20, 0); // version needed
    h.writeUInt16LE(0x0800, 2); // UTF-8 names
    h.writeUInt16LE(8, 4); // deflate
    h.writeUInt16LE(0, 6);
    h.writeUInt16LE(0x5c21, 8); // 2026-01-01
    h.writeUInt32LE(crc32(f.data), 10);
    h.writeUInt32LE(body.length, 14);
    h.writeUInt32LE(f.data.length, 18);
    h.writeUInt16LE(name.length, 22);
    parts.push(Buffer.from([0x50, 0x4b, 3, 4]), h, name, body);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(at, 10);
    dir.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), h, tail, name);
    at += 30 + name.length + body.length;
  }
  const d = Buffer.concat(dir);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(d.length, 12);
  end.writeUInt32LE(at, 16);
  return new Uint8Array(Buffer.concat([...parts, d, end]));
}

export interface OpenData {
  sets: Dataset[];
  /** every file to publish, the two packages included */
  files: OpenFile[];
}

export async function openData(): Promise<OpenData> {
  const sets = await datasets();
  const enc = (s: string) => new Uint8Array(Buffer.from(s, 'utf8'));
  const make = (d: Dataset): OpenFile[] => [{ name: `${d.id}.json`, data: enc(toJson(d)) }, { name: `${d.id}.csv`, data: enc(toCsv(d)) }];
  const index = (list: Dataset[]) =>
    enc(JSON.stringify({ format: FORMAT, site: SITE, repository: REPO, datasets: list.map((d) => ({ id: d.id, name: { zh: d.zh, en: d.en }, licence: d.licence, rows: d.rows.length, columns: d.columns.length, files: [`${d.id}.json`, `${d.id}.csv`] })) }, null, 1) + '\n');
  const free = sets.filter((d) => d.licence === 'CC BY 4.0');
  const nc = sets.filter((d) => d.licence !== 'CC BY 4.0');
  const licence = { name: 'LICENSE.txt', data: enc(licenceText(false)) };
  const ncLicence = { name: 'LICENSE-pka-water.txt', data: enc(licenceText(true)) };
  const [freeFiles, ncFiles] = [free.flatMap(make), nc.flatMap(make)];
  return {
    sets,
    files: [
      ...freeFiles, ...ncFiles, licence, ncLicence, { name: 'index.json', data: index(sets) },
      { name: MAIN_ZIP, data: zip([licence, { name: 'index.json', data: index(free) }, ...freeFiles]) },
      { name: NC_ZIP, data: zip([{ ...ncLicence, name: 'LICENSE.txt' }, { name: 'index.json', data: index(nc) }, ...ncFiles]) },
    ],
  };
}
