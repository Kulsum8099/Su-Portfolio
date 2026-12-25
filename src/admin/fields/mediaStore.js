import { useState } from 'react';
import { useResource } from '../../lib/resource';
import { adminApi } from '../api';
import { useToast } from '../context';
import { uploadFile } from '../imageUpload';

export const isPdf = (file) => file.contentType === 'application/pdf';
export const toImage = (file) => ({ url: file.url, alt: file.alt, width: file.width, height: file.height });

/** Uploading with progress text and errors shown as notifications. */
export function useUpload(onDone) {
  const notify = useToast();
  const [busy, setBusy] = useState(0);
  const upload = async (files) => {
    const list = [...files];
    setBusy((count) => count + list.length);
    for (const file of list) {
      try {
        onDone(await uploadFile(file, adminApi.upload), file);
      } catch (error) {
        notify(`${file.name}: ${error.message}`, { tone: 'error' });
      } finally {
        setBusy((count) => count - 1);
      }
    }
  };
  return { upload, busy: busy > 0 };
}

export const useMedia = () => useResource('admin:media', adminApi.media, { maxAgeMs: 30_000 });
