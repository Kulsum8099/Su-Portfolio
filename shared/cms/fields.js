// Field types for the CMS. Every editable value on the site is described once
// with these builders. The API uses the description to clean and validate
// input, the admin panel uses it to draw the form, and tests use it to prove
// that nothing on the site is unmanaged.
import { HEX_COLOR_PATTERN, isSafeUrl } from '../content.js';
import { ICON_KEYS } from './icons.js';

const field = (type) => (label, options = {}) => ({ type, label, ...options });

export const text = field('text');
export const textarea = field('textarea');
export const richtext = field('richtext');
export const number = field('number');
export const range = field('range');
export const toggle = field('toggle');
export const select = field('select');
export const color = field('color');
export const icon = field('icon');
export const image = field('image');
export const file = field('file');
export const link = field('link');
export const videoUrl = field('video');
/** List of short strings. */
export const list = field('list');
/** Repeatable rows; `of` describes one row. Rows can always be hidden. */
export const items = field('items');
/** Nested object; `of` describes its fields. */
export const group = field('group');
/** One project, or several, picked by id. */
export const projectRef = field('project');
export const projectRefs = field('projects');

export const options = (entries) =>
  Object.entries(entries).map(([value, label]) => ({ value, label }));

/** Opens the contact popup instead of navigating. */
export const CONTACT_LINK = 'contact:open';
/** Downloads the résumé uploaded in Profile. */
export const RESUME_LINK = 'resume:download';

const MAX_ROWS = 200;
const TEXT_MAX = { text: 200, textarea: 2000, richtext: 12000, link: 2048, list: 200, file: 2048, video: 2048 };

export const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const str = (value) => {
  if (typeof value === 'string') return value.replace(/\r\n?/g, '\n').trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
};

const dimension = (value) => {
  const size = Number(value);
  return Number.isInteger(size) && size > 0 && size <= 20000 ? size : null;
};

const clone = (value) => (value === undefined ? undefined : structuredClone(value));

export const EMPTY_IMAGE = Object.freeze({ url: '', alt: '', width: null, height: null, focus: 'center' });
export const IMAGE_FOCUS = ['center', 'top', 'bottom', 'left', 'right'];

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

export function emptyValue(def) {
  if (def.default !== undefined) return clone(def.default);
  switch (def.type) {
    case 'toggle':
      return false;
    case 'number':
    case 'range':
      return def.min ?? 0;
    case 'select':
      return def.options[0].value;
    case 'color':
      return '';
    case 'image':
      return { ...EMPTY_IMAGE };
    case 'list':
    case 'items':
    case 'projects':
      return [];
    case 'group':
      return emptyValues(def.of);
    default:
      return '';
  }
}

export const emptyValues = (fields) =>
  Object.fromEntries(Object.entries(fields).map(([name, def]) => [name, emptyValue(def)]));

const isFilled = (def, value) => {
  switch (def.type) {
    case 'image':
      return Boolean(value?.url);
    case 'list':
    case 'items':
    case 'projects':
      return value.length > 0;
    case 'group':
      return hasContent(def.of, value);
    case 'text':
    case 'textarea':
    case 'richtext':
    case 'link':
    case 'file':
    case 'video':
    case 'project':
      return value !== '';
    default:
      return false;
  }
};

const isContentField = (def) => !['toggle', 'number', 'range', 'select', 'color', 'icon'].includes(def.type);

function hasContent(fields, row) {
  const content = Object.entries(fields).filter(([, def]) => isContentField(def));
  return content.length === 0 || content.some(([name, def]) => isFilled(def, row[name]));
}

/**
 * Cleans `value` for `def`. Only `undefined` (never saved) receives the
 * default: a field someone deliberately emptied stays empty.
 */
export function normalizeValue(def, value) {
  if (value === undefined) return emptyValue(def);
  switch (def.type) {
    case 'toggle':
      return value === true;
    case 'number':
    case 'range': {
      const parsed = typeof value === 'string' && value.trim() === '' ? NaN : Number(value);
      if (!Number.isFinite(parsed)) return emptyValue(def);
      return Math.min(def.max ?? Infinity, Math.max(def.min ?? -Infinity, parsed));
    }
    case 'select':
      return def.options.some((option) => option.value === value) ? value : emptyValue(def);
    case 'image': {
      const source = isObject(value) ? value : {};
      const url = str(source.url);
      return {
        url,
        alt: str(source.alt),
        width: url ? dimension(source.width) : null,
        height: url ? dimension(source.height) : null,
        focus: IMAGE_FOCUS.includes(source.focus) ? source.focus : 'center',
      };
    }
    case 'list': {
      const entries = (Array.isArray(value) ? value.slice(0, MAX_ROWS) : []).map(str);
      // Table cells keep their place; every other list drops blanks and repeats.
      return def.keepDuplicates ? entries : [...new Set(entries.filter(Boolean))];
    }
    case 'projects':
      return [...new Set((Array.isArray(value) ? value.slice(0, MAX_ROWS) : []).map(str).filter(Boolean))];
    case 'items':
      return (Array.isArray(value) ? value.slice(0, MAX_ROWS) : [])
        .map((row) => ({
          ...normalizeValues(def.of, row),
          ...(isObject(row) && row.hidden === true ? { hidden: true } : {}),
        }))
        .filter((row) => hasContent(def.of, row));
    case 'group':
      return normalizeValues(def.of, value);
    default:
      return str(value);
  }
}

