// Knowledge type "crystal-cell": textbook values from debug(), every control to both ends, conclusion follows.
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

type D = Record<string, unknown>;
const ready = (page: Page) => page.waitForFunction(() => (window as unknown as { __KN__?: { ready: boolean } }).__KN__?.ready === true);
const viz = (page: Page) => page.evaluate(() => (window as unknown as { __KN__: { viz(): D } }).__KN__.viz());
const text = (page: Page) => page.locator('#kconcl').innerText();
async function open(page: Page, id: string) {
  await page.goto(`./#/inorganic/solids/${id}`);
  await page.waitForFunction((i) => { const k = (window as unknown as { __KN__?: { ready: boolean; id: string } }).__KN__; return k?.ready && k.id === i; }, id);
}
async function put(page: Page, id: string, value: string | boolean) {
  const el = page.locator(`.kparams [data-p="${id}"]`);
  if (typeof value === 'boolean') await el.setChecked(value);
  else if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(value);
  else await el.evaluate((e, v) => { (e as HTMLInputElement).value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, value);
  await page.waitForTimeout(200);
  await ready(page);
}

const ITEMS = ['unit-cells', 'ionic-structures', 'allotropes', 'close-packing', 'radius-ratio', 'complex-structures', 'silicates', 'crystal-defects'];
for (const id of ITEMS)
  test(`crystal-cell ${id}: controls to both ends`, async ({ page }) => {
    const w = watchErrors(page);
    await open(page, id);
    const ids = await page.locator('.kparams [data-p]').evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.p!));
    expect(ids.length).toBeGreaterThan(1);
    const seen = new Set([await text(page)]);
    for (const p of ids) {
      const el = page.locator(`.kparams [data-p="${p}"]`);
      if (!(await el.count())) continue; // a control may disappear with the first select
      const ends = await el.evaluate((e) => (e instanceof HTMLSelectElement ? [...e.options].map((o) => o.value).reverse() : (e as HTMLInputElement).type === 'checkbox' ? [true, false] : [(e as HTMLInputElement).max, (e as HTMLInputElement).min]));
      for (const v of ends) { if (!(await el.count())) break; await put(page, p, v); seen.add(await text(page)); }
    }
    expect(seen.size).toBeGreaterThan(2);
    expect(((await viz(page)).drawn as { balls: number }).balls).toBeGreaterThan(0);
    w.check();
  });

test('crystal-cell: packing, coordination and charge give the textbook values', async ({ page }) => {
  const w = watchErrors(page);
  await open(page, 'unit-cells');
  for (const [s, Z, cn, p] of [['cu', 4, 12, 0.7405], ['fe', 2, 8, 0.6802], ['po', 1, 6, 0.5236], ['diamond', 8, 4, 0.3401]] as const) {
    await put(page, 'struct', s);
    const d = await viz(page);
    expect(d.Z as number).toBeCloseTo(Z, 6);
    expect(d.packing as number).toBeCloseTo(p, 4);
    expect(Object.values(d.cn as Record<string, number>)).toEqual([cn]);
  }
  await open(page, 'ionic-structures');
  await put(page, 'struct', 'fluorite');
  expect(await viz(page)).toMatchObject({ formula: 'CaF₂', cn: { Ca: 8, F: 4 } });
  await open(page, 'radius-ratio');
  expect(await viz(page)).toMatchObject({ predicted: 6, real: 6 });
  await put(page, 'pair', 'KCl');
  expect(await viz(page)).toMatchObject({ predicted: 8, real: 6 });
  await open(page, 'silicates');
  await put(page, 'unit', 'double');
  expect(await viz(page)).toMatchObject({ si: 4, o: 11, q: -6 });
  await open(page, 'crystal-defects');
  await put(page, 'kind', 'fe-vacancy');
  await put(page, 'n', '4');
  expect(await viz(page)).toMatchObject({ charge: 0, fe3: 8, ratio: 0.875 });
  w.check();
});
