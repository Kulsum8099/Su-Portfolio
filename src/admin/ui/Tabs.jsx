import { useRef } from 'react';

/** Tab row; the panel is drawn by the caller with `role="tabpanel"`. */
const Tabs = ({ id, label, tabs, value, onChange }) => {
  const list = useRef(null);
  const onKeyDown = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = tabs.findIndex((tab) => tab.value === value);
    const next = tabs[(index + step + tabs.length) % tabs.length];
    onChange(next.value);
    list.current.querySelector(`[data-tab="${next.value}"]`).focus();
  };
  return (
    <div ref={list} role="tablist" aria-label={label} className="flex gap-1 border-b border-line" onKeyDown={onKeyDown}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          id={`${id}-tab-${tab.value}`}
          data-tab={tab.value}
          aria-selected={value === tab.value}
          aria-controls={`${id}-panel`}
          tabIndex={value === tab.value ? 0 : -1}
          className="-mb-px flex min-h-11 items-center gap-2 border-b-2 border-transparent px-3 font-semibold text-soft hover:text-ink aria-selected:border-ink aria-selected:text-ink"
          onClick={() => onChange(tab.value)}
        >
          {tab.label}
          {tab.errors > 0 && <span className="badge bg-pink" aria-label={`${tab.errors} to fix`}>{tab.errors}</span>}
        </button>
      ))}
    </div>
  );
};

export default Tabs;
