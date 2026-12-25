import { useEffect, useState } from 'react';
import { useMotion } from '../lib/motion';
import { isPreview } from '../lib/preview';
import { useSite } from '../lib/siteStore';

const KEY = 'su-loader-seen';
const seen = () => {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return true;
  }
};

/**
 * Opening curtain: the logo grows while the number runs up, then it lifts.
 * Once per visit; `replay` shows it again in the admin panel's preview.
 */
const Loader = ({ replay = false }) => {
  const { extras } = useSite().settings;
  const motion = useMotion();
  const [phase, setPhase] = useState(() => (extras.loaderEnabled && motion === 'full' && (replay || (!isPreview() && !seen())) ? 'count' : 'done'));
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    if (phase !== 'count') return;
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {
      // Private windows may refuse storage; the loader simply plays again.
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now) => {
      const part = Math.min(1, (now - start) / (extras.loaderSeconds * 1000));
      setPercent(Math.round((1 - (1 - part) ** 2) * 100));
      if (part < 1) frame = requestAnimationFrame(tick);
      else setPhase('lift');
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, extras.loaderSeconds]);

  if (phase === 'done') return null;
  return (
    // Decorative and never in the way: the page underneath already works.
    <div className={`loader fill c-${extras.loaderColor}`} data-phase={phase} aria-hidden="true" onAnimationEnd={(event) => event.target === event.currentTarget && setPhase('done')}>
      <span className="loader-text" style={{ '--grow': percent / 100 }}>{extras.loaderText}</span>
      <span className="loader-note">{extras.loaderNote}</span>
      <span className="loader-count">{percent}%</span>
    </div>
  );
};

export default Loader;
