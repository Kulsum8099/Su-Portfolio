import { useRef, useState } from 'react';
import { useText } from '../lib/siteStore';
import Icon from './Icon';
import Picture from './Picture';

/**
 * Two images under a divider. The divider is a real range input, so it works
 * with a mouse, touch, and the arrow keys.
 */
const CompareSlider = ({ before, after, beforeLabel, afterLabel, hint, start = 50, sizes, priority }) => {
  const text = useText();
  const [value, setValue] = useState(start);
  const box = useRef(null);
  if (!before?.url || !after?.url) return null;

  // Dragging anywhere follows the pointer, not only on the handle.
  const follow = (event) => {
    const { left, width } = box.current.getBoundingClientRect();
    setValue(Math.round(Math.min(100, Math.max(0, ((event.clientX - left) / width) * 100)) * 10) / 10);
  };

  return (
    <figure className="compare-figure">
      <div
        ref={box}
        className="compare"
        style={{ '--at': `${value}%`, aspectRatio: after.width && after.height ? `${after.width} / ${Math.min(after.height, after.width)}` : '4 / 3' }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          follow(event);
        }}
        onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && follow(event)}
      >
        <Picture image={after} sizes={sizes} priority={priority} className="compare-after" />
        <Picture image={before} sizes={sizes} priority={priority} className="compare-before" />
        {beforeLabel && <span className="compare-label left" data-hidden={value < 16 || undefined}>{beforeLabel}</span>}
        {afterLabel && <span className="compare-label right" data-hidden={value > 84 || undefined}>{afterLabel}</span>}
        <span className="compare-line" aria-hidden="true"><span><Icon name="chevrons-horizontal" /></span></span>
        <input
          type="range"
          min="0"
          max="100"
          value={value}
          aria-label={text.sliderName}
          onChange={(event) => setValue(Number(event.target.value))}
        />
      </div>
      {hint && <figcaption className="small soft">{hint}</figcaption>}
    </figure>
  );
};

export default CompareSlider;
