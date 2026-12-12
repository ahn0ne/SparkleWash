import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import Icon from '../../components/Icons.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { canStaffPay, fmtDate, fmtTime, money } from '../../utils.jsx';
import StaffActionDialogs from './StaffActionDialogs.jsx';

export default function Appointments() {
  const [items, setItems] = useState(null);
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [action, setAction] = useState(null);

  const load = (overrides = {}) => {
    const nextStatus = overrides.status !== undefined ? overrides.status : status;
    const nextDate = overrides.date !== undefined ? overrides.date : date;
    const nextQ = overrides.q !== undefined ? overrides.q : q;
    const params = new URLSearchParams();
    if (nextStatus) params.set('status', nextStatus);
    if (nextDate) params.set('date', nextDate);
    if (nextQ.trim()) params.set('q', nextQ.trim());
    return api(`/staff/appointments?${params}`)
      .then(setItems)
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, date]);

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Appointments</h2>
          <p className="muted">Start confirmed washes, mark completed jobs, cancel with a reason, and record payments.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card toolbar-card">
        <div className="toolbar">
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              load();
            }}
            className="inline-search"
          >
            <div className="search-input-wrap">
              <Icon name="search" />
              <input
                placeholder="Search customer name, email, or phone"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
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
          <h3>Staff booking queue</h3>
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
                <tr>
                  <th>#</th>
                  <th>Customer</th>
                  <th>Service</th>
                  <th>When</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.appointment_id}>
                    <td><span className="id-pill">#{a.appointment_id}</span></td>
                    <td>
                      <div className="cell-primary">{a.user?.full_name}</div>
                      <div className="cell-meta">{a.user?.email}</div>
                      {a.user?.phone && <div className="cell-meta">{a.user.phone}</div>}
                    </td>
                    <td>
                      <div className="cell-primary">{a.service?.service_name}</div>
                      <div className="cell-meta">{money(a.service?.price)}</div>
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
                          <span className="pay-status">{a.payment.payment_status?.toUpperCase()}</span>
                        </div>
                      ) : (
                        <div className="pay-stack">
                          <span className="pay-method">Not set</span>
                          <span className="pay-status">UNPAID</span>
                        </div>
                      )}
                    </td>
                    <td className="row-actions">
                      <div className="action-group">
                        <Link className="btn btn-light btn-sm" to={`/staff/appointments/${a.appointment_id}`}>
                          View
                        </Link>
                        {a.status === 'confirmed' && (
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setError('');
                              setAction({ type: 'in_progress', appointment: a });
                            }}
                          >
                            Start Wash
                          </button>
                        )}
                        {a.status === 'in_progress' && (
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setError('');
                              setAction({ type: 'completed', appointment: a });
                            }}
                          >
                            Complete
                          </button>
                        )}
                        {(a.status === 'pending' || a.status === 'confirmed') && (
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => {
                              setError('');
                              setAction({ type: 'cancel', appointment: a });
                            }}
                          >
                            Cancel
                          </button>
                        )}
                        {canStaffPay(a) && (
                          <button
                            className="btn btn-light btn-sm"
                            onClick={() => {
                              setError('');
                              setAction({ type: 'pay', appointment: a });
                            }}
                          >
                            Mark Paid
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <StaffActionDialogs
        action={action}
        onClose={() => setAction(null)}
        onError={setError}
        onCompleted={async () => {
          setAction(null);
          await load();
        }}
      />
    </>
  );
}
