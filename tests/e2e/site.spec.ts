import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CATS, SHOTS, implemented, implementedKnowledge, openReaction, watchErrors } from './util.ts';
import { CATALOG } from '../../src/data/organic/catalog.generated.ts';
import { CATALOG as KCATALOG, MODULES as KMODULES } from '../../src/data/organic/knowledge-catalog.generated.ts';

const LEVELS = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'];

const SUBJECT_IDS = ['organic', 'inorganic', 'physical', 'analytical', 'polymer', 'biochemistry', 'medicinal', 'materials'];

test('home page: title, chemistry-library entry, search, language switch and footer', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./');
  await expect(page.locator('.start h1')).toHaveText('CHEMICAL UNIVERSE');
  await expect(page.locator('.start .gsearch input')).toBeVisible();
  await expect(page.locator('.start .lsel select')).toBeVisible();
  await expect(page.locator('.sitefoot a[href="#/about"]')).toBeVisible();
  await page.screenshot({ path: join(SHOTS, 'home.png') });
  await page.locator('a.entry[href="#/library"]').click();
  await expect(page).toHaveURL(/#\/library$/);
  await expect(page.locator('.modiag .mo')).toHaveCount(8);
  w.check();
});

test('chemistry library: N2 MO diagram, 8 subject levels with the same style, all linked', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/library');
  await expect(page.locator('.modiag .mo')).toHaveCount(8);
  await expect(page.locator('.lnote')).toContainText('不代表学科的重要程度');
  await expect(page.locator('.modiag')).toContainText('定性示意');
  // every level is a link to its subject, with the same element and hit width
  const links = page.locator('.modiag a.mo');
  await expect(links).toHaveCount(8);
  const hrefs = await links.evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  expect([...hrefs].sort()).toEqual(SUBJECT_IDS.map((id) => `#/${id}`).sort());
  const widths = await page.locator('.modiag .mo rect.hit').evaluateAll((els) => els.map((e) => e.getAttribute('width')));
  expect(new Set(widths).size).toBe(1);
  await expect(page.locator('.modiag .mo[data-s="L4"]')).toHaveAttribute('href', '#/organic');
  await expect(page.locator('.modiag .mo[data-s="L4"]')).not.toContainText('建设中');
  await expect(page.locator('.modiag .mo[data-s="L1"]')).toContainText('建设中');
  // no electrons are drawn
  await expect(page.locator('.modiag .electron, .modiag .e-')).toHaveCount(0);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: join(SHOTS, 'library.png') });
  // the level floats gently, so it is never "stable" for Playwright's actionability check
  await page.locator('.modiag .mo[data-s="L4"]').click({ force: true });
  await expect(page).toHaveURL(/#\/organic$/);
  await expect(page.locator('#part-reactions .mod')).toHaveCount(10);
  w.check();
});

test('chemistry library is static with reduced motion; levels are ordered and degenerate pairs level', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1000, height: 760 }, locale: 'zh-CN' });
  const page = await ctx.newPage();
  const w = watchErrors(page);
  await page.goto('./#/library');
  await expect(page.locator('.modiag .mo')).toHaveCount(8);
  await expect(page.locator('.modiag animate, .modiag animateTransform')).toHaveCount(0);
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
  expect(running).toBe(0);
  // nothing moves: the on-screen positions of every level and label stay the same over time
  const boxes = () => page.locator('.modiag .mo line.lvl, .modiag .mo .lz').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10).join(','); }));
  await page.waitForTimeout(300);
  const a = await boxes();
  await page.waitForTimeout(1000);
  expect(await boxes()).toEqual(a);
  // level heights from the drawn lines (SVG y grows downwards; L1 = σ2s is the lowest)
  const y: Record<string, number> = {};
  for (const k of LEVELS) y[k] = Number(await page.locator(`.modiag .mo[data-s="${k}"] line.lvl`).getAttribute('y1'));
  expect(y.L1).toBeGreaterThan(y.L2);
  expect(y.L2).toBeGreaterThan(y.L3);
  expect(y.L3).toBe(y.L4); // π2p pair
  expect(y.L4).toBeGreaterThan(y.L5); // π2p below σ2p in N2 (s–p mixing)
  expect(y.L5).toBeGreaterThan(y.L6);
  expect(y.L6).toBe(y.L7); // π*2p pair
  expect(y.L7).toBeGreaterThan(y.L8);
  const syms = await page.locator('.modiag .mo').evaluateAll((els) => els.map((e) => (e as SVGElement).dataset.sym));
  expect(syms).toEqual(['σ2s', 'σ*2s', 'π2p', 'π2p', 'σ2p', 'π*2p', 'π*2p', 'σ*2p']);
  w.check();
  await ctx.close();
});

test('all eight subjects are registered; empty parts show under construction', async ({ page }) => {
  const w = watchErrors(page);
  for (const id of SUBJECT_IDS) {
    await page.goto(`./#/${id}`);
    await expect(page.locator('[data-part]')).toHaveCount(2);
    await expect(page.locator('#part-reactions .parth')).toContainText('反应');
    await expect(page.locator('#part-knowledge .parth')).toContainText('知识');
    if (!CATS.some((c) => c.subject === id)) {
      await expect(page.locator('#part-reactions .building')).toContainText('建设中');
      await expect(page.locator('#part-knowledge .building')).toContainText('建设中');
    }
  }
  // subjects with a catalogue: every module is in the directory and shows its own items; only implemented ones are links
  const done = new Set([...implemented(), ...implementedKnowledge()].map((k) => `#/${k.subject}/${k.module}/${k.id}`));
  for (const c of CATS) {
    await page.goto(`./#/${c.subject}`);
    for (const part of ['reactions', 'knowledge'] as const) {
      await expect(page.locator(`#part-${part} .mod`)).toHaveCount(c[part].modules.length);
      await expect(page.locator(`#part-${part} .parth small`)).toHaveText(c[part].entries.length ? String(c[part].entries.length) : '');
      for (const m of c[part].modules) {
        const own = c[part].entries.filter((e) => e.module === m.id);
        const links = own.map((e) => `#/${c.subject}/${m.id}/${e.id}`).filter((h) => done.has(h));
        await page.locator(`#m-${m.id}`).click();
        await expect(page).toHaveURL(new RegExp(`#/${c.subject}\\?m=${m.id}$`));
        await expect(page.locator('#onav [aria-current]')).toHaveAttribute('data-module', m.id);
        await expect(page.locator('.cards li')).toHaveCount(own.length);
        expect(await page.locator('.cards a').evaluateAll((els) => els.map((e) => e.getAttribute('href')))).toEqual(links);
      }
    }
  }
  await page.goto('./#/physical');
  await page.screenshot({ path: join(SHOTS, 'overview-empty.png') });
  w.check();
});

test('about page and reserved section routes', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/about');
  await expect(page.locator('.about h1')).toContainText('CHEMICAL UNIVERSE');
  for (const id of ['purpose', 'license', 'ai', 'privacy', 'report']) await expect(page.locator(`#about-${id}`)).toBeVisible();
  await expect(page.locator('#about-license')).toContainText('MIT');
  await expect(page.locator('#about-license')).toContainText('CC BY 4.0');
  // open data: both packages and every separate file can be downloaded and read
  await page.locator('#about-data .dall > summary').click();
  await expect(page.locator('#about-data tbody tr')).toHaveCount(23);
  await page.screenshot({ path: join(SHOTS, 'about.png'), fullPage: true });
  for (const a of await page.locator('#about-data a.btn').all()) {
    const [dl] = await Promise.all([page.waitForEvent('download'), a.click()]);
    expect(dl.suggestedFilename()).toMatch(/^chemical-universe-.*\.zip$/);
    const zip = readFileSync((await dl.path())!);
    expect(zip.subarray(0, 4).toString('latin1')).toBe('PK\u0003\u0004');
    expect(zip.length).toBeGreaterThan(5000);
  }
  const files = await page.locator('#about-data tbody a').evaluateAll((els) => els.map((e) => (e as HTMLAnchorElement).href));
  expect(files).toHaveLength(46);
  for (const f of files) {
    const text = await page.evaluate(async (u) => { const r = await fetch(u); return r.ok ? r.text() : ''; }, f);
    if (f.endsWith('.json')) expect((JSON.parse(text) as { rows: unknown[] }).rows.length).toBeGreaterThan(10);
    else expect(text.split('\r\n').length).toBeGreaterThan(10);
  }
  for (const r of ['books', 'practice', 'synthesis', 'compute']) {
    await page.goto(`./#/${r}`);
    await expect(page.locator('.notyet')).toContainText('建设中');
  }
  w.check();
});

