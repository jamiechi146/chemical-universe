// Knowledge pages on the "main-group" mode of mo-diagram: every item opens, every control works at both ends, the
// conclusion follows, no console errors; a few textbook values.
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

const ITEMS = ['homonuclear-mo', 'heteronuclear-mo', 'three-center-bonds', 'hypervalent', 'polyatomic-mo'];
type Kn = { ready: boolean; viz: () => Record<string, unknown> };
const ready = (page: Page) => page.waitForFunction(() => (window as unknown as { __KN__?: Kn }).__KN__?.ready === true, undefined, { timeout: 30_000 });
const viz = (page: Page) => page.evaluate(() => (window as unknown as { __KN__: Kn }).__KN__.viz());
/** sets a control as a user would and waits for the new picture */
async function setTo(page: Page, id: string, value: string | boolean) {
  const el = page.locator(`.kparams [data-p="${id}"]`);
  if (typeof value === 'boolean') await el.setChecked(value);
  else if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(value);
  else await el.evaluate((e, x) => { (e as HTMLInputElement).value = x; e.dispatchEvent(new Event('input', { bubbles: true })); }, value);
  await page.waitForTimeout(160);
  await ready(page);
}

for (const id of ITEMS)
  test(`main-group orbitals: ${id}`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await page.goto(`./#/inorganic/molecular-orbitals/${id}`);
    await ready(page);
    const text = page.locator('#kconcl');
    const mols = await page.locator('.kparams [data-p="mol"] option').evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value));
    for (const m of mols.reverse()) {
      const before = await text.textContent();
      await setTo(page, 'mol', m);
      if (mols.length > 1) expect(await text.textContent()).not.toBe(before);
      expect(Number((await viz(page)).tris)).toBeGreaterThan(100);
    }
    for (const c of ['s', 'dq', 'mix', 'k', 'iso']) {
      const el = page.locator(`.kparams [data-p="${c}"]`);
      if (!(await el.count()) || (await el.isDisabled())) continue;
      for (const end of ['min', 'max']) await setTo(page, c, (await el.getAttribute(end))!);
      expect(Number.isFinite(Number((await viz(page)).E))).toBe(true);
    }
    // a level of the diagram selects the orbital
    await page.locator('.mgsvg [data-mo]').first().focus();
    const mo = await page.locator('.mgsvg [data-mo]').first().getAttribute('data-mo');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(160);
    await ready(page);
    expect((await viz(page)).mo).toBe(mo);
    errors.check();
  });

test('main-group orbitals: textbook values', async ({ page }) => {
  await page.goto('./#/inorganic/molecular-orbitals/homonuclear-mo');
  await ready(page);
  expect(await viz(page)).toMatchObject({ mol: 'N2', order: 3, unpaired: 0 });
  await setTo(page, 'mol', 'O2');
  expect(await viz(page)).toMatchObject({ order: 2, unpaired: 2, mix: 0.5 });
  await setTo(page, 'dq', '-1');
  expect(await viz(page)).toMatchObject({ order: 2.5, unpaired: 1 });
  await page.goto('./#/inorganic/molecular-orbitals/hypervalent');
  await ready(page);
  expect(await viz(page)).toMatchObject({ mol: 'XeF2', order: 0.5 });
  await setTo(page, 'mol', 'SF6');
  expect(Number((await viz(page)).left)).toBeLessThan(1e-9);
  await setTo(page, 'd3', true);
  expect(Number((await viz(page)).left)).toBeGreaterThan(0.01);
});
