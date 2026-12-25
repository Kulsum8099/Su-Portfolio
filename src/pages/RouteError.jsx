import { useRouteError } from 'react-router';
import { starterMessages } from './errorText';
import '../styles/site.css';

/** Last resort, when a page's code or content couldn't be loaded at all. */
const RouteError = () => {
  const error = useRouteError();
  if (import.meta.env.DEV) console.error(error);
  const signIn = error?.status === 401;
  const text = starterMessages();
  return (
    <main className="site bg-paper">
      <div className="wrap section section-head" role="alert">
        <h1 className="heading">{signIn ? text.signInTitle : text.errorTitle}</h1>
        <p className="lead">{signIn ? text.signInText : text.errorText}</p>
        {signIn ? (
          <a className="button primary" href="/admin/login">{text.signInButton}</a>
        ) : (
          <button type="button" className="button primary" onClick={() => window.location.reload()}>{text.retry}</button>
        )}
      </div>
    </main>
  );
};

export default RouteError;
