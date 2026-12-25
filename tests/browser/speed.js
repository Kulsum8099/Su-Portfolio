// Measures how fast the built site loads: three cold loads per page, median.
//   node tests/browser/speed.js            phone and computer, every screen
//   node tests/browser/speed.js phone admin   only some: phone, computer, public, admin
// Loads run one after another: at the same time they would slow each other down.
// Phone: 390 × 844 at 3×, processor slowed 4 times, 1.6 Mbit/s with 150 ms delay.
// Computer: 1440 × 900, 10 Mbit/s with 40 ms delay. Text is compressed as on the host.
import http from 'node:http';
import { createServer } from 'node:net';
import { gzipSync } from 'node:zlib';
import { finish, openBrowser, startSite } from './lib.js';

const DEVICES = {
  phone: { options: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, cpu: 4, mbit: 1.6, delay: 150 },
  computer: { options: { viewport: { width: 1440, height: 900 } }, cpu: 1, mbit: 10, delay: 40 },
};
const PUBLIC = ['/', '/projects', '/services', '/projects/medi-connect', '/nothing-here'];
const ADMIN = ['/admin', '/admin/pages', '/admin/pages/:first', '/admin/projects', '/admin/projects/:first', '/admin/settings/theme', '/admin/media', '/admin/messages'];
const LIMITS = { lcp: 2500, cls: 0.1, inp: 200 };

const freePort = () => new Promise((resolve) => {
  const server = createServer().listen(0, () => {
    const { port } = server.address();
    server.close(() => resolve(port));
  });
});

/** The hosts compress text; the local server does not. This stands between the two. */
const compress = (target) => new Promise((resolve) => {
  const cache = new Map();
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const headers = { ...req.headers };
    for (const name of ['host', 'connection', 'accept-encoding', 'content-length', 'origin']) delete headers[name];
    const answer = await fetch(target + req.url, { method: req.method, headers, body: chunks.length ? Buffer.concat(chunks) : undefined, redirect: 'manual' });
    const type = answer.headers.get('content-type') ?? '';
    const out = {};
    for (const [name, value] of answer.headers) if (!['content-length', 'transfer-encoding', 'connection', 'content-security-policy'].includes(name)) out[name] = value;
    let body = Buffer.from(await answer.arrayBuffer());
    if (/text|javascript|json|svg/.test(type)) {
      if (!cache.has(req.url) || type.includes('json')) cache.set(req.url, gzipSync(body));
      body = cache.get(req.url);
      out['content-encoding'] = 'gzip';
    }
    out['content-length'] = body.length;
    res.writeHead(answer.status, out).end(body);
  });
  server.listen(0, () => resolve(`http://localhost:${server.address().port}`));
});

const observe = () => {
  const seen = (window.__speed = { lcp: 0, element: '', cls: 0, blocking: 0, inp: 0 });
  const watch = (type, use, more) => new PerformanceObserver((list) => list.getEntries().forEach(use)).observe({ type, buffered: true, ...more });
  watch('largest-contentful-paint', (entry) => { seen.lcp = entry.startTime; seen.element = `${entry.element?.tagName.toLowerCase() ?? '?'} ${(entry.url.split('/').pop() || entry.element?.textContent || '').slice(0, 28)}`; });
  watch('layout-shift', (entry) => { if (!entry.hadRecentInput) seen.cls += entry.value; });
  watch('longtask', (entry) => { seen.blocking += Math.max(0, entry.duration - 50); });
  watch('event', (entry) => { if (entry.interactionId) seen.inp = Math.max(seen.inp, entry.duration); }, { durationThreshold: 16 });
};

const collect = () => {
  const files = performance.getEntriesByType('resource');
  const page = performance.getEntriesByType('navigation')[0];
  const kb = (test) => Math.round(files.filter(test).reduce((sum, file) => sum + file.encodedBodySize, 0) / 1024);
  const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0;
  const isImage = (file) => /\/images\/|\.(webp|avif|png|jpe?g)/.test(file.name);
  return {
    ...window.__speed, fcp, load: page.loadEventEnd, requests: files.length + 1,
    js: kb((file) => /\.js$/.test(file.name)), css: kb((file) => /\.css$/.test(file.name)), fonts: kb((file) => /\.woff2/.test(file.name)),
    images: kb(isImage), total: kb(() => true) + Math.round(page.encodedBodySize / 1024),
  };
};

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const asked = process.argv.slice(2);
const site = await startSite(await freePort());
const base = await compress(site);
const browser = await openBrowser();
let missed = 0;

async function session(device) {
  const context = await browser.newContext(device.options);
  await context.addInitScript(observe);
  return context;
}

