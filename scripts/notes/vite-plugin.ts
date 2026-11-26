// Vite plugin: `import note from './x.md?note'` renders the Markdown at build time (scripts/notes/render.ts)
// into { html, headings, issues }. Embedded files (![[name]]) are looked up in the "assets" folder next to
// the note's folder (or the note's own folder) and imported as URLs, so they are bundled like any asset
// (and inlined into the single-file build). A formula KaTeX cannot render fails the build.
// Also trims KaTeX's stylesheet to the woff2 fonts only (every supported browser reads woff2), which keeps
// the single-file build small.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import type { Plugin } from 'vite';
import { render } from './render.ts';

/** Windows paths to forward slashes */
const toPosix = (p: string) => p.split(sep).join('/');

export function notesPlugin(): Plugin {
  return {
    name: 'cu-notes',
    enforce: 'pre',
    async load(id) {
      if (!id.endsWith('?note')) return null;
      const file = id.slice(0, -'?note'.length);
      this.addWatchFile(file);
      const src = readFileSync(file, 'utf8');
      const dir = dirname(file);
      const assets: string[] = [];
      const result = render(src, {
        file: toPosix(file).split('/').slice(-3).join('/'),
        resolveLink: () => null,
        resolveAsset: (name) => {
          for (const p of [join(dir, 'assets', name), join(dir, '..', 'assets', name), join(dir, name)]) {
            if (existsSync(p)) {
              assets.push(p);
              return `__CU_ASSET_${assets.length - 1}__`;
            }
          }
          return null;
        },
      });
      for (const issue of result.issues) this.warn(issue);
      const imports = assets.map((p, i) => `import a${i} from ${JSON.stringify(toPosix(p) + '?url')};`).join('\n');
      const subst = assets.map((_, i) => `.replaceAll('__CU_ASSET_${i}__', a${i})`).join('');
      return `${imports}\nexport default { html: ${JSON.stringify(result.html)}${subst}, headings: ${JSON.stringify(result.headings)}, issues: ${JSON.stringify(result.issues)} };\n`;
    },
    transform(code, id) {
      if (!/katex(\.min)?\.css$/.test(id.split('?')[0])) return null;
      return code.replace(/,\s*url\([^)]*\.woff\) format\("woff"\)/g, '').replace(/,\s*url\([^)]*\.ttf\) format\("truetype"\)/g, '');
    },
  };
}
