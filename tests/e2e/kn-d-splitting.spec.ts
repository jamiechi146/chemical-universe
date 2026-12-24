// Visualization type "d-splitting": crystal field, other geometries, spin states, angular overlap model.
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

const ITEMS = ['crystal-field', 'crystal-field-shapes', 'spin-states', 'angular-overlap'];
const ready = (page: Page) => page.waitForFunction(() => window.__KN__?.ready === true);
interface Dbg { levels: Record<string, number>; electrons: number; unpaired: number; delta: number; lfse: number; meshes: number; set: string }
const viz = (page: Page) => page.evaluate(() => window.__KN__!.viz()) as unknown as Promise<Dbg>;
const setTo = async (page: Page, p: string, v: string) => {
  const el = page.locator(`.kparams [data-p="${p}"]`);
  if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(v);
  else await el.evaluate((e, x) => { (e as HTMLInputElement).value = x; e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  await page.waitForFunction(([q, x]) => window.__KN__?.ready === true && String(window.__KN__.values[q]) === String(x), [p, v]);
};

for (const id of ITEMS) {
  test(`d-splitting ${id}: every control to both ends`, async ({ page }) => {
    const w = watchErrors(page);
    await page.goto(`./#/inorganic/ligand-field/${id}`);
    await ready(page);
    const seen = new Set<string>([(await page.locator('#kconcl').textContent())!]);
    const look = async () => {
      const text = (await page.locator('#kconcl').textContent())!;
      expect(text).not.toMatch(/NaN|undefined|Infinity|\{\w+\}/);
      seen.add(text);
      const d = await viz(page);
      expect(d.electrons).toBe(Number(await page.evaluate(() => window.__KN__!.values.n)));
      expect(d.meshes).toBeGreaterThan(5);
    };
    for (const p of await page.locator('.kparams [data-p]').evaluateAll((a) => a.map((e) => ({ id: (e as HTMLElement).dataset.p!, sel: e.tagName === 'SELECT', opts: e.tagName === 'SELECT' ? [...(e as HTMLSelectElement).options].map((o) => o.value) : [(e as HTMLInputElement).min, (e as HTMLInputElement).max] })))) {
      for (const v of p.opts.filter((o) => o !== 'custom')) {
        await setTo(page, p.id, v);
        await look();
      }
    }
    expect(seen.size).toBeGreaterThan(5);
    w.check();
  });
}

test('d-splitting: textbook values', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/inorganic/ligand-field/spin-states');
  await ready(page);
  expect((await viz(page)).unpaired).toBe(4);
  await setTo(page, 'D', '30');
  const d = await viz(page);
  expect(d.unpaired).toBe(0);
  expect(d.set).toBe('custom');
  await setTo(page, 'geo', 'tetrahedral');
  expect((await viz(page)).delta).toBeCloseTo((4 / 9) * 30, 6);
  await page.goto('./#/inorganic/ligand-field/angular-overlap');
  await ready(page);
  await setTo(page, 'set', 'cn');
  expect((await viz(page)).delta).toBeCloseTo(26.31, 6);
  w.check();
});
