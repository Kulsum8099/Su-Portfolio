// Fills every field the CMS knows about, so tests can look at every section,
// layout and block instead of only the ones the starter content happens to use.
//
//   sample  believable lengths          long   every text at its limit
//   sparse  required fields only        marker every text is a unique code, to
//                                              prove that it reaches the site
import { BLOCKS } from '../../shared/cms/blocks.js';
import { COLLECTIONS, PROFILE_FIELDS, PROJECT_FIELDS } from '../../shared/cms/collections.js';
import { SECTIONS } from '../../shared/cms/sections.js';
import { SETTINGS } from '../../shared/cms/settings.js';
import { emptyValue, isUsed } from '../../shared/cms/fields.js';
import { IMAGES, starterSettings } from '../../shared/cms/starter.js';

const WORDS = 'research makes every screen calmer because people find what they need before they ever ask for help and the team learns which parts of the product deserve more care'.split(' ');
const PHOTOS = [IMAGES.final, IMAGES.portrait, IMAGES.dashboard, IMAGES.finwise, IMAGES.travel, IMAGES.cat];
const ICONS = ['star', 'heart', 'search', 'layers', 'mail'];
const LIMIT = { text: 200, textarea: 600, richtext: 1500, list: 60 };

function createWriter(mode) {
  const markers = new Map();
  let count = 0;
  const words = (length, seed) => {
    let result = '';
    for (let at = seed; result.length < length; at += 1) result += `${result ? ' ' : ''}${WORDS[at % WORDS.length]}`;
    result = result.slice(0, length).trim();
    return result[0].toUpperCase() + result.slice(1);
  };
  const string = (def, path) => {
    count += 1;
    const max = Math.min(def.max ?? LIMIT[def.type], LIMIT[def.type]);
    if (mode === 'marker') {
      const marker = `q${count}z`;
      markers.set(marker, path);
      return marker;
    }
    if (mode === 'long') return words(max, count);
    if (mode === 'sparse') return words(Math.min(max, 6), count);
    return words(Math.min(max, { text: 22, textarea: 90, richtext: 240, list: 14 }[def.type]), count);
  };

  /** A valid value for one field; `overrides` wins by field name. */
  const value = (def, path, overrides = {}) => {
    if (mode === 'sparse' && !def.required && !['group', 'items', 'toggle', 'select', 'range', 'number'].includes(def.type)) return emptyValue(def);
    switch (def.type) {
      case 'text':
        if (/tools\.2\.category$/.test(path)) return '';
        if (def.pattern) return patterned(def, path);
        return string(def, path);
      case 'textarea':
        return string(def, path);
      case 'richtext':
        return mode === 'sample' || mode === 'long'
          ? `## ${words(24, count)}\n${string(def, path)}\n\n- **${words(12, 3)}** ${words(30, 5)}\n- [${words(10, 8)}](/projects)\n\n1. ${words(20, 2)}\n2. ${words(24, 9)}\n\n> ${words(60, 11)}`.slice(0, def.max ?? 12000)
          : string(def, path);
      case 'list':
        return Array.from({ length: mode === 'sparse' ? 1 : Math.min(def.maxItems ?? 5, mode === 'long' ? 8 : 3) }, (_, index) => string(def, `${path}.${index}`)).map((entry, index) => (mode === 'long' ? `${index + 1} ${entry}`.slice(0, def.max ?? 200) : entry));
      case 'items':
        if (mode === 'sparse' && !Object.values(def.of).some((field) => field.required)) return [];
        return Array.from({ length: Math.min(def.maxItems ?? 3, mode === 'sparse' ? 1 : mode === 'long' ? 5 : 3) }, (_, index) => fields(def.of, `${path}.${index}`, overrides));
      case 'group':
        return fields(def.of, path, overrides);
      case 'toggle':
        return mode !== 'sparse';
      case 'number':
      case 'range':
        return def.default || Math.round(((def.min ?? 0) + Math.min(def.max ?? 60, 60)) / 2);
      case 'select':
        return def.default ?? def.options[count % def.options.length].value;
      case 'color':
        return def.default || (/wordColor/.test(path) ? '#E0FD72' : '#2F5D50');
      case 'icon':
        // Some rows go without, so what is shown instead is covered too.
        return /\.2\.icon$/.test(path) ? '' : ICONS[count % ICONS.length];
      case 'image': {
        count += 1;
        if (/testimonials\.2\.logo$/.test(path)) return emptyValue(def);
        const image = PHOTOS[count % PHOTOS.length];
        return { ...image, alt: mode === 'marker' && !def.decorative ? string({ type: 'text', max: 40 }, `${path}.alt`) : image.alt };
      }
      case 'link':
        return /\.1\.href$/.test(path) ? 'https://example.com/' : '/projects';
      case 'video':
        return 'https://www.youtube.com/watch?v=aqz-KE-bpKQ';
      case 'file':
        return 'https://example.com/resume.pdf';
      case 'projects':
        return [];
      default:
        return '';
    }
  };

  const patterned = (def, path) => {
    if (/language/i.test(path)) return 'en';
    if (/email/i.test(path)) return 'hello@example.com';
    if (/phone/i.test(path)) return '+1 555 0100';
    return string({ ...def, pattern: undefined }, path);
  };

  const fields = (definitions, path, overrides = {}) =>
    Object.fromEntries(
      Object.entries(definitions).map(([name, def]) => [name, name in overrides ? overrides[name] : value(def, path ? `${path}.${name}` : name, overrides)]),
    );
  return { fields, markers };
}

