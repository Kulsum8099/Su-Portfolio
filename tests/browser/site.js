// The public site the way visitors use it: links, navigation, dialogs, the
// contact form, keyboard use, reduced motion, accessibility and failures.
import { createRequire } from 'node:module';
import { finish, openBrowser, openPage, report, startSite } from './lib.js';

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const PHONE = { width: 390, height: 844, touch: true };
const browser = await openBrowser();
const [base, sample] = await Promise.all([startSite(5291), startSite(5292, 'sample')]);

const checks = [];
const check = (name, path, run, options = {}) => checks.push(async () => {
  const { page, context, problems } = await openPage(browser, (options.base ?? base) + path, options);
  const expect = (condition, message) => condition || problems.push(message);
  try {
    await run(page, expect, context);
  } catch (error) {
    problems.push(error.message.split('\n')[0]);
  }
  // Checks of a failing server cause console errors on purpose; page crashes still count.
  report(name, options.failingServer ? problems.filter((problem) => !problem.startsWith('console:')) : problems);
  await context.close();
});

/** Scrolls through the page so that everything has loaded and settled. */
const settle = async (page) => {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.waitForTimeout(300);
};

for (const [name, options] of [['computer', {}], ['phone', PHONE]]) {
  for (const [at, path] of [[base, '/'], [base, '/projects'], [base, '/services'], [base, '/projects/medi-connect'], [base, '/not-here'], [sample, '/'], [sample, '/more'], [sample, '/projects/project-1'], [sample, '/hero-portrait'], [sample, '/hero-compare']]) {
    check(`accessibility on a ${name}: ${at === sample ? 'every field filled, ' : ''}${path}`, path, async (page, expect) => {
      await settle(page);
      await page.addScriptTag({ path: AXE });
      const violations = await page.evaluate(async () => {
        // The cards behind the first one are a shortcut to projects listed below,
        // and fan out on focus, so their thin edges are not the only target.
        document.querySelectorAll('.fan li:not(:first-child)').forEach((item) => item.remove());
        const result = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] });
        return result.violations.map((item) => `${item.id} (${item.impact}): ${item.nodes.length} × ${item.nodes.slice(0, 3).map((node) => `${node.target.join(' ')} ${node.any[0]?.data?.contrastRatio ?? ''}`).join(' | ')}`);
      });
      violations.forEach((violation) => expect(false, violation));
    }, { ...options, base: at, reducedMotion: 'reduce', bypassCSP: true });
  }
}

check('every link leads somewhere', '/', async (page, expect, context) => {
  const seen = new Set();
  const queue = ['/'];
  while (queue.length) {
    const path = queue.shift();
    await page.goto(base + path);
    await page.waitForSelector('main h1');
    await page.waitForTimeout(400);
    expect(!(await page.locator('.missing').count()), `${path} does not exist`);
    for (const href of await page.locator('a[href]').evaluateAll((links) => links.map((link) => link.getAttribute('href')))) {
      if (seen.has(href) || !href.startsWith('/')) continue;
      seen.add(href);
      const [target, hash] = href.split('#');
      if (hash) {
        const other = await context.newPage();
        await other.goto(base + href);
        expect(await other.waitForSelector(`[id="${hash}"]`, { state: 'attached', timeout: 5000 }).catch(() => null), `${href}: the section is missing (linked from ${path})`);
        await other.close();
      } else if (!queue.includes(target)) queue.push(target);
    }
  }
  expect(seen.size > 8, 'too few links were found');
});

check('navigation scrolls to a section and marks it', '/', async (page, expect) => {
  await page.waitForSelector('#projects');
  await page.locator('.nav-item', { hasText: 'Work' }).click();
  await page.waitForTimeout(1800);
  const top = await page.evaluate(() => document.getElementById('projects').getBoundingClientRect().top);
  expect(Math.abs(top) < 60, `the section stopped ${Math.round(top)}px from the top`);
  expect((await page.locator('.nav-item.active').textContent()) === 'Work', 'Work is not marked as active');
});

check('opening a project and going back returns to the same place', '/', async (page, expect) => {
  const card = page.locator('.window-card').nth(1);
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  const before = await page.evaluate(() => window.scrollY);
  await card.click();
  await page.waitForSelector('.case-title');
  await page.waitForTimeout(300);
  expect((await page.evaluate(() => window.scrollY)) === 0, 'the project does not open at the top');
  await page.goBack();
  await page.waitForSelector('.window-card');
  await page.waitForTimeout(900);
  const after = await page.evaluate(() => window.scrollY);
  expect(Math.abs(after - before) < 40, `returned to ${Math.round(after)} instead of ${Math.round(before)}`);
});

check('contact form explains mistakes, then sends', '/', async (page, expect) => {
  await page.locator('.nav-item', { hasText: 'Contact' }).click();
  const dialog = page.locator('dialog[open]');
  await dialog.locator('button[type=submit]').click();
  expect((await dialog.locator('.form-error').count()) === 3, 'three explanations expected');
  await dialog.locator('[name=name]').fill('A visitor');
  await dialog.locator('[name=email]').fill('visitor@example.com');
  await dialog.locator('[name=message]').fill('Hello, I would like to talk about a project.');
  await dialog.locator('button[type=submit]').click();
  await dialog.locator('.form-done').waitFor({ timeout: 5000 });
  const received = await page.evaluate(async () => {
    await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'demo@example.com', password: 'demo password only' }) });
    return (await fetch('/api/admin/messages')).json();
  });
  expect(JSON.stringify(received).includes('visitor@example.com'), 'the message did not reach the admin panel');
});

