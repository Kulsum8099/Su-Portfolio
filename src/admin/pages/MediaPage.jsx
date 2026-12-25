import { useId, useState } from 'react';
import Icon from '../../components/Icon';
import { imageAt } from '../../lib/images';
import { adminApi } from '../api';
import { useToast } from '../context';
import { DropArea, FileThumb, UploadButton } from '../fields/media';
import { isPdf, useUpload } from '../fields/mediaStore';
import ConfirmDialog from '../ui/ConfirmDialog';
import Dialog from '../ui/Dialog';
import { EmptyState, ErrorState, Loading, Notice, PageHeader, SearchInput, Segmented, StatusBadge } from '../ui/basics';
import { exactTime, fileSize, plural } from '../ui/format';
import { useList } from '../useList';

const FILTERS = {
  all: () => true,
  images: (file) => !isPdf(file),
  pdfs: isPdf,
  unused: (file) => !file.used,
};

const FileDetails = ({ file, onSave, onDelete }) => {
  const id = useId();
  const notify = useToast();
  const [alt, setAlt] = useState(file.alt);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(new URL(file.url, window.location.origin).href);
      notify('Address copied.');
    } catch {
      notify('Copying was blocked by the browser. Select the address and copy it instead.', { tone: 'error' });
    }
  };
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="grid min-h-48 place-items-center overflow-hidden rounded-xl bg-canvas-deep">
        {isPdf(file) ? <Icon name="file-text" className="text-6xl" /> : <img src={imageAt(file, 800)} alt={file.alt} className="max-h-[50vh] w-full object-contain" />}
      </div>
      <div className="grid content-start gap-4">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="text-soft">Size</dt>
          <dd>{fileSize(file.size)}{file.width ? `, ${file.width} × ${file.height} pixels` : ''}</dd>
          <dt className="text-soft">Added</dt>
          <dd>{exactTime(file.uploadedAt)}</dd>
          <dt className="text-soft">Used</dt>
          <dd>{file.used ? 'Yes, on the site' : 'Not used anywhere'}</dd>
        </dl>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSave(alt.trim());
          }}
        >
          <label htmlFor={`${id}-alt`} className="mb-1 block font-semibold">Description</label>
          <textarea id={`${id}-alt`} className="input" rows={2} maxLength={300} value={alt} onChange={(event) => setAlt(event.target.value)} aria-describedby={`${id}-hint`} />
          <p id={`${id}-hint`} className="mt-1 text-sm text-mute">Filled in for you the next time you use this file. Places that already use it keep their own description.</p>
          <button type="submit" className="btn btn-primary mt-3" disabled={alt.trim() === file.alt}>Save description</button>
        </form>
        <div>
          <label htmlFor={`${id}-url`} className="mb-1 block font-semibold">Address</label>
          <div className="flex gap-2">
            <input id={`${id}-url`} className="input" readOnly value={file.url} onFocus={(event) => event.target.select()} />
            <button type="button" className="btn btn-secondary shrink-0" onClick={copy}><Icon name="copy" /> Copy</button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <a href={file.url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary"><Icon name="external-link" /> Open</a>
          <button type="button" className="btn btn-ghost text-danger" onClick={onDelete} disabled={file.used} aria-describedby={file.used ? `${id}-used` : undefined}>Delete</button>
          {file.used && <p id={`${id}-used`} className="basis-full text-sm text-mute">Files in use can’t be deleted. Replace it on the site first.</p>}
        </div>
      </div>
    </div>
  );
};

const MediaPage = () => {
  const { items, error, reload, setItems, update, remove } = useList(adminApi.media);
  const { upload, busy } = useUpload((file) => setItems((files) => [{ ...file, used: false }, ...files]));
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [openId, setOpenId] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const files = items ?? [];
  const needle = query.trim().toLowerCase();
  const visible = files.filter((file) => FILTERS[filter](file) && `${file.name} ${file.alt}`.toLowerCase().includes(needle));
  const open = files.find((file) => file.id === openId);
  const undescribed = files.filter((file) => !isPdf(file) && !file.alt).length;

  return (
    <>
      <PageHeader
        title="Media library"
        description="Images and PDFs you uploaded. Large images are made smaller for you."
        actions={<UploadButton kind="any" multiple onFiles={upload} busy={busy} className="btn btn-primary">Upload files</UploadButton>}
      />
      {error && !items && <ErrorState error={error} onRetry={reload} />}
      {!items && !error && <Loading />}
      {items && (
        <DropArea onFiles={upload} className="min-h-80 rounded-2xl">
          {files.length === 0 ? (
            <EmptyState icon="image" title="Nothing uploaded yet" action={<UploadButton kind="any" multiple onFiles={upload} busy={busy}>Choose files</UploadButton>}>
              Drop images or PDFs here, or choose them. The pictures the site came with are not listed.
            </EmptyState>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <Segmented
                  name="media-filter"
                  legend="Show"
                  hideLegend
                  value={filter}
                  onChange={setFilter}
                  options={[['all', 'All'], ['images', 'Images'], ['pdfs', 'PDFs'], ['unused', 'Unused']].map(([value, label]) => ({ value, label, count: files.filter(FILTERS[value]).length }))}
                />
                <SearchInput value={query} onChange={setQuery} label="Search by name or description" />
              </div>
              {undescribed > 0 && <div className="mb-4"><Notice icon="eye">{plural(undescribed, 'image has', 'images have')} no description. Open one to add it, so people who can’t see it know what it shows.</Notice></div>}
              {visible.length === 0 ? (
                <EmptyState icon="search" title="Nothing matches">Try another word or filter.</EmptyState>
              ) : (
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">
                  {visible.map((file) => (
                    <li key={file.id}>
                      <button type="button" className="panel block w-full overflow-hidden text-left hover:border-ink" onClick={() => setOpenId(file.id)}>
                        <FileThumb file={file} className="aspect-[4/3] w-full bg-canvas-deep" />
                        <span className="block px-2.5 py-2">
                          <span className="block truncate text-sm font-semibold">{file.name}</span>
                          <span className="mt-0.5 flex items-center justify-between gap-1 text-sm text-mute">
                            {fileSize(file.size)}
                            {!file.used && <StatusBadge tone="hidden">Unused</StatusBadge>}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </DropArea>
      )}

      <Dialog open={Boolean(open)} onClose={() => setOpenId(null)} title={open?.name ?? ''} size="lg">
        {open && (
          <FileDetails
            file={open}
            onSave={(alt) => {
              update(open.id, { alt }, () => adminApi.describeFile(open.id, alt), 'Description saved.');
              setOpenId(null);
            }}
            onDelete={() => {
              setOpenId(null);
              setDeleting(open);
            }}
          />
        )}
      </Dialog>
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete “${deleting?.name}”?`}
        confirmLabel="Delete file"
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          remove(deleting.id, () => adminApi.deleteFile(deleting.id), 'File deleted.');
          setDeleting(null);
        }}
      >
        The file is removed for good. Earlier versions of pages that used it will show an empty space.
      </ConfirmDialog>
    </>
  );
};

export default MediaPage;