test('language: follows the browser on first visit, switches from the dropdown, title stays English', async ({ browser }) => {
  const ctx = await browser.newContext({ locale: 'fi-FI', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const w = watchErrors(page);
  await page.goto('./#/library');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fi');
  const sel = page.locator('.lsel select');
  await expect(sel).toHaveValue('fi');
  const organic = page.locator('.modiag .mo[data-s="L4"]');
  await expect(organic).toContainText('Orgaaninen kemia');
  await expect(organic).toContainText('Organic');
  await sel.selectOption('ja');
  await expect(organic).toContainText('有機化学');
  await expect(page.locator('.topbar .brand')).toHaveText('CHEMICAL UNIVERSE');
  await sel.selectOption('en');
  await expect(organic.locator('.lz')).toContainText('Organic');
  await expect(page.locator('.modiag .le')).toHaveCount(0);
  await page.goto('./');
  await expect(page.locator('.start h1')).toHaveText('CHEMICAL UNIVERSE');
  await expect(page.locator('a.entry[href="#/library"]')).toContainText('Chemistry library');
  await expect(page.locator('a.entry[href="#/data"]')).toContainText('Data tables');
  // the choice is remembered and applies to the inner pages
  await page.goto('./#/organic');
  await expect(page.locator('.topbar .lsel select')).toHaveValue('en');
  await expect(page.locator('.ovmain h1')).toHaveText('Substitution reactions');
  await expect(page.locator('.ovmain .lead')).toHaveText('Reactions · 25 items');
  await page.locator('.topbar .lsel select').selectOption('zh');
  await expect(page.locator('.ovmain .lead')).toHaveText('反应 · 25 个条目');
  await page.screenshot({ path: join(SHOTS, 'lang-zh-overview.png') });
  w.check();
  await ctx.close();
  // an unsupported browser language falls back to English
  const ctx2 = await browser.newContext({ locale: 'de-DE' });
  const p2 = await ctx2.newPage();
  await p2.goto('./');
  await expect(p2.locator('.lsel select')).toHaveValue('en');
  await ctx2.close();
});

test('overview: directory on the left, one module on the right, search, recently viewed', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/organic');
  await expect(page.locator('#part-reactions .mod')).toHaveCount(10);
  await expect(page.locator('.mod[data-module="substitution"] small')).toHaveText('25');
  await expect(page.locator('.mod[data-module="pericyclic"] small')).toHaveText('14');
  // no completion labels or progress bars
  await expect(page.locator('body')).not.toContainText('已完成');
  await expect(page.locator('.bar, .totals')).toHaveCount(0);
  // the first module is shown, and only its items
  await expect(page.locator('.ovmain h1')).toHaveText('取代反应');
  await expect(page.locator('.cards li')).toHaveCount(25);
  await expect(page.locator('.recent')).toHaveCount(0);
  // the directory stays in place while another module is opened
  const at = () => page.locator('#onav .mod').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  const before = await at();
  await page.locator('#m-addition').click();
  await expect(page.locator('.ovmain h1')).toHaveText('加成反应');
  expect(await at()).toEqual(before);
  await page.goBack();
  await expect(page.locator('.ovmain h1')).toHaveText('取代反应');
  await page.screenshot({ path: join(SHOTS, 'overview.png') });
  // "/" focuses the search field; it covers reactions and knowledge and marks the matches
  await page.keyboard.press('/');
  await expect(page.locator('#ofind')).toBeFocused();
  await expect(page.locator('#ofind')).toHaveValue('');
  await page.keyboard.type('周环');
  await expect(page.locator('.ohit h2 mark').first()).toHaveText('周环');
  // a module name lists the whole module
  await expect(page.locator('.cards a[href^="#/organic/pericyclic/"]')).toHaveCount(14);
  await page.locator('#ofind').fill('diels-alder');
  await expect(page.locator('.cards a mark').first()).toHaveText('Diels–Alder');
  await expect(page.locator('#onav .mod.zero').first()).toBeVisible();
  await page.screenshot({ path: join(SHOTS, 'overview-search.png') });
  // Enter opens the first result, "back" returns to the results
  const first = await page.locator('.cards a').first().getAttribute('href');
  await page.locator('#ofind').press('Enter');
  await expect(page).toHaveURL(new RegExp(`${first}$`));
  await page.waitForFunction(() => (window as unknown as { __CU__?: { ready: boolean } }).__CU__?.ready === true);
  await page.goBack();
  await expect(page.locator('#ofind')).toHaveValue('diels-alder');
  await expect(page.locator('.cards a').first()).toHaveAttribute('href', first!);
  await page.locator('#ofind').fill('zzzz');
  await expect(page.locator('.cards li')).toHaveCount(0);
  await expect(page.locator('.ovmain .lead')).toContainText('没有找到');
  // choosing a module ends the search
  await page.locator('#m-radical').click();
  await expect(page.locator('#ofind')).toHaveValue('');
  await expect(page.locator('#onav [aria-current]')).toHaveAttribute('data-module', 'radical');
  // the opened reaction is under "recently viewed" and can be cleared
  await expect(page.locator('.recent a')).toHaveCount(1);
  await expect(page.locator('.recent a')).toHaveAttribute('href', first!);
  await page.locator('#rclear').click();
  await expect(page.locator('.recent')).toHaveCount(0);
  // a module link (?m=) opens that module
  await page.goto('./#/library');
  await page.goto('./#/organic?m=pericyclic');
  await expect(page.locator('#onav [aria-current]')).toHaveAttribute('data-module', 'pericyclic');
  await expect(page.locator('.cards li')).toHaveCount(14);
  w.check();
});

test('item pages: directory of the whole subject, previous and next item, five recent items', async ({ page }) => {
  const w = watchErrors(page);
  const ready = (id: string) =>
    page.waitForFunction((x) => {
      const g = window as unknown as { __CU__?: { ready: boolean; id: string }; __KN__?: { ready: boolean; id: string } };
      const d = location.hash.split('/')[2] && document.querySelector('.viewer.knowledge') ? g.__KN__ : g.__CU__;
      return !!d && d.ready && d.id === x;
    }, id);
  await openReaction(page, 'substitution', 'sn2');
  const list = page.locator('#list');
  // both parts and all modules are listed, only the current module is unfolded
  await expect(list.locator('.tpart')).toHaveCount(2);
  await expect(list.locator('.tmod')).toHaveCount(10 + KMODULES.length);
  await expect(list.locator('.tmod[open]')).toHaveCount(1);
  await expect(list.locator('.tmod[open] summary.here')).toContainText('取代反应');
  await expect(list.locator('[aria-current="page"]')).toHaveAttribute('href', '#/organic/substitution/sn2');
  await page.screenshot({ path: join(SHOTS, 'item-directory.png') });
  // unfolding a module is one click (or the space bar, which must not start the animation) and opens nothing else
  const playing = () => page.evaluate(() => (window as unknown as { __CU__: { playing: boolean } }).__CU__.playing);
  await page.evaluate(() => { const b = document.querySelector<HTMLElement>('#bPlay')!; if ((window as unknown as { __CU__: { playing: boolean } }).__CU__.playing) b.click(); });
  expect(await playing()).toBe(false);
  await list.locator('.tmod[data-module="radical"] summary').focus();
  await page.keyboard.press(' ');
  await expect(list.locator('.tmod[open]')).toHaveCount(2);
  expect(await playing()).toBe(false);
  await expect(page).toHaveURL(/#\/organic\/substitution\/sn2$/);
  // next and previous follow the catalogue
  const order = CATALOG.filter((e) => e.module === 'substitution').map((e) => e.id);
  const i = order.indexOf('sn2');
  await page.locator('.near a[rel="next"]').click();
  await ready(order[i + 1]);
  await expect(list.locator('[aria-current="page"]')).toHaveAttribute('href', `#/organic/substitution/${order[i + 1]}`);
  await page.locator('.near a[rel="prev"]').click();
  await ready('sn2');
  // search across reactions and knowledge; opening a result ends the search and shows where the item belongs
  await page.locator('#q').fill('轨道');
  await expect(list.locator('.tpart[data-part="knowledge"] a.item mark').first()).toBeVisible();
  const k = await list.locator('.tpart[data-part="knowledge"] a.item').first().getAttribute('href');
  await list.locator('.tpart[data-part="knowledge"] a.item').first().click();
  await ready(k!.split('/')[3]);
  await expect(page.locator('#q')).toHaveValue('');
  await expect(list.locator('[aria-current="page"]')).toHaveAttribute('href', k!);
  await expect(list.locator('[aria-current="page"]')).toBeInViewport({ ratio: 0.99 });
  // level buttons narrow the directory but keep the open item
  await page.locator('.tree .lvchips [data-l="high-school"]').click();
  await expect(list.locator('[aria-current="page"]')).toHaveCount(1);
  await page.locator('.tree .lvchips [data-l="all"]').click();
  // the open item is completely in view when a page is opened directly, also far down in a long directory
  for (const [m, id] of [['ligand-field', 'crystal-field'], ['ligand-field', 'exchange-coupling']]) {
    await page.goto('./#/inorganic');
    await page.goto(`./#/inorganic/${m}/${id}`);
    await ready(id);
    await expect(list.locator('[aria-current="page"]')).toHaveAttribute('href', `#/inorganic/${m}/${id}`);
    await expect(list.locator('[aria-current="page"]')).toBeInViewport({ ratio: 0.99 });
  }
  // five items at most, the last one first
  for (const id of order.slice(0, 5)) await openReaction(page, 'substitution', id);
  await page.goto('./#/organic');
  expect(await page.locator('.recent a').evaluateAll((els) => els.map((e) => e.getAttribute('href')!.split('/')[3]))).toEqual(order.slice(0, 5).reverse());
  w.check();
});

test('phone width: the directory folds into one button on the overview and on item pages', async ({ browser }) => {
  for (const locale of ['zh-CN', 'en-US', 'ja-JP', 'fi-FI']) {
    const ctx = await browser.newContext({ locale, viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const w = watchErrors(page);
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), locale).toBeLessThanOrEqual(0);
    await page.goto('./#/organic');
    await expect(page.locator('.cards li')).toHaveCount(25);
    await expect(page.locator('#onav')).toBeHidden();
    await fits();
    await page.screenshot({ path: join(SHOTS, `overview-390-${locale.slice(0, 2)}.png`) });
    await page.locator('.ovside .tmenu').click();
    await page.locator('#m-pericyclic').click();
    await expect(page.locator('#onav')).toBeHidden();
    await expect(page.locator('.cards li')).toHaveCount(14);
    await openReaction(page, 'substitution', 'sn2');
    await expect(page.locator('#list')).toBeHidden();
    await fits();
    await page.locator('.tree .tmenu').click();
    await expect(page.locator('#list [aria-current="page"]')).toBeInViewport({ ratio: 0.99 });
    if (locale === 'zh-CN') await page.screenshot({ path: join(SHOTS, 'item-directory-390.png') });
    await page.locator('#q').fill('E2');
    await expect(page.locator('#list a.item').first()).toBeVisible();
    await fits();
    w.check();
    await ctx.close();
  }
});

test('global search finds reactions by Chinese, English and named-reaction names', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/organic');
  const box = page.locator('.topbar .gsearch input');
  await box.fill('双分子亲核');
  await expect(page.locator('.gsearch .hit').first()).toContainText('SN2');
  await box.fill('diels alder');
  await expect(page.locator('.gsearch .hit').first()).toContainText('Diels');
  await box.fill('Nitration');
  await expect(page.locator('.gsearch .hit').first()).toContainText('硝化');
  await box.fill('suzuki');
  await expect(page.locator('.gsearch .hit').first()).toContainText('Suzuki');
  await page.screenshot({ path: join(SHOTS, 'search.png') });
  await box.press('Enter');
  await expect(page).toHaveURL(/#\/organic\/organometallic\/suzuki$/);
  await page.waitForFunction(() => (window as unknown as { __CU__?: { ready: boolean } }).__CU__?.ready === true);
  w.check();
});

test('reaction page side panels collapse and resize; the stage adapts', async ({ page }) => {
  const w = watchErrors(page);
  await openReaction(page, 'organometallic', 'suzuki');
  const width = (sel: string) => page.locator(sel).evaluate((el) => el.getBoundingClientRect().width);
  const stage0 = await width('#stage');
  await page.locator('#foldL').click();
  await page.locator('#foldR').click();
  await expect(page.locator('#left')).toHaveClass(/collapsed/);
  await expect(page.locator('#right')).toHaveClass(/collapsed/);
  expect(await width('#left')).toBeLessThan(50);
  expect(await width('#right')).toBeLessThan(50);
  expect(await width('#stage')).toBeGreaterThan(stage0 + 500);
  await page.screenshot({ path: join(SHOTS, 'layout-collapsed.png') });
  await page.locator('#foldL').click();
  await page.locator('#foldR').click();
  // drag both gutters: the side panels widen, the stage gives way
  for (const [gut, dx] of [['#gutL', 120], ['#gutR', -120]] as const) {
    const b = (await page.locator(gut).boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 + dx, b.y + b.height / 2, { steps: 5 });
    await page.mouse.up();
  }
  expect(Math.round(await width('#left'))).toBe(252 + 120);
  expect(Math.round(await width('#right'))).toBe(372 + 120);
  expect(Math.round(await width('#stage'))).toBe(Math.round(stage0) - 240);
  // the layout is remembered, and double-clicking a gutter restores the default
  await page.reload();
  await page.waitForFunction(() => (window as unknown as { __CU__?: { ready: boolean } }).__CU__?.ready === true);
  expect(Math.round(await width('#left'))).toBe(372);
  await page.locator('#gutL').dblclick();
  await page.locator('#gutR').dblclick();
  expect(Math.round(await width('#left'))).toBe(252);
  expect(Math.round(await width('#right'))).toBe(372);
  w.check();
});

test('unknown routes and unimplemented reactions are handled', async ({ page }) => {
  const w = watchErrors(page);
  const done = new Set(implemented().map((r) => `${r.module}/${r.id}`));
  // once the whole catalog is implemented there is no "not yet implemented" page left to visit
  const todo = CATALOG.find((e) => !done.has(`${e.module}/${e.id}`));
  if (todo) {
    await page.goto(`./#/organic/${todo.module}/${todo.id}`);
    await expect(page.locator('#errmsg')).toContainText('尚未实现');
  }
  await page.goto('./#/nothing/here');
  await expect(page.locator('.notyet')).toContainText('页面不存在');
  w.check();
});

test('translated reaction texts: substitution module in English has no Chinese left', async ({ browser }) => {
  const ctx = await browser.newContext({ locale: 'en-US', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const w = watchErrors(page);
  for (const id of ['sn2', 'sn1', 'benzyne']) {
    await openReaction(page, 'substitution', id);
    await expect(page.locator('#ovTrans')).toHaveText(/Translated from the Chinese original/);
    const text = await page.locator('#right').innerText();
    expect(text).not.toMatch(/[一-鿿]/);
  }
  await page.screenshot({ path: join(SHOTS, 'lang-en-sn1.png') });
  w.check();
  await ctx.close();
});

test('review status, error reports, errata and keyboard access to the 3D view', async ({ page }) => {
  const w = watchErrors(page);
  // overview: every item has a review status and the list can be filtered by it
  await page.goto('./#/organic');
  const total = async () => (await page.locator('#onav .parth small').allTextContents()).reduce((n, x) => n + Number(x), 0);
  await expect(page.locator('.cards li[data-review]')).toHaveCount(25);
  await page.locator('#rfilter').selectOption('questioned');
  await expect(page.locator('#onone')).toBeVisible();
  expect(await total()).toBe(0);
  await page.locator('#rfilter').selectOption('all');
  expect(await total()).toBe(CATALOG.length + KCATALOG.length);
  // level buttons: only levels that occur in the subject
  const hs = CATALOG.filter((e) => e.level === 'high-school').length + KCATALOG.filter((e) => e.level === 'high-school').length;
  await page.locator('#lchips [data-l="high-school"]').click();
  expect(await total()).toBe(hs);
  await expect(page.locator('.cards li:not([data-level="high-school"])')).toHaveCount(0);
  await expect(page.locator('#lchips [data-l="doctoral"]')).toHaveCount([...CATALOG, ...KCATALOG].some((e) => e.level === 'doctoral') ? 1 : 0);
  await page.locator('#lchips [data-l="all"]').click();
  expect(await total()).toBe(CATALOG.length + KCATALOG.length);
  // item page: review badge, report link with the page location, about link; no AI notice in the footer
  await openReaction(page, 'substitution', 'sn2');
  await expect(page.locator('#ovTitle .rev')).toHaveText('未审核');
  // sources section: entries from src/data/organic/reaction-sources.ts, or "source to be added"
  await expect(page.locator('#srcSec h3')).toHaveText('出处');
  // every reaction names its textbooks: chapter and section, or the entry of a book without chapters
  await expect(page.locator('#sources li')).not.toHaveCount(0);
  await expect(page.locator('#sources')).toContainText('Clayden');
  await expect(page.locator('#sources .tbd')).toHaveCount(0);
  await expect(page.locator('#sources')).not.toContainText('undefined');
  const report = page.locator('#bReport');
  await report.focus();
  const href = await report.getAttribute('href');
  expect(href).toContain('github.com/jamiechi146/chemical-universe/issues/new?template=chemistry-error.yml');
  expect(decodeURIComponent(href!)).toContain('#/organic/substitution/sn2');
  await expect(page.locator('#ctrl a[href="#/about"]')).toBeVisible();
  await expect(page.locator('body')).not.toContainText('辅助生成，可能有错误');
  // the 3D view is focusable, labelled, and its arrow keys rotate the view instead of changing the keyframe
  const canvas = page.locator('#gl canvas');
  await expect(canvas).toHaveAttribute('tabindex', '0');
  await expect(canvas).toHaveAttribute('aria-label', /方向键旋转/);
  await page.locator('#bPlay').click();
  const near = await page.locator('#tlab').textContent();
  await canvas.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('+');
  await page.keyboard.press('0');
  await expect(page.locator('#tlab')).toHaveText(near!);
  // errata page, reachable from the about page
  await page.goto('./#/about');
  await expect(page.locator('#about-report a[href="#/errata"]')).toBeVisible();
  await expect(page.locator('#about-report a[href$="/issues/new/choose"]')).toBeVisible();
  await page.locator('#about-report a[href="#/errata"]').click();
  await expect(page.locator('.wrap h1')).toHaveText('勘误记录');
  expect(await page.locator('table.errata tbody tr').count()).toBeGreaterThanOrEqual(4);
  await expect(page.locator('table.errata')).toContainText('Sc³⁺');
  w.check();
});

test('example page: Markdown notes and KaTeX formulas rendered at build time', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/dev/markdown');
  const body = page.locator('.note-body');
  await expect(body.locator('h1')).toContainText('示例笔记');
  await expect(body.locator('table tbody tr')).toHaveCount(2);
  // formulas: four inline (two of them in the callout), two display formulas with their \tag numbers
  await expect(body.locator('.katex')).toHaveCount(6);
  await expect(body.locator('.math-block .katex-display')).toHaveCount(2);
  await expect(body.locator('.math-block').first()).toContainText('(1)');
  await expect(body.locator('.math-block').nth(1)).toContainText('(2.3)');
  // KaTeX fonts are local and actually load
  expect(await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].some((f) => f.family.includes('KaTeX') && f.status === 'loaded'); })).toBe(true);
  // callouts, embedded image, unresolved link / image shown as text, plugin syntax as a code block
  await expect(body.locator('.callout')).toHaveCount(2);
  await expect(body.locator('.callout-note .callout-title')).toHaveText('节面');
  await expect(body.locator('img[alt="mo-diagram.svg"]')).toBeVisible();
  expect(await body.locator('img[alt="mo-diagram.svg"]').evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(body.locator('.wikilink-missing')).toHaveCount(2);
  await expect(body.locator('.embed-missing')).toHaveText('missing.png');
  await expect(page.locator('.dev-issues li')).toHaveCount(4);
  await page.screenshot({ path: join(SHOTS, 'dev-markdown.png'), fullPage: true });
  w.check();
});

test('glossary: page, search, language pairs and term cards', async ({ browser }) => {
  for (const [locale, l, main, sub] of [
    ['zh-CN', 'zh', '亲核试剂', 'nucleophile'],
    ['en-US', 'en', 'nucleophile', '亲核试剂'],
    ['ja-JP', 'ja', '求核剤', 'nucleophile'],
    ['fi-FI', 'fi', 'nukleofiili', 'nucleophile'],
  ] as const) {
    const ctx = await browser.newContext({ locale, viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const w = watchErrors(page);
    await page.goto('./#/glossary?q=nucleophile');
    await expect(page.locator('html')).toHaveAttribute('lang', l === 'zh' ? 'zh-CN' : l);
    const term = page.locator('#term-nucleophile');
    await expect(term).toHaveClass(/hit/);
    await expect(term.locator('.tmain')).toContainText(main);
    await expect(term.locator('.tsub')).toContainText(sub);
    // Japanese and Finnish renderings are marked "to be verified"
    if (l === 'ja' || l === 'fi') await expect(term.locator('.tmain .tbd')).toBeVisible();
    // a Finnish form found in the national vocabulary is not marked; related items are shown by name
    if (l === 'fi') {
      await expect(page.locator('#term-hydrolysis .tmain .tbd')).toHaveCount(0);
      await expect(page.locator('#term-hydrolysis .gsrc')).toContainText('Finto');
    }
    await expect(page.locator('#term-conformation .gmeta a').first()).toHaveAttribute('href', '#/organic/conformation/acyclic-conformations');
    if (l === 'zh') await expect(page.locator('#term-conformation .gmeta a').first()).toContainText('构象');
    // search across languages
    await page.locator('#gq').fill('leaving');
    await expect(page.locator('.gterm:not([hidden])')).toHaveCount(1);
    await page.locator('#gq').fill('');
    if (l === 'zh') await page.screenshot({ path: join(SHOTS, 'glossary.png') });
    // term card on a reaction page: first occurrence only, current language + English
    await openReaction(page, 'substitution', 'sn2');
    const marks = page.locator('#steps span.term[data-term="nucleophile"]');
    await expect(marks).toHaveCount(1);
    // pause, then open the step that contains the marked term
    await page.locator('#bPlay').click();
    await page.locator('#steps li', { has: page.locator('span.term[data-term="nucleophile"]') }).locator('button.step').click();
    await expect(marks).toBeVisible();
    await marks.focus();
    const card = page.locator('#termcard');
    await expect(card).toBeVisible();
    await expect(card.locator('.tmain')).toContainText(main);
    await expect(card.locator('.tsub')).toContainText(sub);
    if (l === 'zh') await page.screenshot({ path: join(SHOTS, 'glossary-card.png') });
    // phrases that only contain a term are left alone (succinimide is no imine, Fermi resonance is no resonance form)
    if (l === 'zh') {
      for (const [path, id] of [['reaction/substitution/nbs', 'imine'], ['knowledge/structure-determination/ir-modes', 'resonance']]) {
        await page.goto(`./#/organic/${path.split('/').slice(1).join('/')}`);
        await expect(page.locator(path.startsWith('reaction') ? '#steps li' : '.ksteps li').first()).toBeVisible();
        await expect(page.locator(`span.term[data-term="${id}"]`)).toHaveCount(0);
      }
    }
    // knowledge pages mark terms too
    await page.goto('./#/organic/conformation/cyclohexane');
    const km = page.locator('#right span.term');
    await expect(km.first()).toBeVisible();
    const ids = await km.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.term));
    expect(ids.length).toBeGreaterThan(2);
    expect(new Set(ids).size).toBe(ids.length);
    await km.first().focus();
    await expect(card).toBeVisible();
    await expect(card.locator('.tmain')).not.toBeEmpty();
    w.check();
    await ctx.close();
  }
});

test('glossary: inorganic terms, terms shared by two subjects, and the subject filter', async ({ browser }) => {
  for (const [locale, l, main, sub] of [
    ['zh-CN', 'zh', '惰性电子对效应', 'inert pair effect'],
    ['en-US', 'en', 'inert pair effect', '惰性电子对效应'],
    ['ja-JP', 'ja', '不活性電子対効果', 'inert pair effect'],
    ['fi-FI', 'fi', 'inertin parin ilmiö', 'inert pair effect'],
  ] as const) {
    const ctx = await browser.newContext({ locale, viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const w = watchErrors(page);
    await page.goto('./#/glossary?q=inert-pair-effect');
    const term = page.locator('#term-inert-pair-effect');
    await expect(term).toHaveClass(/hit/);
    await expect(term.locator('.tmain')).toContainText(main);
    await expect(term.locator('.tsub')).toContainText(sub);
    const shown = page.locator('.gterm:not([hidden])');
    const all = await shown.count();
    const count = async (subject: string) => {
      await page.locator('#gsubj').selectOption(subject);
      return shown.count();
    };
    // a term used by two subjects is listed under both, so the two lists overlap
    const organic = await count('organic');
    await expect(page.locator('#term-ligand')).toBeVisible();
    await expect(term).toBeHidden();
    const inorganic = await count('inorganic');
    await expect(page.locator('#term-ligand')).toBeVisible();
    await expect(term).toBeVisible();
    await expect(page.locator('#term-newman-projection')).toBeHidden();
    expect(organic).toBeLessThan(all);
    expect(inorganic).toBeLessThan(all);
    expect(organic + inorganic).toBeGreaterThan(all);
    if (l === 'zh') await page.screenshot({ path: join(SHOTS, 'glossary-inorganic.png') });
    // the card on an inorganic knowledge page and on an inorganic reaction page
    await page.goto('./#/inorganic/acid-base-concepts/hsab');
    const mark = page.locator('#right span.term[data-term="hsab"]');
    await expect(mark).toHaveCount(1);
    await mark.focus();
    const card = page.locator('#termcard');
    await expect(card).toBeVisible();
    await expect(card.locator('.tmain')).toContainText({ zh: '软硬酸碱', en: 'hard and soft acids and bases', ja: 'HSAB則', fi: 'HSAB-teoria' }[l]);
    if (l === 'zh') await page.screenshot({ path: join(SHOTS, 'glossary-card-inorganic.png') });
    await openReaction(page, 'acid-base', 'aluminium-amphoterism', 'inorganic');
    const ids = await page.locator('#steps span.term, #caveats span.term').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.term));
    expect(ids.length).toBeGreaterThan(1);
    expect(new Set(ids).size).toBe(ids.length);
    w.check();
    await ctx.close();
  }
});

test('data tables: sections, periodic table, heat map, trend, sorting, filters and element pages', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./');
  await page.locator('a.entry[href="#/data"]').click();
  await expect(page.locator('.dsec')).toHaveCount(12);
  await expect(page.locator('#sec-solids')).toContainText('建设中');
  await page.screenshot({ path: join(SHOTS, 'data.png'), fullPage: true });
  await page.locator('#sec-elements h2 a').click();
  await expect(page.locator('.crumbs .cur')).toHaveText('元素与周期表');
  await page.locator('a[href="#/data/elements/periodic-table"]').click();
  await expect(page.locator('.ptable .el')).toHaveCount(118);
  await expect(page.locator('.rev')).toHaveText('未审核');
  // every cell is where the periodic table has it, and none overlaps another
  const boxes = await page.locator('.ptable .el, .ptable .slot').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.right, r.bottom]; }));
  for (let i = 0; i < boxes.length; i++) for (let j = 0; j < i; j++) {
    const [a, b] = [boxes[i], boxes[j]];
    expect(a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1).toBe(false);
  }
  const x = (sym: string) => page.locator(`.ptable .el[data-sym="${sym}"]`).evaluate((e) => Math.round(e.getBoundingClientRect().x));
  expect(await x('Ti')).toBe(await x('Hf'));
  expect(await x('Hf')).toBe(await x('Rf'));
  expect(await x('He')).toBe(await x('Og'));
  // default view: coloured by block, with the letter in every cell; the full table is folded
  for (const [b, n] of [['s', 14], ['p', 36], ['d', 38], ['f', 26], ['df', 4]] as const) await expect(page.locator(`.ptable .blk-${b}`)).toHaveCount(n);
  await expect(page.locator('.ptable .el[data-sym="La"] u')).toHaveText('d/f');
  await expect(page.locator('#trendSec')).toBeHidden();
  await expect(page.locator('.dtable')).toBeHidden();
  await page.screenshot({ path: join(SHOTS, 'data-periodic-block.png') });
  // choosing an element shows its card without leaving the page; the card covers no cell
  await page.locator('.ptable .el[data-sym="Pd"]').click();
  await expect(page).toHaveURL(/periodic-table$/);
  await expect(page.locator('.pcard')).toContainText('106.42(1)');
  await expect(page.locator('.pcard')).toContainText('[Kr] 4d10');
  await expect(page.locator('.ptable .el[aria-pressed="true"]')).toHaveAttribute('data-sym', 'Pd');
  const pc = (await page.locator('.pcard').boundingBox())!;
  for (const b of boxes) expect(b[0] < pc.x + pc.width && pc.x < b[2] && b[1] < pc.y + pc.height && pc.y < b[3]).toBe(false);
  expect(await page.locator('.pcard').evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(0);
  await page.screenshot({ path: join(SHOTS, 'data-periodic-card.png') });
  await page.keyboard.press('Escape');
  await expect(page.locator('.pcard')).toHaveClass(/empty/);
  await page.locator('.ptable .el[data-sym="U"]').click();
  await page.locator('.pc-x').click();
  await expect(page.locator('.pcard')).toHaveClass(/empty/);
  await page.locator('.dseg label').nth(1).click();
  await expect(page.locator('.ptable .el[data-sym="Tc"]')).toHaveClass(/none/);
  await expect(page.locator('.ptable .el[data-sym="C"] em')).toHaveText('12.011');
  await page.screenshot({ path: join(SHOTS, 'data-periodic-aw.png'), fullPage: true });
  // ionization energy: helium highest; Mt has no data
  await page.locator('.dseg label').nth(2).click();
  await expect(page.locator('.ptable .el[data-sym="He"] em')).toHaveText('24.59');
  await expect(page.locator('.ptable .el[data-sym="He"]')).toHaveAttribute('style', /rgb\(21, ?94, ?122\)/);
  await expect(page.locator('.ptable .el[data-sym="Mt"]')).toHaveClass(/none/);
  await expect(page.locator('.dtrend circle')).toHaveCount(108);
  await expect(page.locator('.ptable .el[data-sym="Kr"] em')).toHaveText('14.00');
  await expect(page.locator('.dtable tr[data-sym="In"]')).toContainText('[Kr] 4d10 5s2 5p');
  // text on every shade of the heat map keeps a contrast of at least 4.5:1
  const worst = await page.locator('.ptable .el:not(.none)').evaluateAll((els) => {
    const lum = (s: string) => s.match(/\d+/g)!.slice(0, 3).map((v) => +v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    return Math.min(...els.map((e) => { const c = getComputedStyle(e); const [a, b] = [lum(c.color), lum(c.backgroundColor)].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05); }));
  });
  expect(worst).toBeGreaterThanOrEqual(4.5);
  await page.locator('.dtrend svg').hover({ position: { x: 60, y: 60 } });
  await expect(page.locator('.dtip')).toContainText('eV');
  await page.screenshot({ path: join(SHOTS, 'data-periodic-ie.png'), fullPage: true });
  await page.locator('.dall > summary').click();
  // sorting: descending ionization energy starts with He, missing values stay last
  await page.locator('th[data-k="ie"] button').click();
  await expect(page.locator('.dtable tbody tr').first()).toHaveAttribute('data-sym', 'Cs');
  await page.locator('th[data-k="ie"] button').click();
  await expect(page.locator('th[data-k="ie"]')).toHaveAttribute('aria-sort', 'descending');
  await expect(page.locator('.dtable tbody tr').first()).toHaveAttribute('data-sym', 'He');
  await expect(page.locator('.dtable tbody tr').last()).toContainText('暂无数据');
  // filters
  await page.locator('#dblk').selectOption('f');
  await expect(page.locator('#dcount')).toHaveText('30 行');
  await page.locator('#dblk').selectOption('');
  await page.locator('#dq').fill('钯');
  await expect(page.locator('.dtable tbody tr')).toHaveCount(1);
  await page.locator('.dtable tbody td').nth(3).click();
  await expect(page).toHaveURL(/#\/data\/elements\/Pd$/);
  await expect(page.locator('.dprops')).toContainText('106.42(1)');
  await expect(page.locator('.dprops')).toContainText('按 n + l 规则会得到');
  await expect(page.locator('.dsec a[href="#/organic/organometallic/suzuki"]')).toBeVisible();
  await page.screenshot({ path: join(SHOTS, 'data-element-pd.png'), fullPage: true });
  await page.locator('.elnav a[rel="next"]').click();
  await expect(page.locator('h1')).toContainText('银');
  // every element page opens
  const syms = await page.evaluate(async () => {
    const out: string[] = [];
    for (let i = 0; i < 200; i++) {
      const b = document.querySelector('.elbox b')?.textContent ?? '';
      out.push(b);
      const n = document.querySelector<HTMLAnchorElement>('.elnav a[rel="next"]');
      if (!n) break;
      location.hash = n.getAttribute('href')!;
      for (let k = 0; k < 100 && ['', b].includes(document.querySelector('.elbox b')?.textContent ?? ''); k++) await new Promise((r) => setTimeout(r, 10));
    }
    return out;
  });
  expect(syms.at(-1)).toBe('Og');
  expect(syms.length).toBe(118 - 46);
  await page.screenshot({ path: join(SHOTS, 'data-element-og.png'), fullPage: true });
  // search and unknown paths
  await page.goto('./#/data');
  await expect(page.locator('.dsec')).toHaveCount(12);
  await page.locator('.gsearch input').fill('Os');
  await expect(page.locator('.gsearch .hit').first()).toContainText('锇');
  await page.locator('.gsearch input').fill('周期表');
  await expect(page.locator('.gsearch .hit').first()).toContainText('数据表 · 元素与周期表');
  await page.goto('./#/data/equilibria/pka-dmso');
  await expect(page.locator('.building')).toBeVisible();
  for (const bad of ['elements/Xx', 'elements/pd', 'nothing', 'elements/Pd/x']) {
    await page.goto(`./#/data/${bad}`);
    await expect(page.locator('.notyet')).toBeVisible();
  }
  w.check();
});

