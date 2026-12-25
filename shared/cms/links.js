// Link and embed rules used by the site and the CMS alike. Kept apart from the
// field definitions so the public bundle stays small.
import { isSafeUrl } from '../content.js';

/** Opens the contact popup instead of navigating. */
export const CONTACT_LINK = 'contact:open';
/** Downloads the résumé uploaded in Profile. */
export const RESUME_LINK = 'resume:download';

export function isSafeHref(value) {
  if (typeof value !== 'string' || !value) return false;
  if (value === CONTACT_LINK || value === RESUME_LINK) return true;
  if (/^#[A-Za-z][\w-]*$/.test(value)) return true;
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@?]+(\?\S*)?$/i.test(value)) return true;
  if (/^tel:\+?[\d\s().-]+$/i.test(value)) return true;
  return isSafeUrl(value);
}

const VIDEO_HOSTS = [
  [/^(?:www\.|m\.)?youtube\.com$/, (url) => {
    const id = url.searchParams.get('v') ?? /^\/(?:embed|shorts|live)\/([\w-]{6,})/.exec(url.pathname)?.[1];
    return id && /^[\w-]{6,20}$/.test(id) ? { provider: 'youtube', id, embed: `https://www.youtube-nocookie.com/embed/${id}` } : null;
  }],
  [/^youtu\.be$/, (url) => {
    const id = url.pathname.slice(1);
    return /^[\w-]{6,20}$/.test(id) ? { provider: 'youtube', id, embed: `https://www.youtube-nocookie.com/embed/${id}` } : null;
  }],
  [/^(?:www\.|player\.)?vimeo\.com$/, (url) => {
    const id = /(\d{6,})/.exec(url.pathname)?.[1];
    return id ? { provider: 'vimeo', id, embed: `https://player.vimeo.com/video/${id}` } : null;
  }],
  [/^(?:www\.|embed\.)?figma\.com$/, (url) => ({
    provider: 'figma',
    id: url.pathname,
    embed: url.pathname.startsWith('/embed') ? url.href : `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(url.href)}`,
  })],
];

/** Turns a YouTube, Vimeo or Figma link into a safe embed address, else null. */
export function parseEmbed(value) {
  if (typeof value !== 'string' || !value) return null;
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  const match = VIDEO_HOSTS.find(([host]) => host.test(url.hostname));
  if (match) return match[1](url);
  return /\.(mp4|webm)$/i.test(url.pathname) ? { provider: 'file', id: url.href, embed: url.href } : null;
}
