import { useState } from 'react';
import Icon from '../../components/Icon';
import { FormContext, useSaveShortcut } from '../forms';
import { BackLink, ErrorState, Loading } from '../ui/basics';
import ConfirmDialog from '../ui/ConfirmDialog';
import Dialog from '../ui/Dialog';
import Menu from '../ui/Menu';
import { useTitle } from '../context';
import PreviewPane from './PreviewPane';
import VersionsDialog from './VersionsDialog';

/** Lists every problem; choosing one opens and focuses the field. */
const ErrorSummary = ({ errors, show, nameOf }) => {
  const entries = Object.entries(errors);
  if (!entries.length) return null;
  return (
    <div className="rounded-xl bg-pink px-4 py-3" role="alert">
      <p className="font-semibold">{entries.length === 1 ? 'One field needs attention' : `${entries.length} fields need attention`}</p>
      <ul className="mt-1">
        {entries.slice(0, 8).map(([path, message]) => (
          <li key={path}>
            <button type="button" className="min-h-11 text-left underline underline-offset-2 pointer-fine:min-h-7" onClick={() => show(path)}>
              {nameOf ? `${nameOf(path)}: ` : ''}{message}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

/**
 * Frame shared by every editing screen: title, save bar, errors, live
 * preview, earlier versions, and the questions asked before work is lost.
 *
 * @param isNew    nothing has been stored yet
 * @param preview  { path, patch, focus, onSelect } or null
 * @param versions { kind, id, apply(data) } or null
 * @param actions  extra entries for the "More" menu
 * @param draft    true when the document can also be saved without publishing
 */
const EditorShell = ({
  editor, isNew = false, title, back, badge, description, preview, versions, actions = [], saveLabel = 'Save changes', draft = false, nameOf, aside, children,
}) => {
  const { status, error, form, errors, guard, saving, submit, reload, conflict, closeConflict } = editor;
  const [previewOpen, setPreviewOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  useTitle(title);
  // The shortcut never publishes by surprise when a private save is possible.
  useSaveShortcut(() => submit({ action: draft ? 'draft' : 'publish' }));

  if (status === 'loading') return <Loading />;
  if (status === 'error') return <ErrorState error={error} onRetry={reload} />;

  const menu = [
    draft && { label: 'Save draft', icon: 'file-text', onSelect: () => submit({ action: 'draft' }) },
    ...actions,
    versions && { label: 'Earlier versions', icon: 'clock', onSelect: () => setVersionsOpen(true) },
  ].filter(Boolean);

  return (
    <FormContext value={errors.context}>
      <div className={preview ? 'grid items-start gap-6 xl:grid-cols-[minmax(24rem,34rem)_minmax(0,1fr)]' : 'mx-auto max-w-3xl'}>
        <div className="min-w-0">
          <header>
            {back && <BackLink {...back} />}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="min-w-0">{title}</h1>
              {badge}
            </div>
            {description && <p className="mt-1.5 max-w-[65ch] text-soft">{description}</p>}
          </header>

          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-canvas px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] lg:sticky lg:top-0 lg:bottom-auto lg:-mx-2 lg:mt-3 lg:border-t-0 lg:border-b lg:px-2">
            <div className="flex items-center gap-2">
              <p className="mr-auto flex min-w-0 items-center gap-2 text-sm text-soft" role="status">
                <span className={`size-2.5 shrink-0 rounded-full ${form.isDirty || isNew ? 'bg-field' : 'bg-success'}`} aria-hidden="true" />
                <span className="truncate max-[26rem]:sr-only">{saving ? 'Saving…' : isNew ? 'Not saved yet' : form.isDirty ? 'Unsaved changes' : 'Saved'}</span>
              </p>
              {preview && (
                <button type="button" className="btn btn-secondary btn-icon sm:w-auto sm:px-4 xl:hidden" onClick={() => setPreviewOpen(true)} aria-label="Preview">
                  <Icon name="eye" /> <span className="hidden sm:inline" aria-hidden="true">Preview</span>
                </button>
              )}
              {menu.length > 0 && <Menu label="More actions" items={menu} className="btn btn-secondary btn-icon" />}
              {draft && (
                <button type="button" className="btn btn-secondary hidden shrink-0 whitespace-nowrap sm:inline-flex" onClick={() => submit({ action: 'draft' })} disabled={Boolean(saving)} title="Ctrl + S">
                  {saving === 'draft' ? 'Saving…' : 'Save draft'}
                </button>
              )}
              <button type="button" className="btn btn-primary shrink-0 whitespace-nowrap" onClick={() => submit()} disabled={Boolean(saving)} title={draft ? undefined : 'Ctrl + S'}>
                {saving === 'publish' ? 'Saving…' : saveLabel}
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-5">
            <ErrorSummary errors={errors.errors} show={errors.show} nameOf={nameOf} />
            {children}
          </div>
        </div>

        {preview && (
          <div className="sticky top-4 hidden h-[calc(100svh-2rem)] min-w-0 xl:block">
            <PreviewPane {...preview} />
          </div>
        )}
      </div>
      {aside}

      {preview && (
        <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} title="Preview" size="full" bare>
          <div className="h-full bg-canvas p-2">
            <PreviewPane
              {...preview}
              onClose={() => setPreviewOpen(false)}
              onSelect={(id) => {
                setPreviewOpen(false);
                preview.onSelect?.(id);
              }}
            />
          </div>
        </Dialog>
      )}

      {versions && (
        <VersionsDialog
          open={versionsOpen}
          onClose={() => setVersionsOpen(false)}
          kind={versions.kind}
          id={versions.id}
          onOpen={(data) => {
            errors.setErrors({});
            versions.apply(data);
          }}
        />
      )}

      <ConfirmDialog
        open={guard.blocker.state === 'blocked'}
        title="Leave without saving?"
        confirmLabel="Leave without saving"
        cancelLabel="Keep editing"
        danger
        onConfirm={() => guard.blocker.proceed()}
        onCancel={() => guard.blocker.reset()}
      >
        Your latest changes have not been saved yet and would be lost.
      </ConfirmDialog>

      <Dialog
        open={Boolean(conflict)}
        onClose={closeConflict}
        title="A newer version exists"
        size="sm"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => submit({ action: conflict.action, force: true })} disabled={Boolean(saving)}>
              Save mine instead
            </button>
            <button type="button" className="btn btn-secondary" onClick={closeConflict}>Keep editing</button>
            <button type="button" className="btn btn-primary" onClick={reload}>Reload latest</button>
          </>
        }
      >
        <p className="text-soft">
          This was saved in another window while you were editing. Reloading shows that version and drops your unsaved changes.
          Saving yours replaces it; the other version stays under “Earlier versions”.
        </p>
      </Dialog>
    </FormContext>
  );
};

export default EditorShell;
