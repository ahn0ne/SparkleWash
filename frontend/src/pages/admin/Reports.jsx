import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import Icon from '../../components/Icons.jsx';
import { fmtDate, money } from '../../utils.jsx';

export default function Reports() {
  const [r, setR] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/reports').then(setR).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!r) return <p className="muted">Loading…</p>;

  const totalStatus = Object.values(r.by_status).reduce((a, b) => a + b, 0) || 1;
  const maxDay = Math.max(1, ...r.by_day.map((d) => d.total));

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Reports</h2>
          <p className="muted">Bookings and income at a glance.</p>
        </div>
        <button className="btn btn-light" onClick={() => window.print()}>
          <Icon name="print" />
          Print report
        </button>
      </div>

      <div className="cards">
        <div className="card stat stat-highlight">
          <div className="stat-top">
            <span>Total revenue (paid)</span>
            <span className="stat-icon">
              <Icon name="revenue" />
            </span>
          </div>
          <strong>{money(r.total_revenue)}</strong>
        </div>
      </div>

      <div className="reports-grid">
        <div className="card">
          <div className="card-head">
            <h3>Appointments by status</h3>
            <span className="card-pill">Breakdown</span>
          </div>
          <div className="bar-list">
            {Object.entries(r.by_status).map(([status, total]) => (
              <div className="bar-row" key={status}>
                <span className="bar-label">
                  <span className={`bar-dot fill-${status}`} aria-hidden="true" />
                  {status}
                </span>
                <div className="bar-track">
                  <div className={`bar-fill fill-${status}`} style={{ width: `${(total / totalStatus) * 100}%` }} />
                </div>
                <span className="bar-value">{total}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h3>Appointments by day</h3>
              <p className="muted small" style={{ margin: 0 }}>From 7 days ago to 7 days ahead.</p>
            </div>
            <span className="card-pill">15-day window</span>
          </div>
          <div className="day-chart-wrap">
            <div className="day-chart">
              {r.by_day.map((d, idx) => (
                <div
                  className={`day-col ${idx === 7 ? 'is-today' : ''}`.trim()}
                  key={d.date}
                  title={`${fmtDate(d.date)}: ${d.total}`}
                >
                  <span className="day-num">{d.total || ''}</span>
                  <div className="day-bar" style={{ height: `${(d.total / maxDay) * 100}%` }} />
                  <span className="day-label">{d.date.slice(5)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h3>Revenue by service</h3>
          <span className="card-pill">{r.revenue_by_service.length} services</span>
        </div>
        {r.revenue_by_service.length === 0 ? (
          <div className="empty-state">
            <Icon name="reports" />
            <p className="muted">Revenue appears here once appointments are marked completed.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Completed jobs</th>
                  <th className="text-right">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {r.revenue_by_service.map((s) => (
                  <tr key={s.service_name}>
                    <td className="cell-primary">{s.service_name}</td>
                    <td>
                      <span className="meta-pill">{s.bookings}</span>
                    </td>
                    <td className="text-right">
                      <span className="price-text">{money(s.revenue)}</span>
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