test('data tables: isotopes, constants, units and pKa', async ({ page }) => {
  const w = watchErrors(page);
  // isotopes
  await page.goto('./#/data/elements/isotopes');
  await expect(page.locator('.isobars > div')).toHaveCount(2);
  await expect(page.locator('.isobars')).toContainText('[0.755, 0.761]');
  await page.locator('#isoEl').selectOption('Sn');
  await expect(page.locator('.isobars > div')).toHaveCount(10);
  await page.locator('.dall > summary').click();
  await expect(page.locator('.gcount')).toHaveText('289 行');
  await page.locator('.tq').fill('溴');
  await expect(page.locator('.dtable tbody tr')).toHaveCount(2);
  await page.screenshot({ path: join(SHOTS, 'data-isotopes.png'), fullPage: true });
  await page.goto('./#/data/elements/Br');
  await expect(page.locator('.isosec .isobars > div')).toHaveCount(2);
  await page.goto('./#/data/elements/Tc');
  await expect(page.locator('h1')).toContainText('锝');
  await expect(page.locator('.isosec')).toHaveCount(0);
  // constants
  await page.goto('./#/data/constants/constants');
  await expect(page.locator('.dtable tbody tr')).toHaveCount(28);
  await expect(page.locator('tr[data-id="h"]')).toContainText('6.626 070 15 × 10−34');
  await expect(page.locator('tr[data-id="h"]')).toContainText('精确值');
  await page.locator('th[data-k="v"] button').click();
  await page.locator('.tg').selectOption('chem');
  await expect(page.locator('.dtable tbody tr')).toHaveCount(7);
  await page.locator('.tg').selectOption('');
  await page.screenshot({ path: join(SHOTS, 'data-constants.png'), fullPage: true });
  // units: typing in any field changes the others
  await page.goto('./#/data/constants/units');
  const u = (id: string) => page.locator(`[data-u="${id}"]`);
  await u('ev').fill('1');
  await expect(u('kj')).toHaveValue('96.485332');
  await u('nm').fill('250');
  await expect(u('pcm')).toHaveValue('40000');
  await u('degf').fill('32');
  await expect(u('degc')).toHaveValue('0');
  await u('torr').fill('７６０');
  await expect(u('atm')).toHaveValue('1');
  await u('ang').fill('abc');
  await expect(u('ang')).toHaveAttribute('aria-invalid', 'true');
  await expect(u('nml')).toHaveValue('');
  await u('ang').fill('1.54');
  await expect(u('pm')).toHaveValue('154');
  await page.screenshot({ path: join(SHOTS, 'data-units.png'), fullPage: true });
  // pKa: scale, detail with structure, filters, licence notice
  await page.goto('./#/data/equilibria/pka-water');
  await expect(page.locator('.ladder circle')).toHaveCount(72);
  await expect(page.locator('.dnc')).toContainText('CC BY-NC 4.0');
  await page.locator('.ladder circle[data-id="1-1"]').click();
  await expect(page.locator('tr[data-id="1-1"]')).toContainText('4.76');
  await expect(page.locator('.pkd .st svg')).toBeVisible();
  await expect(page.locator('.pkd')).toContainText('J. Chem. Soc.');
  await page.screenshot({ path: join(SHOTS, 'data-pka.png'), fullPage: true });
  await page.locator('tr[data-id="1-1"] .rowx').click();
  await expect(page.locator('.pkd')).toHaveCount(0);
  await page.locator('.tg').selectOption('poly');
  await expect(page.locator('.dtable tbody tr')).toHaveCount(15);
  await page.locator('.tg').selectOption('');
  await page.locator('th[data-k="v"] button').click();
  await expect(page.locator('.dtable tbody tr').first()).toContainText('苦味酸');
  // the site search finds rows of the tables and opens the table filtered to them
  await page.locator('.gsearch input').fill('苯甲酸');
  await page.locator('.gsearch .hit', { hasText: '水中的 pKa' }).first().click();
  await expect(page).toHaveURL(/pka-water\?q=/);
  // the page is drawn anew: wait for its filter box, or the next search is typed into the old page
  await expect(page.locator('.tq')).toHaveValue('苯甲酸');
  await expect(page.locator('tr[data-id="16-1"]')).toBeVisible();
  await page.locator('.gsearch input').fill('Faraday');
  await page.locator('.gsearch .hit', { hasText: '物理常数' }).first().click();
  await expect(page.locator('.tq')).toHaveValue('Faraday 常数');
  await expect(page.locator('.dtable tbody tr')).toHaveCount(1);
  await page.goto('./#/data/equilibria/pka-water');
  await expect(page.locator('.ladder circle')).toHaveCount(72);
  await page.locator('.dall > summary').click();
  // every row unfolds
  for (const id of await page.locator('.dtable tbody tr[data-id]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.id!))) {
    await page.locator(`tr[data-id="${id}"] .rowx`).click();
    await expect(page.locator('.pkd .st svg')).toBeVisible();
  }
  w.check();
});

test('data tables of organic chemistry: chart, table, filters and sorting', async ({ page }) => {
  const w = watchErrors(page);
  const T: [string, number, string][] = [
    ['spectroscopy/h1-shifts', 50, '丙酮'], ['spectroscopy/c13-shifts', 48, '丙酮'], ['spectroscopy/j-couplings', 18, '反式'], ['spectroscopy/ir-bands', 36, '羧酸'], ['spectroscopy/ms-fragments', 45, 'SO2'],
    ['structure/bond-energies', 29, '甲苯'], ['structure/bond-lengths', 33, '乙炔'], ['substituents/hammett-sigma', 21, '硝基'], ['substituents/a-values', 25, '叔丁基'],
  ];
  for (const [path, n, q] of T) {
    await page.goto(`./#/data/${path}`);
    await expect(page.locator('.dall small')).toHaveText(`${n} 行`);
    await expect(page.locator('#dtSources li').first()).toBeVisible();
    const marks = page.locator('.ladder [data-id]');
    if (path !== 'spectroscopy/ms-fragments') {
      await marks.first().click();
      await expect(page.locator('.dtable tr.hit')).toHaveCount(1);
    }
    await expect(page.locator('.dtable tbody tr')).toHaveCount(n);
    // no mark lies outside the drawing or on the lane names
    expect(await marks.evaluateAll((els) => els.filter((e) => { const b = (e as SVGGraphicsElement).getBBox(); return b.x < 220 || b.x + b.width > 1092; }).length)).toBe(0);
    for (const k of await page.locator('th[data-k] button').all()) { await k.click(); await k.click(); }
    await expect(page.locator('.dtable tbody')).not.toContainText(/NaN|undefined|null/);
    for (const o of await page.locator('.tg option').evaluateAll((x) => x.map((e) => (e as HTMLOptionElement).value))) {
      await page.locator('.tg').selectOption(o);
      await expect(page.locator('.dtable tbody tr[data-id]').first()).toBeVisible();
    }
    if (await page.locator('.tg').count()) await page.locator('.tg').selectOption('');
    await page.locator('.tq').fill(q);
    await expect(page.locator('.dtable tbody tr[data-id]').first()).toBeVisible();
    await page.locator('.tq').fill('');
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: join(SHOTS, `data-${path.split('/')[1]}.png`) });
  }
  // textbook values: benzylic C-H about 376, methane 439 kJ/mol
  await page.goto('./#/data/structure/bond-energies');
  await page.locator('.dall > summary').click();
  await expect(page.locator('tr[data-id="0"]')).toContainText('439');
  await expect(page.locator('tr[data-id="4"]')).toContainText('376');
  w.check();
});