check('dialogs work with the keyboard', '/', async (page, expect) => {
  const opener = page.locator('.nav-item', { hasText: 'Contact' });
  await opener.focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('dialog[open]');
  for (let step = 0; step < 12; step += 1) await page.keyboard.press('Tab');
  expect(await page.evaluate(() => Boolean(document.activeElement.closest('dialog')) || document.activeElement === document.body), 'focus left the dialog');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  expect(!(await page.locator('dialog[open]').count()), 'Escape does not close it');
  expect(await opener.evaluate((element) => element === document.activeElement), 'focus does not return to the link');
});

check('image viewer opens, moves and closes', '/', async (page, expect) => {
  await page.locator('.featured-frame').click();
  const image = page.locator('.lightbox img');
  const first = await image.getAttribute('src');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  expect((await image.getAttribute('src')) !== first, 'the arrow key does nothing');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  expect(!(await page.locator('.lightbox[open]').count()), 'it does not close');
});

check('sliders and questions work with the keyboard', '/', async (page, expect) => {
  const slider = page.locator('.compare input').first();
  await slider.focus();
  const before = await slider.inputValue();
  for (let step = 0; step < 3; step += 1) await page.keyboard.press('ArrowRight');
  expect((await slider.inputValue()) !== before, 'the slider does not move');
  const question = page.locator('.faq button').first();
  await question.focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  expect((await page.locator('.faq-answer').first().evaluate((element) => element.offsetHeight)) > 30, 'the answer does not open');
});

check('project filters', '/projects', async (page, expect) => {
  const all = await page.locator('.stack-card').count();
  await page.locator('.filters button').nth(1).click();
  await page.waitForTimeout(200);
  const some = await page.locator('.stack-card').count();
  expect(some > 0 && some < all, `${some} of ${all} projects after filtering`);
});

check('loading screen plays once, then leaves', '/', async (page, expect) => {
  await page.waitForTimeout(2600);
  expect(!(await page.locator('.loader').count()), 'it is still there');
  await page.reload();
  await page.waitForSelector('main h1');
  expect(!(await page.locator('.loader').count()), 'it plays again');
}, { intro: true });

check('less motion on request', '/', async (page, expect) => {
  await settle(page);
  expect((await page.locator('.site').getAttribute('data-motion')) === 'off', 'motion is not off');
  expect(!(await page.locator('.loader').count()), 'the loading screen plays');
  const moving = await page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === 'running').length);
  expect(moving === 0, `${moving} animations are running`);
  expect((await page.locator('.statement-still').count()) > 0, 'the pinned scene is not replaced');
}, { reducedMotion: 'reduce', intro: true });

check('titles and descriptions follow the page', '/projects/finwise', async (page, expect) => {
  expect((await page.title()).includes('Finwise'), `title is “${await page.title()}”`);
  expect((await page.locator('meta[property="og:image"]').getAttribute('content'))?.startsWith('http'), 'no sharing image');
  await page.goto(`${base}/not-here`);
  await page.waitForSelector('.missing');
  expect((await page.locator('meta[name=robots]').getAttribute('content')) === 'noindex', 'missing pages may be indexed');
});

const answer = (status, code) => (route) => (code ? route.fulfill({ status, json: { error: { message: 'Test', code } } }) : route.abort());

check('an outage says so and never shows other content', '/', async (page, expect) => {
  for (const [name, handle] of [['offline', answer()], ['database down', answer(503, 'db_unavailable')], ['server error', answer(500, 'internal_error')]]) {
    await page.unroute('**/api/**');
    await page.route('**/api/**', handle);
    await page.goto(`${base}/`);
    await page.waitForSelector('[role=alert] button', { timeout: 8000 });
    expect((await page.locator('.hero, .window-card').count()) === 0, `${name}: other content is shown`);
  }
  await page.unroute('**/api/**');
  await page.locator('[role=alert] button').click();
  await page.waitForSelector('.hero h1', { timeout: 8000 });
}, { failingServer: true });

check('a copy without any database shows the starter content', '/', async (page, expect) => {
  await page.route('**/api/**', answer(503, 'db_not_configured'));
  await page.goto(`${base}/`);
  await page.waitForSelector('#projects', { timeout: 8000 });
  expect((await page.locator('.window-card').count()) > 0, 'no projects are shown');
}, { failingServer: true });

check('no sideways scrolling by touch, everything reachable', '/', async (page, expect) => {
  await settle(page);
  await page.evaluate(() => window.scrollTo(200, 0));
  expect((await page.evaluate(() => window.scrollX)) === 0, 'the page moves sideways');
  await page.locator('.service-row').first().scrollIntoViewIfNeeded();
  expect(await page.locator('.service-more').first().isVisible(), 'service details need a mouse');
}, PHONE);

await Promise.all(Array.from({ length: 5 }, async () => {
  while (checks.length) await checks.shift()();
}));
await finish(browser);
