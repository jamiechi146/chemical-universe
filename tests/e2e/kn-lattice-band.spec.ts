// Visualization types "lattice-sum" and "band-structure": every control to both ends, textbook values.
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

const ready = (page: Page) => page.waitForFunction(() => window.__KN__?.ready === true);
const viz = (page: Page) => page.evaluate(() => window.__KN__!.viz() as Record<string, number>);
async function slide(page: Page, id: string, value: string) {
  await page.locator(`.kparams input[data-p="${id}"]`).evaluate((e, v) => { (e as HTMLInputElement).value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, value);
  await page.waitForFunction(([p, v]) => window.__KN__?.ready === true && Number(window.__KN__.values[p]) === Number(v), [id, value]);
}
async function select(page: Page, id: string, value: string) {
  await page.locator(`.kparams select[data-p="${id}"]`).selectOption(value);
  await page.waitForFunction(([p, v]) => window.__KN__?.ready === true && window.__KN__.values[p] === v, [id, value]);
}

for (const id of ['lattice-energy', 'band-structure', 'peierls']) {
  test(`${id}: every control to both ends`, async ({ page }) => {
    const w = watchErrors(page);
    await page.goto(`./#/inorganic/solids/${id}`);
    await ready(page);
    const seen = new Set<string>();
    const note = async () => {
      const t = (await page.locator('#kconcl').textContent())!;
      expect(t).not.toMatch(/NaN|undefined|Infinity/);
      seen.add(t);
    };
    await note();
    const selects = await page.locator('.kparams select').evaluateAll((s) => s.map((e) => ({ id: (e as HTMLElement).dataset.p!, v: [...(e as HTMLSelectElement).options].map((o) => o.value) })));
    for (const s of selects) for (const v of [...s.v.slice(1), s.v[0]]) { await select(page, s.id, v); await note(); }
    const sliders = await page.locator('.kparams input[type="range"]').evaluateAll((s) => s.map((e) => ({ id: (e as HTMLElement).dataset.p!, a: (e as HTMLInputElement).min, b: (e as HTMLInputElement).max })));
    for (const s of sliders) for (const v of [s.a, s.b]) { await slide(page, s.id, v); await note(); }
    expect(seen.size).toBeGreaterThan(5);
    w.check();
  });
}

test('lattice-energy: Madelung constants and the Born–Landé energy of NaCl', async ({ page }) => {
  await page.goto('./#/inorganic/solids/lattice-energy');
  await ready(page);
  await slide(page, 'N', '10');
  for (const [s, m] of [['NaCl', 1.7476], ['CsCl', 1.7627], ['ZnS', 1.6381]] as const) {
    await select(page, 'salt', s);
    const v = await viz(page);
    expect(v.exact).toBeCloseTo(m, 4);
    expect(Math.abs(v.est - m)).toBeLessThan(1e-3);
  }
  await select(page, 'salt', 'NaCl');
  expect(Math.abs((await viz(page)).U + 765)).toBeLessThan(1.5);
});

test('peierls: the button goes to the minimum, the gap is 4δ', async ({ page }) => {
  await page.goto('./#/inorganic/solids/peierls');
  await ready(page);
  await page.locator('.kparams button[data-a="relax"]').click();
  await page.waitForFunction(() => Number(window.__KN__?.values.d) > 0.3 && window.__KN__?.ready === true);
  const v = await viz(page);
  expect(v.d).toBeCloseTo(v.best, 2);
  expect(v.gap).toBeCloseTo(4 * v.d, 6);
});
