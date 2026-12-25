import { Router } from 'express';
import { normalizePageInput, validatePage } from '../../../shared/normalize.js';
import { createDocument, nextOrder, saveVersion } from '../../lib/content.js';
import { assertValid, badRequest, HttpError } from '../../lib/http.js';
import { adminPage } from '../../lib/serialize.js';
import { Page } from '../../models/index.js';
import { bodyOf, findById, revisionOf, saveOrder } from './helpers.js';

export const pagesRouter = Router();
const find = (req) => findById(Page, req.params.id, 'Page');

pagesRouter.get('/', async (req, res) => {
  const pages = await Page.find()
    .sort({ order: 1, createdAt: 1 })
    .select('title slug system status order updatedAt revision draft.title sections.visible')
    .lean();
  res.json({
    pages: pages.map(({ _id, draft, sections, ...page }) => ({
      ...page,
      id: String(_id),
      hasDraft: Boolean(draft),
      sectionCount: (sections ?? []).filter((section) => section.visible !== false).length,
    })),
  });
});

pagesRouter.post('/', async (req, res) => {
  const input = normalizePageInput(req.body);
  assertValid(validatePage(input));
  const page = await createDocument(Page, { ...input, status: 'draft', order: await nextOrder(Page) });
  res.status(201).json({ page: adminPage(page) });
});

pagesRouter.put('/order', async (req, res) => {
  await saveOrder(Page, req);
  res.json({ ok: true });
});

pagesRouter.get('/:id', async (req, res) => {
  res.json({ page: adminPage(await find(req)) });
});

// { action: "publish" } makes the page public as sent; { action: "draft" }
// keeps the changes private until they are published.
pagesRouter.put('/:id', async (req, res) => {
  const page = await find(req);
  const { action = 'publish' } = bodyOf(req);
  if (!['publish', 'draft'].includes(action)) throw badRequest('Choose publish or draft.');
  const input = normalizePageInput(req.body);
  // The app looks these pages up by address.
  if (page.system) input.slug = page.slug;
  assertValid(validatePage(input));

  // Checked now, so the problem doesn't first appear when publishing later.
  const taken = await Page.exists({ slug: input.slug });
  if (taken && String(taken._id) !== String(page._id)) {
    throw new HttpError(409, 'Another page already uses this address.', { code: 'duplicate', fields: { slug: 'Another page already uses this address.' } });
  }
  const live = action === 'publish';
  const changes = live
    ? { ...input, draft: null, status: 'published' }
    : page.status === 'published' ? { draft: input } : { ...input, draft: null };
  const saved = await saveVersion(Page, page, changes, { kind: 'page', revision: revisionOf(req), admin: req.admin, history: live });
  res.json({ page: adminPage(saved) });
});

pagesRouter.delete('/:id/draft', async (req, res) => {
  const saved = await saveVersion(Page, await find(req), { draft: null }, { kind: 'page', admin: req.admin, history: false });
  res.json({ page: adminPage(saved) });
});

pagesRouter.patch('/:id', async (req, res) => {
  const page = await find(req);
  const { status } = bodyOf(req);
  if (!['draft', 'published'].includes(status)) throw badRequest('Status must be draft or published.');
  if (page.slug === 'home' && status === 'draft') throw badRequest('The home page is always public. Hide its sections instead.');
  const saved = await saveVersion(Page, page, { status }, { kind: 'page', admin: req.admin, history: false });
  res.json({ page: adminPage(saved) });
});

pagesRouter.delete('/:id', async (req, res) => {
  const page = await find(req);
  if (page.system) throw badRequest('This page is part of the site and can’t be deleted. Unpublish it or hide its sections instead.');
  await Page.deleteOne({ _id: page._id });
  res.status(204).end();
});
