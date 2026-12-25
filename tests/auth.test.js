// Sign-in, sessions and access rules, against a real (throwaway) MongoDB.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { ADMIN, startApi } from './support/api.js';

describe('admin access', () => {
  let api;
  let cookie;
  before(async () => {
    api = await startApi();
  });
  after(() => api?.stop());

  it('reports a healthy database connection', async () => {
    const { status, json } = await api.request('GET', '/api/health');
    assert.equal(status, 200);
    assert.equal(json.database, 'connected');
  });

  it('keeps every admin route behind authentication', async () => {
    for (const [method, path] of [
      ['GET', '/api/admin/overview'],
      ['POST', '/api/admin/setup'],
      ['GET', '/api/admin/preview/site'],
      ['GET', '/api/admin/projects'],
      ['POST', '/api/admin/projects'],
      ['PUT', '/api/admin/profile'],
      ['GET', '/api/admin/settings/brand'],
      ['PUT', '/api/admin/settings/brand'],
      ['POST', '/api/admin/pages'],
      ['GET', '/api/admin/collections/services'],
      ['GET', '/api/admin/messages'],
      ['GET', '/api/admin/media'],
      ['POST', '/api/admin/media'],
      ['GET', '/api/admin/revisions/page/x'],
      ['POST', '/api/auth/password'],
    ]) {
      const { status, headers } = await api.request(method, path, method === 'GET' ? {} : { body: {} });
      assert.equal(status, 401, `${method} ${path}`);
      assert.equal(headers.get('cache-control'), 'no-store');
    }
    // "Who am I" answers without an error when nobody is signed in.
    const me = await api.request('GET', '/api/auth/me');
    assert.equal(me.status, 200);
    assert.equal(me.json.admin, null);
  });

  it('rejects malformed and injected sign-in attempts', async () => {
    assert.equal((await api.request('POST', '/api/auth/login', { body: {} })).status, 400);
    const injected = await api.request('POST', '/api/auth/login', { body: { email: { $gt: '' }, password: { $gt: '' } } });
    assert.equal(injected.status, 400);
    const wrong = await api.login('not the password');
    assert.equal(wrong.response.status, 401);
    assert.equal(wrong.response.json.error.code, 'invalid_credentials');
    assert.equal(wrong.cookie, undefined);
  });

  it('signs in with a hardened session cookie', async () => {
    const { response, cookie: session } = await api.login();
    assert.equal(response.status, 200);
    assert.equal(response.json.admin.email, ADMIN.email);
    assert.equal('passwordHash' in response.json.admin, false);
    const header = response.headers.getSetCookie().find((value) => value.startsWith('su_admin_session='));
    assert.match(header, /HttpOnly/i);
    assert.match(header, /SameSite=Strict/i);
    assert.match(header, /Path=\//i);
    cookie = session;

    const me = await api.request('GET', '/api/auth/me', { cookie });
    assert.equal(me.json.admin.email, ADMIN.email);
    // Only a hash of the token is stored.
    const stored = await api.models.Session.findOne().lean();
    assert.notEqual(stored._id, cookie.split('=')[1]);
  });

  it('blocks cross-site state-changing requests even with a valid cookie', async () => {
    for (const headers of [{ Origin: 'https://evil.example' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
      const { status } = await api.request('POST', '/api/admin/projects', { cookie, body: { title: 'x' }, headers });
      assert.equal(status, 403);
    }
  });

  it('rate-limits repeated failed sign-ins', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      assert.equal((await api.login('wrong password!', 'target@example.com')).response.status, 401);
    }
    const limited = await api.login('wrong password!', 'target@example.com');
    assert.equal(limited.response.status, 429);
    assert.ok(Number(limited.response.headers.get('retry-after')) > 0);
    // Other accounts are unaffected.
    assert.equal((await api.login()).response.status, 200);
  });

  it('changes the password and signs out other sessions', async () => {
    const other = await api.login();
    const change = (body) => api.request('POST', '/api/auth/password', { cookie, body });

    const wrongCurrent = await change({ currentPassword: 'nope', newPassword: 'another long passphrase' });
    assert.equal(wrongCurrent.status, 400);
    assert.ok(wrongCurrent.json.error.fields.currentPassword);
    const weak = await change({ currentPassword: ADMIN.password, newPassword: 'short' });
    assert.equal(weak.status, 400);
    assert.ok(weak.json.error.fields.newPassword);

    assert.equal((await change({ currentPassword: ADMIN.password, newPassword: 'another long passphrase' })).status, 200);
    assert.equal((await api.request('GET', '/api/auth/me', { cookie })).json.admin.email, ADMIN.email, 'this session stays');
    assert.equal((await api.request('GET', '/api/auth/me', { cookie: other.cookie })).json.admin, null, 'others are signed out');
    assert.equal((await api.login(ADMIN.password)).response.status, 401);
    assert.equal((await api.login('another long passphrase')).response.status, 200);
  });

  it('expires sessions server-side', async () => {
    const { cookie: shortLived } = await api.login('another long passphrase');
    await api.models.Session.updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    const expired = await api.request('GET', '/api/admin/projects', { cookie: shortLived });
    assert.equal(expired.status, 401);
    assert.match(expired.json.error.message, /expired/);
    ({ cookie } = await api.login('another long passphrase'));
  });

  it('answers unknown routes and bad JSON with JSON errors', async () => {
    const missing = await api.request('GET', '/api/does-not-exist');
    assert.equal(missing.status, 404);
    assert.equal(missing.json.error.code, 'not_found');
    const badJson = await api.request('PUT', '/api/admin/profile', { cookie, raw: '{"name": ', headers: { 'Content-Type': 'application/json' } });
    assert.equal(badJson.status, 400);
    assert.equal(badJson.json.error.code, 'invalid_json');
  });

  it('signs out', async () => {
    const response = await api.request('POST', '/api/auth/logout', { cookie });
    assert.equal(response.status, 204);
    assert.match(response.headers.getSetCookie().join(';'), /su_admin_session=;/);
    assert.equal((await api.request('GET', '/api/admin/projects', { cookie })).status, 401);
  });
});
