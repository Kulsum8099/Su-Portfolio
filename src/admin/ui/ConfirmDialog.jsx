import Dialog from './Dialog';

/** Asks before something that can't be undone. The safe choice comes first. */
const ConfirmDialog = ({ open, title, children, confirmLabel, cancelLabel = 'Cancel', danger = false, busy = false, onConfirm, onCancel }) => (
  <Dialog
    open={open}
    onClose={onCancel}
    locked={busy}
    title={title}
    size="sm"
    footer={
      <>
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </button>
        <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={busy}>
          {busy ? 'Working…' : confirmLabel}
        </button>
      </>
    }
  >
    <div className="text-soft">{children}</div>
  </Dialog>
);

export default ConfirmDialog;
