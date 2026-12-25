// The site's content: loaded once, shared by every page and by the preview.
import { createContext, use } from 'react';
import { rememberErrorText } from '../pages/errorText';
import { ApiError, apiRequest } from './api';
import { isPreview } from './preview';
import { useResource, fetchResource } from './resource';

/**
 * Set by the admin panel after each save. This browser then skips the shared
 * cache, so the person who saved sees the change on the next page load.
 */
const CHANGED_KEY = 'su-content-changed';
export function markContentChanged() {
  try {
    localStorage.setItem(CHANGED_KEY, String(Date.now()));
  } catch {
    // Storage may be blocked; the shared cache expires within seconds anyway.
  }
}
function freshness() {
  try {
    const changed = localStorage.getItem(CHANGED_KEY);
    return changed ? `?v=${changed}` : '';
  } catch {
    return '';
  }
}

/** Starter content, only downloaded where no database was ever connected. An outage shows the error page. */
const starter = () => import('../../shared/cms/site.js');

async function withStarter(request, fallback) {
  try {
    return await request();
  } catch (error) {
    if (!(error instanceof ApiError) || !error.isNotSetUp) throw error;
    return fallback(await starter(), error);
  }
}

async function loadSite() {
  const site = isPreview()
    ? await apiRequest('/admin/preview/site')
    : await withStarter(() => apiRequest(`/site${freshness()}`), ({ starterSite }) => starterSite());
  rememberErrorText(site.settings.text);
  return site;
}

const loadProject = async (slug) => {
  const path = encodeURIComponent(slug);
  if (isPreview()) return (await apiRequest(`/admin/preview/projects/${path}`)).project;
  return withStarter(
    async () => (await apiRequest(`/projects/${path}${freshness()}`)).project,
    ({ starterProject }) => {
      const project = starterProject(slug);
      if (!project) throw new ApiError('Project not found.', { status: 404, code: 'not_found' });
      return project;
    },
  );
};

const FIVE_MINUTES = 5 * 60_000;
export const useSiteResource = () => useResource('site', loadSite, { maxAgeMs: FIVE_MINUTES });
export const useProject = (slug) => useResource(`project:${slug}`, () => loadProject(slug), { maxAgeMs: isPreview() ? 0 : FIVE_MINUTES });
export const prefetchSite = () => fetchResource('site', loadSite).catch(() => {});
export const prefetchProject = (slug) => fetchResource(`project:${slug}`, () => loadProject(slug)).catch(() => {});

export const SiteContext = createContext(null);
export const useSite = () => use(SiteContext);
export const useText = () => useSite().settings.text;
/** Replaces {name} placeholders. */
export const fill = (template, values) => String(template ?? '').replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);
