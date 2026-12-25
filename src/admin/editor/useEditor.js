import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../context';
import { carryKeys, useFormErrors, useFormState, useUnsavedChangesGuard } from '../forms';

/**
 * Loading, checking and saving for every editing screen.
 * @param load     () => Promise<{ doc, values }>
 * @param clean    values => values as they will be stored
 * @param validate values => { path: message }
 * @param save     (values, { doc, revision, action }) => Promise<{ doc, values, message }>
 */
export function useEditor({ load, clean, validate, save }) {
  const notify = useToast();
  const form = useFormState(null);
  const errors = useFormErrors();
  const [state, setState] = useState({ status: 'loading', doc: null, error: null });
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(null);
  const [conflict, setConflict] = useState(null);
  const guard = useUnsavedChangesGuard(form.isDirty);
  const { reset } = form;
  const { setErrors } = errors;

  useEffect(() => {
    let active = true;
    load().then(
      ({ doc, values }) => {
        if (!active) return;
        reset(values);
        setErrors({});
        setState({ status: 'ready', doc, error: null });
      },
      (error) => active && setState({ status: 'error', doc: null, error }),
    );
    return () => {
      active = false;
    };
    // Screens are remounted per document (key), so `load` never changes meaning.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const reload = useCallback(() => {
    setConflict(null);
    setState((current) => ({ ...current, status: 'loading' }));
    setAttempt((count) => count + 1);
  }, []);

  const showErrors = (found, message) => {
    setErrors(found);
    const [first] = Object.keys(found);
    if (first) errors.show(first);
    notify(message, { tone: 'error' });
  };

  const submit = async ({ action = 'publish', force = false } = {}) => {
    if (saving || state.status !== 'ready') return null;
    const values = carryKeys(form.values, clean(form.values));
    form.setValues(values);
    const found = validate(values);
    if (Object.keys(found).length) {
      const count = Object.keys(found).length;
      showErrors(found, `Not saved: ${count === 1 ? 'one field needs' : `${count} fields need`} attention.`);
      return null;
    }
    setSaving(action);
    try {
      const result = await save(values, { doc: state.doc, revision: force ? undefined : state.doc?.revision, action });
      form.commit(result.values, values);
      setErrors({});
      setConflict(null);
      setState({ status: 'ready', doc: result.doc, error: null });
      if (result.message) notify(result.message);
      return result;
    } catch (error) {
      if (error.code === 'conflict') setConflict({ action });
      else if (Object.keys(error.fields ?? {}).length) showErrors(error.fields, `Not saved: ${error.message}`);
      else notify(`Not saved: ${error.message}`, { tone: 'error' });
      return null;
    } finally {
      setSaving(null);
    }
  };

  /** For actions that return a new version of the document (publish, discard…). */
  const replace = (doc, values) => {
    if (values) form.reset(values);
    setState({ status: 'ready', doc, error: null });
  };

  return { ...state, form, errors, guard, saving, submit, reload, replace, conflict, closeConflict: () => setConflict(null) };
}
