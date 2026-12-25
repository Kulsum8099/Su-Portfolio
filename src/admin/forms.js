import { createContext, use, useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { useBlocker } from 'react-router';

// ── Paths: "sections.2.data.heading" ───────────────────────────────────────

const splitPath = (path) => String(path).split('.').map((part) => (/^\d+$/.test(part) ? Number(part) : part));
export const getIn = (source, path) => splitPath(path).reduce((value, key) => (value == null ? value : value[key]), source);

export function setIn(source, path, value) {
  const [key, ...rest] = splitPath(path);
  const copy = Array.isArray(source) ? [...source] : { ...source };
  copy[key] = rest.length ? setIn(source?.[key], rest.join('.'), value) : value;
  return copy;
}

/** Every onChange accepts a value, or a function of the previous value. */
export const resolve = (next, previous) => (typeof next === 'function' ? next(previous) : next);

/** DOM id of the input that edits `path` (the API reports errors by path). */
export const fieldId = (path) => `field-${path.replace(/\./g, '-')}`;

// ── Stable identity for rows ───────────────────────────────────────────────
// Rows have no id of their own. Remembering one per object keeps React state
// (open rows, focus, uploads in progress) with the right row when they move.

const keys = new WeakMap();
let seed = 0;
export function keyOf(row) {
  if (!keys.has(row)) keys.set(row, `row-${(seed += 1)}`);
  return keys.get(row);
}
/** Returns `next` with the identity of `previous`. */
export function sameRow(previous, next) {
  keys.set(next, keyOf(previous));
  return next;
}
const isObject = (value) => value !== null && typeof value === 'object';
/** Carries identities over to a cleaned copy of the same form. */
export function carryKeys(previous, next) {
  if (!isObject(previous) || !isObject(next)) return next;
  if (Array.isArray(next)) {
    if (Array.isArray(previous) && previous.length === next.length) {
      next.forEach((row, index) => {
        if (!isObject(row) || !isObject(previous[index])) return;
        sameRow(previous[index], row);
        carryKeys(previous[index], row);
      });
    }
  } else for (const name of Object.keys(next)) carryKeys(previous[name], next[name]);
  return next;
}

// ── Form state ─────────────────────────────────────────────────────────────

/** Values and whether they differ from what was last saved. */
export function useFormState(initial = null) {
  const [state, setState] = useState(() => ({ values: initial, baseline: JSON.stringify(initial) }));
  const setField = useCallback(
    (path, value) => setState((current) => ({ ...current, values: setIn(current.values, path, resolve(value, getIn(current.values, path))) })),
    [],
  );
  /** New values that still have to be saved. */
  const setValues = useCallback((value) => setState((current) => ({ ...current, values: resolve(value, current.values) })), []);
  const reset = useCallback((values) => setState({ values, baseline: JSON.stringify(values) }), []);
  /** After a save: shows what was stored, but keeps anything typed meanwhile. */
  const commit = useCallback(
    (saved, submitted) =>
      setState((current) => ({
        values: current.values === submitted ? carryKeys(submitted, saved) : current.values,
        baseline: JSON.stringify(saved),
      })),
    [],
  );
  const isDirty = useMemo(() => JSON.stringify(state.values) !== state.baseline, [state]);
  return { values: state.values, setField, setValues, reset, commit, isDirty };
}

// ── Errors, shared with every field below a form ───────────────────────────

const NO_ERRORS = Object.freeze({});
export const FormContext = createContext({ errors: NO_ERRORS, clearErrors: () => {}, reveal: null });

export const useFieldError = (path) => use(FormContext).errors[path];

/** The empty path stands for the whole form. */
const isInside = (path, parent) => parent === '' || path === parent || path.startsWith(`${parent}.`);
export const withoutErrors = (errors, path) => {
  const kept = Object.entries(errors).filter(([key]) => !isInside(key, path));
  return kept.length === Object.keys(errors).length ? errors : Object.fromEntries(kept);
};
export function useErrorCount(path) {
  const { errors } = use(FormContext);
  return Object.keys(errors).filter((key) => isInside(key, path)).length;
}

/** Calls `onReveal` when a field at or below `path` has to be shown, to open a tab or row. */
export function useReveal(path, onReveal) {
  const { reveal } = use(FormContext);
  const open = useEffectEvent((target) => {
    if (isInside(target, path)) onReveal(target);
  });
  useEffect(() => {
    if (reveal) open(reveal.path);
  }, [reveal]);
}

export function useFormErrors() {
  const [errors, setErrors] = useState(NO_ERRORS);
  const [reveal, setReveal] = useState(null);
  const clearErrors = useCallback((path) => setErrors((current) => withoutErrors(current, path)), []);
  const show = useCallback((path) => setReveal({ path }), []);

  // Collapsed parts open one inside the other (useReveal), then the field
  // gets focus.
  useEffect(() => {
    if (!reveal) return;
    let tries = 0;
    const timer = setInterval(() => {
      const field = document.getElementById(fieldId(reveal.path)) ?? document.querySelector(`[data-path="${CSS.escape(reveal.path)}"]`);
      tries += 1;
      if (!field && tries < 15) return;
      setReveal(null);
      field?.scrollIntoView({ block: 'center' });
      field?.focus({ preventScroll: true });
    }, 40);
    return () => clearInterval(timer);
  }, [reveal]);

  const context = useMemo(() => ({ errors, clearErrors, reveal }), [errors, clearErrors, reveal]);
  return { errors, setErrors, show, context };
}

// ── Leaving and saving ─────────────────────────────────────────────────────

/** Warns before leaving with unsaved edits, inside the app and when closing the tab. */
export function useUnsavedChangesGuard(isDirty) {
  const bypass = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => isDirty && !bypass.current && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);
  /** For saves and deletions that move on by themselves. */
  const allowLeaving = useCallback(() => {
    bypass.current = true;
  }, []);
  return { blocker, allowLeaving };
}

/** Ctrl/Cmd + S. */
export function useSaveShortcut(save) {
  const latest = useRef(save);
  useEffect(() => {
    latest.current = save;
  });
  useEffect(() => {
    const onKeyDown = (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return;
      event.preventDefault();
      if (!document.querySelector('dialog[open]')) latest.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
