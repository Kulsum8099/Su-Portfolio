// sitemap.xml, robots.txt, and a small HTML page for link previews. Search
// engines run the site's JavaScript; the apps that draw link previews
// (WhatsApp, LinkedIn, Slack…) don't, so they get the page's title,
// description, image and text directly.
import { Router } from 'express';
import { plainText } from '../../shared/cms/richtext.js';
import { pageMeta } from '../../shared/cms/meta.js';
import { starterProject, starterSite } from '../../shared/cms/site.js';
import { connectToDatabase } from '../db.js';
import { readProject, readSite } from '../lib/content.js';

export const PREVIEW_BOTS =
  /facebookexternalhit|facebot|twitterbot|linkedinbot|whatsapp|slackbot|discordbot|telegrambot|pinterest|skypeuripreview|embedly|redditbot|applebot|vkshare/i;

export const crawlerRouter = Router();

const escape = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const originOf = (req) => `${req.protocol}://${req.get('x-forwarded-host')?.split(',')[0].trim() || req.get('host')}`;

async function load(read, starter) {
  try {
    await connectToDatabase();
  } catch {
    return starter();
  }
  return read();
}
const loadSite = () => load(readSite, starterSite);

crawlerRouter.get('/robots.txt', async (req, res) => {
  const site = await loadSite();
  // Preview deployments never belong in search results.
  const open = site.settings.seo.indexing && process.env.VERCEL_ENV !== 'preview';
  res.type('text/plain').set('Cache-Control', 'public, max-age=300');
  res.send(open ? `User-agent: *\nDisallow: /admin\nDisallow: /api/admin\n\nSitemap: ${originOf(req)}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
});

crawlerRouter.get('/sitemap.xml', async (req, res) => {
  const site = await loadSite();
  const origin = originOf(req);
  const paths = [
    ...site.pages.filter((page) => !page.seo.noIndex).map((page) => (page.slug === 'home' ? '/' : `/${page.slug}`)),
    ...site.projects.map((project) => `/projects/${project.slug}`),
  ];
  const urls = (site.settings.seo.indexing ? paths : []).map((path) => `  <url><loc>${escape(origin + path)}</loc></url>`);
  res.type('application/xml').set('Cache-Control', 'public, max-age=300');
  res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
});

crawlerRouter.get(/^\/(?!api(?:\/|$)|admin(?:\/|$)|assets\/|fonts\/|images\/)[^.]*$/, async (req, res, next) => {
  if (!PREVIEW_BOTS.test(req.get('user-agent') ?? '')) return next();
  const site = await loadSite();
  const path = req.path.replace(/\/+$/, '') || '/';
  const slug = /^\/projects\/([^/]+)$/.exec(path)?.[1];
  const project = slug ? await load(() => readProject(slug), () => starterProject(slug)) : null;
  const page = site.pages.find((item) => `/${item.slug}` === (path === '/' ? '/home' : path));
  const origin = originOf(req);
  const meta = pageMeta(site, { page, project, path, origin });

  const texts = project
    ? [project.title, project.summary, ...project.blocks.flatMap(({ data }) => [data.title, data.text, data.body])]
    : (page?.sections ?? []).flatMap(({ data }) => [data.heading, data.intro, data.body, data.statement]);
  const tags = [
    ['name', 'description', meta.description],
    ['name', 'robots', meta.noIndex ? 'noindex' : ''],
    ['property', 'og:type', project ? 'article' : 'website'],
    ['property', 'og:site_name', site.settings.brand.siteName],
    ['property', 'og:title', meta.title],
    ['property', 'og:description', meta.description],
    ['property', 'og:url', meta.url],
    ['property', 'og:image', meta.image],
    ['property', 'og:image:alt', meta.imageAlt],
    ['name', 'twitter:card', meta.image ? 'summary_large_image' : 'summary'],
    ['name', 'twitter:site', meta.twitter],
  ].filter(([, , content]) => content);

  res.status(page || project ? 200 : 404).type('html').set({ 'Cache-Control': 'public, max-age=60', Vary: 'User-Agent' });
  res.send(`<!doctype html>
<html lang="${escape(site.settings.brand.language)}">
<head>
<meta charset="utf-8">
<title>${escape(meta.title)}</title>
${tags.map(([key, name, content]) => `<meta ${key}="${name}" content="${escape(content)}">`).join('\n')}
<link rel="canonical" href="${escape(meta.url)}">
</head>
<body>
${texts.map(plainText).filter(Boolean).map((text) => `<p>${escape(text)}</p>`).join('\n')}
</body>
</html>
`);
});
