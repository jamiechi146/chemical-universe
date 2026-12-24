// Coordination compounds (modes coord-* of the knowledge type "molecule-3d"): textbook values from debug().
// (Every control of every item is moved to both ends by the general knowledge test in site.spec.ts.)
import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './util.ts';

type D = Record<string, unknown>;
const ready = (page: Page) => page.waitForFunction(() => (window as unknown as { __KN__?: { ready: boolean } }).__KN__?.ready === true);
const viz = (page: Page) => page.evaluate(() => (window as unknown as { __KN__: { viz(): D } }).__KN__.viz());
async function open(page: Page, id: string) {
  await page.goto(`./#/inorganic/coordination/${id}`);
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
const concl = (page: Page) => page.locator('#kconcl');

test('coordination polyhedra: point groups and least repulsion', async ({ page }) => {
  const w = watchErrors(page);
  await open(page, 'coordination-geometries');
  expect(await viz(page)).toMatchObject({ cn: 6, group: 'Oh', angles: [[12, 90]], order: ['octahedron', 'prism'] });
  await put(page, 'cn', '4');
  expect(await viz(page)).toMatchObject({ shape: 'tetrahedron', group: 'Td', angles: [[6, 109.47]] });
  await put(page, 'shape', 'square');
  await expect(concl(page)).toContainText('d⁸');
  for (const cn of ['2', '3', '5', '7', '8', '9']) {
    await put(page, 'cn', cn);
    expect(await viz(page)).toMatchObject({ cn: Number(cn) });
  }
  w.check();
});

test('isomers: same, enantiomers, diastereomers and constitutional isomers', async ({ page }) => {
  const w = watchErrors(page);
  await open(page, 'coordination-isomers');
  expect(await viz(page)).toMatchObject({ relation: 'same', placements: 15, isomers: 2, enantiomerPairs: 0 });
  await put(page, 'fit', true);
  await put(page, 'fam', 'oct-en2');
  expect(await viz(page)).toMatchObject({ isomers: 3, enantiomerPairs: 1 });
  const seen = new Set<unknown>();
  const n = (await viz(page)).placements as number;
  for (let b = 1; b <= n; b++) {
    await put(page, 'b', String(b));
    seen.add((await viz(page)).relation);
  }
  expect([...seen].sort()).toEqual(['diastereomer', 'enantiomer', 'same']);
  await put(page, 'fam', 'oct-222');
  expect(await viz(page)).toMatchObject({ placements: 90, isomers: 6, enantiomerPairs: 1 });
  for (const f of ['linkage', 'hydrate', 'ionization', 'coordination']) {
    await put(page, 'fam', f);
    expect(await viz(page)).toMatchObject({ relation: f });
  }
  w.check();
});

test('delta and lambda: descriptors, mirror image, achiral trans isomer', async ({ page }) => {
  const w = watchErrors(page);
  await open(page, 'chiral-complexes');
  expect(await viz(page)).toMatchObject({ descriptor: 'DDD', mirrorDescriptor: 'LLL', group: 'D3', chiral: true });
  await put(page, 'hand', '2');
  await expect(concl(page)).toContainText('逆时针');
  await put(page, 'cpx', 'trans-en2');
  expect(await viz(page)).toMatchObject({ descriptor: '', chiral: false });
  await put(page, 'cpx', 'cis-en2');
  expect(await viz(page)).toMatchObject({ descriptor: 'L', group: 'C2', chiral: true });
  await put(page, 'both', true);
  w.check();
});

test('en ring: torsion angle decides the conformation; lel and ob', async ({ page }) => {
  const w = watchErrors(page);
  await open(page, 'chelate-conformation');
  expect(await viz(page)).toMatchObject({ tau: 50, hand: 'D' });
  await put(page, 'tau', '-50');
  expect(await viz(page)).toMatchObject({ tau: -50, hand: 'L' });
  await put(page, 'tau', '0');
  expect(await viz(page)).toMatchObject({ hand: '0' });
  await put(page, 'sys', 'tris');
  expect(await viz(page)).toMatchObject({ hand: 'L', folds: ['lel', 'lel', 'lel'], lel: 'δ' });
  await put(page, 'r3', 'l');
  expect(await viz(page)).toMatchObject({ folds: ['lel', 'lel', 'ob'] });
  await put(page, 'hand', 'D');
  expect(await viz(page)).toMatchObject({ folds: ['ob', 'ob', 'lel'], lel: 'λ' });
  w.check();
});
