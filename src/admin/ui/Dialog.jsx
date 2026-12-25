import { useEffect, useId, useRef } from 'react';
import Icon from '../../components/Icon';

const SIZES = { sm: 'w-[27rem]', md: 'w-[40rem]', lg: 'w-[60rem]', full: 'is-full', drawer: 'is-drawer' };

/**
 * Modal window on the browser's own <dialog>: it traps focus, closes with Esc,
 * makes the page behind inert and gives focus back afterwards.
 */
const Dialog = ({ open, onClose, title, description, size = 'md', locked = false, bare = false, footer, children }) => {
  const ref = useRef(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, [open]);

  const close = () => !locked && onClose();
  return (
    <dialog
      ref={ref}
      className={`adm-dialog ${SIZES[size]}`}
      aria-labelledby={bare ? undefined : `${id}-title`}
      aria-label={bare ? title : undefined}
      aria-describedby={description ? `${id}-text` : undefined}
      onCancel={(event) => {
        if (event.target !== ref.current) return;
        event.preventDefault();
        close();
      }}
      onMouseDown={(event) => event.target === ref.current && close()}
    >
      {open && (bare ? children : (
        <>
          <div className="flex items-start gap-3 border-b border-line py-3 pr-3 pl-5">
            <div className="min-w-0 flex-1 py-2">
              <h2 id={`${id}-title`}>{title}</h2>
              {description && <p id={`${id}-text`} className="mt-0.5 text-soft">{description}</p>}
            </div>
            {!locked && (
              <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
                <Icon name="close" />
              </button>
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
        </>
      ))}
    </dialog>
  );
};

export default Dialog;
