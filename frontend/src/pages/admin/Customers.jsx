import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import Icon from '../../components/Icons.jsx';
import { fieldError } from '../../utils.jsx';

export default function Customers() {
  const [items, setItems] = useState(null);
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [toToggleStatus, setToToggleStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = (term = q) =>
    api(`/admin/customers?q=${encodeURIComponent(term.trim())}`)
      .then(setItems)
      .catch((e) => setError(e.message));

  useEffect(() => {
    load('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (key) => (e) =>
    setForm({ ...form, [key]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    try {
      await api(`/admin/customers/${form.user_id}`, {
        method: 'PUT',
        body: {
          first_name: form.first_name,
          middle_name: form.middle_name,
          last_name: form.last_name,
          email: form.email,
          phone: form.phone,
        },
      });

      setForm(null);
      setError('');
      await load();
    } catch (err) {
      setErrors(err.errors || {});
      if (!Object.keys(err.errors || {}).length) {
        setError(err.message);
      }
    } finally {
      setBusy(false);
    }
  }

  async function toggleStatus() {
    if (!toToggleStatus) return;
    setBusy(true);

    const action = toToggleStatus.is_active ? 'deactivate' : 'reactivate';
    try {
      await api(`/admin/customers/${toToggleStatus.user_id}/${action}`, {
        method: 'PATCH',
      });
      setError('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setToToggleStatus(null);
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);

    try {
      await api(`/admin/customers/${toDelete.user_id}`, {
        method: 'DELETE',
      });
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
          <h2>Customers</h2>
          <p className="muted">Everyone who has registered an account.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card toolbar-card">
        <div className="toolbar">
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
                placeholder="Search name, email or phone"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <button className="btn btn-light">Search</button>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h3>Customer directory</h3>
          {items && <span className="card-pill">{items.length} customers</span>}
        </div>
        {!items ? (
          <p className="muted">Loading…</p>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <Icon name="customers" />
            <p className="muted">No customers found.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Appointments</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((c, idx) => (
                  <tr key={c.user_id}>
                    <td>
                      <div className="customer-identity">
                        <span className={`avatar-badge avatar-tone-${idx % 4}`} aria-hidden="true">
                          {c.full_name?.slice(0, 1).toUpperCase()}
                        </span>
                        <span className="cell-primary">{c.full_name}</span>
                      </div>
                    </td>
                    <td>
                      <span className="contact-row">
                        <Icon name="mail" />
                        <span>{c.email}</span>
                      </span>
                    </td>
                    <td>
                      <span className="contact-row">
                        <Icon name="phone" />
                        <span>{c.phone || '—'}</span>
                      </span>
                    </td>
                    <td>
                      <span className="meta-pill">
                        <Icon name="calendar" />
                        {c.appointments_count}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${c.is_active ? 'badge-completed' : 'badge-cancelled'}`}>
                        {c.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="row-actions">
                      <div className="action-group">
                        <button
                          className="btn btn-light btn-sm"
                          onClick={() => {
                            setErrors({});
                            setForm({
                              ...c,
                              first_name: c.first_name || '',
                              middle_name: c.middle_name || '',
                              last_name: c.last_name || '',
                              phone: c.phone || '',
                            });
                          }}
                        >
                          Edit
                        </button>
                        <button
                          className={`btn btn-sm ${c.is_active ? 'btn-outline-danger' : 'btn-light'}`}
                          onClick={() => setToToggleStatus(c)}
                        >
                          {c.is_active ? 'Deactivate' : 'Reactivate'}
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => setToDelete(c)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {form && (
        <div className="modal-backdrop" onClick={() => setForm(null)}>
          <form
            className="modal modal-lg"
            onClick={(e) => e.stopPropagation()}
            onSubmit={save}
          >
            <div className="modal-head">
              <span className="modal-icon">
                <Icon name="customers" />
              </span>
              <div>
                <h3>Edit customer</h3>
                <p className="muted">Update customer profile and contact information.</p>
              </div>
            </div>

            <div className="two-col">
              <label className="field">
                First Name
                <input
                  value={form.first_name}
                  onChange={set('first_name')}
                  required
                />
                {fieldError(errors, 'first_name')}
              </label>

              <label className="field">
                Last Name
                <input
                  value={form.last_name}
                  onChange={set('last_name')}
                  required
                />
                {fieldError(errors, 'last_name')}
              </label>
            </div>

            <label className="field">
              Middle Name (Optional)
              <input
                value={form.middle_name}
                onChange={set('middle_name')}
              />
              {fieldError(errors, 'middle_name')}
            </label>

            <div className="two-col">
              <label className="field">
                Email
                <input
                  type="email"
                  value={form.email}
                  onChange={set('email')}
                  required
                />
                {fieldError(errors, 'email')}
              </label>

              <label className="field">
                Phone
                <input
                  value={form.phone}
                  onChange={set('phone')}
                />
                {fieldError(errors, 'phone')}
              </label>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-light"
                onClick={() => setForm(null)}
              >
                Close
              </button>
              <button
                className="btn btn-primary"
                disabled={busy}
              >
                {busy ? 'Saving…' : 'Save customer'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={!!toToggleStatus}
        danger={Boolean(toToggleStatus?.is_active)}
        busy={busy}
        title={toToggleStatus?.is_active ? 'Deactivate this customer?' : 'Reactivate this customer?'}
        message={
          toToggleStatus
            ? toToggleStatus.is_active
              ? `${toToggleStatus.full_name} will be signed out immediately and will not be able to log in until reactivated.`
              : `${toToggleStatus.full_name} will be able to log in and access their account again.`
            : ''
        }
        confirmText={toToggleStatus?.is_active ? 'Deactivate' : 'Reactivate'}
        onConfirm={toggleStatus}
        onCancel={() => setToToggleStatus(null)}
      />

      <ConfirmDialog
        open={!!toDelete}
        danger
        busy={busy}
        title="Delete this customer?"
        message={
          toDelete
            ? toDelete.appointments_count > 0
              ? `${toDelete.full_name} has ${toDelete.appointments_count} existing appointment(s) and cannot be deleted.`
              : `${toDelete.full_name} will be permanently deleted. Customers with existing appointments cannot be deleted.`
            : ''
        }
        confirmText="Delete customer"
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
