// npm run validate: structural checks on the catalog and every reaction data file.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { catalogs } from './catalogs.ts';
import { NAMES } from '../src/i18n/names.ts';
import { validateReaction } from '../src/engine/validate.ts';
import type { Reaction } from '../src/engine/types.ts';
import { CJK, MARKERS, sourceStrings, type RxDict, type TLang } from '../src/i18n/rx-paths.ts';
import { existsSync } from 'node:fs';
import type { Knowledge } from '../src/knowledge/types.ts';
import type { ReactionSources } from '../src/data/sources/types.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const issues: string[] = [];

// 1. the catalogues of every subject parse cleanly and the generated modules are in sync
const CATS = catalogs();
/** every item with its subject; module ids are unique over all subjects (data and names are keyed by module) */
const ITEMS = CATS.flatMap((c) => [...c.reactions.entries, ...c.knowledge.entries].map((e) => ({ subject: c.subject, e })));
const itemByCode = new Map(ITEMS.map((x) => [x.e.code, x]));
const LEVEL_IDS = ['high-school', 'undergraduate', 'graduate', 'doctoral'];
{
  const owner = new Map<string, string>();
  const ids = new Map<string, string>();
  if (itemByCode.size !== ITEMS.length) issues.push('catalog: 编号有重复');
  for (const c of CATS) {
    issues.push(...[...c.reactions.problems, ...c.knowledge.problems].map((p) => `catalog ${c.subject}: ${p}`));
    for (const g of c.generated)
      if (!existsSync(join(root, g.path)) || readFileSync(join(root, g.path), 'utf8').replace(/\r\n/g, '\n') !== g.text) issues.push(`catalog: ${g.path} 与 ${g.source} 不同步，请运行 node scripts/gen-catalog.ts`);
    for (const m of [...c.reactions.modules, ...c.knowledge.modules]) {
      if (owner.has(m.id)) issues.push(`catalog: 模块 ID ${m.id} 重复（${owner.get(m.id)}、${c.subject}）`);
      owner.set(m.id, c.subject);
      if (!NAMES.en.modules[m.id]) issues.push(`catalog: 模块 ${m.id} 缺少英文名（src/i18n/names*.ts）`);
    }
  }
  for (const { subject, e } of ITEMS) {
    // names in other languages are keyed by item id only
    if (ids.has(e.id)) issues.push(`catalog: 条目 ID ${e.id} 重复（${ids.get(e.id)}、${e.code}）`);
    ids.set(e.id, e.code);
    if (!NAMES.en.reactions[e.id]) issues.push(`catalog: ${e.code} 缺少英文名（src/i18n/names*.ts）`);
    if (!e.level || !LEVEL_IDS.includes(e.level)) issues.push(`${e.code}：缺少学段`);
    for (const l of e.links ?? []) {
      const [subj, code] = l.split('/');
      if (itemByCode.get(code)?.subject !== subj) issues.push(`catalog: ${e.code} 的交叉链接 ${l} 找不到目标`);
    }
    // an item code carries its subject's prefix
    if (subject === 'inorganic' && !e.code.startsWith('IN-')) issues.push(`catalog: ${e.code} 的编号前缀不对`);
  }
}

// 2. every reaction data file
let count = 0;
let glossaryCount = 0;
let glossaryVerified = { ja: 0, fi: 0 };
let knowledgeCount = 0;
const loaded: Record<string, Reaction> = {};
const knowledge: Record<string, Knowledge> = {};
const centralAtom = (k: Knowledge) => /^(vsepr|dipoles|coord-.*)$/.test((k.data as { mode?: string } | undefined)?.mode ?? '');
const subjectOfModule = new Map(CATS.flatMap((c) => [...c.reactions.modules, ...c.knowledge.modules].map((m) => [m.id, c.subject] as const)));
/** an implemented item "<subject>/<module>/<item>" */
const isItem = (subj: string, mod: string, id: string) => subjectOfModule.get(mod) === subj && !!(loaded[`${mod}/${id}`] || knowledge[`${mod}/${id}`]);
const jumpTargets = new Set(CATS.flatMap((c) => c.reactions.entries.map((e) => `${c.subject}/${e.id}`)));
for (const c of CATS) {
  const dataDir = join(root, 'src/data', c.subject);
  const catalog = c.reactions.entries.map((e) => ({ id: e.id, module: e.module }));
  for (const mod of readdirSync(dataDir)) {
    const dir = join(dataDir, mod);
    if (!statSync(dir).isDirectory()) continue;
    const isKnowledge = c.knowledge.modules.some((m) => m.id === mod);
    if (!isKnowledge && !c.reactions.modules.some((m) => m.id === mod)) issues.push(`目录 ${c.subject}/${mod} 不是目录中的模块`);
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts'))) {
      const id = f.replace(/\.ts$/, '');
      try {
        const m = (await import(pathToFileURL(join(dir, f)).href)).default as Reaction | Knowledge;
        if (!m) {
          issues.push(`${mod}/${id}: 没有默认导出`);
          continue;
        }
        // knowledge items are checked in section 2h
        if (isKnowledge) knowledge[`${mod}/${id}`] = m as Knowledge;
        else {
          issues.push(...validateReaction(m as Reaction, { module: mod, file: id, catalog, jumpTargets }));
          loaded[`${mod}/${id}`] = m as Reaction;
          count++;
        }
      } catch (e) {
        issues.push(`${mod}/${id}: 载入失败：${(e as Error).message}`);
      }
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
  if (statSync(join(root, 'src/data', d)).isDirectory() && !subjectIds.includes(d) && !['glossary', 'books', 'sources', 'tables', 'paths'].includes(d)) issues.push(`src/data/${d} 不是已注册的学科`);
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
    if (subj === 'paths') {
      const { PATHS } = (await import(pathToFileURL(join(root, 'src/data/paths/index.ts')).href)) as typeof import('../src/data/paths/index.ts');
      if (!PATHS.some((p) => p.id === mod)) issues.push(`review: 找不到学习路径 ${key}`);
    } else if (subj === 'data') {
      const { sectionById } = (await import(pathToFileURL(join(root, 'src/data/tables/registry.ts')).href)) as typeof import('../src/data/tables/registry.ts');
      if (!sectionById(mod)?.tables.some((x) => x.id === id && x.ready)) issues.push(`review: 找不到数据表 ${key}`);
    } else if (!isItem(subj, mod, id)) issues.push(`review: 找不到条目 ${key}`);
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
      if (!isItem(subj, mod, item)) issues.push(`${w} 相关条目 ${r} 不存在`);
    }
  }
  // a synonym must not equal another term's own form
  for (const [k, owner] of synOwner) {
    for (const l of Object.keys(forms)) {
      const other = forms[l].get(k);
      if (other && other !== owner) issues.push(`glossary: 同义词“${k}”与 ${other} 的${l}写法相同`);
    }
  }
  // every term is used by the site: one of its Chinese, English or synonym forms occurs in the name of a module or in
  // the name or the data of an item
  const texts = catalogs().flatMap((c) => [
    ...[...c.reactions.modules, ...c.knowledge.modules].map((m) => m.zh.toLowerCase()),
    ...[...c.reactions.entries, ...c.knowledge.entries].map((e) => {
      const f = join(root, 'src/data', c.subject, e.module, `${e.id}.ts`);
      return existsSync(f) ? `${e.name}\n${readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/ .*$/gm, '')}`.toLowerCase() : '';
    }),
  ]).join('\n');
  for (const x of terms) {
    if (![x.zh, x.en, ...(x.synonyms ?? [])].some((f) => texts.includes(f.toLowerCase()))) issues.push(`glossary: ${x.id}（${x.zh}）没有出现在任何条目或模块名里`);
  }
  glossaryCount = terms.length;
  glossaryVerified = { ja: terms.filter((x) => x.ja.verified).length, fi: terms.filter((x) => x.fi.verified).length };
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

