// Vite plugin: offline install (PWA) for the multi-file build. Not used for the single-file build (file://
// cannot register service workers) or the dev server.
//   - index.html gets the web-app manifest, theme colour and icon
//   - emits manifest.webmanifest, icons (SVG + PNG 192 / 512, drawn here) and sw.js
//   - sw.js precaches the app shell, caches every other same-origin file on first use (cache-first),
//     serves index.html for navigations when offline, and waits for the page to ask before a new
//     version takes over (the page shows "new version, click to refresh")
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import type { Plugin } from 'vite';

const THEME = '#155e7a';
const BG = '#f4f6f8';

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="${THEME}"/><ellipse cx="256" cy="256" rx="180" ry="72" fill="none" stroke="#fff" stroke-width="22" transform="rotate(30 256 256)"/><ellipse cx="256" cy="256" rx="180" ry="72" fill="none" stroke="#fff" stroke-width="22" transform="rotate(-30 256 256)"/><circle cx="256" cy="256" r="40" fill="#e0812a"/></svg>`;

/* ---------- a tiny PNG encoder for the raster icons ---------- */
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Uint8Array) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array) {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  out.set(Buffer.from(type, 'ascii'), 4);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** the icon motif (two orbital ellipses and a nucleus) rasterized with 4× supersampling */
function iconPng(size: number): Uint8Array {
  const [tr, tg, tb] = hex(THEME);
  const [or, og, ob] = hex('#e0812a');
  const raw = new Uint8Array(size * (size * 4 + 1));
  const S = 4;
  const inside = (x: number, y: number): [number, number, number, number] => {
    // coordinates in the 512-unit design space
    const u = (x / size) * 512;
    const v = (y / size) * 512;
    const r = 96;
    const cx = Math.min(Math.max(u, r), 512 - r);
    const cy = Math.min(Math.max(v, r), 512 - r);
    if (Math.hypot(u - cx, v - cy) > r) return [0, 0, 0, 0];
    if (Math.hypot(u - 256, v - 256) <= 40) return [or, og, ob, 255];
    for (const a of [Math.PI / 6, -Math.PI / 6]) {
      const dx = u - 256;
      const dy = v - 256;
      const ex = dx * Math.cos(a) + dy * Math.sin(a);
      const ey = -dx * Math.sin(a) + dy * Math.cos(a);
      const q = Math.sqrt((ex / 180) ** 2 + (ey / 72) ** 2);
      if (Math.abs(q - 1) * 72 <= 11) return [255, 255, 255, 255];
    }
    return [tr, tg, tb, 255];
  };
  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          const p = inside(x + (sx + 0.5) / S, y + (sy + 0.5) / S);
          r += p[0] * p[3];
          g += p[1] * p[3];
          b += p[2] * p[3];
          a += p[3];
        }
      }
      const o = row + 1 + x * 4;
      raw[o] = a ? Math.round(r / a) : 0;
      raw[o + 1] = a ? Math.round(g / a) : 0;
      raw[o + 2] = a ? Math.round(b / a) : 0;
      raw[o + 3] = Math.round(a / (S * S));
    }
  }
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, size);
  dv.setUint32(4, size);
  ihdr.set([8, 6, 0, 0, 0], 8);
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [sig, chunk('IHDR', ihdr), chunk('IDAT', new Uint8Array(deflateSync(raw))), chunk('IEND', new Uint8Array(0))];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

function swSource(version: string, shell: string[]) {
  return `// Service worker generated at build time (scripts/pwa/vite-plugin.ts). Version ${version}.
const CACHE = 'cu-${version}';
const SHELL = ${JSON.stringify(shell)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('cu-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
// a waiting new version takes over only when the page asks (after the user clicked "refresh")
self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    // hash routing: every page is index.html; network first, the cached shell when offline
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true })),
    );
    return;
  }
  // build files have hashed names: cache first, then the network (and keep a copy)
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
`;
}

export function pwaPlugin(): Plugin {
  let enabled = false;
  return {
    name: 'cu-pwa',
    configResolved(cfg) {
      enabled = cfg.command === 'build' && cfg.mode !== 'single';
    },
    transformIndexHtml() {
      if (!enabled) return [];
      return [
        { tag: 'link', attrs: { rel: 'manifest', href: './manifest.webmanifest' }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'theme-color', content: THEME }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'icon', href: './icons/icon.svg', type: 'image/svg+xml' }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: './icons/icon-192.png' }, injectTo: 'head' },
      ];
    },
    generateBundle(_opts, bundle) {
      if (!enabled) return;
      const manifest = {
        name: 'CHEMICAL UNIVERSE',
        short_name: 'CHEMICAL UNIVERSE',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: BG,
        theme_color: THEME,
        icons: [
          { src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: './icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: './icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      };
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: JSON.stringify(manifest, null, 2) });
      this.emitFile({ type: 'asset', fileName: 'icons/icon.svg', source: ICON_SVG });
      this.emitFile({ type: 'asset', fileName: 'icons/icon-192.png', source: iconPng(192) });
      this.emitFile({ type: 'asset', fileName: 'icons/icon-512.png', source: iconPng(512) });
      // the shell: the entry chunk, its static imports and its CSS (lazily loaded parts are cached on use)
      const shell = new Set<string>(['./', './index.html', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png']);
      for (const f of Object.values(bundle)) {
        if (f.type !== 'chunk' || !f.isEntry) continue;
        shell.add('./' + f.fileName);
        for (const i of f.imports) shell.add('./' + i);
        for (const c of f.viteMetadata?.importedCss ?? []) shell.add('./' + c);
      }
      const version = createHash('sha256').update(Object.keys(bundle).sort().join('|')).digest('hex').slice(0, 12);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: swSource(version, [...shell]) });
    },
  };
}
