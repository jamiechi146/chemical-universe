// mo-diagram, "fragments" mode (metal–ligand fragment diagrams): controls to both ends, textbook trends from debug().
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

type D = Record<string, unknown>;
const ready = (page: Page) => page.waitForFunction(() => (window as unknown as { __KN__?: { ready: boolean } }).__KN__?.ready === true);
const viz = (page: Page) => page.evaluate(() => (window as unknown as { __KN__: { viz(): D } }).__KN__.viz());
const text = (page: Page) => page.locator('#kconcl').innerText();
async function put(page: Page, id: string, value: string) {
  const el = page.locator(`.kparams [data-p="${id}"]`);
  if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(value);
  else await el.evaluate((e, v) => { (e as HTMLInputElement).value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, value);
  await page.waitForTimeout(200);
  await ready(page);
}
const moved = async (page: Page) => String((await viz(page)).moved).split(',').map(Number);

const ITEMS = ['ligand-field/pi-effects', 'organometallic-bonding/metal-carbonyls', 'organometallic-bonding/alkene-complexes', 'organometallic-bonding/sigma-complexes', 'organometallic-bonding/polyene-complexes'];
for (const id of ITEMS)
  test(`${id}: every control to both ends`, async ({ page }) => {
    test.setTimeout(180_000);
    const w = watchErrors(page);
    await page.goto(`./#/inorganic/${id}`);
    await ready(page);
    const before = await text(page);
    const ids = await page.locator('.kparams input[type="range"][data-p]').evaluateAll((l) => l.map((e) => [(e as HTMLElement).dataset.p!, (e as HTMLInputElement).min, (e as HTMLInputElement).max, (e as HTMLInputElement).value]));
    for (const [p, lo, hi, start] of ids) {
      for (const x of [lo, hi]) { await put(page, p, x); const v = await viz(page); expect(Number.isFinite(v.E) && Number(v.tris) > 0).toBe(true); }
      await put(page, p, start);
    }
    for (const sel of ['off', 'sys']) for (const o of await page.locator(`.kparams [data-p="${sel}"] option`).evaluateAll((l) => l.map((e) => (e as HTMLOptionElement).value))) { await put(page, sel, o); expect(Number((await viz(page)).tris)).toBeGreaterThan(0); }
    expect(await text(page)).not.toBe(before);
    w.check();
  });

test('spectrochemical series and the sign of the π effect', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/inorganic/ligand-field/pi-effects');
  await ready(page);
  const gap: Record<string, number> = {};
  for (const s of ['Cl', 'F', 'H', 'CO']) { await put(page, 'sys', s); gap[s] = Number((await viz(page)).gap); }
  expect(gap.Cl).toBeLessThan(gap.F);
  expect(gap.F).toBeLessThan(gap.H);
  expect(gap.H).toBeLessThan(gap.CO);
  await put(page, 'off', 'back');
  expect(Number((await viz(page)).gap)).toBeLessThan(gap.CO);
  await put(page, 'sys', 'F');
  await put(page, 'off', 'pidon');
  expect(Number((await viz(page)).gap)).toBeGreaterThan(gap.F);
  w.check();
});

test('back-donation: in-plane alkene on PtL2, side-on H2; a level is chosen in the diagram', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/inorganic/organometallic-bonding/alkene-complexes');
  await ready(page);
  await put(page, 'sys', 'PtP2');
  const inPlane = (await moved(page))[1];
  await put(page, 'rot', '0');
  expect((await moved(page))[1]).toBeLessThan(inPlane / 2);
  await page.locator('.mfsvg [data-mo="R:π*"]').press('Enter');
  await expect.poll(async () => (await viz(page)).mo).toBe('R:π*');
  await ready(page);
  await page.goto('./#/inorganic/organometallic-bonding/sigma-complexes');
  await page.waitForTimeout(300);
  await ready(page);
  const side = (await moved(page))[1];
  await put(page, 'tilt', '90');
  expect((await moved(page))[1]).toBeLessThan(side / 2);
  w.check();
});
