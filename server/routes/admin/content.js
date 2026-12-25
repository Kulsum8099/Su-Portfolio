// Settings, profile, services, testimonials, FAQs and earlier versions.
import { Router } from 'express';
import mongoose from 'mongoose';
import { COLLECTIONS } from '../../../shared/cms/collections.js';
import { normalizeValues, validateValues } from '../../../shared/cms/fields.js';
import { SETTINGS } from '../../../shared/cms/settings.js';
import { starterSettings } from '../../../shared/cms/starter.js';
import { starterProfile } from '../../../shared/cms/starterProfile.js';
import { normalizePageInput, normalizeProfileInput, normalizeProjectInput, validateProfile } from '../../../shared/normalize.js';
import { projectBlocks } from '../../../shared/cms/site.js';
import { createDocument, nextOrder, saveVersion } from '../../lib/content.js';
import { assertValid, notFound } from '../../lib/http.js';
import { adminEntry, adminProfile } from '../../lib/serialize.js';
import { collectionModels, Profile, Revision, Setting } from '../../models/index.js';
import { bodyOf, findById, revisionOf, saveOrder } from './helpers.js';

export const contentRouter = Router();

// ── Settings ────────────────────────────────────────────────────────────────

const settingGroup = (req) => {
  const { group } = req.params;
  if (!Object.hasOwn(SETTINGS, group)) throw notFound('Settings not found.');
  return { group, fields: SETTINGS[group].fields };
};

contentRouter.get('/settings/:group', async (req, res) => {
  const { group, fields } = settingGroup(req);
  const doc = await Setting.findById(group).lean();
  res.json({ data: normalizeValues(fields, doc?.data ?? starterSettings()[group]), revision: doc?.revision ?? 0, updatedAt: doc?.updatedAt ?? null });
});

contentRouter.put('/settings/:group', async (req, res) => {
  const { group, fields } = settingGroup(req);
  const data = normalizeValues(fields, bodyOf(req).data);
  assertValid(validateValues(fields, data));
  const doc = await Setting.findById(group).lean();
  const saved = doc
    ? await saveVersion(Setting, doc, { data }, { kind: 'setting', revision: revisionOf(req), admin: req.admin })
    : await createDocument(Setting, { _id: group, data });
  res.json({ data: saved.data, revision: saved.revision, updatedAt: saved.updatedAt });
});

// ── Profile ─────────────────────────────────────────────────────────────────

contentRouter.get('/profile', async (req, res) => {
  res.json({ profile: adminProfile((await Profile.findOne({ key: 'main' }).lean()) ?? starterProfile) });
});

contentRouter.put('/profile', async (req, res) => {
  const input = normalizeProfileInput(req.body);
  assertValid(validateProfile(input));
  const doc = await Profile.findOne({ key: 'main' }).lean();
  const saved = doc
    ? await saveVersion(Profile, doc, input, { kind: 'profile', revision: revisionOf(req), admin: req.admin })
    : await createDocument(Profile, input);
  res.json({ profile: adminProfile(saved) });
});

// ── Services, testimonials, FAQs ────────────────────────────────────────────

const collection = (req) => {
  const { name } = req.params;
  if (!Object.hasOwn(COLLECTIONS, name)) throw notFound('This list does not exist.');
  return { name, Model: collectionModels[name], ...COLLECTIONS[name] };
};
const entryJson = (doc, fields) => adminEntry(doc, normalizeValues(fields, doc.data));

contentRouter.get('/collections/:name', async (req, res) => {
  const { Model, fields } = collection(req);
  const entries = await Model.find().sort({ order: 1, createdAt: 1 }).lean();
  res.json({ entries: entries.map((doc) => entryJson(doc, fields)) });
});

contentRouter.post('/collections/:name', async (req, res) => {
  const { Model, fields } = collection(req);
  const body = bodyOf(req);
  const data = normalizeValues(fields, body.data);
  assertValid(validateValues(fields, data));
  const doc = await createDocument(Model, { data, visible: body.visible !== false, order: await nextOrder(Model) });
  res.status(201).json({ entry: entryJson(doc, fields) });
});

contentRouter.put('/collections/:name/order', async (req, res) => {
  await saveOrder(collection(req).Model, req);
  res.json({ ok: true });
});

contentRouter.put('/collections/:name/:id', async (req, res) => {
  const { name, Model, fields, label } = collection(req);
  const doc = await findById(Model, req.params.id, label);
  const body = bodyOf(req);
  const data = normalizeValues(fields, body.data);
  assertValid(validateValues(fields, data));
  const saved = await saveVersion(Model, doc, { data, visible: body.visible !== false }, { kind: name, revision: revisionOf(req), admin: req.admin });
  res.json({ entry: entryJson(saved, fields) });
});

contentRouter.patch('/collections/:name/:id', async (req, res) => {
  const { name, Model, fields, label } = collection(req);
  const doc = await findById(Model, req.params.id, label);
  const saved = await saveVersion(Model, doc, { visible: bodyOf(req).visible === true }, { kind: name, admin: req.admin, history: false });
  res.json({ entry: entryJson(saved, fields) });
});

contentRouter.delete('/collections/:name/:id', async (req, res) => {
  const { Model, label } = collection(req);
  await Model.deleteOne({ _id: (await findById(Model, req.params.id, label))._id });
  res.status(204).end();
});

// ── Earlier versions ────────────────────────────────────────────────────────
// Opening one fills the form; nothing changes until the editor saves it.

const shapeRevision = {
  setting: (data, ref) => normalizeValues(SETTINGS[ref].fields, data.data),
  profile: (data) => normalizeProfileInput(data),
  page: (data) => normalizePageInput(data),
  project: (data) => ({ ...normalizeProjectInput(data), blocks: projectBlocks(data) }),
  ...Object.fromEntries(Object.entries(COLLECTIONS).map(([name, { fields }]) => [name, (data) => normalizeValues(fields, data.data)])),
};

contentRouter.get('/revisions/:kind/:ref', async (req, res) => {
  const { kind, ref } = req.params;
  const revisions = await Revision.find({ kind, ref }).sort({ createdAt: -1, _id: -1 }).select('createdAt savedBy').lean();
  res.json({ revisions: revisions.map(({ _id, ...revision }) => ({ id: String(_id), ...revision })) });
});

contentRouter.get('/revisions/:id', async (req, res) => {
  const revision = mongoose.isObjectIdOrHexString(req.params.id) ? await Revision.findById(req.params.id).lean() : null;
  if (!revision) throw notFound('This version no longer exists.');
  res.json({ data: shapeRevision[revision.kind](revision.data, revision.ref) });
});
