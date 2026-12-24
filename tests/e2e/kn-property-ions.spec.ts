// Visualization type "property-plot", items on ions, bonds and ligands (batch KM): every range with its first and last
// highlight, and a few textbook values.
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

const ITEMS = ['acid-base-concepts/aqua-cation-acidity', 'acid-base-concepts/hsab', 'ligand-field/lfse', 'ligand-field/irving-williams', 'main-group-trends/second-period-anomaly', 'main-group-trends/inert-pair', 'organometallic-bonding/tolman-map'];
const ready = (page: Page) => page.waitForFunction(() => window.__KN__?.ready === true);
const pick = async (page: Page, p: string, v: string) => {
  await page.locator(`.kparams select[data-p="${p}"]`).selectOption(v);
  await page.waitForFunction(([q, x]) => window.__KN__?.ready === true && String(window.__KN__.values[q]) === x, [p, v]);
};

for (const id of ITEMS) {
  test(`property-plot ${id}: every range and axis`, async ({ page }) => {
    const w = watchErrors(page);
    await page.goto(`./#/inorganic/${id}`);
    await ready(page);
    const options = (p: string) => page.locator(`.kparams select[data-p="${p}"] option`).evaluateAll((o) => o.map((e) => (e as HTMLOptionElement).value));
    const seen = new Set<string>();
    for (const s of await options('set')) {
      await pick(page, 'set', s);
      for (const p of ['y', 'x']) for (const v of await options(p)) await pick(page, p, v);
      const keys = await options('key');
      for (const k of [keys[0], keys[keys.length - 1]]) {
        await pick(page, 'key', k);
        const text = (await page.locator('#kconcl').textContent())!;
        expect(text).not.toMatch(/NaN|undefined|Infinity/);
        seen.add(text);
      }
    }
    expect(seen.size).toBeGreaterThan(6);
    w.check();
  });
}

test('property-plot: LFSE of d6 in the weak and the strong field (Miessler, table 10.7)', async ({ page }) => {
  await page.goto('./#/inorganic/ligand-field/lfse');
  await ready(page);
  await pick(page, 'set', 'lfse');
  await pick(page, 'key', 'd6');
  const v = await page.evaluate(() => (window.__KN__!.viz() as { values: Record<string, number> }).values);
  expect(v.hs).toBeCloseTo(-0.4, 9);
  expect(v.ls).toBeCloseTo(-2.4, 9);
});
