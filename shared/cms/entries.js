// Cleaning and checking for "typed" lists: page sections and case study
// blocks. Both store { id, type, variant, visible, data }.
import { isObject, normalizeValues, validateValues } from './fields.js';
import { BLOCKS } from './blocks.js';
import { SECTIONS } from './sections.js';

export const MAX_SECTIONS = 40;
export const MAX_BLOCKS = 120;
const ANCHOR = /^[a-z][a-z0-9-]{0,39}$/;

export const createId = (prefix = 's') =>
  `${prefix}-${Array.from(globalThis.crypto.getRandomValues(new Uint8Array(6)), (byte) => byte.toString(16).padStart(2, '0')).join('')}`;

const cleanId = (value, seen, prefix) => {
  const id = typeof value === 'string' && /^[\w-]{1,40}$/.test(value) && !seen.has(value) ? value : createId(prefix);
  seen.add(id);
  return id;
};

const anchorOf = (value) =>
  String(value ?? '').trim().toLowerCase().replace(/^#/, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

export function normalizeSections(input) {
  const seen = new Set();
  return (Array.isArray(input) ? input : []).slice(0, MAX_SECTIONS + 1).map((row) => {
    const source = isObject(row) ? row : {};
    const type = String(source.type ?? '');
    const definition = SECTIONS[type];
    const variants = Object.keys(definition?.variants ?? {});
    return {
      id: cleanId(source.id, seen, 's'),
      type,
      variant: variants.includes(source.variant) ? source.variant : (variants[0] ?? ''),
      anchor: anchorOf(source.anchor),
      visible: source.visible !== false,
      data: definition ? normalizeValues(definition.fields, source.data) : {},
    };
  });
}

export function normalizeBlocks(input) {
  const seen = new Set();
  return (Array.isArray(input) ? input : []).slice(0, MAX_BLOCKS + 1).map((row) => {
    const source = isObject(row) ? row : {};
    const type = String(source.type ?? '');
    return {
      id: cleanId(source.id, seen, 'b'),
      type,
      visible: source.visible !== false,
      data: BLOCKS[type] ? normalizeValues(BLOCKS[type].fields, source.data) : {},
    };
  });
}

function validateTyped(entries, registry, path, max, noun, errors) {
  if (entries.length > max) errors[path] = `Use at most ${max} ${noun}s.`;
  entries.forEach((entry, index) => {
    const definition = registry[entry.type];
    if (!definition) errors[`${path}.${index}`] = `This ${noun} type does not exist.`;
    // Hidden entries may be unfinished: they are never shown to visitors.
    else if (entry.visible) validateValues(definition.fields, entry.data, errors, `${path}.${index}.data`);
  });
  return errors;
}

export const validateBlocks = (blocks, errors = {}) => validateTyped(blocks, BLOCKS, 'blocks', MAX_BLOCKS, 'block', errors);

export function validateSections(sections, errors = {}) {
  validateTyped(sections, SECTIONS, 'sections', MAX_SECTIONS, 'section', errors);
  const anchors = new Map();
  sections.forEach((section, index) => {
    if (!section.anchor) return;
    if (!ANCHOR.test(section.anchor)) errors[`sections.${index}.anchor`] = 'Start with a letter; use letters, numbers and hyphens.';
    else if (anchors.has(section.anchor)) errors[`sections.${index}.anchor`] = 'Another section on this page uses this link name.';
    anchors.set(section.anchor, index);
  });
  return errors;
}
