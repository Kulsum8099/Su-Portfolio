// Shapes database documents (from .lean()) for the admin panel.
import { normalizePageInput, normalizeProfileInput, normalizeProjectInput } from '../../shared/normalize.js';
import { projectBlocks } from '../../shared/cms/site.js';

const meta = (doc) => ({
  id: String(doc._id),
  revision: doc.revision ?? 0,
  createdAt: doc.createdAt ?? null,
  updatedAt: doc.updatedAt ?? null,
});

export const adminProject = (doc) => ({
  ...normalizeProjectInput(doc),
  slug: doc.slug,
  blocks: projectBlocks(doc),
  order: doc.order ?? 0,
  publishedAt: doc.publishedAt ?? null,
  ...meta(doc),
});

export const adminProfile = (doc) => ({ ...normalizeProfileInput(doc), ...(doc._id ? meta(doc) : { revision: 0 }) });

/** The editor works on the draft when there is one. */
export const adminPage = (doc) => ({
  ...normalizePageInput(doc.draft ?? doc),
  liveSlug: doc.slug,
  system: doc.system === true,
  status: doc.status,
  hasDraft: Boolean(doc.draft),
  order: doc.order ?? 0,
  ...meta(doc),
});

export const adminEntry = (doc, data) => ({ data, visible: doc.visible !== false, order: doc.order ?? 0, ...meta(doc) });

export const serializeAdmin = (admin) => ({
  id: String(admin._id),
  email: admin.email,
  name: admin.name || '',
  role: admin.role,
});
