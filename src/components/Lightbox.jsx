import { useRef } from 'react';
import { fill, useText } from '../lib/siteStore';
import Dialog from './Dialog';
import Icon from './Icon';
import Picture from './Picture';

/** Full-screen image viewer: arrow keys, buttons or swipe to browse, Esc to close. */
const Lightbox = ({ images, index, onClose, onChange }) => {
  const text = useText();
  const open = index !== null && index !== undefined;
  const entry = open ? images[index] : null;
  const count = images.length;
  const go = (step) => onChange((index + step + count) % count);

  const startX = useRef(null);
  const swipe = {
    onPointerDown: (event) => { startX.current = event.clientX; },
    onPointerUp: (event) => {
      if (startX.current !== null && count > 1 && Math.abs(event.clientX - startX.current) > 50) go(event.clientX < startX.current ? 1 : -1);
      startX.current = null;
    },
  };

  return (
    <Dialog open={open} onClose={onClose} label={text.viewer} className="lightbox">
      {entry && (
        <div
          className="lightbox-inner"
          onKeyDown={(event) => {
            if (count > 1 && event.key === 'ArrowRight') go(1);
            if (count > 1 && event.key === 'ArrowLeft') go(-1);
          }}
        >
          <div className="lightbox-bar">
            <p aria-live="polite">{count > 1 && fill(text.imageCount, { current: index + 1, total: count })}</p>
            <button type="button" className="round" onClick={onClose} aria-label={text.close}><Icon name="close" /></button>
          </div>
          <figure {...swipe}>
            <Picture key={entry.image.url} image={entry.image} priority alt={entry.image.alt || entry.caption} />
            {entry.caption && <figcaption>{entry.caption}</figcaption>}
          </figure>
          {count > 1 && (
            <div className="lightbox-nav">
              <button type="button" className="round" onClick={() => go(-1)} aria-label={text.previous}><Icon name="chevron-left" /></button>
              <button type="button" className="round" onClick={() => go(1)} aria-label={text.next}><Icon name="chevron-right" /></button>
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
};

export default Lightbox;
