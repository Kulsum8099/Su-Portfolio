import { redirect } from 'react-router';

// Each screen's code downloads when it is first opened.
const screen = (load) => async () => ({ Component: (await load()).default });

/** Every screen under /admin; `Layout` checks who is signed in. */
export const adminRoutes = (Layout) => [
  { path: 'login', lazy: screen(() => import('./pages/LoginPage')) },
  {
    Component: Layout,
    children: [
      { index: true, lazy: screen(() => import('./pages/DashboardPage')) },
      { path: 'pages', lazy: screen(() => import('./pages/PagesListPage')) },
      { path: 'pages/:id', lazy: screen(() => import('./pages/PageEditorPage')) },
      { path: 'projects', lazy: screen(() => import('./pages/ProjectsListPage')) },
      { path: 'projects/:id', lazy: screen(() => import('./pages/ProjectEditorPage')) },
      { path: 'content/:name', lazy: screen(() => import('./pages/CollectionPage')) },
      { path: 'content/:name/:id', lazy: screen(() => import('./pages/EntryEditorPage')) },
      { path: 'profile', lazy: screen(() => import('./pages/ProfilePage')) },
      { path: 'settings', loader: () => redirect('/admin/settings/brand') },
      { path: 'settings/:group', lazy: screen(() => import('./pages/SettingsPage')) },
      { path: 'media', lazy: screen(() => import('./pages/MediaPage')) },
      { path: 'messages', lazy: screen(() => import('./pages/MessagesPage')) },
      { path: 'account', lazy: screen(() => import('./pages/AccountPage')) },
      { path: '*', lazy: screen(() => import('./pages/AdminNotFound')) },
    ],
  },
];
