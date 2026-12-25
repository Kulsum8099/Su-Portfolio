import { createContext, use } from 'react';

/** Site-wide actions, such as opening the contact window. */
export const UiContext = createContext({ openContact: () => {} });
export const useUi = () => use(UiContext);
