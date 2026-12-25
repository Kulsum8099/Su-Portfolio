import { createBrowserRouter } from 'react-router';
import PublicLayout from './layouts/PublicLayout';
import NotFound from './pages/NotFound';
import RouteError from './pages/RouteError';
import SitePage from './pages/SitePage';

// Case studies download their code when visited. The admin panel is a separate app (admin.html).
const lazyPage = (load) => async () => ({ Component: (await load()).default });

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <div className="site" />,
    children: [
      { index: true, element: <SitePage slug="home" /> },
      { path: 'projects/:slug', lazy: lazyPage(() => import('./pages/ProjectPage')) },
      // Every other address is a page from the page builder.
      { path: ':slug', element: <SitePage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
