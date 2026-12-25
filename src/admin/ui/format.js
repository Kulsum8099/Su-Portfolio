const RELATIVE = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const DATE = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' });
const UNITS = [['day', 86_400_000], ['hour', 3_600_000], ['minute', 60_000]];

/** "2 hours ago", and the date once it is more than a week old. */
export function timeAgo(value) {
  if (!value) return '';
  const difference = new Date(value).getTime() - Date.now();
  if (Math.abs(difference) > 7 * 86_400_000) return DATE.format(new Date(value));
  const [unit, size] = UNITS.find(([, length]) => Math.abs(difference) >= length) ?? [];
  return unit ? RELATIVE.format(Math.round(difference / size), unit) : 'just now';
}
export const exactTime = (value) => new Date(value).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' });

export const fileSize = (bytes) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
export const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
export const moveItem = (list, from, to) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};
