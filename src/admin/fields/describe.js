/** aria attributes that tie an input to its hint and error. */
export const describe = (id, error, hint) => ({
  'aria-invalid': error ? true : undefined,
  'aria-describedby': [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
});
