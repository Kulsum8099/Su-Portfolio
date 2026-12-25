import { useEffect, useEffectEvent, useRef, useState } from 'react';
import Icon from '../../components/Icon';
import { onPreviewMessage, sendPreview } from '../../lib/preview';
import { Segmented } from '../ui/basics';

const DEVICES = [
  { value: 'desktop', label: 'Desktop', icon: 'monitor', width: 1280 },
  { value: 'tablet', label: 'Tablet', icon: 'tablet', width: 820 },
  { value: 'phone', label: 'Phone', icon: 'smartphone', width: 390 },
];
const SEND_DELAY = 180;

/**
 * The real site in a frame, showing unsaved edits as they are typed.
 * @param path    page to show, e.g. "/services"
 * @param patch   unsaved content, see applyPreview() in shared/cms/site.js
 * @param focus   { id } of the part to scroll to; a new object scrolls again
 */
const PreviewPane = ({ path, patch, focus, onSelect, onClose, note }) => {
  const frame = useRef(null);
  const box = useRef(null);
  const [device, setDevice] = useState(() => (window.innerWidth < 700 ? 'phone' : 'desktop'));
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [ready, setReady] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const send = useEffectEvent((message) => sendPreview(frame.current?.contentWindow, message));
  const receive = useEffectEvent((message, source) => {
    if (source !== frame.current?.contentWindow) return;
    if (message.type === 'ready') {
      setReady(true);
      send({ type: 'patch', patch });
      if (focus?.id) send({ type: 'focus', id: focus.id });
    }
    if (message.type === 'select') onSelect?.(message.id);
  });
  useEffect(() => onPreviewMessage((message, source) => receive(message, source)), []);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => send({ type: 'patch', patch }), SEND_DELAY);
    return () => clearTimeout(timer);
  }, [patch, ready]);
  useEffect(() => {
    if (ready && focus?.id) send({ type: 'focus', id: focus.id });
  }, [focus, ready]);

  const { width } = DEVICES.find((item) => item.value === device);
  const scale = size.width ? Math.min(1, size.width / width) : 1;
  const address = `${path}${path.includes('?') ? '&' : '?'}preview=draft`;

  return (
    <section aria-label="Preview" className="panel flex h-full flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-2">
        <Segmented name={onClose ? 'device-sheet' : 'device'} legend="Preview size" hideLegend value={device} onChange={setDevice} options={DEVICES.map((item) => ({ ...item, label: <span className="sr-only sm:not-sr-only">{item.label}</span> }))} />
        <div className="ml-auto flex">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setReady(false);
              setVersion((count) => count + 1);
            }}
          >
            Reload
          </button>
          <a className="btn btn-ghost btn-icon btn-sm" href={address} target="_blank" rel="noopener noreferrer" aria-label="Open the saved draft in a new tab">
            <Icon name="external-link" />
          </a>
          {onClose && (
            <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Close preview">
              <Icon name="close" />
            </button>
          )}
        </div>
      </div>
      {note && <p className="border-b border-line px-4 py-2 text-sm text-soft">{note}</p>}
      <div ref={box} className="relative min-h-0 flex-1 overflow-hidden bg-canvas-deep">
        {size.width > 0 && (
          <iframe
            key={`${path}-${version}`}
            ref={frame}
            src={address}
            title="Page preview"
            className="absolute top-0 left-1/2 origin-top border-0 bg-white"
            style={{ width, height: size.height / scale, transform: `translateX(-50%) scale(${scale})` }}
          />
        )}
        {!ready && (
          <p className="absolute inset-0 grid place-items-center bg-canvas-deep text-soft" role="status">Opening the preview…</p>
        )}
      </div>
    </section>
  );
};

export default PreviewPane;
