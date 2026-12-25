// Choosing, uploading and describing images and files.
import { use, useId, useRef, useState } from 'react';
import { IMAGE_FOCUS } from '../../../shared/cms/fields';
import { isSafeUrl } from '../../../shared/content';
import Icon from '../../components/Icon';
import { imageAt } from '../../lib/images';
import { fieldId, FormContext, useFieldError } from '../forms';
import { ACCEPT, altFromFilename, measureImage } from '../imageUpload';
import { EmptyState, ErrorState, Loading, SearchInput } from '../ui/basics';
import Dialog from '../ui/Dialog';
import { fileSize } from '../ui/format';
import { describe } from './describe';
import { isPdf, toImage, useMedia, useUpload } from './mediaStore';
import { Field, FieldGroup, FieldMessage } from './shell';

export const UploadButton = ({ kind = 'image', multiple = false, onFiles, busy, className = 'btn btn-secondary', children = 'Upload', id, ...props }) => {
  const input = useRef(null);
  return (
    <>
      <button type="button" id={id} className={className} disabled={busy} onClick={() => input.current.click()} {...props}>
        <Icon name="plus" /> {busy ? 'Uploading…' : children}
      </button>
      <input
        ref={input}
        type="file"
        hidden
        multiple={multiple}
        accept={kind === 'any' ? `${ACCEPT.image},${ACCEPT.file}` : ACCEPT[kind]}
        onChange={(event) => {
          if (event.target.files.length) onFiles(event.target.files);
          event.target.value = '';
        }}
      />
    </>
  );
};

/** Lets files be dropped on `children`. */
export const DropArea = ({ onFiles, className = '', children }) => {
  const [over, setOver] = useState(false);
  return (
    <div
      className={`${className} ${over ? 'outline-2 outline-offset-2 outline-accent outline-dashed' : ''}`}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={(event) => !event.currentTarget.contains(event.relatedTarget) && setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        if (event.dataTransfer.files.length) onFiles(event.dataTransfer.files);
      }}
    >
      {children}
    </div>
  );
};

export const FileThumb = ({ file, alt = '', className = '' }) =>
  isPdf(file) ? (
    <span className={`grid place-items-center bg-pink text-3xl ${className}`}><Icon name="file-text" /></span>
  ) : (
    <img src={imageAt(file, 240)} alt={alt} loading="lazy" decoding="async" className={`object-contain ${className}`} />
  );

