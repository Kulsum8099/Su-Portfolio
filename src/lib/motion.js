// Scroll-linked motion without a library: one listener measures the elements
// that are near the screen and writes their progress into --p.
import { createContext, use, useEffect, useRef, useState, useSyncExternalStore } from 'react';

const query = window.matchMedia('(prefers-reduced-motion: reduce)');
const subscribeQuery = (listener) => {
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
};
/** "full", "calm" or "off": the site setting, unless the visitor asks for less. */
export function useMotionLevel(setting) {
  const reduced = useSyncExternalStore(subscribeQuery, () => query.matches);
  return reduced ? 'off' : setting;
}
export const MotionContext = createContext('full');
export const useMotion = () => use(MotionContext);

export function useMediaQuery(media) {
  return useSyncExternalStore(
    (listener) => {
      const list = window.matchMedia(media);
      list.addEventListener('change', listener);
      return () => list.removeEventListener('change', listener);
    },
    () => window.matchMedia(media).matches,
  );
}

const active = new Set();
let frame = 0;
const clamp = (value) => Math.min(1, Math.max(0, value));

const measure = {
  // 0 as the element enters at the bottom, 1 as it leaves at the top.
  through: (rect, height) => (height - rect.top) / (height + rect.height),
  // 0 as it enters, 1 once it is fully (or as far as possible) on screen.
  enter: (rect, height) => (height - rect.top) / Math.min(rect.height + height * 0.25, height * 1.1),
  // For tall parents of a sticky child: 0 when it sticks, 1 when it lets go.
  pin: (rect, height) => -rect.top / Math.max(1, rect.height - height),
};

function update() {
  frame = 0;
  const height = window.innerHeight;
  // All reads first, then all writes, so the browser lays the page out once.
  const changes = [];
  for (const item of active) changes.push([item, clamp(measure[item.mode](item.element.getBoundingClientRect(), height))]);
  for (const [item, value] of changes) {
    if (Math.abs(value - item.value) < 0.0005) continue;
    item.value = value;
    item.element.style.setProperty('--p', value.toFixed(4));
    item.onChange?.(value);
  }
}
const schedule = () => {
  frame ||= requestAnimationFrame(update);
};

/** Tracks how far `ref` has scrolled. Pass `enabled: false` to show the end state. */
export function useScrollProgress(ref, { mode = 'through', enabled = true, onChange } = {}) {
  const callback = useRef(onChange);
  useEffect(() => {
    callback.current = onChange;
  });
  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return;
    const item = { element, mode, value: -1, onChange: (value) => callback.current?.(value) };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) active.add(item);
        else active.delete(item);
        if (entry.isIntersecting || item.value !== -1) {
          active.add(item);
          update();
          if (!entry.isIntersecting) active.delete(item);
        }
        if (active.size) {
          window.addEventListener('scroll', schedule, { passive: true });
          window.addEventListener('resize', schedule);
        } else {
          window.removeEventListener('scroll', schedule);
          window.removeEventListener('resize', schedule);
        }
      },
      { rootMargin: '10% 0px' },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      active.delete(item);
      element.style.removeProperty('--p');
    };
  }, [ref, mode, enabled]);
}

/** True once `ref` has been on screen. */
export function useSeen(ref, rootMargin = '0px 0px -15% 0px') {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen || !ref.current) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { rootMargin });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, rootMargin, seen]);
  return seen;
}

/** True while `ref` is on screen; for pausing loops nobody can see. */
export function useOnScreen(ref) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return visible;
}
