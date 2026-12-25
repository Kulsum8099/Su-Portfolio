import { Router } from 'express';
import { normalizeProjectInput, validateProject } from '../../../shared/normalize.js';
import { createDocument, nextOrder, PROJECT_SORT, saveVersion } from '../../lib/content.js';
import { assertValid, badRequest } from '../../lib/http.js';
import { adminProject } from '../../lib/serialize.js';
import { Project } from '../../models/index.js';
import { bodyOf, findById, revisionOf, saveOrder } from './helpers.js';

export const projectsRouter = Router();

const find = (req) => findById(Project, req.params.id, 'Project');
const publishStamp = (doc, status) => (status === 'published' && !doc?.publishedAt ? { publishedAt: new Date() } : {});

projectsRouter.get('/', async (req, res) => {
  const projects = await Project.find()
    .sort(PROJECT_SORT)
    .select('title slug subtitle category accent coverImage status featured order revision createdAt updatedAt')
    .lean();
  res.json({ projects: projects.map(({ _id, ...project }) => ({ ...project, id: String(_id), revision: project.revision ?? 0 })) });
});

projectsRouter.post('/', async (req, res) => {
  const input = normalizeProjectInput({ blocks: [], ...bodyOf(req) });
  assertValid(validateProject(input));
  const project = await createDocument(Project, { ...input, ...publishStamp(null, input.status), order: await nextOrder(Project) });
  res.status(201).json({ project: adminProject(project) });
});

// Registered before "/:id" so "order" is not mistaken for an id.
projectsRouter.put('/order', async (req, res) => {
  await saveOrder(Project, req);
  res.json({ ok: true });
});

projectsRouter.get('/:id', async (req, res) => {
  res.json({ project: adminProject(await find(req)) });
});

projectsRouter.put('/:id', async (req, res) => {
  const project = await find(req);
  const input = normalizeProjectInput(req.body);
  assertValid(validateProject(input));
  const saved = await saveVersion(Project, project, { ...input, ...publishStamp(project, input.status) }, {
    kind: 'project', revision: revisionOf(req), admin: req.admin,
  });
  res.json({ project: adminProject(saved) });
});

// Quick switches in the project list.
projectsRouter.patch('/:id', async (req, res) => {
  const project = await find(req);
  const { featured, status } = bodyOf(req);
  if (status !== undefined && !['draft', 'published'].includes(status)) throw badRequest('Status must be draft or published.');
  const changes = {
    ...(typeof featured === 'boolean' ? { featured } : {}),
    ...(status ? { status, ...publishStamp(project, status) } : {}),
  };
  const saved = await saveVersion(Project, project, changes, { kind: 'project', admin: req.admin, history: false });
  res.json({ project: adminProject(saved) });
});

projectsRouter.delete('/:id', async (req, res) => {
  await Project.deleteOne({ _id: (await find(req))._id });
  res.status(204).end();
});
