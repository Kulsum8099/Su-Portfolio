import { useId, useRef } from 'react';
import Icon from '../../components/Icon';

/**
 * A button that opens a short list of actions.
 * @param items [{ label, icon, onSelect, danger, disabled, href }], falsy ones are skipped
 */
const Menu = ({ label, items, icon = 'dots', className = 'btn btn-ghost btn-icon btn-sm', children }) => {
  const id = useId();
  const button = useRef(null);
  const panel = useRef(null);
  const close = () => panel.current?.hidePopover();

  const place = (event) => {
    if (event.newState !== 'open') return;
    const anchor = button.current.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = panel.current;
    const below = anchor.bottom + 6 + height < window.innerHeight;
    Object.assign(panel.current.style, {
      left: `${Math.max(8, Math.min(anchor.right - width, window.innerWidth - width - 8))}px`,
      top: `${Math.max(8, below ? anchor.bottom + 6 : anchor.top - height - 6)}px`,
    });
    panel.current.querySelector('[role="menuitem"]:not(:disabled)')?.focus();
  };

  const onKeyDown = (event) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const options = [...panel.current.querySelectorAll('[role="menuitem"]:not(:disabled)')];
    options[(options.indexOf(document.activeElement) + step + options.length) % options.length]?.focus();
  };

  const itemClass = (danger) =>
    `flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left font-medium enabled:hover:bg-canvas focus-visible:bg-canvas disabled:opacity-45 ${danger ? 'text-danger' : ''}`;

  return (
    <>
      <button ref={button} type="button" className={className} popoverTarget={id} aria-haspopup="menu" aria-label={children ? undefined : label}>
        {children ?? (icon === 'dots' ? <Dots /> : <Icon name={icon} />)}
      </button>
      <div ref={panel} id={id} popover="auto" role="menu" aria-label={label} className="adm-menu" onToggle={place} onKeyDown={onKeyDown}>
        {items.filter(Boolean).map((item) =>
          item.href ? (
            <a key={item.label} role="menuitem" href={item.href} target="_blank" rel="noopener noreferrer" className={itemClass(false)} onClick={close}>
              <Icon name={item.icon} className={item.iconClass} /> {item.label}
            </a>
          ) : (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              className={itemClass(item.danger)}
              onClick={() => {
                close();
                item.onSelect();
              }}
            >
              <Icon name={item.icon} className={item.iconClass} /> {item.label}
            </button>
          ),
        )}
      </div>
    </>
  );
};

const Dots = () => (
  <svg className="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="5" cy="12" r="1.9" />
    <circle cx="12" cy="12" r="1.9" />
    <circle cx="19" cy="12" r="1.9" />
  </svg>
);

export default Menu;
