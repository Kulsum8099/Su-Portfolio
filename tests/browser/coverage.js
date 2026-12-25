// Proves that every text field in the CMS reaches the website. Each field gets
// a unique code; the pages are then visited the way a visitor would use them,
// and any code that never turns up belongs to a field that does nothing.
import { fixtureContent } from '../support/fixture.js';
import { finish, openBrowser, openPage, report, startSite } from './lib.js';

const { markers } = fixtureContent('marker');
const base = await startSite(5285, 'marker');
const browser = await openBrowser();
const found = new Set();
const collect = async (page) => {
  // The text on its own too: some words are drawn letter by letter.
  const html = await page.evaluate(() => `${document.documentElement.outerHTML} ${document.body.textContent}`);
  for (const [marker] of html.matchAll(/q\d+z/g)) found.add(marker);
};

const visits = [
  ...['/', '/more', '/hero-portrait', '/hero-compare', '/projects', '/services', '/projects/project-1', '/projects/project-2', '/projects/project-3', '/projects/project-4', '/projects/project-5', '/projects/project-6'].map((path) => ({ path })),
  { path: '/not-here' },
  { path: '/projects/not-here' },
  { path: '/', name: 'preview without signing in', then: (page) => page.goto(`${base}/?preview=draft`) },
  { path: '/', name: 'preview for admins', then: async (page) => {
    await page.evaluate(() => fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'demo@example.com', password: 'demo password only' }) }));
    await page.goto(`${base}/?preview=draft`);
    await page.waitForSelector('.preview-note');
  } },
  { path: '/projects', name: 'moving to another page', then: async (page) => {
    await page.route('**/ProjectPage*', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 900));
      await route.continue();
    });
    await page.locator('.grid-card').first().click();
    await page.waitForSelector('.progress', { state: 'attached' });
  } },
  { path: '/', name: 'fields that fall back to the project', change: ({ pages }) => {
    const { data } = pages[0].sections.find((entry) => entry.type === 'featuredProject');
    Object.assign(data, { highlight: '', frames: [] });
  }, act: (page) => page.locator('.film button').nth(1).click() },
  { path: '/', name: 'name tag cursor and loading screen', intro: true, change: ({ settings }) => Object.assign(settings.extras, { cursor: 'name', loaderEnabled: true }), act: async (page) => {
    await collect(page);
    await page.waitForTimeout(2500);
    await page.mouse.move(400, 300);
    await page.locator('.compare').first().scrollIntoViewIfNeeded();
    await page.locator('.compare').first().hover();
  } },
  { path: '/more', name: 'contact form', act: async (page) => {
    const form = page.locator('.contact-form').first();
    await form.locator('button[type=submit]').click();
    await collect(page);
    await page.locator('.contact-detail button').first().click();
    await collect(page);
    await form.locator('[name=name]').fill('A visitor');
    await form.locator('[name=email]').fill('visitor@example.com');
    await form.locator('[name=message]').fill('Hello, I would like to talk about a project.');
    await page.route('**/api/messages', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 400));
      await route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":{"message":"no"}}' });
    }, { times: 1 });
    await form.locator('button[type=submit]').click();
    await page.waitForTimeout(150);
    await collect(page);
    await page.waitForTimeout(600);
    await collect(page);
    await form.locator('button[type=submit]').click();
    await page.waitForTimeout(700);
  } },
  { path: '/', name: 'contact window', act: async (page) => {
    await page.locator('.quick, .nav').first().waitFor();
    await page.evaluate(() => document.querySelector('.footer')?.scrollIntoView());
  }, change: ({ settings }) => { settings.navigation.links[0].href = 'contact:open'; }, then: (page) => page.locator('.nav-item').first().click() },
  { path: '/more', name: 'image viewer', act: async (page) => {
    await page.locator('.gallery button').first().click();
    await page.waitForTimeout(400);
  } },
  { path: '/more', name: 'film gallery', act: (page) => page.locator('.gallery .film button').nth(1).click() },
  { path: '/projects', name: 'no projects', change: (site) => { site.projects = []; } },
  { path: '/', name: 'a page that crashes', change: (site) => { site.settings.footer.links = null; } },
  { path: '/', name: 'extra navigation button and paused strip', change: ({ settings }) => Object.assign(settings.navigation, { showButton: true, showLogo: true }), act: (page) => page.locator('.marquee-toggle').first().click() },
];

await Promise.all(Array.from({ length: 5 }, async () => {
  while (visits.length) {
    const { path, name = path, act, then, ...options } = visits.shift();
    const { page, context } = await openPage(browser, base + path, options);
    try {
      await collect(page);
      await act?.(page);
      await then?.(page);
      await page.waitForTimeout(200);
      await collect(page);
      report(`visited: ${name}`, []);
    } catch (error) {
      report(`visited: ${name}`, [error.message.split('\n')[0]]);
    }
    await context.close();
  }
}));

// A field counts once, however many rows it has: projects and lists fill many.
const fieldOf = (path) => path.replace(/\.\d+/g, '.*');
const fields = new Set([...markers.values()].map(fieldOf));
const reached = new Set([...found].filter((marker) => markers.has(marker)).map((marker) => fieldOf(markers.get(marker))));
const missing = [...fields].filter((field) => !reached.has(field));
report(`${fields.size - missing.length} of ${fields.size} text fields reach the website (${markers.size} texts entered)`, missing);
await finish(browser);
