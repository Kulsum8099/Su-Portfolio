// Admin endpoints. Every change clears this tab's copy of the site content and
// tells the public site to skip shared caches, so the change shows at once.
import { apiRequest } from '../lib/api';
import { invalidateResources } from '../lib/resource';
import { markContentChanged } from '../lib/siteStore';

const get = (path) => apiRequest(`/admin${path}`);
async function change(method, path, body) {
  const result = await apiRequest(`/admin${path}`, { method, body });
  markContentChanged();
  invalidateResources();
  return result;
}

export const adminApi = {
  overview: () => get('/overview'),
  setup: () => change('POST', '/setup'),
  site: () => get('/preview/site'),

  pages: () => get('/pages').then((data) => data.pages),
  page: (id) => get(`/pages/${id}`).then((data) => data.page),
  createPage: (body) => change('POST', '/pages', body).then((data) => data.page),
  savePage: (id, body) => change('PUT', `/pages/${id}`, body).then((data) => data.page),
  patchPage: (id, body) => change('PATCH', `/pages/${id}`, body).then((data) => data.page),
  discardDraft: (id) => change('DELETE', `/pages/${id}/draft`).then((data) => data.page),
  deletePage: (id) => change('DELETE', `/pages/${id}`),
  orderPages: (ids) => change('PUT', '/pages/order', { ids }),

  projects: () => get('/projects').then((data) => data.projects),
  project: (id) => get(`/projects/${id}`).then((data) => data.project),
  createProject: (body) => change('POST', '/projects', body).then((data) => data.project),
  saveProject: (id, body) => change('PUT', `/projects/${id}`, body).then((data) => data.project),
  patchProject: (id, body) => change('PATCH', `/projects/${id}`, body).then((data) => data.project),
  deleteProject: (id) => change('DELETE', `/projects/${id}`),
  orderProjects: (ids) => change('PUT', '/projects/order', { ids }),

  entries: (name) => get(`/collections/${name}`).then((data) => data.entries),
  createEntry: (name, body) => change('POST', `/collections/${name}`, body).then((data) => data.entry),
  saveEntry: (name, id, body) => change('PUT', `/collections/${name}/${id}`, body).then((data) => data.entry),
  patchEntry: (name, id, body) => change('PATCH', `/collections/${name}/${id}`, body).then((data) => data.entry),
  deleteEntry: (name, id) => change('DELETE', `/collections/${name}/${id}`),
  orderEntries: (name, ids) => change('PUT', `/collections/${name}/order`, { ids }),

  settings: (group) => get(`/settings/${group}`),
  saveSettings: (group, body) => change('PUT', `/settings/${group}`, body),
  profile: () => get('/profile').then((data) => data.profile),
  saveProfile: (body) => change('PUT', '/profile', body).then((data) => data.profile),

  versions: (kind, ref) => get(`/revisions/${kind}/${ref}`).then((data) => data.revisions),
  version: (id) => get(`/revisions/${id}`).then((data) => data.data),

  media: () => get('/media').then((data) => data.files),
  upload: async (blob, filename) => {
    const { file } = await apiRequest('/admin/media', {
      method: 'POST',
      body: blob,
      headers: { 'Content-Type': blob.type, 'X-File-Name': filename.replace(/[^\w.-]+/g, '-') },
    });
    invalidateResources('admin:media');
    return file;
  },
  describeFile: (id, alt) => change('PATCH', `/media/${id}`, { alt }).then((data) => data.file),
  deleteFile: (id) => change('DELETE', `/media/${id}`),

  messages: () => get('/messages').then((data) => data.messages),
  patchMessage: (id, body) => change('PATCH', `/messages/${id}`, body).then((data) => data.message),
  deleteMessage: (id) => change('DELETE', `/messages/${id}`),

  changePassword: (currentPassword, newPassword) =>
    apiRequest('/auth/password', { method: 'POST', body: { currentPassword, newPassword } }),
};
