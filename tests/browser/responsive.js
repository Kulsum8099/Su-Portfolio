// Every page, layout and block, from small phones to very wide screens, with
// ordinary, very long and nearly empty content, and the navigation on each side.
import { finish, openBrowser, openPage, report, startSite } from './lib.js';

const SIZES = [
  [320, 568], [360, 740], [390, 844], [430, 932], [480, 854], [599, 900], [667, 375], [700, 900], [768, 1024], [844, 390],
  [900, 700], [999, 700], [1024, 768], [1180, 820], [1280, 720], [1440, 900], [1536, 864], [1920, 1080], [2560, 1440],
];

/** Runs in the page: anything that sticks out, is cut off, or is too small to tap. */
function inspect() {
  const found = [];
  const wide = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > wide) found.push(`page is ${document.documentElement.scrollWidth - wide}px too wide`);
  const describe = (element) => {
    const section = element.closest('[data-block-id], [data-type], .footer, .nav');
    const where = section?.dataset.blockId ?? section?.dataset.sectionId ?? section?.className.split?.(' ')[0] ?? '';
    return `${where} ${element.tagName.toLowerCase()}.${String(element.className?.baseVal ?? element.className).split(' ').slice(0, 2).join('.')} "${element.textContent.trim().slice(0, 24)}"`;
  };
  const scrolls = (element) => {
    for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      const { overflowX } = getComputedStyle(parent);
      if (overflowX === 'auto' || overflowX === 'scroll') return true;
    }
    return false;
  };
  const skip = '[aria-hidden="true"], .marquee, .photo-pile, .tile-photos, .sr-only, .skip-link, [inert], .orbit-stage, dialog, .statement-scene, .mat[data-scene]';
  for (const element of document.querySelectorAll('.site :is(h1,h2,h3,h4,p,a,button,li,dt,dd,label,input,textarea,strong,td,th,figcaption,.pill,.tag,.sticker)')) {
    if (element.closest(skip)) continue;
    const style = getComputedStyle(element);
    if (style.visibility === 'hidden' || Number(style.opacity) === 0 || style.clipPath === 'inset(50%)') continue;
    const box = element.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    // Tilted cards may lean a few pixels past their column.
    if ((box.left < -8 || box.right > wide + 8) && !scrolls(element)) found.push(`sticks out ${Math.round(Math.max(-box.left, box.right - wide))}px: ${describe(element)}`);
    if (style.overflowX === 'hidden' && element.scrollWidth > element.clientWidth + 2) found.push(`text cut off: ${describe(element)}`);
    if (element.matches('a, button') && !element.closest('p, li p, .prose, .credit-title') && (box.height < 24 || box.width < 24)) found.push(`hard to tap (${Math.round(box.width)}×${Math.round(box.height)}): ${describe(element)}`);
  }
  const nav = document.querySelector('.nav')?.getBoundingClientRect();
  if (nav && (nav.left < 0 || nav.right > wide || nav.top < 0 || nav.bottom > window.innerHeight)) found.push('navigation leaves the screen');
  return [...new Set(found)];
}

const browser = await openBrowser();
const sites = { starter: 5281, sample: 5282, long: 5283, sparse: 5284 };
const bases = Object.fromEntries(await Promise.all(Object.entries(sites).map(async ([name, port]) => [name, await startSite(port, name === 'starter' ? '' : name)])));

async function sweep(name, url, sizes = SIZES, options = {}) {
  const { page, context, problems: reported } = await openPage(browser, url, options);
  const seen = new Map();
  await page.setViewportSize({ width: sizes[0][0], height: sizes[0][1] });
  await page.waitForTimeout(500);
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(140);
    let problems = await page.evaluate(inspect);
    // The navigation glides to its new side when the layout changes.
    if (problems.some((problem) => problem.startsWith('navigation'))) {
      await page.waitForTimeout(500);
      problems = await page.evaluate(inspect);
    }
    for (const problem of problems) {
      const key = problem.replace(/\d+px/, 'px').replace(/\(\d+×\d+\)/, '');
      seen.set(key, { text: problem, sizes: [...(seen.get(key)?.sizes ?? []), width] });
    }
  }
  report(name, [...reported, ...[...seen.values()].map(({ text, sizes: at }) => `${at.join(', ')}: ${text}`)]);
  await context.close();
}

const nav = (position, mobilePosition, labels) => ({ change: ({ settings }) => Object.assign(settings.navigation, { position, mobilePosition, labels }) });
const jobs = [
  ...['/', '/projects', '/services', '/projects/medi-connect', '/not-here', '/projects/not-here'].map((path) => ['starter', path]),
  ...['sample', 'long', 'sparse'].flatMap((mode) => ['/', '/more', '/hero-portrait', '/hero-compare', '/projects/project-1', '/projects', '/services'].map((path) => [mode, path])),
];
const queue = [
  ...jobs.map(([mode, path]) => () => sweep(`${mode} content ${path}`, bases[mode] + path)),
  ...[['left', 'top'], ['right', 'bottom'], ['top', 'top'], ['left', 'bottom', 'always'], ['top', 'top', 'always']].flatMap(([side, small, labels = 'hover']) =>
    ['/', '/projects/project-1'].map((path) => () => sweep(`navigation ${side}, ${small} on phones, names ${labels}: ${path}`, bases.sample + path, SIZES, nav(side, small, labels)))),
];
await Promise.all(Array.from({ length: 6 }, async () => {
  while (queue.length) await queue.shift()();
}));
await finish(browser);
