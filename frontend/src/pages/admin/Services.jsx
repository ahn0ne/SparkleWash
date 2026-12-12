import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import Icon from '../../components/Icons.jsx';
import { fieldError, money } from '../../utils.jsx';

  const empty = {
    service_name: '',
    description: '',
    price: '',
    duration: '',
    is_active: true,
  };

const SERVICE_ICONS = ['sparkles', 'droplet', 'services', 'checkBadge'];

export default function Services() {
  const [items, setItems] = useState(null);
  const [form, setForm] = useState(null); // null = closed
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => api('/admin/services').then(setItems).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const body = {
        service_name: form.service_name,
        description: form.description,
        price: form.price,
        duration: form.duration,
        is_active: Boolean(form.is_active),
      };

      if (form.service_id) {
        await api(`/admin/services/${form.service_id}`, { method: 'PUT', body });
      } else {
        await api('/admin/services', { method: 'POST', body });
      }
      setForm(null);
      setError('');
      await load();
    } catch (err) {
      setErrors(err.errors || {});
      if (!Object.keys(err.errors || {}).length) setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
     await api(`/admin/services/${toDelete.service_id}`, { method: 'DELETE' });
      setError('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setToDelete(null);
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Services</h2>
          <p className="muted">What customers can book. Inactive services are hidden from customers.</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setErrors({}); setForm(empty); }}>
          <Icon name="plus" />
          Add service
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="catalog-header">
        <h3>Service catalog</h3>
        {items && <span className="card-pill">{items.length} services</span>}
      </div>

      {!items ? (
        <div className="card">
          <p className="muted">Loading…</p>
        </div>
      ) : items.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <Icon name="services" />
            <p className="muted">No services yet. Add your first one.</p>
          </div>
        </div>
      ) : (
        <div className="admin-services-grid">
          {items.map((s, idx) => (
            <article className={`svc-card ${s.is_active ? '' : 'is-inactive'}`.trim()} key={s.service_id}>
              <div className="svc-card-top">
                <div className="svc-identity">
                  <span className={`svc-icon-badge svc-tone-${idx % 4}`}>
                    <Icon name={SERVICE_ICONS[idx % SERVICE_ICONS.length]} />
                  </span>
                  <h3 className="svc-title">{s.service_name}</h3>
                </div>
                <span className={`badge ${s.is_active ? 'badge-confirmed' : 'badge-cancelled'}`}>
                  {s.is_active ? 'active' : 'inactive'}
                </span>
              </div>

              <p className="svc-card-desc">
                {s.description}
              </p>

              <div className="svc-metrics">
                <div className="svc-metric svc-metric-price">
                  <span className="svc-metric-label">Price</span>
                  <strong className="svc-metric-value">{money(s.price)}</strong>
                </div>
                <div className="svc-metric">
                  <span className="svc-metric-label">Duration</span>
                  <strong className="svc-metric-value">{s.duration} min</strong>
                </div>
                <div className="svc-metric">
                  <span className="svc-metric-label">Bookings</span>
                  <strong className="svc-metric-value">{s.appointments_count}</strong>
                </div>
              </div>

              <div className="svc-card-actions">
                <button
                  className="btn btn-light btn-sm"
                  onClick={() => { setErrors({}); setForm({ ...s, description: s.description || '' }); }}
                >
                  Edit
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => setToDelete(s)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {form && (
        <div className="modal-backdrop" onClick={() => setForm(null)}>
          <form className="modal modal-lg" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <div className="modal-head">
              <span className="modal-icon">
                <Icon name="services" />
              </span>
              <div>
                <h3>{form.service_id ? 'Edit service' : 'Add service'}</h3>
                <p className="muted">Configure service details, pricing, and wash duration.</p>
              </div>
            </div>
            <label className="field">
              Name
              <input value={form.service_name} onChange={set('service_name')} required />
              {fieldError(errors, 'service_name')}
            </label>
            <label className="field">
              Description
              <textarea rows="3" value={form.description} onChange={set('description')} />
              {fieldError(errors, 'description')}
            </label>
            <div className="two-col">
              <label className="field">
                Price
                <div className="input-affix">
                  <span className="input-prefix" aria-hidden="true">₱</span>
                  <input className="has-prefix" type="number" step="0.01" min="0" value={form.price} onChange={set('price')} required />
                </div>
                {fieldError(errors, 'price')}
              </label>
              <label className="field">
                Duration (minutes)
                <div className="input-affix">
                  <input className="has-suffix" type="number" min="5" value={form.duration} onChange={set('duration')} required />
                  <span className="input-suffix" aria-hidden="true">min</span>
                </div>
                {fieldError(errors, 'duration')}
              </label>
            </div>
            <label className="visibility-toggle">
              <div className="visibility-toggle-copy">
                <strong>Visible to customers</strong>
                <span>Allow customers to browse and book this service</span>
              </div>
              <span className="visibility-toggle-control">
                <input type="checkbox" checked={Boolean(form.is_active)} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                <span className="toggle-track" aria-hidden="true" />
              </span>
            </label>
            <div className="modal-actions">
              <button type="button" className="btn btn-light" onClick={() => setForm(null)}>Close</button>
              <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save service'}</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        danger
        busy={busy}
        title="Delete this service?"
        message={toDelete ? `"${toDelete.service_name}" will be removed. Services with existing bookings cannot be deleted.` : ''}
        confirmText="Delete service"
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
