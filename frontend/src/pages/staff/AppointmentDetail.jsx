import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api/client.js';
import Icon from '../../components/Icons.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { canStaffPay, fmtDate, fmtTime, money } from '../../utils.jsx';
import StaffActionDialogs from './StaffActionDialogs.jsx';

export default function AppointmentDetail() {
  const { id } = useParams();
  const [a, setA] = useState(null);
  const [error, setError] = useState('');
  const [action, setAction] = useState(null);

  useEffect(() => {
    api(`/staff/appointments/${id}`)
      .then(setA)
      .catch((e) => setError(e.message));
  }, [id]);

  if (!a) return error ? <div className="alert alert-error">{error}</div> : <p className="muted">Loading…</p>;

  return (
    <>
      <Link className="back-link" to="/staff/appointments">
        <Icon name="arrowLeft" />
        Back to appointments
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

      {a.status === 'cancelled' && (
        <div className="cancel-banner">
          <span className="cancel-banner-icon">
            <Icon name="xCircle" />
          </span>
          <div>
            <strong>This appointment was cancelled</strong>
            <p>Reason: {a.cancellation_reason || 'No reason recorded.'}</p>
          </div>
        </div>
      )}

      <div className="detail-grid">
        <div className="card">
          <div className="card-head">
            <h3>Appointment details</h3>
          </div>
          <div className="detail-list">
            <div>
              <span>Customer</span>
              <strong>{a.user?.full_name}</strong>
            </div>
            <div>
              <span>Email</span>
              <strong>{a.user?.email}</strong>
            </div>
            <div>
              <span>Phone</span>
              <strong>{a.user?.phone || '—'}</strong>
            </div>
            <div>
              <span>Service</span>
              <strong>{a.service?.service_name}</strong>
            </div>
            <div>
              <span>Duration</span>
              <strong>{a.service?.duration ? `${a.service.duration} min` : '—'}</strong>
            </div>
            <div>
              <span>Price</span>
              <strong>{money(a.service?.price)}</strong>
            </div>
            <div>
              <span>Notes</span>
              <strong>{a.notes || 'None'}</strong>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <h3>Payment &amp; actions</h3>
          </div>
          <div className="detail-list">
            <div>
              <span>Payment status</span>
              <strong>{a.payment?.payment_status?.toUpperCase() || 'UNPAID'}</strong>
            </div>
            <div>
              <span>Payment method</span>
              <strong>{a.payment?.payment_method?.toUpperCase() || 'Not specified'}</strong>
            </div>
            <div>
              <span>Amount</span>
              <strong>{money(a.payment?.amount ?? a.service?.price)}</strong>
            </div>
          </div>

          <div className="action-group" style={{ marginTop: 16 }}>
            {a.status === 'confirmed' && (
              <button
                className="btn btn-primary"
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
                className="btn btn-primary"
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
                className="btn btn-danger"
                onClick={() => {
                  setError('');
                  setAction({ type: 'cancel', appointment: a });
                }}
              >
                Cancel appointment
              </button>
            )}
            {canStaffPay(a) && (
              <button
                className="btn btn-light"
                onClick={() => {
                  setError('');
                  setAction({ type: 'pay', appointment: a });
                }}
              >
                Mark Paid
              </button>
            )}
          </div>
        </div>
      </div>

      <StaffActionDialogs
        action={action}
        onClose={() => setAction(null)}
        onError={setError}
        onCompleted={async (updated) => {
          setAction(null);
          if (updated) setA(updated);
          else {
            const refreshed = await api(`/staff/appointments/${id}`);
            setA(refreshed);
          }
        }}
      />
    </>
  );
}
