// A small, safe subset of Markdown. It is parsed into plain data and drawn
// with React elements, so stored text can never become HTML or script.
import { isSafeHref } from './fields.js';

const INLINE = /(\*\*[^*\n]+\*\*|==[^=\n]+==|\*[^*\n]+\*|`[^`\n]+`|\[[^\]\n]+\]\([^)\s]+\))/g;

/** "**bold**, *accent*, ==mark==, `code`, [text](link)" → [{ type, text, href }] */
export function parseInline(value) {
  return String(value ?? '')
    .split(INLINE)
    .filter(Boolean)
    .map((part) => {
      if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) return { type: 'bold', text: part.slice(2, -2) };
      if (part.length > 4 && part.startsWith('==') && part.endsWith('==')) return { type: 'mark', text: part.slice(2, -2) };
      if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) return { type: 'accent', text: part.slice(1, -1) };
      if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) return { type: 'code', text: part.slice(1, -1) };
      const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
      if (link) return isSafeHref(link[2]) ? { type: 'link', text: link[1], href: link[2] } : { type: 'text', text: link[1] };
      return { type: 'text', text: part };
    });
}

/** Removes the formatting marks, for places that need plain text. */
export const plainText = (value) =>
  parseInline(value).map((part) => part.text).join('').replace(/^\s*(#{2,4}|[-*]|\d+\.|>)\s+/gm, '').replace(/\s+/g, ' ').trim();

const LINE_TYPES = [
  ['heading', /^(#{2,4})\s+(.+)$/],
  ['bullet', /^[-*]\s+(.+)$/],
  ['number', /^\d+[.)]\s+(.+)$/],
  ['quote', /^>\s?(.*)$/],
];

/** Splits rich text into headings, paragraphs, lists and quotes. */
export function parseRichText(value) {
  const blocks = [];
  let open = null;
  const close = () => {
    open = null;
  };
  for (const raw of String(value ?? '').split('\n')) {
    const line = raw.trim();
    if (!line) {
      close();
      continue;
    }
    const match = LINE_TYPES.map(([type, pattern]) => [type, pattern.exec(line)]).find(([, found]) => found);
    if (!match) {
      if (open?.type === 'paragraph') open.lines.push(line);
      else blocks.push((open = { type: 'paragraph', lines: [line] }));
      continue;
    }
    const [type, found] = match;
    if (type === 'heading') {
      blocks.push({ type: 'heading', level: found[1].length, text: found[2] });
      close();
    } else {
      const kind = { bullet: 'bullets', number: 'numbers', quote: 'quote' }[type];
      if (open?.type !== kind) blocks.push((open = { type: kind, lines: [] }));
      open.lines.push(found[1]);
    }
  }
  return blocks;
}
