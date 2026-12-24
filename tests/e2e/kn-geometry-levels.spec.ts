// Items of the "correlation-diagram" type with a geometry: every control to both ends, textbook values.
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

const ITEMS = ['molecular-orbitals/walsh', 'molecular-orbitals/second-order-jahn-teller', 'ligand-field/jahn-teller', 'ligand-field/planar-tetrahedral', 'organometallic-bonding/metal-nitrosyls'];
const ready = (page: Page) => page.waitForFunction(() => window.__KN__?.ready === true);
const viz = (page: Page) => page.evaluate(() => window.__KN__!.viz() as { best: number; sel: string; occ: number[] });
async function slide(page: Page, id: string, value: string) {
  await page.locator(`.kparams input[data-p="${id}"]`).evaluate((e, v) => { (e as HTMLInputElement).value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, value);
  await page.waitForTimeout(200);
  await ready(page);
}
async function select(page: Page, id: string, value: string) {
  await page.locator(`.kparams select[data-p="${id}"]`).selectOption(value);
  await page.waitForFunction(([p, v]) => window.__KN__?.ready === true && window.__KN__.values[p] === v, [id, value]);
}
async function high(page: Page, on: boolean) {
  await page.locator('.kparams input[data-p="high"]').setChecked(on);
  await page.waitForFunction((v) => window.__KN__?.ready === true && window.__KN__.values.high === v, on);
}

for (const path of ITEMS) {
  test(`${path}: every control to both ends`, async ({ page }) => {
    const w = watchErrors(page);
    await page.goto(`./#/inorganic/${path}`);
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

test('metal-nitrosyls: {MNO}6 is linear, {MNO}8 is bent', async ({ page }) => {
  await page.goto('./#/inorganic/organometallic-bonding/metal-nitrosyls');
  await ready(page);
  await slide(page, 'e', '6');
  expect((await viz(page)).best).toBe(180);
  await slide(page, 'e', '8');
  const { best } = await viz(page);
  expect(best).toBeGreaterThanOrEqual(119);
  expect(best).toBeLessThanOrEqual(140);
});

test('planar-tetrahedral: low-spin d8 planar, high-spin d8 near the tetrahedron, d10 tetrahedral', async ({ page }) => {
  await page.goto('./#/inorganic/ligand-field/planar-tetrahedral');
  await ready(page);
  await slide(page, 'e', '8');
  await high(page, false);
  expect((await viz(page)).best).toBe(180);
  await high(page, true);
  expect((await viz(page)).best).toBeLessThan(130);
  await slide(page, 'e', '10');
  expect((await viz(page)).best).toBeCloseTo(109.47, 1);
});