test('data tables of solution equilibria: solubility products, aqua cations, stability constants', async ({ page }) => {
  const w = watchErrors(page);
  /** opens and sorts a table, runs through its filter, and opens a row from the chart */
  const tour = async (grid: string, chart: string) => {
    const g = page.locator(grid);
    await page.locator(`${chart} [data-id]`).first().click();
    await expect(g.locator('.rowd .pkd')).toBeVisible();
    await expect(g.locator('.rowd .pkd')).toContainText('25 °C');
    for (const k of await g.locator('th[data-k] button').all()) { await k.click(); await k.click(); }
    await expect(g.locator('tbody').first()).not.toContainText(/NaN|undefined|null/);
    for (const o of await g.locator('.tg option').evaluateAll((x) => x.map((e) => (e as HTMLOptionElement).value))) {
      await g.locator('.tg').selectOption(o);
      await expect(g.locator('tr[data-id]').first()).toBeVisible();
    }
    if (await g.locator('.tg').count()) await g.locator('.tg').selectOption('');
    // no mark lies outside the drawing or on the lane names
    expect(await page.locator(`${chart} [data-id]`).evaluateAll((els) => els.filter((e) => { const b = (e as SVGGraphicsElement).getBBox(); return b.x < 220 || b.x + b.width > 1092; }).length)).toBe(0);
  };
  const shot = async (name: string, fullPage = false) => {
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage });
  };
  await page.goto('./#/data/equilibria/solubility-products');
  await shot('data-ksp', true);
  await tour('#kspGrid', '.ladder:not(#sulfides)');
  await tour('#sulGrid', '#sulfides');
  await page.locator('#kspGrid .tq').fill('AgCl');
  await page.locator('#kspGrid tr[data-id] .rowx').first().click();
  await expect(page.locator('#kspGrid tr[data-id]').first()).toContainText('1.8 × 10−10');
  await expect(page.locator('#kspGrid .rowd a').first()).toBeVisible();
  await page.goto('./#/data/equilibria/aqua-ion-pka');
  await tour('.grid', '.ladder');
  await expect(page.locator('#heat .el')).toHaveCount(118);
  await page.locator('.dseg label', { hasText: '3+' }).click();
  await expect(page.locator('#heat button[data-id]', { hasText: 'Fe³⁺' })).toContainText('2.');
  await shot('data-aqua-pka');
  await page.locator('#heat button[data-id]', { hasText: 'Fe³⁺' }).click();
  await expect(page.locator('.rowd')).toContainText('pKa = 13.997');
  await page.goto('./#/data/equilibria/stability-constants');
  await tour('.grid', '.ladder');
  await page.locator('.dseg label').nth(1).click();
  await shot('data-stability');
  await page.locator('.tq').fill('Ni²⁺');
  await page.locator('.tg').selectOption('nh3');
  await page.locator('tr[data-id] .rowx').click();
  await expect(page.locator('.rowd .mini tbody tr')).toHaveCount(6);
  await page.locator('.rowd').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(SHOTS, 'data-stability-row.png') });
  // from the search to the row, and from the item page to the table
  await page.goto('./#/library');
  await page.locator('.gsearch input').fill('氯化银');
  await page.locator('.gsearch .hit', { hasText: '溶度积' }).first().click();
  await expect(page.locator('#kspGrid tr[data-id]').first()).toContainText('AgCl');
  await page.goto('./#/inorganic/coordination/stability-constants');
  await page.locator('.ptabs a', { hasText: '配合物稳定常数' }).click();
  await expect(page.locator('h1')).toContainText('配合物稳定常数');
  w.check();
});

