// Visualization types "electron-filling" and "atomic-orbital" (radial comparison).
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

const ready = (page: Page) => page.waitForFunction(() => window.__KN__?.ready === true);
async function slide(page: Page, p: string, v: number) {
  await page.locator(`.kparams [data-p="${p}"]`).evaluate((e, x) => {
    (e as HTMLInputElement).value = String(x);
    e.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);
  await page.waitForFunction(([q, x]) => window.__KN__?.ready === true && Number(window.__KN__.values[q as string]) === x, [p, v] as const);
}

test('electron-filling: step by step, exceptions and ions', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/inorganic/atomic-structure/electron-configuration');
  await ready(page);
  type V = { conf: string; unpaired: number; electrons: number };
  const viz = () => page.evaluate(() => window.__KN__!.viz() as unknown as V);
  expect((await viz()).unpaired).toBe(3);
  await page.locator('[data-a="clear"]').click();
  await page.waitForFunction(() => window.__KN__?.ready === true && window.__KN__.values.k === 0);
  await page.locator('[data-a="add"]').click();
  await page.waitForFunction(() => window.__KN__?.ready === true && window.__KN__.values.k === 1);
  expect((await viz()).conf).toBe('1s¹');
  // another element is shown completely filled
  await slide(page, 'Z', 24);
  expect(await viz()).toMatchObject({ conf: '[Ar] 3d⁵ 4s¹', unpaired: 6, electrons: 24 });
  await expect(page.locator('#kconcl')).toContainText('例外');
  await page.locator('[data-p="exc"]').uncheck();
  await page.waitForFunction(() => window.__KN__?.ready === true && window.__KN__.values.exc === false);
  expect((await viz()).conf).toBe('[Ar] 3d⁴ 4s²');
  await page.locator('[data-p="exc"]').check();
  await slide(page, 'Z', 26);
  await slide(page, 'q', 3);
  expect(await viz()).toMatchObject({ conf: '[Ar] 3d⁵', unpaired: 5, electrons: 23 });
  for (const Z of [1, 118]) {
    await slide(page, 'Z', Z);
    await expect(page.locator('#kconcl')).not.toContainText(/NaN|undefined/);
  }
  w.check();
});

test('atomic-orbital: real item in 3D and the radial comparison', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/inorganic/atomic-structure/atomic-orbitals');
  await ready(page);
  const o = await page.evaluate(() => window.__KN__!.viz() as { angularNodes: number; radialNodes: number; label: string });
  expect(o).toMatchObject({ angularNodes: 1, radialNodes: 0, label: '2p_z' });
  await page.goto('./#/inorganic/atomic-structure/radial-penetration');
  await page.waitForFunction(() => window.__KN__?.ready === true && window.__KN__.id === 'radial-penetration');
  type R = { inside: Record<string, number>; gain: Record<string, number>; zs: Record<string, number> };
  const viz = () => page.evaluate(() => window.__KN__!.viz() as unknown as R);
  const a = await viz();
  expect(a.inside['3s']).toBeGreaterThan(a.inside['3p']);
  expect(a.gain['3p']).toBeGreaterThan(a.gain['3d']);
  const before = await page.locator('#kconcl').textContent();
  for (const [p, lo, hi] of [['Z', 11, 18], ['r0', 0.1, 1.5], ['zoom', 0.1, 1]] as const) for (const v of [lo, hi]) await slide(page, p, v);
  expect(await page.locator('#kconcl').textContent()).not.toBe(before);
  await page.locator('[data-p="set"]').selectOption('d');
  await page.locator('[data-p="model"]').selectOption('own');
  await page.waitForFunction(() => window.__KN__?.ready === true && window.__KN__.values.model === 'own');
  await slide(page, 'Z', 28);
  expect((await viz()).zs['3d']).toBeCloseTo(7.55, 6);
  w.check();
});