const Library = ({ kind, onPick }) => {
  const { data, error, isLoading, reload } = useMedia();
  const [query, setQuery] = useState('');
  const { upload, busy } = useUpload(onPick);
  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const needle = query.trim().toLowerCase();
  const files = data.filter((file) => isPdf(file) === (kind === 'file') && `${file.name} ${file.alt}`.toLowerCase().includes(needle));
  return (
    <DropArea onFiles={upload} className="rounded-xl">
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchInput value={query} onChange={setQuery} label="Search by name or description" />
        <UploadButton kind={kind} onFiles={upload} busy={busy} className="btn btn-primary">Upload new</UploadButton>
      </div>
      {files.length === 0 ? (
        <EmptyState icon="image" title={needle ? 'Nothing matches' : 'Nothing here yet'}>{needle ? 'Try another word.' : 'Upload a file, or drop it here.'}</EmptyState>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-3">
          {files.map((file) => (
            <li key={file.id}>
              <button type="button" onClick={() => onPick(file)} className="block w-full overflow-hidden rounded-xl border border-line text-left hover:border-ink" aria-label={`Use ${file.name}${file.alt ? ` (${file.alt})` : ''}`}>
                <FileThumb file={file} className="aspect-[4/3] w-full bg-canvas-deep" />
                <span className="block truncate px-2 py-1.5 text-sm">{file.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </DropArea>
  );
};

/** Window for choosing something from the media library, or uploading it there. */
export const MediaPicker = ({ kind, open, onClose, onPick }) => (
  <Dialog open={open} onClose={onClose} title={kind === 'file' ? 'Choose a PDF' : 'Choose an image'} size="lg">
    <Library
      kind={kind}
      onPick={(file) => {
        onClose();
        onPick(file);
      }}
    />
  </Dialog>
);

const WebAddress = ({ open, onClose, onUse }) => {
  const id = useId();
  const [url, setUrl] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const use_ = async () => {
    const address = url.trim();
    if (!isSafeUrl(address)) return setError('Enter a full address that starts with https://.');
    setBusy(true);
    try {
      onUse({ url: address, ...(await measureImage(address)) });
      setUrl('');
      onClose();
    } catch {
      setError('No image was found at this address.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Use an image from the web"
      size="sm"
      footer={<button type="button" className="btn btn-primary" onClick={use_} disabled={busy}>{busy ? 'Checking…' : 'Use this image'}</button>}
    >
      <label htmlFor={id} className="mb-1 block font-semibold">Image address</label>
      <input
        id={id}
        type="url"
        className="input"
        placeholder="https://"
        value={url}
        {...describe(id, error, true)}
        onChange={(event) => {
          setUrl(event.target.value);
          setError(null);
        }}
        onKeyDown={(event) => event.key === 'Enter' && use_()}
        autoFocus
      />
      <FieldMessage id={id} error={error} hint="Uploading is safer: images on other websites can disappear, and are not made smaller for phones." />
    </Dialog>
  );
};

const FOCUS_LABELS = { center: 'Centre', top: 'Top', bottom: 'Bottom', left: 'Left', right: 'Right' };

export const ImageField = ({ def, path, value, onChange }) => {
  const { clearErrors } = use(FormContext);
  const urlError = useFieldError(`${path}.url`);
  const altError = useFieldError(`${path}.alt`);
  const [webOpen, setWebOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const id = fieldId(path);

  const update = (changes) => {
    clearErrors(path);
    onChange((current) => ({ ...current, ...changes }));
  };
  const place = (image, name) =>
    onChange((current) => {
      clearErrors(path);
      return { ...current, ...image, alt: def.decorative ? '' : image.alt || altFromFilename(name) };
    });
  const { upload, busy } = useUpload((file, source) => place(toImage(file), source?.name ?? file.name));

  return (
    <FieldGroup path={path} def={def}>
      <DropArea onFiles={(files) => upload([files[0]])} className="rounded-xl">
        <div className="flex flex-wrap gap-3">
          {value.url && (
            <div className="grid h-28 w-36 shrink-0 place-items-center overflow-hidden rounded-xl bg-canvas-deep">
              <img src={imageAt(value, 240)} alt="" className="size-full object-cover" style={{ objectPosition: value.focus }} />
            </div>
          )}
          <div className="flex min-w-0 flex-1 basis-40 flex-wrap content-start gap-2">
            <UploadButton id={fieldId(`${path}.url`)} onFiles={(files) => upload([files[0]])} busy={busy} aria-label={`${value.url ? 'Replace' : 'Upload'}: ${def.label}`} {...describe(fieldId(`${path}.url`), urlError)}>
              {value.url ? 'Replace' : 'Upload'}
            </UploadButton>
            <button type="button" className="btn btn-secondary" onClick={() => setLibraryOpen(true)} aria-label={`Choose from library: ${def.label}`}>Library</button>
            <button type="button" className="btn btn-ghost" onClick={() => setWebOpen(true)} aria-label={`Use a web address: ${def.label}`}>Web address</button>
            {value.url && (
              <button type="button" className="btn btn-ghost text-danger" onClick={() => update({ url: '', alt: '', width: null, height: null, focus: 'center' })} aria-label={`Remove: ${def.label}`}>
                Remove
              </button>
            )}
          </div>
        </div>
      </DropArea>
      <FieldMessage id={fieldId(`${path}.url`)} error={urlError} />
      {value.url && (
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_9rem]">
          {!def.decorative && (
            <div>
              <label htmlFor={fieldId(`${path}.alt`)} className="mb-1 block font-semibold">Description</label>
              <input id={fieldId(`${path}.alt`)} className="input" value={value.alt} onChange={(event) => update({ alt: event.target.value })} {...describe(fieldId(`${path}.alt`), altError, true)} />
              <FieldMessage id={fieldId(`${path}.alt`)} error={altError} hint="Read out to people who can’t see the image." />
            </div>
          )}
          <div>
            <label htmlFor={`${id}-focus`} className="mb-1 block font-semibold">Keep in view</label>
            <select id={`${id}-focus`} className="input" value={value.focus} onChange={(event) => update({ focus: event.target.value })}>
              {IMAGE_FOCUS.map((focus) => <option key={focus} value={focus}>{FOCUS_LABELS[focus]}</option>)}
            </select>
          </div>
        </div>
      )}
      <MediaPicker kind="image" open={libraryOpen} onClose={() => setLibraryOpen(false)} onPick={(file) => place(toImage(file), file.name)} />
      <WebAddress open={webOpen} onClose={() => setWebOpen(false)} onUse={(image) => place({ alt: '', ...image }, new URL(image.url, window.location.origin).pathname.split('/').pop())} />
    </FieldGroup>
  );
};

export const FileField = ({ def, path, value, onChange }) => {
  const { data } = useMedia();
  const { upload, busy } = useUpload((file) => onChange(file.url));
  const [libraryOpen, setLibraryOpen] = useState(false);
  const known = data?.find((file) => file.url === value);
  return (
    <Field path={path} def={def} onChange={onChange}>
      {({ props }) => (
        <div className="flex flex-wrap items-center gap-2">
          {value && (
            <a href={value} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 max-w-full min-w-0 items-center gap-2 pr-2">
              <Icon name="file-text" />
              <span className="truncate">{known ? `${known.name} (${fileSize(known.size)})` : 'Open file'}</span>
            </a>
          )}
          <UploadButton {...props} kind="file" onFiles={(files) => upload([files[0]])} busy={busy}>{value ? 'Replace' : 'Upload a PDF'}</UploadButton>
          <button type="button" className="btn btn-secondary" onClick={() => setLibraryOpen(true)}>Library</button>
          {value && <button type="button" className="btn btn-ghost text-danger" onClick={() => onChange('')}>Remove</button>}
          <MediaPicker kind="file" open={libraryOpen} onClose={() => setLibraryOpen(false)} onPick={(file) => onChange(file.url)} />
        </div>
      )}
    </Field>
  );
};
