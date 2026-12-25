import { createContext } from 'react';

/** { index } of the section on its page; the first one holds the page's main heading. */
export const PlaceContext = createContext({ index: 1 });

/** A small, repeatable amount of variation, so cards look placed by hand. */
const TILTS = [-3.2, 2.6, -1.6, 3.4, -2.4, 1.8];
export const tiltOf = (index) => `${TILTS[index % TILTS.length]}deg`;
