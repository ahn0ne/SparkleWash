import { useState } from 'react';
import { api } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import Icon from '../../components/Icons.jsx';
import { fieldError } from '../../utils.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    first_name: user.first_name || '',
    middle_name: user.middle_name || '',
    last_name: user.last_name || '',
    email: user.email,
    phone: user.phone || '',
    current_password: '',
    password: '',
    password_confirmation: '',
  });
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setErrors({});
    setSaved(false);
    try {
      const updated = await api('/profile', {
        method: 'PUT',
        body: {
          first_name: form.first_name,
          middle_name: form.middle_name,
          last_name: form.last_name,
          email: form.email,
          phone: form.phone,
          current_password: form.current_password,
          password: form.password,
          password_confirmation: form.password_confirmation,
        },
      });
      setUser(updated);
      setForm({
        ...form,
        first_name: updated.first_name || '',
        middle_name: updated.middle_name || '',
        last_name: updated.last_name || '',
        email: updated.email,
        phone: updated.phone || '',
        current_password: '',
        password: '',
        password_confirmation: '',
      });
      setSaved(true);
    } catch (err) {
      setError(err.message);
      setErrors(err.errors || {});
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h2>My profile</h2>
          <p className="muted">Keep your contact details up to date.</p>
        </div>
      </div>

      <div className="profile-layout">
        <aside className="card profile-aside">
          <div className="profile-avatar" aria-hidden="true">
            {user.full_name?.slice(0, 1).toUpperCase()}
          </div>
          <h3>{user.full_name}</h3>
          <div className="profile-aside-email">{user.email}</div>
          <span className="badge badge-confirmed">{user.role}</span>

          <div className="profile-meta-list">
            <div className="profile-meta-item">
              <Icon name="mail" />
              <span>{user.email}</span>
            </div>
            <div className="profile-meta-item">
              <Icon name="phone" />
              <span>{user.phone || '—'}</span>
            </div>
            <div className="profile-meta-item">
              <Icon name="shield" />
              <span>Account protected by password</span>
            </div>
          </div>
        </aside>

        <form className="profile-form" onSubmit={submit}>
          {error && <div className="alert alert-error">{error}</div>}
          {saved && <div className="alert alert-ok">Profile saved.</div>}

          <div className="card profile-section">
            <div className="profile-section-head">
              <span className="profile-section-icon">
                <Icon name="user" />
              </span>
              <div>
                <h3>Personal information</h3>
                <p className="muted">Manage your display name and contact details.</p>
              </div>
            </div>

            <div className="three-col">
              <label className="field">
                First Name
                <input value={form.first_name} onChange={set('first_name')} required />
                {fieldError(errors, 'first_name')}
              </label>

              <label className="field">
                Middle Name (optional)
                <input value={form.middle_name} onChange={set('middle_name')} />
                {fieldError(errors, 'middle_name')}
              </label>

              <label className="field">
                Last Name
                <input value={form.last_name} onChange={set('last_name')} required />
                {fieldError(errors, 'last_name')}
              </label>
            </div>

            <div className="two-col">
              <label className="field" style={{ marginBottom: 0 }}>
                Email
                <input type="email" value={form.email} onChange={set('email')} required />
                {fieldError(errors, 'email')}
              </label>
              <label className="field" style={{ marginBottom: 0 }}>
                Phone
                <input value={form.phone} onChange={set('phone')} />
                {fieldError(errors, 'phone')}
              </label>
            </div>
          </div>

          <div className="card profile-section">
            <div className="profile-section-head">
              <span className="profile-section-icon">
                <Icon name="lock" />
              </span>
              <div>
                <h3>Change password</h3>
                <p className="muted">Leave these blank to keep your current password.</p>
              </div>
            </div>

            <label className="field">
              Current password
              <input type="password" value={form.current_password} onChange={set('current_password')} />
              {fieldError(errors, 'current_password')}
            </label>

            <div className="two-col">
              <label className="field" style={{ marginBottom: 0 }}>
                New password
                <input type="password" value={form.password} onChange={set('password')} minLength={8} />
                {fieldError(errors, 'password')}
              </label>
              <label className="field" style={{ marginBottom: 0 }}>
                Confirm new password
                <input type="password" value={form.password_confirmation} onChange={set('password_confirmation')} />
              </label>
            </div>
          </div>

          <div className="card profile-actions-bar">
            <span>Review your updates before saving your account details.</span>
            <button className="btn btn-primary" disabled={busy}>
              <Icon name="checkCircle" />
              {busy ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
