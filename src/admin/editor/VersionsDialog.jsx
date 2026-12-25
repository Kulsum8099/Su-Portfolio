import { useState } from 'react';
import { useResource } from '../../lib/resource';
import { adminApi } from '../api';
import { useToast } from '../context';
import { EmptyState, ErrorState, Loading } from '../ui/basics';
import Dialog from '../ui/Dialog';
import { exactTime, timeAgo } from '../ui/format';

const Versions = ({ kind, id, onOpen, onClose }) => {
  const notify = useToast();
  const [busy, setBusy] = useState(null);
  const { data, error, isLoading, reload } = useResource(`admin:versions:${kind}:${id}`, () => adminApi.versions(kind, id), { maxAgeMs: 0 });
  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data.length) return <EmptyState icon="clock" title="No earlier versions yet">A copy is kept each time you save over existing content.</EmptyState>;

  const open = async (version) => {
    setBusy(version.id);
    try {
      onOpen(await adminApi.version(version.id));
      onClose();
      notify(`Version from ${exactTime(version.createdAt)} opened. Save to make it live.`, { tone: 'info' });
    } catch (problem) {
      notify(problem.message, { tone: 'error' });
      setBusy(null);
    }
  };
  return (
    <ul className="grid gap-2">
      {data.map((version) => (
        <li key={version.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-canvas py-2 pr-2 pl-4">
          <span className="min-w-0">
            <span className="font-semibold">{exactTime(version.createdAt)}</span>
            <span className="block text-sm text-soft">
              {timeAgo(version.createdAt)}{version.savedBy && `, replaced by ${version.savedBy}`}
            </span>
          </span>
          <button type="button" className="btn btn-secondary" onClick={() => open(version)} disabled={Boolean(busy)}>
            {busy === version.id ? 'Opening…' : 'Open'}
          </button>
        </li>
      ))}
    </ul>
  );
};

const VersionsDialog = ({ open, onClose, ...props }) => (
  <Dialog
    open={open}
    onClose={onClose}
    title="Earlier versions"
    description="Opening one fills in the form. The site only changes when you save."
  >
    <Versions onClose={onClose} {...props} />
  </Dialog>
);

export default VersionsDialog;
