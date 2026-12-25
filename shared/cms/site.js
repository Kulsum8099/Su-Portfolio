// Builds what visitors receive. The API, the starter content and the admin
// preview all go through here, so all three always have the same shape.
import { blocksFromCaseStudy, BLOCKS } from './blocks.js';
import { COLLECTION_NAMES, COLLECTIONS, PROFILE_FIELDS, PROJECT_FIELDS } from './collections.js';
import { normalizeBlocks, normalizeSections } from './entries.js';
import { normalizeValues } from './fields.js';
import { SECTIONS } from './sections.js';
import { SETTINGS } from './settings.js';
import { starterCollections, starterPages, starterSettings } from './starter.js';
import { starterProfile } from './starterProfile.js';
import { starterProjects } from './starterProjects.js';

/** Removes rows switched off in the admin panel. */
function visibleValues(fields, values) {
  return Object.fromEntries(
    Object.entries(fields).map(([name, def]) => {
      const value = values[name];
      if (def.type === 'group') return [name, visibleValues(def.of, value)];
      if (def.type === 'items') return [name, value.filter((row) => !row.hidden).map((row) => visibleValues(def.of, row))];
      return [name, value];
    }),
  );
}

const visibleEntries = (entries, registry) =>
  entries
    .filter((entry) => entry.visible && registry[entry.type])
    .map((entry) => ({ ...entry, data: visibleValues(registry[entry.type].fields, entry.data) }));

export const publicSections = (sections) => visibleEntries(normalizeSections(sections), SECTIONS);
/** Projects from before the block editor are shown through their original fields. */
export const projectBlocks = (project) => normalizeBlocks(project.blocks ?? blocksFromCaseStudy(project.caseStudy));

const SUMMARY_FIELDS = [
  'slug', 'title', 'subtitle', 'category', 'accent', 'summary', 'coverImage', 'previews', 'role', 'timeline',
  'year', 'highlight', 'cardTags', 'technologies',
];

export function projectSummary(project) {
  const values = visibleValues(PROJECT_FIELDS, normalizeValues(PROJECT_FIELDS, project));
  return {
    id: String(project._id ?? project.id ?? project.slug),
    ...Object.fromEntries(SUMMARY_FIELDS.map((name) => [name, values[name]])),
    featured: project.featured === true,
  };
}

export function publicProject(project) {
  return {
    ...projectSummary(project),
    ...visibleValues(PROJECT_FIELDS, normalizeValues(PROJECT_FIELDS, project)),
    status: project.status,
    updatedAt: project.updatedAt ?? null,
    blocks: visibleEntries(projectBlocks(project), BLOCKS),
  };
}

const publicPage = (page) => ({
  slug: page.slug,
  title: page.title,
  system: page.system === true,
  sections: publicSections(page.sections),
  seo: page.seo ?? {},
});

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);

/**
 * @param content settings (by group), profile, pages, projects and the
 *   collections, as stored. Groups that were never saved use their defaults.
 */
export function buildSite({ settings = {}, profile, pages = [], projects = [], ...collections }) {
  const groups = Object.fromEntries(
    Object.entries(SETTINGS).map(([name, { fields }]) => [name, visibleValues(fields, normalizeValues(fields, settings[name]))]),
  );
  const person = visibleValues(PROFILE_FIELDS, normalizeValues(PROFILE_FIELDS, profile));
  // Contact details nobody can see on the site are not sent at all.
  if (!groups.footer.showContact && !groups.contact.showEmail) person.email = '';
  if (!groups.footer.showContact && !groups.contact.showPhone) person.phone = '';

  return {
    settings: groups,
    profile: person,
    pages: pages.map(publicPage),
    projects: projects.map(projectSummary),
    ...Object.fromEntries(
      COLLECTION_NAMES.map((name) => [
        name,
        (collections[name] ?? [])
          .filter((entry) => entry.visible !== false)
          .sort(byOrder)
          .map((entry) => ({
            id: String(entry._id ?? entry.id),
            ...visibleValues(COLLECTIONS[name].fields, normalizeValues(COLLECTIONS[name].fields, entry.data)),
          })),
      ]),
    ),
  };
}

export const starterContent = () => ({
  settings: starterSettings(),
  profile: starterProfile,
  pages: starterPages(),
  projects: starterProjects,
  ...starterCollections(),
});

export const starterSite = () => ({ ...buildSite(starterContent()), starter: true });

export const starterProject = (slug) => {
  const project = starterProjects.find((item) => item.slug === slug);
  return project ? publicProject(project) : null;
};

/**
 * Shows unsaved edits from the admin panel in its preview frame.
 * @param patch any of: settings { group: data }, profile, page { slug, … },
 *   collections { name: entries }, project
 */
export function applyPreview(site, patch) {
  const next = { ...site, settings: { ...site.settings } };
  for (const [group, data] of Object.entries(patch.settings ?? {})) {
    const { fields } = SETTINGS[group];
    next.settings[group] = visibleValues(fields, normalizeValues(fields, data));
  }
  if (patch.profile) next.profile = visibleValues(PROFILE_FIELDS, normalizeValues(PROFILE_FIELDS, patch.profile));
  if (patch.page) {
    const page = publicPage(patch.page);
    next.pages = site.pages.some((item) => item.slug === page.slug)
      ? site.pages.map((item) => (item.slug === page.slug ? page : item))
      : [...site.pages, page];
  }
  for (const [name, entries] of Object.entries(patch.collections ?? {})) {
    next[name] = buildSite({ [name]: entries.map((entry, order) => ({ ...entry, order })) })[name];
  }
  return next;
}
