import { useId, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router';
import Icon from '../components/Icon';
import { useResource } from '../lib/resource';
import { adminApi } from './api';
import { useAuth } from './context';
import { ErrorState, Loading } from './ui/basics';
import Dialog from './ui/Dialog';

const NAV = [
  { items: [{ to: '/admin', label: 'Dashboard', icon: 'layout', end: true }, { to: '/admin/messages', label: 'Messages', icon: 'mail', count: 'unread' }] },
  {
    title: 'Content',
    items: [
      { to: '/admin/pages', label: 'Pages', icon: 'layers' },
      { to: '/admin/projects', label: 'Projects', icon: 'folder' },
      { to: '/admin/content/services', label: 'Services', icon: 'briefcase' },
      { to: '/admin/content/testimonials', label: 'Testimonials', icon: 'quote' },
      { to: '/admin/content/faqs', label: 'FAQs', icon: 'help' },
      { to: '/admin/profile', label: 'Profile', icon: 'user' },
      { to: '/admin/media', label: 'Media library', icon: 'image' },
    ],
  },
  {
    title: 'Design',
    items: [
      { to: '/admin/settings/theme', label: 'Appearance', icon: 'palette' },
      { to: '/admin/settings/navigation', label: 'Navigation', icon: 'compass' },
      { to: '/admin/settings/footer', label: 'Footer', icon: 'align-left' },
      { to: '/admin/settings/extras', label: 'Loader and cursor', icon: 'pointer' },
    ],
  },
  {
    title: 'Settings',
    items: [
      { to: '/admin/settings/brand', label: 'Brand', icon: 'star' },
      { to: '/admin/settings/contact', label: 'Contact form', icon: 'message' },
      { to: '/admin/settings/seo', label: 'Search and sharing', icon: 'search' },
      { to: '/admin/settings/text', label: 'Site text', icon: 'type' },
      { to: '/admin/account', label: 'Account', icon: 'shield' },
    ],
  },
];

const Sidebar = ({ counts, email, onLeave, onNavigate }) => (
  <div className="flex h-full flex-col">
    <p className="flex items-center gap-2.5 px-5 pt-5 pb-3 text-lg font-bold">
      <span className="grid size-9 -rotate-6 place-items-center rounded-xl bg-lemon"><Icon name="pen-tool" /></span>
      Your site
    </p>
    <nav aria-label="Admin" className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
      {NAV.map(({ title, items }) => (
        <div key={title ?? 'main'} className="mt-3">
          {title && <h2 className="px-3 pb-1 text-sm font-semibold text-mute">{title}</h2>}
          <ul>
            {items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium pointer-fine:min-h-8 ${isActive ? 'bg-ink text-white' : 'hover:bg-canvas-deep'}`}
                >
                  <Icon name={item.icon} />
                  <span className="flex-1">{item.label}</span>
                  {counts?.[item.count] > 0 && <span className="badge bg-lemon text-ink" aria-label={`${counts[item.count]} unread`}>{counts[item.count]}</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
    <div className="border-t border-line p-3">
      <a href="/" target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium hover:bg-canvas-deep">
        <Icon name="external-link" /> View site
      </a>
      <button type="button" className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left font-medium hover:bg-canvas-deep" onClick={onLeave}>
        <Icon name="arrow-left" />
        <span className="min-w-0">Sign out<span className="block truncate text-sm font-normal text-mute">{email}</span></span>
      </button>
    </div>
  </div>
);

/** Asks for the password again when the session ends mid-edit, keeping unsaved work on screen. */
const ReauthDialog = ({ open, email }) => {
  const { login } = useAuth();
  const id = useId();
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      setPassword('');
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={() => {}} locked size="sm" title="Your session expired" description={`Sign in again as ${email} to keep working. Your unsaved changes are still here.`}>
      <form onSubmit={submit}>
        <label htmlFor={`${id}-password`} className="mb-1 block font-semibold">Password</label>
        <input
          id={`${id}-password`}
          type="password"
          autoComplete="current-password"
          className="input"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          required
        />
        {error && <p id={`${id}-error`} className="mt-1 text-sm font-semibold text-danger">{error}</p>}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <a href="/admin/login" className="btn btn-ghost">Go to the sign-in page</a>
          <button type="submit" className="btn btn-primary" disabled={busy || !password}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </div>
      </form>
    </Dialog>
  );
};

const SignedIn = () => {
  const { admin, expired, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const { data } = useResource('admin:overview', adminApi.overview, { maxAgeMs: 60_000 });
  const location = useLocation();
  const current = NAV.flatMap((group) => group.items).findLast((item) => (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)));
  const sidebar = { counts: data?.counts, email: admin?.email, onLeave: logout };

  return (
    <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a className="adm-skip" href="#admin-main">Skip to content</a>
      <aside className="sticky top-0 hidden h-svh border-r border-line lg:block">
        <Sidebar {...sidebar} />
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-canvas px-2 py-1.5 lg:hidden">
          <button type="button" className="btn btn-ghost btn-icon relative" onClick={() => setMenuOpen(true)} aria-label={`Menu${data?.counts.unread ? `, ${data.counts.unread} unread messages` : ''}`}>
            <Icon name="menu" className="text-xl" />
            {data?.counts.unread > 0 && <span className="absolute top-2 right-2 size-2.5 rounded-full bg-danger" />}
          </button>
          <span className="min-w-0 flex-1 truncate font-semibold">{current?.label ?? 'Admin'}</span>
          <a href="/" target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-icon" aria-label="View site (opens in a new tab)"><Icon name="external-link" /></a>
        </header>
        <main id="admin-main" tabIndex={-1} className="mx-auto max-w-[100rem] px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-16">
          <Outlet />
        </main>
      </div>

      <Dialog open={menuOpen} onClose={() => setMenuOpen(false)} title="Menu" size="drawer" bare>
        <Sidebar {...sidebar} onNavigate={() => setMenuOpen(false)} />
      </Dialog>
      <ReauthDialog open={expired} email={admin?.email ?? ''} />
    </div>
  );
};

const AdminLayout = () => {
  const { status, error } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <Loading label="Checking your session…" />;
  if (status === 'anonymous') {
    return <Navigate to="/admin/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  if (status === 'error') {
    return (
      <main className="grid min-h-svh place-items-center p-4">
        <ErrorState
          title="The admin panel can’t reach the server"
          error={error?.code === 'db_not_configured' ? { message: `${error.message} DATABASE_SETUP.md explains how.` } : error}
          onRetry={() => window.location.reload()}
        />
      </main>
    );
  }
  return <SignedIn />;
};

export default AdminLayout;
