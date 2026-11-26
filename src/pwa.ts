// Offline install: registers the service worker generated at build time (scripts/pwa/vite-plugin.ts) and
// shows "new version, click to refresh" when a new build is waiting. Not active in the dev server or the
// single-file build (file:// cannot register service workers).
import { t } from './i18n/index.ts';

export function registerServiceWorker() {
  if (import.meta.env.DEV || import.meta.env.MODE === 'single') return;
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  let refreshing = false;
  let asked = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // only after the user asked for the new version (the first install also changes the controller)
    if (!asked || refreshing) return;
    refreshing = true;
    location.reload();
  });
  const prompt = (waiting: ServiceWorker) => {
    if (document.getElementById('swupdate')) return;
    const bar = document.createElement('div');
    bar.id = 'swupdate';
    bar.className = 'swupdate';
    bar.setAttribute('role', 'status');
    bar.innerHTML = `<button type="button" class="btn primary">${t('pwaUpdate')}</button><button type="button" class="btn" aria-label="${t('pwaLater')}">×</button>`;
    const [go, later] = bar.querySelectorAll('button');
    go.addEventListener('click', () => {
      asked = true;
      waiting.postMessage('SKIP_WAITING');
    });
    later.addEventListener('click', () => bar.remove());
    document.body.appendChild(bar);
  };
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        if (reg.waiting && navigator.serviceWorker.controller) prompt(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const w = reg.installing;
          w?.addEventListener('statechange', () => {
            if (w.state === 'installed' && navigator.serviceWorker.controller) prompt(w);
          });
        });
      })
      .catch(() => {
        /* offline install is optional; the site works without it */
      });
  });
}