/** Leaves out the fields the admin panel hides for these choices. */
const usedBy = (definitions, { variant, ...values }) =>
  Object.fromEntries(Object.entries(definitions).filter(([name, def]) => name in values || isUsed(def, values, variant)));

const BACKGROUNDS = ['paper', 'plain', 'dark', 'lines', 'glow', 'landscape', 'custom'];

/** Content in the shape of starterContent(), plus the markers and where each came from. */
export function fixtureContent(mode = 'sample') {
  const { fields, markers } = createWriter(mode);
  const starter = starterSettings();
  let order = 0;

  const section = (type, variant, extra = {}) => {
    const background = extra.background ?? BACKGROUNDS[(order += 1) % 3];
    return {
      id: `s-${type}-${variant || 'only'}-${order}`,
      type,
      variant,
      visible: true,
      anchor: '',
      data: fields(usedBy(SECTIONS[type].fields, { variant, background, source: 'all' }), `section:${type}${variant ? `:${variant}` : ''}`, {
        background, backgroundImage: IMAGES.hills, backgroundColor: '#FDE7D3', textTone: 'auto', spacing: 'normal', overlay: 10,
        source: 'all', limit: 0, ...(type === 'bento' ? { tiles: [] } : {}), ...extra,
      }),
    };
  };
  const everyHero = Object.keys(SECTIONS.hero.variants).map((variant) => section('hero', variant));
  const all = (type) => (SECTIONS[type].variants ? Object.keys(SECTIONS[type].variants) : ['']).map((variant) => {
    const made = section(type, variant);
    if (type === 'bento') {
      const types = SECTIONS.bento.fields.tiles.of.type.options.map((option) => option.value);
      const sizes = ['tall', 'small', 'wide'];
      const { of } = SECTIONS.bento.fields.tiles;
      made.data.tiles = types.map((tile, index) => fields(usedBy(of, { type: tile }), `section:bento.tiles.${index}`, { type: tile, size: sizes[index % 3], color: ['blue', 'lemon', 'pink', 'white', 'purple', 'dark'][index % 6] }));
    }
    return made;
  });

  const page = (slug, title, sections) => ({ slug, title, system: ['home', 'projects', 'services'].includes(slug), sections, seo: { title: '', description: '', image: undefined, noIndex: false } });
  const types = Object.keys(SECTIONS);
  const half = Math.ceil(types.length / 2);
  const projects = Array.from({ length: mode === 'sparse' ? 1 : 6 }, (_, index) => ({
    ...fields(PROJECT_FIELDS, `project.${index}`, { slug: `project-${index + 1}`, accent: ['pink', 'blue', 'yellow', 'lemon', 'green', 'purple'][index] }),
    slug: `project-${index + 1}`,
    status: 'published',
    featured: true,
    blocks: index > 0 ? [] : [...Object.entries(BLOCKS), ['heading', BLOCKS.heading]].map(([type, { fields: definitions }], at) => ({ id: `b-${type}-${at}`, type, visible: true, data: fields(definitions, `block:${type}`) })),
  }));

  return {
    markers,
    settings: Object.fromEntries(
      Object.entries(SETTINGS).map(([name, { fields: definitions }]) => [
        name,
        ['theme', 'navigation'].includes(name)
          ? { ...starter[name], ...(name === 'navigation' && mode !== 'sample' ? { links: fields({ links: definitions.links }, 'navigation').links.slice(0, 5), buttonLabel: starter[name].buttonLabel } : {}) }
          : fields(definitions, name, { loaderEnabled: false, indexing: true, titleTemplate: '{page} | {site}', cursor: 'none', enabled: true, language: 'en' }),
      ]),
    ),
    profile: fields(PROFILE_FIELDS, 'profile'),
    pages: [
      page('home', 'Home', everyHero.slice(0, 1).concat(types.slice(1, half).flatMap(all))),
      page('more', 'More', types.slice(half).flatMap(all)),
      ...everyHero.slice(1).map((hero) => page(`hero-${hero.variant}`, `Hero ${hero.variant}`, [hero])),
      page('projects', 'Projects', [section('projects', 'grid', { showFilters: true })]),
      page('services', 'Services', [section('services', 'tinted')]),
    ],
    projects,
    ...Object.fromEntries(
      Object.entries(COLLECTIONS).map(([name, { fields: definitions }]) => [
        name,
        Array.from({ length: mode === 'sparse' ? 1 : 4 }, (_, index) => ({ visible: true, order: index, data: fields(definitions, `${name}.${index}`, { rating: 5 }) })),
      ]),
    ),
  };
}
