// The admin panel shows the real site in a frame and sends it unsaved edits.
// Messages are only exchanged between pages of this same website.
//
//   frame → admin   { source: 'su-preview', type: 'ready' }
//                   { source: 'su-preview', type: 'select', id }   section or block clicked
//   admin → frame   { source: 'su-preview', type: 'patch', patch } see applyPreview()
//                   { source: 'su-preview', type: 'focus', id }    scroll to a section or block
const SOURCE = 'su-preview';

/** ?preview=draft shows saved drafts; inside the admin panel's frame it also takes live edits. */
export const isPreview = () => new URLSearchParams(window.location.search).get('preview') === 'draft';
export const isFramed = () => window.parent !== window;

export const sendPreview = (target, message) => target?.postMessage({ source: SOURCE, ...message }, window.location.origin);

export function onPreviewMessage(listener) {
  const handle = (event) => {
    if (event.origin === window.location.origin && event.data?.source === SOURCE) listener(event.data, event.source);
  };
  window.addEventListener('message', handle);
  return () => window.removeEventListener('message', handle);
}
