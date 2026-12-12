import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import Icon from '../../components/Icons.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { fmtDate, fmtTime, money } from '../../utils.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/staff/appointments').then(setItems).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!items) return <p className="muted">Loading…</p>;

  const count = (status) => items.filter((a) => a.status === status).length;
  const unpaidCount = items.filter(
    (a) => a.status !== 'cancelled' && a.payment?.payment_status !== 'paid',
  ).length;
  const activeQueue = items
    .filter((a) => ['confirmed', 'in_progress', 'pending'].includes(a.status))
    .slice(0, 8);

  return (
    <>
      <div className="welcome-banner">
        <div>
          <span className="welcome-eyebrow">
            <Icon name="sparkles" />
            Staff Operations
          </span>
          <h2>Hello, {user.full_name?.split(' ')[0] || 'there'}</h2>
          <p className="muted">Track active bays, update wash progress, and record customer payments.</p>
        </div>
        <div className="welcome-actions">
          <Link className="btn btn-light" to="/staff/services">
            <Icon name="services" />
            View services
          </Link>
          <Link className="btn btn-primary" to="/staff/appointments">
            <Icon name="calendar" />
            Manage queue
          </Link>
        </div>
      </div>

      <p className="section-label">Queue summary</p>
      <div className="cards">
        <div className="card stat tone-pending">
          <div className="stat-top">
            <span>Pending</span>
            <span className="stat-icon"><Icon name="clock" /></span>
          </div>
          <strong>{count('pending')}</strong>
        </div>
        <div className="card stat tone-confirmed">
          <div className="stat-top">
            <span>Confirmed</span>
            <span className="stat-icon"><Icon name="checkCircle" /></span>
          </div>
          <strong>{count('confirmed')}</strong>
        </div>
        <div className="card stat tone-confirmed">
          <div className="stat-top">
            <span>In progress</span>
            <span className="stat-icon"><Icon name="sparkles" /></span>
          </div>
          <strong>{count('in_progress')}</strong>
        </div>
        <div className="card stat tone-completed">
          <div className="stat-top">
            <span>Unpaid (active/done)</span>
            <span className="stat-icon"><Icon name="revenue" /></span>
          </div>
          <strong>{unpaidCount}</strong>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h3>Active wash queue</h3>
          <div className="card-head-actions">
            <span className="card-pill">{activeQueue.length} shown</span>
            <Link className="text-link" to="/staff/appointments">
              View all
              <Icon name="arrowRight" />
            </Link>
          </div>
        </div>
        {activeQueue.length === 0 ? (
          <div className="empty-state">
            <Icon name="calendar" />
            <p className="muted">No pending, confirmed, or in-progress appointments right now.</p>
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
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {activeQueue.map((a) => (
                  <tr key={a.appointment_id}>
                    <td><span className="id-pill">#{a.appointment_id}</span></td>
                    <td>
                      <div className="cell-primary">{a.user?.full_name}</div>
                      <div className="cell-meta">{a.user?.phone || a.user?.email}</div>
                    </td>
                    <td>
                      <div className="cell-primary">{a.service?.service_name}</div>
                      <div className="cell-meta">{money(a.service?.price)}</div>
                    </td>
                    <td>
                      <div className="cell-primary">{fmtDate(a.appointment_date)}</div>
                      <div className="cell-meta">{fmtTime(a.appointment_time)}</div>
                    </td>
                    <td><StatusBadge status={a.status} /></td>
                    <td>
                      {a.payment ? (
                        <div className="pay-stack">
                          <span className="pay-method">{a.payment.payment_method?.toUpperCase() || 'Not specified'}</span>
                          <span className="pay-status">{a.payment.payment_status?.toUpperCase()}</span>
                        </div>
                      ) : 'UNPAID'}
                    </td>
                    <td className="row-actions">
                      <Link className="btn btn-light btn-sm" to={`/staff/appointments/${a.appointment_id}`}>
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
