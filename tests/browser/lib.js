// Shared by the browser checks: starts the built site on throwaway databases,
// opens Chrome or Edge, and prints one line per check.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../../', import.meta.url));
const servers = [];

/** `fixture`: '' for the starter content, or a mode from tests/support/fixture.js. */
export async function startSite(port, fixture = '') {
  const child = spawn(process.execPath, ['tests/support/demo.js', ...(fixture ? [`--fixture=${fixture}`] : [])], {
    cwd: root, env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  servers.push(child);
  await new Promise((resolve, reject) => {
    let log = '';
    const read = (chunk) => {
      log += chunk;
      if (log.includes('listening on')) resolve();
    };
    child.stdout.on('data', read);
    child.stderr.on('data', read);
    child.on('exit', () => reject(new Error(`The test site stopped:\n${log}`)));
  });
  return `http://localhost:${port}`;
}

export async function openBrowser() {
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel });
    } catch {
      // Try the next installed browser.
    }
  }
  throw new Error('Install Chrome or Edge to run the browser checks.');
}

/** A page that skips the loading screen and collects every problem it reports. */
export async function openPage(browser, url, { width = 1280, height = 800, touch = false, change, intro = false, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, ...options });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(`error: ${error.message.split('\n')[0]}`));
  page.on('console', (message) => {
    if (message.type() === 'error' && !/status of 4\d\d|net::ERR_FAILED/.test(message.text())) problems.push(`console: ${message.text().split('\n')[0]}`);
  });
  if (!intro) await page.addInitScript(() => sessionStorage.setItem('su-loader-seen', '1'));
  if (change) {
    await page.route('**/api/site*', async (route) => {
      const response = await route.fetch();
      const site = await response.json();
      change(site);
      await route.fulfill({ response, json: site });
    });
  }
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector('main h1', { timeout: 15000 }).catch(() => problems.push('no main heading'));
  await page.waitForTimeout(300);
  return { page, context, problems };
}

let failed = 0;
export function report(name, problems) {
  if (problems.length) failed += 1;
  console.log(`${problems.length ? 'FAIL' : 'ok  '}  ${name}`);
  for (const problem of problems.slice(0, 80)) console.log(`        ${problem}`);
  if (problems.length > 80) console.log(`        … and ${problems.length - 80} more`);
}

export async function finish(browser) {
  await browser?.close();
  for (const child of servers) child.kill();
  process.exit(failed ? 1 : 0);
}
