// npm run validate: structural checks on the catalog and every reaction data file.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { parseCatalog, parseKnowledgeCatalog, renderGenerated, renderKnowledgeGenerated } from './catalog-parse.ts';
import { validateReaction } from '../src/engine/validate.ts';
import type { Reaction } from '../src/engine/types.ts';
import { CJK, MARKERS, sourceStrings, type RxDict, type TLang } from '../src/i18n/rx-paths.ts';
import { existsSync } from 'node:fs';
import type { Knowledge } from '../src/knowledge/types.ts';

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
let knowledgeCount = 0;
const loaded: Record<string, Reaction> = {};
const knowledge: Record<string, Knowledge> = {};
for (const mod of readdirSync(dataDir)) {
  const dir = join(dataDir, mod);
  if (!statSync(dir).isDirectory()) continue;
  if (kParsed.modules.some((m) => m.id === mod)) {
    // knowledge items are checked in section 2h
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts'))) {
      const id = f.replace(/\.ts$/, '');
      try {
        const k = (await import(pathToFileURL(join(dir, f)).href)).default as Knowledge;
        if (!k) issues.push(`${mod}/${id}: 没有默认导出`);
        else knowledge[`${mod}/${id}`] = k;
      } catch (e) {
        issues.push(`${mod}/${id}: 载入失败：${(e as Error).message}`);
      }
    }
    continue;
  }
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
    if (!subjectIds.includes(subj) || !(loaded[`${mod}/${id}`] || knowledge[`${mod}/${id}`]) || subj !== 'organic') issues.push(`review: 找不到条目 ${key}`);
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

// 2h. knowledge items (src/data/<subject>/<knowledge module>/<item>.ts): catalogue entry, required fields,
//     formulas render with KaTeX, cross-links / prerequisites resolve (and match the catalogue), and the
//     checks of the item's visualization type over its whole adjustable range
{
  const katex = (await import('katex')).default;
  const { VIZ } = await import(pathToFileURL(join(root, 'src/knowledge/types.ts')).href);
  const exists = (path: string) => {
    const [subj, mod, id] = path.split('/');
    return subj === 'organic' && [...parsed.entries, ...kParsed.entries].some((e) => e.module === mod && e.id === id);
  };
  const pathOfCode = (code: string) => {
    const e = [...parsed.entries, ...kParsed.entries].find((x) => x.code === code);
    return e ? `organic/${e.module}/${e.id}` : `?${code}`;
  };
  for (const [key, k] of Object.entries(knowledge)) {
    const [mod, id] = key.split('/');
    const entry = kParsed.entries.find((e) => e.module === mod && e.id === id);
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
    if (k.viz === 'molecule-3d') {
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
  for (const k of Object.values(knowledge).filter((x) => x.viz === 'pka-ladder')) {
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
  for (const k of Object.values(knowledge).filter((x) => x.viz === 'molecule-3d' && (x.data as { mode?: string }).mode)) {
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
  const nK = Object.keys(knowledge).length;
  knowledgeCount = nK;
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
console.log(`知识条目：目录 ${kParsed.entries.length} 个，已实现 ${knowledgeCount} 个`);
