// Knowledge page "photoelectron": molecules, bands, light sources and resolution; conclusion follows; no console errors.
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

type Kn = { ready: boolean; viz: () => Record<string, unknown> };
const ready = (page: Page) => page.waitForFunction(() => (window as unknown as { __KN__?: Kn }).__KN__?.ready === true);
const viz = (page: Page) => page.evaluate(() => (window as unknown as { __KN__: Kn }).__KN__.viz());

test('photoelectron spectrum', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./#/inorganic/molecular-orbitals/photoelectron');
  await ready(page);
  const text = page.locator('#kconcl');
  const pick = async (id: string, v: string) => { await page.locator(`.kparams [data-p="${id}"]`).selectOption(v); await page.waitForTimeout(160); await ready(page); };
  // N2, A 2Πu: adiabatic 16.70 eV, strongest line v' = 1
  const n2 = await viz(page);
  expect(Number(n2.ie)).toBeCloseTo(16.7, 1);
  expect(n2.vmax).toBe(1);
  for (const m of ['O2', 'CO', 'H2O', 'N2']) {
    const before = await text.textContent();
    await pick('mol', m);
    expect(await text.textContent()).not.toBe(before);
    const bands = await page.locator('.kparams [data-p="band"] option').evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value));
    for (const b of bands) { await pick('band', b); expect(Number.isFinite(Number((await viz(page)).vertical))).toBe(true); }
  }
  // N2 1σg lies beyond He I
  await pick('band', 'C');
  expect(Number((await viz(page)).peak)).toBe(0);
  await pick('lamp', 'HeII');
  expect(Number((await viz(page)).peak)).toBeGreaterThan(0);
  const f = page.locator('.kparams [data-p="fwhm"]');
  for (const end of ['min', 'max']) {
    const before = await text.textContent();
    await pick('band', 'A');
    await f.evaluate((e, x) => { (e as HTMLInputElement).value = (e as HTMLInputElement)[x as 'min']; e.dispatchEvent(new Event('input', { bubbles: true })); }, end);
    await page.waitForTimeout(160);
    await ready(page);
    expect(await text.textContent()).not.toBe(before);
  }
  await page.locator('.kparams [data-p="zoom"]').setChecked(true);
  await page.waitForTimeout(160);
  await ready(page);
  errors.check();
});
