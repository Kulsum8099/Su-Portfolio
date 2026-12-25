import { useCallback, useState } from 'react';
import Icon from '../components/Icon';
import { ToastContext } from './context';

const TONES = {
  success: { icon: 'check', className: 'bg-green' },
  error: { icon: 'close', className: 'bg-pink' },
  info: { icon: 'lightbulb', className: 'bg-blue' },
};

let nextId = 0;

/** Short confirmations ("Saved"), read out politely by screen readers. */
const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => setToasts((list) => list.filter((toast) => toast.id !== id)), []);

  const notify = useCallback(
    (message, { tone = 'success', action, duration = tone === 'error' || action ? 8000 : 4000 } = {}) => {
      nextId += 1;
      const id = nextId;
      setToasts((list) => [...list.slice(-2), { id, message, tone, action }]);
      setTimeout(() => dismiss(id), duration);
    },
    [dismiss],
  );

  return (
    <ToastContext value={notify}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-3 lg:bottom-6">
        {toasts.map(({ id, message, tone, action }) => (
          <div key={id} className="adm-toast pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-ink py-1.5 pr-1.5 pl-3 text-white shadow-lg">
            <span className={`grid size-7 shrink-0 place-items-center rounded-full text-ink ${TONES[tone].className}`}>
              <Icon name={TONES[tone].icon} />
            </span>
            <p className="min-w-0 flex-1 py-1.5">{message}</p>
            {action && (
              <button
                type="button"
                className="btn bg-white text-ink"
                onClick={() => {
                  dismiss(id);
                  action.onClick();
                }}
              >
                {action.label}
              </button>
            )}
            <button type="button" onClick={() => dismiss(id)} className="btn btn-icon" aria-label="Dismiss">
              <Icon name="close" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  );
};

export default ToastProvider;
