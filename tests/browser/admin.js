// Drives the whole admin panel in a real browser.
//   node tests/browser/admin.js            starts the demo (needs `npm run build`)
//   TEST_URL=http://localhost:5060 node …  uses a demo that already runs
// Only ever point this at a demo: it writes, publishes and deletes content.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { pathToFileURL } from 'node:url';
import { BLOCKS, BLOCK_TYPES } from '../../shared/cms/blocks.js';
import { COLLECTIONS, PROFILE_FIELDS, PROJECT_FIELDS } from '../../shared/cms/collections.js';
import { emptyValues, isUsed } from '../../shared/cms/fields.js';
import { SECTIONS, SECTION_TYPES } from '../../shared/cms/sections.js';
import { SETTINGS, SETTING_GROUPS } from '../../shared/cms/settings.js';
import { finish, openBrowser, report, startSite } from './lib.js';

const DEMO = { email: 'demo@example.com', password: 'demo password only' };
const WIDTHS = [320, 390, 768, 1024, 1440];
const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
// A 2 × 2 red PNG and the smallest PDF the server accepts.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGP4z8AARAwQCgAf7gP9i18U1AAAAABJRU5ErkJggg==', 'base64');
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');

const id = (path) => `#field-${path.replace(/\./g, '-')}`;
const equal = (actual, expected, what) => {
  const [a, b] = [actual, expected].map((value) => JSON.stringify(value));
  if (a !== b) throw new Error(`${what}: expected ${b}, got ${a}`);
};
const ok = (value, what) => {
  if (!value) throw new Error(what);
};
async function until(test, what, timeout = 5000) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await test();
    if (value) return value;
    if (Date.now() > end) throw new Error(`Timed out: ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 80));
  }
}

export async function run({ browser, base, login = DEMO }) {
  const results = [];
  const consoleErrors = [];
  const signIn = async (page) => {
    if (typeof login === 'function') return login(page);
    await page.goto(`${base}/admin/login`);
    await page.fill('#login-email', login.email);
    await page.fill('#login-password', login.password);
    await page.click('button[type="submit"]');
    return page.waitForURL(`${base}/admin`);
  };
  const open = async (context) => {
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    page.on('pageerror', (error) => consoleErrors.push(`${page.url()} ${error.message}`));
    page.on('console', (message) => {
      // Refused saves and an ended session are part of the tests.
      if (message.type() === 'error' && !/status of (400|401|403|404|409)|Please sign in to continue/.test(message.text())) consoleErrors.push(`${page.url()} ${message.text()}`);
    });
    return page;
  };
  const check = async (name, page, task) => {
    try {
      const note = await task();
      results.push({ name, ok: true });
      console.log(`  ok    ${name}${note ? ` (${note})` : ''}`);
    } catch (error) {
      results.push({ name, ok: false, error: error.message });
      console.log(`  FAIL  ${name}\n        ${error.message.split('\n').slice(0, 4).join('\n        ')}`);
      if (process.env.TEST_SHOTS) await page?.screenshot({ path: `${process.env.TEST_SHOTS}/fail-${results.length}.png` }).catch(() => {});
    }
  };

  const api = (page, path, { method = 'GET', body } = {}) =>
    page.evaluate(
      async ([address, options]) => {
        const response = await fetch(address, options);
        return { status: response.status, body: response.status === 204 ? null : await response.json() };
      },
      [`/api${path}`, { method, ...(body ? { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } } : {}) }],
    );
  const read = async (page, path) => (await api(page, `/admin${path}`)).body;
  const send = async (page, method, path, body) => {
    const result = await api(page, `/admin${path}`, { method, body });
    if (result.status >= 400) throw new Error(`${method} ${path}: ${JSON.stringify(result.body)}`);
    return result.body;
  };

  const go = async (page, path) => {
    await page.goto(`${base}${path}`);
    await page.locator('main h1, main h2').first().waitFor();
  };
  const save = async (page, name = /^(Save and publish|Save changes|Save draft)$/) => {
    await page.getByRole('button', { name }).last().click();
    await page.locator('.adm-toast', { hasText: /saved|published/i }).last().waitFor();
    await page.getByRole('status').filter({ hasText: /^Saved$/ }).waitFor();
  };
  const menu = async (page, owner, item) => {
    await page.getByRole('button', { name: owner, exact: true }).first().click();
    await page.getByRole('menuitem', { name: item, exact: true }).click();
  };
  const confirm = (page, name) => page.getByRole('dialog').getByRole('button', { name, exact: true }).click();
  const entry = (page, index) => page.locator(`article[data-path$=".${index}"][data-entry]`);
  const openEntry = async (page, index) => {
    const header = entry(page, index).locator('button[aria-expanded]').first();
    if ((await header.getAttribute('aria-expanded')) === 'false') await header.click();
  };
  const choose = (scope, name) => scope.getByRole('radio', { name }).check({ force: true });
  const tab = (scope, name) => scope.getByRole('tab', { name }).click();
  const toast = (page, text) => page.locator('.adm-toast', { hasText: text }).last().waitFor();

  /** Fields that did not get an editor on the page. */
  const missing = (page, fields, prefix, variant, tabName, values = emptyValues(fields)) =>
    page.evaluate(
      (ids) => ids.filter((name) => document.querySelectorAll(name).length !== 1),
      Object.entries(fields)
        .filter(([, def]) => isUsed(def, values, variant) && (tabName === undefined || (def.tab === 'design') === (tabName === 'Design')))
        .map(([name]) => id(prefix ? `${prefix}.${name}` : name)),
    );

  const newPage = (page, title, sections = []) => send(page, 'POST', '/pages', { title, slug: '', sections }).then((data) => data.page);

  // ── Signing in ───────────────────────────────────────────────────────────
  async function access() {
    const context = await browser.newContext();
    const page = await open(context);
    await check('login: guards screens, explains errors, returns to the screen', page, async () => {
      await page.goto(`${base}/admin/projects`);
      await page.waitForURL('**/admin/login');
      if (typeof login === 'function') return signIn(page);
      await page.fill('#login-email', login.email);
      await page.fill('#login-password', 'not the password');
      await page.click('button[type="submit"]');
      await page.getByRole('alert').waitFor();
      equal(await page.inputValue('#login-password'), '', 'password after an error');
      await page.fill('#login-password', login.password);
      await page.getByRole('button', { name: 'Show password' }).click();
      equal(await page.getAttribute('#login-password', 'type'), 'text', 'shown password');
      await page.click('button[type="submit"]');
      return page.waitForURL('**/admin/projects');
    });
    await check('expired session: signs in again without losing edits', page, async () => {
      // A project of its own: other checks edit the settings at the same time.
      const { project } = await send(page, 'POST', '/projects', { title: 'Session check' });
      await go(page, `/admin/projects/${project.id}`);
      await page.fill(id('summary'), 'Typed before the session ended');
      await context.clearCookies();
      await page.keyboard.press('Control+s');
      const dialog = page.getByRole('dialog', { name: 'Your session expired' });
      await dialog.waitFor();
      await dialog.locator('input[type="password"]').fill(DEMO.password);
      await dialog.getByRole('button', { name: 'Sign in' }).click();
      await dialog.waitFor({ state: 'hidden' });
      equal(await page.inputValue(id('summary')), 'Typed before the session ended', 'the edit');
      await save(page);
      await send(page, 'DELETE', `/projects/${project.id}`);
    });
    await check('account: checks the new password', page, async () => {
      await go(page, '/admin/account');
      await page.getByRole('button', { name: 'Change password' }).click();
      equal(await page.locator('[aria-invalid="true"]').count(), 2, 'fields with a problem');
    });
    await check('sign out', page, async () => {
      await page.getByRole('main').getByRole('button', { name: 'Sign out' }).click();
      await page.waitForURL('**/admin/login');
    });
    await context.close();
  }

  // ── Settings and profile ─────────────────────────────────────────────────
  async function settings(context) {
    const page = await open(context);
    await page.goto(`${base}/admin`);
    for (const group of SETTING_GROUPS) {
      await check(`settings: ${group} shows every field and saves`, page, async () => {
        await go(page, `/admin/settings/${group}`);
        await page.locator('.panel').first().waitFor();
        equal(await missing(page, SETTINGS[group].fields), [], 'fields without an editor');
        const name = Object.keys(SETTINGS[group].fields).find((key) => ['text', 'textarea', 'range'].includes(SETTINGS[group].fields[key].type));
        const input = page.locator(id(name));
        const isRange = SETTINGS[group].fields[name].type === 'range';
        if (isRange) await input.press('ArrowRight');
        else await input.fill(`Edited ${group}`);
        const expected = isRange ? Number(await input.inputValue()) : `Edited ${group}`;
        await save(page);
        equal((await read(page, `/settings/${group}`)).data[name], expected, 'stored value');
        await page.reload();
        await input.waitFor();
        equal(await input.inputValue(), String(expected), 'value after a reload');
        return `${Object.keys(SETTINGS[group].fields).length} fields`;
      });
    }
    await check('the preview opens the popup without taking the cursor', page, async () => {
      await go(page, '/admin/settings/contact');
      await page.locator(id('title')).focus();
      await page.frameLocator('iframe').locator('dialog[open]').waitFor();
      ok(await page.evaluate((field) => document.activeElement.matches(field), id('title')), 'the cursor stays in the form');
    });
    await check('site text: search narrows the list', page, async () => {
      await go(page, '/admin/settings/text');
      const count = () => page.locator('main .panel input').count();
      const before = await until(count, 'texts');
      await page.getByRole('searchbox').fill('Client');
      await until(async () => (await count()) > 0 && (await count()) < before / 4, 'a shorter list');
    });
    await check('earlier versions: one can be opened and saved again', page, async () => {
      const { data, revision } = await read(page, '/settings/brand');
      await send(page, 'PUT', '/settings/brand', { data: { ...data, logoText: 'Second logo' }, revision });
      await go(page, '/admin/settings/brand');
      await menu(page, 'More actions', 'Earlier versions');
      await page.getByRole('dialog').getByRole('button', { name: 'Open', exact: true }).first().click();
      await until(async () => (await page.inputValue(id('logoText'))) === data.logoText, 'the earlier logo text');
      await save(page);
    });
    await check('conflict: warns, keeps editing, then either choice works', page, async () => {
      await go(page, '/admin/settings/brand');
      const change = async (logoText) => {
        const { data } = await read(page, '/settings/brand');
        await send(page, 'PUT', '/settings/brand', { data: { ...data, logoText } });
      };
      const dialog = page.getByRole('dialog', { name: 'A newer version exists' });
      const press = (name) => dialog.getByRole('button', { name }).click();
      await page.fill(id('logoText'), 'Mine');
      await change('Theirs');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await press('Keep editing');
      equal(await page.inputValue(id('logoText')), 'Mine', 'text kept');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await press('Save mine instead');
      await toast(page, 'Saved');
      equal((await read(page, '/settings/brand')).data.logoText, 'Mine', 'stored text');
      await change('Theirs again');
      await page.fill(id('logoText'), 'Mine again');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await press('Reload latest');
      await until(async () => (await page.locator(id('logoText')).count()) && (await page.inputValue(id('logoText'))) === 'Theirs again', 'the latest text');
    });
    await check('errors: summary jumps to the field, nothing is saved', page, async () => {
      await go(page, '/admin/settings/brand');
      await page.fill(id('siteName'), '');
      await page.getByRole('button', { name: 'Save changes' }).click();
      const summary = page.getByRole('alert');
      await summary.waitFor();
      await page.locator(id('logoText')).focus();
      await summary.getByRole('button').first().click();
      await until(() => page.evaluate((field) => document.activeElement.matches(field), id('siteName')), 'focus on the field');
      equal(await page.getAttribute(id('siteName'), 'aria-invalid'), 'true', 'aria-invalid');
    });
    await check('unsaved changes: asks before leaving', page, async () => {
      await page.getByRole('link', { name: 'Footer' }).first().click();
      await confirm(page, 'Keep editing');
      ok(page.url().endsWith('/brand'), 'stayed on the screen');
      await page.getByRole('link', { name: 'Footer' }).first().click();
      await confirm(page, 'Leave without saving');
      await page.waitForURL('**/settings/footer');
    });
    await check('profile: every field, a job inside a list, a PDF', page, async () => {
      await go(page, '/admin/profile');
      await page.locator(id('name')).waitFor();
      equal(await missing(page, PROFILE_FIELDS), [], 'fields without an editor');
      const before = await page.locator(`${id('awards')} [data-path]`).count();
      await page.getByRole('button', { name: 'Add award' }).click();
      await page.fill(id(`awards.${before}.title`), 'Browser test award');
      await page.locator('input[type="file"][accept="application/pdf"]').setInputFiles({ name: 'resume.pdf', mimeType: 'application/pdf', buffer: PDF });
      await page.getByRole('link', { name: /resume\.pdf/ }).waitFor();
      await save(page);
      const { profile } = await read(page, '/profile');
      equal(profile.awards.at(-1).title, 'Browser test award', 'award');
      ok(profile.resume, 'the résumé is stored');
    });
    await page.close();
  }

  // ── Pages, sections and every kind of field ──────────────────────────────
  async function pages(context) {
    const page = await open(context);
    await page.goto(`${base}/admin`);
    await check('sections: every type and layout opens with all its fields', page, async () => {
      const entries = SECTION_TYPES.flatMap((type) => Object.keys(SECTIONS[type].variants ?? { '': '' }).map((variant) => ({ type, variant, visible: false })));
      for (let at = 0; at < entries.length; at += 40) {
        const part = entries.slice(at, at + 40);
        const { id: pageId } = await newPage(page, `All sections ${at}`, part);
        await go(page, `/admin/pages/${pageId}`);
        for (const [index, { type, variant }] of part.entries()) {
          await openEntry(page, index);
          for (const name of ['Content', 'Design']) {
            await tab(entry(page, index), name);
            equal(await missing(page, SECTIONS[type].fields, `sections.${index}.data`, variant, name), [], `${type} ${variant} ${name}`);
          }
        }
        await send(page, 'DELETE', `/pages/${pageId}`);
      }
      return `${SECTION_TYPES.length} types, ${entries.length} layouts`;
    });

    await check('fields without effect stay hidden until their choice is made', page, async () => {
      const looks = [['landscape', ['backgroundImage', 'overlay']], ['custom', ['backgroundColor']], ['paper', []]];
      const { id: pageId } = await newPage(page, 'Hidden fields', looks.map(([background]) => ({ type: 'cta', visible: false, data: { background } })));
      await go(page, `/admin/pages/${pageId}`);
      for (const [index, [background, expected]] of looks.entries()) {
        await openEntry(page, index);
        await tab(entry(page, index), 'Design');
        const seen = [];
        for (const name of ['backgroundImage', 'overlay', 'backgroundColor']) {
          if (await page.locator(id(`sections.${index}.data.${name}`)).count()) seen.push(name);
        }
        equal(seen, expected, background);
      }
      await send(page, 'DELETE', `/pages/${pageId}`);
    });

    await check('fields: each kind is edited, saved and read back', page, async () => {
      const types = ['hero', 'services', 'projects', 'featuredProject', 'richText', 'video'];
      const created = await newPage(page, 'All fields', types.map((type) => ({ type, variant: 'portrait', data: { heading: 'Heading', url: 'https://vimeo.com/76979871' } })));
      const at = (type, name) => `sections.${types.indexOf(type)}.data.${name}`;
      await go(page, `/admin/pages/${created.id}`);
      const section = (type) => entry(page, types.indexOf(type));

      await openEntry(page, 0);
      await page.fill(id(at('hero', 'heading')), 'A *fresh* heading');
      await page.fill(id(at('hero', 'phraseLead')), 'I make');
      await page.fill(id(at('hero', 'circleHref')), '/services');
      const toggled = !(await page.isChecked(id(at('hero', 'showTools'))));
      await page.locator(id(at('hero', 'showTools'))).click({ force: true });
      const phrases = page.locator(id(at('hero', 'phrases')));
      await phrases.getByRole('button', { name: /^Add / }).click();
      const focused = (index) => until(() => page.evaluate((field) => document.activeElement.matches(field), id(`${at('hero', 'phrases')}.${index}`)), 'focus on the new row');
      await focused(0);
      await page.keyboard.type('first');
      await page.keyboard.press('Enter');
      await focused(1);
      await page.keyboard.type('second');
      const buttons = page.locator(id(at('hero', 'buttons')));
      await buttons.getByRole('button', { name: /^Add / }).click();
      await page.fill(id(`${at('hero', 'buttons')}.0.label`), 'Say hello');
      await page.fill(id(`${at('hero', 'buttons')}.0.href`), 'contact:open');
      await page.locator(`${id(at('hero', 'portrait'))} input[type="file"]`).setInputFiles({ name: 'red-square.png', mimeType: 'image/png', buffer: PNG });
      await page.locator(id(`${at('hero', 'portrait')}.alt`)).waitFor();
      equal(await page.inputValue(id(`${at('hero', 'portrait')}.alt`)), 'Red square', 'description from the file name');
      await tab(section('hero'), 'Design');
      const background = page.locator(id(at('hero', 'background')));
      const pick = async (control, name) => {
        if ((await control.evaluate((node) => node.tagName)) === 'SELECT') await control.selectOption(name);
        else await control.locator(`input[value="${name}"]`).check({ force: true });
      };
      await pick(background, 'landscape');
      await page.locator(id(at('hero', 'overlay'))).press('ArrowRight');
      const overlay = Number(await page.inputValue(id(at('hero', 'overlay'))));
      const choice = 'custom';
      await pick(background, choice);
      await page.fill(id(at('hero', 'backgroundColor')), '#123456');
      await page.fill(id('sections.0.anchor'), 'top');

      await openEntry(page, types.indexOf('services'));
      await page.fill(id(at('services', 'limit')), '4');
      await page.fill(id(`${at('services', 'chip')}.text`), 'Hello');
      await openEntry(page, types.indexOf('projects'));
      await pick(page.locator(id(at('projects', 'source'))), 'chosen');
      await page.locator(`${id(at('projects', 'chosen'))}-add`).selectOption({ index: 1 });
      await openEntry(page, types.indexOf('featuredProject'));
      await page.locator(id(at('featuredProject', 'project'))).selectOption({ index: 1 });
      await openEntry(page, types.indexOf('richText'));
      const body = page.locator(id(at('richText', 'body')));
      await body.fill('plain');
      await body.press('Control+a');
      await section('richText').getByRole('button', { name: 'Bold' }).click();
      await section('richText').getByRole('button', { name: 'Show result' }).click();
      await section('richText').locator('strong').waitFor();
      await openEntry(page, types.indexOf('video'));
      await page.fill(id(at('video', 'url')), 'https://youtu.be/dQw4w9WgXcQ');
      await section('video').getByText('YouTube video recognised').waitFor();
      await save(page, 'Save and publish');

      const [hero, services, projects, featured, rich, video] = (await read(page, `/pages/${created.id}`)).page.sections.map((item) => item.data);
      equal([hero.heading, hero.phraseLead, hero.circleHref, hero.showTools, hero.phrases], ['A *fresh* heading', 'I make', '/services', toggled, ['first', 'second']], 'hero');
      equal([hero.buttons[0].label, hero.buttons[0].href, hero.background, hero.backgroundColor, hero.overlay], ['Say hello', 'contact:open', choice, '#123456', overlay], 'hero design');
      ok(hero.portrait.url.startsWith('/api/images/') && hero.portrait.width === 2, 'the image is stored with its size');
      equal([services.limit, services.chip.text], [4, 'Hello'], 'services');
      ok(projects.chosen.length === 1 && featured.project, 'chosen projects');
      equal([rich.body, video.url], ['**plain**', 'https://youtu.be/dQw4w9WgXcQ'], 'text and video');
      await send(page, 'DELETE', `/pages/${created.id}`);
      return '17 kinds here, PDF under profile, icon under blocks';
    });

    await check('page: create, add, move, hide, duplicate, delete, undo', page, async () => {
      await go(page, '/admin/pages');
      await page.getByRole('button', { name: 'New page' }).click();
      await page.getByRole('dialog').getByLabel('Page name').fill('Browser test');
      await page.getByRole('button', { name: 'Create page' }).click();
      await page.getByText('This page is empty').waitFor();
      const add = async (search, name) => {
        await page.getByRole('main').getByRole('button', { name: 'Add section' }).click();
        await page.getByRole('dialog').getByRole('searchbox').fill(search);
        await page.getByRole('dialog').getByRole('button', { name }).first().click();
      };
      for (const type of ['statement', 'faqs', 'contact']) await add(SECTIONS[type].label, new RegExp(`^Add ${SECTIONS[type].label}`));
      const order = () => page.locator('article[data-entry]').evaluateAll((nodes) => nodes.map((node) => node.dataset.entry));
      const [a, b, c] = await order();
      equal((await order()).length, 3, 'sections');
      await openEntry(page, 0);
      await page.fill(id('sections.0.data.statement'), 'A clear statement');

      await page.locator('[data-handle]').first().press('ArrowDown');
      equal(await order(), [b, a, c], 'after the arrow key');
      ok(await page.evaluate(() => document.activeElement.hasAttribute('data-handle')), 'focus stays on the handle');
      await openEntry(page, 1).then(() => entry(page, 1).locator('button[aria-expanded="true"]').first().click());
      const from = await page.locator('[data-handle]').nth(2).boundingBox();
      const to = await entry(page, 0).boundingBox();
      await page.mouse.move(from.x + 10, from.y + 10);
      await page.mouse.down();
      await page.mouse.move(from.x + 10, to.y + 4, { steps: 8 });
      await page.mouse.up();
      equal(await order(), [c, b, a], 'after dragging');

      const label = (type) => `Actions for ${SECTIONS[type].label}`;
      await menu(page, label(b), 'Hide');
      await entry(page, 1).getByText('Hidden').waitFor();
      await menu(page, label(a), 'Duplicate');
      equal(await order(), [c, b, a, a], 'after duplicating');
      await menu(page, label(c), 'Delete');
      equal(await order(), [b, a, a], 'after deleting');
      await page.locator('.adm-toast').getByRole('button', { name: 'Undo' }).click();
      equal(await order(), [c, b, a, a], 'after undoing');
    });

    await check('page: draft stays private, publishing shows it, discarding drops it', page, async () => {
      const site = async () => (await api(page, `/site?v=${Date.now()}`)).body.pages.find((item) => item.slug === 'browser-test');
      await save(page, 'Save draft');
      ok(!(await site()), 'a draft page is not public');
      await save(page, 'Save and publish');
      equal((await until(site, 'the public page')).sections.length, 3, 'visible sections');
      await tab(page, 'Page settings');
      await page.fill(id('title'), 'Renamed in a draft');
      await page.keyboard.press('Control+s');
      await toast(page, 'Draft saved');
      equal((await site()).title, 'Browser test', 'public title');
      await menu(page, 'More actions', 'Discard draft');
      await confirm(page, 'Discard draft');
      await until(async () => (await page.inputValue(id('title'))) === 'Browser test', 'the published title');
    });

    await check('page preview: shows typing, and a click opens the section', page, async () => {
      await tab(page, 'Sections');
      const pane = page.getByRole('region', { name: 'Preview' });
      await pane.getByText('Opening the preview…').waitFor({ state: 'detached' });
      const frame = page.frameLocator('iframe[title="Page preview"]');
      await frame.locator('[data-section-id]').first().waitFor();
      const ids = await page.locator('article[data-entry]').evaluateAll((nodes) => nodes.map((node) => node.parentElement.dataset.key));
      const target = frame.locator(`[data-section-id="${ids[2]}"]`);
      await target.click({ position: { x: 12, y: 12 } });
      await until(async () => (await entry(page, 2).locator('button[aria-expanded]').first().getAttribute('aria-expanded')) === 'true', 'the clicked section to open');
      await page.fill(id('sections.2.data.statement'), 'Typed for the preview');
      // Words may be split up for animation.
      await until(async () => (await target.textContent()).replace(/\s+/g, '').includes('Typedforthepreview'), 'the typed text in the preview');
      for (const device of ['Phone', 'Tablet', 'Desktop']) {
        await pane.getByRole('radio', { name: device }).check({ force: true });
        await page.waitForTimeout(60);
      }
      await save(page, 'Save and publish');
    });

    await check('page errors: hidden problems are opened and focused', page, async () => {
      const created = await newPage(page, 'Errors', [{ type: 'hero', data: { heading: 'Heading' } }, { type: 'statement', data: { statement: 'Statement' } }]);
      await go(page, `/admin/pages/${created.id}`);
      await openEntry(page, 0);
      await page.locator(id('sections.0.data.buttons')).getByRole('button', { name: /^Add / }).click();
      // A row nobody filled in is dropped on saving; a half-filled one is an error.
      await page.fill(id('sections.0.data.buttons.0.href'), '/contact');
      await openEntry(page, 1);
      await tab(page.getByRole('main'), 'Page settings');
      await page.getByRole('button', { name: 'Save and publish' }).click();
      await until(() => page.evaluate(() => document.activeElement.id === 'field-sections-0-data-buttons-0-label'), 'focus on the empty button');
      await page.getByRole('alert').waitFor();
      await send(page, 'DELETE', `/pages/${created.id}`);
    });

    await check('page list: unpublish, publish, reorder, delete', page, async () => {
      await page.goto(`${base}/admin`);
      page.once('dialog', (dialog) => dialog.accept());
      await go(page, '/admin/pages');
      const row = page.locator('article', { hasText: '/browser-test' });
      await row.waitFor();
      await menu(page, 'Actions for Browser test', 'Unpublish');
      await row.getByText('Not published').waitFor();
      await menu(page, 'Actions for Browser test', 'Publish');
      await row.getByText('Public', { exact: true }).waitFor();
      await menu(page, 'Actions for Browser test', 'Move up');
      await page.waitForTimeout(300);
      const titles = (await read(page, '/pages')).pages.map((item) => item.title);
      equal(titles.indexOf('Browser test'), titles.length - 2, 'position');
      await menu(page, 'Actions for Browser test', 'Delete');
      await confirm(page, 'Delete page');
      await toast(page, 'was deleted');
      await row.waitFor({ state: 'detached' });
      await page.getByRole('button', { name: 'Actions for Home' }).click();
      equal(await page.getByRole('menuitem', { name: 'Delete' }).count(), 0, 'delete on the home page');
      await page.keyboard.press('Escape');
    });
    await page.close();
  }

  // ── Projects and case studies ────────────────────────────────────────────
  async function projects(context) {
    const page = await open(context);
    await page.goto(`${base}/admin`);
    await check('project: create, publish, case study chapter, icon', page, async () => {
      await go(page, '/admin/projects/new');
      equal(await missing(page, PROJECT_FIELDS), [], 'fields without an editor');
      await page.fill(id('title'), 'Browser test project');
      await save(page);
      await page.waitForURL(/projects\/[0-9a-f]{24}$/);
      const projectId = page.url().split('/').pop();
      await choose(page, 'Everyone');
      await tab(page, 'Case study');
      await page.getByRole('button', { name: 'Add block' }).click();
      await page.getByRole('button', { name: /^Problem statement/ }).click();
      await page.locator('article[data-entry="callout"]').waitFor();
      await openEntry(page, 1);
      await page.locator(id('blocks.1.data.icon')).click();
      await page.getByRole('searchbox', { name: 'Search icons' }).fill('rocket');
      await page.getByRole('dialog').getByRole('button', { name: 'Rocket' }).click();
      await save(page);
      const { project } = await read(page, `/projects/${projectId}`);
      equal([project.status, project.slug, project.blocks.length, project.blocks[1].data.icon], ['published', 'browser-test-project', 2, 'rocket'], 'stored project');
      equal((await api(page, '/projects/browser-test-project')).status, 200, 'public case study');
    });
    await check('blocks: every type opens with all its fields', page, async () => {
      const { project } = await send(page, 'POST', '/projects', { title: 'All blocks', blocks: BLOCK_TYPES.map((type) => ({ type, visible: false })) });
      await go(page, `/admin/projects/${project.id}`);
      await tab(page, 'Case study');
      for (const [index, type] of BLOCK_TYPES.entries()) {
        await openEntry(page, index);
        const tabs = await entry(page, index).getByRole('tab').allTextContents();
        for (const name of tabs.length ? tabs : [undefined]) {
          if (name) await tab(entry(page, index), name);
          equal(await missing(page, BLOCKS[type].fields, `blocks.${index}.data`, undefined, name), [], type);
        }
      }
      await page.getByRole('button', { name: 'Add block' }).click();
      await choose(page, 'Single blocks');
      equal(await page.getByRole('dialog').getByRole('button', { name: /^Add / }).count(), BLOCK_TYPES.length, 'blocks to choose from');
      await page.keyboard.press('Escape');
      await send(page, 'DELETE', `/projects/${project.id}`);
      return `${BLOCK_TYPES.length} types`;
    });
    await check('project list: filter, feature, move, duplicate, delete', page, async () => {
      await go(page, '/admin/projects');
      await page.getByRole('searchbox').fill('browser');
      await page.getByText(/^Showing 1 of/).waitFor();
      await page.getByRole('button', { name: 'Clear filters' }).click();
      await menu(page, 'Actions for Browser test project', 'Feature on the home page');
      await toast(page, 'is featured');
      await menu(page, 'Actions for Browser test project', 'Move up');
      await page.waitForTimeout(300);
      const list = (await read(page, '/projects')).projects;
      equal([list.at(-2).title, list.at(-2).featured], ['Browser test project', true], 'second to last');
      await menu(page, 'Actions for Browser test project', 'Duplicate');
      await page.waitForURL(/projects\/[0-9a-f]{24}$/);
      await page.getByRole('heading', { name: 'Browser test project copy' }).waitFor();
      await menu(page, 'More actions', 'Delete project');
      await confirm(page, 'Delete project');
      await page.waitForURL('**/admin/projects');
      await menu(page, 'Actions for Browser test project', 'Delete');
      await confirm(page, 'Delete project');
      await toast(page, 'was deleted');
    });
    await page.close();
  }

  // ── Services, testimonials, FAQs, files, messages ────────────────────────
  async function lists(context) {
    const page = await open(context);
    await page.goto(`${base}/admin`);
    for (const [name, { titleField, fields, singular }] of Object.entries(COLLECTIONS)) {
      await check(`${name}: create, edit, hide, move, delete`, page, async () => {
        await go(page, `/admin/content/${name}/new`);
        await page.locator(id(titleField)).waitFor();
        equal(await missing(page, fields), [], 'fields without an editor');
        for (const [field, def] of Object.entries(fields)) if (def.required) await page.fill(id(field), `Test ${field}`);
        await save(page);
        await page.waitForURL(new RegExp(`${name}/[0-9a-f]{24}$`));
        const entryId = page.url().split('/').pop();
        await page.locator(id(titleField)).fill('Test entry');
        await save(page);
        const stored = async () => (await read(page, `/collections/${name}`)).entries;
        equal((await stored()).find((item) => item.id === entryId).data[titleField], 'Test entry', 'stored title');
        await go(page, `/admin/content/${name}`);
        await menu(page, 'Actions for Test entry', 'Hide');
        await toast(page, 'Hidden from visitors');
        await menu(page, 'Actions for Test entry', 'Move up');
        await page.waitForTimeout(300);
        const list = await stored();
        equal([list.at(-2).id, list.at(-2).visible], [entryId, false], 'position and visibility');
        await menu(page, 'Actions for Test entry', 'Delete');
        await confirm(page, `Delete ${singular}`);
        await toast(page, 'Deleted.');
        ok(!(await stored()).some((item) => item.id === entryId), 'the entry is gone');
      });
    }
    await check('media: upload, describe, delete, protect files in use', page, async () => {
      await go(page, '/admin/media');
      await page.locator('main input[type="file"]').first().setInputFiles({ name: 'library-test.png', mimeType: 'image/png', buffer: PNG });
      await page.getByRole('button', { name: /^library-test\.png/ }).click();
      const dialog = page.getByRole('dialog');
      await dialog.getByLabel('Description').fill('A red square');
      await dialog.getByRole('button', { name: 'Save description' }).click();
      await toast(page, 'Description saved');
      const file = (await read(page, '/media')).files.find((item) => item.name === 'library-test.png');
      equal([file.alt, file.used], ['A red square', false], 'stored file');

      const { page: user } = await send(page, 'POST', '/pages', { title: 'Uses a file', seo: { image: { url: file.url, alt: 'x', width: 2, height: 2 } } });
      await go(page, '/admin/media');
      await page.getByRole('button', { name: /^library-test\.png/ }).click();
      ok(await dialog.getByRole('button', { name: 'Delete' }).isDisabled(), 'a used file can’t be deleted');
      await send(page, 'DELETE', `/pages/${user.id}`);
      await go(page, '/admin/media');
      await page.getByRole('searchbox').fill('library-test');
      await page.getByRole('button', { name: /^library-test\.png/ }).click();
      await dialog.getByRole('button', { name: 'Delete' }).click();
      await confirm(page, 'Delete file');
      await toast(page, 'File deleted');
    });
    await check('messages: read, unread, reply, archive, delete', page, async () => {
      for (const name of ['Ada', 'Grace']) {
        const { status } = await api(page, '/messages', { method: 'POST', body: { name, email: `${name}@example.com`, message: `Hello from ${name}, about a project.` } });
        equal(status, 201, 'sending a message');
      }
      await go(page, '/admin/messages');
      const card = (name) => page.getByRole('article', { name: `Message from ${name}` });
      await card('Ada').getByRole('button').first().click();
      const link = await card('Ada').getByRole('link', { name: 'Reply by email' }).getAttribute('href');
      ok(link.startsWith('mailto:ada%40example.com?subject='), 'reply link');
      const ada = async () => (await read(page, '/messages')).messages.find((item) => item.name === 'Ada');
      await until(async () => (await ada()).read, 'the message to be marked as read');
      await card('Ada').getByRole('button', { name: 'Mark as unread' }).click();
      await until(async () => !(await ada()).read, 'the message to be unread');
      await card('Ada').getByRole('button').first().click();
      await card('Ada').getByRole('button', { name: 'Archive' }).click();
      await card('Ada').waitFor({ state: 'detached' });
      await choose(page, /^Archived/);
      await card('Ada').getByRole('button').first().click();
      await card('Ada').getByRole('button', { name: 'Delete' }).click();
      await confirm(page, 'Delete message');
      await until(async () => !(await ada()), 'the message to be deleted');
    });
    await page.close();
  }

  // ── Every screen: fits the window and is accessible ──────────────────────
  async function screens(context) {
    const page = await open(context);
    await page.goto(`${base}/admin`);
    const pageId = (await read(page, '/pages')).pages[0].id;
    const projectId = (await read(page, '/projects')).projects[0].id;
    const entryId = (await read(page, '/collections/testimonials')).entries[0].id;
    const first = async () => openEntry(page, 0);
    const list = [
      ['/admin'], ['/admin/pages'], [`/admin/pages/${pageId}`, first],
      [`/admin/pages/${pageId}`, () => tab(page, 'Page settings'), 'page settings'],
      ['/admin/projects'], ['/admin/projects/new'], [`/admin/projects/${projectId}`],
      [`/admin/projects/${projectId}`, async () => { await tab(page, 'Case study'); await openEntry(page, 1); }, 'case study'],
      ...Object.keys(COLLECTIONS).map((name) => [`/admin/content/${name}`]),
      [`/admin/content/testimonials/${entryId}`], ['/admin/profile'],
      ...SETTING_GROUPS.map((group) => [`/admin/settings/${group}`]),
      ['/admin/media'], ['/admin/messages'], ['/admin/account'], ['/admin/nothing-here'],
      [`/admin/pages/${pageId}`, async () => page.getByRole('button', { name: 'Add section' }).click(), 'section picker'],
      [`/admin/projects/${projectId}`, async () => { await tab(page, 'Case study'); await page.getByRole('button', { name: 'Add block' }).click(); }, 'block picker'],
    ];
    const wide = [];
    const violations = [];
    const small = [];
    for (const [path, prepare, label] of list) {
      const name = label ?? path;
      await page.setViewportSize({ width: 1440, height: 900 });
      await check(`screen: ${name}`, page, async () => {
        await go(page, path);
        await page.getByText('Loading…').waitFor({ state: 'detached' });
        await prepare?.();
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: width < 700 ? 740 : 900 });
          await page.waitForTimeout(80);
          const extra = await page.evaluate(() => {
            const dialog = document.querySelector('dialog[open]');
            const inner = dialog ? Math.max(0, ...[dialog, ...dialog.children].map((node) => node.scrollWidth - node.clientWidth)) : 0;
            return Math.max(inner, document.documentElement.scrollWidth - window.innerWidth);
          });
          if (extra > 1) wide.push(`${name} at ${width}: ${extra}px`);
          if (process.env.TEST_SHOTS && [320, 768, 1440].includes(width)) await page.screenshot({ path: `${process.env.TEST_SHOTS}/${name.replace(/\W+/g, '_').replace(/[0-9a-f]{24}/, 'id')}-${width}.png` });
          if (width !== 390 && width !== 1440) continue;
          await page.evaluate(AXE);
          const found = await page.evaluate(() =>
            // The previewed page has its own tests.
            window.axe.run({ exclude: [['iframe']] }, { resultTypes: ['violations'], iframes: false }).then(({ violations: all }) =>
              all.filter((item) => ['serious', 'critical'].includes(item.impact)).map((item) => `${item.id}: ${item.nodes.slice(0, 2).map((node) => node.html.slice(0, 140)).join(' | ')}`),
            ),
          );
          violations.push(...found.map((text) => `${name} at ${width}: ${text}`));
        }
      });
    }
    await check('styles: the public stylesheet does not change admin parts', page, async () => {
      await page.setViewportSize({ width: 390, height: 740 });
      await go(page, '/admin/settings/brand');
      const [panel, bar] = await page.evaluate(() => [document.querySelector('.panel'), document.querySelector('main .fixed')].map((node) => window.getComputedStyle(node).backgroundColor));
      equal([panel, bar], ['rgb(255, 255, 255)', 'rgb(245, 243, 234)'], 'backgrounds');
    });
    await check('no sideways scrolling at 320, 390, 768, 1024 and 1440', page, () => equal(wide, [], 'too wide'));
    await check('axe: no serious or critical problems', page, () => equal(violations, [], 'problems'));
    await page.close();

    // Fingers need 44 px; checked with a touch screen, where compact sizes are off.
    const phone = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true, storageState: await context.storageState() });
    const touch = await open(phone);
    await check('touch: controls are at least 44 px, the menu drawer works', touch, async () => {
      for (const path of ['/admin', '/admin/projects', `/admin/pages/${pageId}`, `/admin/projects/${projectId}`, '/admin/settings/navigation', '/admin/profile', '/admin/media', '/admin/messages']) {
        await go(touch, path);
        await touch.getByText('Loading…').waitFor({ state: 'detached' });
        if (path.includes('/pages/')) await openEntry(touch, 0);
        const found = await touch.evaluate(() =>
          [...document.querySelectorAll('.adm :is(button, a[href], select, input:not([type="hidden"]), textarea)')]
            .filter((node) => node.checkVisibility({ visibilityProperty: true }) && !node.closest('.adm-skip, p, .adm-menu'))
            .map((node) => ({ node, box: (node.matches('input[type="checkbox"], input[type="radio"]') ? node.closest('label') : node).getBoundingClientRect() }))
            .filter(({ box }) => box.height > 0 && (box.height < 43.5 || box.width < 43.5))
            .map(({ node, box }) => `${node.getAttribute('aria-label') ?? node.textContent.trim().slice(0, 30)} ${Math.round(box.width)}×${Math.round(box.height)}`),
        );
        small.push(...found.map((text) => `${path}: ${text}`));
      }
      equal([...new Set(small)], [], 'too small');
      await touch.getByRole('button', { name: /^Menu/ }).tap();
      await touch.getByRole('dialog').getByRole('link', { name: 'Projects' }).tap();
      await touch.waitForURL('**/admin/projects');
      await touch.getByRole('dialog').waitFor({ state: 'hidden' });
    });
    await check('touch: sections can be dragged with a finger', touch, async () => {
      const created = await newPage(touch, 'Touch', [{ type: 'statement', visible: false }, { type: 'faqs', visible: false }].filter(({ type }) => SECTIONS[type]).concat({ type: 'richText', visible: false }));
      await go(touch, `/admin/pages/${created.id}`);
      const handles = touch.locator('[data-handle]');
      const before = await touch.locator('article[data-entry]').evaluateAll((nodes) => nodes.map((node) => node.dataset.entry));
      const [from, last] = [await handles.first().boundingBox(), await handles.last().boundingBox()];
      const client = await phone.newCDPSession(touch);
      const point = (y) => [{ x: from.x + 20, y }];
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(from.y + 20) });
      for (let step = 1; step <= 8; step += 1) await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(from.y + 20 + ((last.y - from.y + 20) * step) / 8) });
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      const after = await touch.locator('article[data-entry]').evaluateAll((nodes) => nodes.map((node) => node.dataset.entry));
      equal(after, [...before.slice(1), before[0]], 'order');
      await send(touch, 'DELETE', `/pages/${created.id}`);
    });
    await phone.close();
  }

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await open(context);
  await signIn(page);
  await page.close();
  const only = process.env.TEST_ONLY?.split(',');
  const parts = Object.entries({ access, settings, pages, projects, lists }).filter(([name]) => !only || only.includes(name));
  await Promise.all(parts.map(([, part]) => part(context)));
  if (!only || only.includes('screens')) await screens(context);
  await check('no errors in the browser console', null, () => equal([...new Set(consoleErrors)], [], 'errors'));
  await context.close();

  const failed = results.filter((result) => !result.ok);
  return { passed: results.length - failed.length, failed: failed.length, results };
}

/** A port nobody uses, so the test can never write to a server someone else runs. */
const freePort = () =>
  new Promise((resolve, reject) => {
    const server = createServer().once('error', reject);
    server.listen(0, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const base = process.env.TEST_URL || (await startSite(await freePort()));
  const browser = await openBrowser();
  const { passed, failed, results } = await run({ browser, base });
  console.log(`\nAdmin: ${passed} passed, ${failed} failed.`);
  if (failed) report('admin panel', results.filter((result) => !result.ok).map((result) => result.name));
  await finish(browser);
}
