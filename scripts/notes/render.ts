// Build-time renderer for Obsidian-flavoured Markdown notes (book notes, examples, the errata table, ...).
// markdown-it for CommonMark + tables, KaTeX for formulas (rendered to HTML at build time, so the browser
// only needs KaTeX's CSS and fonts), plus small local plugins for the Obsidian syntax:
//   $...$  $$...$$ (with \tag{})     callouts  > [!note] Title     [[wikilink|alias]]     ![[image.png|300]]
// Plugin syntax that cannot be rendered (e.g. Dataview) is shown as a code block and reported.
// A formula KaTeX rejects is a hard error: render() throws, so the build fails.
import MarkdownIt from 'markdown-it';
import type StateInline from 'markdown-it/lib/rules_inline/state_inline.mjs';
import type StateBlock from 'markdown-it/lib/rules_block/state_block.mjs';
import katex from 'katex';

export interface RenderContext {
  /** where a [[wikilink]] points: a site href, or null when the target is unknown (rendered as plain text) */
  resolveLink?: (target: string) => string | null;
  /** URL of an embedded file (![[...]]), or null when it does not exist */
  resolveAsset?: (name: string) => string | null;
  /** used in error messages */
  file?: string;
}

export interface RenderResult {
  html: string;
  headings: { level: number; text: string; id: string }[];
  /** things a person should look at: unresolved links / images, unsupported plugin syntax */
  issues: string[];
}

const PLUGIN_LANGS = new Set(['dataview', 'dataviewjs', 'tasks', 'query', 'button', 'mermaid']);
const CALLOUT_TITLES: Record<string, string> = { note: 'Note', tip: 'Tip', info: 'Info', warning: 'Warning', example: 'Example', important: 'Important', question: 'Question', quote: 'Quote', abstract: 'Abstract', summary: 'Summary', todo: 'Todo', success: 'Success', failure: 'Failure', danger: 'Danger', bug: 'Bug' };

const escAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const slug = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[\s]+/g, '-')
    .replace(/[^\p{L}\p{N}\-_]/gu, '') || 'h';

function tex(src: string, display: boolean, file: string): string {
  try {
    return katex.renderToString(src, { displayMode: display, throwOnError: true, output: 'htmlAndMathml', strict: 'ignore', trust: false });
  } catch (e) {
    throw new Error(`${file}: KaTeX cannot render ${display ? '$$' : '$'}${src}${display ? '$$' : '$'}: ${(e as Error).message}`);
  }
}

/* ---------- $…$ (inline) ---------- */
function mathInline(state: StateInline, silent: boolean): boolean {
  const src = state.src;
  const start = state.pos;
  if (src[start] !== '$' || src[start + 1] === '$') return false;
  // closing $ not preceded by a space or backslash; opening $ not followed by a space
  if (/\s/.test(src[start + 1] ?? ' ')) return false;
  let end = start + 1;
  while ((end = src.indexOf('$', end)) !== -1) {
    if (src[end - 1] !== '\\' && !/\s/.test(src[end - 1])) break;
    end++;
  }
  if (end === -1 || end === start + 1) return false;
  if (!silent) {
    const t = state.push('math_inline', 'math', 0);
    t.content = src.slice(start + 1, end);
  }
  state.pos = end + 1;
  return true;
}

/* ---------- $$…$$ (block, possibly over several lines) ---------- */
function mathBlock(state: StateBlock, startLine: number, endLine: number, silent: boolean): boolean {
  const lineText = (l: number) => state.src.slice(state.bMarks[l] + state.tShift[l], state.eMarks[l]);
  const first = lineText(startLine);
  if (!first.startsWith('$$')) return false;
  let content = first.slice(2);
  let line = startLine;
  let closed = false;
  if (content.trimEnd().endsWith('$$') && content.trim().length >= 2) {
    content = content.trimEnd().slice(0, -2);
    closed = true;
  } else {
    while (++line < endLine) {
      const t = lineText(line);
      if (t.trimEnd().endsWith('$$')) {
        content += '\n' + t.trimEnd().slice(0, -2);
        closed = true;
        break;
      }
      content += '\n' + t;
    }
  }
  if (!closed) return false;
  if (silent) return true;
  const tok = state.push('math_block', 'math', 0);
  tok.block = true;
  tok.content = content.trim();
  tok.map = [startLine, line + 1];
  state.line = line + 1;
  return true;
}

/* ---------- ![[embed]] and [[wikilink]] ---------- */
function wiki(state: StateInline, silent: boolean): boolean {
  const src = state.src;
  let p = state.pos;
  const embed = src[p] === '!';
  if (embed) p++;
  if (!src.startsWith('[[', p)) return false;
  const close = src.indexOf(']]', p + 2);
  if (close === -1) return false;
  if (!silent) {
    const t = state.push(embed ? 'wiki_embed' : 'wiki_link', '', 0);
    t.content = src.slice(p + 2, close);
  }
  state.pos = close + 2;
  return true;
}

