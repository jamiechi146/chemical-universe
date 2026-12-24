// Knowledge pages of batch KO: fragment orbitals (IN-K22), Lewis acidity of the boron halides (IN-K27), donor–acceptor
// adducts (IN-K29), lanthanide spectra (IN-K68). Every control works at both ends, the conclusion follows, no console
// errors; a few textbook values.
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

type Kn = { ready: boolean; viz: () => Record<string, unknown> };
const ready = (page: Page) => page.waitForFunction(() => (window as unknown as { __KN__?: Kn }).__KN__?.ready === true, undefined, { timeout: 30_000 });
const viz = (page: Page) => page.evaluate(() => (window as unknown as { __KN__: Kn }).__KN__.viz());
async function setTo(page: Page, id: string, value: string | boolean) {
  const el = page.locator(`.kparams [data-p="${id}"]`);
  if (typeof value === 'boolean') await el.setChecked(value);
  else if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(value);
  else await el.evaluate((e, x) => { (e as HTMLInputElement).value = x; e.dispatchEvent(new Event('input', { bubbles: true })); }, value);
  await page.waitForTimeout(160);
  await ready(page);
}
const PAGES: [string, string, string[], string[]][] = [
  ['molecular-orbitals/fragment-orbitals', 'sys', ['lam', 'dE', 'd', 'iso'], ['near']],
  ['acid-base-concepts/lewis-acidity', 'why', ['tilt', 'iso'], ['pi', 'lcp']],
  ['acid-base-concepts/charge-transfer-adducts', 'sys', ['lam', 'd', 'iso'], []],
  ['electronic-spectra/lanthanide-spectra', 'ion', ['w', 'cl', 'T'], ['dd']],
];
for (const [path, sel, sliders, toggles] of PAGES)
  test(`batch KO: ${path}`, async ({ page }) => {
    test.setTimeout(150_000);
    const errors = watchErrors(page);
    await page.goto(`./#/inorganic/${path}`);
    await ready(page);
    const text = page.locator('#kconcl');
    const options = await page.locator(`.kparams [data-p="${sel}"] option`).evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value));
    for (const o of options.reverse()) {
      const before = await text.textContent();
      await setTo(page, sel, o);
      expect(await text.textContent()).not.toBe(before);
    }
    for (const c of sliders) for (const end of ['min', 'max']) await setTo(page, c, (await page.locator(`.kparams [data-p="${c}"]`).getAttribute(end))!);
    for (const c of toggles) for (const on of [true, false]) await setTo(page, c, on);
    expect((await text.textContent())!.length).toBeGreaterThan(40);
    expect(await text.textContent()).not.toMatch(/NaN|undefined|Infinity/);
    errors.check();
  });

test('batch KO: values', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('./#/inorganic/electronic-spectra/lanthanide-spectra');
  await ready(page);
  await setTo(page, 'ion', 'Dy');
  let d = await viz(page);
  expect(d.term).toBe('⁶H₁₅/₂');
  expect(Number(d.mu)).toBeCloseTo(10.646, 2);
  await setTo(page, 'ion', 'Eu');
  d = await viz(page);
  expect(d.mu).toBe(0);
  expect(Number(d.vv)).toBeGreaterThan(3);
  await page.goto('./#/inorganic/molecular-orbitals/fragment-orbitals');
  await ready(page);
  await setTo(page, 'lam', '0');
  d = await viz(page);
  expect(Math.abs(Number(d.E) - Number(d.pt))).toBeLessThan(1e-9);
  await setTo(page, 'sys', 'C2H6');
  expect(Number((await viz(page)).e1)).toBeLessThan(-1);
  await page.goto('./#/inorganic/acid-base-concepts/charge-transfer-adducts');
  await ready(page);
  const far = Number((await viz(page)).local);
  await setTo(page, 'd', '2.4');
  expect(Number((await viz(page)).local)).toBeGreaterThan(far); // blue shift on approach
  await page.goto('./#/inorganic/acid-base-concepts/lewis-acidity');
  await ready(page);
  await setTo(page, 'pi', false);
  expect(Number((await viz(page)).lumo)).toBeCloseTo(-8.3, 6);
});
