// Reading and writing editable content.
import mongoose from 'mongoose';
import { buildSite, publicProject, starterContent, starterProject } from '../../shared/cms/site.js';
import { COLLECTION_NAMES } from '../../shared/cms/collections.js';
import { collectUploads } from '../../shared/cms/fields.js';
import { blocksFromCaseStudy } from '../../shared/cms/blocks.js';
import { normalizeProfileInput, normalizeProjectInput } from '../../shared/normalize.js';
import { collectionModels, Page, Profile, Project, Revision, Setting } from '../models/index.js';
import { HttpError } from './http.js';

export const PROJECT_SORT = { order: 1, createdAt: -1 };
/** Written once the starter content is stored; from then on nothing falls back. */
export const INSTALL_KEY = '_installed';
const KEEP_REVISIONS = 20;
const INTERNAL = ['_id', '__v', 'uploads', 'revision', 'createdAt', 'updatedAt'];

const contentOf = (doc) => Object.fromEntries(Object.entries(doc).filter(([key]) => !INTERNAL.includes(key)));
export const uploadsIn = (content) => [...collectUploads(content)];

/** Reads everything the public site needs, in parallel. */
export async function readContent({ drafts = false } = {}) {
  const published = drafts ? {} : { status: 'published' };
  const [settingDocs, profile, pages, projects, ...entries] = await Promise.all([
    Setting.find().select('data').lean(),
    Profile.findOne({ key: 'main' }).lean(),
    Page.find(published).sort({ order: 1, createdAt: 1 }).select(drafts ? '-uploads' : '-uploads -draft').lean(),
    Project.find(published).sort(PROJECT_SORT).select('-blocks -caseStudy -uploads -seo').lean(),
    ...COLLECTION_NAMES.map((name) => collectionModels[name].find(drafts ? {} : { visible: true }).sort({ order: 1 }).select('data visible order').lean()),
  ]);
  const settings = Object.fromEntries(settingDocs.map((doc) => [doc._id, doc.data]));
  const installed = Boolean(settings[INSTALL_KEY]);
  const stored = {
    settings,
    profile,
    pages: drafts ? pages.map((page) => ({ ...page, ...(page.draft ?? {}) })) : pages,
    projects,
    ...Object.fromEntries(COLLECTION_NAMES.map((name, index) => [name, entries[index]])),
  };
  if (installed) return { ...stored, installed };

  // Never set up: whatever exists is used, and the rest is starter content.
  const starter = starterContent();
  return {
    installed,
    settings: { ...starter.settings, ...settings },
    profile: profile ?? starter.profile,
    pages: pages.length ? stored.pages : starter.pages,
    projects: projects.length || (await Project.exists({})) ? projects : starter.projects,
    ...Object.fromEntries(COLLECTION_NAMES.map((name) => [name, stored[name].length ? stored[name] : starter[name]])),
  };
}

export async function readSite(options) {
  const { installed, ...content } = await readContent(options);
  return { ...buildSite(content), starter: !installed };
}

/** One project with its case study; `drafts` also finds unpublished ones. */
export async function readProject(slug, { drafts = false } = {}) {
  const project = await Project.findOne({ slug, ...(drafts ? {} : { status: 'published' }) }).lean();
  if (project) return publicProject(project);
  const unused = !(await Project.exists({})) && !(await Setting.exists({ _id: INSTALL_KEY }));
  return unused ? starterProject(slug) : null;
}

const conflict = () =>
  new HttpError(409, 'Someone saved this in another window. Reload to see the latest version before you save.', { code: 'conflict' });

/**
 * Saves `changes` to `doc` (a lean document), keeps the previous version and
 * refuses when `revision` shows the editor was looking at an older one.
 */
export async function saveVersion(Model, doc, changes, { kind, revision, admin, history = true }) {
  const current = doc.revision ?? 0;
  if (Number.isInteger(revision) && revision !== current) throw conflict();

  const saved = await Model.findOneAndUpdate(
    // Documents from before versioning have no number yet.
    { _id: doc._id, revision: current === 0 ? mongoose.trusted({ $in: [0, null] }) : current },
    { $set: { ...changes, uploads: uploadsIn({ ...contentOf(doc), ...changes }), revision: current + 1 } },
    { returnDocument: 'after', runValidators: true, lean: true },
  );
  if (!saved) throw conflict();
  if (history) await keepRevision(kind, String(doc._id), contentOf(doc), admin);
  return saved;
}

async function keepRevision(kind, ref, data, admin) {
  await Revision.create({ kind, ref, data, savedBy: admin?.name || admin?.email || '', uploads: uploadsIn(data) });
  const old = await Revision.find({ kind, ref }).sort({ createdAt: -1, _id: -1 }).skip(KEEP_REVISIONS).select('_id').lean();
  if (old.length) await Revision.deleteMany({ _id: mongoose.trusted({ $in: old.map(({ _id }) => _id) }) });
}

export async function createDocument(Model, content) {
  const doc = await Model.create({ ...content, uploads: uploadsIn(content), revision: 1 });
  return doc.toObject();
}

export async function nextOrder(Model) {
  const last = await Model.findOne().sort({ order: -1 }).select('order').lean();
  return (last?.order ?? -1) + 1;
}

/**
 * Stores the starter content in a database that has none. Existing projects,
 * profile, pages, settings and entries are never changed. Safe to repeat.
 */
export async function installStarter({ dryRun = false, starter = starterContent() } = {}) {
  const created = [];
  const add = async (label, Model, content) => {
    created.push(label);
    if (!dryRun) await createDocument(Model, content);
  };

  const settings = new Set((await Setting.find().select('_id').lean()).map((doc) => doc._id));
  if (settings.has(INSTALL_KEY)) return { created, installed: true };

  for (const [name, data] of Object.entries(starter.settings)) {
    if (!settings.has(name)) await add(`setting ${name}`, Setting, { _id: name, data });
  }
  if (!(await Profile.exists({ key: 'main' }))) await add('profile', Profile, normalizeProfileInput(starter.profile));
  if (!(await Project.exists({}))) {
    for (const [order, project] of starter.projects.entries()) {
      const input = normalizeProjectInput({ ...project, blocks: project.blocks ?? blocksFromCaseStudy(project.caseStudy) });
      await add(`project ${input.slug}`, Project, { ...input, order, publishedAt: new Date() });
    }
  }
  if (!(await Page.exists({}))) {
    for (const [order, page] of starter.pages.entries()) await add(`page ${page.slug}`, Page, { ...page, status: 'published', order });
  }
  for (const name of COLLECTION_NAMES) {
    if (await collectionModels[name].exists({})) continue;
    for (const { data, visible, order } of starter[name]) await add(`${name} ${order + 1}`, collectionModels[name], { data, visible, order });
  }

  // Older documents did not record which uploads they use.
  for (const Model of [Project, Profile]) {
    for (const doc of await Model.find({ uploads: mongoose.trusted({ $exists: false }) }).lean()) {
      const uploads = uploadsIn(doc);
      if (!uploads.length) continue;
      created.push(`upload list for ${doc.slug ?? 'profile'}`);
      if (!dryRun) await Model.updateOne({ _id: doc._id }, { $set: { uploads } }, { timestamps: false });
    }
  }
  if (!dryRun) await Setting.create({ _id: INSTALL_KEY, data: { at: new Date().toISOString() } });
  return { created, installed: !dryRun };
}
