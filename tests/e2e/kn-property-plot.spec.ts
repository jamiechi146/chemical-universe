// Visualization type "property-plot": periodic trends, Slater charges, lanthanide contraction and relativistic shifts.
import { expect, test } from '@playwright/test';
import { watchErrors } from './util.ts';

const ITEMS = ['periodic-trends', 'effective-charge', 'relativistic-lanthanide'];

for (const id of ITEMS) {
  test(`property-plot ${id}: every range and axis, first and last element`, async ({ page }) => {
    const w = watchErrors(page);
    await page.goto(`./#/inorganic/atomic-structure/${id}`);
    const ready = () => page.waitForFunction(() => window.__KN__?.ready === true);
    await ready();
    const seen = new Set<string>([(await page.locator('#kconcl').textContent())!]);
    const options = (p: string) => page.locator(`.kparams select[data-p="${p}"] option`).evaluateAll((o) => o.map((e) => (e as HTMLOptionElement).value));
    const pick = async (p: string, v: string) => {
      await page.locator(`.kparams select[data-p="${p}"]`).selectOption(v);
      await page.waitForFunction(([q, x]) => window.__KN__?.ready === true && String(window.__KN__.values[q]) === x, [p, v]);
    };
    for (const s of await options('set')) {
      await pick('set', s);
      for (const y of (await page.locator('.kparams select[data-p="y"]').count()) ? await options('y') : ['']) {
        if (y) await pick('y', y);
        const keys = await options('key');
        for (const k of [keys[0], keys[keys.length - 1]]) {
          await pick('key', k);
          const text = (await page.locator('#kconcl').textContent())!;
          expect(text).not.toMatch(/NaN|undefined|Infinity/);
          seen.add(text);
        }
      }
    }
    expect(seen.size).toBeGreaterThan(12);
    w.check();
  });
}

test('property-plot: values, gaps and selection by click', async ({ page }) => {
  const w = watchErrors(page);
  const ready = () => page.waitForFunction(() => window.__KN__?.ready === true);
  const viz = () => page.evaluate(() => window.__KN__!.viz() as { values: Record<string, number>; runs: number[]; points: number; key: string });
  await page.goto('./#/inorganic/atomic-structure/effective-charge');
  await ready();
  expect((await viz()).values.a).toBeCloseTo(4.55, 6);
  await expect(page.locator('#kconcl')).toContainText('S = 5 × 0.35');
  await page.goto('./#/inorganic/atomic-structure/periodic-trends');
  await ready();
  // first ionization energy of O below that of N; the electron affinity curve is broken at Be, N and Ne
  await expect(page.locator('#kconcl')).toContainText('比前一个（N）小');
  await page.locator('.kparams select[data-p="y"]').selectOption('ea');
  await page.waitForFunction(() => window.__KN__?.ready === true && window.__KN__.values.y === 'ea');
  const v = await viz();
  expect(v.runs[0]).toBe(3);
  expect(v.points).toBe(5);
  // the table has a row for every element, the missing values as a dash
  await expect(page.locator('#kside tbody tr')).toHaveCount(8);
  w.check();
});
