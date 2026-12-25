// Editable content. What each document may contain is described in
// shared/cms/, and server/lib/content.js cleans and checks every write against
// it, so these schemas only describe storage.
import mongoose from 'mongoose';
import { PROFILE_FIELDS, PROJECT_FIELDS } from '../../shared/cms/collections.js';
import { PROJECT_STATUSES } from '../../shared/content.js';

const { Schema } = mongoose;
const { Mixed } = Schema.Types;

const versioned = {
  // Rises with every save; stops two open tabs from overwriting each other.
  revision: { type: Number, default: 0 },
  // Ids of uploaded files this document uses, so the library knows what is in use.
  uploads: { type: [String], default: undefined, index: true },
};
const settings = { timestamps: true, minimize: false };

const STORAGE = { toggle: Boolean, number: Number, range: Number, list: [String], projects: [String] };
const storageFor = (fields) =>
  Object.fromEntries(Object.entries(fields).map(([name, def]) => [name, { type: STORAGE[def.type] ?? (['items', 'image', 'group'].includes(def.type) ? Mixed : String) }]));

const define = (name, schema, collection) => mongoose.models[name] ?? mongoose.model(name, schema, collection);

/** One document per settings screen; _id is the group name. */
export const Setting = define('Setting', new Schema({ _id: String, data: Mixed, ...versioned }, settings));

const pageSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    // System pages (home, projects, services) keep their address and can't be deleted.
    system: { type: Boolean, default: false },
    status: { type: String, enum: PROJECT_STATUSES, default: 'draft' },
    sections: { type: Mixed, default: () => [] },
    seo: { type: Mixed, default: () => ({}) },
    // Saved changes that are not public yet: { title, slug, sections, seo }.
    draft: { type: Mixed, default: null },
    order: { type: Number, default: 0 },
    ...versioned,
  },
  settings,
);
export const Page = define('Page', pageSchema);

const projectSchema = new Schema(
  {
    ...storageFor(PROJECT_FIELDS),
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    // Undefined until the project is first saved in the block editor.
    blocks: { type: Mixed, default: undefined },
    // The original fixed case study fields, kept as they were.
    caseStudy: { type: Mixed, default: undefined },
    featured: { type: Boolean, default: false },
    status: { type: String, enum: PROJECT_STATUSES, default: 'draft' },
    order: { type: Number, default: 0 },
    publishedAt: { type: Date, default: null },
    ...versioned,
  },
  settings,
);
projectSchema.index({ status: 1, order: 1 });
export const Project = define('Project', projectSchema);

export const Profile = define(
  'Profile',
  new Schema({ key: { type: String, default: 'main', unique: true, immutable: true }, ...storageFor(PROFILE_FIELDS), ...versioned }, settings),
);

const entrySchema = () =>
  new Schema({ order: { type: Number, default: 0 }, visible: { type: Boolean, default: true }, data: Mixed, ...versioned }, settings).index({ order: 1 });

export const Service = define('Service', entrySchema());
export const Testimonial = define('Testimonial', entrySchema());
export const Faq = define('Faq', entrySchema());
export const collectionModels = { services: Service, testimonials: Testimonial, faqs: Faq };

/** Earlier versions of any document above; the newest 20 are kept. */
const revisionSchema = new Schema(
  { kind: String, ref: String, data: Mixed, savedBy: String, uploads: { type: [String], default: undefined, index: true } },
  { timestamps: { createdAt: true, updatedAt: false }, minimize: false, versionKey: false },
);
revisionSchema.index({ kind: 1, ref: 1, createdAt: -1 });
export const Revision = define('Revision', revisionSchema);

/** Messages sent through the contact form. */
const messageSchema = new Schema(
  { name: String, email: String, message: String, read: { type: Boolean, default: false }, archived: { type: Boolean, default: false } },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);
messageSchema.index({ createdAt: -1 });
export const Message = define('Message', messageSchema);