// 2h. knowledge items (src/data/<subject>/<knowledge module>/<item>.ts): catalogue entry, required fields,
//     formulas render with KaTeX, cross-links / prerequisites resolve (and match the catalogue), and the
//     checks of the item's visualization type over its whole adjustable range
{
  const katex = (await import('katex')).default;
  const { VIZ } = await import(pathToFileURL(join(root, 'src/knowledge/types.ts')).href);
  const exists = (path: string) => {
    const [subj, mod, id] = path.split('/');
    return ITEMS.some((x) => x.subject === subj && x.e.module === mod && x.e.id === id);
  };
  const pathOfCode = (code: string) => {
    const x = itemByCode.get(code);
    return x ? `${x.subject}/${x.e.module}/${x.e.id}` : `?${code}`;
  };
  for (const [key, k] of Object.entries(knowledge)) {
    const [mod, id] = key.split('/');
    const entry = CATS.flatMap((c) => c.knowledge.entries).find((e) => e.module === mod && e.id === id);
    const w = `knowledge ${key}`;
    if (!entry) issues.push(`${w}: 不在知识目录中`);
    if (k.kind !== 'knowledge' || k.id !== id) issues.push(`${w}: kind 或 id 不对`);
    if (!(k.viz in VIZ)) issues.push(`${w}: 可视化类型 ${k.viz} 未注册`);
    if (entry && entry.viz !== k.viz) issues.push(`${w}: 可视化类型 ${k.viz} 与目录中的 ${entry.viz} 不一致`);
    if (!k.title || !k.formulas.length || !k.conventions.length || !k.steps.length) issues.push(`${w}: 标题、公式、约定、分步说明都不能为空`);
    for (const f of k.formulas) {
      if (!f.note) issues.push(`${w}: 公式 ${f.tex.slice(0, 30)} 缺少适用条件说明`);
      try {
        katex.renderToString(f.tex, { throwOnError: true });
      } catch (e) {
        issues.push(`${w}: 公式无法渲染：${(e as Error).message}`);
      }
    }
    for (const l of [...k.crossLinks, ...k.prerequisites]) if (!exists(l)) issues.push(`${w}: 链接 ${l} 找不到目标`);
    if (entry) {
      const want = (entry.prerequisites ?? []).map(pathOfCode).sort().join(',');
      if ([...k.prerequisites].sort().join(',') !== want) issues.push(`${w}: 先修条目与目录不一致（目录：${want || '无'}）`);
    }
    if (k.viz === 'huckel') {
      const Hk = await import(pathToFileURL(join(root, 'src/knowledge/huckel.ts')).href);
      issues.push(...Hk.checkHuckelData(k.data).map((p: string) => `${w}: ${p}`));
      const d = k.data as { mode: string; nMin: number; nMax: number; qMin?: number; qMax?: number };
      for (let n = d.nMin; n <= d.nMax && d.mode === 'chain'; n++) {
        const M = Hk.polyeneMatrix(n, true);
        const jac = Hk.jacobi(M);
        Hk.chainOrbitals(n).forEach((m: { x: number; c: number[] }, i: number) => {
          if (Hk.residual(M, m) > 1e-9) issues.push(`${w}: 链 C${n} 轨道 ${i + 1} 不是本征向量`);
          if (Math.abs(m.x - jac.values[i]) > 1e-9) issues.push(`${w}: 链 C${n} 轨道 ${i + 1} 与数值解不一致`);
          if (Hk.chainNodes(m, n).length !== i) issues.push(`${w}: 链 C${n} 轨道 ${i + 1} 的节点数应为 ${i}`);
        });
        for (let q = d.qMin ?? -2; q <= (d.qMax ?? 2); q++) {
          const c = Hk.chainSystem(n, q);
          const sumQ = c.charges.reduce((a: number, b: number) => a + b, 0);
          if (Math.abs(sumQ - q) > 1e-9) issues.push(`${w}: 链 C${n} 电荷 ${q}：π 电荷之和 ${sumQ.toFixed(4)} 不等于总电荷`);
          if (![c.ePi, c.eLoc, ...c.charges, ...c.bondOrders].every(Number.isFinite)) issues.push(`${w}: 链 C${n} 电荷 ${q} 出现非有限值`);
          if (c.ePi - c.eLoc < -1e-9) issues.push(`${w}: 链 C${n} 电荷 ${q}：离域能为负`);
        }
      }
      if (d.mode === 'chain' && d.nMin <= 4 && d.nMax >= 4) {
        // butadiene: E_π = 4.472β, bond orders 0.894 / 0.447 (textbook values)
        const b = Hk.chainSystem(4, 0);
        if (Math.abs(b.ePi - 2 * Math.sqrt(5)) > 1e-9 || Math.abs(b.bondOrders[0] - 0.8944) > 1e-4 || Math.abs(b.bondOrders[1] - 0.4472) > 1e-4) issues.push(`${w}: 丁二烯的 π 能量或键级不对`);
        const gap = b.mos[b.homo].x - b.mos[b.lumo].x;
        if (Math.abs(gap - 4 * Math.sin(Math.PI / 10)) > 1e-9) issues.push(`${w}: 丁二烯 HOMO–LUMO 能隙与解析式不一致`);
      }
      if (d.mode === 'chain' && d.nMin <= 3 && d.nMax >= 3) {
        // allyl: delocalization 2√2 − 2 for cation, radical and anion; cation +½ at the ends
        for (const q of [1, 0, -1]) if (Math.abs(Hk.chainSystem(3, q).ePi - Hk.chainSystem(3, q).eLoc - (2 * Math.SQRT2 - 2)) > 1e-9) issues.push(`${w}: 烯丙基（电荷 ${q}）离域能不是 2√2 − 2`);
        if (Math.abs(Hk.chainSystem(3, 1).charges[0] - 0.5) > 1e-9) issues.push(`${w}: 烯丙基正离子端点电荷不是 +0.5`);
      }
      if (d.mode === 'molecules') {
        for (const m of (k.data as { molecules: { id: string; ring: string[]; charge: number }[] }).molecules) {
          const h = Hk.heteroSystem(m);
          const M = Hk.heteroMatrix(m.ring);
          h.mos.forEach((o: { x: number; c: number[] }, i: number) => {
            if (Hk.residual(M, o) > 1e-9) issues.push(`${w}: ${m.id} 轨道 ${i + 1} 不是本征向量`);
          });
          const trace = M.reduce((a: number, r: number[], i: number) => a + r[i], 0);
          if (Math.abs(h.mos.reduce((a: number, o: { x: number }) => a + o.x, 0) - trace) > 1e-9) issues.push(`${w}: ${m.id} 本征值之和不等于矩阵的迹`);
          const sumQ = h.charges.reduce((a: number, b: number) => a + b, 0);
          if (Math.abs(sumQ + m.charge) > 1e-9 && Math.abs(sumQ - m.charge) > 1e-9) issues.push(`${w}: ${m.id} π 电荷之和与总电荷不符`);
          if (h.electrons !== 6 || h.cls !== '4n+2' || h.unpaired !== 0) issues.push(`${w}: ${m.id} 应为 6 个 π 电子的闭壳层`);
        }
        // pyridine: N negative, C2/C4 positive, LUMO below benzene; pyrrole: N positive, HOMO above benzene
        const mol = (id: string) => (k.data as { molecules: { id: string }[] }).molecules.find((x) => x.id === id);
        const py = mol('pyridine');
        const pr = mol('pyrrole');
        if (py) {
          const h = Hk.heteroSystem(py);
          if (!(h.charges[0] < 0 && h.charges[1] > 0 && h.charges[3] > 0 && h.mos[h.lumo].x > -1)) issues.push(`${w}: 吡啶的 π 电荷或 LUMO 不符合预期`);
        }
        if (pr) {
          const h = Hk.heteroSystem(pr);
          if (!(h.charges[0] > 0 && h.mos[h.homo].x < 1)) issues.push(`${w}: 吡咯的 π 电荷或 HOMO 不符合预期`);
        }
      }
      for (let n = d.nMin; n <= d.nMax && d.mode === 'monocycle'; n++) {
        const M = Hk.polyeneMatrix(n, false);
        const jac = Hk.jacobi(M);
        const ring = Hk.ringOrbitals(n);
        // closed-form orbitals: eigenvectors of M, orthonormal, same eigenvalues as the numerical solution
        ring.forEach((m: { x: number; c: number[] }, i: number) => {
          if (Hk.residual(M, m) > 1e-9) issues.push(`${w}: C${n} 轨道 ${i + 1} 不是本征向量`);
          if (Math.abs(m.x - jac.values[i]) > 1e-9) issues.push(`${w}: C${n} 轨道 ${i + 1} 的本征值与数值解不一致`);
          ring.forEach((o: { c: number[] }, j: number) => {
            const dot = m.c.reduce((s2: number, v: number, a: number) => s2 + v * o.c[a], 0);
            if (Math.abs(dot - (i === j ? 1 : 0)) > 1e-9) issues.push(`${w}: C${n} 轨道 ${i + 1}、${j + 1} 不正交归一`);
          });
          if (Hk.ringNodalPlanes(m).length !== (m as { k: number }).k) issues.push(`${w}: C${n} 轨道 ${i + 1} 节面数不对`);
        });
        if (Math.abs(jac.values.reduce((a: number, b: number) => a + b, 0)) > 1e-9) issues.push(`${w}: C${n} 本征值之和不等于矩阵的迹`);
        const chain = Hk.chainOrbitals(n);
        const jc = Hk.jacobi(Hk.polyeneMatrix(n, true));
        chain.forEach((m: { x: number }, i: number) => {
          if (Math.abs(m.x - jc.values[i]) > 1e-9) issues.push(`${w}: 链 C${n} 轨道 ${i + 1} 与数值解不一致`);
        });
        for (let q = -2; q <= 2; q++) {
          const sys = Hk.monocycle(n, q);
          if (![sys.eRing, sys.eChain].every(Number.isFinite)) issues.push(`${w}: C${n} 电荷 ${q} 出现非有限值`);
          if (sys.cls === '4n+2' && sys.unpaired !== 0) issues.push(`${w}: C${n} 电荷 ${q}：4n+2 体系应为闭壳层`);
          if (sys.cls === '4n' && sys.unpaired !== 2) issues.push(`${w}: C${n} 电荷 ${q}：4n 体系应有 2 个未成对电子`);
          if (sys.ring.reduce((a: number, m: { occ: number }) => a + m.occ, 0) !== sys.electrons) issues.push(`${w}: C${n} 电荷 ${q} 电子数不守恒`);
        }
      }
    }
    // the central-atom modes (VSEPR, dipoles) have no stereocentres: scripts/checks/molecule-3d.ts
    if (k.viz === 'molecule-3d' && !centralAtom(k)) {
      const C = await import(pathToFileURL(join(root, 'src/knowledge/cip.ts')).href);
      const { MOLECULES } = await import(pathToFileURL(join(root, 'src/knowledge/molecules/molecules.generated.ts')).href);
      const { MOLECULE_LIST } = await import(pathToFileURL(join(root, 'src/knowledge/molecules/list.ts')).href);
      const OCL = (await import('openchemlib')).default;
      issues.push(...C.checkMolecule3dData(k.data, Object.keys(MOLECULES)).map((p: string) => `${w}: ${p}`));
      for (const id of (k.data as { molecules: string[] }).molecules) {
        const mol = MOLECULES[id];
        const spec = MOLECULE_LIST.find((x: { id: string }) => x.id === id);
        if (!mol || !spec) continue;
        if (!mol.atoms.every((a: { x: number; y: number; z: number }) => [a.x, a.y, a.z].every(Number.isFinite))) issues.push(`${w}: ${id} 坐标不是有限值`);
        // independent check: OpenChemLib's CIP assignment from the SMILES
        const m = OCL.Molecule.fromSmiles(spec.smiles);
        m.addImplicitHydrogens();
        m.ensureHelperArrays(OCL.Molecule.cHelperCIP);
        if (m.getAllAtoms() !== mol.atoms.length || m.getAllBonds() !== mol.bonds.length) issues.push(`${w}: ${id} 原子或键的数目与 SMILES 不一致`);
        const ocl: string[] = [];
        for (let i = 0; i < m.getAtoms(); i++) {
          const p = m.getAtomCIPParity(i);
          if (p === 1 || p === 2) ocl.push(`${i}${p === 1 ? 'R' : 'S'}`);
        }
        const mine = C.stereocentres(mol).map((c: { atom: number; descriptor: string }) => `${c.atom}${c.descriptor}`);
        if (ocl.join(',') !== mine.join(',')) issues.push(`${w}: ${id} 的 R/S（${mine.join(',') || '无'}）与 OpenChemLib（${ocl.join(',') || '无'}）不一致`);
        const flip = (x: string) => x.replace(/R$/, 'r').replace(/S$/, 'R').replace(/r$/, 'S');
        const mir = C.stereocentres(C.mirror(mol)).map((c: { atom: number; descriptor: string }) => `${c.atom}${c.descriptor}`);
        if (mir.join(',') !== mine.map(flip).join(',')) issues.push(`${w}: ${id} 镜像后构型没有全部反转`);
        const c0 = C.stereocentres(mol)[0];
        if (c0) {
          const [b1, b2, b3, b4] = c0.branches.map((b: { atom: number }) => b.atom);
          const sw = C.swapBranches(mol, c0.atom, b3, b4, [b1, b2]);
          if (sw && C.stereocentres(sw)[0]?.descriptor === c0.descriptor) issues.push(`${w}: ${id} 交换取代基后构型没有反转`);
        }
      }
    }
  }
  // hybrid-orbital: orthonormal coefficient sets, angles from the directions agree with Coulson's formula
  if (Object.values(knowledge).some((k) => k.viz === 'hybrid-orbital')) {
    const Hy = await import(pathToFileURL(join(root, 'src/knowledge/hybrid.ts')).href);
    for (const k of Object.values(knowledge).filter((x) => x.viz === 'hybrid-orbital')) issues.push(...Hy.checkHybridData(k.data).map((p: string) => `knowledge ${k.id}: ${p}`));
    for (const [kind, set] of Object.entries(Hy.HYBRID_SETS) as [string, { lambda2: number; hybrids: number[][]; leftover: number[][] }][]) {
      const all = [...set.hybrids, ...set.leftover];
      if (all.length !== 4) issues.push(`hybrid ${kind}: 杂化轨道与剩余 p 轨道合计应为 4 个`);
      all.forEach((a, i) =>
        all.forEach((b, j) => {
          const dot = a.reduce((s2, x, q) => s2 + x * b[q], 0);
          if (Math.abs(dot - (i === j ? 1 : 0)) > 1e-12) issues.push(`hybrid ${kind}: 轨道 ${i + 1}、${j + 1} 不正交归一`);
        }),
      );
      for (const h of set.hybrids) if (Math.abs(Hy.sCharacter(h) - 1 / (1 + set.lambda2)) > 1e-12) issues.push(`hybrid ${kind}: s 成分不是 1/(1+λ²)`);
      for (let i = 0; i < set.hybrids.length; i++)
        for (let j = i + 1; j < set.hybrids.length; j++)
          if (Math.abs(Hy.angleBetween(set.hybrids[i], set.hybrids[j]) - Hy.coulsonAngle(set.lambda2)) > 1e-9) issues.push(`hybrid ${kind}: h${i + 1}–h${j + 1} 夹角与 Coulson 公式不一致`);
    }
  }
  // mo-diagram: numerical overlaps agree with the closed forms; σ(sp³) > π(p–p); antibonding raised more than
  // bonding lowered; hyperconjugation invariant under methyl rotation, radical = half of cation, grows with groups
  if (Object.values(knowledge).some((k) => k.viz === 'mo-diagram')) {
    const Mo = await import(pathToFileURL(join(root, 'src/knowledge/mo.ts')).href);
    for (const k of Object.values(knowledge).filter((x) => x.viz === 'mo-diagram')) issues.push(...Mo.checkMoData(k.data).map((p: string) => `knowledge ${k.id}: ${p}`));
    const A = 1 / 0.529177;
    for (const dA of [0.5, 0.74, 1.34, 2, 3]) {
      const d = dA * A;
      const p = (3.25 / 2) * d;
      const ss = Mo.overlap(Mo.fragment('ss'), d);
      const sg = Mo.overlap(Mo.fragment('pp-sigma'), d);
      const pi = Mo.overlap(Mo.fragment('pp-pi'), d);
      const sp3 = Mo.overlap(Mo.fragment('sp3-sigma'), d);
      if (Math.abs(ss - Mo.analyticOverlap.ss(d)) > 2e-3) issues.push(`mo: 1s–1s 重叠在 ${dA} Å 与解析式不一致`);
      if (Math.abs(sg - Mo.analyticOverlap.ppSigma(p)) > 2e-3) issues.push(`mo: σ(2p–2p) 重叠在 ${dA} Å 与解析式不一致`);
      if (Math.abs(pi - Mo.analyticOverlap.ppPi(p)) > 2e-3) issues.push(`mo: π(2p–2p) 重叠在 ${dA} Å 与解析式不一致`);
      if (![ss, sg, pi, sp3].every(Number.isFinite)) issues.push(`mo: ${dA} Å 处重叠积分不是有限值`);
      // at real C–C bond lengths (≥ 1.2 Å) the sp³ σ overlap exceeds the p–p π overlap
      if (dA >= 1.2 && !(sp3 > pi)) issues.push(`mo: ${dA} Å 处 σ(sp³) 重叠应大于 π`);
      const e = Mo.whEnergies(pi);
      if (!(e.antibonding + 1 > -1 - e.bonding && -1 - e.bonding > 0)) issues.push(`mo: ${dA} Å 处反键升高应大于成键降低`);
    }
    const th = [0, 0.4, 1.1, 2];
    const cat = th.map((x) => Mo.hyperconjugation(Mo.methylAngles(x), 0).stabilization);
    if (Math.max(...cat) - Math.min(...cat) > 1e-12) issues.push('mo: 甲基转动改变了超共轭总稳定化');
    const rad = Mo.hyperconjugation(Mo.methylAngles(0), 1).stabilization;
    if (Math.abs(rad - cat[0] / 2) > 1e-12) issues.push('mo: 自由基的稳定化不是正离子的一半');
    const ser = [0, 1, 2, 3].map((g) => Mo.hyperconjugation(Array.from({ length: g }, () => Mo.methylAngles(0)).flat(), 0).stabilization);
    if (!ser.every((x, i) => i === 0 || x > ser[i - 1])) issues.push('mo: 稳定化没有随甲基数增大');
    if (Math.abs(Mo.hyperconjugation([Math.PI / 2], 0).stabilization) > 1e-12) issues.push('mo: θ = 90° 时单根 C–H 键的稳定化应为零');
  }
  // mo-diagram molecule mode: extended Hückel. Overlaps against closed forms; ML6: the seven sets in the textbook
  // order with the right degeneracy, t2g purely metal and non-bonding, signs of the overlap populations, Δ grows
  // for shorter bonds and closer ligand levels; every orbital normalised, everything finite over the whole range
  if (Object.values(knowledge).some((k) => k.viz === 'mo-diagram' && (k.data as { mode: string }).mode === 'molecule')) {
    const X = (await import(pathToFileURL(join(root, 'src/knowledge/eht.ts')).href)) as typeof import('../src/knowledge/eht.ts');
    const O6 = (await import(pathToFileURL(join(root, 'src/knowledge/octahedral.ts')).href)) as typeof import('../src/knowledge/octahedral.ts');
    const near = (a: number, b: number, w: string) => { if (!(Math.abs(a - b) < 1e-7)) issues.push(`eht: ${w} 为 ${a}，应为 ${b}`); };
    const two = (sh: import('../src/knowledge/eht.ts').Shell[], R: number) => { const at = [0, R * X.BOHR].map((z) => ({ el: 'X', at: [0, 0, z] as [number, number, number] })); return X.overlaps(at, X.aos(at, { X: sh })); };
    for (const R of [1, 1.4, 3, 6]) near(two([{ n: 1, l: 0, H: -13.6, z: 1 }], R)[0][1], Math.exp(-R) * (1 + R + (R * R) / 3), `1s–1s 重叠（R = ${R}）`);
    for (const R of [1.5, 2.5, 5]) {
      const p = 1.625 * R;
      const s = two([{ n: 2, l: 1, H: -11.4, z: 1.625 }], R);
      near(s[0][3], Math.exp(-p) * (1 + p + 0.4 * p * p + p ** 3 / 15), `2p–2p π 重叠（R = ${R}）`);
      near(-s[2][5], Math.exp(-p) * (-1 - p - (p * p) / 5 + (2 * p ** 3) / 15 + p ** 4 / 15), `2p–2p σ 重叠（R = ${R}）`);
    }
    for (const k of Object.values(knowledge).filter((x) => x.viz === 'mo-diagram' && (x.data as { mode: string }).mode === 'molecule')) {
      const D = k.data as import('../src/knowledge/octahedral.ts').MoleculeData;
      const w = `knowledge ${k.id}`;
      const deltas: number[][] = [];
      for (const d of [D.d[0], D.d[2], D.d[1]]) {
        const row: number[] = [];
        for (const HL of [D.HL[0], D.HL[2], D.HL[1]]) {
          const m = O6.ml6(D, d, HL);
          const ids = m.sets.map((s) => s.id);
          if ([...ids].sort().join() !== [...O6.SETS].sort().join() || ids.slice(0, 5).join() !== O6.SETS.slice(0, 5).join()) issues.push(`${w}: d = ${d}、H = ${HL} 时轨道次序为 ${ids.join('、')}`);
          for (const s of m.sets) {
            const anti = s.id.startsWith('2');
            if (s.irrep === 't2g' ? Math.abs(s.op) > 1e-9 || Math.abs(s.metal - 1) > 1e-9 : anti ? s.op >= 0 : s.op <= 0) issues.push(`${w}: ${s.id} 的成键性质不对（重叠布居 ${s.op.toFixed(3)}，金属占 ${s.metal.toFixed(3)}）`);
            for (const o of s.mos) {
              const nn = o.c.reduce((q, c, i) => q + c * o.c.reduce((r, x, j) => r + x * m.e.S[i][j], 0), 0);
              if (!(Math.abs(nn - 1) < 1e-8)) issues.push(`${w}: ${s.id} 未归一化（${nn}）`);
            }
          }
          row.push(m.delta);
        }
        deltas.push(row);
      }
      if (deltas.some((r) => !(r[0] < r[1] && r[1] < r[2]))) issues.push(`${w}: 配体能级升高时 Δₒ 没有变大：${deltas.map((r) => r.map((x) => x.toFixed(2)).join('/')).join('；')}`);
      if (deltas[0].some((_, j) => !(deltas[0][j] > deltas[1][j] && deltas[1][j] > deltas[2][j]))) issues.push(`${w}: 距离缩短时 Δₒ 没有变大`);
      for (let n = 0; n <= 10; n++) if (Object.values(O6.fillMl6(n)).reduce((a, b) => a + b, 0) !== 12 + n) issues.push(`${w}: d${n} 的电子总数不对`);
    }
  }
  // d levels (angular overlap): octahedron Δ = 3e_σ − 4e_π, tetrahedron 4/9 of it
  {
    const { dLevels } = (await import(pathToFileURL(join(root, 'src/engine/dlevels.ts')).href)) as typeof import('../src/engine/dlevels.ts');
    const at = (L: number[][]) => dLevels(L.map((dir) => ({ dir: dir as [number, number, number], s: 1, p: 0.15 }))).map((x) => x.E);
    const o = at([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]);
    const te = at([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]);
    if (Math.abs(o[4] - o[0] - 2.4) > 1e-9 || Math.abs(te[4] - te[0] - (4 / 9) * 2.4) > 1e-9) issues.push('dlevels: 八面体或四面体的分裂能与角重叠模型的公式不符');
  }
  // mo-diagram FMO mode: 2-electron stabilization grows as the gap shrinks and the overlap grows, and tends to
  // the second-order value for large gaps; 4-electron interaction is repulsive and zero without overlap
  if (Object.values(knowledge).some((k) => k.viz === 'mo-diagram' && (k.data as { mode: string }).mode === 'fmo')) {
    const Mo = await import(pathToFileURL(join(root, 'src/knowledge/mo.ts')).href);
    const gaps = [0.1, 0.5, 1, 2, 3];
    for (const sv of [0.05, 0.15, 0.3]) {
      const e2 = gaps.map((g) => Mo.fmo(g, sv, 2).dE);
      if (!e2.every((x, i) => x < 0 && (i === 0 || x > e2[i - 1]))) issues.push(`mo: FMO 稳定化应随能隙增大而减小（S = ${sv}）`);
      const e4 = gaps.map((g) => Mo.fmo(g, sv, 4).dE);
      if (!e4.every((x) => x > 0 && Number.isFinite(x))) issues.push(`mo: 四电子相互作用应为排斥（S = ${sv}）`);
    }
    if (Math.abs(Mo.fmo(1, 0, 4).dE) > 1e-12) issues.push('mo: 无重叠时四电子相互作用应为零');
    const big = Mo.fmo(3, 0.05, 2);
    if (Math.abs(big.dE - big.secondOrder) > 0.05 * Math.abs(big.dE)) issues.push('mo: 大能隙时二阶近似应接近精确解');
  }
  // pka-ladder: data complete; the series of each factor is ordered as its explanation states (checked by the
  // members' order: pKa decreases along the listed order, i.e. acidity increases)
  // one file per newer visualization type: scripts/checks/<type>.ts, default export (items of that type) => problems
  for (const f of existsSync(join(root, 'scripts/checks')) ? readdirSync(join(root, 'scripts/checks')).filter((x) => x.endsWith('.ts')) : []) {
    const type = f.slice(0, -3);
    const items = Object.entries(knowledge).filter(([, k]) => k.viz === type);
    if (!items.length) continue;
    const check = (await import(pathToFileURL(join(root, 'scripts/checks', f)).href)).default as (items: [string, Knowledge][]) => string[] | Promise<string[]>;
    issues.push(...(await check(items)).map((p) => `knowledge ${p}`));
  }
  for (const k of Object.values(knowledge).filter((x) => x.viz === 'pka-ladder' && !(x.data as { mode?: string }).mode)) {
    const Pk = await import(pathToFileURL(join(root, 'src/knowledge/pka.ts')).href);
    issues.push(...Pk.checkPkaData(k.data).map((p: string) => `knowledge ${k.id}: ${p}`));
    const d = k.data as { acids: { id: string; pKa: number; smiles: string; base: string }[]; factors: { id: string; members: string[] }[] };
    for (const f of d.factors) {
      const ps = f.members.map((m) => d.acids.find((a) => a.id === m)?.pKa ?? NaN);
      if (!ps.every((p, i) => i === 0 || p < ps[i - 1])) issues.push(`knowledge ${k.id}: 因素 ${f.id} 中的酸应按酸性从弱到强排列`);
    }
    // conjugate base = acid minus one proton (formula check with OpenChemLib)
    const OCL = (await import('openchemlib')).default;
    for (const a of d.acids) {
      const fa = OCL.Molecule.fromSmiles(a.smiles);
      const fb = OCL.Molecule.fromSmiles(a.base);
      fa.addImplicitHydrogens();
      fb.addImplicitHydrogens();
      const h = (m: InstanceType<typeof OCL.Molecule>) => Array.from({ length: m.getAllAtoms() }, (_, i) => m.getAtomicNo(i)).filter((z) => z === 1).length;
      const heavy = (m: InstanceType<typeof OCL.Molecule>) => Array.from({ length: m.getAllAtoms() }, (_, i) => m.getAtomicNo(i)).filter((z) => z > 1).sort().join(',');
      const charge = (m: InstanceType<typeof OCL.Molecule>) => Array.from({ length: m.getAllAtoms() }, (_, i) => m.getAtomCharge(i)).reduce((x, y) => x + y, 0);
      if (heavy(fa) !== heavy(fb) || h(fa) - h(fb) !== 1 || charge(fb) - charge(fa) !== -1) issues.push(`knowledge ${k.id}: ${a.id} 的共轭碱不是酸失去一个质子`);
    }
  }
  // molecule-3d isomers / projections: inverting single centres agrees with OpenChemLib (toggled SMILES);
  // meso forms are their own mirror images; rotation about the Newman bond keeps R/S; Fischer left/right
  // swap when the molecule is mirrored
  for (const k of Object.values(knowledge).filter((x) => x.viz === 'molecule-3d' && (x.data as { mode?: string }).mode && !centralAtom(x))) {
    const C = await import(pathToFileURL(join(root, 'src/knowledge/cip.ts')).href);
    const { MOLECULES } = await import(pathToFileURL(join(root, 'src/knowledge/molecules/molecules.generated.ts')).href);
    const { MOLECULE_LIST } = await import(pathToFileURL(join(root, 'src/knowledge/molecules/list.ts')).href);
    const OCL = (await import('openchemlib')).default;
    const cipOf = (smi: string) => {
      const m = OCL.Molecule.fromSmiles(smi);
      m.ensureHelperArrays(OCL.Molecule.cHelperCIP);
      const o: string[] = [];
      for (let i = 0; i < m.getAtoms(); i++) {
        const p = m.getAtomCIPParity(i);
        if (p === 1 || p === 2) o.push(`${i}${p === 1 ? 'R' : 'S'}`);
      }
      return o.join(',');
    };
    const mine = (mol: unknown) => C.stereocentres(mol).map((c: { atom: number; descriptor: string }) => `${c.atom}${c.descriptor}`).join(',');
    for (const id of (k.data as { molecules: string[] }).molecules) {
      const spec = MOLECULE_LIST.find((x: { id: string }) => x.id === id);
      const mol = MOLECULES[id];
      const all = C.stereocentres(mol).map((c: { atom: number }) => c.atom);
      for (let mask = 0; mask < 1 << all.length; mask++) {
        let m = mol;
        const inv = all.filter((_: number, i: number) => mask & (1 << i));
        for (const a of inv) m = C.invertCentre(m, a, all.filter((x: number) => x !== a)) ?? m;
        if (mine(m) !== cipOf(C.invertSmiles(spec.smiles, inv))) issues.push(`knowledge ${k.id}: ${id} 翻转 ${inv.join(',') || '无'} 后的 R/S 与 OpenChemLib 不一致`);
      }
      if (spec.newman) {
        for (const deg of [60, 120, 180, 300]) if (mine(C.rotateBack(mol, spec.newman[0], spec.newman[1], (deg * Math.PI) / 180)) !== mine(mol)) issues.push(`knowledge ${k.id}: ${id} 绕 Newman 键旋转后 R/S 改变`);
      }
      if (spec.fischer) {
        const f0 = C.fischer(mol, spec.fischer);
        const f1 = C.fischer(C.mirror(mol), spec.fischer);
        if (!f0.every((r: { left: string; right: string }, i: number) => r.left === f1[i].right && r.right === f1[i].left)) issues.push(`knowledge ${k.id}: ${id} 镜像后 Fischer 投影的左右没有对调`);
      }
    }
    // textbook checks: D-glyceraldehyde (R) has OH on the right, L-alanine (S) NH₂ on the left
    if ((k.data as { molecules: string[] }).molecules.includes('glyceraldehyde')) {
      const f = C.fischer(MOLECULES['glyceraldehyde'], [1, 2, 4]);
      if (f[0].right !== 'OH' || mine(MOLECULES['glyceraldehyde']) !== '2R') issues.push(`knowledge ${k.id}: (R)-甘油醛的 Fischer 投影中 OH 应在右侧（D 构型）`);
    }
    if ((k.data as { molecules: string[] }).molecules.includes('alanine')) {
      const f = C.fischer(MOLECULES['alanine'], [3, 1, 2]);
      if (f[0].left !== 'NH₂' || mine(MOLECULES['alanine']) !== '1S') issues.push(`knowledge ${k.id}: (S)-丙氨酸的 Fischer 投影中 NH₂ 应在左侧（L 构型）`);
    }
    if ((k.data as { molecules: string[] }).molecules.includes('tartaric-acid')) {
      const smi = MOLECULE_LIST.find((x: { id: string }) => x.id === 'tartaric-acid').smiles;
      const id1 = (x: string) => OCL.Molecule.fromSmiles(x).getIDCode();
      const one = C.invertSmiles(smi, [3]);
      if (id1(one) !== id1(C.invertSmiles(one, [3, 5]))) issues.push(`knowledge ${k.id}: 酒石酸的 (R,S) 构型应为内消旋体`);
    }
  }
  // molecule-3d prochiral mode: hydride addition to the Re / Si face gives opposite configurations, agreeing with
  // OpenChemLib's own assignment from the 3D product (molfile); acetophenone + H⁻ on the Re face → (S)-1-phenylethanol;
  // pro-R / pro-S hydrogens swap in the mirror image
  for (const k of Object.values(knowledge).filter((x) => x.viz === 'molecule-3d' && (x.data as { mode?: string }).mode === 'prochiral')) {
    const C = await import(pathToFileURL(join(root, 'src/knowledge/cip.ts')).href);
    const { MOLECULES } = await import(pathToFileURL(join(root, 'src/knowledge/molecules/molecules.generated.ts')).href);
    const OCL = (await import('openchemlib')).default;
    const molfile = (m: { atoms: { el: string; x: number; y: number; z: number }[]; bonds: number[][] }) =>
      [
        '',
        '  validate',
        '',
        `${String(m.atoms.length).padStart(3)}${String(m.bonds.length).padStart(3)}  0  0  0  0  0  0  0  0999 V2000`,
        ...m.atoms.map((a2) => `${a2.x.toFixed(4).padStart(10)}${a2.y.toFixed(4).padStart(10)}${a2.z.toFixed(4).padStart(10)} ${a2.el.padEnd(3)} 0  0  0  0  0  0  0  0  0  0  0  0`),
        ...m.bonds.map(([x, y, o]) => `${String(x + 1).padStart(3)}${String(y + 1).padStart(3)}${String(o).padStart(3)}  0`),
        'M  END',
      ].join('\n');
    for (const id of (k.data as { molecules: string[] }).molecules) {
      const mol = MOLECULES[id];
      for (const tc of C.trigonalCentres(mol)) {
        const res: string[] = [];
        for (const f of ['Re', 'Si']) {
          const p2 = C.addToFace(mol, tc, f);
          const mine = C.stereocentres(p2).find((c: { atom: number }) => c.atom === tc.atom)?.descriptor ?? '';
          const o = OCL.Molecule.fromMolfile(molfile(p2));
          o.ensureHelperArrays(OCL.Molecule.cHelperCIP);
          const q = o.getAtomCIPParity(tc.atom);
          const ocl = q === 1 ? 'R' : q === 2 ? 'S' : '';
          if (mine !== ocl) issues.push(`knowledge ${k.id}: ${id} ${f} 面加成的构型（${mine || '无'}）与 OpenChemLib（${ocl || '无'}）不一致`);
          res.push(mine);
        }
        if (res[0] && res[0] === res[1]) issues.push(`knowledge ${k.id}: ${id} 两面加成得到了相同构型`);
        if (id === 'acetophenone' && res[0] !== 'S') issues.push(`knowledge ${k.id}: 苯乙酮 Re 面加 H⁻ 应得到 (S)-1-苯乙醇`);
      }
      const pc = C.prochiralCentres(mol);
      const pcm = C.prochiralCentres(C.mirror(mol));
      pc.forEach((x: { proR: number; proS: number }, i: number) => {
        if (pcm[i]?.proR !== x.proS || pcm[i]?.proS !== x.proR) issues.push(`knowledge ${k.id}: ${id} 镜像后 pro-R / pro-S 没有对调`);
      });
    }
  }
  // conformer-energy: the torsion fit passes through the literature points; populations are normalized; the
  // equatorial fraction lies between ½ and 1 and falls with temperature; the idealized chair has C–C 1.53 Å;
  // strain energies are zero for cyclohexane and positive for the others
  for (const k of Object.values(knowledge).filter((x) => x.viz === 'conformer-energy')) {
    const Ce = await import(pathToFileURL(join(root, 'src/knowledge/conformer.ts')).href);
    issues.push(...Ce.checkConformerData(k.data).map((p2: string) => `knowledge ${k.id}: ${p2}`));
    const d = k.data as { mode: string; molecules?: { id: string; e: number[]; ranges: { id: string; from: number; to: number }[] }[]; substituents?: { id: string; A: number }[]; rings?: { n: number; perCH2: number }[]; reference?: number };
    if (d.mode === 'torsion')
      for (const m of d.molecules!) {
        const a2 = Ce.fitTorsion(...m.e);
        [0, 60, 120, 180].forEach((deg, i) => {
          if (Math.abs(Ce.torsionV(a2, deg) - m.e[i]) > 1e-9) issues.push(`knowledge ${k.id}: ${m.id} 扭转曲线没有通过 ${deg}° 的数据点`);
        });
        for (const T of [100, 298, 600]) {
          const pops = Ce.torsionPopulations(a2, T, m.ranges);
          const sum = Object.values(pops as Record<string, number>).reduce((x, y) => x + y, 0);
          if (Math.abs(sum - 1) > 1e-9) issues.push(`knowledge ${k.id}: ${m.id} 在 ${T} K 的构象比例之和不为 1`);
        }
        if (Ce.torsionV(a2, 90) !== Ce.torsionV(a2, 90) || Math.abs(Ce.torsionV(a2, 100) - Ce.torsionV(a2, 260)) > 1e-9) issues.push(`knowledge ${k.id}: ${m.id} 扭转曲线应关于 180° 对称`);
      }
    if (d.mode === 'ring-flip') {
      for (const sb of d.substituents!) {
        const f1 = Ce.equatorialFraction(sb.A, 200);
        const f2 = Ce.equatorialFraction(sb.A, 500);
        if (!(f1 > 0.5 && f1 < 1 + 1e-12 && f2 < f1 + 1e-12)) issues.push(`knowledge ${k.id}: ${sb.id} 的平伏比例不合理`);
      }
      for (const flip of [false, true]) {
        const ch = Ce.chair(flip);
        for (let i = 0; i < 6; i++) {
          const p1 = ch.atoms[i];
          const p2 = ch.atoms[(i + 1) % 6];
          if (Math.abs(Math.hypot(p1.x - p2.x, p1.y - p2.y, p1.z - p2.z) - 1.53) > 1e-9) issues.push(`knowledge ${k.id}: 椅式 C–C 键长不是 1.53 Å`);
        }
      }
      if (Math.abs(Ce.equatorialFraction(7.3, 298) - 0.95) > 0.01) issues.push(`knowledge ${k.id}: 甲基环己烷室温平伏比例应约为 95%`);
    }
    if (d.mode === 'strain') {
      for (const r of d.rings!) {
        const e = Ce.strainEnergy(r.n, r.perCH2, d.reference!);
        if (r.n === 6 ? Math.abs(e) > 1 : !(e > 0)) issues.push(`knowledge ${k.id}: C${r.n} 张力能不合理（${e.toFixed(1)}）`);
      }
      if (Math.abs(Ce.baeyerDeviation(3) - (60 - 109.47)) > 1e-9) issues.push(`knowledge ${k.id}: Baeyer 角偏差计算错误`);
    }
  }
  // energy-surface (LEPS): the Morse asymptote is −D; the symmetric surface has a symmetric saddle point with zero
  // gradient; making the new bond stronger moves the saddle point towards the reactants and lowers the barrier
  for (const k of Object.values(knowledge).filter((x) => x.viz === 'energy-surface' && (x.data as { mode: string }).mode === 'leps')) {
    const Pe = await import(pathToFileURL(join(root, 'src/knowledge/pes.ts')).href);
    issues.push(...Pe.checkPesData(k.data).map((p2: string) => `knowledge ${k.id}: ${p2}`));
    const d = k.data as { bond: { D: number; r0: number } };
    const s0 = Pe.surfaceFor(k.data, 0);
    if (Math.abs(Pe.lepsV(s0, 30, d.bond.r0) + d.bond.D) > 1e-6) issues.push(`knowledge ${k.id}: 反应物渐近线不等于 −D`);
    const p0 = Pe.lepsPath(s0);
    if (Math.abs(p0.ts.r1 - p0.ts.r2) > 1e-3) issues.push(`knowledge ${k.id}: 对称势能面的鞍点不对称`);
    let prevLate = Infinity;
    let prevEa = Infinity;
    for (const delta of [-0.3, -0.15, 0, 0.15, 0.3]) {
      const s1 = Pe.surfaceFor(k.data, delta);
      const p1 = Pe.lepsPath(s1);
      const g = Pe.lepsGrad(s1, p1.ts.r1, p1.ts.r2);
      if (Math.hypot(g[0], g[1]) > 1e-3) issues.push(`knowledge ${k.id}: δ = ${delta} 的鞍点梯度不为零`);
      const late = Pe.tsLateness(s1, p1.ts);
      const Ea = p1.ts.V - p1.reactant.V;
      const dE = p1.product.V - p1.reactant.V;
      if (!(late < prevLate) || !(Ea < prevEa)) issues.push(`knowledge ${k.id}: 新键越强，过渡态应越早、能垒应越低（δ = ${delta}）`);
      if (Ea < Math.max(0, dE) - 1e-9) issues.push(`knowledge ${k.id}: 能垒低于反应吸热（δ = ${delta}）`);
      if (![Ea, dE, late].every(Number.isFinite)) issues.push(`knowledge ${k.id}: δ = ${delta} 出现非有限值`);
      prevLate = late;
      prevEa = Ea;
    }
  }
  // lfer-plot: H is the reference (σ = 0); benzoic-acid ionization has ρ = 1; the least-squares line through the
  // plotted points has slope ρ for every reaction
  for (const k of Object.values(knowledge).filter((x) => x.viz === 'lfer-plot')) {
    const Lf = await import(pathToFileURL(join(root, 'src/knowledge/lfer.ts')).href);
    issues.push(...Lf.checkLferData(k.data).map((p2: string) => `knowledge ${k.id}: ${p2}`));
    const d = k.data as { substituents: { id: string }[]; reactions: { id: string; rho: number }[] };
    const benz = d.reactions.find((r) => r.id === 'benzoic');
    if (benz && benz.rho !== 1) issues.push(`knowledge ${k.id}: 苯甲酸电离的 ρ 应为 1`);
    for (const r of d.reactions)
      for (const pos of ['meta', 'para']) {
        const xs = d.substituents.map((sb) => Lf.sigmaOf(sb, pos, r));
        const ys = xs.map((x: number) => Lf.hammett(r.rho, x).log);
        if (!xs.every(Number.isFinite)) issues.push(`knowledge ${k.id}: ${r.id} 缺少 ${pos} 位的 σ`);
        else if (Math.abs(Lf.fitLine(xs, ys).slope - r.rho) > 1e-9) issues.push(`knowledge ${k.id}: ${r.id} 拟合斜率不等于 ρ`);
      }
  }
  // energy-surface curtin-hammett / kie: limits of the exact kinetics; zero-point energies
  for (const k of Object.values(knowledge).filter((x) => x.viz === 'energy-surface' && (x.data as { mode: string }).mode !== 'leps')) {
    const Pe = await import(pathToFileURL(join(root, 'src/knowledge/pes.ts')).href);
    const mode = (k.data as { mode: string }).mode;
    if (mode === 'curtin-hammett') {
      for (const dG of [-10, 0, 4, 10])
        for (const dTS of [-10, -3, 0, 10]) {
          const fast = Pe.curtinHammett({ dG, barrier: 30, tsA: 80, dTS, T: 298 });
          const slow = Pe.curtinHammett({ dG, barrier: 120, tsA: 80, dTS, T: 298 });
          if (Math.abs(fast.ratio / fast.chLimit - 1) > 0.01) issues.push(`knowledge ${k.id}: 快速互变时产物比应等于 Curtin–Hammett 极限（ΔG = ${dG}, ΔΔG‡ = ${dTS}）`);
          if (Math.abs(slow.ratio / slow.quenchLimit - 1) > 0.01) issues.push(`knowledge ${k.id}: 慢速互变时产物比应等于构象比例（ΔG = ${dG}, ΔΔG‡ = ${dTS}）`);
          const end = fast.at(1e15);
          if (Math.abs(end.PA + end.PB - 1) > 1e-6 || !Number.isFinite(fast.ratio)) issues.push(`knowledge ${k.id}: 产物总量不守恒`);
        }
    }
    if (mode === 'kie') {
      const r = Pe.kie(3000, 0.5, 298);
      if (Math.abs(3000 / r.nuD - 1.36) > 0.01) issues.push(`knowledge ${k.id}: ν(C–H)/ν(C–D) 应约为 1.36`);
      if (!(r.max > 6.5 && r.max < 7.3)) issues.push(`knowledge ${k.id}: 298 K 时 k_H/k_D 的上限应约为 7（得到 ${r.max.toFixed(2)}）`);
      if (Math.abs(Pe.kie(3000, 0, 298).ratio - 1) > 1e-12) issues.push(`knowledge ${k.id}: 伸缩零点能未失去时 k_H/k_D 应为 1`);
      if (!(Pe.kie(3000, 0.5, 400).ratio < r.ratio)) issues.push(`knowledge ${k.id}: 温度升高时同位素效应应减小`);
    }
  }
  // mo-diagram stereo: antiperiplanar > synperiplanar > orthogonal (= 0)
  for (const k of Object.values(knowledge).filter((x) => x.viz === 'mo-diagram' && (x.data as { mode: string }).mode === 'stereo')) {
    const Mo = await import(pathToFileURL(join(root, 'src/knowledge/mo.ts')).href);
    for (const pr of (k.data as { presets: { id: string; delta: number }[] }).presets) {
      const s180 = Mo.stereoelectronic(180, pr.delta).stabilization;
      const s0 = Mo.stereoelectronic(0, pr.delta).stabilization;
      const s90 = Mo.stereoelectronic(90, pr.delta).stabilization;
      if (!(s180 > s0 && s0 > 0 && Math.abs(s90) < 1e-12)) issues.push(`knowledge ${k.id}: ${pr.id} 立体电子稳定化的次序不对`);
    }
  }
  // huckel wh: the computed selection rules agree with the Woodward–Hoffmann table
  for (const k of Object.values(knowledge).filter((x) => x.viz === 'huckel' && (x.data as { mode: string }).mode === 'wh')) {
    const Hk = await import(pathToFileURL(join(root, 'src/knowledge/huckel.ts')).href);
    for (const n of [4, 6, 8])
      for (const photo of [false, true]) {
        const e = Hk.electrocyclic(n, photo);
        const want = (n % 4 === 0) !== photo ? 'con' : 'dis';
        if (e.allowed !== want) issues.push(`knowledge ${k.id}: ${n}π ${photo ? '光照' : '加热'} 应为 ${want === 'con' ? '顺旋' : '对旋'}`);
        if (!Hk.terminalOverlap(e.c1, e.cn, e.allowed) || Hk.terminalOverlap(e.c1, e.cn, e.allowed === 'con' ? 'dis' : 'con')) issues.push(`knowledge ${k.id}: ${n}π 端点相位判断不一致`);
      }
  }
  // nmr-spectrum: multiplet areas equal the proton counts, n neighbours give n + 1 lines; the AB quartet has area 2
  // and tends to the AX pattern at high field; DEPT phases
  for (const k of Object.values(knowledge).filter((x) => x.viz === 'nmr-spectrum' && (x.data as { mode?: string }).mode !== 'exchange')) {
    const Nm = await import(pathToFileURL(join(root, 'src/knowledge/nmr.ts')).href);
    issues.push(...Nm.checkNmrData(k.data).map((p2: string) => `knowledge ${k.id}: ${p2}`));
    const d = k.data as { mode: string; molecules: { id: string; groups?: { id: string; n: number; couplings: { J: number; n: number }[] }[]; ab?: { deltaA: number; deltaB: number; J: number }; carbons?: { nH: number }[] }[] };
    for (const m of d.molecules) {
      if (d.mode === 'H' && !m.ab)
        for (const g of m.groups!) {
          const lines = Nm.multiplet(g, 400);
          const area = lines.reduce((x: number, l: { I: number }) => x + l.I, 0);
          if (Math.abs(area - g.n) > 1e-9) issues.push(`knowledge ${k.id}: ${m.id}/${g.id} 多重峰面积不等于质子数`);
          if (g.couplings.length === 1 && lines.length !== g.couplings[0].n + 1) issues.push(`knowledge ${k.id}: ${m.id}/${g.id} 应裂分为 ${g.couplings[0].n + 1} 重峰`);
        }
      if (d.mode === 'H' && m.ab) {
        const lo = Nm.abQuartet(m.ab, 60);
        const hi = Nm.abQuartet(m.ab, 100000);
        if (Math.abs(lo.reduce((x: number, l: { I: number }) => x + l.I, 0) - 2) > 1e-9) issues.push(`knowledge ${k.id}: AB 体系总面积应为 2`);
        if (!(lo[1].I > lo[0].I) || Math.abs(hi[1].I / hi[0].I - 1) > 0.01) issues.push(`knowledge ${k.id}: AB 体系的屋顶效应或高场极限不对`);
      }
      if (d.mode === 'C')
        for (const c of m.carbons!) {
          const want = c.nH === 0 ? [1, 0, 0] : c.nH === 1 ? [1, 1, 1] : c.nH === 2 ? [1, 0, -1] : [1, 0, 1];
          const got = ['bb', 'dept90', 'dept135'].map((x) => Nm.deptSign(c.nH, x));
          if (got.join() !== want.join()) issues.push(`knowledge ${k.id}: ${m.id} 的 DEPT 相位不对`);
        }
    }
  }
  // ir-spectrum: modes keep the centre of mass fixed; number of modes = 3N − 6 / 3N − 5; CO₂ ν₁ inactive; C–H/C–D ratio
  for (const k of Object.values(knowledge).filter((x) => x.viz === 'ir-spectrum' && !(x.data as { mode?: string }).mode)) {
    const Ir = await import(pathToFileURL(join(root, 'src/knowledge/ir.ts')).href);
    issues.push(...Ir.checkIrData(k.data).map((p2: string) => `knowledge ${k.id}: ${p2}`));
    const d = k.data as { modes: { id: string; linear: boolean; atoms: unknown[]; modes: { id: string; deg?: number }[] }[] };
    for (const m of d.modes) {
      const n = m.atoms.length;
      const want = 3 * n - (m.linear ? 5 : 6);
      if (m.modes.reduce((x, md) => x + (md.deg ?? 1), 0) !== want) issues.push(`knowledge ${k.id}: ${m.id} 振动模式数应为 ${want}`);
      for (const md of m.modes) if (Ir.comShift(m, md) > 2e-3) issues.push(`knowledge ${k.id}: ${m.id}/${md.id} 质心发生了移动`);
      for (const md of m.modes) {
        const active = Ir.irActive(m, md);
        const expect = !(m.id === 'co2' && md.id === 'sym');
        if (active !== expect) issues.push(`knowledge ${k.id}: ${m.id}/${md.id} 的红外活性不对`);
      }
    }
    const r = Ir.hooke(480, 'C', 'H') / Ir.hooke(480, 'C', 'D');
    if (Math.abs(r - 1.36) > 0.01) issues.push(`knowledge ${k.id}: ν(C–H)/ν(C–D) 应约为 1.36`);
  }
  // ms-fragmentation: formulas balance (checkMsData); isotope patterns are normalized; Cl ≈ 3 : 1, Br ≈ 1 : 1
  for (const k of Object.values(knowledge).filter((x) => x.viz === 'ms-fragmentation')) {
    const Ms = await import(pathToFileURL(join(root, 'src/knowledge/ms.ts')).href);
    issues.push(...Ms.checkMsData(k.data).map((p2: string) => `knowledge ${k.id}: ${p2}`));
    const pat = (f: string) => Ms.isotopePattern(Ms.parseFormula(f));
    const cl = pat('C6H5Cl');
    const br = pat('C3H7Br');
    if (Math.abs(cl.reduce((a2: number, b2: number) => a2 + b2, 0) - 1) > 1e-9) issues.push(`knowledge ${k.id}: 同位素峰簇未归一化`);
    if (Math.abs(cl[2] / cl[0] - 0.32) > 0.01) issues.push(`knowledge ${k.id}: 含一个 Cl 时 M+2/M 应约为 0.32`);
    if (Math.abs(br[2] / br[0] - 0.97) > 0.02) issues.push(`knowledge ${k.id}: 含一个 Br 时 M+2/M 应约为 0.97`);
  }
  // electron-count: both methods agree (checkEcountData); textbook counts and oxidation states
  for (const k of Object.values(knowledge).filter((x) => x.viz === 'electron-count')) {
    const Ec = await import(pathToFileURL(join(root, 'src/knowledge/ecount.ts')).href);
    issues.push(...Ec.checkEcountData(k.data).map((p2: string) => `knowledge ${k.id}: ${p2}`));
    const want: Record<string, [number, number]> = {
      'cr-co6': [18, 0], 'fe-co5': [18, 0], 'ni-co4': [18, 0], ferrocene: [18, 2], 'pd-pph3-4': [18, 0], wilkinson: [16, 1], vaska: [16, 1], 'vaska-h2': [18, 3], zeise: [16, 2], cp2ticl2: [16, 4],
    };
    for (const c of (k.data as { complexes: { id: string }[] }).complexes) {
      const r = Ec.count(c);
      const w = want[c.id];
      if (w && (r.covalent !== w[0] || r.ox !== w[1])) issues.push(`knowledge ${k.id}: ${c.id} 应为 ${w[0]} 电子、氧化态 +${w[1]}（得到 ${r.covalent}、${r.ox}）`);
    }
  }
  const nK = Object.keys(knowledge).length;
  knowledgeCount = nK;
}

