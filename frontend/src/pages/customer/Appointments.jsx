import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import Icon from '../../components/Icons.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { fmtDate, fmtTime, money, todayStr } from '../../utils.jsx';

export default function Appointments() {
  const [items, setItems] = useState(null);
  const [tab, setTab] = useState('upcoming');
  const [error, setError] = useState('');
  const [toCancel, setToCancel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [cancellationReason, setCancellationReason] = useState('');

  const load = () => api('/appointments').then(setItems).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  async function cancel() {
    if (!cancellationReason.trim()) {
      setError('Please provide a reason for cancellation.');
      return;
    }

    setBusy(true);
    setError('');

    try {
      await api(`/appointments/${toCancel.appointment_id}/cancel`, {
        method: 'PATCH',
        body: {
          cancellation_reason: cancellationReason.trim(),
        },
      });

      setToCancel(null);
      setCancellationReason('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!items) return <p className="muted">Loading…</p>;

  const isUpcoming = (a) => ['pending', 'confirmed'].includes(a.status) && a.appointment_date >= todayStr();
  const shown = items.filter((a) => (tab === 'all' ? true : tab === 'upcoming' ? isUpcoming(a) : !isUpcoming(a)));

  const counts = {
    upcoming: items.filter(isUpcoming).length,
    history: items.filter((a) => !isUpcoming(a)).length,
    all: items.length,
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h2>My appointments</h2>
          <p className="muted">Track your bookings and see your wash history.</p>
        </div>
        <Link className="btn btn-primary" to="/app/book">
          <Icon name="book" />
          Book a wash
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="tabs">
        {[['upcoming', 'Upcoming'], ['history', 'History'], ['all', 'All']].map(([key, label]) => (
          <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>
            <span>{label}</span>
            <span className="tab-count">{counts[key]}</span>
          </button>
        ))}
      </div>

      <div className="card">
        <div className="card-head">
          <h3>Bookings</h3>
          <span className="card-pill">{shown.length} shown</span>
        </div>
        {shown.length === 0 ? (
          <div className="empty-state">
            <Icon name="calendar" />
            <p className="muted">Nothing here yet.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Service</th><th>Date</th><th>Time</th><th>Price</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {shown.map((a) => (
                  <tr key={a.appointment_id}>
                    <td className="cell-primary">{a.service.service_name}</td>
                    <td>
                      <span className="contact-row">
                        <Icon name="calendar" />
                        <span>{fmtDate(a.appointment_date)}</span>
                      </span>
                    </td>
                    <td>
                      <span className="contact-row">
                        <Icon name="clock" />
                        <span>{fmtTime(a.appointment_time)}</span>
                      </span>
                    </td>
                    <td><span className="price-text">{money(a.service.price)}</span></td>
                    <td><StatusBadge status={a.status} /></td>
                    <td className="row-actions text-right">
                      <div className="action-group">
                        <Link className="btn btn-light btn-sm" to={`/app/appointments/${a.appointment_id}`}>
                          Details
                        </Link>
                        {['pending', 'confirmed'].includes(a.status) && (
                          <button
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => {
                              setCancellationReason('');
                              setToCancel(a);
                            }}
                          >
                            Cancel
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

      <ConfirmDialog
        open={!!toCancel}
        title="Cancel appointment"
        message="Are you sure you want to cancel this appointment?"
        confirmText="Cancel appointment"
        danger
        busy={busy}
        onConfirm={cancel}
        onCancel={() => {
          setToCancel(null);
          setCancellationReason('');
        }}
      >
        <label className="field">
          Reason for cancellation
          <textarea
            value={cancellationReason}
            onChange={(e) => setCancellationReason(e.target.value)}
            placeholder="Please tell us why you're cancelling..."
            maxLength={255}
            required
          />
        </label>
      </ConfirmDialog>
    </>
  );
}
