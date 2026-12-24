// Visualization types "microstate-table", "correlation-diagram" (Orgel, Tanabe–Sugano) and "uv-vis-spectrum".
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

const viz = <V>(page: Page) => page.evaluate(() => window.__KN__!.viz()) as Promise<V>;
async function open(page: Page, id: string) {
  await page.goto(`./#/inorganic/electronic-spectra/${id}`);
  await page.waitForFunction((q) => window.__KN__?.ready === true && window.__KN__.id === q, id);
}
async function put(page: Page, p: string, v: number | string) {
  await page.locator(`.kparams [data-p="${p}"]`).evaluate((e, x) => {
    (e as HTMLInputElement).value = String(x);
    e.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);
  await page.waitForFunction(([q, x]) => window.__KN__?.ready === true && String(window.__KN__.values[q as string]) === String(x), [p, v] as const);
}
async function tick(page: Page, p: string, on: boolean) {
  await page.locator(`.kparams [data-p="${p}"]`).setChecked(on);
  await page.waitForFunction(([q, x]) => window.__KN__?.ready === true && window.__KN__.values[q as string] === x, [p, on] as const);
}
const text = (page: Page) => page.locator('#kconcl').textContent();

test('microstate-table: terms of p² and d², eigenfunctions in a cell', async ({ page }) => {
  const w = watchErrors(page);
  await open(page, 'term-symbols');
  type V = { total: number; terms: string[]; ground: string; coef: number[] };
  expect(await viz<V>(page)).toMatchObject({ total: 15, terms: ['¹D', '³P', '¹S'], ground: '³P' });
  const before = await text(page);
  await put(page, 'k', 3);
  const c = (await viz<V>(page)).coef;
  expect(c).toHaveLength(3);
  for (const x of c) expect(x * x).toBeCloseTo(1 / 3, 6);
  await put(page, 'cfg', 'd2');
  expect(await viz<V>(page)).toMatchObject({ total: 45, terms: ['¹G', '³F', '¹D', '³P', '¹S'], ground: '³F' });
  for (const v of [-4, 4]) await put(page, 'ML', v);
  expect(await text(page)).not.toBe(before);
  // a term in the side table is a button
  await page.locator('#kside button[data-k="2"]').click();
  await page.waitForFunction(() => window.__KN__?.ready === true && Number(window.__KN__.values.k) === 2);
  w.check();
});

test('correlation-diagram: Orgel and Tanabe–Sugano diagrams', async ({ page }) => {
  const w = watchErrors(page);
  type V = { ground: string; cross: number; allowed: { key: string; E: number }[] };
  await open(page, 'orgel');
  expect((await viz<V>(page)).ground).toBe('3T1#1');
  const before = await text(page);
  await put(page, 'x', -20);
  expect((await viz<V>(page)).ground).toBe('3A2#1');
  await put(page, 'x', 20);
  expect(await text(page)).not.toBe(before);
  await put(page, 'n', 3);
  const v3 = await viz<V>(page);
  expect(v3.ground).toBe('4A2#1');
  expect(v3.allowed[0]).toMatchObject({ key: '4T2#1', E: 20 }); // first band of d³ = Δ
  await open(page, 'tanabe-sugano');
  expect((await viz<V>(page)).ground).toBe('5T2#1');
  for (const x of [0, 40]) await put(page, 'x', x);
  const v6 = await viz<V>(page);
  expect(v6.ground).toBe('1A1#1');
  expect(Math.abs(v6.cross - 20)).toBeLessThan(2);
  for (const r of [3.5, 5.5]) await put(page, 'ratio', r);
  for (const b of [300, 1200]) await put(page, 'B', b);
  await put(page, 'cx', 'v-aqua');
  await expect(page.locator('#kconcl')).toContainText('613');
  // drag on the picture moves the slider
  const box = (await page.locator('#gl canvas').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.5, { steps: 4 });
  await page.mouse.up();
  await page.waitForFunction(() => window.__KN__?.ready === true && Number(window.__KN__.values.x) < 20);
  w.check();
});

test('uv-vis-spectrum: colour, selection rules, charge transfer', async ({ page }) => {
  const w = watchErrors(page);
  type V = { hue: string; bands: number[]; estimate: number };
  await open(page, 'complex-colour');
  expect((await viz<V>(page)).bands[0]).toBeCloseTo(495, 0);
  const before = await text(page);
  await put(page, 'delta', 25000);
  expect((await viz<V>(page)).hue).toMatch(/yellow/i);
  for (const v of [10000, 30000]) await put(page, 'delta', v);
  for (const [p, a, b] of [['A', 0.1, 3], ['w', 1500, 6000]] as const) for (const v of [a, b]) await put(page, p, v);
  await put(page, 'sys', 'ni-ammine');
  await put(page, 'unit', 'cm');
  expect(await text(page)).not.toBe(before);
  await open(page, 'selection-rules');
  expect((await viz<V>(page)).estimate).toBe(16);
  await tick(page, 'vibronic', false);
  expect((await viz<V>(page)).estimate).toBe(0);
  await tick(page, 'centre', false);
  expect((await viz<V>(page)).estimate).toBeGreaterThan(100);
  await tick(page, 'spin', false);
  await tick(page, 'soc', false);
  expect((await viz<V>(page)).estimate).toBe(0);
  await open(page, 'charge-transfer-spectra');
  expect((await viz<V>(page)).hue).toBe('purple');
  await put(page, 'sys', 'cro4');
  expect((await viz<V>(page)).bands[0]).toBeCloseTo(371, 0);
  await tick(page, 'log', false);
  await tick(page, 'dd', false);
  w.check();
});
