import { Router } from 'express';
import mongoose from 'mongoose';
import { SLUG_PATTERN } from '../../../shared/content.js';
import { installStarter, INSTALL_KEY, readProject, readSite } from '../../lib/content.js';
import { notFound } from '../../lib/http.js';
import { listFiles } from '../../lib/images.js';
import { allModels, Faq, Message, Page, Profile, Project, Service, Setting, Testimonial } from '../../models/index.js';

export const overviewRouter = Router();
const { trusted } = mongoose;

overviewRouter.get('/overview', async (req, res) => {
  const recent = (Model, select) => Model.find().sort({ updatedAt: -1 }).limit(5).select(`${select} updatedAt`).lean();
  const [
    installed, projects, published, featured, pages, drafts, services, testimonials, samples, faqs, unread, messages, files,
    profile, projectChanges, pageChanges, settingChanges, noCover,
  ] = await Promise.all([
    Setting.exists({ _id: INSTALL_KEY }),
    Project.countDocuments(),
    Project.countDocuments({ status: 'published' }),
    Project.countDocuments({ status: 'published', featured: true }),
    Page.countDocuments(),
    Page.countDocuments({ draft: trusted({ $ne: null }) }),
    Service.countDocuments({ visible: true }),
    Testimonial.countDocuments({ visible: true }),
    Testimonial.countDocuments({ visible: true, 'data.sample': true }),
    Faq.countDocuments({ visible: true }),
    Message.countDocuments({ read: false, archived: false }),
    Message.find({ archived: false }).sort({ createdAt: -1 }).limit(4).lean(),
    listFiles(),
    Profile.findOne({ key: 'main' }).select('name resume email').lean(),
    recent(Project, 'title'),
    recent(Page, 'title'),
    recent(Setting, '_id'),
    Project.countDocuments({ status: 'published', 'coverImage.url': trusted({ $in: ['', null] }) }),
  ]);
  const changes = [
    ...projectChanges.map((doc) => ({ type: 'project', id: String(doc._id), title: doc.title, at: doc.updatedAt })),
    ...pageChanges.map((doc) => ({ type: 'page', id: String(doc._id), title: doc.title, at: doc.updatedAt })),
    ...settingChanges.filter((doc) => doc._id !== INSTALL_KEY).map((doc) => ({ type: 'setting', id: doc._id, title: doc._id, at: doc.updatedAt })),
  ].sort((a, b) => b.at - a.at).slice(0, 6);

  res.json({
    installed: Boolean(installed),
    counts: {
      projects, published, featured, pages, drafts, services, testimonials, samples, faqs, unread, noCover,
      files: files.length,
      storage: files.reduce((total, file) => total + file.length, 0),
    },
    profile: { name: profile?.name ?? '', resume: Boolean(profile?.resume), email: Boolean(profile?.email) },
    messages: messages.map(({ _id, name, message, read, createdAt }) => ({ id: String(_id), name, message: message.slice(0, 140), read, createdAt })),
    changes,
  });
});

/** Stores the starter content once, so every word can be edited. */
overviewRouter.post('/setup', async (req, res) => {
  for (const model of allModels) await model.createIndexes();
  const { created } = await installStarter();
  res.status(201).json({ created: created.length });
});

// What visitors would see if every draft were public.
overviewRouter.get('/preview/site', async (req, res) => {
  res.json(await readSite({ drafts: true }));
});

overviewRouter.get('/preview/projects/:slug', async (req, res) => {
  const slug = String(req.params.slug).toLowerCase();
  const project = SLUG_PATTERN.test(slug) ? await readProject(slug, { drafts: true }) : null;
  if (!project) throw notFound('Project not found.');
  res.json({ project });
});
