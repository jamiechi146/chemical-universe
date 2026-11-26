// npm run validate: structural checks on the catalog and every reaction data file.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { parseCatalog, parseKnowledgeCatalog, renderGenerated, renderKnowledgeGenerated } from './catalog-parse.ts';
import { validateReaction } from '../src/engine/validate.ts';
import type { Reaction } from '../src/engine/types.ts';
import { CJK, MARKERS, sourceStrings, type RxDict, type TLang } from '../src/i18n/rx-paths.ts';
import { existsSync } from 'node:fs';

const root = fileURLToPath(new URL('..', import.meta.url));
const issues: string[] = [];

// 1. catalog parses cleanly and the generated module is in sync
const md = readFileSync(join(root, 'docs/catalog.md'), 'utf8');
const parsed = parseCatalog(md);
issues.push(...parsed.problems.map((p) => `catalog: ${p}`));
const generated = readFileSync(join(root, 'src/data/organic/catalog.generated.ts'), 'utf8').replace(/\r\n/g, '\n');
if (generated !== renderGenerated(parsed)) issues.push('catalog: src/data/organic/catalog.generated.ts 与 docs/catalog.md 不同步，请运行 node scripts/gen-catalog.ts');
const catalog = parsed.entries.map((e) => ({ id: e.id, module: e.module }));

// 1b. knowledge catalogue parses cleanly, its generated module is in sync, module ids do not collide with
//     reaction modules, and every cross-link names an existing item
const kParsed = parseKnowledgeCatalog(readFileSync(join(root, 'docs/catalog/organic-knowledge.md'), 'utf8'));
issues.push(...kParsed.problems.map((p) => `knowledge catalog: ${p}`));
const kGenerated = readFileSync(join(root, 'src/data/organic/knowledge-catalog.generated.ts'), 'utf8').replace(/\r\n/g, '\n');
if (kGenerated !== renderKnowledgeGenerated(kParsed, 'docs/catalog/organic-knowledge.md')) issues.push('knowledge catalog: knowledge-catalog.generated.ts 与 docs/catalog/organic-knowledge.md 不同步，请运行 node scripts/gen-catalog.ts');
for (const m of kParsed.modules) if (parsed.modules.some((r) => r.id === m.id)) issues.push(`knowledge catalog: 模块 ID ${m.id} 与反应模块重复`);
const allCodes = new Set([...parsed.entries.map((e) => e.code), ...kParsed.entries.map((e) => e.code)]);
for (const e of kParsed.entries) {
  for (const l of e.links ?? []) {
    const [subj, code] = l.split('/');
    if (subj !== 'organic' || !allCodes.has(code)) issues.push(`knowledge catalog: ${e.code} 的交叉链接 ${l} 找不到目标`);
  }
}
const LEVEL_IDS = ['high-school', 'undergraduate', 'graduate', 'doctoral'];
for (const e of [...parsed.entries, ...kParsed.entries]) if (!e.level || !LEVEL_IDS.includes(e.level)) issues.push(`${e.code}：缺少学段`);

// 2. every reaction data file
const dataDir = join(root, 'src/data/organic');
let count = 0;
let glossaryCount = 0;
const loaded: Record<string, Reaction> = {};
for (const mod of readdirSync(dataDir)) {
  const dir = join(dataDir, mod);
  if (!statSync(dir).isDirectory()) continue;
  if (!parsed.modules.some((m) => m.id === mod)) issues.push(`目录 ${mod} 不是目录中的模块`);
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts'))) {
    const id = f.replace(/\.ts$/, '');
    try {
      const m = await import(pathToFileURL(join(dir, f)).href);
      const rx = m.default as Reaction;
      if (!rx) {
        issues.push(`${mod}/${id}: 没有默认导出`);
        continue;
      }
      issues.push(...validateReaction(rx, { module: mod, file: id, catalog }));
      loaded[`${mod}/${id}`] = rx;
      count++;
    } catch (e) {
      issues.push(`${mod}/${id}: 载入失败：${(e as Error).message}`);
    }
  }
}