test('data tables of electrode potentials and lattice enthalpies', async ({ page }) => {
  const w = watchErrors(page);
  const tour = async (grid: string, chart: string) => {
    const g = page.locator(grid);
    await page.locator(`${chart} [data-id]`).first().click();
    await expect(g.locator('.rowd .mini')).toBeVisible();
    for (const k of await g.locator('th[data-k] button').all()) { await k.click(); await k.click(); }
    await expect(g.locator('tbody').first()).not.toContainText(/NaN|undefined|null/);
    for (const o of await g.locator('.tg option').evaluateAll((x) => x.map((e) => (e as HTMLOptionElement).value))) {
      await g.locator('.tg').selectOption(o);
      await expect(g.locator('tr[data-id]').first()).toBeVisible();
    }
    if (await g.locator('.tg').count()) await g.locator('.tg').selectOption('');
  };
  const shot = async (name: string, fullPage = false) => {
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage });
  };
  await page.goto('./#/data/electrochemistry/standard-potentials');
  await expect(page.locator('#potChart')).toBeVisible();
  await shot('data-potentials', true);
  await tour('.grid', '#potChart');
  await page.locator('.dseg label').nth(1).click();
  await expect(page.locator('#potChart [data-id]').first()).toBeVisible();
  await shot('data-potentials-base');
  await tour('.grid', '#potChart');
  // textbook values: Zn2+/Zn -0.76 V, Cu2+/Cu 0.34 V
  for (const [q, v] of [['Zn²⁺/Zn(s)', '−0.76'], ['Cu²⁺/Cu(s)', '0.339']] as const) {
    await page.locator('.tq').fill(q);
    await expect(page.locator('tr[data-id]').first()).toContainText(q);
    await expect(page.locator('tr[data-id]').first()).toContainText(v);
  }
  await page.goto('./#/data/structure/lattice-enthalpies');
  await tour('#crystalGrid', '#latChart');
  await shot('data-lattice', true);
  await page.locator('.dseg label').nth(1).click();
  await expect(page.locator('#humpChart [data-id]')).toHaveCount(8);
  await tour('#ionGrid', '#humpChart');
  await page.locator('#humpChart').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(SHOTS, 'data-lattice-hydration.png') });
  await page.locator('#crystalGrid .tq').fill('NaCl');
  await expect(page.locator('#crystalGrid tr[data-id]').first()).toContainText('787.4');
  // from the search to the row (plain digits work too), and from the item page to the table
  await page.goto('./#/library');
  await page.locator('.gsearch input').fill('Cu2+/Cu');
  await page.locator('.gsearch .hit', { hasText: '标准电极电势' }).first().click();
  await expect(page.locator('tr[data-id]').first()).toContainText('Cu²⁺/Cu');
  await page.goto('./#/inorganic/redox/latimer-frost');
  await page.locator('.ptabs a', { hasText: '标准电极电势' }).click();
  await expect(page.locator('h1')).toContainText('标准电极电势');
  w.check();
});

test('data tables on a phone and in the other languages', async ({ browser }) => {
  for (const [locale, name] of [['fi', 'Taulukot'], ['ja', 'データ表'], ['en-US', 'Data tables']]) {
    const ctx = await browser.newContext({ locale, viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const w = watchErrors(page);
    await page.goto('./#/data');
    await expect(page.locator('h1')).toHaveText(name);
    for (const p of ['', '/elements/periodic-table', '/elements/H', '/elements/isotopes', '/constants/constants', '/constants/units', '/spectroscopy/ir-bands', '/structure/bond-energies', '/equilibria/pka-water', '/equilibria/solubility-products', '/equilibria/aqua-ion-pka', '/equilibria/stability-constants', '/electrochemistry/standard-potentials', '/structure/lattice-enthalpies']) {
      await page.goto(`./#/data${p}`);
      await expect(page.locator('.dtab h1')).toBeVisible();
      // wide parts scroll inside their own box: the page itself never scrolls sideways
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
    if (locale === 'fi') {
      await page.screenshot({ path: join(SHOTS, 'data-lattice-390.png') });
      await page.goto('./#/data/equilibria/stability-constants');
      await expect(page.locator('.ladder [data-id]').first()).toBeVisible();
      await page.screenshot({ path: join(SHOTS, 'data-stability-390.png') });
      await page.goto('./#/data/equilibria/aqua-ion-pka');
      await expect(page.locator('#heat .el')).toHaveCount(118);
      await page.screenshot({ path: join(SHOTS, 'data-aqua-pka-390.png') });
      await page.goto('./#/data/equilibria/solubility-products');
      await page.locator('#kspGrid').evaluate((e) => e.closest('details')!.setAttribute('open', ''));
      await page.locator('#kspGrid .rowx').first().click();
      await page.locator('#kspGrid .rowd').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(SHOTS, 'data-ksp-390.png') });
      await page.goto('./#/data/equilibria/pka-water');
      await page.screenshot({ path: join(SHOTS, 'data-pka-390.png') });
      await page.goto('./#/data/constants/units');
      await page.screenshot({ path: join(SHOTS, 'data-units-390.png') });
      await page.goto('./#/data/elements/H');
      await expect(page.locator('.dprops')).toBeVisible();
      await page.screenshot({ path: join(SHOTS, 'data-element-390.png'), fullPage: true });
      await page.goto('./#/data/elements/periodic-table');
      await expect(page.locator('.ptable .el')).toHaveCount(118);
      await page.screenshot({ path: join(SHOTS, 'data-periodic-390.png'), fullPage: false });
      // the card is a sheet at the bottom of the screen
      await page.locator('.ptable .el[data-sym="Na"]').click();
      const c = (await page.locator('.pcard').boundingBox())!;
      expect(c.y + c.height).toBeLessThanOrEqual(844);
      expect(c.y).toBeGreaterThan(400);
      const na = (await page.locator('.ptable .el[data-sym="Na"]').boundingBox())!;
      expect(na.y + na.height).toBeLessThanOrEqual(c.y);
      await page.screenshot({ path: join(SHOTS, 'data-periodic-390-card.png') });
    }
    w.check();
    await ctx.close();
  }
});

test('learning paths: list, order, reasons, marks kept in the browser, item pages', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./');
  await page.locator('a.entry[href="#/paths"]').click();
  await expect(page.locator('.pcardl')).toHaveCount(11);
  await expect(page.locator('[data-subject="physical"]')).toContainText('建设中');
  await page.locator('#plevel').selectOption('doctoral');
  await expect(page.locator('[data-subject="organic"]')).toContainText('暂时没有路径');
  await page.locator('#plevel').selectOption('graduate');
  await expect(page.locator('.pcardl')).toHaveCount(6);
  await page.locator('#plevel').selectOption('');
  await page.screenshot({ path: join(SHOTS, 'paths.png'), fullPage: true });
  let total = 0;
  for (const [id, n] of [['organic-high-school', 17], ['organic-undergraduate', 107], ['organic-mechanism', 20], ['organic-pericyclic', 15], ['organic-stereo-catalysis', 17],
    ['inorganic-high-school', 34], ['inorganic-main-group', 55], ['inorganic-coordination', 68], ['inorganic-symmetry-bonding', 14], ['inorganic-coordination-advanced', 16], ['inorganic-organometallic', 26]] as const) {
    await page.goto(`./#/paths/${id}`);
    await expect(page.locator('.psteps > li')).toHaveCount(n);
    total += n;
    // in the page itself every "first learn" item of the same path stands before the item
    const wrong = await page.locator('.psteps > li').evaluateAll((els) => {
      const pos = new Map(els.map((e, i) => [e.querySelector('.pt a')!.getAttribute('href'), i]));
      return els.flatMap((e, i) => [...e.querySelectorAll('.pw a')].map((a) => a.getAttribute('href')).filter((h) => (pos.get(h) ?? -1) > i));
    });
    expect(wrong).toEqual([]);
  }
  expect(total).toBe(389);
  // marks: tick, reload, follow to the item page and back
  await page.goto('./#/paths/organic-high-school');
  await expect(page.locator('#pdone')).toHaveText('学过 0 / 17');
  await page.locator('#step-OG-K01 .learnt input').check();
  await page.locator('#step-OG-K02 .learnt input').check();
  await expect(page.locator('#pdone')).toHaveText('学过 2 / 17');
  await expect(page.locator('#step-A01 .pw a')).toHaveClass(/known/);
  await page.reload();
  await expect(page.locator('#pdone')).toHaveText('学过 2 / 17');
  await page.screenshot({ path: join(SHOTS, 'path-high-school.png'), fullPage: true });
  await page.locator('#step-A01 .pt a').click();
  await page.waitForFunction(() => (window as unknown as { __CU__?: { ready: boolean } }).__CU__?.ready === true);
  await expect(page.locator('#pathbox')).toContainText('高中有机化学');
  await expect(page.locator('#pathbox')).toContainText('第 3 / 17 步');
  await page.locator('#pathbox .learnt input').check();
  await page.locator('#pathbox a', { hasText: '酸催化水合' }).click();
  await expect(page.locator('#ovTitle h2')).toContainText('水合');
  await expect(page.locator('#pathbox')).toContainText('第 4 / 17 步');
  // knowledge pages carry the box as well
  await page.goto('./#/organic/conformation/cyclohexane');
  await expect(page.locator('#pathbox')).toContainText('大学有机化学');
  await page.goto('./#/paths/organic-high-school');
  await expect(page.locator('#pdone')).toHaveText('学过 3 / 17');
  await page.locator('#preset').click();
  await expect(page.locator('#pdone')).toHaveText('学过 0 / 17');
  // graduate path: what is needed first is listed; P14 links to A20 on another path
  await page.goto('./#/paths/organic-pericyclic');
  await page.locator('.pneed summary').click();
  await expect(page.locator('#pneed a').first()).toBeVisible();
  await page.screenshot({ path: join(SHOTS, 'path-pericyclic.png') });
  await expect(page.locator('#step-P14 .pw')).toContainText('三线态');
  // inorganic: what is needed first is grouped by path, and item pages say where they stand
  await page.goto('./#/paths/inorganic-coordination');
  if (!(await page.locator('#pneed').isVisible())) await page.locator('.pneed summary').click();
  await expect(page.locator('#pneed .pfrom')).toHaveText(['高中有机化学', '大学有机化学', '高中无机化学', '结构、主族与固体']);
  await page.screenshot({ path: join(SHOTS, 'path-coordination.png') });
  await page.locator('#pneed .pfrom', { hasText: '结构、主族与固体' }).click();
  await expect(page.locator('h1')).toContainText('结构、主族与固体');
  await page.screenshot({ path: join(SHOTS, 'path-main-group.png'), fullPage: true });
  await page.goto('./#/inorganic/ligand-field/exchange-coupling');
  await expect(page.locator('#pathbox')).toContainText('配合物的反应、磁性与电子转移');
  await page.goto('./#/paths/nothing');
  await expect(page.locator('.notyet')).toBeVisible();
  await page.locator('.gsearch input').fill('学习路径');
  await expect(page.locator('.gsearch .hit')).toHaveCount(6);
  w.check();
});

test('learning paths on a phone and in the other languages', async ({ browser }) => {
  for (const [locale, name] of [['fi', 'Oppimispolut'], ['ja', '学習パス'], ['en-US', 'Learning paths']]) {
    const ctx = await browser.newContext({ locale, viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const w = watchErrors(page);
    await page.goto('./#/paths');
    await expect(page.locator('h1')).toHaveText(name);
    await page.goto('./#/paths/organic-stereo-catalysis');
    await expect(page.locator('.psteps > li')).toHaveCount(17);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    if (locale === 'en-US') await page.screenshot({ path: join(SHOTS, 'path-390.png') });
    await page.goto('./#/paths/inorganic-coordination');
    await expect(page.locator('.psteps > li')).toHaveCount(68);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    if (locale === 'en-US') await page.screenshot({ path: join(SHOTS, 'path-390-inorganic.png') });
    w.check();
    await ctx.close();
  }
});

test('leaving a reaction page while it is still loading causes no error', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/paths');
  await expect(page.locator('.pcardl')).toHaveCount(11);
  // open reactions whose data is not loaded yet and leave at once, at different moments of the load
  await page.evaluate(async () => {
    const ids = ['substitution/sn2', 'addition/cyanohydrin', 'pericyclic/diels-alder', 'carbonyl/aldol', 'radical/kolbe', 'reduction/birch', 'oxidation/swern', 'rearrangement/curtius'];
    for (const [i, id] of ids.entries()) {
      location.hash = `#/organic/${id}`;
      await new Promise((r) => setTimeout(r, i * 12));
      location.hash = '#/paths';
      await new Promise((r) => setTimeout(r, 60));
    }
  });
  await expect(page.locator('.pcardl')).toHaveCount(11);
  await page.waitForTimeout(500);
  w.check();
});

test('site search also finds glossary terms', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/organic');
  const box = page.locator('.topbar .gsearch input');
  await box.fill('hyperconjugation');
  const hit = page.locator('.gsearch .hit[href^="#/glossary"]').first();
  await expect(hit).toContainText('超共轭');
  await hit.click();
  await expect(page.locator('#term-hyperconjugation')).toHaveClass(/hit/);
  w.check();
});

