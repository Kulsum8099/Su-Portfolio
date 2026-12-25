// The error page also has to work when nothing could be downloaded, so the
// wording from Admin → Site text is kept from the last successful visit.
const KEY = 'su-error-text';
const NAMES = ['errorTitle', 'errorText', 'retry', 'signInTitle', 'signInText', 'signInButton'];
// Only for a first visit that fails before any content has arrived.
const FIRST_VISIT = {
  errorTitle: 'This page didn’t load',
  errorText: 'Check your connection and try again.',
  retry: 'Try again',
  signInTitle: 'Sign in to preview',
  signInText: 'Unpublished versions are only visible to admins.',
  signInButton: 'Sign in',
};

export function rememberErrorText(text) {
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(NAMES.map((name) => [name, text[name]]))));
  } catch {
    // Storage may be blocked.
  }
}

export function starterMessages() {
  try {
    return { ...FIRST_VISIT, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return FIRST_VISIT;
  }
}
