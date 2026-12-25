// The registry in shared/cms/ drives forms, storage and rendering, so gaps in
// it would become gaps in the admin panel.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { BLOCKS, CHAPTERS, blocksFromCaseStudy } from '../shared/cms/blocks.js';
import { COLLECTIONS, PAGE_SEO_FIELDS, PROFILE_FIELDS, PROJECT_FIELDS } from '../shared/cms/collections.js';
import { normalizeBlocks, normalizeSections, validateBlocks, validateSections } from '../shared/cms/entries.js';
import { isSafeHref, normalizeValue, normalizeValues, parseEmbed, text, validateValues } from '../shared/cms/fields.js';
import { ICON_KEYS } from '../shared/cms/icons.js';
import { parseInline, parseRichText, plainText } from '../shared/cms/richtext.js';
import { SECTIONS } from '../shared/cms/sections.js';
import { SETTINGS } from '../shared/cms/settings.js';
import { starterSite } from '../shared/cms/site.js';
import { starterCollections, starterPages, starterSettings } from '../shared/cms/starter.js';
import { starterProfile } from '../shared/cms/starterProfile.js';

const FORMS = {
  ...Object.fromEntries(Object.entries(SECTIONS).map(([name, { fields }]) => [`section ${name}`, fields])),
  ...Object.fromEntries(Object.entries(BLOCKS).map(([name, { fields }]) => [`block ${name}`, fields])),
  ...Object.fromEntries(Object.entries(SETTINGS).map(([name, { fields }]) => [`settings ${name}`, fields])),
  ...Object.fromEntries(Object.entries(COLLECTIONS).map(([name, { fields }]) => [name, fields])),
  profile: PROFILE_FIELDS,
  project: PROJECT_FIELDS,
  'page seo': PAGE_SEO_FIELDS,
};

describe('registry', () => {
  it('describes every field completely', () => {
    const check = (fields, where) => {
      for (const [name, def] of Object.entries(fields)) {
        const at = `${where}.${name}`;
        assert.ok(def.label, `${at} needs a label`);
        if (def.type === 'select') assert.ok(def.options?.length > 1, `${at} needs options`);
        if (def.type === 'select' && def.default) assert.ok(def.options.some(({ value }) => value === def.default), `${at} default`);
        if (def.type === 'range') assert.ok(def.min < def.max && def.step > 0, `${at} needs min, max and step`);
        if (def.type === 'items') assert.ok(def.itemName && def.maxItems, `${at} needs itemName and maxItems`);
        if (def.type === 'icon' && def.default) assert.ok(ICON_KEYS.includes(def.default), `${at} icon`);
        if (def.of) check(def.of, at);
      }
    };
    for (const [where, fields] of Object.entries(FORMS)) check(fields, where);
  });

  it('names variants that exist', () => {
    for (const [type, section] of Object.entries(SECTIONS)) {
      for (const [name, def] of Object.entries(section.fields)) {
        for (const variant of def.variants ?? []) assert.ok(section.variants?.[variant], `${type}.${name}: ${variant}`);
      }
    }
  });

  it('normalizing twice changes nothing', () => {
    for (const [where, fields] of Object.entries(FORMS)) {
      const once = normalizeValues(fields, {});
      assert.deepEqual(normalizeValues(fields, once), once, where);
    }
  });

  it('keeps deliberately emptied fields empty', () => {
    assert.equal(normalizeValue(text('X', { default: 'Default' }), ''), '');
    assert.equal(normalizeValue(text('X', { default: 'Default' }), undefined), 'Default');
  });

  it('has every icon in the sprite', () => {
    const sprite = readFileSync(new URL('../public/icons.svg', import.meta.url), 'utf8');
    for (const key of ICON_KEYS) assert.ok(sprite.includes(`id="${key}"`), key);
  });
});

describe('starter content', () => {
  it('is valid', () => {
    for (const [group, data] of Object.entries(starterSettings())) assert.deepEqual(validateValues(SETTINGS[group].fields, data), {}, group);
    for (const page of starterPages()) assert.deepEqual(validateSections(page.sections), {}, page.slug);
    for (const [name, entries] of Object.entries(starterCollections())) {
      for (const { data } of entries) assert.deepEqual(validateValues(COLLECTIONS[name].fields, data), {}, name);
    }
    assert.deepEqual(validateValues(PROFILE_FIELDS, normalizeValues(PROFILE_FIELDS, starterProfile)), {});
  });

  it('only uses images that exist', () => {
    for (const [url] of JSON.stringify(starterSite()).matchAll(/\/images\/[\w/.-]+/g)) {
      assert.ok(existsSync(new URL(`../public${url}`, import.meta.url)), url);
    }
  });

  it('marks every testimonial as a sample', () => {
    for (const { data } of starterCollections().testimonials) {
      assert.equal(data.sample, true);
      assert.match(data.headline, /^Sample/);
    }
  });

  it('offers valid case study chapters', () => {
    assert.equal(CHAPTERS.length, 16);
    for (const chapter of CHAPTERS) assert.deepEqual(validateBlocks(normalizeBlocks(chapter.blocks)), {}, chapter.title);
    assert.deepEqual(blocksFromCaseStudy({}), []);
  });
});

describe('safety', () => {
  it('only allows safe links and known embeds', () => {
    for (const href of ['/projects', '#about', '/#about', 'https://x.com', 'mailto:a@b.co', 'tel:+88 019', 'contact:open']) assert.ok(isSafeHref(href), href);
    for (const href of ['javascript:alert(1)', 'data:text/html,x', '//evil.example', 'mailto:', '#1 bad']) assert.equal(isSafeHref(href), false, href);
    assert.equal(parseEmbed('https://youtu.be/dQw4w9WgXcQ').embed, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    for (const url of ['https://evil.example/embed/x', 'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ', 'http://youtu.be/dQw4w9WgXcQ']) {
      assert.equal(parseEmbed(url), null, url);
    }
  });

  it('turns rich text into data, never into HTML', () => {
    assert.deepEqual(parseInline('a **b** [c](javascript:x) [d](/e)'), [
      { type: 'text', text: 'a ' }, { type: 'bold', text: 'b' }, { type: 'text', text: ' ' }, { type: 'text', text: 'c' },
      { type: 'text', text: ' ' }, { type: 'link', text: 'd', href: '/e' },
    ]);
    assert.deepEqual(parseRichText('## T\nOne\ntwo\n\n- a\n- b').map((block) => block.type), ['heading', 'paragraph', 'bullets']);
    assert.equal(plainText('## Hi **there**\n- ==you=='), 'Hi there you');
  });

  it('repairs section ids and link names', () => {
    const [first, second] = normalizeSections([{ id: 'same', type: 'cta', anchor: '#My Part!' }, { id: 'same', type: 'cta' }]);
    assert.notEqual(first.id, second.id);
    assert.equal(first.anchor, 'my-part');
  });
});