// 2i. reaction sources (src/data/sources/books.ts, src/data/<subject>/reaction-sources.ts): every key names an
//     implemented reaction, every book is registered, a "checked" book reference names a chapter that is in the
//     book's table of contents, a "checked" paper has a DOI; reactions without sources are counted
let sourcesPending = 0;
{
  const { BOOKS } = (await import(pathToFileURL(join(root, 'src/data/sources/books.ts')).href)) as typeof import('../src/data/sources/books.ts');
  const ids = new Set<string>();
  for (const b of BOOKS) {
    if (ids.has(b.id)) issues.push(`sources: 书目 ${b.id} 重复`);
    ids.add(b.id);
    if (!b.authors || !b.title || !b.edition || !b.publisher || !b.year) issues.push(`sources: 书目 ${b.id} 信息不完整`);
  }
  const SOURCES: ReactionSources = {};
  for (const c of CATS) {
    const file = join(root, 'src/data', c.subject, 'reaction-sources.ts');
    if (existsSync(file)) Object.assign(SOURCES, ((await import(pathToFileURL(file).href)) as { SOURCES: ReactionSources }).SOURCES);
  }
  for (const [key, refs] of Object.entries(SOURCES)) {
    if (!loaded[key]) issues.push(`sources: ${key} 不是已实现的反应`);
    for (const r of refs) {
      if ('book' in r) {
        const b = BOOKS.find((x) => x.id === r.book);
        if (!b) issues.push(`sources: ${key} 引用了未登记的书 ${r.book}`);
        else if (r.chapter === undefined) {
          if (!r.section || !b.entries?.includes(r.section)) issues.push(`sources: ${key} 在 ${r.book} 中的词条 ${r.section ?? '（空）'} 未登记`);
        } else if (r.status === 'checked' && !b.toc.some((c) => c.n === r.chapter)) issues.push(`sources: ${key} 标为已核对，但 ${r.book} 的目录中没有第 ${r.chapter} 章`);
      } else if (r.status === 'checked' && !/^10\.\d{4,}\//.test(r.doi)) issues.push(`sources: ${key} 的论文标为已核对，但没有有效的 DOI`);
    }
  }
  sourcesPending = Object.keys(loaded).filter((k) => !SOURCES[k]?.length).length;
}

// 2j. data tables (src/data/tables): sections and tables, sources of every table, and the element data
let tableCount = 0;
let pkaDiff: string[] = [];
{
  const { SECTIONS } = (await import(pathToFileURL(join(root, 'src/data/tables/registry.ts')).href)) as typeof import('../src/data/tables/registry.ts');
  const { ELEMENTS } = (await import(pathToFileURL(join(root, 'src/data/tables/elements/elements.generated.ts')).href)) as typeof import('../src/data/tables/elements/elements.generated.ts');
  const { ELEMENT_NAMES } = (await import(pathToFileURL(join(root, 'src/data/tables/elements/names.generated.ts')).href)) as typeof import('../src/data/tables/elements/names.generated.ts');
  const { SOURCES } = (await import(pathToFileURL(join(root, 'src/data/tables/elements/sources.ts')).href)) as typeof import('../src/data/tables/elements/sources.ts');
  const { ELEMENT_LINKS } = (await import(pathToFileURL(join(root, 'src/data/tables/elements/links.ts')).href)) as typeof import('../src/data/tables/elements/links.ts');
  const E = (await import(pathToFileURL(join(root, 'src/tables/elements.ts')).href)) as typeof import('../src/tables/elements.ts');
  const bad = (m: string) => issues.push(`tables: ${m}`);
  const seen = new Set<string>();
  for (const s of SECTIONS) {
    if (seen.has(s.id)) bad(`分区 ${s.id} 重复`);
    seen.add(s.id);
    for (const x of s.subjects) if (!subjectIds.includes(x)) bad(`分区 ${s.id} 的学科 ${x} 未注册`);
    for (const x of s.tables) {
      if (!/^[a-z][a-z0-9-]{2,}$/.test(x.id)) bad(`表 ID ${s.id}/${x.id} 应为小写、至少 3 个字符`);
      if (!x.zh || !x.en || !x.desc) bad(`${s.id}/${x.id} 缺少名称或说明`);
      if (x.ready) tableCount++;
    }
  }
  // every subject has at least one section of its own
  for (const id of subjectIds) if (!SECTIONS.some((s) => s.subjects.includes(id))) bad(`学科 ${id} 没有对应的分区`);
  for (const s of SOURCES) if (!s.cite || !s.what || !s.rights || !/^https:\/\//.test(s.url) || !/^\d{4}-\d{2}-\d{2}$/.test(s.accessed)) bad(`来源 ${s.id} 信息不完整`);
  if (ELEMENTS.length !== 118 || ELEMENTS.some((e, i) => e.z !== i + 1)) bad('元素应为 118 个且原子序数连续');
  if (new Set(ELEMENTS.map((e) => e.sym)).size !== ELEMENTS.length) bad('元素符号重复');
  const cells = new Set(ELEMENTS.map((e) => JSON.stringify(E.cell(e.z))));
  if (cells.size !== ELEMENTS.length) bad('周期表中有两个元素占同一格');
  for (const [i, e] of ELEMENTS.entries()) {
    if (!e.en || !e.zh) bad(`${e.sym} 缺少名称`);
    if (ELEMENT_NAMES[i]?.join() !== [e.sym, e.en, e.zh].join()) bad(`${e.sym} 的名称与 names.generated.ts 不一致，请运行 node scripts/fetch-tables.ts`);
    try {
      if (e.aw) {
        const [lo, hi] = E.weightRange(e.aw);
        if (!(lo > 0 && lo <= hi && hi < 300)) bad(`${e.sym} 的原子量 ${e.aw} 不合理`);
        // the abridged value lies inside the full one, allowing for its own uncertainty
        const u = +(e.awShortText?.split('±')[1] ?? NaN);
        if (e.awShort === null || !(e.awShort + u >= lo && e.awShort - u <= hi)) bad(`${e.sym} 的简化原子量 ${e.awShortText} 与 ${e.aw} 不一致`);
      } else if (e.awShort !== null) bad(`${e.sym} 有简化原子量却没有标准原子量`);
      if (e.conf) {
        const occ = E.occupation(e.conf);
        const same = E.occupation(E.nobleCore(e.conf));
        if (occ.size !== same.size || [...occ].some(([sh, k]) => same.get(sh) !== k)) bad(`${e.sym} 换成惰性气体芯后电子排布改变`);
        if (E.electrons(occ) !== e.z) bad(`${e.sym} 的电子排布 ${e.conf} 有 ${E.electrons(occ)} 个电子，应为 ${e.z}`);
        for (const [sh, k] of occ) if (k > { s: 2, p: 6, d: 10, f: 14 }[sh[1]]!) bad(`${e.sym} 的 ${sh} 亚层电子数超出`);
      }
    } catch (err) {
      bad(`${e.sym}: ${(err as Error).message}`);
    }
    if ((e.ie === null) !== (e.ieKind === null)) bad(`${e.sym} 的电离能缺少来源标记`);
    if (e.ie && !(+e.ie > 3 && +e.ie < 25)) bad(`${e.sym} 的电离能 ${e.ie} eV 超出合理范围`);
  }
  // helium has the highest first ionization energy of all elements
  const top = ELEMENTS.reduce((a, b) => (+(b.ie ?? 0) > +(a.ie ?? 0) ? b : a));
  if (top.sym !== 'He') bad(`电离能最高的应为 He（得到 ${top.sym}）`);
  for (const [sym, codes] of Object.entries(ELEMENT_LINKS)) {
    if (!ELEMENTS.some((e) => e.sym === sym)) bad(`链接表中的元素 ${sym} 不存在`);
    for (const c of codes) if (!CATS[0].reactions.entries.some((e) => e.code === c && loaded[`${e.module}/${e.id}`])) bad(`${sym} 的链接 ${c} 找不到已实现的反应`);
  }
}

// 2k. data tables T02-T05: isotopic abundances add up to 1; the constants agree with each other; unit conversions
//     are reversible; every pKa has a value, conditions, a rating and a literature reference
{
  const imp = async <T>(f: string) => (await import(pathToFileURL(join(root, f)).href)) as T;
  const { ISOTOPES } = await imp<typeof import('../src/data/tables/elements/isotopes.generated.ts')>('src/data/tables/elements/isotopes.generated.ts');
  const { ELEMENTS } = await imp<typeof import('../src/data/tables/elements/elements.generated.ts')>('src/data/tables/elements/elements.generated.ts');
  const { abundance } = await imp<typeof import('../src/tables/isotopes.ts')>('src/tables/isotopes.ts');
  const { weightRange } = await imp<typeof import('../src/tables/elements.ts')>('src/tables/elements.ts');
  const { CONST_PICKS } = await imp<typeof import('../src/data/tables/constants/picks.ts')>('src/data/tables/constants/picks.ts');
  const { CONSTANTS } = await imp<typeof import('../src/data/tables/constants/constants.generated.ts')>('src/data/tables/constants/constants.generated.ts');
  const { K, UNIT_GROUPS } = await imp<typeof import('../src/tables/units.ts')>('src/tables/units.ts');
  const { PKA_PICKS, PKA_CLASSES, PKA_LINKS } = await imp<typeof import('../src/data/tables/equilibria/pka-picks.ts')>('src/data/tables/equilibria/pka-picks.ts');
  const { PKA_WATER } = await imp<typeof import('../src/data/tables/equilibria/pka-water.generated.ts')>('src/data/tables/equilibria/pka-water.generated.ts');
  const bad = (m: string) => issues.push(`tables: ${m}`);
  const near = (a: number, b: number, rel: number) => Math.abs(a - b) <= rel * Math.abs(b);
  for (const r of ISOTOPES) {
    const e = ELEMENTS.find((x) => x.sym === r.sym);
    if (!e) bad(`同位素表中的元素 ${r.sym} 不存在`);
    try {
      const x = r.isos.map((i) => abundance(i.x));
      const [lo, hi] = [x.reduce((s, v) => s + v.lo, 0), x.reduce((s, v) => s + v.hi, 0)];
      if (lo > 1 + 1e-6 || hi < 1 - 1e-6) bad(`${r.sym} 的同位素丰度之和不可能为 1（${lo.toFixed(5)}–${hi.toFixed(5)}）`);
      if (x.some((v) => v.mid < 0 || v.mid > 1)) bad(`${r.sym} 有丰度超出 0–1`);
      // mean mass number, within the rounding of nuclear masses, is the atomic weight
      const total = x.reduce((s, v) => s + v.mid, 0);
      const mean = r.isos.reduce((s, i, k) => s + i.a * x[k].mid, 0) / total;
      if (e?.aw && r.sym !== 'Pb') {
        const [a, b] = weightRange(e.aw);
        if (Math.abs(mean - (a + b) / 2) > 0.12) bad(`${r.sym} 的丰度给出平均质量数 ${mean.toFixed(3)}，与原子量 ${e.aw} 不符`);
      }
    } catch (err) {
      bad(`${r.sym}: ${(err as Error).message}`);
    }
  }
  if (CONSTANTS.length !== CONST_PICKS.length || CONSTANTS.some((c, i) => c.id !== CONST_PICKS[i][0])) bad('物理常数与清单不一致，请运行 node scripts/fetch-tables.ts');
  const { c, h, e: q, k, NA, eps0, me, mp } = K;
  const rel: [string, number, number][] = [
    ['R', K.R, NA * k], ['F', K.F, q * NA], ['ħ', K.hbar, h / (2 * Math.PI)], ['μ0', K.mu0, 1 / (eps0 * c * c)], ['α', K.alpha, (q * q) / (2 * eps0 * h * c)],
    ['Eh', K.Eh, 2 * K.Rinf * h * c], ['a0', K.a0, K.alpha / (4 * Math.PI * K.Rinf)], ['μB', K.muB, (q * K.hbar) / (2 * me)], ['μN', K.muN, (q * K.hbar) / (2 * mp)],
    ['σ', K.sigma, (2 * Math.PI ** 5 * k ** 4) / (15 * h ** 3 * c ** 2)], ['Vm(100 kPa)', K.Vm100, (K.R * 273.15) / K.p0], ['Vm(atm)', K.Vm101, (K.R * 273.15) / K.atm], ['eV', K.eV, q],
  ];
  for (const [n, a, b] of rel) if (!near(a, b, 2e-8)) bad(`常数 ${n} = ${a} 与由其他常数算出的 ${b} 不一致`);
  for (const g of UNIT_GROUPS)
    for (const u of g.units)
      for (const v of g.units) for (const x of [0.37, 1, 298.15, 54321]) if (!near(u.from(v.to(v.from(u.to(x)))), x, 1e-9)) bad(`单位 ${u.id} → ${v.id} 换算不可逆`);
  const conv = (g: string, a: string, b: string, x: number) => {
    const G = UNIT_GROUPS.find((y) => y.id === g)!;
    return G.units.find((u) => u.id === b)!.from(G.units.find((u) => u.id === a)!.to(x));
  };
  // well-known conversions
  for (const [g, a, b, x, y] of [['energy', 'ev', 'kj', 1, 96.4853], ['energy', 'eh', 'kcal', 1, 627.5095], ['energy', 'ev', 'cm', 1, 8065.544], ['photon', 'nm', 'pev', 500, 2.479684], ['photon', 'nm', 'pcm', 500, 20000], ['pressure', 'atm', 'torr', 1, 760], ['length', 'a0', 'ang', 1, 0.5291772], ['temperature', 'degc', 'degf', 100, 212], ['dipole', 'ea0', 'debye', 1, 2.541746]] as [string, string, string, number, number][])
    if (!near(conv(g, a, b, x), y, 1e-6)) bad(`${x} ${a} = ${conv(g, a, b, x)} ${b}，应为 ${y}`);
  if (PKA_PICKS.length !== 62) bad(`水中 pKa 应有 62 个化合物，实际 ${PKA_PICKS.length} 个`);
  PKA_PICKS.forEach((p, i) => {
    const rows = PKA_WATER.filter((r) => r.i === i);
    if (rows.length !== p.steps.length || rows.some((r, j) => r.v !== p.steps[j][1])) bad(`${p.zh} 的 pKa 与选值清单不一致，请运行 node scripts/fetch-tables.ts`);
    if (!(p.cls in PKA_CLASSES)) bad(`${p.zh} 的类别无效`);
    // acids lose their first proton more easily than the next; the opposite for the protonated forms of a diamine
    for (let j = 1; j < rows.length; j++) if (+rows[j].v > +rows[j - 1].v !== (p.cls !== 'amine')) bad(`${p.zh} 的逐级 pKa 顺序不对`);
  });
  for (const r of PKA_WATER) {
    const n = PKA_PICKS[r.i]?.zh;
    if (!(+r.v > -2 && +r.v < 17)) bad(`${n} 的 pKa ${r.v} 超出合理范围`);
    if (!r.entry || !r.ref || !['Reliable', 'Approximate', 'Uncertain'].includes(r.rating)) bad(`${n} 的 pKa 缺少来源或评级`);
    if (!(r.all[1] <= +r.v && +r.v <= r.all[2])) bad(`${n} 的 pKa 不在同条件数值的范围内`);
  }
  for (const code of Object.values(PKA_LINKS).flat()) if (!itemByCode.has(code)) bad(`pKa 表的链接 ${code} 找不到目标`);
  // the same compound on the knowledge page OG-K09: report differences above 0.05 (they are not errors)
  const k09 = (knowledge['acids-bases/pka-factors']?.data as { acids: { name: string; smiles: string; pKa: number }[] } | undefined)?.acids ?? [];
  const OCL = await import('openchemlib');
  const code = (s: string) => OCL.Molecule.fromSmiles(s).getIDCode();
  const mine = new Map(PKA_WATER.filter((r) => r.step === 1 && !['amine', 'aryl'].includes(PKA_PICKS[r.i].cls)).map((r) => [code(PKA_PICKS[r.i].smiles), +r.v]));
  pkaDiff = k09.filter((a) => Math.abs((mine.get(code(a.smiles)) ?? a.pKa) - a.pKa) > 0.05).map((a) => `${a.name} ${a.pKa} / ${mine.get(code(a.smiles))}`);
}

// 2l. data tables T07-T15: formulas match their nominal masses, ranges are ordered and in a sensible interval, bond
//     dissociation energies follow the known order, links on the pages lead to existing items
{
  const imp = async <T>(f: string) => (await import(pathToFileURL(join(root, f)).href)) as T;
  const { H_SHIFTS, C_SHIFTS, H_CLASSES, C_CLASSES } = await imp<typeof import('../src/data/tables/spectroscopy/shifts.ts')>('src/data/tables/spectroscopy/shifts.ts');
  const { COUPLINGS, IR_BANDS, FRAGMENTS } = await imp<typeof import('../src/data/tables/spectroscopy/bands.ts')>('src/data/tables/spectroscopy/bands.ts');
  const { LENGTHS } = await imp<typeof import('../src/data/tables/structure/bonds.ts')>('src/data/tables/structure/bonds.ts');
  const { SIGMA, A_VALUES } = await imp<typeof import('../src/data/tables/substituents/values.ts')>('src/data/tables/substituents/values.ts');
  const { SRC } = await imp<typeof import('../src/data/tables/organic-sources.ts')>('src/data/tables/organic-sources.ts');
  const { bondEnergies, nominalMass } = await imp<typeof import('../src/tables/organic.ts')>('src/tables/organic.ts');
  const bad = (m: string) => issues.push(`tables: ${m}`);
  for (const s of Object.values(SRC)) if (!s.cite || !s.what || !s.rights || !/^https:/.test(s.url) || !/^\d{4}-\d{2}-\d{2}$/.test(s.accessed)) bad(`来源 ${s.id} 信息不完整`);
  for (const [list, cls, lo, hi] of [[H_SHIFTS, H_CLASSES, 0, 12], [C_SHIFTS, C_CLASSES, -5, 220]] as const)
    for (const s of list) {
      const d = Array.isArray(s.d) ? s.d : [s.d, s.d];
      if (!(d[0] >= lo && d[0] <= d[1] && d[1] <= hi)) bad(`${s.zh} ${s.at} 的化学位移 ${s.d} 不合理`);
      if (!cls[s.cls]) bad(`${s.zh} ${s.at} 的类别 ${s.cls} 无效`);
    }
  for (const j of COUPLINGS) if (!(j.j[0] <= j.j[1] && Math.abs(j.j[1]) < 300)) bad(`偶合常数 ${j.zh} 不合理`);
  for (const b of IR_BANDS) for (const [a, z] of b.at) if (!(a >= 400 && a <= z && z <= 4000)) bad(`IR ${b.zh} ${b.vib} 的范围不合理`);
  for (const f of FRAGMENTS) for (const x of f.f) if (nominalMass(x) !== f.m) bad(`MS ${f.m}: ${x} 的质量数是 ${nominalMass(x)}`);
  const D = Object.fromEntries(bondEnergies().map((b) => [b.bond, b.d]));
  for (const [b, d] of Object.entries(D)) if (!(d > 150 && d < 600)) bad(`键 ${b} 的解离能 ${d} 不合理`);
  for (const order of [['CH₃–H', 'C₂H₅–H', '(CH₃)₂CH–H', '(CH₃)₃C–H', 'C₆H₅CH₂–H'], ['HC≡C–H', 'CH₂=CH–H', 'C₂H₅–H'], ['H–F', 'H–Cl', 'H–Br', 'H–I'], ['CH₃–Cl', 'CH₃–Br', 'CH₃–I'], ['HO–H', 'CH₃O–H', 'C₆H₅O–H']])
    for (let i = 1; i < order.length; i++) if (!(D[order[i - 1]] > D[order[i]])) bad(`解离能次序不对：${order[i - 1]} 应大于 ${order[i]}`);
  const len = (bond: string, kind: string) => LENGTHS.find((l) => l[1] === bond && l[2] === kind)![5];
  if (!(len('C–C', 'sp³–sp³') > len('C–C', 'sp²–sp²') && len('C–C', 'sp²–sp²') > len('C–C', '芳环') && len('C–C', '芳环') > len('C=C', '双键') && len('C=C', '双键') > len('C≡C', '三键'))) bad('碳碳键长次序不对');
  if (LENGTHS.some((l) => !(l[5] > 0.9 && l[5] < 2.3) || !l[6])) bad('键长超出合理范围或缺少文献');
  if (SIGMA.some((s) => Math.abs(s[2]) > 1 || Math.abs(s[3]) > 1) || SIGMA.find((s) => s[0] === 'H')!.slice(2, 5).some((v) => v !== 0)) bad('σ 值不合理');
  // the same constants on the knowledge page OG-K19
  const k19 = (knowledge['physical-organic/hammett']?.data as { substituents?: { label: string; sm: number; sp: number; spPlus: number }[] } | undefined)?.substituents ?? [];
  for (const k of k19) {
    const s = SIGMA.find((x) => x[0] === k.label);
    if (s && (s[2] !== k.sm || s[3] !== k.sp || (s[4] !== null && s[4] !== k.spPlus))) bad(`${k.label} 的 σ 与知识页 OG-K19 不同`);
  }
  if (A_VALUES.some((a) => (Array.isArray(a[3]) ? a[3] : [a[3]]).some((v) => !(v > 0 && v < 6)))) bad('A 值超出合理范围');
  const src = readFileSync(join(root, 'src/pages/data-organic.ts'), 'utf8') + readFileSync(join(root, 'src/pages/data-tables.ts'), 'utf8');
  for (const m of src.matchAll(/#\/organic\/([a-z-]+\/[a-z0-9-]+)/g)) if (!loaded[m[1]] && !knowledge[m[1]]) bad(`页面链接 #/organic/${m[1]} 找不到目标`);
}

// 2m. learning paths (src/data/paths): prerequisites exist, form no cycle and are not of a higher level;
//     every item is on exactly one path, after its prerequisites; nothing redundant among the reaction prerequisites
let pathCount = 0;
{
  const { PATHS } = (await import(pathToFileURL(join(root, 'src/data/paths/index.ts')).href)) as typeof import('../src/data/paths/index.ts');
  const P = (await import(pathToFileURL(join(root, 'src/paths.ts')).href)) as typeof import('../src/paths.ts');
  const g = P.graphOf(ITEMS.map((x) => x.e));
  // items must be on a path once their subject has paths
  const onPaths = new Set(PATHS.map((p) => p.subject));
  issues.push(...P.problems(g, PATHS, LEVEL_IDS, (c) => onPaths.has(itemByCode.get(c)!.subject)).map((x) => `paths: ${x}`));
  if (new Set(PATHS.map((p) => p.id)).size !== PATHS.length) issues.push('paths: 路径 ID 重复');
  for (const p of PATHS) {
    if (!subjectIds.includes(p.subject) || !p.zh || !p.en || !p.desc || p.stages.some((s) => !s.title || !s.why || !s.items.length)) issues.push(`paths: ${p.id} 信息不完整`);
    if (!/^[a-z][a-z-]+$/.test(p.id)) issues.push(`paths: 路径 ID ${p.id} 应为小写字母和连字符`);
  }
  for (const e of CATS[0].reactions.entries)
    for (const a of e.prerequisites ?? []) if ((e.prerequisites ?? []).some((b) => b !== a && P.closure(g, b).has(a))) issues.push(`paths: ${e.code} 的先修条目 ${a} 多余（已由其他先修推出）`);
  pathCount = PATHS.length;
}

// 2n. open data (scripts/export): every file can be read back and says the same as the site's data
let openCount = 0;
{
  const X = (await import(pathToFileURL(join(root, 'scripts/export/files.ts')).href)) as typeof import('./export/files.ts');
  const { sets, files } = await X.openData();
  const bad = (m: string) => issues.push(`open data: ${m}`);
  const text = (name: string) => new TextDecoder().decode(files.find((f) => f.name === name)!.data);
  const ids = new Set<string>();
  for (const d of sets) {
    if (ids.has(d.id)) bad(`${d.id} 重复`);
    ids.add(d.id);
    if (!d.rows.length || d.columns.some((c) => !/^[a-z][a-z0-9_]*$/.test(c.key) || !c.zh || !c.en)) bad(`${d.id} 没有数据，或列说明不完整`);
    if (d.id.startsWith('table-') && !d.sources.length) bad(`${d.id} 没有来源`);
    const j = JSON.parse(text(`${d.id}.json`)) as { format: string; licence: string; columns: unknown[]; rows: Record<string, unknown>[] };
    if (JSON.stringify(j.rows) !== JSON.stringify(d.rows) || j.licence !== d.licence || !j.format) bad(`${d.id}.json 读回后与站内数据不一致`);
    const csv = X.parseCsv(text(`${d.id}.csv`));
    const keys = d.columns.map((c) => c.key);
    if (csv[0].join() !== keys.join() || csv.length !== d.rows.length + 1) bad(`${d.id}.csv 的表头或行数不对`);
    d.rows.forEach((r, i) => {
      if (Object.keys(r).sort().join() !== [...keys].sort().join()) bad(`${d.id} 第 ${i + 1} 行的字段与列说明不一致`);
      keys.forEach((k, n) => {
        const v = r[k];
        if (typeof v === 'number' && !Number.isFinite(v)) bad(`${d.id} 第 ${i + 1} 行 ${k} 不是有限的数`);
        if (Array.isArray(v) && v.some((x) => !x || x.includes(' | '))) bad(`${d.id} 第 ${i + 1} 行 ${k} 含有空项或分隔符`);
        const back = csv[i + 1]?.[n];
        if (back !== (v === null ? '' : Array.isArray(v) ? v.join(' | ') : String(v))) bad(`${d.id}.csv 第 ${i + 1} 行 ${k} 读回后不一致`);
      });
    });
  }
  // complete: every item, term and finished table is there, and only the pKa table is outside CC BY 4.0
  const of = (id: string) => sets.find((d) => d.id === id)!.rows;
  if (of('reactions').map((r) => r.code).join() !== ITEMS.filter((x) => loaded[`${x.e.module}/${x.e.id}`]).map((x) => x.e.code).join()) bad('reactions 与反应目录不一致');
  if (of('knowledge').map((r) => r.code).join() !== ITEMS.filter((x) => knowledge[`${x.e.module}/${x.e.id}`]).map((x) => x.e.code).join()) bad('knowledge 与知识目录不一致');
  if (of('glossary').length !== glossaryCount) bad('glossary 的术语数不对');
  if (of('reactions').some((r) => !(r.sources as string[]).length || (r.sources as string[]).some((x) => /undefined/.test(x)))) bad('reactions 有条目缺少出处');
  const { SECTIONS } = (await import(pathToFileURL(join(root, 'src/data/tables/registry.ts')).href)) as typeof import('../src/data/tables/registry.ts');
  for (const x of SECTIONS.flatMap((s) => s.tables)) if (x.ready !== ids.has(`table-${x.id}`)) bad(`数据表 ${x.id} ${x.ready ? '没有导出' : '尚未完成却被导出'}`);
  if (sets.filter((d) => d.licence !== 'CC BY 4.0').map((d) => d.id).join() !== 'table-pka-water') bad('不采用 CC BY 4.0 的应只有水中 pKa 表');
  const readme = readFileSync(join(root, 'README.md'), 'utf8') + readFileSync(join(root, 'README.en.md'), 'utf8');
  const { FORMAT } = (await import(pathToFileURL(join(root, 'scripts/export/datasets.ts')).href)) as typeof import('./export/datasets.ts');
  if (readme.split(`**${FORMAT}**`).length < 3) bad(`README（中英文）没有写明格式版本 ${FORMAT}`);
  openCount = sets.length;
}

// 2n. inorganic tables. Solution equilibria (SRD 46): every value is the database row it names, equations balance,
//     pKa = pKw − lg K₁, values lie in a sensible range. Potentials and lattice enthalpies (NBS tables): half-reactions
//     balance, nE° adds up around every loop, sums agree with their terms. Links lead to items, and the item pages
//     list the tables that link to them
{
  const imp = async <T>(f: string) => (await import(pathToFileURL(join(root, f)).href)) as T;
  const eq = 'src/data/tables/equilibria';
  const { KSP_CLASSES, KSP_PICKS } = await imp<typeof import('../src/data/tables/equilibria/ksp-picks.ts')>(`${eq}/ksp-picks.ts`);
  const { AQUA_PICKS, PKW } = await imp<typeof import('../src/data/tables/equilibria/aqua-picks.ts')>(`${eq}/aqua-picks.ts`);
  const { LIGANDS, STABILITY_PICKS } = await imp<typeof import('../src/data/tables/equilibria/stability-picks.ts')>(`${eq}/stability-picks.ts`);
  const { SRD46 } = await imp<typeof import('../src/data/tables/equilibria/srd46.generated.ts')>(`${eq}/srd46.generated.ts`);
  const { TABLES_OF_ITEM } = await imp<typeof import('../src/data/tables/item-links.ts')>('src/data/tables/item-links.ts');
  const { aquaPka, composition, imbalance, num } = await imp<typeof import('../src/tables/inorganic.ts')>('src/tables/inorganic.ts');
  const items = new Set(CATS.flatMap((c) => [...c.reactions.entries, ...c.knowledge.entries].map((e) => `${c.subject}/${e.module}/${e.id}`)));
  const bad = (m: string) => issues.push(`equilibria: ${m}`);
  const used = new Set<number>();
  const ref = (who: string, r: [number, string]) => {
    const d = SRD46[r[0]];
    used.add(r[0]);
    if (!d) return bad(`${who} 的数据库行 ${r[0]} 不在 srd46.generated.ts 中`);
    if (d.v !== r[1]) bad(`${who} 写的是 ${r[1]}，数据库行 ${r[0]} 是 ${d.v}`);
    if (d.T !== '25' || !(d.I !== '' && +d.I >= 0)) bad(`${who} 没有温度或离子强度，或不是 25 °C`);
  };
  const wanted: Record<string, Set<string>> = {};
  const links = (tab: string, who: string, list: string[]) =>
    list.forEach((l) => {
      if (!items.has(l)) return bad(`${who} 的链接 ${l} 没有目标`);
      (wanted[l] ??= new Set()).add(tab.includes('/') ? tab : `equilibria/${tab}`);
    });
  const once = (tab: string, list: { id: string }[]) => {
    if (new Set(list.map((x) => x.id)).size !== list.length) bad(`${tab} 有重复的 id`);
  };
  once('solubility-products', KSP_PICKS); once('aqua-ion-pka', AQUA_PICKS); once('stability-constants', STABILITY_PICKS);
  for (const p of KSP_PICKS) {
    ref(p.solid, p.ref);
    links('solubility-products', p.solid, p.links);
    const v = num(p.ref[1]);
    if (!KSP_CLASSES[p.cls]) bad(`${p.solid} 的类别 ${p.cls} 无效`);
    if (p.cls === 'sulfide' ? !(v >= -36 && v <= 12) : !(v >= -60 && v <= 0)) bad(`${p.solid} 的 lg K ${v} 超出标尺`);
    try {
      const rest = imbalance(p.eq);
      if (rest.length) bad(`${p.solid} 的平衡式不守恒：${rest.join('，')}`);
      if (!p.eq.replace(/^½ /, '').startsWith(`${p.solid}(s)`)) bad(`${p.solid} 的平衡式不以该固体开头：${p.eq}`);
    } catch (e) { bad(`${p.solid}：${(e as Error).message}`); }
  }
  if (num(PKW[1]) !== 13.997 && num(PKW[1]) !== -13.997) bad(`pKw 是 ${PKW[1]}`);
  for (const p of AQUA_PICKS) {
    if (!p.ref === !p.other) bad(`${p.ion} 应有且只有一个来源`);
    if (p.ref) ref(p.ion, p.ref);
    links('aqua-ion-pka', p.ion, p.links);
    const v = aquaPka(p).v;
    if (!(v >= -1 && v <= 14)) bad(`${p.ion} 的 pKa ${v} 超出标尺`);
    if (p.ref && Math.abs(v + num(p.ref[1]) - 13.997) > 1e-9) bad(`${p.ion} 的 pKa 不等于 13.997 − lg K₁`);
    if (composition(p.ion).q !== p.q) bad(`${p.ion} 的电荷与 q = ${p.q} 不符`);
  }
  for (const p of STABILITY_PICKS) {
    const who = `${p.metal}–${p.ligand}`;
    if (!LIGANDS[p.ligand]) bad(`${who} 的配体没有登记`);
    if (!p.betas.length || p.betas.some(([n], i) => i > 0 && n <= p.betas[i - 1][0])) bad(`${who} 的步数没有从小到大排列`);
    for (const [n, r] of p.betas) {
      ref(`${who} β${n}`, r);
      if (!(num(r[1]) >= (n === 1 ? -2 : -4) && num(r[1]) <= (n === 1 ? 28 : 52))) bad(`${who} 的 lg β${n} ${r[1]} 超出标尺`);
    }
    composition(p.metal);
    links('stability-constants', who, p.links);
  }
  const { COUPLE_GROUPS, COUPLE_PICKS } = await imp<typeof import('../src/data/tables/electrochemistry/couple-picks.ts')>('src/data/tables/electrochemistry/couple-picks.ts');
  const { CRYSTAL_CLASSES, CRYSTAL_PICKS, ION_CLASSES, ION_PICKS } = await imp<typeof import('../src/data/tables/structure/lattice-picks.ts')>('src/data/tables/structure/lattice-picks.ts');
  const { NBS } = await imp<typeof import('../src/data/tables/nbs/nbs.generated.ts')>('src/data/tables/nbs/nbs.generated.ts');
  const P = await imp<typeof import('../src/tables/potentials.ts')>('src/tables/potentials.ts');
  const La = await imp<typeof import('../src/tables/lattice.ts')>('src/tables/lattice.ts');
  once('standard-potentials', COUPLE_PICKS); once('lattice-enthalpies', [...CRYSTAL_PICKS, ...ION_PICKS]);
  const seen = new Set<string>(['H⁺(g)', 'Br₂(aq)']); // H⁺(g): reference of the hydration scale; Br₂(aq): quoted in a remark
  for (const p of COUPLE_PICKS) {
    links('electrochemistry/standard-potentials', p.id, p.links);
    if (!COUPLE_GROUPS[p.group]) bad(`${p.id} 的类别 ${p.group} 无效`);
    try {
      const x = P.potential(p);
      const [left, right] = x.eq.split(' ⇌ ');
      const sides = [left.replace(/ \+ (\d+ )?e⁻$/, ''), right].map((side) => side.split(' + ').map((s) => { const m = s.match(/^(?:(\d+) )?(\S+)$/)!; return [+(m[1] ?? 1), composition(m[2])] as const; }));
      const total = (el: string) => sides.map((side) => side.reduce((a, [k, c]) => a + k * (el === 'q' ? c.q : (c.atoms[el] ?? 0)), 0));
      for (const el of new Set(sides.flat().flatMap(([, c]) => Object.keys(c.atoms)))) if (total(el)[0] !== total(el)[1]) bad(`${p.id} 的 ${el} 不守恒：${x.eq}`);
      if (total('q')[0] - x.n !== total('q')[1]) bad(`${p.id} 的电荷不守恒：${x.eq}`);
      if (!(x.n > 0)) bad(`${p.id} 的电子数是 ${x.n}`);
      if (!(x.E > -3.2 && x.E < 3.1)) bad(`${p.id} 的 E° ${x.E} 超出标尺`);
      if (Math.abs(+x.text - x.E) > 0.0051) bad(`${p.id} 显示的 E° 与计算值不符`);
      for (const [, s] of x.terms) seen.add(s);
    } catch (e) { bad(`${p.id}：${(e as Error).message}`); }
  }
  for (const x of P.openLoops(COUPLE_PICKS)) bad(`nE° 不能闭合：${x}`);
  const near = (a: number, b: number) => Math.abs(a - b) <= 0.1;
  for (const p of CRYSTAL_PICKS) {
    links('structure/lattice-enthalpies', p.solid, p.links);
    if (!CRYSTAL_CLASSES[p.cls]) bad(`${p.solid} 的类别 ${p.cls} 无效`);
    const l = La.lattice(p);
    [`${p.cation}(g)`, `${p.anion}(g)`, `${p.solid}(s)`].forEach((s) => seen.add(s));
    if (!near(l.v, P.nbsNum(l.cation) + p.n * P.nbsNum(l.anion) - P.nbsNum(l.solid))) bad(`${p.solid} 的晶格焓不等于各项之和`);
    if (!(p.n === 1 ? l.v > 580 && l.v < 1100 : l.v > 1950 && l.v < 3150)) bad(`${p.solid} 的晶格焓 ${l.v} 超出合理范围`);
    const [c, a] = [composition(p.cation), composition(p.anion)];
    const f = composition(p.solid);
    if (c.q + p.n * a.q !== 0 || Object.entries(a.atoms).some(([el, k]) => f.atoms[el] !== p.n * k) || Object.entries(c.atoms).some(([el, k]) => f.atoms[el] !== k)) bad(`${p.solid} 与它的离子不符`);
    const [w, s] = [La.saltHydration(p), La.solution(p)];
    if (w && s && !near(s.v, l.v + w.v)) bad(`${p.solid} 的溶解焓不等于晶格焓加水合焓`);
  }
  for (const p of ION_PICKS) {
    links('structure/lattice-enthalpies', p.ion, p.links);
    if (!ION_CLASSES[p.z] || composition(p.ion).q !== p.z) bad(`${p.ion} 的电荷与 z = ${p.z} 不符`);
    const h = La.hydration(p);
    seen.add(`${p.ion}(g)`); seen.add(`${p.ion}(aq)`);
    if (!(h.rel.v > -1700 && h.rel.v < 900)) bad(`${p.ion} 的水合焓 ${h.rel.v} 超出合理范围`);
    if (p.z === 2 && !(h.raw.v > -3100 && h.raw.v < -2100)) bad(`${p.ion} 的水合差值 ${h.raw.v} 超出合理范围`);
  }
  for (const k of Object.keys(NBS)) if (!seen.has(k)) bad(`nbs.generated.ts 的 ${k} 没有用到，请重新运行 scripts/fetch-nbs.ts`);
  if (Object.keys(SRD46).some((k) => !used.has(+k) && +k !== PKW[0])) bad('srd46.generated.ts 有没有用到的行，请重新运行 scripts/fetch-srd46.ts');
  for (const k of new Set([...Object.keys(wanted), ...Object.keys(TABLES_OF_ITEM)]))
    if ([...(wanted[k] ?? [])].sort().join() !== [...(TABLES_OF_ITEM[k] ?? [])].sort().join()) bad(`item-links.ts 中 ${k} 应为 [${[...(wanted[k] ?? [])].join(', ')}]`);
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
console.log(`校验通过：目录 ${CATS.reduce((n, c) => n + c.reactions.entries.length, 0)} 个反应，已实现 ${count} 个，全部通过。`);
console.log(`译文覆盖（条）：${coverage.join('，')}`);
console.log(`术语表：${glossaryCount} 个术语（芬兰语已核实 ${glossaryVerified.fi} 个，日文已核实 ${glossaryVerified.ja} 个）`);
console.log(`知识条目：目录 ${CATS.reduce((n, c) => n + c.knowledge.entries.length, 0)} 个，已实现 ${knowledgeCount} 个`);
console.log(`开放数据：${openCount} 个数据集`);
console.log(`学习路径：${pathCount} 条`);
console.log(`数据表：已完成 ${tableCount} 张`);
if (pkaDiff.length) console.log(`pKa 与知识页 OG-K09 不同（知识页 / 数据表）：${pkaDiff.join('；')}`);
console.log(`反应出处：${count - sourcesPending} 个反应已有出处，${sourcesPending} 个显示“出处待补”`);
