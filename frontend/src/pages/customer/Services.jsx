import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client.js';
import Icon from '../../components/Icons.jsx';
import { money } from '../../utils.jsx';

const SERVICE_ICONS = ['sparkles', 'droplet', 'services', 'checkBadge'];

export default function Services() {
  const [services, setServices] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/services').then(setServices).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!services) return <p className="muted">Loading…</p>;

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Our services</h2>
          <p className="muted">Pick a service, then choose a day and time that suits you.</p>
        </div>
        <span className="card-pill">{services.length} available</span>
      </div>

      {services.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <Icon name="services" />
            <p className="muted">No services are available right now. Please check back soon.</p>
          </div>
        </div>
      ) : (
        <div className="admin-services-grid">
          {services.map((s, idx) => (
            <article className="svc-card" key={s.service_id}>
              <div className="svc-card-top">
                <div className="svc-identity">
                  <span className={`svc-icon-badge svc-tone-${idx % 4}`}>
                    <Icon name={SERVICE_ICONS[idx % SERVICE_ICONS.length]} />
                  </span>
                  <h3 className="svc-title">{s.service_name}</h3>
                </div>
              </div>

              <p className="svc-card-desc">{s.description}</p>

              <div className="cust-svc-pricing">
                <div className="cust-svc-price-block">
                  <span>Price</span>
                  <strong>{money(s.price)}</strong>
                </div>
                <span className="meta-pill">
                  <Icon name="clock" />
                  About {s.duration} min
                </span>
              </div>

              <Link className="btn btn-primary btn-block" to={`/app/book?service=${s.service_id}`}>
                Book this service
                <Icon name="arrowRight" />
              </Link>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