/* ---------- > [!type] Title  →  callout box ---------- */
function callouts(md: MarkdownIt) {
  md.core.ruler.after('inline', 'callout', (state) => {
    const toks = state.tokens;
    for (let i = 0; i < toks.length; i++) {
      if (toks[i].type !== 'blockquote_open') continue;
      const inline = toks[i + 2];
      if (toks[i + 1]?.type !== 'paragraph_open' || inline?.type !== 'inline') continue;
      const m = inline.content.match(/^\[!([a-zA-Z-]+)\]([+-]?)[ \t]*([^\n]*)/);
      if (!m) continue;
      const type = m[1].toLowerCase();
      toks[i].attrSet('class', `callout callout-${type}`);
      toks[i].meta = { callout: type, title: m[3] || CALLOUT_TITLES[type] || type };
      // drop the marker line from the first paragraph
      const rest = inline.content.slice(m[0].length).replace(/^\n/, '');
      inline.content = rest;
      const kids = inline.children ?? [];
      let cut = kids.findIndex((k) => k.type === 'softbreak' || k.type === 'hardbreak');
      if (cut === -1) cut = kids.length - 1;
      inline.children = kids.slice(cut + 1);
      if (!rest.trim()) {
        // the paragraph held only the marker: remove it
        toks.splice(i + 1, 3);
      }
    }
  });
}

interface Env {
  ctx: RenderContext;
  file: string;
  issues: string[];
  /** open blockquotes: true when the blockquote is a callout (so its closing tag closes the callout) */
  quotes: boolean[];
}

export function createRenderer() {
  const md = new MarkdownIt({ html: false, linkify: false, typographer: false, breaks: true });
  md.inline.ruler.after('escape', 'math_inline', mathInline);
  md.block.ruler.after('blockquote', 'math_block', mathBlock, { alt: ['paragraph', 'reference', 'blockquote', 'list'] });
  md.inline.ruler.before('link', 'wiki', wiki);
  md.use(callouts);
  const r = md.renderer.rules;
  r.math_inline = (t, i, _o, env: Env) => tex(t[i].content, false, env.file);
  r.math_block = (t, i, _o, env: Env) => `<div class="math-block">${tex(t[i].content, true, env.file)}</div>\n`;
  r.wiki_link = (t, i, _o, env: Env) => {
    const [target, alias] = t[i].content.split('|');
    const label = md.utils.escapeHtml((alias ?? target).trim());
    const href = env.ctx.resolveLink?.(target.trim()) ?? null;
    if (!href) {
      env.issues.push(`${env.file}: 找不到链接目标 [[${t[i].content}]]`);
      return `<span class="wikilink-missing">${label}</span>`;
    }
    return `<a class="wikilink" href="${escAttr(href)}">${label}</a>`;
  };
  r.wiki_embed = (t, i, _o, env: Env) => {
    const [name, size] = t[i].content.split('|');
    const url = env.ctx.resolveAsset?.(name.trim()) ?? null;
    if (!url) {
      env.issues.push(`${env.file}: 找不到嵌入文件 ![[${t[i].content}]]`);
      return `<span class="embed-missing">${md.utils.escapeHtml(name)}</span>`;
    }
    const w = size && /^\d+$/.test(size.trim()) ? ` width="${size.trim()}"` : '';
    return `<img src="${escAttr(url)}" alt="${escAttr(name.trim())}"${w} loading="lazy">`;
  };
  const defaultQuoteOpen = r.blockquote_open ?? ((t, i, o, _e, self) => self.renderToken(t, i, o));
  const defaultQuoteClose = r.blockquote_close ?? ((t, i, o, _e, self) => self.renderToken(t, i, o));
  r.blockquote_open = (t, i, o, env: Env, self) => {
    const meta = t[i].meta as { callout: string; title: string } | null;
    env.quotes.push(!!meta);
    if (!meta) return defaultQuoteOpen(t, i, o, env, self);
    return `<div class="callout callout-${escAttr(meta.callout)}"><div class="callout-title">${md.renderInline(meta.title, env)}</div><div class="callout-body">\n`;
  };
  r.blockquote_close = (t, i, o, env: Env, self) => (env.quotes.pop() ? '</div></div>\n' : defaultQuoteClose(t, i, o, env, self));
  const defaultFence = r.fence!;
  r.fence = (t, i, o, env: Env, self) => {
    const lang = t[i].info.trim().split(/\s+/)[0].toLowerCase();
    if (PLUGIN_LANGS.has(lang)) env.issues.push(`${env.file}: 插件语法 ${lang} 无法渲染，按代码块原样显示`);
    return defaultFence(t, i, o, env, self);
  };
  return md;
}

const MD = createRenderer();

export function render(src: string, ctx: RenderContext = {}): RenderResult {
  const env: Env = { ctx, file: ctx.file ?? 'note', issues: [], quotes: [] };
  const tokens = MD.parse(src.replace(/\r\n/g, '\n'), env);
  // heading ids, unique within the note
  const headings: RenderResult['headings'] = [];
  const used = new Set<string>();
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].type !== 'heading_open') continue;
    const text = tokens[i + 1].children?.filter((c) => c.type === 'text' || c.type === 'code_inline').map((c) => c.content).join('') ?? '';
    let id = slug(text);
    for (let n = 2; used.has(id); n++) id = `${slug(text)}-${n}`;
    used.add(id);
    tokens[i].attrSet('id', id);
    headings.push({ level: Number(tokens[i].tag.slice(1)), text, id });
  }
  const html = MD.renderer.render(tokens, MD.options, env);
  return { html, headings, issues: env.issues };
}
