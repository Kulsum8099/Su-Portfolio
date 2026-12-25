import { useRouteError } from 'react-router';
import { ErrorState } from './ui/basics';

/** After an update the old code of a screen may be gone; reloading fetches the new one. */
const Crash = () => {
  const error = useRouteError();
  if (import.meta.env.DEV) console.error(error);
  return (
    <main className="adm grid min-h-svh place-items-center p-4">
      <ErrorState title="This screen didn’t load" error={{ message: 'Check your connection, then load the page again.' }} onRetry={() => window.location.reload()} />
    </main>
  );
};

export default Crash;
