// IN-K79, K80, K81, K87: metallocenes, carbenes, isolobal fragments, metal–metal bonds (mo-diagram, modes "fragments"
// and "isolobal"): controls to both ends, textbook values from debug().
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

for (const [id, main] of [['organometallic-bonding/metallocenes', 'sys'], ['organometallic-bonding/metal-carbenes', 'sys'], ['organometallic-bonding/isolobal', 'pair'], ['clusters/metal-metal-bonds', 'sys']])
  test(`${id}: every system, every control to both ends`, async ({ page }) => {
    test.setTimeout(240_000);
    const w = watchErrors(page);
    await page.goto(`./#/inorganic/${id}`);
    await ready(page);
    const options = await page.locator(`.kparams [data-p="${main}"] option`).evaluateAll((l) => l.map((e) => (e as HTMLOptionElement).value));
    let last = '';
    for (const o of options) {
      await put(page, main, o);
      expect(await text(page)).not.toBe(last);
      last = await text(page);
      const ids = await page.locator('.kparams input[type="range"][data-p]:not([disabled])').evaluateAll((l) => l.map((e) => [(e as HTMLElement).dataset.p!, (e as HTMLInputElement).min, (e as HTMLInputElement).max, (e as HTMLInputElement).value]));
      for (const [p, lo, hi, start] of ids) {
        for (const x of [lo, hi]) { await put(page, p, x); expect(Number((await viz(page)).tris)).toBeGreaterThan(0); }
        await put(page, p, start);
      }
    }
    w.check();
  });

test('metallocenes: unpaired electrons and frontier orbitals', async ({ page }) => {
  await page.goto('./#/inorganic/organometallic-bonding/metallocenes');
  await ready(page);
  expect(await viz(page)).toMatchObject({ homo: "4a1'", lumo: "4e1''", unpaired: 0 });
  for (const [m, u] of [['V', 3], ['Mn', 5], ['Ni', 2]] as const) { await put(page, 'sys', m); expect((await viz(page)).unpaired).toBe(u); }
});

test('isolobal pairs hold equal numbers of frontier electrons; a level is chosen in the diagram', async ({ page }) => {
  await page.goto('./#/inorganic/organometallic-bonding/isolobal');
  await ready(page);
  for (const n of [1, 2, 3]) { await put(page, 'pair', String(n)); expect(await viz(page)).toMatchObject({ n, nRight: n }); }
  await put(page, 'pair', '2');
  await page.locator('.misvg [data-orb="b1"]').first().focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  await ready(page);
  expect((await viz(page)).orb).toBe('b1');
});

test('the δ bond disappears at a torsion of 45°', async ({ page }) => {
  await page.goto('./#/inorganic/clusters/metal-metal-bonds');
  await ready(page);
  expect(await viz(page)).toMatchObject({ homo: '5b2', lumo: '5b1' });
  expect(await text(page)).toContain('形式键级是 4');
  await put(page, 'mo', '5b1');
  const anti = Number((await viz(page)).E);
  await put(page, 'mo', '5b2');
  expect(anti - Number((await viz(page)).E)).toBeGreaterThan(0.3);
  await put(page, 'twist', '45');
  expect(await text(page)).toContain('δ 0.000');
});
