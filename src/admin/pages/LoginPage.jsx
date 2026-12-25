import { useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import Icon from '../../components/Icon';
import { useAuth, useTitle } from '../context';
import { Loading } from '../ui/basics';

// Only ever redirect back inside the admin panel.
const safeRedirect = (from) => (typeof from === 'string' && from.startsWith('/admin') && !from.startsWith('/admin/login') ? from : '/admin');

const LoginPage = () => {
  const { status, login } = useAuth();
  const location = useLocation();
  const passwordRef = useRef(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  useTitle('Sign in');

  if (status === 'loading') return <Loading label="Checking your session…" />;
  if (status === 'authenticated') return <Navigate to={safeRedirect(location.state?.from)} replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(email.trim(), password);
    } catch (problem) {
      setError(
        problem.code === 'db_not_configured'
          ? `${problem.message} DATABASE_SETUP.md explains how.`
          : problem.message,
      );
      setPassword('');
      passwordRef.current?.focus();
      setSubmitting(false);
    }
  };
  const invalid = { 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? 'login-error' : undefined };

  return (
    <main className="grid min-h-svh place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="panel p-6 sm:p-8">
          <span className="grid size-12 -rotate-6 place-items-center rounded-2xl bg-lemon text-2xl"><Icon name="pen-tool" /></span>
          <h1 className="mt-5">Sign in</h1>
          <p className="mt-1 text-soft">Edit your pages, projects and settings.</p>

          <form onSubmit={handleSubmit} className="mt-6 grid gap-4" noValidate>
            <div>
              <label htmlFor="login-email" className="mb-1 block font-semibold">Email</label>
              <input id="login-email" type="email" inputMode="email" autoComplete="username" className="input" value={email} onChange={(event) => setEmail(event.target.value)} {...invalid} required autoFocus />
            </div>
            <div>
              <label htmlFor="login-password" className="mb-1 block font-semibold">Password</label>
              <div className="relative">
                <input id="login-password" ref={passwordRef} type={showPassword ? 'text' : 'password'} autoComplete="current-password" className="input pr-16" value={password} onChange={(event) => setPassword(event.target.value)} {...invalid} required />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute inset-y-0 right-0 min-w-14 rounded-lg px-2 text-sm font-semibold text-soft hover:text-ink" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            {error && <p id="login-error" role="alert" className="rounded-xl bg-pink px-3 py-2.5 font-medium">{error}</p>}
            <button type="submit" className="btn btn-primary w-full" disabled={submitting || !email || !password}>{submitting ? 'Signing in…' : 'Sign in'}</button>
          </form>
        </div>
        {/* A full page load: the public site has its own stylesheet. */}
        <a href="/" className="mt-3 flex min-h-11 items-center justify-center gap-1 font-medium text-soft hover:text-ink"><Icon name="chevron-left" /> Back to the site</a>
      </div>
    </main>
  );
};

export default LoginPage;
