// Turns untrusted request or form data into the exact shape the database
// stores. The API runs this before validation; the admin panel runs it before
// saving, so rows on screen line up with any field errors the API returns.
import { slugify, SLUG_PATTERN } from './content.js';
import { PAGE_SEO_FIELDS, PROFILE_FIELDS, PROJECT_FIELDS } from './cms/collections.js';
import { normalizeBlocks, normalizeSections, validateBlocks, validateSections } from './cms/entries.js';
import { isObject, normalizeValues, validateValues } from './cms/fields.js';

export const isPlainObject = isObject;
const obj = (value) => (isObject(value) ? value : {});
const str = (value) => (typeof value === 'string' ? value.trim() : '');

/** Page addresses the app itself uses. */
export const RESERVED_SLUGS = ['admin', 'api', 'assets', 'fonts', 'images', 'sitemap', 'robots'];

const checkSlug = (slug, errors) => {
  if (!slug) errors.slug = 'Page address is required.';
  else if (!SLUG_PATTERN.test(slug)) errors.slug = 'Use lowercase letters, numbers and single hyphens only.';
};

export function normalizeProjectInput(body) {
  const source = obj(body);
  const values = normalizeValues(PROJECT_FIELDS, source);
  return {
    ...values,
    slug: slugify(values.slug || values.title),
    featured: source.featured === true,
    status: source.status === 'published' ? 'published' : 'draft',
    ...(source.blocks === undefined ? {} : { blocks: normalizeBlocks(source.blocks) }),
  };
}

export function validateProject(project) {
  const errors = validateValues(PROJECT_FIELDS, project);
  checkSlug(project.slug, errors);
  if (project.blocks) validateBlocks(project.blocks, errors);
  return errors;
}

export function normalizeProfileInput(body) {
  const profile = normalizeValues(PROFILE_FIELDS, body);
  return { ...profile, email: profile.email.toLowerCase() };
}

export const validateProfile = (profile) => validateValues(PROFILE_FIELDS, profile);

export function normalizePageInput(body) {
  const source = obj(body);
  const title = str(source.title);
  return {
    title,
    slug: slugify(str(source.slug) || title),
    sections: normalizeSections(source.sections),
    seo: normalizeValues(PAGE_SEO_FIELDS, source.seo),
  };
}

export function validatePage(page) {
  const errors = validateValues(PAGE_SEO_FIELDS, page.seo, {}, 'seo');
  if (!page.title) errors.title = 'Page name is required.';
  else if (page.title.length > 80) errors.title = 'Page name must be 80 characters or fewer.';
  checkSlug(page.slug, errors);
  if (RESERVED_SLUGS.includes(page.slug)) errors.slug = 'The site already uses this address. Choose another one.';
  return validateSections(page.sections, errors);
}
