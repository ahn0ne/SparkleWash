import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import Icon from '../../components/Icons.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { fmtDate, fmtTime, money } from '../../utils.jsx';

export default function Appointments() {
  const [items, setItems] = useState(null);
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [action, setAction] = useState(null); // { appointment, status, title, message, confirmText, danger }
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = (overrides = {}) => {
    const nextStatus = overrides.status !== undefined ? overrides.status : status;
    const nextDate = overrides.date !== undefined ? overrides.date : date;
    const nextQ = overrides.q !== undefined ? overrides.q : q;
    const params = new URLSearchParams();
    if (nextStatus) params.set('status', nextStatus);
    if (nextDate) params.set('date', nextDate);
    if (nextQ.trim()) params.set('q', nextQ.trim());
    return api(`/admin/appointments?${params}`).then(setItems).catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, date]);

  function ask(appointment, newStatus) {
    const who = `${appointment.user.full_name}'s ${appointment.service.service_name} on ${fmtDate(appointment.appointment_date)} at ${fmtTime(appointment.appointment_time)}`;
    const texts = {
      confirmed: { title: 'Confirm this appointment?', message: `${who} will be marked as confirmed.`, confirmText: 'Confirm', danger: false },
      in_progress: { title: 'Start this wash?', message: `${who} will be marked as in progress.`, confirmText: 'Start Wash', danger: false },
      completed: { title: 'Mark wash as completed?', message: `${who} will be marked as completed. Payment is recorded separately and will not be changed automatically.`, confirmText: 'Complete Wash', danger: false },
      cancelled: { title: 'Cancel / reject this appointment?', message: `${who} will be cancelled. You can add a reason for the customer.`, confirmText: 'Cancel appointment', danger: true },
    };
    setReason('');
    setAction({ appointment, status: newStatus, ...texts[newStatus] });
  }

  async function apply() {
    setBusy(true);
    setError('');
    try {
      await api(`/admin/appointments/${action.appointment.appointment_id}/status`, {
        method: 'PATCH',
        body: { status: action.status, cancellation_reason: reason },
      });
      setAction(null);
      await load();
    } catch (err) {
      setError(err.message);
      setAction(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Appointments</h2>
          <p className="muted">Confirm requests, mark finished jobs and review every booking.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card toolbar-card">
        <div className="toolbar">
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <form onSubmit={(e) => { e.preventDefault(); load(); }} className="inline-search">
            <div className="search-input-wrap">
              <Icon name="search" />
              <input placeholder="Search customer name or email" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <button className="btn btn-light">Search</button>
          </form>
          {(status || date || q) && (
            <button
              className="btn btn-light"
              onClick={() => {
                const onlyQChanged = !status && !date;
                setStatus('');
                setDate('');
                setQ('');
                if (onlyQChanged) load({ status: '', date: '', q: '' });
              }}
            >
              <Icon name="close" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h3>Booking queue</h3>
          {items && <span className="card-pill">{items.length} shown</span>}
        </div>
        {!items ? (
          <p className="muted">Loading…</p>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <Icon name="calendar" />
            <p className="muted">No appointments match these filters.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>#</th><th>Customer</th><th>Service</th><th>When</th><th>Status</th><th>Payment</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.appointment_id}>
                    <td><span className="id-pill">#{a.appointment_id}</span></td>
                    <td>
                      <div className="cell-primary">{a.user.full_name}</div>
                      <div className="cell-meta">{a.user.email}</div>
                    </td>
                    <td>
                      <div className="cell-primary">{a.service.service_name}</div>
                      <div className="cell-meta">{money(a.service.price)}</div>
                    </td>
                    <td>
                      <div className="cell-primary">{fmtDate(a.appointment_date)}</div>
                      <div className="cell-meta">{fmtTime(a.appointment_time)}</div>
                    </td>
                    <td>
                      <StatusBadge status={a.status} />

                      {a.status === 'cancelled' && a.cancellation_reason && (
                        <div className="callout-cancel">
                          <strong>Cancellation reason:</strong>
                          <div>{a.cancellation_reason}</div>
                        </div>
                      )}

                      {a.notes && (
                        <div className="callout-note" title={a.notes}>
                          Note: {a.notes.slice(0, 30)}{a.notes.length > 30 ? '…' : ''}
                        </div>
                      )}
                    </td>
                    <td>
                      {a.payment ? (
                        <div className="pay-stack">
                          <span className="pay-method">{a.payment.payment_method?.toUpperCase() || 'Not specified'}</span>
                          <span className="pay-status">
                            {a.payment.payment_status?.toUpperCase()}
                          </span>
                        </div>
                      ) : '—'}
                    </td>
                    <td className="row-actions">
                      {a.status === 'pending' && (
                        <div className="action-group">
                          <button className="btn btn-primary btn-sm" onClick={() => ask(a, 'confirmed')}>Confirm</button>
                          <button className="btn btn-danger btn-sm" onClick={() => ask(a, 'cancelled')}>Reject</button>
                        </div>
                      )}
                      {a.status === 'confirmed' && (
                        <div className="action-group">
                          <button className="btn btn-primary btn-sm" onClick={() => ask(a, 'in_progress')}>Start Wash</button>
                          <button className="btn btn-danger btn-sm" onClick={() => ask(a, 'cancelled')}>Cancel</button>
                        </div>
                      )}
                      {a.status === 'in_progress' && (
                        <div className="action-group">
                          <button className="btn btn-primary btn-sm" onClick={() => ask(a, 'completed')}>Complete Wash</button>
                        </div>
                      )}
                      {(a.status === 'completed' || a.status === 'cancelled') && <span className="closed-pill">Closed</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!action}
        busy={busy}
        danger={action?.danger}
        title={action?.title}
        message={action?.message}
        confirmText={action?.confirmText}
        onConfirm={apply}
        onCancel={() => setAction(null)}
      >
        {action?.status === 'cancelled' && (
          <label className="field">
            Reason (optional)
            <textarea rows="2" maxLength="500" value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
        )}
      </ConfirmDialog>
    </>
  );
}
