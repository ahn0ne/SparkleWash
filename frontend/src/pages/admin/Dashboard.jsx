import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import Icon from '../../components/Icons.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { fmtDate, fmtTime, money } from '../../utils.jsx';

const Stat = ({ label, value, tone = '', icon = '', highlight = false }) => (
  <div className={`card stat ${tone} ${highlight ? 'stat-highlight' : ''}`.trim()}>
    <div className="stat-top">
      <span>{label}</span>
      {icon && (
        <span className="stat-icon">
          <Icon name={icon} />
        </span>
      )}
    </div>
    <strong>{value}</strong>
  </div>
);

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/dashboard').then(setD).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!d) return <p className="muted">Loading…</p>;

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Overview</h2>
          <p className="muted">A snapshot of your car wash business.</p>
        </div>
        <Link className="btn btn-primary" to="/admin/appointments">
          Manage appointments
          <Icon name="arrowRight" />
        </Link>
      </div>

      <p className="section-label">Business metrics</p>
      <div className="cards">
        <Stat label="Revenue (paid)" value={money(d.revenue)} icon="revenue" highlight />
        <Stat label="Total appointments" value={d.total_appointments} icon="calendar" />
        <Stat label="Registered customers" value={d.total_customers} icon="customers" />
        <Stat label="Services" value={d.total_services} icon="services" />
      </div>

      <p className="section-label">Appointment pipeline</p>
      <div className="cards">
        <Stat label="Pending" value={d.pending} tone="tone-pending" icon="clock" />
        <Stat label="Confirmed" value={d.confirmed} tone="tone-confirmed" icon="checkCircle" />
        <Stat label="Completed" value={d.completed} tone="tone-completed" icon="checkBadge" />
        <Stat label="Cancelled" value={d.cancelled} tone="tone-cancelled" icon="xCircle" />
      </div>

      <div className="card">
        <div className="card-head">
          <h3>Latest requests</h3>
          <span className="card-pill">{d.recent.length} recent</span>
        </div>
        {d.recent.length === 0 ? (
          <div className="empty-state">
            <Icon name="calendar" />
            <p className="muted">No appointments yet. They will show up here as customers book.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Customer</th><th>Service</th><th>Date</th><th>Time</th><th>Status</th></tr>
              </thead>
              <tbody>
                {d.recent.map((a) => (
                  <tr key={a.appointment_id}>
                    <td className="cell-primary">{a.user?.full_name}</td>
                    <td>{a.service?.service_name}</td>
                    <td>{fmtDate(a.appointment_date)}</td>
                    <td>{fmtTime(a.appointment_time)}</td>
                    <td><StatusBadge status={a.status} /></td>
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
