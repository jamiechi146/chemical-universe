import { expect, type Page } from '@playwright/test';
import { readdirSync, statSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { catalogs } from '../../scripts/catalogs.ts';

export const SHOTS = join(process.cwd(), 'tests', 'screenshots');
mkdirSync(SHOTS, { recursive: true });

export const CATS = catalogs();

export interface Item { subject: string; module: string; id: string }
function dataFiles(kind: 'reactions' | 'knowledge'): Item[] {
  const out: Item[] = [];
  for (const c of CATS) {
    const base = join(process.cwd(), 'src', 'data', c.subject);
    const modules = c[kind].modules.map((m) => m.id);
    for (const m of readdirSync(base)) {
      const dir = join(base, m);
      if (!statSync(dir).isDirectory() || !modules.includes(m)) continue;
      for (const f of readdirSync(dir)) if (f.endsWith('.ts')) out.push({ subject: c.subject, module: m, id: f.slice(0, -3) });
    }
  }
  return out;
}

/** every implemented reaction: src/data/<subject>/<reaction module>/<id>.ts */
export const implemented = () => dataFiles('reactions');

/** every implemented knowledge item: src/data/<subject>/<knowledge module>/<id>.ts */
export const implementedKnowledge = () => dataFiles('knowledge');

/** collect console errors and uncaught exceptions; call check() at the end of a test */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push('console: ' + m.text());
  });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  return {
    errors,
    check() {
      expect(errors, errors.join('\n')).toEqual([]);
    },
  };
}

export interface Dbg {
  id: string;
  ready: boolean;
  keyframes: number;
  near: number;
  t: number;
  total: number;
  playing: boolean;
  variant: string;
  memory: { geometries: number; textures: number };
}

export const dbg = (page: Page) => page.evaluate(() => (window as unknown as { __CU__: Dbg }).__CU__);

export async function openReaction(page: Page, module: string, id: string, subject = 'organic') {
  await page.goto(`./#/${subject}/${module}/${id}`);
  await page.waitForFunction((rid) => {
    const d = (window as unknown as { __CU__?: Dbg }).__CU__;
    return !!d && d.ready && d.id === rid;
  }, id);
}

/** wait until the viewer has rendered the current state */
export const settle = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
