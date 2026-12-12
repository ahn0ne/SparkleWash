import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Icon from '../../components/Icons.jsx';
import { fieldError, roleHome } from '../../utils.jsx';

export default function Register() {
  const { user, register } = useAuth();
  const nav = useNavigate();

  const [form, setForm] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    email: '',
    phone: '',
    password: '',
    password_confirmation: ''
  });

  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const home = roleHome(user?.role);
  if (user && home) return <Navigate to={home} replace />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setErrors({});

    try {
      const u = await register(form);
      nav(roleHome(u?.role) || '/login', { replace: true });
    } catch (err) {
      setError(err.message);
      setErrors(err.errors || {});
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-shell auth-shell-wide">
        <div className="auth-showcase">
          <div>
            <div className="auth-brand">
              <span className="brand-mark">
                <Icon name="droplet" />
              </span>
              <span>SparkleWash</span>
            </div>
            <h2>Join SparkleWash in under a minute.</h2>
            <p className="auth-showcase-lead">
              Create your customer account to reserve time slots online and keep track of every car wash.
            </p>
            <ul className="auth-perks">
              <li>
                <span className="auth-perk-icon"><Icon name="calendar" /></span>
                <span>Pick your preferred date &amp; bay slot</span>
              </li>
              <li>
                <span className="auth-perk-icon"><Icon name="revenue" /></span>
                <span>Clear pricing with Cash or GCash</span>
              </li>
              <li>
                <span className="auth-perk-icon"><Icon name="checkBadge" /></span>
                <span>View booking updates &amp; wash history</span>
              </li>
            </ul>
          </div>
          <div className="auth-showcase-foot">
            SparkleWash Customer Registration
          </div>
        </div>

        <form className="auth-card" onSubmit={submit}>
          <Link to="/" className="back-home">
            <Icon name="arrowLeft" />
            Back to Home
          </Link>

          <h1>Create your account</h1>
          <p className="auth-sub">Book your next wash in under a minute.</p>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="auth-group-label">Personal information</div>
          <div className="three-col">
            <label className="field">
              First name
              <input value={form.first_name} onChange={set('first_name')} required autoFocus />
              {fieldError(errors, 'first_name')}
            </label>

            <label className="field">
              Middle name (optional)
              <input value={form.middle_name} onChange={set('middle_name')} />
              {fieldError(errors, 'middle_name')}
            </label>

            <label className="field">
              Last name
              <input value={form.last_name} onChange={set('last_name')} required />
              {fieldError(errors, 'last_name')}
            </label>
          </div>

          <div className="auth-group-label">Contact details</div>
          <div className="two-col">
            <label className="field">
              Email
              <div className="input-icon-wrap">
                <Icon name="mail" />
                <input type="email" value={form.email} onChange={set('email')} required />
              </div>
              {fieldError(errors, 'email')}
            </label>

            <label className="field">
              Phone (optional)
              <div className="input-icon-wrap">
                <Icon name="phone" />
                <input value={form.phone} onChange={set('phone')} />
              </div>
              {fieldError(errors, 'phone')}
            </label>
          </div>

          <div className="auth-group-label">Account security</div>
          <div className="two-col">
            <label className="field">
              Password (at least 8 characters)
              <div className="input-icon-wrap">
                <Icon name="lock" />
                <input type="password" value={form.password} onChange={set('password')} required minLength={8} />
              </div>
              {fieldError(errors, 'password')}
            </label>

            <label className="field">
              Confirm password
              <div className="input-icon-wrap">
                <Icon name="lock" />
                <input type="password" value={form.password_confirmation} onChange={set('password_confirmation')} required />
              </div>
            </label>
          </div>

          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Creating account…' : 'Create account'}
            {!busy && <Icon name="arrowRight" />}
          </button>

          <p className="auth-foot">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
