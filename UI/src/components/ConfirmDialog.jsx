import { Dialog } from '@base-ui/react/dialog';
import './ConfirmDialog.css';

// A centered confirmation dialog (Base UI Dialog handles focus trapping, Escape and outside clicks).
export default function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmLabel = 'Confirm',
  onConfirm,
  busy = false,
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <Dialog.Portal>
        <Dialog.Backdrop className="dialog-backdrop" />
        <Dialog.Popup className="dialog-popup">
          <Dialog.Title className="dialog-title">{title}</Dialog.Title>
          {description && (
            <Dialog.Description className="dialog-description">{description}</Dialog.Description>
          )}
          {children}
          <div className="dialog-actions">
            <Dialog.Close className="btn btn-secondary" disabled={busy}>
              Cancel
            </Dialog.Close>
            <button type="button" className="btn btn-primary" onClick={onConfirm} disabled={busy}>
              {busy ? 'Working…' : confirmLabel}
            </button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