test('example knowledge page: atomic orbitals, every parameter to both ends, PNG export', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/dev/knowledge');
  const ready = () => page.waitForFunction(() => window.__KN__?.ready === true);
  await ready();
  const setParam = async (id: string, value: string | boolean) => {
    const el = page.locator(`.kparams [data-p="${id}"]`);
    if (typeof value === 'boolean') await el.setChecked(value);
    else await el.evaluate((i, v) => {
      (i as HTMLInputElement).value = v;
      i.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
    await page.waitForTimeout(200);
    await ready();
  };
  const viz = () => page.evaluate(() => window.__KN__!.viz() as { plusTris: number; minusTris: number; radialNodes: number; angularNodes: number; label: string });
  const values = () => page.evaluate(() => window.__KN__!.values as Record<string, number>);
  // node counts follow n − l − 1 and l at both ends of every quantum number
  for (const [id, ends] of [['n', ['1', '5']], ['l', ['0', '4']], ['m', ['-4', '4']], ['Z', ['1', '6']], ['iso', ['0.02', '0.6']]] as const) {
    for (const v of ends) {
      await setParam(id, v);
      const p = await values();
      const d = await viz();
      expect(d.radialNodes).toBe(p.n - p.l - 1);
      expect(d.angularNodes).toBe(p.l);
      expect(d.plusTris + d.minusTris).toBeGreaterThan(0);
      await expect(page.locator('#kconcl')).not.toContainText('NaN');
    }
  }
  await setParam('nodes', false);
  await setParam('nodes', true);
  // 2p_z: one angular node (the xy plane), positive lobe on +z
  await setParam('n', '2');
  await setParam('l', '1');
  await setParam('m', '0');
  expect((await viz()).label).toBe('2p_z');
  await expect(page.locator('#kconcl')).toContainText('xy');
  await expect(page.locator('.kformulas .katex')).toHaveCount(5);
  await expect(page.locator('#gl canvas')).toHaveAttribute('aria-label', /方向键旋转/);
  await page.screenshot({ path: join(SHOTS, 'dev-knowledge.png') });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#bPng').click()]);
  expect(dl.suggestedFilename()).toBe('hydrogen-like-orbitals.png');
  w.check();
});

test('example page: SMILES, 2D structure, stereocentres, editor and structure comparison', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('./#/dev/structure');
  await expect(page.locator('#sform')).toHaveText('C4H10O');
  await expect(page.locator('#sview svg')).toBeVisible();
  // (S)-butan-2-ol: one stereocentre, S
  await expect(page.locator('#sst')).toContainText('S');
  await page.locator('#smi').fill('C[C@@H](O)CC');
  await expect(page.locator('#sst')).toContainText('R');
  await page.locator('#smi').fill('not a smiles((');
  await expect(page.locator('#serr')).toBeVisible();
  // identity: constitution and stereochemistry
  await expect(page.locator('#cmpR')).toContainText('是同一个化合物');
  await page.locator('#cmpA').fill('C[C@H](O)CC');
  await page.locator('#cmpB').fill('C[C@@H](O)CC');
  await expect(page.locator('#cmpR')).toContainText('不是同一个化合物');
  await page.locator('#cmpB').fill('CC[C@@H](C)O');
  await expect(page.locator('#cmpR')).toContainText('是同一个化合物');
  // the editor draws on canvases inside its own shadow root (Playwright locators pierce open shadow roots)
  await expect(page.locator('#sedit canvas').first()).toBeVisible();
  await page.screenshot({ path: join(SHOTS, 'dev-structure.png') });
  w.check();
});

test('offline install: manifest, service worker, visited pages open offline', async ({ browser }) => {
  const ctx = await browser.newContext({ locale: 'zh-CN', viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const w = watchErrors(page);
  await page.goto('./');
  // manifest and icons
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await page.request.get(new URL(href!, page.url()).href)).json();
  expect(manifest.name).toBe('CHEMICAL UNIVERSE');
  expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
  for (const i of manifest.icons) expect((await page.request.get(new URL(i.src, page.url()).href)).ok()).toBe(true);
  // the service worker controls the page
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.ready));
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  // visit pages (their lazily loaded parts are cached on first use)
  await openReaction(page, 'substitution', 'sn2');
  await page.goto('./#/library');
  await expect(page.locator('.modiag .mo')).toHaveCount(8);
  // offline: the visited pages still open
  await ctx.setOffline(true);
  await page.reload();
  await expect(page.locator('.modiag .mo')).toHaveCount(8);
  await openReaction(page, 'substitution', 'sn2');
  await expect(page.locator('#ovTitle h2')).toContainText('SN2');
  await ctx.setOffline(false);
  w.check();
  await ctx.close();
});

/* ---------- knowledge items: every parameter to both ends, every option and action ---------- */
/** where the debug output holds NaN or an infinite number; null is allowed, it means "does not apply here" */
const notFinite = (x: unknown, path = ''): string[] =>
  typeof x === 'number' ? (Number.isFinite(x) ? [] : [path]) : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, y]) => notFinite(y, `${path}.${k}`)) : [];
type Control = { id: string; kind: 'action' | 'select' | 'toggle' | 'range'; off: boolean };

for (const k of implementedKnowledge()) {
  test(`knowledge item ${k.module}/${k.id}: all parameters, options and actions`, async ({ page }) => {
    const w = watchErrors(page);
    await page.goto(`./#/${k.subject}/${k.module}/${k.id}`);
    const ready = () => page.waitForFunction(() => window.__KN__?.ready === true);
    await ready();
    const healthy = async () => {
      await ready();
      await expect(page.locator('#kconcl')).not.toBeEmpty();
      await expect(page.locator('#kconcl')).not.toContainText(/NaN|Infinity|undefined|null/);
      const d = await page.evaluate(() => window.__KN__!.viz());
      expect(notFinite(d)).toEqual([]);
      expect(JSON.stringify(d)).not.toContain('NaN');
    };
    await healthy();
    // page frame: breadcrumb, review badge, report link with the page location, links in the right panel
    await expect(page.locator('.crumbs')).toContainText(k.subject === 'organic' ? '有机化学' : '无机化学');
    await expect(page.locator('#ovTitle .rev')).toHaveText('未审核');
    expect(await page.locator('#bReport').getAttribute('href')).toContain(encodeURIComponent(`#/${k.subject}/${k.module}/${k.id}`));
    await expect(page.locator('#list [aria-current="page"]')).toHaveCount(1);
    await page.screenshot({ path: join(SHOTS, `knowledge-${k.id}.png`) });

    const controls = (): Promise<Control[]> =>
      page.locator('.kparams [data-p], .kparams [data-a]').evaluateAll((els) =>
        els.map((e) => {
          const h = e as HTMLInputElement;
          return { id: h.dataset.p ?? h.dataset.a!, kind: h.dataset.a ? 'action' : e.tagName === 'SELECT' ? 'select' : h.type === 'checkbox' ? 'toggle' : 'range', off: h.disabled } as const;
        }),
      );
    const find = (c: Control) => page.locator(`.kparams [data-${c.kind === 'action' ? 'a' : 'p'}="${c.id}"]`);
    const usable = async (c: Control) => (await find(c).count()) > 0 && (await find(c).isEnabled());
    const known = new Set<string>();
    /** controls that appear or become usable only now are exercised where they appear */
    const others = async () => {
      for (const c of await controls())
        if (!c.off && !known.has(c.id) && (await usable(c))) {
          known.add(c.id);
          await exercise(c);
        }
    };
    const exercise = async (c: Control) => {
      const el = find(c);
      if (c.kind === 'action') {
        for (let i = 0; i < 2 && (await usable(c)); i++) {
          await el.click();
          await healthy();
          await others();
        }
      } else if (c.kind === 'select') {
        const opts = await el.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
        for (const o of [...opts, opts[0]]) {
          await el.selectOption(o);
          await healthy();
          await others();
        }
      } else if (c.kind === 'toggle') {
        for (const v of [false, true, false]) {
          await el.setChecked(v);
          await healthy();
          await others();
        }
      } else {
        for (const end of ['min', 'max'] as const) {
          await el.evaluate((i, e) => {
            const r = i as HTMLInputElement;
            r.value = r[e];
            r.dispatchEvent(new Event('input', { bubbles: true }));
          }, end);
          await healthy();
          await others();
        }
      }
    };
    const first = (await controls()).filter((c) => !c.off);
    first.forEach((c) => known.add(c.id));
    for (const c of first) {
      // an earlier control switched this one off: start again from the state in which it is on
      if (!(await usable(c))) {
        await page.reload();
        await healthy();
      }
      expect(await usable(c), c.id).toBe(true);
      await exercise(c);
    }
    w.check();
  });
}

test('knowledge pages: a slider keeps the keyboard focus and follows a drag with pauses', async ({ page }) => {
  await page.goto('./#/inorganic/solids/band-structure');
  await page.waitForFunction(() => window.__KN__?.ready === true);
  const s = page.locator('.kparams input[data-p="N"]');
  const n = () => page.evaluate(() => window.__KN__!.values.N as number);
  await expect(s).toHaveValue('8');
  await s.focus();
  for (const want of [9, 10, 11]) {
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction((x) => window.__KN__?.ready === true && window.__KN__.values.N === x, want);
    await expect(s).toBeFocused();
  }
  await expect(page.locator('.kparams input[data-p="N"] + output')).toHaveText('11');
  const b = (await s.boundingBox())!;
  const to = (f: number) => page.mouse.move(b.x + b.width * f, b.y + b.height / 2, { steps: 4 });
  await to(0.3);
  await page.mouse.down();
  let last = 0;
  for (const f of [0.5, 0.7, 0.95]) {
    await to(f);
    await page.waitForFunction((x) => window.__KN__?.ready === true && Number(window.__KN__.values.N) > x, last + 1);
    last = await n();
  }
  await page.mouse.up();
  expect(last).toBeGreaterThan(34);
});

test('narrow stage: the legend keeps its own height and stays clear of the title', async ({ page }) => {
  await page.setViewportSize({ width: 1250, height: 800 });
  await openReaction(page, 'substitution', 'sn2');
  const box = async (sel: string) => (await page.locator(sel).boundingBox())!;
  const [stage, legend, title] = [await box('#stage'), await box('#ovLegend'), await box('#ovTitle')];
  expect(stage.width).toBeLessThan(640);
  expect(legend.height).toBeLessThan(150);
  expect(legend.y).toBeGreaterThan(title.y + title.height);
});

test('inorganic pilots: metal states follow the frames, spectator layer, orbital diagram and search', async ({ page }) => {
  const w = watchErrors(page);
  await openReaction(page, 'electron-transfer', 'inner-sphere', 'inorganic');
  await page.locator('.step[data-i="0"]').click();
  const metals = page.locator('#metals [data-metal]');
  await expect(metals).toHaveCount(2);
  await expect(metals.nth(0)).toContainText('Co(III) · d⁶');
  await expect(metals.nth(1)).toContainText('Cr(II) · d⁴');
  await expect(page.locator('#ovMetal')).toContainText('16 e⁻');
  await expect(page.locator('#metals .eu')).toHaveCount(3 + 4);
  await expect(page.locator('#metals .ed')).toHaveCount(3);
  await page.locator('.step[data-i="6"]').click();
  await expect(metals.nth(0)).toContainText('Co(II) · d⁷');
  await expect(metals.nth(1)).toContainText('Cr(III) · d³');
  await page.locator('[data-layer="spect"]').uncheck();
  await page.locator('[data-layer="spect"]').check();
  await expect(page.locator('#ovTitle .simp')).toBeVisible();
  // a reaction without metal states shows none of this
  await openReaction(page, 'substitution', 'sn2');
  await expect(page.locator('#mtSec')).toBeHidden();
  await expect(page.locator('#chSpect')).toBeHidden();
  // orbital diagram: seven sets, 18 electrons at d6, a click selects the set
  await page.goto('./#/inorganic/ligand-field/ligand-field-mo');
  const ready = () => page.waitForFunction(() => window.__KN__?.ready === true);
  await ready();
  await expect(page.locator('.mmsvg .ml')).toHaveCount(7);
  await expect(page.locator('.mmsvg .el')).toHaveCount(18);
  await page.locator('.mmsvg .ml[data-mo="1t2g"]').click();
  await expect(page.locator('.kparams select[data-p="mo"]')).toHaveValue('1t2g');
  await expect(page.locator('#kconcl')).toContainText('非键');
  await page.locator('.gsearch input').first().fill('Taube');
  await expect(page.locator('.gsearch .hit').first()).toHaveAttribute('href', '#/inorganic/electron-transfer/inner-sphere');
  w.check();
});

test('three-centre bonds: legend per kind, half charges, hidden elsewhere', async ({ page }) => {
  const w = watchErrors(page);
  await openReaction(page, 'main-group-substitution', 'diborane-cleavage', 'inorganic');
  await expect(page.locator('#lgTc')).toHaveText('三中心二电子键');
  await openReaction(page, 'main-group-substitution', 'xenon-fluoride-cation', 'inorganic');
  await expect(page.locator('#lgTc')).toHaveText('三中心四电子键');
  await openReaction(page, 'main-group-substitution', 'boron-hydrolysis', 'inorganic');
  await expect(page.locator('#lgTc')).toBeHidden();
  w.check();
});

test('links: legend per kind (η, metal–metal), hidden elsewhere, spectator ring can be hidden', async ({ page }) => {
  const w = watchErrors(page);
  await openReaction(page, 'isomerization', 'alkene-rotation', 'inorganic');
  await expect(page.locator('#lgLn')).toHaveText('η 配位');
  await page.locator('#chSpect').click();
  await openReaction(page, 'isomerization', 'carbonyl-scrambling', 'inorganic');
  await expect(page.locator('#lgLn')).toContainText('金属–金属键');
  await expect(page.locator('#lgLn .ln.lk')).toHaveCount(2);
  await openReaction(page, 'addition', 'hx-addition');
  await expect(page.locator('#lgLn')).toBeHidden();
  w.check();
});

