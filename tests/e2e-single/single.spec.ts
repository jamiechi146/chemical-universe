import { test, expect, type Page } from '@playwright/test';
import { statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { dbg, implemented, implementedKnowledge, settle, watchErrors } from '../e2e/util.ts';

// The single-file build (release/chemical-universe.html) opened directly from disk (file://, no server).
const FILE = pathToFileURL(join(process.cwd(), 'release', 'chemical-universe.html')).href;

async function open(page: Page, hash: string) {
  await page.goto(FILE + hash);
}

test('home, overview, search and PNG export work from file://', async ({ page }) => {
  const w = watchErrors(page);
  await open(page, '#/');
  await expect(page.locator('body')).toContainText('CHEMICAL UNIVERSE');
  await open(page, '#/dev/markdown');
  await expect(page.locator('.note-body .katex')).toHaveCount(6);
  expect(await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].some((f) => f.family.includes('KaTeX') && f.status === 'loaded'); })).toBe(true);
  await open(page, '#/dev/knowledge');
  await page.waitForFunction(() => (window as unknown as { __KN__?: { ready: boolean } }).__KN__?.ready === true);
  expect(await page.evaluate(() => ((window as unknown as { __KN__: { viz: () => { plusTris: number } } }).__KN__.viz().plusTris))).toBeGreaterThan(0);
  await open(page, '#/data/elements/periodic-table');
  await expect(page.locator('.ptable .el')).toHaveCount(118);
  await open(page, '#/data/equilibria/pka-water');
  await page.locator('.ladder circle[data-id="0-1"]').click();
  await expect(page.locator('.pkd .st svg')).toBeVisible();
  await open(page, '#/paths/organic-undergraduate');
  await expect(page.locator('.psteps > li')).toHaveCount(107);
  await open(page, '#/paths/inorganic-coordination');
  await expect(page.locator('.psteps > li')).toHaveCount(68);
  await open(page, '#/data/equilibria/stability-constants');
  await page.locator('.ladder [data-id]').first().click();
  await expect(page.locator('.rowd .mini')).toBeVisible();
  await open(page, '#/data/electrochemistry/standard-potentials');
  await page.locator('#potChart [data-id]').first().click();
  await expect(page.locator('.rowd .mini')).toBeVisible();
  await open(page, '#/about');
  const [zip] = await Promise.all([page.waitForEvent('download'), page.locator('#about-data a.btn').first().click()]);
  expect(zip.suggestedFilename()).toBe('chemical-universe-open-data.zip');
  expect(statSync((await zip.path())!).size).toBeGreaterThan(100_000);
  await open(page, '#/dev/structure');
  await expect(page.locator('#sform')).toHaveText('C4H10O');
  await open(page, '#/library');
  await expect(page.locator('.modiag .mo')).toHaveCount(8);
  await open(page, '#/organic');
  await expect(page.locator('#part-reactions .mod')).toHaveCount(10);
  await open(page, '#/organic/organometallic/suzuki');
  await page.waitForFunction(() => (window as unknown as { __CU__?: { ready: boolean } }).__CU__?.ready === true);
  await expect(page.locator('#sources li')).not.toHaveCount(0);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#bPng').click()]);
  expect(dl.suggestedFilename()).toMatch(/\.png$/);
  w.check();
});

// knowledge items (lazy chunks: KaTeX, the visualization types) open from file:// too, ten to a test
const items = implementedKnowledge();
for (let i = 0; i < items.length; i += 10) {
  test(`knowledge items ${i + 1}–${Math.min(i + 10, items.length)} from file://`, async ({ page }) => {
    const w = watchErrors(page);
    for (const k of items.slice(i, i + 10)) {
      await open(page, `#/${k.subject}/${k.module}/${k.id}`);
      await page.waitForFunction((id) => {
        const d = (window as unknown as { __KN__?: { ready: boolean; id: string } }).__KN__;
        return d?.ready === true && d.id === id;
      }, k.id);
      await expect(page.locator('#kconcl'), k.id).not.toBeEmpty();
    }
    w.check();
  });
}

for (const r of implemented()) {
  test(`${r.module}/${r.id} from file://`, async ({ page }) => {
    const w = watchErrors(page);
    await open(page, `#/${r.subject}/${r.module}/${r.id}`);
    await page.waitForFunction((rid) => {
      const d = (window as unknown as { __CU__?: { ready: boolean; id: string } }).__CU__;
      return !!d && d.ready && d.id === rid;
    }, r.id);
    await expect(page.locator('#err')).toBeHidden();
    const n = (await dbg(page)).keyframes;
    for (let i = 0; i < n; i++) {
      await page.locator(`.step[data-i="${i}"]`).click();
      await settle(page);
      expect((await dbg(page)).near).toBe(i);
    }
    w.check();
  });
}
