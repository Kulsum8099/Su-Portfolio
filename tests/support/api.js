// Starts the API on a throwaway database and signs an admin in.
import { startMemoryDatabase } from './memory-db.js';

export const ADMIN = { email: 'admin@example.com', password: 'correct horse battery staple' };
// A 1×1 transparent PNG.
export const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

export async function startApi({ install = false } = {}) {
  const mongo = await startMemoryDatabase();
  const { default: mongoose } = await import('mongoose');
  const { connectToDatabase, disconnectFromDatabase } = await import('../../server/db.js');
  const { hashPassword } = await import('../../server/lib/password.js');
  const { createApp } = await import('../../server/app.js');
  const content = await import('../../server/lib/content.js');
  const models = await import('../../server/models/index.js');

  await connectToDatabase();
  for (const model of models.allModels) await model.createIndexes();
  if (install) await content.installStarter();
  await models.Admin.create({ email: ADMIN.email, name: 'Admin', passwordHash: await hashPassword(ADMIN.password) });

  const server = await new Promise((resolve) => {
    const listening = createApp().listen(0, '127.0.0.1', () => resolve(listening));
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  const request = async (method, path, { body, raw, cookie, headers = {} } = {}) => {
    const response = await fetch(base + path, {
      method,
      redirect: 'manual',
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
        // Browsers send Origin with every state-changing request.
        ...(method !== 'GET' && method !== 'HEAD' ? { Origin: base } : {}),
        ...headers,
      },
      body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
    const buffer = Buffer.from(await response.arrayBuffer());
    let json = null;
    try {
      json = JSON.parse(buffer.toString('utf8'));
    } catch {
      // not JSON (images, empty bodies)
    }
    return { status: response.status, headers: response.headers, json, buffer };
  };

  const login = async (password = ADMIN.password, email = ADMIN.email) => {
    const response = await request('POST', '/api/auth/login', { body: { email, password } });
    const cookie = response.headers.getSetCookie().find((value) => value.startsWith('su_admin_session='))?.split(';')[0];
    return { response, cookie };
  };

  return {
    base, request, login, models, mongoose, content,
    /** Calls an admin route, checks the status and returns the JSON. */
    admin: (cookie) => async (method, path, body, status) => {
      const response = await request(method, `/api/admin${path}`, { cookie, body });
      const expected = status ?? (method === 'DELETE' ? 204 : method === 'POST' ? 201 : 200);
      if (response.status !== expected) {
        throw new Error(`${method} ${path}: expected ${expected}, got ${response.status} ${JSON.stringify(response.json)}`);
      }
      return response.json;
    },
    async stop() {
      await new Promise((resolve) => server.close(resolve));
      await disconnectFromDatabase();
      await mongo.stop();
    },
  };
}
