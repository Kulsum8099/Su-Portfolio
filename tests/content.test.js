// Creating, editing, ordering, hiding and deleting content, and what visitors
// see afterwards. Runs against a real (throwaway) MongoDB.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import sharp from 'sharp';
import { COLLECTION_NAMES } from '../shared/cms/collections.js';
import { SETTING_GROUPS } from '../shared/cms/settings.js';
import { PNG, startApi } from './support/api.js';

describe('content', () => {
  let api;
  let cookie;
  let admin;
  const site = async () => {
    const response = await api.request('GET', '/api/site');
    assert.equal(response.status, 200);
    return response.json;
  };

  before(async () => {
    api = await startApi();
    ({ cookie } = await api.login());
    admin = api.admin(cookie);
  });
  after(() => api?.stop());

  it('shows starter content until the database is set up, then only what is stored', async () => {
    const before_ = await site();
    assert.equal(before_.starter, true);
    assert.equal(before_.projects.length, 3);
    assert.equal((await api.request('GET', '/api/projects/finwise')).status, 200);
    assert.equal((await admin('GET', '/overview')).installed, false);

    await admin('POST', '/setup');
    const again = await admin('POST', '/setup');
    assert.equal(again.created, 0, 'setting up twice changes nothing');

    const after_ = await site();
    assert.equal(after_.starter, false);
    const clean = (value) => JSON.parse(JSON.stringify(value, (key, entry) => (['id', 'starter', 'updatedAt'].includes(key) ? undefined : entry)));
    assert.deepEqual(clean(after_), clean(before_), 'visitors see the same site before and after');
  });

  it('never brings starter content back once it was removed', async () => {
    const { entries } = await admin('GET', '/collections/faqs');
    for (const entry of entries) await admin('DELETE', `/collections/faqs/${entry.id}`);
    assert.deepEqual((await site()).faqs, []);

    const { data, revision } = await admin('GET', '/settings/footer');
    await admin('PUT', '/settings/footer', { data: { ...data, heading: '', links: [] }, revision });
    const { footer } = (await site()).settings;
    assert.equal(footer.heading, '');
    assert.deepEqual(footer.links, []);
  });

  it('saves every settings group and shows the change at once', async () => {
    for (const group of SETTING_GROUPS) {
      const { data, revision } = await admin('GET', `/settings/${group}`);
      const saved = await admin('PUT', `/settings/${group}`, { data, revision });
      assert.deepEqual(saved.data, data, group);
      assert.equal(saved.revision, revision + 1);
    }
    const { data } = await admin('GET', '/settings/navigation');
    await admin('PUT', '/settings/navigation', { data: { ...data, position: 'left', blur: 999 } });
    const response = await api.request('GET', '/api/site');
    assert.equal(response.json.settings.navigation.position, 'left');
    assert.equal(response.json.settings.navigation.blur, 40, 'numbers stay in range');
    assert.equal(response.headers.get('cache-control'), 'no-cache');
    assert.match(response.headers.get('cdn-cache-control'), /^max-age=5, stale-if-error=86400$/);

    const bad = await api.request('PUT', '/api/admin/settings/theme', { cookie, body: { data: { page: 'red; background: url(x)' } } });
    assert.equal(bad.status, 400);
    assert.ok(bad.json.error.fields.page);
    assert.equal((await api.request('GET', '/api/admin/settings/__proto__', { cookie })).status, 404);
  });

  it('refuses to overwrite a newer version from another window', async () => {
    const first = await admin('GET', '/settings/brand');
    await admin('PUT', '/settings/brand', { data: { ...first.data, logoText: 'One' }, revision: first.revision });
    const stale = await api.request('PUT', '/api/admin/settings/brand', { cookie, body: { data: { ...first.data, logoText: 'Two' }, revision: first.revision } });
    assert.equal(stale.status, 409);
    assert.equal(stale.json.error.code, 'conflict');
    assert.equal((await site()).settings.brand.logoText, 'One');
  });

  it('keeps earlier versions that can be opened again', async () => {
    const { revisions } = await admin('GET', '/revisions/setting/brand');
    assert.ok(revisions.length >= 2);
    const { data } = await admin('GET', `/revisions/${revisions[0].id}`);
    assert.equal(data.logoText, 'Kulsum®');
  });

  for (const name of COLLECTION_NAMES) {
    it(`creates, edits, orders, hides and deletes ${name}`, async () => {
      const path = `/collections/${name}`;
      const sample = {
        services: { title: 'Audit', tags: ['A'] },
        testimonials: { quote: 'A fine quote.', name: 'Someone' },
        faqs: { question: 'Why?', answer: 'Because.' },
      }[name];
      const key = Object.keys(sample)[0];

      const invalid = await api.request('POST', `/api/admin${path}`, { cookie, body: { data: {} } });
      assert.equal(invalid.status, 400);
      const { entry } = await admin('POST', path, { data: sample });
      const { entry: other } = await admin('POST', path, { data: { ...sample, [key]: 'Second' } });
      const edited = await admin('PUT', `${path}/${entry.id}`, { data: { ...entry.data, [key]: 'Changed' }, revision: entry.revision });
      assert.equal(edited.entry.data[key], 'Changed');

      const ids = (await admin('GET', path)).entries.map((item) => item.id);
      const reordered = [other.id, ...ids.filter((id) => id !== other.id)];
      await admin('PUT', `${path}/order`, { ids: reordered });
      assert.deepEqual((await site())[name].map((item) => item.id), reordered);

      await admin('PATCH', `${path}/${other.id}`, { visible: false });
      assert.ok(!(await site())[name].some((item) => item.id === other.id), 'hidden entries are not sent to visitors');
      await admin('DELETE', `${path}/${entry.id}`);
      await admin('DELETE', `${path}/${other.id}`);
      assert.equal((await api.request('PUT', `/api/admin${path}/${entry.id}`, { cookie, body: { data: sample } })).status, 404);
    });
  }

  it('edits pages: add, change, reorder, hide and remove sections', async () => {
    const { pages } = await admin('GET', '/pages');
    const { page } = await admin('GET', `/pages/${pages.find((item) => item.slug === 'home').id}`);
    const live = async () => (await site()).pages.find((item) => item.slug === 'home').sections;
    const count = page.sections.length;

    const sections = [...page.sections];
    sections[0] = { ...sections[0], data: { ...sections[0].data, heading: 'New headline' } };
    sections[1] = { ...sections[1], visible: false };
    sections.push({ type: 'richText', data: { heading: 'Added', body: 'Text' } });
    [sections[2], sections[3]] = [sections[3], sections[2]];
    const { page: saved } = await admin('PUT', `/pages/${page.id}`, { ...page, sections });
    assert.equal(saved.sections.length, count + 1);
    const shown = await live();
    assert.equal(shown[0].data.heading, 'New headline');
    assert.equal(shown.length, count, 'the hidden section is not sent');
    assert.equal(shown[1].id, page.sections[3].id);
    assert.equal(shown.at(-1).data.heading, 'Added');

    // A draft stays private until published.
    const draft = { ...saved, sections: saved.sections.slice(0, 2), action: 'draft' };
    const { page: drafted } = await admin('PUT', `/pages/${page.id}`, draft);
    assert.equal(drafted.hasDraft, true);
    assert.equal((await live()).length, count);
    const preview = await admin('GET', '/preview/site');
    assert.equal(preview.pages.find((item) => item.slug === 'home').sections.length, 1);
    await admin('DELETE', `/pages/${page.id}/draft`, undefined, 200);
    assert.equal((await admin('GET', `/pages/${page.id}`)).page.sections.length, count + 1);

    const broken = await api.request('PUT', `/api/admin/pages/${page.id}`, { cookie, body: { ...page, sections: [{ type: 'nope' }, { type: 'cta', data: { heading: '' } }] } });
    assert.equal(broken.status, 400);
    assert.ok(broken.json.error.fields['sections.0']);
    assert.ok(broken.json.error.fields['sections.1.data.heading']);
    assert.equal((await api.request('DELETE', `/api/admin/pages/${page.id}`, { cookie })).status, 400, 'system pages stay');
  });

  it('creates and deletes custom pages', async () => {
    const reserved = await api.request('POST', '/api/admin/pages', { cookie, body: { title: 'Admin' } });
    assert.equal(reserved.status, 400);
    const { page } = await admin('POST', '/pages', { title: 'Speaking events', sections: [{ type: 'richText', data: { heading: 'Hi' } }] });
    assert.equal(page.slug, 'speaking-events');
    const listed = async () => (await site()).pages.some((item) => item.slug === 'speaking-events');
    assert.equal(await listed(), false);
    await admin('PATCH', `/pages/${page.id}`, { status: 'published' });
    assert.equal(await listed(), true);
    const copy = await api.request('POST', '/api/admin/pages', { cookie, body: { title: 'Speaking events' } });
    assert.equal(copy.status, 409);
    assert.ok(copy.json.error.fields.slug);
    await admin('DELETE', `/pages/${page.id}`);
    assert.equal(await listed(), false);
  });

  it('validates projects with field-level errors', async () => {
    const empty = await api.request('POST', '/api/admin/projects', { cookie, body: { title: '' } });
    assert.equal(empty.status, 400);
    assert.ok(empty.json.error.fields.title);
    const unsafe = await api.request('POST', '/api/admin/projects', {
      cookie,
      body: {
        title: 'X',
        links: [{ label: 'Click', url: 'javascript:alert(1)' }],
        coverImage: { url: 'data:text/html;base64,PHNjcmlwdD4=', alt: '' },
        blocks: [{ type: 'video', data: { url: 'https://evil.example/embed' } }],
      },
    });
    assert.equal(unsafe.status, 400);
    assert.deepEqual(Object.keys(unsafe.json.error.fields).sort(), ['blocks.0.data.url', 'coverImage.url', 'links.0.url']);
  });

  it('keeps drafts private, then publishes, orders, features and deletes projects', async () => {
    const { project } = await admin('POST', '/projects', {
      title: 'Test Project',
      blocks: [
        { type: 'heading', data: { title: 'Overview' } },
        { type: 'richText', visible: false, data: { body: 'Secret' } },
      ],
    });
    assert.equal(project.slug, 'test-project');
    assert.equal(project.status, 'draft');
    assert.equal((await api.request('GET', '/api/projects/test-project')).status, 404);
    assert.equal((await admin('GET', '/preview/projects/test-project')).project.title, 'Test Project');
    assert.equal((await api.request('POST', '/api/admin/projects', { cookie, body: { title: 'Test Project' } })).status, 409);

    const { project: published } = await admin('PATCH', `/projects/${project.id}`, { status: 'published', featured: true });
    assert.ok(published.publishedAt);
    const detail = await api.request('GET', '/api/projects/test-project');
    assert.deepEqual(detail.json.project.blocks.map((block) => block.type), ['heading'], 'hidden blocks are not sent');
    assert.ok(!detail.buffer.toString().includes('Secret'));

    const { projects } = await admin('GET', '/projects');
    const ids = [project.id, ...projects.map((item) => item.id).filter((id) => id !== project.id)];
    await admin('PUT', '/projects/order', { ids });
    const listed = (await site()).projects;
    assert.equal(listed[0].slug, 'test-project');
    assert.equal('blocks' in listed[0], false, 'the home page payload stays small');
    await admin('PUT', '/projects/order', { ids: ['nope'] }, 400);

    await admin('DELETE', `/projects/${project.id}`);
    assert.equal((await api.request('GET', '/api/projects/test-project')).status, 404);
    await admin('GET', '/projects/not-an-id', undefined, 404);
  });

  it('stores the profile with validation', async () => {
    const { profile } = await admin('GET', '/profile');
    const invalid = await api.request('PUT', '/api/admin/profile', { cookie, body: { ...profile, email: 'not-an-email', website: 'javascript:alert(1)' } });
    assert.equal(invalid.status, 400);
    assert.ok(invalid.json.error.fields.email);
    assert.ok(invalid.json.error.fields.website);
    await admin('PUT', '/profile', { ...profile, name: 'New Name', experience: profile.experience.map((job, index) => (index ? job : { ...job, hidden: true })) });
    const shown = (await site()).profile;
    assert.equal(shown.name, 'New Name');
    assert.equal(shown.experience.length, profile.experience.length - 1, 'hidden rows are not sent');
  });

  it('uploads, resizes and describes images, and protects files in use', async () => {
    const upload = (raw, type = 'image/png', name = 'dot.png') =>
      api.request('POST', '/api/admin/media', { cookie, raw, headers: { 'Content-Type': type, 'X-File-Name': name } });
    const small = await upload(PNG);
    assert.equal(small.status, 201);
    const { url, id } = small.json.file;
    assert.match(url, /^\/api\/images\/[a-f0-9]{32}$/, 'unguessable 128-bit ids');
    const image = await api.request('GET', url);
    assert.equal(image.headers.get('content-type'), 'image/png');
    assert.match(image.headers.get('cache-control'), /immutable/);
    assert.ok(image.buffer.equals(PNG));
    assert.equal((await api.request('GET', url, { headers: { 'If-None-Match': image.headers.get('etag') } })).status, 304);

    const big = await sharp({ create: { width: 1600, height: 800, channels: 3, background: '#fedcdd' } }).png().toBuffer();
    const { file } = (await upload(big, 'image/png', 'big.png')).json;
    assert.deepEqual([file.width, file.height], [1600, 800]);
    for (const format of ['avif', 'webp']) {
      const resized = await api.request('GET', `${file.url}?w=480&f=${format}`);
      assert.equal(resized.headers.get('content-type'), `image/${format}`);
      assert.equal((await sharp(resized.buffer).metadata()).width, 480);
    }
    assert.equal((await api.request('GET', `${file.url}?w=481&f=webp`)).status, 404, 'only known sizes');
    assert.equal((await api.request('GET', `${file.url}?w=480&f=constructor`)).status, 404);

    for (const fake of [Buffer.from('<svg onload="alert(1)"></svg>'), Buffer.concat([PNG.subarray(0, 20), Buffer.alloc(40)])]) {
      assert.equal((await upload(fake)).status, 415);
    }
    const pdf = await upload(Buffer.from('%PDF-1.4 minimal test file'), 'application/pdf', 'resume.pdf');
    assert.equal(pdf.status, 201);
    assert.equal((await api.request('GET', pdf.json.file.url)).headers.get('content-type'), 'application/pdf');

    assert.equal((await admin('PATCH', `/media/${id}`, { alt: 'A dot' })).file.alt, 'A dot');
    const { data, revision } = await admin('GET', '/settings/brand');
    await admin('PUT', '/settings/brand', { data: { ...data, logoImage: { url, alt: 'Logo' } }, revision });
    assert.equal((await admin('GET', '/media')).files.find((item) => item.id === id).used, true);
    await admin('DELETE', `/media/${id}`, undefined, 409);
    await admin('PUT', '/settings/brand', { data });
    await admin('DELETE', `/media/${id}`);
    assert.equal((await api.request('GET', url)).status, 404);
  });

  it('receives contact messages, ignores bots and limits floods', async () => {
    const send = (body) => api.request('POST', '/api/messages', { body });
    const good = { name: 'Visitor', email: 'visitor@example.com', message: 'Hello, I have a project.' };
    const bad = await send({ name: '', email: 'x', message: 'short' });
    assert.equal(bad.status, 400);
    assert.deepEqual(Object.keys(bad.json.error.fields).sort(), ['email', 'message', 'name']);
    assert.equal((await send({ ...good, company: 'Spam Ltd' })).status, 201);
    assert.equal((await admin('GET', '/messages')).messages.length, 0);

    assert.equal((await send(good)).status, 201);
    const [message] = (await admin('GET', '/messages')).messages;
    assert.equal(message.message, good.message);
    assert.equal((await admin('GET', '/overview')).counts.unread, 1);
    await admin('PATCH', `/messages/${message.id}`, { read: true });
    assert.equal((await admin('GET', '/overview')).counts.unread, 0);
    await admin('DELETE', `/messages/${message.id}`);

    for (let index = 0; index < 4; index += 1) await send(good);
    assert.equal((await send(good)).status, 429);

    const { data } = await admin('GET', '/settings/contact');
    await admin('PUT', '/settings/contact', { data: { ...data, enabled: false } });
    assert.equal((await send(good)).status, 403);
  });

  it('serves the sitemap, robots file and link previews', async () => {
    const sitemap = (await api.request('GET', '/sitemap.xml')).buffer.toString();
    assert.match(sitemap, /\/projects\/finwise<\/loc>/);
    assert.match((await api.request('GET', '/robots.txt')).buffer.toString(), /Disallow: \/admin/);
    const bot = { 'User-Agent': 'WhatsApp/2.23' };
    const preview = await api.request('GET', '/projects/finwise', { headers: bot });
    assert.equal(preview.status, 200);
    assert.match(preview.buffer.toString(), /<meta property="og:title" content="Finwise \| Umme Kulsum Suriya">/);
    assert.equal((await api.request('GET', '/nothing-here', { headers: bot })).status, 404);

    const { data } = await admin('GET', '/settings/seo');
    await admin('PUT', '/settings/seo', { data: { ...data, indexing: false } });
    assert.match((await api.request('GET', '/robots.txt')).buffer.toString(), /Disallow: \/\n/);
  });
});
