import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import '../styles/fonts.css';
import AdminLayout from './AdminLayout';
import AdminRoot from './AdminRoot';
import Crash from './Crash';
import { adminRoutes } from './routes';

// The admin panel is an app of its own (admin.html): visitors never download
// it, and it does not carry the public site's code and styles.
const router = createBrowserRouter([
  { path: 'admin', element: <AdminRoot />, errorElement: <Crash />, hydrateFallbackElement: <div />, children: adminRoutes(AdminLayout) },
]);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
