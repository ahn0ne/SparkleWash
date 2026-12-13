import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import Icon from '../../components/Icons.jsx';
import { fieldError } from '../../utils.jsx';

const EMPTY_FORM = {
  user_id: null,
  first_name: '',
  middle_name: '',
  last_name: '',
  email: '',
  phone: '',
  password: '',
  password_confirmation: '',
};

export default function Staff() {
  const [items, setItems] = useState(null);
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [toToggleStatus, setToToggleStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = (term = q) =>
    api(`/admin/staff?q=${encodeURIComponent(term.trim())}`)
      .then(setItems)
      .catch((e) => setError(e.message));

  useEffect(() => {
    load('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  function openCreate() {
    setErrors({});
    setForm({ ...EMPTY_FORM });
  }

  function openEdit(member) {
    setErrors({});
    setForm({
      user_id: member.user_id,
      first_name: member.first_name || '',
      middle_name: member.middle_name || '',
      last_name: member.last_name || '',
      email: member.email || '',
      phone: member.phone || '',
      password: '',
      password_confirmation: '',
    });
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    const isEdit = Boolean(form.user_id);
    const body = {
      first_name: form.first_name,
      middle_name: form.middle_name,
      last_name: form.last_name,
      email: form.email,
      phone: form.phone,
    };

    if (!isEdit || form.password) {
      body.password = form.password;
      body.password_confirmation = form.password_confirmation;
    }

    try {
      if (isEdit) {
        await api(`/admin/staff/${form.user_id}`, { method: 'PUT', body });
      } else {
        await api('/admin/staff', { method: 'POST', body });
      }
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
      await api(`/admin/staff/${toToggleStatus.user_id}/${action}`, { method: 'PATCH' });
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
      await api(`/admin/staff/${toDelete.user_id}`, { method: 'DELETE' });
      setError('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setToDelete(null);
      setBusy(false);
    }
  }

  const isEdit = Boolean(form?.user_id);

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Staff</h2>
          <p className="muted">Create and manage car wash staff accounts.</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <Icon name="plus" />
          Add staff
        </button>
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
          <h3>Staff directory</h3>
          {items && <span className="card-pill">{items.length} staff</span>}
        </div>
        {!items ? (
          <p className="muted">Loading…</p>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <Icon name="customers" />
            <p className="muted">No staff accounts found.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((member, idx) => (
                  <tr key={member.user_id}>
                    <td>
                      <div className="customer-identity">
                        <span className={`avatar-badge avatar-tone-${idx % 4}`} aria-hidden="true">
                          {member.full_name?.slice(0, 1).toUpperCase()}
                        </span>
                        <span className="cell-primary">{member.full_name}</span>
                      </div>
                    </td>
                    <td>
                      <span className="contact-row">
                        <Icon name="mail" />
                        <span>{member.email}</span>
                      </span>
                    </td>
                    <td>
                      <span className="contact-row">
                        <Icon name="phone" />
                        <span>{member.phone || '—'}</span>
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${member.is_active ? 'badge-completed' : 'badge-cancelled'}`}>
                        {member.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="row-actions">
                      <div className="action-group">
                        <button className="btn btn-light btn-sm" onClick={() => openEdit(member)}>
                          Edit
                        </button>
                        <button
                          className={`btn btn-sm ${member.is_active ? 'btn-outline-danger' : 'btn-light'}`}
                          onClick={() => setToToggleStatus(member)}
                        >
                          {member.is_active ? 'Deactivate' : 'Reactivate'}
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => setToDelete(member)}>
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
                <Icon name="user" />
              </span>
              <div>
                <h3>{isEdit ? 'Edit staff account' : 'Add staff account'}</h3>
                <p className="muted">
                  {isEdit
                    ? 'Update staff details or reset their password.'
                    : 'Create a new staff login for wash operations.'}
                </p>
              </div>
            </div>

            <div className="two-col">
              <label className="field">
                First Name
                <input value={form.first_name} onChange={set('first_name')} required />
                {fieldError(errors, 'first_name')}
              </label>

              <label className="field">
                Last Name
                <input value={form.last_name} onChange={set('last_name')} required />
                {fieldError(errors, 'last_name')}
              </label>
            </div>

            <label className="field">
              Middle Name (Optional)
              <input value={form.middle_name} onChange={set('middle_name')} />
              {fieldError(errors, 'middle_name')}
            </label>

            <div className="two-col">
              <label className="field">
                Email
                <input type="email" value={form.email} onChange={set('email')} required />
                {fieldError(errors, 'email')}
              </label>

              <label className="field">
                Phone
                <input value={form.phone} onChange={set('phone')} />
                {fieldError(errors, 'phone')}
              </label>
            </div>

            <div className="two-col">
              <label className="field">
                {isEdit ? 'New Password (Optional)' : 'Password (min 8 characters)'}
                <input
                  type="password"
                  value={form.password}
                  onChange={set('password')}
                  minLength={8}
                  required={!isEdit}
                />
                {fieldError(errors, 'password')}
              </label>

              <label className="field">
                {isEdit ? 'Confirm New Password' : 'Confirm Password'}
                <input
                  type="password"
                  value={form.password_confirmation}
                  onChange={set('password_confirmation')}
                  required={!isEdit || Boolean(form.password)}
                />
              </label>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-light" onClick={() => setForm(null)}>
                Close
              </button>
              <button className="btn btn-primary" disabled={busy}>
                {busy ? 'Saving…' : isEdit ? 'Save staff' : 'Create staff'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={!!toToggleStatus}
        danger={Boolean(toToggleStatus?.is_active)}
        busy={busy}
        title={toToggleStatus?.is_active ? 'Deactivate this staff account?' : 'Reactivate this staff account?'}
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
        title="Delete this staff account?"
        message={
          toDelete
            ? toDelete.appointments_count > 0
              ? `${toDelete.full_name} has ${toDelete.appointments_count} existing appointment record(s) and cannot be deleted.`
              : `${toDelete.full_name} will be permanently deleted and logged out immediately.`
            : ''
        }
        confirmText="Delete staff"
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