test('excited states: levels, photon and radiationless arrows in the profile, vertical marker, state line, thermal branch without them', async ({ page }) => {
  const w = watchErrors(page);
  await openReaction(page, 'photochemistry', 'carbonyl-photosubstitution', 'inorganic');
  await expect(page.locator('#prof .pt.ex')).toHaveCount(3);
  await expect(page.locator('#prof .exw[data-via="hv"]')).toHaveCount(1);
  await expect(page.locator('#prof .exw[data-via="ic"]')).toHaveCount(2);
  await expect(page.locator('#prof .pt.ex').first()).toContainText('¹T₁ᵤ');
  await expect(page.locator('#prof svg')).toHaveAttribute('aria-label', /吸收光子.*激发态 MLCT.*内转换/);
  await expect(page.locator('#profEx')).toBeVisible();
  const mark = async () => {
    const m = page.locator('#prof .pmark');
    return { x: Number(await m.getAttribute('cx')), y: Number(await m.getAttribute('cy')) };
  };
  // ground state: no state line; the photon badge is shown
  await page.locator('.step[data-i="0"]').click();
  await expect(page.locator('#ovPhoto')).toBeVisible();
  await expect(page.locator('#ovMetal .exs')).toHaveCount(0);
  const ground = await mark();
  // half-way up the photon arrow the marker is already under the excited level
  const [t0, t1] = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('#ticks i')].slice(0, 2).map((e) => parseFloat(e.style.left) / 100));
  await page.locator('#tl').evaluate((el, f) => {
    const i = el as HTMLInputElement;
    i.value = String(Number(i.max) * f);
    i.dispatchEvent(new Event('input', { bubbles: true }));
  }, (t0 + t1) / 2);
  const half = await mark();
  await page.locator('.step[data-i="1"]').click();
  const excited = await mark();
  expect(Math.abs(half.x - excited.x)).toBeLessThan(0.2);
  expect(half.y).toBeLessThan(ground.y - 10);
  expect(half.y).toBeGreaterThan(excited.y + 10);
  await expect(page.locator('#ovMetal .exs')).toContainText('激发态 ¹T₁ᵤ');
  // a click on a level jumps to its keyframe
  await page.locator('#prof .pt.ex').nth(1).click();
  await expect(page.locator('#ovMetal .exs')).toContainText('¹T₂g');
  // heat: another profile, with a rate-determining step and no excited states
  await page.locator('#factors .fac').first().locator('.opt').nth(2).click();
  await expect(page.locator('#prof .pt.ex')).toHaveCount(0);
  await expect(page.locator('#prof .rdsl')).toHaveText('决速步（RDS）');
  await expect(page.locator('#profEx')).toBeHidden();
  // reactions without excited states are drawn as before
  await openReaction(page, 'addition', 'hx-addition');
  await expect(page.locator('#prof .exw')).toHaveCount(0);
  await expect(page.locator('#profEx')).toBeHidden();
  w.check();
});

test('branches: the profile, its markers and the conclusion belong to the branch shown', async ({ page }) => {
  const w = watchErrors(page);
  // a branch with other steps: its own curve, no comparison with the default one
  await openReaction(page, 'organometallic-steps', 'hieber-base', 'inorganic');
  await expect(page.locator('#prof .pt')).toHaveCount(5);
  await page.locator('#factors .fac').first().locator('.opt').nth(1).click();
  await expect(page.locator('#prof .pt')).toHaveCount(9);
  await expect(page.locator('#prof .base')).toHaveCount(0);
  await expect(page.locator('#concl')).toContainText('这条路径的步骤与默认路径不同');
  // the same steps at other energies: the default curve stays as a dashed line
  await openReaction(page, 'organometallic-steps', 'alkene-insertion', 'inorganic');
  await page.locator('#factors .fac').first().locator('.opt').nth(1).click();
  await expect(page.locator('#prof .base')).toHaveCount(1);
  await expect(page.locator('#concl')).toContainText('决速步能垒');
  w.check();
});

test('default view shows every atom: cycle diagram, branch switch, folded panel; a turned view is kept', async ({ page }) => {
  const w = watchErrors(page);
  await page.setViewportSize({ width: 1500, height: 860 });
  type D = { outside: number; variant: string };
  const outside = () => page.evaluate(() => (window as unknown as { __CU__: D }).__CU__.outside);
  // the cycle diagram widens the right panel just before the scene is loaded
  await openReaction(page, 'main-group-redox', 'hydrogen-chlorine', 'inorganic');
  await expect.poll(outside).toBe(0);
  // a branch with a different extent
  await openReaction(page, 'main-group-redox', 'no2-water', 'inorganic');
  await page.locator('#factors .fac').first().locator('.opt').nth(1).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __CU__: D }).__CU__.variant)).toBe('sym');
  await expect.poll(outside).toBe(0);
  await page.locator('#foldL').click();
  await expect.poll(outside).toBe(0);
  // narrow stage: the legend sits at the bottom and covers no atom
  await openReaction(page, 'small-molecule-catalysis', 'water-oxidation', 'inorganic');
  await expect.poll(outside).toBe(0);
  // zoomed in by the user: the resize does not undo it
  await page.locator('#gl canvas').hover();
  for (let i = 0; i < 6; i++) await page.mouse.wheel(0, -300);
  await expect.poll(outside).toBeGreaterThan(0);
  await page.setViewportSize({ width: 1480, height: 860 });
  await page.waitForTimeout(400);
  expect(await outside()).toBeGreaterThan(0);
  w.check();
});

test('solvated electron: legend entry, unpaired electron moves from sodium to the solvent', async ({ page }) => {
  const w = watchErrors(page);
  await openReaction(page, 'main-group-redox', 'solvated-electron', 'inorganic');
  await expect(page.locator('#lgE')).toBeVisible();
  await page.locator('.step[data-i="2"]').click();
  await expect(page.locator('#netq')).toContainText('0');
  await openReaction(page, 'main-group-redox', 'peroxide-iodide', 'inorganic');
  await expect(page.locator('#lgE')).toBeHidden();
  // **bold** in the notes is rendered, not shown as asterisks
  await openReaction(page, 'electron-transfer', 'fenton', 'inorganic');
  await expect(page.locator('#caveats b .disp')).toHaveText('存在争议');
  await expect(page.locator('#caveats')).not.toContainText('**');
  await openReaction(page, 'main-group-redox', 'peroxide-iodide', 'inorganic');
  // a source without a volume number leaves no empty field
  await expect(page.locator('#sources')).not.toContainText(', ,');
  w.check();
});

test('knowledge pilots: Hückel aromaticity and CIP R/S give the textbook answers', async ({ page }) => {
  const w = watchErrors(page);
  const ready = () => page.waitForFunction(() => window.__KN__?.ready === true);
  const setRange = async (id: string, v: string) => {
    await page.locator(`.kparams [data-p="${id}"]`).evaluate((i, val) => {
      (i as HTMLInputElement).value = val;
      i.dispatchEvent(new Event('input', { bubbles: true }));
    }, v);
    await page.waitForTimeout(200);
    await ready();
  };
  await page.goto('./#/organic/structure-bonding/aromaticity');
  await ready();
  type H = { electrons: number; cls: string; unpaired: number; eRing: number; eChain: number; nodalPlanes: number };
  const hk = () => page.evaluate(() => window.__KN__!.viz() as unknown as H);
  // benzene: 6 electrons, closed shell, 8β; one level per vertex of the Frost hexagon
  let d = await hk();
  expect(d).toMatchObject({ electrons: 6, cls: '4n+2', unpaired: 0 });
  expect(d.eRing).toBeCloseTo(8, 6);
  await expect(page.locator('#kconcl')).toContainText('闭壳层');
  await expect(page.locator('#kside tbody tr')).toHaveCount(6);
  // cyclobutadiene: open shell, higher than butadiene by 0.472|β|
  await setRange('n', '4');
  d = await hk();
  expect(d).toMatchObject({ electrons: 4, cls: '4n', unpaired: 2 });
  expect(d.eRing - d.eChain).toBeCloseTo(-0.472, 3);
  await expect(page.locator('#kconcl')).toContainText('开壳层');
  // cyclopentadienyl anion and tropylium: 6 electrons
  await setRange('n', '5');
  await setRange('q', '-1');
  expect((await hk()).cls).toBe('4n+2');
  await setRange('n', '7');
  await setRange('q', '1');
  expect((await hk()).cls).toBe('4n+2');
  // highest orbital of benzene: three nodal planes
  await setRange('n', '6');
  await setRange('q', '0');
  await setRange('mo', '6');
  expect((await hk()).nodalPlanes).toBe(3);
  await expect(page.locator('#ovHint')).toBeHidden();
  // search finds knowledge items by English name, with the part in the location
  await page.locator('.gsearch input').fill('aromaticity');
  await expect(page.locator('.gsearch .hit').first()).toContainText('知识');

  await page.goto('./#/organic/stereochemistry/chirality-cip');
  await ready();
  type M = { centres: { descriptor: string; ranks: string[] }[] };
  const m3 = () => page.evaluate(() => window.__KN__!.viz() as unknown as M);
  expect((await m3()).centres[0]).toMatchObject({ descriptor: 'R', ranks: ['Br', 'Cl', 'F', 'H'] });
  await page.locator('.kparams [data-a="mirror"]').click();
  await ready();
  expect((await m3()).centres[0].descriptor).toBe('S');
  await page.locator('.kparams [data-a="swap"]').click();
  await ready();
  expect((await m3()).centres[0].descriptor).toBe('R');
  await expect(page.locator('#kconcl')).toContainText('两次反转');
  // L-alanine is S, D-glyceraldehyde is R
  await page.locator('.kparams [data-a="mirror"]').click();
  await ready();
  await page.locator('.kparams [data-a="swap"]').click();
  await ready();
  await page.locator('.kparams [data-p="mol"]').selectOption('alanine');
  await ready();
  await page.waitForTimeout(200);
  expect((await m3()).centres[0].descriptor).toBe('S');
  await page.locator('.kparams [data-p="mol"]').selectOption('glyceraldehyde');
  await page.waitForTimeout(200);
  await ready();
  expect((await m3()).centres[0].descriptor).toBe('R');
  await expect(page.locator('#kside')).toContainText('C (O, O, H)');
  await page.locator('.kparams [data-p="look"]').setChecked(true);
  await page.waitForTimeout(200);
  await ready();
  await page.screenshot({ path: join(SHOTS, 'knowledge-cip-look.png') });
  w.check();
});

test('knowledge batch 1: hybrids, overlap, hyperconjugation and Hückel chains give the textbook answers', async ({ page }) => {
  const w = watchErrors(page);
  const ready = () => page.waitForFunction(() => window.__KN__?.ready === true);
  const viz = () => page.evaluate(() => window.__KN__!.viz() as Record<string, unknown>);
  const setP = async (id: string, v: string | boolean) => {
    const el = page.locator(`.kparams [data-p="${id}"]`);
    if (typeof v === 'boolean') await el.setChecked(v);
    else if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(v);
    else
      await el.evaluate((i, val) => {
        (i as HTMLInputElement).value = val;
        i.dispatchEvent(new Event('input', { bubbles: true }));
      }, v);
    await page.waitForTimeout(250);
    await ready();
  };
  await page.goto('./#/organic/structure-bonding/hybrid-orbitals');
  await ready();
  for (const [k, a] of [['sp3', 109.47], ['sp2', 120], ['sp', 180]] as const) {
    await setP('hyb', k);
    expect((await viz()).angle as number).toBeCloseTo(a, 2);
  }
  await page.goto('./#/organic/structure-bonding/sigma-pi');
  await ready();
  expect((await viz()).S as number).toBeCloseTo(0.27, 2);
  await setP('kind', 'sp3-sigma');
  expect((await viz()).S as number).toBeGreaterThan(0.65);
  await setP('kind', 'ss');
  await setP('d', '0.74');
  expect((await viz()).S as number).toBeCloseTo(0.753, 2);
  await page.goto('./#/organic/structure-bonding/hyperconjugation');
  await ready();
  const s1 = (await viz()).stabilization as number;
  await setP('theta', '47');
  expect((await viz()).stabilization as number).toBeCloseTo(s1, 9);
  await setP('species', 'radical');
  expect((await viz()).stabilization as number).toBeCloseTo(s1 / 2, 9);
  await page.goto('./#/organic/structure-bonding/allyl-delocalization');
  await ready();
  expect((await viz()).charges as number[]).toEqual([expect.closeTo(0.5, 6), expect.closeTo(0, 6), expect.closeTo(0.5, 6)]);
  await page.goto('./#/organic/structure-bonding/huckel-polyenes');
  await ready();
  expect((await viz()).bondOrders as number[]).toEqual([expect.closeTo(0.894, 3), expect.closeTo(0.447, 3), expect.closeTo(0.894, 3)]);
  await setP('pop', true);
  await page.screenshot({ path: join(SHOTS, 'knowledge-butadiene-pop.png') });
  w.check();
});

