// Learning paths: everything computed from the prerequisites (pure functions, shared by the pages and
// scripts/validate.ts) and the "learnt" marks, which are kept in this browser only.
import type { CatalogEntry } from './data/organic/catalog-types.ts';
import type { LearningPath } from './data/paths/types.ts';

export type Graph = Map<string, CatalogEntry>;
export const graphOf = (...catalogs: CatalogEntry[][]): Graph => new Map(catalogs.flat().map((e) => [e.code, e]));
const pre = (g: Graph, c: string) => g.get(c)?.prerequisites ?? [];

/** items of a stage in an order that puts every prerequisite first, otherwise as listed */
export function ordered(g: Graph, items: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const visit = (c: string) => {
    if (seen.has(c)) return;
    seen.add(c);
    for (const p of pre(g, c)) if (items.includes(p)) visit(p);
    out.push(c);
  };
  items.forEach(visit);
  return out;
}

/** all codes of a path in learning order */
export const sequence = (g: Graph, p: LearningPath): string[] => p.stages.flatMap((s) => ordered(g, s.items));

/** everything needed before an item, directly or not */
export function closure(g: Graph, code: string, seen = new Set<string>()): Set<string> {
  for (const p of pre(g, code)) {
    if (seen.has(p)) continue;
    seen.add(p);
    closure(g, p, seen);
  }
  return seen;
}

/** items a path needs from elsewhere (direct prerequisites that are not on it), in catalogue order */
export function outside(g: Graph, p: LearningPath): string[] {
  const own = new Set(sequence(g, p));
  const need = new Set([...own].flatMap((c) => pre(g, c)).filter((c) => !own.has(c)));
  return [...g.keys()].filter((c) => need.has(c));
}

/** later items of the path that need this one directly */
export const usedBy = (g: Graph, p: LearningPath, code: string) => sequence(g, p).filter((c) => pre(g, c).includes(code));

/** structural problems of prerequisites and paths (empty when everything is in order) */
export function problems(g: Graph, paths: LearningPath[], levels: string[], needsPath: (code: string) => boolean = () => true): string[] {
  const out: string[] = [];
  const rank = (c: string) => levels.indexOf(g.get(c)?.level ?? '');
  for (const [c] of g) {
    for (const p of pre(g, c)) {
      if (!g.has(p)) out.push(`${c}：先修条目 ${p} 不存在`);
      else if (rank(p) > rank(c)) out.push(`${c}：先修条目 ${p} 的学段更高`);
    }
    if (closure(g, c).has(c)) out.push(`${c}：先修关系成环`);
  }
  const placed = new Map<string, string>();
  for (const p of paths) {
    const seq = sequence(g, p);
    for (const [i, c] of seq.entries()) {
      if (!g.has(c)) out.push(`路径 ${p.id}：条目 ${c} 不存在`);
      if (placed.has(c)) out.push(`条目 ${c} 同时在路径 ${placed.get(c)} 和 ${p.id} 中`);
      placed.set(c, p.id);
      for (const q of pre(g, c)) if (seq.indexOf(q) > i) out.push(`路径 ${p.id}：${c} 排在先修条目 ${q} 之前`);
      if (rank(c) !== levels.indexOf(p.level)) out.push(`路径 ${p.id}：条目 ${c} 的学段与路径不同`);
    }
  }
  for (const [c] of g) if (!placed.has(c) && needsPath(c)) out.push(`条目 ${c} 不在任何路径中`);
  // paths of one level must have an order in which they can be learnt: A needs B needs … needs A is an error
  const needs = new Map(paths.map((p) => [p.id, new Set(outside(g, p).map((c) => placed.get(c)).filter((id): id is string => !!id && paths.find((x) => x.id === id)!.level === p.level))]));
  for (const p of paths) {
    const seen = new Set<string>();
    const go = (id: string) => needs.get(id)!.forEach((n) => { if (!seen.has(n)) { seen.add(n); go(n); } });
    go(p.id);
    if (seen.has(p.id)) out.push(`路径 ${p.id} 与同学段的其他路径互相依赖`);
  }
  return out;
}

/* ---------- learnt marks: "<subject>/<code>", stored in this browser, never sent anywhere ---------- */
const KEY = 'cu.learnt';
let marks: Set<string> | null = null;
function load(): Set<string> {
  if (marks) return marks;
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    marks = new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    marks = new Set();
  }
  return marks;
}
export const isLearnt = (subject: string, code: string) => load().has(`${subject}/${code}`);
export function setLearnt(subject: string, code: string, on: boolean) {
  const m = load();
  if (on) m.add(`${subject}/${code}`);
  else m.delete(`${subject}/${code}`);
  try {
    localStorage.setItem(KEY, JSON.stringify([...m]));
  } catch {
    /* storage unavailable: the marks last until the page is closed */
  }
}
