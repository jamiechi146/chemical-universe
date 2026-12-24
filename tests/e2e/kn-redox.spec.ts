// Redox knowledge pages: redox-diagram (Latimer/Frost, Pourbaix, Ellingham) and the electron-transfer modes of
// energy-surface. Each control goes to both ends, plus a few textbook values.
import { test, expect, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

const viz = (page: Page) => page.evaluate(() => (window as unknown as { __KN__: { viz(): Record<string, unknown> } }).__KN__.viz());
const ready = (page: Page) => page.waitForFunction(() => (window as unknown as { __KN__?: { ready: boolean } }).__KN__?.ready === true);
async function put(page: Page, id: string, value: string) {
  const el = page.locator(`.kparams [data-p="${id}"]`);
  const before = await page.locator('#kconcl').textContent();
  if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(value);
  else await el.evaluate((e, v) => { (e as HTMLInputElement).value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, value);
  await page.waitForTimeout(200);
  await ready(page);
  return before !== (await page.locator('#kconcl').textContent());
}
for (const id of ['latimer-frost', 'pourbaix', 'ellingham', 'marcus', 'mixed-valence'])
  test(`redox/${id}: every slider to both ends, the conclusion follows`, async ({ page }) => {
    const w = watchErrors(page);
    await page.goto(`./#/inorganic/redox/${id}`);
    await ready(page);
    const ids = await page.locator('.kparams input[type=range]:not([disabled])').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).dataset.p!));
    expect(ids.length).toBeGreaterThan(0);
    let changed = 0;
    for (const p of ids)
      for (const end of ['min', 'max'] as const) {
        const v = await page.locator(`.kparams [data-p="${p}"]`).evaluate((e, k) => (e as HTMLInputElement)[k], end);
        if (await put(page, p, v)) changed++;
        await expect(page.locator('#kconcl')).not.toContainText(/NaN|Infinity|undefined/);
      }
    expect(changed).toBeGreaterThan(1);
    w.check();
  });
test('redox pages give the textbook values', async ({ page }) => {
  await page.goto('./#/inorganic/redox/latimer-frost');
  await ready(page);
  expect((await viz(page)).E as number).toBeCloseTo(0.956, 2);
  await put(page, 'set', 'cu');
  expect((await viz(page)).unstable).toEqual(['cu1']);
  await put(page, 'set', 'cl-base');
  expect((await viz(page)).unstable).toEqual(['clo3', 'clo2', 'clo', 'cl2']);
  await page.goto('./#/inorganic/redox/pourbaix');
  await ready(page);
  await put(page, 'E', '-1');
  expect((await viz(page)).stable).toBe('fe');
  await put(page, 'pH', '0');
  await put(page, 'E', '0.5');
  expect((await viz(page)).stable).toBe('fe2');
  await page.goto('./#/inorganic/redox/marcus');
  await ready(page);
  await put(page, 'dG', '0');
  expect((await viz(page)).barrier as number).toBeCloseTo(0.25, 6);
  await put(page, 'dG', '-2');
  expect((await viz(page)).region).toBe('inverted');
  await page.goto('./#/inorganic/redox/mixed-valence');
  await ready(page);
  expect((await viz(page)).cls).toBe('II');
  await put(page, 'ratio', '1.2');
  const v = await viz(page);
  expect(v.cls).toBe('III');
  expect(v.share as number).toBeCloseTo(0.5, 6);
});
