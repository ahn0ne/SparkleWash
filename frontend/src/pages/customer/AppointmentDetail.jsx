import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import Icon from '../../components/Icons.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { fmtDate, fmtTime, money } from '../../utils.jsx';

export default function AppointmentDetail() {
  const { id } = useParams();
  const [a, setA] = useState(null);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cancellationReason, setCancellationReason] = useState('');

  useEffect(() => {
    api(`/appointments/${id}`).then(setA).catch((e) => setError(e.message));
  }, [id]);

  async function cancel() {
    if (!cancellationReason.trim()) {
      setError('Please enter a reason for cancellation.');
      return;
    }

    setBusy(true);
    setError('');

    try {
      const updated = await api(`/appointments/${a.appointment_id}/cancel`, {
        method: 'PATCH',
        body: {
          cancellation_reason: cancellationReason.trim(),
        },
      });

      setA(updated);
      setConfirming(false);
      setCancellationReason('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!a) return error ? <div className="alert alert-error">{error}</div> : <p className="muted">Loading…</p>;

  const stepIndex = a.status === 'completed' ? 3 : a.status === 'confirmed' ? 2 : 1;

  return (
    <>
      <Link className="back-link" to="/app/appointments">
        <Icon name="arrowLeft" />
        Back to my appointments
      </Link>

      <div className="page-head">
        <div>
          <h2>Appointment #{a.appointment_id}</h2>
          <p className="muted">
            {fmtDate(a.appointment_date)} · {fmtTime(a.appointment_time)}
          </p>
        </div>
        <div className="detail-status-hero">
          <StatusBadge status={a.status} />
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {a.status === 'cancelled' ? (
        <div className="cancel-banner">
          <span className="cancel-banner-icon">
            <Icon name="xCircle" />
          </span>
          <div>
            <strong>This appointment was cancelled</strong>
            <p>Reason: {a.cancellation_reason}</p>
          </div>
        </div>
      ) : (
        <div className="card booking-progress">
          <div className={`progress-step ${stepIndex > 1 ? 'is-done' : 'is-active'}`}>
            <span className="progress-step-dot">
              {stepIndex > 1 ? <Icon name="checkCircle" /> : '1'}
            </span>
            <div className="progress-step-copy">
              <strong>Requested</strong>
              <span>Booking submitted</span>
            </div>
          </div>

          <div className={`progress-step ${stepIndex > 2 ? 'is-done' : stepIndex === 2 ? 'is-active' : ''}`.trim()}>
            <span className="progress-step-dot">
              {stepIndex > 2 ? <Icon name="checkCircle" /> : '2'}
            </span>
            <div className="progress-step-copy">
              <strong>Confirmed</strong>
              <span>Bay &amp; slot reserved</span>
            </div>
          </div>

          <div className={`progress-step ${stepIndex === 3 ? 'is-done' : ''}`.trim()}>
            <span className="progress-step-dot">
              {stepIndex === 3 ? <Icon name="checkBadge" /> : '3'}
            </span>
            <div className="progress-step-copy">
              <strong>Completed</strong>
              <span>Wash finished</span>
            </div>
          </div>
        </div>
      )}

      <div className="detail-layout">
        <div className="card">
          <div className="detail-service-box">
            <span className="svc-icon-badge svc-tone-0">
              <Icon name="sparkles" />
            </span>
            <div>
              <h3>{a.service.service_name}</h3>
              <p>{a.service.description || '—'}</p>
            </div>
          </div>

          <div className="detail-info-grid">
            <div className="detail-info-tile">
              <span>
                <Icon name="calendar" />
                Date
              </span>
              <strong>{fmtDate(a.appointment_date)}</strong>
            </div>
            <div className="detail-info-tile">
              <span>
                <Icon name="clock" />
                Time
              </span>
              <strong>{fmtTime(a.appointment_time)}</strong>
            </div>
            <div className="detail-info-tile">
              <span>
                <Icon name="clock" />
                Estimated duration
              </span>
              <strong>{a.service.duration} minutes</strong>
            </div>
          </div>

          <div className="detail-notes-box">
            <span>Your notes</span>
            <p>{a.notes || '—'}</p>
          </div>
        </div>

        <aside className="card">
          <div className="card-head">
            <h3>Payment &amp; summary</h3>
            <Icon name="creditCard" />
          </div>

          <div className="summary-rows">
            <div className="summary-row">
              <span>Status</span>
              <StatusBadge status={a.status} />
            </div>
            <div className="summary-row">
              <span>Payment</span>
              <strong className="pay-value-capitalize">
                {a.payment
                  ? `${a.payment.payment_method} (${a.payment.payment_status})`
                  : 'Pay at the car wash'}
              </strong>
            </div>
            {a.status === 'cancelled' && (
              <div className="summary-row">
                <span>Cancellation</span>
                <strong>{a.cancellation_reason}</strong>
              </div>
            )}
          </div>

          <div className="summary-total">
            <span>Price</span>
            <strong>{money(a.service.price)}</strong>
          </div>

          {['pending', 'confirmed'].includes(a.status) && (
            <button className="btn btn-danger btn-block" onClick={() => setConfirming(true)}>
              Cancel appointment
            </button>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={confirming}
        danger
        busy={busy}
        title="Cancel this appointment?"
        message="This cannot be undone. You can book a new time afterwards."
        confirmText="Cancel appointment"
        onConfirm={cancel}
        onCancel={() => {
          setConfirming(false);
          setCancellationReason('');
        }}
      >
        <label className="field">
          Reason for cancellation
          <textarea
            value={cancellationReason}
            onChange={(e) => setCancellationReason(e.target.value)}
            placeholder="Why are you cancelling?"
            maxLength={255}
            required
          />
        </label>
      </ConfirmDialog>
    </>
  );
}
