// Visualization type "magnetism": Curie law, spin crossover, exchange-coupled pair.
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

const ITEMS = ['magnetic-moment', 'spin-crossover', 'exchange-coupling'];
const ready = (page: Page) => page.waitForFunction(() => window.__KN__?.ready === true);
interface Dbg { chiT: number; mu: number; gamma: number; tHalf: number; loop: { up: number; down: number }; J: number }
const viz = (page: Page) => page.evaluate(() => window.__KN__!.viz()) as unknown as Promise<Dbg>;
const setTo = async (page: Page, p: string, v: string) => {
  const el = page.locator(`.kparams [data-p="${p}"]`);
  if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(v);
  else await el.evaluate((e, x) => { (e as HTMLInputElement).value = x; e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  await page.waitForFunction(([q, x]) => window.__KN__?.ready === true && String(window.__KN__.values[q]) === String(x), [p, v]);
};

for (const id of ITEMS) {
  test(`magnetism ${id}: every control to both ends`, async ({ page }) => {
    const w = watchErrors(page);
    await page.goto(`./#/inorganic/ligand-field/${id}`);
    await ready(page);
    const seen = new Set<string>([(await page.locator('#kconcl').textContent())!]);
    for (const p of await page.locator('.kparams [data-p]').evaluateAll((a) => a.map((e) => ({ id: (e as HTMLElement).dataset.p!, opts: e.tagName === 'SELECT' ? [...(e as HTMLSelectElement).options].map((o) => o.value) : [(e as HTMLInputElement).min, (e as HTMLInputElement).max] })))) {
      for (const v of p.opts.filter((o) => o !== 'custom')) {
        await setTo(page, p.id, v);
        const text = (await page.locator('#kconcl').textContent())!;
        expect(text).not.toMatch(/NaN|undefined|Infinity|\{\w+\}/);
        expect(await page.locator('#kside').innerHTML()).not.toMatch(/NaN|undefined|Infinity/);
        seen.add(text);
      }
    }
    expect(seen.size).toBeGreaterThan(6);
    w.check();
  });
}

test('magnetism: spin-only moment, hysteresis, Curie limit of the pair', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/inorganic/ligand-field/magnetic-moment');
  await ready(page);
  expect((await viz(page)).mu).toBeCloseTo(5.916, 3);
  await page.goto('./#/inorganic/ligand-field/spin-crossover');
  await ready(page);
  const a = await viz(page);
  expect(a.tHalf).toBeCloseTo(200, 6);
  expect(a.gamma).toBeCloseTo(0.5, 6);
  expect(a.loop.up).toBe(a.loop.down);
  await setTo(page, 'G', '5');
  const b = await viz(page);
  expect(b.loop.up).toBeGreaterThan(b.loop.down + 10);
  await page.goto('./#/inorganic/ligand-field/exchange-coupling');
  await ready(page);
  await setTo(page, 'JF', '0');
  await setTo(page, 'de', '0');
  await setTo(page, 'g', '2');
  expect((await viz(page)).chiT).toBeCloseTo(0.75, 3);
  w.check();
});
