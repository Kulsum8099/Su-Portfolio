import { useEffect, useRef, useState } from 'react';

const EDGE = 72;

/**
 * A list that can be put in order by dragging a handle (mouse, pen or finger)
 * or with the arrow keys while the handle has focus.
 * `children(item, index, handle)` draws one row; `handle` is the drag button.
 */
const Sortable = ({ items, getKey, onMove, itemLabel, children, className = 'grid gap-2', disabled = false }) => {
  const list = useRef(null);
  const drag = useRef(null);
  const [state, setState] = useState(null);
  const [announcement, setAnnouncement] = useState('');

  // Stop a drag cleanly if the list disappears half way.
  useEffect(() => () => cancelAnimationFrame(drag.current?.frame), []);

  const move = (from, to) => {
    if (to < 0 || to >= items.length || from === to) return;
    onMove(from, to);
    setAnnouncement(`${itemLabel(items[from], from)} moved to position ${to + 1} of ${items.length}.`);
    const key = getKey(items[from], from);
    requestAnimationFrame(() => list.current?.querySelector(`:scope > [data-key="${CSS.escape(String(key))}"] [data-handle]`)?.focus());
  };

  const position = ({ from, y, startY, scrollY, rects, size }) => {
    const dy = y - startY + window.scrollY - scrollY;
    const center = rects[from].middle + dy;
    return { from, to: rects.filter((rect, index) => index !== from && rect.middle < center).length, dy, size };
  };
  const update = () => drag.current && setState(position(drag.current));

  const autoScroll = () => {
    const current = drag.current;
    if (!current) return;
    const speed = current.y < EDGE ? current.y - EDGE : current.y > window.innerHeight - EDGE ? current.y - window.innerHeight + EDGE : 0;
    if (speed) {
      window.scrollBy(0, speed / 5);
      update();
    }
    current.frame = requestAnimationFrame(autoScroll);
  };

  const start = (event, from) => {
    if (event.button !== 0 || disabled) return;
    event.preventDefault();
    event.currentTarget.focus();
    event.currentTarget.setPointerCapture(event.pointerId);
    const rects = [...list.current.children].filter((child) => child.dataset.key !== undefined).map((child) => {
      const { top, height } = child.getBoundingClientRect();
      return { top, height, middle: top + height / 2 };
    });
    const gap = rects.length > 1 ? Math.max(0, rects[1].top - rects[0].top - rects[0].height) : 0;
    drag.current = { from, startY: event.clientY, y: event.clientY, scrollY: window.scrollY, rects, size: rects[from].height + gap };
    drag.current.frame = requestAnimationFrame(autoScroll);
    update();
  };

  const finish = (cancelled) => {
    if (!drag.current) return;
    cancelAnimationFrame(drag.current.frame);
    // Worked out again: the last movement may not have been drawn yet.
    const { from, to } = position(drag.current);
    drag.current = null;
    if (!cancelled) move(from, to);
    setState(null);
  };

  const styleFor = (index) => {
    if (!state) return undefined;
    if (state.from === index) return { transform: `translateY(${state.dy}px)`, position: 'relative', zIndex: 5 };
    const { from, to, size } = state;
    const shift = index > from && index <= to ? -size : index < from && index >= to ? size : 0;
    return { transform: `translateY(${shift}px)`, transition: 'transform .16s' };
  };

  const handleFor = (item, index) => (
    <button
      type="button"
      data-handle=""
      className="btn btn-ghost btn-icon btn-sm touch-none text-mute"
      style={{ cursor: state ? 'grabbing' : 'grab' }}
      aria-label={`Move ${itemLabel(item, index)}, position ${index + 1} of ${items.length}. Use the arrow keys.`}
      disabled={disabled || items.length < 2}
      onPointerDown={(event) => start(event, index)}
      onPointerMove={(event) => {
        if (!drag.current) return;
        drag.current.y = event.clientY;
        update();
      }}
      onPointerUp={(event) => {
        if (drag.current) drag.current.y = event.clientY;
        finish(false);
      }}
      onPointerCancel={() => finish(true)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') finish(true);
        const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
        if (!step) return;
        event.preventDefault();
        move(index, index + step);
      }}
    >
      <svg className="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {[7, 12, 17].flatMap((y) => [9, 15].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" />))}
      </svg>
    </button>
  );

  return (
    <>
      <ul ref={list} className={className}>
        {items.map((item, index) => (
          <li key={getKey(item, index)} data-key={getKey(item, index)} style={styleFor(index)} className="min-w-0">
            {children(item, index, handleFor(item, index))}
          </li>
        ))}
      </ul>
      <p className="sr-only" aria-live="assertive">{announcement}</p>
    </>
  );
};

export default Sortable;