async function load(context, device, path) {
  const page = await context.newPage();
  const link = await context.newCDPSession(page);
  await link.send('Network.enable');
  await link.send('Network.setCacheDisabled', { cacheDisabled: true });
  await link.send('Network.emulateNetworkConditions', { offline: false, latency: device.delay, downloadThroughput: (device.mbit * 1024 * 1024) / 8, uploadThroughput: 96000 });
  await link.send('Emulation.setCPUThrottlingRate', { rate: device.cpu });
  await page.goto(base + path, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(1200);
  return page;
}

/** Presses real controls and reads the slowest answer (the lab stand-in for INP). */
async function interact(page, path) {
  const phone = page.viewportSize().width < 700;
  const press = async (target) => {
    if (!(await target.count().catch(() => 0))) return;
    await (phone ? target.first().tap({ timeout: 3000 }) : target.first().click({ timeout: 3000 })).catch(() => {});
    await page.waitForTimeout(350);
  };
  if (path === '/') {
    await press(page.locator('.nav-item').last());
    await page.keyboard.press('Escape');
    await page.locator('details, .faq, [aria-expanded="false"]').first().scrollIntoViewIfNeeded().catch(() => {});
    await press(page.locator('main summary, main button[aria-expanded]'));
  } else if (path === '/projects') await press(page.locator('main [aria-pressed="false"], main [role="radio"]'));
  else if (path.startsWith('/admin/')) await press(page.locator('main button[aria-expanded], main input:visible'));
  await page.waitForTimeout(200);
  return page.evaluate(() => window.__speed.inp);
}

async function scrolling(page) {
  return page.evaluate(async () => {
    const times = [];
    let last = performance.now();
    const height = document.documentElement.scrollHeight - innerHeight;
    for (let step = 0; step < 240; step += 1) {
      window.scrollTo({ top: (height * step) / 240, behavior: 'instant' });
      await new Promise(requestAnimationFrame);
      const now = performance.now();
      times.push(now - last);
      last = now;
    }
    times.sort((a, b) => a - b);
    return { median: times[120].toFixed(1), p95: times[228].toFixed(1), slow: times.filter((time) => time > 50).length };
  });
}

for (const [name, device] of Object.entries(DEVICES)) {
  if (asked.some((word) => word in DEVICES) && !asked.includes(name)) continue;
  console.log(`\n${name}\npath                          LCP   FCP   load  CLS    block INP  JS  CSS font image total req  largest element`);
  const admin = await session(device);
  const login = await admin.newPage();
  await login.goto(`${base}/admin/login`);
  const ids = await login.evaluate(async () => {
    const headers = { 'content-type': 'application/json' };
    await fetch('/api/auth/login', { method: 'POST', headers, body: JSON.stringify({ email: 'demo@example.com', password: 'demo password only' }) });
    const [pages, projects] = await Promise.all(['pages', 'projects'].map((kind) => fetch(`/api/admin/${kind}`).then((answer) => answer.json())));
    return { pages: pages.pages?.[0].id, projects: projects.projects?.[0].id };
  });
  await login.close();
  for (const path of [...PUBLIC, ...ADMIN]) {
    const isAdmin = path.startsWith('/admin');
    if (asked.includes('admin') !== asked.includes('public') && asked.includes('admin') !== isAdmin) continue;
    const real = path.replace(':first', path.includes('pages') ? ids.pages : ids.projects);
    const runs = [];
    for (let run = 0; run < (isAdmin ? 1 : 3); run += 1) {
      const context = isAdmin ? admin : await session(device);
      const page = await load(context, device, real);
      const numbers = await page.evaluate(collect);
      numbers.inp = await interact(page, path);
      if (path === '/' && run === 2) numbers.scroll = await scrolling(page);
      runs.push(numbers);
      await (isAdmin ? page : context).close();
    }
    const pick = (key) => median(runs.map((run) => run[key]));
    const row = [pick('lcp').toFixed(0), pick('fcp').toFixed(0), pick('load').toFixed(0), pick('cls').toFixed(3), pick('blocking').toFixed(0), pick('inp').toFixed(0), pick('js'), pick('css'), pick('fonts'), pick('images'), pick('total'), pick('requests')];
    const slow = pick('lcp') > LIMITS.lcp || pick('cls') > LIMITS.cls || pick('inp') > LIMITS.inp;
    if (slow) missed += 1;
    console.log(`${path.padEnd(28)} ${row.map((value) => String(value).padStart(5)).join(' ')}  ${runs.at(-1).element}${slow ? '  ← over the limit' : ''}`);
    const { scroll } = runs.at(-1);
    if (scroll) console.log(`${''.padEnd(28)} scrolling: median ${scroll.median} ms, slowest 5% ${scroll.p95} ms, ${scroll.slow} of 240 frames over 50 ms`);
  }
  await admin.close();
}
console.log(missed ? `\n${missed} over the limits (LCP 2500 ms, CLS 0.1, INP 200 ms).` : '\nEvery screen is within the limits (LCP 2500 ms, CLS 0.1, INP 200 ms).');
await finish(browser);