test('knowledge batch 2: heteroaromatics, FMO, pKa, stereoisomers and projections give the textbook answers', async ({ page }) => {
  const w = watchErrors(page);
  const ready = () => page.waitForFunction(() => window.__KN__?.ready === true);
  const viz = () => page.evaluate(() => window.__KN__!.viz() as Record<string, unknown>);
  const setP = async (id: string, v: string | boolean) => {
    const el = page.locator(`.kparams [data-p="${id}"]`);
    if (typeof v === 'boolean') await el.setChecked(v);
    else if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(v);
    else
      await el.evaluate((i, val) => {
        (i as HTMLInputElement).value = val;
        i.dispatchEvent(new Event('input', { bubbles: true }));
      }, v);
    await page.waitForTimeout(300);
    await ready();
  };
  const act = async (id: string) => {
    await page.locator(`.kparams [data-a="${id}"]`).click();
    await page.waitForTimeout(200);
    await ready();
  };
  // pyridine: N δ−, LUMO below benzene; pyrrole: N δ+, HOMO above benzene
  await page.goto('./#/organic/structure-bonding/heteroaromatics');
  await ready();
  let d = await viz();
  expect((d.charges as number[])[0]).toBeLessThan(0);
  expect(d.lumoX as number).toBeGreaterThan(-1);
  await setP('mol', 'pyrrole');
  d = await viz();
  expect((d.charges as number[])[0]).toBeGreaterThan(0);
  expect(d.homoX as number).toBeLessThan(1);
  // FMO: smaller gap → more stabilization; four electrons → repulsion
  await page.goto('./#/organic/structure-bonding/frontier-orbitals');
  await ready();
  const e1 = (await viz()).dE as number;
  await setP('gap', '0.5');
  expect((await viz()).dE as number).toBeLessThan(e1);
  await setP('electrons', '4');
  expect((await viz()).dE as number).toBeGreaterThan(0);
  // pKa: Ka ratios follow from the pKa values
  await page.goto('./#/organic/acids-bases/pka-factors');
  await ready();
  await setP('factor', 'resonance');
  await setP('pick', '3');
  d = await viz();
  expect(d.acid).toBe('acetic');
  expect(Math.log10(d.ratio as number)).toBeCloseTo(15.93 - 4.76, 6);
  await page.screenshot({ path: join(SHOTS, 'knowledge-pka.png') });
  // stereoisomers: one centre inverted → diastereomer; tartaric acid (R,S) is meso, 3 stereoisomers in all
  await page.goto('./#/organic/stereochemistry/stereoisomers');
  await ready();
  expect((await viz()).isomers).toBe(4);
  await act('inv0');
  expect((await viz()).relation).toBe('diastereomer');
  await act('inv1');
  expect((await viz()).relation).toBe('enantiomer');
  await setP('mol', 'tartaric-acid');
  await act('inv0');
  d = await viz();
  expect(d.meso).toBe(true);
  expect(d.isomers).toBe(3);
  await page.screenshot({ path: join(SHOTS, 'knowledge-meso.png') });
  // projections: D-glyceraldehyde has OH on the right; mirror puts it on the left; butane rotated by 120° is gauche
  await page.goto('./#/organic/stereochemistry/structure-projections');
  await ready();
  expect((await viz()).fischer).toEqual([['H', 'OH']]);
  await act('mirror');
  expect((await viz()).fischer).toEqual([['OH', 'H']]);
  await setP('mol', 'butane');
  await setP('view', 'newman');
  await setP('rot', '120');
  expect((await viz()).dihedral as number).toBeCloseTo(60, 0);
  await page.screenshot({ path: join(SHOTS, 'knowledge-newman.png') });
  await setP('view', 'wedge');
  await setP('mol', 'tartaric-acid');
  await setP('view', 'wedge');
  await page.waitForFunction(() => (window.__KN__!.viz() as { wedge: boolean }).wedge === true);
  w.check();
});

test('knowledge batch 3: prochirality, conformations, ring strain and the Hammond postulate give the textbook answers', async ({ page }) => {
  const w = watchErrors(page);
  const ready = () => page.waitForFunction(() => window.__KN__?.ready === true);
  const viz = () => page.evaluate(() => window.__KN__!.viz() as Record<string, unknown>);
  const setP = async (id: string, v: string | boolean) => {
    const el = page.locator(`.kparams [data-p="${id}"]`);
    if (typeof v === 'boolean') await el.setChecked(v);
    else if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(v);
    else
      await el.evaluate((i, val) => {
        (i as HTMLInputElement).value = val;
        i.dispatchEvent(new Event('input', { bubbles: true }));
      }, v);
    await page.waitForTimeout(300);
    await ready();
  };
  const act = async (id: string) => {
    await page.locator(`.kparams [data-a="${id}"]`).click();
    await page.waitForTimeout(200);
    await ready();
  };
  // hydride on the Re face of acetophenone → (S)-1-phenylethanol; Si face → (R)
  await page.goto('./#/organic/stereochemistry/prochirality');
  await ready();
  await act('addRe');
  expect(((await viz()).centres as { descriptor: string }[])[0].descriptor).toBe('S');
  await act('addSi');
  expect(((await viz()).centres as { descriptor: string }[])[0].descriptor).toBe('R');
  await page.screenshot({ path: join(SHOTS, 'knowledge-prochiral-si.png') });
  await setP('mol', 'ethanol');
  expect(((await viz()).proR as number[]).length).toBe(1);
  // butane: anti is the minimum and about 70 % at 298 K; gauche at 60°
  await page.goto('./#/organic/conformation/acyclic-conformations');
  await ready();
  let d = await viz();
  expect(d.E as number).toBeCloseTo(0, 6);
  expect((d.pops as Record<string, number>).anti).toBeGreaterThan(0.6);
  await setP('phi', '60');
  expect((await viz()).E as number).toBeCloseTo(3.8, 1);
  // methylcyclohexane: about 95 % equatorial at 298 K; tert-butyl almost completely
  await page.goto('./#/organic/conformation/cyclohexane');
  await ready();
  expect((await viz()).eq as number).toBeCloseTo(0.95, 2);
  await act('flip');
  expect((await viz()).flip).toBe(true);
  await setP('sub', 'tbu');
  expect((await viz()).eq as number).toBeGreaterThan(0.999);
  await page.screenshot({ path: join(SHOTS, 'knowledge-cyclohexane-flip.png') });
  // ring strain: cyclopropane ≈ 115 kJ/mol, cyclohexane ≈ 0
  await page.goto('./#/organic/conformation/ring-strain');
  await ready();
  expect((await viz()).strain as number).toBeCloseTo(115.5, 0);
  await setP('n', '6');
  expect(Math.abs((await viz()).strain as number)).toBeLessThan(1);
  // Hammond: a stronger new bond (exothermic) gives an earlier transition state and a lower barrier
  await page.goto('./#/organic/physical-organic/energy-surfaces');
  await ready();
  d = await viz();
  expect(d.late as number).toBeCloseTo(0.5, 3);
  await setP('delta', '0.2');
  const ex = await viz();
  expect(ex.late as number).toBeLessThan(0.3);
  expect(ex.Ea as number).toBeLessThan(d.Ea as number);
  await setP('delta', '-0.2');
  expect((await viz()).late as number).toBeGreaterThan(0.7);
  await page.screenshot({ path: join(SHOTS, 'knowledge-pes-late.png') });
  w.check();
});

test('knowledge batch 4: Curtin–Hammett, Hammett, isotope effects, stereoelectronics and Woodward–Hoffmann give the textbook answers', async ({ page }) => {
  const w = watchErrors(page);
  const ready = () => page.waitForFunction(() => window.__KN__?.ready === true);
  const viz = () => page.evaluate(() => window.__KN__!.viz() as Record<string, unknown>);
  const setP = async (id: string, v: string | boolean) => {
    const el = page.locator(`.kparams [data-p="${id}"]`);
    if (typeof v === 'boolean') await el.setChecked(v);
    else if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(v);
    else
      await el.evaluate((i, val) => {
        (i as HTMLInputElement).value = val;
        i.dispatchEvent(new Event('input', { bubbles: true }));
      }, v);
    await page.waitForTimeout(300);
    await ready();
  };
  // Curtin–Hammett: fast interconversion → ratio = exp(−ΔΔG‡/RT); slow → conformer ratio
  await page.goto('./#/organic/physical-organic/curtin-hammett');
  await ready();
  let d = await viz();
  expect((d.ratio as number) / (d.chLimit as number)).toBeCloseTo(1, 2);
  await setP('barrier', '115');
  d = await viz();
  expect((d.ratio as number) / (d.quenchLimit as number)).toBeCloseTo(1, 2);
  await page.screenshot({ path: join(SHOTS, 'knowledge-curtin-hammett.png') });
  // Hammett: benzoic acid, p-NO₂: log(K/K₀) = σp = 0.78; cumyl chloride uses σ⁺ (p-OCH₃: ρσ⁺ = +3.5)
  await page.goto('./#/organic/physical-organic/hammett');
  await ready();
  expect((await viz()).log as number).toBeCloseTo(0.78, 6);
  await setP('rx', 'cumyl');
  await setP('sub', 'OCH3');
  expect((await viz()).log as number).toBeCloseTo(-4.54 * -0.78, 6);
  await page.screenshot({ path: join(SHOTS, 'knowledge-hammett-cumyl.png') });
  // KIE: about 7 for a symmetric transition state at 298 K, 1 when the stretch survives
  await page.goto('./#/organic/physical-organic/kinetic-isotope-effect');
  await ready();
  expect((await viz()).ratio as number).toBeGreaterThan(6.5);
  await setP('x', '0');
  expect((await viz()).ratio as number).toBeCloseTo(1, 6);
  // stereoelectronics: antiperiplanar best, orthogonal zero
  await page.goto('./#/organic/physical-organic/stereoelectronics');
  await ready();
  const anti = (await viz()).stabilization as number;
  await setP('theta', '90');
  expect((await viz()).stabilization as number).toBeCloseTo(0, 9);
  await setP('theta', '0');
  expect((await viz()).stabilization as number).toBeLessThan(anti);
  // Woodward–Hoffmann: 4π thermal conrotatory, photochemical disrotatory; 6π thermal disrotatory
  await page.goto('./#/organic/physical-organic/woodward-hoffmann');
  await ready();
  d = await viz();
  expect(d.allowed).toBe('con');
  expect(d.bonding).toBe(true);
  await setP('mode', 'dis');
  expect((await viz()).bonding).toBe(false);
  await setP('light', 'photo');
  expect((await viz()).allowed).toBe('dis');
  await setP('n', '6');
  await setP('light', 'thermal');
  expect((await viz()).allowed).toBe('dis');
  await page.screenshot({ path: join(SHOTS, 'knowledge-wh-6pi.png') });
  w.check();
});

test('knowledge batch 5: NMR, IR, MS and electron counting give the textbook answers', async ({ page }) => {
  const w = watchErrors(page);
  const ready = () => page.waitForFunction(() => window.__KN__?.ready === true);
  const viz = () => page.evaluate(() => window.__KN__!.viz() as Record<string, unknown>);
  const setP = async (id: string, v: string | boolean) => {
    const el = page.locator(`.kparams [data-p="${id}"]`);
    if (typeof v === 'boolean') await el.setChecked(v);
    else if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(v);
    else
      await el.evaluate((i, val) => {
        (i as HTMLInputElement).value = val;
        i.dispatchEvent(new Event('input', { bubbles: true }));
      }, v);
    await page.waitForTimeout(300);
    await ready();
  };
  // ¹H NMR: ethyl acetate 3 + 2 + 3 = 8 H; quartet + triplet + singlet = 8 lines
  await page.goto('./#/organic/structure-determination/proton-nmr');
  await ready();
  let d = await viz();
  expect(d.total as number).toBeCloseTo(8, 9);
  expect(d.lines).toBe(8);
  await expect(page.locator('#kconcl')).toContainText('q');
  await page.screenshot({ path: join(SHOTS, 'knowledge-1h-nmr.png') });
  // ¹³C DEPT-135 of 2-butanone: C=O absent, one CH₂ negative
  await page.goto('./#/organic/structure-determination/carbon-nmr');
  await ready();
  await setP('dept', 'dept135');
  d = await viz();
  expect(d.shown).toBe(3);
  expect(d.negative).toBe(1);
  // IR: CO₂ symmetric stretch inactive; C–H band moves on deuteration
  await page.goto('./#/organic/structure-determination/ir-modes');
  await ready();
  const ch = (await viz()).centre as number;
  await setP('deut', true);
  expect(ch / ((await viz()).centre as number)).toBeCloseTo(1.37, 1);
  await setP('view', 'modes');
  await setP('mm', 'co2');
  expect((await viz()).active).toBe(false);
  await page.screenshot({ path: join(SHOTS, 'knowledge-ir-co2.png') });
  // MS: 2-hexanone McLafferty ion at m/z 58; chlorobenzene M+2/M ≈ 0.32
  await page.goto('./#/organic/structure-determination/mass-spec');
  await ready();
  expect((await viz()).mz).toBe(58);
  await setP('mol', 'chlorobenzene');
  await setP('pick', '1');
  expect((await viz()).m2 as number).toBeCloseTo(0.32, 2);
  await page.screenshot({ path: join(SHOTS, 'knowledge-ms-chlorobenzene.png') });
  // electron counting: ferrocene 18 e, Fe(II) d6 by both methods; Wilkinson 16 e
  await page.goto('./#/organic/organometallic-concepts/electron-counting');
  await ready();
  await setP('step', '1');
  d = await viz();
  expect(d.covalent).toBe(18);
  expect(d.ox).toBe(2);
  await setP('method', 'ionic');
  expect((await viz()).ionic).toBe(18);
  await setP('cx', 'wilkinson');
  await setP('step', '2');
  expect((await viz()).covalent).toBe(16);
  await page.screenshot({ path: join(SHOTS, 'knowledge-electron-count.png') });
  w.check();
});
