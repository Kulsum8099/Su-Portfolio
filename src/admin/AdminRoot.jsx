import { Outlet, ScrollRestoration } from 'react-router';
import './admin.css';
import AuthProvider from './AuthProvider';
import ToastProvider from './ToastProvider';

/** Everything under /admin: sign-in state and notifications. */
const AdminRoot = () => (
  <div className="adm">
    <AuthProvider>
      <ToastProvider>
        <Outlet />
        <ScrollRestoration />
      </ToastProvider>
    </AuthProvider>
  </div>
);

export default AdminRoot;
