import { useEffect, useRef } from 'react';
import { isFramed } from '../lib/preview';

/**
 * Accessible modal on top of the native <dialog>. The browser provides the
 * focus trap, Esc handling, an inert page behind it and focus restoration
 * on close. Content only mounts while open.
 */
const Dialog = ({ open, onClose, labelledBy, label, className = '', children }) => {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) {
      // In the admin panel's preview, a real modal would take the cursor out of
      // the field someone is typing in beside it.
      if (isFramed()) dialog.setAttribute('open', '');
      else dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Keep the page behind the dialog from scrolling while it is open.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const { overflow, paddingRight } = root.style;
    const scrollbar = window.innerWidth - root.clientWidth;
    root.style.overflow = 'hidden';
    if (scrollbar) root.style.paddingRight = `${scrollbar}px`;
    return () => Object.assign(root.style, { overflow, paddingRight });
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
      className={`dialog ${className}`}
      onCancel={(event) => {
        event.preventDefault(); // let React state decide when to close
        onClose();
      }}
      onPointerDown={(event) => {
        if (event.target === ref.current) onClose(); // the backdrop
      }}
    >
      {open && children}
    </dialog>
  );
};

export default Dialog;
