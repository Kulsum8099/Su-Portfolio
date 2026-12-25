// Moving an existing database (projects and profile from the earlier version)
// to the new content model without changing what is in it.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startApi } from './support/api.js';

const IMAGE = '/api/images/0123456789abcdef0123456789abcdef';
const OLD_PROJECT = {
  title: 'Old project', slug: 'old-project', subtitle: 'Kept', category: 'Web App', accent: 'green', summary: 'Summary',
  coverImage: { url: IMAGE, alt: 'Cover', width: 10, height: 10 }, role: '', client: '', timeline: '', technologies: ['Figma'], links: [],
  caseStudy: { overview: 'The overview', problem: '', goals: ['A goal'], research: '', solution: '', features: [], process: [], gallery: [], outcomes: ['40% faster'] },
  featured: true, status: 'published', order: 0, publishedAt: new Date(), createdAt: new Date(), updatedAt: new Date(), __v: 0,
};
const OLD_PROFILE = {
  key: 'main', name: 'Existing Name', role: 'Designer', email: 'a@example.com', phone: '', website: '', linkedin: '', availability: '', aboutQuote: '',
  socials: [], experience: [{ title: 'Job', organization: 'Studio', period: '2024' }], education: [], certifications: [], skills: ['UX'], tools: [], __v: 0,
};

describe('migration from the earlier version', () => {
  let api;
  let admin;
  before(async () => {
    api = await startApi();
    await api.models.Project.collection.insertOne({ ...OLD_PROJECT });
    await api.models.Profile.collection.insertOne({ ...OLD_PROFILE });
    admin = api.admin((await api.login()).cookie);
  });
  after(() => api?.stop());

  it('shows existing projects and profile before the migration', async () => {
    const { json } = await api.request('GET', '/api/site');
    assert.deepEqual(json.projects.map((project) => project.slug), ['old-project']);
    assert.equal(json.profile.name, 'Existing Name');
    assert.ok(json.pages.length >= 3, 'new pages use starter content');
  });

  it('a dry run writes nothing', async () => {
    const { created } = await api.content.installStarter({ dryRun: true });
    assert.ok(created.includes('page home'));
    assert.equal(await api.models.Page.countDocuments(), 0);
    assert.equal(await api.models.Setting.countDocuments(), 0);
  });

  it('adds what is missing and leaves the rest untouched', async () => {
    const { created } = await api.content.installStarter();
    assert.ok(!created.some((name) => name === 'profile' || name.startsWith('project ')));
    const { uploads, ...stored } = await api.models.Project.collection.findOne({ slug: 'old-project' });
    assert.deepEqual(uploads, [IMAGE.slice(-32)]);
    assert.deepEqual(stored, { ...OLD_PROJECT, _id: stored._id });
    assert.deepEqual((await api.content.installStarter()).created, []);
  });

  it('shows the old case study as blocks and keeps the original on save', async () => {
    const { json } = await api.request('GET', '/api/projects/old-project');
    assert.deepEqual(json.project.blocks.map((block) => block.type), ['heading', 'richText', 'heading', 'list', 'heading', 'metrics']);
    assert.equal(json.project.blocks.at(-1).data.metrics[0].value, '40%');

    const { projects: [{ id }] } = await admin('GET', '/projects');
    const { project } = await admin('GET', `/projects/${id}`);
    await admin('PUT', `/projects/${id}`, { ...project, blocks: project.blocks.slice(0, 2) });
    const stored = await api.models.Project.findById(id).lean();
    assert.equal(stored.blocks.length, 2);
    assert.deepEqual(stored.caseStudy, OLD_PROJECT.caseStudy);
  });
});

describe('database safety', () => {
  it('previews never connect to a database that could be live', async () => {
    const { assertSafeDatabase, isDisposableDbName } = await import('../server/db.js');
    assert.throws(() => assertSafeDatabase('su_portfolio', 'preview'), /not connected/);
    assert.doesNotThrow(() => assertSafeDatabase('su_portfolio_staging', 'preview'));
    assert.doesNotThrow(() => assertSafeDatabase('su_portfolio', 'production'));
    assert.equal(isDisposableDbName('su_portfolio_production'), false);
  });
});
