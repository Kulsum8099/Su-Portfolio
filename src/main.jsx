import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import './styles/fonts.css';
import { prefetchSite } from './lib/siteStore';
import { router } from './router';
import { loadSections } from './sections/load';

// Fetch the content and the code for lower sections alongside the first render.
prefetchSite();
if (!window.location.pathname.startsWith('/projects/')) loadSections();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
