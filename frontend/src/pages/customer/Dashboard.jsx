import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import Icon from '../../components/Icons.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { fmtDate, fmtTime, todayStr } from '../../utils.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/appointments').then(setItems).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!items) return <p className="muted">Loading…</p>;

  const count = (s) => items.filter((a) => a.status === s).length;
  const upcoming = items
    .filter((a) => ['pending', 'confirmed'].includes(a.status) && a.appointment_date >= todayStr())
    .reverse()
    .slice(0, 5);

  return (
    <>
      <div className="welcome-banner">
        <div>
          <span className="welcome-eyebrow">
            <Icon name="sparkles" />
            Customer Portal
          </span>
          <h2>Hello, {user.full_name?.split(' ')[0] || 'there'}</h2>
          <p className="muted">Here is what is happening with your car washes.</p>
        </div>
        <div className="welcome-actions">
          <Link className="btn btn-light" to="/app/services">
            <Icon name="services" />
            View services
          </Link>
          <Link className="btn btn-primary" to="/app/book">
            <Icon name="book" />
            Book a wash
          </Link>
        </div>
      </div>

      <p className="section-label">Your booking summary</p>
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
        <div className="card stat tone-completed">
          <div className="stat-top">
            <span>Completed</span>
            <span className="stat-icon"><Icon name="checkBadge" /></span>
          </div>
          <strong>{count('completed')}</strong>
        </div>
        <div className="card stat tone-cancelled">
          <div className="stat-top">
            <span>Cancelled</span>
            <span className="stat-icon"><Icon name="xCircle" /></span>
          </div>
          <strong>{count('cancelled')}</strong>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h3>Upcoming appointments</h3>
          <div className="card-head-actions">
            <span className="card-pill">{upcoming.length} upcoming</span>
            <Link className="text-link" to="/app/appointments">
              View all
              <Icon name="arrowRight" />
            </Link>
          </div>
        </div>
        {upcoming.length === 0 ? (
          <div className="empty-state">
            <Icon name="calendar" />
            <p className="muted">
              You have nothing booked. <Link to="/app/book">Pick a service and a time.</Link>
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Service</th><th>Date</th><th>Time</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {upcoming.map((a) => (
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
                    <td><StatusBadge status={a.status} /></td>
                    <td className="text-right">
                      <Link className="btn btn-light btn-sm" to={`/app/appointments/${a.appointment_id}`}>
                        Details
                        <Icon name="arrowRight" />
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
