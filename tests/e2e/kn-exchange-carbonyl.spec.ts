// Knowledge pages "carbonyl-ir" and "dynamic-nmr": views, controls to both ends, textbook values; no console errors.
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

type Kn = { ready: boolean; viz: () => Record<string, unknown> };
const ready = async (page: Page) => { await page.waitForTimeout(160); await page.waitForFunction(() => (window as unknown as { __KN__?: Kn }).__KN__?.ready === true); };
const viz = (page: Page) => page.evaluate(() => (window as unknown as { __KN__: Kn }).__KN__.viz());
const pick = async (page: Page, id: string, v: string) => { await page.locator(`.kparams [data-p="${id}"]`).selectOption(v); await ready(page); };
/** every slider to both ends; the conclusion must follow */
async function sliders(page: Page) {
  const ids = await page.locator('.kparams input[type="range"]').evaluateAll((e) => e.map((x) => (x as HTMLInputElement).dataset.p!));
  for (const id of ids) {
    const seen = new Set<string | null>();
    for (const end of ['min', 'max'] as const) {
      await page.locator(`.kparams [data-p="${id}"]`).evaluate((e, x) => { (e as HTMLInputElement).value = (e as HTMLInputElement)[x]; e.dispatchEvent(new Event('input', { bubbles: true })); }, end);
      await ready(page);
      seen.add(await page.locator('#kconcl').textContent());
    }
    expect(seen.size, id).toBe(2);
  }
}

test('carbonyl IR', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./#/inorganic/organometallic-bonding/carbonyl-ir');
  await ready(page);
  for (const [g, group, n] of [['oh6', 'Oh', 1], ['trans4', 'D4h', 1], ['cis4', 'C2v', 4], ['fac3', 'C3v', 2], ['mer3', 'C2v', 3], ['tbp5', 'D3h', 2], ['td4', 'Td', 1], ['c4v5', 'C4v', 3]] as const) {
    await pick(page, 'geo', g);
    const d = await viz(page);
    expect([d.group, d.ir]).toEqual([group, n]);
  }
  await sliders(page);
  await pick(page, 'view', 'data');
  for (const c of await page.locator('.kparams [data-p="cmp"] option').evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value))) await pick(page, 'cmp', c);
  await pick(page, 'cmp', 'v');
  expect(Number((await viz(page)).nu)).toBeCloseTo(1859, 3);
  errors.check();
});

test('dynamic NMR', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./#/inorganic/organometallic-bonding/dynamic-nmr');
  await ready(page);
  const d = await viz(page);
  expect(Number(d.kc) / Number(d.dv)).toBeCloseTo(2.2214, 3);
  expect(d.peaks).toBe(2);
  await page.locator('.kparams [data-a="go"]').click();
  await ready(page);
  expect(Math.abs(Number((await viz(page)).T) - Number(d.Tc))).toBeLessThan(1);
  await sliders(page);
  await pick(page, 'view', 'ring');
  await pick(page, 'mech', '13');
  await sliders(page);
  await pick(page, 'view', 'coup');
  await page.locator('.kparams [data-p="Tc"]').evaluate((e) => { (e as HTMLInputElement).value = '400'; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await ready(page);
  expect((await viz(page)).peaks).toBe(2);
  await pick(page, 'way', 'diss');
  expect((await viz(page)).peaks).toBe(1);
  errors.check();
});
