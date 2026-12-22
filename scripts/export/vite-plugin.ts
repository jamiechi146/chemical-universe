// Vite plugin: writes the open data to dist/open-data/ and gives the About page the list of files
// (`import openData from 'virtual:open-data'`). The single-file build carries the two packages inside the page; the
// dev server answers requests for open-data/ directly.
import type { Plugin } from 'vite';
import { FORMAT } from './datasets.ts';
import { MAIN_ZIP, NC_ZIP, openData, type OpenData } from './files.ts';

const ID = 'virtual:open-data';

export function openDataPlugin(): Plugin {
  let single = false;
  let build = false;
  let cache: Promise<OpenData> | null = null;
  const get = () => (cache ??= openData());
  return {
    name: 'cu-open-data',
    configResolved(cfg) {
      single = cfg.mode === 'single';
      build = cfg.command === 'build';
    },
    resolveId: (id) => (id === ID ? '\0' + ID : null),
    async load(id) {
      if (id !== '\0' + ID) return null;
      const { sets, files } = await get();
      const pack = (name: string, licence: string) => {
        const f = files.find((x) => x.name === name)!;
        return { name, licence, size: f.data.length, base64: single ? Buffer.from(f.data).toString('base64') : undefined };
      };
      return `export default ${JSON.stringify({ format: FORMAT, packages: [pack(MAIN_ZIP, 'CC BY 4.0'), pack(NC_ZIP, 'CC BY-NC 4.0')], sets: sets.map((d) => ({ id: d.id, zh: d.zh, en: d.en, licence: d.licence, rows: d.rows.length })), separate: !single })};`;
    },
    async generateBundle() {
      if (!build || single) return;
      for (const f of (await get()).files) this.emitFile({ type: 'asset', fileName: `open-data/${f.name}`, source: f.data });
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const m = (req.url ?? '').match(/\/open-data\/([\w.-]+)$/);
        if (!m) return next();
        void get().then(({ files }) => {
          const f = files.find((x) => x.name === m[1]);
          if (!f) return next();
          res.setHeader('Content-Type', f.name.endsWith('.json') ? 'application/json; charset=utf-8' : f.name.endsWith('.csv') ? 'text/csv; charset=utf-8' : 'application/octet-stream');
          res.end(Buffer.from(f.data));
        });
      });
    },
  };
}
