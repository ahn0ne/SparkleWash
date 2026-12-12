import Icon from './Icons.jsx';

// A pop-up that asks "are you sure?". Extra content (like a reason box) goes inside as children.
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmText = 'Confirm',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
  children,
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span className={`modal-icon ${danger ? 'danger' : ''}`}>
            <Icon name={danger ? 'alert' : 'checkCircle'} />
          </span>
          <div>
            <h3>{title}</h3>
            <p className="muted">{message}</p>
          </div>
        </div>
        {children}
        <div className="modal-actions">
          <button className="btn btn-light" onClick={onCancel} disabled={busy}>
            Keep it
          </button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={busy}>
            {busy ? 'Please wait…' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
