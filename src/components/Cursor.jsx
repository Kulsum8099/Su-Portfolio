import { useEffect, useRef, useState } from 'react';
import { useMotion, useMediaQuery } from '../lib/motion';
import { useSite } from '../lib/siteStore';

/** Follows the pointer beside the normal cursor; never replaces it or blocks clicks. */
const Cursor = () => {
  const { extras } = useSite().settings;
  const precise = useMediaQuery('(hover: hover) and (pointer: fine)');
  const motion = useMotion();
  const ref = useRef(null);
  const [dragging, setDragging] = useState(false);
  const enabled = extras.cursor !== 'none' && precise && motion !== 'off';

  useEffect(() => {
    if (!enabled) return;
    const element = ref.current;
    const target = { x: 0, y: 0 };
    const position = { x: 0, y: 0 };
    let frame = 0;
    const step = () => {
      position.x += (target.x - position.x) * 0.2;
      position.y += (target.y - position.y) * 0.2;
      const lookX = Math.max(-1, Math.min(1, (target.x - position.x) / 30));
      const lookY = Math.max(-1, Math.min(1, (target.y - position.y) / 30));
      element.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;
      element.style.setProperty('--look-x', lookX.toFixed(2));
      element.style.setProperty('--look-y', lookY.toFixed(2));
      // Rests when the pointer rests, so an idle page does no work.
      frame = Math.hypot(target.x - position.x, target.y - position.y) > 0.3 ? requestAnimationFrame(step) : 0;
    };
    const move = (event) => {
      if (element.dataset.on !== 'true') Object.assign(position, { x: event.clientX, y: event.clientY });
      element.dataset.on = 'true';
      Object.assign(target, { x: event.clientX, y: event.clientY });
      setDragging(Boolean(event.target.closest?.('.compare')));
      frame ||= requestAnimationFrame(step);
    };
    const leave = () => { element.dataset.on = 'false'; };
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(frame);
    };
  }, [enabled]);

  if (!enabled) return null;
  const label = dragging ? extras.dragLabel : extras.cursor === 'name' ? extras.cursorLabel : '';
  return (
    <div ref={ref} className="cursor" data-kind={label ? 'name' : extras.cursor} aria-hidden="true">
      {label ? <span className="cursor-name">{label}</span> : extras.cursor === 'eyes' ? <><i><b /></i><i><b /></i></> : null}
    </div>
  );
};

export default Cursor;
