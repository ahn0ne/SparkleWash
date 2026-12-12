import { useState } from 'react';
import { api } from '../../api/client.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import {
  VALID_PAYMENT_METHODS,
  fieldError,
  fmtDate,
  fmtTime,
  hasValidPaymentMethod,
  money,
} from '../../utils.jsx';

export default function StaffActionDialogs({
  action,
  onClose,
  onCompleted,
  onError,
}) {
  const [reason, setReason] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [modalError, setModalError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (!action) return null;

  const { type, appointment } = action;
  const who = `${appointment.user?.full_name || 'Customer'}'s ${appointment.service?.service_name || 'service'} on ${fmtDate(appointment.appointment_date)} at ${fmtTime(appointment.appointment_time)}`;
  const existingValidMethod = hasValidPaymentMethod(appointment.payment)
    ? appointment.payment.payment_method
    : null;

  function resetLocalState() {
    setReason('');
    setPaymentMethod('cash');
    setModalError('');
    setFieldErrors({});
  }

  function handleCancel() {
    if (busy) return;
    resetLocalState();
    onClose();
  }

  async function handleConfirm() {
    setModalError('');
    setFieldErrors({});

    if (type === 'cancel') {
      const trimmed = reason.trim();
      if (!trimmed) {
        setModalError('A cancellation reason is required.');
        return;
      }
      setBusy(true);
      try {
        const updated = await api(`/staff/appointments/${appointment.appointment_id}/cancel`, {
          method: 'PATCH',
          body: { cancellation_reason: trimmed },
        });
        resetLocalState();
        await onCompleted(updated);
      } catch (err) {
        setModalError(err.message);
        setFieldErrors(err.errors || {});
      } finally {
        setBusy(false);
      }
      return;
    }

    if (type === 'in_progress' || type === 'completed') {
      setBusy(true);
      try {
        const updated = await api(`/staff/appointments/${appointment.appointment_id}/status`, {
          method: 'PATCH',
          body: { status: type },
        });
        resetLocalState();
        await onCompleted(updated);
      } catch (err) {
        onError?.(err.message);
        resetLocalState();
        onClose();
      } finally {
        setBusy(false);
      }
      return;
    }

    if (type === 'pay') {
      if (!existingValidMethod && !VALID_PAYMENT_METHODS.includes(paymentMethod)) {
        setModalError('Please select Cash or GCash.');
        return;
      }
      setBusy(true);
      try {
        const body = existingValidMethod ? {} : { payment_method: paymentMethod };
        const updated = await api(`/staff/appointments/${appointment.appointment_id}/pay`, {
          method: 'POST',
          body,
        });
        resetLocalState();
        await onCompleted(updated);
      } catch (err) {
        setModalError(err.message);
        setFieldErrors(err.errors || {});
      } finally {
        setBusy(false);
      }
    }
  }

  const dialogConfig = {
    in_progress: {
      title: 'Start this wash?',
      message: `${who} will be marked as in progress.`,
      confirmText: 'Start wash',
      danger: false,
    },
    completed: {
      title: 'Mark wash as completed?',
      message: `${who} will be marked as completed. Payment is recorded separately and will not be changed automatically.`,
      confirmText: 'Mark completed',
      danger: false,
    },
    cancel: {
      title: 'Cancel this appointment?',
      message: `${who} will be cancelled. Enter a reason for the customer.`,
      confirmText: 'Cancel appointment',
      danger: true,
    },
    pay: {
      title: 'Record payment as paid?',
      message: `Confirm payment of ${money(appointment.payment?.amount ?? appointment.service?.price)} for ${who}.`,
      confirmText: 'Mark paid',
      danger: false,
    },
  }[type];

  return (
    <ConfirmDialog
      open={!!action}
      busy={busy}
      danger={dialogConfig.danger}
      title={dialogConfig.title}
      message={dialogConfig.message}
      confirmText={dialogConfig.confirmText}
      onConfirm={handleConfirm}
      onCancel={handleCancel}
    >
      {modalError && <div className="alert alert-error">{modalError}</div>}

      {type === 'cancel' && (
        <label className="field">
          Cancellation reason (required)
          <textarea
            rows="3"
            maxLength="255"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain why this appointment is being cancelled"
            required
          />
          {fieldError(fieldErrors, 'cancellation_reason')}
        </label>
      )}

      {type === 'pay' && (
        existingValidMethod ? (
          <div className="callout-note">
            Existing payment method: <strong>{existingValidMethod.toUpperCase()}</strong> (preserved)
          </div>
        ) : (
          <label className="field">
            Payment method
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <option value="cash">Cash</option>
              <option value="gcash">GCash</option>
            </select>
            {fieldError(fieldErrors, 'payment_method')}
          </label>
        )
      )}
    </ConfirmDialog>
  );
}
