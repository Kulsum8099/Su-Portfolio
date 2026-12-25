// Nothing a visitor can read may live in the code: every word belongs in the
// CMS. This reads the source of the public site and reports any text it finds.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from '@babel/parser';
import babelTraverse from '@babel/traverse';

const traverse = babelTraverse.default ?? babelTraverse;
const SRC = new URL('../src/', import.meta.url);

/** The only words allowed in the code, each with the reason. */
const ALLOWED = {
  'components/Footer.jsx': { LinkedIn: 'The brand name of the profile field called LinkedIn.' },
  'pages/errorText.js': { '*': 'Shown only when the content itself cannot be loaded; saved wording replaces it after the first visit.' },
  'lib/api.js': { '*': 'Technical errors for the admin panel and the console, never drawn on the site.' },
  'lib/siteStore.js': { 'Project not found.': 'Technical error; the page shows “Project not found” from Site text.' },
};

const READABLE_PROPS = /^(alt|title|placeholder|label|aria-label|aria-description|aria-roledescription|aria-valuetext|text|heading|caption|content|note)$/;
const looksLikeText = (value) => /\p{L}{2,}/u.test(value);

function findText(source) {
  const found = [];
  const add = (node, value) => {
    const text = value.replace(/\s+/g, ' ').trim();
    if (looksLikeText(text)) found.push({ text, line: node.loc.start.line });
  };
  /** Text an expression can turn into: "a", cond ? "a" : "b", x || "a", `a ${b}`. */
  const read = (node) => {
    if (!node) return;
    if (node.type === 'StringLiteral') add(node, node.value);
    else if (node.type === 'TemplateLiteral') node.quasis.forEach((part) => add(node, part.value.cooked));
    else if (node.type === 'ConditionalExpression') [node.consequent, node.alternate].forEach(read);
    else if (node.type === 'LogicalExpression') [node.left, node.right].forEach(read);
    else if (node.type === 'BinaryExpression' && node.operator === '+') [node.left, node.right].forEach(read);
  };
  traverse(parse(source, { sourceType: 'module', plugins: ['jsx'] }), {
    JSXText: ({ node }) => add(node, node.value),
    JSXExpressionContainer: ({ node, parent }) => {
      if (parent.type !== 'JSXAttribute') read(node.expression);
      else if (READABLE_PROPS.test(parent.name.name)) read(node.expression);
    },
    JSXAttribute: ({ node }) => {
      if (READABLE_PROPS.test(node.name.name) && node.value?.type === 'StringLiteral') add(node, node.value.value);
    },
    // document.title = "…", element.textContent = "…"
    AssignmentExpression: ({ node }) => {
      if (/^(title|textContent|innerText|innerHTML|alt|placeholder)$/.test(node.left.property?.name ?? '')) read(node.right);
    },
    // { label: "…" }, passed on to a component
    ObjectProperty: ({ node }) => {
      if (READABLE_PROPS.test(node.key.name ?? node.key.value ?? '')) read(node.value);
    },
    // Sentences anywhere else, such as constants that are drawn later.
    StringLiteral: ({ node, parent }) => {
      if (parent.type !== 'JSXAttribute' && !parent.type.startsWith('Import') && /^[\p{Lu}][\p{L}’']+([ ,][\p{L}\d’'-]+)+[.!?…]?$/u.test(node.value)) add(node, node.value);
    },
  });
  return found;
}

const files = readdirSync(SRC, { recursive: true })
  .map((name) => name.replaceAll('\\', '/'))
  .filter((name) => /\.jsx?$/.test(name) && !name.startsWith('admin/'));

test('the public site has no hardcoded text', () => {
  const problems = [];
  for (const name of files) {
    const allowed = ALLOWED[name] ?? {};
    for (const { text, line } of findText(readFileSync(new URL(name, SRC), 'utf8'))) {
      if (!allowed['*'] && !allowed[text]) problems.push(`src/${name}:${line} “${text}”`);
    }
  }
  assert.deepEqual(problems, [], 'Move this text into the CMS (shared/cms) and read it from there.');
  assert.ok(files.length > 40, 'The scan must cover the whole public site.');
});

test('the scan notices text in every place it can hide', () => {
  const planted = [
    '<p>Hello there</p>',
    '<p>{"Hello there"}</p>',
    '<p>{open ? "Hello there" : ""}</p>',
    '<p>{data.title || "Hello there"}</p>',
    '<p>{`Hello there ${name}`}</p>',
    '<img alt="Hello there" />',
    '<button aria-label={open ? "Hello there" : text.close} />',
    '<input placeholder="Hello there" />',
    '(() => { document.title = "Hello there"; })()',
    '[{ name: "Hello there" }]',
    '[{ label: "Hello there" }]',
  ];
  for (const code of planted) assert.ok(findText(code).some(({ text }) => text.startsWith('Hello there')), code);
});

test('every allowed exception is still needed', () => {
  for (const [name, words] of Object.entries(ALLOWED)) {
    const texts = findText(readFileSync(new URL(name, SRC), 'utf8')).map(({ text }) => text);
    for (const word of Object.keys(words)) assert.ok(word === '*' ? texts.length > 0 : texts.includes(word), `${name}: ${word}`);
  }
});