export function normalizeValues(fields, input) {
  const source = isObject(input) ? input : {};
  return Object.fromEntries(
    Object.entries(fields).map(([name, def]) => [name, normalizeValue(def, source[name])]),
  );
}

const limitFor = (def) => def.max ?? TEXT_MAX[def.type];

/** Adds readable messages to `errors`, keyed by the path of the field. */
export function validateValue(def, value, path, errors) {
  const label = def.label;
  const tooLong = (string) => string.length > limitFor(def);
  switch (def.type) {
    case 'text':
    case 'textarea':
    case 'richtext':
      if (def.required && !value) errors[path] = `${label} is required.`;
      else if (tooLong(value)) errors[path] = `${label} must be ${limitFor(def)} characters or fewer.`;
      else if (value && def.pattern && !new RegExp(def.pattern).test(value)) errors[path] = def.patternMessage;
      break;
    case 'link':
      if (def.required && !value) errors[path] = `${label} is required.`;
      else if (value && !isSafeHref(value)) {
        errors[path] = `${label} must be a full https:// address, a page such as /projects, a section such as #about, or a mailto: or tel: link.`;
      } else if (tooLong(value)) errors[path] = `${label} is too long.`;
      break;
    case 'file':
      if (value && !isSafeUrl(value)) errors[path] = `${label} must be an uploaded file or a full https:// address.`;
      break;
    case 'video':
      if (def.required && !value) errors[path] = `${label} is required.`;
      else if (value && !parseEmbed(value)) errors[path] = 'Use a YouTube, Vimeo or Figma link, or a direct .mp4 or .webm address.';
      break;
    case 'color':
      if (value && !HEX_COLOR_PATTERN.test(value)) errors[path] = 'Use a hex colour such as #A259FF.';
      break;
    case 'icon':
      if (value && !ICON_KEYS.includes(value) && !isSafeUrl(value)) errors[path] = 'Choose an icon from the list or upload one.';
      break;
    case 'image':
      if (def.required && !value.url) errors[`${path}.url`] = `${label} is required.`;
      else if (value.url && !isSafeUrl(value.url)) errors[`${path}.url`] = 'Image address must start with https:// or be an uploaded image.';
      if (value.alt.length > 300) errors[`${path}.alt`] = 'Description must be 300 characters or fewer.';
      break;
    case 'list': {
      const max = def.maxItems ?? 30;
      if (value.length > max) errors[path] = `Add at most ${max}.`;
      value.forEach((entry, index) => {
        if (tooLong(entry)) errors[`${path}.${index}`] = `Keep each entry under ${limitFor(def)} characters.`;
      });
      break;
    }
    case 'items': {
      const max = def.maxItems ?? 30;
      if (value.length > max) errors[path] = `Add at most ${max}.`;
      value.forEach((row, index) => validateValues(def.of, row, errors, `${path}.${index}`));
      break;
    }
    case 'projects':
      if (value.length > (def.maxItems ?? 24)) errors[path] = `Choose at most ${def.maxItems ?? 24} projects.`;
      break;
    case 'group':
      validateValues(def.of, value, errors, path);
      break;
    default:
  }
  return errors;
}

export function validateValues(fields, values, errors = {}, prefix = '') {
  for (const [name, def] of Object.entries(fields)) {
    validateValue(def, values[name], prefix ? `${prefix}.${name}` : name, errors);
  }
  return errors;
}

/** Calls `visit(def, value, path)` for every leaf field, rows included. */
export function walkValues(fields, values, visit, prefix = '') {
  for (const [name, def] of Object.entries(fields)) {
    const path = prefix ? `${prefix}.${name}` : name;
    const value = values?.[name];
    if (def.type === 'group') walkValues(def.of, value, visit, path);
    else if (def.type === 'items') {
      visit(def, value, path);
      (value ?? []).forEach((row, index) => walkValues(def.of, row, visit, `${path}.${index}`));
    } else visit(def, value, path);
  }
}

/** Uploaded files are referenced by address, wherever they are used. */
export function collectUploads(value, found = new Set()) {
  if (typeof value === 'string') {
    for (const match of value.matchAll(/\/api\/images\/([a-f0-9]{32})/g)) found.add(match[1]);
  } else if (Array.isArray(value)) value.forEach((entry) => collectUploads(entry, found));
  else if (value && typeof value === 'object' && !(value instanceof Date)) {
    Object.values(value).forEach((entry) => collectUploads(entry, found));
  }
  return found;
}

/** Rows and sections the visitor should see. */
export const shown = (rows) => (Array.isArray(rows) ? rows.filter((row) => row && !row.hidden) : []);