// 2b. registry: eight subjects, none using a reserved route word; every data folder belongs to a subject
const regSrc = readFileSync(join(root, 'src/registry.ts'), 'utf8');
const subjectIds = [...regSrc.slice(regSrc.indexOf('const META')).matchAll(/\{ id: '([a-z-]+)'/g)].map((m) => m[1]);
const reserved = [...(regSrc.match(/RESERVED = \[([^\]]*)\]/)?.[1] ?? '').matchAll(/'([a-z-]+)'/g)].map((m) => m[1]);
if (subjectIds.length !== 8) issues.push(`registry: 应注册 8 个学科，实际 ${subjectIds.length} 个`);
if (reserved.length === 0) issues.push('registry: 找不到保留路由词 RESERVED');
for (const id of subjectIds) if (reserved.includes(id)) issues.push(`registry: 学科 ID ${id} 是保留路由词`);
for (const d of readdirSync(join(root, 'src/data'))) {
  if (statSync(join(root, 'src/data', d)).isDirectory() && !subjectIds.includes(d) && !['glossary', 'books'].includes(d)) issues.push(`src/data/${d} 不是已注册的学科`);
}

// 2c. interface dictionary: every key has text in all four languages (the type already forces the keys;
//     only the translated-text notices may be empty in Chinese)
{
  const src = readFileSync(join(root, 'src/i18n/index.ts'), 'utf8');
  for (const lang of ['zh', 'en', 'ja', 'fi']) {
    const start = src.search(new RegExp(`^const ${lang}(: Dict)? = \\{`, 'm'));
    if (start < 0) {
      issues.push(`i18n: 找不到 ${lang} 词典`);
      continue;
    }
    const block = src.slice(start, src.indexOf('\n};', start));
    for (const m of block.matchAll(/^ {2}(\w+): (['"`])(.*)\2,$/gm)) {
      if (m[3].trim() === '' && !(lang === 'zh' && (m[1] === 'translatedNotice' || m[1] === 'untranslated'))) issues.push(`i18n: ${lang}.${m[1]} 为空`);
    }
  }
}

// 2d. review status (src/data/review.ts): keys name existing items; "reviewed" carries reviewer and date,
//     "questioned" a note. Items not listed are unreviewed, so every item has a status.
{
  const { REVIEW } = (await import(pathToFileURL(join(root, 'src/data/review.ts')).href)) as typeof import('../src/data/review.ts');
  for (const [key, r] of Object.entries(REVIEW)) {
    const [subj, mod, id] = key.split('/');
    if (!subjectIds.includes(subj) || !loaded[`${mod}/${id}`] || subj !== 'organic') issues.push(`review: 找不到条目 ${key}`);
    if (!['unreviewed', 'reviewed', 'questioned'].includes(r.status)) issues.push(`review: ${key} 的状态 ${r.status} 无效`);
    if (r.status === 'reviewed' && (!r.reviewer || !/^\d{4}-\d{2}-\d{2}$/.test(r.date ?? ''))) issues.push(`review: ${key} 已审核但缺少审核人或日期（YYYY-MM-DD）`);
    if (r.status === 'questioned' && !r.note) issues.push(`review: ${key} 有疑问但没有说明`);
  }
}

// 2e. errata (docs/ERRATA.md): every table row has date, item, original error and correction
{
  const rows = readFileSync(join(root, 'docs/ERRATA.md'), 'utf8')
    .split('\n')
    .filter((l) => l.trim().startsWith('|'))
    .slice(2);
  for (const r of rows) {
    const cells = r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
    if (cells.length !== 4 || cells.some((c) => !c)) issues.push(`errata: 行不完整：${r.trim()}`);
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(cells[0])) issues.push(`errata: 日期格式应为 YYYY-MM-DD：${cells[0]}`);
  }
}

// 2f. glossary (src/data/glossary/<subject>.ts, docs/spec/glossary.md)
{
  const dir = join(root, 'src/data/glossary');
  const terms: import('../src/data/glossary/types.ts').Term[] = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts') && x !== 'types.ts')) {
    const m = await import(pathToFileURL(join(dir, f)).href);
    if (!Array.isArray(m.TERMS)) issues.push(`glossary/${f}: 没有导出 TERMS`);
    else terms.push(...m.TERMS);
  }
  const ids = new Set<string>();
  const forms: Record<string, Map<string, string>> = { zh: new Map(), en: new Map(), ja: new Map(), fi: new Map() };
  const synOwner = new Map<string, string>();
  for (const x of terms) {
    const w = `glossary: ${x.id}`;
    if (ids.has(x.id)) issues.push(`${w} ID 重复`);
    ids.add(x.id);
    if (!subjectIds.includes(x.subject)) issues.push(`${w} 学科 ${x.subject} 未注册`);
    if (!x.zh?.trim() || !x.en?.trim()) issues.push(`${w} 缺少中文或英文`);
    if (!x.def?.trim()) issues.push(`${w} 缺少一句话定义`);
    for (const l of ['ja', 'fi'] as const) {
      if (!x[l]?.text?.trim()) issues.push(`${w} 缺少${l === 'ja' ? '日文' : '芬兰语'}写法（没有依据时也要填最可能的写法并标待核实）`);
      if (!x[l]?.source?.trim()) issues.push(`${w} ${l} 写法没有写明来源`);
    }
    for (const [l, text] of [['zh', x.zh], ['en', x.en], ['ja', x.ja?.text], ['fi', x.fi?.text]] as const) {
      const k = (text ?? '').toLowerCase();
      if (!k) continue;
      const prev = forms[l].get(k);
      if (prev && prev !== x.id) issues.push(`glossary: ${l} 写法“${text}”同时属于 ${prev} 和 ${x.id}`);
      forms[l].set(k, x.id);
    }
    for (const syn of x.synonyms ?? []) {
      const k = syn.toLowerCase();
      const prev = synOwner.get(k);
      if (prev && prev !== x.id) issues.push(`glossary: 同义词“${syn}”同时指向 ${prev} 和 ${x.id}`);
      synOwner.set(k, x.id);
    }
    for (const r of x.related ?? []) {
      const [subj, mod, item] = r.split('/');
      if (!subjectIds.includes(subj) || !(subj === 'organic' && loaded[`${mod}/${item}`])) issues.push(`${w} 相关条目 ${r} 不存在`);
    }
  }
  // a synonym must not equal another term's own form
  for (const [k, owner] of synOwner) {
    for (const l of Object.keys(forms)) {
      const other = forms[l].get(k);
      if (other && other !== owner) issues.push(`glossary: 同义词“${k}”与 ${other} 的${l}写法相同`);
    }
  }
  glossaryCount = terms.length;
}

// 2g. knowledge visualization "atomic-orbital": over the whole adjustable range (n ≤ 5, Z ≤ 6) the radial
//     function has n−l−1 sign changes and is normalized, the real spherical harmonics are normalized and
//     have l angular nodes, and every value is finite
{
  const H = await import(pathToFileURL(join(root, 'src/knowledge/hydrogen.ts')).href);
  for (const Z of [1, 6]) {
    for (let n = 1; n <= H.MAX_N; n++) {
      for (let l = 0; l < n; l++) {
        const L = H.extent(n, Z) * 1.5;
        const N = 8000;
        let s = 0;
        for (let i = 1; i <= N; i++) {
          const r = (L * i) / N;
          const R = H.radial(n, l, Z, r);
          if (!Number.isFinite(R)) issues.push(`orbital: R(${n},${l}) Z=${Z} 在 r=${r} 不是有限值`);
          s += R * R * r * r * (L / N);
        }
        if (Math.abs(s - 1) > 5e-3) issues.push(`orbital: R(${n},${l}) Z=${Z} 未归一化（∫R²r²dr = ${s.toFixed(4)}）`);
        const rn = H.radialNodes(n, l, Z).length;
        if (rn !== n - l - 1) issues.push(`orbital: ${n},${l} Z=${Z} 径向节面 ${rn} 个，应为 ${n - l - 1}`);
        if (Z !== 1) continue;
        for (let m = -l; m <= l; m++) {
          let a = 0;
          const T = 120;
          const P = 240;
          for (let i = 0; i < T; i++) {
            const th = ((i + 0.5) * Math.PI) / T;
            for (let j = 0; j < P; j++) {
              const y = H.realY(l, m, th, ((j + 0.5) * 2 * Math.PI) / P);
              if (!Number.isFinite(y)) issues.push(`orbital: S(${l},${m}) 不是有限值`);
              a += y * y * Math.sin(th) * (Math.PI / T) * ((2 * Math.PI) / P);
            }
          }
          if (Math.abs(a - 1) > 5e-3) issues.push(`orbital: S(${l},${m}) 未归一化（${a.toFixed(4)}）`);
          const an = H.angularNodes(l, m);
          if (an.theta.length + an.phi.length !== l) issues.push(`orbital: S(${l},${m}) 角向节面 ${an.theta.length + an.phi.length} 个，应为 ${l}`);
        }
      }
    }
  }
}

// 3. translations of reaction text (src/i18n/rx/<lang>/<module>.ts): keys must match current source strings,
//    values must be non-empty, en / fi must not keep Chinese characters, and the 待核实 / 存在争议 markers must survive
const coverage: string[] = [];
let totalSrc = 0;
const srcOf: Record<string, Record<string, string>> = {};
for (const [k, rx] of Object.entries(loaded)) {
  srcOf[k] = sourceStrings(rx);
  totalSrc += Object.keys(srcOf[k]).length;
}
for (const l of Object.keys(MARKERS) as TLang[]) {
  let done = 0;
  const dir = join(root, 'src/i18n/rx', l);
  if (existsSync(dir)) {
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts'))) {
      const mod = f.replace(/\.ts$/, '');
      const where = `i18n/${l}/${mod}`;
      let dict: RxDict;
      try {
        dict = (await import(pathToFileURL(join(dir, f)).href)).default as RxDict;
      } catch (e) {
        issues.push(`${where}: 载入失败：${(e as Error).message}`);
        continue;
      }
      for (const [rid, tr] of Object.entries(dict)) {
        const src = srcOf[`${mod}/${rid}`];
        if (!src) {
          issues.push(`${where}: 没有反应 ${rid}`);
          continue;
        }
        for (const [path, v] of Object.entries(tr)) {
          const zh = src[path];
          if (zh === undefined) issues.push(`${where}/${rid}: 原文中没有 ${path}（原文已改动？）`);
          else if (!v.trim()) issues.push(`${where}/${rid}: ${path} 译文为空`);
          else {
            if (l !== 'ja' && CJK.test(v)) issues.push(`${where}/${rid}: ${path} 译文含汉字`);
            if (zh.includes('待核实') && !v.includes(MARKERS[l].tbd)) issues.push(`${where}/${rid}: ${path} 缺少"${MARKERS[l].tbd}"标记`);
            if (zh.includes('存在争议') && !v.includes(MARKERS[l].disputed)) issues.push(`${where}/${rid}: ${path} 缺少"${MARKERS[l].disputed}"标记`);
            done++;
          }
        }
      }
    }
  }
  coverage.push(`${l} ${done}/${totalSrc}`);
}

if (issues.length) {
  console.error(issues.join('\n'));
  console.error(`\n校验失败：${issues.length} 处问题（检查了 ${count} 个反应）`);
  process.exit(1);
}
console.log(`校验通过：目录 ${parsed.entries.length} 个反应，已实现 ${count} 个，全部通过。`);
console.log(`译文覆盖（条）：${coverage.join('，')}`);
console.log(`术语表：${glossaryCount} 个术语`);
