// speciation, energy-cycle and the inorganic modes of pka-ladder: every option, sliders at both ends, textbook values.
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

const ITEMS: [string, Record<string, string>[], number][] = [
  ['coordination/stability-constants', [{}, { axis: 'ratio' }], 12],
  ['coordination/chelate-effect', [{}], 6],
  ['solids/born-haber', [{}], 15],
  ['acid-base-concepts/oxoacid-strength', [{}, { view: 'steps' }, { view: 'hydride' }], 30],
  ['acid-base-concepts/solvent-leveling', [{}, { view: 'hammett' }], 12],
];
const ready = (page: Page) => page.waitForFunction(() => window.__KN__?.ready === true);
/** change one control and wait for the page to take the value over; a slider's limits depend on the other controls,
 *  so the value is the one the slider accepts, and a control that has disappeared is skipped */
async function put(page: Page, id: string, value: string) {
  const el = page.locator(`.kparams [data-p="${id}"]`);
  if (!(await el.count())) return;
  const type = await el.evaluate((e) => (e as HTMLInputElement).type);
  if (type.startsWith('select')) await el.selectOption(value);
  else if (type === 'checkbox') await el.setChecked(value === 'true');
  else value = await el.evaluate((e, v) => { const i = e as HTMLInputElement; i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); return i.value; }, value);
  await page.waitForFunction(([k, v]) => { const x = window.__KN__?.values[k]; return window.__KN__?.ready === true && (typeof x === 'number' ? Math.abs(x - Number(v)) < 1e-9 : String(x) === v); }, [id, value] as const);
}
const viz = (page: Page) => page.evaluate(() => window.__KN__!.viz());

for (const [path, starts, min] of ITEMS) {
  test(`${path}: every control to both ends`, async ({ page }) => {
    test.setTimeout(120_000);
    const w = watchErrors(page);
    const seen = new Set<string>();
    await page.goto(`./#/inorganic/${path}`);
    await ready(page);
    for (const s of starts) {
      for (const [k, v] of Object.entries(s)) await put(page, k, v);
      const list = await page.locator('.kparams [data-p]').evaluateAll((e) => e.map((x) => { const i = x as HTMLInputElement; return { id: i.dataset.p!, vals: x.tagName === 'SELECT' ? [...(x as unknown as HTMLSelectElement).options].map((o) => o.value) : i.type === 'checkbox' ? ['true', 'false'] : [i.max, i.min] }; }));
      for (const c of list.filter((x) => !['view', 'axis'].includes(x.id))) for (const v of c.vals) {
        await put(page, c.id, v);
        const text = (await page.locator('#kconcl').textContent())!;
        expect(text).not.toMatch(/NaN|undefined|Infinity/);
        seen.add(text);
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(min);
    w.check();
  });
}

test('textbook values', async ({ page }) => {
  await page.goto('./#/inorganic/solids/born-haber');
  await ready(page);
  const b = (await viz(page)) as { dH: number[]; residual: number };
  expect(b.dH[4]).toBeCloseTo(-787, 0);
  expect(b.residual).toBeCloseTo(0, 9);
  await page.goto('./#/inorganic/coordination/chelate-effect');
  await page.waitForFunction(() => window.__KN__?.ready === true && window.__KN__.id === 'chelate-effect');
  expect(((await viz(page)) as { closed: { dG: number } }).closed.dG).toBeCloseTo(-60.7, 1);
  await page.goto('./#/inorganic/coordination/stability-constants');
  await page.waitForFunction(() => window.__KN__?.ready === true && window.__KN__.id === 'stability-constants');
  const s = (await viz(page)) as { sum: number; lgBeta: number[] };
  expect(s.sum).toBeCloseTo(1, 9);
  expect(s.lgBeta[6]).toBeCloseTo(8.74, 6);
});
