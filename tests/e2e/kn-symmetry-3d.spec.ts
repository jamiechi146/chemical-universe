// Knowledge type "symmetry-3d" and the VSEPR / dipole modes of "molecule-3d": textbook values from debug().
// (Every control of every item is moved to both ends by the general knowledge test in site.spec.ts.)
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

type D = Record<string, unknown>;
const ready = (page: Page) => page.waitForFunction(() => (window as unknown as { __KN__?: { ready: boolean } }).__KN__?.ready === true);
const viz = (page: Page) => page.evaluate(() => (window as unknown as { __KN__: { viz(): D } }).__KN__.viz());
async function open(page: Page, path: string) {
  await page.goto(`./#/inorganic/${path}`);
  await ready(page);
}
async function put(page: Page, id: string, value: string | boolean) {
  const el = page.locator(`.kparams [data-p="${id}"]`);
  if (typeof value === 'boolean') await el.setChecked(value);
  else if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(value);
  else
    await el.evaluate((e, v) => {
      (e as HTMLInputElement).value = v;
      e.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
  await page.waitForTimeout(200);
  await ready(page);
}
const text = (page: Page) => page.locator('#kconcl').innerText();

test('VSEPR: measured angles, lone-pair positions, conclusion follows the controls', async ({ page }) => {
  const w = watchErrors(page);
  await open(page, 'molecular-shape/vsepr');
  expect(await viz(page)).toMatchObject({ example: 'nh3', angles: [[3, 106.6]] });
  const first = await text(page);
  await put(page, 'geo', 'ideal');
  expect(((await viz(page)).angles as number[][])[0][1]).toBeCloseTo(109.47, 1);
  expect(await text(page)).not.toBe(first);
  await put(page, 'geo', 'real');
  await put(page, 'x', '4');
  expect(await viz(page)).toMatchObject({ example: 'sf4', lplp90: 0, lpbp90: 2 });
  await expect(page.locator('#kconcl')).toContainText('跷跷板形');
  await put(page, 'site', '1');
  expect(await viz(page)).toMatchObject({ lpbp90: 3 });
  for (const x of ['2', '6']) await put(page, 'x', x);
  expect(await viz(page)).toMatchObject({ example: 'sf6', e: 0 });
  await put(page, 'lone', false);
  w.check();
});

test('bond dipoles: CO2 cancels, SO2 does not, the lone pair turns NF3 round', async ({ page }) => {
  const w = watchErrors(page);
  await open(page, 'molecular-shape/bond-dipoles');
  await put(page, 'mol', 'co2');
  expect(await viz(page)).toMatchObject({ group: 'D∞h', sum: 0, polar: false });
  await put(page, 'mol', 'so2');
  expect((await viz(page)).sum as number).toBeGreaterThan(0.5);
  await put(page, 'mol', 'nf3');
  const before = await text(page);
  const z = (await viz(page)).sumZ as number;
  await put(page, 'lp', '2');
  expect(Math.sign((await viz(page)).sumZ as number)).toBe(-Math.sign(z));
  expect(await text(page)).not.toBe(before);
  for (const id of ['bonds', 'total']) await put(page, id, false);
  await put(page, 'chain', true);
  w.check();
});

test('symmetry operations: C3 of ammonia permutes the hydrogens, half a turn does not fit', async ({ page }) => {
  const w = watchErrors(page);
  await open(page, 'symmetry/symmetry-operations');
  expect(await viz(page)).toMatchObject({ group: 'C3v', order: 6, op: 'C₃' });
  expect(((await viz(page)).perm as number[]).filter((j, i) => i === j)).toEqual([0]);
  await put(page, 't', '0.5');
  await expect(page.locator('#kconcl')).toContainText('不是对称操作');
  await page.locator('.kparams [data-a="play"]').click();
  await page.waitForFunction(() => (window as unknown as { __KN__: { viz(): D } }).__KN__.viz().playing === false);
  expect((await viz(page)).t).toBe(1);
  await put(page, 'mol', 'ch4');
  expect(await viz(page)).toMatchObject({ group: 'Td', order: 24 });
  await put(page, 'all', true);
  await put(page, 'num', false);
  w.check();
});

test('point groups: the flow chart ends at the right group', async ({ page }) => {
  const w = watchErrors(page);
  await open(page, 'symmetry/point-groups');
  for (const [mol, group] of [['nh3', 'C3v'], ['bf3', 'D3h'], ['allene', 'D2d'], ['tfcot', 'S4'], ['sf6', 'Oh'], ['co2', 'D∞h']]) {
    await put(page, 'mol', mol);
    await put(page, 'step', '1');
    const first = await text(page);
    await put(page, 'step', '9');
    expect(await viz(page)).toMatchObject({ result: group });
    expect(await text(page)).not.toBe(first);
  }
  await page.locator('.kparams [data-a="next"]').click();
  await ready(page);
  expect((await viz(page)).step).toBe(1);
  w.check();
});
