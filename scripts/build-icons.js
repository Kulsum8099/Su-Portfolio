// Builds public/icons.svg, one sprite with every icon the CMS offers, so the
// site never ships an icon library to visitors.
//   npm run icons
import { writeFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as lu from 'react-icons/lu';
import * as ri from 'react-icons/ri';
import * as si from 'react-icons/si';
import { ICONS } from '../shared/cms/icons.js';

const sets = { Lu: lu, Ri: ri, Si: si };
const symbols = Object.entries(ICONS).map(([key, { source }]) => {
  const Icon = sets[source.slice(0, 2)][source];
  if (!Icon) throw new Error(`Icon "${source}" (${key}) does not exist in react-icons.`);
  const svg = renderToStaticMarkup(createElement(Icon));
  const viewBox = /viewBox="([^"]+)"/.exec(svg)[1];
  const inner = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const stroke = source.startsWith('Lu')
    ? ' fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
    : ' fill="currentColor"';
  return `<symbol id="${key}" viewBox="${viewBox}"${stroke}>${inner}</symbol>`;
});

writeFileSync(
  new URL('../public/icons.svg', import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg">${symbols.join('')}</svg>\n`,
);
console.log(`Wrote ${symbols.length} icons to public/icons.svg`);
