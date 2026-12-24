// Mode "symmetry" of the knowledge type "crystal-cell": textbook values from debug().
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

test('crystal symmetry: no fivefold axis, 14 lattices, screw axis and glide plane, 32 point groups', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/inorganic/solids/crystal-symmetry');
  await ready(page);
  expect(await viz(page)).toMatchObject({ view: 'fold', n: 5, allowed: false });
  expect((await viz(page)).l as number).toBeCloseTo(0.382, 3);
  for (const [n, ok] of [['2', true], ['6', true], ['8', false]] as const) {
    await put(page, 'fold', n);
    expect(await viz(page)).toMatchObject({ allowed: ok });
  }
  await put(page, 'view', 'lat');
  for (const [lat, points, group] of [['cF', 4, 'Oh'], ['hR', 3, 'D3d'], ['tC', 2, 'D4h'], ['tA', 2, 'D2h']] as const) {
    await put(page, 'lat', lat);
    expect(await viz(page)).toMatchObject({ points, group });
  }
  await put(page, 'prim', false);
  await put(page, 'view', 'elem');
  await put(page, 'part', '1');
  await put(page, 't', '1');
  expect(await viz(page)).toMatchObject({ group: 'P3₂21', symbol: '3₂', fit: 9, n: 9 });
  const end = await text(page);
  await put(page, 't', '0.5');
  expect((await viz(page)).fit as number).toBeLessThan(9);
  expect(await text(page)).not.toBe(end);
  await put(page, 'ex', 'p-black');
  await put(page, 'part', '2');
  await put(page, 't', '1');
  expect(await viz(page)).toMatchObject({ symbol: 'c', fit: 8, n: 8 });
  await put(page, 'view', 'pg');
  expect(await viz(page)).toMatchObject({ count: 32 });
  await put(page, 'pg', 'Oh');
  expect(await viz(page)).toMatchObject({ order: 48 });
  w.check();
});
