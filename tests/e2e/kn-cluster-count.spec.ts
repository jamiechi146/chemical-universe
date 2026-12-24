// Knowledge type "cluster-count": textbook counts and shapes from debug().
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

type D = Record<string, unknown>;
const ready = (page: Page) => page.waitForFunction(() => (window as unknown as { __KN__?: { ready: boolean } }).__KN__?.ready === true);
const viz = (page: Page) => page.evaluate(() => (window as unknown as { __KN__: { viz(): D } }).__KN__.viz());
const text = (page: Page) => page.locator('#kconcl').innerText();
async function put(page: Page, id: string, value: string | boolean) {
  const el = page.locator(`.kparams [data-p="${id}"]`);
  if (typeof value === 'boolean') await el.setChecked(value);
  else if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(value);
  else await el.evaluate((e, v) => { (e as HTMLInputElement).value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, value);
  await page.waitForTimeout(200);
  await ready(page);
}

test('boranes: closo, nido, arachno with seven skeletal pairs; an added pair opens the cage', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/inorganic/clusters/wade-rules');
  await ready(page);
  for (const [sp, cls, edges] of [['b6h6', 'closo', 12], ['b5h9', 'nido', 8], ['b4h10', 'arachno', 5]] as const) {
    await put(page, 'sp', sp);
    expect(await viz(page)).toMatchObject({ pairs: 7, parent: 6, cls, edges, agrees: true, measured: true });
  }
  await put(page, 'sp', 'b6h6');
  const seen = new Set<string>();
  for (const s of ['1', '2', '3', '4']) { await put(page, 'step', s); seen.add(await text(page)); }
  expect(seen.size).toBe(4);
  await put(page, 'de', '1');
  expect(await viz(page)).toMatchObject({ pairs: 8, cls: 'nido', parent: 7, edges: 10 });
  await put(page, 'keep', true);
  expect(await viz(page)).toMatchObject({ pairs: 8, edges: 12 });
  for (const v of ['-1', '2', '0']) await put(page, 'de', v);
  for (const v of ['-2', '1']) await put(page, 'dv', v);
  await put(page, 'lig', false);
  w.check();
});

test('carbonyl clusters: 18-electron rule holds for Os3, fails for Rh6, where the Wade count works', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/inorganic/clusters/carbonyl-clusters');
  await ready(page);
  expect(await viz(page)).toMatchObject({ total: 48, ean: 3, edges: 3 });
  await put(page, 'sp', 'rh6');
  expect(await viz(page)).toMatchObject({ total: 86, ean: 11, edges: 12, pairs: 7, cls: 'closo', agrees: true });
  const ean = await text(page);
  await put(page, 'rule', 'wade');
  expect(await text(page)).not.toBe(ean);
  await put(page, 'sp', 'hfe4');
  expect(await viz(page)).toMatchObject({ cls: 'nido', agrees: false, edges: 5 });
  w.check();
});
