// Knowledge type "character-table" (three modes) and the symmetry mode of "ir-spectrum": textbook values from debug().
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

type D = Record<string, unknown>;
const ready = (page: Page) => page.waitForFunction(() => (window as unknown as { __KN__?: { ready: boolean } }).__KN__?.ready === true);
const viz = (page: Page) => page.evaluate(() => (window as unknown as { __KN__: { viz(): D } }).__KN__.viz());
const text = (page: Page) => page.locator('#kconcl').innerText();
async function open(page: Page, id: string) {
  await page.goto(`./#/inorganic/symmetry/${id}`);
  await ready(page);
}
async function put(page: Page, id: string, value: string) {
  const el = page.locator(`.kparams [data-p="${id}"]`);
  if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(value);
  else
    await el.evaluate((e, v) => {
      (e as HTMLInputElement).value = v;
      e.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
  await page.waitForTimeout(200);
  await ready(page);
}

test('character tables: reduction of the N–H and Xe–F representations', async ({ page }) => {
  const w = watchErrors(page);
  await open(page, 'character-tables');
  expect(await viz(page)).toMatchObject({ group: 'C3v', order: 6, chi: [3, 0, 1], sum: 'A_{1} + E' });
  const first = await text(page);
  await put(page, 'cls', '1');
  await put(page, 'irrep', '1');
  expect(await text(page)).not.toBe(first);
  await put(page, 'mol', 'xef4');
  await put(page, 'basis', 'all');
  expect(await viz(page)).toMatchObject({ group: 'D4h', chi: [15, 1, -1, -3, -1, -3, -1, 5, 3, 1] });
  w.check();
});

test('SALCs: E of ammonia, A2 vanishes', async ({ page }) => {
  const w = watchErrors(page);
  await open(page, 'salc');
  expect(await viz(page)).toMatchObject({ irrep: 'E', count: 2, sum: [2, -1, -1], text: '(1/√6)(2φ_{1} − φ_{2} − φ_{3})' });
  const first = await text(page);
  await put(page, 'step', '1');
  expect(await viz(page)).toMatchObject({ sum: [2, 0, 0] });
  expect(await text(page)).not.toBe(first);
  await put(page, 'irrep', 'A_{2}');
  await put(page, 'step', '4');
  expect(await viz(page)).toMatchObject({ count: 0, sum: [0, 0, 0] });
  w.check();
});

test('direct products: Laporte-forbidden d-d transition, s to p allowed', async ({ page }) => {
  const w = watchErrors(page);
  await open(page, 'direct-product');
  expect(await viz(page)).toMatchObject({ group: 'Oh', n: 0, I: 0, helpers: ['T_{1u}', 'T_{2u}'] });
  const first = await text(page);
  await put(page, 'vib', 'T_{1u}');
  expect((await viz(page)).n as number).toBeGreaterThan(0);
  await put(page, 'vib', 'none');
  await put(page, 'gi', 'A_{1g}');
  await put(page, 'gf', 'T_{1u}');
  expect(await viz(page)).toMatchObject({ n: 1, sum: 'A_{1g} + E_{g} + T_{1g} + T_{2g}' });
  expect(await text(page)).not.toBe(first);
  await put(page, 'op', 'one');
  expect(await viz(page)).toMatchObject({ n: 0 });
  w.check();
});

test('vibrations: activity of water, carbon dioxide and the silent mode of SF6', async ({ page }) => {
  const w = watchErrors(page);
  await open(page, 'vibrational-symmetry');
  expect(await viz(page)).toMatchObject({ mol: 'h2o', species: 'B_{1}', nu: 3756, ir: true, raman: true });
  const first = await text(page);
  await put(page, 'mol', 'co2');
  await put(page, 'mode', '1');
  expect(await viz(page)).toMatchObject({ species: 'Σ_{g}^{+}', ir: false, raman: true });
  expect(await text(page)).not.toBe(first);
  await put(page, 'mol', 'sf6');
  await put(page, 'mode', '6');
  expect(await viz(page)).toMatchObject({ species: 'T_{2u}', ir: false, raman: false, irBands: 2, ramanBands: 3 });
  await put(page, 'phase', '-1');
  await page.locator('.kparams [data-a="play"]').click();
  await ready(page);
  expect((await viz(page)).playing).toBe(true);
  await page.locator('.kparams [data-a="play"]').click();
  await ready(page);
  expect((await viz(page)).playing).toBe(false);
  w.check();
});
