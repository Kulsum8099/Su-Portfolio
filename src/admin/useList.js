import { useCallback, useEffect, useState } from 'react';
import { useToast } from './context';
import { moveItem } from './ui/format';

/**
 * A list screen's rows. Changes show at once and are taken back (by loading
 * the list again) when the server refuses them.
 * @param load must stay the same for as long as the screen is open
 */
export function useList(load) {
  const notify = useToast();
  const [state, setState] = useState({ items: null, error: null });
  const reload = useCallback(
    () => load().then((items) => setState({ items, error: null }), (error) => setState((current) => ({ ...current, error }))),
    [load],
  );
  useEffect(() => {
    let active = true;
    load().then(
      (items) => active && setState({ items, error: null }),
      (error) => active && setState({ items: null, error }),
    );
    return () => {
      active = false;
    };
  }, [load]);

  const setItems = useCallback((update) => setState((current) => ({ ...current, items: update(current.items) })), []);
  const change = async (optimistic, request, message) => {
    if (optimistic) setItems(optimistic);
    try {
      const result = await request();
      if (message) notify(message);
      return result ?? true;
    } catch (error) {
      notify(error.message, { tone: 'error' });
      reload();
      return null;
    }
  };
  const update = (id, changes, request, message) =>
    change((items) => items.map((item) => (item.id === id ? { ...item, ...changes } : item)), request, message);
  const remove = (id, request, message) => change((items) => items.filter((item) => item.id !== id), request, message);
  const move = (from, to, saveOrder) => {
    const items = moveItem(state.items, from, to);
    return change(() => items, () => saveOrder(items.map((item) => item.id)));
  };
  return { ...state, reload, setItems, change, update, remove, move };
}
